# Arquitectura de EnglishPath

## Visión general

```
┌──────────────────────────── Navegador ────────────────────────────┐
│ React 19 + React Router + Tailwind 4 + Recharts                    │
│ Web Speech API (síntesis y reconocimiento) · MediaRecorder         │
└───────────────┬────────────────────────────────────────────────────┘
                │ JSON / SSE (cookie httpOnly, SameSite=Strict)
┌───────────────▼──────────────── API (Express 5, TypeScript) ──────┐
│ routes/        auth · learning · vocabulary · production ·        │
│                tutor · tracking                                    │
│ services/      scoring · mastery · srs · activity · progress ·    │
│                path · recommend · exams · ai · llm                 │
│ content/       contenido educativo tipado (A1–C2)                  │
│ db/            node:sqlite + migraciones                           │
└───────┬───────────────────────────────────────────┬───────────────┘
        │                                           │
   SQLite (archivo)                    Groq (gpt-oss-120b) · dictionaryapi.dev
```

**Principios:**
1. Las respuestas correctas **nunca** llegan al cliente antes de enviar las respuestas. La corrección se hace en el servidor (`scoring.publicQuestion`).
2. Cada actividad pasa por `activity.recordActivity`, que guarda el intento, genera **evidencias** de dominio por tema gramatical y por competencia, registra los errores y ajusta el nivel de la habilidad. Así las lecciones, las evaluaciones y el seguimiento quedan conectados en un único punto.
3. La IA nunca se simula. Si no está configurada, el servidor responde `503 AI_NOT_CONFIGURED` y la interfaz lo muestra. Cuando la IA no puede evaluar un aspecto (por ejemplo, la pronunciación a partir de una transcripción), la puntuación es `null` y se explica el motivo.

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
│       ├── db/database.ts  # esquema y migraciones
│       ├── middleware/http.ts  # sesión JWT, errores, validación
│       ├── content/        # gramática, vocabulario, lecturas, audios, writing, speaking, colocación, niveles
│       ├── services/       # lógica pedagógica (ver abajo)
│       ├── routes/         # endpoints REST
│       └── tests/          # unit.test.ts, api.test.ts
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
| `profiles` | Objetivos, intereses, minutos diarios, acento y niveles (general + 4 habilidades) |
| `attempts` | Cada actividad realizada: módulo, habilidad, nivel, puntaje, aciertos, duración, si es evaluación y detalle de respuestas |
| `mastery_evidence` | Evidencia puntuada por conocimiento (`grammar:<tema>` o `competency:<habilidad>:<nivel>:<foco>`), con origen *practice* o *assessment* |
| `mastery` | Estado derivado: `to_learn` / `developing` / `mastered` |
| `vocab_cards` | Repetición espaciada (SM-2): facilidad, intervalo, repeticiones, fallos y próxima revisión |
| `error_log` | Errores con categoría, tema, original, corrección y explicación |
| `writing_submissions` | Textos y retroalimentación de la IA |
| `speaking_recordings` | Transcripción, audio (BLOB), métricas y retroalimentación |
| `tutor_conversations` / `tutor_messages` | Historial del tutor |
| `exam_sessions` | Exámenes generados, guardados en el servidor junto con sus respuestas |
| `evaluations` | Resultados por sección, aprobado o no y reporte |
| `certificates` | Certificados internos con código único |
| `level_history` | Cambios de nivel y su motivo |
| `custom_exercises` | Ejercicios generados a partir de errores recurrentes |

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
- Límite de solicitudes general y otro más estricto para el inicio de sesión y el registro.
- Todas las consultas filtran por `user_id`, así que ningún usuario puede ver datos de otro.
- SQL siempre con parámetros.
- La cuenta y todos sus datos se pueden eliminar desde el perfil (`ON DELETE CASCADE`).
