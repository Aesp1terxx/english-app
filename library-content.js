(function () {
  "use strict";

  // Каталог юнитов B1 → B2.
  // Каждый юнит: { id, level, title, theory: { rules, examples }, vocab: [{ w, t, ex }], tasks: [topicIds] }.
  // tasks — id тем из window.PRACTICE_PACKS (practice-content.js).
  // Юнит закрывается при точности ≥70% (не меньше 5 ответов) и повторении ≥80% его карточек.
  window.LIBRARY_PACKS = [
    {
      id: "b1-perfect-tenses",
      level: "B1",
      title: "Present Perfect и since / for",
      theory: {
        rules: [
          "Present Perfect = have / has + V3. Связывает прошлое с настоящим.",
          "since + точка во времени (since 2020); for + период (for three years).",
          "С yesterday, ago, last year используется только Past Simple."
        ],
        examples: [
          "I have lived here since 2019.",
          "She has worked in this bank for five years.",
          "I saw him yesterday. ✓  /  I have seen him yesterday. ✗"
        ]
      },
      vocab: [
        { w: "achieve", t: "достигать", ex: "She achieved her goal in May." },
        { w: "improve", t: "улучшать(ся)", ex: "My English has improved a lot this year." },
        { w: "launch", t: "запускать", ex: "The company has launched a new app." },
        { w: "research", t: "исследование", ex: "They have done research on sleep for years." },
        { w: "deadline", t: "срок сдачи", ex: "We have missed the deadline twice." },
        { w: "recently", t: "недавно", ex: "I have recently started running." }
      ],
      tasks: ["tenses"]
    },
    {
      id: "b1-conditionals",
      level: "B1",
      title: "Условные предложения 1 и 2",
      theory: {
        rules: [
          "First Conditional: if + Present Simple, will + V (реальное будущее).",
          "Second Conditional: if + Past Simple, would + V (воображаемая ситуация).",
          "После if не ставим will / would в придаточной части."
        ],
        examples: [
          "If it rains, we will stay at home.",
          "If I had more time, I would learn Italian.",
          "If I will see him, I'll tell him. ✗"
        ]
      },
      vocab: [
        { w: "chance", t: "шанс", ex: "If you apply now, you have a good chance of winning." },
        { w: "afford", t: "позволить себе", ex: "If I had more money, I could afford a holiday." },
        { w: "reward", t: "награда", ex: "If you finish early, you will get a reward." },
        { w: "upgrade", t: "обновить / улучшить", ex: "If the phone breaks, I will upgrade it." },
        { w: "careful", t: "осторожный", ex: "If you are careful, you won't make mistakes." },
        { w: "in advance", t: "заранее", ex: "If you book in advance, the ticket is cheaper." }
      ],
      tasks: ["conditionals"]
    }
    ,
    {
      id: "b1-reported-speech",
      level: "B1",
      title: "Косвенная речь (Reported Speech)",
      theory: {
        rules: [
          "После глагола в прошедшем времени (said, told) время сдвигается назад: am/is → was, will → would, can → could.",
          "Say + (that); tell + человек: He told me that… (но не said me).",
          "Указатели времени меняются: tomorrow → the next day, yesterday → the day before, now → then.",
          "В косвенном вопросе порядок слов прямой, без did / do: She asked where I lived."
        ],
        examples: [
          "“I am tired.” → She said (that) she was tired.",
          "“I will call you tomorrow.” → He said he would call me the next day.",
          "“Where do you live?” → She asked me where I lived.",
          "She asked me where did I live. ✗"
        ]
      },
      vocab: [
        { w: "claim", t: "утверждать", ex: "He claimed that he had never met her." },
        { w: "admit", t: "признавать", ex: "She admitted that she had made a mistake." },
        { w: "insist on", t: "настаивать на", ex: "The manager insisted on finishing the report." },
        { w: "suggest", t: "предлагать", ex: "He suggested going to the cinema." },
        { w: "warn", t: "предупреждать", ex: "They warned us not to travel at night." },
        { w: "reply", t: "отвечать", ex: "She replied that she would think about it." }
      ],
      tasks: ["reported-speech"]
    },
    {
      id: "b1-relative-clauses",
      level: "B1",
      title: "Определительные придаточные (who, which, whose, where)",
      theory: {
        rules: [
          "who — люди, which — предметы, that — и то и другое (только в defining-придаточных).",
          "whose = чей: the woman whose car was stolen.",
          "where — место, when — время: the café where we met.",
          "Если who / which / that — дополнение, его можно опустить: the book (that) I bought.",
          "Non-defining придаточные выделяются запятыми, that в них не используется."
        ],
        examples: [
          "The man who lives next door is a doctor.",
          "The book (that) I bought yesterday is useful.",
          "My sister, who lives in Canada, is visiting us.",
          "The book which I bought it yesterday… ✗"
        ]
      },
      vocab: [
        { w: "neighbour", t: "сосед", ex: "My neighbour, who is a dentist, has a lovely garden." },
        { w: "colleague", t: "коллега", ex: "A colleague whose desk is next to mine speaks four languages." },
        { w: "stolen", t: "украденный", ex: "The car which was stolen has been found." },
        { w: "designer", t: "дизайнер", ex: "I met a designer who works for a big studio." },
        { w: "district", t: "район", ex: "This is the district where I grew up." },
        { w: "useful", t: "полезный", ex: "The app that I use every day is really useful." }
      ],
      tasks: ["relative-clauses"]
    },
    {
      id: "b2-inversion",
      level: "B2",
      title: "Инверсия после отрицательных наречий",
      theory: {
        rules: [
          "После Never, Rarely, Seldom, Hardly, Not only, Little, Only then в начале предложения вспомогательный глагол идёт перед подлежащим.",
          "Hardly had + подлежащее + V3 + when…; No sooner had… than…",
          "Not only + вспомогательный + подлежащее + глагол, but … also…",
          "Если вспомогательного глагола нет, добавляем do / does / did."
        ],
        examples: [
          "Never have I seen such a beautiful sunset.",
          "Hardly had we sat down when the phone rang.",
          "Not only did she pass the exam, but she also got the highest mark.",
          "Never I have seen… ✗"
        ]
      },
      vocab: [
        { w: "seldom", t: "редко", ex: "Seldom do we eat out during the week." },
        { w: "scarcely", t: "едва", ex: "Scarcely had she arrived when the meeting began." },
        { w: "no sooner", t: "как только", ex: "No sooner had he left than it started to rain." },
        { w: "sunset", t: "закат", ex: "Never have I seen such a beautiful sunset." },
        { w: "achievement", t: "достижение", ex: "Rarely does a young player reach such an achievement." },
        { w: "emphasis", t: "акцент", ex: "Inversion adds emphasis to a formal sentence." }
      ],
      tasks: ["inversion"]
    },
    {
      id: "b2-mixed-conditionals",
      level: "B2",
      title: "Смешанные условные предложения",
      theory: {
        rules: [
          "Прошлое условие → настоящий результат: If + Past Perfect, would + V. If I had studied medicine, I would be a doctor now.",
          "Настоящее условие → прошлый результат: If + Past Simple, would have + V3. If I were braver, I would have said no.",
          "Часть if и главная часть могут относиться к разным временным планам.",
          "После if не ставим would, would have."
        ],
        examples: [
          "If I had taken the job, I would be living in Berlin now.",
          "If she were more careful, she wouldn't have lost the keys.",
          "If I would have known… ✗"
        ]
      },
      vocab: [
        { w: "regret", t: "сожалеть", ex: "I regret not taking that job." },
        { w: "opportunity", t: "возможность", ex: "If I had taken the opportunity, my life would be different." },
        { w: "consequence", t: "последствие", ex: "Every decision has a consequence." },
        { w: "decision", t: "решение", ex: "If I had made a different decision, I would be abroad now." },
        { w: "careless", t: "небрежный", ex: "If he weren't so careless, he wouldn't have broken it." },
        { w: "turn out", t: "оказываться", ex: "Things turned out better than I had expected." }
      ],
      tasks: ["mixed-conditionals"]
    },
    {
      id: "b2-articles-advanced",
      level: "B2",
      title: "Артикли: тонкие случаи",
      theory: {
        rules: [
          "Нулевой артикль: с общими понятиями во мн. числе и несчитаемыми (Life is short. Music helps me relax).",
          "the — когда предмет единственный или уже известен: the sun, the report we discussed.",
          "the + прилагательное = группа людей: the rich, the elderly.",
          "Названия: the United States, the Alps, the Thames, но Lake Geneva, Mount Everest, France."
        ],
        examples: [
          "I love music, but I did not like the music at the party.",
          "The elderly need more support.",
          "She lives in the Netherlands, near the Rhine."
        ]
      },
      vocab: [
        { w: "elderly", t: "пожилые", ex: "The elderly often need extra help." },
        { w: "approach", t: "подход", ex: "We need a new approach to the problem." },
        { w: "society", t: "общество", ex: "Society is changing quickly." },
        { w: "environment", t: "окружающая среда", ex: "The environment needs protection." },
        { w: "unemployed", t: "безработный", ex: "The unemployed can get free training." },
        { w: "in particular", t: "в частности", ex: "I like fruit, apples in particular." }
      ],
      tasks: ["articles-advanced"]
    }
  ];
})();
