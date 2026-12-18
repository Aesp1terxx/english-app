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
  ];
})();
