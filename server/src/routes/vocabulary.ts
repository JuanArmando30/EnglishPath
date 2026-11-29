import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { db, tx, json } from "../db/database.js";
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
import { enqueueAttempt, enqueueWordStatus } from "../services/integration.js";

export const vocabRouter = Router();
vocabRouter.use(requireAuth);

type Card = { word_id: string; ease: number; interval_days: number; repetitions: number; lapses: number; review_count: number; correct_count: number; due_at: string; last_reviewed: string | null };

async function cards(userId: number) {
  return new Map((await db.all<Card>("SELECT * FROM vocab_cards WHERE user_id=?", userId)).map((c) => [c.word_id, c]));
}
async function card(userId: number, wordId: string) {
  return db.get<Card>("SELECT * FROM vocab_cards WHERE user_id=? AND word_id=?", userId, wordId);
}

/** Si el estado de dominio de la palabra cambió, lo registra para JACR ("palabras aprendidas" con fecha real). */
async function trackStatus(userId: number, wordId: string, before: ReturnType<typeof wordStatus>) {
  const after = wordStatus(await card(userId, wordId));
  if (after !== before) await enqueueWordStatus(userId, wordId, before, after, new Date().toISOString());
}

vocabRouter.get(
  "/",
  authed(async (req) => {
    const c = await cards(req.userId);
    return {
      categories: [...new Set(VOCABULARY.map((v) => v.category))].sort(),
      words: VOCABULARY.map((v) => ({ ...v, status: wordStatus(c.get(v.id)), due: c.get(v.id)?.due_at ?? null, inDeck: c.has(v.id) })),
    };
  }),
);

