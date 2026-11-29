import type { Focus, Question } from "./types.js";

type Extra = { focus?: Focus; topic?: string };

export const mcq = (id: string, prompt: string, options: string[], answer: number, explanation: string, extra: Extra = {}): Question => ({
  id, kind: "mcq", prompt, options, answer, explanation, ...extra,
});
export const tf = (id: string, prompt: string, answer: boolean, explanation: string, extra: Extra = {}): Question => ({
  id, kind: "tf", prompt, answer, explanation, ...extra,
});
export const gap = (id: string, prompt: string, answers: string[], explanation: string, extra: Extra = {}): Question => ({
  id, kind: "gap", prompt, answers, explanation, ...extra,
});
export const order = (id: string, answer: string, explanation: string, extra: Extra = {}): Question => ({
  id, kind: "order", prompt: "Ordena las palabras para formar una oración correcta.", answer, explanation, ...extra,
});
export const open = (id: string, prompt: string, reference: string, explanation: string, extra: Extra = {}): Question => ({
  id, kind: "open", prompt, reference, explanation, ...extra,
});
export const dictation = (id: string, answer: string, explanation: string, extra: Extra = {}): Question => ({
  id, kind: "dictation", prompt: "Escucha y escribe exactamente lo que oyes.", answer, explanation, ...extra,
});
