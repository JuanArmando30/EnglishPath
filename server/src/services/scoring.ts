import type { Question } from "../content/types.js";

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[.,!?;:"()/\\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Distancia de edición a nivel de palabra → precisión 0..1 (para dictados y lectura en voz alta). */
export function wordAccuracy(expected: string, actual: string): { accuracy: number; missing: string[]; extra: string[] } {
  const a = normalize(expected).split(" ").filter(Boolean);
  const b = normalize(actual).split(" ").filter(Boolean);
  const n = a.length, m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  // reconstrucción para listar palabras omitidas / añadidas
  const missing: string[] = [], extra: string[] = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1] && dp[i][j] === dp[i - 1][j - 1]) { i--; j--; }
    else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) { missing.push(a[i - 1]); extra.push(b[j - 1]); i--; j--; }
    else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) { missing.push(a[i - 1]); i--; }
    else { extra.push(b[j - 1]); j--; }
  }
  const accuracy = n === 0 ? 0 : Math.max(0, 1 - dp[n][m] / n);
  return { accuracy, missing: missing.reverse(), extra: extra.reverse() };
}

export interface GradeResult {
  questionId: string;
  correct: boolean | null; // null = no evaluable automáticamente (respuesta abierta)
  score: number | null; // 0..1
  userAnswer: unknown;
  expected: string;
  explanation: string;
  feedback?: string;
}

export function expectedText(q: Question): string {
  switch (q.kind) {
    case "mcq": return q.options[q.answer];
    case "tf": return q.answer ? "True" : "False";
    case "gap": return q.answers[0];
    case "order":
    case "dictation": return q.answer;
    case "open": return q.reference;
  }
}

export function gradeQuestion(q: Question, answer: unknown): GradeResult {
  const base = { questionId: q.id, userAnswer: answer ?? null, expected: expectedText(q), explanation: q.explanation };
  if (answer === undefined || answer === null || answer === "") {
    return { ...base, correct: q.kind === "open" ? null : false, score: q.kind === "open" ? null : 0, feedback: "Sin respuesta" };
  }
  switch (q.kind) {
    case "mcq": {
      const ok = Number(answer) === q.answer;
      return { ...base, correct: ok, score: ok ? 1 : 0 };
    }
    case "tf": {
      const ok = (answer === true || answer === "true") === q.answer;
      return { ...base, correct: ok, score: ok ? 1 : 0 };
    }
    case "gap": {
      const ok = q.answers.some((a) => normalize(a) === normalize(String(answer)));
      return { ...base, correct: ok, score: ok ? 1 : 0 };
    }
    case "order": {
      const ok = normalize(q.answer) === normalize(String(answer));
      return { ...base, correct: ok, score: ok ? 1 : 0 };
    }
    case "dictation": {
      const { accuracy, missing } = wordAccuracy(q.answer, String(answer));
      return {
        ...base,
        correct: accuracy >= 0.9,
        score: Math.round(accuracy * 100) / 100,
        feedback: missing.length ? `Palabras no captadas o incorrectas: ${missing.join(", ")}` : "¡Dictado perfecto!",
      };
    }
    case "open":
      return { ...base, correct: null, score: null };
  }
}

function shuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  // evita devolver el orden correcto
  if (a.join(" ") === arr.join(" ") && a.length > 1) [a[0], a[1]] = [a[1], a[0]];
  return a;
}

function hash(s: string): number {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** Versión segura de una pregunta para el cliente (sin respuestas). */
export function publicQuestion(q: Question) {
  const base = { id: q.id, kind: q.kind, prompt: q.prompt, focus: q.focus, topic: q.topic };
  switch (q.kind) {
    case "mcq": return { ...base, options: q.options };
    case "order": return { ...base, words: shuffle(q.answer.split(" "), hash(q.id + q.answer)) };
    case "dictation": return { ...base, audioText: q.answer }; // el texto se reproduce como audio; el cliente no lo muestra
    default: return base;
  }
}
