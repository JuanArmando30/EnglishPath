import { db, json } from "../db/database.js";
import { GRAMMAR } from "../content/grammar.js";
import { VOCABULARY } from "../content/vocabulary.js";
import { LEVELS, SKILLS, type Level, type Skill } from "../content/types.js";
import { SKILL_LEVEL_RULES } from "./activity.js";
import { masteryMap } from "./mastery.js";
import { wordStatus } from "./srs.js";

export interface Profile {
  user_id: number;
  goals: string;
  interests: string;
  daily_minutes: number;
  preferred_accent: string;
  placement_done: number;
  overall_level: Level;
  reading_level: Level;
  listening_level: Level;
  writing_level: Level;
  speaking_level: Level;
}

export function getProfile(userId: number): Profile {
  return db.prepare("SELECT * FROM profiles WHERE user_id=?").get(userId) as unknown as Profile;
}

export function skillLevel(p: Profile, skill: Skill): Level {
  return p[`${skill}_level`];
}

/** Días consecutivos con actividad (termina hoy o ayer). */
export function streak(userId: number): { current: number; best: number } {
  const days = (db.prepare("SELECT DISTINCT date(created_at, 'localtime') AS d FROM attempts WHERE user_id=? ORDER BY d DESC").all(userId) as { d: string }[]).map((r) => r.d);
  if (!days.length) return { current: 0, best: 0 };
  const toDate = (s: string) => new Date(s + "T00:00:00");
  const dayDiff = (a: string, b: string) => Math.round((toDate(a).getTime() - toDate(b).getTime()) / 86400000);
  const today = localDate(new Date());
  let current = 0;
  if (dayDiff(today, days[0]) <= 1) {
    current = 1;
    for (let i = 1; i < days.length && dayDiff(days[i - 1], days[i]) === 1; i++) current++;
  }
  let best = 1, run = 1;
  for (let i = 1; i < days.length; i++) {
    run = dayDiff(days[i - 1], days[i]) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return { current, best: Math.max(best, current) };
}

export function localDate(d: Date): string {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
}

/** Avance (%) dentro del nivel actual de una habilidad, hacia la promoción automática. */
export function skillProgress(userId: number, skill: Skill, level: Level) {
  const rows = db
    .prepare("SELECT score FROM attempts WHERE user_id=? AND skill=? AND level=? AND score IS NOT NULL ORDER BY id DESC LIMIT ?")
    .all(userId, skill, level, SKILL_LEVEL_RULES.window) as { score: number }[];
  const all = db.prepare("SELECT COUNT(*) AS n, AVG(score) AS avg FROM attempts WHERE user_id=? AND skill=? AND score IS NOT NULL").get(userId, skill) as { n: number; avg: number | null };
  const recentAvg = rows.length ? rows.reduce((s, r) => s + r.score, 0) / rows.length : 0;
  const pct = Math.round(Math.min(1, rows.length / SKILL_LEVEL_RULES.window) * Math.min(1, recentAvg / SKILL_LEVEL_RULES.promoteAverage) * 100);
  return { level, progress: pct, recentAvg: Math.round(recentAvg), activities: all.n, average: all.avg === null ? null : Math.round(all.avg) };
}

export function vocabularyStats(userId: number) {
  const cards = db.prepare("SELECT * FROM vocab_cards WHERE user_id=?").all(userId) as {
    word_id: string; repetitions: number; interval_days: number; review_count: number; correct_count: number; due_at: string;
  }[];
  let mastered = 0, developing = 0;
  for (const c of cards) {
    const s = wordStatus(c);
    if (s === "mastered") mastered++;
    else if (s === "developing") developing++;
  }
  const due = (db.prepare("SELECT COUNT(*) AS n FROM vocab_cards WHERE user_id=? AND due_at <= datetime('now')").get(userId) as { n: number }).n;
  return { total: VOCABULARY.length, mastered, developing, toLearn: VOCABULARY.length - mastered - developing, due };
}

export function grammarStats(userId: number) {
  const m = masteryMap(userId, "grammar");
  const topics = GRAMMAR.map((g) => ({ id: g.id, title: g.title, level: g.level, status: m.get(g.id)?.status ?? "to_learn", recentAvg: Math.round(m.get(g.id)?.recent_avg ?? 0) }));
  return {
    topics,
    mastered: topics.filter((t) => t.status === "mastered").length,
    developing: topics.filter((t) => t.status === "developing").length,
    toLearn: topics.filter((t) => t.status === "to_learn").length,
  };
}

export function frequentErrors(userId: number, days = 90, limit = 8) {
  return db
    .prepare(
      `SELECT category, grammar_topic, COUNT(*) AS count, MAX(created_at) AS last_seen
       FROM error_log WHERE user_id=? AND created_at >= datetime('now', ?)
       GROUP BY category ORDER BY count DESC LIMIT ?`,
    )
    .all(userId, `-${days} days`, limit) as { category: string; grammar_topic: string | null; count: number; last_seen: string }[];
}

function series(userId: number, groupExpr: string, since: string) {
  const rows = db
    .prepare(
      `SELECT ${groupExpr} AS period, skill, AVG(score) AS avg, COUNT(*) AS n, SUM(duration_sec) AS secs
       FROM attempts WHERE user_id=? AND created_at >= datetime('now', ?) GROUP BY period, skill ORDER BY period`,
    )
    .all(userId, since) as { period: string; skill: string; avg: number | null; n: number; secs: number }[];
  const map = new Map<string, Record<string, number | string | null>>();
  for (const r of rows) {
    const row = map.get(r.period) ?? { period: r.period, minutes: 0, activities: 0 };
    row[r.skill] = r.avg === null ? null : Math.round(r.avg);
    row.minutes = Number(row.minutes) + Math.round((r.secs ?? 0) / 60);
    row.activities = Number(row.activities) + r.n;
    map.set(r.period, row);
  }
  return [...map.values()];
}

export function fullProgress(userId: number) {
  const p = getProfile(userId);
  const totals = db
    .prepare(
      `SELECT COUNT(*) AS activities, COALESCE(SUM(total),0) AS exercises, COALESCE(SUM(correct),0) AS correct,
              COALESCE(SUM(duration_sec),0) AS seconds, COUNT(DISTINCT module || ':' || content_id) AS lessons
       FROM attempts WHERE user_id=?`,
    )
    .get(userId) as { activities: number; exercises: number; correct: number; seconds: number; lessons: number };
  const skills = Object.fromEntries(SKILLS.map((s) => [s, skillProgress(userId, s, skillLevel(p, s))]));
  const byModule = db.prepare("SELECT module, COUNT(DISTINCT content_id) AS lessons, COUNT(*) AS attempts, AVG(score) AS avg FROM attempts WHERE user_id=? GROUP BY module").all(userId);
  const competencies = (db.prepare("SELECT item_id, status, evidence_count, recent_avg FROM mastery WHERE user_id=? AND item_type='competency' ORDER BY item_id").all(userId) as {
    item_id: string; status: string; evidence_count: number; recent_avg: number;
  }[]).map((c) => {
    const [skill, level, focus] = c.item_id.split(":");
    return { ...c, skill, level, focus, recent_avg: Math.round(c.recent_avg) };
  });
  const evaluations = (db.prepare("SELECT id, type, level, score, section_scores, passed, created_at FROM evaluations WHERE user_id=? ORDER BY created_at DESC LIMIT 30").all(userId) as {
    section_scores: string;
  }[]).map((e) => ({ ...e, section_scores: json(e.section_scores, {}) }));
  const levelHistory = db.prepare("SELECT skill, level, reason, created_at FROM level_history WHERE user_id=? ORDER BY created_at").all(userId);

  // Fortalezas y debilidades: habilidades con promedio reciente
  const ranked = SKILLS.map((s) => ({ skill: s, avg: skills[s].recentAvg, n: skills[s].activities })).filter((s) => s.n > 0).sort((a, b) => b.avg - a.avg);

  return {
    levels: { overall: p.overall_level, reading: p.reading_level, listening: p.listening_level, writing: p.writing_level, speaking: p.speaking_level },
    skills,
    totals: {
      ...totals,
      accuracy: totals.exercises ? Math.round((totals.correct / totals.exercises) * 100) : null,
      minutes: Math.round(totals.seconds / 60),
    },
    byModule,
    streak: streak(userId),
    vocabulary: vocabularyStats(userId),
    grammar: grammarStats(userId),
    competencies,
    frequentErrors: frequentErrors(userId),
    weekly: series(userId, "strftime('%Y-W%W', created_at, 'localtime')", "-84 days"),
    monthly: series(userId, "strftime('%Y-%m', created_at, 'localtime')", "-365 days"),
    evaluations,
    levelHistory,
    strengths: ranked.slice(0, 2).filter((s) => s.avg >= 70),
    weaknesses: ranked.slice(-2).reverse().filter((s) => s.avg < 75),
  };
}

export function calendar(userId: number, days = 120) {
  return db
    .prepare(
      `SELECT date(created_at, 'localtime') AS day, COUNT(*) AS activities, SUM(duration_sec) AS seconds
       FROM attempts WHERE user_id=? AND created_at >= datetime('now', ?) GROUP BY day ORDER BY day`,
    )
    .all(userId, `-${days} days`) as { day: string; activities: number; seconds: number }[];
}

export function todayMinutes(userId: number): number {
  const r = db
    .prepare("SELECT COALESCE(SUM(duration_sec),0) AS s FROM attempts WHERE user_id=? AND date(created_at,'localtime') = date('now','localtime')")
    .get(userId) as { s: number };
  return Math.round(r.s / 60);
}

export { LEVELS };