/** Sesión de repaso: tarjetas vencidas + nuevas del nivel del estudiante. */
vocabRouter.get(
  "/review",
  authed(async (req) => {
    const p = await getProfile(req.userId);
    const due = await db.all<{ word_id: string }>("SELECT word_id FROM vocab_cards WHERE user_id=? AND due_at <= now() ORDER BY due_at LIMIT 30", req.userId);
    const known = await cards(req.userId);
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
  authed(async (req) => {
    const b = z.object({ wordId: z.string(), quality: z.number().int().min(0).max(5), durationSec: z.number().min(0).max(600).default(0) }).parse(req.body);
    const w = vocabById.get(b.wordId);
    if (!w) throw new HttpError(404, "Palabra no encontrada");
    return tx(async () => {
      const prev = await card(req.userId, b.wordId);
      const before = wordStatus(prev);
      const cur = prev ?? { ease: 2.5, interval_days: 0, repetitions: 0, lapses: 0, review_count: 0, correct_count: 0 };
      const next = schedule(cur, b.quality);
      const correct = b.quality >= 3 ? 1 : 0;
      await db.run(
        `INSERT INTO vocab_cards (user_id, word_id, ease, interval_days, repetitions, lapses, review_count, correct_count, due_at, last_reviewed)
         VALUES (?,?,?,?,?,?,1,?, now() + make_interval(secs => ?), now())
         ON CONFLICT (user_id, word_id) DO UPDATE SET ease=excluded.ease, interval_days=excluded.interval_days, repetitions=excluded.repetitions,
           lapses=excluded.lapses, review_count=vocab_cards.review_count+1, correct_count=vocab_cards.correct_count+excluded.correct_count,
           due_at=excluded.due_at, last_reviewed=excluded.last_reviewed`,
        req.userId, b.wordId, next.ease, next.interval_days, next.repetitions, next.lapses, correct, Math.round(next.interval_days * 86400),
      );
      // Cada repaso cuenta como tiempo de estudio
      const attemptId = await db.insert(
        "INSERT INTO attempts (user_id, module, skill, content_id, level, score, correct, total, duration_sec, details) VALUES (?,?,?,?,?,?,?,?,?,?)",
        req.userId, "vocabulary", "vocabulary", `card:${w.id}`, w.level, correct * 100, correct, 1, Math.round(b.durationSec), JSON.stringify({ quality: b.quality }),
      );
      await enqueueAttempt(req.userId, attemptId);
      await trackStatus(req.userId, b.wordId, before);
      const c = (await card(req.userId, b.wordId))!;
      return { card: c, status: wordStatus(c), nextReviewDays: next.interval_days };
    });
  }),
);

/** Recuperación activa: preguntas generadas desde el banco de palabras (significado + uso en contexto). */
const QUIZ_TTL_HOURS = 3;

vocabRouter.get(
  "/quiz",
  authed(async (req) => {
    const p = await getProfile(req.userId);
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
    // Las respuestas se guardan en el servidor (base de datos), nunca se envían al cliente
    const id = crypto.randomUUID();
    await db.run("DELETE FROM vocab_quizzes WHERE created_at < now() - make_interval(hours => ?)", QUIZ_TTL_HOURS);
    await db.run("INSERT INTO vocab_quizzes (id, user_id, level, questions) VALUES (?,?,?,?)", id, req.userId, level, JSON.stringify(questions));
    return { quizId: id, level, questions: questions.map(publicQuestion) };
  }),
);

vocabRouter.post(
  "/quiz/:quizId",
  authed(async (req) => {
    const b = z.object({ answers: z.record(z.string(), z.union([z.string().max(200), z.number(), z.null()])), durationSec: z.number().min(0).max(7200).default(0) }).parse(req.body);
    return tx(async () => {
      // DELETE … RETURNING: el quiz solo puede enviarse una vez
      const q = await db.get<{ level: Level; questions: string }>(
        "DELETE FROM vocab_quizzes WHERE id=? AND user_id=? AND created_at >= now() - make_interval(hours => ?) RETURNING level, questions",
        String(req.params.quizId), req.userId, QUIZ_TTL_HOURS,
      );
      if (!q) throw new HttpError(404, "Quiz expirado. Genera uno nuevo.");
      const questions = json<Question[]>(q.questions, []);
      const results = questions.map((qq) => gradeQuestion(qq, b.answers[qq.id]));
      const out = await recordActivity({ userId: req.userId, module: "vocabulary", skill: "vocabulary", contentId: `quiz-${q.level}`, level: q.level, questions, results, durationSec: b.durationSec, isAssessment: false });
      // Las palabras falladas vuelven pronto al mazo de repaso
      for (const r of results) {
        if (r.correct) continue;
        const wordId = r.questionId.replace(/^vq-/, "");
        const before = wordStatus(await card(req.userId, wordId));
        await db.run(
          `INSERT INTO vocab_cards (user_id, word_id, due_at) VALUES (?,?,now())
           ON CONFLICT (user_id, word_id) DO UPDATE SET due_at=now(), repetitions=0`,
          req.userId, wordId,
        );
        await trackStatus(req.userId, wordId, before);
      }
      return { ...out, results };
    });
  }),
);

// ───────────────────────────── Diccionario ─────────────────────────────
vocabRouter.get(
  "/dictionary/:word",
  authed(async (req) => {
    const word = String(req.params.word).toLowerCase().replace(/[^a-z'\- ]/g, "").trim().slice(0, 40);
    if (!word) throw new HttpError(400, "Palabra inválida");
    const sentence = String(req.query.sentence ?? "").slice(0, 400);
    const local = lookupLocal(word);
    if (local) return { source: "local", word: local.word, ipa: local.ipa, translation: local.es, definition: local.definition, examples: local.examples, wordId: local.id };

    const p = await getProfile(req.userId);
    if (config.aiEnabled) {
      try {
        const r = await explainWord(word, sentence, p.overall_level);
        return { source: "ai", word: r.word, ipa: r.ipa, translation: r.translation_es, definition: r.definition, meaningInContext: r.meaning_in_context, examples: r.examples };
      } catch {
        /* sigue con el diccionario externo */
      }
    }
    if (config.externalDictionary) {
      const cached = await db.get<{ payload: string }>("SELECT payload FROM dictionary_cache WHERE word=?", word);
      if (cached) return json(cached.payload, null);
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
          await db.run("INSERT INTO dictionary_cache (word, payload) VALUES (?,?) ON CONFLICT (word) DO NOTHING", word, JSON.stringify(out));
          return out;
        }
      } catch {
        /* sin conexión */
      }
    }
    throw new HttpError(404, "No se encontró la palabra en el diccionario local ni en las fuentes externas disponibles.");
  }),
);
