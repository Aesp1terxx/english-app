(function () {
  "use strict";

  const LEVELS = ["B1", "B1+", "B2"];
  const CATEGORIES = ["grammar", "vocabulary", "use-of-english", "reading", "writing", "listening", "all"];
  const CATEGORY_TITLES = {
    grammar: "Grammar Practice",
    vocabulary: "Vocabulary Practice",
    "use-of-english": "Use of English",
    reading: "Reading",
    writing: "Writing",
    listening: "Listening",
    all: "Mixed Practice"
  };
  const TYPE_LABELS = {
    "multiple-choice": "Multiple Choice",
    "gap-filling": "Gap Filling",
    "word-formation": "Word Formation",
    "error-correction": "Error Correction",
    "sentence-transformation": "Sentence Transformations",
    "open-response": "Open Response"
  };
  const ROOTS = new WeakSet();
  let active = null;

  function getTopics() {
    const packs = Array.isArray(window.PRACTICE_PACKS) ? window.PRACTICE_PACKS : [];
    return packs.flatMap(pack => Array.isArray(pack.topics) ? pack.topics.map(item => ({ ...item, packId: pack.id, source: item.source || pack.source || "builtin" })) : []);
  }

    function validateSlang(question) {
    const slang = question.slang;
    if (!slang || typeof slang !== "object" ||
        typeof slang.casual !== "string" || typeof slang.neutral !== "string" ||
        typeof slang.note !== "string" ||
        (slang.slangId !== undefined && typeof slang.slangId !== "string")) {
      throw new Error("Invalid slang block in question: " + question.id);
    }
  }

  // ===== Reading & Listening: сегменты и разбор =====
  const SUBSKILLS = {
    gist: "общая идея",
    detail: "детали",
    inference: "вывод",
    attitude: "отношение автора",
    reference: "ссылки и связи",
    vocab: "слова в контексте"
  };

  // Делит passage / audio на сегменты-предложения (для разбора по сегментам).
  // Не используйте в текстах десятичные дроби и сокращения с точкой (p.m., Mr.).
  function splitSegments(text) {
    const source = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
    if (!source) return [];
    return (source.match(/[^.!?]+(?:[.!?]+["')\]]*|$)/g) || []).map(part => part.trim()).filter(Boolean);
  }

  function validateEvidence(question) {
    const count = splitSegments(question.passage || question.audio || "").length;
    if (!Array.isArray(question.evidence) || !question.evidence.length || !count ||
        question.evidence.some(index => !Number.isInteger(index) || index < 0 || index >= count)) {
      throw new Error("Invalid evidence segments in question: " + question.id);
    }
    if (question.subskill !== undefined && !Object.prototype.hasOwnProperty.call(SUBSKILLS, question.subskill)) {
      throw new Error("Unknown subskill in question: " + question.id);
    }
  }

  function getQuestions() {
    const questions = new Set();
    return getTopics().flatMap(item => {
      if (!CATEGORIES.includes(item.category) || item.category === "all" || !Array.isArray(item.questions)) {
        throw new Error("Invalid Practice topic: " + item.id);
      }
      return item.questions.map(question => {
        if (!question || typeof question.id !== "string" || questions.has(question.id) ||
            !LEVELS.includes(question.level) || !Object.prototype.hasOwnProperty.call(TYPE_LABELS, question.type) ||
            typeof question.prompt !== "string" || typeof question.answer !== "string" ||
            typeof question.explanation !== "string" || typeof question.mistakeReason !== "string") {
          throw new Error("Invalid or duplicate Practice question in topic: " + item.id);
        }
        if (question.type === "multiple-choice" &&
            (!Array.isArray(question.options) || !question.options.includes(question.answer))) {
          throw new Error("Multiple Choice answer is missing from options: " + question.id);
        }
        if (question.type === "open-response" && !Array.isArray(question.checklist)) {
          throw new Error("Open Response question requires a checklist: " + question.id);
        }
        if (question.orderFree !== undefined && typeof question.orderFree !== "boolean") {
          throw new Error("orderFree must be boolean: " + question.id);
        }
        if (question.slang !== undefined) validateSlang(question);
        if (question.evidence !== undefined) validateEvidence(question);
        questions.add(question.id);
        return {
          ...question,
          category: item.category,
          topic: item.id,
          topicTitle: item.title,
          packId: item.packId,
          source: item.source || "builtin",
          slangOnly: item.slangOnly === true
        };
      });
    });
  }

  function registerPack(pack) {
    if (!pack || typeof pack.id !== "string" || !pack.id.trim() ||
        !Array.isArray(pack.topics) || !pack.topics.length) {
      throw new Error("A Practice pack requires an ID and at least one topic.");
    }
    const packs = Array.isArray(window.PRACTICE_PACKS) ? window.PRACTICE_PACKS : [];
    if (packs.some(existing => existing.id === pack.id)) throw new Error("Duplicate Practice pack ID: " + pack.id);
    const existingTopics = new Set(getTopics().map(item => item.id));
    for (const item of pack.topics) {
      if (!item || typeof item.id !== "string" || existingTopics.has(item.id)) {
        throw new Error("Duplicate or invalid Practice topic ID in pack: " + pack.id);
      }
      existingTopics.add(item.id);
    }
    window.PRACTICE_PACKS = packs.concat(pack);
    try {
      getQuestions();
    } catch (error) {
      window.PRACTICE_PACKS = packs;
      throw error;
    }
    return true;
  }

    // Удаляет все пакеты с указанным source (например, "user") перед повторной регистрацией.
  function removePacksBySource(source) {
    const packs = Array.isArray(window.PRACTICE_PACKS) ? window.PRACTICE_PACKS : [];
    window.PRACTICE_PACKS = packs.filter(pack => pack.source !== source);
    return true;
  }

  function normalizeState(value) {
    const source = value && typeof value === "object" ? value : {};
    const selection = source.selection && typeof source.selection === "object" ? source.selection : {};
    const attempts = new Map();
    if (Array.isArray(source.attempts)) {
      source.attempts.forEach(attempt => {
        if (!attempt || typeof attempt !== "object" || typeof attempt.id !== "string" ||
            typeof attempt.questionId !== "string" || typeof attempt.timestamp !== "string" ||
            typeof attempt.correct !== "boolean") return;        attempts.set(attempt.id, { ...attempt });
      });
    }
    return {
      version: 1,
      updatedAt: Number.isFinite(Number(source.updatedAt)) ? Number(source.updatedAt) : 0,
      selection: {
        category: CATEGORIES.includes(selection.category) ? selection.category : "grammar",
        topic: typeof selection.topic === "string" ? selection.topic : "",
        type: Object.prototype.hasOwnProperty.call(TYPE_LABELS, selection.type) ? selection.type : "all",
        level: ["auto", ...LEVELS].includes(selection.level) ? selection.level : "auto"
      },
      headerLevel: typeof source.headerLevel === "string" ? source.headerLevel : "",
      attempts: [...attempts.values()].sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    };
  }

  function mergeStates(localValue, remoteValue) {
    const local = normalizeState(localValue);
    const remote = normalizeState(remoteValue);
    const attempts = new Map();
    [...remote.attempts, ...local.attempts].forEach(attempt => attempts.set(attempt.id, attempt));
    const latest = local.updatedAt >= remote.updatedAt ? local : remote;
    return {
      version: 1,
      updatedAt: Math.max(local.updatedAt, remote.updatedAt),
      selection: { ...latest.selection },
      attempts: [...attempts.values()].sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    };
  }

    const CONTRACTION_RULES = [
    [/\bcan't\b/g, "can not"],
    [/\bcannot\b/g, "can not"],
    [/\bwon't\b/g, "will not"],
    [/\bshan't\b/g, "shall not"],
    [/\b([a-z]+)n't\b/g, "$1 not"],
    [/\blet's\b/g, "let us"],
    [/\b(it|that|there|here|what|where|who|he|she|how)'s (been|got|had)\b/g, "$1 has $2"],
    [/\b(it|that|there|here|what|where|who|he|she|how)'s\b/g, "$1 is"],
    [/\bi'm\b/g, "i am"],
    [/\b(we|you|they)'re\b/g, "$1 are"],
    [/\b(i|we|you|they)'ve\b/g, "$1 have"],
    [/\b([a-z]+)'ll\b/g, "$1 will"],
    [/\b(i|you|he|she|we|they)'d\b/g, "$1 would"]
  ];

  function canonicalTokens(value) {
    let text = String(value == null ? "" : value)
      .toLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/[“”]/g, "\"");
    CONTRACTION_RULES.forEach(([pattern, replacement]) => {
      text = text.replace(pattern, replacement);
    });
    return text
      .replace(/[^\p{L}\p{N}\s-]+/gu, " ")
      .split(/\s+/)
      .filter(Boolean);
  }

  function editDistance(a, b) {
    const rows = a.length + 1;
    const cols = b.length + 1;
    const d = Array.from({ length: rows }, (_, i) =>
      Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
    );
    for (let i = 1; i < rows; i += 1) {
      for (let j = 1; j < cols; j += 1) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[a.length][b.length];
  }

  function tokensMatch(response, expected, tolerant) {
    if (response === expected) return true;
    if (!tolerant) return false;
    if (response.length < 6 || expected.length < 6) return false;
    if (Math.abs(response.length - expected.length) > 2) return false;
    if (response[0] !== expected[0]) return false;
    if (response.slice(-2) !== expected.slice(-2)) return false;
    const allowed = Math.max(response.length, expected.length) >= 10 ? 2 : 1;
    return editDistance(response, expected) <= allowed;
  }

  function matchesInOrder(response, expected, tolerant) {
    return response.length === expected.length &&
      response.every((token, index) => tokensMatch(token, expected[index], tolerant));
  }

  function matchesAnyOrder(response, expected, tolerant) {
    if (response.length !== expected.length) return false;
    const used = new Array(expected.length).fill(false);
    return response.every(token => {
      const index = expected.findIndex((word, position) => !used[position] && tokensMatch(token, word, tolerant));
      if (index === -1) return false;
      used[index] = true;
      return true;
    });
  }

  function evaluateAnswer(question, value) {
    const response = canonicalTokens(value);
    const expectedSets = [question.answer, ...(Array.isArray(question.answers) ? question.answers : [])]
      .map(canonicalTokens)
      .filter(tokens => tokens.length);
    if (!response.length || !expectedSets.length) return { correct: false, note: "" };

    const tolerant = question.type !== "multiple-choice" && question.strict !== true;
    const orderFree = question.orderFree === true;
    const checks = [
      { note: "", test: (r, e) => matchesInOrder(r, e, false) },
      { note: "order", test: (r, e) => orderFree && matchesAnyOrder(r, e, false) },
      { note: "typo", test: (r, e) => tolerant && matchesInOrder(r, e, true) },
      { note: "typo", test: (r, e) => tolerant && orderFree && matchesAnyOrder(r, e, true) }
    ];

    for (const check of checks) {
      if (expectedSets.some(expected => check.test(response, expected))) {
        return { correct: true, note: check.note };
      }
    }
    return { correct: false, note: "" };
  }

  function gradeAnswer(question, value) {
    return evaluateAnswer(question, value).correct;
  }

  function attemptId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
  }

  function sortAttempts(attempts) {
    return [...attempts].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }

  function getCurrentLevel(stateValue) {
    const state = normalizeState(stateValue);
    // Уровень из шапки главный; вне диапазона контента берётся ближайший.
    if (state.headerLevel) return ["B2", "C1"].includes(state.headerLevel) ? "B2" : state.headerLevel === "B1+" ? "B1+" : "B1";
    let levelIndex = 0;
    for (let index = 0; index < LEVELS.length - 1; index += 1) {
      const level = LEVELS[levelIndex];
      const recent = sortAttempts(state.attempts.filter(attempt => attempt.level === level)).slice(-10);
      const topicCount = new Set(recent.map(attempt => attempt.topic)).size;
      const accuracy = recent.length
        ? recent.filter(attempt => attempt.correct).length / recent.length
        : 0;
      if (recent.length < 8 || topicCount < 3) break;
      if (accuracy < 0.5 && levelIndex > 0) {
        levelIndex -= 1;
        break;
      }
      if (accuracy < 0.8) break;
      levelIndex += 1;
    }
    if (levelIndex === LEVELS.length - 1) {
      const recent = sortAttempts(state.attempts.filter(attempt => attempt.level === LEVELS[levelIndex])).slice(-10);
      const topicCount = new Set(recent.map(attempt => attempt.topic)).size;
      const accuracy = recent.length
        ? recent.filter(attempt => attempt.correct).length / recent.length
        : 0;
      if (recent.length >= 8 && topicCount >= 3 && accuracy < 0.5) levelIndex -= 1;
    }
    return LEVELS[levelIndex];
  }

  function getMistakeHistory(stateValue) {
    const state = normalizeState(stateValue);
    const grouped = new Map();
    sortAttempts(state.attempts).forEach(attempt => {
      const group = grouped.get(attempt.questionId) || { wrongAttempts: 0, latestAttempt: null, latestWrong: null };
      if (!attempt.correct) group.wrongAttempts += 1;
      group.latestAttempt = attempt;
      if (!attempt.correct) group.latestWrong = attempt;
      grouped.set(attempt.questionId, group);
    });
    return [...grouped.values()]
      .filter(group => group.latestWrong)
      .map(group => ({
        ...group.latestWrong,
        wrongAttempts: group.wrongAttempts,        repeatErrors: Math.max(0, group.wrongAttempts - 1),
        resolved: Boolean(group.latestAttempt && group.latestAttempt.correct),
        lastAttemptAt: group.latestAttempt && group.latestAttempt.timestamp
      }))
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }

  function getMistakes(stateValue) {
    return getMistakeHistory(stateValue).filter(mistake => !mistake.resolved);
  }

  function getAnalytics(stateValue) {
    const state = normalizeState(stateValue);
    const topics = getTopics();
    const byTopic = new Map();
    state.attempts.forEach(attempt => {
      const stats = byTopic.get(attempt.topic) || { total: 0, correct: 0, recent: [] };
      stats.total += 1;
      if (attempt.correct) stats.correct += 1;
      stats.recent.push(attempt);
      byTopic.set(attempt.topic, stats);
    });
    const topicStats = topics.map(item => {
      const stats = byTopic.get(item.id) || { total: 0, correct: 0, recent: [] };
      const recent = sortAttempts(stats.recent).slice(-10);
      return {
        id: item.id,
        title: item.title,
        category: item.category,
        total: stats.total,
        correct: stats.correct,
        accuracy: stats.total ? Math.round(stats.correct / stats.total * 100) : null,
        recentAccuracy: recent.length
          ? Math.round(recent.filter(attempt => attempt.correct).length / recent.length * 100)
          : null
      };
    });
    const weakTopics = topicStats
      .filter(item => item.total >= 3 && item.recentAccuracy < 70)
      .sort((a, b) => a.recentAccuracy - b.recentAccuracy || b.total - a.total);
    const nextTopics = weakTopics.length
      ? weakTopics
      : topicStats.filter(item => item.total === 0);
    const lastSevenDays = new Map();
    const cutoff = Date.now() - 6 * 86400000;
    state.attempts.forEach(attempt => {
      if (Date.parse(attempt.timestamp) < cutoff) return;
      const day = attempt.timestamp.slice(0, 10);
      if (!day) return;
      const stats = lastSevenDays.get(day) || { total: 0, correct: 0 };
      stats.total += 1;
      if (attempt.correct) stats.correct += 1;
      lastSevenDays.set(day, stats);
    });
    const daily = [...lastSevenDays.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-7);
    const split = Math.ceil(daily.length / 2);
    const average = days => {
      const total = days.reduce((sum, [, value]) => sum + value.total, 0);
      const correct = days.reduce((sum, [, value]) => sum + value.correct, 0);
      return total ? Math.round(correct / total * 100) : null;
    };
    const earlier = average(daily.slice(0, split));
    const later = average(daily.slice(split));
    const trend = earlier == null || later == null ? null : later - earlier;
    const total = state.attempts.length;
    const correct = state.attempts.filter(attempt => attempt.correct).length;
    return {
      total,
      correct,
      accuracy: total ? Math.round(correct / total * 100) : 0,
      currentLevel: getCurrentLevel(state),
      topics: topicStats,
      weakTopics,
      nextTopics: nextTopics.slice(0, 3),
      mistakes: getMistakes(state),
      trend,
      daily
    };
  }

  // Точность по подтипам навыков Reading/Listening (gist / detail / inference ...).
  function getSubskillStats(stateValue) {
    const state = normalizeState(stateValue);
    const map = new Map();
    state.attempts.forEach(attempt => {
      if (!attempt.subskill || !Object.prototype.hasOwnProperty.call(SUBSKILLS, attempt.subskill)) return;
      const key = attempt.category + ":" + attempt.subskill;
      const item = map.get(key) || { category: attempt.category, subskill: attempt.subskill, label: SUBSKILLS[attempt.subskill], total: 0, correct: 0 };
      item.total += 1;
      if (attempt.correct) item.correct += 1;
      map.set(key, item);
    });
    return [...map.values()].map(item => ({ ...item, accuracy: Math.round(item.correct / item.total * 100) }));
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    }[character]));
  }

    const ERROR_STEPS_DAYS = [1, 3, 7, 21];
  const DAY_MS = 86400000;
  const SKILL_CATEGORIES = {
    grammar: ["grammar"],
    vocabulary: ["vocabulary"],
    reading: ["reading", "use-of-english"]
  };

  // Интервальное повторение ошибок. Расписание выводится из истории попыток,
  // поэтому не требует новых полей и синхронизируется вместе с practice.
  // Неверный ответ → открыто, интервал 1 день. Каждый верный ответ переводит
  // ошибку на следующий интервал (1 → 3 → 7 → 21 дней). После 21 дня ошибка закрыта.
  function buildErrorSchedule(stateValue, now = Date.now()) {
    const state = normalizeState(stateValue);
    const items = new Map();
    sortAttempts(state.attempts).forEach(attempt => {
      const at = Date.parse(attempt.timestamp) || 0;
      const item = items.get(attempt.questionId) || {
        questionId: attempt.questionId,
        topic: attempt.topic,
        topicTitle: attempt.topicTitle,
        category: attempt.category,
        type: attempt.type,
        prompt: attempt.prompt,
        open: false,
        stage: 0,
        due: 0,
        wrongCount: 0,
        repeatCount: 0
      };
      if (!attempt.correct) {
        if (item.open) item.repeatCount += 1;
        item.wrongCount += 1;
        item.open = true;
        item.stage = 0;
        item.due = at + ERROR_STEPS_DAYS[0] * DAY_MS;
      } else if (item.open) {
        item.stage += 1;
        if (item.stage >= ERROR_STEPS_DAYS.length) {
          item.open = false;
          item.stage = ERROR_STEPS_DAYS.length;
          item.due = 0;
        } else {
          item.due = at + ERROR_STEPS_DAYS[item.stage] * DAY_MS;
        }
      }
      items.set(attempt.questionId, item);
    });
    return [...items.values()]
      .filter(item => item.open)
      .map(item => ({ ...item, overdue: item.due <= now }))
      .sort((a, b) => Number(b.overdue) - Number(a.overdue) || a.due - b.due);
  }

  // Повторяющиеся проблемы: темы и задания, где ошибок было 2 и более.
  function getRecurringProblems(stateValue) {
    const state = normalizeState(stateValue);
    const topics = new Map();
    const questions = new Map();
    state.attempts.forEach(attempt => {
      if (attempt.correct) return;
      const t = topics.get(attempt.topic) || { topic: attempt.topic, title: attempt.topicTitle, wrong: 0 };
      t.wrong += 1;
      topics.set(attempt.topic, t);
      const q = questions.get(attempt.questionId) || { questionId: attempt.questionId, prompt: attempt.prompt, topicTitle: attempt.topicTitle, wrong: 0 };
      q.wrong += 1;
      questions.set(attempt.questionId, q);
    });
    return {
      topics: [...topics.values()].filter(t => t.wrong >= 2).sort((a, b) => b.wrong - a.wrong),
      questions: [...questions.values()].filter(q => q.wrong >= 2).sort((a, b) => b.wrong - a.wrong)
    };
  }

  // Сигналы для адаптивного подбора: слабые темы, слабые типы заданий, слабые навыки из диагностики.
  function getAdaptiveSignals(state, diagnostic) {
    const topics = new Map();
    getAnalytics(state).topics.forEach(t => {
      if (t.recentAccuracy !== null) topics.set(t.id, t.recentAccuracy);
    });
    const typeTotals = new Map();
    state.attempts.forEach(attempt => {
      const s = typeTotals.get(attempt.type) || { t: 0, c: 0 };
      s.t += 1;
      if (attempt.correct) s.c += 1;
      typeTotals.set(attempt.type, s);
    });
    const types = new Map();
    typeTotals.forEach((s, key) => {
      if (s.t >= 3) types.set(key, Math.round(s.c / s.t * 100));
    });
    const categories = new Map();
    const skills = window.DiagnosticEngine ? window.DiagnosticEngine.getSkillScores(diagnostic) : {};
    Object.entries(skills).forEach(([skill, value]) => {
      if (value == null) return;
      (SKILL_CATEGORIES[skill] || []).forEach(category => categories.set(category, value));
    });
    return { topics, types, categories };
  }

  function questionPriority(question, signals, targetIndex, levelOrder, seen) {
    let score = 0;
    const topicAccuracy = signals.topics.get(question.topic);    if (topicAccuracy === undefined) score += 1.5;
    else if (topicAccuracy < 70) score += 3;
    const typeAccuracy = signals.types.get(question.type);
    if (typeAccuracy !== undefined && typeAccuracy < 60) score += 2;
    const categoryScore = signals.categories.get(question.category);
    if (categoryScore !== undefined && categoryScore < 70) score += 2;
    score -= Math.abs(levelOrder.get(question.level) - targetIndex) * 1.5;
    score -= (seen.get(question.id) || 0) * 0.4;
    return score;
  }

  // Подбор заданий для «Тренировки дня»: сначала открытые ошибки (до errorsFirst),
  // затем адаптивный пул с разнообразием тем. open-response и аудио в блок не попадают.
   function getQuestionPool(state, activeView) {
    const all = getQuestions();
    const selection = state.selection;
    const topic = selection.topic;
    let pool = all.filter(question => {
      if (activeView.category !== "all" && question.category !== activeView.category) return false;
      if (question.slangOnly && !activeView.isSlangEnabled()) return false;
      if (topic && topic !== "all" && question.topic !== topic) return false;
      if (selection.type !== "all" && question.type !== selection.type) return false;
      return true;
    });

    if (activeView.mode === "errors") {
      const schedule = new Map(buildErrorSchedule(state).map(item => [item.questionId, item]));
      pool = pool.filter(question => schedule.has(question.id) &&
        !activeView.deferred.has(question.id) &&
        (selection.level === "auto" || question.level === selection.level));
      pool.sort((a, b) => {
        const x = schedule.get(a.id);
        const y = schedule.get(b.id);
        return Number(y.overdue) - Number(x.overdue) || x.due - y.due || a.id.localeCompare(b.id);
      });
      return pool;
    }

    if (selection.level !== "auto") pool = pool.filter(question => question.level === selection.level);
    const levelOrder = new Map(LEVELS.map((level, index) => [level, index]));
    const targetLevel = selection.level === "auto" ? getCurrentLevel(state) : selection.level;
    const targetIndex = levelOrder.get(targetLevel);
    const seen = new Map();
    state.attempts.forEach(attempt => seen.set(attempt.questionId, (seen.get(attempt.questionId) || 0) + 1));
    const signals = getAdaptiveSignals(state, activeView.diagnostic);

    return pool
      .map(question => ({ question, score: questionPriority(question, signals, targetIndex, levelOrder, seen) }))
      .sort((a, b) => b.score - a.score || a.question.id.localeCompare(b.question.id))
      .map(item => item.question);
  }

  // Подбор заданий для «Тренировки дня»: сначала открытые ошибки (до errorsFirst),
  // затем адаптивный пул с разнообразием тем. open-response и аудио в блок не попадают.
  function pickAdaptiveQuestions(stateValue, options = {}) {
    const count = Math.max(0, Math.min(20, Math.floor(Number(options.count) || 0)));
    const exclude = new Set(options.exclude ? [...options.exclude] : []);
    const isSlangEnabled = typeof options.isSlangEnabled === "function" ? options.isSlangEnabled : () => false;
    const base = {
      ...normalizeState(stateValue),
      selection: { category: "all", topic: "all", type: "all", level: "auto" }
    };
    const view = mode => ({
      category: "all",
      mode,
      deferred: new Set(),
      isSlangEnabled,
      diagnostic: options.diagnostic || null
    });
    const usable = question => question.type !== "open-response" && !question.audio && !exclude.has(question.id);
    const chosen = [];
    const take = question => {
      if (chosen.length < count && usable(question) && !chosen.some(item => item.id === question.id)) {
        chosen.push(question);
      }
    };

    const errorLimit = Math.min(count, Math.max(0, Math.floor(Number(options.errorsFirst ?? 2)) || 0));
    getQuestionPool(base, view("errors")).forEach(question => {
      if (chosen.length < errorLimit) take(question);
    });

    const pool = getQuestionPool(base, view("practice"));
    const topics = new Set(chosen.map(question => question.topic));
    pool.forEach(question => {
      if (topics.has(question.topic)) return;
      const before = chosen.length;
      take(question);
      if (chosen.length > before) topics.add(question.topic);
    });
    pool.forEach(take);
    return chosen;
  }

  function resetCurrent() {
    active.question = null;
    active.feedback = null;
    active.draft = null;
    active.reveal = false;
  }

  function updateSelection(state, field, value, activeView) {
    const selection = state.selection;
    if (field === "topic") {
      selection.topic = value;
    } else if (field === "type") {
      selection.type = value;
    } else if (field === "level") {
      selection.level = value;
    }
    const topics = getTopics().filter(item => activeView.category === "all" || item.category === activeView.category);
    if (!topics.some(item => item.id === selection.topic)) {
      selection.topic = "all";
    }
    state.updatedAt = Date.now();
    resetCurrent();
    save();
    render();
  }

      function buildAttemptRecord(question, response, correct, gradeNote = "", mode = "practice") {
    return {
      id: attemptId(),
      questionId: question.id,
      packId: question.packId,
      category: question.category,
      topic: question.topic,
      topicTitle: question.topicTitle,
      level: question.level,
      type: question.type,
      subskill: question.subskill || "",
      prompt: question.prompt,
      userAnswer: response,
      correctAnswer: question.displayAnswer || question.answer,
      explanation: question.explanation,
      mistakeReason: question.mistakeReason,
      correct: Boolean(correct),
      gradeNote: correct ? String(gradeNote || "") : "",
      slang: question.slang ? {
        casual: question.slang.casual,
        neutral: question.slang.neutral,
        note: question.slang.note,
        slangId: question.slang.slangId || ""
      } : null,
      timestamp: new Date().toISOString(),
      mode
    };
  }

  // Чистая функция: не мутирует вход, возвращает новое нормализованное состояние.
  function appendAttempt(stateValue, record) {
    const state = normalizeState(stateValue);
    return normalizeState({
      ...state,
      updatedAt: Date.now(),
      attempts: [...state.attempts, record]
    });
  }

  function recordAttempt(question, response, correct, gradeNote = "") {
    const record = buildAttemptRecord(question, response, correct, gradeNote, active.mode);
    active.state.attempts.push(record);
    active.state.updatedAt = Date.now();
    if (active.mode === "errors") active.deferred.add(question.id);
    active.reveal = false;
    active.feedback = { correct, record };
    save();
    render();
  }

  function submitAnswer(value) {
    if (!active || !active.question || active.feedback) return;
    const question = active.question;
    const response = String(value == null ? "" : value).trim();
    if (!response) return;
    if (question.type === "open-response") {
      active.draft = response;
      active.reveal = true;
      render();
      return;
    }
    const grade = evaluateAnswer(question, response);
    recordAttempt(question, response, grade.correct, grade.note);
  }

  function selfAssess(correct) {
    if (!active || !active.question || !active.reveal || active.feedback) return;
    recordAttempt(active.question, active.draft, correct);
  }

    function slangEnabled() {
    return Boolean(active && typeof active.isSlangEnabled === "function" && active.isSlangEnabled());
  }

  function gradeNoteText(note) {
    if (note === "typo") return "Принято с учётом небольшой опечатки.";
    if (note === "order") return "Принято: порядок слов здесь не важен.";
    return "";
  }

  function slangFeedback(record) {
    const slang = record.slang;
    if (!slang || !slangEnabled()) return "";
    const entry = slang.slangId ? getSlangEntry(slang.slangId) : null;
    return `<div class="pe-slang-compare">
      <p><span class="pill">Slang Mode</span> <b>Нейтрально / Разговорно</b></p>
      <div class="slang-compare">
        <div><div class="m">Нейтрально</div>${escapeHtml(slang.neutral)}</div>
        <div><div class="m">Разговорно</div>${escapeHtml(slang.casual)}</div>
        ${entry ? `<div><div class="m">Значение</div>${escapeHtml(entry.meaning)}</div>` : ""}
      </div>
      ${entry ? `<p class="m">✓ Уместно: ${escapeHtml(entry.useWhen)}</p><p class="m">✗ Лучше нейтрально: ${escapeHtml(entry.avoidWhen)}</p>` : ""}
      <p class="m">${escapeHtml(slang.note)}</p>
      <div class="row"><button type="button" data-pe-action="learn-slang" data-pe-slang-id="${escapeHtml(slang.slangId || "")}">Открыть Learn Slang</button></div>
    </div>`;
  }

  function renderFeedback(result) {
    const record = result.record;
    const note = gradeNoteText(record.gradeNote);
    return `<section class="pe-feedback ${result.correct ? "pe-feedback-correct" : "pe-feedback-incorrect"}" role="status" aria-live="polite">
      <h3>${escapeHtml(result.voice || (result.voice = window.CRXVoice ? window.CRXVoice.say(result.correct ? "right" : "wrong") : result.correct ? "Correct!" : "Not quite"))}</h3>
      ${note ? `<p class="m">${escapeHtml(note)}</p>` : ""}
      <p><b>Правильный ответ:</b> ${escapeHtml(record.correctAnswer)}</p>
      <p><b>Объяснение:</b> ${escapeHtml(record.explanation)}</p>
      <p><b>Типичная ошибка:</b> ${escapeHtml(record.mistakeReason)}</p>
      ${active && active.question ? segmentAnalysis(active.question) : ""}
      ${slangFeedback(record)}
      <button class="p pe-next" type="button" data-pe-action="next">Следующее задание</button>
    </section>`;
  }

  function openBody(question) {
    if (active.feedback) return `<div class="out">${escapeHtml(active.feedback.record.userAnswer)}</div>`;
    if (active.reveal) {
      return `<h3>Твой текст</h3><div class="out">${escapeHtml(active.draft)}</div>
        <h3>Образец ответа</h3><div class="out">${escapeHtml(question.answer)}</div>
        <h3>Чек-лист</h3><ul>${question.checklist.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
        <div class="row"><button class="p" type="button" data-pe-self="1">Чек-лист выполнен</button><button type="button" data-pe-self="0">Нужно доработать</button></div><div class="row"><button type="button" data-pe-ai="1">Разобрать с ИИ</button></div><div id="pe-ai-output" class="out" role="status" aria-live="polite" hidden></div>`;
    }
    return `<form data-pe-form><textarea id="pe-answer" rows="6" required aria-label="Твой текст" placeholder="Напиши свой вариант"></textarea><button class="p pe-submit" type="submit">Сравнить с образцом</button></form>`;
  }

    function slangPlaque(question) {
    if (!question.slang || !slangEnabled()) return "";
    return `<div class="slang-plaque pe-slang-plaque"><div><span class="pill">Slang Mode</span> <span class="m">Есть разговорный вариант. Сравнение «Нейтрально / Разговорно» появится после ответа.</span></div><button type="button" data-pe-action="learn-slang" data-pe-slang-id="${escapeHtml(question.slang.slangId || "")}">Learn Slang</button></div>`;
  }

  function questionBody(question) {
    const passage = question.passage ? `<div class="practice-passage">${escapeHtml(question.passage)}</div>` : "";
    const audio = question.audio ? audioControls() : "";
    const plaque = slangPlaque(question);
    const prompt = `<p class="pe-prompt">${escapeHtml(question.prompt)}</p>`;
    if (question.type === "open-response") {
      return `${passage}${prompt}${openBody(question)}`;
    }
    if (question.type === "multiple-choice") {
      const options = question.options.map(option =>
        `<button type="button" data-pe-choice="${escapeHtml(option)}">${escapeHtml(option)}</button>`
      ).join("");
      return `${passage}${audio}${plaque}${prompt}<div class="pe-options" role="group" aria-label="Варианты ответа">${options}</div>`;
    }
    const label = question.type === "word-formation"
      ? `<p class="m">Образуйте слово от: <b>${escapeHtml(question.baseWord)}</b></p>`
      : question.type === "sentence-transformation" && question.keyword
        ? `<p class="m">Ключевое слово: <b>${escapeHtml(question.keyword)}</b></p>`
        : "";
    const isLong = question.type === "error-correction" || question.type === "sentence-transformation";
    const control = isLong
      ? `<textarea id="pe-answer" rows="3" required autocomplete="off" aria-label="Твой ответ" placeholder="Напиши полный вариант"></textarea>`
      : `<input id="pe-answer" type="text" required autocomplete="off" aria-label="Твой ответ" placeholder="Введи ответ">`;
    return `${passage}${audio}${plaque}${prompt}${label}<form data-pe-form>${control}<button class="p pe-submit" type="submit">Проверить ответ</button></form>`;
  }

  function speak(text, status, message) {
    if (!("speechSynthesis" in window) || typeof window.SpeechSynthesisUtterance !== "function") {
      if (status) status.textContent = "Синтез речи недоступен. Открой текст.";
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-GB";
    utterance.rate = active.rate || 1;
    window.speechSynthesis.speak(utterance);
    if (status) status.textContent = message || "Аудио воспроизводится.";
  }

  function playAudio() {
    speak(active.question.audio, active.root.querySelector("#pe-audio-status"));
  }

  function playSegment(index) {
    const segments = splitSegments(active.question.audio || active.question.passage || "");
    if (!segments[index]) return;
    speak(segments[index], active.root.querySelector("#pe-audio-status"), "Фрагмент " + (index + 1) + " воспроизводится.");
  }

  // Разметка аудио-блока (ранее вызывалась, но не была объявлена).
  function audioControls() {
    const rate = String(active.rate || 1);
    const speeds = [["0.8", "0.8×"], ["1", "1×"], ["1.15", "1.15×"]];
    return `<div class="pe-audio" role="group" aria-label="Аудио">
      <div class="row">
        <button type="button" class="p" data-pe-action="play">▶ Слушать</button>
        <label class="m">Скорость <select data-pe-rate aria-label="Скорость речи">${speeds.map(([value, label]) =>
          `<option value="${value}"${rate === value ? " selected" : ""}>${label}</option>`).join("")}</select></label>
        <button type="button" data-pe-action="transcript">Показать / скрыть текст</button>
      </div>
      <p id="pe-audio-status" class="m" role="status" aria-live="polite"></p>
      <div id="pe-transcript" class="practice-passage" hidden>${escapeHtml(active.question.audio)}</div>
    </div>`;
  }

  // Разбор по сегментам: подсвечивает, где в тексте находится ответ.
  function segmentAnalysis(question) {
    const source = question.passage || question.audio;
    if (!source || !Array.isArray(question.evidence)) return "";
    const segments = splitSegments(source);
    const evidence = new Set(question.evidence);
    const numbers = [...evidence].sort((a, b) => a - b).map(index => index + 1).join(", ");
    const skill = question.subskill ? " Навык: " + SUBSKILLS[question.subskill] + "." : "";
    const canPlay = Boolean(question.audio);
    return `<div class="pe-segments"><h4>Разбор по сегментам</h4>
      <p class="m">Ответ опирается на ${evidence.size > 1 ? "сегменты" : "сегмент"} ${numbers}.${skill}</p>
      <ol class="pe-segment-list">${segments.map((text, index) =>
        `<li class="${evidence.has(index) ? "pe-seg-hit" : ""}">${escapeHtml(text)}${evidence.has(index) ? ' <span class="pill">ответ здесь</span>' : ""}${canPlay ? ` <button type="button" data-pe-seg="${index}" aria-label="Прослушать сегмент ${index + 1}">▶</button>` : ""}</li>`
      ).join("")}</ol></div>`;
  }

  function toggleTranscript() {
    const transcript = active.root.querySelector("#pe-transcript");
    if (transcript) transcript.hidden = !transcript.hidden;
  }

  function topicSelectOptions(category, selected) {
        const topics = getTopics().filter(item =>
      (category === "all" || item.category === category) && (!item.slangOnly || slangEnabled())
    );
    const allowAll = category === "all";
    return `${allowAll ? `<option value="all"${selected === "all" ? " selected" : ""}>Все темы</option>` : ""}
      ${topics.map(item => `<option value="${escapeHtml(item.id)}"${selected === item.id ? " selected" : ""}>${escapeHtml(item.title)}</option>`).join("")}`;
  }

  function practiceStats(state, topicId) {    const attempts = state.attempts.filter(attempt => !topicId || topicId === "all" || attempt.topic === topicId);
    const correct = attempts.filter(attempt => attempt.correct).length;
    return {
      total: attempts.length,
      correct,
      accuracy: attempts.length ? Math.round(correct / attempts.length * 100) : 0
    };
  }

  function render() {
    if (!active || !active.root) return;
    const { state, root, category, mode } = active;
    const selection = state.selection;
    const analytics = getAnalytics(state);
    const displayLevel = selection.level === "auto" ? analytics.currentLevel : selection.level;
    const topicStats = practiceStats(state, selection.topic);
    const topic = getTopics().find(item => item.id === selection.topic);
    const title = mode === "errors" ? "Повторение ошибок" : (CATEGORY_TITLES[category] || "Practice");
    const recommendations = analytics.nextTopics.length
      ? analytics.nextTopics.map(item => `<button type="button" class="pe-recommendation" data-pe-topic="${escapeHtml(item.id)}" data-pe-category="${escapeHtml(item.category)}"><span>${escapeHtml(item.title)}</span><small>${item.total ? `Точность по последним заданиям: ${item.recentAccuracy}%` : "Новая тема для практики"}</small></button>`).join("")
      : '<p class="m">По результатам практики пока не выделяется отдельная слабая тема.</p>';
    const trendLabel = analytics.trend == null
      ? "Для динамики нужны ответы в разные дни."
      : `Изменение точности: ${analytics.trend > 0 ? "+" : ""}${analytics.trend} п.п.`;
    const pool = active.question ? [active.question] : getQuestionPool(state, active);
    const question = active.question || pool[0] || null;
    active.question = question;
    const allOpenMistakes = buildErrorSchedule(state);
    const recurring = getRecurringProblems(state);
    const roundComplete = mode === "errors" && !question && allOpenMistakes.length > 0 &&
      allOpenMistakes.every(item => active.deferred.has(item.questionId));
    const questionMarkup = question
      ? `<article class="pe-question c">
          <div class="pe-question-meta"><span class="pill">${escapeHtml(question.level)}</span><span class="pill">${escapeHtml(TYPE_LABELS[question.type])}</span><span class="m">${escapeHtml(question.topicTitle)}</span></div>
          <h3>Задание</h3>${questionBody(question)}
          ${active.feedback ? renderFeedback(active.feedback) : ""}
        </article>`
      : mode === "errors" && roundComplete
        ? `<section class="c pe-empty"><h3>Раунд повторения завершён</h3><p class="m">Неразобранные задания останутся в очереди и будут ждать следующей попытки.</p><button type="button" class="p" data-pe-action="new-round">Начать раунд заново</button></section>`
        : `<section class="c pe-empty"><h3>${mode === "errors" ? "Ошибок для повторения пока нет" : "Нет заданий по выбранным фильтрам"}</h3><p class="m">${mode === "errors" ? "Ошибочные ответы из практики появятся здесь автоматически." : "Выбери другую тему, тип задания или уровень."}</p></section>`;
    const errorButton = mode === "errors"
      ? `<button type="button" data-pe-action="back">Вернуться к практике</button>`
      : `<button type="button" data-pe-action="review">Повторить ошибки (${allOpenMistakes.length})</button>`;
    root.innerHTML = `<div class="pe-shell">
      <section class="c pe-intro">
        <div class="pe-intro-copy"><div class="pill">B1 · B1+ · B2</div><h2>${title}</h2><p class="m">Ответь, чтобы увидеть правильный вариант и объяснение. Результаты сохраняются локально и синхронизируются при подключении.</p></div>
        <div class="pe-level" aria-live="polite"><span class="m">Текущий уровень</span><strong>${escapeHtml(displayLevel)}</strong><small>${selection.level === "auto" ? "Адаптивный" : "Выбран вручную"}</small></div>
      </section>
      <section class="c pe-controls" aria-label="Настройки практики">
        <label>Тема<select data-pe-setting="topic">${topicSelectOptions(category, selection.topic)}</select></label>        <label>Тип задания<select data-pe-setting="type"><option value="all"${selection.type === "all" ? " selected" : ""}>Все типы</option>${Object.entries(TYPE_LABELS).map(([key, label]) => `<option value="${key}"${selection.type === key ? " selected" : ""}>${label}</option>`).join("")}</select></label>
        <label>Сложность<select data-pe-setting="level"><option value="auto"${selection.level === "auto" ? " selected" : ""}>Автоматически</option>${LEVELS.map(level => `<option value="${level}"${selection.level === level ? " selected" : ""}>${level}</option>`).join("")}</select></label>
      </section>
      <div class="pe-grid">
        <div class="pe-main">
          <section class="c pe-progress">
            <div class="pe-progress-top"><div><b>${topic ? escapeHtml(topic.title) : "Все темы"}</b><span class="m">${topicStats.total} выполнено · ${topicStats.accuracy}% правильных</span></div><div class="pe-total"><b>${analytics.total}</b><span class="m">всего ответов</span></div></div>
            <div class="bar" role="progressbar" aria-label="Точность выбранной темы" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${topicStats.accuracy}"><i style="width:${topicStats.accuracy}%"></i></div>
          </section>
          ${questionMarkup}
          <div class="row pe-actions">${errorButton}</div>
        </div>
        <aside class="pe-side">
          <section class="c"><h3>Повторяющиеся проблемы</h3>${recurring.topics.length ? recurring.topics.slice(0, 3).map(t => `<div class="m">${escapeHtml(t.title)} — ошибок: ${t.wrong}</div>`).join("") : '<p class="m">Повторяющихся тем пока нет.</p>'}<p class="m">Сегодня к повторению: ${allOpenMistakes.filter(i => i.overdue).length} · открыто всего: ${allOpenMistakes.length}</p></section>
          <section class="c"><h3>Следующие темы</h3><p class="m">${analytics.weakTopics.length ? "Рекомендации основаны на последних ответах; один ответ не меняет уровень." : "Начни с новой темы или продолжи занятия."}</p><div class="pe-recommendations">${recommendations}</div></section>
          <section class="c"><h3>Результаты</h3><div class="pe-metrics"><div><b>${analytics.total}</b><span class="m">заданий</span></div><div><b>${analytics.accuracy}%</b><span class="m">точность</span></div><div><b>${allOpenMistakes.length}</b><span class="m">ошибок к повторению</span></div></div><p class="m">${trendLabel}</p><p class="m">Уровень берётся из шапки. Изменить его можно тестом в Диагностике; задания есть для B1–B2.</p></section>
        </aside>
      </div>
    </div>`;
  }

  function save() {
    active.state.updatedAt = Date.now();
    active.onSave(active.state);
  }

  function handleChange(event) {
    const rate = event.target.closest("[data-pe-rate]");
    if (rate) {
      active.rate = Number(rate.value) || 1;
      return;
    }
    const control = event.target.closest("[data-pe-setting]");
    if (!control) return;
    updateSelection(active.state, control.dataset.peSetting, control.value, active);
  }

  function handleSubmit(event) {
    if (!event.target.matches("[data-pe-form]")) return;
    event.preventDefault();
    const input = event.target.querySelector("#pe-answer");
    if (input) submitAnswer(input.value);
  }

  function handleClick(event) {
    async function requestWritingFeedback() {
  const question = active && active.question;
  if (!question || !active.root || !window.AIAdapter) return;
  const output = active.root.querySelector("#pe-ai-output");
  if (!output) return;

  output.hidden = false;
  output.textContent = "Думаю…";

  const prompt =
    "Оцени письменный ответ уровня " + question.level + " (English). Задание: " + question.prompt +
    "\nЧек-лист: " + question.checklist.join("; ") +
    "\nТекст ученика:\n" + (active.draft || "") +
    "\nДай: оценку по каждому пункту чек-листа, 3 конкретные правки и один улучшенный абзац. Объяснения на русском.";

  const result = await window.AIAdapter.complete(prompt);
  if (output.isConnected) output.textContent = result.text;
}

    const choice = event.target.closest("[data-pe-choice]");
    if (choice) {
      submitAnswer(choice.dataset.peChoice);
      return;
    }
    const self = event.target.closest("[data-pe-self]");
    if (self) {
      selfAssess(self.dataset.peSelf === "1");
      return;
    }
    const suggestion = event.target.closest("[data-pe-topic]");
    if (suggestion) {
      const target = suggestion.dataset.peCategory;
      active.state.selection.category = target;
      active.state.selection.topic = suggestion.dataset.peTopic;
      active.state.selection.level = "auto";
      save();
      resetCurrent();
      render();
      if (typeof window.navigateSection === "function") window.navigateSection("practice", target === "all" ? "mixed" : target);
      return;
    }
    const segmentButton = event.target.closest("[data-pe-seg]");
    if (segmentButton) {
      playSegment(Number(segmentButton.dataset.peSeg));
      return;
    }
    const aiButton = event.target.closest("[data-pe-ai]");
if (aiButton) {
  requestWritingFeedback();
  return;
}
const button = event.target.closest("[data-pe-action]");
    if (!button) return;
    switch (button.dataset.peAction) {
      case "next":
        resetCurrent();
        render();
        break;
      case "review":
        if (typeof window.navigateSection === "function") window.navigateSection("practice", "error-review");
        break;
      case "back":
        if (typeof window.navigateSection === "function") window.navigateSection("practice", "grammar");
        break;
      case "new-round":        active.deferred.clear();
        resetCurrent();
        render();
        break;
            case "learn-slang":
        if (typeof window.openSlangEntry === "function") window.openSlangEntry(button.dataset.peSlangId);
        break;
      case "play":
        playAudio();
        break;
      case "transcript":
        toggleTranscript();
        break;
      default:
        break;
    }
  }

  function mount(root, options) {
    const state = normalizeState(options.state);
    const category = options.category || "all";
    const mode = options.mode || "practice";
    if (!CATEGORIES.includes(category)) throw new Error("Unknown Practice category: " + category);
    if (!["practice", "errors"].includes(mode)) throw new Error("Unknown Practice mode: " + mode);
    const topics = getTopics().filter(item => category === "all" || item.category === category);
    if (!topics.length) throw new Error("Practice content pack has no topics for " + category + ".");
    const storedCategory = mode === "errors" ? "all" : category;
    if (state.selection.category !== storedCategory) {
      state.selection.category = storedCategory;
      state.selection.topic = "";
    }
    const availableTypes = new Set(topics.flatMap(item => item.questions.map(question => question.type)));
    if (state.selection.type !== "all" && !availableTypes.has(state.selection.type)) {
      state.selection.type = "all";
    }
    const topicValid = topics.some(item => item.id === state.selection.topic) ||
      (category === "all" && state.selection.topic === "all");
    if (!topicValid) {
      state.selection.topic = category === "all" ? "all" : topics[0].id;
    }
    if (mode === "errors") {
      state.selection.topic = "all";
      state.selection.type = "all";
      state.selection.level = "auto";
    }
    active = {
      root,
      state,
      category,
      mode,
     onSave: options.onSave,
     diagnostic: options.diagnostic || null,
      isSlangEnabled: typeof options.isSlangEnabled === "function" ? options.isSlangEnabled : () => false,

      question: null,
      feedback: null,
      draft: null,
      reveal: false,
      rate: 1,
      deferred: new Set()
    };
    if (!ROOTS.has(root)) {
      root.addEventListener("change", handleChange);
      root.addEventListener("submit", handleSubmit);
      root.addEventListener("click", handleClick);
      ROOTS.add(root);
    }
    render();
    options.onSave(state);
  }

    function getSlangEntry(id) {
    const categories = window.SLANG_CONTENT && Array.isArray(window.SLANG_CONTENT.categories)
      ? window.SLANG_CONTENT.categories
      : [];
    for (const category of categories) {
      const entry = (category.entries || []).find(item => item.id === id);
      if (entry) return entry;
    }
    return null;
  }

  window.PracticeEngine = {
    mount, 
   buildErrorSchedule,
    getRecurringProblems,
    registerPack,
    removePacksBySource,
    normalizeState,
    mergeStates,
    gradeAnswer,
    evaluateAnswer,
    getSlangEntry,
    getCurrentLevel,
    getMistakes,
    getMistakeHistory,
    getAnalytics,
    getQuestions,
    getTopics,
    splitSegments,
    getSubskillStats,    
    buildAttemptRecord,
    appendAttempt,
    pickAdaptiveQuestions,
    SUBSKILLS
   };
})();
