(function () {
  "use strict";

  // Пакет Reading & Listening: 8 текстов + 7 аудио-скриптов, 45 вопросов.
  // Наборы по сложности: *-b1-set, *-b1plus-set, *-b2-set (отдельные темы в списке «Тема»).
  // Каждый вопрос содержит:
  //   evidence — номера сегментов (предложений) текста, где лежит ответ, считая с 0;
  //   subskill — gist | detail | inference | attitude | reference | vocab.
  // Правила для текстов: без десятичных дробей и сокращений с точкой (p.m., Mr.),
  // иначе деление на сегменты разобьёт предложение неверно.

  // Порядок вариантов перемешивается детерминированно по id, чтобы верный ответ
  // не стоял всегда на одной позиции и порядок не менялся между запусками.
  const shuffled = (items, seedText) => {
    let seed = 0;
    for (const ch of seedText) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i -= 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  };

  const mc = (id, level, subskill, source, prompt, answer, options, evidence, explanation, mistakeReason) => ({
    id, level, type: "multiple-choice", subskill, prompt, answer, options: shuffled(options, id), evidence, explanation, mistakeReason, ...source
  });
  const read = text => ({ passage: text });
  const hear = text => ({ audio: text });

  // ---------- READING ----------
  const R1 = read("The city council has opened a new bike lane along Park Road. It connects the railway station with the university, so students can now cycle to class without using the busy main street. The lane is separated from the traffic by a low wall. Last month, more than two thousand people used it every day. The council plans to add lights next year, because the lane is very dark in the evening.");
  const R2 = read("Marta started working at a travel agency in March. At first, she found the job difficult because she had to learn many new computer programs. Her colleagues were very friendly and often stayed after work to help her. Now she enjoys the job, although she still gets tired on Fridays. Next month she will visit Spain for the first time to look at hotels for customers.");
  const R3 = read("Every Saturday morning, a farmers' market takes place in the main square. Local farmers sell fresh vegetables, cheese, bread and honey. Prices are a little higher than in supermarkets, but many customers say the food tastes better. The market opens at eight and closes at one. People who arrive after eleven often find that the most popular products have already sold out.");
  const R4 = read("Since the company allowed staff to work from home two days a week, many employees have reported that they feel less stressed. They save time and money because they do not have to commute every day. However, the managers have noticed that new employees learn more slowly when they are not in the office. As a result, the company now asks new staff to come in all five days during their first three months.");
  const R5 = read("The city museum has decided to open until ten o'clock on Thursdays. The director explained that many people work during the day and cannot visit at the weekend because the museum is too crowded. The first evening was a success: nearly four hundred visitors came, and a small café stayed open for them. Some neighbours, however, complained about the noise outside the building, so the museum has promised to ask visitors to leave quietly.");
  const R6 = read("Language-learning apps have become popular because they are cheap and can be used anywhere. Many users study for only ten minutes a day, and the apps reward them with points for continuing. Teachers say that this is a good way to build a habit, but they warn that apps alone rarely lead to fluent speaking. To improve, learners also need to talk to real people and to read or listen to authentic material.");
  const R7 = read("For decades, the travel industry has encouraged people to see as much as possible in as little time as possible. Recently, however, a growing number of travellers have begun to reject this approach. Advocates of so-called slow travel argue that staying in one place for a week or more allows visitors to understand a community rather than simply photograph it. They also point out that fewer flights and more local transport can reduce the environmental damage caused by tourism. Critics, on the other hand, claim that slow travel is a luxury only available to people with flexible jobs and generous holidays. It is, they say, a fashionable label for something that most workers simply cannot afford.");
  const R8 = read("Open-plan offices were introduced to encourage collaboration, yet several studies suggest that they may achieve the opposite. In one experiment, employees who moved from private rooms to an open space spent about seventy per cent less time in face-to-face conversation. Instead, they sent more emails, apparently to avoid disturbing colleagues or being overheard. The researchers do not conclude that open offices should disappear altogether, but they recommend that companies provide quiet areas where staff can concentrate. Managers who ignore such advice, they warn, risk reducing both productivity and morale.");

  // ---------- LISTENING ----------
  const L1 = hear("Hello Tom, it's Sarah. I'm calling about Saturday. The restaurant is fully booked at seven, so I have reserved a table for eight o'clock instead. Could you tell Ben and Lucy? Also, please remember that Lucy doesn't eat fish. Call me back if the new time is a problem. Bye for now.");
  const L2 = hear("Attention, shoppers. The shop will close in fifteen minutes. Customers with items in their baskets should go to the checkouts on the ground floor. Tomorrow we open at nine as usual, and from Monday there will be a twenty per cent discount on all winter coats. Thank you for shopping with us.");
  const L3 = hear("Good morning. Today will start dry, but clouds will arrive from the west by noon. By three o'clock, heavy rain is expected in most areas, and there may be strong winds on the coast. Tomorrow will be much calmer, with sunshine in the morning and temperatures reaching eighteen degrees. If you are planning to travel today, we recommend leaving before midday.");
  const L4 = hear("I joined the gym in January because my doctor told me to exercise more. At first, I went four times a week, but by March I was only going once. The problem wasn't the price, which is quite reasonable. I simply found the machines boring. Last month a friend persuaded me to try a group class, and now I go to a dance session every Tuesday and Thursday. It's the first form of exercise I have actually enjoyed.");
  const L5 = hear("Welcome to Harlow Castle. The castle was built in the twelfth century and was home to the same family for almost six hundred years. Please note that photographs are allowed in the gardens but not inside the main hall, because flash can damage the paintings. The tour lasts about ninety minutes, and we will finish at the café, where you can use your tickets for a free hot drink.");
  const L6 = hear("I used to think online courses were an inferior substitute for real classrooms. After teaching one for two years, I've changed my mind, though not entirely. The students who do best are those who set a fixed schedule and treat the course like a job. What worries me is the dropout rate: almost half the learners leave within a month, usually because nobody notices when they stop logging in. If universities invested in regular personal contact, I suspect many of those students would stay.");
  const L7 = hear("This week's story comes from a repair café in Leeds, where volunteers fix broken toasters, bikes and clothes for free. The organiser, Mina, told us that the idea isn't just about saving money. Most visitors, she said, arrive expecting to hand over a broken object, but end up learning how to repair it themselves. She admitted that some items can't be fixed because manufacturers make parts impossible to replace. Even so, last year the café kept nearly three tonnes of waste out of landfill, a figure that surprised even the volunteers.");

  const topic = (id, title, category, questions) => ({ id, title, category, questions });

  const pack = {
    id: "b1-b2-reading-listening",
    version: 1,
    topics: [
      topic("reading-b1-set", "Reading · набор B1: бытовые тексты", "reading", [
        mc("rl-r1-q1", "B1", "detail", R1, "What does the new bike lane connect?", "the railway station and the university",
          ["the city centre and a shopping mall", "the railway station and the university", "two city parks", "the university and a hospital"], [1],
          "Второе предложение: the lane connects the railway station with the university.",
          "Park Road — это название улицы, а не место, которое соединяет дорожка."),
        mc("rl-r1-q2", "B1", "detail", R1, "How is the bike lane separated from the traffic?", "by a low wall",
          ["by traffic lights", "by a row of trees", "by a low wall", "by a police officer"], [2],
          "Третье предложение: the lane is separated from the traffic by a low wall.",
          "Не додумывайте защиту дорожки: в тексте названа только низкая стена."),
        mc("rl-r1-q3", "B1", "detail", R1, "Why will the council add lights next year?", "The lane is very dark in the evening.",
          ["Fewer people use the lane than expected.", "The wall is too low.", "The lane is very dark in the evening.", "Students asked for a longer lane."], [4],
          "Последнее предложение: lights будут, because the lane is very dark in the evening.",
          "Версия «мало пользователей» противоречит тексту: дорожкой пользуются более двух тысяч человек в день.")
        ,
        mc("rl-r2-q1", "B1", "detail", R2, "Why did Marta find her job difficult at first?", "She had to learn many new computer programs.",
          ["Her colleagues were unfriendly and refused to help.", "She had to work every weekend and some evenings.", "She had to learn many new computer programs.", "She did not like travelling to other countries."], [1],
          "Второе предложение: she found the job difficult because she had to learn many new computer programs.",
          "Коллеги, наоборот, были очень дружелюбными (третье предложение), поэтому они не причина трудностей."),
        mc("rl-r2-q2", "B1", "detail", R2, "How did Marta's colleagues help her?", "They stayed after work to help her.",
          ["They wrote her first reports for her.", "They stayed after work to help her.", "They gave her a new computer and desk.", "They took her on a trip to Spain."], [2],
          "Третье предложение: colleagues often stayed after work to help her.",
          "Поездка в Испанию — будущая командировка Марты, а не помощь коллег."),
        mc("rl-r2-q3", "B1", "detail", R2, "Why will Marta go to Spain next month?", "to look at hotels for customers",
          ["to visit her family and old friends", "to learn Spanish at a language school", "to look at hotels for customers", "to take a holiday after the busy spring"], [4],
          "Последнее предложение: she will visit Spain to look at hotels for customers.",
          "Поездка рабочая; в тексте нет слов об отпуске или семье."),

        mc("rl-r3-q1", "B1", "detail", R3, "Why do many customers prefer the farmers' market?", "They think the food tastes better.",
          ["The prices are lower than in supermarkets.", "The market is open every day.", "They think the food tastes better.", "There is a larger choice than in supermarkets."], [2],
          "Третье предложение: prices are a little higher, but many customers say the food tastes better.",
          "Цены выше, чем в супермаркетах, поэтому вариант «дешевле» неверен."),
        mc("rl-r3-q2", "B1", "detail", R3, "When does the market close?", "at one o'clock",
          ["at eight o'clock", "at eleven o'clock", "at noon", "at one o'clock"], [3],
          "Четвёртое предложение: the market opens at eight and closes at one.",
          "Eight — время открытия, eleven — время, после которого раскупают товары; закрытие — one."),
        mc("rl-r3-q3", "B1", "inference", R3, "What can happen if you arrive after eleven?", "Some popular products may be gone.",
          ["The market may already be closed.", "Some popular products may be gone.", "The prices may be higher.", "The farmers may offer discounts."], [4],
          "Последнее предложение: after eleven the most popular products have often sold out.",
          "К одиннадцати рынок ещё работает (закрывается в час), так что «closed» не подходит.")
      ]),

      topic("reading-b1plus-set", "Reading · набор B1+: новости и мнения", "reading", [
        mc("rl-r4-q1", "B1+", "detail", R4, "What is one benefit of working from home mentioned in the text?", "Employees do not spend time and money on commuting.",
          ["Employees earn more money than before the change.", "Employees do not spend time and money on commuting.", "Managers have less work to do every week.", "Employees learn new skills faster at home."], [1],
          "Второе предложение: staff save time and money because they do not have to commute every day.",
          "Быстрее учатся именно в офисе — про обучение дома в тексте сказано обратное."),
        mc("rl-r4-q2", "B1+", "detail", R4, "What problem have the managers noticed?", "New employees learn more slowly outside the office.",
          ["Staff often arrive late on Monday mornings.", "Commuting has become much more expensive for staff.", "New employees learn more slowly outside the office.", "Experienced staff feel lonely when they work alone."], [2],
          "Третье предложение: managers noticed that new employees learn more slowly when they are not in the office.",
          "Проблема касается новых сотрудников, а не опытных, и связана с обучением, а не с опозданиями."),
        mc("rl-r4-q3", "B1+", "reference", R4, "What is the company's new rule for new staff?", "They must work in the office for their first three months.",
          ["They may work from home every day if they wish.", "They must work in the office for their first three months.", "They must work from home for their first three months.", "They must come to the office two days a week at first."], [3],
          "Последнее предложение: new staff come in all five days during their first three months.",
          "Два дня в неделю дома — общее правило компании (первое предложение), но не для новичков."),

        mc("rl-r5-q1", "B1+", "detail", R5, "Why did the museum introduce evening opening?", "Many people cannot visit during the day.",
          ["The museum has just opened new exhibitions.", "Many people cannot visit during the day.", "The café needed more customers in the evening.", "The director wants a quieter museum at weekends."], [1],
          "Второе предложение: many people work during the day and cannot visit at the weekend because it is crowded.",
          "О новых выставках в тексте ничего не сказано; причина — удобство для работающих людей."),
        mc("rl-r5-q2", "B1+", "gist", R5, "How was the first evening opening?", "It was a success.",
          ["Few visitors came.", "The café was closed.", "It was a success.", "The neighbours enjoyed it."], [2],
          "Третье предложение: the first evening was a success, nearly four hundred visitors came.",
          "Недовольны были соседи (последнее предложение), а не посетители."),
        mc("rl-r5-q3", "B1+", "detail", R5, "What will the museum do about the neighbours' complaints?", "Ask visitors to leave quietly.",
          ["Close earlier on Thursdays.", "Close the café.", "Move the event to Fridays.", "Ask visitors to leave quietly."], [3],
          "Последнее предложение: the museum has promised to ask visitors to leave quietly.",
          "Музей не меняет часы работы и не закрывает кафе — он только просит посетителей уходить тихо."),

        mc("rl-r6-q1", "B1+", "attitude", R6, "What do teachers think about language apps?", "They help build a habit, but are not enough on their own.",
          ["They are a waste of time and money for most learners.", "They help build a habit, but are not enough on their own.", "They are better than lessons with a teacher.", "They are useful only for advanced learners."], [2],
          "Третье предложение: apps are a good way to build a habit, but alone rarely lead to fluent speaking.",
          "Учителя оценивают приложения умеренно: польза есть, но одних приложений мало."),
        mc("rl-r6-q2", "B1+", "detail", R6, "Why do many users keep studying with apps?", "The apps give them points as a reward.",
          ["They must pay for each lesson.", "Their teachers check their progress.", "The apps give them points as a reward.", "The lessons are very long."], [1],
          "Второе предложение: the apps reward them with points for continuing.",
          "Уроки в приложениях короткие (около десяти минут в день), поэтому «very long» неверно."),
        mc("rl-r6-q3", "B1+", "inference", R6, "What should learners do in addition to using apps?", "Talk to real people and use authentic material.",
          ["Study for several hours every day instead.", "Talk to real people and use authentic material.", "Change to a cheaper app with more points.", "Stop using points and rewards in the app."], [3],
          "Последнее предложение: to improve, learners need to talk to real people and read or listen to authentic material.",
          "Время занятий и цена приложения в этом совете не упоминаются.")
      ]),

      topic("reading-b2-set", "Reading · набор B2: аргументы и выводы", "reading", [
        mc("rl-r7-q1", "B2", "gist", R7, "What is the main idea of the text?", "Slow travel is gaining supporters, but who can afford it is questioned.",
          ["Slow travel is cheaper and easier than traditional tourism.", "Slow travel is gaining supporters, but who can afford it is questioned.", "The travel industry has completely abandoned mass tourism.", "Most workers now prefer long holidays to short trips."], [1, 4],
          "Текст описывает рост интереса к slow travel (сегмент 2) и возражение критиков, что это доступно не всем (сегменты 5–6).",
          "Главная мысль включает обе стороны спора; утверждения о дешевизне и отказе индустрии от массового туризма в тексте нет."),
        mc("rl-r7-q2", "B2", "inference", R7, "What do critics imply about slow travel?", "It is not a realistic option for many people.",
          ["It damages local communities and their traditions.", "It is not a realistic option for many people.", "It is worse for the environment than short trips.", "It is only suitable for young travellers."], [4, 5],
          "Критики говорят, что это роскошь для тех, у кого гибкая работа и длинный отпуск, и что большинство работников не могут себе этого позволить.",
          "Критики говорят о доступности, а не о вреде для сообществ или природы."),
        mc("rl-r7-q3", "B2", "detail", R7, "According to advocates, what is the benefit of staying longer in one place?", "Visitors can get to know a community properly.",
          ["Visitors can take better photographs of the sights.", "Visitors can get to know a community properly.", "Visitors can avoid all flights and local transport.", "Visitors can find cheaper hotels in quiet areas."], [2],
          "Сегмент 3: staying longer allows visitors to understand a community rather than simply photograph it.",
          "Фотографирование — это как раз то, чему slow travel противопоставляют (rather than simply photograph it)."),

        mc("rl-r8-q1", "B2", "detail", R8, "What did the experiment find?", "Employees talked less face to face after the move.",
          ["Employees sent fewer emails to their colleagues.", "Employees talked less face to face after the move.", "Employees became more productive after the move.", "Employees preferred the open space to private rooms."], [1],
          "Второе предложение: after moving to an open space, employees spent about seventy per cent less time in face-to-face conversation.",
          "Количество писем, наоборот, выросло (третье предложение)."),
        mc("rl-r8-q2", "B2", "inference", R8, "Why did employees send more emails?", "They did not want to disturb or be overheard by colleagues.",
          ["They had more work to do after the office moved.", "They did not want to disturb or be overheard by colleagues.", "Their managers asked them to use email for everything.", "They preferred writing to speaking to their colleagues."], [2],
          "Третье предложение: they sent more emails, apparently to avoid disturbing colleagues or being overheard.",
          "Слово apparently показывает предположение исследователей, но других причин в тексте нет."),
        mc("rl-r8-q3", "B2", "attitude", R8, "What is the researchers' attitude towards open-plan offices?", "They accept them if quiet areas are also provided.",
          ["They want them to disappear completely.", "They accept them if quiet areas are also provided.", "They think they work perfectly in most companies.", "They have no clear opinion about open offices."], [3],
          "Четвёртое предложение: researchers do not conclude that offices should disappear, but recommend quiet areas.",
          "Отрицание do not conclude … disappear altogether исключает вариант «полностью отказаться».")
      ]),

      topic("listening-b1-set", "Listening · набор B1: сообщения и объявления", "listening", [
        mc("rl-l1-q1", "B1", "detail", L1, "Why did Sarah change the time?", "The restaurant was full at seven.",
          ["She is too busy to come at seven.", "The restaurant was full at seven.", "Ben cannot come to dinner before eight.", "Lucy asked her for a later time."], [2],
          "Сегмент 3: the restaurant is fully booked at seven, so she reserved a table for eight.",
          "Причина в ресторане, а не в занятости Сары или друзей."),
        mc("rl-l1-q2", "B1", "detail", L1, "What does Sarah ask Tom to do?", "Tell Ben and Lucy about the new time.",
          ["Call the restaurant and change the table.", "Tell Ben and Lucy about the new time.", "Book another restaurant for Saturday.", "Bring some fish for the dinner."], [3],
          "Сегмент 4: Could you tell Ben and Lucy?",
          "Столик Сара уже забронировала сама, поэтому звонить в ресторан не нужно."),
        mc("rl-l1-q3", "B1", "detail", L1, "What should Tom remember about Lucy?", "She does not eat fish.",
          ["She is late.", "She does not eat fish.", "She cannot come on Saturday.", "She booked the table."], [4],
          "Сегмент 5: Lucy doesn't eat fish.",
          "В записи говорится только о рыбе — о том, что Люси не придёт или опоздает, не сказано."),

        mc("rl-l2-q1", "B1", "detail", L2, "When will the shop close?", "in fifteen minutes",
          ["in fifty minutes", "in fifteen minutes", "at nine tomorrow", "on Monday"], [1],
          "Сегмент 2: the shop will close in fifteen minutes.",
          "Fifteen и fifty звучат похоже; fifteen — на слух ударение на последнем слоге."),
        mc("rl-l2-q2", "B1", "detail", L2, "Where should customers with items go?", "to the checkouts on the ground floor",
          ["to the information desk by the entrance", "to the checkouts on the ground floor", "to the checkouts on the first floor", "to the exit at the back of the shop"], [2],
          "Сегмент 3: customers should go to the checkouts on the ground floor.",
          "Этаж важен: ground floor — первый этаж, а не first floor."),
        mc("rl-l2-q3", "B1", "detail", L2, "What will happen from Monday?", "Winter coats will be cheaper.",
          ["The shop will open earlier.", "The shop will close for a week.", "Winter coats will be cheaper.", "There will be new checkouts."], [3],
          "Сегмент 4: from Monday there will be a twenty per cent discount on winter coats.",
          "Время открытия завтра — как обычно (at nine as usual), оно не меняется.")
      ]),

      topic("listening-b1plus-set", "Listening · набор B1+: прогноз, монолог, экскурсия", "listening", [
        mc("rl-l3-q1", "B1+", "detail", L3, "When is heavy rain expected?", "around three o'clock",
          ["early in the morning", "around noon", "around three o'clock", "tomorrow morning"], [2],
          "Сегмент 3: by three o'clock, heavy rain is expected in most areas.",
          "К полудню приходят только облака (by noon), а дождь — к трём часам."),
        mc("rl-l3-q2", "B1+", "detail", L3, "What will the weather be like tomorrow?", "calm, with sunshine in the morning",
          ["rainy and windy, like today", "calm, with sunshine in the morning", "cloudy all day, with some rain", "very cold, with snow on the coast"], [3],
          "Сегмент 4: tomorrow will be much calmer, with sunshine in the morning.",
          "Сильный ветер и дождь относятся к сегодняшнему дню."),
        mc("rl-l3-q3", "B1+", "inference", L3, "What advice does the speaker give?", "Leave before midday if you travel today.",
          ["Stay at home until the rain stops.", "Travel tomorrow because it will be calmer.", "Leave before midday if you travel today.", "Take a warm coat when you go out."], [4],
          "Сегмент 5: if you are planning to travel today, we recommend leaving before midday.",
          "Диктор не советует отменять поездку — только выехать до полудня."),

        mc("rl-l4-q1", "B1+", "detail", L4, "Why did the speaker join the gym?", "A doctor advised more exercise.",
          ["A friend invited them.", "A doctor advised more exercise.", "The price was low.", "They wanted to learn dancing."], [0],
          "Сегмент 1: I joined the gym because my doctor told me to exercise more.",
          "Друг появляется позже — он уговорил попробовать групповое занятие, а не вступить в клуб."),
        mc("rl-l4-q2", "B1+", "detail", L4, "Why did the speaker stop going regularly?", "The machines were boring.",
          ["The gym was too expensive.", "The doctor changed his advice.", "The machines were boring.", "There was no time on Tuesdays."], [2, 3],
          "Сегменты 3–4: the problem wasn't the price; I simply found the machines boring.",
          "Цена прямо исключена фразой the problem wasn't the price."),
        mc("rl-l4-q3", "B1+", "inference", L4, "How does the speaker feel about the dance class?", "Pleased: it is the first exercise they have enjoyed.",
          ["Disappointed: it is too difficult for them.", "Pleased: it is the first exercise they have enjoyed.", "Unsure: they may stop going again soon.", "Annoyed: it takes too much time every week."], [5],
          "Сегмент 6: it's the first form of exercise I have actually enjoyed.",
          "Слово actually подчёркивает положительную оценку: впервые занятие нравится."),

        mc("rl-l5-q1", "B1+", "detail", L5, "How long did the same family live in the castle?", "almost six hundred years",
          ["about ninety years", "almost six hundred years", "twelve years", "more than a thousand years"], [1],
          "Сегмент 2: the castle was home to the same family for almost six hundred years.",
          "Twelfth century — время постройки, а не срок проживания семьи."),
        mc("rl-l5-q2", "B1+", "detail", L5, "Why are photographs not allowed in the main hall?", "Flash can damage the paintings.",
          ["The hall is too dark.", "Flash can damage the paintings.", "The family owns the pictures.", "Visitors are too noisy."], [2],
          "Сегмент 3: not inside the main hall, because flash can damage the paintings.",
          "Запрет связан со вспышкой и картинами, а не с освещением или шумом."),
        mc("rl-l5-q3", "B1+", "detail", L5, "What can visitors get at the end of the tour?", "a free hot drink",
          ["a free meal", "a free guidebook", "a free hot drink", "a discount on tickets"], [3],
          "Сегмент 4: you can use your tickets for a free hot drink in the café.",
          "Билет даёт бесплатный горячий напиток, а не скидку и не обед.")
      ]),

      topic("listening-b2-set", "Listening · набор B2: интервью и репортаж", "listening", [
        mc("rl-l6-q1", "B2", "attitude", L6, "What is the speaker's opinion of online courses now?", "More positive than before, but with reservations.",
          ["Completely negative, just as it was before.", "More positive than before, but with reservations.", "Better than classroom teaching in every way.", "Not worth the effort for most students."], [1],
          "Сегмент 2: I've changed my mind, though not entirely.",
          "Though not entirely показывает, что мнение изменилось лишь частично."),
        mc("rl-l6-q2", "B2", "detail", L6, "Why do many learners leave the courses?", "Nobody notices when they stop taking part.",
          ["The courses are too difficult for most people.", "They find a real job during the course.", "Nobody notices when they stop taking part.", "They dislike having a fixed schedule."], [3],
          "Сегмент 4: almost half leave within a month, usually because nobody notices when they stop logging in.",
          "Фиксированный график — привычка успешных студентов, а не причина ухода."),
        mc("rl-l6-q3", "B2", "inference", L6, "What does the speaker suggest universities should do?", "Stay in regular personal contact with online students.",
          ["Make courses shorter and much more flexible.", "Stay in regular personal contact with online students.", "Stop offering online courses to new students.", "Lower the price of the courses for all students."], [4],
          "Сегмент 5: if universities invested in regular personal contact, many of those students would stay.",
          "Это осторожное предложение (I suspect), а не требование отказаться от онлайн-курсов."),

        mc("rl-l7-q1", "B2", "gist", L7, "According to Mina, what is the main purpose of the repair café?", "to teach people repair skills, not only to save them money",
          ["to sell cheap second-hand goods to local people", "to teach people repair skills, not only to save them money", "to collect old toasters, bikes and clothes", "to find jobs for local volunteers"], [1, 2],
          "Мина говорит, что идея не только в экономии, а посетители в итоге учатся чинить сами.",
          "Фраза isn't just about saving money означает: деньги — не единственная цель."),
        mc("rl-l7-q2", "B2", "detail", L7, "Why can some items not be repaired?", "Their parts are made impossible to replace.",
          ["Volunteers do not have enough time or tools.", "Their parts are made impossible to replace.", "Visitors bring them in too late to be fixed.", "The tools in the café are too old."], [3],
          "Сегмент 4: some items can't be fixed because manufacturers make parts impossible to replace.",
          "Причина — решение производителей, а не нехватка времени или инструментов."),
        mc("rl-l7-q3", "B2", "attitude", L7, "How did the volunteers react to the amount of waste saved?", "They were surprised.",
          ["They were disappointed.", "They were surprised.", "They were not interested.", "They were worried."], [4],
          "Сегмент 5: a figure that surprised even the volunteers.",
          "Even в even the volunteers показывает: удивились даже сами волонтёры.")
      ])
    ]
  };

  // Регистрация через PracticeEngine: пакет проверяется так же, как основной контент.
  // Если контент содержит ошибку, приложение продолжает работать, а причина доступна
  // в window.RL_LOAD_ERROR (её показывает self-test).
  try {
    if (window.PracticeEngine && typeof window.PracticeEngine.registerPack === "function") {
      window.PracticeEngine.registerPack(pack);
    } else {
      window.PRACTICE_PACKS = (Array.isArray(window.PRACTICE_PACKS) ? window.PRACTICE_PACKS : []).concat(pack);
    }
    window.RL_LOAD_ERROR = null;
  } catch (error) {
    window.RL_LOAD_ERROR = error.message;
    console.error("Reading & Listening pack was not registered:", error);
  }
})();
