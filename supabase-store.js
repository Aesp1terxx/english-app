(function () {
  "use strict";

  const store = {
    client: null,
    session: null,
    user: null,
    tables: ["flashcards", "notes", "errors"],
    eventTables: ["practice_attempts", "srs_events", "lab_entries"],

    init() {
      if (this.client) return true;

      if (!window.supabase?.createClient) {
        throw new Error("Supabase JS library is not loaded.");
      }
      if (!window.SUPABASE_URL || !window.SUPABASE_ANON_KEY) {
        throw new Error("Supabase configuration is missing.");
      }

      this.client = window.supabase.createClient(
        window.SUPABASE_URL,
        window.SUPABASE_ANON_KEY,
        {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
          }
        }
      );

      // Cache the session in memory. Every operation below reads this cache
      // instead of calling auth.getUser() (which is a network request).
      this.client.auth.onAuthStateChange((_event, session) => {
        this.session = session || null;
        this.user = session?.user || null;
      });

      return true;
    },

    getClient() {
      if (!this.client) {
        throw new Error("Supabase client is not initialized.");
      }
      return this.client;
    },

    isSessionFresh(session) {
      if (!session) return false;
      const expiresAt = Number(session.expires_at);
      if (!Number.isFinite(expiresAt) || expiresAt <= 0) return true;
      return expiresAt * 1000 > Date.now() + 5000;
    },

    async getSession() {
      if (this.session && this.isSessionFresh(this.session)) {
        return this.session;
      }

      const { data, error } = await this.getClient().auth.getSession();
      if (error) throw error;

      this.session = data.session || null;
      this.user = this.session?.user || null;
      return this.session;
    },

    // Kept for backwards compatibility. No network: returns the cached user.
    async getUser() {
      const session = await this.getSession();
      return session?.user || null;
    },

    async requireUserId() {
      if (this.user?.id) return this.user.id;
      const session = await this.getSession();
      const id = session?.user?.id;
      if (!id) throw new Error("You must be signed in.");
      return id;
    },

    async signUp(email, password) {
      const { data, error } = await this.getClient().auth.signUp({ email, password });
      if (error) throw error;
      if (data?.session) {
        this.session = data.session;
        this.user = data.session.user || null;
      }
      return data;
    },

    async signIn(email, password) {
      const { data, error } = await this.getClient().auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data?.session) {
        this.session = data.session;
        this.user = data.session.user || null;
      }
      return data;
    },

    async signOut() {
      const { error } = await this.getClient().auth.signOut();
      if (error) throw error;
      this.session = null;
      this.user = null;
    },

    onAuthStateChange(callback) {
      const { data } = this.getClient().auth.onAuthStateChange(callback);
      return data.subscription;
    },

    eventTimestamp(record) {
      const raw = record && (record.ts != null ? record.ts : record.timestamp);
      let ms = NaN;

      if (typeof raw === "number") ms = raw;
      else if (typeof raw === "string") ms = Date.parse(raw);

      if (!Number.isFinite(ms) && record && typeof record.day === "string") {
        ms = Date.parse(record.day + "T12:00:00.000Z");
      }

      return new Date(Number.isFinite(ms) ? ms : Date.now()).toISOString();
    },

        async getRecords(table, options = {}) {
      this.checkTable(table);

      const isEvent = this.eventTables.includes(table);
      const pageSize = 500;
      const records = [];
      const seenIds = new Set();
      let expectedCount = null;
      let offset = 0;

      while (true) {
        let query = this.getClient()
          .from(table)
          .select("id, legacy_id, lang, data, created_at, updated_at, deleted_at", { count: isEvent ? null : "exact" });

        if (options.lang) query = query.eq("lang", options.lang);

        if (options && options.since) {
          // updated_at, not created_at: a tombstone changes an existing row.
          query = query
            .gte("updated_at", options.since)
            .order("updated_at", { ascending: true })
            .order("id", { ascending: true });
        } else {
          query = query
            .order("created_at", { ascending: true })
            .order("id", { ascending: true });
        }

        const { data, error, count } = await query.range(offset, offset + pageSize - 1);

        if (error) throw error;
        if (!Array.isArray(data)) {
          throw new Error("Supabase returned an incomplete record list for " + table + ".");
        }

        if (!isEvent) {
          if (!Number.isInteger(count) || count < 0 || (expectedCount !== null && count !== expectedCount)) {
            throw new Error("Supabase record count changed or is unavailable for " + table + ".");
          }
          expectedCount = count;
          if (offset >= expectedCount) break;
          if (data.length === 0 || data.length > expectedCount - offset) {
            throw new Error("Supabase returned an incomplete record page for " + table + ".");
          }
        } else if (data.length === 0) {
          break;
        }

        for (const row of data) {
          if (!row || row.id == null || seenIds.has(String(row.id))) {
            throw new Error("Supabase returned an invalid or duplicate record page for " + table + ".");
          }
          seenIds.add(String(row.id));
          if (row.lang && row.lang !== "en" && row.data && !row.data.lang) row.data.lang = row.lang;
          records.push(row);
        }

        offset += data.length;

        if (!isEvent) {
          if (records.length === expectedCount) break;
        } else if (data.length < pageSize) {
          break;
        }
      }

      return records;
    },


    async saveRecords(table, records) {
      this.checkTable(table);

      if (!Array.isArray(records) || records.length === 0) return [];

      const userId = await this.requireUserId();
      const isEvent = this.eventTables.includes(table);
      const CHUNK = 200;
      const saved = [];

      for (let i = 0; i < records.length; i += CHUNK) {
        const rows = records.slice(i, i + CHUNK).map(record => {
          if (!record || record.id == null || String(record.id) === "") {
            throw new Error("Every record must have an ID.");
          }

          const row = {
            user_id: userId,
            legacy_id: String(record.id),
            data: record,
            lang: record.lang || "en"
          };

          if (isEvent) row.event_ts = this.eventTimestamp(record);
          return row;
        });

        const upsertOptions = { onConflict: "user_id,legacy_id" };
        // Events are immutable: a second push of the same legacy_id is a no-op.
        if (isEvent) upsertOptions.ignoreDuplicates = true;

        const { data, error } = await this.getClient()
          .from(table)
          .upsert(rows, upsertOptions)
          .select();

        if (error) throw error;
        if (Array.isArray(data)) saved.push(...data);
      }

      return saved;
    },

    // Kept as an alias for call sites that want to be explicit about events.
    async saveEvents(table, events) {
      if (!this.eventTables.includes(table)) {
        throw new Error("Not an event table: " + table);
      }
      return this.saveRecords(table, events);
    },

    async saveRecord(table, legacyId, record) {
      this.checkTable(table);

      if (!legacyId) {
        throw new Error("Record legacy ID is required.");
      }

      const userId = await this.requireUserId();
      const isEvent = this.eventTables.includes(table);
      const row = {
        user_id: userId,
        legacy_id: String(legacyId),
        data: record,
        lang: record?.lang || "en"
      };

      if (isEvent) row.event_ts = this.eventTimestamp(record);

      const { data, error } = await this.getClient()
        .from(table)
        .upsert(row, { onConflict: "user_id,legacy_id" })
        .select()
        .single();

      if (error) throw error;
      return data;
    },

    // Soft delete: writes a tombstone row instead of removing rows that other
    // devices may still have and might overwrite. Accepts [{ id, deletedAt }].
    async markDeleted(table, tombstones) {
      this.checkTable(table);

      const list = (Array.isArray(tombstones) ? tombstones : [])
        .map(item => typeof item === "string"
          ? { id: item, deletedAt: Date.now() }
          : item)
        .filter(item => item && item.id != null && String(item.id) !== "");

      if (!list.length) return [];

      const userId = await this.requireUserId();
      const isEvent = this.eventTables.includes(table);

      const rows = list.map(item => {
        const deletedAt = new Date(Number(item.deletedAt) || Date.now()).toISOString();
        const data = item.data && typeof item.data === "object" && item.data.id != null
          ? item.data
          : { id: String(item.id), deleted: true };

        const row = {
          user_id: userId,
          legacy_id: String(item.id),
          data,
          lang: data.lang || "en",
          deleted_at: deletedAt
        };

        if (isEvent) row.event_ts = this.eventTimestamp(data);
        return row;
      });

      const { data, error } = await this.getClient()
        .from(table)
        .upsert(rows, { onConflict: "user_id,legacy_id" })
        .select();

      if (error) throw error;
      return data || [];
    },

    // Backwards-compatible hard delete for single records. Does not delete
    // "missing" collections anymore — use markDeleted() for that.
    async deleteRecord(table, legacyId) {
      this.checkTable(table);

      const userId = await this.requireUserId();
      const { error } = await this.getClient()
        .from(table)
        .delete()
        .eq("user_id", userId)
        .eq("legacy_id", String(legacyId));

      if (error) throw error;
    },

    async getSettings() {
      const userId = await this.requireUserId();

      const { data, error } = await this.getClient()
        .from("user_settings")
        .select("data")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) throw error;
      return data?.data ?? null;
    },

    async saveSettings(settings) {
      const userId = await this.requireUserId();

      const { data, error } = await this.getClient()
        .from("user_settings")
        .upsert(
          {
            user_id: userId,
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
      if (!this.tables.includes(table) && !this.eventTables.includes(table)) {
        throw new Error("Unknown table: " + table);
      }
    }
  };

  window.supabaseStore = store;
})();

