import crypto from "node:crypto";
import { waitUntil } from "@vercel/functions";
import { db, tx, json } from "../db/database.js";
import { config } from "../config.js";
import { HttpError } from "../middleware/http.js";
import { READINGS } from "../content/reading.js";
import { LISTENINGS } from "../content/listening.js";
import { WRITING_PROMPTS } from "../content/writing.js";
import { SPEAKING } from "../content/speaking.js";
import { GRAMMAR } from "../content/grammar.js";
import { vocabById } from "../content/vocabulary.js";
import { wordStatus } from "./srs.js";
import { dateInZone } from "../db/database.js";

/**
 * Integración con JACR mediante "transactional outbox":
 *  1. Cada registro relevante escribe un evento en `integration_outbox` DENTRO de la misma transacción
 *     (si la operación falla, el evento no existe; si JACR está caído, el evento espera).
 *  2. El dispatcher envía lotes firmados con HMAC-SHA256 y reintenta con espera exponencial.
 *  3. Los ids de evento son deterministas (hash del registro de origen): reenviar o resincronizar
 *     nunca duplica datos en JACR, que descarta ids repetidos.
 * Solo se envían métricas: nunca textos de writing, audios, transcripciones ni mensajes del tutor.
 */

export const EVENT_SCHEMA_VERSION = 1;
export type EventType = "attempt.recorded" | "vocab.status_changed" | "level.changed" | "evaluation.completed" | "tutor.session" | "snapshot.daily" | "ping";

const MAX_ATTEMPTS = 20;
const BATCH = 50;

