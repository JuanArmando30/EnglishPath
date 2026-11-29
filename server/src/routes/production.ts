import { Router } from "express";
import { z } from "zod";
import { db, tx, json } from "../db/database.js";
import { config } from "../config.js";
import { HttpError, authed, requireAuth } from "../middleware/http.js";
import { GRAMMAR } from "../content/grammar.js";
import { ORDER_EXERCISES, WRITING_PROMPTS, writingById } from "../content/writing.js";
import { SPEAKING, speakingById } from "../content/speaking.js";
import { LEVELS, type Level, type Question } from "../content/types.js";
import { order } from "../content/helpers.js";
import { gradeQuestion, publicQuestion, wordAccuracy } from "../services/scoring.js";
import { recordActivity } from "../services/activity.js";
import { correctWriting, roleplayTurn, speakingFeedback } from "../services/ai.js";
import { getProfile } from "../services/progress.js";
import { recommendedLevel } from "../services/path.js";

export const productionRouter = Router();
productionRouter.use(requireAuth);

const topicTitle = (id: string) => GRAMMAR.find((g) => g.id === id)?.title;

/** Grabaciones con audio que se conservan por ejercicio (las anteriores conservan transcripción y métricas). */
export const AUDIO_KEEP_PER_EXERCISE = 5;

// ───────────────────────────── Writing ─────────────────────────────
productionRouter.get(
  "/writing",
  authed(async (req) => {
    const subs = await db.all<{ prompt_id: string; best: number | null; n: number }>("SELECT prompt_id, MAX(score) AS best, COUNT(*) AS n FROM writing_submissions WHERE user_id=? GROUP BY prompt_id", req.userId);
    const m = new Map(subs.map((s) => [s.prompt_id, s]));
    const rec = await recommendedLevel(req.userId, "writing");
    return {
      aiEnabled: config.aiEnabled,
      recommendedLevel: rec.level,
      reinforcement: rec.reinforcement,
      prompts: WRITING_PROMPTS.map((w) => ({ ...w, best: m.get(w.id)?.best ?? null, attempts: m.get(w.id)?.n ?? 0, recommended: w.level === rec.level })),
      orderLevels: LEVELS.filter((l) => ORDER_EXERCISES.some((o) => o.level === l)),
    };
  }),
);

function orderQuestions(level: Level): Question[] {
  return ORDER_EXERCISES.filter((o) => o.level === level).map((o) => ({
    ...order(o.id, o.answer, `Traducción: "${o.translation}"`, { topic: o.topic, focus: "grammar" }),
    prompt: `Ordena las palabras: "${o.translation}"`,
  }));
}

productionRouter.get(
  "/writing/order/:level",
  authed((req) => {
    const level = String(req.params.level) as Level;
    if (!LEVELS.includes(level)) throw new HttpError(400, "Nivel inválido");
    return { level, questions: orderQuestions(level).map(publicQuestion) };
  }),
);

productionRouter.post(
  "/writing/order/:level",
  authed(async (req) => {
    const level = String(req.params.level) as Level;
    if (!LEVELS.includes(level)) throw new HttpError(400, "Nivel inválido");
    const b = z.object({ answers: z.record(z.string(), z.string().max(500).nullable()), durationSec: z.number().min(0).max(7200).default(0) }).parse(req.body);
    const qs = orderQuestions(level);
    const results = qs.map((q) => gradeQuestion(q, b.answers[q.id]));
    const out = await recordActivity({ userId: req.userId, module: "writing", skill: "writing", contentId: `order-${level}`, level, questions: qs, results, durationSec: b.durationSec, isAssessment: false, competencyScores: {} });
    return { ...out, results };
  }),
);

productionRouter.get(
  "/writing/:id",
  authed(async (req) => {
    const w = writingById.get(String(req.params.id));
    if (!w) throw new HttpError(404, "Tarea no encontrada");
    const history = await db.all("SELECT id, score, created_at, substr(text,1,140) AS preview FROM writing_submissions WHERE user_id=? AND prompt_id=? ORDER BY created_at DESC, id DESC", req.userId, w.id);
    return { ...w, aiEnabled: config.aiEnabled, history };
  }),
);

