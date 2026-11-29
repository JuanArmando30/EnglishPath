import type { ListeningItem } from "./types.js";
import { dictation, gap, mcq, tf } from "./helpers.js";

/**
 * Actividades de comprensión auditiva. El audio se reproduce con síntesis de voz del navegador
 * usando el acento indicado (en-US, en-GB, en-AU, en-IN) y voces alternas por hablante.
 * Si se dispone de grabaciones reales de hablantes nativos, añada `audioUrl` y se usará en su lugar.
 */
export const LISTENINGS: ListeningItem[] = [
  {
    id: "l-a1-cafe", level: "A1", title: "Ordering at a Café", accent: "en-US", context: "everyday",
    lines: [
      { speaker: "A", text: "Hi! What can I get you?" },
      { speaker: "B", text: "Hello. Can I have a large coffee, please?" },
      { speaker: "A", text: "Sure. With milk?" },
      { speaker: "B", text: "No milk, thanks. And a chocolate muffin." },
      { speaker: "A", text: "OK. That's five dollars and fifty cents." },
      { speaker: "B", text: "Here you are. Thank you!" },
    ],
    questions: [
      mcq("q1", "What size coffee does the customer want?", ["Small", "Medium", "Large", "Extra large"], 2, "'Can I have a large coffee, please?'", { focus: "detail" }),
      tf("q2", "The customer wants milk in the coffee.", false, "'No milk, thanks.'", { focus: "detail" }),
      mcq("q3", "How much does it cost?", ["$5.15", "$5.50", "$15.50", "$50.50"], 1, "'five dollars and fifty cents' = $5.50.", { focus: "detail" }),
      gap("q4", "Can I ___ a large coffee, please?", ["have"], "'Can I have...?' es la forma típica de pedir algo.", { focus: "vocabulary" }),
      dictation("q5", "And a chocolate muffin.", "Escribe cada palabra; fíjate en 'chocolate' y 'muffin'.", { focus: "detail" }),
    ],
  },
  {
    id: "l-a1-introductions", level: "A1", title: "Meeting a Classmate", accent: "en-GB", context: "everyday",
    lines: [
      { speaker: "A", text: "Hi, I'm Oliver. Are you new here?" },
      { speaker: "B", text: "Yes, I am. My name is Yuki. I'm from Japan." },
      { speaker: "A", text: "Nice to meet you, Yuki. How old are you?" },
      { speaker: "B", text: "I'm nineteen. And you?" },
      { speaker: "A", text: "I'm twenty. I live near the school. Where do you live?" },
      { speaker: "B", text: "I live with a host family in Camden." },
    ],
    questions: [
      mcq("q1", "Where is Yuki from?", ["China", "Japan", "Korea", "England"], 1, "'I'm from Japan.'", { focus: "detail" }),
      mcq("q2", "How old is Oliver?", ["19", "20", "21", "18"], 1, "'I'm twenty.'", { focus: "detail" }),
      tf("q3", "Yuki lives alone.", false, "Vive con una familia anfitriona (host family).", { focus: "detail" }),
      mcq("q4", "What is the situation?", ["A job interview", "Two students meeting for the first time", "A family dinner", "A phone call"], 1, "'Are you new here?' — compañeros de clase.", { focus: "main_idea" }),
      dictation("q5", "Nice to meet you, Yuki.", "Expresión fija al conocer a alguien.", { focus: "detail" }),
    ],
  },
  {
    id: "l-a2-train-station", level: "A2", title: "At the Train Station", accent: "en-GB", context: "everyday",
    lines: [
      { speaker: "A", text: "Good afternoon. I'd like a return ticket to Oxford, please." },
      { speaker: "B", text: "Certainly. Are you coming back today?" },
      { speaker: "A", text: "No, on Sunday evening." },
      { speaker: "B", text: "That's twenty-eight pounds forty. The next train leaves at three fifteen from platform four." },
      { speaker: "A", text: "Platform four. Is it a direct train?" },
      { speaker: "B", text: "No, you need to change at Reading. The journey takes about an hour and a quarter." },
    ],
    questions: [
      mcq("q1", "What kind of ticket does the passenger buy?", ["Single", "Return", "Season", "First class"], 1, "'a return ticket' = ida y vuelta.", { focus: "detail" }),
      mcq("q2", "When is the passenger coming back?", ["Today", "Saturday morning", "Sunday evening", "Monday"], 2, "'on Sunday evening'.", { focus: "detail" }),
      gap("q3", "The next train leaves at three fifteen from platform ___.", ["four", "4"], "'platform four'.", { focus: "detail" }),
      tf("q4", "The train goes directly to Oxford.", false, "Hay que cambiar en Reading.", { focus: "detail" }),
      mcq("q5", "How long is the journey?", ["15 minutes", "45 minutes", "1 hour 15 minutes", "2 hours"], 2, "'an hour and a quarter'.", { focus: "inference" }),
      dictation("q6", "I'd like a return ticket to Oxford, please.", "Fíjate en la contracción I'd (I would).", { focus: "detail" }),
    ],
  },
  {
    id: "l-a2-weekend-plans", level: "A2", title: "Weekend Plans", accent: "en-AU", context: "everyday",
    lines: [
      { speaker: "A", text: "Hey Mia, what are you doing this weekend?" },
      { speaker: "B", text: "On Saturday I'm going to the beach with my cousins. We're leaving at eight." },
      { speaker: "A", text: "Sounds great! What about Sunday?" },
      { speaker: "B", text: "I'm going to stay home and study. I have an exam on Monday. What about you?" },
      { speaker: "A", text: "I'm working on Saturday, but on Sunday I'm having a barbecue. Come if you finish early!" },
      { speaker: "B", text: "Thanks, I will if I can." },
    ],
    questions: [
      mcq("q1", "Who is Mia going to the beach with?", ["Her friends", "Her cousins", "Her parents", "Alone"], 1, "'with my cousins'.", { focus: "detail" }),
      mcq("q2", "Why is Mia staying home on Sunday?", ["She is sick", "She has an exam on Monday", "It's raining", "She is working"], 1, "'I have an exam on Monday.'", { focus: "detail" }),
      tf("q3", "The other person is working on Sunday.", false, "Trabaja el sábado; el domingo hace una barbacoa.", { focus: "detail" }),
      gap("q4", "We're ___ at eight.", ["leaving"], "Presente continuo para un plan.", { focus: "grammar", topic: "present-continuous" }),
      mcq("q5", "Will Mia probably go to the barbecue?", ["Definitely yes", "Only if she finishes studying early", "Definitely not", "She didn't answer"], 1, "'I will if I can' — depende de terminar temprano.", { focus: "inference" }),
    ],
  },
  {
    id: "l-b1-job-call", level: "B1", title: "A Phone Call about a Job", accent: "en-US", context: "professional",
    lines: [
      { speaker: "A", text: "Hello, this is Rachel from BrightPath Marketing. Is this Daniel Ortiz?" },
      { speaker: "B", text: "Yes, speaking." },
      { speaker: "A", text: "Hi Daniel. I'm calling about your application for the social media assistant position. We were really impressed with your portfolio." },
      { speaker: "B", text: "Oh, thank you! I'm glad to hear that." },
      { speaker: "A", text: "We'd like to invite you for an interview. Would Thursday at ten thirty work for you?" },
      { speaker: "B", text: "Unfortunately I have a class on Thursday morning. Would the afternoon be possible?" },
      { speaker: "A", text: "Let me check... Yes, we could do two o'clock. Please bring a copy of your ID and examples of campaigns you've worked on." },
      { speaker: "B", text: "Perfect. Two o'clock on Thursday. Thank you so much." },
    ],
    questions: [
      mcq("q1", "Why is Rachel calling?", ["To offer Daniel the job directly", "To invite Daniel to an interview", "To cancel an interview", "To sell a product"], 1, "'We'd like to invite you for an interview.'", { focus: "main_idea" }),
      mcq("q2", "What position did Daniel apply for?", ["Marketing manager", "Social media assistant", "Graphic designer", "Receptionist"], 1, "'social media assistant position'.", { focus: "detail" }),
      mcq("q3", "When is the interview finally?", ["Thursday 10:30", "Thursday 2:00", "Friday 2:00", "Thursday 12:00"], 1, "Cambian a las dos de la tarde.", { focus: "detail" }),
      mcq("q4", "What should Daniel bring?", ["His CV and a photo", "ID and examples of campaigns", "References from teachers", "Nothing"], 1, "'a copy of your ID and examples of campaigns'.", { focus: "detail" }),
      gap("q5", "We were really ___ with your portfolio.", ["impressed"], "'Impressed with' = impresionado con.", { focus: "vocabulary" }),
      dictation("q6", "Would the afternoon be possible?", "Pregunta cortés con 'would'.", { focus: "detail" }),
    ],
  },
  {
    id: "l-b1-recycling", level: "B1", title: "Radio: Recycling in Our City", accent: "en-IN", context: "everyday",
    lines: [
      { speaker: "A", text: "Good morning and welcome to City Talk. Today we're discussing the new recycling rules that start next month." },
      { speaker: "A", text: "From the first of March, every household will receive three bins: a blue one for paper and cardboard, a green one for glass, and a brown one for food waste." },
      { speaker: "A", text: "Plastic bottles should be taken to collection points in supermarkets, where you'll receive a small refund for each bottle." },
      { speaker: "A", text: "The council says that if residents follow the rules, the city could reduce its landfill waste by forty percent in two years." },
      { speaker: "A", text: "Residents who need more information can visit the council website or call the free helpline." },
    ],
    questions: [
      mcq("q1", "What is the main topic?", ["A new supermarket", "New recycling rules", "A radio competition", "The council elections"], 1, "'the new recycling rules'.", { focus: "main_idea" }),
      mcq("q2", "Which bin is for glass?", ["Blue", "Green", "Brown", "Yellow"], 1, "'a green one for glass'.", { focus: "detail" }),
      tf("q3", "Plastic bottles go in the brown bin.", false, "Se llevan a puntos de recolección en supermercados.", { focus: "detail" }),
      mcq("q4", "What do people get for returning bottles?", ["A discount card", "A small refund", "Nothing", "A free bin"], 1, "'a small refund for each bottle'.", { focus: "detail" }),
      gap("q5", "The city could reduce its landfill waste by ___ percent.", ["forty", "40"], "'by forty percent'.", { focus: "detail" }),
      mcq("q6", "'If residents follow the rules, the city could reduce…' expresses…", ["a past regret", "a possible future result", "a general truth", "an order"], 1, "Condición real con resultado futuro posible.", { focus: "grammar", topic: "conditionals-zero-first" }),
    ],
  },
  {
    id: "l-b2-meeting", level: "B2", title: "Team Meeting: Project Delay", accent: "en-GB", context: "professional",
    lines: [
      { speaker: "A", text: "Right, let's get started. As you all know, the app launch has been pushed back. Priya, could you give us an update?" },
      { speaker: "B", text: "Sure. The main issue is the payment integration. The provider changed their API last month, and we only found out when testing had already begun." },
      { speaker: "A", text: "How much extra time are we looking at?" },
      { speaker: "B", text: "Realistically, three weeks. If we had been notified earlier, we'd have avoided most of this." },
      { speaker: "A", text: "OK. I'd rather we didn't announce a new date until we're confident. Can marketing carry on with the campaign materials in the meantime?" },
      { speaker: "B", text: "I think so, as long as they don't mention specific features of the payment system." },
      { speaker: "A", text: "Good. Let's reconvene on Friday and review progress then." },
    ],
    questions: [
      mcq("q1", "What caused the delay?", ["Marketing problems", "A change in the payment provider's API", "A staff shortage", "Bad weather"], 1, "'The provider changed their API last month'.", { focus: "main_idea" }),
      mcq("q2", "How long is the expected delay?", ["One week", "Two weeks", "Three weeks", "A month"], 2, "'Realistically, three weeks.'", { focus: "detail" }),
      tf("q3", "The manager wants to announce a new date immediately.", false, "'I'd rather we didn't announce a new date until we're confident.'", { focus: "inference" }),
      mcq("q4", "'Pushed back' means…", ["cancelled", "delayed", "improved", "moved earlier"], 1, "Push back = posponer.", { focus: "vocabulary" }),
      mcq("q5", "'If we had been notified earlier, we'd have avoided most of this' is…", ["second conditional", "third conditional", "first conditional", "zero conditional"], 1, "If + had been + participio, would have + participio.", { focus: "grammar", topic: "conditionals-second-third" }),
      gap("q6", "Let's ___ on Friday and review progress then.", ["reconvene"], "Reconvene = volver a reunirse.", { focus: "vocabulary" }),
    ],
  },
  {
    id: "l-b2-podcast-habits", level: "B2", title: "Podcast: Building Better Habits", accent: "en-US", context: "everyday",
    lines: [
      { speaker: "A", text: "Welcome back to Mind Matters. My guest today has spent ten years researching how habits are formed. Thanks for joining us." },
      { speaker: "B", text: "My pleasure. One thing people often get wrong is relying on motivation. Motivation is unreliable; it comes and goes." },
      { speaker: "A", text: "So what should we rely on instead?" },
      { speaker: "B", text: "Environment and routine. If you want to read more, put a book on your pillow. If you want to eat less sugar, don't keep biscuits in the house. Make the good behaviour easy and the bad behaviour hard." },
      { speaker: "A", text: "And how long does it take for a habit to stick? I've heard twenty-one days." },
      { speaker: "B", text: "That figure is a myth, actually. Studies suggest it varies enormously — anywhere from a few weeks to several months, depending on the person and the behaviour." },
    ],
    questions: [
      mcq("q1", "According to the guest, what is a common mistake?", ["Relying on motivation", "Reading too much", "Sleeping too little", "Changing routines"], 0, "'One thing people often get wrong is relying on motivation.'", { focus: "main_idea" }),
      mcq("q2", "Why does the guest suggest putting a book on your pillow?", ["To sleep better", "To make reading easier to start", "To decorate the room", "To remember to buy books"], 1, "Diseñar el entorno para facilitar la buena conducta.", { focus: "inference" }),
      tf("q3", "The guest confirms that habits take 21 days to form.", false, "Dice que es un mito.", { focus: "detail" }),
      mcq("q4", "'For a habit to stick' means…", ["to become permanent", "to be difficult", "to be forgotten", "to be expensive"], 0, "Stick = quedarse, consolidarse.", { focus: "vocabulary" }),
      dictation("q5", "Make the good behaviour easy and the bad behaviour hard.", "Atención a la estructura paralela.", { focus: "detail" }),
    ],
  },
  {
    id: "l-c1-lecture-cities", level: "C1", title: "Lecture: The Future of Cities", accent: "en-GB", context: "academic",
    lines: [
      { speaker: "A", text: "Good morning. Today I'd like to challenge an assumption that underlies much urban planning: namely, that growth is inherently desirable." },
      { speaker: "A", text: "For most of the twentieth century, cities were judged by how quickly they expanded. Yet rapid expansion frequently brought about congestion, pollution and spiralling housing costs." },
      { speaker: "A", text: "A number of cities have now adopted what's been termed the fifteen-minute model, whereby residents can reach most daily necessities — work, schools, shops, healthcare — within a fifteen-minute walk or cycle." },
      { speaker: "A", text: "Critics argue that the model is unrealistic for sprawling, car-dependent cities, and that it risks pushing up property prices in well-served neighbourhoods." },
      { speaker: "A", text: "These are legitimate concerns. Nonetheless, the underlying principle — that proximity, rather than speed, should be the measure of a well-functioning city — strikes me as difficult to dispute." },
    ],
    questions: [
      mcq("q1", "What assumption does the lecturer challenge?", ["That cities should be smaller", "That growth is always good", "That cars are necessary", "That planning is useless"], 1, "'that growth is inherently desirable'.", { focus: "main_idea" }),
      mcq("q2", "What is the 'fifteen-minute model'?", ["Public transport every 15 minutes", "Daily needs reachable within 15 minutes on foot or by bike", "A 15-minute work break", "Building homes in 15 days"], 1, "Definición explícita.", { focus: "detail" }),
      mcq("q3", "Which criticism is mentioned?", ["It is too expensive to build", "It may raise property prices in well-served areas", "It increases pollution", "It ignores schools"], 1, "'risks pushing up property prices'.", { focus: "detail" }),
      mcq("q4", "What is the lecturer's final position?", ["Rejects the model completely", "Acknowledges concerns but supports the principle of proximity", "Has no opinion", "Prefers rapid growth"], 1, "'strikes me as difficult to dispute'.", { focus: "inference" }),
      gap("q5", "Rapid expansion frequently brought ___ congestion, pollution and spiralling housing costs.", ["about"], "Bring about = causar.", { focus: "vocabulary" }),
    ],
  },
  {
    id: "l-c1-negotiation", level: "C1", title: "Negotiating a Supplier Contract", accent: "en-AU", context: "professional",
    lines: [
      { speaker: "A", text: "We've looked at your proposal, and while the quality is excellent, the unit price is somewhat higher than we'd budgeted for." },
      { speaker: "B", text: "I understand. Bear in mind, though, that the price includes on-site training and a two-year maintenance package." },
      { speaker: "A", text: "That's a fair point. Would there be any flexibility if we committed to a three-year contract rather than one?" },
      { speaker: "B", text: "Potentially, yes. With a three-year commitment, we could bring the unit price down by around eight percent." },
      { speaker: "A", text: "Eight percent is a step in the right direction, but we'd need closer to twelve to get this signed off internally." },
      { speaker: "B", text: "Let me take that back to my team. I can't promise twelve, but I'm confident we can meet you somewhere in the middle." },
    ],
    questions: [
      mcq("q1", "What is the buyer's main concern?", ["Quality", "The unit price", "Delivery time", "Training"], 1, "'the unit price is somewhat higher than we'd budgeted for'.", { focus: "main_idea" }),
      mcq("q2", "What does the supplier offer in exchange for a longer contract?", ["Free delivery", "About 8% lower unit price", "Extra training", "A 12% discount"], 1, "'bring the unit price down by around eight percent'.", { focus: "detail" }),
      tf("q3", "The supplier agrees to a 12% reduction.", false, "'I can't promise twelve'.", { focus: "detail" }),
      mcq("q4", "'Meet you somewhere in the middle' means…", ["arrange a meeting", "reach a compromise", "cancel the deal", "meet at the office"], 1, "Expresión de negociación: llegar a un punto medio.", { focus: "vocabulary" }),
      mcq("q5", "What is the most likely next step?", ["The contract is signed today", "The supplier consults their team about a better price", "The buyer chooses another supplier", "The training starts"], 1, "'Let me take that back to my team.'", { focus: "inference" }),
    ],
  },
  {
    id: "l-c2-debate-ai-art", level: "C2", title: "Debate: Can Machines Make Art?", accent: "en-US", context: "academic",
    lines: [
      { speaker: "A", text: "My contention is straightforward: art presupposes intention. A system that generates images by statistically recombining existing works has no intention whatsoever, and therefore what it produces, however striking, isn't art." },
      { speaker: "B", text: "With respect, that argument proves too much. We happily call a sunset beautiful without attributing intention to the atmosphere. And plenty of celebrated works arose from chance procedures deliberately designed to minimise the artist's control." },
      { speaker: "A", text: "But in those cases a human chose to set the procedure in motion and chose to present the result as art. The intention is simply relocated, not eliminated." },
      { speaker: "B", text: "Precisely — and the same applies to someone who writes a prompt, curates hundreds of outputs and selects one. Far from dissolving authorship, these tools arguably redistribute it." },
      { speaker: "A", text: "Then the art lies in the selection, not in the machine — which, incidentally, is rather closer to my position than you seem to think." },
    ],
    questions: [
      mcq("q1", "What is Speaker A's initial argument?", ["Machines are better artists", "Art requires intention, which machines lack", "Sunsets are art", "Prompts are art"], 1, "'art presupposes intention'.", { focus: "main_idea" }),
      mcq("q2", "Why does Speaker B mention a sunset?", ["To show we can value beauty without intention", "To describe a painting", "To change the subject", "To agree with A"], 0, "Contraejemplo a la tesis de A.", { focus: "inference" }),
      mcq("q3", "'That argument proves too much' means it…", ["is too long", "leads to conclusions that are clearly too broad", "is completely correct", "has too much evidence"], 1, "Expresión lógica: un argumento que, de ser cierto, excluiría casos aceptados.", { focus: "vocabulary" }),
      tf("q4", "By the end, Speaker A suggests their positions are closer than they seemed.", true, "'closer to my position than you seem to think'.", { focus: "inference" }),
      mcq("q5", "According to Speaker B, AI tools…", ["eliminate authorship", "redistribute authorship", "create intention", "are not used by artists"], 1, "'these tools arguably redistribute it'.", { focus: "detail" }),
    ],
  },
  {
    id: "l-c2-history-lecture", level: "C2", title: "Seminar: Rethinking the Printing Press", accent: "en-GB", context: "academic",
    lines: [
      { speaker: "A", text: "It has become something of a commonplace to compare the internet to the printing press, usually to suggest that we are living through a comparable revolution." },
      { speaker: "A", text: "What tends to be glossed over is how disruptive, even destabilising, the early decades of print actually were. Pamphlets spread misinformation with remarkable speed, and religious and political conflicts were arguably exacerbated rather than resolved." },
      { speaker: "A", text: "Institutions capable of filtering and verifying information — scholarly journals, editorial standards, libraries with catalogues — took the better part of two centuries to mature." },
      { speaker: "A", text: "If the analogy holds, then, the lesson is not that technological progress is inevitably benign, but that its benefits depend upon slow, deliberate institution-building." },
    ],
    questions: [
      mcq("q1", "What common comparison does the speaker discuss?", ["Radio and television", "The internet and the printing press", "Books and libraries", "Science and religion"], 1, "Primera línea.", { focus: "main_idea" }),
      mcq("q2", "What aspect of early print is often 'glossed over'?", ["Its cost", "Its disruptive effects", "Its beauty", "Its slowness"], 1, "'how disruptive, even destabilising... were'.", { focus: "detail" }),
      mcq("q3", "'Exacerbated' means…", ["made worse", "solved", "ignored", "explained"], 0, "Exacerbate = agravar.", { focus: "vocabulary" }),
      tf("q4", "The speaker claims technological progress is always positive.", false, "Dice lo contrario: depende de construir instituciones.", { focus: "inference" }),
      dictation("q5", "Its benefits depend upon slow, deliberate institution-building.", "Atención a 'deliberate' e 'institution-building'.", { focus: "detail" }),
    ],
  },
];

export const listeningById = new Map(LISTENINGS.map((l) => [l.id, l]));
