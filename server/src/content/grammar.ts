import type { GrammarTopic } from "./types.js";
import { gap, mcq, order, tf } from "./helpers.js";

/**
 * Temas gramaticales organizados por nivel MCER.
 * Para añadir un tema: agregue un objeto al arreglo. `exercises` se usa en la lección
 * (práctica) y `quiz` en la evaluación de unidad (preguntas distintas, cuentan como evaluación).
 */
export const GRAMMAR: GrammarTopic[] = [
  // ───────────────────────────── A1 ─────────────────────────────
  {
    id: "verb-to-be", level: "A1", title: "Verb to be",
    summary: "am / is / are para identidad, estados, edad, origen y ubicación.",
    explanation:
      "El verbo 'to be' significa 'ser' o 'estar'. En presente tiene tres formas: am (con I), is (con he, she, it) y are (con you, we, they). Se usa para decir quién eres, de dónde eres, tu edad, profesiones, estados de ánimo y ubicación. En inglés la edad se expresa con 'to be': I am 25 (no 'I have 25').",
    structure: [
      "Afirmativa: Sujeto + am/is/are + complemento → She is a teacher.",
      "Negativa: Sujeto + am/is/are + not → They are not (aren't) at home.",
      "Pregunta: Am/Is/Are + sujeto + complemento? → Are you tired?",
      "Contracciones: I'm, you're, he's, she's, it's, we're, they're",
    ],
    examples: [
      { en: "I am from Colombia.", es: "Soy de Colombia." },
      { en: "She is 30 years old.", es: "Ella tiene 30 años." },
      { en: "We aren't hungry.", es: "No tenemos hambre." },
      { en: "Is the bank open?", es: "¿Está abierto el banco?" },
    ],
    commonErrors: [
      { wrong: "I have 20 years.", right: "I am 20 years old.", why: "La edad se dice con 'to be', no con 'have'." },
      { wrong: "She is teacher.", right: "She is a teacher.", why: "Las profesiones en singular llevan artículo 'a/an'." },
      { wrong: "Is cold today.", right: "It is cold today.", why: "En inglés el sujeto siempre es obligatorio; para el clima se usa 'it'." },
    ],
    exercises: [
      gap("tb1", "My brother ___ a doctor.", ["is", "'s"], "Con he/she/it (my brother = he) se usa 'is'."),
      gap("tb2", "I ___ very happy today.", ["am", "'m"], "Con 'I' siempre se usa 'am'."),
      mcq("tb3", "___ you from Mexico?", ["Is", "Are", "Am", "Be"], 1, "Para preguntas con 'you' invertimos: Are you...?"),
      mcq("tb4", "Elige la oración correcta:", ["I have 18 years.", "I am 18 years old.", "I am 18 years.", "I has 18 years old."], 1, "La edad: sujeto + be + número + years old."),
      gap("tb5", "They ___ not at school. They are at home.", ["are"], "Con 'they' se usa 'are'; negativa: are not (aren't)."),
    ],
    quiz: [
      mcq("tbq1", "The children ___ in the garden.", ["is", "am", "are", "be"], 2, "'The children' es plural (they) → are."),
      mcq("tbq2", "___ it cold outside?", ["Are", "Is", "Am", "Does"], 1, "'It' usa 'is'; en la pregunta va al inicio."),
      tf("tbq3", "La oración 'She is engineer.' es correcta.", false, "Falta el artículo: She is an engineer."),
      gap("tbq4", "We ___ (not) late. The class starts at nine.", ["aren't", "are not", "'re not"], "Negativa con 'we': are not / aren't."),
    ],
  },
  {
    id: "personal-pronouns", level: "A1", title: "Personal pronouns",
    summary: "Pronombres sujeto (I, you, he...) y objeto (me, you, him...), y posesivos.",
    explanation:
      "Los pronombres sujeto realizan la acción y van antes del verbo: I, you, he, she, it, we, they. Los pronombres objeto reciben la acción y van después del verbo o de una preposición: me, you, him, her, it, us, them. Los adjetivos posesivos van antes de un sustantivo: my, your, his, her, its, our, their. 'It' se usa para cosas, animales (no mascotas cercanas) y clima.",
    structure: [
      "Sujeto: I / you / he / she / it / we / they + verbo",
      "Objeto: verbo / preposición + me / you / him / her / it / us / them",
      "Posesivo: my / your / his / her / its / our / their + sustantivo",
    ],
    examples: [
      { en: "She calls me every day.", es: "Ella me llama todos los días." },
      { en: "We love them.", es: "Los amamos." },
      { en: "This is their car.", es: "Este es su carro (de ellos)." },
      { en: "Give it to him.", es: "Dáselo a él." },
    ],
    commonErrors: [
      { wrong: "Me and my friend go to school.", right: "My friend and I go to school.", why: "En posición de sujeto se usa 'I', no 'me'." },
      { wrong: "I love she.", right: "I love her.", why: "Después del verbo se necesita el pronombre objeto." },
      { wrong: "Maria and his brother", right: "Maria and her brother", why: "El posesivo concuerda con el poseedor (Maria → her), no con lo poseído." },
    ],
    exercises: [
      mcq("pp1", "Can you help ___?", ["I", "me", "my", "mine"], 1, "Después del verbo 'help' va el pronombre objeto 'me'."),
      mcq("pp2", "Ana loves ___ dog.", ["his", "her", "she", "their"], 1, "El poseedor es Ana (mujer) → her."),
      gap("pp3", "Tom and I are friends. ___ play football together.", ["We", "we"], "Tom and I = we (sujeto)."),
      mcq("pp4", "Look at those birds! ___ are beautiful.", ["It", "They", "Them", "Their"], 1, "Plural en posición de sujeto → they."),
      gap("pp5", "I don't know those people. Do you know ___?", ["them"], "Objeto plural → them."),
    ],
    quiz: [
      mcq("ppq1", "My parents and ___ live in Lima.", ["me", "I", "my", "mine"], 1, "Es sujeto: 'My parents and I'."),
      mcq("ppq2", "The company changed ___ logo.", ["it's", "its", "their's", "his"], 1, "Posesivo de 'it' = its (sin apóstrofo). It's = it is."),
      gap("ppq3", "Please call ___ (nosotros) tomorrow.", ["us"], "Objeto de 'we' = us."),
      tf("ppq4", "'Him is my teacher.' es correcta.", false, "En posición de sujeto se usa 'He': He is my teacher."),
    ],
  },
  {
    id: "present-simple", level: "A1", title: "Present Simple",
    summary: "Rutinas, hábitos, hechos generales y horarios.",
    explanation:
      "El presente simple describe rutinas, hábitos, verdades generales y horarios fijos. Con he/she/it el verbo lleva -s o -es (works, watches). Para negar y preguntar usamos el auxiliar do/does, y el verbo principal vuelve a su forma base (She doesn't work, Does she work?). Expresiones típicas: always, usually, often, sometimes, never, every day.",
    structure: [
      "Afirmativa: I/you/we/they + verbo | he/she/it + verbo+s",
      "Negativa: sujeto + don't/doesn't + verbo base",
      "Pregunta: Do/Does + sujeto + verbo base?",
      "Ortografía: watch→watches, study→studies, go→goes, have→has",
    ],
    examples: [
      { en: "I drink coffee every morning.", es: "Tomo café todas las mañanas." },
      { en: "She works in a hospital.", es: "Ella trabaja en un hospital." },
      { en: "He doesn't eat meat.", es: "Él no come carne." },
      { en: "Does the train leave at 8?", es: "¿El tren sale a las 8?" },
    ],
    commonErrors: [
      { wrong: "She work in a bank.", right: "She works in a bank.", why: "Con he/she/it el verbo lleva -s." },
      { wrong: "He doesn't works.", right: "He doesn't work.", why: "Después de does/doesn't el verbo va en forma base: la -s ya está en el auxiliar." },
      { wrong: "Do she like pizza?", right: "Does she like pizza?", why: "Con he/she/it el auxiliar es 'does'." },
    ],
    exercises: [
      gap("ps1", "My father ___ (watch) TV every night.", ["watches"], "He → verbo + es (watch termina en -ch)."),
      mcq("ps2", "___ your sister speak French?", ["Do", "Does", "Is", "Are"], 1, "Sister = she → Does."),
      gap("ps3", "I ___ (not / like) horror movies.", ["don't like", "do not like"], "Con 'I' → don't + verbo base."),
      mcq("ps4", "Water ___ at 100 °C.", ["boil", "boils", "is boil", "boiling"], 1, "Verdad general, sujeto 'it' → boils."),
      order("ps5", "She usually gets up at seven", "Los adverbios de frecuencia (usually) van antes del verbo principal."),
    ],
    quiz: [
      mcq("psq1", "He ___ English on Mondays.", ["study", "studys", "studies", "studying"], 2, "Consonante + y → -ies: studies."),
      mcq("psq2", "They ___ live in the city centre.", ["doesn't", "don't", "isn't", "not"], 1, "They → don't."),
      gap("psq3", "___ he have a car?", ["Does"], "Pregunta con he → Does + verbo base (have)."),
      tf("psq4", "'She don't like coffee.' es correcta.", false, "Debe ser 'She doesn't like coffee.'"),
    ],
  },
  // ───────────────────────────── A2 ─────────────────────────────
  {
    id: "present-continuous", level: "A2", title: "Present Continuous",
    summary: "Acciones en progreso ahora, situaciones temporales y planes acordados.",
    explanation:
      "El presente continuo (am/is/are + verbo-ing) describe lo que está pasando en este momento, situaciones temporales (This week I'm working from home) y planes futuros ya organizados (I'm meeting Ana tomorrow). Los verbos de estado (know, like, want, believe, need) normalmente no se usan en forma continua.",
    structure: [
      "Afirmativa: sujeto + am/is/are + verbo-ing",
      "Negativa: sujeto + am/is/are + not + verbo-ing",
      "Pregunta: Am/Is/Are + sujeto + verbo-ing?",
      "Ortografía: make→making, run→running, lie→lying",
    ],
    examples: [
      { en: "I'm reading a great book at the moment.", es: "Estoy leyendo un libro buenísimo en este momento." },
      { en: "They aren't listening.", es: "No están escuchando." },
      { en: "What are you doing tonight?", es: "¿Qué vas a hacer esta noche?" },
      { en: "Prices are rising.", es: "Los precios están subiendo." },
    ],
    commonErrors: [
      { wrong: "I am knowing the answer.", right: "I know the answer.", why: "'Know' es un verbo de estado; no se usa en continuo." },
      { wrong: "She cooking now.", right: "She is cooking now.", why: "Falta el auxiliar 'is'." },
      { wrong: "Look! It rains.", right: "Look! It's raining.", why: "Para algo que ocurre ahora mismo se usa el continuo." },
    ],
    exercises: [
      gap("pc1", "Be quiet! The baby ___ (sleep).", ["is sleeping", "'s sleeping"], "Acción en curso ahora → is + sleeping."),
      mcq("pc2", "I ___ this word. What does it mean?", ["am not understanding", "don't understand", "not understand", "doesn't understand"], 1, "'Understand' es verbo de estado → presente simple."),
      gap("pc3", "We ___ (have) dinner with Sam tomorrow. It's arranged.", ["are having", "'re having"], "Plan acordado → presente continuo."),
      mcq("pc4", "Spelling: swim → ?", ["swiming", "swimming", "swimeing", "swimmming"], 1, "Consonante-vocal-consonante acentuada: se duplica la última → swimming."),
      order("pc5", "What are you doing right now", "Pregunta: Wh- + are + sujeto + verbo-ing."),
    ],
    quiz: [
      mcq("pcq1", "Listen! Someone ___ at the door.", ["knocks", "is knocking", "knock", "are knocking"], 1, "'Listen!' indica que ocurre ahora."),
      mcq("pcq2", "She usually walks to work, but this week she ___ the bus.", ["takes", "is taking", "take", "taking"], 1, "Situación temporal → continuo."),
      tf("pcq3", "'I am wanting a coffee.' es lo más natural.", false, "'Want' es de estado: I want a coffee."),
      gap("pcq4", "They ___ (not / work) today; it's a holiday.", ["aren't working", "are not working", "'re not working"], "Negativa: are not + working."),
    ],
  },
  {
    id: "past-simple", level: "A2", title: "Past Simple",
    summary: "Acciones terminadas en un momento concreto del pasado.",
    explanation:
      "El pasado simple expresa acciones completas en un momento terminado del pasado (yesterday, last week, in 2019, ago). Los verbos regulares añaden -ed (worked, played); los irregulares tienen formas propias (go→went, see→saw, buy→bought). Para negar y preguntar se usa did/didn't + verbo base. El verbo 'to be' usa was/were.",
    structure: [
      "Afirmativa: sujeto + verbo-ed / forma irregular",
      "Negativa: sujeto + didn't + verbo base",
      "Pregunta: Did + sujeto + verbo base?",
      "To be: I/he/she/it was | you/we/they were",
    ],
    examples: [
      { en: "We visited Rome last summer.", es: "Visitamos Roma el verano pasado." },
      { en: "I didn't see the message.", es: "No vi el mensaje." },
      { en: "Did you go to the party?", es: "¿Fuiste a la fiesta?" },
      { en: "She was tired yesterday.", es: "Ella estaba cansada ayer." },
    ],
    commonErrors: [
      { wrong: "I didn't went.", right: "I didn't go.", why: "Después de 'didn't' va el verbo base." },
      { wrong: "Did you saw it?", right: "Did you see it?", why: "El auxiliar 'did' ya marca el pasado." },
      { wrong: "He goed home.", right: "He went home.", why: "'Go' es irregular: went." },
    ],
    exercises: [
      gap("pas1", "Yesterday I ___ (buy) a new phone.", ["bought"], "Buy es irregular: bought."),
      mcq("pas2", "___ they arrive on time?", ["Do", "Did", "Were", "Was"], 1, "Pregunta en pasado con verbo principal → Did."),
      gap("pas3", "We ___ (not / watch) the match.", ["didn't watch", "did not watch"], "Negativa → didn't + verbo base."),
      mcq("pas4", "I ___ at home last night.", ["was", "were", "did", "am"], 0, "I → was."),
      order("pas5", "Where did you go last weekend", "Wh- + did + sujeto + verbo base."),
    ],
    quiz: [
      mcq("pasq1", "She ___ me an email two days ago.", ["send", "sended", "sent", "sends"], 2, "Send → sent (irregular). 'ago' indica pasado."),
      mcq("pasq2", "The tickets ___ very expensive.", ["was", "were", "did", "are been"], 1, "Plural → were."),
      tf("pasq3", "'Did she called you?' es correcta.", false, "Debe ser 'Did she call you?'"),
      gap("pasq4", "I ___ (study) for three hours last night.", ["studied"], "Consonante + y → -ied."),
    ],
  },
  {
    id: "future-forms", level: "A2", title: "Future forms (will / going to / present continuous)",
    summary: "Predicciones, decisiones espontáneas, intenciones y planes.",
    explanation:
      "'Will' se usa para decisiones tomadas en el momento, promesas, ofrecimientos y predicciones basadas en opinión (I think it will rain). 'Be going to' expresa intenciones ya decididas y predicciones con evidencia presente (Look at those clouds! It's going to rain). El presente continuo expresa planes fijos con hora/lugar acordado.",
    structure: [
      "will + verbo base → I'll help you.",
      "am/is/are going to + verbo base → She's going to study medicine.",
      "am/is/are + verbo-ing (plan acordado) → We're flying on Monday.",
    ],
    examples: [
      { en: "I'm thirsty. — I'll get you some water.", es: "Tengo sed. — Te traigo agua (decisión del momento)." },
      { en: "I'm going to learn to drive this year.", es: "Voy a aprender a manejar este año (intención)." },
      { en: "Watch out! You're going to fall!", es: "¡Cuidado! ¡Te vas a caer! (evidencia)." },
      { en: "I'm seeing the dentist at 4.", es: "Tengo cita con el dentista a las 4." },
    ],
    commonErrors: [
      { wrong: "I will to call you.", right: "I will call you.", why: "Después de 'will' no se usa 'to'." },
      { wrong: "Tomorrow I go to the cinema with Ana (plan).", right: "Tomorrow I'm going to the cinema with Ana.", why: "Para planes acordados se prefiere el presente continuo." },
      { wrong: "She going to travel.", right: "She is going to travel.", why: "Falta el verbo 'be'." },
    ],
    exercises: [
      mcq("ff1", "The phone is ringing. — I ___ get it!", ["'m going to", "'ll", "am getting", "get"], 1, "Decisión tomada en el momento → will."),
      mcq("ff2", "Look at that car! It ___ crash!", ["will", "is going to", "crashes", "is crash"], 1, "Predicción con evidencia → going to."),
      gap("ff3", "We ___ (meet) the clients at 10 tomorrow. It's in the calendar.", ["are meeting", "'re meeting"], "Plan acordado → presente continuo."),
      mcq("ff4", "I promise I ___ tell anyone.", ["won't", "am not going", "don't", "not will"], 0, "Promesa → will/won't."),
      order("ff5", "I am going to start a new course", "Intención: be going to + verbo base."),
    ],
    quiz: [
      mcq("ffq1", "I think robots ___ do most jobs in the future.", ["are doing", "will", "will do", "do"], 2, "Predicción de opinión → will + verbo."),
      mcq("ffq2", "She has bought the paint. She ___ paint her room.", ["will", "is going to", "paints", "is painting to"], 1, "Intención previa con evidencia → going to."),
      tf("ffq3", "'I will to visit you' es correcta.", false, "No se usa 'to' tras will."),
      gap("ffq4", "It's cold. — OK, I ___ (close) the window.", ["'ll close", "will close"], "Decisión espontánea → will."),
    ],
  },
  // ───────────────────────────── B1 ─────────────────────────────
  {
    id: "past-continuous", level: "B1", title: "Past Continuous",
    summary: "Acciones en progreso en un momento del pasado; contexto de una historia.",
    explanation:
      "El pasado continuo (was/were + verbo-ing) describe una acción en progreso en un momento del pasado, o la acción de fondo interrumpida por otra (pasado simple). Muy útil en narraciones: 'I was walking home when it started to rain.' Usamos 'while' con la acción larga y 'when' con la corta.",
    structure: [
      "sujeto + was/were + verbo-ing",
      "Acción larga (past continuous) + when + acción corta (past simple)",
      "While + acción larga, acción corta",
    ],
    examples: [
      { en: "At 8 pm I was having dinner.", es: "A las 8 pm estaba cenando." },
      { en: "She was driving when her phone rang.", es: "Ella iba manejando cuando sonó su teléfono." },
      { en: "While we were talking, the lights went out.", es: "Mientras hablábamos, se fue la luz." },
      { en: "What were you doing yesterday at noon?", es: "¿Qué estabas haciendo ayer al mediodía?" },
    ],
    commonErrors: [
      { wrong: "When I arrived, they were have lunch.", right: "When I arrived, they were having lunch.", why: "Se necesita la forma -ing." },
      { wrong: "I was watching TV when he was calling.", right: "I was watching TV when he called.", why: "La interrupción (acción corta) va en pasado simple." },
      { wrong: "We was playing.", right: "We were playing.", why: "Con we/you/they → were." },
    ],
    exercises: [
      gap("pco1", "I ___ (sleep) when you called.", ["was sleeping"], "Acción larga en progreso → was + -ing."),
      mcq("pco2", "While they ___ dinner, the doorbell rang.", ["cooked", "were cooking", "was cooking", "cook"], 1, "While + acción larga; they → were."),
      mcq("pco3", "She ___ her keys while she was running.", ["was losing", "lost", "loses", "were losing"], 1, "Acción corta que interrumpe → pasado simple."),
      gap("pco4", "What ___ you ___ (do) at 10 last night?", ["were doing", "were / doing"], "Pregunta: were + you + doing."),
      order("pco5", "It was raining when we left the office", "Acción de fondo + when + acción corta."),
    ],
    quiz: [
      mcq("pcoq1", "The sun ___ and the birds were singing.", ["shone", "was shining", "shines", "were shining"], 1, "Descripción de fondo en narración → continuo."),
      mcq("pcoq2", "I ___ a shower when the water stopped.", ["took", "was taking", "were taking", "take"], 1, "Acción larga interrumpida."),
      tf("pcoq3", "'When I was seeing her, I was waving.' es lo más natural para 'Cuando la vi, saludé'.", false, "Acciones cortas consecutivas: When I saw her, I waved."),
      gap("pcoq4", "They ___ (not / listen) when the teacher explained it.", ["weren't listening", "were not listening"], "Negativa: weren't + -ing."),
    ],
  },
  {
    id: "present-perfect", level: "B1", title: "Present Perfect",
    summary: "Experiencias, acciones con resultado presente y situaciones que continúan.",
    explanation:
      "El presente perfecto (have/has + participio) conecta el pasado con el presente. Se usa para experiencias sin tiempo específico (I've been to Japan), acciones recientes con resultado actual (I've lost my keys), y situaciones que empezaron en el pasado y continúan (I've lived here for five years / since 2020). Si mencionas un tiempo terminado (yesterday, in 2018), usa pasado simple.",
    structure: [
      "sujeto + have/has + participio pasado",
      "for + periodo (for three years) | since + punto de inicio (since Monday)",
      "Palabras clave: ever, never, already, yet, just, recently",
    ],
    examples: [
      { en: "Have you ever eaten sushi?", es: "¿Alguna vez has comido sushi?" },
      { en: "She has just finished the report.", es: "Ella acaba de terminar el informe." },
      { en: "We haven't decided yet.", es: "Todavía no hemos decidido." },
      { en: "I've known him since 2015.", es: "Lo conozco desde 2015." },
    ],
    commonErrors: [
      { wrong: "I have seen him yesterday.", right: "I saw him yesterday.", why: "Con un tiempo pasado terminado se usa pasado simple." },
      { wrong: "I live here since 2019.", right: "I have lived here since 2019.", why: "Para algo que empezó en el pasado y continúa se usa presente perfecto." },
      { wrong: "She has went.", right: "She has gone.", why: "Se usa el participio (gone), no el pasado (went)." },
    ],
    exercises: [
      gap("pp_1", "I ___ (never / be) to Canada.", ["have never been", "'ve never been"], "Experiencia: have + never + been."),
      mcq("pp_2", "She has worked here ___ 2018.", ["for", "since", "from", "ago"], 1, "2018 es un punto de inicio → since."),
      mcq("pp_3", "I ___ my wallet. I can't find it anywhere.", ["lost", "have lost", "was losing", "lose"], 1, "Acción pasada con resultado presente."),
      mcq("pp_4", "We ___ to Paris in 2019.", ["have gone", "went", "have been", "go"], 1, "Tiempo terminado (in 2019) → pasado simple."),
      gap("pp_5", "Have you finished your homework ___? (todavía)", ["yet"], "En preguntas y negativas: yet."),
    ],
    quiz: [
      mcq("ppq_1", "They ___ married for ten years.", ["are", "have been", "were", "has been"], 1, "Situación que continúa: have been + for."),
      mcq("ppq_2", "___ you ever ___ a horse?", ["Did / ride", "Have / ridden", "Have / rode", "Do / ride"], 1, "Experiencia: Have you ever + participio (ridden)."),
      tf("ppq_3", "'I have finished it last night.' es correcta.", false, "'Last night' exige pasado simple: I finished it last night."),
      gap("ppq_4", "He ___ (just / leave). You can still catch him outside!", ["has just left", "'s just left"], "Acción muy reciente: has just + participio."),
    ],
  },
  {
    id: "modal-verbs", level: "B1", title: "Modal verbs",
    summary: "can, could, must, have to, should, may, might: habilidad, obligación, consejo, posibilidad.",
    explanation:
      "Los verbos modales añaden significado al verbo principal y van seguidos de verbo base sin 'to' (excepto have to / ought to). No llevan -s en tercera persona. can/could = habilidad o permiso; must = obligación personal o deducción fuerte; have to = obligación externa; don't have to = no es necesario; mustn't = está prohibido; should = consejo; may/might = posibilidad.",
    structure: [
      "sujeto + modal + verbo base → You should rest.",
      "Negativa: modal + not → You mustn't smoke here.",
      "Pregunta: modal + sujeto + verbo base? → Can I come in?",
    ],
    examples: [
      { en: "You should see a doctor.", es: "Deberías ver a un médico." },
      { en: "We don't have to wear a uniform.", es: "No tenemos que (no es necesario) usar uniforme." },
      { en: "You mustn't park here.", es: "Está prohibido estacionar aquí." },
      { en: "It might snow tonight.", es: "Puede que nieve esta noche." },
    ],
    commonErrors: [
      { wrong: "She cans swim.", right: "She can swim.", why: "Los modales no llevan -s." },
      { wrong: "You must to go.", right: "You must go.", why: "Después del modal no se usa 'to'." },
      { wrong: "You mustn't come if you're busy. (no es necesario)", right: "You don't have to come if you're busy.", why: "'Mustn't' = prohibición; 'don't have to' = falta de necesidad." },
    ],
    exercises: [
      mcq("mv1", "You look tired. You ___ go to bed early.", ["must to", "should", "can to", "might to"], 1, "Consejo → should."),
      mcq("mv2", "It's optional. You ___ come.", ["mustn't", "don't have to", "can't", "shouldn't to"], 1, "Sin obligación → don't have to."),
      gap("mv3", "___ I open the window? (pedir permiso, informal)", ["Can", "Could"], "Pedir permiso: Can/Could I...?"),
      mcq("mv4", "He's not answering. He ___ be asleep.", ["might", "must to", "should to", "can to"], 0, "Posibilidad → might."),
      mcq("mv5", "Passengers ___ use phones during take-off. It's forbidden.", ["don't have to", "mustn't", "needn't", "might not"], 1, "Prohibición → mustn't."),
    ],
    quiz: [
      mcq("mvq1", "When I was five I ___ read.", ["can", "could", "might", "must"], 1, "Habilidad en el pasado → could."),
      tf("mvq2", "'She musts finish today.' es correcta.", false, "Los modales no cambian: She must finish today."),
      mcq("mvq3", "In many countries you ___ have a passport to travel abroad.", ["have to", "should", "might", "can"], 0, "Obligación externa → have to."),
      gap("mvq4", "You ___ (no deberías) eat so much sugar.", ["shouldn't", "should not"], "Consejo negativo → shouldn't."),
    ],
  },
  {
    id: "conditionals-zero-first", level: "B1", title: "Zero & First Conditional",
    summary: "Verdades generales y situaciones reales/probables en el futuro.",
    explanation:
      "Zero conditional (If + presente, presente) expresa verdades generales o resultados siempre ciertos: If you heat ice, it melts. First conditional (If + presente, will + verbo) expresa situaciones posibles en el futuro y su consecuencia probable: If it rains, we'll stay home. Importante: después de 'if' no se usa 'will'.",
    structure: [
      "Zero: If + present simple, present simple",
      "First: If + present simple, will/won't + verbo base",
      "Unless = if not → Unless you hurry, you'll miss the bus.",
    ],
    examples: [
      { en: "If you mix red and white, you get pink.", es: "Si mezclas rojo y blanco, obtienes rosa." },
      { en: "If I finish early, I'll call you.", es: "Si termino temprano, te llamo." },
      { en: "We won't go unless the weather improves.", es: "No iremos a menos que mejore el clima." },
      { en: "What will you do if you don't get the job?", es: "¿Qué harás si no consigues el trabajo?" },
    ],
    commonErrors: [
      { wrong: "If it will rain, I will stay home.", right: "If it rains, I will stay home.", why: "En la cláusula con 'if' se usa presente, no 'will'." },
      { wrong: "If you will study, you pass.", right: "If you study, you will pass.", why: "El 'will' va en la consecuencia." },
      { wrong: "Unless you don't hurry...", right: "Unless you hurry...", why: "'Unless' ya es negativo." },
    ],
    exercises: [
      gap("c01", "If you ___ (press) this button, the machine starts.", ["press"], "Zero conditional: presente en ambas partes."),
      mcq("c02", "If she ___ the bus, she'll be late.", ["will miss", "misses", "missed", "miss"], 1, "Después de 'if' → presente: misses."),
      gap("c03", "If it's sunny tomorrow, we ___ (go) to the beach.", ["will go", "'ll go"], "Consecuencia → will + verbo."),
      mcq("c04", "___ you study, you won't pass.", ["If", "Unless", "When", "Because"], 1, "Unless = if not."),
      order("c05", "If I see him I will tell him", "Primera condicional: If + presente, will + verbo."),
    ],
    quiz: [
      mcq("c0q1", "Plants die if they ___ water.", ["don't get", "won't get", "didn't get", "not get"], 0, "Verdad general → zero conditional."),
      tf("c0q2", "'If I will have time, I will help you.' es correcta.", false, "Debe ser: If I have time, I will help you."),
      gap("c0q3", "If you ___ (not / hurry), you'll miss the train.", ["don't hurry", "do not hurry"], "If + presente negativo."),
      mcq("c0q4", "If the price goes down, I ___ it.", ["buy", "will buy", "bought", "would bought"], 1, "Futuro probable → will buy."),
    ],
  },
  {
    id: "gerunds-infinitives", level: "B1", title: "Gerunds and Infinitives",
    summary: "Cuándo usar verbo-ing y cuándo to + verbo.",
    explanation:
      "Algunos verbos van seguidos de gerundio (-ing): enjoy, avoid, finish, mind, suggest, keep. Otros van seguidos de infinitivo (to + verbo): want, decide, hope, plan, agree, refuse. Después de preposiciones siempre se usa -ing (interested in learning). El gerundio también funciona como sujeto (Swimming is good for you). Algunos verbos cambian de significado: stop smoking (dejar de fumar) vs stop to smoke (detenerse para fumar); remember doing (recordar algo hecho) vs remember to do (no olvidar hacerlo).",
    structure: [
      "enjoy / avoid / finish / mind / suggest + verbo-ing",
      "want / decide / hope / plan / agree / refuse + to + verbo",
      "preposición + verbo-ing → good at cooking, before leaving",
    ],
    examples: [
      { en: "I enjoy reading in English.", es: "Disfruto leer en inglés." },
      { en: "She decided to change jobs.", es: "Ella decidió cambiar de trabajo." },
      { en: "Thanks for helping me.", es: "Gracias por ayudarme." },
      { en: "Remember to lock the door.", es: "Acuérdate de cerrar la puerta con llave." },
    ],
    commonErrors: [
      { wrong: "I enjoy to dance.", right: "I enjoy dancing.", why: "'Enjoy' va seguido de -ing." },
      { wrong: "I'm interested in learn English.", right: "I'm interested in learning English.", why: "Después de preposición → -ing." },
      { wrong: "She wants going home.", right: "She wants to go home.", why: "'Want' va seguido de infinitivo." },
    ],
    exercises: [
      mcq("gi1", "Would you mind ___ the window?", ["to close", "closing", "close", "closed"], 1, "Mind + -ing."),
      mcq("gi2", "They agreed ___ the contract.", ["signing", "to sign", "sign", "signed"], 1, "Agree + to + verbo."),
      gap("gi3", "She is good at ___ (solve) problems.", ["solving"], "Preposición (at) + -ing."),
      mcq("gi4", "I stopped ___ coffee because it kept me awake.", ["to drink", "drinking", "drink", "drank"], 1, "Stop + -ing = dejar de hacer algo."),
      gap("gi5", "We hope ___ (see) you soon.", ["to see"], "Hope + to + verbo."),
    ],
    quiz: [
      mcq("giq1", "___ a new language takes time.", ["Learn", "Learning", "To learning", "Learned"], 1, "El gerundio funciona como sujeto."),
      mcq("giq2", "He refused ___ the question.", ["answering", "to answer", "answer", "answered"], 1, "Refuse + to + verbo."),
      tf("giq3", "'I look forward to hear from you.' es correcta.", false, "En 'look forward to', 'to' es preposición: look forward to hearing from you."),
      gap("giq4", "Avoid ___ (use) your phone while driving.", ["using"], "Avoid + -ing."),
    ],
  },
  // ───────────────────────────── B2 ─────────────────────────────
  {
    id: "past-perfect", level: "B2", title: "Past Perfect",
    summary: "Una acción pasada anterior a otra acción pasada.",
    explanation:
      "El pasado perfecto (had + participio) indica que una acción ocurrió antes de otro momento o acción del pasado. Ayuda a ordenar eventos en una narración: When I arrived, the film had already started (la película empezó antes de que yo llegara). Se usa con by the time, already, before, after, just.",
    structure: [
      "sujeto + had + participio",
      "Negativa: hadn't + participio | Pregunta: Had + sujeto + participio?",
      "By the time + pasado simple, sujeto + had + participio",
    ],
    examples: [
      { en: "By the time we got there, the train had left.", es: "Para cuando llegamos, el tren ya se había ido." },
      { en: "She had never flown before that trip.", es: "Ella nunca había volado antes de ese viaje." },
      { en: "I realised I had forgotten my passport.", es: "Me di cuenta de que había olvidado mi pasaporte." },
      { en: "Had you met him before the meeting?", es: "¿Lo habías conocido antes de la reunión?" },
    ],
    commonErrors: [
      { wrong: "When I arrived, the film already started.", right: "When I arrived, the film had already started.", why: "La acción anterior al momento pasado requiere pasado perfecto." },
      { wrong: "I had went there before.", right: "I had gone there before.", why: "Se usa el participio (gone)." },
      { wrong: "She told me she has finished.", right: "She told me she had finished.", why: "En narración pasada, lo anterior se expresa con had + participio." },
    ],
    exercises: [
      gap("pap1", "When I got home, someone ___ (break) the window.", ["had broken"], "Acción anterior a 'got home'."),
      mcq("pap2", "By the time the police arrived, the thief ___.", ["escaped", "had escaped", "has escaped", "was escaping"], 1, "By the time + pasado → had + participio."),
      mcq("pap3", "I ___ the book before I saw the film.", ["had read", "have read", "read had", "was read"], 0, "Lectura anterior a ver la película."),
      gap("pap4", "They ___ (not / eat) anything all day, so they were starving.", ["hadn't eaten", "had not eaten"], "Causa anterior al estado pasado."),
      order("pap5", "She had already left when I called", "had + already + participio."),
    ],
    quiz: [
      mcq("papq1", "He was nervous because he ___ in public before.", ["never spoke", "had never spoken", "has never spoken", "never speaks"], 1, "Experiencia previa a un momento pasado."),
      tf("papq2", "'After she had finished, she went home.' es correcta.", true, "Correcto: la acción terminada antes de 'went home'."),
      gap("papq3", "___ you ever ___ (visit) London before 2010?", ["Had / visited", "had visited"], "Pregunta: Had + sujeto + participio."),
      mcq("papq4", "The shop ___ when we arrived, so we couldn't buy anything.", ["closed", "had closed", "has closed", "closes"], 1, "Cerró antes de que llegáramos."),
    ],
  },
  {
    id: "conditionals-second-third", level: "B2", title: "Second & Third Conditional",
    summary: "Situaciones hipotéticas en el presente y en el pasado.",
    explanation:
      "Second conditional (If + pasado simple, would + verbo) habla de situaciones irreales o poco probables en el presente o futuro: If I had more time, I would travel. Con 'to be' se prefiere 'were' para todas las personas en estilo formal: If I were you... Third conditional (If + had + participio, would have + participio) habla de situaciones pasadas que no ocurrieron y sus consecuencias imaginarias: If I had studied, I would have passed.",
    structure: [
      "Second: If + past simple, would/could/might + verbo base",
      "Third: If + past perfect, would/could/might have + participio",
      "Consejo: If I were you, I would...",
    ],
    examples: [
      { en: "If I won the lottery, I'd buy a house by the sea.", es: "Si ganara la lotería, compraría una casa junto al mar." },
      { en: "If I were you, I'd apologise.", es: "Yo que tú, me disculparía." },
      { en: "If we had left earlier, we wouldn't have missed the flight.", es: "Si hubiéramos salido antes, no habríamos perdido el vuelo." },
      { en: "She could have won if she had trained harder.", es: "Ella podría haber ganado si hubiera entrenado más." },
    ],
    commonErrors: [
      { wrong: "If I would have money, I would buy it.", right: "If I had money, I would buy it.", why: "No se usa 'would' en la cláusula con 'if'." },
      { wrong: "If I had known, I would told you.", right: "If I had known, I would have told you.", why: "Third conditional: would have + participio." },
      { wrong: "If I was you...", right: "If I were you...", why: "En consejos formales se usa 'were'." },
    ],
    exercises: [
      gap("c21", "If I ___ (have) a car, I would drive to work.", ["had"], "Second conditional: If + pasado."),
      mcq("c22", "If she had asked me, I ___ her.", ["would help", "would have helped", "had helped", "will help"], 1, "Third conditional → would have + participio."),
      mcq("c23", "If I ___ you, I'd accept the offer.", ["am", "were", "would be", "be"], 1, "Fórmula de consejo: If I were you."),
      gap("c24", "We ___ (not / get) lost if we had used the GPS.", ["wouldn't have got", "would not have got", "wouldn't have gotten", "would not have gotten"], "Consecuencia irreal en el pasado."),
      order("c25", "What would you do if you lost your job", "Second conditional en pregunta."),
    ],
    quiz: [
      mcq("c2q1", "If people ___ less meat, the planet would benefit.", ["eat", "ate", "had eaten", "would eat"], 1, "Hipótesis presente → pasado simple."),
      mcq("c2q2", "If he hadn't been late, he ___ the job.", ["would get", "would have got", "will get", "got"], 1, "Third conditional."),
      tf("c2q3", "'If I would know the answer, I would tell you.' es correcta.", false, "Debe ser: If I knew the answer..."),
      gap("c2q4", "If it ___ (not / rain) yesterday, we would have played.", ["hadn't rained", "had not rained"], "If + past perfect."),
    ],
  },
  {
    id: "passive-voice", level: "B2", title: "Passive Voice",
    summary: "Enfocar la acción o el resultado en lugar de quién la realiza.",
    explanation:
      "La voz pasiva (be + participio) se usa cuando lo importante es la acción o el objeto, no quién la hace, o cuando el agente es desconocido u obvio. El verbo 'be' toma el tiempo verbal: is made, was built, has been sold, will be announced, is being repaired. El agente se introduce con 'by' solo si aporta información.",
    structure: [
      "Presente: am/is/are + participio → English is spoken here.",
      "Pasado: was/were + participio → The bridge was built in 1990.",
      "Perfecto: has/have been + participio | Futuro: will be + participio",
      "Continuo: is being / was being + participio",
    ],
    examples: [
      { en: "The results will be published tomorrow.", es: "Los resultados se publicarán mañana." },
      { en: "My bike was stolen last night.", es: "Me robaron la bicicleta anoche." },
      { en: "The road is being repaired.", es: "La carretera está siendo reparada." },
      { en: "Hamlet was written by Shakespeare.", es: "Hamlet fue escrito por Shakespeare." },
    ],
    commonErrors: [
      { wrong: "The house was build in 1900.", right: "The house was built in 1900.", why: "Se requiere el participio (built)." },
      { wrong: "The email sent yesterday.", right: "The email was sent yesterday.", why: "Falta el verbo 'be'." },
      { wrong: "It was made by someone.", right: "It was made.", why: "Si el agente no aporta información, se omite." },
    ],
    exercises: [
      gap("pv1", "This cheese ___ (make) in France.", ["is made"], "Presente pasivo: is + participio."),
      mcq("pv2", "The new hospital ___ next year.", ["will build", "will be built", "is building", "builds"], 1, "Futuro pasivo."),
      mcq("pv3", "All the tickets ___ already ___.", ["have / sold", "have / been sold", "has / been sold", "were / sell"], 1, "Presente perfecto pasivo: have been + participio."),
      gap("pv4", "The suspect ___ (arrest) yesterday.", ["was arrested"], "Pasado pasivo."),
      order("pv5", "The meeting has been cancelled", "has been + participio."),
    ],
    quiz: [
      mcq("pvq1", "Our office ___ at the moment.", ["is painted", "is being painted", "paints", "has painting"], 1, "Pasiva en progreso: is being + participio."),
      tf("pvq2", "'Spanish is spoke in Mexico.' es correcta.", false, "Debe ser 'spoken' (participio)."),
      gap("pvq3", "The winners ___ (announce) next Friday.", ["will be announced"], "Futuro pasivo."),
      mcq("pvq4", "The Mona Lisa ___ by Leonardo da Vinci.", ["painted", "was painted", "is painting", "has painted"], 1, "Pasado pasivo con agente."),
    ],
  },
  {
    id: "reported-speech", level: "B2", title: "Reported Speech",
    summary: "Contar lo que otra persona dijo, preguntó u ordenó.",
    explanation:
      "En estilo indirecto, cuando el verbo introductorio está en pasado (said, told, asked), los tiempos suelen retroceder un paso: presente → pasado, pasado/presente perfecto → pasado perfecto, will → would, can → could. También cambian pronombres y expresiones de tiempo (tomorrow → the next day). 'Tell' necesita objeto (told me), 'say' no. Las preguntas indirectas usan orden afirmativo: She asked where I lived.",
    structure: [
      "say (that) + cláusula | tell + persona + (that) + cláusula",
      "ask + if/whether + orden afirmativo | ask + wh- + orden afirmativo",
      "Órdenes: tell/ask + persona + (not) to + verbo",
    ],
    examples: [
      { en: "\"I'm tired.\" → She said (that) she was tired.", es: "Dijo que estaba cansada." },
      { en: "\"I will call you.\" → He told me he would call me.", es: "Me dijo que me llamaría." },
      { en: "\"Where do you work?\" → They asked me where I worked.", es: "Me preguntaron dónde trabajaba." },
      { en: "\"Don't be late.\" → She told us not to be late.", es: "Nos dijo que no llegáramos tarde." },
    ],
    commonErrors: [
      { wrong: "He said me that he was busy.", right: "He told me that he was busy.", why: "'Say' no lleva objeto directo de persona; 'tell' sí." },
      { wrong: "She asked where did I live.", right: "She asked where I lived.", why: "Las preguntas indirectas no invierten sujeto y verbo." },
      { wrong: "He told me don't worry.", right: "He told me not to worry.", why: "Las órdenes indirectas: not to + verbo." },
    ],
    exercises: [
      mcq("rs1", "\"I can swim.\" → She said she ___ swim.", ["can", "could", "can't", "will"], 1, "can → could."),
      mcq("rs2", "He ___ me that he was leaving.", ["said", "told", "asked", "spoke"], 1, "Tell + persona."),
      gap("rs3", "\"Are you hungry?\" → She asked me ___ I was hungry.", ["if", "whether"], "Preguntas sí/no → if/whether."),
      mcq("rs4", "\"We have finished.\" → They said they ___.", ["have finished", "had finished", "finish", "finished have"], 1, "Presente perfecto → pasado perfecto."),
      order("rs5", "She asked me where I was going", "Pregunta indirecta: orden afirmativo (I was going)."),
    ],
    quiz: [
      mcq("rsq1", "\"Close the door.\" → He told me ___ the door.", ["close", "to close", "closing", "closed"], 1, "Órdenes: tell + persona + to + verbo."),
      tf("rsq2", "'She asked me what time is it.' es correcta.", false, "Debe ser: She asked me what time it was."),
      mcq("rsq3", "\"I'll see you tomorrow.\" → He said he would see me ___.", ["tomorrow", "the next day", "yesterday", "the day before"], 1, "tomorrow → the next day / the following day."),
      gap("rsq4", "\"Don't touch it.\" → She told the kids ___ touch it.", ["not to"], "Orden negativa: not to."),
    ],
  },
  {
    id: "relative-clauses", level: "B2", title: "Relative Clauses",
    summary: "who, which, that, whose, where, when para dar información sobre un sustantivo.",
    explanation:
      "Las cláusulas relativas añaden información sobre un sustantivo. Who = personas, which = cosas, that = personas o cosas (solo en cláusulas especificativas), whose = posesión, where = lugares, when = tiempo. Las especificativas (defining) son esenciales y no llevan comas. Las explicativas (non-defining) añaden información extra, van entre comas y no admiten 'that'. Si el relativo es objeto en una especificativa se puede omitir: The book (that) I read.",
    structure: [
      "Defining: The man who lives next door is a pilot.",
      "Non-defining: My sister, who lives in Spain, is a pilot.",
      "Omitir el relativo objeto: The film (that) we saw was great.",
    ],
    examples: [
      { en: "The woman whose car was stolen called the police.", es: "La mujer a quien le robaron el carro llamó a la policía." },
      { en: "This is the café where we first met.", es: "Este es el café donde nos conocimos." },
      { en: "Madrid, which is the capital of Spain, is very lively.", es: "Madrid, que es la capital de España, es muy animada." },
      { en: "The skills (that) you learn here are useful.", es: "Las habilidades que aprendes aquí son útiles." },
    ],
    commonErrors: [
      { wrong: "The man which called you...", right: "The man who called you...", why: "Para personas se usa 'who' (o 'that')." },
      { wrong: "My father, that is a doctor, ...", right: "My father, who is a doctor, ...", why: "En las explicativas (con comas) no se usa 'that'." },
      { wrong: "The house where I live in.", right: "The house where I live. / The house (that) I live in.", why: "'Where' ya incluye la preposición." },
    ],
    exercises: [
      mcq("rc1", "That's the girl ___ won the prize.", ["which", "who", "whose", "where"], 1, "Persona → who."),
      mcq("rc2", "I know a restaurant ___ the food is amazing.", ["which", "where", "who", "when"], 1, "Lugar → where."),
      gap("rc3", "The student ___ (cuyo) phone rang had to leave.", ["whose"], "Posesión → whose."),
      mcq("rc4", "Paris, ___ I visited last year, is beautiful.", ["that", "which", "who", "what"], 1, "Explicativa con cosa → which (no that)."),
      tf("rc5", "En 'The book that I bought is great', se puede omitir 'that'.", true, "'That' es objeto del verbo 'bought', así que es omitible."),
    ],
    quiz: [
      mcq("rcq1", "2020 was the year ___ everything changed.", ["where", "when", "which", "who"], 1, "Tiempo → when."),
      mcq("rcq2", "The laptop ___ I bought last week is already broken.", ["who", "whose", "which", "where"], 2, "Cosa → which/that."),
      tf("rcq3", "'My mother, that lives in Bogotá, is a nurse.' es correcta.", false, "Explicativa → who, no that."),
      gap("rcq4", "That's the man ___ dog bit me.", ["whose"], "Posesión → whose."),
    ],
  },
  // ───────────────────────────── C1 ─────────────────────────────
  {
    id: "phrasal-verbs", level: "C1", title: "Phrasal Verbs",
    summary: "Verbo + partícula con significado propio: separables, inseparables y de tres partes.",
    explanation:
      "Un phrasal verb combina un verbo con una o dos partículas (up, out, off, on, down...) y su significado no siempre se deduce de las partes: give up (rendirse/dejar), look after (cuidar), put off (posponer). Los separables permiten poner el objeto en medio (turn the TV off / turn it off); con pronombres es obligatorio separarlos (turn it off, no 'turn off it'). Los inseparables no se separan (look after the kids). Los de tres partes tampoco: run out of, look forward to, put up with.",
    structure: [
      "Separable: turn off the light / turn the light off / turn it off",
      "Inseparable: look after the baby / look after her",
      "Tres partes: get on with, come up with, put up with",
    ],
    examples: [
      { en: "We had to put off the meeting until Friday.", es: "Tuvimos que posponer la reunión hasta el viernes." },
      { en: "She came up with a brilliant idea.", es: "Se le ocurrió una idea brillante." },
      { en: "I can't put up with this noise anymore.", es: "Ya no soporto este ruido." },
      { en: "We've run out of milk.", es: "Se nos acabó la leche." },
    ],
    commonErrors: [
      { wrong: "Turn off it.", right: "Turn it off.", why: "Con pronombre, el phrasal separable debe separarse." },
      { wrong: "I look forward to meet you.", right: "I look forward to meeting you.", why: "'To' es preposición → -ing." },
      { wrong: "Look the kids after.", right: "Look after the kids.", why: "'Look after' es inseparable." },
    ],
    exercises: [
      mcq("pv_1", "The meeting was ___ because the manager was ill.", ["put off", "put on", "put up", "put out"], 0, "Put off = posponer."),
      mcq("pv_2", "Can you ___ my cat while I'm away?", ["look for", "look after", "look up", "look into"], 1, "Look after = cuidar."),
      mcq("pv_3", "Elige la forma correcta:", ["Pick up me at 6.", "Pick me up at 6.", "Pick at 6 me up.", "Me pick up at 6."], 1, "Con pronombre: pick me up."),
      gap("pv_4", "We've run ___ ___ coffee. Can you buy some?", ["out of"], "Run out of = quedarse sin."),
      mcq("pv_5", "I don't know how you ___ his behaviour.", ["put up with", "come up with", "get on", "make up"], 0, "Put up with = tolerar."),
    ],
    quiz: [
      mcq("pvq_1", "The company has ___ a new strategy to cut costs.", ["come up with", "come down", "come across", "come off"], 0, "Come up with = idear, proponer."),
      mcq("pvq_2", "If you don't know a word, ___ it ___ in the dictionary.", ["look / after", "look / up", "look / into", "look / out"], 1, "Look something up = buscar (información)."),
      tf("pvq_3", "'She gave up smoking last year' significa que empezó a fumar.", false, "Give up = dejar (un hábito)."),
      gap("pvq_4", "The police are looking ___ the incident. (investigar)", ["into"], "Look into = investigar."),
    ],
  },
  {
    id: "inversion", level: "C1", title: "Inversion for emphasis",
    summary: "Never have I..., Not only..., Hardly... when, No sooner... than.",
    explanation:
      "En registros formales o para dar énfasis, ciertas expresiones negativas o restrictivas al inicio de la oración provocan inversión (auxiliar + sujeto), como en una pregunta: Never have I seen such a thing. Expresiones comunes: never, rarely, seldom, not only... but also, hardly/scarcely... when, no sooner... than, under no circumstances, only then, little.",
    structure: [
      "Expresión negativa + auxiliar + sujeto + verbo",
      "Not only + auxiliar + sujeto + verbo, but (sujeto) also...",
      "No sooner + had + sujeto + participio + than...",
    ],
    examples: [
      { en: "Rarely do we see such dedication.", es: "Rara vez vemos tal dedicación." },
      { en: "Not only did she win, but she also broke the record.", es: "No solo ganó, sino que también rompió el récord." },
      { en: "No sooner had I arrived than it started to rain.", es: "Apenas había llegado cuando empezó a llover." },
      { en: "Under no circumstances should you open this door.", es: "Bajo ninguna circunstancia debes abrir esta puerta." },
    ],
    commonErrors: [
      { wrong: "Never I have seen this.", right: "Never have I seen this.", why: "Tras 'never' inicial se invierte auxiliar y sujeto." },
      { wrong: "Not only she sings, but...", right: "Not only does she sing, but...", why: "En presente/pasado simple se añade do/does/did." },
      { wrong: "No sooner had I left when...", right: "No sooner had I left than...", why: "'No sooner' se combina con 'than'; 'hardly' con 'when'." },
    ],
    exercises: [
      mcq("in1", "Seldom ___ such a beautiful sunset.", ["I have seen", "have I seen", "I saw", "seen I have"], 1, "Seldom inicial → inversión."),
      mcq("in2", "Not only ___ late, but he also forgot the documents.", ["he arrived", "did he arrive", "arrived he", "he did arrive"], 1, "Pasado simple → did + sujeto + verbo base."),
      gap("in3", "Hardly had we started ___ the alarm went off.", ["when"], "Hardly... when."),
      mcq("in4", "Under no circumstances ___ leave the building.", ["you should", "should you", "you must to", "must to you"], 1, "Inversión con modal."),
      order("in5", "Little did they know what was coming", "Little + did + sujeto + verbo base."),
    ],
    quiz: [
      mcq("inq1", "No sooner ___ the phone down than it rang again.", ["I had put", "had I put", "I put", "did I put"], 1, "No sooner + had + sujeto + participio."),
      tf("inq2", "'Rarely he goes out at night.' es correcta en registro formal.", false, "Debe ser: Rarely does he go out at night."),
      mcq("inq3", "Only after the meeting ___ the truth.", ["I realised", "did I realise", "I did realise", "realised I"], 1, "Only after... → inversión en la cláusula principal."),
      gap("inq4", "Never ___ I been so embarrassed.", ["have"], "Never + have + sujeto + participio."),
    ],
  },
  {
    id: "mixed-conditionals", level: "C1", title: "Mixed Conditionals",
    summary: "Combinar tiempos: condición pasada con resultado presente y viceversa.",
    explanation:
      "Los condicionales mixtos combinan el segundo y el tercer condicional. (1) Condición pasada irreal → resultado presente: If I had taken that job, I would be rich now. (2) Condición presente/permanente irreal → resultado pasado: If I were more patient, I wouldn't have argued with him. Permiten expresar arrepentimiento y relaciones causa-efecto a través del tiempo.",
    structure: [
      "If + past perfect, would + verbo base (pasado → presente)",
      "If + past simple, would have + participio (presente → pasado)",
    ],
    examples: [
      { en: "If I hadn't missed the flight, I would be in Paris now.", es: "Si no hubiera perdido el vuelo, ahora estaría en París." },
      { en: "If she spoke French, she would have got the job.", es: "Si hablara francés, habría conseguido el trabajo." },
      { en: "If we had invested earlier, we'd have more savings today.", es: "Si hubiéramos invertido antes, hoy tendríamos más ahorros." },
      { en: "If he weren't so stubborn, he would have listened.", es: "Si no fuera tan terco, habría escuchado." },
    ],
    commonErrors: [
      { wrong: "If I had studied medicine, I would have been a doctor now.", right: "If I had studied medicine, I would be a doctor now.", why: "'Now' indica resultado presente → would + verbo base." },
      { wrong: "If I would have known, I would be there.", right: "If I had known, I would be there.", why: "Nunca 'would' en la cláusula 'if'." },
      { wrong: "If I am taller, I would have become a model.", right: "If I were taller, I would have become a model.", why: "Condición presente irreal → pasado (were)." },
    ],
    exercises: [
      mcq("mc1", "If I had slept well last night, I ___ so tired now.", ["wouldn't have been", "wouldn't be", "won't be", "hadn't been"], 1, "Pasado → presente: would + verbo base."),
      mcq("mc2", "If he ___ so shy, he would have asked her out.", ["isn't", "weren't", "hadn't", "wouldn't be"], 1, "Rasgo permanente (presente) → past simple."),
      gap("mc3", "If they had booked earlier, they ___ (be) on the beach right now.", ["would be", "'d be"], "Resultado presente."),
      tf("mc4", "'If I spoke Japanese, I would have understood the film.' es un condicional mixto correcto.", true, "Condición presente irreal → resultado pasado."),
      order("mc5", "If I had saved money I would be travelling now", "Pasado perfecto + would + be + -ing."),
    ],
    quiz: [
      mcq("mcq1", "If you ___ the instructions, the machine wouldn't be broken now.", ["followed", "had followed", "would follow", "follow"], 1, "Condición pasada."),
      mcq("mcq2", "If I were a better cook, I ___ dinner for everyone last night.", ["would make", "would have made", "had made", "made"], 1, "Resultado pasado."),
      tf("mcq3", "'If she hadn't moved to London, she wouldn't speak English so well now.' es correcta.", true, "Pasado irreal → presente."),
      gap("mcq4", "If I ___ (not / accept) the promotion, I would have more free time today.", ["hadn't accepted", "had not accepted"], "If + past perfect."),
    ],
  },
  // ───────────────────────────── C2 ─────────────────────────────
  {
    id: "cleft-sentences", level: "C2", title: "Cleft sentences & emphasis",
    summary: "It is... that / What... is para enfatizar información.",
    explanation:
      "Las oraciones hendidas (cleft sentences) dividen una oración para destacar una parte. It-cleft: It was Maria who solved the problem (no otra persona). Wh-cleft (pseudo-cleft): What I need is a holiday. All-cleft: All I want is some peace. También se usa 'do/does/did' enfático: I did tell you! Estas estructuras son comunes en discursos, escritos argumentativos y conversación sofisticada.",
    structure: [
      "It + be + elemento enfatizado + that/who + resto",
      "What + sujeto + verbo + be + elemento enfatizado",
      "All (that) + sujeto + verbo + be + ...",
      "The reason why... is that... / The thing that... is...",
    ],
    examples: [
      { en: "It was in 2010 that they moved abroad.", es: "Fue en 2010 cuando se mudaron al extranjero." },
      { en: "What surprised me was his honesty.", es: "Lo que me sorprendió fue su honestidad." },
      { en: "All we need is a clear plan.", es: "Todo lo que necesitamos es un plan claro." },
      { en: "What she did was call the manager.", es: "Lo que hizo fue llamar al gerente." },
    ],
    commonErrors: [
      { wrong: "What I need it is time.", right: "What I need is time.", why: "No se repite el sujeto con 'it'." },
      { wrong: "It was John which helped me.", right: "It was John who/that helped me.", why: "Para personas: who/that." },
      { wrong: "What she did was to called him.", right: "What she did was (to) call him.", why: "Tras 'what... did was' va el verbo base (o to + base)." },
    ],
    exercises: [
      mcq("cs1", "___ I don't understand is why he left.", ["That", "What", "It", "Which"], 1, "Wh-cleft: What + cláusula + is..."),
      mcq("cs2", "It was the manager ___ made the final decision.", ["what", "who", "which", "whom it"], 1, "It-cleft con persona → who/that."),
      gap("cs3", "___ I want is a quiet weekend. (Todo lo que)", ["All", "All that"], "All-cleft."),
      order("cs4", "What really matters is how you treat people", "Wh-cleft para enfatizar."),
      tf("cs5", "'It is the details that make the difference.' es una oración hendida correcta.", true, "It + is + elemento + that + resto."),
    ],
    quiz: [
      mcq("csq1", "Elige la versión que enfatiza 'the price':", ["The price was what shocked me.", "What shocked me was the price.", "Both are correct", "Neither is correct"], 2, "Ambas estructuras pseudo-hendidas son correctas."),
      mcq("csq2", "What we should do ___ talk to the client directly.", ["is", "it is", "are", "that is"], 0, "What... do + is + (to) verbo."),
      tf("csq3", "'It was in Rome where I met her' es la forma preferida en inglés estándar.", false, "La forma estándar es 'It was in Rome that I met her'."),
      gap("csq4", "The reason ___ I called is that I need your help.", ["why", "that"], "The reason why/that... is that..."),
    ],
  },
  {
    id: "subjunctive-formal", level: "C2", title: "Subjunctive & formal structures",
    summary: "I suggest that he be..., It's essential that..., Were it not for..., It's high time...",
    explanation:
      "El subjuntivo en inglés es poco visible pero importante en registro formal. Tras verbos y expresiones de sugerencia, exigencia o importancia (suggest, recommend, insist, demand, it is essential/vital that) se usa el verbo en forma base para todas las personas: The board recommended that she be promoted. Estructuras relacionadas: 'It's (high) time + pasado' (It's time we left), 'would rather + pasado' (I'd rather you didn't smoke), y la condicional invertida: Were it not for..., Had I known..., Should you need...",
    structure: [
      "suggest/insist/recommend + that + sujeto + verbo base",
      "It is essential/vital/crucial that + sujeto + verbo base",
      "Had + sujeto + participio, ... (= If + had)",
      "Should + sujeto + verbo, ... (= If + sujeto + should)",
    ],
    examples: [
      { en: "The doctor insisted that he stop smoking immediately.", es: "El médico insistió en que dejara de fumar inmediatamente." },
      { en: "It is vital that every employee be informed.", es: "Es vital que todos los empleados sean informados." },
      { en: "Had I known, I would have acted differently.", es: "De haberlo sabido, habría actuado diferente." },
      { en: "Should you have any questions, do not hesitate to contact us.", es: "Si tuviera alguna pregunta, no dude en contactarnos." },
    ],
    commonErrors: [
      { wrong: "I suggest that he goes.", right: "I suggest that he go. (formal)", why: "En registro formal se usa el verbo base (subjuntivo). 'goes' es aceptable en inglés británico informal." },
      { wrong: "It's high time we leave.", right: "It's high time we left.", why: "'It's time' + pasado con significado presente." },
      { wrong: "If had I known...", right: "Had I known...", why: "En la inversión se elimina 'if'." },
    ],
    exercises: [
      mcq("sf1", "The committee demanded that the report ___ rewritten.", ["is", "be", "was", "will be"], 1, "Subjuntivo: verbo base 'be'."),
      mcq("sf2", "___ you require further information, please contact us.", ["If", "Should", "Would", "Had"], 1, "Should + sujeto = If + sujeto + should."),
      gap("sf3", "It's high time you ___ (start) taking this seriously.", ["started"], "It's time + pasado."),
      mcq("sf4", "___ it not for your support, the project would fail.", ["Was", "Were", "Had", "Should"], 1, "Were it not for... = If it were not for... (condición presente irreal, formal)."),
      order("sf5", "I would rather you did not tell anyone", "Would rather + sujeto + pasado."),
    ],
    quiz: [
      mcq("sfq1", "It is essential that she ___ on time.", ["arrives", "arrive", "arrived", "will arrive"], 1, "It is essential that + verbo base."),
      mcq("sfq2", "___ I known about the problem, I would have helped.", ["If", "Had", "Did", "Were"], 1, "Inversión: Had + sujeto + participio."),
      tf("sfq3", "'I'd rather you don't call me after 10.' es la forma más correcta.", false, "Would rather + otro sujeto + pasado: I'd rather you didn't call."),
      gap("sfq4", "They recommended that he ___ (take) a break.", ["take"], "Subjuntivo: verbo base."),
    ],
  },
];

export const grammarById = new Map(GRAMMAR.map((g) => [g.id, g]));
