(function () {
  "use strict";

  const ACCURACY_TARGET = 70;
  const REPEAT_TARGET = 80;
  const MIN_ATTEMPTS = 5;
  const REPEAT_MIN_REPS = 1;

  const cardKey = value => String(value == null ? "" : value).trim().replace(/\s+/g, " ").toLowerCase();

  function units() {
    return (Array.isArray(window.LIBRARY_PACKS) ? window.LIBRARY_PACKS : []).filter(unit =>
      unit && typeof unit.id === "string" && Array.isArray(unit.vocab) && Array.isArray(unit.tasks)
    );
  }

  function normalizeLibrary(value) {
    const source = value && typeof value === "object" ? value : {};
    const raw = source.completed && typeof source.completed === "object" ? source.completed : {};
    const completed = {};
    Object.entries(raw).forEach(([id, timestamp]) => {
      const time = Number(timestamp);
      if (typeof id === "string" && Number.isFinite(time) && time > 0) completed[id] = time;
    });
    return { completed };
  }

  // Закрытие юнита необратимо: при объединении побеждает более раннее закрытие.
  function mergeLibrary(localValue, remoteValue) {
    const local = normalizeLibrary(localValue);
    const remote = normalizeLibrary(remoteValue);
    const completed = { ...remote.completed };
    Object.entries(local.completed).forEach(([id, timestamp]) => {
      completed[id] = completed[id] ? Math.min(timestamp, completed[id]) : timestamp;
    });
    return { completed };
  }

  function findPracticeTopic(topicId) {
    const packs = Array.isArray(window.PRACTICE_PACKS) ? window.PRACTICE_PACKS : [];
    for (const pack of packs) {
      const topic = (Array.isArray(pack.topics) ? pack.topics : []).find(item => item.id === topicId);
      if (topic) return topic;
    }
    return null;
  }

  function getUnitProgress(unit, state, cards) {
    const practice = window.PracticeEngine.normalizeState(state.practice);
    const topicIds = Array.isArray(unit.tasks) ? unit.tasks : [];
    const attempts = practice.attempts.filter(item => topicIds.includes(item.topic));
    const correct = attempts.filter(item => item.correct).length;
    const accuracy = attempts.length ? Math.round(correct / attempts.length * 100) : 0;

    const keys = new Set(unit.vocab.map(item => cardKey(item.w)));
    const repeatedKeys = new Set(
      (Array.isArray(cards) ? cards : [])
        .filter(card => card && keys.has(cardKey(card.f)) && (Number(card.reps) || 0) >= REPEAT_MIN_REPS)
        .map(card => cardKey(card.f))
    );
    const repeated = repeatedKeys.size;
    const repetition = keys.size ? Math.round(repeated / keys.size * 100) : 0;

    const done = attempts.length >= MIN_ATTEMPTS && accuracy >= ACCURACY_TARGET && repetition >= REPEAT_TARGET;
    return {
      attempts: attempts.length,
      accuracy,
      cardsTotal: keys.size,
      cardsRepeated: repeated,
      repetition,
      done
    };
  }

  // Меняет state.library in place. Возвращает true, если появилось новое закрытие.
  function closeFinishedUnits(state, cards, now = Date.now()) {
    if (!state.library || !state.library.completed) state.library = { completed: {} };
    let changed = false;
    units().forEach(unit => {
      if (state.library.completed[unit.id]) return;
      if (getUnitProgress(unit, state, cards).done) {
        state.library.completed[unit.id] = now;
        changed = true;
      }
    });
    return changed;
  }

  window.LibraryEngine = {
    units,
    normalizeLibrary,
    mergeLibrary,
    findPracticeTopic,
    getUnitProgress,
    closeFinishedUnits,
    cardKey
  };
})();