// Локальные данные принадлежат одному аккаунту; чужие откладываются в eng-backup-<userId>.
(function () {
  "use strict";
  const KEYS = ["eng", "eng-wall", "crx-books", "crx-avatar", "crx-banner", "crx-reminder", "eng_ai"];
  const backupKey = id => "eng-backup-" + id;

  function stash(owner, storage) {
    const data = {};
    KEYS.forEach(k => { const v = storage.getItem(k); if (v !== null) data[k] = v; });
    KEYS.forEach(k => storage.removeItem(k));
    try {
      storage.setItem(backupKey(owner), JSON.stringify(data));
      return true;
    } catch (error) {
      Object.entries(data).forEach(([k, v]) => storage.setItem(k, v));
      return false;
    }
  }

  function restore(id, storage) {
    const raw = storage.getItem(backupKey(id));
    if (!raw) return;
    storage.removeItem(backupKey(id));
    Object.entries(JSON.parse(raw)).forEach(([k, v]) => storage.setItem(k, v));
  }

  window.CRXAccount = {
    // "same" | "switched" (нужна перезагрузка) | "failed"
    claim(state, userId, storage = localStorage) {
      const prev = state.ownerUserId;
      if (!prev || prev === userId) { state.ownerUserId = userId; return "same"; }
      if (!stash(prev, storage)) return "failed";
      restore(userId, storage);
      return "switched";
    },
    // Выход: данные уходят в копию своего владельца.
    release(state, storage = localStorage) {
      return !!state.ownerUserId && stash(state.ownerUserId, storage);
    }
  };
})();
