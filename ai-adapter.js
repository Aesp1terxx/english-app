(function () {
  "use strict";

  // Изолированный адаптер ИИ-помощника.
  // Приложение не зависит от конкретного провайдера: без подключённого провайдера
  // все ИИ-функции возвращают понятное сообщение, а остальные модули работают.
  // Подключить провайдера позже можно одним вызовом setProvider(fn),
  // где fn(prompt) -> Promise<string>.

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
        return {
          ok: false,
          text: "ИИ-помощник пока не подключён. Практика, карточки и заметки работают без него."
        };
      }
      const result = await provider(String(prompt || ""));
      return { ok: true, text: String(result == null ? "" : result) };
    }
  };

  window.AIAdapter = AIAdapter;
})();
