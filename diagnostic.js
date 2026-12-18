(function () {
  "use strict";

  const SKILLS = [
    ["grammar", "Грамматика"],
    ["vocabulary", "Словарь"],
    ["reading", "Чтение и Use of English"]
  ];

  const ITEMS = [
    { id: "dg-1", skill: "grammar", prompt: "If I ___ earlier, I would have called you.", options: ["knew", "had known", "know", "would know"], answer: "had known", explanation: "Third Conditional: if + Past Perfect, would have + V3." },
    { id: "dg-2", skill: "grammar", prompt: "By the time we arrived, the film ___.", options: ["already started", "has already started", "had already started", "was already starting"], answer: "had already started", explanation: "Past Perfect — действие завершилось раньше другого прошедшего момента." },
    { id: "dg-3", skill: "grammar", prompt: "The report ___ by the team last week.", options: ["wrote", "was written", "has written", "is writing"], answer: "was written", explanation: "Past Simple Passive: was/were + V3." },
    { id: "dg-4", skill: "grammar", prompt: "I wish I ___ more time to travel.", options: ["have", "will have", "had", "would have"], answer: "had", explanation: "wish + Past Simple относится к нереальной ситуации в настоящем." },
    { id: "dv-1", skill: "vocabulary", prompt: "The instructions were so ___ that nobody understood them.", options: ["confused", "confusion", "confusing", "confuse"], answer: "confusing", explanation: "Прилагательное на -ing описывает то, что вызывает эмоцию." },
    { id: "dv-2", skill: "vocabulary", prompt: "We had to ___ the meeting until next week.", options: ["put out", "put off", "put up", "put on"], answer: "put off", explanation: "Put off = перенести." },
    { id: "dv-3", skill: "vocabulary", prompt: "Could you ___ this word in a dictionary?", options: ["look for", "look after", "look up", "look into"], answer: "look up", explanation: "Look up = найти информацию в справочнике." },
    { id: "dv-4", skill: "vocabulary", prompt: "The new software will ___ the process for staff.", options: ["simple", "simply", "simplicity", "simplify"], answer: "simplify", explanation: "После will нужен глагол в базовой форме." },
    { id: "dr-1", skill: "reading", passage: "Maya had planned to visit the museum on Sunday, but heavy rain kept her at home. Instead, she spent the afternoon sorting her old photographs.", prompt: "What did Maya do instead of visiting the museum?", options: ["She sorted her old photographs.", "She visited a friend.", "She went to the cinema.", "She travelled abroad."], answer: "She sorted her old photographs.", explanation: "Ответ указан в последнем предложении текста." },
    { id: "dr-2", skill: "reading", passage: "The council has banned cars from the city centre at weekends. Supporters say the air will become cleaner, but some shop owners fear they will lose customers.", prompt: "What is the main concern of some shop owners?", options: ["They might lose customers.", "The rents will rise.", "The streets will be too noisy.", "There will be no parking."], answer: "They might lose customers.", explanation: "Владельцы магазинов боятся потерять клиентов." },
    { id: "dr-3", skill: "reading", passage: "Although the course is demanding, most students complete it, mainly because the tutors give quick and detailed feedback.", prompt: "Why do most students complete the course?", options: ["The tutors give quick and detailed feedback.", "The course is short.", "It is free of charge.", "It is not demanding at all."], answer: "The tutors give quick and detailed feedback.", explanation: "Although указывает, что курс сложный; причина завершения — обратная связь." },
    { id: "dr-4", skill: "reading", prompt: "___ the delay, the concert went ahead as planned.", options: ["Despite", "Although", "However", "Because"], answer: "Despite", explanation: "Despite + существительное. Although требует полного предложения." }
  ];

  const ITEM_BY_ID = new Map(ITEMS.map(item => [item.id, item]));
  const ROOTS = new WeakSet();
  let view = null;  const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
  const pct = (part, total) => total ? Math.round(part / total * 100) : null;

  function normalizeProfile(value) {
    const source = value && typeof value === "object" ? value : {};
    const byId = new Map();
    (Array.isArray(source.results) ? source.results : []).forEach(result => {
      if (result && ITEM_BY_ID.has(result.id) && typeof result.correct === "boolean") {
        byId.set(result.id, { id: result.id, correct: result.correct });
      }
    });
    return {
      version: 1,
      updatedAt: Number(source.updatedAt) || 0,
      takenAt: Number(source.takenAt) || 0,
      results: [...byId.values()]
    };
  }

  function mergeProfiles(localValue, remoteValue) {
    const local = normalizeProfile(localValue);
    const remote = normalizeProfile(remoteValue);
    const latest = local.updatedAt >= remote.updatedAt ? local : remote;
    return { ...latest, updatedAt: Math.max(local.updatedAt, remote.updatedAt) };
  }

  function getSkillScores(value) {
    const profile = normalizeProfile(value);
    const scores = {};
    SKILLS.forEach(([skill]) => {
      const rows = profile.results.filter(result => ITEM_BY_ID.get(result.id).skill === skill);
      scores[skill] = pct(rows.filter(row => row.correct).length, rows.length);
    });
    return scores;
  }

  function getOverallScore(value) {
    const rows = normalizeProfile(value).results;
    return pct(rows.filter(row => row.correct).length, rows.length);
  }

  function getLevel(value) {
    const score = getOverallScore(value);
    if (score == null) return null;
    return score >= 80 ? "B2" : score >= 55 ? "B1+" : "B1";
  }

  function getWeakSkills(value) {
    const scores = getSkillScores(value);
    return SKILLS.map(([skill]) => skill)
      .filter(skill => scores[skill] != null && scores[skill] < 70)
      .sort((a, b) => scores[a] - scores[b]);
  }

  function blockItems(index) {
    const skill = SKILLS[index][0];
    return ITEMS.filter(item => item.skill === skill);
  }

  function questionMarkup(item, number) {
    const picked = view.answers[item.id];
    const passage = item.passage ? `<div class="practice-passage">${esc(item.passage)}</div>` : "";
    return `<div style="margin:14px 0">${passage}<div><b>${number}.</b> ${esc(item.prompt)}</div>
      <div class="choice-list">${item.options.map(option =>
        `<button type="button" class="${picked === option ? "p" : ""}" aria-pressed="${picked === option}" data-diag="pick" data-id="${esc(item.id)}" data-option="${esc(option)}">${esc(option)}</button>`
      ).join("")}</div></div>`;
  }

  function resultMarkup(profile) {
    const scores = getSkillScores(profile);
    const level = getLevel(profile);
    const overall = getOverallScore(profile);
    const weak = getWeakSkills(profile).map(skill => SKILLS.find(([id]) => id === skill)[1]);
    return `<div class="metric-row">
        <div class="metric"><div class="m">Уровень</div><div class="big">${level || "—"}</div></div>
        <div class="metric"><div class="m">Верных ответов</div><div class="big">${overall == null ? "—" : overall + "%"}</div></div>
      </div>
      <div class="analytics-list">${SKILLS.map(([id, title]) =>
        `<div class="analytics-line"><span>${esc(title)}</span><div class="bar"><i style="width:${scores[id] || 0}%"></i></div><b>${scores[id] == null ? "—" : scores[id] + "%"}</b></div>`
      ).join("")}</div>
      ${weak.length ? `<p class="m">Стоит проработать: ${esc(weak.join(", "))}.</p>` : ""}
      <p class="m">Последняя диагностика: ${profile.takenAt ? new Date(profile.takenAt).toLocaleDateString() : "—"}</p>
      <div class="row">
        <button type="button" data-section="practice" data-subview="error-review">Повторить ошибки</button>
        <button type="button" data-section="practice" data-subview="mixed">Mixed Practice</button>
      </div>`;
  }

  function render() {
    const root = view.root;    if (!view.running) {
      const has = view.profile.results.length > 0;
      root.innerHTML = `<section class="c"><h2>Диагностика B1–B2</h2>
        <p class="m">12 коротких вопросов в трёх блоках: грамматика, словарь, чтение и Use of English. Займёт около 7 минут. Результат сохраняется в профиле и используется для подбора практики и индекса готовности к B2.</p>
        ${has ? resultMarkup(view.profile) : ""}
        <div class="row"><button class="p" type="button" data-diag="start">${has ? "Пройти заново" : "Начать диагностику"}</button></div></section>`;
      return;
    }
    const index = view.block;
    const title = SKILLS[index][1];
    const items = blockItems(index);
    const answered = items.filter(item => view.answers[item.id]).length;
    const last = index === SKILLS.length - 1;
    const percent = Math.round(index / SKILLS.length * 100);
    root.innerHTML = `<section class="c">
      <div class="m">Блок ${index + 1} из ${SKILLS.length} · ${esc(title)}</div>
      <div class="bar" role="progressbar" aria-label="Прогресс диагностики" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><i style="width:${percent}%"></i></div>
      ${items.map((item, n) => questionMarkup(item, n + 1)).join("")}
      <div class="row">
        <button class="p" type="button" data-diag="next" ${answered === items.length ? "" : "disabled"}>${last ? "Завершить диагностику" : "Следующий блок"}</button>
        <button type="button" data-diag="cancel">Отмена</button>
      </div>
      <p class="m">Отвечено: ${answered} из ${items.length}</p></section>`;
  }

  function finish() {
    const now = Date.now();
    const profile = normalizeProfile({
      updatedAt: now,
      takenAt: now,
      results: ITEMS.map(item => ({ id: item.id, correct: view.answers[item.id] === item.answer }))
    });
    view.profile = profile;
    view.running = false;
    view.block = 0;
    view.answers = {};
    if (typeof view.onSave === "function") view.onSave(profile);
    render();
  }

  function handleClick(event) {
    const button = event.target.closest("[data-diag]");
    if (!button || !view) return;
    const action = button.dataset.diag;
    if (action === "start") {
      view.running = true;
      view.block = 0;
      view.answers = {};
      render();
    } else if (action === "cancel") {
      view.running = false;
      view.answers = {};
      render();
    } else if (action === "pick") {
      view.answers[button.dataset.id] = button.dataset.option;
      render();
    } else if (action === "next") {
      if (blockItems(view.block).some(item => !view.answers[item.id])) return;
      if (view.block < SKILLS.length - 1) {
        view.block += 1;
        render();
      } else {
        finish();
      }
    }
  }

  function mount(root, options) {
    view = {
      root,
      profile: normalizeProfile(options.profile),
      onSave: options.onSave,
      running: false,
      block: 0,
      answers: {}
    };
    if (!ROOTS.has(root)) {
      root.addEventListener("click", handleClick);
      ROOTS.add(root);
    }
    render();
  }

  function computeB2Readiness(input) {
    const PE = window.PracticeEngine;
    const diagnostic = normalizeProfile(input && input.diagnostic);
    const practice = PE.normalizeState(input && input.practice);
    const cards = Array.isArray(input && input.cards) ? input.cards : [];
    const parts = [];
    const add = (key, label, weight, value) => {
      if (value != null) parts.push({ key, label, weight, value });
    };

    add("diagnostic", "Диагностика", 0.25, getOverallScore(diagnostic));

    const hard = practice.attempts.filter(a => a.level === "B1+" || a.level === "B2").slice(-50);
    add("practice", "Точность B1+/B2 (последние 50 ответов)", 0.25,
      hard.length >= 8 ? pct(hard.filter(a => a.correct).length, hard.length) : null);

    const analytics = PE.getAnalytics(practice);
    const goodTopics = analytics.topics.filter(t => t.total >= 3 && t.recentAccuracy >= 70).length;
    add("coverage", "Освоенные темы Practice", 0.20,      practice.attempts.length ? pct(goodTopics, analytics.topics.length) : null);

    add("vocabulary", "Словарь: карточки с интервалом от 21 дня", 0.15,
      cards.length ? pct(cards.filter(c => Number(c.ivl) >= 21).length, cards.length) : null);

    const wrongIds = new Set(practice.attempts.filter(a => !a.correct).map(a => a.questionId));
    const openErrors = PE.buildErrorSchedule(practice).length;
    add("errors", "Закрытые ошибки", 0.15,
      wrongIds.size ? pct(Math.max(0, wrongIds.size - openErrors), wrongIds.size) : null);

    const weightSum = parts.reduce((sum, p) => sum + p.weight, 0);
    const score = weightSum
      ? Math.round(parts.reduce((sum, p) => sum + p.weight * p.value, 0) / weightSum)
      : 0;
    const used = new Set(parts.map(p => p.key));
    const hints = [
      ["diagnostic", "Пройди диагностику"],
      ["practice", "Ответь на задания уровня B1+/B2"],
      ["coverage", "Пройди задания по разным темам (минимум 3 ответа в теме)"],
      ["vocabulary", "Добавь и повтори карточки"],
      ["errors", "Пройди ошибки из Practice"]
    ].filter(([key]) => !used.has(key)).map(([, text]) => text);
    const confidence = parts.length >= 4 ? "высокая" : parts.length >= 2 ? "средняя" : "низкая";
    const label = score < 40 ? "Начальный этап"
      : score < 60 ? "Уверенный B1+"
      : score < 75 ? "Близко к B2"
      : "B2 в пределах досягаемости";

    return { score, label, confidence, parts, missing: hints, formula: "R = Σ(wᵢ·vᵢ) / Σwᵢ по доступным компонентам" };
  }

  window.DiagnosticEngine = {
    normalizeProfile,
    mergeProfiles,
    getSkillScores,
    getOverallScore,
    getLevel,
    getWeakSkills,
    mount,
    computeB2Readiness
  };
})();
