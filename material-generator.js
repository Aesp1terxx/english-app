(function () {
  "use strict";

  const LEVELS = ["B1", "B1+", "B2"];
  const CATEGORIES = ["grammar", "vocabulary", "use-of-english", "reading", "writing", "listening"];
  const MAX_TEXT = 200000;
  const MAX_WORDS = 200;
  const MAX_PASSAGES = 30;
  const DISTRACTORS = 3;
  const CLOZE_MIN_GAPS = 8;
  const CLOZE_MAX_GAPS = 10;
  const CLOZE_MIN_LENGTH = 5;
  const SEPARATOR = /\s+[—–-]\s+|\s*\|\s*/;
  const STOP_WORDS = new Set((
    "about above after again against almost along already also although always among another " +
    "around because before behind being below between both could doing during each either every " +
    "except first from further given having here into itself just later least less making might " +
    "more most much must never next nothing often only other ought over people perhaps quite rather " +
    "really should since some something sometimes still such than that their them then there these " +
    "they thing this those though through throughout till under until upon very were what whatever " +
    "when where whether which while whom whose will with within without would your yours"
  ).split(" "));

  const uid = () => Math.random().toString(36).slice(2, 8);
  const clean = (value, max) => String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, max);
  const cardKey = value => clean(value, 300).toLowerCase();
  const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const exactWord = word => new RegExp("\\b" + escapeRegExp(word) + "\\b", "i");
  const inflectedWord = word => new RegExp("\\b" + escapeRegExp(word) + "[A-Za-z]*\\b", "i");

  function shuffle(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function uniqueBy(items, keyOf) {
    const seen = new Set();
    return items.filter(item => {
      const key = keyOf(item);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  // ---------- Разбор входа ----------

  function parseWordLine(line) {
    const parts = clean(line, 600).split(SEPARATOR).map(part => clean(part, 300)).filter(Boolean);
    if (parts.length < 3) return null;
    const [w, t, ...rest] = parts;
    if (w.split(" ").length > 4) return null;
    return { w, t, ex: rest.join(" — ") };
  }

  function normalizeWord(item) {
    if (typeof item === "string") return parseWordLine(item);
    if (!item || typeof item !== "object") return null;
    const w = clean(item.w, 80);
    const t = clean(item.t, 200);
    const ex = clean(item.ex, 300);
    return w && t ? { w, t, ex } : null;
  }

  function buildMaterial(input) {
    const level = clean(input.level, 5).toUpperCase();
    const words = uniqueBy(
      input.words.filter(item => item && cardKey(item.w)),
      item => cardKey(item.w)
    ).slice(0, MAX_WORDS);
    const passages = input.passages
      .map(text => clean(text, 20000))
      .filter(Boolean)
      .slice(0, MAX_PASSAGES);
    if (!words.length && !passages.length) {
      throw new Error("Не нашёл ни слов, ни текста. Проверь формат: «слово — перевод — пример» или абзацы текста.");
    }
    return {
      title: clean(input.title, 120) || "Мой материал",
      level: LEVELS.includes(level) ? level : "B1",
      words,
      passages
    };
  }

  function fromJson(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      throw new Error("JSON не читается: проверь запятые и кавычки.");
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("JSON должен быть объектом с полями title, level, words, passages.");
    }
    const words = (Array.isArray(data.words) ? data.words : []).map(normalizeWord).filter(Boolean);
    const rawPassages = Array.isArray(data.passages)
      ? data.passages
      : (typeof data.passages === "string" ? [data.passages] : []);
    return buildMaterial({      title: data.title,
      level: data.level,
      words,
      passages: rawPassages.map(item => String(item == null ? "" : item))
    });
  }

  function fromText(text) {
    const meta = { title: "", level: "" };
    const lines = text.split("\n");
    let start = 0;
    while (start < lines.length) {
      const found = lines[start].trim().match(/^(title|level)\s*:\s*(.+)$/i);
      if (!found) break;
      meta[found[1].toLowerCase()] = found[2];
      start += 1;
    }
    const blocks = lines.slice(start).join("\n").split(/\n\s*\n/)
      .map(block => block.split("\n").map(line => line.trim()).filter(Boolean))
      .filter(block => block.length);

    const words = [];
    const passages = [];
    blocks.forEach(block => {
      const parsed = block.map(parseWordLine);
      if (parsed.every(Boolean)) words.push(...parsed);
      else passages.push(block.join(" "));
    });
    return buildMaterial({ title: meta.title, level: meta.level, words, passages });
  }

  function parseMaterial(raw) {
    const text = String(raw == null ? "" : raw).replace(/\r\n?/g, "\n").trim();
    if (!text) throw new Error("Материал пустой: вставь текст или выбери файл.");
    if (text.length > MAX_TEXT) throw new Error("Материал больше 200 000 символов. Раздели его на части.");
    return text[0] === "{" ? fromJson(text) : fromText(text);
  }

  // ---------- Генерация заданий (офлайн, без ИИ) ----------

  function makeTopic(packId, key, title, category, questions) {
    if (!questions.length) return null;
    return { id: packId + "-" + key, title, category, source: "user", questions };
  }

  // Пропуск слова из примера: multiple-choice с 3 дистракторами.
  function gapQuestions(material, packId, notes) {
    const words = material.words;
    const missing = words.filter(item => !item.ex).length;
    if (missing) notes.push("Для " + missing + " слов нет примера: задания на пропуски для них не созданы.");

    const questions = [];
    words.forEach((item, index) => {
      if (!item.ex) return;
      const match = item.ex.match(inflectedWord(item.w));
      if (!match) return;
      const answer = match[0];
      const pool = shuffle(
        words
          .filter(other => other !== item && !exactWord(other.w).test(item.ex))
          .map(other => other.w)
      );
      const distractors = uniqueBy(pool, cardKey)
        .filter(word => cardKey(word) !== cardKey(answer))
        .slice(0, DISTRACTORS);
      if (distractors.length < DISTRACTORS) return;

      const sentence = item.ex.slice(0, match.index) + "___" + item.ex.slice(match.index + answer.length);
      questions.push({
        id: packId + "-gap-" + index,
        level: material.level,
        type: "multiple-choice",
        prompt: "Вставь подходящее слово: " + sentence,
        answer,
        options: shuffle([answer, ...distractors]),
        explanation: item.w + " — " + item.t + ". Пример: " + item.ex,
        mistakeReason: "Слово «" + item.w + "» значит «" + item.t + "». Проверь значение по примеру."
      });
    });
    return questions;
  }

  // Словосочетания: пропуск головного слова (первое слово многословного выражения).
  function collocationQuestions(material, packId) {
    const phrases = material.words
      .map(item => ({ item, tokens: item.w.split(" ") }))
      .filter(entry =>
        entry.tokens.length >= 2 &&
        entry.tokens.length <= 4 &&
        entry.tokens.every(token => /^[A-Za-z'-]+$/.test(token))
      );
    const headOf = entry => entry.tokens[0];
    const restOf = entry => entry.tokens.slice(1).join(" ");

    return phrases.flatMap((entry, index) => {
      const head = headOf(entry);
      const rest = restOf(entry);
      const candidates = uniqueBy(
        shuffle(
          phrases
            .filter(other => cardKey(restOf(other)) !== cardKey(rest) && cardKey(headOf(other)) !== cardKey(head))
            .map(headOf)
        ),
        cardKey
      );
      if (candidates.length < DISTRACTORS) return [];
      return [{
        id: packId + "-col-" + index,        level: material.level,
        type: "multiple-choice",
        prompt: "Какое слово пропущено в словосочетании «___ " + rest + "»? Значение: " + entry.item.t + ".",
        answer: head,
        options: shuffle([head, ...candidates.slice(0, DISTRACTORS)]),
        explanation: "Устойчивое сочетание: " + entry.item.w + ". Головное слово здесь — " + head + ".",
        mistakeReason: "Коллокации запоминают целиком: близкое по смыслу слово обычно не подходит."
      }];
    });
  }

  // Cloze: 8–10 слов длиной от 5 букв без стоп-слов, равномерно по тексту.
  function clozeQuestions(material, packId, notes) {
    const questions = [];
    material.passages.forEach((text, pIndex) => {
      const found = [];
      const re = /\b[A-Za-z]+\b/g;
      let match = re.exec(text);
      while (match) {
        const word = match[0];
        if (word.length >= CLOZE_MIN_LENGTH && !STOP_WORDS.has(word.toLowerCase())) {
          found.push({ word, index: match.index });
        }
        match = re.exec(text);
      }
      const unique = uniqueBy(found, entry => entry.word.toLowerCase());
      if (unique.length < CLOZE_MIN_GAPS) {
        notes.push("Текст " + (pIndex + 1) + ": мало подходящих слов (нужно минимум " + CLOZE_MIN_GAPS + "), пропуски не созданы.");
        return;
      }

      const count = Math.min(CLOZE_MAX_GAPS, unique.length);
      const chosen = Array.from({ length: count }, (_, i) => unique[Math.floor(i * unique.length / count)]);

      let out = "";
      let last = 0;
      chosen.forEach((entry, n) => {
        out += text.slice(last, entry.index) + "___ (" + (n + 1) + ")";
        last = entry.index + entry.word.length;
      });
      out += text.slice(last);

      const answers = chosen.map(entry => entry.word);
      questions.push({
        id: packId + "-cloze-" + pIndex,
        level: material.level,
        type: "gap-filling",
        prompt: "Заполни пропуски словами из текста. Напиши все слова через пробел, в порядке номеров.",
        passage: out,
        answer: answers.join(" "),
        explanation: "Пропущенные слова по порядку: " + answers.join(", ") + ".",
        mistakeReason: "Проверь написание слов и их порядок."
      });
    });
    return questions;
  }

  function generate(material) {
    const notes = [];
    const packId = "user-" + uid() + Date.now().toString(36);
    const title = material.title;
    const topics = [
      makeTopic(packId, "words", title + ": слова из примеров", "vocabulary", gapQuestions(material, packId, notes)),
      makeTopic(packId, "colloc", title + ": словосочетания", "vocabulary", collocationQuestions(material, packId)),
      makeTopic(packId, "text", title + ": текст с пропусками", "reading", clozeQuestions(material, packId, notes))
    ].filter(Boolean);

    const cards = material.words.map(item => ({
      f: item.w,
      b: item.ex ? item.t + "\n" + item.ex : item.t
    }));
    const taskCount = topics.reduce((sum, topic) => sum + topic.questions.length, 0);
    const now = Date.now();
    return {
      pack: { id: packId, source: "user", title, level: material.level, topics, createdAt: now, updatedAt: now, deleted: false },
      cards,
      notes,
      taskCount
    };
  }

  // ---------- Хранение и регистрация в Practice ----------

  function normalizeTopic(topic) {
    if (!topic || typeof topic.id !== "string" || !CATEGORIES.includes(topic.category)) return null;
    if (!Array.isArray(topic.questions) || !topic.questions.length) return null;
    return {
      id: topic.id,
      title: clean(topic.title, 160),
      category: topic.category,
      source: "user",
      questions: topic.questions
    };
  }

  function normalizeUserPack(pack) {
    if (!pack || typeof pack !== "object" || typeof pack.id !== "string") return null;
    if (!pack.id.startsWith("user-") || !LEVELS.includes(pack.level)) return null;
    return {
      id: pack.id,
      source: "user",
      title: clean(pack.title, 120) || "Мой материал",
      level: pack.level,      topics: (Array.isArray(pack.topics) ? pack.topics : []).map(normalizeTopic).filter(Boolean),
      createdAt: Number(pack.createdAt) || 0,
      updatedAt: Number(pack.updatedAt) || 0,
      deleted: pack.deleted === true
    };
  }

  function normalizeUserPacks(value) {
    const byId = new Map();
    (Array.isArray(value) ? value : []).map(normalizeUserPack).filter(Boolean).forEach(pack => {
      const previous = byId.get(pack.id);
      if (!previous || pack.updatedAt >= previous.updatedAt) byId.set(pack.id, pack);
    });
    return [...byId.values()];
  }

  // Побеждает более новая версия пакета; удаление (deleted) тоже синхронизируется.
  function mergeUserPacks(localValue, remoteValue) {
    const remote = Array.isArray(remoteValue) ? remoteValue : [];
    const local = Array.isArray(localValue) ? localValue : [];
    return normalizeUserPacks([...remote, ...local]);
  }

  function registerUserPacks(packs) {
    const errors = [];
    const PE = window.PracticeEngine;
    if (!PE) return errors;
    PE.removePacksBySource("user");
    normalizeUserPacks(packs).forEach(pack => {
      if (pack.deleted || !pack.topics.length) return;
      try {
        PE.registerPack(pack);
      } catch (error) {
        console.error("User pack registration failed:", error);
        errors.push(pack.title + ": " + error.message);
      }
    });
    return errors;
  }

  // ---------- Точка расширения ИИ (не подключена) ----------

  function validateAiQuestion(item, level, packId) {
    if (!item || typeof item !== "object") return null;
    const type = item.type;
    if (!["multiple-choice", "gap-filling"].includes(type)) return null;
    const prompt = clean(item.prompt, 500);
    const answer = clean(item.answer, 200);
    const explanation = clean(item.explanation, 500);
    const mistakeReason = clean(item.mistakeReason, 300);
    if (!prompt || !answer || !explanation || !mistakeReason) return null;

    let options;
    if (type === "multiple-choice") {
      options = (Array.isArray(item.options) ? item.options : []).map(option => clean(option, 120)).filter(Boolean);
      if (options.length < 2 || !options.includes(answer)) return null;
    }
    return {
      id: packId + "-ai-" + uid(),
      level,
      type,
      prompt,
      answer,
      explanation,
      mistakeReason,
      ...(options ? { options } : {})
    };
  }

  // Возвращает { ok, reason, questions }. Задания сохраняются как source: "ai",
  // только если прошли валидатор. Чтобы подключить: создать topic с source: "ai"
  // и добавить его в pack.topics.
  async function enrichWithAI(pack) {
    if (!window.AIAdapter || !AIAdapter.isAvailable()) {
      return { ok: false, reason: "not-configured", questions: [] };
    }
    const sample = pack.topics.flatMap(topic => topic.questions).slice(0, 5).map(q => q.prompt).join("\n");
    const prompt =
      "Создай 3 задания уровня " + pack.level + " по материалу «" + pack.title + "». " +
      "Верни только JSON-массив объектов с полями type (multiple-choice или gap-filling), prompt, answer, options (для multiple-choice), explanation, mistakeReason.\n" +
      "Примеры заданий:\n" + sample;
    const result = await AIAdapter.complete(prompt);
    if (!result.ok) return { ok: false, reason: result.reason, questions: [] };

    let parsed;
    try {
      parsed = JSON.parse(result.text);
    } catch (error) {
      return { ok: false, reason: "invalid-json", questions: [] };
    }
    const questions = (Array.isArray(parsed) ? parsed : [])
      .map(item => validateAiQuestion(item, pack.level, pack.id))
      .filter(Boolean);
    return { ok: questions.length > 0, reason: questions.length ? "ok" : "no-valid-tasks", questions };
  }

  window.MaterialGenerator = {
    parseMaterial,
    generate,
    normalizeUserPacks,
    mergeUserPacks,
    registerUserPacks,
    validateAiQuestion,
    enrichWithAI
  };
})();
