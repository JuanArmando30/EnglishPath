import { Router } from "express";
import { z } from "zod";
import { db } from "../db/database.js";
import { config } from "../config.js";
import { HttpError, authed, requireAuth } from "../middleware/http.js";
import { READINGS, readingById } from "../content/reading.js";
import { LISTENINGS, listeningById } from "../content/listening.js";
import { GRAMMAR, grammarById } from "../content/grammar.js";
import type { Level, Question, Skill } from "../content/types.js";
import { gradeQuestion, publicQuestion, type GradeResult } from "../services/scoring.js";
import { recordActivity, saveEvaluation } from "../services/activity.js";
import { tx } from "../db/database.js";
import { gradeOpenAnswers } from "../services/ai.js";
import { computeStatus, getEvidence, MASTERY_RULES } from "../services/mastery.js";
import { recommendedLevel } from "../services/path.js";

export const learningRouter = Router();
learningRouter.use(requireAuth);

const SubmitSchema = z.object({
  answers: z.record(z.string(), z.union([z.string().max(4000), z.number(), z.boolean(), z.null()])),
  durationSec: z.number().min(0).max(7200).default(0),
});

async function bestScores(userId: number, module: string) {
  const rows = await db.all<{ content_id: string; best: number | null; attempts: number; last: string }>(
    "SELECT content_id, MAX(score) AS best, COUNT(*) AS attempts, MAX(created_at) AS last FROM attempts WHERE user_id=? AND module=? GROUP BY content_id", userId, module,
  );
  return new Map(rows.map((r) => [r.content_id, r]));
}

/** Corrige preguntas; las abiertas se evalúan con IA si está configurada, si no quedan como autoevaluación. */
async function gradeAll(questions: Question[], answers: Record<string, unknown>, level: Level, context: string) {
  const results: GradeResult[] = questions.map((q) => gradeQuestion(q, answers[q.id]));
  const openItems = questions
    .filter((q): q is Extract<Question, { kind: "open" }> => q.kind === "open")
    .filter((q) => typeof answers[q.id] === "string" && String(answers[q.id]).trim().length > 0);
  let openNote: string | null = null;
  if (openItems.length) {
    if (config.aiEnabled) {
      try {
        const { grades } = await gradeOpenAnswers(openItems.map((q) => ({ id: q.id, question: q.prompt, reference: q.reference, answer: String(answers[q.id]), context })), level);
        for (const g of grades) {
          const r = results.find((x) => x.questionId === g.id);
          if (r) {
            const s = Math.max(0, Math.min(100, g.score)) / 100;
            r.score = s;
            r.correct = s >= 0.6;
            r.feedback = g.feedback;
          }
        }
      } catch (e) {
        openNote = e instanceof HttpError ? e.message : "No se pudo evaluar la respuesta abierta.";
      }
    } else openNote = "Las respuestas abiertas no se puntúan porque la IA no está configurada. Compara tu respuesta con la respuesta modelo (autoevaluación).";
  }
  return { results, openNote };
}

async function activityList<T extends { id: string; level: Level; title: string }>(userId: number, items: T[], module: string, skill: Skill, extra: (t: T) => object) {
  const best = await bestScores(userId, module);
  const rec = await recommendedLevel(userId, skill);
  return {
    recommendedLevel: rec.level,
    reinforcement: rec.reinforcement,
    items: items.map((t) => ({ id: t.id, level: t.level, title: t.title, ...extra(t), best: best.get(t.id)?.best ?? null, attempts: best.get(t.id)?.attempts ?? 0, recommended: t.level === rec.level })),
  };
}

// ───────────────────────────── Reading ─────────────────────────────
learningRouter.get("/reading", authed((req) => activityList(req.userId, READINGS, "reading", "reading", (r) => ({ genre: r.genre, topic: r.topic, words: r.text.split(/\s+/).length }))));

learningRouter.get(
  "/reading/:id",
  authed((req) => {
    const r = readingById.get(String(req.params.id));
    if (!r) throw new HttpError(404, "Lectura no encontrada");
    return { id: r.id, level: r.level, title: r.title, genre: r.genre, topic: r.topic, text: r.text, questions: r.questions.map(publicQuestion), aiEnabled: config.aiEnabled };
  }),
);

learningRouter.post(
  "/reading/:id/submit",
  authed(async (req) => {
    const r = readingById.get(String(req.params.id));
    if (!r) throw new HttpError(404, "Lectura no encontrada");
    const body = SubmitSchema.parse(req.body);
    const { results, openNote } = await gradeAll(r.questions, body.answers, r.level, r.text);
    const out = await recordActivity({ userId: req.userId, module: "reading", skill: "reading", contentId: r.id, level: r.level, questions: r.questions, results, durationSec: body.durationSec, isAssessment: false });
    return { ...out, results, openNote };
  }),
);

// ───────────────────────────── Listening ─────────────────────────────
const enc = (s: string) => Buffer.from(s, "utf8").toString("base64");

