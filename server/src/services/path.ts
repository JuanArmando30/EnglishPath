import { db } from "../db/database.js";
import { GRAMMAR } from "../content/grammar.js";
import { READINGS } from "../content/reading.js";
import { LISTENINGS } from "../content/listening.js";
import { WRITING_PROMPTS, ORDER_EXERCISES } from "../content/writing.js";
import { SPEAKING } from "../content/speaking.js";
import { VOCABULARY } from "../content/vocabulary.js";
import { ADVANCEMENT, LEVEL_PLANS } from "../content/levels.js";
import { LEVELS, SKILLS, levelIndex, type Level, type Skill } from "../content/types.js";
import { masteryMap } from "./mastery.js";
import { getProfile, skillLevel } from "./progress.js";

export interface Criterion {
  key: string;
  label: string;
  met: boolean;
  detail: string;
}

/** Criterios para presentar el examen del nivel (evidencias, no solo actividades completadas). */
export async function levelReadiness(userId: number, level: Level): Promise<{ ready: boolean; criteria: Criterion[] }> {
  const m = await masteryMap(userId, "grammar");
  const topics = GRAMMAR.filter((g) => g.level === level);
  const mastered = topics.filter((t) => m.get(t.id)?.status === "mastered").length;
  const needed = Math.ceil(topics.length * ADVANCEMENT.grammarMasteredRatio);
  const criteria: Criterion[] = [
    {
      key: "grammar",
      label: `Dominar al menos ${Math.round(ADVANCEMENT.grammarMasteredRatio * 100)}% de los temas gramaticales de ${level}`,
      met: mastered >= needed,
      detail: `${mastered}/${topics.length} dominados (se necesitan ${needed})`,
    },
  ];
  for (const skill of SKILLS) {
    const r = (await db.get<{ n: number; avg: number | null }>(
      "SELECT COUNT(*) AS n, AVG(score) AS avg FROM attempts WHERE user_id=? AND skill=? AND level=? AND score IS NOT NULL",
      userId, skill, level,
    ))!;
    const avg = Math.round(r.avg ?? 0);
    criteria.push({
      key: skill,
      label: `${cap(skill)}: ${ADVANCEMENT.minActivitiesPerSkill}+ actividades evaluadas de ${level} con promedio ≥ ${ADVANCEMENT.minSkillAverage}%`,
      met: r.n >= ADVANCEMENT.minActivitiesPerSkill && avg >= ADVANCEMENT.minSkillAverage,
      detail: r.n ? `${r.n} actividades, promedio ${avg}%` : "Sin actividades evaluadas todavía",
    });
  }
  return { ready: criteria.every((c) => c.met), criteria };
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/**
 * Nivel recomendado para una habilidad (adaptación de la dificultad):
 * si las dos últimas actividades del nivel actual son bajas (< 60%), se recomienda refuerzo en el nivel anterior.
 */
export async function recommendedLevel(userId: number, skill: Skill): Promise<{ level: Level; reinforcement: boolean }> {
  const p = await getProfile(userId);
  const lvl = skillLevel(p, skill);
  const rows = await db.all<{ score: number }>("SELECT score FROM attempts WHERE user_id=? AND skill=? AND level=? AND score IS NOT NULL ORDER BY id DESC LIMIT 2", userId, skill, lvl);
  if (rows.length === 2 && rows.every((r) => r.score < 60) && levelIndex(lvl) > 0) return { level: LEVELS[levelIndex(lvl) - 1], reinforcement: true };
  return { level: lvl, reinforcement: false };
}

export async function learningPath(userId: number) {
  const p = await getProfile(userId);
  const m = await masteryMap(userId, "grammar");
  const certs = await db.all<{ level: Level; code: string; created_at: string; evaluation_id: number }>("SELECT level, code, created_at, evaluation_id FROM certificates WHERE user_id=?", userId);
  const doneRows = await db.all<{ module: string; content_id: string; best: number | null }>("SELECT module, content_id, MAX(score) AS best FROM attempts WHERE user_id=? GROUP BY module, content_id", userId);
  const done = new Map(doneRows.map((r) => [`${r.module}:${r.content_id}`, r.best]));
  const cur = levelIndex(p.overall_level);

  return Promise.all(
    LEVEL_PLANS.map(async (plan) => {
      const idx = levelIndex(plan.level);
      const cert = certs.find((c) => c.level === plan.level);
      const status = cert ? "completed" : idx === cur ? "current" : idx < cur ? "completed" : "locked";
      const item = (module: string, id: string, title: string) => ({ module, id, title, done: done.has(`${module}:${id}`), best: done.get(`${module}:${id}`) ?? null });
      return {
        ...plan,
        status,
        certificate: cert ?? null,
        grammar: GRAMMAR.filter((g) => g.level === plan.level).map((g) => ({ id: g.id, title: g.title, status: m.get(g.id)?.status ?? "to_learn" })),
        activities: {
          reading: READINGS.filter((r) => r.level === plan.level).map((r) => item("reading", r.id, r.title)),
          listening: LISTENINGS.filter((r) => r.level === plan.level).map((r) => item("listening", r.id, r.title)),
          writing: [
            ...WRITING_PROMPTS.filter((r) => r.level === plan.level).map((r) => item("writing", r.id, r.title)),
            ...(ORDER_EXERCISES.some((o) => o.level === plan.level) ? [item("writing", `order-${plan.level}`, "Word order practice")] : []),
          ],
          speaking: SPEAKING.filter((r) => r.level === plan.level).map((r) => item("speaking", r.id, r.title)),
        },
        vocabularyCount: VOCABULARY.filter((v) => v.level === plan.level).length,
        readiness: status === "current" ? await levelReadiness(userId, plan.level) : null,
      };
    }),
  );
}
