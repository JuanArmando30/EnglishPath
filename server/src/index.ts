import fs from "node:fs";
import path from "node:path";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { config } from "./config.js";
import "./db/database.js";
import { errorHandler, HttpError } from "./middleware/http.js";
import { authRouter, profileRouter } from "./routes/auth.js";
import { learningRouter } from "./routes/learning.js";
import { vocabRouter } from "./routes/vocabulary.js";
import { productionRouter } from "./routes/production.js";
import { tutorRouter } from "./routes/tutor.js";
import { trackingRouter } from "./routes/tracking.js";
import { aiStatus } from "./services/ai.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  // Detrás de un proxy inverso (Caddy, Nginx, Cloudflare, Railway...) para obtener la IP real y HTTPS
  if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);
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
  app.use(express.json({ limit: "12mb" }));
  app.use(cookieParser());
  app.use("/api", rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false }));

  app.get("/api/health", (_req, res) => res.json({ ok: true, ai: aiStatus() }));
  app.use("/api/auth", authRouter);
  app.use("/api/profile", profileRouter);
  app.use("/api", learningRouter);
  app.use("/api/vocabulary", vocabRouter);
  app.use("/api", productionRouter);
  app.use("/api/tutor", tutorRouter);
  app.use("/api", trackingRouter);
  app.use("/api", (_req, _res, next) => next(new HttpError(404, "Ruta no encontrada")));

  // En producción el servidor sirve el cliente compilado
  if (fs.existsSync(config.clientDist)) {
    app.use(express.static(config.clientDist));
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(config.clientDist, "index.html")));
  }
  app.use(errorHandler);
  return app;
}

if (process.env.NODE_ENV !== "test") {
  createApp().listen(config.port, () => {
    console.log(`EnglishPath API escuchando en http://localhost:${config.port}`);
    console.log(config.aiEnabled ? `IA habilitada (modelo ${config.aiModel})` : "IA no configurada: las funciones de IA mostrarán un aviso (ver README).");
  });
}
