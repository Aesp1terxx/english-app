// Экспресс-тест уровня. Подробная диагностика остаётся в diagnostic.js.
(() => {
  const ORDER = ["A0", "A1", "A2", "B1", "B1+", "B2", "C1"];
  // уровень|тема|вопрос|верный|неверный|неверный
  const parse = rows => rows.map(r => { const [level, topic, q, ...options] = r.split("|"); return { level, topic, q, options, answer: options[0] }; });
  const BANK = {
    en: parse(["A0|to be|I ___ a student.|am|is|are", "A1|Present Simple|She ___ in Amsterdam.|lives|live|living", "A1|Артикли|I have ___ apple.|an|a|some of",
      "A2|Past Simple|We ___ him yesterday.|saw|seen|have seen", "B1|Present Perfect|I ___ here since 2020.|have lived|live|am living", "B1|Условные|If it rains, we ___ at home.|will stay|would stay|stayed",
      "B1+|Пассив|The bridge ___ last year.|was built|has built|built", "B2|Условные III|If I had known, I ___ you.|would have told|would tell|had told",
      "B2|Глагольные конструкции|He denied ___ the money.|taking|to take|take", "C1|Инверсия|Hardly ___ when the phone rang.|had I sat down|I had sat down|I sat down"]),
    sr: parse(["A0|Приветствия|«Спасибо»|Hvala|Molim|Zdravo", "A0|biti|Ja ___ student.|sam|si|je", "A1|biti|Mi ___ ovde.|smo|ste|su", "A1|hteti|Ja ___ kafu.|hoću|hoćeš|hoće",
      "A2|Винительный|Idem u ___.|školu|školi|škola", "A2|Местный|Živim u ___.|Beogradu|Beograd|Beograda", "B1|Прошедшее|Juče sam ___ pismo. (ж.)|napisala|napisati|napišem", "B1|Будущее|Sutra ___ raditi.|ću|sam|bih"])
  };

  // Уровень = последний пройденный подряд (не меньше половины верных).
  function levelFrom(items, correct) {
    let result = "A0";
    for (const level of ORDER) {
      const marks = items.map((q, i) => q.level === level ? correct[i] : null).filter(v => v !== null);
      if (!marks.length) continue;
      if (marks.filter(Boolean).length * 2 < marks.length) break;
      result = level;
    }
    return result;
  }

  function mount(root, extra) {
    const lang = S.activeLang === "sr" ? "sr" : "en", items = BANK[lang], correct = [];
    const intro = () => {
      root.innerHTML = `<section class="c"><h2>Экспресс-тест уровня</h2><p class="m">${items.length} вопросов от A0 до ${items[items.length - 1].level}. Это грубая оценка. Результат заменит текущий уровень ${S.levels?.[lang] || ""}.</p><div class="row"><button class="p" data-start>Начать</button>${extra ? "<button data-full>Подробная диагностика</button>" : ""}</div></section>`;
      root.querySelector("[data-start]").onclick = () => ask(0);
      const full = root.querySelector("[data-full]");
      if (full) full.onclick = extra;
    };
    const ask = n => {
      const item = items[n];
      if (!item) return done();
      const options = [...item.options].sort(() => Math.random() - .5).concat("Не знаю");
      root.innerHTML = `<section class="c"><p class="m">${n + 1} / ${items.length}</p><h2>${item.q}</h2><div class="hub">${options.map(o => `<button>${o}</button>`).join("")}</div></section>`;
      root.querySelectorAll("button").forEach(b => b.onclick = () => { correct[n] = b.textContent === item.answer; ask(n + 1); });
    };
    const done = () => {
      const level = levelFrom(items, correct), old = S.levels?.[lang];
      S.levels = { ...S.levels, [lang]: level };
      save();
      LangStore.split(S);
      const weak = items.filter((q, i) => !correct[i]);
      root.innerHTML = `<section class="c"><h2>Твой уровень: ${level}</h2><p class="m">Было: ${old || "—"}</p>${weak.length ? `<p>Что повторить:</p>${weak.map(q => `<p><b>${q.topic}</b> (${q.level}): ${q.q} → ${q.answer}</p>`).join("")}` : "<p>Без ошибок.</p>"}<button data-again>Пройти ещё раз</button></section>`;
      root.querySelector("[data-again]").onclick = () => { correct.length = 0; intro(); };
    };
    intro();
  }
  window.CRXExpress = { BANK, ORDER, levelFrom, mount };
})();
