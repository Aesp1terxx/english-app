(function () {
  "use strict";

  // Изолированный адаптер ИИ-помощника.
  // Без подключённого провайдера все ИИ-функции возвращают понятную заглушку,
  // остальные модули работают независимо.
  // Подключение: AIAdapter.setProvider(async prompt => "текст ответа").

  const UNAVAILABLE_TEXT =
    "ИИ-помощник пока не подключён. Практика, карточки, заметки и повторение работают без него. Ответ появится, когда провайдер будет подключён.";
  const FAILED_TEXT =
    "ИИ-помощник сейчас не ответил. Попробуй позже; остальные разделы работают без него.";

  let provider = null;
  const STORAGE_KEY = "eng_ai"; // отдельно от "eng": ключ не синхронизируется и не экспортируется
  const TIMEOUT_MS = 30000;
  const clean = value => String(value == null ? "" : value).trim();

  function getConfig() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch (error) {}
    return { baseUrl: clean(saved.baseUrl), apiKey: clean(saved.apiKey), model: clean(saved.model) };
  }

  function validate(input) {
    const config = { baseUrl: clean(input.baseUrl).replace(/\/+$/, ""), apiKey: clean(input.apiKey), model: clean(input.model) };
    let url;
    try { url = new URL(config.baseUrl); } catch (error) { throw new Error("Укажите корректный Base URL."); }
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.protocol !== "https:" && !(local && url.protocol === "http:")) throw new Error("Нужен https (http только для localhost).");
    if (!config.model) throw new Error("Укажите модель.");
    if (!config.apiKey && !local) throw new Error("Укажите API Key.");
    return config;
  }

  function buildRequest(config, prompt) {
    const headers = { "Content-Type": "application/json" };
    if (config.apiKey) headers.Authorization = "Bearer " + config.apiKey;
    return {
      url: config.baseUrl.replace(/\/+$/, "") + "/chat/completions",
      options: { method: "POST", headers, body: JSON.stringify({ model: config.model, messages: [{ role: "user", content: prompt }] }) }
    };
  }

  function parseResponse(body) {
    return clean(body && body.choices && body.choices[0] && body.choices[0].message && body.choices[0].message.content);
  }

  async function request(config, prompt) {
    const { url, options } = buildRequest(config, prompt);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      if (!response.ok) throw new Error("HTTP " + response.status);
      return parseResponse(await response.json());
    } finally {
      clearTimeout(timer);
    }
  }

  function savedProvider() {
    try {
      const config = validate(getConfig());
      return prompt => request(config, prompt);
    } catch (error) {
      return null;
    }
  }

  const AIAdapter = {
    isAvailable() {
      return typeof (provider || savedProvider()) === "function";
    },

    getConfig,
    validate,
    buildRequest,
    parseResponse,

    configure(input) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(validate(input)));
    },

    clearConfig() {
      localStorage.removeItem(STORAGE_KEY);
    },

    async testConnection(input) {
      try {
        const text = await request(validate(input), "Reply with: OK");
        return text ? { ok: true, message: "Соединение работает." } : { ok: false, message: "Сервер ответил, но в неожиданном формате." };
      } catch (error) {
        const hint = error.name === "AbortError" ? "Превышено время ожидания." : error.name === "TypeError" ? "Нет сети или провайдер блокирует запросы из браузера (CORS)." : error.message;
        return { ok: false, message: "Не удалось подключиться: " + hint };
      }
    },

    setProvider(fn) {
      if (fn != null && typeof fn !== "function") {
        throw new Error("AI provider must be a function or null.");
      }
      provider = fn || null;
    },

    async complete(prompt) {
      const active = provider || savedProvider();
      if (!active) {
        return { ok: false, reason: "not-configured", text: UNAVAILABLE_TEXT };
      }
      try {
        const result = await active(String(prompt || ""));
        const text = String(result == null ? "" : result).trim();
        if (!text) return { ok: false, reason: "empty", text: FAILED_TEXT };
        return { ok: true, reason: "ok", text };
      } catch (error) {
        console.error("AI provider error:", error);
        return { ok: false, reason: "error", text: FAILED_TEXT };
      }
    }
  };

  window.AIAdapter = AIAdapter;
})();