// ───────────────────────────── Utilidades ─────────────────────────────
/** UUID determinista a partir de una clave (mismo origen → mismo id). */
export function eventId(userId: number, key: string): string {
  const h = crypto.createHash("sha256").update(`englishpath:${userId}:${key}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 0x3) | 0x8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const hash = (v: unknown) => crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);

function encryptionKey(): Buffer {
  return Buffer.from(crypto.hkdfSync("sha256", config.jwtSecret, "englishpath", "integration-secret", 32));
}
export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString("base64");
}
export function decryptSecret(stored: string): string {
  const raw = Buffer.from(stored, "base64");
  const d = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), raw.subarray(0, 12));
  d.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8");
}

/** Firma: HMAC-SHA256(secreto, "<timestamp>.<cuerpo>") en hexadecimal. */
export function sign(secret: string, timestamp: number, body: string): string {
  return crypto.createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

/** Título legible del contenido de un intento (para mostrarlo en JACR sin depender del catálogo). */
export function contentTitle(module: string, contentId: string): string {
  if (contentId.startsWith("card:")) return `Repaso: ${vocabById.get(contentId.slice(5))?.word ?? contentId.slice(5)}`;
  if (contentId.startsWith("quiz-")) return `Quiz de vocabulario ${contentId.slice(5)}`;
  if (contentId.startsWith("order-")) return `Orden de palabras ${contentId.slice(6)}`;
  if (contentId.startsWith("custom-")) return "Ejercicio personalizado";
  if (contentId.startsWith("exam-") || module === "evaluation") {
    const named = [...READINGS, ...LISTENINGS, ...WRITING_PROMPTS, ...SPEAKING].find((x) => x.id === contentId);
    return named ? `Evaluación: ${named.title}` : "Evaluación";
  }
  const all: { id: string; title: string }[] = [...READINGS, ...LISTENINGS, ...WRITING_PROMPTS, ...SPEAKING, ...GRAMMAR];
  return all.find((x) => x.id === contentId)?.title ?? contentId;
}

// ───────────────────────────── Encolar ─────────────────────────────
export async function isLinked(userId: number): Promise<boolean> {
  return Boolean(await db.get("SELECT 1 AS ok FROM integration_links WHERE user_id=? AND status='active'", userId));
}

interface EnqueueOpts {
  /** Clave del registro de origen (determina el id del evento). */
  key: string;
  occurredAt?: string | null;
  /** Reemplaza eventos pendientes con la misma clave (p. ej. una sesión del tutor que se alarga). */
  dedupeKey?: string;
  /** Reenviar aunque ya se haya entregado (resincronización). */
  resend?: boolean;
}

export async function enqueue(userId: number, type: EventType, data: Record<string, unknown>, opts: EnqueueOpts): Promise<void> {
  if (!(await isLinked(userId))) return;
  const id = eventId(userId, `${type}:${opts.key}`);
  if (opts.dedupeKey) await db.run("DELETE FROM integration_outbox WHERE user_id=? AND dedupe_key=? AND delivered_at IS NULL AND id <> ?", userId, opts.dedupeKey, id);
  const conflict = opts.resend
    ? "DO UPDATE SET payload=excluded.payload, delivered_at=NULL, attempts=0, next_attempt_at=now(), last_error=NULL"
    : "DO NOTHING";
  await db.run(
    `INSERT INTO integration_outbox (id, user_id, type, payload, dedupe_key, occurred_at) VALUES (?,?,?,?,?, COALESCE(?::timestamptz, now()))
     ON CONFLICT (id) ${conflict}`,
    id, userId, type, JSON.stringify(data), opts.dedupeKey ?? null, opts.occurredAt ?? null,
  );
  scheduleDispatch(userId);
}

export interface AttemptRow {
  id: number; module: string; skill: string; content_id: string; level: string; score: number | null;
  correct: number; total: number; duration_sec: number; is_assessment: number; details: string; created_at: string;
}
export function attemptData(a: AttemptRow) {
  const d = json<Record<string, unknown>>(a.details, {});
  return {
    attemptId: a.id, module: a.module, skill: a.skill, contentId: a.content_id, contentTitle: contentTitle(a.module, a.content_id),
    level: a.level, score: a.score, correct: a.correct, total: a.total, durationSec: a.duration_sec, isAssessment: Boolean(a.is_assessment),
    examType: (d.examType as string | undefined) ?? null, kind: (d.kind as string | undefined) ?? null,
  };
}
export async function enqueueAttempt(userId: number, attemptId: number, resend = false) {
  const a = await db.get<AttemptRow>("SELECT * FROM attempts WHERE id=? AND user_id=?", attemptId, userId);
  if (a) await enqueue(userId, "attempt.recorded", attemptData(a), { key: `attempt:${a.id}`, occurredAt: a.created_at, resend });
}

export async function enqueueWordStatus(userId: number, wordId: string, from: string, to: string, occurredAt: string, opts: { approximate?: boolean; resend?: boolean } = {}) {
  const w = vocabById.get(wordId);
  await enqueue(
    userId, "vocab.status_changed",
    { wordId, word: w?.word ?? wordId, level: w?.level ?? null, from, to, approximate: Boolean(opts.approximate) },
    { key: `word:${wordId}:${to}:${opts.approximate ? "backfill" : occurredAt}`, occurredAt, resend: opts.resend },
  );
}

export async function enqueueLevelChange(userId: number, levelHistoryId: number, resend = false) {
  const r = await db.get<{ id: number; skill: string; level: string; reason: string; created_at: string }>("SELECT * FROM level_history WHERE id=? AND user_id=?", levelHistoryId, userId);
  if (r) await enqueue(userId, "level.changed", { levelChangeId: r.id, skill: r.skill, level: r.level, reason: r.reason }, { key: `level:${r.id}`, occurredAt: r.created_at, resend });
}

export async function enqueueEvaluation(userId: number, evaluationId: number, resend = false) {
  const e = await db.get<{ id: number; type: string; level: string | null; score: number | null; section_scores: string; passed: number | null; created_at: string }>(
    "SELECT id, type, level, score, section_scores, passed, created_at FROM evaluations WHERE id=? AND user_id=?", evaluationId, userId,
  );
  if (e)
    await enqueue(
      userId, "evaluation.completed",
      { evaluationId: e.id, type: e.type, level: e.level, score: e.score, sectionScores: json(e.section_scores, {}), passed: e.passed === null ? null : Boolean(e.passed) },
      { key: `evaluation:${e.id}`, occurredAt: e.created_at, resend },
    );
}

// ───────────────────────────── Tutor de IA ─────────────────────────────
/** Silencio (minutos) que cierra una sesión del tutor. */
export const TUTOR_SESSION_GAP_MIN = 10;

type Msg = { id: number; role: string; created_at: string };
/** Agrupa mensajes en sesiones: un silencio de más de 10 min inicia una nueva. */
export function tutorSessions(messages: Msg[]) {
  const sessions: Msg[][] = [];
  for (const m of messages) {
    const cur = sessions[sessions.length - 1];
    const last = cur?.[cur.length - 1];
    if (last && new Date(m.created_at).getTime() - new Date(last.created_at).getTime() <= TUTOR_SESSION_GAP_MIN * 60_000) cur.push(m);
    else sessions.push([m]);
  }
  return sessions.map((s) => {
    const start = new Date(s[0].created_at).getTime(), end = new Date(s[s.length - 1].created_at).getTime();
    // +60 s: tiempo de lectura de la última respuesta. Tope: 2 h.
    const durationSec = Math.min(7200, Math.max(60, Math.round((end - start) / 1000) + 60));
    return { firstId: s[0].id, lastId: s[s.length - 1].id, startedAt: s[0].created_at, endedAt: s[s.length - 1].created_at, durationSec, userMessages: s.filter((m) => m.role === "user").length };
  });
}

export async function enqueueTutorSessions(userId: number, conversationId: number, opts: { onlyLast?: boolean; resend?: boolean } = {}) {
  if (!(await isLinked(userId))) return;
  const conv = await db.get<{ id: number; mode: string }>("SELECT id, mode FROM tutor_conversations WHERE id=? AND user_id=?", conversationId, userId);
  if (!conv) return;
  const msgs = await db.all<Msg>("SELECT id, role, created_at FROM tutor_messages WHERE conversation_id=? ORDER BY id", conversationId);
  const sessions = tutorSessions(msgs);
  for (const s of opts.onlyLast ? sessions.slice(-1) : sessions) {
    if (!s.userMessages) continue;
    const sessionId = `tutor:${conv.id}:${s.firstId}`;
    await enqueue(
      userId, "tutor.session",
      { sessionId, conversationId: conv.id, mode: conv.mode, startedAt: s.startedAt, endedAt: s.endedAt, durationSec: s.durationSec, userMessages: s.userMessages },
      { key: `${sessionId}:${s.lastId}`, dedupeKey: sessionId, occurredAt: s.startedAt, resend: opts.resend },
    );
  }
}

// ───────────────────────────── Snapshot diario ─────────────────────────────
export async function enqueueSnapshot(userId: number, resend = false) {
  if (!(await isLinked(userId))) return;
  const { getProfile, userTimezone, vocabularyStats, grammarStats, frequentErrors, streak } = await import("./progress.js");
  const p = await getProfile(userId);
  const tz = await userTimezone(userId);
  const g = await grammarStats(userId);
  const data = {
    date: dateInZone(new Date(), tz),
    timezone: tz,
    levels: { overall: p.overall_level, reading: p.reading_level, listening: p.listening_level, writing: p.writing_level, speaking: p.speaking_level },
    vocabulary: await vocabularyStats(userId),
    grammar: { mastered: g.mastered, developing: g.developing, toLearn: g.toLearn },
    topErrors: (await frequentErrors(userId, 30, 5)).map((e) => ({ category: e.category, count: e.count })),
    streak: await streak(userId),
  };
  await enqueue(userId, "snapshot.daily", data, { key: `snapshot:${data.date}:${hash(data)}`, dedupeKey: `snapshot:${data.date}`, resend });
}

// ───────────────────────────── Resincronización (historial completo) ─────────────────────────────
export async function resync(userId: number) {
  if (!(await isLinked(userId))) throw new HttpError(400, "Primero conecta JACR");
  return tx(async () => {
    const attempts = await db.all<{ id: number }>("SELECT id FROM attempts WHERE user_id=? ORDER BY id", userId);
    for (const a of attempts) await enqueueAttempt(userId, a.id, true);
    const levels = await db.all<{ id: number }>("SELECT id FROM level_history WHERE user_id=? ORDER BY id", userId);
    for (const l of levels) await enqueueLevelChange(userId, l.id, true);
    const evals = await db.all<{ id: number }>("SELECT id FROM evaluations WHERE user_id=? ORDER BY id", userId);
    for (const e of evals) await enqueueEvaluation(userId, e.id, true);
    // El historial de cambios de estado de cada palabra no se guardaba: se reconstruye el estado actual (aproximado).
    const cards = await db.all<{ word_id: string; repetitions: number; interval_days: number; review_count: number; correct_count: number; last_reviewed: string | null }>(
      "SELECT * FROM vocab_cards WHERE user_id=? AND review_count > 0", userId,
    );
    let words = 0;
    for (const c of cards) {
      const st = wordStatus(c);
      if (st === "to_learn") continue;
      words++;
      await enqueueWordStatus(userId, c.word_id, "to_learn", st, c.last_reviewed ?? new Date().toISOString(), { approximate: true, resend: true });
    }
    const convs = await db.all<{ id: number }>("SELECT id FROM tutor_conversations WHERE user_id=?", userId);
    for (const c of convs) await enqueueTutorSessions(userId, c.id, { resend: true });
    await enqueueSnapshot(userId, true);
    return { attempts: attempts.length, levelChanges: levels.length, evaluations: evals.length, words, conversations: convs.length };
  });
}

// ───────────────────────────── Envío ─────────────────────────────
type OutboxRow = { id: string; type: string; payload: string; occurred_at: string; attempts: number };
type LinkRow = { user_id: number; endpoint: string; secret_enc: string };

function envelope(e: OutboxRow) {
  return { id: e.id, type: e.type, schemaVersion: EVENT_SCHEMA_VERSION, occurredAt: e.occurred_at, source: "englishpath", data: json(e.payload, {}) };
}

async function post(link: LinkRow, events: unknown[]): Promise<{ ok: boolean; status: number | null; error: string | null }> {
  let secret: string;
  try {
    secret = decryptSecret(link.secret_enc);
  } catch {
    return { ok: false, status: null, error: "No se pudo descifrar el secreto (¿cambió JWT_SECRET?). Vuelve a conectar JACR." };
  }
  const body = JSON.stringify({ source: "englishpath", schemaVersion: EVENT_SCHEMA_VERSION, sentAt: new Date().toISOString(), events });
  const t = Math.floor(Date.now() / 1000);
  try {
    const res = await fetch(link.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "EnglishPath-Integration/1", "X-EnglishPath-Signature": `t=${t},v1=${sign(secret, t, body)}` },
      body,
      signal: AbortSignal.timeout(10_000),
      redirect: "error",
    });
    return res.ok ? { ok: true, status: res.status, error: null } : { ok: false, status: res.status, error: `JACR respondió ${res.status}` };
  } catch (e) {
    return { ok: false, status: null, error: e instanceof Error && e.name === "TimeoutError" ? "Tiempo de espera agotado" : "No se pudo conectar con JACR" };
  }
}

export async function dispatchPending(userId?: number): Promise<{ sent: number; failed: number; errors: string[] }> {
  const links = await db.all<LinkRow>(
    `SELECT user_id, endpoint, secret_enc FROM integration_links WHERE status='active'${userId ? " AND user_id=?" : ""}`,
    ...(userId ? [userId] : []),
  );
  let sent = 0, failed = 0;
  const errors: string[] = [];
  for (const link of links) {
    for (let round = 0; round < 20; round++) {
      const batch = await db.all<OutboxRow>(
        `SELECT id, type, payload, occurred_at, attempts FROM integration_outbox
         WHERE user_id=? AND delivered_at IS NULL AND next_attempt_at <= now() AND attempts < ?
         ORDER BY occurred_at, created_at LIMIT ?`,
        link.user_id, MAX_ATTEMPTS, BATCH,
      );
      if (!batch.length) break;
      const r = await post(link, batch.map(envelope));
      const ids = batch.map((b) => b.id);
      const marks = ids.map(() => "?").join(",");
      if (r.ok) {
        await db.run(`UPDATE integration_outbox SET delivered_at=now(), last_error=NULL WHERE id IN (${marks})`, ...ids);
        await db.run("UPDATE integration_links SET last_success_at=now(), last_error=NULL WHERE user_id=?", link.user_id);
        sent += batch.length;
      } else {
        // Espera exponencial: 30 s, 1 min, 2 min… hasta 6 h
        await db.run(
          `UPDATE integration_outbox SET attempts=attempts+1, last_error=?,
             next_attempt_at=now() + make_interval(secs => LEAST(21600, 30 * power(2, attempts))) WHERE id IN (${marks})`,
          r.error, ...ids,
        );
        await db.run("UPDATE integration_links SET last_error=?, last_error_at=now() WHERE user_id=?", r.error, link.user_id);
        failed += batch.length;
        errors.push(r.error ?? "Error");
        break;
      }
    }
  }
  return { sent, failed, errors };
}

const scheduled = new Set<number>();
/** Programa un envío poco después de confirmar la transacción (en Vercel, `waitUntil` mantiene viva la función). */
export function scheduleDispatch(userId: number) {
  if (!config.autoDispatch || scheduled.has(userId)) return;
  scheduled.add(userId);
  const p = new Promise<void>((r) => setTimeout(r, 1500).unref?.())
    .then(() => dispatchPending(userId))
    .catch(() => undefined)
    .finally(() => scheduled.delete(userId));
  try {
    waitUntil(p);
  } catch {
    /* fuera de Vercel no hace falta */
  }
}

// ───────────────────────────── Gestión de la conexión ─────────────────────────────
function validateEndpoint(raw: string): string {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new HttpError(400, "La URL de JACR no es válida");
  }
  const host = u.hostname.replace(/^\[|\]$/g, "");
  const local = ["localhost", "127.0.0.1", "::1"].includes(host);
  if (u.protocol !== "https:" && !(u.protocol === "http:" && local && !config.isProduction))
    throw new HttpError(400, "La URL de JACR debe usar https:// (http solo se permite con localhost en desarrollo)");
  // En producción no se permiten destinos internos (evita usar el servidor para alcanzar redes privadas)
  if (config.isProduction && (local || /^(10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/.test(host) || host.endsWith(".internal")))
    throw new HttpError(400, "La URL de JACR no puede apuntar a una red privada");
  return u.toString();
}

export async function setLink(userId: number, endpoint: string, secret: string) {
  const url = validateEndpoint(endpoint);
  await db.run(
    `INSERT INTO integration_links (user_id, endpoint, secret_enc, status) VALUES (?,?,?, 'active')
     ON CONFLICT (user_id) DO UPDATE SET endpoint=excluded.endpoint, secret_enc=excluded.secret_enc, status='active', last_error=NULL, last_error_at=NULL`,
    userId, url, encryptSecret(secret),
  );
  const link = (await db.get<LinkRow>("SELECT user_id, endpoint, secret_enc FROM integration_links WHERE user_id=?", userId))!;
  const ping = await post(link, [{ id: eventId(userId, `ping:${Date.now()}`), type: "ping", schemaVersion: EVENT_SCHEMA_VERSION, occurredAt: new Date().toISOString(), source: "englishpath", data: {} }]);
  if (ping.ok) await db.run("UPDATE integration_links SET last_success_at=now() WHERE user_id=?", userId);
  else await db.run("UPDATE integration_links SET last_error=?, last_error_at=now() WHERE user_id=?", ping.error, userId);
  return ping;
}

export async function unlink(userId: number) {
  await tx(async () => {
    await db.run("DELETE FROM integration_outbox WHERE user_id=? AND delivered_at IS NULL", userId);
    await db.run("DELETE FROM integration_links WHERE user_id=?", userId);
  });
}

export async function linkStatus(userId: number) {
  const l = await db.get<{ endpoint: string; status: string; created_at: string; last_success_at: string | null; last_error: string | null; last_error_at: string | null }>(
    "SELECT endpoint, status, created_at, last_success_at, last_error, last_error_at FROM integration_links WHERE user_id=?", userId,
  );
  const counts = (await db.get<{ pending: number; delivered: number; stuck: number }>(
    `SELECT COUNT(*) FILTER (WHERE delivered_at IS NULL AND attempts < ?) AS pending,
            COUNT(*) FILTER (WHERE delivered_at IS NOT NULL) AS delivered,
            COUNT(*) FILTER (WHERE delivered_at IS NULL AND attempts >= ?) AS stuck
     FROM integration_outbox WHERE user_id=?`,
    MAX_ATTEMPTS, MAX_ATTEMPTS, userId,
  ))!;
  return { linked: Boolean(l), ...(l ?? {}), ...counts };
}

/** Tarea diaria (Vercel Cron): snapshot de cada usuario conectado, reintentos y limpieza. */
export async function dailyJob() {
  const users = await db.all<{ user_id: number }>("SELECT user_id FROM integration_links WHERE status='active'");
  for (const u of users) await enqueueSnapshot(u.user_id);
  // Reactiva eventos atascados una vez al día (por si JACR estuvo caído mucho tiempo)
  await db.run("UPDATE integration_outbox SET attempts=? , next_attempt_at=now() WHERE delivered_at IS NULL AND attempts >= ?", MAX_ATTEMPTS - 3, MAX_ATTEMPTS);
  const result = await dispatchPending();
  await db.run("DELETE FROM integration_outbox WHERE delivered_at < now() - interval '30 days'");
  await db.run("DELETE FROM rate_limits WHERE reset_at < now() - interval '1 day'");
  await db.run("DELETE FROM vocab_quizzes WHERE created_at < now() - interval '1 day'");
  await db.run("DELETE FROM dictionary_cache WHERE created_at < now() - interval '90 days'");
  return { users: users.length, ...result };
}
