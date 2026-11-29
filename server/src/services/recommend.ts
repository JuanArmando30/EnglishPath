import { db } from "../db/database.js";
import { config } from "../config.js";
import { GRAMMAR, grammarById } from "../content/grammar.js";
import { READINGS } from "../content/reading.js";
import { LISTENINGS } from "../content/listening.js";
import { WRITING_PROMPTS } from "../content/writing.js";
import { SPEAKING } from "../content/speaking.js";
import { SKILLS, levelIndex, type Skill } from "../content/types.js";
import { masteryMap } from "./mastery.js";
import { frequentErrors, getProfile, todayMinutes, vocabularyStats } from "./progress.js";
import { levelReadiness, recommendedLevel } from "./path.js";

export interface Recommendation {
  id: string;
  kind: "review" | "reinforcement" | "practice" | "evaluation" | "goal" | "custom";
  priority: number; // menor = más urgente
  title: string;
  reason: string;
  link: string;
}

const SKILL_NAMES: Record<Skill, string> = { reading: "Reading", listening: "Listening", writing: "Writing", speaking: "Speaking" };

export async function recommendations(userId: number): Promise<Recommendation[]> {
  const p = await getProfile(userId);
  const recs: Recommendation[] = [];
  if (!p.placement_done) {
    return [{ id: "placement", kind: "evaluation", priority: 0, title: "Completa tu diagnóstico inicial", reason: "Necesitamos conocer tu nivel para personalizar tu ruta.", link: "/onboarding" }];
  }

  // 1) Repaso espaciado pendiente
  const vocab = await vocabularyStats(userId);
  if (vocab.due > 0)
    recs.push({ id: "vocab-due", kind: "review", priority: 1, title: `Repasa ${vocab.due} tarjeta${vocab.due > 1 ? "s" : ""} de vocabulario`, reason: "Repasarlas hoy, justo cuando empiezas a olvidarlas, fortalece la memoria a largo plazo.", link: "/vocabulary/review" });

  // 2) Refuerzo gramatical: temas en desarrollo con desempeño reciente bajo
  const m = await masteryMap(userId, "grammar");
  const weak = GRAMMAR.filter((g) => m.get(g.id)?.status === "developing" && (m.get(g.id)?.recent_avg ?? 100) < 70)
    .sort((a, b) => (m.get(a.id)!.recent_avg - m.get(b.id)!.recent_avg));
  for (const g of weak.slice(0, 2))
    recs.push({ id: `reinforce-${g.id}`, kind: "reinforcement", priority: 2, title: `Refuerza: ${g.title}`, reason: `Tu promedio reciente en este tema es ${Math.round(m.get(g.id)!.recent_avg)}%. Conviene reforzarlo antes de avanzar.`, link: `/grammar/${g.id}` });

  // 3) Temas del nivel listos para evaluar (practicados pero sin quiz aprobado)
  const toQuiz = GRAMMAR.filter((g) => g.level === p.overall_level && m.get(g.id)?.status === "developing" && (m.get(g.id)?.recent_avg ?? 0) >= 70);
  for (const g of toQuiz.slice(0, 1))
    recs.push({ id: `quiz-${g.id}`, kind: "evaluation", priority: 3, title: `Evalúa tu dominio de ${g.title}`, reason: "Ya lo practicaste con buen resultado; la evaluación de unidad confirma si lo dominas.", link: `/grammar/${g.id}?tab=quiz` });
  const next = GRAMMAR.find((g) => g.level === p.overall_level && !m.has(g.id));
  if (next) recs.push({ id: `learn-${next.id}`, kind: "practice", priority: 5, title: `Aprende: ${next.title}`, reason: `Tema pendiente de tu nivel actual (${p.overall_level}).`, link: `/grammar/${next.id}` });

  // 4) Errores recurrentes
  const errs = (await frequentErrors(userId, 30, 3)).filter((e) => e.count >= 3);
  if (errs[0]) {
    const topic = errs[0].grammar_topic && grammarById.get(errs[0].grammar_topic);
    recs.push({
      id: "errors", kind: "custom", priority: 2,
      title: `Error recurrente: ${errs[0].category}`,
      reason: `Lo has cometido ${errs[0].count} veces en los últimos 30 días.${config.aiEnabled ? " Genera ejercicios personalizados para corregirlo." : ""}`,
      link: config.aiEnabled ? "/progress?tab=errors" : topic ? `/grammar/${topic.id}` : "/progress?tab=errors",
    });
  }

  // 5) Habilidad más débil o menos practicada → actividad adaptada
  const stats = (
    await Promise.all(
      SKILLS.map(async (s) => {
        const r = (await db.get<{ n: number; avg: number | null }>(
          "SELECT COUNT(*) AS n, AVG(score) AS avg FROM attempts WHERE user_id=? AND skill=? AND created_at >= now() - interval '14 days'", userId, s,
        ))!;
        return { skill: s, n: r.n, avg: r.avg ?? 0 };
      }),
    )
  ).sort((a, b) => a.n - b.n || a.avg - b.avg);
  for (const s of stats.slice(0, 2)) {
    const act = await nextActivity(userId, s.skill);
    if (act)
      recs.push({
        id: `skill-${s.skill}`, kind: act.reinforcement ? "reinforcement" : "practice", priority: act.reinforcement ? 2 : 4,
        title: `${SKILL_NAMES[s.skill]}: ${act.title}`,
        reason: act.reinforcement
          ? `Tus últimos resultados en ${SKILL_NAMES[s.skill]} fueron bajos: te proponemos una actividad de refuerzo (${act.level}).`
          : s.n === 0 ? `No has practicado ${SKILL_NAMES[s.skill]} en las últimas 2 semanas. Mantén las cuatro habilidades equilibradas.` : `Actividad recomendada para tu nivel de ${SKILL_NAMES[s.skill]} (${act.level}).`,
        link: act.link,
      });
  }

  // 6) Examen de nivel
  const readiness = await levelReadiness(userId, p.overall_level);
  if (readiness.ready)
    recs.push({ id: "level-exam", kind: "evaluation", priority: 1, title: `¡Listo para el examen de nivel ${p.overall_level}!`, reason: "Cumples los criterios de dominio. Aprueba el examen integral para avanzar de nivel.", link: "/evaluations" });

  // 7) Diagnóstico periódico (cada 30 días)
  const last = (await db.get<{ d: string | null }>("SELECT MAX(created_at) AS d FROM evaluations WHERE user_id=? AND type IN ('placement','diagnostic','progress')", userId))!;
  if (!last.d || Date.now() - new Date(last.d).getTime() > 30 * 86400000)
    recs.push({ id: "diagnostic", kind: "evaluation", priority: 6, title: "Prueba de progreso mensual", reason: "Compara tus resultados con evaluaciones anteriores para medir tu evolución.", link: "/evaluations" });

  // 8) Meta diaria
  const mins = await todayMinutes(userId);
  if (mins < p.daily_minutes)
    recs.push({ id: "daily-goal", kind: "goal", priority: 7, title: `Meta diaria: ${mins}/${p.daily_minutes} min`, reason: "Pequeñas sesiones diarias son más efectivas que sesiones largas esporádicas.", link: "/path" });

  return recs.sort((a, b) => a.priority - b.priority).slice(0, 8);
}

