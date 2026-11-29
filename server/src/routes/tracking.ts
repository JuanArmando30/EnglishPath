import { Router } from "express";
import { z } from "zod";
import { db, json } from "../db/database.js";
import { config } from "../config.js";
import { HttpError, authed, requireAuth } from "../middleware/http.js";
import { LEVELS, type Level, type Question } from "../content/types.js";
import { mcq } from "../content/helpers.js";
import { LEVEL_PLANS, ADVANCEMENT } from "../content/levels.js";
import { calendar, fullProgress, getProfile, streak, todayMinutes, vocabularyStats, grammarStats, skillProgress } from "../services/progress.js";
import { notifications, recommendations } from "../services/recommend.js";
import { learningPath, levelReadiness } from "../services/path.js";
import { startExam, submitExam, type ExamType } from "../services/exams.js";
import { generateReinforcement } from "../services/ai.js";
import { gradeQuestion, publicQuestion } from "../services/scoring.js";
import { recordActivity } from "../services/activity.js";
import { SKILLS } from "../content/types.js";

export const trackingRouter = Router();
trackingRouter.use(requireAuth);

trackingRouter.get(
  "/dashboard",
  authed((req) => {
    const p = getProfile(req.userId);
    const recent = db.prepare("SELECT id, module, content_id, level, score, created_at FROM attempts WHERE user_id=? AND module != 'vocabulary' ORDER BY id DESC LIMIT 6").all(req.userId);
    return {
      levels: { overall: p.overall_level, reading: p.reading_level, listening: p.listening_level, writing: p.writing_level, speaking: p.speaking_level },
      skills: Object.fromEntries(SKILLS.map((s) => [s, skillProgress(req.userId, s, p[`${s}_level`])])),
      streak: streak(req.userId),
      today: { minutes: todayMinutes(req.userId), goal: p.daily_minutes },
      vocabulary: vocabularyStats(req.userId),
      grammar: (({ mastered, developing, toLearn }) => ({ mastered, developing, toLearn }))(grammarStats(req.userId)),
      recommendations: recommendations(req.userId),
      calendar: calendar(req.userId, 120),
      recent,
      readiness: levelReadiness(req.userId, p.overall_level),
      aiEnabled: config.aiEnabled,
    };
  }),
);

trackingRouter.get("/notifications", authed((req) => notifications(req.userId)));
trackingRouter.get("/progress", authed((req) => fullProgress(req.userId)));
trackingRouter.get("/path", authed((req) => ({ current: getProfile(req.userId).overall_level, criteria: ADVANCEMENT, levels: learningPath(req.userId) })));
trackingRouter.get("/calendar", authed((req) => calendar(req.userId, 365)));

trackingRouter.get(
  "/history",
  authed((req) => {
    const b = z.object({ module: z.string().optional(), limit: z.coerce.number().int().min(1).max(200).default(50) }).parse(req.query);
    const rows = b.module
      ? db.prepare("SELECT id, module, skill, content_id, level, score, correct, total, duration_sec, is_assessment, created_at FROM attempts WHERE user_id=? AND module=? ORDER BY id DESC LIMIT ?").all(req.userId, b.module, b.limit)
      : db.prepare("SELECT id, module, skill, content_id, level, score, correct, total, duration_sec, is_assessment, created_at FROM attempts WHERE user_id=? ORDER BY id DESC LIMIT ?").all(req.userId, b.limit);
    return rows;
  }),
);

trackingRouter.get(
  "/errors",
  authed((req) => {
    const recent = db.prepare("SELECT id, skill, category, grammar_topic, original, correction, explanation, created_at FROM error_log WHERE user_id=? ORDER BY id DESC LIMIT 100").all(req.userId);
    return { aiEnabled: config.aiEnabled, recent };
  }),
);

// ───────────────────────────── Ejercicios personalizados a partir de errores ─────────────────────────────
trackingRouter.post(
  "/custom-exercises",
  authed(async (req) => {
    const b = z.object({ category: z.string().min(1).max(120) }).parse(req.body);
    const examples = db.prepare("SELECT original, correction FROM error_log WHERE user_id=? AND category=? ORDER BY id DESC LIMIT 8").all(req.userId, b.category) as { original: string | null; correction: string | null }[];
    if (!examples.length) throw new HttpError(404, "No hay errores registrados en esa categoría");
    const p = getProfile(req.userId);
    const gen = await generateReinforcement(b.category, examples, p.overall_level);
    const questions: Question[] = gen.questions
      .filter((q) => q.options.length >= 2 && q.answer_index >= 0 && q.answer_index < q.options.length)
      .map((q, i) => mcq(`c${i + 1}`, q.prompt, q.options, q.answer_index, q.explanation));
    const id = Number(db.prepare("INSERT INTO custom_exercises (user_id, category, payload) VALUES (?,?,?)").run(req.userId, b.category, JSON.stringify({ title: gen.title, explanation: gen.explanation, questions })).lastInsertRowid);
    return { id, category: b.category, title: gen.title, explanation: gen.explanation, questions: questions.map(publicQuestion) };
  }),
);

