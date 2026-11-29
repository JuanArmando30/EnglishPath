import { Router } from "express";
import { z } from "zod";
import { db, json } from "../db/database.js";
import { config } from "../config.js";
import { HttpError, authed, requireAuth } from "../middleware/http.js";
import { tutorStream, tutorSystemPrompt } from "../services/ai.js";
import { frequentErrors, getProfile } from "../services/progress.js";

export const tutorRouter = Router();
tutorRouter.use(requireAuth);

tutorRouter.get("/conversations", authed((req) => ({
  aiEnabled: config.aiEnabled,
  conversations: db.prepare("SELECT id, title, mode, created_at FROM tutor_conversations WHERE user_id=? ORDER BY id DESC LIMIT 50").all(req.userId),
})));

tutorRouter.post(
  "/conversations",
  authed((req) => {
    const b = z.object({ title: z.string().trim().min(1).max(80).default("Nueva conversación") }).parse(req.body ?? {});
    const id = Number(db.prepare("INSERT INTO tutor_conversations (user_id, title) VALUES (?,?)").run(req.userId, b.title).lastInsertRowid);
    return { id, title: b.title };
  }),
);

function ownConversation(userId: number, id: number) {
  const c = db.prepare("SELECT * FROM tutor_conversations WHERE id=? AND user_id=?").get(id, userId);
  if (!c) throw new HttpError(404, "Conversación no encontrada");
  return c as { id: number; title: string };
}

tutorRouter.get(
  "/conversations/:id",
  authed((req) => {
    const c = ownConversation(req.userId, Number(req.params.id));
    const messages = db.prepare("SELECT id, role, content, created_at FROM tutor_messages WHERE conversation_id=? ORDER BY id").all(c.id);
    return { ...c, messages };
  }),
);

tutorRouter.delete(
  "/conversations/:id",
  authed((req) => {
    const c = ownConversation(req.userId, Number(req.params.id));
    db.prepare("DELETE FROM tutor_conversations WHERE id=?").run(c.id);
    return { ok: true };
  }),
);

/** Envía un mensaje y transmite la respuesta del tutor mediante Server-Sent Events. */
tutorRouter.post("/conversations/:id/messages", async (req, res, next) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const c = ownConversation(userId, Number(req.params.id));
    const { content } = z.object({ content: z.string().trim().min(1, "Escribe un mensaje").max(6000) }).parse(req.body);
    if (!config.aiEnabled) throw new HttpError(503, "La IA no está configurada. Define GROQ_API_KEY en el archivo .env.", { code: "AI_NOT_CONFIGURED" });

    db.prepare("INSERT INTO tutor_messages (conversation_id, role, content) VALUES (?,?,?)").run(c.id, "user", content);
    const count = (db.prepare("SELECT COUNT(*) AS n FROM tutor_messages WHERE conversation_id=?").get(c.id) as { n: number }).n;
    if (count === 1) db.prepare("UPDATE tutor_conversations SET title=? WHERE id=?").run(content.slice(0, 60), c.id);

    const history = (db.prepare("SELECT role, content FROM tutor_messages WHERE conversation_id=? ORDER BY id DESC LIMIT 40").all(c.id) as { role: "user" | "assistant"; content: string }[]).reverse();
    const p = getProfile(userId);
    const user = db.prepare("SELECT name FROM users WHERE id=?").get(userId) as { name: string };
    const system = tutorSystemPrompt({
      name: user.name, level: p.overall_level, goals: json<string[]>(p.goals, []),
      recurringErrors: frequentErrors(userId, 60, 5).map((e) => `${e.category} (${e.count}x)`),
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
    if (full) db.prepare("INSERT INTO tutor_messages (conversation_id, role, content) VALUES (?,?,?)").run(c.id, "assistant", full);
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (e) {
    next(e);
  }
});
