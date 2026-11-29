import crypto from "node:crypto";
import { db, tx, json } from "../db/database.js";
import { config } from "../config.js";
import { GRAMMAR } from "../content/grammar.js";
import { VOCABULARY } from "../content/vocabulary.js";
import { READINGS } from "../content/reading.js";
import { LISTENINGS } from "../content/listening.js";
import { WRITING_PROMPTS } from "../content/writing.js";
import { SPEAKING } from "../content/speaking.js";
import { PLACEMENT } from "../content/placement.js";
import { ADVANCEMENT, LEVEL_PLANS } from "../content/levels.js";
import { LEVELS, SKILLS, levelIndex, nextLevel, type Level, type Question } from "../content/types.js";
import { mcq } from "../content/helpers.js";
import { HttpError } from "../middleware/http.js";
import { gradeQuestion, publicQuestion, wordAccuracy, type GradeResult } from "./scoring.js";
import { recordActivity, logLevelChange, saveEvaluation } from "./activity.js";
import { correctWriting } from "./ai.js";
import { getProfile } from "./progress.js";
import { levelReadiness } from "./path.js";
import { masteryMap } from "./mastery.js";

export type ExamType = "placement" | "diagnostic" | "progress" | "level";

interface ExamSpec {
  type: ExamType;
  level: Level | null;
  grammar?: Question[];
  vocabulary?: Question[];
  reading?: { contentId: string; level: Level; title: string; text: string; questions: Question[] }[];
  listening?: { contentId: string; level: Level; title: string; accent: string; lines: { speaker: string; text: string }[]; questions: Question[] }[];
  writing?: { promptId: string; title: string; instructions: string; minWords: number; type: string; optional: boolean };
  speaking?: { exerciseId: string; target: string; optional: boolean };
  /** Para colocación: nivel de cada pregunta */
  itemLevels?: Record<string, Level>;
}

const rnd = <T>(a: T[]) => [...a].sort(() => Math.random() - 0.5);
const obfuscate = (s: string) => Buffer.from(s, "utf8").toString("base64");

function grammarQuestions(level: Level, n: number): Question[] {
  const pool = GRAMMAR.filter((g) => g.level === level).flatMap((g) =>
    [...g.quiz, ...g.exercises].filter((q) => q.kind !== "order").map((q) => ({ ...q, id: `${g.id}.${q.id}`, topic: g.id })),
  );
  return rnd(pool).slice(0, n);
}

function vocabQuestions(level: Level, n: number): Question[] {
  const words = VOCABULARY.filter((v) => v.level === level);
  return rnd(words).slice(0, n).map((w) => {
    const distractors = rnd(VOCABULARY.filter((v) => v.id !== w.id && v.pos === w.pos)).slice(0, 3).map((d) => d.es);
    while (distractors.length < 3) distractors.push(rnd(VOCABULARY.filter((v) => v.id !== w.id))[0].es);
    const options = rnd([w.es, ...distractors]);
    return mcq(`v.${w.id}`, `What does "${w.word}" mean? — "${w.examples[0]}"`, options, options.indexOf(w.es), `"${w.word}" = ${w.es}. ${w.definition}`, { focus: "vocabulary" });
  });
}

async function leastPracticed<T extends { id: string; level: Level }>(userId: number, pool: T[], level: Level): Promise<T> {
  const atLevel = pool.filter((p) => p.level === level);
  const counts = new Map((await db.all<{ content_id: string; n: number }>("SELECT content_id, COUNT(*) AS n FROM attempts WHERE user_id=? GROUP BY content_id", userId)).map((r) => [r.content_id, r.n]));
  return rnd(atLevel).sort((a, b) => (counts.get(a.id) ?? 0) - (counts.get(b.id) ?? 0))[0];
}

