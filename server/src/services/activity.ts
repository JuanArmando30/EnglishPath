import { db, json } from "../db/database.js";
import { grammarById } from "../content/grammar.js";
import { LEVELS, levelIndex, type Level, type Question } from "../content/types.js";
import type { GradeResult } from "./scoring.js";
import { addEvidence } from "./mastery.js";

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

export function recordActivity(input: RecordInput): RecordOutput {
  const { userId, results = [], questions = [] } = input;
  const graded = results.filter((r) => r.score !== null);
  const correct = graded.filter((r) => r.correct).length;
  const total = graded.length;
  const score =
    input.score !== undefined ? input.score : graded.length ? Math.round((graded.reduce((s, r) => s + (r.score ?? 0), 0) / graded.length) * 100) : null;
  const duration = Math.max(0, Math.min(7200, Math.round(input.durationSec || 0)));

  db.exec("BEGIN");
  try {
    const info = db
      .prepare(
        "INSERT INTO attempts (user_id, module, skill, content_id, level, score, correct, total, duration_sec, is_assessment, details) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
      )
      .run(userId, input.module, input.skill, input.contentId, input.level, score, correct, total, duration, input.isAssessment ? 1 : 0, JSON.stringify({ ...(input.details ?? {}), results }));
    const attemptId = Number(info.lastInsertRowid);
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
      addEvidence(userId, "grammar", topic, Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100), source, attemptId);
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
    for (const [key, scores] of comp) addEvidence(userId, "competency", key, Math.round(scores.reduce((a, b) => a + b, 0) / scores.length), source, attemptId);

    // 3) Registro de errores
    const errStmt = db.prepare(
      "INSERT INTO error_log (user_id, skill, category, grammar_topic, original, correction, explanation, attempt_id) VALUES (?,?,?,?,?,?,?,?)",
    );
    for (const r of graded) {
      // Las preguntas sin responder bajan la nota, pero no son un "error" concreto que analizar
      if (r.correct || r.userAnswer === null || r.userAnswer === "") continue;
      const q = qById.get(r.questionId);
      const topic = q?.topic ?? (input.module === "grammar" ? input.contentId : null);
      const category = topic ? grammarById.get(topic)?.title ?? topic : focusCategory(input.skill, q?.focus);
      errStmt.run(userId, input.skill, category, topic, String(r.userAnswer ?? ""), r.expected, r.explanation, attemptId);
    }
    for (const e of input.errors ?? [])
      errStmt.run(userId, input.skill, e.category, e.grammarTopic ?? null, e.original ?? null, e.correction ?? null, e.explanation ?? null, attemptId);

    // 4) Ajuste adaptativo del nivel de la habilidad
    const levelUp = score !== null ? maybeLevelUpSkill(userId, input.skill, input.level) : undefined;

    db.exec("COMMIT");
    return { attemptId, score, correct, total, levelUp };
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

function focusCategory(skill: string, focus?: string): string {
  const names: Record<string, string> = {
    main_idea: "Idea principal", detail: "Detalles específicos", vocabulary: "Vocabulario en contexto",
    inference: "Inferencia", grammar: "Gramática en contexto", context: "Contexto y situación",
  };
  return `${skill[0].toUpperCase()}${skill.slice(1)}: ${focus ? names[focus] ?? focus : "Comprensión"}`;
}

export const SKILL_LEVEL_RULES = { window: 3, promoteAverage: 80, maxAboveOverall: 1 };

/**
 * Si las últimas actividades de la habilidad en su nivel actual son consistentemente altas,
 * la habilidad sube un nivel (máximo un nivel por encima del nivel general, que solo avanza con examen).
 */
function maybeLevelUpSkill(userId: number, skill: SkillKey, level: Level) {
  if (!["reading", "listening", "writing", "speaking"].includes(skill)) return undefined;
  const profile = db.prepare(`SELECT overall_level, ${skill}_level AS lvl FROM profiles WHERE user_id=?`).get(userId) as { overall_level: Level; lvl: Level } | undefined;
  if (!profile || profile.lvl !== level) return undefined;
  const rows = db
    .prepare("SELECT score FROM attempts WHERE user_id=? AND skill=? AND level=? AND score IS NOT NULL ORDER BY id DESC LIMIT ?")
    .all(userId, skill, level, SKILL_LEVEL_RULES.window) as { score: number }[];
  if (rows.length < SKILL_LEVEL_RULES.window) return undefined;
  const avg = rows.reduce((s, r) => s + r.score, 0) / rows.length;
  if (avg < SKILL_LEVEL_RULES.promoteAverage) return undefined;
  const nextIdx = levelIndex(level) + 1;
  if (nextIdx >= LEVELS.length || nextIdx > levelIndex(profile.overall_level) + SKILL_LEVEL_RULES.maxAboveOverall) return undefined;
  const to = LEVELS[nextIdx];
  db.prepare(`UPDATE profiles SET ${skill}_level=?, updated_at=datetime('now') WHERE user_id=?`).run(to, userId);
  db.prepare("INSERT INTO level_history (user_id, skill, level, reason) VALUES (?,?,?,?)").run(
    userId, skill, to, `Promedio de ${Math.round(avg)}% en las últimas ${rows.length} actividades de ${level}`,
  );
  return { skill, from: level, to };
}

export function attemptDetails(raw: string) {
  return json<Record<string, unknown>>(raw, {});
}
