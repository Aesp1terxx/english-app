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

  const AIAdapter = {
    isAvailable() {
      return typeof provider === "function";
    },

    setProvider(fn) {
      if (fn != null && typeof fn !== "function") {
        throw new Error("AI provider must be a function or null.");
      }
      provider = fn || null;
    },

    async complete(prompt) {
      if (!provider) {
        return { ok: false, reason: "not-configured", text: UNAVAILABLE_TEXT };
      }
      try {
        const result = await provider(String(prompt || ""));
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