async function buildSpec(userId: number, type: ExamType, level: Level | null): Promise<ExamSpec> {
  if (type === "placement" || type === "diagnostic") {
    const itemLevels: Record<string, Level> = {};
    const grammar: Question[] = [], vocabulary: Question[] = [];
    const reading = new Map<string, NonNullable<ExamSpec["reading"]>[number]>();
    const listening: NonNullable<ExamSpec["listening"]> = [];
    for (const it of PLACEMENT) {
      itemLevels[it.question.id] = it.level;
      if (it.section === "grammar") grammar.push(it.question);
      else if (it.section === "vocabulary") vocabulary.push(it.question);
      else if (it.section === "reading") {
        const key = it.passage!;
        const r = reading.get(key) ?? { contentId: `placement-r-${reading.size + 1}`, level: it.level, title: "Read the text", text: key, questions: [] };
        r.questions.push(it.question);
        reading.set(key, r);
      } else listening.push({ contentId: `placement-l-${listening.length + 1}`, level: it.level, title: "Listen", accent: "en-US", lines: it.audio!.map((t) => ({ speaker: "A", text: t })), questions: [it.question] });
    }
    return {
      type, level: null, grammar, vocabulary, reading: [...reading.values()], listening, itemLevels,
      writing: { promptId: "placement-writing", title: "Writing sample", instructions: "Write a short paragraph (40–120 words) introducing yourself: who you are, what you do, why you want to learn English and what you did last weekend.", minWords: 20, type: "paragraph", optional: true },
      speaking: { exerciseId: "placement-speaking", target: "I would like to improve my English because it will help me in my career and when I travel to other countries.", optional: true },
    };
  }
  if (!level) throw new HttpError(400, "Nivel requerido");
  const reading = await leastPracticed(userId, READINGS, level);
  const listening = await leastPracticed(userId, LISTENINGS, level);
  const spec: ExamSpec = {
    type, level,
    grammar: grammarQuestions(level, type === "level" ? 10 : 6),
    vocabulary: vocabQuestions(level, type === "level" ? 6 : 4),
    reading: [{ contentId: reading.id, level, title: reading.title, text: reading.text, questions: reading.questions.filter((q) => q.kind !== "open") }],
    listening: [{ contentId: listening.id, level, title: listening.title, accent: listening.accent, lines: listening.lines, questions: listening.questions }],
  };
  if (type === "level") {
    const wp = rnd(WRITING_PROMPTS.filter((w) => w.level === level))[0];
    spec.writing = { promptId: wp.id, title: wp.title, instructions: wp.instructions, minWords: wp.minWords, type: wp.type, optional: false };
    const sp = SPEAKING.find((s) => s.level === level && s.type === "read_aloud");
    if (sp?.target) spec.speaking = { exerciseId: sp.id, target: sp.target, optional: false };
  }
  return spec;
}

export async function startExam(userId: number, type: ExamType, requestedLevel?: Level) {
  const p = await getProfile(userId);
  let level: Level | null = null;
  if (type === "level") {
    level = p.overall_level;
    const readiness = await levelReadiness(userId, level);
    if (!readiness.ready) throw new HttpError(403, "Aún no cumples los criterios para el examen de nivel.", { criteria: readiness.criteria });
  } else if (type === "progress") level = requestedLevel ?? p.overall_level;
  if (type === "placement" && p.placement_done) type = "diagnostic";

  const spec = await buildSpec(userId, type, level);
  const sessionId = await db.insert("INSERT INTO exam_sessions (user_id, type, level, spec) VALUES (?,?,?,?)", userId, type, level, JSON.stringify(spec));
  return publicExam(sessionId, spec);
}

function publicExam(sessionId: number, spec: ExamSpec) {
  return {
    sessionId,
    type: spec.type,
    level: spec.level,
    aiEnabled: config.aiEnabled,
    sections: {
      grammar: spec.grammar?.map(publicQuestion),
      vocabulary: spec.vocabulary?.map(publicQuestion),
      reading: spec.reading?.map((r) => ({ contentId: r.contentId, title: r.title, text: r.text, questions: r.questions.map(publicQuestion) })),
      listening: spec.listening?.map((l) => ({ contentId: l.contentId, title: l.title, accent: l.accent, audio: obfuscate(JSON.stringify(l.lines)), questions: l.questions.map(publicQuestion) })),
      writing: spec.writing,
      speaking: spec.speaking,
    },
  };
}

export interface ExamSubmission {
  answers: Record<string, unknown>;
  writingText?: string;
  speakingTranscript?: string;
  durationSec: number;
}

type SectionKey = "grammar" | "vocabulary" | "reading" | "listening" | "writing" | "speaking";