trackingRouter.get(
  "/custom-exercises",
  authed((req) => db.prepare("SELECT id, category, completed, created_at, json_extract(payload,'$.title') AS title FROM custom_exercises WHERE user_id=? ORDER BY id DESC LIMIT 30").all(req.userId)),
);

trackingRouter.get(
  "/custom-exercises/:id",
  authed((req) => {
    const r = db.prepare("SELECT * FROM custom_exercises WHERE id=? AND user_id=?").get(Number(req.params.id), req.userId) as { id: number; category: string; payload: string } | undefined;
    if (!r) throw new HttpError(404, "Ejercicio no encontrado");
    const pl = json<{ title: string; explanation: string; questions: Question[] }>(r.payload, { title: "", explanation: "", questions: [] });
    return { id: r.id, category: r.category, title: pl.title, explanation: pl.explanation, questions: pl.questions.map(publicQuestion) };
  }),
);

trackingRouter.post(
  "/custom-exercises/:id/submit",
  authed((req) => {
    const r = db.prepare("SELECT * FROM custom_exercises WHERE id=? AND user_id=?").get(Number(req.params.id), req.userId) as { id: number; category: string; payload: string } | undefined;
    if (!r) throw new HttpError(404, "Ejercicio no encontrado");
    const b = z.object({ answers: z.record(z.string(), z.union([z.number(), z.string(), z.null()])), durationSec: z.number().min(0).max(7200).default(0) }).parse(req.body);
    const pl = json<{ questions: Question[] }>(r.payload, { questions: [] });
    const results = pl.questions.map((q) => gradeQuestion(q, b.answers[q.id]));
    const p = getProfile(req.userId);
    const out = recordActivity({ userId: req.userId, module: "grammar", skill: "grammar", contentId: `custom-${r.id}`, level: p.overall_level, questions: pl.questions, results, durationSec: b.durationSec, isAssessment: false, details: { category: r.category } });
    db.prepare("UPDATE custom_exercises SET completed=1 WHERE id=?").run(r.id);
    return { ...out, results };
  }),
);

// ───────────────────────────── Evaluaciones ─────────────────────────────
trackingRouter.get(
  "/evaluations",
  authed((req) => {
    const p = getProfile(req.userId);
    const evaluations = (db.prepare("SELECT id, type, level, score, section_scores, passed, created_at FROM evaluations WHERE user_id=? ORDER BY created_at DESC LIMIT 100").all(req.userId) as { section_scores: string }[]).map((e) => ({
      ...e, section_scores: json(e.section_scores, {}),
    }));
    const certificates = db.prepare("SELECT id, level, code, created_at, evaluation_id FROM certificates WHERE user_id=? ORDER BY created_at").all(req.userId);
    return {
      currentLevel: p.overall_level,
      placementDone: Boolean(p.placement_done),
      readiness: levelReadiness(req.userId, p.overall_level),
      criteria: ADVANCEMENT,
      aiEnabled: config.aiEnabled,
      evaluations,
      certificates,
    };
  }),
);

trackingRouter.post(
  "/evaluations/start",
  authed((req) => {
    const b = z.object({ type: z.enum(["placement", "diagnostic", "progress", "level"]), level: z.enum(LEVELS).optional() }).parse(req.body);
    return startExam(req.userId, b.type as ExamType, b.level as Level | undefined);
  }),
);

trackingRouter.post(
  "/evaluations/:sessionId/submit",
  authed((req) => {
    const b = z
      .object({
        answers: z.record(z.string(), z.union([z.string().max(2000), z.number(), z.boolean(), z.null()])),
        writingText: z.string().max(6000).optional(),
        speakingTranscript: z.string().max(4000).optional(),
        durationSec: z.number().min(0).max(14400).default(0),
      })
      .parse(req.body);
    return submitExam(req.userId, Number(req.params.sessionId), b);
  }),
);

trackingRouter.get(
  "/evaluations/:id",
  authed((req) => {
    const e = db.prepare("SELECT * FROM evaluations WHERE id=? AND user_id=?").get(Number(req.params.id), req.userId) as { section_scores: string; report: string; level: Level | null } | undefined;
    if (!e) throw new HttpError(404, "Evaluación no encontrada");
    const cert = db.prepare("SELECT code, level, created_at FROM certificates WHERE evaluation_id=?").get(Number(req.params.id));
    const user = db.prepare("SELECT name FROM users WHERE id=?").get(req.userId);
    return { ...e, section_scores: json(e.section_scores, {}), report: json(e.report, {}), certificate: cert ?? null, user, plan: LEVEL_PLANS.find((p) => p.level === e.level) ?? null };
  }),
);
