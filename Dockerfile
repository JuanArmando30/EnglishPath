# EnglishPath — imagen de producción (API + cliente compilado en un solo proceso)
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
    DATABASE_PATH=/data/englishpath.db \
    TRUST_PROXY=1
# La base de datos vive en un volumen persistente montado en /data
VOLUME ["/data"]
EXPOSE 4000
WORKDIR /app/server
CMD ["npx", "tsx", "src/index.ts"]