productionRouter.post(
  "/writing/:id/submit",
  authed(async (req) => {
    const w = writingById.get(String(req.params.id));
    if (!w) throw new HttpError(404, "Tarea no encontrada");
    const b = z.object({ text: z.string().trim().min(1, "Escribe tu texto").max(6000), durationSec: z.number().min(0).max(7200).default(0) }).parse(req.body);
    const words = b.text.split(/\s+/).filter(Boolean).length;
    if (words < Math.ceil(w.minWords * 0.6)) throw new HttpError(400, `Tu texto tiene ${words} palabras. Escribe al menos ${w.minWords} para poder evaluarlo.`);
    const fb = await correctWriting({ text: b.text, instructions: w.instructions, level: w.level, type: w.type });
    const score = Math.round(Math.max(0, Math.min(100, fb.overall_score)));
    const crit = fb.criteria;
    const competencyScores = Object.fromEntries(Object.entries(crit).map(([k, v]) => [`writing:${w.level}:${k}`, Math.max(0, Math.min(100, v.score))]));
    const { out, subId } = await tx(async () => {
      const o = await recordActivity({
        userId: req.userId, module: "writing", skill: "writing", contentId: w.id, level: w.level, score, durationSec: b.durationSec, isAssessment: false,
        details: { words }, competencyScores,
        errors: fb.errors.map((e) => ({ category: (e.grammar_topic && topicTitle(e.grammar_topic)) || `Writing: ${e.category}`, grammarTopic: e.grammar_topic && topicTitle(e.grammar_topic) ? e.grammar_topic : null, original: e.original, correction: e.correction, explanation: e.explanation })),
      });
      // Los errores gramaticales detectados también son evidencia (práctica) del tema
      const id = await db.insert("INSERT INTO writing_submissions (user_id, prompt_id, text, feedback, score, attempt_id) VALUES (?,?,?,?,?,?)", req.userId, w.id, b.text, JSON.stringify(fb), score, o.attemptId);
      return { out: o, subId: id };
    });
    return { ...out, submissionId: subId, feedback: fb, words };
  }),
);

productionRouter.get(
  "/writing-submissions/:sid",
  authed(async (req) => {
    const s = await db.get<{ feedback: string }>("SELECT * FROM writing_submissions WHERE id=? AND user_id=?", Number(req.params.sid) || 0, req.userId);
    if (!s) throw new HttpError(404, "Entrega no encontrada");
    return { ...s, feedback: json(s.feedback, null) };
  }),
);

// ───────────────────────────── Speaking ─────────────────────────────
productionRouter.get(
  "/speaking",
  authed(async (req) => {
    const rows = await db.all<{ content_id: string; best: number | null; n: number }>("SELECT content_id, MAX(score) AS best, COUNT(*) AS n FROM attempts WHERE user_id=? AND module='speaking' GROUP BY content_id", req.userId);
    const m = new Map(rows.map((r) => [r.content_id, r]));
    const rec = await recommendedLevel(req.userId, "speaking");
    return {
      aiEnabled: config.aiEnabled,
      recommendedLevel: rec.level,
      reinforcement: rec.reinforcement,
      items: SPEAKING.map((s) => ({ id: s.id, level: s.level, type: s.type, title: s.title, best: m.get(s.id)?.best ?? null, attempts: m.get(s.id)?.n ?? 0, recommended: s.level === rec.level, needsAI: s.type === "roleplay" })),
    };
  }),
);

productionRouter.get(
  "/speaking/:id",
  authed(async (req) => {
    const s = speakingById.get(String(req.params.id));
    if (!s) throw new HttpError(404, "Ejercicio no encontrado");
    const recordings = await db.all<{ metrics: string; feedback: string }>(
      "SELECT id, transcript, metrics, feedback, created_at, audio IS NOT NULL AS has_audio FROM speaking_recordings WHERE user_id=? AND exercise_id=? ORDER BY created_at DESC, id DESC LIMIT 20",
      req.userId, s.id,
    );
    return { ...s, aiEnabled: config.aiEnabled, recordings: recordings.map((r) => ({ ...r, metrics: json(r.metrics, {}), feedback: json(r.feedback, null) })) };
  }),
);