export async function submitExam(userId: number, sessionId: number, sub: ExamSubmission) {
  const row = await db.get<{ spec: string; completed_at: string | null; type: ExamType; level: Level | null }>("SELECT * FROM exam_sessions WHERE id=? AND user_id=?", sessionId, userId);
  if (!row) throw new HttpError(404, "Evaluación no encontrada");
  if (row.completed_at) throw new HttpError(409, "Esta evaluación ya fue enviada");
  const spec = json<ExamSpec>(row.spec, { type: row.type, level: row.level });
  const sectionScores: Partial<Record<SectionKey, number | null>> = {};
  const sectionResults: Partial<Record<SectionKey, GradeResult[]>> = {};
  const notEvaluated: { section: SectionKey; reason: string }[] = [];
  const grade = (qs: Question[]) => qs.map((q) => gradeQuestion(q, sub.answers[q.id]));
  const pct = (rs: GradeResult[]) => {
    const g = rs.filter((r) => r.score !== null);
    return g.length ? Math.round((g.reduce((s, r) => s + (r.score ?? 0), 0) / g.length) * 100) : null;
  };
  const isPlacement = spec.type === "placement" || spec.type === "diagnostic";
  const evalLevel: Level = spec.level ?? (await getProfile(userId)).overall_level;
  const perSkill = Math.max(1, Math.round(sub.durationSec / 6));

  for (const key of ["grammar", "vocabulary"] as const) {
    if (!spec[key]) continue;
    const rs = grade(spec[key]!);
    sectionResults[key] = rs;
    sectionScores[key] = pct(rs);
    if (!isPlacement)
      await recordActivity({ userId, module: "evaluation", skill: key, contentId: `exam-${sessionId}-${key}`, level: evalLevel, questions: spec[key], results: rs, durationSec: perSkill, isAssessment: true, details: { sessionId, examType: spec.type } });
  }
  for (const key of ["reading", "listening"] as const) {
    if (!spec[key]) continue;
    const all: GradeResult[] = [];
    for (const block of spec[key]!) {
      const rs = grade(block.questions);
      all.push(...rs);
      if (!isPlacement)
        await recordActivity({ userId, module: "evaluation", skill: key, contentId: block.contentId, level: block.level, questions: block.questions, results: rs, durationSec: perSkill, isAssessment: true, details: { sessionId, examType: spec.type } });
    }
    sectionResults[key] = all;
    sectionScores[key] = pct(all);
  }

  // Writing (IA)
  let writingFeedback: unknown = null;
  let estimatedWritingLevel: Level | null = null;
  if (spec.writing) {
    const text = (sub.writingText ?? "").trim();
    const words = text.split(/\s+/).filter(Boolean).length;
    if (!text) {
      sectionScores.writing = spec.writing.optional ? null : 0;
      notEvaluated.push({ section: "writing", reason: spec.writing.optional ? "Sección opcional no respondida" : "Sin respuesta" });
    } else if (!config.aiEnabled) {
      sectionScores.writing = null;
      notEvaluated.push({ section: "writing", reason: "IA no configurada: la expresión escrita no pudo evaluarse con precisión" });
    } else if (words < spec.writing.minWords && !spec.writing.optional) {
      sectionScores.writing = Math.round((words / spec.writing.minWords) * 40);
    } else {
      const fb = await correctWriting({ text, instructions: spec.writing.instructions, level: evalLevel, type: spec.writing.type });
      writingFeedback = fb;
      estimatedWritingLevel = fb.estimated_cefr;
      sectionScores.writing = Math.round(Math.max(0, Math.min(100, fb.overall_score)));
      if (!isPlacement)
        await recordActivity({
          userId, module: "evaluation", skill: "writing", contentId: spec.writing.promptId, level: evalLevel, score: sectionScores.writing, durationSec: perSkill, isAssessment: true,
          details: { sessionId }, errors: fb.errors.map((e) => ({ category: e.grammar_topic ? GRAMMAR.find((g) => g.id === e.grammar_topic)?.title ?? e.category : `Writing: ${e.category}`, grammarTopic: e.grammar_topic || null, original: e.original, correction: e.correction, explanation: e.explanation })),
        });
    }
  }

  // Speaking (lectura en voz alta: precisión del reconocimiento de voz)
  let speakingDetail: unknown = null;
  if (spec.speaking) {
    const t = (sub.speakingTranscript ?? "").trim();
    if (!t) {
      sectionScores.speaking = null;
      notEvaluated.push({ section: "speaking", reason: "No se registró audio (micrófono o reconocimiento de voz no disponible)" });
    } else {
      const acc = wordAccuracy(spec.speaking.target, t);
      speakingDetail = { transcript: t, accuracy: acc.accuracy, missing: acc.missing, note: "Se mide la inteligibilidad según el reconocimiento de voz del navegador; no es una evaluación fonética completa." };
      sectionScores.speaking = Math.round(acc.accuracy * 100);
      if (!isPlacement)
        await recordActivity({ userId, module: "evaluation", skill: "speaking", contentId: spec.speaking.exerciseId, level: evalLevel, score: sectionScores.speaking, durationSec: perSkill, isAssessment: true, details: { sessionId, transcript: t } });
    }
  }

  const evaluated = Object.values(sectionScores).filter((v): v is number => typeof v === "number");
  const total = evaluated.length ? Math.round(evaluated.reduce((a, b) => a + b, 0) / evaluated.length) : null;

  let report: Record<string, unknown> = { sectionResults, notEvaluated, writingFeedback, speakingDetail };
  let passed: boolean | null = null;
  let placementLevels: Record<string, Level> | null = null;

  if (isPlacement) {
    placementLevels = placementResult(spec, sub.answers, sectionScores, estimatedWritingLevel);
    report = { ...report, placementLevels };
    if (spec.type === "diagnostic") {
      const prev = await db.get<{ score: number; section_scores: string; created_at: string; report: string }>(
        "SELECT score, section_scores, created_at, report FROM evaluations WHERE user_id=? AND type IN ('placement','diagnostic') ORDER BY created_at DESC, id DESC LIMIT 1", userId,
      );
      if (prev) report.comparison = { previousScore: prev.score, previousSections: json(prev.section_scores, {}), previousDate: prev.created_at, previousLevels: json<Record<string, unknown>>(prev.report, {}).placementLevels ?? null };
    }
  }

  if (spec.type === "level" && spec.level) {
    const required: SectionKey[] = ["grammar", "vocabulary", "reading", "listening"];
    const requiredOk = required.every((k) => typeof sectionScores[k] === "number");
    const minOk = evaluated.every((v) => v >= ADVANCEMENT.examMinSection);
    passed = requiredOk && minOk && (total ?? 0) >= ADVANCEMENT.examPassScore;
    report = { ...report, ...(await levelReport(userId, spec.level, sectionScores, notEvaluated, passed)) };
  }
  if (spec.type === "progress") report = { ...report, comparison: await previousOfType(userId, "progress", spec.level) };

  return tx(async () => {
    // Cierre atómico: si otra petición ya envió este examen, no se registra dos veces
    const closed = await db.run("UPDATE exam_sessions SET completed_at=now() WHERE id=? AND completed_at IS NULL", sessionId);
    if (!closed) throw new HttpError(409, "Esta evaluación ya fue enviada");
    const evalId = await saveEvaluation({ userId, sessionId, type: spec.type, level: spec.level, score: total, sectionScores, passed, report });

    let certificate: { code: string; level: Level } | null = null;
    if (spec.type === "placement" && placementLevels) await applyPlacement(userId, placementLevels);
    if (passed && spec.level) certificate = await promote(userId, spec.level, evalId);

    return { evaluationId: evalId, type: spec.type, level: spec.level, score: total, sectionScores, passed, report, certificate };
  });
}

