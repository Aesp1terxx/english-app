// Тренировка дня (10 минут) на Dashboard.
// План: до 5 просроченных карточек по одной (по порядку срока), затем до 5 адаптивных
// заданий Practice (сначала открытые ошибки, затем подбор по слабым темам).
// Состояние: S.daily = { date, goalSec, spentSec, cardsDone, tasksDone, tasksCorrect, session, updatedAt }.
// Зависимости читаются из window в момент вызова: SrsEngine, PracticeEngine.
(function () {
  "use strict";

  const GOAL_SEC = 600;
  const MAX_STEP_SEC = 120;
  const MAX_DAY_SEC = 86400;
  const CARD_LIMIT = 5;
  const TASK_LIMIT = 5;
  const ERROR_FIRST = 2;
  const RATINGS = [
    ["again", "Again", "Не помню"],
    ["hard", "Hard", "Сложно"],
    ["good", "Good", "Нормально"],
    ["easy", "Easy", "Легко"]
  ];
  const LONG_ANSWER = ["error-correction", "sentence-transformation"];
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const ROOTS = new WeakMap();

  const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  }[c]));
  const nowMs = () => Date.now();
  const dayKey = () => window.SrsEngine.dayKey();
  const dayNumber = () => Math.floor(Date.now() / 864e5);
  const clampInt = (value, max) => {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? Math.min(max, Math.floor(n)) : 0;
  };
  const fmtTime = sec => Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
  const isDue = (card, day) => {
    const due = Number(card.due);
    return !Number.isFinite(due) || due <= day;
  };

  // ===================== СОСТОЯНИЕ =====================

  function emptyDaily(date = "") {
    return { date, goalSec: GOAL_SEC, spentSec: 0, cardsDone: 0, tasksDone: 0, tasksCorrect: 0, session: null, updatedAt: 0 };
  }

  function normalizeSession(value) {
    if (!value || typeof value !== "object" || !Array.isArray(value.steps)) return null;
    const steps = value.steps
      .filter(step => step && (step.kind === "card" || step.kind === "task") &&
        typeof step.id === "string" && step.id && step.id.length <= 120)
      .slice(0, CARD_LIMIT + TASK_LIMIT)
      .map(step => ({ kind: step.kind, id: step.id }));
    if (!steps.length) return null;
    return {
      steps,
      index: clampInt(value.index, steps.length),
      stepAt: Number.isFinite(Number(value.stepAt)) ? Number(value.stepAt) : 0,
      revealed: value.revealed === true,
      done: value.done === true,
      lastCorrect: typeof value.lastCorrect === "boolean" ? value.lastCorrect : null,
      lastResponse: String(value.lastResponse == null ? "" : value.lastResponse).slice(0, 300)
    };
  }

  function normalizeDaily(value) {
    const src = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const date = typeof src.date === "string" && DATE_RE.test(src.date) ? src.date : "";
    const tasksDone = clampInt(src.tasksDone, 10000);
    return {
      date,
      goalSec: GOAL_SEC,
      spentSec: clampInt(src.spentSec, MAX_DAY_SEC),
      cardsDone: clampInt(src.cardsDone, 10000),
      tasksDone,
      tasksCorrect: Math.min(tasksDone, clampInt(src.tasksCorrect, 10000)),
      session: date ? normalizeSession(src.session) : null,
      updatedAt: Number.isFinite(Number(src.updatedAt)) ? Number(src.updatedAt) : 0
    };
  }

  // Более поздний день побеждает; внутри одного дня побеждает более свежая копия.
  function mergeDaily(localValue, remoteValue) {
    const local = normalizeDaily(localValue);
    const remote = normalizeDaily(remoteValue);
    if (local.date !== remote.date) return local.date > remote.date ? local : remote;
    return local.updatedAt >= remote.updatedAt ? local : remote;
  }

  // Сбрасывает счётчики при смене дня. Незавершённая сессия вчерашнего дня отбрасывается.
  function ensureToday(state) {
    const day = dayKey();
    const current = normalizeDaily(state.daily);
    state.daily = current.date !== day ? { ...emptyDaily(day), updatedAt: nowMs() } : current;
    return state.daily;
  }

  function creditStep(daily, seconds) {    const add = Math.min(MAX_STEP_SEC, Math.max(0, Math.round(Number(seconds) || 0)));
    daily.spentSec = Math.min(MAX_DAY_SEC, daily.spentSec + add);
    return add;
  }

  function elapsedSec(session) {
    return session.stepAt > 0 ? Math.max(0, (nowMs() - session.stepAt) / 1000) : 0;
  }

  function touch(daily) {
    daily.updatedAt = nowMs();
  }

  // ===================== ПЛАН =====================

  function buildPlan(input = {}) {
    const today = Number.isFinite(input.today) ? input.today : dayNumber();
    const cards = (Array.isArray(input.cards) ? input.cards : [])
      .filter(card => card && card.id != null && card.isNew !== true && isDue(card, today))
      .sort((a, b) => (Number(a.due) || 0) - (Number(b.due) || 0))
      .slice(0, CARD_LIMIT)
      .map(card => ({ kind: "card", id: String(card.id) }));
    const questions = window.PracticeEngine.pickAdaptiveQuestions(input.practice, {
      count: TASK_LIMIT,
      errorsFirst: ERROR_FIRST,
      diagnostic: input.diagnostic || null,
      isSlangEnabled: () => !!input.slangEnabled
    });
    return [...cards, ...questions.map(question => ({ kind: "task", id: question.id }))];
  }

  function findCard(state, id) {
    return (Array.isArray(state.cards) ? state.cards : []).find(card => card && String(card.id) === id) || null;
  }

  function findQuestion(id) {
    return window.PracticeEngine.getQuestions().find(question => question.id === id) || null;
  }

  function stepExists(state, step) {
    return step.kind === "card" ? !!findCard(state, step.id) : !!findQuestion(step.id);
  }

  function moveNext(session) {
    session.index += 1;
    session.stepAt = nowMs();
    session.revealed = false;
    session.done = false;
    session.lastCorrect = null;
    session.lastResponse = "";
  }

  // Пропускает шаги, которых больше нет (карточка удалена, задание изменено).
  function skipMissing(state, session) {
    while (session.index < session.steps.length && !stepExists(state, session.steps[session.index])) {
      moveNext(session);
    }
  }

  // ===================== ОТРИСОВКА =====================

  function renderIdle(state) {
    const day = dayNumber();
    const due = (Array.isArray(state.cards) ? state.cards : [])
      .filter(card => card && card.isNew !== true && isDue(card, day)).length;
    return `<p>План: до ${CARD_LIMIT} просроченных карточек по одной, затем ${TASK_LIMIT} заданий Practice, подобранных под твои ошибки.</p>
      <p class="m">Сейчас к повторению: ${due} карточек.</p>
      <div class="row"><button class="p" type="button" data-dt="start">Начать тренировку</button></div>`;
  }

  function renderFinish(daily) {
    const goalDone = daily.spentSec >= daily.goalSec;
    const left = Math.max(0, daily.goalSec - daily.spentSec);
    return `<h3>Тренировка завершена</h3>
      <p>Время: ${fmtTime(daily.spentSec)} · карточек: ${daily.cardsDone} · заданий: ${daily.tasksDone} (верно ${daily.tasksCorrect})</p>
      <p class="m">${goalDone ? "Дневная цель выполнена. Отлично!" : "До цели осталось " + fmtTime(left) + ". Можно запустить ещё один блок."}</p>
      <div class="row"><button class="p" type="button" data-dt="start">Ещё один блок</button><button type="button" data-dt="close">Готово</button></div>`;
  }

  function renderCard(state, session, step) {
    const card = findCard(state, step.id);
    if (!card) return "";
    const front = esc(card.f || "Без вопроса");
    if (!session.revealed) {
      return `<div class="dt-step"><div class="m">Вспомни ответ</div><div class="dt-text">${front}</div>
        <div class="row"><button class="p" type="button" data-dt="reveal">Показать ответ</button></div></div>`;
    }
    return `<div class="dt-step"><div class="m">Ответ</div><div class="dt-text">${front}</div><div class="out">${esc(card.b || "Без ответа")}</div>
      <p class="m">Насколько легко вспомнил?</p>
      <div class="review-ratings">${RATINGS.map(([id, label, hint], i) =>        `<button type="button" class="${i === 0 ? "s" : i === 2 ? "p" : ""}" data-dt="rate" data-rating="${id}">${label}<small>${hint}</small></button>`
      ).join("")}</div></div>`;
  }

  function renderTask(session, step) {
    const question = findQuestion(step.id);
    if (!question) return "";
    const hint = question.baseWord ? `<p class="m">Образуйте слово от: <b>${esc(question.baseWord)}</b></p>`
      : question.keyword ? `<p class="m">Ключевое слово: <b>${esc(question.keyword)}</b></p>` : "";
    const head = `<div class="m">${esc(question.topicTitle)} · ${esc(question.level)}</div>
      ${question.passage ? `<div class="practice-passage">${esc(question.passage)}</div>` : ""}
      <p class="dt-prompt">${esc(question.prompt)}</p>${hint}`;

    if (session.done) {
      const correct = session.lastCorrect === true;
      return `<div class="dt-step">${head}
        <div class="dt-feedback ${correct ? "ok" : "bad"}" role="status" aria-live="polite">
          <b>${correct ? "Верно!" : "Пока не так"}</b>
          ${correct ? "" : `<p>Твой ответ: ${esc(session.lastResponse)}</p>`}
          <p><b>Правильный ответ:</b> ${esc(question.answer)}</p>
          <p>${esc(question.explanation)}</p>
          <p class="m">Типичная ошибка: ${esc(question.mistakeReason)}</p>
        </div>
        <div class="row"><button class="p" type="button" data-dt="next">Дальше</button></div></div>`;
    }

    if (question.type === "multiple-choice") {
      return `<div class="dt-step">${head}<div class="choice-list" role="group" aria-label="Варианты ответа">${
        question.options.map(option => `<button type="button" data-dt="choose" data-value="${esc(option)}">${esc(option)}</button>`).join("")
      }</div></div>`;
    }

    const control = LONG_ANSWER.includes(question.type)
      ? `<textarea name="answer" rows="3" data-dt-input required autocomplete="off" aria-label="Твой ответ"></textarea>`
      : `<input name="answer" type="text" data-dt-input required autocomplete="off" aria-label="Твой ответ">`;
    return `<div class="dt-step">${head}<form data-dt-form>${control}
      <div class="row"><button class="p" type="submit">Проверить</button></div></form></div>`;
  }

  function renderStep(state, session) {
    const step = session.steps[session.index];
    const meta = `<div class="m">Шаг ${session.index + 1} из ${session.steps.length} · ${step.kind === "card" ? "просроченная карточка" : "задание Practice"}</div>`;
    return meta + (step.kind === "card" ? renderCard(state, session, step) : renderTask(session, step));
  }

  function render(view) {
    const state = view.getState();
    const daily = ensureToday(state);
    const session = daily.session;
    if (session) skipMissing(state, session);
    const pct = Math.min(100, Math.round(daily.spentSec / daily.goalSec * 100));
    const head = `<section class="c dt-card" aria-labelledby="dt-title">
      <div class="row"><h2 id="dt-title">Тренировка дня · 10 минут</h2>
        <span class="pill">${daily.spentSec >= daily.goalSec ? "Цель выполнена" : "В процессе"}</span></div>
      <div class="m">Сегодня: ${fmtTime(daily.spentSec)} из ${fmtTime(daily.goalSec)} · карточек ${daily.cardsDone} · заданий ${daily.tasksDone} (верно ${daily.tasksCorrect})</div>
      <div class="bar" role="progressbar" aria-label="Дневная цель" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>`;
    let body;
    if (!session) body = renderIdle(state);
    else if (session.index >= session.steps.length) body = renderFinish(daily);
    else body = renderStep(state, session);
    const notice = view.notice ? `<p class="m" role="status">${esc(view.notice)}</p>` : "";
    view.notice = "";
    view.root.innerHTML = head + notice + body + "</section>";
    const input = view.root.querySelector("[data-dt-input]");
    if (input) input.focus();
  }

  // ===================== ДЕЙСТВИЯ =====================

  function commit(view) {
    view.save();
    render(view);
  }

  function startSession(view) {    const state = view.getState();
    const daily = ensureToday(state);
    const steps = buildPlan({
      cards: state.cards,
      practice: state.practice,
      diagnostic: state.diagnostic,
      slangEnabled: !!(state.slang && state.slang.enabled)
    });
    if (!steps.length) {
      view.notice = "Сегодня нечего повторять: открой Practice или добавь карточки.";
      render(view);
      return;
    }
    daily.session = { steps, index: 0, stepAt: nowMs(), revealed: false, done: false, lastCorrect: null, lastResponse: "" };
    touch(daily);
    commit(view);
  }

  function revealCard(view) {
    const state = view.getState();
    const session = ensureToday(state).session;
    if (!session || session.index >= session.steps.length) return;
    if (session.steps[session.index].kind !== "card" || session.revealed) return;
    session.revealed = true;
    commit(view);
  }

  function rateCard(view, rating) {
    if (!RATINGS.some(([id]) => id === rating)) return;
    const state = view.getState();
    const daily = ensureToday(state);
    const session = daily.session;
    if (!session || session.index >= session.steps.length) return;
    const step = session.steps[session.index];
    if (step.kind !== "card" || !session.revealed) return;

    const card = findCard(state, step.id);
    creditStep(daily, elapsedSec(session));
    daily.cardsDone += 1;
    moveNext(session);
    touch(daily);
    // gradeCard пишет оценку в SRS-события и сам вызывает save() приложения.
    if (card && window.SrsEngine) window.SrsEngine.gradeCard(card, rating);
    commit(view);
  }

  function answerTask(view, response) {
    const state = view.getState();
    const daily = ensureToday(state);
    const session = daily.session;
    if (!session || session.done || session.index >= session.steps.length) return;
    const step = session.steps[session.index];
    if (step.kind !== "task") return;
    const question = findQuestion(step.id);
    const text = String(response == null ? "" : response).trim();
    if (!question || !text) return;

    const grade = window.PracticeEngine.evaluateAnswer(question, text);
    const record = window.PracticeEngine.buildAttemptRecord(question, text, grade.correct, grade.note, "daily");
    state.practice = window.PracticeEngine.appendAttempt(state.practice, record);

    creditStep(daily, elapsedSec(session));
    daily.tasksDone += 1;
    if (grade.correct) daily.tasksCorrect += 1;
    session.done = true;
    session.lastCorrect = grade.correct;
    session.lastResponse = text.slice(0, 300);
    touch(daily);
    commit(view);
  }

  function nextStep(view) {
    const state = view.getState();
    const daily = ensureToday(state);
    const session = daily.session;
    if (!session || !session.done) return;
    moveNext(session);
    touch(daily);
    commit(view);
  }

  function closeSession(view) {
    const daily = ensureToday(view.getState());
    daily.session = null;
    touch(daily);
    commit(view);
  }

  function onClick(event) {
    const view = ROOTS.get(event.currentTarget);
    const button = event.target.closest("[data-dt]");
    if (!view || !button) return;
    switch (button.dataset.dt) {
      case "start": startSession(view); break;
      case "reveal": revealCard(view); break;
      case "rate": rateCard(view, button.dataset.rating); break;
      case "choose": answerTask(view, button.dataset.value); break;
      case "next": nextStep(view); break;
      case "close": closeSession(view); break;
      default: break;
    }
  }

  function onSubmit(event) {
    const form = event.target.closest("[data-dt-form]");
    if (!form) return;
    event.preventDefault();
    const view = ROOTS.get(event.currentTarget);
    const field = form.querySelector("[name=answer]");
    if (view && field) answerTask(view, field.value);
  }

  // ===================== ПУБЛИЧНЫЙ API =====================

  function mount(root, options) {
    if (!root || !options || typeof options.getState !== "function") {
      throw new Error("DailyTraining.mount: нужны root и getState");
    }    const view = {
      root,
      getState: options.getState,
      save: typeof options.save === "function" ? options.save : () => {},
      notice: ""
    };
    ROOTS.set(root, view);
    if (!root.dataset.dtBound) {
      root.addEventListener("click", onClick);
      root.addEventListener("submit", onSubmit);
      root.dataset.dtBound = "1";
    }
    render(view);
    return view;
  }

  window.DailyTraining = Object.freeze({
    mount,
    buildPlan,
    normalizeDaily,
    mergeDaily,
    ensureToday,
    creditStep,
    GOAL_SEC,
    MAX_STEP_SEC,
    CARD_LIMIT,
    TASK_LIMIT
  });
})();