productionRouter.get("/speaking/recordings/:rid/audio", requireAuth, async (req, res, next) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const r = await db.get<{ audio: Uint8Array | null; audio_mime: string | null }>("SELECT audio, audio_mime FROM speaking_recordings WHERE id=? AND user_id=?", Number(req.params.rid) || 0, userId);
    if (!r?.audio) throw new HttpError(404, "Grabación no encontrada");
    res.setHeader("Content-Type", r.audio_mime ?? "audio/webm");
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.send(Buffer.from(r.audio));
  } catch (e) {
    next(e);
  }
});

const SpeakingSubmit = z.object({
  transcript: z.string().max(10000).default(""),
  /** índice de la pregunta (qa) o palabra (pronunciation) cuando aplica */
  part: z.number().int().min(0).max(50).optional(),
  // ~3 MB de audio: cabe en el límite de 4,5 MB por petición de las funciones de Vercel
  audioBase64: z.string().max(4_000_000, "La grabación es demasiado larga (máximo unos 3 minutos)").optional(),
  audioMime: z.string().max(60).optional(),
  durationSec: z.number().min(0).max(1800).default(0),
  speechSeconds: z.number().min(0).max(1800).optional(),
  recognitionAvailable: z.boolean().default(true),
  /** role-play: turnos de la conversación */
  conversation: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(2000) })).max(60).optional(),
});

