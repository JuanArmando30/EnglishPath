import { Router } from "express";
import { z } from "zod";
import { db } from "../db/database.js";
import { config } from "../config.js";
import { HttpError, authed, requireAuth } from "../middleware/http.js";
import { VOCABULARY, lookupLocal, vocabById } from "../content/vocabulary.js";
import { LEVELS, levelIndex, type Level, type Question } from "../content/types.js";
import { gap, mcq } from "../content/helpers.js";
import { schedule, wordStatus } from "../services/srs.js";
import { gradeQuestion, publicQuestion } from "../services/scoring.js";
import { recordActivity } from "../services/activity.js";
import { explainWord } from "../services/ai.js";
import { getProfile } from "../services/progress.js";

export const vocabRouter = Router();
vocabRouter.use(requireAuth);

type Card = { word_id: string; ease: number; interval_days: number; repetitions: number; lapses: number; review_count: number; correct_count: number; due_at: string; last_reviewed: string | null };

function cards(userId: number) {
  return new Map((db.prepare("SELECT * FROM vocab_cards WHERE user_id=?").all(userId) as Card[]).map((c) => [c.word_id, c]));
}

vocabRouter.get(
  "/",
  authed((req) => {
    const c = cards(req.userId);
    return {
      categories: [...new Set(VOCABULARY.map((v) => v.category))].sort(),
      words: VOCABULARY.map((v) => ({ ...v, status: wordStatus(c.get(v.id)), due: c.get(v.id)?.due_at ?? null, inDeck: c.has(v.id) })),
    };
  }),
);

/** Sesión de repaso: tarjetas vencidas + nuevas del nivel del estudiante. */
vocabRouter.get(
  "/review",
  authed((req) => {
    const p = getProfile(req.userId);
    const due = db.prepare("SELECT word_id FROM vocab_cards WHERE user_id=? AND due_at <= datetime('now') ORDER BY due_at LIMIT 30").all(req.userId) as { word_id: string }[];
    const known = cards(req.userId);
    const maxIdx = levelIndex(p.overall_level);
    const newWords = VOCABULARY.filter((v) => !known.has(v.id) && levelIndex(v.level) <= maxIdx)
      .sort((a, b) => levelIndex(b.level) - levelIndex(a.level))
      .slice(0, Math.max(0, 10 - Math.min(10, due.length)));
    return {
      due: due.map((d) => vocabById.get(d.word_id)).filter(Boolean),
      new: newWords,
    };
  }),
);

vocabRouter.post(
  "/review",
  authed((req) => {
    const b = z.object({ wordId: z.string(), quality: z.number().int().min(0).max(5), durationSec: z.number().min(0).max(600).default(0) }).parse(req.body);
    const w = vocabById.get(b.wordId);
    if (!w) throw new HttpError(404, "Palabra no encontrada");
    const cur = cards(req.userId).get(b.wordId) ?? { ease: 2.5, interval_days: 0, repetitions: 0, lapses: 0, review_count: 0, correct_count: 0 };
    const next = schedule(cur, b.quality);
    const correct = b.quality >= 3 ? 1 : 0;
    db.prepare(
      `INSERT INTO vocab_cards (user_id, word_id, ease, interval_days, repetitions, lapses, review_count, correct_count, due_at, last_reviewed)
       VALUES (?,?,?,?,?,?,?,?, datetime('now', ?), datetime('now'))
       ON CONFLICT(user_id, word_id) DO UPDATE SET ease=excluded.ease, interval_days=excluded.interval_days, repetitions=excluded.repetitions,
         lapses=excluded.lapses, review_count=vocab_cards.review_count+1, correct_count=vocab_cards.correct_count+?, due_at=excluded.due_at, last_reviewed=excluded.last_reviewed`,
    ).run(req.userId, b.wordId, next.ease, next.interval_days, next.repetitions, next.lapses, 1, correct, `+${Math.round(next.interval_days * 86400)} seconds`, correct);
    // Cada repaso cuenta como tiempo de estudio
    db.prepare("INSERT INTO attempts (user_id, module, skill, content_id, level, score, correct, total, duration_sec, details) VALUES (?,?,?,?,?,?,?,?,?,?)").run(
      req.userId, "vocabulary", "vocabulary", `card:${w.id}`, w.level, correct * 100, correct, 1, b.durationSec, JSON.stringify({ quality: b.quality }),
    );
    const card = cards(req.userId).get(b.wordId)!;
    return { card, status: wordStatus(card), nextReviewDays: next.interval_days };
  }),
);

/** Recuperación activa: preguntas generadas desde el banco de palabras (significado + uso en contexto). */
const quizStore = new Map<string, { userId: number; level: Level; questions: Question[]; created: number }>();

