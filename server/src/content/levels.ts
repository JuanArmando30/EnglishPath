import type { LevelPlan } from "./types.js";

/** Ruta de aprendizaje: objetivos y descriptores "can do" inspirados en el MCER. */
export const LEVEL_PLANS: LevelPlan[] = [
  {
    level: "A1", name: "Principiante",
    description: "Comprendes y usas expresiones cotidianas y frases sencillas para necesidades inmediatas.",
    objectives: ["Presentarte y presentar a otros", "Hablar de tu rutina y tu familia", "Pedir y dar información básica (precios, lugares, horarios)", "Usar el verbo to be y el presente simple"],
    canDo: [
      { skill: "reading", text: "Entiendo textos muy cortos y sencillos: avisos, mensajes, descripciones." },
      { skill: "listening", text: "Entiendo palabras y frases básicas cuando se habla despacio y con claridad." },
      { skill: "writing", text: "Escribo frases simples sobre mí y mi entorno." },
      { skill: "speaking", text: "Respondo preguntas simples sobre información personal." },
    ],
  },
  {
    level: "A2", name: "Básico",
    description: "Te comunicas en tareas simples y rutinarias, y describes tu pasado y tu entorno.",
    objectives: ["Contar experiencias pasadas", "Hablar de planes futuros", "Desenvolverte en tiendas, transporte y restaurantes", "Escribir mensajes y correos personales cortos"],
    canDo: [
      { skill: "reading", text: "Encuentro información específica en textos cotidianos (anuncios, horarios, correos)." },
      { skill: "listening", text: "Comprendo conversaciones breves sobre temas conocidos." },
      { skill: "writing", text: "Escribo notas y correos personales sencillos." },
      { skill: "speaking", text: "Participo en intercambios breves en situaciones habituales." },
    ],
  },
  {
    level: "B1", name: "Intermedio",
    description: "Te desenvuelves en la mayoría de situaciones de viaje y expresas opiniones y experiencias.",
    objectives: ["Narrar historias y experiencias con varios tiempos verbales", "Dar opiniones y justificarlas", "Usar modales y condicionales reales", "Escribir textos conectados y correos formales sencillos"],
    canDo: [
      { skill: "reading", text: "Comprendo textos sobre temas de interés personal o laboral." },
      { skill: "listening", text: "Comprendo las ideas principales de programas y conversaciones claras." },
      { skill: "writing", text: "Escribo textos coherentes sobre temas conocidos." },
      { skill: "speaking", text: "Participo en conversaciones sin preparación sobre temas familiares." },
    ],
  },
  {
    level: "B2", name: "Intermedio alto",
    description: "Te comunicas con fluidez y espontaneidad con hablantes nativos y argumentas tu punto de vista.",
    objectives: ["Argumentar a favor y en contra", "Usar voz pasiva, estilo indirecto y condicionales irreales", "Comprender artículos y conferencias complejas", "Redactar ensayos e informes claros"],
    canDo: [
      { skill: "reading", text: "Leo artículos e informes sobre problemas contemporáneos." },
      { skill: "listening", text: "Comprendo discursos extensos y argumentaciones complejas." },
      { skill: "writing", text: "Escribo ensayos e informes argumentativos." },
      { skill: "speaking", text: "Explico puntos de vista con ventajas y desventajas." },
    ],
  },
  {
    level: "C1", name: "Avanzado",
    description: "Usas el idioma con flexibilidad y eficacia en contextos sociales, académicos y profesionales.",
    objectives: ["Expresarte con precisión y matices", "Usar estructuras enfáticas e inversiones", "Negociar y liderar reuniones", "Producir textos bien estructurados y detallados"],
    canDo: [
      { skill: "reading", text: "Comprendo textos largos y complejos, apreciando distinciones de estilo." },
      { skill: "listening", text: "Comprendo discursos extensos aunque no estén claramente estructurados." },
      { skill: "writing", text: "Escribo textos claros, bien estructurados y con estilo apropiado." },
      { skill: "speaking", text: "Me expreso con fluidez y espontaneidad sin buscar expresiones de forma evidente." },
    ],
  },
  {
    level: "C2", name: "Maestría",
    description: "Comprendes prácticamente todo y te expresas con gran precisión y sutileza.",
    objectives: ["Dominar matices, registro e ironía", "Usar estructuras formales y subjuntivo con naturalidad", "Analizar y evaluar críticamente textos complejos", "Argumentar con elocuencia en cualquier contexto"],
    canDo: [
      { skill: "reading", text: "Leo con facilidad prácticamente cualquier texto, incluso abstracto o literario." },
      { skill: "listening", text: "Comprendo cualquier tipo de lengua hablada, incluso a velocidad nativa." },
      { skill: "writing", text: "Escribo textos complejos con estilo fluido y apropiado." },
      { skill: "speaking", text: "Expreso matices finos de significado con precisión." },
    ],
  },
];

/**
 * Criterios para avanzar de nivel (configurables).
 * El progreso nunca se basa solo en completar actividades: exige evidencias y un examen.
 */
export const ADVANCEMENT = {
  grammarMasteredRatio: 0.6, // % de temas gramaticales del nivel en estado "dominado"
  minActivitiesPerSkill: 2, // actividades evaluadas por habilidad en el nivel
  minSkillAverage: 70, // promedio mínimo por habilidad en el nivel
  examPassScore: 70, // puntuación global mínima del examen de nivel
  examMinSection: 60, // ninguna sección evaluada por debajo de este valor
};
