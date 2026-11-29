# Poner EnglishPath en línea (gratis): Vercel + Neon

| Pieza | Servicio | Plan gratuito (verificado en noviembre de 2026) |
|---|---|---|
| Sitio y API | **Vercel Hobby** | Uso personal y no comercial. Funciones de hasta 300 s (aquí se usan 60 s), peticiones de hasta 4,5 MB, HTTPS y un cron diario |
| Base de datos | **Neon Free** | Postgres de 1 GB por proyecto y 100 horas de cómputo al mes. Se suspende tras 5 min sin uso y despierta en menos de un segundo |
| Respaldos | **GitHub Actions** | `pg_dump` diario cifrado (workflow `backup.yml`) |

> Los límites de los planes gratuitos cambian: revísalos en <https://vercel.com/docs/plans/hobby> y <https://neon.com/docs/introduction/plans> antes de desplegar.

## 1. Neon: crear la base de datos

1. Entra a <https://console.neon.tech> con tu cuenta de GitHub.
2. Crea un proyecto llamado `englishpath`, con **Postgres 17** y la región **AWS US East (N. Virginia)**, la misma región donde se ejecutan por defecto las funciones de Vercel.
3. En **Connect**, copia dos cadenas de conexión:
   - **Pooled** (el host contiene `-pooler`) → para Vercel (`DATABASE_URL`).
   - **Direct** (sin `-pooler`) → para los respaldos y la migración inicial.

## 2. Generar los secretos

En PowerShell, dentro de la carpeta del proyecto:

```powershell
node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(48).toString('hex'))"
node -e "console.log('CRON_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
```

Guárdalos en tu gestor de contraseñas. **No los pegues en ningún archivo del repositorio.**

## 3. Copiar tus datos actuales (versión SQLite) a Neon

Solo una vez y **antes** de registrarte en la versión en línea:

```powershell
$env:DATABASE_URL = "postgresql://…(cadena DIRECTA de Neon)…"
npm run migrate:sqlite
Remove-Item Env:DATABASE_URL
```

El script lee `server/data/englishpath.db` en modo de solo lectura, conserva los ids, convierte las fechas a UTC y se niega a ejecutarse si el destino ya tiene usuarios. Tus sesiones actuales se cerrarán porque el `JWT_SECRET` de producción es otro: vuelve a iniciar sesión con tu correo y contraseña de siempre.

## 4. Vercel: crear el proyecto

1. Entra a <https://vercel.com/new> con tu cuenta de GitHub e importa el repositorio **EnglishPath**.
2. En *Framework Preset* elige **Other**. Build, salida, rutas y cron se leen de `vercel.json`.
3. En **Environment Variables**, con el alcance **Production**, define:

   | Variable | Valor |
   |---|---|
   | `DATABASE_URL` | cadena **pooled** de Neon |
   | `JWT_SECRET` | el que generaste |
   | `CRON_SECRET` | el que generaste |
   | `DEFAULT_TIMEZONE` | `America/Mexico_City` (o la tuya) |
   | `GROQ_API_KEY` | opcional: tu clave de <https://console.groq.com/keys> |
   | `AI_MODEL` | `openai/gpt-oss-120b` |

4. Pulsa **Deploy**.
5. Comprueba que todo funciona en `https://<tu-proyecto>.vercel.app/api/health`. La respuesta debe ser `{"ok":true,"db":true,…}`.

### Ramas y previsualizaciones

Vercel publica `main` en producción y cada rama o *pull request* como previsualización. Como las variables tienen alcance **Production**, las previsualizaciones no tocan tu base real. Si quieres que funcionen, crea en Neon una **rama** de la base de datos (gratis) y asígnala a `DATABASE_URL` con alcance **Preview**.

### Tarea diaria

`vercel.json` programa `GET /api/cron/daily` a las 09:00 UTC. Vercel envía `Authorization: Bearer <CRON_SECRET>` y la tarea hace tres cosas:
- genera el resumen diario de los usuarios conectados con JACR;
- reintenta los envíos pendientes;
- limpia los datos caducados (límites de peticiones, quizzes abandonados y caché del diccionario).

## 5. Respaldos diarios (GitHub Actions)

En GitHub, entra a *Settings → Secrets and variables → Actions → New repository secret* y crea:

- `NEON_DATABASE_URL`: la cadena **directa** de Neon.
- `BACKUP_PASSPHRASE`: una frase de paso larga. Guárdala también en tu gestor de contraseñas, porque sin ella el respaldo no se puede abrir.

Después, en *Actions → Respaldo diario → Run workflow*, ejecútalo una vez a mano. Cada respaldo queda como artefacto cifrado durante 14 días. El cifrado es obligatorio: en un repositorio público, cualquier usuario de GitHub puede descargar los artefactos.

Para restaurar:

```bash
gpg --decrypt englishpath.dump.gpg > englishpath.dump
pg_restore --no-owner -d "postgresql://…" englishpath.dump
```

Además, `npm run backup` exporta toda la base a JSON (en local, la de PGlite; con `DATABASE_URL`, la de Neon).

## Qué cambia al estar en serverless

- **Sin estado en memoria:** quizzes, caché del diccionario y límites de peticiones viven en Postgres.
- **Audios de Speaking:** se guardan en la base de datos. Se conservan los 5 más recientes por ejercicio y cada grabación admite hasta unos 3 minutos (límite de 4,5 MB por petición de Vercel).
- **Primer acceso del día:** puede tardar un poco más, mientras Neon "despierta" y se crea la función.
- **Migraciones:** se aplican solas en el primer acceso tras cada despliegue.

## Alternativas

- **Docker:** el `Dockerfile` sirve API y cliente en un proceso. Con `DATABASE_URL` usa Postgres; sin ella usa PGlite en el volumen `/data`.
- **Tu PC:** `npm run build && npm start` usa PGlite en `%LOCALAPPDATA%\EnglishPath`. Para acceder desde fuera necesitas un túnel con HTTPS (por ejemplo, `cloudflared tunnel --url http://localhost:4000`), y la app solo estará disponible mientras el PC esté encendido.

## Solución de problemas

| Síntoma | Causa probable |
|---|---|
| `/api/health` responde `503` | `DATABASE_URL` incorrecta, o el proyecto de Neon está suspendido por cuota |
| Error "JWT_SECRET es obligatorio" | Falta la variable en Vercel (alcance Production) |
| Las funciones de IA muestran un aviso | Falta `GROQ_API_KEY`, o `AI_MODEL` no es un modelo de Groq |
| JACR deja de recibir eventos tras cambiar `JWT_SECRET` | El secreto de la integración se cifra con esa clave: vuelve a conectar JACR desde el Perfil |
| "La grabación es demasiado larga" | La grabación supera unos 3 minutos |
