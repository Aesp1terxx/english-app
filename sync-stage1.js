(function () {
  "use strict";

  // Stage 1 sync core: pure helpers for incremental sync, tombstones and
  // idempotent event tables. No network, no localStorage — safe for SelfTest.

  const BASE_TABLES = ["flashcards", "notes", "errors"];
  const EVENT_TABLES = ["practice_attempts", "srs_events", "lab_entries"];
  const SRS_RATINGS = ["again", "hard", "good", "easy"];

  function canonical(value) {
    if (value === undefined) return "null";
    if (value === null || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
    const keys = Object.keys(value).sort();
    return "{" + keys.map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }

  function hashString(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
  }

  function hashRecord(record) {
    return hashString(canonical(record));
  }

  function toMs(value) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value) {
      const parsed = Date.parse(value);
      if (Number.isFinite(parsed)) return parsed;
    }
    return 0;
  }

  function normalizeTombstoneMap(value) {
    const result = {};
    if (value && typeof value === "object" && !Array.isArray(value)) {
      Object.entries(value).forEach(([id, timestamp]) => {
        const number = Number(timestamp);
        if (id && Number.isFinite(number) && number > 0) result[String(id)] = number;
      });
    }
    return result;
  }

  function normalizeSyncState(value) {
    const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const result = {
      version: 1,
      hashes: {},
      cursors: {},
      localCursors: {},
      tombstones: {},
      settingsHash: typeof source.settingsHash === "string" ? source.settingsHash : "",
      eventsMigratedAt: Number.isFinite(Number(source.eventsMigratedAt)) ? Number(source.eventsMigratedAt) : 0
    };

    BASE_TABLES.forEach(table => {
      const hashes = source.hashes && source.hashes[table];
      result.hashes[table] = hashes && typeof hashes === "object" && !Array.isArray(hashes)
        ? { ...hashes }
        : {};
      result.tombstones[table] = normalizeTombstoneMap(source.tombstones && source.tombstones[table]);
    });

    EVENT_TABLES.forEach(table => {
      const cursor = source.cursors && source.cursors[table];
      const localCursor = source.localCursors && source.localCursors[table];
      result.cursors[table] = typeof cursor === "string" ? cursor : "";
      result.localCursors[table] = Number.isFinite(Number(localCursor)) ? Number(localCursor) : 0;
    });

    result.tombstones.lab_entries = normalizeTombstoneMap(source.tombstones && source.tombstones.lab_entries);
    return result;
  }

  function normalizeSrsEvent(event) {
    if (!event || typeof event !== "object") return null;
    if (typeof event.id !== "string" || !event.id) return null;
    if (!SRS_RATINGS.includes(event.rating)) return null;
    if (typeof event.day !== "string" || !event.day) return null;

    let ts = Number(event.ts);
    if (!Number.isFinite(ts) || ts <= 0) {
      ts = Date.parse(event.day + "T12:00:00.000Z");
      if (!Number.isFinite(ts)) ts = 0;
    }

    return {
      ...event,
      id: String(event.id),
      cardId: String(event.cardId == null ? "" : event.cardId),
      day: event.day,
      rating: event.rating,
      ts
    };
  }

  function dedupeById(records) {
    const map = new Map();
    records.forEach(record => {
      if (record && record.id != null) map.set(String(record.id), record);
    });
    return [...map.values()];
  }

  // Collects all local events that must live in the dedicated tables.
  function collectEvents(state) {
    const input = state && typeof state === "object" ? state : {};
    const source = window.LangStore ? window.LangStore.whole(input) : input;

    const attempts = dedupeById(
      (source.practice && Array.isArray(source.practice.attempts) ? source.practice.attempts : [])
        .filter(attempt => attempt && typeof attempt.id === "string" && attempt.id &&
          typeof attempt.timestamp === "string" && Number.isFinite(Date.parse(attempt.timestamp)))
    );

    const srs = dedupeById(
      (source.srs && Array.isArray(source.srs.reviewEvents) ? source.srs.reviewEvents : [])
        .map(normalizeSrsEvent)
        .filter(Boolean)
    );

    const labEntries = [];
    ["writing", "speaking"].forEach(kind => {
      const list = source.labs && Array.isArray(source.labs[kind]) ? source.labs[kind] : [];
      list.forEach(entry => {
        if (!entry || typeof entry.id !== "string" || !entry.id) return;
        if (typeof entry.timestamp !== "string" || !Number.isFinite(Date.parse(entry.timestamp))) return;
        labEntries.push({
          ...entry,
          kind: entry.kind === "writing" || entry.kind === "speaking" ? entry.kind : kind
        });
      });
    });

    return {
      practice_attempts: attempts,
      srs_events: srs,
      lab_entries: dedupeById(labEntries)
    };
  }

  function eventTs(table, event) {
    if (!event) return 0;
    if (table === "srs_events") {
      const ts = Number(event.ts);
      if (Number.isFinite(ts) && ts > 0) return ts;
      return event.day ? toMs(event.day + "T12:00:00.000Z") : 0;
    }
    return toMs(event.timestamp);
  }

  function selectEventsSince(table, events, since) {
    const cursor = Number(since) || 0;
    const list = Array.isArray(events) ? events : [];
    if (!cursor) return list.slice();
    return list.filter(event => eventTs(table, event) > cursor);
  }

  function maxEventTs(table, events) {
    return (Array.isArray(events) ? events : []).reduce((max, event) => Math.max(max, eventTs(table, event)), 0);
  }

  // Cursor for incremental event pulls. updated_at is used because a
  // tombstone updates an existing row and would keep its created_at unchanged.
  function maxUpdatedAt(rows) {
    let best = -Infinity;
    let value = "";
    (Array.isArray(rows) ? rows : []).forEach(row => {
      if (!row) return;
      const stamp = typeof row.updated_at === "string" ? row.updated_at : row.created_at;
      if (typeof stamp !== "string") return;
      const ms = Date.parse(stamp);
      if (Number.isFinite(ms) && ms > best) {
        best = ms;
        value = stamp;
      }
    });
    return value;
  }

  const maxCreatedAt = maxUpdatedAt;

  function dirtyRecordIds(sync, table, records) {
    const stored = (sync && sync.hashes && sync.hashes[table]) || {};
    return (Array.isArray(records) ? records : [])
      .filter(record => record && record.id != null && stored[String(record.id)] !== hashRecord(record))
      .map(record => String(record.id));
  }

  // Local records whose content differs from the last successfully pushed
  // version. On a first run there is no stored hash, so nothing is marked
  // dirty here: missing records are still uploaded by dirtyRecordIds().
  function localDirtyIds(sync, table, records) {
    const stored = (sync && sync.hashes && sync.hashes[table]) || {};
    const result = new Set();
    (Array.isArray(records) ? records : []).forEach(record => {
      if (!record || record.id == null) return;
      const id = String(record.id);
      if (stored[id] && stored[id] !== hashRecord(record)) result.add(id);
    });
    return result;
  }

  function commitHashes(sync, table, sentHashes) {
    if (!sync.hashes) sync.hashes = {};
    if (!sync.hashes[table]) sync.hashes[table] = {};
    sentHashes.forEach((hash, id) => { sync.hashes[table][String(id)] = hash; });
  }

  // Sets a baseline hash for records that exactly match an active cloud row.
  // Records that exist only locally keep no hash and therefore get uploaded.
  function baselineHashes(sync, table, localRecords, cloudRows) {
    if (!sync.hashes) sync.hashes = {};
    if (!sync.hashes[table]) sync.hashes[table] = {};
    const remote = new Map();
    (Array.isArray(cloudRows) ? cloudRows : []).forEach(row => {
      if (!row || row.deleted_at || !row.data || row.data.id == null) return;
      remote.set(String(row.data.id), row.data);
    });
    (Array.isArray(localRecords) ? localRecords : []).forEach(record => {
      if (!record || record.id == null) return;
      const id = String(record.id);
      if (sync.hashes[table][id]) return;
      const cloud = remote.get(id);
      if (cloud && hashRecord(cloud) === hashRecord(record)) {
        sync.hashes[table][id] = hashRecord(record);
      }
    });
  }

  function pruneHashes(sync, table, records) {
    if (!sync.hashes || !sync.hashes[table]) return;
    const alive = new Set((Array.isArray(records) ? records : [])
      .filter(record => record && record.id != null)
      .map(record => String(record.id)));
    Object.keys(sync.hashes[table]).forEach(id => {
      if (!alive.has(id)) delete sync.hashes[table][id];
    });
  }

  function preferLocal(local, remote, table) {
    if (table !== "flashcards") return false;
    const localReviewAt = Number(local.lastReviewAt) || 0;
    const remoteReviewAt = Number(remote && remote.lastReviewAt) || 0;
    if (localReviewAt !== remoteReviewAt) return localReviewAt > remoteReviewAt;
    if ((Number(local.reps) || 0) !== (Number(remote && remote.reps) || 0)) {
      return (Number(local.reps) || 0) > (Number(remote && remote.reps) || 0);
    }
    return local.isNew === true && remote.isNew !== true;
  }

  // Merges local records with cloud rows, honoring tombstones (deleted_at).
  // localDirty is a Set of ids modified on this device since the last push;
  // such records win over the cloud copy.
  function mergeRecords(localRecords, cloudRows, table, localDirty) {
    const remote = new Map();
    const deleted = new Set();

    (Array.isArray(cloudRows) ? cloudRows : []).forEach(row => {
      if (!row) return;
      const id = row.legacy_id != null
        ? String(row.legacy_id)
        : (row.data && row.data.id != null ? String(row.data.id) : "");
      if (!id) return;
      if (row.deleted_at) {
        deleted.add(id);
        return;
      }
      if (row.data && row.data.id != null) remote.set(id, row.data);
    });

    const result = new Map(remote);
    (Array.isArray(localRecords) ? localRecords : []).forEach(local => {
      if (!local || local.id == null) return;
      const id = String(local.id);
      if (deleted.has(id)) return;
      const cloud = result.get(id);
      if (!cloud) {
        result.set(id, local);
        return;
      }
      const dirty = localDirty && typeof localDirty.has === "function" && localDirty.has(id);
      if (dirty || preferLocal(local, cloud, table)) result.set(id, local);
    });

    return [...result.values()];
  }

  function markDeleted(state, table, id, timestamp) {
    if (!state || id == null) return 0;
    const key = String(id);
    const at = Number.isFinite(Number(timestamp)) ? Number(timestamp) : Date.now();
    state.sync = normalizeSyncState(state.sync);

    if (BASE_TABLES.includes(table)) {
      if (!state.pendingDeletes || typeof state.pendingDeletes !== "object") state.pendingDeletes = {};
      if (!Array.isArray(state.pendingDeletes[table])) state.pendingDeletes[table] = [];
      if (!state.pendingDeletes[table].includes(key)) state.pendingDeletes[table].push(key);
      if (!state.sync.tombstones[table]) state.sync.tombstones[table] = {};
      state.sync.tombstones[table][key] = Math.max(at, Number(state.sync.tombstones[table][key]) || 0);
    }
    return at;
  }

  // Keeps legacy pendingDeletes ids (saved by older clients / from settings)
  // and gives them a timestamp for the tombstone push.
  function syncPendingTombstones(state) {
    if (!state) return;
    state.sync = normalizeSyncState(state.sync);
    BASE_TABLES.forEach(table => {
      if (!state.pendingDeletes || typeof state.pendingDeletes !== "object") state.pendingDeletes = {};
      if (!Array.isArray(state.pendingDeletes[table])) state.pendingDeletes[table] = [];
      const pending = state.pendingDeletes[table];
      const tombstones = state.sync.tombstones[table] || {};

      pending.forEach(id => {
        const key = String(id);
        if (!tombstones[key]) tombstones[key] = Date.now();
      });

      // If an older client cleared the array but the timestamp survived,
      // restore the pending id instead of silently forgetting the deletion.
      Object.keys(tombstones).forEach(id => {
        if (!pending.includes(String(id))) pending.push(String(id));
      });
    });
  }

  // Applies rows from one event table (active rows and tombstones) to S.
  function applyRemoteEvents(state, table, rows) {
    if (!state || !Array.isArray(rows) || !rows.length) return false;

    const deleted = new Map();
    const active = [];

    rows.forEach(row => {
      if (!row) return;
      const id = row.legacy_id != null
        ? String(row.legacy_id)
        : (row.data && row.data.id != null ? String(row.data.id) : "");
      if (!id) return;
      if (row.deleted_at) {
        const ms = Date.parse(row.deleted_at);
        deleted.set(id, Number.isFinite(ms) ? ms : Date.now());
        return;
      }
      if (row.data && typeof row.data === "object" && row.data.id != null) active.push(row.data);
    });

    if (table === "practice_attempts") {
      if (!window.PracticeEngine) return false;
      const current = state.practice && Array.isArray(state.practice.attempts) ? state.practice.attempts : [];
      const kept = deleted.size ? current.filter(item => item && !deleted.has(String(item.id))) : current;
      state.practice = window.PracticeEngine.mergeStates(
        { ...(state.practice || {}), attempts: kept },
        { attempts: active }
      );
      return active.length > 0 || deleted.size > 0;
    }

    if (table === "srs_events") {
      const map = new Map();
      const current = state.srs && Array.isArray(state.srs.reviewEvents) ? state.srs.reviewEvents : [];
      current.forEach(event => {
        const normalized = normalizeSrsEvent(event);
        if (normalized && !deleted.has(String(normalized.id))) map.set(String(normalized.id), normalized);
      });
      active.forEach(event => {
        const normalized = normalizeSrsEvent(event);
        if (normalized) map.set(String(normalized.id), normalized);
      });
      if (!state.srs || typeof state.srs !== "object") state.srs = {};
      state.srs.reviewEvents = [...map.values()];
      return true;
    }

    if (table === "lab_entries") {
      if (!window.LabsEngine) return false;
      const deletedMap = {};
      deleted.forEach((ms, id) => { deletedMap[id] = ms; });
      const writing = active.filter(entry => entry.kind !== "speaking");
      const speaking = active.filter(entry => entry.kind === "speaking");
      state.labs = window.LabsEngine.mergeLabs(state.labs, { writing, speaking, deleted: deletedMap });
      return active.length > 0 || deleted.size > 0;
    }

    return false;
  }

  window.SyncStage1 = {
    BASE_TABLES,
    EVENT_TABLES,
    canonical,
    hashString,
    hashRecord,
    normalizeSyncState,
    normalizeTombstoneMap,
    normalizeSrsEvent,
    collectEvents,
    eventTs,
    selectEventsSince,
    maxEventTs,
    maxUpdatedAt,
    maxCreatedAt,
    dirtyRecordIds,
    localDirtyIds,
    commitHashes,
    baselineHashes,
    pruneHashes,
    mergeRecords,
    markDeleted,
    syncPendingTombstones,
    applyRemoteEvents
  };
})();
