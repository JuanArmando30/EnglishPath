/**
 * Pruebas de la integración con JACR: un servidor HTTP local hace de JACR y verifica
 * la firma HMAC, el formato de los eventos, los reintentos y que no haya duplicados.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http, { type Server } from "node:http";
import crypto from "node:crypto";

process.env.PGLITE_DIR = "memory://";
process.env.DATABASE_URL = "";
process.env.NODE_ENV = "test";
process.env.GROQ_API_KEY = "";
process.env.ENABLE_EXTERNAL_DICTIONARY = "false";
process.env.CRON_SECRET = "cron-secret-for-tests";

const SECRET = "s".repeat(40);
let app: Server, hook: Server;
let base = "", hookUrl = "", cookie = "";
let hookStatus = 200;
const received: { signature: string; body: string; parsed: any }[] = [];

async function api(method: string, url: string, body?: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(base + url, {
    method,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const set = res.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  const text = await res.text();
  let data: any = null;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}

function verify(sigHeader: string, body: string) {
  const m = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(sigHeader);
  if (!m) return false;
  const expected = crypto.createHmac("sha256", SECRET).update(`${m[1]}.${body}`).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(m[2]));
}
const events = () => received.flatMap((r) => r.parsed.events);

before(async () => {
  hook = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      received.push({ signature: String(req.headers["x-englishpath-signature"] ?? ""), body, parsed: JSON.parse(body) });
      res.statusCode = hookStatus;
      res.end("{}");
    });
  });
  await new Promise<void>((r) => hook.listen(0, "127.0.0.1", () => r()));
  hookUrl = `http://127.0.0.1:${(hook.address() as { port: number }).port}/api/v1/integrations/englishpath/events`;

  const { createApp } = await import("../index.js");
  await new Promise<void>((r) => { app = createApp().listen(0, () => r()); });
  base = `http://127.0.0.1:${(app.address() as { port: number }).port}/api`;
  const reg = await api("POST", "/auth/register", { name: "Integración", email: "int@example.com", password: "password123", timezone: "America/Mexico_City" });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.profile.timezone, "America/Mexico_City");
});

after(async () => {
  app.close();
  hook.close();
  const { closeDb } = await import("../db/database.js");
  await closeDb();
});

test("sin conexión con JACR no se generan eventos", async () => {
  await api("POST", "/grammar/modal-verbs/practice", { answers: { mv1: 0 }, durationSec: 30 });
  const { db } = await import("../db/database.js");
  const n = (await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM integration_outbox"))!.n;
  assert.equal(n, 0);
  const st = await api("GET", "/integrations/jacr");
  assert.equal(st.data.linked, false);
});

test("validación: URL insegura, secreto corto y zona horaria inválida", async () => {
  const insecure = await api("PUT", "/integrations/jacr", { endpoint: "http://example.com/hook", secret: SECRET });
  assert.equal(insecure.status, 400);
  const short = await api("PUT", "/integrations/jacr", { endpoint: hookUrl, secret: "corto" });
  assert.equal(short.status, 400);
  const tz = await api("PUT", "/profile", { timezone: "Marte/Olympus" });
  assert.equal(tz.status, 400);
});

test("conectar: guarda el secreto cifrado y envía un ping firmado", async () => {
  const r = await api("PUT", "/integrations/jacr", { endpoint: hookUrl, secret: SECRET });
  assert.equal(r.status, 200);
  assert.equal(r.data.linked, true);
  assert.equal(r.data.ping.ok, true);
  assert.equal(received.length, 1);
  assert.ok(verify(received[0].signature, received[0].body), "firma HMAC válida");
  assert.equal(received[0].parsed.events[0].type, "ping");
  const { db } = await import("../db/database.js");
  const row = (await db.get<{ secret_enc: string }>("SELECT secret_enc FROM integration_links"))!;
  assert.ok(!row.secret_enc.includes(SECRET), "el secreto no se guarda en claro");
  // la respuesta nunca devuelve el secreto
  assert.ok(!JSON.stringify(r.data).includes(SECRET));
});

test("una actividad genera un evento que llega firmado y sin datos privados", async () => {
  received.length = 0;
  const sub = await api("POST", "/reading/r-b1-remote-work/submit", { answers: { q1: 1, q2: false, q3: 1, q4: 1, q5: 1, q6: 0, q7: "Texto privado del alumno" }, durationSec: 300 });
  assert.equal(sub.status, 200);
  const st = await api("GET", "/integrations/jacr");
  assert.equal(st.data.pending, 1);
  const d = await api("POST", "/integrations/jacr/dispatch");
  assert.equal(d.data.sent, 1);
  assert.equal(d.data.status.pending, 0);
  assert.ok(verify(received[0].signature, received[0].body));
  const ev = events()[0];
  assert.equal(ev.type, "attempt.recorded");
  assert.equal(ev.schemaVersion, 1);
  assert.equal(ev.source, "englishpath");
  assert.match(ev.id, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.match(ev.occurredAt, /Z$/);
  assert.equal(ev.data.attemptId, sub.data.attemptId);
  assert.equal(ev.data.skill, "reading");
  assert.equal(ev.data.durationSec, 300);
  assert.equal(ev.data.contentTitle.length > 0, true);
  assert.ok(!received[0].body.includes("Texto privado del alumno"), "no se envían respuestas del alumno");
});

test("si JACR falla, el evento se conserva y se reintenta con espera", async () => {
  received.length = 0;
  hookStatus = 500;
  await api("POST", "/vocabulary/review", { wordId: (await api("GET", "/vocabulary/review")).data.new[0].id, quality: 4, durationSec: 12 });
  const d = await api("POST", "/integrations/jacr/dispatch");
  assert.equal(d.data.failed >= 1, true);
  assert.equal(d.data.status.last_error, "JACR respondió 500");
  assert.ok(d.data.status.pending >= 1);
  // Inmediatamente después no se reintenta (espera exponencial)
  const again = await api("POST", "/integrations/jacr/dispatch");
  assert.equal(again.data.sent + again.data.failed, 0);
  // Simula que pasó el tiempo de espera y JACR se recupera
  hookStatus = 200;
  const { db } = await import("../db/database.js");
  await db.run("UPDATE integration_outbox SET next_attempt_at = now() WHERE delivered_at IS NULL");
  const ok = await api("POST", "/integrations/jacr/dispatch");
  assert.ok(ok.data.sent >= 2, "llegan el repaso y el cambio de estado de la palabra");
  const types = events().map((e: any) => e.type);
  assert.ok(types.includes("attempt.recorded"));
  assert.ok(types.includes("vocab.status_changed"));
  const status = events().find((e: any) => e.type === "vocab.status_changed");
  assert.equal(status.data.from, "to_learn");
  assert.equal(status.data.to, "developing");
  assert.equal(ok.data.status.last_error, null);
});

test("evento y registro son atómicos: si la transacción falla, no queda ninguno", async () => {
  const { db, tx } = await import("../db/database.js");
  const { recordActivity } = await import("../services/activity.js");
  const user = (await db.get<{ id: number }>("SELECT id FROM users WHERE email='int@example.com'"))!;
  const before = (await db.get<{ a: number; o: number }>("SELECT (SELECT COUNT(*) FROM attempts) AS a, (SELECT COUNT(*) FROM integration_outbox) AS o"))!;
  await assert.rejects(
    tx(async () => {
      await recordActivity({ userId: user.id, module: "reading", skill: "reading", contentId: "x", level: "B1", score: 50, durationSec: 10, isAssessment: false });
      throw new Error("fallo simulado");
    }),
  );
  const after = (await db.get<{ a: number; o: number }>("SELECT (SELECT COUNT(*) FROM attempts) AS a, (SELECT COUNT(*) FROM integration_outbox) AS o"))!;
  assert.deepEqual(after, before);
});

test("resincronizar reenvía el historial con los mismos ids (JACR no duplica)", async () => {
  const firstIds = new Set(events().map((e: any) => e.id));
  const earlier = received.length;
  const r = await api("POST", "/integrations/jacr/resync");
  assert.equal(r.status, 200);
  assert.ok(r.data.counts.attempts >= 3);
  assert.ok(r.data.sent > 0);
  const resent = received.slice(earlier).flatMap((x) => x.parsed.events);
  const types = new Set(resent.map((e: any) => e.type));
  assert.ok(types.has("attempt.recorded") && types.has("vocab.status_changed") && types.has("snapshot.daily"));
  // Este usuario no hizo la prueba de colocación: no hay cambios de nivel que reenviar
  assert.equal(r.data.counts.levelChanges, 0);
  assert.ok(!types.has("level.changed"));
  // Los eventos que ya se habían enviado vuelven con el mismo id
  assert.ok(resent.some((e: any) => firstIds.has(e.id)), "ids deterministas");
  const attemptEvents = resent.filter((e: any) => e.type === "attempt.recorded");
  assert.equal(new Set(attemptEvents.map((e: any) => e.id)).size, attemptEvents.length, "sin ids repetidos en el reenvío");
  const snap = resent.find((e: any) => e.type === "snapshot.daily");
  assert.equal(snap.data.timezone, "America/Mexico_City");
  assert.ok("vocabulary" in snap.data && "levels" in snap.data);
});

test("tutor: los mensajes se agrupan en sesiones con silencios de más de 10 minutos", async () => {
  const { tutorSessions } = await import("../services/integration.js");
  const at = (min: number) => new Date(Date.UTC(2026, 10, 20, 18, 0) + min * 60_000).toISOString();
  const s = tutorSessions([
    { id: 1, role: "user", created_at: at(0) },
    { id: 2, role: "assistant", created_at: at(1) },
    { id: 3, role: "user", created_at: at(8) },
    { id: 4, role: "assistant", created_at: at(9) },
    { id: 5, role: "user", created_at: at(40) }, // nueva sesión
    { id: 6, role: "assistant", created_at: at(41) },
  ]);
  assert.equal(s.length, 2);
  assert.equal(s[0].durationSec, 9 * 60 + 60);
  assert.equal(s[0].userMessages, 2);
  assert.equal(s[1].firstId, 5);
});

test("cron diario: requiere el secreto y envía el snapshot", async () => {
  const no = await fetch(`${base}/cron/daily`);
  assert.equal(no.status, 401);
  const earlier = received.length;
  const ok = await fetch(`${base}/cron/daily`, { headers: { Authorization: "Bearer cron-secret-for-tests" } });
  assert.equal(ok.status, 200);
  const body = (await ok.json()) as any;
  assert.equal(body.users, 1);
  // El snapshot del día no cambió desde la resincronización: mismo id, no se duplica
  assert.equal(received.length, earlier);
});

test("colocación: los cambios de nivel y la evaluación llegan como eventos", async () => {
  const earlier = received.length;
  const s = await api("POST", "/evaluations/start", { type: "placement" });
  const answers = { pa1: 1, pa2: 2, pa3: 1, pa4: 2, pb1: 1, pb2: 2, pb3: 1, pb4: 0, pr1: 1, pr2: false, pl1: 1 };
  const sub = await api("POST", `/evaluations/${s.data.sessionId}/submit`, { answers, durationSec: 600 });
  assert.equal(sub.status, 200);
  await api("POST", "/integrations/jacr/dispatch");
  const evs = received.slice(earlier).flatMap((x) => x.parsed.events);
  const levels = evs.filter((e: any) => e.type === "level.changed");
  assert.equal(levels.length, 5); // overall + 4 habilidades
  assert.ok(levels.some((e: any) => e.data.skill === "overall" && e.data.level === "B1"));
  const ev = evs.find((e: any) => e.type === "evaluation.completed");
  assert.equal(ev.data.type, "placement");
  assert.equal(ev.data.evaluationId, sub.data.evaluationId);
});

test("desconectar elimina la conexión y los eventos pendientes", async () => {
  hookStatus = 500;
  await api("POST", "/grammar/modal-verbs/practice", { answers: { mv1: 1 }, durationSec: 20 });
  const d = await api("DELETE", "/integrations/jacr");
  assert.equal(d.data.linked, false);
  assert.equal(d.data.pending, 0);
  hookStatus = 200;
});
