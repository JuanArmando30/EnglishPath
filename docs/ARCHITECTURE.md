# Arquitectura de EnglishPath

## Visión general

```
┌──────────────────────────── Navegador ────────────────────────────┐
│ React 19 + React Router + Tailwind 4 + Recharts                    │
│ Web Speech API (síntesis y reconocimiento) · MediaRecorder         │
└───────────────┬────────────────────────────────────────────────────┘
                │ JSON / SSE (cookie httpOnly, SameSite=Strict)
┌───────────────▼──────── API (Express 5, TypeScript · Vercel Function) ────┐
│ routes/        auth · learning · vocabulary · production · tutor ·        │
│                tracking · integrations (JACR) · cron                       │
│ services/      scoring · mastery · srs · activity · progress · path ·     │
│                recommend · exams · ai · llm · integration                  │
│ content/       contenido educativo tipado (A1–C2)                          │
│ db/            capa Postgres (pg / PGlite) + migraciones                   │
└───────┬──────────────────────────────┬──────────────────────┬────────────┘
        │                              │                      │ webhooks firmados (HMAC)
  Postgres: Neon (producción)   Groq · dictionaryapi.dev      ▼
  PGlite (desarrollo/pruebas)                               JACR
```

**Despliegue:** Vercel sirve `client/dist` como sitio estático y la API como una función (`api/index.ts`). Al ser *serverless*, la app no guarda estado en memoria: quizzes, caché del diccionario y límites de peticiones viven en Postgres. Detalles en [DEPLOY.md](DEPLOY.md).

**Principios:**
1. Las respuestas correctas **nunca** llegan al cliente antes de enviar las respuestas. La corrección se hace en el servidor (`scoring.publicQuestion`).
2. Cada actividad pasa por `activity.recordActivity`, que guarda el intento, genera **evidencias** de dominio por tema gramatical y por competencia, registra los errores y ajusta el nivel de la habilidad. Así las lecciones, las evaluaciones y el seguimiento quedan conectados en un único punto.
3. La IA nunca se simula. Si no está configurada, el servidor responde `503 AI_NOT_CONFIGURED` y la interfaz lo muestra. Cuando la IA no puede evaluar un aspecto (por ejemplo, la pronunciación a partir de una transcripción), la puntuación es `null` y se explica el motivo.
4. Cada registro relevante escribe, **en la misma transacción**, un evento en el *outbox* de integración (solo si el usuario conectó JACR). Así nunca se pierde un evento ni se envía uno de una operación fallida. Ver [INTEGRATION.md](INTEGRATION.md).

## Base de datos

- **Una sola capa** (`db/database.ts`): `db.all/get/run/insert` y `tx()`. Las consultas usan `?` y se traducen a `$1, $2…`. Dentro de `tx()` todas las consultas comparten conexión gracias a `AsyncLocalStorage`, así que los servicios no reciben el cliente como parámetro.
- **Motores:** `pg` con `DATABASE_URL` (Neon) en producción; **PGlite** (Postgres compilado a WebAssembly) en desarrollo y pruebas, guardado en `%LOCALAPPDATA%\EnglishPath\pgdata` (fuera del proyecto y de OneDrive) o en memoria (`PGLITE_DIR=memory://`, pruebas).
- **Migraciones** incrementales en `MIGRATIONS`; se aplican solas al primer acceso, protegidas con `pg_advisory_xact_lock` por si varias instancias arrancan a la vez.
- **Fechas:** `timestamptz`, devueltas como ISO-8601 en UTC. Los "días" (rachas, minutos de hoy, calendario, series semanales) se calculan en la **zona horaria del usuario**, que el navegador envía al iniciar sesión (`profiles.timezone`).

## Estructura de carpetas

```
englishpath/
├── package.json            # workspaces: server, client
├── .env.example
├── docs/ARCHITECTURE.md
├── server/
│   └── src/
│       ├── index.ts        # app Express (helmet, CSP, rate limit, estáticos)
│       ├── config.ts
│       ├── db/             # database.ts (capa + esquema), backup.ts, migrate-from-sqlite.ts
│       ├── middleware/     # http.ts (sesión JWT, errores), rateLimitStore.ts (límites en Postgres)
│       ├── content/        # gramática, vocabulario, lecturas, audios, writing, speaking, colocación, niveles
│       ├── services/       # lógica pedagógica (ver abajo) e integration.ts (JACR)
│       ├── routes/         # endpoints REST
│       └── tests/          # unit, api e integration (con un JACR simulado)
├── api/index.ts            # entrada de la función de Vercel
├── vercel.json             # build, rutas y cron diario
├── .github/workflows/      # ci.yml (pruebas) y backup.yml (respaldo cifrado de Neon)
└── client/
    └── src/
        ├── main.tsx        # rutas
        ├── lib/            # api, auth, speech (TTS/STT/grabación), hooks
        ├── components/     # Layout, ui, Questions, Audio, WordLookup, Exam, Charts
        └── pages/          # una página por sección
```

## Modelo de datos

