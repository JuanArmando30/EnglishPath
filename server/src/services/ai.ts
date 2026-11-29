import * as z from "zod/v4";
import { config } from "../config.js";
import { GRAMMAR } from "../content/grammar.js";
import type { Level } from "../content/types.js";
import { structured, streamText } from "./llm.js";

/**
 * Funciones pedagógicas de IA (corrector, evaluación oral, tutor, diccionario...).
 * El acceso al modelo está en llm.ts. Si la IA no está configurada se lanza HttpError 503:
 * la aplicación nunca simula correcciones ni puntuaciones.
 */
export const aiStatus = () => ({ enabled: config.aiEnabled, model: config.aiModel, provider: "groq" });

/** Proporción español/inglés del tutor según el nivel del estudiante. */
export function languagePolicy(level: Level): string {
  switch (level) {
    case "A1": return "Explain almost entirely in Spanish. Use very short, simple English examples and always translate them.";
    case "A2": return "Explain mainly in Spanish, with simple English examples translated into Spanish.";
    case "B1": return "Use roughly half English and half Spanish. Use English for examples and simple explanations; switch to Spanish for difficult concepts.";
    case "B2": return "Explain mostly in clear English. Use Spanish only briefly for tricky concepts or false friends.";
    case "C1": return "Explain in English. Only use Spanish if the student explicitly asks.";
    case "C2": return "Explain entirely in natural, sophisticated English, like a colleague.";
  }
}

const GRAMMAR_IDS = GRAMMAR.map((g) => `${g.id} (${g.title})`).join(", ");

// ───────────────────────────── Writing ─────────────────────────────
const criterion = z.object({ score: z.number().describe("0-100"), comment: z.string().describe("Comentario breve en español") });
export const WritingFeedbackSchema = z.object({
  overall_score: z.number().describe("0-100, calibrated to the student's CEFR level"),
  estimated_cefr: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]),
  criteria: z.object({
    grammar: criterion, spelling: criterion, vocabulary: criterion, word_order: criterion,
    coherence: criterion, cohesion: criterion, naturalness: criterion, task_completion: criterion,
  }),
  errors: z.array(
    z.object({
      original: z.string().describe("exact fragment from the student's text"),
      correction: z.string(),
      category: z.enum(["grammar", "spelling", "vocabulary", "word_order", "coherence", "cohesion", "naturalness", "punctuation"]),
      grammar_topic: z.string().describe("one of the grammar topic ids, or empty string"),
      explanation: z.string().describe("por qué es un error, en español, adaptado al nivel"),
      example: z.string().describe("otro ejemplo correcto para evitar repetir el error"),
    }),
  ),
  corrected_text: z.string(),
  natural_version: z.string().describe("a more natural/native-like version at a slightly higher level"),
  strengths: z.array(z.string()),
  next_steps: z.array(z.string()),
});
export type WritingFeedback = z.infer<typeof WritingFeedbackSchema>;

export function correctWriting(input: { text: string; instructions: string; level: Level; type: string }) {
  const system = `You are an expert English teacher and examiner (CEFR) correcting a Spanish-speaking student's writing.
Be accurate and fair: never invent errors, never ignore real ones. Calibrate scores to the target level (${input.level}): a text that fully meets ${input.level} expectations scores 80-90.
Write all comments, explanations and next steps in Spanish (clear and pedagogical; avoid jargon for A1-A2). Corrections and examples are in English.
For grammar_topic use one of these ids when the error relates to it, otherwise an empty string: ${GRAMMAR_IDS}.
List each distinct error once (max 15), quoting the exact original fragment.`;
  const user = `Task type: ${input.type}\nTask instructions: ${input.instructions}\nTarget level: ${input.level}\n\nStudent text:\n"""${input.text}"""`;
  return structured(WritingFeedbackSchema, "writing_feedback", system, user, "medium");
}

// ───────────────────────────── Respuestas abiertas ─────────────────────────────
const OpenGradeSchema = z.object({
  grades: z.array(z.object({ id: z.string(), score: z.number().describe("0-100"), feedback: z.string().describe("en español, breve") })),
});
export function gradeOpenAnswers(items: { id: string; question: string; reference: string; answer: string; context?: string }[], level: Level) {
  const system = `You grade short open answers from a Spanish-speaking English learner (level ${level}). Score content accuracy (does it answer correctly?) and language quality for the level. Feedback in Spanish, 1-2 sentences, mention the main language error if any.`;
  const user = items
    .map((i) => `ID: ${i.id}\n${i.context ? `Context: ${i.context.slice(0, 3000)}\n` : ""}Question: ${i.question}\nReference answer: ${i.reference}\nStudent answer: ${i.answer}`)
    .join("\n\n---\n\n");
  return structured(OpenGradeSchema, "open_grades", system, user, "low");
}

// ───────────────────────────── Speaking ─────────────────────────────
const nullableCriterion = z.object({
  score: z.number().nullable().describe("0-100 or null if it cannot be assessed reliably"),
  comment: z.string().describe("en español"),
});
export const SpeakingFeedbackSchema = z.object({
  grammar: nullableCriterion,
  vocabulary: nullableCriterion,
  sentence_construction: nullableCriterion,
  clarity: nullableCriterion,
  errors: z.array(z.object({ original: z.string(), correction: z.string(), explanation: z.string(), grammar_topic: z.string() })),
  improved_answer: z.string().describe("a natural model answer at the student's level"),
  tips: z.array(z.string()),
});
export type SpeakingFeedback = z.infer<typeof SpeakingFeedbackSchema>;

