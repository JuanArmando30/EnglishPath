/**
 * Prueba de integración: recorre el flujo completo de un estudiante contra la API real
 * con una base de datos temporal. La IA se desactiva para verificar que las funciones que
 * la requieren responden con un aviso explícito (no simulan resultados).
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";

// Postgres embebido (PGlite) en memoria: cada ejecución empieza con una base vacía
process.env.PGLITE_DIR = "memory://";
process.env.DATABASE_URL = "";
process.env.NODE_ENV = "test";
process.env.GROQ_API_KEY = "";
process.env.ENABLE_EXTERNAL_DICTIONARY = "false";

let server: Server;
let base = "";
let cookie = "";

async function api(method: string, url: string, body?: unknown) {
  const res = await fetch(base + url, {
    method,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const set = res.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  const text = await res.text();
  let data: any = null;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}

before(async () => {
  const { createApp } = await import("../index.js");
  await new Promise<void>((resolve) => {
    server = createApp().listen(0, () => resolve());
  });
  const addr = server.address() as { port: number };
  base = `http://127.0.0.1:${addr.port}/api`;
});
after(async () => {
  server.close();
  const { closeDb } = await import("../db/database.js");
  await closeDb();
});

test("auth: validation, register, me, login", async () => {
  const bad = await api("POST", "/auth/register", { name: "A", email: "nope", password: "123" });
  assert.equal(bad.status, 400);
  assert.ok(bad.data.fields.length >= 2);
  const unauth = await api("GET", "/dashboard");
  assert.equal(unauth.status, 401);
  const r = await api("POST", "/auth/register", { name: "Test User", email: "test@example.com", password: "password123" });
  assert.equal(r.status, 201);
  assert.equal(r.data.profile.placement_done, false);
  const dup = await api("POST", "/auth/register", { name: "Test User", email: "test@example.com", password: "password123" });
  assert.equal(dup.status, 409);
  const wrong = await api("POST", "/auth/login", { email: "test@example.com", password: "wrongpass1" });
  assert.equal(wrong.status, 401);
  const ok = await api("POST", "/auth/login", { email: "test@example.com", password: "password123" });
  assert.equal(ok.status, 200);
});

test("placement: answers stay server-side and levels are assigned", async () => {
  const s = await api("POST", "/evaluations/start", { type: "placement" });
  assert.equal(s.status, 200);
  const g = s.data.sections.grammar;
  assert.ok(g.length > 10);
  assert.ok(!("answer" in g[0]));
  // Responde correctamente A1–A2 (índices conocidos) y deja el resto en blanco
  const answers: Record<string, unknown> = { pa1: 1, pa2: 2, pa3: 1, pa4: 2, pb1: 1, pb2: 2, pb3: 1, pb4: 0, pr1: 1, pr2: false, pl1: 1 };
  const sub = await api("POST", `/evaluations/${s.data.sessionId}/submit`, { answers, durationSec: 600 });
  assert.equal(sub.status, 200);
  assert.equal(sub.data.report.placementLevels.overall, "B1");
  assert.ok(sub.data.report.notEvaluated.some((n: any) => n.section === "writing"));
  const again = await api("POST", `/evaluations/${s.data.sessionId}/submit`, { answers, durationSec: 600 });
  assert.equal(again.status, 409);
  const me = await api("GET", "/auth/me");
  assert.equal(me.data.profile.placement_done, true);
  assert.equal(me.data.profile.overall_level, "B1");
});

test("profile: update goals and validation", async () => {
  const r = await api("PUT", "/profile", { goals: ["Trabajo", "Viajes"], daily_minutes: 30, preferred_accent: "en-GB" });
  assert.equal(r.status, 200);
  assert.deepEqual(r.data.profile.goals, ["Trabajo", "Viajes"]);
  const bad = await api("PUT", "/profile", { daily_minutes: 1 });
  assert.equal(bad.status, 400);
});

test("reading: grading, explanations, open answers flagged without AI, attempt recorded", async () => {
  const list = await api("GET", "/reading");
  assert.equal(list.data.recommendedLevel, "B1");
  const r = await api("GET", "/reading/r-b1-remote-work");
  assert.ok(!r.data.questions.some((q: any) => "answer" in q));
  const sub = await api("POST", "/reading/r-b1-remote-work/submit", { answers: { q1: 1, q2: false, q3: 1, q4: 1, q5: 1, q6: 0, q7: "I prefer the office." }, durationSec: 300 });
  assert.equal(sub.status, 200);
  assert.equal(sub.data.total, 6); // la abierta no se puntúa sin IA
  assert.equal(sub.data.correct, 5);
  assert.ok(sub.data.openNote);
  assert.ok(sub.data.results.every((x: any) => typeof x.explanation === "string"));
});

test("listening: transcript only revealed after submission", async () => {
  const l = await api("GET", "/listening/l-b1-job-call");
  assert.ok(!JSON.stringify(l.data.questions).includes("Rachel from BrightPath"));
  assert.ok(!("transcript" in l.data));
  const sub = await api("POST", "/listening/l-b1-job-call/submit", { answers: { q1: 1, q2: 1, q3: 1, q4: 1, q5: "impressed", q6: "Would the afternoon be possible?" }, durationSec: 200 });
  assert.equal(sub.data.score, 100);
  assert.ok(sub.data.transcript.length > 3);
});

test("grammar: practice alone does not master; quiz counts as assessment", async () => {
  const p = await api("POST", "/grammar/present-perfect/practice", { answers: { pp_1: "have never been", pp_2: 1, pp_3: 1, pp_4: 1, pp_5: "yet" }, durationSec: 120 });
  assert.equal(p.data.score, 100);
  assert.equal(p.data.mastery.status, "developing");
  const q = await api("POST", "/grammar/present-perfect/quiz", { answers: { ppq_1: 1, ppq_2: 1, ppq_3: false, ppq_4: "has just left" }, durationSec: 100 });
  assert.equal(q.data.score, 100);
  assert.equal(q.data.mastery.status, "developing"); // falta evidencia en otro día
  assert.ok(q.data.mastery.pending.some((x: string) => x.includes("días distintos")));
  const wrong = await api("POST", "/grammar/modal-verbs/practice", { answers: { mv1: 0, mv2: 0, mv3: "can", mv4: 0, mv5: 1 }, durationSec: 60 });
  assert.equal(wrong.data.correct, 3);
  const errors = await api("GET", "/errors");
  assert.ok(errors.data.recent.some((e: any) => e.category === "Modal verbs"));
});

test("vocabulary: SRS review, active-recall quiz and local dictionary", async () => {
  const rev = await api("GET", "/vocabulary/review");
  assert.ok(rev.data.new.length > 0);
  const w = rev.data.new[0];
  const r = await api("POST", "/vocabulary/review", { wordId: w.id, quality: 4, durationSec: 10 });
  assert.equal(r.data.status, "developing");
  assert.equal(r.data.nextReviewDays, 1);
  const quiz = await api("GET", "/vocabulary/quiz?level=A2");
  assert.equal(quiz.data.questions.length, 8);
  const qs = await api("POST", `/vocabulary/quiz/${quiz.data.quizId}`, { answers: {}, durationSec: 30 });
  assert.equal(qs.data.correct, 0);
  const d = await api("GET", "/vocabulary/dictionary/achieve");
  assert.equal(d.data.source, "local");
  assert.equal(d.data.translation, "lograr");
});

test("writing: word-order auto graded; AI correction refuses honestly when not configured", async () => {
  const o = await api("GET", "/writing/order/B1");
  assert.ok(o.data.questions.length >= 3);
  const sub = await api("POST", "/writing/order/B1", { answers: { "o-b1-1": "I have never been to New York", "o-b1-2": "You should talk to your manager" }, durationSec: 60 });
  assert.equal(sub.data.correct, 2);
  const ai = await api("POST", "/writing/w-b1-opinion/submit", { text: "word ".repeat(120), durationSec: 60 });
  assert.equal(ai.status, 503);
  assert.equal(ai.data.details.code, "AI_NOT_CONFIGURED");
});

test("speaking: read-aloud scored by recognition, free speech marks unassessed aspects", async () => {
  const s = await api("GET", "/speaking/s-b1-read");
  const r = await api("POST", "/speaking/s-b1-read/submit", { transcript: s.data.target.replace("organise", "organize"), durationSec: 20, audioBase64: Buffer.from("fake-audio").toString("base64"), audioMime: "audio/webm" });
  assert.equal(r.status, 200);
  assert.ok(r.data.score >= 90);
  const audio = await fetch(`${base}/speaking/recordings/${r.data.recordingId}/audio`, { headers: { Cookie: cookie } });
  assert.equal(audio.status, 200);
  const qa = await api("POST", "/speaking/s-b1-qa/submit", { transcript: "I visited Cartagena and it was amazing", part: 0, durationSec: 15 });
  assert.equal(qa.data.score, null);
  assert.ok(qa.data.notAssessed.length >= 2);
  const none = await api("POST", "/speaking/s-a1-read/submit", { transcript: "", recognitionAvailable: false, durationSec: 10 });
  assert.equal(none.data.score, null);
});

test("tutor: requires AI and says so", async () => {
  const c = await api("POST", "/tutor/conversations", {});
  const m = await api("POST", `/tutor/conversations/${c.data.id}/messages`, { content: "Hello" });
  assert.equal(m.status, 503);
});

test("evaluations: level exam gated by evidence, progress test records history and comparison", async () => {
  const lvl = await api("POST", "/evaluations/start", { type: "level" });
  assert.equal(lvl.status, 403);
  assert.ok(Array.isArray(lvl.data.details.criteria));
  const p1 = await api("POST", "/evaluations/start", { type: "progress" });
  assert.equal(p1.data.level, "B1");
  const sub1 = await api("POST", `/evaluations/${p1.data.sessionId}/submit`, { answers: {}, durationSec: 100 });
  assert.equal(sub1.data.score, 0);
  const p2 = await api("POST", "/evaluations/start", { type: "progress" });
  const sub2 = await api("POST", `/evaluations/${p2.data.sessionId}/submit`, { answers: {}, durationSec: 100 });
  assert.equal(sub2.data.report.comparison.previousScore, 0);
  const list = await api("GET", "/evaluations");
  assert.ok(list.data.evaluations.length >= 4);
});

test("dashboard, progress and path aggregate the recorded evidence", async () => {
  const d = await api("GET", "/dashboard");
  assert.equal(d.status, 200);
  assert.equal(d.data.streak.current, 1);
  assert.ok(d.data.today.minutes > 0);
  assert.ok(d.data.recommendations.length > 0);
  const p = await api("GET", "/progress");
  assert.ok(p.data.totals.exercises > 10);
  assert.ok(p.data.frequentErrors.length > 0);
  assert.ok(p.data.competencies.some((c: any) => c.skill === "reading"));
  assert.equal(p.data.grammar.topics.find((t: any) => t.id === "present-perfect").status, "developing");
  const path = await api("GET", "/path");
  const b1 = path.data.levels.find((l: any) => l.level === "B1");
  assert.equal(b1.status, "current");
  assert.equal(b1.readiness.ready, false);
  const n = await api("GET", "/notifications");
  assert.ok(Array.isArray(n.data));
});
