# EnglishPath

Plataforma web para aprender inglés de A1 a C2 (MCER). Funciona como un tutor personal: evalúa al estudiante, adapta las actividades a su desempeño y registra con detalle lo que ha aprendido en Reading, Listening, Writing y Speaking, además de Grammar y Vocabulary.

> Los certificados que emite la plataforma son **internos**. No son certificaciones oficiales del MCER.

## Requisitos

- **Node.js 22.5 o superior**. Se usa el módulo nativo `node:sqlite`; se probó con Node 26.
- Para Speaking: **Chrome o Edge**, que incluyen reconocimiento de voz. En otros navegadores se puede grabar y escuchar, pero no hay evaluación automática.
- Opcional: una clave **gratuita** de **Groq** para activar las funciones de IA.

## Puesta en marcha

```bash
npm install                 # instala servidor y cliente (npm workspaces)
cp .env.example server/.env # y edita los valores (ver abajo)
npm run dev                 # API en :4000 + cliente en http://localhost:5173
```

Producción (un solo proceso, que sirve la API y el cliente compilado):

```bash
npm run build
NODE_ENV=production npm start   # http://localhost:4000
```

Pruebas (unitarias y de integración del flujo completo de la API):

```bash
npm test
```

## Configuración (`server/.env`)

| Variable | Para qué sirve | Por defecto |
|---|---|---|
| `PORT` | Puerto de la API | `4000` |
| `JWT_SECRET` | Firma las sesiones (cookie httpOnly). Si no se define, se genera uno y se guarda en `server/data/.jwt-secret` | auto |
| `DATABASE_PATH` | Archivo SQLite | `./data/englishpath.db` |
| `GROQ_API_KEY` | Activa las funciones de IA (ver abajo) | vacío |
| `AI_MODEL` | Modelo en Groq (debe admitir *structured outputs* estrictos) | `openai/gpt-oss-120b` |
| `TRUST_PROXY` | Ponlo en `1` si hay un proxy inverso delante (ver despliegue) | vacío |
| `ENABLE_EXTERNAL_DICTIONARY` | Consulta dictionaryapi.dev para palabras que no están en el diccionario local | `true` |

### Servicios externos

**1. Groq (gratuito, sin tarjeta). Necesario para las funciones de IA.**
Crea una clave en <https://console.groq.com/keys> y ponla en `GROQ_API_KEY`. El modelo por defecto es `openai/gpt-oss-120b`, de código abierto y de buena calidad.
- El plan gratuito permite alrededor de 1.000 solicitudes y 200.000 tokens al día, con 30 solicitudes y 8.000 tokens por minuto. Los límites exactos de tu cuenta aparecen en la consola de Groq.
- Si se alcanza el límite, la app muestra un aviso y no inventa resultados.
- Si necesitas respuestas más rápidas, usa `AI_MODEL=openai/gpt-oss-20b`.
- Todo el acceso al modelo está en `server/src/services/llm.ts`; cambiar de proveedor implica modificar solo ese archivo.

Con la clave configurada se activan:
- el corrector inteligente de Writing (gramática, ortografía, vocabulario, orden, coherencia, cohesión y naturalidad, con explicaciones y ejemplos);
- la retroalimentación de Speaking en respuestas libres y las conversaciones simuladas (role-play);
- el AI Tutor, con respuestas en streaming y una proporción de español e inglés que depende del nivel;
- la corrección de respuestas abiertas en Reading y Listening;
- la traducción y el significado en contexto de palabras que no están en el diccionario local;
- los ejercicios personalizados generados a partir de los errores recurrentes;
- la sección Writing de los exámenes de nivel y del diagnóstico.

**Sin clave, nada de esto se simula.** Cada función muestra un aviso explícito, las respuestas abiertas quedan como autoevaluación con respuesta modelo y la sección Writing de los exámenes se registra como "no evaluada".

**2. Web Speech API (navegador). No necesita configuración.**
- `speechSynthesis` genera el audio de Listening, el vocabulario y los modelos de pronunciación, con acentos en-US, en-GB, en-AU y en-IN. El acento depende de las voces instaladas en el sistema; si falta alguna, la interfaz lo indica.
- `SpeechRecognition` transcribe lo que dice el estudiante en Speaking (Chrome y Edge).
- `MediaRecorder` graba el audio. Las grabaciones se guardan en la base de datos para compararlas después.

**3. dictionaryapi.dev. Gratuito y sin clave.** Se usa para definiciones en inglés de palabras que no están en el banco local cuando la IA no está disponible. Se desactiva con `ENABLE_EXTERNAL_DICTIONARY=false`.

### Limitaciones conocidas (declaradas en la interfaz)

- **Audio de Listening:** es voz sintetizada, no grabaciones de hablantes nativos. Cada ítem acepta un campo `audioUrl`; si se completa con una grabación real, esta reemplaza a la síntesis.
- **Pronunciación:** se mide como *inteligibilidad*, es decir, qué tanto coincide el texto esperado con lo que reconoce el navegador. El acento y la entonación no se puntúan. En respuestas libres, la pronunciación se marca como "no evaluable".
- **Fluidez:** se estima en palabras por minuto a partir de la duración de la grabación. No detecta pausas internas.

## Cómo añadir contenido

Todo el contenido educativo está en `server/src/content/` como datos tipados:

| Archivo | Contenido |
|---|---|
| `grammar.ts` | Temas por nivel: explicación, estructura, ejemplos, errores comunes, práctica y evaluación de unidad |
| `vocabulary.ts` | Palabras: nivel, categoría, IPA, traducción, definición, ejemplos, sinónimos y antónimos |
| `reading.ts` / `listening.ts` | Textos y audios con preguntas etiquetadas por *foco* (idea principal, detalle, inferencia, etc.) y tema gramatical |
| `writing.ts` / `speaking.ts` | Tareas de redacción, ejercicios de orden de palabras, lectura en voz alta, pronunciación, preguntas, escenas y role-plays |
| `placement.ts` | Prueba de colocación y diagnóstico |
| `levels.ts` | Objetivos por nivel y criterios de avance (`ADVANCEMENT`) |

Para añadir un elemento basta con agregarlo al arreglo correspondiente. `npm test` valida la integridad del contenido: ids únicos, respuestas dentro de rango y temas existentes.

## Poner la app en línea

Consulta [docs/DEPLOY.md](docs/DEPLOY.md). Explica tres opciones (tu PC con Cloudflare Tunnel, un VPS o Docker con volumen), los requisitos de HTTPS y disco persistente, y cómo hacer copias de seguridad (`npm run backup -w server`).

Más detalles técnicos en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Licencia

[MIT](LICENSE) © 2026 JuanArmando30
