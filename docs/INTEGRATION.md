# Integración con JACR: contrato de eventos (v1)

EnglishPath envía a JACR, el sistema personal de seguimiento, **solo métricas** de aprendizaje: tiempo, puntajes, niveles, palabras dominadas, sesiones del tutor y errores por categoría. Nunca envía textos de writing, audios, transcripciones, respuestas ni mensajes del tutor.

## Mecanismo

1. Cada registro relevante escribe un evento en `integration_outbox` **en la misma transacción**. Solo ocurre si el usuario conectó JACR en *Perfil → Conectar con JACR*.
2. Poco después de cada registro, y una vez al día mediante el cron, EnglishPath envía lotes de hasta 50 eventos por `POST` a la URL configurada.
3. Cualquier respuesta **2xx** marca el lote como entregado. Cualquier otra respuesta, o un fallo de red, provoca un reintento con espera exponencial: 30 s, 1 min, 2 min… hasta 6 h, con un máximo de 20 intentos. El cron reactiva cada día los eventos que agotaron sus intentos.
4. **Los ids de evento son deterministas:** se calculan con un hash del registro de origen. Un reenvío o una resincronización repiten el mismo id, así que **JACR debe descartar los ids que ya recibió**.

## Petición

```http
POST <URL configurada>
Content-Type: application/json
User-Agent: EnglishPath-Integration/1
X-EnglishPath-Signature: t=1795926363,v1=5f2b…(hex, 64 caracteres)
```

```json
{
  "source": "englishpath",
  "schemaVersion": 1,
  "sentAt": "2026-11-29T18:20:05.120Z",
  "events": [
    {
      "id": "3f1c9a2e-7b4d-5e21-9c3a-1d2e3f4a5b6c",
      "type": "attempt.recorded",
      "schemaVersion": 1,
      "occurredAt": "2026-11-29T18:19:58.000Z",
      "source": "englishpath",
      "data": { }
    }
  ]
}
```

### Verificar la firma (lado JACR)

```ts
const [, t, v1] = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(header) ?? [];
const expected = createHmac("sha256", SECRET).update(`${t}.${rawBody}`).digest("hex");
const ok = v1 && timingSafeEqual(Buffer.from(expected), Buffer.from(v1)) && Math.abs(Date.now() / 1000 - Number(t)) <= 300;
```

- Usa el **cuerpo crudo**, tal como llegó, antes de parsearlo.
- Rechaza las peticiones con más de 5 minutos de diferencia horaria.
- El secreto lo genera JACR (mínimo 32 caracteres) y el usuario lo pega en EnglishPath, donde se guarda cifrado.

## Tipos de evento

| `type` | Cuándo se genera | `data` |
|---|---|---|
| `ping` | Al conectar o actualizar la conexión | `{}`. Respóndelo con 2xx y no lo guardes |
| `attempt.recorded` | Cada actividad: reading, listening, grammar, writing, speaking, vocabulario (incluye cada tarjeta repasada) y cada sección de examen | `attemptId`, `module`, `skill`, `contentId`, `contentTitle`, `level`, `score` (0–100 o `null` si no es evaluable), `correct`, `total`, `durationSec`, `isAssessment`, `examType`, `kind` |
| `vocab.status_changed` | Una palabra cambia de estado (`to_learn` → `developing` → `mastered`, o retrocede) | `wordId`, `word`, `level`, `from`, `to`, `approximate` (`true` si viene de la resincronización, que reconstruye el estado actual) |
| `level.changed` | Sube una habilidad, se aprueba un examen de nivel o se hace la colocación | `levelChangeId`, `skill` (`overall`, `reading`, `listening`, `writing`, `speaking`), `level`, `reason` |
| `evaluation.completed` | Colocación, diagnóstico, prueba de progreso, examen de nivel o quiz de unidad | `evaluationId`, `type`, `level`, `score`, `sectionScores`, `passed` |
| `tutor.session` | Tras cada respuesta del tutor de IA | `sessionId`, `conversationId`, `mode`, `startedAt`, `endedAt`, `durationSec`, `userMessages` |
| `snapshot.daily` | Una vez al día (cron) y al resincronizar | `date` (local), `timezone`, `levels`, `vocabulary` (`total`, `mastered`, `developing`, `toLearn`, `due`), `grammar` (`mastered`, `developing`, `toLearn`), `topErrors` (`[{category, count}]` de 30 días), `streak` |

### Reglas para JACR

- **`attempt.recorded`:** guárdalo por `attemptId`. Los repasos de tarjetas (`module = "vocabulary"`, `contentId = "card:…"`) conviene agruparlos en una sesión diaria de repaso.
- **`tutor.session`:** haz *upsert* por `sessionId`. Mientras la conversación sigue, llegan actualizaciones con la duración acumulada; un silencio de más de 10 minutos abre una sesión nueva. La duración suma 60 s por la lectura de la última respuesta y tiene un tope de 2 h.
- **`snapshot.daily`:** reemplaza el snapshot de esa `date`.
- **`occurredAt`:** úsalo como fecha del hecho, no la de recepción. El orden de llegada no está garantizado entre lotes.
- **Velocidad:** responde rápido (el límite son 10 s) y procesa en segundo plano si hace falta.

## Rutas de EnglishPath (requieren sesión)

| Método y ruta | Acción |
|---|---|
| `GET /api/integrations/jacr` | Estado: conectado, último envío, pendientes, entregados y último error |
| `PUT /api/integrations/jacr` `{endpoint, secret}` | Conecta o actualiza la conexión y envía un `ping` |
| `POST /api/integrations/jacr/dispatch` | Envía ahora los pendientes |
| `POST /api/integrations/jacr/resync` | Encola todo el historial y lo envía (no duplica, porque los ids son los mismos) |
| `DELETE /api/integrations/jacr` | Desconecta y descarta los pendientes |
