// Сербский A0–A1: уроки, стартовые карточки и мини-практика. Статистика отдельно от EN.
(() => {
  // [кириллица, латиница, перевод]
  const L = (title, tip, rows) => ({ title, tip, phrases: rows.split(";").map(r => r.split("|")) });
  const lessons = [
    L("Привет и знакомство", "j читается как «й», ć мягче, чем č.", "Здраво|Zdravo|Привет;Како се зовеш?|Kako se zoveš?|Как тебя зовут?;Зовем се Ана|Zovem se Ana|Меня зовут Ана;Драго ми је|Drago mi je|Приятно познакомиться"),
    L("Глагол «быть»", "Краткие формы sam, si, je не стоят в начале фразы.", "Ја сам из Русије|Ja sam iz Rusije|Я из России;Ти си овде|Ti si ovde|Ты здесь;Он је код куће|On je kod kuće|Он дома;Ми смо спремни|Mi smo spremni|Мы готовы"),
    L("Хочу и буду", "hteti: hoću, hoćeš, hoće. После него часто da + настоящее время.", "Хоћу кафу|Hoću kafu|Хочу кофе;Хоћеш ли чај?|Hoćeš li čaj?|Хочешь чаю?;Нећу, хвала|Neću, hvala|Не хочу, спасибо;Хоћу да учим|Hoću da učim|Хочу учиться"),
    L("В кафе и магазине", "Винительный у слов на -a: kafa → kafu.", "Молим вас|Molim vas|Пожалуйста (прошу вас);Колико кошта?|Koliko košta?|Сколько стоит?;Једну воду, молим|Jednu vodu, molim|Одну воду, пожалуйста;Рачун, молим|Račun, molim|Счёт, пожалуйста"),
    L("Город и дорога", "Где? u/na + местный падеж. Куда? u/na + винительный.", "Где је станица?|Gde je stanica?|Где вокзал?;Идем у град|Idem u grad|Я иду в город;Живим у граду|Živim u gradu|Я живу в городе;Лево и десно|Levo i desno|Налево и направо"),
    L("Каждый день", "Осторожно: «право» значит «прямо», а «десно» — «направо».", "Добро јутро|Dobro jutro|Доброе утро;Лаку ноћ|Laku noć|Спокойной ночи;Хвала лепо|Hvala lepo|Большое спасибо;Не разумем|Ne razumem|Не понимаю")
  ];
  const cards = "здраво|zdravo|привет;хвала|hvala|спасибо;молим|molim|пожалуйста;да|da|да;не|ne|нет;извините|izvinite|извините;добар дан|dobar dan|добрый день;довиђења|doviđenja|до свидания;вода|voda|вода;хлеб|hleb|хлеб;кафа|kafa|кофе;млеко|mleko|молоко;кућа|kuća|дом;град|grad|город;улица|ulica|улица;продавница|prodavnica|магазин;новац|novac|деньги;данас|danas|сегодня;сутра|sutra|завтра;јуче|juče|вчера;добро|dobro|хорошо;пријатељ|prijatelj|друг;радити|raditi|работать;учити|učiti|учить;реч|reč|слово"
    .split(";").map((r, i) => { const [c, l, ru] = r.split("|"); return { id: "sr-" + (i + 1), f: `${c} / ${l}`, b: ru, lang: "sr" }; });
  // [вопрос, правильный, неверный, неверный]
  const T = (id, title, rows) => ({ id, title, items: rows.split(";").map(r => { const [q, ...options] = r.split("|"); return { q, answer: options[0], options }; }) });
  const topics = [
    T("verbs", "biti / hteti", "Ja ___ student.|sam|si|je;Mi ___ kod kuće.|smo|ste|su;Ja ___ kafu. (хочу)|hoću|hoćeš|hoće;Da li ti ___ čaj?|hoćeš|hoće|hoćemo"),
    T("cases", "Падежи и предлоги", "Idem u ___.|školu|školi|škola;Ja sam u ___.|školi|školu|škola;Živim u ___.|Beogradu|Beograd|Beograda;Kafa ___ mlekom.|sa|u|na"),
    T("daily", "Повседневные фразы", "«Сколько стоит?»|Koliko košta?|Gde je?|Kako si?;«Не понимаю»|Ne razumem|Ne znam|Neću;«Спокойной ночи»|Laku noć|Dobro jutro|Dobar dan;«Счёт, пожалуйста»|Račun, molim|Vodu, molim|Hvala lepo")
  ];

  function seed(state) {
    if (state.srSeeded || state.activeLang !== "sr" || state.cards?.length) return false;
    state.cards = cards.map(c => ({ ...c, isNew: true, reps: 0, lapses: 0, ivl: 0, ease: 2.5, streak: 0, due: 0 }));
    return (state.srSeeded = true);
  }

  function lessonsView(root) {
    root.innerHTML = `<div class="hub">${lessons.map((l, i) => `<section class="c"><p class="m">Урок ${i + 1}</p><h2>${l.title}</h2>${l.phrases.map(([c, lat, ru]) => `<p><b lang="sr">${c}</b><br><span lang="sr-Latn">${lat}</span> · <span class="m">${ru}</span></p>`).join("")}<p class="pill">${l.tip}</p></section>`).join("")}</div>`;
  }

  function quiz(root, topic, n = 0, score = 0) {
    const item = topic.items[n];
    if (!item) {
      S.srQuiz = { ...S.srQuiz, [topic.id]: Math.max(score, S.srQuiz?.[topic.id] || 0) };
      save();
      root.innerHTML = `<section class="c"><h2>${score} из ${topic.items.length}</h2><button class="p" data-back>Все темы</button></section>`;
      root.querySelector("[data-back]").onclick = () => practiceView(root);
      return;
    }
    const options = [...item.options].sort(() => Math.random() - .5);
    root.innerHTML = `<section class="c"><p class="m">${topic.title} · ${n + 1}/${topic.items.length}</p><h2>${item.q}</h2><div class="hub">${options.map(o => `<button data-o="${o}">${o}</button>`).join("")}</div><p role="status"></p></section>`;
    root.querySelectorAll("[data-o]").forEach(b => b.onclick = () => {
      const ok = b.dataset.o === item.answer;
      root.querySelectorAll("[data-o]").forEach(x => x.disabled = true);
      root.querySelector("[role=status]").innerHTML = `${window.CRXVoice?.say(ok ? "right" : "wrong") || ""} ${ok ? "" : "Верно: <b>" + item.answer + "</b>"} <button class="p">Дальше</button>`;
      root.querySelector("[role=status] button").onclick = () => quiz(root, topic, n + 1, score + ok);
    });
  }

  function practiceView(root) {
    root.innerHTML = `<div class="hub">${topics.map(t => `<button class="hub-card" data-t="${t.id}"><b>${t.title}</b><span class="m">Лучший результат: ${S.srQuiz?.[t.id] || 0}/${t.items.length}</span></button>`).join("")}</div>`;
    root.querySelectorAll("[data-t]").forEach(b => b.onclick = () => quiz(root, topics.find(t => t.id === b.dataset.t)));
  }

  function render(section) {
    if (seed(S)) save();
    (section === "practice" ? practiceView : lessonsView)(document.getElementById("v"));
  }
  window.SRContent = { lessons, cards, topics, seed, render };
})();
