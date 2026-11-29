import type { OrderExercise, WritingPrompt } from "./types.js";

/** Ejercicios de orden de palabras: se corrigen automáticamente (no requieren IA). */
export const ORDER_EXERCISES: OrderExercise[] = [
  { id: "o-a1-1", level: "A1", answer: "My sister is a nurse", translation: "Mi hermana es enfermera.", topic: "verb-to-be" },
  { id: "o-a1-2", level: "A1", answer: "We don't live in the city", translation: "No vivimos en la ciudad.", topic: "present-simple" },
  { id: "o-a1-3", level: "A1", answer: "Does he like coffee", translation: "¿A él le gusta el café?", topic: "present-simple" },
  { id: "o-a1-4", level: "A1", answer: "They are from Peru", translation: "Ellos son de Perú.", topic: "verb-to-be" },
  { id: "o-a2-1", level: "A2", answer: "I visited my grandparents last weekend", translation: "Visité a mis abuelos el fin de semana pasado.", topic: "past-simple" },
  { id: "o-a2-2", level: "A2", answer: "She is working from home today", translation: "Ella está trabajando desde casa hoy.", topic: "present-continuous" },
  { id: "o-a2-3", level: "A2", answer: "We are going to buy a new car", translation: "Vamos a comprar un carro nuevo.", topic: "future-forms" },
  { id: "o-a2-4", level: "A2", answer: "Did you see the match yesterday", translation: "¿Viste el partido ayer?", topic: "past-simple" },
  { id: "o-b1-1", level: "B1", answer: "I have never been to New York", translation: "Nunca he estado en Nueva York.", topic: "present-perfect" },
  { id: "o-b1-2", level: "B1", answer: "You should talk to your manager", translation: "Deberías hablar con tu jefe.", topic: "modal-verbs" },
  { id: "o-b1-3", level: "B1", answer: "If it rains we will stay at home", translation: "Si llueve, nos quedaremos en casa.", topic: "conditionals-zero-first" },
  { id: "o-b1-4", level: "B1", answer: "She was cooking when I arrived", translation: "Ella estaba cocinando cuando llegué.", topic: "past-continuous" },
  { id: "o-b2-1", level: "B2", answer: "The report was written by the new analyst", translation: "El informe fue escrito por el nuevo analista.", topic: "passive-voice" },
  { id: "o-b2-2", level: "B2", answer: "He told me that he had lost his keys", translation: "Me dijo que había perdido sus llaves.", topic: "reported-speech" },
  { id: "o-b2-3", level: "B2", answer: "If I were you I would accept the offer", translation: "Yo que tú, aceptaría la oferta.", topic: "conditionals-second-third" },
  { id: "o-b2-4", level: "B2", answer: "The woman who called you is my boss", translation: "La mujer que te llamó es mi jefa.", topic: "relative-clauses" },
  { id: "o-c1-1", level: "C1", answer: "Never have I seen such a beautiful place", translation: "Nunca he visto un lugar tan hermoso.", topic: "inversion" },
  { id: "o-c1-2", level: "C1", answer: "If I had studied harder I would be a doctor now", translation: "Si hubiera estudiado más, ahora sería médico.", topic: "mixed-conditionals" },
  { id: "o-c1-3", level: "C1", answer: "We need to come up with a better plan", translation: "Necesitamos idear un plan mejor.", topic: "phrasal-verbs" },
  { id: "o-c2-1", level: "C2", answer: "What I find most surprising is his lack of interest", translation: "Lo que más me sorprende es su falta de interés.", topic: "cleft-sentences" },
  { id: "o-c2-2", level: "C2", answer: "Had I known about the delay I would have called", translation: "De haber sabido del retraso, habría llamado.", topic: "subjunctive-formal" },
  { id: "o-c2-3", level: "C2", answer: "It is essential that every member be informed", translation: "Es esencial que todos los miembros sean informados.", topic: "subjunctive-formal" },
];