export function speakingFeedback(input: { task: string; transcript: string; level: Level; metrics: Record<string, unknown> }) {
  const system = `You are an English speaking coach for a Spanish-speaking learner (target level ${input.level}).
You only receive an automatic speech-recognition TRANSCRIPT, not audio. Therefore:
- You CANNOT assess pronunciation, accent or intonation: do not score them.
- Recognition errors may look like grammar errors; if a fragment is probably a recognition artefact, ignore it.
- If the transcript is too short or unintelligible to judge a criterion, return score null and explain why.
Evaluate grammar, vocabulary range, sentence construction and clarity of the message. Comments and tips in Spanish.
For grammar_topic use one of: ${GRAMMAR_IDS}, or empty string.`;
  const user = `Task: ${input.task}\nMeasured metrics (from the browser): ${JSON.stringify(input.metrics)}\nTranscript:\n"""${input.transcript}"""`;
  return structured(SpeakingFeedbackSchema, "speaking_feedback", system, user, "low");
}

// ───────────────────────────── Role-play ─────────────────────────────
const RoleplaySchema = z.object({
  reply: z.string().describe("your next line in character, in English, natural and level-appropriate, ending with a question or prompt when appropriate"),
  correction: z.string().describe("if the student's last message had an important error: brief correction in Spanish with the corrected sentence; otherwise empty string"),
  goal_completed: z.boolean(),
});
export function roleplayTurn(input: {
  scenario: { setting: string; aiRole: string; userRole: string; goal: string };
  history: { role: "user" | "assistant"; content: string }[];
  level: Level;
}) {
  const system = `Role-play for English practice. Setting: ${input.scenario.setting}. You are ${input.scenario.aiRole}; the student is ${input.scenario.userRole}.
Student goal: ${input.scenario.goal}. Student level: ${input.level} — adapt vocabulary, sentence length and speed of interaction to this level.
Stay in character. Keep replies to 1-3 sentences. The student's messages come from speech recognition, so ignore small transcription artefacts.`;
  const transcript = input.history.map((m) => `${m.role === "user" ? "STUDENT" : "YOU"}: ${m.content}`).join("\n");
  return structured(RoleplaySchema, "roleplay_turn", system, `Conversation so far:\n${transcript}\n\nWrite your next turn.`, "low");
}

// ───────────────────────────── Diccionario ─────────────────────────────
const WordSchema = z.object({
  word: z.string(),
  ipa: z.string(),
  translation_es: z.string(),
  definition: z.string().describe("simple English definition"),
  meaning_in_context: z.string().describe("en español: qué significa en esta oración"),
  examples: z.array(z.string()),
});
export function explainWord(word: string, sentence: string, level: Level) {
  return structured(
    WordSchema,
    "word_entry",
    `You are a learner's dictionary for a Spanish speaker at level ${level}. Be concise and accurate.`,
    `Word: "${word}"\nSentence where it appears: "${sentence}"`,
    "low",
  );
}

// ───────────────────────────── Ejercicios personalizados ─────────────────────────────
const GeneratedSchema = z.object({
  title: z.string(),
  explanation: z.string().describe("explicación breve en español de la regla"),
  questions: z.array(
    z.object({
      prompt: z.string(),
      options: z.array(z.string()),
      answer_index: z.number(),
      explanation: z.string().describe("en español"),
    }),
  ),
});
export function generateReinforcement(category: string, examples: { original: string | null; correction: string | null }[], level: Level) {
  return structured(
    GeneratedSchema,
    "reinforcement_exercises",
    `You create targeted remedial multiple-choice exercises (4 options, exactly one correct) for a Spanish-speaking English learner at level ${level}. Exercises must be unambiguous and different from the student's original sentences.`,
    `Recurring error category: ${category}\nStudent's real mistakes:\n${examples.map((e) => `- "${e.original}" → "${e.correction}"`).join("\n")}\n\nCreate 6 exercises.`,
    "medium",
  );
}

// ───────────────────────────── Tutor (streaming) ─────────────────────────────
export function tutorSystemPrompt(p: { name: string; level: Level; goals: string[]; recurringErrors: string[] }) {
  return `You are EnglishPath's personal English tutor for ${p.name}, a Spanish-speaking learner. Current CEFR level: ${p.level}. Goals: ${p.goals.join(", ") || "general English"}.
Language policy: ${languagePolicy(p.level)}
Your jobs: answer grammar questions, explain words and expressions, give examples, correct texts the student sends (explain why each error is wrong and show the corrected version), simulate conversations on request, recommend exercises from the app's modules (Reading, Listening, Writing, Speaking, Grammar, Vocabulary), and point out recurring errors.
The student's recurring errors so far: ${p.recurringErrors.join("; ") || "none recorded yet"}.
Be clear, warm and pedagogical. Avoid technical terminology at A1-A2. Keep answers focused; use short lists and examples. If you are unsure about something, say so.`;
}

export function tutorStream(system: string, history: { role: "user" | "assistant"; content: string }[]): AsyncGenerator<string> {
  return streamText(system, history, "low");
}
