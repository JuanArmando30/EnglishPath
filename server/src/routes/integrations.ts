import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { config } from "../config.js";
import { HttpError, authed, requireAuth } from "../middleware/http.js";
import { dailyJob, dispatchPending, linkStatus, resync, setLink, unlink } from "../services/integration.js";

/** Conexión con JACR (sistema personal de seguimiento). Ver docs/INTEGRATION.md. */
export const integrationsRouter = Router();
integrationsRouter.use(requireAuth);

integrationsRouter.get("/jacr", authed((req) => linkStatus(req.userId)));

integrationsRouter.put(
  "/jacr",
  authed(async (req) => {
    const b = z
      .object({
        endpoint: z.string().trim().min(1, "Escribe la URL de JACR").max(500),
        secret: z.string().trim().min(32, "El secreto debe tener al menos 32 caracteres").max(256),
      })
      .parse(req.body);
    const ping = await setLink(req.userId, b.endpoint, b.secret);
    return { ...(await linkStatus(req.userId)), ping };
  }),
);

integrationsRouter.delete(
  "/jacr",
  authed(async (req) => {
    await unlink(req.userId);
    return linkStatus(req.userId);
  }),
);

integrationsRouter.post(
  "/jacr/resync",
  authed(async (req) => {
    const counts = await resync(req.userId);
    const sent = await dispatchPending(req.userId);
    return { counts, ...sent, status: await linkStatus(req.userId) };
  }),
);

integrationsRouter.post(
  "/jacr/dispatch",
  authed(async (req) => {
    const r = await dispatchPending(req.userId);
    return { ...r, status: await linkStatus(req.userId) };
  }),
);

/** Tarea diaria. Vercel Cron llama con "Authorization: Bearer <CRON_SECRET>". */
export const cronRouter = Router();
cronRouter.get(
  "/daily",
  authed(async (req) => {
    if (!config.cronSecret) throw new HttpError(503, "CRON_SECRET no está configurado");
    const given = Buffer.from(String(req.headers.authorization ?? ""));
    const expected = Buffer.from(`Bearer ${config.cronSecret}`);
    if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) throw new HttpError(401, "No autorizado");
    return dailyJob();
  }),
);
