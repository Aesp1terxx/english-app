
(function () {
  "use strict";

  const store = {
    client: null,

    init() {
      if (!window.supabase?.createClient) {
        throw new Error("Supabase JS library is not loaded.");
      }

      if (!window.SUPABASE_URL || !window.SUPABASE_ANON_KEY) {
        throw new Error("Supabase configuration is missing.");
      }

      this.client = window.supabase.createClient(
        window.SUPABASE_URL,
        window.SUPABASE_ANON_KEY
      );

      return true;
    },

    getClient() {
      return this.client;
    }
  };

  window.supabaseStore = store;
})();