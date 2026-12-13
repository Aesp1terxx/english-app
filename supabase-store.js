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
      if (!this.client) {
        throw new Error("Supabase client is not initialized.");
      }

      return this.client;
    },

    async signUp(email, password) {
      const { data, error } = await this.getClient().auth.signUp({
        email,
        password
      });

      if (error) throw error;
      return data;
    },

    async signIn(email, password) {
      const { data, error } = await this.getClient().auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;
      return data;
    },

    async signOut() {
      const { error } = await this.getClient().auth.signOut();

      if (error) throw error;
    },

    async getUser() {
  const { data, error } = await this.getClient().auth.getUser();

  if (error?.name === "AuthSessionMissingError") {
    return null;
  }

  if (error) throw error;
  return data.user;
},

    onAuthStateChange(callback) {
      const { data } = this.getClient().auth.onAuthStateChange(callback);
      return data.subscription;
    }
  };

  window.supabaseStore = store;
})();