learningRouter.get("/listening", authed((req) => activityList(req.userId, LISTENINGS, "listening", "listening", (l) => ({ accent: l.accent, context: l.context }))));

learningRouter.get(
  "/listening/:id",
  authed((req) => {
    const l = listeningById.get(String(req.params.id));
    if (!l) throw new HttpError(404, "Audio no encontrado");
    // La transcripción no se muestra antes de terminar: se envía codificada solo para la síntesis de voz.
    return { id: l.id, level: l.level, title: l.title, accent: l.accent, context: l.context, audioUrl: l.audioUrl ?? null, audio: enc(JSON.stringify(l.lines)), questions: l.questions.map(publicQuestion) };
  }),
);

learningRouter.post(
  "/listening/:id/submit",
  authed(async (req) => {
    const l = listeningById.get(String(req.params.id));
    if (!l) throw new HttpError(404, "Audio no encontrado");
    const body = SubmitSchema.parse(req.body);
    const transcript = l.lines.map((x) => `${x.speaker}: ${x.text}`).join("\n");
    const { results, openNote } = await gradeAll(l.questions, body.answers, l.level, transcript);
    const out = await recordActivity({ userId: req.userId, module: "listening", skill: "listening", contentId: l.id, level: l.level, questions: l.questions, results, durationSec: body.durationSec, isAssessment: false });
    return { ...out, results, openNote, transcript: l.lines };
  }),
);

// ───────────────────────────── Grammar ─────────────────────────────
learningRouter.get(
  "/grammar",
  authed(async (req) => {
    const rows = await db.all<{ item_id: string; status: string; evidence_count: number; recent_avg: number }>(
      "SELECT item_id, status, evidence_count, recent_avg FROM mastery WHERE user_id=? AND item_type='grammar'", req.userId,
    );
    const m = new Map(rows.map((r) => [r.item_id, r]));
    return GRAMMAR.map((g) => ({
      id: g.id, level: g.level, title: g.title, summary: g.summary,
      status: m.get(g.id)?.status ?? "to_learn", evidence: m.get(g.id)?.evidence_count ?? 0, recentAvg: Math.round(m.get(g.id)?.recent_avg ?? 0),
    }));
  }),
);

async function masteryInfo(userId: number, topicId: string) {
  const ev = await getEvidence(userId, "grammar", topicId);
  const st = computeStatus(ev);
  return { status: st.status, recentAvg: Math.round(st.recentAvg), pending: st.status === "mastered" ? [] : st.reasons, evidence: ev, rules: MASTERY_RULES };
}

learningRouter.get(
  "/grammar/:id",
  authed(async (req) => {
    const g = grammarById.get(String(req.params.id));
    if (!g) throw new HttpError(404, "Tema no encontrado");
    const { exercises, quiz, ...lesson } = g;
    return { ...lesson, exercises: exercises.map(publicQuestion), quizCount: quiz.length, mastery: await masteryInfo(req.userId, g.id) };
  }),
);

learningRouter.post(
  "/grammar/:id/practice",
  authed(async (req) => {
    const g = grammarById.get(String(req.params.id));
    if (!g) throw new HttpError(404, "Tema no encontrado");
    const body = SubmitSchema.parse(req.body);
    const results = g.exercises.map((q) => gradeQuestion(q, body.answers[q.id]));
    const out = await recordActivity({ userId: req.userId, module: "grammar", skill: "grammar", contentId: g.id, level: g.level, questions: g.exercises, results, durationSec: body.durationSec, isAssessment: false });
    return { ...out, results, mastery: await masteryInfo(req.userId, g.id) };
  }),
);

learningRouter.get(
  "/grammar/:id/quiz",
  authed((req) => {
    const g = grammarById.get(String(req.params.id));
    if (!g) throw new HttpError(404, "Tema no encontrado");
    return { id: g.id, title: g.title, level: g.level, questions: g.quiz.map(publicQuestion) };
  }),
);

learningRouter.post(
  "/grammar/:id/quiz",
  authed(async (req) => {
    const g = grammarById.get(String(req.params.id));
    if (!g) throw new HttpError(404, "Tema no encontrado");
    const body = SubmitSchema.parse(req.body);
    const results = g.quiz.map((q) => gradeQuestion(q, body.answers[q.id]));
    const out = await tx(async () => {
      const o = await recordActivity({ userId: req.userId, module: "grammar", skill: "grammar", contentId: g.id, level: g.level, questions: g.quiz, results, durationSec: body.durationSec, isAssessment: true, details: { kind: "unit-quiz" } });
      await saveEvaluation({
        userId: req.userId, type: "unit", level: g.level, score: o.score, sectionScores: { grammar: o.score },
        passed: (o.score ?? 0) >= MASTERY_RULES.assessmentMinScore, report: { topic: g.id, title: g.title },
      });
      return o;
    });
    return { ...out, results, mastery: await masteryInfo(req.userId, g.id) };
  }),
);
