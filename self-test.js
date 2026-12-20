(function () {
  "use strict";

  // Self-test: проверка контента и смоук-тест миграций.
  // Запуск: Settings → «Проверить приложение», либо SelfTest.run() в консоли,
  // либо открыть страницу с ?selftest=1 (результат в консоли).
  // Тест ничего не пишет в localStorage и Supabase. Запускай его не из раздела Practice:
  // он временно монтирует движки в скрытые контейнеры.

  const OK = "ok";
  const WARN = "warn";
  const FAIL = "fail";

  const clone = value => JSON.parse(JSON.stringify(value));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const wordCount = text => (String(text).match(/[A-Za-z][A-Za-z'’-]*/g) || []).length;

  function collect() {
    const results = [];
    const check = (group, name, fn) => {
      try {
        const outcome = fn();
        if (outcome && typeof outcome === "object" && outcome.status) results.push({ group, name, ...outcome });
        else results.push({ group, name, status: OK, detail: typeof outcome === "string" ? outcome : "" });
      } catch (error) {
        results.push({ group, name, status: FAIL, detail: error && error.message ? error.message : String(error) });
      }
    };
    const need = (condition, message) => { if (!condition) throw new Error(message); };
    const warn = (detail) => ({ status: WARN, detail });
    const PE = window.PracticeEngine;
    const hidden = () => { const node = document.createElement("div"); node.hidden = true; document.body.appendChild(node); return node; };

    // ---------- Контент Practice ----------
    check("Контент", "PRACTICE_PACKS: пакеты и темы", () => {
      const packs = window.PRACTICE_PACKS;
      need(Array.isArray(packs) && packs.length, "PRACTICE_PACKS пуст или не массив");
      const packIds = packs.map(pack => pack.id);
      need(new Set(packIds).size === packIds.length, "Повторяющийся id пакета");
      const topics = packs.flatMap(pack => pack.topics);
      const topicIds = topics.map(topic => topic.id);
      need(new Set(topicIds).size === topicIds.length, "Повторяющийся id темы");
      return packs.length + " пакетов, " + topics.length + " тем";
    });

    let questions = [];
    check("Контент", "getQuestions(): структура всех заданий", () => {
      questions = PE.getQuestions();
      need(questions.length > 0, "Нет заданий");
      return questions.length + " заданий";
    });

    check("Контент", "gradeAnswer: каждый answer / answers засчитывается", () => {
      const failed = [];
      questions.forEach(question => {
        const variants = [question.answer, ...(Array.isArray(question.answers) ? question.answers : [])];
        variants.forEach(variant => { if (!PE.gradeAnswer(question, variant)) failed.push(question.id); });
      });
      need(!failed.length, "Верный ответ не принимается: " + [...new Set(failed)].slice(0, 8).join(", "));
      return "все эталонные ответы приняты";
    });

    check("Контент", "gradeAnswer: неверные ответы отклоняются", () => {
      const failed = [];
      questions.forEach(question => {
        if (question.type === "open-response") return;
        if (PE.gradeAnswer(question, "zzzz qqqq xxxx")) failed.push(question.id);
        if (question.type === "multiple-choice") {
          question.options.filter(option => option !== question.answer).forEach(option => {
            if (PE.gradeAnswer(question, option)) failed.push(question.id + " («" + option + "»)");
          });
        }
      });
      need(!failed.length, "Неверный ответ принят: " + failed.slice(0, 6).join(", "));
      return "ложных засчётов нет";
    });

    check("Контент", "Multiple choice: варианты уникальны, не меньше 3", () => {
      const bad = questions.filter(question => question.type === "multiple-choice" &&
        (new Set(question.options).size !== question.options.length || question.options.length < 3)).map(question => question.id);
      if (bad.length) return warn("Проверь варианты ответа: " + bad.slice(0, 8).join(", "));
      return "";
    });

    check("Контент", "Reading / Listening: тексты и разбор по сегментам", () => {
      const rl = questions.filter(question => question.category === "reading" || question.category === "listening");
      need(rl.every(question => (question.passage || question.audio || "").trim()), "Есть задание без passage / audio");
      const withEvidence = rl.filter(question => Array.isArray(question.evidence));
      need(!window.RL_LOAD_ERROR, "Пакет Reading & Listening не загружен: " + window.RL_LOAD_ERROR);
      const sets = {};
      withEvidence.forEach(question => { const key = question.category + " " + question.level; sets[key] = (sets[key] || 0) + 1; });
      const texts = new Set(withEvidence.map(question => question.passage || question.audio)).size;
      need(texts >= 15, "Новых текстов меньше 15 (сейчас " + texts + ")");
      return texts + " текстов с разбором; " + Object.entries(sets).map(([key, count]) => key + ": " + count).join(", ");
    });

    // ---------- Library ----------
    check("Контент", "Library: юниты ссылаются на существующие темы", () => {
      const units = window.LibraryEngine.units();
      need(units.length, "Нет юнитов");
      need(new Set(units.map(unit => unit.id)).size === units.length, "Повторяющийся id юнита");
      const topicIds = new Set(PE.getTopics().map(topic => topic.id));
      units.forEach(unit => {
        need(["B1", "B1+", "B2"].includes(unit.level), "Юнит " + unit.id + ": неверный уровень");
        need(unit.tasks.length && unit.tasks.every(id => topicIds.has(id)), "Юнит " + unit.id + ": неизвестная тема в tasks");
        need(unit.vocab.length >= 5 && unit.vocab.every(item => item.w && item.t && item.ex), "Юнит " + unit.id + ": неполный словарь");
        need(unit.theory && unit.theory.rules.length && unit.theory.examples.length, "Юнит " + unit.id + ": нет теории");
      });
      const covered = new Set(units.flatMap(unit => unit.tasks));
      const uncovered = PE.getTopics().filter(topic => topic.category === "grammar" && !covered.has(topic.id)).map(topic => topic.id);
      if (uncovered.length) return warn(units.length + " юнитов; грамматика без юнита: " + uncovered.join(", "));
      return units.length + " юнитов, вся грамматика покрыта";
    });

    // ---------- Labs ----------
    check("Контент", "Labs: задания, образцы и шкалы", () => {
      const data = window.LABS_CONTENT;
      need(data, "LABS_CONTENT не загружен");
      ["writing", "speaking"].forEach(kind => need(data.rubrics[kind].length === 4, "В шкале " + kind + " должно быть 4 критерия"));
      const ids = [...data.writingTasks, ...data.speakingPrompts].map(item => item.id);
      need(new Set(ids).size === ids.length, "Повторяющийся id задания Labs");
      data.writingTasks.forEach(task => {
        const count = wordCount(task.sample);
        need(count >= task.minWords && count <= task.maxWords, "Образец " + task.id + ": " + count + " слов вне диапазона");
      });
      data.speakingPrompts.forEach(prompt => {
        const analysis = window.LabsEngine.analyzeText(prompt.sample, { must: prompt.must });
        need(analysis.mustUsed === analysis.mustTotal, "Образец " + prompt.id + " не содержит все обязательные связки");
      });
      return data.writingTasks.length + " writing, " + data.speakingPrompts.length + " speaking";
    });

    check("Контент", "Labs: правила ошибок не срабатывают на образцах", () => {
      const data = window.LABS_CONTENT;
      const noisy = [...data.writingTasks, ...data.speakingPrompts].filter(item => window.LabsEngine.findIssues(item.sample).length).map(item => item.id);
      need(!noisy.length, "Ложные срабатывания на образцах: " + noisy.join(", "));
      return window.LabsEngine.RULES.length + " правил";
    });

    // ---------- Миграции ----------
    const garbage = [undefined, null, 0, "text", [], {}, { attempts: "x" }, { attempts: [null, 1, {}, { id: "a" }] }, { selection: 5, updatedAt: "abc" }];

    check("Миграции", "PracticeEngine.normalizeState: мусор и идемпотентность", () => {
      garbage.forEach(value => {
        const once = PE.normalizeState(clone(value === undefined ? null : value));
        need(once.version === 1 && Array.isArray(once.attempts), "Некорректное состояние после normalize");
        need(same(once, PE.normalizeState(once)), "normalize не идемпотентен");
      });
      return garbage.length + " входов";
    });

    check("Миграции", "PracticeEngine.mergeStates: объединение попыток", () => {
      const attempt = (id, time) => ({ id, questionId: "q" + id, timestamp: time, correct: true });
      const a = { updatedAt: 2, attempts: [attempt("1", "2026-01-01T00:00:00.000Z"), attempt("2", "2026-01-02T00:00:00.000Z")] };
      const b = { updatedAt: 1, attempts: [attempt("2", "2026-01-02T00:00:00.000Z"), attempt("3", "2026-01-03T00:00:00.000Z")] };
      need(PE.mergeStates(a, b).attempts.length === 3, "Ожидалось 3 уникальные попытки");
      need(same(PE.mergeStates(a, b).attempts, PE.mergeStates(b, a).attempts), "merge зависит от порядка аргументов");
      return "ok";
    });

    check("Миграции", "LibraryEngine: normalize / merge", () => {
      garbage.forEach(value => need(typeof window.LibraryEngine.normalizeLibrary(clone(value === undefined ? null : value)).completed === "object", "normalizeLibrary"));
      const merged = window.LibraryEngine.mergeLibrary({ completed: { u: 200 } }, { completed: { u: 100, v: 50 } });
      need(merged.completed.u === 100 && merged.completed.v === 50, "mergeLibrary должен брать более раннее закрытие");
      return "ok";
    });

    check("Миграции", "DiagnosticEngine / MaterialGenerator: normalize на мусоре", () => {
      if (window.DiagnosticEngine) garbage.forEach(value => window.DiagnosticEngine.normalizeProfile(clone(value === undefined ? null : value)));
      if (window.MaterialGenerator) garbage.forEach(value => need(Array.isArray(window.MaterialGenerator.normalizeUserPacks(clone(value === undefined ? null : value))), "normalizeUserPacks должен вернуть массив"));
      return "ok";
    });

    check("Миграции", "LabsEngine: normalize / merge", () => {
      const L = window.LabsEngine;
      garbage.forEach(value => {
        const once = L.normalizeLabs(clone(value === undefined ? null : value));
        need(same(once, L.normalizeLabs(once)), "normalizeLabs не идемпотентен");
      });
      const entry = id => ({ id, scores: { task: 3, coherence: 3, lexis: 3, grammar: 3 }, timestamp: "2026-01-01T00:00:00.000Z" });
      const merged = L.mergeLabs({ writing: [entry("a")], deleted: { b: 1 } }, { writing: [entry("b"), entry("c")] });
      need(merged.writing.map(item => item.id).sort().join() === "a,c", "Удалённая запись (tombstone) воскресла после merge");
      return "ok";
    });

    check("Миграции", "App: SRS-миграции карточек и состояния", () => {
      if (typeof migrateCardSrs !== "function" || typeof normalizeSrsState !== "function") return warn("Функции приложения недоступны вне index.html");
      const card = migrateCardSrs({ id: "x", f: "a", b: "b", ease: "bad", reps: -4, ivl: "?" });
      need(card.ease === 2.3 && card.reps === 0 && card.srsVersion === 1, "migrateCardSrs не нормализует поля");
      garbage.forEach(value => need(Array.isArray(normalizeSrsState(clone(value === undefined ? null : value)).reviewEvents), "normalizeSrsState"));
      need(typeof SCHEMA_VERSION === "number" && typeof S === "object" && S.schemaVersion === SCHEMA_VERSION, "schemaVersion состояния не совпадает с SCHEMA_VERSION");
      need(typeof S.labs === "object" && Array.isArray(S.labs.writing), "S.labs не инициализирован");
      return "schemaVersion " + SCHEMA_VERSION;
    });

    check("Миграции", "localStorage: ключ eng читается", () => {
      let raw = null;
      try { raw = localStorage.getItem("eng"); } catch (error) { return warn("localStorage недоступен: " + error.message); }
      if (raw == null) return warn("Ключ eng пока не создан");
      const data = JSON.parse(raw);
      need(data && typeof data === "object" && Array.isArray(data.cards), "В eng нет массива cards");
      return "карточек: " + data.cards.length;
    });

    // ---------- Смоук-тесты интерфейса ----------
    ["grammar", "vocabulary", "use-of-english", "reading", "writing", "listening", "all"].forEach(category => {
      check("Интерфейс", "Practice: рендер категории " + category, () => {
        const root = hidden();
        try {
          PE.mount(root, { state: {}, category, mode: "practice", onSave() {} });
          need(root.querySelector(".pe-shell"), "Нет разметки Practice");
        } finally { root.remove(); }
        return "";
      });
    });

    check("Интерфейс", "Listening: аудио-блок и разбор по сегментам", () => {
      const root = hidden();
      try {
        PE.mount(root, { state: { selection: { category: "listening", topic: "listening-b1-set", type: "all", level: "auto" } }, category: "listening", onSave() {} });
        need(root.querySelector(".pe-audio"), "Нет аудио-блока (audioControls)");
        const choice = root.querySelector("[data-pe-choice]");
        need(choice, "Нет вариантов ответа");
        choice.click();
        need(root.querySelector(".pe-segment-list"), "После ответа нет разбора по сегментам");
        need(root.querySelector(".pe-seg-hit"), "В разборе не подсвечен сегмент с ответом");
      } finally { root.remove(); }
      return "ok";
    });

    ["mountWriting", "mountSpeaking"].forEach(method => {
      check("Интерфейс", "LabsEngine." + method, () => {
        const root = hidden();
        try {
          window.LabsEngine[method](root, { state: {}, onSave() {} });
          need(root.querySelector("[data-lab-act=start]"), "Нет кнопки старта");
        } finally { root.remove(); }
        return "";
      });
    });

    return results;
  }

  function summarize(results) {
    return {
      total: results.length,
      ok: results.filter(item => item.status === OK).length,
      warn: results.filter(item => item.status === WARN).length,
      fail: results.filter(item => item.status === FAIL).length
    };
  }

  function run() {
    const results = collect();
    const summary = summarize(results);
    console.info("SelfTest:", summary);
    if (console.table) console.table(results.filter(item => item.status !== OK).map(({ group, name, status, detail }) => ({ group, name, status, detail })));
    return { summary, results };
  }

  const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[character]));

  function render(container) {
    const { summary, results } = run();
    const icon = { ok: "✓", warn: "!", fail: "✗" };
    container.innerHTML = `<p role="status"><b>${summary.fail ? "Есть ошибки" : "Ошибок нет"}</b>: ${summary.ok} из ${summary.total} проверок пройдено${summary.warn ? ", предупреждений: " + summary.warn : ""}${summary.fail ? ", ошибок: " + summary.fail : ""}.</p>
      ${results.map(item => `<details${item.status === OK ? "" : " open"}><summary>${icon[item.status]} ${esc(item.group)} · ${esc(item.name)}</summary><p class="m">${esc(item.detail || "без замечаний")}</p></details>`).join("")}`;
    return summary;
  }

  window.SelfTest = { run, render };

  if (/[?&]selftest=1/.test(location.search)) window.addEventListener("load", () => setTimeout(run, 500));
})();