productionRouter.post(
  "/speaking/:id/submit",
  authed(async (req) => {
    const s = speakingById.get(String(req.params.id));
    if (!s) throw new HttpError(404, "Ejercicio no encontrado");
    const b = SpeakingSubmit.parse(req.body);
    const transcript =
      s.type === "roleplay" ? (b.conversation ?? []).filter((m) => m.role === "user").map((m) => m.content).join(" ") : b.transcript.trim();
    const words = transcript.split(/\s+/).filter(Boolean).length;
    const speechSecs = b.speechSeconds ?? b.durationSec;
    const metrics: Record<string, unknown> = {
      words,
      durationSec: Math.round(b.durationSec),
      wordsPerMinute: speechSecs > 3 && words > 0 ? Math.round((words / speechSecs) * 60) : null,
      recognitionAvailable: b.recognitionAvailable,
    };
    const notAssessed: string[] = [];
    let score: number | null = null;
    let feedback: Record<string, unknown> = {};
    const competencyScores: Record<string, number> = {};

    if (!b.recognitionAvailable || !transcript) {
      notAssessed.push("Pronunciación, fluidez y contenido: el navegador no ofreció reconocimiento de voz o no se detectó habla. La grabación se guardó para que puedas escucharla y compararla.");
    } else if (s.type === "read_aloud" || s.type === "pronunciation") {
      const target = s.type === "read_aloud" ? s.target! : b.part !== undefined && s.words![b.part] ? s.words![b.part] : s.words!.join(" ");
      const used = wordAccuracy(target, transcript);
      score = Math.round(used.accuracy * 100);
      metrics.intelligibility = score;
      metrics.missingWords = used.missing;
      competencyScores[`speaking:${s.level}:intelligibility`] = score;
      feedback.pronunciation = {
        score,
        method: "Coincidencia entre el texto esperado y lo que reconoció el sistema de voz del navegador.",
        comment: used.missing.length
          ? `El reconocedor no captó o entendió distinto: ${used.missing.join(", ")}. Escucha el modelo y repite esas palabras despacio.`
          : "El reconocedor entendió todo el texto. ¡Muy buena inteligibilidad!",
        limitation: "Mide inteligibilidad, no acento ni entonación. Un reconocedor puede fallar por ruido o micrófono.",
      };
      if (typeof metrics.wordsPerMinute === "number" && s.type === "read_aloud") {
        const wpm = metrics.wordsPerMinute;
        feedback.fluency = { wordsPerMinute: wpm, comment: wpm < 80 ? "Ritmo lento: practica leyendo frases completas sin detenerte palabra por palabra." : wpm > 180 ? "Ritmo muy rápido: haz pausas en comas y puntos para mayor claridad." : "Ritmo adecuado (80–180 palabras por minuto en lectura).", limitation: "Estimación a partir de la duración total de la grabación; no detecta pausas internas." };
      }
    } else {
      // qa / describe / roleplay → contenido evaluado con IA
      const task =
        s.type === "qa" ? `Answer the question: "${s.questions![b.part ?? 0]}"` : s.type === "describe" ? `Describe this scene: ${s.scene!.description}` : `Role-play. ${s.roleplay!.setting}. Goal: ${s.roleplay!.goal}`;
      if (!config.aiEnabled) {
        notAssessed.push("Gramática, vocabulario, construcción y claridad: requieren la IA configurada. Tu transcripción y grabación quedaron guardadas.");
      } else {
        const fb = await speakingFeedback({ task, transcript, level: s.level, metrics });
        feedback = { ...fb };
        const crit = { grammar: fb.grammar, vocabulary: fb.vocabulary, sentence_construction: fb.sentence_construction, clarity: fb.clarity };
        const scored = Object.entries(crit).filter(([, v]) => typeof v.score === "number");
        for (const [k, v] of scored) competencyScores[`speaking:${s.level}:${k}`] = Math.max(0, Math.min(100, v.score!));
        for (const [k, v] of Object.entries(crit)) if (v.score === null) notAssessed.push(`${k}: ${v.comment}`);
        score = scored.length ? Math.round(scored.reduce((a, [, v]) => a + (v.score ?? 0), 0) / scored.length) : null;
      }
      notAssessed.push("Pronunciación y acento: no se evalúan en respuestas libres porque solo se dispone de la transcripción automática.");
      if (typeof metrics.wordsPerMinute === "number")
        feedback.fluency = { wordsPerMinute: metrics.wordsPerMinute, comment: "Velocidad aproximada del habla espontánea (referencia: 100–150 ppm en conversación).", limitation: "Estimación: incluye silencios de la grabación." };
    }

    const errors = Array.isArray((feedback as { errors?: unknown[] }).errors)
      ? ((feedback as { errors: { original: string; correction: string; explanation: string; grammar_topic: string }[] }).errors).map((e) => ({
          category: (e.grammar_topic && topicTitle(e.grammar_topic)) || "Speaking: gramática oral",
          grammarTopic: e.grammar_topic && topicTitle(e.grammar_topic) ? e.grammar_topic : null,
          original: e.original, correction: e.correction, explanation: e.explanation,
        }))
      : [];
    const audio = b.audioBase64 ? Buffer.from(b.audioBase64, "base64") : null;
    const { out, recId } = await tx(async () => {
      const o = await recordActivity({
        userId: req.userId, module: "speaking", skill: "speaking", contentId: s.id, level: s.level, score, durationSec: b.durationSec, isAssessment: false,
        details: { transcript, part: b.part ?? null }, competencyScores, errors,
      });
      const id = await db.insert(
        "INSERT INTO speaking_recordings (user_id, exercise_id, target_text, transcript, audio, audio_mime, metrics, feedback, attempt_id) VALUES (?,?,?,?,?,?,?,?,?)",
        req.userId, s.id, s.target ?? s.questions?.[b.part ?? 0] ?? s.words?.[b.part ?? 0] ?? null, transcript, audio, b.audioMime ?? null,
        JSON.stringify({ ...metrics, score }), JSON.stringify({ ...feedback, notAssessed }), o.attemptId,
      );
      // Retención: solo las grabaciones más recientes conservan el audio (la base gratuita tiene 1 GB)
      await db.run(
        `UPDATE speaking_recordings SET audio=NULL, audio_mime=NULL
         WHERE user_id=? AND exercise_id=? AND audio IS NOT NULL AND id NOT IN (
           SELECT id FROM speaking_recordings WHERE user_id=? AND exercise_id=? AND audio IS NOT NULL ORDER BY id DESC LIMIT ?)`,
        req.userId, s.id, req.userId, s.id, AUDIO_KEEP_PER_EXERCISE,
      );
      return { out: o, recId: id };
    });
    return { ...out, recordingId: recId, metrics, feedback, notAssessed, transcript };
  }),
);

productionRouter.post(
  "/speaking/:id/roleplay",
  authed(async (req) => {
    const s = speakingById.get(String(req.params.id));
    if (!s?.roleplay) throw new HttpError(404, "Juego de rol no encontrado");
    const b = z.object({ history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(2000) })).min(1).max(60) }).parse(req.body);
    const p = await getProfile(req.userId);
    const level = p.speaking_level ?? s.level;
    return roleplayTurn({ scenario: s.roleplay, history: b.history, level });
  }),
);