| Tabla | Propósito |
|---|---|
| `users` | Cuenta: correo único y hash bcrypt (12 rondas) |
| `profiles` | Objetivos, intereses, minutos diarios, acento, zona horaria y niveles (general + 4 habilidades) |
| `attempts` | Cada actividad realizada: módulo, habilidad, nivel, puntaje, aciertos, duración, si es evaluación y detalle de respuestas |
| `mastery_evidence` | Evidencia puntuada por conocimiento (`grammar:<tema>` o `competency:<habilidad>:<nivel>:<foco>`), con origen *practice* o *assessment* |
| `mastery` | Estado derivado: `to_learn` / `developing` / `mastered` |
| `vocab_cards` | Repetición espaciada (SM-2): facilidad, intervalo, repeticiones, fallos y próxima revisión |
| `error_log` | Errores con categoría, tema, original, corrección y explicación |
| `writing_submissions` | Textos y retroalimentación de la IA |
| `speaking_recordings` | Transcripción, audio (`bytea`; se conservan los 5 más recientes por ejercicio), métricas y retroalimentación |
| `tutor_conversations` / `tutor_messages` | Historial del tutor |
| `exam_sessions` | Exámenes generados, guardados en el servidor junto con sus respuestas |
| `evaluations` | Resultados por sección, aprobado o no y reporte |
| `certificates` | Certificados internos con código único |
| `level_history` | Cambios de nivel y su motivo |
| `custom_exercises` | Ejercicios generados a partir de errores recurrentes |
| `vocab_quizzes` | Quizzes de vocabulario en curso (las respuestas no salen del servidor; caducan a las 3 h) |
| `dictionary_cache` | Caché de definiciones de dictionaryapi.dev |
| `rate_limits` | Contadores de límite de peticiones compartidos entre instancias |
| `integration_links` | Conexión con JACR: URL, secreto cifrado (AES-256-GCM) y estado del último envío |
| `integration_outbox` | Eventos pendientes o entregados a JACR, con reintentos |

## Reglas pedagógicas

**Dominio (`services/mastery.ts`).** Un tema pasa a "dominado" solo cuando cumple todo lo siguiente:
- tiene al menos 3 evidencias;
- al menos una es una **evaluación** con 80% o más;
- el promedio de las 3 más recientes es de 80% o más, y ninguna está por debajo de 60%;
- las evidencias abarcan al menos **2 días distintos**.

Completar una lección nunca basta. Si el rendimiento baja, el estado puede volver a "en desarrollo".

**Nivel por habilidad (`services/activity.ts`).** Una habilidad sube un nivel cuando las últimas 3 actividades evaluadas de su nivel actual promedian 80% o más. Como máximo puede quedar un nivel por encima del nivel general.

**Nivel general (`services/exams.ts`).** Solo avanza al aprobar el **examen integral**. El examen se habilita cuando se cumplen los criterios de `levels.ts → ADVANCEMENT`:
- 60% o más de los temas gramaticales del nivel están dominados;
- cada habilidad tiene al menos 2 actividades del nivel con promedio de 70% o más.

Para aprobar se necesita un puntaje global de 70% o más y ninguna sección evaluada por debajo de 60%. Las secciones de gramática, vocabulario, lectura y audio deben estar evaluadas. Al aprobar se emite el certificado interno y el reporte de competencias.

**Adaptación (`services/path.ts`, `services/recommend.ts`).**
- Si las dos últimas actividades de una habilidad están por debajo de 60%, se recomiendan actividades del nivel anterior.
- Los temas en desarrollo con promedio bajo se recomiendan como refuerzo **antes** de avanzar.
- Las recomendaciones combinan:
  - el repaso espaciado pendiente;
  - los errores recurrentes;
  - las habilidades menos practicadas, para mantener las cuatro equilibradas;
  - la meta diaria;
  - un diagnóstico mensual.

**Colocación.** Las preguntas están escalonadas de A1 a C2. El nivel de trabajo es el primero en el que la precisión baja de 60%. Reading y Listening bajan un nivel si se fallan ítems de comprensión de su nivel o de uno inferior. Writing usa el nivel estimado por la IA, si está disponible. Speaking baja un nivel si la inteligibilidad es menor de 70%.

## Seguridad

- Contraseñas con bcrypt (12 rondas). Al iniciar sesión, la comparación se ejecuta siempre, para que el tiempo de respuesta no revele si el correo existe.
- Sesión JWT de 30 días en una cookie `httpOnly`, `SameSite=Strict` y `Secure` en producción.
- Validación de todas las entradas con zod y mensajes de error en español.
- `helmet` con una política de seguridad de contenido (CSP) estricta, sin scripts en línea.
- Límite de solicitudes general y otro más estricto para el inicio de sesión y el registro, con contadores en Postgres (válidos entre instancias serverless).
- Todas las consultas filtran por `user_id`, así que ningún usuario puede ver datos de otro.
- SQL siempre con parámetros.
- `JWT_SECRET` es obligatorio en producción: sin él la app no arranca.
- Integración con JACR: secreto cifrado con una clave derivada de `JWT_SECRET` (HKDF), firma HMAC-SHA256 con marca de tiempo, solo `https` y sin destinos de red privada en producción. Solo se envían métricas.
- El cron diario exige `Authorization: Bearer <CRON_SECRET>` (comparación en tiempo constante).
- La cuenta y todos sus datos se pueden eliminar desde el perfil (`ON DELETE CASCADE`), incluida la conexión con JACR.
