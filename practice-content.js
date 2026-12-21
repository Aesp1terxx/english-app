// Данные тренажёра SYNTX.AI (practice-content.js). Только статические константы, без логики.
// Уровень: B1+/B2. 7 тем × 10 вопросов = 70. Формат вопроса: { id, q, opts[4], ans (индекс верного), why }.
(function () {
"use strict";

const TOPICS=[
  {id:"tenses",title:"Tenses — времена",level:"B1+/B2",desc:"Past Perfect / Present Perfect (Continuous), Future Continuous, согласование времён"},
  {id:"conditionals",title:"Conditionals — условные предложения",level:"B1+/B2",desc:"0–3 типы, unless, in case, if only, mixed conditionals"},
  {id:"passive-voice",title:"Passive voice — пассив",level:"B1+/B2",desc:"be + V3, модальные и перфектные пассивы, be said/expected to, have sth done"},
  {id:"gerund-infinitive",title:"Gerund vs Infinitive",level:"B1+/B2",desc:"после предлогов и глаголов, bare infinitive (make/let/had better/would rather)"},
  {id:"modal-verbs",title:"Modal verbs — модальные глаголы",level:"B1+/B2",desc:"must / have to / needn't, дедукция, модальные перфекты, be able to"},
  {id:"word-formation",title:"Word formation — словообразование",level:"B1+/B2",desc:"суффиксы существительных и прилагательных, наречия, отрицательные приставки"},
  {id:"use-of-english-core",title:"Use of English core — ядро экзамена",level:"B1+/B2",desc:"предлоги, фразовые глаголы, коллокации, инверсия, связки"},
];

const BANK={
  "tenses":[
    {"id": "tenses-01", "q": "By the time we got to the cinema, the film ___.", "opts": ["has started", "had already started", "was already starting", "already starts"], "ans": 1, "why": "Past Perfect: действие завершилось до другого момента в прошлом (by the time we got)."},
    {"id": "tenses-02", "q": "This is the first time I ___ such a breathtaking view.", "opts": ["see", "am seeing", "have seen", "saw"], "ans": 2, "why": "This is the first time + Present Perfect."},
    {"id": "tenses-03", "q": "I ___ for the bus for twenty minutes when it finally arrived.", "opts": ["waited", "have waited", "had been waiting", "was waiting"], "ans": 2, "why": "Past Perfect Continuous: длительность до момента в прошлом, for twenty minutes подчёркивает продолжительность."},
    {"id": "tenses-04", "q": "This time tomorrow I ___ my English exam.", "opts": ["will sit", "will be sitting", "sit", "am sitting"], "ans": 1, "why": "Future Continuous: процесс в конкретный момент в будущем (this time tomorrow)."},
    {"id": "tenses-05", "q": "By the time she moved to London, she ___ in Manchester for ten years.", "opts": ["lived", "has lived", "had lived", "has been living"], "ans": 2, "why": "Past Perfect: к моменту в прошлом (moved) она уже прожила там десять лет."},
    {"id": "tenses-06", "q": "When I got home, someone ___ the kitchen window — the glass was everywhere.", "opts": ["broke", "had broken", "has broken", "breaks"], "ans": 1, "why": "Past Perfect: окно разбили раньше, чем я пришёл домой."},
    {"id": "tenses-07", "q": "It's the third time he ___ his phone this year.", "opts": ["loses", "lost", "has lost", "had lost"], "ans": 2, "why": "It's the third time + Present Perfect: результат к настоящему моменту."},
    {"id": "tenses-08", "q": "I ___ my keys, so I can't get into the flat.", "opts": ["lose", "lost", "have lost", "am losing"], "ans": 2, "why": "Present Perfect: результат в настоящем (не могу попасть домой прямо сейчас)."},
    {"id": "tenses-09", "q": "While I ___ the report, the printer suddenly stopped working.", "opts": ["wrote", "was writing", "have written", "had written"], "ans": 1, "why": "Past Continuous: длительное действие, которое прервало короткое (stopped)."},
    {"id": "tenses-10", "q": "He looks exhausted. He ___ since six o'clock this morning.", "opts": ["works", "is working", "has been working", "had been working"], "ans": 2, "why": "Present Perfect Continuous: началось в прошлом и продолжается сейчас, since указывает на длительность."},
  ],
  "conditionals":[
    {"id": "conditionals-01", "q": "If I ___ you, I would apologise immediately.", "opts": ["am", "was", "were", "had been"], "ans": 2, "why": "2nd conditional: устойчивая формула совета If I were you + would."},
    {"id": "conditionals-02", "q": "If the weather is nice tomorrow, we ___ a picnic in the park.", "opts": ["would have", "will have", "had", "would have had"], "ans": 1, "why": "1st conditional: if + Present Simple → will + V."},
    {"id": "conditionals-03", "q": "I wouldn't have missed the train if I ___ five minutes earlier.", "opts": ["left", "would leave", "had left", "have left"], "ans": 2, "why": "3rd conditional: if + Past Perfect → would have + V3."},
    {"id": "conditionals-04", "q": "If she ___ more carefully, she wouldn't have made so many mistakes.", "opts": ["drove", "had driven", "drives", "would drive"], "ans": 1, "why": "3rd conditional: условие относится к прошлому → had driven."},
    {"id": "conditionals-05", "q": "Unless you ___ now, you'll miss the beginning of the film.", "opts": ["leave", "don't leave", "will leave", "left"], "ans": 0, "why": "unless = if not, поэтому отрицание не ставим; в условной части — Present Simple."},
    {"id": "conditionals-06", "q": "If only we ___ more time — we could visit the castle too.", "opts": ["have", "had", "had had", "will have"], "ans": 1, "why": "If only + Past Simple — сожаление о настоящем; could — следствие."},
    {"id": "conditionals-07", "q": "You ___ if you had asked me — I was at home all evening.", "opts": ["could come", "could have come", "can come", "would come"], "ans": 1, "why": "Модальный перфектный инфинитив: could have + V3 — возможность в прошлом."},
    {"id": "conditionals-08", "q": "If it ___ for your help, we would still be waiting.", "opts": ["weren't", "isn't", "hadn't been", "wouldn't be"], "ans": 0, "why": "If it weren't for + noun = если бы не…; для прошлого — If it hadn't been for."},
    {"id": "conditionals-09", "q": "In case you ___ cold, take a jacket with you.", "opts": ["will be", "are", "would be", "were"], "ans": 1, "why": "in case = на случай если; после него Present Simple, даже если речь о будущем."},
    {"id": "conditionals-10", "q": "If he had listened to me, he ___ in this mess now.", "opts": ["wouldn't be", "wouldn't have been", "won't be", "hadn't been"], "ans": 0, "why": "Mixed conditional: условие в прошлом (had listened), результат в настоящем (now → wouldn't be)."},
  ],
  "passive-voice":[
    {"id": "passive-voice-01", "q": "The bridge ___ in 1998.", "opts": ["was built", "built", "has built", "is building"], "ans": 0, "why": "Past Simple Passive: was/were + V3, важен факт, а не исполнитель."},
    {"id": "passive-voice-02", "q": "The report ___ by the end of the day.", "opts": ["must to be sent", "must be sent", "must send", "must been sent"], "ans": 1, "why": "Модальный глагол + be + V3: must be sent (must to ✗, must been ✗)."},
    {"id": "passive-voice-03", "q": "I really don't like ___ when I'm speaking.", "opts": ["to interrupt", "interrupting", "being interrupted", "to be interrupting"], "ans": 2, "why": "После like — -ing; действие направлено на говорящего → пассивный герундий being + V3."},
    {"id": "passive-voice-04", "q": "The announcement ___ on the website tomorrow morning.", "opts": ["will be made", "will make", "is making", "be made"], "ans": 0, "why": "Future Simple Passive: will be + V3."},
    {"id": "passive-voice-05", "q": "He is supposed to ___ promoted next month.", "opts": ["be", "been", "being", "get"], "ans": 0, "why": "be supposed to + V; пассивная часть конструкции — be promoted."},
    {"id": "passive-voice-06", "q": "The building ___ at the moment, so the main entrance is closed.", "opts": ["is being repaired", "is repairing", "repaired", "has repaired"], "ans": 0, "why": "Present Continuous Passive: is/are being + V3 (at the moment)."},
    {"id": "passive-voice-07", "q": "She ___ to have lived in Paris for several years.", "opts": ["is said", "said", "is saying", "says"], "ans": 0, "why": "Конструкция be said to + инфинитив; Perfect-инфинитив to have lived."},
    {"id": "passive-voice-08", "q": "A new law ___ next week.", "opts": ["is expected to be passed", "is expected to pass", "expects to be passed", "expected to be passed"], "ans": 0, "why": "be expected to + пассивный инфинитив: is expected to be passed."},
    {"id": "passive-voice-09", "q": "People believe that he is rich. → He ___ rich.", "opts": ["believes to be", "is believed to be", "is believing to be", "is believed being"], "ans": 1, "why": "Impersonal passive: He is believed to be… (be believed + to-инфинитив)."},
    {"id": "passive-voice-10", "q": "We ___ the roof repaired last summer.", "opts": ["had", "did", "made", "let"], "ans": 0, "why": "Causative have something done: we had the roof repaired."},
  ],
  "gerund-infinitive":[
    {"id": "gerund-infinitive-01", "q": "I'm looking forward to ___ you next week.", "opts": ["see", "seeing", "saw", "be seeing"], "ans": 1, "why": "look forward TO — to здесь предлог, после него -ing."},
    {"id": "gerund-infinitive-02", "q": "She suggested ___ a taxi instead of walking.", "opts": ["to take", "taking", "take", "took"], "ans": 1, "why": "suggest + -ing (без to-инфинитива)."},
    {"id": "gerund-infinitive-03", "q": "He promised ___ the report before Friday.", "opts": ["finishing", "to finish", "finish", "finished"], "ans": 1, "why": "promise + to-инфинитив."},
    {"id": "gerund-infinitive-04", "q": "I don't mind ___ the washing-up tonight.", "opts": ["to do", "doing", "do", "done"], "ans": 1, "why": "don't mind + -ing."},
    {"id": "gerund-infinitive-05", "q": "The dog refused ___ out of the car.", "opts": ["getting", "to get", "get", "got"], "ans": 1, "why": "refuse + to-инфинитив."},
    {"id": "gerund-infinitive-06", "q": "She's used to ___ up at six every morning.", "opts": ["get", "getting", "to get", "got"], "ans": 1, "why": "be used to + -ing = привык(ла); used to + V (без be) = раньше делал."},
    {"id": "gerund-infinitive-07", "q": "I'd rather ___ the train than drive in this weather.", "opts": ["to take", "taking", "take", "taken"], "ans": 2, "why": "would rather + V без to; сравнение через than + V."},
    {"id": "gerund-infinitive-08", "q": "I can't help ___ when he starts singing.", "opts": ["to laugh", "laugh", "laughing", "laughed"], "ans": 2, "why": "can't help + -ing = не могу удержаться, чтобы не…"},
    {"id": "gerund-infinitive-09", "q": "She made me ___ the whole story again.", "opts": ["to tell", "tell", "telling", "told"], "ans": 1, "why": "make + person + V без to."},
    {"id": "gerund-infinitive-10", "q": "You'd better ___ something before the shops close.", "opts": ["to buy", "buy", "buying", "bought"], "ans": 1, "why": "had better + V без to."},
  ],
  "modal-verbs":[
    {"id": "modal-verbs-01", "q": "You ___ bring a towel — the hotel provides them.", "opts": ["mustn't", "don't have to", "can't", "shouldn't"], "ans": 1, "why": "don't have to = не обязательно; mustn't = запрещено."},
    {"id": "modal-verbs-02", "q": "You ___ park here — this is a bus stop.", "opts": ["mustn't", "don't have to", "needn't", "might not"], "ans": 0, "why": "mustn't = запрещено (правило, закон)."},
    {"id": "modal-verbs-03", "q": "I'm not sure where she is. She ___ be in a meeting.", "opts": ["must", "might", "can't", "needn't"], "ans": 1, "why": "might = возможно, но не уверен; must = уверен."},
    {"id": "modal-verbs-04", "q": "He ___ be at home — his car is outside.", "opts": ["can't", "must", "might", "needn't"], "ans": 1, "why": "must = логичный вывод, почти уверенность."},
    {"id": "modal-verbs-05", "q": "You ___ me earlier! I would have helped.", "opts": ["should tell", "should have told", "must tell", "had to tell"], "ans": 1, "why": "should have + V3 — упрёк о прошлом (сделал бы, но не сделал)."},
    {"id": "modal-verbs-06", "q": "She ___ have missed the train — she left home an hour ago.", "opts": ["mustn't", "can't", "shouldn't", "needn't"], "ans": 1, "why": "can't have + V3 = не может быть, чтобы… (уверенное отрицание о прошлом)."},
    {"id": "modal-verbs-07", "q": "By the time I'm thirty, I ___ to speak three languages.", "opts": ["will can", "will be able", "am able", "will able"], "ans": 1, "why": "will be able to: can не ставится после will (will can ✗)."},
    {"id": "modal-verbs-08", "q": "You ___ have seen him at the party — he was in Berlin that weekend.", "opts": ["couldn't", "mustn't", "shouldn't", "needn't"], "ans": 0, "why": "couldn't have + V3 = не мог видеть (логически невозможно)."},
    {"id": "modal-verbs-09", "q": "I ___ rather stay in tonight than go out.", "opts": ["would", "will", "should", "could"], "ans": 0, "why": "would rather + V = предпочтение."},
    {"id": "modal-verbs-10", "q": "You ___ have bought milk — we already had two bottles.", "opts": ["needn't", "mustn't", "shouldn't", "couldn't"], "ans": 0, "why": "needn't have + V3 = зря сделал (не нужно было, но сделал)."},
  ],
  "word-formation":[
    {"id": "word-formation-01", "q": "Her ___ (decide) surprised everyone.", "opts": ["decide", "decision", "decisive", "decidedly"], "ans": 1, "why": "существительное от decide → decision (после притяжательного her нужно noun)."},
    {"id": "word-formation-02", "q": "The film was really ___ (enjoy).", "opts": ["enjoy", "enjoyable", "enjoying", "enjoyment"], "ans": 1, "why": "после be + really нужно прилагательное → enjoyable."},
    {"id": "word-formation-03", "q": "He spoke with great ___ (confident).", "opts": ["confident", "confidence", "confidently", "confiding"], "ans": 1, "why": "после great (прилагательное) нужно существительное → confidence."},
    {"id": "word-formation-04", "q": "The instructions were so ___ (confuse) that nobody could follow them.", "opts": ["confused", "confusing", "confusion", "confuse"], "ans": 1, "why": "-ing описывает то, что вызывает чувство: confusing instructions."},
    {"id": "word-formation-05", "q": "They had a terrible ___ (argue) about money last night.", "opts": ["argue", "argument", "arguing", "arguable"], "ans": 1, "why": "после a terrible нужно существительное → argument."},
    {"id": "word-formation-06", "q": "She is one of the most ___ (success) writers of her generation.", "opts": ["success", "successful", "successfully", "succeed"], "ans": 1, "why": "the most + прилагательное → successful."},
    {"id": "word-formation-07", "q": "It's ___ (possible) to finish this in one day — we need more time.", "opts": ["possible", "impossible", "possibility", "impossibly"], "ans": 1, "why": "по смыслу нужно отрицание: impossible."},
    {"id": "word-formation-08", "q": "The ___ (arrive) of the guests was delayed by the storm.", "opts": ["arrive", "arrival", "arriving", "arriver"], "ans": 1, "why": "существительное от arrive → arrival."},
    {"id": "word-formation-09", "q": "He looked at me ___ (suspicious).", "opts": ["suspicious", "suspicion", "suspiciously", "suspiciousness"], "ans": 2, "why": "описываем глагол looked → наречие suspiciously."},
    {"id": "word-formation-10", "q": "The manager's ___ (explain) was clear and helpful.", "opts": ["explain", "explanation", "explanatory", "explaining"], "ans": 1, "why": "существительное от explain → explanation."},
  ],
  "use-of-english-core":[
    {"id": "use-of-english-core-01", "q": "I'm really looking forward ___ the weekend.", "opts": ["for", "to", "on", "at"], "ans": 1, "why": "look forward to + noun/-ing."},
    {"id": "use-of-english-core-02", "q": "It all depends ___ how much time we have.", "opts": ["of", "on", "from", "with"], "ans": 1, "why": "depend on = зависеть от."},
    {"id": "use-of-english-core-03", "q": "She's very good ___ solving difficult problems.", "opts": ["in", "at", "on", "for"], "ans": 1, "why": "be good at + -ing."},
    {"id": "use-of-english-core-04", "q": "We ran ___ an old friend at the supermarket yesterday.", "opts": ["into", "onto", "over", "through"], "ans": 0, "why": "run into sb = случайно встретить."},
    {"id": "use-of-english-core-05", "q": "I can't put ___ with this noise any longer.", "opts": ["up", "on", "off", "in"], "ans": 0, "why": "put up with sth = терпеть."},
    {"id": "use-of-english-core-06", "q": "There's no point ___ worrying about it now.", "opts": ["to", "in", "for", "of"], "ans": 1, "why": "there's no point in + -ing."},
    {"id": "use-of-english-core-07", "q": "I'd rather you ___ tell anyone about it.", "opts": ["don't", "didn't", "won't", "not to"], "ans": 1, "why": "I'd rather + you + Past Simple (о действии другого человека)."},
    {"id": "use-of-english-core-08", "q": "___ working very hard, he still failed the exam.", "opts": ["Despite", "Although", "However", "Because of"], "ans": 0, "why": "despite + noun/-ing; although + целое предложение (подлежащее + сказуемое)."},
    {"id": "use-of-english-core-09", "q": "Hardly ___ I got home when the phone rang.", "opts": ["had", "have", "did", "was"], "ans": 0, "why": "Hardly + had + подлежащее + V3 … when … — инверсия."},
    {"id": "use-of-english-core-10", "q": "I need to ___ an appointment with the dentist.", "opts": ["do", "make", "take", "give"], "ans": 1, "why": "устойчивое сочетание: make an appointment."},
  ],
};

const ALL=[];
TOPICS.forEach(function (t) {
  (BANK[t.id] || []).forEach(function (q) { ALL.push(Object.assign({ topic: t.id }, q)); });
});

const API=Object.freeze({ TOPICS: TOPICS, BANK: BANK, ALL: ALL });
if (typeof window !== "undefined") { window.PRACTICE_CONTENT = API; }
if (typeof module !== "undefined" && module.exports) { module.exports = API; }
})();
