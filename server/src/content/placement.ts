import type { Level, Question } from "./types.js";
import { mcq, tf } from "./helpers.js";

export interface PlacementItem {
  level: Level;
  section: "grammar" | "vocabulary" | "reading" | "listening";
  question: Question;
  /** reading: texto breve | listening: líneas a reproducir con TTS */
  passage?: string;
  audio?: string[];
}

/**
 * Prueba de colocación: 4 ítems de gramática/vocabulario por nivel + comprensión lectora y auditiva
 * en tres niveles. Se usa también como "diagnóstico periódico" para comparar resultados.
 */
export const PLACEMENT: PlacementItem[] = [
  // A1
  { level: "A1", section: "grammar", question: mcq("pa1", "She ___ a student.", ["am", "is", "are", "be"], 1, "She → is.") },
  { level: "A1", section: "grammar", question: mcq("pa2", "___ you like pizza?", ["Does", "Are", "Do", "Is"], 2, "You → Do.") },
  { level: "A1", section: "vocabulary", question: mcq("pa3", "The opposite of 'cheap' is…", ["big", "expensive", "happy", "old"], 1, "Cheap ↔ expensive.") },
  { level: "A1", section: "vocabulary", question: mcq("pa4", "We eat ___ in the morning.", ["dinner", "lunch", "breakfast", "supper"], 2, "Breakfast = desayuno.") },
  // A2
  { level: "A2", section: "grammar", question: mcq("pb1", "I ___ to the cinema last night.", ["go", "went", "have gone", "was go"], 1, "Last night → pasado simple.") },
  { level: "A2", section: "grammar", question: mcq("pb2", "Look! The children ___ in the garden.", ["play", "plays", "are playing", "played"], 2, "Acción en curso → presente continuo.") },
  { level: "A2", section: "vocabulary", question: mcq("pb3", "Can I ___ your pen? I'll give it back.", ["lend", "borrow", "take", "give"], 1, "Borrow = pedir prestado.") },
  { level: "A2", section: "vocabulary", question: mcq("pb4", "The bus was very ___. There were no seats.", ["crowded", "empty", "cheap", "quiet"], 0, "Crowded = lleno de gente.") },
  // B1
  { level: "B1", section: "grammar", question: mcq("pc1", "I ___ here since 2019.", ["live", "lived", "have lived", "am living"], 2, "Since + situación que continúa → present perfect.") },
  { level: "B1", section: "grammar", question: mcq("pc2", "If it ___ tomorrow, we'll cancel the trip.", ["will rain", "rains", "rained", "would rain"], 1, "First conditional: If + presente.") },
  { level: "B1", section: "vocabulary", question: mcq("pc3", "I can't ___ a new car; it's too expensive.", ["afford", "achieve", "improve", "allow"], 0, "Afford = poder pagar.") },
  { level: "B1", section: "vocabulary", question: mcq("pc4", "'Actually' means…", ["currently", "in fact", "eventually", "usually"], 1, "Actually = en realidad (falso amigo).") },
  // B2
  { level: "B2", section: "grammar", question: mcq("pd1", "If I ___ more time, I would learn to play the piano.", ["have", "had", "would have", "will have"], 1, "Second conditional.") },
  { level: "B2", section: "grammar", question: mcq("pd2", "The new bridge ___ next year.", ["will build", "will be built", "builds", "is building"], 1, "Pasiva futura.") },
  { level: "B2", section: "vocabulary", question: mcq("pd3", "The meeting was ___ until next week.", ["put off", "put on", "put up", "put out"], 0, "Put off = posponer.") },
  { level: "B2", section: "vocabulary", question: mcq("pd4", "He was ___ to admit he was wrong.", ["eager", "reluctant", "reliable", "thorough"], 1, "Reluctant = reacio.") },
  // C1
  { level: "C1", section: "grammar", question: mcq("pe1", "Not only ___ late, but he also forgot the tickets.", ["he arrived", "did he arrive", "he did arrive", "arrived he"], 1, "Inversión tras 'Not only'.") },
  { level: "C1", section: "grammar", question: mcq("pe2", "If I had taken that job, I ___ in London now.", ["would live", "would have lived", "will live", "had lived"], 0, "Condicional mixto: resultado presente.") },
  { level: "C1", section: "vocabulary", question: mcq("pe3", "The results were encouraging, ___ limited.", ["despite", "albeit", "however", "although of"], 1, "Albeit = aunque (+ adjetivo).") },
  { level: "C1", section: "vocabulary", question: mcq("pe4", "The new software will ___ our workflow.", ["streamline", "undermine", "exacerbate", "gloss over"], 0, "Streamline = optimizar.") },
  // C2
  { level: "C2", section: "grammar", question: mcq("pf1", "The board insisted that the CEO ___ immediately.", ["resigns", "resign", "resigned", "will resign"], 1, "Subjuntivo: verbo base.") },
  { level: "C2", section: "grammar", question: mcq("pf2", "___ it not for her intervention, the deal would collapse.", ["Had", "Were", "Should", "Did"], 1, "Were it not for…") },
  { level: "C2", section: "vocabulary", question: mcq("pf3", "Smartphones have become ___ in modern life.", ["ubiquitous", "eloquent", "feasible", "reluctant"], 0, "Ubiquitous = omnipresente.") },
  { level: "C2", section: "vocabulary", question: mcq("pf4", "The report ___ the most serious risks, which worried investors.", ["ironed out", "glossed over", "brought about", "accounted for"], 1, "Gloss over = pasar por alto.") },
  // Reading
  {
    level: "A2", section: "reading",
    passage: "Tom works in a bank in the city centre. Every day he takes the bus at 7:30, but yesterday the bus didn't come, so he walked. He arrived at work an hour late, and his boss wasn't happy.",
    question: mcq("pr1", "Why was Tom late yesterday?", ["He woke up late", "The bus didn't come", "He was ill", "He missed the train"], 1, "'yesterday the bus didn't come, so he walked'."),
  },
  {
    level: "A2", section: "reading",
    passage: "Tom works in a bank in the city centre. Every day he takes the bus at 7:30, but yesterday the bus didn't come, so he walked. He arrived at work an hour late, and his boss wasn't happy.",
    question: tf("pr2", "Tom's boss was pleased.", false, "'his boss wasn't happy'."),
  },
  {
    level: "B2", section: "reading",
    passage: "Although electric cars produce no exhaust emissions, critics point out that the manufacturing of batteries has a considerable environmental cost. Nevertheless, most lifecycle studies conclude that, over its lifetime, an electric car is responsible for significantly lower emissions than a petrol equivalent, particularly where electricity comes from renewable sources.",
    question: mcq("pr3", "What do most lifecycle studies conclude?", ["Electric cars are worse for the environment", "Electric cars have lower lifetime emissions", "Batteries have no environmental cost", "Petrol cars are cleaner with renewables"], 1, "'significantly lower emissions than a petrol equivalent'."),
  },
  {
    level: "C1", section: "reading",
    passage: "The committee's report, while ostensibly a neutral assessment, betrays a clear preference for the more expensive option; its treatment of the alternatives is cursory at best, and several of its cost projections rest on assumptions that are never made explicit.",
    question: mcq("pr4", "What is the writer's view of the report?", ["It is balanced and thorough", "It appears neutral but is biased", "It favours the cheapest option", "It is too detailed"], 1, "'ostensibly neutral' + 'betrays a clear preference'."),
  },
  // Listening (se reproduce con TTS)
  {
    level: "A1", section: "listening",
    audio: ["Hi, I'm Laura. I'm from Canada. I'm a doctor and I have two children."],
    question: mcq("pl1", "What is Laura's job?", ["Teacher", "Doctor", "Nurse", "Student"], 1, "'I'm a doctor'."),
  },
  {
    level: "B1", section: "listening",
    audio: ["Attention please. The 10:45 train to Manchester has been delayed by approximately twenty minutes due to a signal problem. We apologise for any inconvenience."],
    question: mcq("pl2", "Why is the train delayed?", ["Bad weather", "A signal problem", "A missing driver", "An accident"], 1, "'due to a signal problem'."),
  },
  {
    level: "B2", section: "listening",
    audio: ["Frankly, I'd have expected the figures to be a lot worse, given the circumstances. The fact that we've held our market share is, if anything, rather encouraging."],
    question: mcq("pl3", "How does the speaker feel about the results?", ["Very disappointed", "Cautiously positive", "Angry", "Indifferent"], 1, "'rather encouraging' a pesar de las circunstancias."),
  },
  {
    level: "C2", section: "listening",
    audio: ["Far from being the panacea its proponents claim, the policy merely shifts the burden onto local authorities, who are, by and large, ill-equipped to shoulder it."],
    question: mcq("pl4", "What is the speaker's attitude to the policy?", ["Strongly supportive", "Sceptical — it moves the problem elsewhere", "Neutral", "Confused"], 1, "'merely shifts the burden' = crítica."),
  },
];