/** Nivel por bloques: el nivel de trabajo es el primero en el que la precisión baja de 60%. */
function placementResult(spec: ExamSpec, answers: Record<string, unknown>, sections: Partial<Record<SectionKey, number | null>>, writingLevel: Level | null) {
  const byLevel = new Map<Level, { ok: number; n: number }>();
  const skillMiss: Record<"reading" | "listening", Level[]> = { reading: [], listening: [] };
  const allQs: { q: Question; section: string }[] = [
    ...(spec.grammar ?? []).map((q) => ({ q, section: "grammar" })),
    ...(spec.vocabulary ?? []).map((q) => ({ q, section: "vocabulary" })),
    ...(spec.reading ?? []).flatMap((r) => r.questions.map((q) => ({ q, section: "reading" }))),
    ...(spec.listening ?? []).flatMap((r) => r.questions.map((q) => ({ q, section: "listening" }))),
  ];
  for (const { q, section } of allQs) {
    const lvl = spec.itemLevels?.[q.id] ?? "A1";
    const ok = gradeQuestion(q, answers[q.id]).correct === true;
    const s = byLevel.get(lvl) ?? { ok: 0, n: 0 };
    s.n++; if (ok) s.ok++;
    byLevel.set(lvl, s);
    if (!ok && (section === "reading" || section === "listening")) skillMiss[section].push(lvl);
  }
  let overall: Level = "C2";
  for (const l of LEVELS) {
    const s = byLevel.get(l);
    if (s && s.ok / s.n < 0.6) { overall = l; break; }
  }
  const down = (l: Level) => LEVELS[Math.max(0, levelIndex(l) - 1)];
  const skillLevel = (misses: Level[]) => (misses.some((m) => levelIndex(m) <= levelIndex(overall)) ? down(overall) : overall);
  let writing = overall;
  if (writingLevel) writing = levelIndex(writingLevel) < levelIndex(overall) ? writingLevel : overall;
  let speaking = overall;
  if (typeof sections.speaking === "number" && sections.speaking < 70) speaking = down(overall);
  return { overall, reading: skillLevel(skillMiss.reading), listening: skillLevel(skillMiss.listening), writing, speaking };
}

