(function () {
  "use strict";

  const task = (id, level, type, prompt, answer, explanation, mistakeReason, extra = {}) => ({
    id,
    level,
    type,
    prompt,
    answer,
    explanation,
    mistakeReason,
    ...extra
  });

  const topic = (id, title, category, questions) => ({
    id,
    title,
    category,
    questions
  });

  window.PRACTICE_PACKS = [{
    id: "b1-b2-core",
    version: 1,
    topics: [
      topic("tenses", "Tenses", "grammar", [
        task("tenses-b1-choice", "B1", "multiple-choice", "I ___ her since we were at school.", "have known", "Глагол know обычно не употребляется в длительной форме. Since обозначает период от прошлого до настоящего, поэтому нужен Present Perfect.", "После since здесь требуется Present Perfect; форма have been knowing не подходит для stative verb.", { options: ["know", "knew", "have known", "am knowing"] }),
        task("tenses-b1-gap", "B1", "gap-filling", "At eight o'clock last night, we ___ dinner.", "were having", "Past Continuous описывает действие, которое было в процессе в определённый момент в прошлом.", "Past Simple обычно обозначает завершённое событие, а не действие в процессе в указанное время.", { answers: ["were having"] }),
        task("tenses-b1plus-error", "B1+", "error-correction", "Correct the one tense mistake: I am working at this company since May.", "I have been working at this company since May.", "Since May задаёт период, начавшийся в прошлом и продолжающийся сейчас: Present Perfect Continuous.", "Present Continuous не сочетается с периодом, начинающимся в прошлом с since.", { answers: ["I have worked at this company since May."] }),
        task("tenses-b2-transform", "B2", "sentence-transformation", "Rewrite using SINCE: We last saw each other in 2022.", "We haven't seen each other since 2022.", "Конструкция haven't seen ... since передаёт период от последней встречи до настоящего момента.", "Не используйте Past Simple с since, когда действие не происходило с указанного момента до сих пор.", { keyword: "SINCE", answers: ["We have not seen each other since 2022."] })
      ]),
      topic("conditionals", "Conditionals", "grammar", [
        task("conditionals-b1-choice", "B1", "multiple-choice", "If it ___ tomorrow, we'll have the picnic indoors.", "rains", "В First Conditional после if используется Present Simple, а в главной части — will + infinitive.", "После if в условии о будущем обычно не ставится will.", { options: ["will rain", "rains", "would rain", "rained"] }),
        task("conditionals-b1-gap", "B1", "gap-filling", "If I ___ (have) more free time, I would learn Italian.", "had", "Second Conditional: if + Past Simple, would + infinitive. Форма относится к воображаемой ситуации в настоящем.", "Форма have не согласуется с конструкцией would learn в Second Conditional.", { answers: ["had"] }),
        task("conditionals-b1plus-error", "B1+", "error-correction", "Correct the one mistake: If I will see Sam, I'll give him your message.", "If I see Sam, I'll give him your message.", "В First Conditional в придаточной части с if употребляется Present Simple.", "Will в if-clause часто ошибочно ставят потому, что речь идёт о будущем.", { answers: ["If I see Sam, I will give him your message."] }),
        task("conditionals-b2-transform", "B2", "sentence-transformation", "Rewrite using IF: I didn't take a map, so I got lost.", "If I had taken a map, I wouldn't have got lost.", "Это Third Conditional: if + Past Perfect описывает нереальное условие в прошлом; would have + V3 — его результат.", "Не смешивайте реальное прошедшее событие с формой Second Conditional.", { keyword: "IF", answers: ["If I had taken a map, I would not have got lost.", "If I had taken a map, I wouldn't have gotten lost.", "If I had taken a map, I would not have gotten lost."] })
      ]),
      topic("passive-voice", "Passive Voice", "grammar", [
        task("passive-b1-choice", "B1", "multiple-choice", "The first modern Olympic Games ___ in Athens in 1896.", "were held", "Для Passive Voice используйте be + past participle. Здесь требуется Past Simple Passive во множественном числе.", "Вариант с held без вспомогательного be является активной формой и не подходит к подлежащему the Games.", { options: ["held", "were held", "have held", "are holding"] }),
        task("passive-b1-gap", "B1", "gap-filling", "All the invitations ___ (send) yesterday.", "were sent", "Past Simple Passive образуется как was/were + V3. Подлежащее invitations стоит во множественном числе.", "Не забудьте форму be и используйте третью форму send — sent.", { answers: ["were sent"] }),
        task("passive-b1plus-error", "B1+", "error-correction", "Correct the one mistake: The results announced yesterday.", "The results were announced yesterday.", "Для пассивного Past Simple нужен вспомогательный глагол were перед V3 announced.", "В английском нельзя образовать эту пассивную форму только причастием без be.", { answers: ["The results were announced yesterday."] }),
        task("passive-b2-transform", "B2", "sentence-transformation", "Rewrite in the passive using BEING: They are repairing the road this week.", "The road is being repaired this week.", "Present Continuous Passive образуется как am/is/are being + V3.", "Не опускайте being: без него пропадает значение действия, происходящего сейчас.", { keyword: "BEING", answers: ["The road is being repaired this week by them."] })
      ]),
      topic("gerund-infinitive", "Gerund and Infinitive", "grammar", [
        task("gerund-b1-choice", "B1", "multiple-choice", "Maya enjoys ___ novels in English before bed.", "reading", "После enjoy используется герундий — глагол с окончанием -ing.", "После enjoy не ставится to + infinitive.", { options: ["read", "to read", "reading", "reads"] }),
        task("gerund-b1-gap", "B1", "gap-filling", "Leo decided ___ (apply) for the course.", "to apply", "После decide используется to + infinitive.", "Не путайте decide to do с глаголами, после которых нужен герундий, например enjoy doing.", { answers: ["to apply"] }),
        task("gerund-b1plus-error", "B1+", "error-correction", "Correct the one mistake: We look forward to meet your team.", "We look forward to meeting your team.", "В look forward to слово to — предлог, поэтому после него используется герундий.", "Не всякое to перед глаголом является частью инфинитива.", { answers: ["We look forward to meeting your team.", "We look forward to meeting the team."] }),
        task("gerund-b2-transform", "B2", "sentence-transformation", "Rewrite using REGRETTED: She was sorry that she hadn't attended the lecture.", "She regretted not attending the lecture.", "Regret + gerund выражает сожаление о действии в прошлом; not attending соответствует hadn't attended.", "После regretted в этом значении используется герундий, а не to attend.", { keyword: "REGRETTED", answers: ["She regretted not having attended the lecture."] })
      ]),
      topic("modal-verbs", "Modal Verbs", "grammar", [
        task("modals-b1-choice", "B1", "multiple-choice", "In this building, visitors ___ show their ID at reception; it is a rule.", "must", "Must выражает обязательное требование. После модального глагола используется инфинитив без to.", "Не добавляйте окончание -s к основному глаголу после must.", { options: ["must", "must to", "musts", "should to"] }),
        task("modals-b1-gap", "B1", "gap-filling", "You ___ (not / have to) bring any food; lunch is provided.", "don't have to", "Don't have to означает отсутствие необходимости. Это не запрет.", "Mustn't означало бы «нельзя», а здесь говорится, что действие необязательно.", { answers: ["don't have to", "do not have to"] }),
        task("modals-b1plus-error", "B1+", "error-correction", "Correct the one mistake: You mustn't have bought any milk; there's plenty in the fridge.", "You needn't have bought any milk; there's plenty in the fridge.", "Needn't have + V3 означает, что действие произошло, но оказалось ненужным.", "Mustn't have обычно не выражает ненужное совершённое действие; mustn't означает запрет.", { answers: ["You need not have bought any milk; there's plenty in the fridge."] }),
        task("modals-b2-transform", "B2", "sentence-transformation", "Rewrite using NEEDN'T: Mia booked a taxi, but it wasn't necessary because I drove her.", "Mia needn't have booked a taxi; I drove her.", "Needn't have + V3 показывает, что Mia заказала такси, но в этом не было необходимости.", "Don't need to относится к необходимости в настоящем или будущем и не передаёт тот же смысл о завершённом действии.", { keyword: "NEEDN'T", answers: ["Mia need not have booked a taxi; I drove her."] })
      ]),
      topic("articles-prepositions", "Articles and Prepositions", "grammar", [
        task("articles-b1-choice", "B1", "multiple-choice", "Our train arrives ___ Platform 4 at 6:15.", "at", "С конкретным номером платформы обычно используется предлог at.", "On чаще используется с поверхностью или названием транспорта, но не с номером платформы в этой конструкции.", { options: ["at", "in", "on", "to"] }),
        task("articles-b1-article-choice", "B1", "multiple-choice", "My cousin is ___ architect in a small design firm.", "an", "Перед architect ставится an: слово начинается с гласного звука /ɑː/.", "Артикль выбирается по первому звуку следующего слова, а не только по написанию.", { options: ["a", "an", "the", "no article"] }),
        task("articles-b1-gap", "B1", "gap-filling", "Ella is interested ___ learning about marine life.", "in", "Устойчивое сочетание: be interested in something или doing something.", "Не переносите предлог из родного языка: после interested нужен in.", { answers: ["in"] }),
        task("articles-b1plus-error", "B1+", "error-correction", "Correct the one mistake: We discussed about the new schedule after lunch.", "We discussed the new schedule after lunch.", "Глагол discuss употребляется непосредственно с дополнением, без about.", "About ошибочно добавляют по аналогии с talk about.", { answers: ["We discussed the new schedule after lunch."] }),
        task("articles-b2-transform", "B2", "sentence-transformation", "Rewrite using FOR: The last time I went to a concert was two years ago.", "I haven't been to a concert for two years.", "Present Perfect с for описывает период, в течение которого событие не происходило.", "Не используйте Past Simple с for, когда период продолжается до настоящего момента.", { keyword: "FOR", answers: ["I have not been to a concert for two years."] })
      ]),
      topic("word-formation", "Word Formation", "vocabulary", [
        task("word-formation-b1", "B1", "word-formation", "The guide gave us a ___ explanation of the route. (USE)", "useful", "Нужно прилагательное после a и перед существительным explanation. Useful образовано от use.", "Use — существительное или глагол; здесь нужна форма-прилагательное.", { baseWord: "USE", answers: ["useful"] }),
        task("word-formation-b1plus", "B1+", "word-formation", "We were impressed by her ___ to solve the problem quickly. (ABLE)", "ability", "После her нужна форма существительного: ability.", "Able — прилагательное, а в этой позиции после притяжательного местоимения требуется существительное.", { baseWord: "ABLE", answers: ["ability"] }),
        task("word-formation-b2", "B2", "word-formation", "The new system should ___ the process for staff. (SIMPLE)", "simplify", "После should требуется базовая форма глагола. Simplify означает «упростить».", "Simple — прилагательное; в этой конструкции нужен глагол.", { baseWord: "SIMPLE", answers: ["simplify"] }),
        task("word-formation-b2-error", "B2", "error-correction", "Correct the word-form mistake: The instructions were confusion, so we asked for help.", "The instructions were confusing, so we asked for help.", "Confusing описывает инструкции, которые вызывают замешательство. Confused описывало бы чувства людей.", "Confusion — существительное, поэтому оно не может здесь заменить прилагательное.", { answers: ["The instructions were confusing, so we asked for help."] })
      ]),
      topic("phrasal-verbs", "Phrasal Verbs", "vocabulary", [
        task("phrasal-b1-choice", "B1", "multiple-choice", "We had to ___ the meeting until Friday because the manager was ill.", "put off", "Put off означает отложить событие или действие на более позднее время.", "Put out означает потушить или выпустить, а не перенести встречу.", { options: ["put off", "put out", "put up", "put on"] }),
        task("phrasal-b1plus-gap", "B1+", "gap-filling", "Could you ___ this word ___ in a dictionary?", "look up", "Look up a word означает найти его значение в справочнике. Частицы разделяют глагол и дополнение this word.", "Look for означает искать, но в данном предложении требуется найти информацию о слове.", { answers: ["look up"], displayAnswer: "look this word up" }),
        task("phrasal-b2-error", "B2", "error-correction", "Correct the one mistake: We ran out the printer paper during the exam.", "We ran out of printer paper during the exam.", "Устойчивый фразовый глагол — run out of something, «что-то закончилось».", "После run out в значении «закончиться» перед предметом нужен предлог of.", { answers: ["We ran out of the printer paper during the exam."] }),
        task("phrasal-b2-transform", "B2", "sentence-transformation", "Rewrite using CARRY: Please continue working while I answer this call.", "Please carry on working while I answer this call.", "Carry on doing something означает продолжать делать что-либо.", "После carry on используется герундий, а не инфинитив с to.", { keyword: "CARRY", answers: ["Please carry on working while I answer this call."] })
      ]),
      topic("collocations", "Collocations", "vocabulary", [
        task("collocations-b1-choice", "B1", "multiple-choice", "Before accepting the job, take time to ___ a decision.", "make", "В английском говорят make a decision.", "Do a decision — буквальный перенос сочетания из некоторых других языков.", { options: ["make", "do", "take", "build"] }),
        task("collocations-b1plus-gap", "B1+", "gap-filling", "Heavy ___ caused delays on the roads this morning.", "rain", "Heavy rain — устойчивое сочетание для сильного дождя.", "Strong rain понятно, но не является обычным нейтральным сочетанием в английском.", { answers: ["rain"] }),
        task("collocations-b2-error", "B2", "error-correction", "Correct the collocation mistake: I did a mistake when I did my homework.", "I made a mistake when I did my homework.", "В английском говорят make a mistake. Сочетание do homework при этом корректно.", "Вспомогательный глагол do используется с homework, но существительное mistake сочетается с make.", { answers: ["I made a mistake while doing my homework."] }),
        task("collocations-b2-transform", "B2", "sentence-transformation", "Rewrite using MADE: The committee reached a unanimous decision.", "The committee made a unanimous decision.", "Make a decision — нормативное сочетание, сохраняющее смысл исходного предложения.", "Не заменяйте make на do в сочетании со словом decision.", { keyword: "MADE", answers: ["The committee made a unanimous decision."] })
      ]),
      topic("dependent-prepositions", "Dependent Prepositions", "vocabulary", [
        task("dependent-b1-choice", "B1", "multiple-choice", "Nadia is very good ___ explaining difficult ideas clearly.", "at", "После be good в значении «уметь» используется предлог at.", "Good in обычно не используется с герундием в значении навыка.", { options: ["at", "in", "for", "with"] }),
        task("dependent-b1plus-gap", "B1+", "gap-filling", "The team is responsible ___ checking every application.", "for", "Устойчивое сочетание: be responsible for something или doing something.", "Не выбирайте to по аналогии с другими прилагательными; после responsible нужен for.", { answers: ["for"] }),
        task("dependent-b2-error", "B2", "error-correction", "Correct the preposition mistake: Oliver insisted to paying for dinner.", "Oliver insisted on paying for dinner.", "Insist on + gerund означает настаивать на чём-либо.", "После insist в этой конструкции используется on, а не to.", { answers: ["Oliver insisted on paying for dinner."] }),
        task("dependent-b2-gap", "B2", "gap-filling", "The residents complained ___ the noise from the construction site.", "about", "Complain about something означает жаловаться на что-либо.", "Complain to someone используется, когда указывается адресат жалобы; здесь речь о причине.", { answers: ["about"] })
      ]),
      topic("synonyms", "Synonyms", "vocabulary", [
        task("synonyms-b1-choice", "B1", "multiple-choice", "The instructions were vague, so nobody knew exactly what to do. Choose the closest meaning of vague.", "unclear", "Vague означает неясный или недостаточно конкретный; здесь это подтверждает вторая часть предложения.", "Quiet и ordinary не передают значение отсутствия ясности.", { options: ["unclear", "quiet", "ordinary", "polite"] }),
        task("synonyms-b1plus-gap", "B1+", "gap-filling", "Replace VERY INTERESTING with a single adjective: The documentary was very interesting. (CAPTIVATING)", "captivating", "Captivating означает «захватывающий» и естественно описывает документальный фильм.", "Very interesting понятно, но задание просит заменить это сочетание одним более выразительным прилагательным.", { answers: ["captivating"] }),
        task("synonyms-b2-error", "B2", "error-correction", "Correct the imprecise word choice: The service at the hotel was very bad.", "The service at the hotel was very poor.", "Poor — более точный и естественный синоним bad для оценки качества обслуживания.", "Прямой синоним сохраняет смысл, но poor звучит точнее в этом контексте.", { answers: ["The service at the hotel was very poor.", "The hotel service was very poor."] }),
        task("synonyms-b2-transform", "B2", "sentence-transformation", "Rewrite using RELIABLE: You can trust this source of information.", "This is a reliable source of information.", "Reliable означает «надёжный», то есть такой, которому можно доверять.", "Не путайте reliable с available: доступность не гарантирует надёжность.", { keyword: "RELIABLE", answers: ["This source of information is reliable."] })
      ])
    ]
  }];
})();
