(function () {
  "use strict";

  const CATEGORIES = [
    {
      id: "everyday",
      title: "Everyday Slang",
      description: "Повседневные разговорные выражения",
      entries: [
        {
          id: "whats-up",
          phrase: "What's up?",
          neutral: "How are you? / What's new?",
          meaning: "Как дела? Что нового?",
          register: "casual",
          region: "all",
          useWhen: "Приветствие знакомому или другу.",
          avoidWhen: "На собеседовании, в деловом письме, при первом знакомстве с преподавателем.",
          example: { slang: "Hey, what's up?", neutral: "Hello, how are you?" }
        },
        {
          id: "hang-out",
          phrase: "hang out",
          neutral: "spend time together",
          meaning: "тусоваться, проводить время вместе",
          register: "casual",
          region: "all",
          useWhen: "Рассказать о досуге с друзьями.",
          avoidWhen: "В официальном тексте или на экзамене.",
          example: { slang: "Let's hang out this weekend.", neutral: "Let's spend time together this weekend." }
        },
        {
          id: "starving",
          phrase: "I'm starving",
          neutral: "I'm very hungry",
          meaning: "очень голоден",
          register: "casual",
          region: "all",
          useWhen: "Разговор с друзьями о еде.",
          avoidWhen: "В формальной ситуации, например у врача.",
          example: { slang: "I'm starving! Let's eat.", neutral: "I'm very hungry. Let's eat." }
        },
        {
          id: "long-story-short",
          phrase: "Long story short",
          neutral: "In short",
          meaning: "короче говоря",
          register: "casual",
          region: "all",
          useWhen: "Когда пересказываешь длинную историю в общих чертах.",
          avoidWhen: "В письменной работе.",
          example: { slang: "Long story short, I missed the train.", neutral: "In short, I missed the train." }
        },
        {
          id: "no-biggie",
          phrase: "No biggie",
          neutral: "It's not a big deal",
          meaning: "ерунда, не проблема",
          register: "casual",
          region: "us",
          useWhen: "Ответ на извинение в неформальном общении.",
          avoidWhen: "В деловой переписке.",
          example: { slang: "Sorry I'm late. No biggie.", neutral: "Sorry I'm late. It's not a big deal." }
        }
      ]
    },
    {
      id: "shortened",
      title: "Shortened Forms",
      description: "gonna, wanna, gotta и другие сокращённые формы",
      entries: [
        {
          id: "gonna",
          phrase: "gonna",
          neutral: "going to",
          meaning: "собираюсь / будет",
          register: "informal",
          region: "all",
          useWhen: "В устной речи и в неформальной переписке.",
          avoidWhen: "В письме, на экзамене и в формальной речи. Пишем going to.",
          example: { slang: "I'm gonna call you later.", neutral: "I'm going to call you later." }
        },
        {
          id: "wanna",
          phrase: "wanna",
          neutral: "want to",
          meaning: "хочу",
          register: "informal",
          region: "all",
          useWhen: "В устной речи с друзьями.",
          avoidWhen: "В официальном письме и в заданиях на грамматику.",
          example: { slang: "I wanna grab a coffee.", neutral: "I want to grab a coffee." }
        },
        {
          id: "gotta",
          phrase: "gotta",
          neutral: "have got to / have to",
          meaning: "должен / надо",
          register: "informal",
          region: "all",
          useWhen: "Когда нужно сказать «мне пора» или «я должен» в разговоре.",
          avoidWhen: "В письменных текстах и в формальных правилах.",
          example: { slang: "I gotta go.", neutral: "I have to go." }
        },
        {
          id: "gimme",
          phrase: "gimme",
          neutral: "give me",
          meaning: "дай мне",
          register: "very-informal",
          region: "all",          useWhen: "Очень неформальная речь между близкими людьми.",
          avoidWhen: "Почти везде, кроме дружеской болтовни.",
          example: { slang: "Gimme a minute.", neutral: "Give me a minute." }
        },
        {
          id: "lemme",
          phrase: "lemme",
          neutral: "let me",
          meaning: "дай мне / позволь мне",
          register: "very-informal",
          region: "all",
          useWhen: "В устной речи, например «Lemme check».",
          avoidWhen: "В письме и в формальной речи.",
          example: { slang: "Lemme check.", neutral: "Let me check." }
        },
        {
          id: "kinda",
          phrase: "kinda",
          neutral: "kind of / a bit",
          meaning: "как бы, немного",
          register: "informal",
          region: "all",
          useWhen: "Смягчить мнение в разговоре.",
          avoidWhen: "В аргументированном эссе или официальном отчёте.",
          example: { slang: "It's kinda boring.", neutral: "It's a bit boring." }
        }
      ]
    },
    {
      id: "casual",
      title: "Casual Phrases",
      description: "Неформальные фразы и реакции",
      entries: [
        {
          id: "sounds-good",
          phrase: "Sounds good",
          neutral: "That's fine / I agree",
          meaning: "звучит хорошо, я за",
          register: "casual",
          region: "all",
          useWhen: "Согласиться с планом.",
          avoidWhen: "Когда нужно формально подтвердить условия.",
          example: { slang: "Sounds good, see you at seven.", neutral: "That's fine, see you at seven." }
        },
        {
          id: "fair-enough",
          phrase: "Fair enough",
          neutral: "I understand, that's reasonable",
          meaning: "ну ладно, справедливо",
          register: "casual",
          region: "all",
          useWhen: "Принять чужое объяснение, даже если не полностью согласен.",
          avoidWhen: "В формальной дискуссии, где нужна аргументация.",
          example: { slang: "Fair enough, we'll do it your way.", neutral: "That's reasonable, we'll do it your way." }
        },
        {
          id: "my-bad",
          phrase: "My bad",
          neutral: "I'm sorry, it was my mistake",
          meaning: "моя вина, извини",
          register: "casual",
          region: "all",
          useWhen: "Небольшая ошибка среди знакомых.",
          avoidWhen: "Серьёзные извинения или деловая ситуация.",
          example: { slang: "Oops, my bad!", neutral: "Oops, I'm sorry. That was my mistake." }
        },
        {
          id: "no-worries",
          phrase: "No worries",
          neutral: "It's fine / Don't worry about it",
          meaning: "не переживай",
          register: "casual",
          region: "all",
          useWhen: "Успокоить собеседника в неформальной беседе.",
          avoidWhen: "Когда нужно вежливо и формально отреагировать на жалобу.",
          example: { slang: "No worries, I'll handle it.", neutral: "Don't worry, I'll take care of it." }
        },
        {
          id: "not-gonna-lie",
          phrase: "Not gonna lie",
          neutral: "To be honest",
          meaning: "честно говоря",
          register: "casual",
          region: "all",
          useWhen: "Перед честным, иногда неприятным мнением среди друзей.",
          avoidWhen: "В формальной речи и в письме.",
          example: { slang: "Not gonna lie, the film was boring.", neutral: "To be honest, the film was boring." }
        }
      ]
    },
    {
      id: "internet",
      title: "Internet Slang",
      description: "Выражения из переписок и интернета",
      entries: [
        {
          id: "lol",
          phrase: "lol",
          neutral: "That's funny",
          meaning: "смешно (часто лёгкая реакция, а не реальный смех)",
          register: "very-informal",
          region: "all",
          useWhen: "В личной переписке, чтобы показать лёгкую реакцию.",
          avoidWhen: "В деловых сообщениях и письмах.",          example: { slang: "That's so unexpected, lol.", neutral: "That's so unexpected, that's funny." }
        },
        {
          id: "omg",
          phrase: "omg",
          neutral: "Oh my God / Wow",
          meaning: "ого, ничего себе",
          register: "very-informal",
          region: "all",
          useWhen: "Эмоциональная реакция в переписке.",
          avoidWhen: "В формальном тексте.",
          example: { slang: "omg, congrats!", neutral: "Oh my God, congratulations!" }
        },
        {
          id: "tbh",
          phrase: "tbh",
          neutral: "To be honest",
          meaning: "честно говоря",
          register: "very-informal",
          region: "all",
          useWhen: "В переписке и в комментариях.",
          avoidWhen: "В письменных заданиях и официальных текстах.",
          example: { slang: "tbh, I don't mind.", neutral: "To be honest, I don't mind." }
        },
        {
          id: "imo",
          phrase: "imo",
          neutral: "In my opinion",
          meaning: "по-моему",
          register: "very-informal",
          region: "all",
          useWhen: "Короткое мнение в переписке или в обсуждении.",
          avoidWhen: "В эссе и на экзамене.",
          example: { slang: "imo, it's worth it.", neutral: "In my opinion, it's worth it." }
        },
        {
          id: "ngl",
          phrase: "ngl",
          neutral: "Not gonna lie / To be honest",
          meaning: "если честно",
          register: "very-informal",
          region: "all",
          useWhen: "В переписке с друзьями.",
          avoidWhen: "В формальной речи.",
          example: { slang: "ngl, I'm impressed.", neutral: "To be honest, I'm impressed." }
        },
        {
          id: "fr",
          phrase: "fr",
          neutral: "For real / Seriously",
          meaning: "серьёзно, правда",
          register: "very-informal",
          region: "all",
          useWhen: "Подтвердить мысль в переписке.",
          avoidWhen: "В письменных заданиях и формальных ответах.",
          example: { slang: "That was the best pizza fr.", neutral: "That was honestly the best pizza." }
        }
      ]
    },
    {
      id: "texting",
      title: "Texting",
      description: "Сокращения и выражения для сообщений",
      entries: [
        {
          id: "u",
          phrase: "u",
          neutral: "you",
          meaning: "ты / вы",
          register: "very-informal",
          region: "all",
          useWhen: "Короткие сообщения друзьям.",
          avoidWhen: "Любое письмо, резюме и формальная переписка.",
          example: { slang: "r u free later?", neutral: "Are you free later?" }
        },
        {
          id: "ur",
          phrase: "ur",
          neutral: "your / you're",
          meaning: "твой / ты есть",
          register: "very-informal",
          region: "all",
          useWhen: "Только в очень быстрых сообщениях.",
          avoidWhen: "Всё, что оценивается: диктант, эссе, письмо. Путаница your/you're здесь особенно заметна.",
          example: { slang: "ur late", neutral: "You're late." }
        },
        {
          id: "pls",
          phrase: "pls / plz",
          neutral: "please",
          meaning: "пожалуйста",
          register: "very-informal",
          region: "all",
          useWhen: "В короткой переписке.",
          avoidWhen: "В письмах и вежливых просьбах начальнику или преподавателю.",
          example: { slang: "pls send it", neutral: "Please send it." }
        },
        {
          id: "thx",
          phrase: "thx",
          neutral: "thanks",
          meaning: "спасибо",
          register: "very-informal",
          region: "all",
          useWhen: "В личных сообщениях.",
          avoidWhen: "В деловой переписке.",
          example: { slang: "thx!", neutral: "Thank you!" }
        },
        {
          id: "np",
          phrase: "np",
          neutral: "No problem",
          meaning: "без проблем",
          register: "very-informal",
          region: "all",
          useWhen: "Ответ на «спасибо» в переписке.",          avoidWhen: "В формальной речи.",
          example: { slang: "np, see you!", neutral: "No problem, see you!" }
        },
        {
          id: "omw",
          phrase: "omw",
          neutral: "On my way",
          meaning: "уже в пути",
          register: "very-informal",
          region: "all",
          useWhen: "Сообщить, что уже выехал.",
          avoidWhen: "В письменных текстах.",
          example: { slang: "omw, 5 min", neutral: "I'm on my way, five minutes." }
        }
      ]
    },
    {
      id: "reactions",
      title: "Reactions & Emotions",
      description: "Как естественно выражать эмоции",
      entries: [
        {
          id: "so-done",
          phrase: "I'm so done",
          neutral: "I'm exhausted / I can't deal with this anymore",
          meaning: "с меня хватит, я вымотан",
          register: "casual",
          region: "all",
          useWhen: "Передать усталость или раздражение от ситуации.",
          avoidWhen: "В официальном разговоре с руководителем.",
          example: { slang: "I'm so done with this project.", neutral: "I'm exhausted by this project." }
        },
        {
          id: "over-it",
          phrase: "I'm over it",
          neutral: "I'm no longer upset about it",
          meaning: "я уже не переживаю",
          register: "casual",
          region: "all",
          useWhen: "Сказать, что обида или переживание прошли.",
          avoidWhen: "В формальном письме.",
          example: { slang: "It's fine, I'm over it.", neutral: "It's fine, I'm no longer upset about it." }
        },
        {
          id: "thats-wild",
          phrase: "That's wild",
          neutral: "That's surprising / incredible",
          meaning: "вот это да, ну и дела",
          register: "casual",
          region: "us",
          useWhen: "Реакция на неожиданную новость.",
          avoidWhen: "Когда нужна нейтральная оценка.",
          example: { slang: "He quit his job? That's wild.", neutral: "He quit his job? That's surprising." }
        },
        {
          id: "cant-even",
          phrase: "I can't even",
          neutral: "I'm overwhelmed / It's too much",
          meaning: "я в шоке, не могу подобрать слов",
          register: "very-informal",
          region: "all",
          useWhen: "Эмоциональная реакция в переписке, часто с преувеличением.",
          avoidWhen: "Когда нужно спокойно объяснить проблему.",
          example: { slang: "The traffic today... I can't even.", neutral: "The traffic today was overwhelming." }
        },
        {
          id: "stoked",
          phrase: "I'm stoked",
          neutral: "I'm very excited",
          meaning: "я в восторге",
          register: "casual",
          region: "us",
          useWhen: "Выразить сильное предвкушение.",
          avoidWhen: "В официальном ответе.",
          example: { slang: "I'm stoked for the trip!", neutral: "I'm very excited about the trip!" }
        },
        {
          id: "bummer",
          phrase: "That's a bummer",
          neutral: "That's disappointing",
          meaning: "обидно, жаль",
          register: "casual",
          region: "us",
          useWhen: "Посочувствовать из-за неудачи.",
          avoidWhen: "В формальном письме.",
          example: { slang: "The concert got cancelled? That's a bummer.", neutral: "The concert got cancelled? That's disappointing." }
        }
      ]
    },
    {
      id: "american",
      title: "American English",
      description: "Разговорные американские выражения",
      entries: [
        {
          id: "awesome",
          phrase: "awesome",
          neutral: "great / excellent",
          meaning: "классно, отлично",
          register: "casual",
          region: "us",
          useWhen: "Неформальная оценка.",
          avoidWhen: "В формальном отзыве, где нужна сдержанная лексика.",
          example: { slang: "The concert was awesome.", neutral: "The concert was excellent." }
        },
        {
          id: "dude",
          phrase: "dude",
          neutral: "friend",          meaning: "чувак, приятель",
          register: "very-informal",
          region: "us",
          useWhen: "Обращение к близкому другу.",
          avoidWhen: "С незнакомыми людьми и в деловой среде.",
          example: { slang: "Dude, you're late!", neutral: "Hey, you're late!" }
        },
        {
          id: "buddy",
          phrase: "buddy",
          neutral: "friend",
          meaning: "приятель, дружище",
          register: "casual",
          region: "us",
          useWhen: "Дружеское обращение.",
          avoidWhen: "В официальной ситуации.",
          example: { slang: "Thanks, buddy.", neutral: "Thank you, my friend." }
        },
        {
          id: "gotcha",
          phrase: "gotcha",
          neutral: "I understand",
          meaning: "понял",
          register: "informal",
          region: "us",
          useWhen: "Подтвердить, что понял инструкцию.",
          avoidWhen: "В формальном письме.",
          example: { slang: "Gotcha, I'll call you.", neutral: "I understand, I'll call you." }
        },
        {
          id: "hit-me-up",
          phrase: "hit me up",
          neutral: "contact me",
          meaning: "напиши мне / звони",
          register: "casual",
          region: "us",
          useWhen: "Попросить связаться в неформальной обстановке.",
          avoidWhen: "В деловом письме.",
          example: { slang: "Hit me up when you're free.", neutral: "Contact me when you're free." }
        }
      ]
    },
    {
      id: "british",
      title: "British English",
      description: "Разговорные британские выражения",
      entries: [
        {
          id: "cheers",
          phrase: "cheers",
          neutral: "thank you / goodbye",
          meaning: "спасибо / пока",
          register: "casual",
          region: "uk",
          useWhen: "Благодарность или прощание в неформальной обстановке.",
          avoidWhen: "В формальном письме.",
          example: { slang: "Cheers for the lift!", neutral: "Thank you for the lift!" }
        },
        {
          id: "mate",
          phrase: "mate",
          neutral: "friend",
          meaning: "приятель, друг",
          register: "casual",
          region: "uk",
          useWhen: "Дружеское обращение.",
          avoidWhen: "В официальной ситуации.",
          example: { slang: "All right, mate?", neutral: "Hello, how are you, my friend?" }
        },
        {
          id: "brilliant",
          phrase: "brilliant",
          neutral: "excellent",
          meaning: "отлично, здорово",
          register: "casual",
          region: "uk",
          useWhen: "Неформальная похвала.",
          avoidWhen: "В строгом отзыве.",
          example: { slang: "That's brilliant news!", neutral: "That's excellent news!" }
        },
        {
          id: "knackered",
          phrase: "knackered",
          neutral: "exhausted",
          meaning: "очень устал",
          register: "very-informal",
          region: "uk",
          useWhen: "Рассказать о сильной усталости друзьям.",
          avoidWhen: "В деловом разговоре.",
          example: { slang: "I'm knackered after work.", neutral: "I'm exhausted after work." }
        },
        {
          id: "chuffed",
          phrase: "I'm chuffed",
          neutral: "I'm very pleased",
          meaning: "я очень доволен",
          register: "casual",
          region: "uk",
          useWhen: "Рассказать о приятном результате.",
          avoidWhen: "В официальном письме.",
          example: { slang: "I'm chuffed with my results.", neutral: "I'm very pleased with my results." }
        },
        {
          id: "fancy-a-cuppa",
          phrase: "Fancy a cuppa?",
          neutral: "Would you like a cup of tea?",
          meaning: "Хочешь чаю?",
          register: "casual",
          region: "uk",
          useWhen: "Предложить чай в гостях или дома.",
          avoidWhen: "В формальной ситуации.",
          example: { slang: "Fancy a cuppa?", neutral: "Would you like a cup of tea?" }
        }
      ]
    }
  ];

  window.SLANG_CONTENT = {    version: 1,
    categories: CATEGORIES
  };
})();
