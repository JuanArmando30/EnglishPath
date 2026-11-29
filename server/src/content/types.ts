export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type Level = (typeof LEVELS)[number];
export const SKILLS = ["reading", "listening", "writing", "speaking"] as const;
export type Skill = (typeof SKILLS)[number];

export function levelIndex(l: string): number {
  return Math.max(0, LEVELS.indexOf(l as Level));
}
export function nextLevel(l: Level): Level | null {
  const i = levelIndex(l);
  return i < LEVELS.length - 1 ? LEVELS[i + 1] : null;
}

/** Foco pedagógico de una pregunta: alimenta las "competencias" del sistema de dominio. */
export type Focus = "main_idea" | "detail" | "vocabulary" | "inference" | "grammar" | "context";

interface QBase {
  id: string;
  prompt: string;
  explanation: string; // explicación en español del porqué
  focus?: Focus;
  topic?: string; // id de tema gramatical relacionado
}
export type Question =
  | (QBase & { kind: "mcq"; options: string[]; answer: number })
  | (QBase & { kind: "tf"; answer: boolean })
  | (QBase & { kind: "gap"; answers: string[] }) // prompt contiene ___
  | (QBase & { kind: "order"; answer: string }) // las palabras se mezclan en el servidor
  | (QBase & { kind: "dictation"; answer: string }) // se reproduce answer con TTS
  | (QBase & { kind: "open"; reference: string }); // corrección con IA o autoevaluación

export interface GrammarTopic {
  id: string;
  level: Level;
  title: string;
  summary: string;
  explanation: string;
  structure: string[];
  examples: { en: string; es: string }[];
  commonErrors: { wrong: string; right: string; why: string }[];
  exercises: Question[]; // práctica de la lección
  quiz: Question[]; // evaluación de unidad (preguntas distintas)
}

export interface ReadingText {
  id: string;
  level: Level;
  title: string;
  genre: "story" | "article" | "dialogue" | "news" | "academic" | "email";
  topic: string;
  text: string;
  questions: Question[];
}

export interface ListeningItem {
  id: string;
  level: Level;
  title: string;
  accent: "en-US" | "en-GB" | "en-AU" | "en-IN";
  context: "everyday" | "professional" | "academic";
  /** Líneas del audio. speaker A/B permite alternar voces. */
  lines: { speaker: string; text: string }[];
  audioUrl?: string; // si existe una grabación real se usa en lugar de TTS
  questions: Question[];
}

export interface WritingPrompt {
  id: string;
  level: Level;
  type: "sentences" | "paragraph" | "description" | "email_formal" | "email_informal" | "story" | "opinion" | "open_answer" | "argumentative" | "professional";
  title: string;
  instructions: string;
  minWords: number;
  maxWords: number;
  tips: string[];
}

export interface OrderExercise {
  id: string;
  level: Level;
  answer: string;
  translation: string;
  topic?: string;
}

export interface SpeakingExercise {
  id: string;
  level: Level;
  type: "read_aloud" | "pronunciation" | "qa" | "describe" | "roleplay";
  title: string;
  instructions: string;
  /** read_aloud / pronunciation: texto objetivo */
  target?: string;
  /** pronunciation: pares mínimos o palabras */
  words?: string[];
  /** qa / describe: preguntas o escena */
  questions?: string[];
  scene?: { emoji: string; description: string };
  /** roleplay: guion para el tutor IA */
  roleplay?: { setting: string; aiRole: string; userRole: string; goal: string; opener: string };
}

export interface VocabWord {
  id: string;
  word: string;
  level: Level;
  category: string;
  pos: "noun" | "verb" | "adjective" | "adverb" | "phrasal verb" | "idiom" | "collocation" | "expression" | "preposition";
  ipa: string;
  es: string;
  definition: string;
  examples: string[];
  synonyms?: string[];
  antonyms?: string[];
}

export interface LevelPlan {
  level: Level;
  name: string;
  description: string;
  objectives: string[];
  canDo: { skill: Skill; text: string }[];
}
