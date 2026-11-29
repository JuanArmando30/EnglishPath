import type { ReadingText } from "./types.js";
import { mcq, open, tf } from "./helpers.js";

export const READINGS: ReadingText[] = [
  {
    id: "r-a1-new-neighbour", level: "A1", title: "My New Neighbour", genre: "story", topic: "Everyday life",
    text: `Hello! My name is Lucas. I am 24 years old and I am from Brazil. I live in a small flat in London. My flat is next to a park.

I have a new neighbour. Her name is Emma. She is a nurse and she works at the hospital near our street. She gets up very early, at five o'clock! Emma has a cat. The cat is black and white, and its name is Pepper.

On Saturdays, Emma and I drink coffee in the park. She speaks English and a little Portuguese. I am happy because I have a new friend.`,
    questions: [
      mcq("q1", "Where is Lucas from?", ["England", "Brazil", "Portugal", "Spain"], 1, "El texto dice: 'I am from Brazil.'", { focus: "detail" }),
      tf("q2", "Emma is a teacher.", false, "Emma es enfermera: 'She is a nurse'.", { focus: "detail" }),
      mcq("q3", "What time does Emma get up?", ["At 7:00", "At 5:00", "At 9:00", "At 6:00"], 1, "'She gets up very early, at five o'clock.'", { focus: "detail" }),
      mcq("q4", "In the text, 'flat' means…", ["a type of car", "an apartment", "a park", "a hospital"], 1, "'Flat' (inglés británico) = apartamento. Se deduce porque Lucas vive allí.", { focus: "vocabulary" }),
      mcq("q5", "What is the main idea of the text?", ["Lucas has a new friend, his neighbour", "Emma's cat is lost", "Lucas wants to move to Brazil", "Hospitals in London"], 0, "Todo el texto habla de la nueva vecina que se vuelve amiga.", { focus: "main_idea" }),
      mcq("q6", "In 'She gets up very early', the verb is in…", ["Present Simple", "Past Simple", "Present Continuous", "Future"], 0, "'Gets' = presente simple con -s (rutina, sujeto 'she').", { focus: "grammar", topic: "present-simple" }),
    ],
  },
  {
    id: "r-a1-supermarket", level: "A1", title: "At the Supermarket", genre: "dialogue", topic: "Shopping",
    text: `Assistant: Good morning! Can I help you?
Sofia: Yes, please. Where is the milk?
Assistant: It's next to the bread, in aisle three.
Sofia: Thank you. And how much are the apples?
Assistant: They are two pounds a kilo. They are very fresh today.
Sofia: Great. I'd like one kilo, please. Are the bananas cheap?
Assistant: Yes, they are only one pound.
Sofia: Perfect. That's all, thanks.
Assistant: That's three pounds, please. Have a nice day!`,
    questions: [
      mcq("q1", "Where is the milk?", ["Next to the bananas", "Next to the bread", "In aisle one", "Near the door"], 1, "'It's next to the bread, in aisle three.'", { focus: "detail" }),
      mcq("q2", "How much does Sofia pay in total?", ["Two pounds", "One pound", "Three pounds", "Four pounds"], 2, "Manzanas 2 + plátanos 1 = 3 libras.", { focus: "inference" }),
      tf("q3", "The apples are fresh.", true, "'They are very fresh today.'", { focus: "detail" }),
      mcq("q4", "'Cheap' means…", ["expensive", "not expensive", "big", "fresh"], 1, "Cheap = barato. Se contrasta con el precio bajo (only one pound).", { focus: "vocabulary" }),
      mcq("q5", "Where does this conversation happen?", ["In a restaurant", "In a supermarket", "In a bank", "At home"], 1, "El título y el contexto (aisle, milk, prices).", { focus: "context" }),
      mcq("q6", "In 'They are two pounds', 'they' refers to…", ["the bananas", "the apples", "the people", "the bread"], 1, "Responde a 'how much are the apples?'", { focus: "grammar", topic: "personal-pronouns" }),
    ],
  },
  {
    id: "r-a2-weekend-trip", level: "A2", title: "A Weekend in the Mountains", genre: "story", topic: "Travel",
    text: `Last weekend, my sister and I went to the mountains. We left home early on Saturday morning and took the train. The journey was long, about four hours, but the views were beautiful.

When we arrived, it was cold and cloudy. We checked into a small hotel and had hot chocolate. In the afternoon we walked to a lake. Unfortunately, it started to rain, so we went back to the hotel.

On Sunday the weather was much better. We climbed a hill and took a lot of photos. My sister forgot her camera at a café, but the owner kept it for her. We were very lucky! We came home tired but happy. Next month we are going to visit the beach.`,
    questions: [
      mcq("q1", "How did they travel to the mountains?", ["By car", "By bus", "By train", "By plane"], 2, "'We... took the train.'", { focus: "detail" }),
      tf("q2", "The weather was good on Saturday afternoon.", false, "'It started to rain, so we went back to the hotel.'", { focus: "detail" }),
      mcq("q3", "Why were they 'lucky'?", ["They won a prize", "The café owner kept the camera", "The hotel was free", "It didn't rain"], 1, "La cámara olvidada fue guardada por el dueño del café.", { focus: "inference" }),
      mcq("q4", "'Journey' is closest in meaning to…", ["trip", "hotel", "photo", "weekend"], 0, "Journey = trayecto/viaje.", { focus: "vocabulary" }),
      mcq("q5", "Which verb is irregular in the past?", ["walked", "climbed", "took", "started"], 2, "Take → took (irregular). Los demás terminan en -ed.", { focus: "grammar", topic: "past-simple" }),
      open("q6", "What are their plans for next month? Answer in English.", "They are going to visit the beach.", "El final del texto: 'Next month we are going to visit the beach' (be going to = intención).", { focus: "detail", topic: "future-forms" }),
    ],
  },
  {
    id: "r-a2-email-friend", level: "A2", title: "An Email from Carla", genre: "email", topic: "Education",
    text: `Hi Daniel,

How are you? I'm writing from Dublin! I started my English course two weeks ago. Classes are from Monday to Friday, from 9 to 1. My teacher, Mr O'Brien, is very funny and he explains grammar really well.

I'm living with a host family. They are very kind, but the food is different from home. Every morning they have a big breakfast with eggs and toast. I usually just have coffee!

In the afternoons I study in the library or walk around the city. It rains a lot here, so I always carry an umbrella. At the moment I'm sitting in a café near the river.

Write soon!
Carla`,
    questions: [
      mcq("q1", "Why is Carla in Dublin?", ["For work", "For an English course", "On holiday", "To visit family"], 1, "'I started my English course two weeks ago.'", { focus: "main_idea" }),
      tf("q2", "Carla has classes in the afternoon.", false, "Las clases son de 9 a 1; por la tarde estudia en la biblioteca.", { focus: "detail" }),
      mcq("q3", "What does Carla usually have for breakfast?", ["Eggs and toast", "Just coffee", "Nothing", "Tea and cake"], 1, "'I usually just have coffee!'", { focus: "detail" }),
      mcq("q4", "Why does she always carry an umbrella?", ["It's sunny", "It rains a lot", "It's a gift", "She walks to class"], 1, "'It rains a lot here, so I always carry an umbrella.'", { focus: "inference" }),
      mcq("q5", "'At the moment I'm sitting in a café' — this sentence uses…", ["Present Simple", "Present Continuous", "Past Simple", "Present Perfect"], 1, "am + -ing para algo que ocurre ahora.", { focus: "grammar", topic: "present-continuous" }),
      mcq("q6", "A 'host family' is…", ["a family that receives a student in their home", "a hotel", "the teacher's family", "Carla's family"], 0, "Por contexto: vive con ellos y comparte la comida.", { focus: "vocabulary" }),
    ],
  },
  {
    id: "r-b1-remote-work", level: "B1", title: "Working from Home: Dream or Nightmare?", genre: "article", topic: "Work & technology",
    text: `Since 2020, millions of people around the world have started working from home. For many, it seemed like a dream: no traffic, no expensive lunches and more time with family. But is remote work really as perfect as it sounds?

Research shows that many remote workers are more productive. They can organise their day, take breaks when they need them and avoid the distractions of a busy office. Companies also save money on rent and electricity.

However, there are disadvantages. Some employees feel lonely because they miss chatting with colleagues. Others find it difficult to separate their work and personal life — when your office is in your bedroom, it is hard to "switch off". Communication can also become slower, since a quick question that took ten seconds in the office may now require an email or a video call.

Experts suggest a hybrid model: working from home two or three days a week, and going to the office for meetings and teamwork. This way, workers can enjoy flexibility without losing human contact.`,
    questions: [
      mcq("q1", "What is the main purpose of the article?", ["To sell office furniture", "To discuss advantages and disadvantages of remote work", "To explain how to make video calls", "To criticise companies"], 1, "Presenta ventajas, desventajas y una propuesta equilibrada.", { focus: "main_idea" }),
      tf("q2", "According to the article, all remote workers are less productive.", false, "Dice que muchos son MÁS productivos.", { focus: "detail" }),
      mcq("q3", "Why do some employees feel lonely?", ["They have too many meetings", "They miss chatting with colleagues", "Their internet is slow", "They work at night"], 1, "'They miss chatting with colleagues.'", { focus: "detail" }),
      mcq("q4", "In this context, 'switch off' means…", ["turn off a machine", "stop thinking about work and relax", "change jobs", "go to sleep"], 1, "Uso figurado: desconectarse mentalmente del trabajo.", { focus: "vocabulary" }),
      mcq("q5", "What can we infer about the experts' opinion?", ["Offices should disappear", "A balance between home and office is best", "Remote work should be banned", "Everyone should work in the office"], 1, "Recomiendan un modelo híbrido.", { focus: "inference" }),
      mcq("q6", "'Millions of people have started working from home' uses…", ["Past Simple", "Present Perfect", "Past Perfect", "Present Continuous"], 1, "have + participio, con 'since 2020' (situación que continúa).", { focus: "grammar", topic: "present-perfect" }),
      open("q7", "Do you prefer working/studying from home or in an office/classroom? Give one reason (1–2 sentences).", "I prefer a hybrid model because I can focus at home but I also need contact with people.", "Respuesta abierta: se valora una opinión clara con una razón, usando estructuras como 'I prefer... because...'.", { focus: "context" }),
    ],
  },
  {
    id: "r-b1-football-news", level: "B1", title: "Local Team Wins Against All Odds", genre: "news", topic: "Sports",
    text: `RIVERTON — The Riverton Rovers, a small amateur football team, shocked the country on Saturday when they beat the national champions 2–1 in the first round of the National Cup.

Nobody expected the Rovers to win. Most of their players have full-time jobs: the goalkeeper is a bus driver, and the captain, Mia Torres, teaches maths at a local school. The team trains only twice a week, in the evenings.

The champions scored first, after just ten minutes. But the Rovers didn't give up. Torres equalised before half-time with a powerful shot, and in the 89th minute a 17-year-old substitute, Leo Grant, scored the winning goal.

"We were playing for our town," said Torres after the match. "If we keep working hard, we can surprise more teams." The Rovers will play their next match in two weeks. Tickets sold out in less than an hour.`,
    questions: [
      mcq("q1", "Why was the result surprising?", ["The match was cancelled", "A small amateur team beat the champions", "The champions scored 5 goals", "The stadium was empty"], 1, "'Nobody expected the Rovers to win.'", { focus: "main_idea" }),
      mcq("q2", "What is Mia Torres's job?", ["Bus driver", "Maths teacher", "Professional footballer", "Journalist"], 1, "'teaches maths at a local school'.", { focus: "detail" }),
      tf("q3", "The Rovers scored the first goal.", false, "Los campeones marcaron primero, a los diez minutos.", { focus: "detail" }),
      mcq("q4", "'Equalised' means…", ["scored to make the score level", "lost the match", "left the field", "received a card"], 0, "Por contexto: después del gol de los campeones, el marcador queda 1–1.", { focus: "vocabulary" }),
      mcq("q5", "What can we infer from 'Tickets sold out in less than an hour'?", ["People are very excited about the team", "Tickets were very cheap", "The stadium is closed", "Nobody wants to watch"], 0, "La demanda muestra entusiasmo del público.", { focus: "inference" }),
      mcq("q6", "'If we keep working hard, we can surprise more teams' is an example of…", ["Zero conditional", "First conditional (real possibility)", "Third conditional", "Reported speech"], 1, "If + presente, consecuencia futura posible (can/will).", { focus: "grammar", topic: "conditionals-zero-first" }),
    ],
  },
  {
    id: "r-b2-ai-education", level: "B2", title: "Will Artificial Intelligence Replace Teachers?", genre: "article", topic: "Education & technology",
    text: `Few technologies have been adopted as quickly as AI-powered learning tools. Students now use chatbots to explain difficult concepts, correct their essays and even simulate conversations in foreign languages. This has led some commentators to predict that human teachers will soon become unnecessary.

Supporters of this view point out that AI tutors are available 24 hours a day, never lose patience and can adapt instantly to each learner's level. In a traditional classroom of thirty students, a teacher simply cannot give every pupil individual attention.

Nevertheless, most education researchers remain sceptical. Learning, they argue, is not merely the transfer of information. Teachers motivate students, notice when someone is struggling emotionally, and create a sense of community that is difficult to replicate online. Moreover, AI systems can produce answers that sound convincing but are factually wrong, which means learners still need guidance to evaluate information critically.

A more likely scenario is that the teacher's role will be transformed rather than eliminated. If routine tasks such as marking grammar exercises were handled by software, teachers would have more time for discussion, feedback and mentoring — arguably the most valuable parts of education.`,
    questions: [
      mcq("q1", "What is the writer's overall position?", ["AI will completely replace teachers", "AI will change, not eliminate, the teacher's role", "AI should be banned from schools", "Teachers are more patient than AI"], 1, "Conclusión: 'transformed rather than eliminated'.", { focus: "main_idea" }),
      mcq("q2", "Which is NOT mentioned as an advantage of AI tutors?", ["24-hour availability", "Patience", "Adapting to the learner's level", "Lower cost for families"], 3, "El costo no se menciona.", { focus: "detail" }),
      mcq("q3", "'Sceptical' is closest in meaning to…", ["enthusiastic", "doubtful", "angry", "confused"], 1, "Sceptical = dudoso, escéptico; contrasta con los partidarios.", { focus: "vocabulary" }),
      tf("q4", "The writer suggests AI answers are always reliable.", false, "Menciona que pueden ser convincentes pero incorrectas.", { focus: "detail" }),
      mcq("q5", "Why does the writer mention a class of thirty students?", ["To show that teachers are lazy", "To illustrate a limitation of traditional teaching", "To criticise AI", "To describe a typical school"], 1, "Ilustra que el docente no puede dar atención individual a todos.", { focus: "inference" }),
      mcq("q6", "'If routine tasks were handled by software, teachers would have more time' combines…", ["first conditional + active voice", "second conditional + passive voice", "third conditional + active voice", "zero conditional + passive voice"], 1, "If + pasado (were handled = pasiva), would + verbo.", { focus: "grammar", topic: "conditionals-second-third" }),
      open("q7", "In your own words, summarise the main argument against AI replacing teachers (1–2 sentences).", "Learning involves motivation, emotional support and community, and students need teachers to help them evaluate information that AI may get wrong.", "Se espera mencionar el papel humano (motivación, emoción, comunidad) y/o la necesidad de pensamiento crítico.", { focus: "main_idea" }),
    ],
  },
  {
    id: "r-b2-sleep-science", level: "B2", title: "Why We Need Sleep", genre: "academic", topic: "Science",
    text: `For centuries, sleep was considered a passive state in which the body and brain simply "switched off". Modern neuroscience has shown that this assumption was entirely mistaken. During sleep, the brain is remarkably active, carrying out processes that are essential for memory, learning and physical health.

One of the most important discoveries concerns memory consolidation. Experiments have demonstrated that people who sleep after learning new information remember it significantly better than those who stay awake. It appears that during deep sleep, the brain replays recent experiences and transfers them from short-term to long-term storage.

Sleep also plays a role in cleaning the brain. In 2013, researchers found that the space between brain cells increases during sleep, allowing fluid to wash away waste products that accumulate during the day. Some of these substances have been linked to neurodegenerative diseases.

Despite this evidence, sleep deprivation is widespread. Long working hours, screens and social pressures mean that many adults regularly get less than the recommended seven hours. The consequences include reduced concentration, weakened immunity and a higher risk of accidents.`,
    questions: [
      mcq("q1", "What was the traditional view of sleep?", ["An active state", "A passive state", "A dangerous state", "A modern discovery"], 1, "'Sleep was considered a passive state'.", { focus: "detail" }),
      mcq("q2", "According to the text, how does sleep help learning?", ["It makes us forget bad experiences", "It helps move information into long-term memory", "It increases intelligence permanently", "It stops brain activity"], 1, "Consolidación de la memoria.", { focus: "main_idea" }),
      tf("q3", "Brain cells move closer together during sleep.", false, "El espacio entre las células aumenta.", { focus: "detail" }),
      mcq("q4", "'Deprivation' in 'sleep deprivation' means…", ["excess", "lack", "quality", "study"], 1, "Deprivation = privación, carencia.", { focus: "vocabulary" }),
      mcq("q5", "Which conclusion is best supported by the text?", ["Seven hours of sleep is unnecessary", "Sleep is important for both mental and physical health", "Screens improve sleep", "Sleep only affects memory"], 1, "Menciona memoria, limpieza cerebral, inmunidad, accidentes.", { focus: "inference" }),
      mcq("q6", "'Sleep was considered a passive state' is…", ["active voice, past simple", "passive voice, past simple", "passive voice, present perfect", "active voice, present perfect"], 1, "was + participio = pasiva en pasado.", { focus: "grammar", topic: "passive-voice" }),
    ],
  },
  {
    id: "r-c1-attention-economy", level: "C1", title: "The Attention Economy", genre: "academic", topic: "Technology & society",
    text: `In an era of information abundance, it is not information that is scarce but attention. This insight, articulated by the economist Herbert Simon as early as 1971, has become the organising principle of much of the digital economy. Platforms that offer their services "for free" are, in effect, competing for a finite resource: the hours and minutes of users' focus, which can then be sold to advertisers.

The techniques employed to capture this attention are far from accidental. Infinite scrolling, autoplay and variable reward schedules — the unpredictable arrival of likes and notifications — draw on decades of behavioural research. Critics argue that such design choices exploit cognitive vulnerabilities, fostering compulsive usage patterns that users themselves would not endorse on reflection.

Defenders of the industry counter that users derive genuine value from these services and that personal responsibility, rather than regulation, is the appropriate remedy. Yet this argument arguably underestimates the asymmetry involved: individual users, however disciplined, face teams of engineers whose explicit objective is to maximise engagement.

Not only has this debate reached legislators, but it has also prompted some technology firms to introduce "digital wellbeing" features. Whether these measures represent a genuine shift or merely a public-relations exercise remains, for now, an open question.`,
    questions: [
      mcq("q1", "What is the central claim of the first paragraph?", ["Information is becoming scarce", "Attention is the scarce resource platforms compete for", "Advertising is declining", "Herbert Simon invented the internet"], 1, "'it is not information that is scarce but attention'.", { focus: "main_idea" }),
      mcq("q2", "Why does the author mention 'teams of engineers'?", ["To praise their skills", "To highlight an imbalance of power between users and platforms", "To suggest users should become engineers", "To explain how apps are built"], 1, "Ilustra la asimetría frente a la 'responsabilidad personal'.", { focus: "inference" }),
      mcq("q3", "'Endorse on reflection' most nearly means…", ["approve of after careful thought", "reject immediately", "recommend to friends", "forget quickly"], 0, "Endorse = respaldar; on reflection = tras pensarlo.", { focus: "vocabulary" }),
      tf("q4", "The author is certain that 'digital wellbeing' features are a genuine change.", false, "Lo deja como pregunta abierta.", { focus: "detail" }),
      mcq("q5", "The author's attitude towards the industry's defence is…", ["fully supportive", "somewhat critical", "neutral and uninterested", "enthusiastic"], 1, "'this argument arguably underestimates...' muestra crítica matizada.", { focus: "inference" }),
      mcq("q6", "'Not only has this debate reached legislators, but…' is an example of…", ["a cleft sentence", "inversion for emphasis", "reported speech", "a mixed conditional"], 1, "Not only + auxiliar + sujeto.", { focus: "grammar", topic: "inversion" }),
      open("q7", "Do you agree that personal responsibility is enough to deal with addictive design? Justify briefly (2–3 sentences).", "Not entirely: although users should manage their habits, the design is created by experts to maximise engagement, so some regulation or design standards are also needed.", "Se valora una postura clara, un argumento y, idealmente, una concesión.", { focus: "context" }),
    ],
  },
  {
    id: "r-c1-negotiation-email", level: "C1", title: "Re: Proposed Contract Amendments", genre: "email", topic: "Professional",
    text: `Dear Ms Okafor,

Thank you for your detailed comments on the draft agreement, which our legal team has now reviewed.

We are pleased to accept your proposal regarding the extended warranty period, and we have amended clause 7 accordingly. With respect to the payment terms, however, we are unable to agree to a 90-day schedule. As you will appreciate, our cash-flow commitments to our own suppliers make this unfeasible. We would, nonetheless, be prepared to offer 60 days, provided that the initial order exceeds 5,000 units.

Regarding the delivery penalties outlined in clause 12, we feel the proposed figure of 5% per week is disproportionate, given that many delays result from customs procedures beyond our control. Had these factors been taken into account, we believe a cap of 2% would have seemed more reasonable. We would welcome the opportunity to discuss this further.

I have attached a revised version of the contract with all changes tracked. Should you have any further questions, please do not hesitate to contact me.

Kind regards,
Jonathan Reyes
Head of Commercial Partnerships`,
    questions: [
      mcq("q1", "What is the main purpose of the email?", ["To cancel the contract", "To respond to proposed changes and negotiate some terms", "To complain about a delivery", "To introduce a new product"], 1, "Acepta, rechaza y contraoferta puntos del contrato.", { focus: "main_idea" }),
      mcq("q2", "Under what condition would they accept 60-day payment?", ["If the warranty is shorter", "If the first order is over 5,000 units", "If penalties are removed", "If delivery is faster"], 1, "'provided that the initial order exceeds 5,000 units'.", { focus: "detail" }),
      mcq("q3", "'Unfeasible' means…", ["not practical or possible", "very profitable", "illegal", "unclear"], 0, "Unfeasible = inviable.", { focus: "vocabulary" }),
      tf("q4", "Mr Reyes accepts the 5% weekly delivery penalty.", false, "Lo considera desproporcionado y propone un tope del 2%.", { focus: "detail" }),
      mcq("q5", "What is the tone of the email?", ["Aggressive", "Formal and diplomatic", "Casual and friendly", "Apologetic"], 1, "Fórmulas corteses: 'As you will appreciate', 'We would welcome...'.", { focus: "inference" }),
      mcq("q6", "'Should you have any further questions…' is equivalent to…", ["You should ask questions", "If you have any further questions", "You had questions", "Ask questions now"], 1, "Inversión formal con 'should' = if.", { focus: "grammar", topic: "subjunctive-formal" }),
    ],
  },
  {
    id: "r-c2-language-thought", level: "C2", title: "Does Language Shape Thought?", genre: "academic", topic: "Culture & linguistics",
    text: `The proposition that the language we speak shapes the way we think — often loosely attributed to Edward Sapir and Benjamin Lee Whorf — has enjoyed a remarkably volatile reputation. Embraced enthusiastically in the mid-twentieth century, it was subsequently dismissed by many linguists as untestable at best and romantic speculation at worst, only to be rehabilitated in a more modest form by experimental psychologists in recent decades.

What has emerged is not the strong, deterministic claim that language imprisons thought, rendering certain concepts literally unthinkable, but a subtler thesis: that linguistic habits nudge attention and memory in particular directions. Speakers of languages that obligatorily mark grammatical gender, for instance, have been shown in some studies to attribute stereotypically gendered qualities to inanimate objects, although such findings have proved notoriously difficult to replicate.

Perhaps the most compelling evidence comes from spatial cognition. Communities whose languages rely on absolute directions — north, south, east, west — rather than egocentric terms like "left" and "right" display an extraordinary, seemingly effortless sense of orientation. Whether language is the cause or merely a reflection of cultural practices that also demand such skills is, however, precisely the conundrum that continues to bedevil the field.

What seems indisputable is that the question itself is far more nuanced than either its early champions or its fiercest detractors allowed.`,
    questions: [
      mcq("q1", "Which best describes the trajectory of the hypothesis's reputation?", ["Steadily growing acceptance", "Acceptance, rejection, then partial revival", "Constant rejection", "Rejection, then complete acceptance"], 1, "'embraced... dismissed... rehabilitated in a more modest form'.", { focus: "main_idea" }),
      mcq("q2", "The 'subtler thesis' claims that language…", ["makes some ideas impossible to think", "influences attention and memory", "has no relation to thought", "is determined by geography"], 1, "'linguistic habits nudge attention and memory'.", { focus: "detail" }),
      mcq("q3", "What does the author imply about studies on grammatical gender?", ["They are conclusive", "Their results are not consistently reproducible", "They prove the strong hypothesis", "They were never published"], 1, "'notoriously difficult to replicate'.", { focus: "inference" }),
      mcq("q4", "'Bedevil' most nearly means…", ["clarify", "persistently trouble", "celebrate", "ignore"], 1, "Bedevil = atormentar, causar problemas continuos.", { focus: "vocabulary" }),
      tf("q5", "The author believes it is clear that language causes better spatial orientation.", false, "Presenta la causalidad como el 'conundrum' sin resolver.", { focus: "inference" }),
      mcq("q6", "'What has emerged is not the strong claim but a subtler thesis' is…", ["a wh-cleft sentence for emphasis", "a third conditional", "reported speech", "a passive in the future"], 0, "What + cláusula + is... (pseudo-cleft).", { focus: "grammar", topic: "cleft-sentences" }),
      open("q7", "Explain in your own words the difference between the 'strong' and the 'subtler' versions of the hypothesis (2–3 sentences).", "The strong version says language determines thought so some concepts are impossible without the right words; the subtler version says language only influences what we notice and remember.", "Se espera contrastar determinismo frente a influencia.", { focus: "main_idea" }),
    ],
  },
  {
    id: "r-c2-urban-solitude", level: "C2", title: "Crowded and Alone", genre: "article", topic: "Culture & society",
    text: `It is one of the more poignant paradoxes of modern urban life that never have so many people lived in such close proximity while reporting such profound isolation. Surveys across several industrialised nations suggest that a substantial minority of city-dwellers go entire weeks without a meaningful conversation, their daily interactions reduced to transactional exchanges with cashiers and couriers.

Explanations abound. Some point to the erosion of so-called "third places" — cafés, libraries, community halls — where unplanned encounters once flourished. Others implicate the gig economy, whose fragmented schedules militate against the regular routines on which friendships are built. Still others, perhaps glibly, lay the blame squarely at the feet of the smartphone.

Yet one should be wary of nostalgia. The tight-knit communities of the past, so often idealised, could be stifling for those who did not conform, and the anonymity of the city has long offered refuge to the unconventional. The challenge, then, is not to resurrect a vanished social order but to devise new infrastructures of connection that preserve the freedoms urban life affords.

Were policymakers to take this seriously, loneliness would be treated not as a private misfortune but as a public-health issue — which, given its well-documented links to cardiovascular disease and depression, it unmistakably is.`,
    questions: [
      mcq("q1", "What paradox does the author describe?", ["Cities are cheaper but lonelier", "People live close together yet feel deeply isolated", "Technology connects and divides", "Old communities were happier"], 1, "Primera oración.", { focus: "main_idea" }),
      mcq("q2", "The phrase 'perhaps glibly' suggests the author thinks blaming smartphones is…", ["well researched", "too simplistic", "completely wrong", "the main cause"], 1, "Glibly = de forma superficial/simplista.", { focus: "inference" }),
      mcq("q3", "'Militate against' means…", ["make something less likely", "fight in a war", "support", "organise"], 0, "Militate against = dificultar, obrar en contra de.", { focus: "vocabulary" }),
      tf("q4", "The author recommends returning to traditional small communities.", false, "Advierte contra la nostalgia y propone nuevas infraestructuras.", { focus: "detail" }),
      mcq("q5", "Why does the author mention cardiovascular disease and depression?", ["To change the topic", "To support the claim that loneliness is a public-health issue", "To criticise doctors", "To describe city pollution"], 1, "Respalda el argumento final.", { focus: "inference" }),
      mcq("q6", "'Were policymakers to take this seriously, loneliness would be treated…' is…", ["an inverted conditional", "reported speech", "a passive future", "a relative clause"], 0, "Were + sujeto + to... = If policymakers took this seriously.", { focus: "grammar", topic: "subjunctive-formal" }),
    ],
  },
];

export const readingById = new Map(READINGS.map((r) => [r.id, r]));
