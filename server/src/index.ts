import fs from "node:fs";
import path from "node:path";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { config } from "./config.js";
import { dbReady } from "./db/database.js";
import { errorHandler, HttpError } from "./middleware/http.js";
import { PostgresRateLimitStore } from "./middleware/rateLimitStore.js";
import { authRouter, profileRouter } from "./routes/auth.js";
import { learningRouter } from "./routes/learning.js";
import { vocabRouter } from "./routes/vocabulary.js";
import { productionRouter } from "./routes/production.js";
import { tutorRouter } from "./routes/tutor.js";
import { trackingRouter } from "./routes/tracking.js";
import { cronRouter, integrationsRouter } from "./routes/integrations.js";
import { aiStatus } from "./services/ai.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  // Detrás de un proxy (Vercel, Cloudflare, Caddy…) para obtener la IP real del cliente
  if (process.env.TRUST_PROXY || process.env.VERCEL) app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:"],
          mediaSrc: ["'self'", "blob:", "data:"],
          connectSrc: ["'self'"],
        },
      },
    }),
  );
  // 5 MB: por encima del audio permitido (~3 MB en base64) y por debajo del límite de Vercel (4,5 MB útiles)
  app.use(express.json({ limit: "5mb" }));
  app.use(cookieParser());
  app.use("/api", rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false, store: new PostgresRateLimitStore("api") }));

  app.get("/api/health", async (_req, res) => {
    try {
      await dbReady();
      res.json({ ok: true, db: true, ai: aiStatus() });
    } catch {
      res.status(503).json({ ok: false, db: false, ai: aiStatus() });
    }
  });
  // Rutas sin cookie de sesión o con autenticación propia: antes de los routers montados en /api
  app.use("/api/cron", cronRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/profile", profileRouter);
  app.use("/api/integrations", integrationsRouter);
  app.use("/api/vocabulary", vocabRouter);
  app.use("/api/tutor", tutorRouter);
  app.use("/api", learningRouter);
  app.use("/api", productionRouter);
  app.use("/api", trackingRouter);
  app.use("/api", (_req, _res, next) => next(new HttpError(404, "Ruta no encontrada")));

  // Fuera de Vercel (local o Docker) el servidor también sirve el cliente compilado
  if (fs.existsSync(config.clientDist)) {
    app.use(express.static(config.clientDist));
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(config.clientDist, "index.html")));
  }
  app.use(errorHandler);
  return app;
}

// En Vercel la app se exporta desde api/index.ts; en pruebas la arranca el propio test.
if (!config.isTest && !process.env.VERCEL) {
  createApp().listen(config.port, async () => {
    console.log(`EnglishPath API escuchando en http://localhost:${config.port}`);
    console.log(config.databaseUrl ? "Base de datos: Postgres (DATABASE_URL)" : `Base de datos: PGlite en ${config.pgliteDir}`);
    console.log(config.aiEnabled ? `IA habilitada (modelo ${config.aiModel})` : "IA no configurada: las funciones de IA mostrarán un aviso (ver README).");
    try {
      await dbReady();
    } catch (e) {
      console.error("No se pudo preparar la base de datos:", e);
    }
  });
}