vocabRouter.get(
  "/quiz",
  authed((req) => {
    const p = getProfile(req.userId);
    const level = (LEVELS as readonly string[]).includes(String(req.query.level)) ? (req.query.level as Level) : p.overall_level;
    const pool = VOCABULARY.filter((v) => v.level === level);
    const pick = [...pool].sort(() => Math.random() - 0.5).slice(0, 8);
    const questions: Question[] = pick.map((w, i) => {
      if (i % 2 === 0) {
        const ds = [...VOCABULARY.filter((v) => v.id !== w.id)].sort(() => Math.random() - 0.5).slice(0, 3).map((d) => d.word);
        const options = [w.word, ...ds].sort(() => Math.random() - 0.5);
        return mcq(`vq-${w.id}`, `Which word means: "${w.definition}"`, options, options.indexOf(w.word), `${w.word} = ${w.es}. ${w.definition}`, { focus: "vocabulary" });
      }
      const ex = w.examples.find((e) => e.toLowerCase().includes(w.word.toLowerCase()));
      if (ex) {
        const blanked = ex.replace(new RegExp(w.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), "___");
        return gap(`vq-${w.id}`, `${blanked}  (${w.es})`, [w.word], `"${w.word}" = ${w.es}. ${w.definition}`, { focus: "vocabulary" });
      }
      return gap(`vq-${w.id}`, `Escribe en inglés: "${w.es}"`, [w.word], `${w.word}: ${w.definition}`, { focus: "vocabulary" });
    });
    const id = `${req.userId}-${Date.now()}`;
    quizStore.set(id, { userId: req.userId, level, questions, created: Date.now() });
    for (const [k, v] of quizStore) if (Date.now() - v.created > 3 * 3600_000) quizStore.delete(k);
    return { quizId: id, level, questions: questions.map(publicQuestion) };
  }),
);

vocabRouter.post(
  "/quiz/:quizId",
  authed((req) => {
    const q = quizStore.get(String(req.params.quizId));
    if (!q || q.userId !== req.userId) throw new HttpError(404, "Quiz expirado. Genera uno nuevo.");
    quizStore.delete(String(req.params.quizId));
    const b = z.object({ answers: z.record(z.string(), z.union([z.string().max(200), z.number(), z.null()])), durationSec: z.number().min(0).max(7200).default(0) }).parse(req.body);
    const results = q.questions.map((qq) => gradeQuestion(qq, b.answers[qq.id]));
    const out = recordActivity({ userId: req.userId, module: "vocabulary", skill: "vocabulary", contentId: `quiz-${q.level}`, level: q.level, questions: q.questions, results, durationSec: b.durationSec, isAssessment: false });
    // Las palabras falladas vuelven pronto al mazo de repaso
    for (const r of results) {
      const wordId = r.questionId.replace(/^vq-/, "");
      if (!r.correct)
        db.prepare(
          `INSERT INTO vocab_cards (user_id, word_id, due_at) VALUES (?,?,datetime('now'))
           ON CONFLICT(user_id, word_id) DO UPDATE SET due_at=datetime('now'), repetitions=0`,
        ).run(req.userId, wordId);
    }
    return { ...out, results };
  }),
);

// ───────────────────────────── Diccionario ─────────────────────────────
const dictCache = new Map<string, unknown>();

vocabRouter.get(
  "/dictionary/:word",
  authed(async (req) => {
    const word = String(req.params.word).toLowerCase().replace(/[^a-z'\- ]/g, "").trim().slice(0, 40);
    if (!word) throw new HttpError(400, "Palabra inválida");
    const sentence = String(req.query.sentence ?? "").slice(0, 400);
    const local = lookupLocal(word);
    if (local) return { source: "local", word: local.word, ipa: local.ipa, translation: local.es, definition: local.definition, examples: local.examples, wordId: local.id };

    const p = getProfile(req.userId);
    if (config.aiEnabled) {
      try {
        const r = await explainWord(word, sentence, p.overall_level);
        return { source: "ai", word: r.word, ipa: r.ipa, translation: r.translation_es, definition: r.definition, meaningInContext: r.meaning_in_context, examples: r.examples };
      } catch {
        /* sigue con el diccionario externo */
      }
    }
    if (config.externalDictionary) {
      if (dictCache.has(word)) return dictCache.get(word);
      try {
        const resp = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, { signal: AbortSignal.timeout(5000) });
        if (resp.ok) {
          const data = (await resp.json()) as { word: string; phonetic?: string; phonetics?: { text?: string }[]; meanings: { partOfSpeech: string; definitions: { definition: string; example?: string }[] }[] }[];
          const e = data[0];
          const defs = e.meanings.flatMap((m) => m.definitions.map((d) => ({ pos: m.partOfSpeech, ...d })));
          const out = {
            source: "dictionaryapi.dev",
            word: e.word,
            ipa: e.phonetic ?? e.phonetics?.find((p) => p.text)?.text ?? "",
            translation: null,
            definition: defs[0] ? `(${defs[0].pos}) ${defs[0].definition}` : "",
            examples: defs.filter((d) => d.example).slice(0, 3).map((d) => d.example!),
            note: "Traducción al español no disponible sin IA configurada.",
          };
          dictCache.set(word, out);
          return out;
        }
      } catch {
        /* sin conexión */
      }
    }
    throw new HttpError(404, "No se encontró la palabra en el diccionario local ni en las fuentes externas disponibles.");
  }),
);
