/* Mythos R1 · the world engine for the Living Table (V4.1 packages 31-MYTHOS-01 and 31-MYTHOS-02).
   Pure and offline: no DOM, no network, no model. The page loads it as window.MYTHOS_WORLD; Node tests require() it.

   A world is one versioned envelope:
     { id, schemaVersion: 1, rev, createdAt, updatedAt, visibility: "private-local", name, premise, seed,
       fields: [{ id, label, type, default, min?, max?, options? }], values: { fieldId: value },
       facts: [text], characters: [{ id, name, facts: [text] }], turns, log: [entry] }
   Every change is a proposal first (step / proposeEdit), then commit(world, expectedRev, proposal) checks the base
   revision and returns the next world. Undo never erases history: it appends a new revision that puts back the
   previous validated values and facts. The digest is SHA-256 over the canonical fictional state (no timestamps).
   createStore(storage) is the verified owner write for localStorage: it re-reads before writing, refuses a stale or
   unreadable save, reads the bytes back and restores the previous bytes when anything fails.
   Fictional state only: nothing here reads or writes another pillar's records. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MYTHOS_WORLD = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const SCHEMA = 1;
  const KEY = "prometheus.mythos.worlds";
  const ACTIVE_KEY = "prometheus.mythos.activeWorld";
  const TYPES = ["string", "int", "number", "boolean", "enum"];
  const LIMITS = { fields: 24, options: 24, characters: 12, facts: 200, charFacts: 24, fact: 280, text: 500, action: 1000,
    premise: 2000, name: 160, label: 40, log: 500, worlds: 24, rolls: 6, dice: 20, sides: 1000, mod: 1000 };
  const RESERVED_IDS = ["constructor", "prototype", "__proto__", "tostring", "valueof", "hasownproperty", "fact", "roll"];
  const RESERVED_LABELS = ["fact", "roll", "set", "toggle", "go", "travel", "move"];
  const has = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
  const plain = (v) => v != null && typeof v === "object" && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const ctrl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
  const okText = (s, max) => typeof s === "string" && s.length <= max && !ctrl.test(s);
  const nowIso = () => new Date().toISOString();

  /* ---------- digest: SHA-256 over canonical JSON (sorted keys), synchronous so Node and the page agree ---------- */
  function canonical(v) {
    if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
    if (v && typeof v === "object") return "{" + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ":" + canonical(v[k])).join(",") + "}";
    return JSON.stringify(v);
  }
  const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
    0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb,
    0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f,
    0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  const ENC = typeof TextEncoder === "function" ? new TextEncoder() : null;
  function utf8(s) {
    if (ENC) return ENC.encode(s);
    const out = [];
    for (const ch of s) {
      let c = ch.codePointAt(0);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return Uint8Array.from(out);
  }
  const W = new Uint32Array(64);
  function sha256(str) {
    const msg = utf8(str), n = msg.length, total = ((n + 9 + 63) >> 6) << 6;
    const bytes = new Uint8Array(total);
    bytes.set(msg); bytes[n] = 0x80;
    const bits = n * 8, hi = Math.floor(bits / 0x100000000), lo = bits >>> 0;
    bytes[total - 8] = hi >>> 24; bytes[total - 7] = (hi >>> 16) & 255; bytes[total - 6] = (hi >>> 8) & 255; bytes[total - 5] = hi & 255;
    bytes[total - 4] = lo >>> 24; bytes[total - 3] = (lo >>> 16) & 255; bytes[total - 2] = (lo >>> 8) & 255; bytes[total - 1] = lo & 255;
    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a, h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    for (let i = 0; i < total; i += 64) {
      for (let t = 0; t < 16; t++) { const j = i + 4 * t; W[t] = (bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]; }
      for (let t = 16; t < 64; t++) {
        const x = W[t - 15], y = W[t - 2];
        const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let t = 0; t < 64; t++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[t] + W[t]) | 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0; h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
  }
  function stateOf(w) { return { schemaVersion: w.schemaVersion, fields: w.fields, values: w.values, facts: w.facts, characters: w.characters }; }
  function digest(w) { return sha256(canonical(stateOf(w))); }

  /* ---------- seeded dice (mulberry32); the seed mixes the world seed, the base revision and the roll's ordinal ---------- */
  function mix(...parts) {
    let x = 0x811c9dc5;
    for (const p of parts) for (const ch of String(p)) { x ^= ch.codePointAt(0); x = Math.imul(x, 0x01000193) >>> 0; }
    return x >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function newId(prefix) {
    let s = "";
    try { const b = new Uint8Array(9); (globalThis.crypto || {}).getRandomValues(b); s = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join(""); }
    catch (_) { s = Date.now().toString(16) + Math.floor(Math.random() * 1e9).toString(16); }
    return prefix + "-" + s;
  }

  /* ---------- field definitions and typed values ---------- */
  function parseValue(field, raw) {
    const s = typeof raw === "string" ? raw.trim().replace(/^["“”'‘’](.*)["“”'‘’]$/s, "$1").trim() : raw;
    switch (field.type) {
      case "int": {
        const n = typeof s === "number" ? s : (/^[-+]?\d+$/.test(String(s).replace(/[−–]/, "-")) ? Number(String(s).replace(/[−–]/, "-")) : NaN);
        if (!Number.isSafeInteger(n)) return { error: `${field.label} takes a whole number.` };
        return bounded(field, n);
      }
      case "number": {
        const t = String(s).replace(/[−–]/, "-");
        const n = typeof s === "number" ? s : (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN);
        if (!Number.isFinite(n)) return { error: `${field.label} takes a number.` };
        return bounded(field, n);
      }
      case "boolean": {
        if (typeof s === "boolean") return { value: s };
        const t = String(s).toLowerCase();
        if (["true", "yes", "on", "lit", "open"].includes(t)) return { value: true };
        if (["false", "no", "off", "out", "closed"].includes(t)) return { value: false };
        return { error: `${field.label} is yes or no.` };
      }
      case "enum": {
        const hit = (field.options || []).find((o) => o.toLowerCase() === String(s).toLowerCase());
        return hit === undefined ? { error: `${field.label} can be ${(field.options || []).join(", ")}.` } : { value: hit };
      }
      case "string": {
        if (typeof s !== "string" || !s) return { error: `${field.label} needs some text.` };
        if (!okText(s, LIMITS.text)) return { error: `${field.label} is limited to ${LIMITS.text} plain characters.` };
        return { value: s };
      }
    }
    return { error: "Unknown field type." };
  }
  function bounded(f, n) {
    if (typeof f.min === "number" && n < f.min) return { error: `${f.label} can't go below ${f.min} (it would be ${n}).` };
    if (typeof f.max === "number" && n > f.max) return { error: `${f.label} can't go above ${f.max} (it would be ${n}).` };
    return { value: n };
  }
  function checkField(f, others) {
    const errs = [];
    if (!plain(f)) return ["A field must be an object."];
    for (const k of Object.keys(f)) if (!["id", "label", "type", "default", "min", "max", "options"].includes(k)) errs.push(`Field ${f.id}: unknown property ${k}.`);
    if (typeof f.id !== "string" || !/^[a-z][a-z0-9_]{0,31}$/.test(f.id) || RESERVED_IDS.includes(f.id.toLowerCase())) errs.push(`Field ID "${f.id}" must start with a letter and use a-z, 0-9 or _ (up to 32).`);
    if (!okText(f.label, LIMITS.label) || !f.label.trim() || /[;\n]/.test(f.label) || f.label !== f.label.trim()) errs.push(`Field ${f.id}: the label needs 1 to ${LIMITS.label} characters, no semicolons.`);
    else if (RESERVED_LABELS.includes(f.label.toLowerCase())) errs.push(`"${f.label}" is a command word; pick another label.`);
    if (!TYPES.includes(f.type)) errs.push(`Field ${f.id}: type must be one of ${TYPES.join(", ")}.`);
    if (others) for (const o of others) {
      if (!plain(o)) continue;
      if (o.id === f.id) errs.push(`Field ID "${f.id}" is already used.`);
      if (typeof o.label === "string" && typeof f.label === "string" && o.label.toLowerCase() === f.label.toLowerCase()) errs.push(`The label "${f.label}" is already used.`);
    }
    const numeric = f.type === "int" || f.type === "number";
    for (const b of ["min", "max"]) if (has(f, b) && f[b] !== undefined) {
      if (!numeric) errs.push(`Field ${f.id}: only number fields take ${b}.`);
      else if (!Number.isFinite(f[b]) || (f.type === "int" && !Number.isSafeInteger(f[b]))) errs.push(`Field ${f.id}: ${b} must be a ${f.type === "int" ? "whole " : ""}number.`);
    }
    if (numeric && Number.isFinite(f.min) && Number.isFinite(f.max) && f.min > f.max) errs.push(`Field ${f.id}: min is above max.`);
    if (f.type === "enum") {
      const o = f.options;
      if (!Array.isArray(o) || o.length < 2 || o.length > LIMITS.options || !o.every((x) => okText(x, LIMITS.label) && x.trim() && x === x.trim() && !/[;,]/.test(x))) errs.push(`Field ${f.id}: a choice field needs 2 to ${LIMITS.options} options of up to ${LIMITS.label} characters, no commas.`);
      else if (new Set(o.map((x) => x.toLowerCase())).size !== o.length) errs.push(`Field ${f.id}: options repeat.`);
    } else if (has(f, "options") && f.options !== undefined) errs.push(`Field ${f.id}: only choice fields take options.`);
    if (!errs.length) {
      const v = parseValue(f, f.default);
      if (v.error || v.value !== f.default) errs.push(`Field ${f.id}: the starting value doesn't fit. ${v.error || ""}`.trim());
    }
    return errs;
  }
  /** Turns loose form input into a field definition (or errors). Strings from inputs are parsed by type. */
  function makeField(input, others = []) {
    const f = { id: String(input.id || "").trim(), label: String(input.label || "").trim(), type: input.type };
    const numeric = f.type === "int" || f.type === "number";
    if (numeric) for (const b of ["min", "max"]) {
      const raw = input[b];
      if (raw !== undefined && raw !== null && String(raw).trim() !== "") f[b] = Number(String(raw).trim().replace(/[−–]/, "-"));
    }
    if (f.type === "enum") f.options = Array.isArray(input.options) ? input.options.map((x) => String(x).trim()).filter(Boolean)
      : String(input.options || "").split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
    let d = input.default;
    if (d === undefined || d === null || String(d).trim() === "") {
      d = f.type === "boolean" ? false : f.type === "enum" ? (f.options || [])[0] : numeric ? (Number.isFinite(f.min) ? f.min : 0) : undefined;
    }
    if (TYPES.includes(f.type) && f.label) {
      const v = parseValue({ ...f, min: undefined, max: undefined, label: f.label }, d);
      f.default = v.error ? d : v.value;
    } else f.default = d;
    if (!f.id && f.label) {
      const stem = f.label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^[^a-z]+|_+$/g, "").slice(0, 28) || "field";
      f.id = RESERVED_IDS.includes(stem) ? stem + "_1" : stem;
      for (let n = 2; others.some((o) => o.id === f.id); n++) f.id = stem + "_" + n;
    }
    const errors = checkField(f, others);
    return errors.length ? { errors } : { field: f };
  }
  function checkCharacter(c) {
    const errs = [];
    if (!plain(c) || typeof c.id !== "string" || !/^[a-z0-9-]{1,64}$/.test(c.id)) return ["A character needs an id."];
    if (!okText(c.name, 80) || !c.name.trim()) errs.push("A character needs a name of up to 80 characters.");
    if (!Array.isArray(c.facts) || c.facts.length > LIMITS.charFacts || !c.facts.every((x) => okText(x, LIMITS.fact) && x.trim())) errs.push(`${c.name || "A character"}: up to ${LIMITS.charFacts} facts of ${LIMITS.fact} characters.`);
    for (const k of Object.keys(c)) if (!["id", "name", "facts"].includes(k)) errs.push(`Character: unknown property ${k}.`);
    return errs;
  }

  /* ---------- whole-world validation ----------
     validateWorld never throws: anything malformed, however deeply nested, comes back as { ok:false, errors }.
     It checks the envelope, every field and value, and then the history (verifyHistory below). */
  function validateWorld(w) {
    try { return validateInner(w); }
    catch (_) { return { ok: false, errors: ["This world's save is damaged and couldn't be read."] }; }
  }
  function validateInner(w) {
    const errors = [];
    if (!plain(w)) return { ok: false, errors: ["Not a world."] };
    if (w.schemaVersion !== SCHEMA) return { ok: false, errors: [`World schema ${w.schemaVersion} is not supported here (this table reads ${SCHEMA}).`] };
    if (typeof w.id !== "string" || !/^[a-z0-9-]{1,128}$/.test(w.id)) errors.push("The world needs an id.");
    if (!Number.isSafeInteger(w.rev) || w.rev < 1) errors.push("The world revision must be a whole number from 1.");
    if (w.visibility !== "private-local") errors.push("A world stays private-local.");
    if (!okText(w.name, LIMITS.name) || !w.name.trim()) errors.push(`The world needs a name of up to ${LIMITS.name} characters.`);
    if (!okText(w.premise, LIMITS.premise)) errors.push(`The premise is limited to ${LIMITS.premise} characters.`);
    if (!Number.isSafeInteger(w.seed) || w.seed < 0 || w.seed > 0xffffffff) errors.push("The world seed must be a 32-bit whole number.");
    for (const t of ["createdAt", "updatedAt"]) if (typeof w[t] !== "string" || Number.isNaN(Date.parse(w[t]))) errors.push(`${t} must be a time.`);
    if (!Array.isArray(w.fields) || w.fields.length > LIMITS.fields) errors.push(`A world has up to ${LIMITS.fields} fields.`);
    else w.fields.forEach((f, i) => errors.push(...checkField(f, w.fields.slice(0, i))));
    if (!plain(w.values)) errors.push("Values must be an object.");
    else if (Array.isArray(w.fields)) {
      for (const k of Object.keys(w.values)) if (!w.fields.some((f) => f.id === k)) errors.push(`Value for unknown field ${k}.`);
      for (const f of w.fields) {
        if (!plain(f) || typeof f.id !== "string") continue; /* already reported by checkField */
        if (!has(w.values, f.id)) { errors.push(`${f.label} has no value.`); continue; }
        const v = plain(f) && TYPES.includes(f.type) ? parseValue(f, w.values[f.id]) : { error: "bad field" };
        if (v.error || v.value !== w.values[f.id]) errors.push(`${f.label || f.id}: saved value doesn't fit. ${v.error || ""}`.trim());
      }
    }
    if (!Array.isArray(w.facts) || w.facts.length > LIMITS.facts || !w.facts.every((x) => okText(x, LIMITS.fact) && x.trim())) errors.push(`Up to ${LIMITS.facts} facts of ${LIMITS.fact} characters.`);
    if (!Array.isArray(w.characters) || w.characters.length > LIMITS.characters) errors.push(`Up to ${LIMITS.characters} characters.`);
    else { w.characters.forEach((c) => errors.push(...checkCharacter(c))); if (new Set(w.characters.map((c) => c && c.id)).size !== w.characters.length) errors.push("Character ids repeat."); }
    if (!Number.isSafeInteger(w.turns) || w.turns < 0) errors.push("The turn count must be a whole number.");
    if (!Array.isArray(w.log) || !w.log.length || w.log.length > LIMITS.log) errors.push(`The log keeps 1 to ${LIMITS.log} entries.`);
    for (const k of Object.keys(w)) if (!["id", "schemaVersion", "rev", "createdAt", "updatedAt", "visibility", "name", "premise", "seed", "fields", "values", "facts", "characters", "turns", "log"].includes(k)) errors.push(`Unknown world property ${k}.`);
    /* the history is only worth checking once the current state itself is sound */
    if (!errors.length) errors.push(...historyChecked(w));
    return { ok: errors.length === 0, errors };
  }

  /* ---------- history integrity ----------
     Every log entry must be well formed, link to the one before it (digestBefore === previous digestAfter), and the
     last must match the saved state. Then the history is walked backwards from the saved state: each turn, edit and
     undo is reversed from its own recorded changes and facts, and the rebuilt state must hash to the entry's
     digestBefore. So a damaged or edited entry that undo or replay would later rely on is refused now, not then.
     The walk stops at a change to the fields (those can't be reversed from the log); the digest chain still covers
     everything before it. */
  const HEX64 = /^[0-9a-f]{64}$/;
  const prim = (v) => typeof v === "string" || typeof v === "boolean" || (typeof v === "number" && Number.isFinite(v));
  const ENTRY_KEYS = {
    define: ["rev", "kind", "at", "note", "digestBefore", "digestAfter", "hash"],
    turn: ["rev", "kind", "at", "proposalId", "action", "narration", "changes", "factsAdded", "rolls", "digestBefore", "digestAfter", "turn", "hash"],
    edit: ["rev", "kind", "at", "proposalId", "action", "narration", "changes", "factsAdded", "rolls", "digestBefore", "digestAfter", "hash"],
    undo: ["rev", "kind", "at", "undoes", "action", "changes", "factsRemoved", "digestBefore", "digestAfter", "hash"],
  };
  function checkChanges(list) {
    return Array.isArray(list) && list.length <= LIMITS.fields && list.every((c) => plain(c) && Object.keys(c).every((k) => ["field", "label", "from", "to"].includes(k))
      && typeof c.field === "string" && /^[a-z][a-z0-9_]{0,31}$/.test(c.field) && typeof c.label === "string" && c.label.length <= LIMITS.label
      && prim(c.from) && prim(c.to) && c.from !== c.to) && new Set(list.map((c) => c.field)).size === list.length;
  }
  const checkFacts = (list) => Array.isArray(list) && list.length <= LIMITS.facts && list.every((x) => okText(x, LIMITS.fact) && x.trim());
  function checkRolls(list) {
    return Array.isArray(list) && list.length <= LIMITS.rolls && list.every((r) => plain(r) && Object.keys(r).every((k) => ["expr", "dice", "mod", "total", "vs", "outcome"].includes(k))
      && typeof r.expr === "string" && r.expr.length <= 40 && Array.isArray(r.dice) && r.dice.length >= 1 && r.dice.length <= LIMITS.dice
      && r.dice.every((d) => Number.isSafeInteger(d) && d >= 1 && d <= LIMITS.sides) && Number.isSafeInteger(r.mod) && Math.abs(r.mod) <= LIMITS.mod
      && r.total === r.dice.reduce((a, b) => a + b, 0) + r.mod
      && (r.vs === undefined ? r.outcome === undefined : Number.isSafeInteger(r.vs) && r.outcome === (r.total >= r.vs ? "success" : "failure")));
  }
  function entryErrors(e, i, first) {
    const where = `Log entry ${i + 1}`;
    if (!plain(e) || !has(ENTRY_KEYS, e.kind)) return [`${where} is damaged.`];
    const errs = [];
    for (const k of Object.keys(e)) if (!ENTRY_KEYS[e.kind].includes(k)) errs.push(`${where}: unknown property ${k}.`);
    if (!Number.isSafeInteger(e.rev) || e.rev < 1) errs.push(`${where}: bad revision.`);
    if (typeof e.at !== "string" || Number.isNaN(Date.parse(e.at))) errs.push(`${where}: bad time.`);
    if (typeof e.digestAfter !== "string" || !HEX64.test(e.digestAfter)) errs.push(`${where}: missing or bad digest.`);
    if (typeof e.hash !== "string" || !HEX64.test(e.hash)) errs.push(`${where}: missing or bad record hash.`);
    const created = e.kind === "define" && e.rev === 1 && first && e.note === "World created";
    if (created ? e.digestBefore !== undefined : (typeof e.digestBefore !== "string" || !HEX64.test(e.digestBefore))) errs.push(`${where}: missing or bad earlier digest.`);
    if (e.kind === "define") { if (!okText(e.note, 200)) errs.push(`${where}: bad note.`); }
    else if (e.kind === "undo") {
      if (!Number.isSafeInteger(e.undoes) || e.undoes < 1 || e.undoes >= e.rev) errs.push(`${where}: undoes an impossible revision.`);
      if (typeof e.action !== "string" || e.action.length > LIMITS.action) errs.push(`${where}: bad action.`);
      if (!checkChanges(e.changes)) errs.push(`${where}: damaged changes.`);
      if (!checkFacts(e.factsRemoved)) errs.push(`${where}: damaged facts.`);
    } else {
      if (typeof e.proposalId !== "string" || !(e.kind === "turn" ? /^p-[0-9a-f]{24}$/ : /^e-[0-9a-f]{24}$/).test(e.proposalId)) errs.push(`${where}: bad proposal id.`);
      if (!okText(e.action, LIMITS.action) || (e.kind === "turn" && !e.action.trim())) errs.push(`${where}: bad action.`);
      if (typeof e.narration !== "string" || e.narration.length > LIMITS.action) errs.push(`${where}: bad narration.`);
      if (!checkChanges(e.changes)) errs.push(`${where}: damaged changes.`);
      if (!checkFacts(e.factsAdded)) errs.push(`${where}: damaged facts.`);
      if (!checkRolls(e.rolls)) errs.push(`${where}: damaged dice.`);
      if (e.kind === "turn" && (!Number.isSafeInteger(e.turn) || e.turn < 1)) errs.push(`${where}: bad turn number.`);
      if (e.kind === "edit" && e.rolls && e.rolls.length) errs.push(`${where}: an edit can't roll dice.`);
    }
    return errs;
  }
  /* Walking a long history costs a hash per entry, so results are remembered for the exact bytes they were checked on. */
  const HISTORY_SEEN = new Map();
  const historyKey = (w) => JSON.stringify([w.rev, w.turns, w.log, stateOf(w)]);
  function seen(k, r) {
    if (HISTORY_SEEN.size >= 64) HISTORY_SEEN.delete(HISTORY_SEEN.keys().next().value);
    HISTORY_SEEN.set(k, r);
    return r;
  }
  function historyChecked(w) {
    const k = historyKey(w);
    return HISTORY_SEEN.has(k) ? HISTORY_SEEN.get(k) : seen(k, verifyHistory(w));
  }
  /* commit and undo start from a world whose whole history was just verified and add one entry they built and checked
     themselves, so the result's history is known good without walking it again. */
  function vouch(w) { seen(historyKey(w), []); return w; }
  function verifyHistory(w) {
    const log = w.log, errors = [];
    let prev = null;
    for (let i = 0; i < log.length; i++) {
      const e = log[i], errs = entryErrors(e, i, i === 0);
      if (errs.length) return errs.slice(0, 3);
      if (prev && e.rev !== prev.rev + 1) return [`The log skips from revision ${prev.rev} to ${e.rev}.`];
      if (prev && e.digestBefore !== prev.digestAfter) return [`Log entry ${i + 1} doesn't follow on from the one before it.`];
      if (i === 0 && e.rev !== 1 && log.length < LIMITS.log) return ["The start of the log is missing."];
      /* the first kept entry of a trimmed log can't be re-hashed (its predecessor is gone); every other one can */
      if ((prev || e.rev === 1) && e.hash !== entryHash(e, prev ? prev.hash : "")) return [`Log entry ${i + 1} has been changed or damaged since it was written.`];
      prev = e;
    }
    if (prev.rev !== w.rev) return ["The log does not end at the current revision."];
    if (prev.digestAfter !== digest(w)) return ["The saved state doesn't match its last digest."];
    /* turn numbers count up one by one and end at the world's turn count */
    const turns = log.filter((e) => e.kind === "turn");
    for (let i = 1; i < turns.length; i++) if (turns[i].turn !== turns[i - 1].turn + 1) return ["The turn numbers in the log are out of order."];
    if (turns.length && turns[turns.length - 1].turn !== w.turns) return ["The turn count doesn't match the log."];
    if (!turns.length && log[0].rev === 1 && w.turns !== 0) return ["The turn count doesn't match the log."];
    /* every undo names one turn or edit, mirrors it exactly, and nothing is undone twice */
    const byRev = new Map(log.map((e) => [e.rev, e])), undone = new Set();
    for (const e of log) {
      if (e.kind !== "undo") continue;
      if (undone.has(e.undoes)) return [`Revision ${e.undoes} is undone twice.`];
      undone.add(e.undoes);
      const t = byRev.get(e.undoes);
      if (!t) { if (e.undoes >= log[0].rev) return [`Revision ${e.rev} undoes something that isn't in the log.`]; continue; }
      if (t.kind !== "turn" && t.kind !== "edit") return [`Revision ${e.rev} undoes something that can't be undone.`];
      const mirror = t.changes.length === e.changes.length && t.changes.every((c, j) => e.changes[j].field === c.field && e.changes[j].from === c.to && e.changes[j].to === c.from);
      if (!mirror || canonical(t.factsAdded) !== canonical(e.factsRemoved) || e.digestAfter !== t.digestBefore) return [`Revision ${e.rev} doesn't match the change it undoes.`];
    }
    /* walk back from the saved state, reversing each entry from its own record */
    let st = { schemaVersion: w.schemaVersion, fields: w.fields, values: { ...w.values }, facts: w.facts.slice(), characters: w.characters };
    for (let i = log.length - 1; i >= 0; i--) {
      const e = log[i];
      if (e.kind === "define") break;
      const values = { ...st.values };
      for (const c of e.changes) {
        const f = st.fields.find((x) => x.id === c.field);
        if (!f || values[c.field] !== c.to) return [`Revision ${e.rev} records a change the state doesn't show.`];
        const back = parseValue(f, c.from);
        if (back.error || back.value !== c.from) return [`Revision ${e.rev} records an earlier value that doesn't fit ${f.label}.`];
        values[c.field] = c.from;
      }
      let facts;
      if (e.kind === "undo") facts = st.facts.concat(e.factsRemoved);
      else {
        const n = e.factsAdded.length, tail = st.facts.slice(st.facts.length - n);
        if (n && canonical(tail) !== canonical(e.factsAdded)) return [`Revision ${e.rev} records facts the state doesn't show.`];
        facts = st.facts.slice(0, st.facts.length - n);
      }
      st = { ...st, values, facts };
      if (digest(st) !== e.digestBefore) return [`Revision ${e.rev} can't be traced back: its record doesn't rebuild the earlier state.`];
    }
    return errors;
  }

  /* ---------- creating a world (MYTHOS-01) ---------- */
  function createWorld(opts = {}) {
    const at = opts.now || nowIso();
    const errors = [];
    const name = String(opts.name || "").trim();
    if (!name) errors.push("Give the world a name.");
    const fields = [];
    for (const raw of opts.fields || []) {
      const r = makeField(raw, fields);
      if (r.errors) errors.push(...r.errors); else fields.push(r.field);
    }
    const characters = [];
    for (const raw of opts.characters || []) {
      const nm = String(raw.name || "").trim();
      if (!nm) continue;
      const facts = (Array.isArray(raw.facts) ? raw.facts : String(raw.facts || "").split("\n")).map((x) => String(x).trim()).filter(Boolean);
      characters.push({ id: raw.id || newId("c"), name: nm, facts });
    }
    const values = {};
    for (const f of fields) values[f.id] = f.default;
    const w = {
      id: opts.id || newId("w"), schemaVersion: SCHEMA, rev: 1, createdAt: at, updatedAt: at, visibility: "private-local",
      name, premise: String(opts.premise || "").trim(), seed: Number.isSafeInteger(opts.seed) ? opts.seed >>> 0 : mix(at, Math.random()),
      fields, values, facts: [], characters, turns: 0, log: [],
    };
    if (errors.length) return { ok: false, errors };
    w.log.push(sealed({ rev: 1, kind: "define", at, note: "World created", digestAfter: digest(w) }, []));
    const v = validateWorld(w);
    return v.ok ? { ok: true, world: w } : { ok: false, errors: v.errors };
  }

  /* ---------- reading an action (MYTHOS-02) ---------- */
  const NUM = "([-+−–]?\\d+(?:\\.\\d+)?)";
  function findField(world, text) {
    const t = text.toLowerCase();
    let best = null;
    for (const f of world.fields) for (const name of [f.label, f.id]) {
      const n = name.toLowerCase();
      if ((t === n || t.startsWith(n + " ") || t.startsWith(n + ":") || t.startsWith(n + "=") || t.startsWith(n + "+") || t.startsWith(n + "-") || t.startsWith(n + "−") || t.startsWith(n + "→"))
        && (!best || n.length > best.len)) best = { field: f, len: n.length };
    }
    return best;
  }
  function fieldByName(world, name) {
    const n = name.trim().toLowerCase();
    return world.fields.find((f) => f.label.toLowerCase() === n || f.id === n) || null;
  }
  function placeField(world) {
    const named = world.fields.filter((f) => (f.type === "string" || f.type === "enum") && /\b(place|location|where|region|room|scene)\b/i.test(f.label + " " + f.id.replace(/_/g, " ")));
    return named.length === 1 ? named[0] : null;
  }
  /** One effect clause -> {op} | {error} | null (not an effect, so it is narration). */
  function readEffect(world, clause) {
    let m;
    if ((m = /^(?:set)\s+(.+?)\s+(?:to|=)\s+(.+)$/i.exec(clause))) {
      const f = fieldByName(world, m[1]);
      return f ? { op: { kind: "set", field: f, raw: m[2] } } : { error: `There's no field called "${m[1]}".` };
    }
    if ((m = /^toggle\s+(.+)$/i.exec(clause))) {
      const f = fieldByName(world, m[1]);
      if (!f) return { error: `There's no field called "${m[1]}".` };
      return f.type === "boolean" ? { op: { kind: "toggle", field: f } } : { error: `${f.label} isn't a yes or no field.` };
    }
    if ((m = new RegExp("^(gain|add|get|find|earn|lose|spend|use|take|drop|pay)\\s+" + NUM + "\\s+(.+)$", "i").exec(clause))) {
      const f = fieldByName(world, m[3]);
      if (!f) return { error: `There's no field called "${m[3]}".` };
      const sign = /^(lose|spend|use|take|drop|pay)$/i.test(m[1]) ? -1 : 1;
      return { op: { kind: "delta", field: f, by: sign * Number(m[2].replace(/[−–]/, "-")) } };
    }
    if ((m = /^(?:go|travel|move|walk|sail|ride|fly|head|return)\s+(?:back\s+)?(?:to|into|toward|towards)\s+(.+)$/i.exec(clause))) {
      const f = placeField(world);
      return f ? { op: { kind: "set", field: f, raw: m[1] } } : null;
    }
    const hit = findField(world, clause);
    if (!hit) {
      const looks = /^([^\s=:+\-−→]{1,40}(?:\s[^\s=:+\-−→]{1,40}){0,3})\s*(?:[-+−–]\s*\d+(?:\.\d+)?|=\s*\S|→\s*\S|->\s*\S)\s*$/.exec(clause) || /^(.{1,40}?)\s*(?:=|→|->)\s*\S/.exec(clause);
      return looks ? { error: `There's no field called "${looks[1].trim()}". Add it in World first.` } : null;
    }
    const rest = clause.slice(hit.len).trim();
    if ((m = new RegExp("^([-+−–])\\s*(\\d+(?:\\.\\d+)?)$").exec(rest))) {
      return { op: { kind: "delta", field: hit.field, by: (m[1] === "+" ? 1 : -1) * Number(m[2]) } };
    }
    if ((m = /^(?:=|:|→|->|becomes|is now)\s*(.+)$/i.exec(rest))) return { op: { kind: "set", field: hit.field, raw: m[1] } };
    if (!rest) return { error: `Say what happens to ${hit.field.label}: "${hit.field.label} +1", "${hit.field.label} = …".` };
    return null; /* "Gold glints in the dark" is narration that happens to start with a field name */
  }
  function apply(op, values) {
    const f = op.field, cur = values[f.id];
    if (op.kind === "toggle") return { value: !cur };
    if (op.kind === "delta") {
      if (f.type !== "int" && f.type !== "number") return { error: `${f.label} isn't a number, so it can't go up or down.` };
      if (f.type === "int" && !Number.isInteger(op.by)) return { error: `${f.label} moves in whole numbers.` };
      const next = f.type === "number" ? Math.round((cur + op.by) * 1e9) / 1e9 : cur + op.by;
      return bounded(f, next);
    }
    return parseValue(f, op.raw);
  }

  /** step(world, action, seed) -> a proposal. Pure: the same world, action and seed always give the same proposal. */
  function step(world, action, seed) {
    const base = { kind: "turn", worldId: world && world.id, baseRev: world && world.rev, action: typeof action === "string" ? action.trim() : "", narration: "", changes: [], factsAdded: [], rolls: [], errors: [] };
    const v = validateWorld(world);
    if (!v.ok) return { ...base, ok: false, errors: ["This world can't be played until it's repaired: " + v.errors[0]] };
    const text = base.action;
    if (!text) return { ...base, ok: false, errors: ["Write what happens next."] };
    if (!okText(text, LIMITS.action)) return { ...base, ok: false, errors: [`An action is limited to ${LIMITS.action} plain characters.`] };
    const s = Number.isSafeInteger(seed) ? seed >>> 0 : world.seed;
    const values = clone(world.values), touched = new Map(), narration = [], errors = [], rolls = [], facts = [];
    const touch = (f) => { if (!touched.has(f.id)) touched.set(f.id, world.values[f.id]); };
    const runEffects = (list, where) => {
      for (const c of list) {
        const e = readEffect(world, c);
        if (!e) { errors.push(`"${c}" isn't a change I can read${where ? " " + where : ""}.`); continue; }
        if (e.error) { errors.push(e.error); continue; }
        const r = apply(e.op, values);
        if (r.error) errors.push(r.error); else { touch(e.op.field); values[e.op.field.id] = r.value; }
      }
    };
    const clauses = text.split(/\s*(?:;|\n)\s*/).map((c) => c.trim().replace(/[.!]$/, "").trim()).filter(Boolean);
    for (const clause of clauses) {
      let m;
      if ((m = /^fact\s*[:\-–—]\s*(.+)$/i.exec(clause))) {
        const fact = m[1].trim();
        if (!okText(fact, LIMITS.fact)) errors.push(`A fact is limited to ${LIMITS.fact} plain characters.`);
        else if (world.facts.length + facts.length >= LIMITS.facts) errors.push(`This world already holds ${LIMITS.facts} facts.`);
        else facts.push(fact);
        continue;
      }
      if ((m = /^roll\s+(\d{0,2})d(\d{1,4})\s*(?:([+\-−])\s*(\d{1,4}))?(?:\s+(?:vs\.?|against|dc)\s*(\d{1,5}))?(?:\s+then\s+(.+?))?(?:\s+else\s+(.+))?$/i.exec(clause))) {
        const count = m[1] ? Number(m[1]) : 1, sides = Number(m[2]), mod = m[4] ? (m[3] === "+" ? 1 : -1) * Number(m[4]) : 0;
        if (count < 1 || count > LIMITS.dice || sides < 2 || sides > LIMITS.sides || Math.abs(mod) > LIMITS.mod) { errors.push("Dice go from 1d2 to 20d1000, with a bonus up to 1000."); continue; }
        if (rolls.length >= LIMITS.rolls) { errors.push(`Up to ${LIMITS.rolls} rolls in one turn.`); continue; }
        if ((m[6] || m[7]) && !m[5]) { errors.push("A roll with then or else needs a target: roll d20 vs 12 then …"); continue; }
        const next = rng(mix(s, world.id, world.rev, rolls.length));
        const dice = Array.from({ length: count }, () => 1 + Math.floor(next() * sides));
        const total = dice.reduce((a, b) => a + b, 0) + mod;
        const roll = { expr: `${count}d${sides}${mod ? (mod > 0 ? "+" : "−") + Math.abs(mod) : ""}`, dice, mod, total };
        if (m[5]) { roll.vs = Number(m[5]); roll.outcome = total >= roll.vs ? "success" : "failure"; }
        rolls.push(roll);
        const branch = roll.outcome === "success" ? m[6] : roll.outcome === "failure" ? m[7] : null;
        if (branch) runEffects(branch.split(/\s*,\s*|\s+and\s+/i).map((x) => x.trim()).filter(Boolean), `after the roll`);
        continue;
      }
      const e = readEffect(world, clause);
      if (e && e.error) { errors.push(e.error); continue; }
      if (e) {
        const r = apply(e.op, values);
        if (r.error) errors.push(r.error); else { touch(e.op.field); values[e.op.field.id] = r.value; }
        continue;
      }
      narration.push(clause);
    }
    const changes = [];
    for (const [id, from] of touched) {
      const f = world.fields.find((x) => x.id === id);
      if (values[id] !== from) changes.push({ field: id, label: f.label, from, to: values[id] });
    }
    const p = { ...base, narration: narration.join(". "), changes, factsAdded: facts, rolls, errors };
    p.digestBefore = digest(world);
    p.digestAfter = digest({ ...world, values, facts: world.facts.concat(facts) });
    p.id = "p-" + sha256(canonical([world.id, world.rev, text, s])).slice(0, 24);
    p.ok = errors.length === 0;
    return p;
  }

  /** An author's direct edit of one value from the field list, as a proposal (undoable like a turn). */
  function proposeEdit(world, fieldId, raw) {
    const f = world && Array.isArray(world.fields) ? world.fields.find((x) => x.id === fieldId) : null;
    const base = { kind: "edit", worldId: world && world.id, baseRev: world && world.rev, action: "", narration: "", changes: [], factsAdded: [], rolls: [], errors: [] };
    if (!f) return { ...base, ok: false, errors: ["That field isn't in this world."] };
    const r = parseValue(f, raw);
    if (r.error) return { ...base, action: `${f.label} = ${raw}`, ok: false, errors: [r.error] };
    const values = { ...world.values, [f.id]: r.value };
    const p = { ...base, action: `${f.label} = ${typeof r.value === "boolean" ? (r.value ? "yes" : "no") : r.value}`, changes: r.value === world.values[f.id] ? [] : [{ field: f.id, label: f.label, from: world.values[f.id], to: r.value }] };
    if (!p.changes.length) return { ...p, ok: false, errors: [`${f.label} is already ${world.values[f.id]}.`] };
    p.digestBefore = digest(world);
    p.digestAfter = digest({ ...world, values });
    p.id = "e-" + sha256(canonical([world.id, world.rev, f.id, r.value])).slice(0, 24);
    p.ok = true;
    return p;
  }

  /* Each log entry carries a hash over its own whole record and the previous entry's hash, so the words, dice and
     changes of every past turn are bound together: a damaged or altered entry anywhere breaks the chain. */
  function entryHash(e, prevHash) {
    const body = {};
    for (const k of Object.keys(e)) if (k !== "hash") body[k] = e[k];
    return sha256((prevHash || "") + "|" + canonical(body));
  }
  function sealed(entry, log) { return { ...entry, hash: entryHash(entry, log.length ? log[log.length - 1].hash : "") }; }
  function bump(world, entry, at) {
    entry = sealed(entry, world.log);
    const log = world.log.concat([entry]);
    return { ...world, rev: entry.rev, updatedAt: at, log: log.length > LIMITS.log ? log.slice(log.length - LIMITS.log) : log };
  }

  /** commit(world, expectedRev, proposal, opts) -> { ok, world } | { ok:false, error }. Never mutates its inputs. */
  function commit(world, expectedRev, proposal, opts = {}) {
    const v = validateWorld(world);
    if (!v.ok) return { ok: false, error: "This world can't take changes until it's repaired." };
    if (!plain(proposal) || !["turn", "edit"].includes(proposal.kind)) return { ok: false, error: "Not a proposal." };
    if (world.log.some((e) => e.proposalId && e.proposalId === proposal.id)) return { ok: false, code: "duplicate", error: "That turn is already on the table." };
    if (proposal.worldId !== world.id) return { ok: false, code: "world", error: "That change belongs to another world." };
    if (expectedRev !== world.rev || proposal.baseRev !== world.rev) return { ok: false, code: "stale", error: `The world moved on (now revision ${world.rev}). Preview the action again.` };
    if (!proposal.ok) return { ok: false, code: "invalid", error: proposal.errors[0] || "That change isn't valid." };
    /* recompute from the world itself: a stored or edited proposal can't smuggle in values */
    const again = proposal.kind === "turn" ? step(world, proposal.action, opts.seed) : proposeEdit(world, proposal.changes[0] && proposal.changes[0].field, proposal.changes[0] && proposal.changes[0].to);
    if (!again.ok || again.id !== proposal.id || again.digestAfter !== proposal.digestAfter) return { ok: false, code: "mismatch", error: "That preview no longer matches the world. Preview it again." };
    const values = { ...world.values };
    for (const c of again.changes) values[c.field] = c.to;
    const at = opts.now || nowIso();
    let next = { ...world, values, facts: world.facts.concat(again.factsAdded), turns: world.turns + (again.kind === "turn" ? 1 : 0) };
    const entry = { rev: world.rev + 1, kind: again.kind, at, proposalId: again.id, action: again.action, narration: again.narration,
      changes: again.changes, factsAdded: again.factsAdded, rolls: again.rolls, digestBefore: again.digestBefore, digestAfter: again.digestAfter };
    if (again.kind === "turn") entry.turn = next.turns;
    next = bump(next, entry, at);
    if (digest(next) !== entry.digestAfter) return { ok: false, code: "digest", error: "The result didn't check out, so nothing changed." };
    return { ok: true, world: vouch(next), entry: next.log[next.log.length - 1] };
  }

  /** What undo would reverse now, or why it can't. Undo walks back turns and edits; it stops at a change to the fields. */
  function undoTarget(world) {
    const undone = new Set(world.log.filter((e) => e.kind === "undo").map((e) => e.undoes));
    for (let i = world.log.length - 1; i >= 0; i--) {
      const e = world.log[i];
      if (e.kind === "undo" || undone.has(e.rev)) continue;
      if (e.kind === "define") return { error: e.note === "World created" ? "Nothing to undo yet." : "The world's fields changed after that, so undo stops here." };
      return { entry: e };
    }
    return { error: "Nothing to undo in the kept log." };
  }
  /** undo(world, expectedRev) appends a new revision that restores the values and facts from before the latest turn or edit. */
  function undo(world, expectedRev, opts = {}) {
    const v = validateWorld(world);
    if (!v.ok) return { ok: false, error: "This world can't take changes until it's repaired." };
    if (expectedRev !== world.rev) return { ok: false, code: "stale", error: `The world moved on (now revision ${world.rev}). Reload before undoing.` };
    const t = undoTarget(world);
    if (t.error) return { ok: false, code: "none", error: t.error };
    const e = t.entry, values = { ...world.values };
    for (const c of e.changes) values[c.field] = c.from;
    const facts = world.facts.slice(0, world.facts.length - e.factsAdded.length);
    const at = opts.now || nowIso();
    let next = { ...world, values, facts };
    const after = digest(next);
    if (after !== e.digestBefore) return { ok: false, code: "digest", error: "The earlier state couldn't be rebuilt exactly, so nothing changed." };
    const entry = { rev: world.rev + 1, kind: "undo", at, undoes: e.rev, action: e.action, changes: e.changes.map((c) => ({ field: c.field, label: c.label, from: c.to, to: c.from })),
      factsRemoved: e.factsAdded.slice(), digestBefore: digest(world), digestAfter: after };
    next = bump(next, entry, at);
    return { ok: true, world: vouch(next), entry: next.log[next.log.length - 1] };
  }

  /** Author changes to the world's definition (MYTHOS-01): fields, characters, name. Each is a new revision; values stay valid. */
  function define(world, expectedRev, change, opts = {}) {
    const v = validateWorld(world);
    if (!v.ok) return { ok: false, error: "This world can't take changes until it's repaired." };
    if (expectedRev !== world.rev) return { ok: false, code: "stale", error: `The world moved on (now revision ${world.rev}). Reload first.` };
    const next = clone(world);
    let note;
    switch (change && change.op) {
      case "addField": {
        if (next.fields.length >= LIMITS.fields) return { ok: false, error: `A world has up to ${LIMITS.fields} fields.` };
        const r = makeField(change.field || {}, next.fields);
        if (r.errors) return { ok: false, code: "invalid", error: r.errors[0], errors: r.errors };
        next.fields.push(r.field); next.values[r.field.id] = r.field.default; note = `Added the field ${r.field.label}`;
        break;
      }
      case "updateField": {
        const i = next.fields.findIndex((f) => f.id === change.id);
        if (i < 0) return { ok: false, error: "That field isn't in this world." };
        const old = next.fields[i];
        const input = { ...old, ...change.patch, id: old.id, type: old.type };
        if (old.type === "enum" && change.patch && change.patch.options !== undefined) input.options = change.patch.options;
        const r = makeField(input, next.fields.filter((_, j) => j !== i));
        if (r.errors) return { ok: false, code: "invalid", error: r.errors[0], errors: r.errors };
        const cur = parseValue(r.field, next.values[old.id]);
        if (cur.error) return { ok: false, code: "invalid", error: `The current value doesn't fit the new rule: ${cur.error}` };
        next.fields[i] = r.field; note = `Changed the field ${r.field.label}`;
        break;
      }
      case "removeField": {
        const i = next.fields.findIndex((f) => f.id === change.id);
        if (i < 0) return { ok: false, error: "That field isn't in this world." };
        note = `Removed the field ${next.fields[i].label}`;
        delete next.values[change.id]; next.fields.splice(i, 1);
        break;
      }
      case "addCharacter": case "updateCharacter": {
        const facts = (Array.isArray(change.facts) ? change.facts : String(change.facts || "").split("\n")).map((x) => String(x).trim()).filter(Boolean);
        const c = { id: change.op === "addCharacter" ? (change.id || newId("c")) : change.id, name: String(change.name || "").trim(), facts };
        const errs = checkCharacter(c);
        if (errs.length) return { ok: false, code: "invalid", error: errs[0] };
        if (change.op === "addCharacter") {
          if (next.characters.length >= LIMITS.characters) return { ok: false, error: `Up to ${LIMITS.characters} characters.` };
          next.characters.push(c); note = `Added ${c.name}`;
        } else {
          const i = next.characters.findIndex((x) => x.id === c.id);
          if (i < 0) return { ok: false, error: "That character isn't in this world." };
          next.characters[i] = c; note = `Changed ${c.name}`;
        }
        break;
      }
      case "removeCharacter": {
        const i = next.characters.findIndex((x) => x.id === change.id);
        if (i < 0) return { ok: false, error: "That character isn't in this world." };
        note = `Removed ${next.characters[i].name}`; next.characters.splice(i, 1);
        break;
      }
      case "rename": {
        const name = String(change.name || "").trim(), premise = String(change.premise == null ? world.premise : change.premise).trim();
        if (!okText(name, LIMITS.name) || !name) return { ok: false, code: "invalid", error: `The world needs a name of up to ${LIMITS.name} characters.` };
        if (!okText(premise, LIMITS.premise)) return { ok: false, code: "invalid", error: `The premise is limited to ${LIMITS.premise} characters.` };
        next.name = name; next.premise = premise; note = "Renamed the world";
        break;
      }
      default: return { ok: false, error: "Unknown change." };
    }
    const at = opts.now || nowIso();
    const entry = { rev: world.rev + 1, kind: "define", at, note, digestBefore: digest(world), digestAfter: digest(next) };
    const out = bump(next, entry, at);
    const chk = validateWorld(out);
    return chk.ok ? { ok: true, world: out, entry: out.log[out.log.length - 1] } : { ok: false, code: "invalid", error: chk.errors[0] };
  }

  /** replay(checkpoint, entries) -> { ok, world, digests }: re-runs logged turns, edits and undos from a checkpoint
      (for example the freshly created world) and checks every digest, proving the table is deterministic. */
  function replay(checkpoint, entries, opts = {}) {
    let w = checkpoint;
    const digests = [];
    for (const e of entries || []) {
      if (e.rev <= w.rev) continue;
      let r;
      if (e.kind === "turn") { const p = step(w, e.action, opts.seed); r = commit(w, w.rev, p, { now: e.at, seed: opts.seed }); }
      else if (e.kind === "edit") { const c = e.changes[0] || {}; r = commit(w, w.rev, proposeEdit(w, c.field, c.to), { now: e.at }); }
      else if (e.kind === "undo") r = undo(w, w.rev, { now: e.at });
      else return { ok: false, world: w, digests, error: `Revision ${e.rev} changed the fields, so replay stops there.` };
      if (!r.ok) return { ok: false, world: w, digests, error: `Revision ${e.rev}: ${r.error}` };
      if (r.entry.digestAfter !== e.digestAfter) return { ok: false, world: w, digests, error: `Revision ${e.rev} replayed to a different state.` };
      if (e.hash !== undefined && r.entry.hash !== e.hash) return { ok: false, world: w, digests, error: `Revision ${e.rev} replayed to a different record.` };
      w = r.world; digests.push(r.entry.digestAfter);
    }
    return { ok: true, world: w, digests };
  }

  /* ---------- the verified owner write (localStorage or any Storage-like object) ----------
     Rules, all fail-closed:
     - Nothing is written while the stored document is unreadable, from another version, or holds two worlds with the
       same id ("conflict"), or when the stored copy of the target world is itself damaged ("damaged").
     - A save must descend from the stored copy: same revision ("stale" otherwise) and the new log's next entry must
       start from the stored copy's exact digest ("lineage"), so a same-revision but different copy is never replaced.
     - The bytes are re-read just before writing; if they moved, nothing is written ("stale").
     - After writing, the bytes are read back. There is no blind rollback: if the old bytes are still there the save
       simply didn't take ("write"); if anything else is there another writer got in between, so nothing more is
       written and the result is reported as uncertain ("uncertain") rather than guessed.
     - exclusive(fn) runs fn under the Web Locks API (navigator.locks) when the browser has it, which serializes every
       Mythos writer across tabs of this origin. Without locks the checks above still hold, but two tabs writing in the
       same instant can only be detected afterwards, not prevented; exclusive() reports { locked:false } then.
     - Browsers cache localStorage per tab and pass other tabs' writes along a moment later, so a lock alone can't
       prove the bytes this tab reads are current. saveSerial/removeSerial (the only path the table uses) therefore
       claim the whole document in a ledger (an IndexedDB compare-and-set, whose transactions the browser serializes
       across tabs) before writing. All worlds share one stored value, so the claim is per document, not per world:
       two tabs saving different worlds take turns, and the second writes on top of the first's bytes or not at all.
     - Fail closed: with no ledger (no IndexedDB, or it errors) nothing is written ("unguarded"); a tab that reads an
       older document than the last ledgered write waits briefly for its copy to catch up, then refuses ("stale");
       a claim held by a tab mid-save is waited on, then refused ("contended"); a claim that never reached storage
       lapses after CLAIM_TTL; a tab that stalls after claiming writes nothing ("slow"); a document changed outside
       the ledger (a restored backup) is refused until a fresh page load adopts it ("diverged", adopt()).
     - save()/remove() without the ledger stay for single-writer use (tests, imports into an empty store). */
  const CLAIM_TTL = 15000, SETTLE = 10000, WAIT = 2500;
  /** The save ledger on IndexedDB. It guards the one stored document, not single worlds: every world lives in the same
      localStorage value, so two tabs saving different worlds still write the same bytes. One record per document:
      { id, seq, tag, pending, at, prevSeq, prevTag, prevAt }. tag is the random mark of the last write; a tab may only
      write when the document it reads carries that mark, so a tab whose cached copy is behind can never write over it. */
  function idbLedger(idb, name = "prometheus-mythos-ledger") {
    if (!idb || typeof idb.open !== "function") return null;
    let dbp = null;
    function db() {
      if (!dbp) {
        dbp = new Promise((res, rej) => {
          const r = idb.open(name, 2);
          r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames || !d.objectStoreNames.contains || !d.objectStoreNames.contains("claims")) d.createObjectStore("claims", { keyPath: "id" }); };
          r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error("blocked"));
        });
        dbp.catch(() => { dbp = null; });
      }
      return dbp;
    }
    function rw(id, decide) {
      return db().then((d) => new Promise((res, rej) => {
        const t = d.transaction("claims", "readwrite"), os = t.objectStore("claims");
        let out;
        const g = os.get(id);
        g.onsuccess = () => { const r = decide(g.result || null); out = r.out; if (r.put) os.put(r.put); };
        t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error("aborted"));
      }));
    }
    const mark = (x) => (x && typeof x.tag === "string" ? x.tag : null);
    return {
      /** claim(id, seen, next, now): seen = { seq, tag } of the document this tab read; next = { seq, tag } it will write. */
      claim: (id, seen, next, now) => rw(id, (rec) => {
        const take = { out: { ok: true }, put: { id, seq: next.seq, tag: next.tag, pending: true, at: now, prevSeq: seen.seq, prevTag: mark(seen), prevAt: rec ? rec.at : 0 } };
        if (!rec) return take;
        if (mark(seen) === mark(rec)) return take;                    // this tab sees the last write (landed, committed or not)
        if (rec.pending) {
          if (now - rec.at < CLAIM_TTL) return { out: { ok: false, why: "busy", at: rec.at } };
          if (seen.seq === rec.prevSeq && mark(seen) === rec.prevTag) return take;   // that write never reached storage: lapsed
        }
        return { out: { ok: false, why: "behind", at: rec.pending ? rec.prevAt : rec.at } };
      }),
      /** commit(id, tag, now): the write with this mark is in storage. */
      commit: (id, tag, now) => rw(id, (rec) => (rec && rec.pending && rec.tag === tag)
        ? { out: true, put: { id, seq: rec.seq, tag, pending: false, at: now } } : { out: false }),
      /** release(id, tag): the write with this mark never reached storage; hand the document back at once. */
      release: (id, tag) => rw(id, (rec) => (rec && rec.pending && rec.tag === tag)
        ? { out: true, put: { id, seq: rec.prevSeq, tag: rec.prevTag, pending: false, at: rec.prevAt } } : { out: false }),
      /** adopt(id, seen, now): take the stored document as current after it was changed outside the ledger (a restored
          backup, an older Mythos). Refused while another tab is mid-save or wrote within SETTLE, when a lagging cache is
          the likelier reason for the difference. */
      adopt: (id, seen, now) => rw(id, (rec) => {
        if (rec && mark(rec) === mark(seen)) return { out: { ok: true, same: true } };
        if (rec && rec.pending && now - rec.at < CLAIM_TTL) return { out: { ok: false, why: "busy" } };
        if (rec && !rec.pending && now - rec.at < SETTLE) return { out: { ok: false, why: "settling" } };
        return { out: { ok: true }, put: { id, seq: seen.seq, tag: mark(seen), pending: false, at: now } };
      }),
      peek: (id) => rw(id, (rec) => ({ out: rec })),
    };
  }
  function createStore(storage, keys = {}) {
    const key = keys.key || KEY, activeKey = keys.activeKey || ACTIVE_KEY;
    let lastError = null;
    const clock = typeof keys.now === "function" ? keys.now : () => Date.now();
    let ledgerCache;
    function ledger() {
      if (keys.ledger !== undefined) return keys.ledger;
      if (ledgerCache === undefined) { try { ledgerCache = idbLedger(typeof indexedDB !== "undefined" ? indexedDB : null); } catch (_) { ledgerCache = null; } }
      return ledgerCache;
    }
    /* Run one write under the lock and the document claim, or refuse. Every refusal is decided before a byte is written,
       except "uncertain", which says the write may or may not have landed and leaves the claim to settle it. */
    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    function serial(write) {
      const lg = ledger();
      const refuse = (code, error, extra = {}) => { lastError = error; return { ok: false, code, error, ...extra }; };
      if (!lg) return Promise.resolve(refuse("unguarded", "This browser can't stop two tabs from saving over each other here, so nothing was written. Export the world to keep this turn.", { locked: !!lockManager(), ledgered: false }));
      return exclusive(async ({ locked }) => {
        const extra = { locked, ledgered: true }, start = clock(), wait = Number.isFinite(keys.wait) ? keys.wait : WAIT;
        for (;;) {
          const r = readDoc();
          if (!r.ok) return refuse(r.code, r.error, extra);
          const seen = { seq: r.doc.seq || 0, tag: typeof r.doc.tag === "string" ? r.doc.tag : null };
          const next = { seq: seen.seq + 1, tag: newId("save") };
          const now = clock();
          let c;
          try { c = await lg.claim(key, seen, next, now); }
          catch (_) { return refuse("unguarded", "This browser wouldn't let this tab check for other tabs saving, so nothing was written. Reload and try again.", { ...extra, ledgered: false }); }
          if (c && c.ok) {
            if (clock() - now > CLAIM_TTL / 3) {                      // this tab stalled after claiming; its claim may lapse
              try { await lg.release(key, next.tag); } catch (_) { /* it lapses after CLAIM_TTL */ }
              return refuse("slow", "This tab was paused while saving, so nothing was written. Try again.", extra);
            }
            const res = write({ seen, next });
            if (res.ok) { try { await lg.commit(key, next.tag, clock()); } catch (_) { /* the next claim sees the mark */ } }
            else if (res.code !== "uncertain") { try { await lg.release(key, next.tag); } catch (_) { /* it lapses */ } }
            return { ...res, ...extra };
          }
          const why = c && c.why;
          if (clock() - start < wait) { await sleep(why === "busy" ? 60 : 120); continue; }
          if (why === "behind" && clock() - (c.at || 0) >= SETTLE)
            return refuse("diverged", "The saved worlds were changed outside this table (a restored backup or an older copy of Mythos), so nothing was written. Reload the page to pick them up.", extra);
          if (why === "behind") return refuse("stale", "Another tab saved just now, so nothing was written. Reload it before playing on.", extra);
          return refuse("contended", "Another tab is saving at this moment, so nothing was written. Try again in a moment.", extra);
        }
      });
    }
    function saveSerial(world, expectedRev) { return serial((g) => save(world, expectedRev, g)); }
    function removeSerial(id, expectedRev, expectedDigest) { return serial((g) => remove(id, expectedRev, expectedDigest, g)); }
    /** adopt(): after a page load, take the stored document as current if it was changed outside the ledger. */
    async function adopt() {
      const lg = ledger(), r = readDoc();
      if (!lg || !r.ok) return { ok: false };
      try { return await lg.adopt(key, { seq: r.doc.seq || 0, tag: typeof r.doc.tag === "string" ? r.doc.tag : null }, clock()); } catch (_) { return { ok: false }; }
    }
    function lockManager() {
      if (keys.locks !== undefined) return keys.locks;
      try { return typeof navigator !== "undefined" && navigator.locks && typeof navigator.locks.request === "function" ? navigator.locks : null; } catch (_) { return null; }
    }
    /** exclusive(fn) -> Promise of fn's result. fn receives { locked } so callers can say whether a race was prevented. */
    function exclusive(fn) {
      const lm = lockManager();
      if (lm) return lm.request(key + "#write", { mode: "exclusive" }, () => fn({ locked: true }));
      return Promise.resolve().then(() => fn({ locked: false }));
    }
    function readRaw() { return storage.getItem(key); }
    function readDoc() {
      let raw;
      try { raw = readRaw(); } catch (e) { return { ok: false, code: "unreadable", error: "This browser wouldn't read the saved worlds." }; }
      if (raw == null) return { ok: true, raw: null, doc: { schemaVersion: SCHEMA, worlds: [] }, duplicates: [] };
      let doc;
      try { doc = JSON.parse(raw); } catch (_) { return { ok: false, code: "unreadable", raw, error: "The saved worlds are damaged, so nothing will be written over them. Export them first." }; }
      if (!plain(doc) || doc.schemaVersion !== SCHEMA || !Array.isArray(doc.worlds)) return { ok: false, code: "unreadable", raw, error: "The saved worlds are from another version, so nothing will be written over them." };
      if ((doc.seq !== undefined && !(Number.isSafeInteger(doc.seq) && doc.seq >= 0)) || (doc.tag !== undefined && !(typeof doc.tag === "string" && /^[\w-]{1,64}$/.test(doc.tag))))
        return { ok: false, code: "unreadable", raw, error: "The saved worlds' save record is damaged, so nothing will be written over them. Export them first." };
      const seen = new Set(), duplicates = new Set();
      for (const w of doc.worlds) if (plain(w) && typeof w.id === "string") { if (seen.has(w.id)) duplicates.add(w.id); seen.add(w.id); }
      return { ok: true, raw, doc, duplicates: [...duplicates] };
    }
    function list() {
      const r = readDoc();
      if (!r.ok) return { ok: false, error: r.error, worlds: [], damaged: [] };
      const worlds = [], damaged = [];
      for (const w of r.doc.worlds) {
        const id = plain(w) && typeof w.id === "string" ? w.id : null, name = plain(w) && typeof w.name === "string" ? w.name : null;
        if (id && r.duplicates.includes(id)) { damaged.push({ id, name, error: "Two saved worlds share this id, so neither can be played until one is exported and removed." }); continue; }
        const v = validateWorld(w);
        if (v.ok) worlds.push(w); else damaged.push({ id, name, error: v.errors[0] });
      }
      return { ok: true, worlds, damaged, duplicates: r.duplicates };
    }
    function load(id) {
      const l = list();
      if (!l.ok) return { ok: false, error: l.error };
      const w = l.worlds.find((x) => x.id === id);
      if (w) return { ok: true, world: w };
      const d = l.damaged.find((x) => x.id === id);
      return { ok: false, error: d ? "That world's save is damaged: " + d.error : "That world isn't saved on this device." };
    }
    /* Common guard for every mutation: returns { r, i, cur } or a refusal. */
    function guard(id, expectedRev, fail, g) {
      const r = readDoc();
      if (!r.ok) return { refused: fail(r.error, r.code) };
      if (g && ((r.doc.seq || 0) !== g.seen.seq || (typeof r.doc.tag === "string" ? r.doc.tag : null) !== g.seen.tag))
        return { refused: fail("Another tab saved just now, so nothing was written. Reload to see its change.", "stale") };
      if (r.duplicates.length) return { refused: fail("Two saved worlds share an id, so nothing will be written until one is exported and removed.", "conflict") };
      const i = r.doc.worlds.findIndex((w) => plain(w) && w.id === id);
      const cur = i >= 0 ? r.doc.worlds[i] : null;
      if (cur) {
        const v = validateWorld(cur);
        if (!v.ok) return { refused: fail("The saved copy of this world is damaged, so nothing will be written over it. Export it first. (" + v.errors[0] + ")", "damaged") };
        if (cur.rev !== expectedRev) return { refused: fail(`Another tab or window saved this world (revision ${cur.rev}). Reload it before playing on.`, "stale") };
      }
      return { r, i, cur };
    }
    /* Writes text over exactly r.raw, then reads it back. Never writes anything else. */
    function put(r, text, fail) {
      let before;
      try { before = readRaw(); } catch (_) { return fail("This browser wouldn't read the saved worlds.", "unreadable"); }
      if (before !== r.raw) return fail("Another tab saved just now, so nothing was written. Reload to see its change.", "stale");
      let threw = null;
      try { if (text == null) storage.removeItem(key); else storage.setItem(key, text); } catch (e) { threw = e; }
      let after;
      try { after = readRaw(); } catch (_) { return fail("This browser may not have kept the change, and it wouldn't read the saved worlds back. Reload before playing on.", "uncertain"); }
      if (after === text && !threw) return null;
      if (after === r.raw) {
        const full = threw && /quota|full|exceeded/i.test(String(threw.name + " " + threw.message));
        return fail(full ? "This browser's storage is full, so the change wasn't saved. The last save is kept." : "This browser didn't keep the change, so the last save is kept.", "write");
      }
      return fail("Another tab wrote at the same moment, so this change may not have been saved. Reload to see what was kept.", "uncertain");
    }
    /** save(world, expectedRev): expectedRev is the revision this world had when it was read (0 for a new world). */
    /* The next document: every write moves seq on by one and carries a fresh tag (see idbLedger). */
    const stamp = (r, g, worlds) => JSON.stringify({ schemaVersion: SCHEMA, seq: g ? g.next.seq : (r.doc.seq || 0) + 1, tag: g ? g.next.tag : newId("save"), worlds });
    function save(world, expectedRev, g) {
      lastError = null;
      const fail = (error, code) => { lastError = error; return { ok: false, error, code }; };
      const v = validateWorld(world);
      if (!v.ok) return fail("Not saved: " + v.errors[0], "invalid");
      const gd = guard(world.id, expectedRev, fail, g);
      if (gd.refused) return gd.refused;
      const { r, i, cur } = gd;
      if (!cur && expectedRev !== 0) return fail("This world isn't saved here any more (another tab may have removed it). Nothing was written.", "stale");
      if (world.rev <= expectedRev) return fail("Nothing new to save.", "noop");
      if (cur) {
        const next = world.log.find((e) => e.rev === expectedRev + 1);
        if (world.createdAt !== cur.createdAt || world.seed !== cur.seed || !next || next.digestBefore !== cur.log[cur.log.length - 1].digestAfter)
          return fail("The saved copy of this world isn't the one this change was made from, so nothing was written. Reload it before playing on.", "lineage");
      }
      if (!cur && r.doc.worlds.length >= LIMITS.worlds) return fail(`This device keeps up to ${LIMITS.worlds} worlds. Export and remove one first.`, "full");
      const worlds = r.doc.worlds.slice();
      if (!cur) worlds.push(world); else worlds[i] = world;
      const bad = put(r, stamp(r, g, worlds), fail);
      return bad || { ok: true, world };
    }
    /** remove(id, expectedRev, expectedDigest): only the exact copy that was shown is removed. */
    function remove(id, expectedRev, expectedDigest, g) {
      lastError = null;
      const fail = (error, code) => { lastError = error; return { ok: false, error, code }; };
      const gd = guard(id, expectedRev, fail, g);
      if (gd.refused) return gd.refused;
      if (!gd.cur) return fail("That world isn't saved here.", "missing");
      if (expectedDigest !== undefined && digest(gd.cur) !== expectedDigest) return fail("The saved copy of this world isn't the one shown here, so it wasn't removed. Reload first.", "lineage");
      const bad = put(gd.r, stamp(gd.r, g, gd.r.doc.worlds.filter((_, j) => j !== gd.i)), fail);
      return bad || { ok: true };
    }
    /* Stored as JSON so Mythos's own Export/Import (PK.store dump/load, which JSON-parses every prometheus.mythos.* key) round-trips it. */
    function active() { try { const raw = storage.getItem(activeKey); if (raw == null) return null; try { const v = JSON.parse(raw); return typeof v === "string" ? v : null; } catch (_) { return raw; } } catch (_) { return null; } }
    function setActive(id) { try { storage.setItem(activeKey, JSON.stringify(String(id))); return true; } catch (_) { return false; } }
    return { list, load, save, remove, saveSerial, removeSerial, adopt, active, setActive, readDoc, exclusive,
      get hasLocks() { return !!lockManager(); }, get hasLedger() { return !!ledger(); }, get lastError() { return lastError; }, key, activeKey };
  }

  /** load(raw) for an imported world document (one world). Returns a new world id so it never merges into another. */
  function importWorld(text, opts = {}) {
    let w;
    try { w = typeof text === "string" ? JSON.parse(text) : clone(text); } catch (_) { return { ok: false, error: "That file isn't a world." }; }
    if (plain(w) && w.format === "prometheus.mythos.world" && plain(w.world)) w = w.world;
    const v = validateWorld(w);
    if (!v.ok) return { ok: false, error: "That world doesn't check out: " + v.errors[0] };
    return { ok: true, world: { ...w, id: opts.id || newId("w") } };
  }
  function exportWorld(w) { return { format: "prometheus.mythos.world", exported: nowIso(), world: w }; }

  return { SCHEMA, KEY, ACTIVE_KEY, TYPES, LIMITS, validateWorld, createWorld, makeField, parseValue, step, proposeEdit, commit, undo, undoTarget, define,
    replay, digest, sha256, canonical, createStore, importWorld, exportWorld, placeField, verifyHistory, idbLedger, CLAIM_TTL, SETTLE };
});
