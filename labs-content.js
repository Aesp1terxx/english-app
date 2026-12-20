(function () {
  "use strict";

  // Контент Writing Lab и Speaking Lab: шкалы оценки, задания, образцы.
  // Движок: labs-engine.js. Здесь только данные — их можно расширять без правки логики.
  //
  // Шкалы оценки одинаковые по структуре (id: task | coherence | lexis | grammar), 0–5 баллов.
  // Дескрипторы заданы для баллов 1, 3 и 5; 2 и 4 — промежуточные.
  //
  // Writing task: { id, level, kind, title, prompt, minWords, maxWords, timeMin, register, points[], linkers[], sample }
  // Speaking prompt: { id, level, title, prompt, points[], must[], timeSec, sample }
  //   must — три обязательные связки; запись «A… B» значит, что в ответе должны быть обе части по порядку.

  window.LABS_CONTENT = {
    version: 1,

    rubrics: {
      writing: [
        { id: "task", title: "Task achievement", ru: "Содержание и задание",
          bands: { 5: "Все пункты задания раскрыты, формат и регистр выдержаны, объём в норме.",
                   3: "Основные пункты есть, но часть пропущена или раскрыта поверхностно; есть отклонения от формата или объёма.",
                   1: "Задание выполнено слабо: тема, формат или объём не соблюдены." } },
        { id: "coherence", title: "Coherence & cohesion", ru: "Связность и структура",
          bands: { 5: "Чёткие абзацы, разнообразные связки, логика читается без усилий.",
                   3: "Общая логика понятна, но связки простые или повторяются, абзацы нечёткие.",
                   1: "Мысли разрознены, связок почти нет, структура не видна." } },
        { id: "lexis", title: "Lexis", ru: "Лексика",
          bands: { 5: "Широкий словарь, уместные коллокации, неточности редки.",
                   3: "Словаря хватает для задачи, но много повторов и простых слов.",
                   1: "Словарь очень ограничен, слова подобраны неточно, это мешает понять текст." } },
        { id: "grammar", title: "Grammar", ru: "Грамматика",
          bands: { 5: "Разнообразные конструкции, ошибки редки и не мешают пониманию.",
                   3: "Простые конструкции верны, в сложных бывают ошибки, смысл понятен.",
                   1: "Ошибки частые, понимание затруднено." } }
      ],
      speaking: [
        { id: "task", title: "Task / topic", ru: "Раскрытие темы",
          bands: { 5: "Все пункты плана раскрыты, есть примеры и детали, время использовано полностью.",
                   3: "Тема раскрыта частично, примеров мало, ответ короче нужного.",
                   1: "Ответ не по теме или слишком короткий." } },
        { id: "coherence", title: "Fluency & coherence", ru: "Беглость и связность",
          bands: { 5: "Ответ связный, все обязательные связки использованы естественно.",
                   3: "Мысль понятна, но связки простые, часть обязательных пропущена.",
                   1: "Ответ состоит из отдельных фраз без связей." } },
        { id: "lexis", title: "Lexis", ru: "Лексика",
          bands: { 5: "Разнообразный словарь, устойчивые выражения, мало повторов.",
                   3: "Достаточно слов для темы, но много повторов.",
                   1: "Словарь очень узкий, приходится обходить тему." } },
        { id: "grammar", title: "Grammar", ru: "Грамматика",
          bands: { 5: "Разные времена и конструкции, ошибки редки.",
                   3: "В простых предложениях ошибок нет, в сложных они есть.",
                   1: "Частые ошибки мешают понять." } }
      ]
    },

    writingTasks: [
      { id: "w-b1-email", level: "B1", kind: "Informal email", title: "Reply to a friend's invitation",
        prompt: "Your English friend Sam has invited you to a concert on Saturday and asked about your weekend plans. Write a reply (80–100 words). Accept or decline, give a reason and suggest another plan.",
        minWords: 80, maxWords: 100, timeMin: 15, register: "informal",
        points: ["Thanks and a reaction to the invitation", "Decline or accept with a reason", "A suggestion for another time or activity", "A friendly closing"],
        linkers: ["but", "so", "because", "How about…?"],
        sample: "Hi Sam,\n\nThanks for your email! The concert sounds great, but I'm afraid I can't come on Saturday because I'm visiting my grandmother. She lives two hours away, so I have to leave early in the morning.\n\nHow about going to the cinema on Sunday instead? There's a new comedy that I would really like to see. We could have pizza before the film if you like.\n\nLet me know what you think, and please say hello to your parents. Write back soon!\n\nBest wishes,\nAnna" },

      { id: "w-b1-opinion", level: "B1", kind: "Opinion paragraph", title: "Mobile phones for ten-year-olds",
        prompt: "Some people think that children should have their own mobile phones from the age of ten. What do you think? Write 100–120 words. Give your opinion, a reason and an example.",
        minWords: 100, maxWords: 120, timeMin: 20, register: "neutral",
        points: ["A clear opinion in the first sentence", "At least one reason", "An example", "A short conclusion"],
        linkers: ["In my opinion", "First of all", "For example", "On the other hand", "To sum up"],
        sample: "In my opinion, children should not have their own mobile phones at the age of ten. First of all, they are too young to use phones responsibly. For example, many ten-year-olds spend hours playing games instead of doing their homework or playing outside.\n\nOn the other hand, a phone can be useful because parents can contact their children when they walk to school. However, a simple phone without internet is enough for this purpose.\n\nTo sum up, I believe that children should wait until they are at least twelve or thirteen. By then they are more mature and can understand the risks of the internet." },

      { id: "w-b1p-foragainst", level: "B1+", kind: "For and against essay", title: "Working from home",
        prompt: "More and more people work from home. Write an essay (120–150 words) about the advantages and disadvantages of this, and give your conclusion.",
        minWords: 120, maxWords: 150, timeMin: 25, register: "neutral",
        points: ["Introduction to the topic", "Advantages (at least two)", "Disadvantages (at least two)", "Conclusion with your view"],
        linkers: ["Firstly", "In addition", "However", "Moreover", "In conclusion"],
        sample: "Nowadays, more and more people work from home. Is this a good idea?\n\nThere are several advantages. Firstly, employees save time and money because they do not have to travel to the office every day. In addition, many people say that they can concentrate better in a quiet place.\n\nHowever, there are also disadvantages. Some workers feel lonely and miss talking to their colleagues. Moreover, it can be difficult to separate work from free time when your office is in your living room.\n\nIn conclusion, working from home suits some people very well, but I think the best solution is a mixture: two or three days at home and the rest in the office. That way, employees can enjoy the benefits of both." },

      { id: "w-b1p-review", level: "B1+", kind: "Review", title: "A restaurant, film or book review",
        prompt: "Write a review (120–150 words) of a restaurant, film or book that you recently enjoyed. Describe it, say what you liked and what you did not like, and say who you would recommend it to.",
        minWords: 120, maxWords: 150, timeMin: 25, register: "neutral",
        points: ["What it is and where / when you experienced it", "What you liked most", "One disadvantage", "Recommendation and rating"],
        linkers: ["What I liked most", "The only disadvantage", "Still", "I would recommend"],
        sample: "Last weekend I had dinner at Café Lumière, a small French restaurant near the river, and I would recommend it to anyone who enjoys good food in a relaxed atmosphere.\n\nThe menu is short but interesting. I ordered the mushroom soup, which was delicious, and then a chicken dish with potatoes and fresh vegetables. The portions were generous, and the waiters were friendly and helpful. What I liked most was the dessert: a warm chocolate cake with ice cream.\n\nThe only disadvantage is the price. A main course costs about twenty euros, so it is not a place for every day. Still, it is perfect for a special occasion. I would give it four stars out of five, and I am sure I will go back soon." },

      { id: "w-b2-complaint", level: "B2", kind: "Formal letter", title: "Letter of complaint",
        prompt: "You bought a laptop online, but it arrived damaged and customer service did not help. Write a formal letter of complaint (140–170 words). Explain the problem, say what you have already done and state what you expect.",
        minWords: 140, maxWords: 170, timeMin: 30, register: "formal",
        points: ["Formal greeting and reason for writing", "Description of the problem", "What you have already done", "What you expect (refund / replacement) and a deadline", "Formal closing"],
        linkers: ["I am writing to", "I would therefore be grateful if", "I enclose", "I look forward to hearing from you"],
        sample: "Dear Sir or Madam,\n\nI am writing to complain about a laptop that I bought from your website on 3 March (order number 48215).\n\nWhen the parcel arrived, I noticed that the screen was cracked and that the packaging had been damaged. I contacted your customer service by phone twice, but on both occasions I was told that someone would call me back, and nobody did.\n\nI would therefore be grateful if you could either replace the laptop or refund the full price of 850 euros as soon as possible. I enclose photographs of the damage and a copy of my receipt.\n\nI have always been satisfied with your products, so I hope that this matter can be resolved quickly. If I do not receive a reply within ten days, I will have to contact a consumer protection organisation.\n\nI look forward to hearing from you.\n\nYours faithfully,\nMaria Kowalski" },

      { id: "w-b2-essay", level: "B2", kind: "Opinion essay", title: "Should university be free?",
        prompt: "Some people believe that university education should be free for everyone. Write an essay (180–220 words) in which you discuss both views and give your own opinion.",
        minWords: 180, maxWords: 220, timeMin: 40, register: "formal",
        points: ["Introduction that names both views", "Arguments for free education", "Arguments against", "Your opinion with a reason", "No contractions, formal style"],
        linkers: ["Supporters argue that", "Moreover", "On the other hand", "In my opinion", "Therefore"],
        sample: "Whether university education should be free is a question that divides many people. In this essay, I will consider both views before giving my own opinion.\n\nSupporters of free education argue that it creates equal opportunities. If tuition fees disappeared, talented students from poorer families would not have to choose between their ambitions and their finances. Moreover, a better-educated population benefits the whole economy, so it can be argued that the state should invest in it.\n\nOn the other hand, critics point out that free education is extremely expensive and that the cost must be paid by taxpayers, including those who never attended university. They also claim that students value their studies more when they contribute to the cost, and that universities may lose quality if their funding depends only on the government.\n\nIn my opinion, the best solution lies somewhere in the middle. Tuition should be free or very cheap for everyone at the start, but graduates who earn high salaries could repay part of the cost later. This system would keep education accessible without placing the entire burden on taxpayers." },

      { id: "w-b2-report", level: "B2", kind: "Report", title: "Improving college sports facilities",
        prompt: "Your college plans to improve its sports facilities. Write a report (150–180 words) for the principal. Describe the current situation, and recommend what the college should do first.",
        minWords: 150, maxWords: 180, timeMin: 30, register: "formal",
        points: ["Headings (Introduction / Current situation / Recommendations / Conclusion)", "Facts from a survey or observation", "Clear recommendations in order of priority", "Impersonal formal style"],
        linkers: ["The aim of this report is to", "Firstly", "Secondly", "I therefore recommend"],
        sample: "Introduction\nThe aim of this report is to recommend how the college should spend its budget for improving the sports facilities. It is based on a survey of one hundred students.\n\nCurrent situation\nMost students said that the gym is too small and that the equipment is old. Many also complained that the changing rooms are in poor condition. Several students also said that there are too few activities for people who do not like team sports. However, the outdoor football pitch received positive comments.\n\nRecommendations\nFirstly, the college should replace the old equipment and extend the gym, as this would benefit the largest number of students. Secondly, the changing rooms should be repaired. If money remains, a small climbing wall could be added, since several students asked for new activities.\n\nConclusion\nInvesting in the gym and the changing rooms would have the greatest positive effect on student satisfaction. I therefore recommend that these two projects are given priority." },

      { id: "w-b2-story", level: "B2", kind: "Story", title: "The midnight phone call",
        prompt: "Write a story (150–180 words) that begins: «When the phone rang at midnight, I knew something was wrong.» Use past tenses and direct speech.",
        minWords: 150, maxWords: 180, timeMin: 30, register: "neutral",
        points: ["Required first sentence", "Narrative tenses (past simple, past continuous, past perfect)", "Direct speech", "A clear ending"],
        linkers: ["By the time", "Then", "As soon as", "Luckily"],
        sample: "When the phone rang at midnight, I knew something was wrong. My brother never called so late, and when I answered, I could hear only the wind and his heavy breathing.\n\n'I need your help,' he said at last. 'The car has broken down on the mountain road, and my phone is nearly dead.'\n\nI grabbed my keys and drove through the dark, wet streets, worrying with every kilometre. By the time I reached the old bridge, it had started to snow. Then I saw a faint light between the trees: it was his torch, waving slowly in the air.\n\nHe was cold and tired, but luckily unhurt. We pushed the car to a safe place, and I gave him my coat and the hot tea that I had brought in a flask. As we drove home, he laughed for the first time that night. 'Next time,' he said, 'I will check the petrol before going anywhere.'" }
    ],

    speakingPrompts: [
      { id: "s-b1-weekend", level: "B1", title: "Your ideal weekend",
        prompt: "Describe your ideal weekend. Say where you are, who you are with and what you do.",
        points: ["Where you are", "Who you are with", "What you do in the morning, afternoon and evening"],
        must: ["First of all", "After that", "That's why"], timeSec: 60,
        sample: "My ideal weekend starts with a long sleep. First of all, I have a big breakfast with my family, and after that we usually go for a walk in the park. In the afternoon I meet my friends, and we play football or go to the cinema. In the evening I like cooking dinner at home. That's why weekends are my favourite time of the week: I can relax and enjoy my free time." },
      { id: "s-b1-helper", level: "B1", title: "A person who helped you",
        prompt: "Talk about a person who helped you in an important moment. Who was it, what did they do and how did you feel?",
        points: ["Who the person is", "What happened", "What they did to help", "How you feel about it now"],
        must: ["To be honest", "For example", "As a result"], timeSec: 60,
        sample: "I want to talk about my teacher, Mr Brown. To be honest, I was afraid of English exams when I was fifteen. He gave me extra lessons, for example, he explained grammar with simple pictures and stories. As a result, I passed the exam with a good mark. I am still very grateful to him because he believed in me when I did not believe in myself." },
      { id: "s-b1-town", level: "B1", title: "Your town: likes and dislikes",
        prompt: "Talk about the town or city where you live. What do you like about it and what would you change?",
        points: ["Where it is", "Two good things", "One thing you would change"],
        must: ["On the one hand… on the other hand", "Besides", "The main reason is that"], timeSec: 60,
        sample: "I live in a medium-sized town near the sea. On the one hand, it is quiet and clean, and the beach is only ten minutes from my house. Besides, people here are friendly. On the other hand, there are not many things to do for young people. The main reason is that the cinema and the sports centre are far from the centre. If I could change one thing, I would build a modern youth club." },
      { id: "s-b1p-tech", level: "B1+", title: "Technology: help or harm?",
        prompt: "Is modern technology more of a help or a harm in our everyday life? Give reasons and examples.",
        points: ["Your general opinion", "A positive example", "A negative example", "Conclusion"],
        must: ["On the one hand… on the other hand", "As a result", "To be honest"], timeSec: 90,
        sample: "Technology is a big part of my life, and I think it is mostly a help. On the one hand, I can talk to my family abroad every day and find any information in seconds. On the other hand, I spend too much time on my phone, and as a result I often go to bed late. To be honest, I sometimes feel that I cannot concentrate for more than ten minutes. So I believe technology is useful, but we have to control it, not the opposite." },
      { id: "s-b1p-decision", level: "B1+", title: "A difficult decision",
        prompt: "Describe a difficult decision you had to make. What were the options, what did you choose and was it the right choice?",
        points: ["The situation", "The options", "Your decision and why", "The result"],
        must: ["At first", "Having said that", "In the end"], timeSec: 90,
        sample: "A few years ago I had to choose between a good job in my city and a university course in another country. At first, I wanted to stay because my friends and family were here. Having said that, I knew the course was a rare chance to learn something new. It was very hard, but in the end I moved abroad. Now I think it was the right decision, although I miss home sometimes." },
      { id: "s-b1p-trip", level: "B1+", title: "A memorable trip",
        prompt: "Talk about a trip that you remember well. Where did you go, who was with you and why was it memorable?",
        points: ["Where and when", "Who you were with", "What happened", "Why you remember it"],
        must: ["What I remember best", "Mind you", "That's why"], timeSec: 90,
        sample: "Two summers ago I went hiking in the mountains with my brother. What I remember best is the view from the top: we could see three lakes and the whole valley. Mind you, the way up was very hard, and it started to rain halfway. We were wet and tired, but we did not give up. That's why this trip is special for me: we proved to ourselves that we can do difficult things together." },
      { id: "s-b1p-hours", level: "B1+", title: "Should people work fewer hours?",
        prompt: "Some countries are experimenting with a four-day working week. Do you think people should work fewer hours?",
        points: ["Your opinion", "A reason", "An example", "A possible problem"],
        must: ["In my opinion", "For instance", "That said"], timeSec: 90,
        sample: "In my opinion, a four-day working week is a good idea. People who rest more are usually more productive. For instance, in some companies that tried it, employees were less stressed and made fewer mistakes. That said, it may not work in every job. Doctors or shop assistants cannot simply stay at home on Fridays, so those companies would need more staff. Overall, I think we should try it where it is possible." },
      { id: "s-b2-social", level: "B2", title: "Social media and teenagers",
        prompt: "Many parents are worried about the influence of social media on teenagers. How serious is the problem and what can be done about it?",
        points: ["How serious the problem is", "Specific risks and benefits", "What parents / schools / companies can do", "Your conclusion"],
        must: ["As far as I can tell", "On the one hand… on the other hand", "In addition"], timeSec: 120,
        sample: "As far as I can tell, the problem is real but sometimes exaggerated. On the one hand, social media can make teenagers anxious because they compare themselves with perfect images online, and it can take hours from sleep and study. On the other hand, it helps shy young people to find friends with the same interests. In addition, many teenagers learn useful skills, for example editing videos or promoting small projects. I think the solution is not to ban it, but to teach young people to use it critically, and to ask companies to limit the most addictive features." },
      { id: "s-b2-city", level: "B2", title: "City or village?",
        prompt: "Would you rather live in a big city or in a village? Compare the two and explain your choice.",
        points: ["Advantages of the city", "Advantages of the village", "Your choice and reasons"],
        must: ["The main reason is that", "Having said that", "As a result"], timeSec: 120,
        sample: "Personally, I would choose a small town close to a big city. The main reason is that I like having a quiet place to live, but I also need good job opportunities and culture. In a big city you can find almost everything, and as a result life is exciting, but it is also noisy, crowded and expensive. Having said that, a village can be lonely, and public transport is often poor. A small town near a city gives me both: a calm home and a short train ride to concerts, museums and work." },
      { id: "s-b2-skill", level: "B2", title: "A skill you would like to learn",
        prompt: "Is there a skill that you would like to learn? Explain why it is important to you and how you would learn it.",
        points: ["The skill", "Why it matters to you", "How you would learn it", "Possible difficulties"],
        must: ["Come to think of it", "For instance", "What I mean is"], timeSec: 120,
        sample: "I would love to learn to play the piano. Come to think of it, I have wanted this since I was a child, but I never had time. Music helps me relax, and what I mean is that playing an instrument would give me a hobby that is completely different from my work. I would start with an online course and one lesson a week with a teacher. The biggest difficulty is regular practice. For instance, I would need at least twenty minutes every day, so I would put it in my calendar like a meeting." },
      { id: "s-b2-phones", level: "B2", title: "Smartphones in schools",
        prompt: "Some countries have banned smartphones in schools. Do you agree with this decision?",
        points: ["Your position", "Arguments for the ban", "Arguments against", "Conclusion"],
        must: ["To be honest", "However", "In conclusion"], timeSec: 120,
        sample: "To be honest, I am in favour of limiting phones in lessons, although not necessarily banning them completely. Students are easily distracted by notifications, and teachers lose a lot of time asking them to put the phones away. However, smartphones can also be useful learning tools, for example for looking up words or taking photos of the board. A total ban is also difficult to control. In conclusion, I would allow phones only when the teacher asks for them, and keep them in bags during the rest of the lesson." },
      { id: "s-b2-ai", level: "B2", title: "AI and the future of work",
        prompt: "How do you think artificial intelligence will change the world of work in the next ten years?",
        points: ["Jobs that may change or disappear", "New opportunities", "What people should do to prepare", "Your overall view"],
        must: ["It seems to me that", "On the other hand", "As a result"], timeSec: 120,
        sample: "It seems to me that artificial intelligence will change almost every office job, but it will not replace people completely. Routine tasks like writing simple reports or sorting data will be automated, and as a result some jobs will disappear. On the other hand, new jobs will appear, for example people who check and improve what the systems produce. To prepare, workers should keep learning, especially skills that machines do not have well: creativity, communication and critical thinking. I am optimistic, but only if companies and governments help people to retrain." }
    ]
  };
})();
