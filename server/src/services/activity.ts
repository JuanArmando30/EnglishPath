import { db, tx, json } from "../db/database.js";
import { grammarById } from "../content/grammar.js";
import { LEVELS, levelIndex, type Level, type Question } from "../content/types.js";
import type { GradeResult } from "./scoring.js";
import { addEvidence } from "./mastery.js";
import { enqueueAttempt, enqueueEvaluation, enqueueLevelChange } from "./integration.js";

export type Module = "reading" | "listening" | "writing" | "speaking" | "grammar" | "vocabulary" | "evaluation";
export type SkillKey = "reading" | "listening" | "writing" | "speaking" | "grammar" | "vocabulary";

export interface ErrorEntry {
  category: string;
  grammarTopic?: string | null;
  original?: string;
  correction?: string;
  explanation?: string;
}

export interface RecordInput {
  userId: number;
  module: Module;
  skill: SkillKey;
  contentId: string;
  level: Level;
  questions?: Question[];
  results?: GradeResult[];
  /** Puntuación directa (writing/speaking); si se omite se calcula desde results */
  score?: number | null;
  durationSec: number;
  isAssessment: boolean;
  details?: Record<string, unknown>;
  errors?: ErrorEntry[];
  /** Evidencias de competencias calculadas externamente (p. ej. rúbrica de writing) */
  competencyScores?: Record<string, number>;
}

export interface RecordOutput {
  attemptId: number;
  score: number | null;
  correct: number;
  total: number;
  levelUp?: { skill: string; from: string; to: string };
}

/**
 * Punto único de registro de actividad: guarda el intento, genera evidencias de dominio,
 * registra errores, ajusta el nivel de la habilidad y encola el evento para JACR.
 * Todo ocurre en una sola transacción.
 */
export async function recordActivity(input: RecordInput): Promise<RecordOutput> {
  const { userId, results = [], questions = [] } = input;
  const graded = results.filter((r) => r.score !== null);
  const correct = graded.filter((r) => r.correct).length;
  const total = graded.length;
  const score =
    input.score !== undefined ? input.score : graded.length ? Math.round((graded.reduce((s, r) => s + (r.score ?? 0), 0) / graded.length) * 100) : null;
  const duration = Math.max(0, Math.min(7200, Math.round(input.durationSec || 0)));

  return tx(async () => {
    const attemptId = await db.insert(
      "INSERT INTO attempts (user_id, module, skill, content_id, level, score, correct, total, duration_sec, is_assessment, details) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
      userId, input.module, input.skill, input.contentId, input.level, score, correct, total, duration, input.isAssessment ? 1 : 0, JSON.stringify({ ...(input.details ?? {}), results }),
    );
    const source = input.isAssessment ? "assessment" : "practice";
    const qById = new Map(questions.map((q) => [q.id, q]));

    // 1) Evidencias por tema gramatical
    const byTopic = new Map<string, number[]>();
    if (input.module === "grammar" && score !== null) byTopic.set(input.contentId, [score / 100]);
    else
      for (const r of graded) {
        const t = qById.get(r.questionId)?.topic;
        if (t) byTopic.set(t, [...(byTopic.get(t) ?? []), r.score ?? 0]);
      }
    for (const [topic, scores] of byTopic) {
      if (!grammarById.has(topic)) continue;
      await addEvidence(userId, "grammar", topic, Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100), source, attemptId);
    }

    // 2) Evidencias por competencia (habilidad:nivel:foco)
    const comp = new Map<string, number[]>();
    if (["reading", "listening"].includes(input.skill))
      for (const r of graded) {
        const f = qById.get(r.questionId)?.focus;
        if (f) {
          const key = `${input.skill}:${input.level}:${f}`;
          comp.set(key, [...(comp.get(key) ?? []), (r.score ?? 0) * 100]);
        }
      }
    for (const [k, v] of Object.entries(input.competencyScores ?? {})) comp.set(k, [...(comp.get(k) ?? []), v]);
    for (const [key, scores] of comp) await addEvidence(userId, "competency", key, Math.round(scores.reduce((a, b) => a + b, 0) / scores.length), source, attemptId);

    // 3) Registro de errores
    const insErr = (category: string, topic: string | null, original: string | null, correction: string | null, explanation: string | null) =>
      db.run(
        "INSERT INTO error_log (user_id, skill, category, grammar_topic, original, correction, explanation, attempt_id) VALUES (?,?,?,?,?,?,?,?)",
        userId, input.skill, category, topic, original, correction, explanation, attemptId,
      );
    for (const r of graded) {
      // Las preguntas sin responder bajan la nota, pero no son un "error" concreto que analizar
      if (r.correct || r.userAnswer === null || r.userAnswer === "") continue;
      const q = qById.get(r.questionId);
      const topic = q?.topic ?? (input.module === "grammar" ? input.contentId : null);
      const category = topic ? grammarById.get(topic)?.title ?? topic : focusCategory(input.skill, q?.focus);
      await insErr(category, topic, String(r.userAnswer ?? ""), r.expected, r.explanation);
    }
    for (const e of input.errors ?? []) await insErr(e.category, e.grammarTopic ?? null, e.original ?? null, e.correction ?? null, e.explanation ?? null);

    // 4) Ajuste adaptativo del nivel de la habilidad
    const levelUp = score !== null ? await maybeLevelUpSkill(userId, input.skill, input.level) : undefined;

    // 5) Evento para JACR (solo si el usuario conectó la integración)
    await enqueueAttempt(userId, attemptId);

    return { attemptId, score, correct, total, levelUp };
  });
}

