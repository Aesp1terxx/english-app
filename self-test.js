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

    // ---------- Этап 2 ----------
    check("Этап 2", "COURSE_CONTENT: все наборы на месте", () => {
      const c = window.COURSE_CONTENT;
      need(c, "course-content.js не подключён");
      ["SW","LINK","TOP","UPG","PE","LES","SEEDV","PIT","SEEDN","SEEDC"].forEach(key => need(c[key] && Object.keys(c[key]).length, "Пустой набор " + key));
      need(new Set(c.LES.map(lesson => lesson[0])).size === c.LES.length, "Повторяющийся код урока в LES");
      return c.LES.length + " уроков";
    });
    check("Этап 2", "SrsEngine: контракт", () => {
      const e = window.SrsEngine;
      need(e, "srs-engine.js не подключён");
      ["gradeCard","ensureReviewSession","reviewStats","migrateCardSrs","normalizeSrsState","mergeSrsState","vReview","vCards"].forEach(key => need(typeof e[key] === "function", "Нет функции " + key));
      const event = { id: "t1", cardId: "x", rating: "good", day: "2026-01-01", ts: 1 };
      const once = e.mergeSrsState({ reviewEvents: [event] }, { reviewEvents: [clone(event)] });
      need(once.reviewEvents.length === 1, "mergeSrsState дублирует события");
    });
    check("Этап 2", "AIAdapter: конфигурация и формат запроса", () => {
      const ai = window.AIAdapter;
      const config = { baseUrl: "https://example.test/v1/", apiKey: "k", model: "m" };
      const request = ai.buildRequest(config, "hi");
      need(request.url === "https://example.test/v1/chat/completions", "Неверный URL");
      need(JSON.parse(request.options.body).messages[0].content === "hi", "Неверное тело запроса");
      need(ai.parseResponse({ choices: [{ message: { content: " ok " } }] }) === "ok", "Неверный разбор ответа");
      let rejected = false;
      try { ai.validate({ ...config, baseUrl: "http://example.test" }); } catch (error) { rejected = true; }
      need(rejected, "Принят незащищённый http-адрес");
    });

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

        // ---------- Синхронизация: tombstones, события, миграция ----------
    check("Синхронизация", "SyncStage1: hashRecord устойчив к порядку ключей", () => {
      const S1 = window.SyncStage1;
      need(S1, "sync-stage1.js не загружен");
      const a = S1.hashRecord({ b: 1, a: { y: 2, x: 1 } });
      const b = S1.hashRecord({ a: { x: 1, y: 2 }, b: 1 });
      need(a === b, "hashRecord зависит от порядка ключей");
      need(a !== S1.hashRecord({ b: 1, a: { x: 1, y: 3 } }), "hashRecord не замечает изменение");
      return "ok";
    });

    check("Синхронизация", "SyncStage1: normalizeSyncState на мусоре", () => {
      const S1 = window.SyncStage1;
      need(S1, "sync-stage1.js не загружен");
      const normalized = S1.normalizeSyncState(null);
      need(normalized.version === 1, "version");
      need(normalized.hashes.flashcards && normalized.hashes.notes && normalized.hashes.errors, "hashes");
      need(normalized.cursors.practice_attempts === "" && normalized.cursors.srs_events === "", "cursors");
      garbage.forEach(value => S1.normalizeSyncState(clone(value === undefined ? null : value)));
      const once = S1.normalizeSyncState({ hashes: { flashcards: { a: "1" } }, tombstones: { notes: { n1: 123 } } });
      need(same(once, S1.normalizeSyncState(once)), "normalizeSyncState не идемпотентна");
      return "ok";
    });

    check("Синхронизация", "Tombstones: pendingDeletes + метка времени", () => {
      const S1 = window.SyncStage1;
      need(S1, "sync-stage1.js не загружен");
      const state = { pendingDeletes: { flashcards: [], notes: [], errors: [] }, sync: null };
      S1.markDeleted(state, "notes", "n1", 1000);
      need(state.pendingDeletes.notes.includes("n1"), "pendingDeletes не пополнился");
      need(state.sync.tombstones.notes.n1 === 1000, "метка tombstone не записана");
      S1.markDeleted(state, "notes", "n1", 500);
      need(state.sync.tombstones.notes.n1 === 1000, "tombstone должен брать максимум времени");
      const restored = S1.normalizeSyncState(state.sync);
      need(restored.tombstones.notes.n1 === 1000, "tombstone потерян при нормализации");
      S1.syncPendingTombstones(state);
      need(state.sync.tombstones.notes.n1 === 1000, "syncPendingTombstones перезаписал время");
      return "ok";
    });

    check("Синхронизация", "Курсор событий учитывает updated_at (tombstones)", () => {
      const S1 = window.SyncStage1;
      need(S1, "sync-stage1.js не загружен");
      const rows = [
        { created_at: "2026-01-01T00:00:00.000Z", updated_at: "2026-01-01T00:00:00.000Z" },
        { created_at: "2026-01-01T00:00:00.000Z", updated_at: "2026-02-01T00:00:00.000Z" }
      ];
      const cursor = S1.maxUpdatedAt(rows);
      need(cursor === "2026-02-01T00:00:00.000Z", "курсор должен брать updated_at, а не created_at");
      return cursor;
    });

    check("Синхронизация", "SRS event: ts, идемпотентность, отбор мусора", () => {
      const S1 = window.SyncStage1;
      need(S1, "sync-stage1.js не загружен");
      const event = S1.normalizeSrsEvent({ id: "e1", cardId: "c1", day: "2026-01-01", rating: "good" });
      need(event && event.ts > 0, "ts не добавлен");
      need(same(event, S1.normalizeSrsEvent(event)), "normalizeSrsEvent не идемпотентна");
      need(S1.normalizeSrsEvent({ ...event, rating: "bad" }) === null, "неизвестная оценка должна отклоняться");
      return "ts=" + event.ts;
    });

    check("Синхронизация", "События: дедупликация и повторный сбор", () => {
      const S1 = window.SyncStage1;
      need(S1, "sync-stage1.js не загружен");
      const attemptA = { id: "a1", questionId: "q1", timestamp: "2026-01-01T10:00:00.000Z", correct: true };
      const attemptB = { id: "a2", questionId: "q2", timestamp: "2026-01-02T10:00:00.000Z", correct: false };
      const review = { id: "e1", cardId: "c1", day: "2026-01-01", rating: "good" };
      const writing = { id: "w1", kind: "writing", timestamp: "2026-01-01T11:00:00.000Z", scores: { task: 3, coherence: 3, lexis: 3, grammar: 3 } };
      const speaking = { id: "s1", kind: "speaking", timestamp: "2026-01-02T11:00:00.000Z", scores: { task: 3, coherence: 3, lexis: 3, grammar: 3 } };
      const state = {
        practice: { attempts: [attemptA, attemptA, attemptB] },
        srs: { reviewEvents: [review, review] },
        labs: { writing: [writing, writing], speaking: [speaking] }
      };
      const first = S1.collectEvents(state);
      need(first.practice_attempts.length === 2, "попытки не дедуплицированы");
      need(first.srs_events.length === 1, "reviewEvents не дедуплицированы");
      need(first.lab_entries.length === 2, "lab_entries не дедуплицированы");
      const second = S1.collectEvents(state);
      need(same(first, second), "повторный сбор изменил набор событий");

      const since = S1.eventTs("practice_attempts", attemptA);
      const fresh = S1.selectEventsSince("practice_attempts", first.practice_attempts, since);
      need(fresh.length === 1 && fresh[0].id === "a2", "selectEventsSince вернул не только новые события");
      return "2 попытки, 1 SRS, 2 Labs";
    });

    check("Синхронизация", "mergeRecords: tombstone удаляет, локальная правка побеждает", () => {
      const S1 = window.SyncStage1;
      need(S1, "sync-stage1.js не загружен");
      const local = [{ id: "a", t: "local" }, { id: "b", t: "local" }];
      const cloud = [
        { legacy_id: "a", data: { id: "a", t: "cloud" }, deleted_at: null },
        { legacy_id: "b", data: { id: "b", t: "cloud" }, deleted_at: "2026-01-01T00:00:00.000Z" }
      ];
      const merged = S1.mergeRecords(local, cloud, "notes", new Set());
      need(merged.length === 1 && merged[0].id === "a", "tombstone не удалил запись b");
      need(merged[0].t === "cloud", "без локальной правки должна победить облачная версия");
      const dirty = S1.mergeRecords(local, cloud, "notes", new Set(["a"]));
      need(dirty.length === 1 && dirty[0].t === "local", "локальная правка должна побеждать");
      return "ok";
    });

    check("Синхронизация", "applyRemoteEvents: SRS идемпотентно", () => {
      const S1 = window.SyncStage1;
      need(S1, "sync-stage1.js не загружен");
      const state = { srs: { dailyNewLimit: 10, reviewEvents: [], session: null, updatedAt: 0 } };
      const rows = [{ legacy_id: "e1", data: { id: "e1", cardId: "c1", day: "2026-01-01", rating: "good" }, created_at: "2026-01-01T00:00:00.000Z", deleted_at: null }];
      need(S1.applyRemoteEvents(state, "srs_events", rows) === true, "изменение не применено");
      S1.applyRemoteEvents(state, "srs_events", rows);
      need(state.srs.reviewEvents.length === 1, "remote SRS event продублирован");
      need(state.srs.reviewEvents[0].ts > 0, "remote SRS event без ts");
      return "ok";
    });

    check("Синхронизация", "syncSettingsPayload: без тяжёлых массивов", () => {
      if (typeof syncSettingsPayload !== "function") return warn("Функция недоступна вне index.html");
      const payload = syncSettingsPayload();
      need(payload.srs && !Object.prototype.hasOwnProperty.call(payload.srs, "reviewEvents"), "srs.reviewEvents остался в настройках");
      need(payload.practice && !Object.prototype.hasOwnProperty.call(payload.practice, "attempts"), "practice.attempts остались в настройках");
      need(payload.labs && !Object.prototype.hasOwnProperty.call(payload.labs, "writing") && !Object.prototype.hasOwnProperty.call(payload.labs, "speaking"), "labs.writing/speaking остались в настройках");
      need(payload.labs && payload.labs.drafts && typeof payload.labs.drafts === "object", "черновики Labs должны остаться");
      need(payload.practice && payload.practice.selection && typeof payload.practice.selection === "object", "selection должна остаться");
      return "ok";
    });

    check("Синхронизация", "supabaseStore: контракт tombstones / events", () => {
      const store = window.supabaseStore;
      if (!store) return warn("supabase-store.js не загружен");
      need(typeof store.saveEvents === "function", "нет saveEvents");
      need(typeof store.markDeleted === "function", "нет markDeleted");
      need(typeof store.deleteMissingRecords !== "function", "опасный deleteMissingRecords всё ещё доступен");
      need(typeof store.getSession === "function", "нет getSession");
      return "ok";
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
