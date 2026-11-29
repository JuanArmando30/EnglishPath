import { Router } from "express";
import { z } from "zod";
import { db, json } from "../db/database.js";
import { config } from "../config.js";
import { HttpError, authed, requireAuth } from "../middleware/http.js";
import { tutorStream, tutorSystemPrompt } from "../services/ai.js";
import { frequentErrors, getProfile } from "../services/progress.js";
import { enqueueTutorSessions } from "../services/integration.js";

export const tutorRouter = Router();
tutorRouter.use(requireAuth);

tutorRouter.get("/conversations", authed(async (req) => ({
  aiEnabled: config.aiEnabled,
  conversations: await db.all("SELECT id, title, mode, created_at FROM tutor_conversations WHERE user_id=? ORDER BY id DESC LIMIT 50", req.userId),
})));

tutorRouter.post(
  "/conversations",
  authed(async (req) => {
    const b = z.object({ title: z.string().trim().min(1).max(80).default("Nueva conversación") }).parse(req.body ?? {});
    const id = await db.insert("INSERT INTO tutor_conversations (user_id, title) VALUES (?,?)", req.userId, b.title);
    return { id, title: b.title };
  }),
);

async function ownConversation(userId: number, id: number) {
  const c = await db.get<{ id: number; title: string }>("SELECT * FROM tutor_conversations WHERE id=? AND user_id=?", Number.isFinite(id) ? id : 0, userId);
  if (!c) throw new HttpError(404, "Conversación no encontrada");
  return c;
}

tutorRouter.get(
  "/conversations/:id",
  authed(async (req) => {
    const c = await ownConversation(req.userId, Number(req.params.id));
    const messages = await db.all("SELECT id, role, content, created_at FROM tutor_messages WHERE conversation_id=? ORDER BY id", c.id);
    return { ...c, messages };
  }),
);

tutorRouter.delete(
  "/conversations/:id",
  authed(async (req) => {
    const c = await ownConversation(req.userId, Number(req.params.id));
    await db.run("DELETE FROM tutor_conversations WHERE id=?", c.id);
    return { ok: true };
  }),
);

/** Envía un mensaje y transmite la respuesta del tutor mediante Server-Sent Events. */
tutorRouter.post("/conversations/:id/messages", async (req, res, next) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const c = await ownConversation(userId, Number(req.params.id));
    const { content } = z.object({ content: z.string().trim().min(1, "Escribe un mensaje").max(6000) }).parse(req.body);
    if (!config.aiEnabled) throw new HttpError(503, "La IA no está configurada. Define GROQ_API_KEY en el archivo .env.", { code: "AI_NOT_CONFIGURED" });

    await db.run("INSERT INTO tutor_messages (conversation_id, role, content) VALUES (?,?,?)", c.id, "user", content);
    const count = (await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM tutor_messages WHERE conversation_id=?", c.id))!.n;
    if (count === 1) await db.run("UPDATE tutor_conversations SET title=? WHERE id=?", content.slice(0, 60), c.id);

    const history = (await db.all<{ role: "user" | "assistant"; content: string }>("SELECT role, content FROM tutor_messages WHERE conversation_id=? ORDER BY id DESC LIMIT 40", c.id)).reverse();
    const p = await getProfile(userId);
    const user = (await db.get<{ name: string }>("SELECT name FROM users WHERE id=?", userId))!;
    const system = tutorSystemPrompt({
      name: user.name, level: p.overall_level, goals: json<string[]>(p.goals, []),
      recurringErrors: (await frequentErrors(userId, 60, 5)).map((e) => `${e.category} (${e.count}x)`),
    });

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();
    let full = "";
    try {
      for await (const chunk of tutorStream(system, history)) {
        full += chunk;
        res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
      }
    } catch (e) {
      const msg = e instanceof HttpError ? e.message : "Error al generar la respuesta";
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
    }
    if (full) await db.run("INSERT INTO tutor_messages (conversation_id, role, content) VALUES (?,?,?)", c.id, "assistant", full);
    // El tiempo con el tutor cuenta como minutos de inglés en JACR (se envía la duración, nunca los mensajes)
    await enqueueTutorSessions(userId, c.id, { onlyLast: true }).catch(() => undefined);
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (e) {
    next(e);
  }
});
