import { test } from "node:test";
import assert from "node:assert/strict";
import { computeStatus, type Evidence } from "../services/mastery.js";
import { schedule, wordStatus } from "../services/srs.js";
import { gradeQuestion, normalize, publicQuestion, wordAccuracy } from "../services/scoring.js";
import { gap, mcq, order } from "../content/helpers.js";
import { GRAMMAR } from "../content/grammar.js";
import { READINGS } from "../content/reading.js";
import { LISTENINGS } from "../content/listening.js";
import { VOCABULARY } from "../content/vocabulary.js";
import { toStrictJsonSchema } from "../services/llm.js";
import { SpeakingFeedbackSchema, WritingFeedbackSchema } from "../services/ai.js";

const ev = (score: number, source: Evidence["source"], day: string): Evidence => ({ score, source, created_at: `${day} 10:00:00` });

test("mastery: completing a lesson alone never yields 'mastered'", () => {
  assert.equal(computeStatus([]).status, "to_learn");
  assert.equal(computeStatus([ev(100, "practice", "2026-01-01")]).status, "developing");
  // Mucha práctica perfecta sin evaluación → sigue en desarrollo
  const practiceOnly = [ev(100, "practice", "2026-01-01"), ev(100, "practice", "2026-01-02"), ev(100, "practice", "2026-01-03")];
  assert.equal(computeStatus(practiceOnly).status, "developing");
});

test("mastery: consistent results incl. assessment over 2+ days → mastered", () => {
  const e = [ev(80, "practice", "2026-01-01"), ev(90, "assessment", "2026-01-02"), ev(85, "practice", "2026-01-03")];
  assert.equal(computeStatus(e).status, "mastered");
});

test("mastery: same-day evidence or a low recent score blocks mastery", () => {
  const sameDay = [ev(90, "practice", "2026-01-01"), ev(90, "assessment", "2026-01-01"), ev(90, "practice", "2026-01-01")];
  assert.equal(computeStatus(sameDay).status, "developing");
  const lowRecent = [ev(100, "assessment", "2026-01-01"), ev(100, "practice", "2026-01-02"), ev(50, "practice", "2026-01-03")];
  assert.equal(computeStatus(lowRecent).status, "developing");
});

test("srs: intervals grow on success and reset on failure", () => {
  let c = { ease: 2.5, interval_days: 0, repetitions: 0, lapses: 0 };
  c = schedule(c, 4); assert.equal(c.interval_days, 1);
  c = schedule(c, 4); assert.equal(c.interval_days, 3);
  c = schedule(c, 5); assert.ok(c.interval_days > 3);
  const failed = schedule(c, 1);
  assert.equal(failed.repetitions, 0);
  assert.equal(failed.lapses, 1);
  assert.ok(failed.ease < c.ease);
  assert.equal(wordStatus({ repetitions: 5, interval_days: 20, review_count: 6, correct_count: 6 }), "mastered");
  assert.equal(wordStatus({ repetitions: 1, interval_days: 1, review_count: 1, correct_count: 1 }), "developing");
});

test("scoring: normalisation, gaps, order and dictation", () => {
  assert.equal(normalize("  Hello,  World! "), "hello world");
  assert.equal(gradeQuestion(gap("g", "x ___", ["is", "'s"], ""), "IS").correct, true);
  assert.equal(gradeQuestion(gap("g", "x ___ ___", ["were doing"], ""), "were / doing").correct, true);
  assert.equal(gradeQuestion(mcq("m", "x", ["a", "b"], 1, ""), 1).correct, true);
  assert.equal(gradeQuestion(order("o", "She usually gets up at seven", ""), "she usually gets up at seven.").correct, true);
  const d = wordAccuracy("And a chocolate muffin", "and a chocolate");
  assert.ok(d.accuracy > 0.7 && d.accuracy < 0.8);
  assert.deepEqual(d.missing, ["muffin"]);
});

test("scoring: public questions never leak answers", () => {
  const q = publicQuestion(mcq("m", "x", ["a", "b"], 1, "exp"));
  assert.ok(!("answer" in q) && !("explanation" in q));
  const o = publicQuestion(order("o", "I am very happy today", "")) as { words: string[] };
  assert.notEqual(o.words.join(" "), "I am very happy today");
  assert.deepEqual([...o.words].sort(), ["I", "am", "happy", "today", "very"].sort());
});

test("content integrity: ids unique, mcq answers valid, topics exist", () => {
  const topicIds = new Set(GRAMMAR.map((g) => g.id));
  assert.equal(topicIds.size, GRAMMAR.length);
  const all = [
    ...GRAMMAR.flatMap((g) => [...g.exercises, ...g.quiz].map((q) => ({ q, where: g.id }))),
    ...READINGS.flatMap((r) => r.questions.map((q) => ({ q, where: r.id }))),
    ...LISTENINGS.flatMap((r) => r.questions.map((q) => ({ q, where: r.id }))),
  ];
  for (const { q, where } of all) {
    if (q.kind === "mcq") assert.ok(q.answer >= 0 && q.answer < q.options.length, `${where}/${q.id}`);
    if (q.topic) assert.ok(topicIds.has(q.topic), `topic ${q.topic} in ${where}`);
  }
  for (const g of GRAMMAR) {
    const ids = [...g.exercises, ...g.quiz].map((q) => q.id);
    assert.equal(new Set(ids).size, ids.length, `duplicate ids in ${g.id}`);
  }
  assert.equal(new Set(VOCABULARY.map((v) => v.id)).size, VOCABULARY.length);
});

test("llm: zod schemas convert to Groq strict JSON Schema", () => {
  for (const schema of [WritingFeedbackSchema, SpeakingFeedbackSchema]) {
    const js = toStrictJsonSchema(schema);
    assert.ok(!("$schema" in js));
    const check = (node: any): void => {
      if (Array.isArray(node)) return node.forEach(check);
      if (!node || typeof node !== "object") return;
      if (node.type === "object" && node.properties) {
        assert.equal(node.additionalProperties, false);
        assert.deepEqual([...node.required].sort(), Object.keys(node.properties).sort());
      }
      Object.values(node).forEach(check);
    };
    check(js);
  }
  // los campos nullable se expresan como unión con null
  assert.ok(JSON.stringify(toStrictJsonSchema(SpeakingFeedbackSchema)).includes('"null"'));
});
