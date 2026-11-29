# EnglishPath — imagen alternativa a Vercel (API + cliente compilado en un solo proceso).
# Base de datos: define DATABASE_URL (Neon u otro Postgres) o deja que use PGlite en el volumen /data.
FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci
COPY . .
RUN npm run build -w client
ENV NODE_ENV=production \
    PORT=4000 \
    PGLITE_DIR=/data/pgdata \
    TRUST_PROXY=1
# Solo se usa si no hay DATABASE_URL: la base PGlite vive en un volumen persistente
VOLUME ["/data"]
EXPOSE 4000
WORKDIR /app/server
CMD ["npx", "tsx", "src/index.ts"]