async function applyPlacement(userId: number, lv: Record<string, Level>) {
  await db.run(
    "UPDATE profiles SET placement_done=1, overall_level=?, reading_level=?, listening_level=?, writing_level=?, speaking_level=?, updated_at=now() WHERE user_id=?",
    lv.overall, lv.reading, lv.listening, lv.writing, lv.speaking, userId,
  );
  for (const [skill, level] of Object.entries(lv)) await logLevelChange(userId, skill, level, "Prueba de colocación inicial");
}

async function previousOfType(userId: number, type: string, level: Level | null) {
  const prev = await db.get<{ score: number; section_scores: string; created_at: string }>(
    "SELECT score, section_scores, created_at FROM evaluations WHERE user_id=? AND type=? AND level IS NOT DISTINCT FROM ? ORDER BY created_at DESC, id DESC LIMIT 1",
    userId, type, level,
  );
  return prev ? { previousScore: prev.score, previousSections: json(prev.section_scores, {}), previousDate: prev.created_at } : null;
}

async function levelReport(userId: number, level: Level, sections: Partial<Record<SectionKey, number | null>>, notEvaluated: { section: SectionKey; reason: string }[], passed: boolean) {
  const plan = LEVEL_PLANS.find((p) => p.level === level)!;
  const m = await masteryMap(userId, "grammar");
  const topics = GRAMMAR.filter((g) => g.level === level);
  const acquired: string[] = [], pending: string[] = [];
  for (const s of SKILLS) {
    const sc = sections[s];
    const cd = plan.canDo.find((c) => c.skill === s)!.text;
    if (typeof sc === "number" && sc >= ADVANCEMENT.minSkillAverage) acquired.push(`${cap(s)}: ${cd}`);
    else pending.push(`${cap(s)}: ${typeof sc === "number" ? `${sc}% — reforzar` : "no evaluado"}`);
  }
  for (const t of topics) (m.get(t.id)?.status === "mastered" ? acquired : pending).push(`Grammar: ${t.title}${m.get(t.id)?.status === "mastered" ? " (dominado)" : " (en desarrollo)"}`);
  return {
    competenciesAcquired: acquired,
    skillsToStrengthen: pending,
    verdict: passed
      ? `Aprobado. Has demostrado las competencias del nivel ${level}${notEvaluated.length ? ", con secciones pendientes de evaluar." : "."}`
      : `No aprobado todavía. Se requiere ≥ ${ADVANCEMENT.examPassScore}% global, ninguna sección < ${ADVANCEMENT.examMinSection}% y las secciones de gramática, vocabulario, lectura y comprensión auditiva evaluadas.`,
    disclaimer: "Certificación interna de EnglishPath. No es una certificación oficial del MCER.",
  };
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

async function promote(userId: number, level: Level, evaluationId: number) {
  const code = `EP-${level}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  await db.run("INSERT INTO certificates (user_id, level, evaluation_id, code) VALUES (?,?,?,?)", userId, level, evaluationId, code);
  const nl = nextLevel(level);
  if (nl) {
    const p = await getProfile(userId);
    const raise = (cur: Level) => (levelIndex(cur) < levelIndex(nl) ? nl : cur);
    await db.run(
      "UPDATE profiles SET overall_level=?, reading_level=?, listening_level=?, writing_level=?, speaking_level=?, updated_at=now() WHERE user_id=?",
      nl, raise(p.reading_level), raise(p.listening_level), raise(p.writing_level), raise(p.speaking_level), userId,
    );
    await logLevelChange(userId, "overall", nl, `Examen de nivel ${level} aprobado`);
  }
  return { code, level };
}
