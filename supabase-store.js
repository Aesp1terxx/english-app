(function () {
  "use strict";

  const store = {
    client: null,

    tables: ["flashcards", "notes", "errors"],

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
    },

    async getRecords(table) {
      this.checkTable(table);

      const pageSize = 500;
      const records = [];
      const seenIds = new Set();
      let expectedCount = null;
      let offset = 0;

      while (true) {
        const { data, error, count } = await this.getClient()
          .from(table)
          .select("id, legacy_id, data, created_at, updated_at", { count: "exact" })
          .order("id", { ascending: true })
          .range(offset, offset + pageSize - 1);

        if (error) throw error;
        if (!Array.isArray(data)) {
          throw new Error("Supabase returned an incomplete record list for " + table + ".");
        }
        if (!Number.isInteger(count) || count < 0 || (expectedCount !== null && count !== expectedCount)) {
          throw new Error("Supabase record count changed or is unavailable for " + table + ".");
        }
        expectedCount = count;
        if (offset >= expectedCount) break;
        if (data.length === 0 || data.length > expectedCount - offset) {
          throw new Error("Supabase returned an incomplete record page for " + table + ".");
        }

        for (const row of data) {
          if (!row || row.id == null || seenIds.has(String(row.id))) {
            throw new Error("Supabase returned an invalid or duplicate record page for " + table + ".");
          }
          seenIds.add(String(row.id));
          records.push(row);
        }

        offset += data.length;
        if (records.length === expectedCount) break;
      }

      return records;
    },
    async saveRecords(table, records) {
  this.checkTable(table);

  if (!Array.isArray(records) || records.length === 0) {
    return [];
  }

  const user = await this.getUser();

  if (!user) {
    throw new Error("You must be signed in.");
  }

  const rows = records.map(record => {
    if (!record.id) {
      throw new Error("Every record must have an ID.");
    }

    return {
      user_id: user.id,
      legacy_id: String(record.id),
      data: record
    };
  });

  const { data, error } = await this.getClient()
    .from(table)
    .upsert(rows, {
      onConflict: "user_id,legacy_id"
    })
    .select();

  if (error) throw error;
  return data || [];
},



  async saveRecord(table, legacyId, record) {
      this.checkTable(table);

      if (!legacyId) {
        throw new Error("Record legacy ID is required.");
      }

      const user = await this.getUser();

      if (!user) {
        throw new Error("You must be signed in.");
      }

      const { data, error } = await this.getClient()
        .from(table)
        .upsert(
          {
            user_id: user.id,
            legacy_id: String(legacyId),
            data: record
          },
          {
            onConflict: "user_id,legacy_id"
          }
        )
        .select()
        .single();

      if (error) throw error;
      return data;
    },

    async deleteRecord(table, legacyId) {
  this.checkTable(table);

  const user = await this.getUser();

  if (!user) {
    throw new Error("You must be signed in.");
  }

  const { error } = await this.getClient()
    .from(table)
    .delete()
    .eq("user_id", user.id)
    .eq("legacy_id", String(legacyId));

  if (error) throw error;
},

async deleteMissingRecords(table, keepIds) {
  this.checkTable(table);

  const user = await this.getUser();
  if (!user) throw new Error("You must be signed in.");

  const keep = new Set((keepIds || []).map(String));
  const stale = [];
  const pageSize = 1000;
  let offset = 0;

  while (true) {
    const { data, error } = await this.getClient()
      .from(table)
      .select("legacy_id")
      .eq("user_id", user.id)
      .order("legacy_id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) throw error;
    if (!Array.isArray(data)) {
      throw new Error("Incomplete ID list for " + table + ".");
    }

    for (const row of data) {
      const id = String(row.legacy_id);
      if (!keep.has(id)) stale.push(id);
    }

    if (data.length < pageSize) break;
    offset += pageSize;
  }

  const CHUNK = 100;
  for (let i = 0; i < stale.length; i += CHUNK) {
    const chunk = stale.slice(i, i + CHUNK);
    const { error } = await this.getClient()
      .from(table)
      .delete()
      .eq("user_id", user.id)
      .in("legacy_id", chunk);

    if (error) throw error;
  }
},

    async getSettings() {
      const user = await this.getUser();

      if (!user) {
        throw new Error("You must be signed in.");
      }

      const { data, error } = await this.getClient()
        .from("user_settings")
        .select("data")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data?.data ?? null;
    },

    async saveSettings(settings) {
      const user = await this.getUser();

      if (!user) {
        throw new Error("You must be signed in.");
      }

      const { data, error } = await this.getClient()
        .from("user_settings")
        .upsert(
          {
            user_id: user.id,
            data: settings
          },
          {
            onConflict: "user_id"
          }
        )
        .select()
        .single();

      if (error) throw error;
      return data;
    },

    checkTable(table) {
      if (!this.tables.includes(table)) {
        throw new Error("Unknown table: " + table);
      }
    }
  };

  window.supabaseStore = store;
})();