async function nextActivity(userId: number, skill: Skill): Promise<{ title: string; link: string; level: string; reinforcement: boolean } | null> {
  const { level, reinforcement } = await recommendedLevel(userId, skill);
  const done = new Set((await db.all<{ content_id: string }>("SELECT DISTINCT content_id FROM attempts WHERE user_id=? AND skill=?", userId, skill)).map((r) => r.content_id));
  const pool: { id: string; title: string; level: string }[] =
    skill === "reading" ? READINGS : skill === "listening" ? LISTENINGS : skill === "writing" ? WRITING_PROMPTS : SPEAKING;
  const atLevel = pool.filter((a) => a.level === level);
  const pick = atLevel.find((a) => !done.has(a.id)) ?? atLevel[0] ?? pool.find((a) => levelIndex(a.level) <= levelIndex(level));
  if (!pick) return null;
  return { title: pick.title, level: pick.level, reinforcement, link: `/${skill}/${pick.id}` };
}

/** Notificaciones: actividades pendientes derivadas de las recomendaciones urgentes. */
export async function notifications(userId: number) {
  return (await recommendations(userId))
    .filter((r) => r.priority <= 3 || r.kind === "goal")
    .map((r) => ({ id: r.id, title: r.title, link: r.link, kind: r.kind }));
}