/** Tareas de redacción: se corrigen con el corrector inteligente (requiere IA configurada). */
export const WRITING_PROMPTS: WritingPrompt[] = [
  { id: "w-a1-sentences", level: "A1", type: "sentences", title: "About me", instructions: "Write 5 sentences about yourself: your name, age, where you are from, your job or studies, and something you like.", minWords: 25, maxWords: 70, tips: ["Usa 'I am' para edad y origen: I am 25. I am from Chile.", "Usa 'I like' + sustantivo o -ing: I like music / I like reading."] },
  { id: "w-a1-description", level: "A1", type: "description", title: "My favourite place", instructions: "Describe your bedroom or your favourite room at home. What is there? What colour is it? Why do you like it?", minWords: 30, maxWords: 80, tips: ["There is + singular / There are + plural.", "Adjetivos antes del sustantivo: a big window."] },
  { id: "w-a2-email-informal", level: "A2", type: "email_informal", title: "Email to a friend", instructions: "Write an email to a friend telling them about your last weekend: where you went, what you did and how you felt.", minWords: 50, maxWords: 110, tips: ["Empieza con 'Hi + nombre,' y termina con 'Write soon!' o 'Love,'.", "Usa pasado simple: went, saw, had, was."] },
  { id: "w-a2-routine", level: "A2", type: "paragraph", title: "A typical day", instructions: "Write a paragraph about your typical day. Use time expressions (first, then, after that, finally) and adverbs of frequency.", minWords: 50, maxWords: 110, tips: ["Adverbios de frecuencia antes del verbo: I usually get up at 7.", "Conectores de secuencia: first, then, after that, finally."] },
  { id: "w-b1-story", level: "B1", type: "story", title: "An unexpected day", instructions: "Write a short story that begins: 'It was a normal Monday morning until…'. Use past simple and past continuous.", minWords: 100, maxWords: 180, tips: ["Usa el pasado continuo para el contexto: The sun was shining...", "Conectores narrativos: suddenly, while, as soon as, in the end."] },
  { id: "w-b1-opinion", level: "B1", type: "opinion", title: "Social media and young people", instructions: "Do you think social media is good or bad for teenagers? Give your opinion with at least two reasons and an example.", minWords: 100, maxWords: 180, tips: ["Expresa opinión: In my opinion, I believe, From my point of view.", "Añade razones: Firstly, Moreover, For example."] },
  { id: "w-b1-email-formal", level: "B1", type: "email_formal", title: "Request for information", instructions: "Write a formal email to a language school asking about course dates, prices and accommodation options.", minWords: 90, maxWords: 160, tips: ["Saludo formal: Dear Sir or Madam,", "Peticiones indirectas: I would be grateful if you could...", "Cierre: I look forward to hearing from you. Yours faithfully,"] },
  { id: "w-b2-argumentative", level: "B2", type: "argumentative", title: "Should university be free?", instructions: "Write an argumentative essay discussing whether university education should be free for everyone. Present both sides and give your conclusion.", minWords: 180, maxWords: 280, tips: ["Estructura: introducción, argumentos a favor, en contra, conclusión.", "Conectores: On the one hand, On the other hand, Nevertheless, Therefore."] },
  { id: "w-b2-complaint", level: "B2", type: "email_formal", title: "Complaint email", instructions: "You bought a laptop online that arrived damaged and late. Write a formal complaint explaining the problem and what you expect the company to do.", minWords: 150, maxWords: 240, tips: ["Tono firme pero cortés.", "Usa pasiva cuando convenga: The package was delivered two weeks late."] },
  { id: "w-c1-report", level: "C1", type: "professional", title: "Proposal for remote work policy", instructions: "Write a report to your manager proposing a hybrid work policy. Include the current situation, benefits, risks and recommendations.", minWords: 220, maxWords: 350, tips: ["Usa encabezados: Introduction, Findings, Recommendations.", "Lenguaje objetivo e impersonal: It is recommended that..."] },
  { id: "w-c1-opinion-essay", level: "C1", type: "argumentative", title: "Technology and attention", instructions: "'Modern technology has made us less able to concentrate.' To what extent do you agree? Support your view with arguments and examples.", minWords: 220, maxWords: 350, tips: ["Matiza: To a certain extent, arguably, it could be argued that...", "Usa inversión o estructuras enfáticas para variedad."] },
  { id: "w-c2-review", level: "C2", type: "argumentative", title: "Critical review", instructions: "Write a critical review of a book, film or series that changed how you see a social issue. Evaluate its strengths, weaknesses and cultural relevance.", minWords: 250, maxWords: 400, tips: ["Equilibra evaluación y análisis.", "Recursos de nivel C2: cleft sentences, subjunctive, collocations precisas."] },
];

export const writingById = new Map(WRITING_PROMPTS.map((w) => [w.id, w]));
export const orderById = new Map(ORDER_EXERCISES.map((o) => [o.id, o]));