function focusCategory(skill: string, focus?: string): string {
  const names: Record<string, string> = {
    main_idea: "Idea principal", detail: "Detalles específicos", vocabulary: "Vocabulario en contexto",
    inference: "Inferencia", grammar: "Gramática en contexto", context: "Contexto y situación",
  };
  return `${skill[0].toUpperCase()}${skill.slice(1)}: ${focus ? names[focus] ?? focus : "Comprensión"}`;
}

export const SKILL_LEVEL_RULES = { window: 3, promoteAverage: 80, maxAboveOverall: 1 };

/** Registra un cambio de nivel (habilidad o general) y encola su evento. Único punto de escritura de level_history. */
export async function logLevelChange(userId: number, skill: string, level: Level, reason: string): Promise<void> {
  const id = await db.insert("INSERT INTO level_history (user_id, skill, level, reason) VALUES (?,?,?,?)", userId, skill, level, reason);
  await enqueueLevelChange(userId, id);
}

/** Guarda una evaluación y encola su evento. Único punto de escritura de evaluations. */
export async function saveEvaluation(e: {
  userId: number; sessionId?: number | null; type: string; level: Level | null; score: number | null;
  sectionScores: Record<string, unknown>; passed: boolean | null; report: Record<string, unknown>;
}): Promise<number> {
  const id = await db.insert(
    "INSERT INTO evaluations (user_id, session_id, type, level, score, section_scores, passed, report) VALUES (?,?,?,?,?,?,?,?)",
    e.userId, e.sessionId ?? null, e.type, e.level, e.score, JSON.stringify(e.sectionScores), e.passed === null ? null : e.passed ? 1 : 0, JSON.stringify(e.report),
  );
  await enqueueEvaluation(e.userId, id);
  return id;
}

/**
 * Si las últimas actividades de la habilidad en su nivel actual son consistentemente altas,
 * la habilidad sube un nivel (máximo un nivel por encima del nivel general, que solo avanza con examen).
 */
async function maybeLevelUpSkill(userId: number, skill: SkillKey, level: Level) {
  if (!["reading", "listening", "writing", "speaking"].includes(skill)) return undefined;
  const profile = await db.get<{ overall_level: Level; lvl: Level }>(`SELECT overall_level, ${skill}_level AS lvl FROM profiles WHERE user_id=?`, userId);
  if (!profile || profile.lvl !== level) return undefined;
  const rows = await db.all<{ score: number }>(
    "SELECT score FROM attempts WHERE user_id=? AND skill=? AND level=? AND score IS NOT NULL ORDER BY id DESC LIMIT ?",
    userId, skill, level, SKILL_LEVEL_RULES.window,
  );
  if (rows.length < SKILL_LEVEL_RULES.window) return undefined;
  const avg = rows.reduce((s, r) => s + r.score, 0) / rows.length;
  if (avg < SKILL_LEVEL_RULES.promoteAverage) return undefined;
  const nextIdx = levelIndex(level) + 1;
  if (nextIdx >= LEVELS.length || nextIdx > levelIndex(profile.overall_level) + SKILL_LEVEL_RULES.maxAboveOverall) return undefined;
  const to = LEVELS[nextIdx];
  await db.run(`UPDATE profiles SET ${skill}_level=?, updated_at=now() WHERE user_id=?`, to, userId);
  await logLevelChange(userId, skill, to, `Promedio de ${Math.round(avg)}% en las últimas ${rows.length} actividades de ${level}`);
  return { skill, from: level, to };
}

export function attemptDetails(raw: string) {
  return json<Record<string, unknown>>(raw, {});
}
