import type { Level, VocabWord } from "./types.js";

type Row = [
  word: string, level: Level, category: string, pos: VocabWord["pos"], ipa: string, es: string,
  definition: string, examples: string[], synonyms?: string[], antonyms?: string[],
];

/**
 * Banco de vocabulario por nivel y categoría. Para añadir palabras, agregue filas.
 * El audio se genera con la síntesis de voz del navegador a partir de `word` y `examples`.
 */
const ROWS: Row[] = [
  // ── A1: vida diaria ──
  ["family", "A1", "People & family", "noun", "/ˈfæm.əl.i/", "familia", "A group of people related to each other, such as parents and children.", ["My family lives in Medellín.", "I have a big family."]],
  ["friend", "A1", "People & family", "noun", "/frend/", "amigo/a", "A person you know well and like.", ["She is my best friend.", "I'm meeting a friend after work."], ["mate", "buddy"], ["enemy"]],
  ["house", "A1", "Home", "noun", "/haʊs/", "casa", "A building where people live.", ["Their house has a garden."], ["home"]],
  ["kitchen", "A1", "Home", "noun", "/ˈkɪtʃ.ən/", "cocina", "The room where food is prepared.", ["We eat breakfast in the kitchen."]],
  ["breakfast", "A1", "Food & drink", "noun", "/ˈbrek.fəst/", "desayuno", "The first meal of the day.", ["I have eggs for breakfast."]],
  ["water", "A1", "Food & drink", "noun", "/ˈwɔː.tər/", "agua", "The clear liquid that falls as rain and that we drink.", ["Can I have a glass of water?"]],
  ["eat", "A1", "Daily routine", "verb", "/iːt/", "comer", "To put food in your mouth and swallow it.", ["We eat dinner at seven."]],
  ["sleep", "A1", "Daily routine", "verb", "/sliːp/", "dormir", "To rest with your eyes closed and your mind unconscious.", ["I sleep eight hours a night."], [], ["wake"]],
  ["work", "A1", "Work", "verb", "/wɜːk/", "trabajar", "To do a job, especially to earn money.", ["She works in an office."]],
  ["happy", "A1", "Feelings", "adjective", "/ˈhæp.i/", "feliz", "Feeling or showing pleasure.", ["I'm happy to see you."], ["glad", "cheerful"], ["sad"]],
  ["tired", "A1", "Feelings", "adjective", "/taɪəd/", "cansado/a", "Needing rest or sleep.", ["I'm tired after the trip."], ["exhausted"], ["energetic"]],
  ["big", "A1", "Descriptions", "adjective", "/bɪɡ/", "grande", "Large in size.", ["They live in a big city."], ["large"], ["small"]],
  ["cheap", "A1", "Shopping", "adjective", "/tʃiːp/", "barato/a", "Costing little money.", ["This shirt is very cheap."], ["inexpensive"], ["expensive"]],
  ["expensive", "A1", "Shopping", "adjective", "/ɪkˈspen.sɪv/", "caro/a", "Costing a lot of money.", ["Restaurants here are expensive."], ["costly"], ["cheap"]],
  ["always", "A1", "Time & frequency", "adverb", "/ˈɔːl.weɪz/", "siempre", "At all times; every time.", ["She always arrives early."], [], ["never"]],
  ["never", "A1", "Time & frequency", "adverb", "/ˈnev.ər/", "nunca", "At no time.", ["I never drink coffee at night."], [], ["always"]],
  ["weekend", "A1", "Time & frequency", "noun", "/ˌwiːkˈend/", "fin de semana", "Saturday and Sunday.", ["What did you do at the weekend?"]],
  ["street", "A1", "City", "noun", "/striːt/", "calle", "A road in a town with buildings along it.", ["The bank is on Main Street."]],
  ["teacher", "A1", "Work", "noun", "/ˈtiː.tʃər/", "profesor/a", "A person whose job is to teach.", ["Our teacher is very patient."], ["instructor"], ["student"]],
  ["How are you?", "A1", "Everyday expressions", "expression", "/haʊ ɑː juː/", "¿Cómo estás?", "A common greeting asking about someone's wellbeing.", ["Hi Tom! How are you? — Fine, thanks."]],
  ["Nice to meet you", "A1", "Everyday expressions", "expression", "/naɪs tə miːt juː/", "Mucho gusto", "A polite phrase used when you meet someone for the first time.", ["I'm Ana. — Nice to meet you, Ana."]],
  ["next to", "A1", "City", "preposition", "/nekst tuː/", "al lado de", "Very close to; beside.", ["The pharmacy is next to the bank."], ["beside"]],
  // ── A2 ──
  ["journey", "A2", "Travel", "noun", "/ˈdʒɜː.ni/", "viaje, trayecto", "The act of travelling from one place to another.", ["The journey to work takes an hour."], ["trip"]],
  ["luggage", "A2", "Travel", "noun", "/ˈlʌɡ.ɪdʒ/", "equipaje", "The bags and cases you take when travelling (uncountable).", ["How much luggage can I take?"], ["baggage"]],
  ["book (a room)", "A2", "Travel", "verb", "/bʊk/", "reservar", "To arrange to have a seat, room, etc. at a later time.", ["I booked a room for two nights."], ["reserve"]],
  ["borrow", "A2", "Everyday verbs", "verb", "/ˈbɒr.əʊ/", "pedir prestado", "To take something from someone with the intention of giving it back.", ["Can I borrow your pen?"], [], ["lend"]],
  ["lend", "A2", "Everyday verbs", "verb", "/lend/", "prestar", "To give something to someone for a short time.", ["Could you lend me ten dollars?"], ["loan"], ["borrow"]],
  ["forget", "A2", "Everyday verbs", "verb", "/fəˈɡet/", "olvidar", "To fail to remember.", ["Don't forget your keys!"], [], ["remember"]],
  ["healthy", "A2", "Health", "adjective", "/ˈhel.θi/", "saludable", "Good for your health; physically strong and well.", ["She eats healthy food."], ["fit", "well"], ["unhealthy"]],
  ["headache", "A2", "Health", "noun", "/ˈhed.eɪk/", "dolor de cabeza", "A pain in your head.", ["I have a terrible headache."]],
  ["crowded", "A2", "City", "adjective", "/ˈkraʊ.dɪd/", "lleno de gente", "Full of people.", ["The train was very crowded."], ["packed"], ["empty"]],
  ["neighbour", "A2", "People & family", "noun", "/ˈneɪ.bər/", "vecino/a", "A person who lives near you.", ["Our neighbours are very friendly."]],
  ["usually", "A2", "Time & frequency", "adverb", "/ˈjuː.ʒu.ə.li/", "normalmente", "In the way that most often happens.", ["I usually walk to school."], ["normally"], ["rarely"]],
  ["get up", "A2", "Phrasal verbs", "phrasal verb", "/ɡet ʌp/", "levantarse", "To get out of bed.", ["I get up at 6:30 on weekdays."], ["rise"]],
  ["look for", "A2", "Phrasal verbs", "phrasal verb", "/lʊk fɔːr/", "buscar", "To try to find something or someone.", ["I'm looking for my glasses."], ["search for"]],
  ["turn off", "A2", "Phrasal verbs", "phrasal verb", "/tɜːn ɒf/", "apagar", "To stop a machine or light working.", ["Turn off the lights when you leave."], ["switch off"], ["turn on"]],
  ["make a mistake", "A2", "Collocations", "collocation", "/meɪk ə mɪˈsteɪk/", "cometer un error", "To do something wrong (we say 'make', not 'do', a mistake).", ["Everyone makes mistakes when learning."]],
  ["take a photo", "A2", "Collocations", "collocation", "/teɪk ə ˈfəʊ.təʊ/", "tomar una foto", "To photograph something.", ["Can you take a photo of us?"]],
  ["have fun", "A2", "Collocations", "collocation", "/hæv fʌn/", "divertirse", "To enjoy yourself.", ["Have fun at the party!"], ["enjoy yourself"]],
  ["salary", "A2", "Work", "noun", "/ˈsæl.ər.i/", "salario", "A fixed amount of money paid for work, usually monthly.", ["She earns a good salary."], ["wage", "pay"]],
  ["delicious", "A2", "Food & drink", "adjective", "/dɪˈlɪʃ.əs/", "delicioso/a", "Having a very pleasant taste.", ["This soup is delicious!"], ["tasty"], ["disgusting"]],
  // ── B1 ──
  ["achieve", "B1", "Work & study", "verb", "/əˈtʃiːv/", "lograr", "To succeed in doing something good, usually after effort.", ["She achieved her goal of running a marathon."], ["accomplish", "attain"], ["fail"]],
  ["improve", "B1", "Work & study", "verb", "/ɪmˈpruːv/", "mejorar", "To get better or make something better.", ["My English has improved a lot."], ["enhance"], ["worsen"]],
  ["opportunity", "B1", "Work & study", "noun", "/ˌɒp.əˈtʃuː.nə.ti/", "oportunidad", "A situation that makes it possible to do something you want.", ["This job is a great opportunity."], ["chance"]],
  ["deadline", "B1", "Work & study", "noun", "/ˈded.laɪn/", "fecha límite", "A time by which something must be done.", ["The deadline for the report is Friday."]],
  ["skill", "B1", "Work & study", "noun", "/skɪl/", "habilidad", "An ability to do something well, usually gained through practice.", ["Communication is a key skill."], ["ability"]],
  ["environment", "B1", "Science & nature", "noun", "/ɪnˈvaɪ.rən.mənt/", "medio ambiente; entorno", "The natural world, or the conditions around you.", ["We must protect the environment.", "A friendly work environment."], ["surroundings"]],
  ["pollution", "B1", "Science & nature", "noun", "/pəˈluː.ʃən/", "contaminación", "Damage caused to air, water, etc. by harmful substances.", ["Air pollution is a problem in big cities."]],
  ["device", "B1", "Technology", "noun", "/dɪˈvaɪs/", "dispositivo", "A piece of equipment made for a particular purpose.", ["Please switch off all electronic devices."], ["gadget"]],
  ["download", "B1", "Technology", "verb", "/ˌdaʊnˈləʊd/", "descargar", "To copy data from the internet to a computer or phone.", ["Download the app to get started."], [], ["upload"]],
  ["reliable", "B1", "Descriptions", "adjective", "/rɪˈlaɪ.ə.bəl/", "confiable", "Able to be trusted or depended on.", ["We need a reliable internet connection."], ["dependable", "trustworthy"], ["unreliable"]],
  ["afford", "B1", "Money", "verb", "/əˈfɔːd/", "permitirse (económicamente)", "To have enough money to buy or do something.", ["I can't afford a new car right now."]],
  ["actually", "B1", "Discourse markers", "adverb", "/ˈæk.tʃu.ə.li/", "en realidad", "In fact; really (NOT 'actualmente').", ["I thought he was French, but he's actually Belgian."], ["in fact"]],
  ["eventually", "B1", "Discourse markers", "adverb", "/ɪˈven.tʃu.ə.li/", "finalmente, con el tiempo", "In the end, after a long time (NOT 'eventualmente').", ["After hours of waiting, the bus eventually arrived."], ["finally"]],
  ["give up", "B1", "Phrasal verbs", "phrasal verb", "/ɡɪv ʌp/", "rendirse; dejar (un hábito)", "To stop trying, or to stop a habit.", ["Don't give up!", "He gave up smoking."], ["quit"], ["persevere"]],
  ["find out", "B1", "Phrasal verbs", "phrasal verb", "/faɪnd aʊt/", "averiguar, enterarse", "To get information about something.", ["I need to find out what time the store opens."], ["discover"]],
  ["get along with", "B1", "Phrasal verbs", "phrasal verb", "/ɡet əˈlɒŋ wɪð/", "llevarse bien con", "To have a friendly relationship with someone.", ["I get along with my colleagues."], ["get on with"]],
  ["piece of cake", "B1", "Idioms", "idiom", "/piːs əv keɪk/", "pan comido", "Something very easy to do.", ["The exam was a piece of cake."], ["very easy"]],
  ["under the weather", "B1", "Idioms", "idiom", "/ˈʌn.dər ðə ˈweð.ər/", "indispuesto", "Feeling slightly ill.", ["I'm feeling a bit under the weather today."]],
  ["pay attention", "B1", "Collocations", "collocation", "/peɪ əˈten.ʃən/", "prestar atención", "To watch, listen to, or think about something carefully.", ["Please pay attention to the instructions."]],
  ["save time", "B1", "Collocations", "collocation", "/seɪv taɪm/", "ahorrar tiempo", "To do something faster or avoid wasting time.", ["Shopping online saves time."], [], ["waste time"]],
  ["boring", "B1", "Feelings", "adjective", "/ˈbɔː.rɪŋ/", "aburrido (que aburre)", "Not interesting. Compare: bored = how you feel.", ["The film was boring, so I was bored."], ["dull"], ["exciting"]],
  ["embarrassed", "B1", "Feelings", "adjective", "/ɪmˈbær.əst/", "avergonzado/a", "Feeling ashamed or shy (NOT 'embarazada' = pregnant).", ["I was embarrassed when I forgot his name."], ["ashamed"]],
  // ── B2 ──
  ["approach", "B2", "Academic", "noun", "/əˈprəʊtʃ/", "enfoque", "A way of dealing with something.", ["We need a new approach to this problem."], ["method", "strategy"]],
  ["significant", "B2", "Academic", "adjective", "/sɪɡˈnɪf.ɪ.kənt/", "significativo/a", "Important or large enough to have an effect.", ["There has been a significant increase in sales."], ["considerable", "notable"], ["insignificant"]],
  ["evidence", "B2", "Academic", "noun", "/ˈev.ɪ.dəns/", "evidencia, pruebas", "Facts or signs that show something is true (uncountable).", ["There is no evidence that it works."], ["proof"]],
  ["however", "B2", "Discourse markers", "adverb", "/haʊˈev.ər/", "sin embargo", "Used to introduce a contrasting statement.", ["The plan is good. However, it is expensive."], ["nevertheless"]],
  ["therefore", "B2", "Discourse markers", "adverb", "/ˈðeə.fɔːr/", "por lo tanto", "As a result; for that reason.", ["The data is incomplete; therefore, we cannot conclude."], ["consequently", "thus"]],
  ["negotiate", "B2", "Business", "verb", "/nəˈɡəʊ.ʃi.eɪt/", "negociar", "To discuss something to reach an agreement.", ["We negotiated a better price."], ["bargain"]],
  ["stakeholder", "B2", "Business", "noun", "/ˈsteɪkˌhəʊl.dər/", "parte interesada", "A person or group with an interest in a business or project.", ["We consulted all stakeholders before the decision."]],
  ["launch", "B2", "Business", "verb", "/lɔːntʃ/", "lanzar", "To introduce a new product or start an activity.", ["The company will launch its new app in May."], ["introduce", "release"]],
  ["sustainable", "B2", "Science & nature", "adjective", "/səˈsteɪ.nə.bəl/", "sostenible", "Able to continue without damaging the environment.", ["We need sustainable sources of energy."], ["eco-friendly"], ["unsustainable"]],
  ["consequence", "B2", "Academic", "noun", "/ˈkɒn.sɪ.kwəns/", "consecuencia", "A result of an action or situation, often bad.", ["Climate change has serious consequences."], ["result", "outcome"], ["cause"]],
  ["put off", "B2", "Phrasal verbs", "phrasal verb", "/pʊt ɒf/", "posponer", "To delay doing something.", ["Stop putting off your homework!"], ["postpone", "delay"]],
  ["come up with", "B2", "Phrasal verbs", "phrasal verb", "/kʌm ʌp wɪð/", "idear, proponer", "To think of an idea or plan.", ["She came up with a creative solution."], ["devise", "think of"]],
  ["carry out", "B2", "Phrasal verbs", "phrasal verb", "/ˈkær.i aʊt/", "llevar a cabo", "To do or complete something, especially a task.", ["The researchers carried out an experiment."], ["conduct", "perform"]],
  ["hit the nail on the head", "B2", "Idioms", "idiom", "/hɪt ðə neɪl ɒn ðə hed/", "dar en el clavo", "To describe exactly what is causing a problem.", ["You've hit the nail on the head with that comment."]],
  ["the last straw", "B2", "Idioms", "idiom", "/ðə lɑːst strɔː/", "la gota que colmó el vaso", "The final problem that makes a situation unbearable.", ["When he was late again, it was the last straw."]],
  ["make a decision", "B2", "Collocations", "collocation", "/meɪk ə dɪˈsɪʒ.ən/", "tomar una decisión", "To decide (we say 'make', not 'take', in standard US/UK English; 'take a decision' is also used in UK).", ["We need to make a decision today."]],
  ["raise awareness", "B2", "Collocations", "collocation", "/reɪz əˈweə.nəs/", "concienciar", "To make people know more about an issue.", ["The campaign aims to raise awareness of mental health."]],
  ["thoroughly", "B2", "Descriptions", "adverb", "/ˈθʌr.ə.li/", "a fondo, minuciosamente", "Completely and carefully.", ["Read the contract thoroughly before signing."], ["carefully", "completely"], ["superficially"]],
  ["reluctant", "B2", "Feelings", "adjective", "/rɪˈlʌk.tənt/", "reacio/a", "Not willing to do something.", ["He was reluctant to admit his mistake."], ["unwilling", "hesitant"], ["willing", "eager"]],
  // ── C1 ──
  ["nuance", "C1", "Academic", "noun", "/ˈnjuː.ɑːns/", "matiz", "A very slight difference in meaning, expression or sound.", ["Translators must understand every nuance of the text."], ["subtlety"]],
  ["undermine", "C1", "Academic", "verb", "/ˌʌn.dəˈmaɪn/", "socavar, debilitar", "To make something weaker gradually.", ["Constant criticism can undermine confidence."], ["weaken", "erode"], ["strengthen", "reinforce"]],
  ["comprehensive", "C1", "Academic", "adjective", "/ˌkɒm.prɪˈhen.sɪv/", "exhaustivo, integral", "Including everything that is needed.", ["The report gives a comprehensive overview."], ["thorough", "complete"], ["partial"]],
  ["feasible", "C1", "Business", "adjective", "/ˈfiː.zə.bəl/", "viable, factible", "Possible to do easily or conveniently.", ["Is the plan financially feasible?"], ["viable", "practicable"], ["unfeasible"]],
  ["leverage", "C1", "Business", "verb", "/ˈliː.vər.ɪdʒ/", "aprovechar", "To use something you have to achieve the maximum advantage.", ["We can leverage our existing network to grow."], ["exploit", "capitalise on"]],
  ["streamline", "C1", "Business", "verb", "/ˈstriːm.laɪn/", "optimizar, agilizar", "To make a system more simple and effective.", ["The new software streamlines the hiring process."], ["simplify", "optimise"], ["complicate"]],
  ["albeit", "C1", "Discourse markers", "adverb", "/ɔːlˈbiː.ɪt/", "aunque, si bien", "Although (used before an adjective, adverb or phrase).", ["The results were positive, albeit limited."], ["although"]],
  ["notwithstanding", "C1", "Discourse markers", "preposition", "/ˌnɒt.wɪθˈstæn.dɪŋ/", "no obstante, a pesar de", "Despite (formal).", ["Notwithstanding the delays, the project was a success."], ["despite", "in spite of"]],
  ["bring about", "C1", "Phrasal verbs", "phrasal verb", "/brɪŋ əˈbaʊt/", "provocar, ocasionar", "To cause something to happen.", ["Technology has brought about huge social changes."], ["cause", "trigger"]],
  ["account for", "C1", "Phrasal verbs", "phrasal verb", "/əˈkaʊnt fɔːr/", "representar; explicar", "To form a particular amount of something; to explain.", ["Exports account for 40% of revenue.", "How do you account for the difference?"], ["represent", "explain"]],
  ["the tip of the iceberg", "C1", "Idioms", "idiom", "/ðə tɪp əv ðiː ˈaɪs.bɜːɡ/", "la punta del iceberg", "A small, visible part of a much larger problem.", ["These complaints are just the tip of the iceberg."]],
  ["cut corners", "C1", "Idioms", "idiom", "/kʌt ˈkɔː.nəz/", "hacer las cosas a medias para ahorrar", "To do something in the easiest or cheapest way, often ignoring rules.", ["The builders cut corners and the roof leaked."]],
  ["draw a conclusion", "C1", "Collocations", "collocation", "/drɔː ə kənˈkluː.ʒən/", "sacar una conclusión", "To decide something based on evidence.", ["It's too early to draw any conclusions."]],
  ["pose a threat", "C1", "Collocations", "collocation", "/pəʊz ə θret/", "suponer una amenaza", "To be a danger.", ["Rising sea levels pose a threat to coastal cities."]],
  ["meticulous", "C1", "Descriptions", "adjective", "/məˈtɪk.jə.ləs/", "meticuloso/a", "Very careful, with great attention to detail.", ["She keeps meticulous records."], ["painstaking", "scrupulous"], ["careless"]],
  // ── C2 ──
  ["ubiquitous", "C2", "Academic", "adjective", "/juːˈbɪk.wɪ.təs/", "omnipresente", "Seeming to be everywhere.", ["Smartphones have become ubiquitous."], ["omnipresent", "pervasive"], ["rare"]],
  ["exacerbate", "C2", "Academic", "verb", "/ɪɡˈzæs.ə.beɪt/", "agravar, exacerbar", "To make something that is already bad worse.", ["The drought exacerbated food shortages."], ["aggravate", "worsen"], ["alleviate"]],
  ["paradigm", "C2", "Academic", "noun", "/ˈpær.ə.daɪm/", "paradigma", "A model or pattern of ideas.", ["The discovery caused a paradigm shift in physics."], ["model", "framework"]],
  ["ostensibly", "C2", "Discourse markers", "adverb", "/ɒˈsten.sə.bli/", "aparentemente", "Appearing to be true, but perhaps not really.", ["He was ostensibly on holiday, but he was working."], ["apparently", "seemingly"]],
  ["mitigate", "C2", "Business", "verb", "/ˈmɪt.ɪ.ɡeɪt/", "mitigar", "To make something less harmful or serious.", ["Measures were taken to mitigate the risks."], ["alleviate", "lessen"], ["aggravate"]],
  ["conundrum", "C2", "Academic", "noun", "/kəˈnʌn.drəm/", "dilema, enigma", "A confusing and difficult problem.", ["Funding remains a conundrum for the team."], ["dilemma", "puzzle"]],
  ["eloquent", "C2", "Descriptions", "adjective", "/ˈel.ə.kwənt/", "elocuente", "Fluent and persuasive in speaking or writing.", ["She gave an eloquent speech."], ["articulate", "expressive"], ["inarticulate"]],
  ["fraught with", "C2", "Collocations", "collocation", "/frɔːt wɪð/", "lleno de (problemas, riesgos)", "Full of something unpleasant.", ["The negotiations were fraught with difficulties."], ["full of", "riddled with"]],
  ["a double-edged sword", "C2", "Idioms", "idiom", "/ə ˈdʌb.əl edʒd sɔːd/", "un arma de doble filo", "Something that has both advantages and disadvantages.", ["Social media is a double-edged sword."]],
  ["bite the bullet", "C2", "Idioms", "idiom", "/baɪt ðə ˈbʊl.ɪt/", "hacer de tripas corazón", "To force yourself to do something unpleasant that is necessary.", ["I finally bit the bullet and went to the dentist."]],
  ["iron out", "C2", "Phrasal verbs", "phrasal verb", "/ˈaɪən aʊt/", "resolver (detalles, problemas)", "To solve small problems or difficulties.", ["We still need to iron out a few details."], ["resolve", "sort out"]],
  ["gloss over", "C2", "Phrasal verbs", "phrasal verb", "/ɡlɒs ˈəʊ.vər/", "pasar por alto (a propósito)", "To avoid discussing something or treat it as unimportant.", ["The report glosses over the main risks."], ["skim over", "downplay"], ["address"]],
];

export const VOCABULARY: VocabWord[] = ROWS.map(([word, level, category, pos, ipa, es, definition, examples, synonyms, antonyms]) => ({
  id: word.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
  word, level, category, pos, ipa, es, definition, examples,
  synonyms: synonyms?.length ? synonyms : undefined,
  antonyms: antonyms?.length ? antonyms : undefined,
}));

export const vocabById = new Map(VOCABULARY.map((w) => [w.id, w]));

/** Busca una palabra en el banco local (forma exacta o lema simple). */
export function lookupLocal(raw: string): VocabWord | undefined {
  const w = raw.toLowerCase().trim();
  const candidates = [w, w.replace(/s$/, ""), w.replace(/es$/, ""), w.replace(/ed$/, ""), w.replace(/ing$/, ""), w.replace(/ies$/, "y")];
  return VOCABULARY.find((v) => candidates.includes(v.word.toLowerCase()));
}
