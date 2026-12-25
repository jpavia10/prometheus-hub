/* Prometheus bus (Sebastian, 2026-11-09): the shared data layer every capability on this origin
   reads and writes, built on the kit's storage conventions (keys prometheus.<area>.<name>).
   Two buses plus a full-deck backup:
   - Deadlines: any capability publishes dated obligations; Time and the desk read them all.
     Record: {id, title, date "YYYY-MM-DD", time?, source (capability id), kind, ref?, done}
   - Money events: sales, fuel, payments, windfalls; the payoff picture sums them.
     Record: {id, kind, amount (number, + money in toward payoff / - out), date, source, label}
   - Meta: small shared state (e.g. Odyssey away mode) any page may read.
   Same-origin only by design: the desk and every seat page under /prometheus-hub/ share this
   localStorage. Midas's encrypted book lives on its own origin and is never touched from here.
   Nothing here talks to a server. window.PB = { deadlines:{...}, money:{...}, meta:{...}, events:{...}, dumpAll, loadAll } */
(function () {
  "use strict";
  const LS = () => (typeof localStorage !== "undefined" ? localStorage : null); // resolved per call, not bound at import
  const mem = new Map();
  /* A write that storage refuses (full, or blocked) lands in memory; reads look there first, so the page keeps what it just wrote
     instead of reading back the older stored copy (2026-11-20, Gemini trial 4 #9). A later successful write clears it. */
  const get = (k) => { if (mem.has(k)) return mem.get(k); try { const ls = LS(); return ls ? ls.getItem(k) : null; } catch (_) { return null; } };
  const set = (k, v) => { try { const ls = LS(); if (ls) { ls.setItem(k, v); mem.delete(k); } else mem.set(k, v); } catch (_) { mem.set(k, v); } };
  const read = (k, dflt) => { const v = get(k); if (v == null) return dflt; try { return JSON.parse(v); } catch (_) { return dflt; } };
  /* a write tells the page (22 Dec 2026: a deadline marked done in Kairos left its room's card stale); "pk:bus", not "pk:store", so a pillar that republishes on pk:store cannot loop */
  const write = (k, v) => { set(k, JSON.stringify(v)); try { window.dispatchEvent(new CustomEvent("pk:bus", { detail: { k } })); } catch (_) { /* an old browser */ } };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad = (n) => String(n).padStart(2, "0");
  const dayOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => dayOf(new Date());
  const addDays = (ds, n) => { const d = new Date(ds + "T12:00:00"); d.setDate(d.getDate() + n); return dayOf(d); };

  const DKEY = "prometheus.bus.deadlines", MKEY = "prometheus.bus.money", METAKEY = "prometheus.bus.meta";

  const deadlines = {
    list() { return read(DKEY, []); },
    /** Publish (or replace, when source+ref match) a deadline. Returns the record. */
    publish(rec) {
      if (!rec || !rec.title || !/^\d{4}-\d{2}-\d{2}$/.test(rec.date || "")) throw new Error("deadline needs title + date YYYY-MM-DD");
      const l = read(DKEY, []);
      if (rec.source && rec.ref) {
        const i = l.findIndex((r) => r.source === rec.source && r.ref === rec.ref);
        if (i >= 0) { l[i] = { ...l[i], ...rec, id: l[i].id }; write(DKEY, l); return l[i]; }
      }
      const r = { id: uid(), done: false, ...rec };
      l.push(r); write(DKEY, l); return r;
    },
    unpublish(source, ref) { write(DKEY, read(DKEY, []).filter((r) => !(r.source === source && r.ref === ref))); },
    setDone(id, done = true) { write(DKEY, read(DKEY, []).map((r) => (r.id === id ? { ...r, done } : r))); },
    /** Open deadlines with date <= today+days (default 7), soonest first. */
    upcoming(days = 7, from = today()) {
      const until = addDays(from, days);
      return read(DKEY, []).filter((r) => !r.done && r.date >= from && r.date <= until)
        .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    },
    /** Open obligations dated before today. Reference dates (holidays, clock changes, tax calendar from
        Kairos's fixed list, source "kairos-fixed") pass on their own and are never "overdue". */
    overdue(from = today()) { return read(DKEY, []).filter((r) => !r.done && r.date < from && r.source !== "kairos-fixed").sort((a, b) => (a.date < b.date ? -1 : 1)); },
  };

  const money = {
    list() { return read(MKEY, []); },
    add(rec) {
      if (!rec || typeof rec.amount !== "number" || isNaN(rec.amount)) throw new Error("money event needs a numeric amount");
      const r = { id: uid(), date: today(), ...rec };
      const l = read(MKEY, []); l.push(r); write(MKEY, l); return r;
    },
    remove(id) { write(MKEY, read(MKEY, []).filter((r) => r.id !== id)); },
    /** Sum of amounts, optionally filtered by kind and/or since a YYYY-MM-DD date. */
    total(kind, since) { return read(MKEY, []).filter((r) => (!kind || r.kind === kind) && (!since || r.date >= since)).reduce((s, r) => s + r.amount, 0); },
  };

  const meta = {
    get(k, dflt) { const m = read(METAKEY, {}); return k in m ? m[k] : dflt; },
    set(k, v) { const m = read(METAKEY, {}); m[k] = v; write(METAKEY, m); },
  };

  /** Full-deck backup: every prometheus.* key (and the desk's own prometheus-hub.* lines) in one versioned JSON object. */
  /* Events: what happened, across pillars. Any pillar publishes; the hub reads. A log, not a store: the pillar's own
     record stays the authority, an event only points at it. Envelope: {type, pillar, at, v} plus id, ref, title.
     Newest last, capped. Older rows missing any envelope field are migrated in place. dumpAll/loadAll copy the stored
     string unchanged, so a backup still round-trips byte for byte. */
  const EKEY = "prometheus.bus.events", ECAP = 400;
  const eventComplete = (e) => !!(e && typeof e === "object" && typeof e.type === "string" && e.type && typeof e.pillar === "string" && e.pillar && typeof e.at === "string" && e.at && e.v === 1);
  function envelopeOf(rec) {
    const src = rec && typeof rec === "object" ? rec : {};
    const type = String(src.type || src.kind || "event");
    const pillar = String(src.pillar || src.source || "hub");
    let at = typeof src.at === "string" && src.at ? src.at : "";
    if (!at && typeof src.date === "string" && /^\d{4}-\d{2}-\d{2}/.test(src.date)) at = src.date.length > 10 ? src.date : src.date + "T12:00:00.000Z";
    if (!at) at = "1970-01-01T00:00:00.000Z";
    return { type, pillar, at, v: 1, id: src.id ? String(src.id) : uid(), ref: src.ref != null ? String(src.ref) : "", title: String(src.title || src.label || "").slice(0, 160) };
  }
  /** Rewrite stored events that lack the envelope. Rows that already have {type, pillar, at, v:1} are left as stored. */
  function migrateEvents() {
    const raw = get(EKEY);
    if (raw == null) return [];
    let parsed;
    try { parsed = JSON.parse(raw); } catch (_) { return []; }
    if (!Array.isArray(parsed)) return [];
    let changed = false;
    const next = parsed.map((e) => { if (eventComplete(e)) return e; changed = true; return envelopeOf(e); });
    if (changed) write(EKEY, next);
    return next;
  }
  const events = {
    list(opts) { const l = migrateEvents(); const since = opts && opts.since; return since ? l.filter((e) => e.at > since) : l; },
    publish(rec) {
      if (!rec || !rec.type || !rec.pillar) throw new Error("event needs type + pillar");
      const l = migrateEvents();
      const r = envelopeOf({ type: rec.type, pillar: rec.pillar, ref: rec.ref, title: rec.title, at: new Date().toISOString() });
      l.push(r); write(EKEY, l.slice(-ECAP)); return r;
    },
    migrate: migrateEvents,
    clear() { write(EKEY, []); },
  };
  migrateEvents();

  /* V4.1 Continuity backup boundary (round 8 Track A): ONE namespace predicate for both generic
     adapters. This block is duplicated verbatim (modulo indent) in deck/core/reach.js and kit/bus.js
     because bus.js is a classic script and reach.js an ES module; the parity canary in
     proofs/unit/backup.test.mjs runs the same census through both. Keep the two copies in sync.
     A key is protected when any camel-case/separator token names a protected gateway or secret
     material (titan/midas/vault/decrypted/plaintext/passphrase/continuity/quarantine), including
     fused forms like vaultPrev/VAULTPREV/decryptedText. The whole prometheus.continuity.* namespace
     (vault, vaultPrev, sections, binderSeedV1, legacySetup, unknown keys) and
     prometheus.health.quarantine are therefore outside generic backup: unread on export, skipped
     on restore/preview/rollback. Sole ordinary control preserved: prometheus.continuity.vaulted. */
  const PROTECTED_TOKENS = new Set(["titan", "midas", "vault", "decrypted", "plaintext", "passphrase", "continuity", "quarantine"]);
  function keyTokens(k) {
    return String(k).split(/[._:\-\/]+/).flatMap((seg) =>
      seg.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").split(" ")
    ).map((s) => s.toLowerCase()).filter(Boolean);
  }
  function isProtectedKey(k) {
    if (k === "prometheus.continuity.vaulted") return false;
    return keyTokens(k).some((t) =>
      PROTECTED_TOKENS.has(t) ||
      /^(titan|midas|vault|decrypted|plaintext|passphrase|continuity)(prev|backup|text|vault|state|key|data)$/.test(t) ||
      /^(prev|backup)(vault|decrypted|plaintext)$/.test(t));
  }
  const BACKUP_PREFIX = /^(?:prometheus\.|prometheus-hub\.|prom\.deck\.|hearth\.|kin\.)/;
  const TR_ALIAS = /^(?:prometheus(?:-hub)?\.|prom\.deck\.)[Tt][Rr](?:[._:-]|$)/;
  function isBackupKey(k) {
    return Boolean(k) && BACKUP_PREFIX.test(k) && !TR_ALIAS.test(k) && !isProtectedKey(k);
  }
  /* Embedded protected payloads inside ordinary values never round-trip: bridge envelopes,
     protected-source bus/records titles and locators, object values under protected keys,
     envelope-shaped {ct,salt,iv} values, and Argus photo captions in the snapshot mirror. */
  function scrubEmbedded(key, value) {
    if (typeof value !== "string") return { value, scrubbed: 0 };
    let parsed; try { parsed = JSON.parse(value); } catch (_) { return { value, scrubbed: 0 }; }
    let scrubbed = 0;
    const isEnvelope = (n) => n && typeof n === "object" && !Array.isArray(n) &&
      typeof n.ct === "string" && typeof n.salt === "string" && typeof n.iv === "string";
    const protectedRef = (n) => [n.source, n.pillar, n.ref, n.type].some((f) =>
      typeof f === "string" && keyTokens(f).some((t) => PROTECTED_TOKENS.has(t)));
    const walk = (node) => {
      if (Array.isArray(node)) return node.map(walk);
      if (!node || typeof node !== "object") return node;
      if (isEnvelope(node)) { scrubbed++; return { redacted: true }; }
      if (node.schema === "prometheus-bridge" && (node.source === "titan" || node.source === "midas" || node.source === "continuity")) {
        if ("summary" in node) { delete node.summary; node.redacted = true; scrubbed++; }
      }
      if (protectedRef(node)) {
        if (node.title) { node.title = "Protected item \u00b7 open in owner app"; scrubbed++; }
        if ("locator" in node) { delete node.locator; node.redacted = true; scrubbed++; }
      }
      for (const [k, v] of Object.entries(node)) {
        if (keyTokens(k).some((t) => PROTECTED_TOKENS.has(t))) {
          if (!(v && typeof v === "object" && v.redacted === true && Object.keys(v).length === 1)) { node[k] = { redacted: true }; scrubbed++; }
        } else if ((key === "prometheus.argus.idbSnapshot" || key === "prometheus.argus.idbMeta") && k === "caption" && v) {
          node[k] = ""; scrubbed++;
        } else node[k] = walk(v);
      }
      return node;
    };
    const cleaned = walk(parsed);
    return scrubbed ? { value: JSON.stringify(cleaned), scrubbed } : { value, scrubbed: 0 };
  }
  /* Both archive integrity schemes, verified by both adapters when present (legacy archives
     without either field still restore, with protected keys skipped by the predicate above). */
  function stableChecksum(keys, idb) {
    const canonical = JSON.stringify({
      keys: Object.keys(keys || {}).sort().map((k) => [k, keys[k]]),
      idb: Object.keys(idb || {}).sort().map((k) => [k, idb[k]]),
    });
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < canonical.length; i++) {
      const ch = canonical.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (ch + (i & 255)), 0x85ebca6b) >>> 0;
    }
    return `fnv2:${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
  }
  function verifyArchiveIntegrity(file) {
    if (file && typeof file.integrity === "string" && file.integrity.startsWith("fnv2:") &&
        file.integrity !== stableChecksum(file.keys, file.idb || {})) {
      throw new Error("Backup integrity check failed: contents do not match checksum.");
    }
    if (file && typeof file.checksum === "string" && file.checksum &&
        file.checksum !== checksumKeys(file.keys)) {
      throw new Error("Backup checksum check failed: contents do not match checksum.");
    }
  }

  function checksumKeys(keysObj) {
    const sorted = Object.keys(keysObj || {}).sort();
    let h = 0x811c9dc5;
    for (const k of sorted) {
      const s = k + "=" + String(keysObj[k]);
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
      }
    }
    return "fnv1a-" + h.toString(16).padStart(8, "0");
  }
  function dumpAll() {
    const keys = {};
    const mine = isBackupKey;
    const collect = (k) => { if (mine(k)) { const v = get(k); if (v != null) keys[k] = scrubEmbedded(k, v).value; } };
    const ls = LS(); if (ls) { for (let i = 0; i < ls.length; i++) collect(ls.key(i)); } else for (const k of mem.keys()) collect(k);
    let idb = {};
    try {
      const snap = keys["prometheus.argus.idbSnapshot"] || keys["prometheus.argus.idbMeta"];
      if (snap) idb["prometheus-argus/photos"] = JSON.parse(snap);
    } catch (_) {}
    const checksum = checksumKeys(keys);
    const argusBinaryWarning = Boolean(idb["prometheus-argus/photos"]);
    return { format: "prometheus-device", schema: "prometheus-backup", v: 2, version: 2, exported: new Date().toISOString(), count: Object.keys(keys).length, checksum, argusBinaryWarning, excludedExternal: ["titan", "midas", "continuity"], keys, idb };
  }
  function verifyBackup(obj) {
    if (!obj || (obj.schema !== "prometheus-backup" && obj.format !== "prometheus-device") || !obj.keys || typeof obj.keys !== "object") {
      return { valid: false, reason: "invalid_schema", wouldRestore: 0, wouldSkip: 0, checksumMatch: false, argusBinaryWarning: false };
    }
    const entries = Object.entries(obj.keys);
    let wouldRestore = 0, wouldSkip = 0;
    for (const [k] of entries) { if (isBackupKey(k)) wouldRestore++; else wouldSkip++; }
    const expected = checksumKeys(obj.keys);
    const checksumMatch = obj.checksum ? obj.checksum === expected : true;
    const argusBinaryWarning = Boolean((obj.idb && obj.idb["prometheus-argus/photos"]) || obj.keys["prometheus.argus.idbMeta"]);
    return { valid: checksumMatch, checksumMatch, expectedChecksum: expected, wouldRestore, wouldSkip, protectedSkipped: wouldSkip, embeddedScrubbed: entries.filter(([k])=>isBackupKey(k)).reduce((n,[k,v])=>n+scrubEmbedded(k,v).scrubbed,0), argusBinaryWarning };
  }
  function loadAll(obj) {
    if (!obj || (obj.schema !== "prometheus-backup" && obj.format !== "prometheus-device") || !obj.keys) throw new Error("not a prometheus-backup file");
    verifyArchiveIntegrity(obj);
    const mine = isBackupKey;
    for (const [k, v] of Object.entries(obj.keys)) if (mine(k)) set(k, scrubEmbedded(k, v).value);
    return Object.keys(obj.keys).filter(mine).length;
  }

  const PB = { deadlines, money, meta, events, dumpAll, loadAll, verifyBackup, today, addDays, _keys: { DKEY, MKEY, METAKEY, EKEY } };
  if (typeof window !== "undefined") window.PB = PB;
  if (typeof globalThis !== "undefined") globalThis.PB = PB;
})();
