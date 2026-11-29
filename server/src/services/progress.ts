import { db, json, dateInZone } from "../db/database.js";
import { config } from "../config.js";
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
  timezone: string | null;
  placement_done: number;
  overall_level: Level;
  reading_level: Level;
  listening_level: Level;
  writing_level: Level;
  speaking_level: Level;
}

export async function getProfile(userId: number): Promise<Profile> {
  return (await db.get<Profile>("SELECT * FROM profiles WHERE user_id=?", userId))!;
}

/** Zona horaria del usuario (la envía el navegador); si aún no la tiene, la predeterminada. */
export async function userTimezone(userId: number): Promise<string> {
  const r = await db.get<{ timezone: string | null }>("SELECT timezone FROM profiles WHERE user_id=?", userId);
  return r?.timezone || config.defaultTimezone;
}

export function skillLevel(p: Profile, skill: Skill): Level {
  return p[`${skill}_level`];
}

/** Días consecutivos con actividad (termina hoy o ayer), contados en la zona horaria del usuario. */
export async function streak(userId: number): Promise<{ current: number; best: number }> {
  const tz = await userTimezone(userId);
  const days = (await db.all<{ d: string }>("SELECT DISTINCT (created_at AT TIME ZONE ?)::date AS d FROM attempts WHERE user_id=? ORDER BY d DESC", tz, userId)).map((r) => r.d);
  if (!days.length) return { current: 0, best: 0 };
  const toDate = (s: string) => new Date(s + "T00:00:00Z");
  const dayDiff = (a: string, b: string) => Math.round((toDate(a).getTime() - toDate(b).getTime()) / 86400000);
  const today = dateInZone(new Date(), tz);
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

/** Avance (%) dentro del nivel actual de una habilidad, hacia la promoción automática. */
export async function skillProgress(userId: number, skill: Skill, level: Level) {
  const rows = await db.all<{ score: number }>(
    "SELECT score FROM attempts WHERE user_id=? AND skill=? AND level=? AND score IS NOT NULL ORDER BY id DESC LIMIT ?",
    userId, skill, level, SKILL_LEVEL_RULES.window,
  );
  const all = (await db.get<{ n: number; avg: number | null }>("SELECT COUNT(*) AS n, AVG(score) AS avg FROM attempts WHERE user_id=? AND skill=? AND score IS NOT NULL", userId, skill))!;
  const recentAvg = rows.length ? rows.reduce((s, r) => s + r.score, 0) / rows.length : 0;
  const pct = Math.round(Math.min(1, rows.length / SKILL_LEVEL_RULES.window) * Math.min(1, recentAvg / SKILL_LEVEL_RULES.promoteAverage) * 100);
  return { level, progress: pct, recentAvg: Math.round(recentAvg), activities: all.n, average: all.avg === null ? null : Math.round(all.avg) };
}

export async function vocabularyStats(userId: number) {
  const cards = await db.all<{ word_id: string; repetitions: number; interval_days: number; review_count: number; correct_count: number; due_at: string }>(
    "SELECT * FROM vocab_cards WHERE user_id=?", userId,
  );
  let mastered = 0, developing = 0;
  for (const c of cards) {
    const s = wordStatus(c);
    if (s === "mastered") mastered++;
    else if (s === "developing") developing++;
  }
  const due = (await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM vocab_cards WHERE user_id=? AND due_at <= now()", userId))!.n;
  return { total: VOCABULARY.length, mastered, developing, toLearn: VOCABULARY.length - mastered - developing, due };
}

export async function grammarStats(userId: number) {
  const m = await masteryMap(userId, "grammar");
  const topics = GRAMMAR.map((g) => ({ id: g.id, title: g.title, level: g.level, status: m.get(g.id)?.status ?? "to_learn", recentAvg: Math.round(m.get(g.id)?.recent_avg ?? 0) }));
  return {
    topics,
    mastered: topics.filter((t) => t.status === "mastered").length,
    developing: topics.filter((t) => t.status === "developing").length,
    toLearn: topics.filter((t) => t.status === "to_learn").length,
  };
}

export async function frequentErrors(userId: number, days = 90, limit = 8) {
  return db.all<{ category: string; grammar_topic: string | null; count: number; last_seen: string }>(
    `SELECT category, MAX(grammar_topic) AS grammar_topic, COUNT(*) AS count, MAX(created_at) AS last_seen
     FROM error_log WHERE user_id=? AND created_at >= now() - make_interval(days => ?)
     GROUP BY category ORDER BY count DESC LIMIT ?`,
    userId, days, limit,
  );
}

async function series(userId: number, format: string, days: number) {
  const tz = await userTimezone(userId);
  const rows = await db.all<{ period: string; skill: string; avg: number | null; n: number; secs: number }>(
    `SELECT to_char(created_at AT TIME ZONE ?, '${format}') AS period, skill, AVG(score) AS avg, COUNT(*) AS n, SUM(duration_sec) AS secs
     FROM attempts WHERE user_id=? AND created_at >= now() - make_interval(days => ?) GROUP BY 1, 2 ORDER BY 1`,
    tz, userId, days,
  );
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

export async function fullProgress(userId: number) {
  const p = await getProfile(userId);
  const totals = (await db.get<{ activities: number; exercises: number; correct: number; seconds: number; lessons: number }>(
    `SELECT COUNT(*) AS activities, COALESCE(SUM(total),0) AS exercises, COALESCE(SUM(correct),0) AS correct,
            COALESCE(SUM(duration_sec),0) AS seconds, COUNT(DISTINCT module || ':' || content_id) AS lessons
     FROM attempts WHERE user_id=?`,
    userId,
  ))!;
  const skills = Object.fromEntries(await Promise.all(SKILLS.map(async (s) => [s, await skillProgress(userId, s, skillLevel(p, s))] as const))) as Record<Skill, Awaited<ReturnType<typeof skillProgress>>>;
  const byModule = await db.all("SELECT module, COUNT(DISTINCT content_id) AS lessons, COUNT(*) AS attempts, AVG(score) AS avg FROM attempts WHERE user_id=? GROUP BY module", userId);
  const competencies = (await db.all<{ item_id: string; status: string; evidence_count: number; recent_avg: number }>(
    "SELECT item_id, status, evidence_count, recent_avg FROM mastery WHERE user_id=? AND item_type='competency' ORDER BY item_id", userId,
  )).map((c) => {
    const [skill, level, focus] = c.item_id.split(":");
    return { ...c, skill, level, focus, recent_avg: Math.round(c.recent_avg) };
  });
  const evaluations = (await db.all<{ section_scores: string }>(
    "SELECT id, type, level, score, section_scores, passed, created_at FROM evaluations WHERE user_id=? ORDER BY created_at DESC LIMIT 30", userId,
  )).map((e) => ({ ...e, section_scores: json(e.section_scores, {}) }));
  const levelHistory = await db.all("SELECT skill, level, reason, created_at FROM level_history WHERE user_id=? ORDER BY created_at, id", userId);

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
    streak: await streak(userId),
    vocabulary: await vocabularyStats(userId),
    grammar: await grammarStats(userId),
    competencies,
    frequentErrors: await frequentErrors(userId),
    weekly: await series(userId, 'IYYY-"W"IW', 84),
    monthly: await series(userId, "YYYY-MM", 365),
    evaluations,
    levelHistory,
    strengths: ranked.slice(0, 2).filter((s) => s.avg >= 70),
    weaknesses: ranked.slice(-2).reverse().filter((s) => s.avg < 75),
  };
}

export async function calendar(userId: number, days = 120) {
  const tz = await userTimezone(userId);
  return db.all<{ day: string; activities: number; seconds: number }>(
    `SELECT (created_at AT TIME ZONE ?)::date AS day, COUNT(*) AS activities, SUM(duration_sec) AS seconds
     FROM attempts WHERE user_id=? AND created_at >= now() - make_interval(days => ?) GROUP BY 1 ORDER BY 1`,
    tz, userId, days,
  );
}

export async function todayMinutes(userId: number): Promise<number> {
  const tz = await userTimezone(userId);
  const r = (await db.get<{ s: number }>(
    "SELECT COALESCE(SUM(duration_sec),0) AS s FROM attempts WHERE user_id=? AND (created_at AT TIME ZONE ?)::date = (now() AT TIME ZONE ?)::date",
    userId, tz, tz,
  ))!;
  return Math.round(r.s / 60);
}

export { LEVELS };
