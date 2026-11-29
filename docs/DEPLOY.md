# Poner EnglishPath en línea

Hay dos requisitos que conviene tener presentes desde el principio:

1. **El progreso vive en un archivo SQLite** (`DATABASE_PATH`). El servidor debe guardarlo en un **disco persistente**. Si la plataforma borra el disco en cada reinicio (como los planes gratuitos de Render o Koyeb), se pierden todos los datos.
2. **Hace falta HTTPS.** El navegador solo permite usar el micrófono (Speaking) en sitios seguros, y la cookie de sesión se marca como `Secure` en producción.

## Variables de producción

```env
NODE_ENV=production
PORT=4000
JWT_SECRET=<cadena aleatoria larga, por ejemplo: openssl rand -hex 48>
DATABASE_PATH=/ruta/persistente/englishpath.db
GROQ_API_KEY=<tu clave gratuita de https://console.groq.com/keys>
TRUST_PROXY=1          # si hay un proxy delante (Caddy, Cloudflare, Railway...)
```

> Fija `JWT_SECRET` explícitamente. Si cambia, todas las sesiones se cierran, aunque los datos no se pierden.

## Opción A — Tu propia computadora + Cloudflare Tunnel (gratis)

Es la forma más rápida: tus datos quedan en tu equipo y obtienes una URL con HTTPS. La desventaja es que **la computadora debe estar encendida** para que la app esté disponible.

```bash
npm install
npm run build
# Windows (PowerShell):  $env:NODE_ENV="production"; npm start
NODE_ENV=production npm start          # http://localhost:4000
```

Instala `cloudflared` (en Windows: `winget install Cloudflare.cloudflared`) y ejecuta:

```bash
cloudflared tunnel --url http://localhost:4000
```

El comando muestra una URL `https://algo.trycloudflare.com` que puedes abrir desde el celular o cualquier otro lugar.
- Esa URL cambia cada vez que reinicias el túnel.
- Para tener una URL fija necesitas un dominio propio añadido a Cloudflare (gratis si ya tienes el dominio) y un *named tunnel* (`cloudflared tunnel create englishpath`).

## Opción B — VPS (tu propio servidor en la nube, 24/7)

Sirve cualquier VPS Linux:
- **Oracle Cloud Always Free:** gratis, pero en 2026 redujo su capa gratuita y suele no tener capacidad disponible.
- **Proveedores de pago:** alrededor de US$4–6 al mes (Hetzner, DigitalOcean, Vultr, etc.).

```bash
# En el servidor (Ubuntu)
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash - && sudo apt install -y nodejs git
git clone <tu-repo> englishpath && cd englishpath
npm ci && npm run build
cp .env.example server/.env   # y completa las variables de producción
sudo npm i -g pm2
NODE_ENV=production pm2 start "npx tsx src/index.ts" --name englishpath --cwd server
pm2 save && pm2 startup
```

Para HTTPS, instala **Caddy**, que obtiene el certificado automáticamente:
- Puedes usar un subdominio gratuito de <https://www.duckdns.org> que apunte a la IP del servidor.
- Archivo `/etc/caddy/Caddyfile`:

```
tu-subdominio.duckdns.org {
    reverse_proxy localhost:4000
}
```

## Opción C — Plataforma con Docker y volumen (de pago, la más simple)

El repositorio incluye un `Dockerfile`. Sirve en plataformas que permiten **volúmenes persistentes**, por ejemplo:
- Railway (plan Hobby, alrededor de US$5 al mes);
- Fly.io;
- Render con un plan de pago y un disco.

1. Sube el proyecto a GitHub y crea el servicio desde el repositorio.
2. Monta un volumen en `/data`. La imagen ya define `DATABASE_PATH=/data/englishpath.db`.
3. Define `JWT_SECRET` y `GROQ_API_KEY` en las variables de entorno.
4. La plataforma te da una URL con HTTPS.

## Copias de seguridad

```bash
npm run backup -w server                       # guarda en server/data/backups (conserva las 14 más recientes)
npm run backup -w server -- /otra/carpeta      # o en otra ruta
```

En un VPS puedes automatizarlas con cron:

```
0 3 * * * cd /home/ubuntu/englishpath && npm run backup -w server
```

Copia también esas copias fuera del servidor, por ejemplo a tu computadora o a Google Drive.
