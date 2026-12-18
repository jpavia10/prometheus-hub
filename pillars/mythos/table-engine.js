/* Mythos · the world engine for the Living Table (V4.1 packages 31-MYTHOS-01 and 31-MYTHOS-02, extended for the flagship).
   Pure and offline: no DOM, no network, no model. The page loads it as window.MYTHOS_WORLD; Node tests require() it.

   A world is one versioned envelope:
     { id, schemaVersion: 1, rev, createdAt, updatedAt, visibility: "private-local", name, premise, seed,
       fields: [{ id, label, type, default, min?, max?, options? }], values: { fieldId: value },
       facts: [text], characters: [{ id, name, facts: [text], stats? }], turns, log: [entry],
       and, all optional (an R1 world has none of them and hashes exactly as before):
       places: [{ id, name, text?, links? }], charFields: [field] (typed stats every character has),
       relations: [{ id, a, b, label, value, min?, max? }], rules: [{ id, name, when, then, once?, text? }],
       events: [{ id, title, text?, chance, when?, then?, choices?: [{ label, check?, then?, else? }] }],
       quests: [{ id, title, goal, text? }], marks: { at?, pending?, spent?, done? },
       knowledge: [{ id, name, text?, learned?, tellable? }], standings: [{ id, who, label?, value, min?, max?, deeds? }] (R19, see there),
       promiseKinds: [{ id, name, kept?, broken?, text? }] (R24: what keeping and breaking a promise does here, see there),
       laws: [{ id, name, who?, forbids | expects, at?, witness?, broken?, honoured?, text? }] (R26 laws and customs, see there),
       marks.minds: { <person id>: [knowledge id] } (R30: what each person knows of their own, see there),
       knowledge[].tellable: true (R33: a person who knows it can tell the party, see R30 minds),
       presentation: [{ when, cue, params? }] and origin (a branch's source); these last two are not part of the state. }
   Every change is a proposal first (step / proposeEdit), then commit(world, expectedRev, proposal) checks the base
   revision and returns the next world. A turn's proposal includes the world's own reaction (its rules, quests and
   events), so the player sees all of it before confirming. Undo never erases history: it appends a new revision that
   puts back the previous validated state. The digest is SHA-256 over the canonical fictional state (no timestamps).
   createStore(storage) is the verified owner write for localStorage (see its notes below).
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
  /* Demonstration and proof worlds live under their own keys, so they never appear among (or overwrite) the player's worlds. */
  const SANDBOX = Object.freeze({ key: "prometheus.mythos.sandbox.worlds", activeKey: "prometheus.mythos.sandbox.activeWorld" });
  const TYPES = ["string", "int", "number", "boolean", "enum"];
  const LIMITS = { fields: 24, options: 24, characters: 12, facts: 200, charFacts: 24, fact: 280, text: 500, action: 1000,
    premise: 2000, name: 160, label: 40, log: 500, worlds: 24, rolls: 6, dice: 20, sides: 1000, mod: 1000,
    places: 60, placeText: 1000, relations: 40, rules: 40, events: 40, choices: 4, quests: 30, charFields: 12, items: 48, kinds: 12, kindFields: 12, entities: 60, agendas: 30, itemQty: 9999, cues: 24, knowledge: 40, standings: 24, deeds: 8, promiseKinds: 8, vows: 24, openVows: 8, stamps: 300, story: 40, beat: 1200, changes: 64, prior: 16000, priorTotal: 262144 };
  const RESERVED_IDS = ["constructor", "prototype", "__proto__", "tostring", "valueof", "hasownproperty", "fact", "roll", "at", "pending", "char", "rel", "rule", "quest", "choose"];
  const RESERVED_LABELS = ["fact", "roll", "set", "toggle", "go", "travel", "move", "choose", "every turn"];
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
  /* The authoritative fictional state. The richer model (places, character stats, relations, rules, events, quests and
     the marks they leave) is optional: absent or empty collections hash exactly as an R1 world did, so R1 digests and
     histories stay valid. Presentation preferences and branch origin are deliberately not part of the state. */
  const some = (a) => (Array.isArray(a) && a.length ? a : undefined);
  function stateOf(w) {
    return { schemaVersion: w.schemaVersion, fields: w.fields, values: w.values, facts: w.facts, characters: w.characters,
      places: some(w.places), charFields: some(w.charFields), relations: some(w.relations), rules: some(w.rules), events: some(w.events),
      quests: some(w.quests), marks: normMarks(w.marks), items: some(w.items), kinds: some(w.kinds), entities: some(w.entities), agendas: some(w.agendas),
      knowledge: some(w.knowledge), standings: some(w.standings), promiseKinds: some(w.promiseKinds), markets: some(w.markets), laws: some(w.laws),
      tracks: some(w.tracks) /* R27 */, motives: some(w.motives) /* R31 */ };
  }
  /* marks: where the party is, the event waiting for an answer, rules that fire once and have fired, quests done. */
  function normMarks(m) {
    if (!plain(m)) return undefined;
    const out = {};
    if (typeof m.at === "string" && m.at) out.at = m.at;
    if (typeof m.pending === "string" && m.pending) out.pending = m.pending;
    if (Array.isArray(m.spent) && m.spent.length) out.spent = m.spent.slice().sort();
    if (Array.isArray(m.done) && m.done.length) out.done = m.done.slice().sort();
    if (Array.isArray(m.over) && m.over.length) out.over = m.over.slice().sort();
    if (Array.isArray(m.opened) && m.opened.length) out.opened = m.opened.slice().sort();
    if (Array.isArray(m.lost) && m.lost.length) out.lost = m.lost.slice().sort();
    if (Array.isArray(m.seen) && m.seen.length) out.seen = m.seen.slice().sort();
    if (Array.isArray(m.known) && m.known.length) out.known = m.known.slice().sort();
    if (plain(m.minds)) { /* R30: what each person knows, only for people who know something */
      const keys = Object.keys(m.minds).filter((k) => Array.isArray(m.minds[k]) && m.minds[k].length).sort();
      if (keys.length) { out.minds = {}; for (const k of keys) out.minds[k] = m.minds[k].slice().sort(); }
    }
    if (plain(m.time)) {
      const keys = Object.keys(m.time).filter((k) => Number.isSafeInteger(m.time[k])).sort();
      if (keys.length) { out.time = {}; for (const k of keys) out.time[k] = m.time[k]; }
    }
    if (plain(m.due)) {
      const keys = Object.keys(m.due).filter((k) => typeof m.due[k] === "string" && m.due[k]).sort();
      if (keys.length) { out.due = {}; for (const k of keys) out.due[k] = m.due[k]; }
    }
    if (plain(m.broke)) { const keys = Object.keys(m.broke).filter((k) => Number.isSafeInteger(m.broke[k])).sort(); if (keys.length) { out.broke = {}; for (const k of keys) out.broke[k] = m.broke[k]; } } /* R26 */
    if (Array.isArray(m.honoured) && m.honoured.length) out.honoured = m.honoured.slice().sort(); /* R26 */
    if (Array.isArray(m.ended) && m.ended.length) out.ended = m.ended.slice().sort(); /* R31: motives that have ended */
    if (plain(m.vows)) {
      const keys = Object.keys(m.vows).filter((k) => typeof m.vows[k] === "string" && m.vows[k]).sort();
      if (keys.length) { out.vows = {}; for (const k of keys) out.vows[k] = m.vows[k]; }
    }
    return Object.keys(out).length ? out : undefined;
  }
  function digest(w) { return sha256(canonical(stateOf(w))); }
  /* The parts of the state a definition change replaced, kept on its log entry so history can be walked back through it.
     Only parts that changed are kept; a change too large to keep (over LIMITS.prior, or past LIMITS.priorTotal for the whole log) is recorded without it, and history
     before it then can't be rebuilt, as in R1. */
  const PRIOR_KEYS = ["fields", "values", "facts", "characters", "places", "charFields", "relations", "rules", "events", "quests", "marks", "items", "kinds", "entities", "agendas", "knowledge", "standings", "promiseKinds", "markets", "laws", "tracks", "motives"];
  function priorOf(before, after) {
    const a = stateOf(before), b = stateOf(after), out = {};
    for (const k of PRIOR_KEYS) if (canonical(a[k] === undefined ? null : a[k]) !== canonical(b[k] === undefined ? null : b[k])) out[k] = a[k] === undefined ? null : clone(a[k]);
    if (!Object.keys(out).length || canonical(out).length > LIMITS.prior) return null;
    return out;
  }

  /* ---------- R2: places, character stats, relations, rules, events, quests ----------
     Each piece of authoritative state has a path, and every change in a proposal, the log and undo is
     { field: path, label, from, to }. A path is a world field id (as in R1), "at" (where the party is), "pending"
     (the event waiting for an answer), "char.<id>.<stat>", "rel.<id>", "rule.<id>" (a once-rule that has fired) or
     "quest.<id>" (a quest that's done). slot(w, path) reads, parses and writes the value behind a path. */
  const ID = /^[a-z0-9-]{1,64}$/;
  const r2 = (w) => ["places", "charFields", "relations", "rules", "events", "quests", "items", "kinds", "entities", "agendas", "knowledge", "standings", "promiseKinds", "markets", "laws"].some((k) => some(w[k]));
  const PATH = /^(?:[a-z][a-z0-9_]{0,31}|(?:char|ent)\.[a-z0-9-]{1,64}\.[a-z][a-z0-9_]{0,31}|(?:rel|rule|quest|item|held|due|agenda|opened|lost|seen|stand|known|vow|stock|broke|honoured|env|motive)\.[a-z0-9-]{1,64}|mind\.[a-z0-9-]{1,64}\.[a-z0-9-]{1,64}|time\.(?:done|lost|opened|known|event|arrive|leave|law)\.[a-z0-9-]{1,64}|time\.tell\.(?:[a-z0-9-]{1,64}|[@*])\.(?:[a-z0-9-]{1,64}|\*)|time\.rest(?:\.[a-z0-9-]{1,64})?)$/;
  const BEATS = ["place", "rule", "quest", "event", "choice", "check", "outcome", "item", "omen", "meanwhile", "learned", "standing", "rest", "time", "promise", "kept", "broken", "trade", "breach", "honoured", "unseen", "environment", "told", "motive", "resolved"];
  const lower = (s) => String(s).toLowerCase();
  function work(w) {
    const st = { ...w, values: { ...w.values }, facts: w.facts.slice(), characters: w.characters.map((c) => (c.stats ? { ...c, stats: { ...c.stats } } : { ...c })) };
    if (w.relations) st.relations = w.relations.map((r) => ({ ...r }));
    if (w.standings) st.standings = w.standings.map((r) => ({ ...r }));
    if (w.items) st.items = w.items.map((x) => ({ ...x }));
    if (w.entities) st.entities = w.entities.map((e) => (e.values ? { ...e, values: { ...e.values } } : { ...e }));
    if (w.markets) st.markets = w.markets.map((mk) => ({ ...mk, goods: mk.goods.map((g) => ({ ...g })) }));
    if (w.tracks) st.tracks = w.tracks.map((t) => ({ ...t })); /* R27 */
    const m = normMarks(w.marks);
    if (m) st.marks = clone(m); else delete st.marks;
    return st;
  }
  function settle(st) { const m = normMarks(st.marks); if (m) st.marks = m; else delete st.marks; return st; }
  function setMark(s, k, v) { const m = { ...(s.marks || {}) }; if (v === "") delete m[k]; else m[k] = v; s.marks = m; settle(s); }
  function setMember(s, k, id, on) {
    const list = ((s.marks && s.marks[k]) || []).filter((x) => x !== id);
    if (on) list.push(id);
    s.marks = { ...(s.marks || {}), [k]: list }; settle(s);
  }
  function setTime(s, key, v) {
    const time = { ...((s.marks && s.marks.time) || {}) };
    if (v === "" || v === undefined) delete time[key]; else time[key] = v;
    s.marks = { ...(s.marks || {}), time }; settle(s);
  }
  function setDue(s, id, v) {
    const due = { ...((s.marks && s.marks.due) || {}) };
    if (v) due[id] = v; else delete due[id];
    s.marks = { ...(s.marks || {}), due }; settle(s);
  }
  function setMind(s, who, id, on) { /* R30 */
    const minds = { ...((s.marks && s.marks.minds) || {}) }, list = (minds[who] || []).filter((x) => x !== id);
    if (on) list.push(id);
    if (list.length) minds[who] = list; else delete minds[who];
    s.marks = { ...(s.marks || {}), minds }; settle(s);
  }
  function setVow(s, id, v) {
    const vows = { ...((s.marks && s.marks.vows) || {}) };
    if (v) vows[id] = v; else delete vows[id];
    s.marks = { ...(s.marks || {}), vows }; settle(s);
  }
  const charOf = (s, id) => s.characters.find((x) => x.id === id);
  const nameOf = (w, id) => { const c = w.characters.find((x) => x.id === id); return c ? c.name : id; };
  const placeOf = (w, id) => (w.places || []).find((p) => p.id === id) || null;
  const kindOf = (w, id) => (w.kinds || []).find((k) => k.id === id) || null;
  /* who can pursue something on their own: a character or a codex entry (a guild, a rival house, a storm god) */
  const actorOf = (w, id) => w.characters.find((c) => c.id === id) || (w.entities || []).find((e) => e.id === id) || null;
  const actorName = (w, id) => { const a = actorOf(w, id); return a ? a.name : id; };
  function placeValue(w, raw) {
    const t = typeof raw === "string" ? raw.trim() : "";
    if (t === "") return { value: "" };
    const places = w.places || [];
    const p = places.find((x) => x.id === t) || places.find((x) => lower(x.name) === lower(t)) || places.find((x) => lower(x.name) === lower(t.replace(/^the\s+/i, "")));
    return p ? { value: p.id } : { error: `There's no place called "${t}".` };
  }
  /* Memories: a place or a character can remember. "Glass Reef remembers: the hull scraped here" is kept as an ordinary
     fact, written with the owner's own name, so it persists, undoes, replays and branches like any fact. A rule can ask
     "Mara remembers lied", and the party is reminded of a place's memories each time it arrives there. */
  function memOwner(w, raw) {
    const t = String(raw == null ? "" : raw).trim();
    if (!t) return null;
    const p = placeValue(w, t);
    if (!p.error && p.value) return placeOf(w, p.value);
    return (w.characters || []).find((c) => lower(c.name) === lower(t)) || (w.entities || []).find((e) => lower(e.name) === lower(t)) || null;
  }
  /** readMemory(w, "Mara remembers: Ilo lied") -> { fact } | { error } | null (not a memory). */
  function readMemory(w, clause) {
    const m = /^(.+?)\s+remembers?\s*:\s*(.+)$/i.exec(String(clause || "").trim());
    if (!m) return null;
    const who = memOwner(w, m[1]);
    if (!who) return /^fact\s*[:\-–—]|\b(?:then|else|vs|check|roll|choose)\b|[.!?:"“”]/i.test(m[1]) ? null : { error: `There's no place or person called "${m[1].trim()}" to remember that.` };
    const what = m[2].trim().replace(/[.!]$/, "");
    const fact = `${who.name} remembers: ${what}`;
    if (!what || !okText(fact, LIMITS.fact)) return { error: `A memory is limited to ${LIMITS.fact} plain characters.` };
    return { fact };
  }
  /** memoriesOf(state, name) -> what a place or person remembers, oldest first. */
  /* Omens: a change that comes due later. "in 3 turns: Hull -2" is kept in marks.due as "<turn>:<change>" and happens
     at the start of that turn's reactions; it is an ordinary recorded change, so undo, branches and replay keep it. */
  const MAX_DUE = 12, MAX_AHEAD = 50;
  function readOmenChange(w, change) {
    const c = String(change || "").trim().replace(/[.!]$/, "").trim();
    if (!c || /[;\n]/.test(c) || !okText(c, LIMITS.fact)) return { error: "A foretold change is one change, in plain words." };
    if (/^in\s+\d/i.test(c)) return { error: "A foretold change can't foretell another." };
    if (tradeClause(w, c)) return { error: TRADE_NOW };
    const ev = readEnvEffect(w, c); if (ev) return { error: ev.error || envSaid(trackOf(w, ev.track)) }; /* R27 */
    if (/^fact\s*[:\-–—]\s*\S/i.test(c)) return { change: c };
    const mem = readMemory(w, c);
    if (mem) return mem.error ? mem : { change: c };
    const ln = readLearn(w, c);
    if (ln) return ln.error ? ln : { change: c };
    const tl = readTell(w, c); if (tl) return { error: tl.error || TELL_NOW }; /* R30 */
    const e = readEffect(w, c);
    if (!e) return { error: `"${c}" isn't a change I can read, so it can't be foretold.` };
    if (e.error) return e;
    if (e.op.kind === "set") { const r = e.op.slot.parse(e.op.raw); if (r.error) return r; }
    return { change: c };
  }
  function readOmen(w, clause) {
    const m = /^in\s+(\d{1,3})\s+turns?\s*[:,]\s*(.+)$/i.exec(String(clause || "").trim());
    if (!m) return null;
    const n = Number(m[1]);
    if (n < 1 || n > MAX_AHEAD) return { error: `Something can be foretold 1 to ${MAX_AHEAD} turns ahead.` };
    const c = readOmenChange(w, m[2]);
    return c.error ? c : { n, change: c.change };
  }
  function readDue(w, v) {
    const m = /^(\d{1,7}):(.+)$/.exec(String(v || ""));
    if (!m) return { error: "damaged" };
    const c = readOmenChange(w, m[2]);
    return c.error ? c : { turn: Number(m[1]), change: c.change };
  }
  function foretold(w) {
    const due = (w.marks && w.marks.due) || {};
    return Object.keys(due).map((id) => { const d = readDue(w, due[id]); return d.error ? null : { id, turn: d.turn, change: d.change, in: d.turn - w.turns }; })
      .filter(Boolean).sort((a, b) => a.turn - b.turn || (a.id < b.id ? -1 : 1));
  }
  function memoriesOf(st, name) {
    const head = lower(name) + " remembers: ";
    return ((st && st.facts) || []).filter((f) => typeof f === "string" && lower(f).startsWith(head)).map((f) => f.slice(head.length));
  }
  /* Who or where holds an item: "" is the party's pack, a character's id, or a place's id (it lies there). */
  function holderValue(w, raw) {
    const t = typeof raw === "string" ? raw.trim() : "";
    if (t === "" || /^(?:the\s+)?(?:party|pack|us|we|everyone|all)$/i.test(t)) return { value: "" };
    const c = w.characters.find((x) => x.id === t || lower(x.name) === lower(t));
    if (c) return { value: c.id };
    const p = placeValue(w, t);
    return p.error ? { error: `There's no one or nowhere called "${t}".` } : p;
  }
  const itemOf = (w, id) => (w.items || []).find((x) => x.id === id) || null;
  function itemByName(w, name) {
    const n = lower(String(name).trim().replace(/^(?:an?|the|some|my|our|her|his|their)\s+/i, ""));
    return (w.items || []).find((x) => lower(x.name) === n || x.id === n) || null;
  }
  /** Where an item is, for people: "the party", a character's name, or "at <place>". */
  function whereIs(w, it) {
    if (!it.holder) return "the party";
    const c = w.characters.find((x) => x.id === it.holder);
    if (c) return c.name;
    const p = placeOf(w, it.holder);
    return p ? `at ${p.name}` : "nowhere";
  }
  function relDef(w, r) {
    return { id: "rel", label: `${nameOf(w, r.a)} & ${nameOf(w, r.b)} ${r.label}`, type: "int", default: 0, min: r.min, max: r.max };
  }
  /* ---------- R19 ripples: what the party knows, the standing it has earned, and how long ago things happened ----------
     All three are optional parts a world opts into; a world without them reads, plays and hashes exactly as before.
     knowledge: [{ id, name, text?, learned? }] is what the party can come to know. It is learned only through the world
       itself: a rule, an event or a choice that says "learn <name>", or the first turn its "learned" condition holds (a
       discovery). Never by the player or a storyteller saying so (R33: or, for something its author marked tellable, when a
       person who knows it tells the party, checked; see R30 minds). Known things are marks.known; "knows <name>" reads them.
     standings: [{ id, who, label?, value, min?, max?, deeds?: [{ on, by, text? }] }] is how a place or a codex entry (a
       guild, a town) regards the party. It moves only by the deeds the author named ("taking from the Shrine: -2",
       "completing Mend the nets: +1"), read from what each turn actually recorded, each with its cause named in the
       story; and by the world's own rules, events and choices. It reads in conditions as "<Who> standing >= 2".
     marks.time: { "<happening>": turn } keeps when a happening last took place, but only for happenings some condition
       of the world watches ("turns since completing Mend the nets >= 3"), so a world that doesn't ask keeps no time. */
  const knowledgeOf = (w, id) => (w.knowledge || []).find((k) => k.id === id) || null;
  const bareName = (t) => lower(String(t).trim().replace(/^["“]|["”.!]$/g, "").trim());
  /* a name as written, or without a leading "the" on either side ("the squall" finds "Squall") */
  function byName(list, name, of) {
    const n = bareName(name), bare = (x) => x.replace(/^the\s+/, "");
    return (list || []).find((x) => lower(of(x)) === n) || (list || []).find((x) => bare(lower(of(x))) === bare(n)) || null;
  }
  const knownByName = (w, name) => byName(w.knowledge, name, (k) => k.name);
  const questByTitle = (w, t) => byName(w.quests, t, (q) => q.title);
  const eventByTitle = (w, t) => byName(w.events, t, (e) => e.title);
  /* who holds a standing: a place or a codex entry */
  const standerOf = (w, id) => placeOf(w, id) || (w.entities || []).find((e) => e.id === id) || null;
  const standingName = (w, sd) => `${(standerOf(w, sd.who) || { name: sd.who }).name} ${sd.label || "standing"}`;
  const TIME_KINDS = { done: "completing", lost: "losing", opened: "the chance of", known: "learning", event: "", arrive: "arriving at", leave: "leaving" };
  /** The happening a time key names, in words ("completing Mend the nets"), or null when it isn't in the world. */
  function happeningName(w, key) {
    /* R23: a rest anywhere ("rest") or at one place ("rest.<place>") */
    if (key === "rest") return "resting";
    if (/^law\./.test(key)) { const l = lawOf(w, key.slice(4)); return l ? `breaking ${l.name}` : null; } /* R26 */
    const tk = /^tell\.([a-z0-9-]{1,64}|[@*])\.([a-z0-9-]{1,64}|\*)$/.exec(key); /* R33: a telling */
    if (tk) {
      const to = tk[1] === "@" ? "the party" : tk[1] === "*" ? "anyone" : (personOf(w, tk[1]) || {}).name, what = tk[2] === "*" ? "anything" : (knowledgeOf(w, tk[2]) || {}).name;
      return to && what ? `telling ${to} about ${what}` : null;
    }
    const r = /^rest\.([a-z0-9-]{1,64})$/.exec(key);
    if (r) { const p = placeOf(w, r[1]); return p ? `resting at ${p.name}` : null; }
    const m = /^(done|lost|opened|known|event|arrive|leave)\.([a-z0-9-]{1,64})$/.exec(key);
    if (!m) return null;
    const id = m[2], it = ["done", "lost", "opened"].includes(m[1]) ? (w.quests || []).find((q) => q.id === id)
      : m[1] === "known" ? knowledgeOf(w, id) : m[1] === "event" ? (w.events || []).find((e) => e.id === id) : placeOf(w, id);
    if (!it || (m[1] === "opened" && !has(it, "opens"))) return null;
    const name = it.title || it.name;
    return TIME_KINDS[m[1]] ? `${TIME_KINDS[m[1]]} ${name}` : name;
  }
  /* ---------- R30 minds: what each person knows of their own ----------
     Opt-in: only a world with knowledge (R19) has anything a person can know, and a world where no one has come to know
     anything keeps no marks.minds, so it reads, plays and hashes exactly as before. A person is one of the party's
     characters or a codex entry. What a person knows is kept in marks.minds[<person>] (path "mind.<person>.<knowledge>");
     a condition reads "Sefa knows The Tide's Hour" or "Sefa doesn't know …", beside the party's own "knows …". A person
     learns only through the world itself ("Sefa learns The Tide's Hour" in a rule, an event, a choice and its check, a
     pursuit, a promise's consequences or a foretold change, each with a "learned" beat), or when someone who knows it
     tells them as the turn's own action: "Mara tells Sefa about The Tide's Hour" ("tell Sefa about …" when the party
     tells), checked against the world as the turn has left it so far: the teller knows it, the one told doesn't yet, and
     both are present (the party's own people always are; a codex entry is where it stands, or anywhere in a world without
     places). A telling is a "told" beat, and a standing's or a law's deed can be "telling <someone> about <something>".
     Saying that someone knows, narrating it or a storyteller's effect teaches no one; the party itself learns only as R19 says.
     R33 telling the party: opt-in for each thing to learn. Only something its author marked "tellable: true" can be told
     to the party, and only by a person who knows it, present, while the party doesn't know it yet: "Mara tells the party
     about The toll rate", or, as the party's own turn, "ask Mara about The toll rate" (Mara tells the party, if she can).
     The party then knows it exactly as R19's learning does (the mark known.<id>, a "learned" beat after the "told" beat,
     so "knows …", "turns since learning …", a quest that waits on it and a standing's or a law's "learning …" all answer
     it). A motive's "does" may hold the holder's own telling of the party, checked the same way. Something not marked
     tellable stays as R30 had it: no one can teach it to the party by telling. A telling is a happening too, for "turns
     since telling <someone|the party|anyone> about <something|anything> >= N" (time key "tell.<to>.<what>", where the
     party is "@" and "anyone" or "anything" is "*"), stamped only from tellings a turn actually made; a hand edit never
     stamps one. A world with nothing marked tellable reads, plays and hashes exactly as before. */
  const personOf = (w, id) => (w.characters || []).find((c) => c.id === id) || (w.entities || []).find((e) => e.id === id) || null;
  const personByName = (w, name) => byName(w.characters, name, (c) => c.name) || byName(w.entities, name, (e) => e.name);
  const mindKnows = (s, who, id) => !!(s && s.marks && s.marks.minds && (s.marks.minds[who] || []).includes(id));
  /** Is a person where the party is? The party's own people always are; a codex entry where it stands (anywhere, in a world without places). */
  function presentIn(w, s, who) {
    if ((w.characters || []).some((c) => c.id === who)) return true;
    const e = (w.entities || []).find((x) => x.id === who);
    if (!e) return false;
    if (!some(w.places)) return true;
    const at = (s && s.marks && s.marks.at) || "";
    return !!at && e.place === at;
  }
  const TELL = /^(?:(.+?)\s+)?tells?\s+(.+?)\s+about\s+(.+)$/i;
  const ASK = /^(?:(?:the party|the crew|we|i|everyone)\s+)?asks?\s+(.+?)\s+about\s+(.+)$/i; /* R33 */
  const tellableAny = (w) => (w.knowledge || []).some((k) => k.tellable === true); /* R33: a world opts in by marking something tellable */
  const partySaid = (by, k) => `What the party learns comes only from the world itself (a rule, an event, a choice or a discovery), so ${by.name} can't teach the party ${k.name} by telling it.`;
  const TELL_NOW = "A telling is something someone does now, in a turn, where both of them are, so it can't be foretold, left to a roll or written into the world's own rules. The world teaches a person with \"<Name> learns <something>\".";
  /** readTell(w, "Mara tells Sefa about The Tide's Hour") -> { by, to, id, name, byName, toName } | { error } | null. Only a
      world with something to learn reads one, and only when the teller (a person, or the party), the one told and the
      thing all name what the world has; anything else stays the story's own words. by is "" when the party tells. */
  function readTell(w, clause) {
    if (!w || !some(w.knowledge)) return null;
    const t = String(clause == null ? "" : clause).trim().replace(/[.!]$/, "").trim();
    /* R33: "ask Mara about The toll rate" is the party asking, and Mara telling the party; read only in a world that has
       something tellable, so anywhere else it stays the story's own words */
    const a = tellableAny(w) ? ASK.exec(t) : null;
    if (a && !findTarget(w, t)) {
      const k = knownByName(w, a[2]), by = personByName(w, a[1]);
      if (!k || !by) return null;
      if (k.tellable !== true) return { error: partySaid(by, k) };
      return { by: by.id, to: "", party: true, asked: true, id: k.id, name: k.name, byName: by.name, toName: "the party" };
    }
    const m = TELL.exec(t);
    if (!m || findTarget(w, t)) return null;
    const k = knownByName(w, m[3]);
    if (!k) return null;
    const party = !m[1] || PARTY.test(m[1].trim()), by = party ? null : personByName(w, m[1]);
    if (!party && !by) return null;
    if (PARTY.test(m[2].trim())) {
      if (!by) return { error: "A telling is to someone else." };
      if (k.tellable !== true) return { error: partySaid(by, k) };
      return { by: by.id, to: "", party: true, id: k.id, name: k.name, byName: by.name, toName: "the party" }; /* R33 */
    }
    const to = personByName(w, m[2]);
    if (!to) return null;
    if (by && by.id === to.id) return { error: "A telling is to someone else." };
    return { by: by ? by.id : "", to: to.id, id: k.id, name: k.name, byName: by ? by.name : "the party", toName: to.name };
  }
  /** Why a telling can't happen in state s, or null: the teller must know it, the one told mustn't yet, and both be present. */
  function tellRefusal(w, s, tl) {
    const partyKnows = !!(s.marks && s.marks.known && s.marks.known.includes(tl.id));
    if (tl.by ? !mindKnows(s, tl.by, tl.id) : !partyKnows) return tl.by
      ? `${tl.byName} doesn't know ${tl.name}, so there's nothing to tell.${partyKnows && !tl.party ? ` The party does: "tell ${tl.toName} about ${tl.name}".` : ""}`
      : `The party doesn't know ${tl.name} yet, so there's nothing to tell.`;
    if (tl.party && partyKnows) return `The party already knows ${tl.name}.`; /* R33 */
    if (!tl.party && mindKnows(s, tl.to, tl.id)) return `${tl.toName} already knows ${tl.name}.`;
    for (const who of [tl.by, tl.to]) {
      if (!who || presentIn(w, s, who)) continue;
      const p = personOf(w, who), there = p.place ? placeOf(w, p.place) : null;
      return `${p.name} isn't where the party is${there ? ` (${p.name} is at ${there.name})` : ""}, so nothing can be told ${who === tl.by ? "by" : "to"} ${p.name} now.`;
    }
    return null;
  }
  /** mindsOf(world, state?) -> what each person knows, by name: every one of the party's people, then each codex entry
      that knows something. [] in a world with nothing to learn. Ids are for the table; the storyteller gets names only. */
  function mindsOf(world, s) {
    s = s || world;
    if (!some(world.knowledge)) return [];
    const of = (p) => world.knowledge.filter((k) => mindKnows(s, p.id, k.id)).map((k) => k.name);
    return [...world.characters.map((c) => ({ id: c.id, who: c.name, knows: of(c) })),
      ...(world.entities || []).map((e) => ({ id: e.id, who: e.name, knows: of(e) })).filter((x) => x.knows.length)];
  }
  /* R33: what a person could tell the party now (marked tellable, known to them, not yet to the party, and they are present),
     by name; nothing in a world without anything tellable, so its manifest reads as before */
  function canTell(world, x, s) {
    s = s || world;
    if (!tellableAny(world)) return {};
    const known = (s.marks && s.marks.known) || [];
    const names = world.knowledge.filter((k) => k.tellable === true && !known.includes(k.id) && mindKnows(s, x.id, k.id) && presentIn(world, s, x.id)).map((k) => k.name);
    return names.length ? { canTell: names } : {};
  }
  /* after a definition change: a person who is gone, or something to learn that is gone, is forgotten */
  function tidyMinds(w) {
    const m = w.marks && w.marks.minds;
    if (!m) return;
    const minds = {};
    for (const who of Object.keys(m)) if (personOf(w, who)) { const l = m[who].filter((id) => knowledgeOf(w, id)); if (l.length) minds[who] = l; }
    w.marks = { ...w.marks, minds }; settle(w);
  }
  const mindSaid = (ln) => `What ${ln.whoName} knows comes only from the world itself (a rule, an event or a choice) or from being told by someone who knows it ("<Name> tells ${ln.whoName} about ${ln.name}"), so it can't be learned by saying so.`;
  /* ---------- R31 motives: what a person wants or fears, in the author's own words ----------
     Opt-in: a world without motives keeps no motives and no marks.ended, so it reads, plays and hashes exactly as before.
     motives: [{ id, who, aim: "wants"|"fears", what, weight?, unless?, when?, does?, text? }]. who is a person (one of the
     party's characters or a codex entry). what is what the motive is about, and it must name what the world has: an item
     ("wants The Lock key": that person holds it), something to learn ("wants to learn The sluice hours": that person
     knows it), or a condition ("fears Tollkeepers standing <= -2", "wants that fact: the gate is open"). In a motive's own
     words a bare "knows …", "doesn't know …" or "has …" is its holder's. A motive is open while what it names doesn't
     hold; it is set aside (quiet) while its "unless" holds ("unless knows The sluice hours"); and it ends for good, with
     a "resolved" beat and a recorded mark (marks.ended, path "motive.<id>"), on the turn what it names comes about: a want
     fulfilled, or a fear come true. "Orrin wants The Lock key" / "Orrin fears …" / "Orrin doesn't want …" read in any
     condition (a pursuit's "while Orrin wants The Lock key", a rule, an event's when), true while that motive is open.
     A motive with "does" also acts: once per turn at most for each person, at most MOTIVE.acts people a turn, on its own
     "when" (every turn when it has none), the world picks one of that person's open, ready motives by a draw seeded like
     every other (weighted by "weight", 1 to 9), and does exactly what its author wrote ("does", in the world's grammar,
     where a telling is the holder's own and is checked as R30 checks any: "Orrin tells Sefa about The sluice hours"),
     with a "motive" beat that names who, which motive and what. Nothing else happens that the author didn't write.
     A motive can't be given, changed or ended by saying so: not by a turn's words nor by a storyteller. */
  const MOTIVE = { motives: 40, perPerson: 6, acts: 3, weight: 9 };
  const MOTIVE_COND = /^(.+?)\s+(wants|fears|(?:does\s+not|doesn['’]t|no\s+longer)\s+(?:want|fear)s?)\s+(.+)$/i;
  const motiveOf = (w, id) => (w.motives || []).find((x) => x.id === id) || null;
  const motiveWords = (w, mo) => `${actorName(w, mo.who)} ${mo.aim} ${mo.what}`;
  /** The motive a person holds with these words ("wants", "The Lock key"), or null. */
  function motiveByWords(w, who, aim, what) {
    const mine = (w.motives || []).filter((mo) => mo.who === who && mo.aim === aim);
    const hit = byName(mine, what, (mo) => mo.what);
    if (hit || !mine.length) return hit;
    /* the same aim in other words: "to have the Lock key" is "the Lock key", "The sluice hours" is "to learn The sluice hours" */
    const key = (mo) => { const g = motiveGoal(w, mo); return g.error || !g.kind ? null : g.kind + "|" + lower(g.name); }, k = key({ who, aim, what });
    return k ? mine.find((mo) => key(mo) === k) || null : null;
  }
  let motiveDepth = 0; /* while a motive's own aim or "unless" is read, no motive can be read inside it */
  const inMotive = (f) => { motiveDepth++; try { return f(); } finally { motiveDepth--; } };
  /* in a motive's own words, a bare "knows …", "doesn't know …" or "has …" is its holder's */
  function ownCond(w, mo, text) {
    const t = String(text == null ? "" : text).trim(), p = personOf(w, mo.who);
    return p && /^(?:knows|(?:does\s+not|doesn['’]t)\s+know|has|holds|carries)\s+/i.test(t) ? `${p.name} ${t}` : t;
  }
  /** motiveGoal(w, motive) -> { test(state), kind, name } | { error }: what a motive is about, read against the world. */
  function motiveGoal(w, mo) {
    return inMotive(() => {
      const p = personOf(w, mo.who);
      if (!p) return { error: "A motive belongs to someone who isn't in the world." };
      const t = String(mo.what == null ? "" : mo.what).trim().replace(/[.!]$/, "").trim();
      let m;
      if (!t) return { error: "Say what the motive is about." };
      if ((m = /^that\s+(.+)$/i.exec(t))) return readCond(w, ownCond(w, mo, m[1]));
      const learn = /^to\s+(?:learn|know|discover|find\s+out)(?:\s+about)?\s+(.+)$/i.exec(t), bare = !/^to\s/i.test(t);
      if (learn || (bare && some(w.knowledge) && knownByName(w, t))) {
        const k = knownByName(w, learn ? learn[1] : t);
        if (!k) return { error: `Nothing called "${(learn ? learn[1] : t).trim()}" can be learned in this world.` };
        return { test: (s) => mindKnows(s, p.id, k.id), kind: "know", name: k.name };
      }
      const hold = /^to\s+(?:have|get|hold|keep|own|carry)\s+(.+)$/i.exec(t);
      const itemNamed = (x) => itemByName(w, x) || byName(w.items, x, (y) => y.name);
      if (hold || (bare && itemNamed(t))) {
        const it = itemNamed(hold ? hold[1] : t);
        if (!it) return { error: `There's no item called "${hold[1].trim()}".` };
        if (!(w.characters || []).some((c) => c.id === p.id)) return { error: `Only the party's own people hold items, so write what ${p.name} wants of the ${it.name} as a condition ("that …").` };
        return { test: (s) => { const x = itemOf(s, it.id); return !!x && x.qty > 0 && x.holder === p.id; }, kind: "have", name: it.name };
      }
      const c = readCond(w, ownCond(w, mo, t));
      return c.error && /isn't a condition I can read/.test(c.error) ? { error: `"${t}" isn't an item, something to learn or a condition this world can read.` } : c;
    });
  }
  const motiveUnless = (w, mo) => inMotive(() => readCond(w, ownCond(w, mo, mo.unless)));
  /** "open" (what it names doesn't hold), "quiet" (its "unless" holds), "met" (what it names holds; it ends on the next
      turn) or "ended" (recorded). */
  function motiveState(w, mo, s) {
    if (((s && s.marks && s.marks.ended) || []).includes(mo.id)) return "ended";
    const g = motiveGoal(w, mo);
    if (g.error) return "quiet"; /* a damaged motive is reported by validation and never acts */
    if (g.test(s)) return "met";
    if (has(mo, "unless")) { const u = motiveUnless(w, mo); if (!u.error && u.test(s)) return "quiet"; }
    return "open";
  }
  /** What a motive does when it acts, read against the world: tellings (the holder's own) and effect lists. */
  function readMotiveDoes(w, mo) {
    const p = personOf(w, mo.who), parts = [];
    if (!p) return { error: "A motive belongs to someone who isn't in the world." };
    for (const raw of String(mo.does == null ? "" : mo.does).split(/\s*;\s*/)) {
      const c = raw.trim().replace(/[.!]$/, "").trim();
      if (!c) continue;
      const tl = readTell(w, c);
      if (tl) {
        if (tl.error) return tl;
        if (tl.by !== p.id || tl.asked) return { error: `What ${p.name} does for a motive is ${p.name}'s own, so a telling in it reads "${p.name} tells <Name> about <something>"${tl.party ? ` ("${p.name} tells the party about ${tl.name}")` : ""}.` };
        parts.push({ tell: tl, words: c }); continue;
      }
      if (readPromise(w, c)) return { error: "A motive can't make a promise: a promise is given in a turn, by the party or one of its people." };
      const l = readList(w, c);
      if (l.error) return l;
      parts.push({ list: c, words: c });
    }
    return parts.length ? { parts } : { error: "Say what they do for it." };
  }
  /** motivesOf(world, state?) -> each motive, by name, with its state. [] in a world without motives. */
  function motivesOf(world, s) {
    s = s || world;
    if (!some(world.motives)) return [];
    return world.motives.map((mo) => ({ id: mo.id, whoId: mo.who, who: actorName(world, mo.who), aim: mo.aim, what: mo.what, motive: `${mo.aim} ${mo.what}`, state: motiveState(world, mo, s),
      weight: mo.weight || 1, ...(has(mo, "unless") ? { unless: mo.unless } : {}), ...(has(mo, "when") ? { when: mo.when } : {}), ...(has(mo, "does") ? { does: mo.does } : {}), ...(has(mo, "text") ? { text: mo.text } : {}) }));
  }
  /* A turn's words or a storyteller's that would give, change or end a motive: "Orrin no longer wants The Lock key",
     "Orrin gives up on The sluice hours", "Orrin now fears …", or "Orrin wants <something the world has>" where Orrin
     holds no such motive. Restating a motive Orrin holds, or wanting something the world doesn't have, stays narration. */
  const MOTIVE_SAID = /^(.+?)\s+(no\s+longer\s+(?:wants?|fears?)|(?:stops?|ceases?|quits?)\s+(?:wanting|fearing)|gives?\s+up(?:\s+on)?(?:\s+(?:wanting|fearing))?|(?:now|also|suddenly|newly|comes?\s+to)\s+(?:wants?|fears?)|begins?\s+to\s+(?:want|fear)|(?:wants?|fears?))\s+(.+)$/i;
  function motiveClaim(w, clause) {
    if (!w || !some(w.motives)) return null;
    const t = String(clause == null ? "" : clause).trim().replace(/[.!]$/, "").trim(), m = MOTIVE_SAID.exec(t);
    if (!m || findTarget(w, t)) return null;
    const p = personByName(w, m[1]);
    if (!p) return null;
    const verb = lower(m[2]).replace(/\s+/g, " "), aim = /fear/.test(verb) ? "fears" : "wants", what = m[3].trim(), mo = motiveByWords(w, p.id, aim, what);
    const said = `What ${p.name} wants or fears is the world's own, written by its author; it ends only when what it names comes about in the world, so it can't be given, changed or ended by saying so.`;
    if (/^(?:wants?|fears?)$/.test(verb)) {
      if (mo) return null; /* the story may say what a person wants */
      const g = motiveGoal(w, { who: p.id, aim, what });
      return g.error ? null : said;
    }
    if (/^(?:no longer|stops?|ceases?|quits?|gives? up)/.test(verb)) return mo || motiveByWords(w, p.id, aim === "wants" ? "fears" : "wants", what) ? said : null;
    const g = motiveGoal(w, { who: p.id, aim, what });
    return mo || !g.error ? said : null;
  }

  function slot(w, path) {
    if (typeof path !== "string" || !PATH.test(path)) return null;
    const f = w.fields.find((x) => x.id === path);
    if (f) return { path, label: f.label, type: f.type, def: f, parse: (raw) => parseValue(f, raw), get: (s) => s.values[path], set: (s, v) => { s.values[path] = v; } };
    if (path === "at") {
      if (!some(w.places)) return null;
      return { path, label: "Place", type: "place", def: { label: "Place" }, parse: (raw) => placeValue(w, raw), get: (s) => (s.marks && s.marks.at) || "", set: (s, v) => setMark(s, "at", v) };
    }
    if (path === "pending") {
      return { path, label: "Event", type: "event", def: { label: "Event" },
        parse: (raw) => (raw === "" || (w.events || []).some((e) => e.id === raw && some(e.choices)) ? { value: raw } : { error: "There's no such event." }),
        get: (s) => (s.marks && s.marks.pending) || "", set: (s, v) => setMark(s, "pending", v) };
    }
    let m;
    if ((m = /^char\.([a-z0-9-]{1,64})\.([a-z][a-z0-9_]{0,31})$/.exec(path))) {
      const c = w.characters.find((x) => x.id === m[1]), cf = (w.charFields || []).find((x) => x.id === m[2]);
      if (!c || !cf) return null;
      const def = { ...cf, label: `${c.name} ${cf.label}` };
      return { path, label: def.label, type: cf.type, def, who: c.id, parse: (raw) => parseValue(def, raw),
        get: (s) => charOf(s, c.id).stats[cf.id], set: (s, v) => { const x = charOf(s, c.id); x.stats = { ...x.stats, [cf.id]: v }; } };
    }
    if ((m = /^ent\.([a-z0-9-]{1,64})\.([a-z][a-z0-9_]{0,31})$/.exec(path))) {
      const e = (w.entities || []).find((x) => x.id === m[1]), k = e && kindOf(w, e.kind), kf = k && (k.fields || []).find((x) => x.id === m[2]);
      if (!kf) return null;
      const def = { ...kf, label: `${e.name} ${kf.label}` };
      return { path, label: def.label, type: kf.type, def, entity: e.id, parse: (raw) => parseValue(def, raw),
        get: (s) => s.entities.find((x) => x.id === e.id).values[kf.id],
        set: (s, v) => { const x = s.entities.find((y) => y.id === e.id); x.values = { ...x.values, [kf.id]: v }; } };
    }
    if ((m = /^rel\.([a-z0-9-]{1,64})$/.exec(path))) {
      const r = (w.relations || []).find((x) => x.id === m[1]);
      if (!r) return null;
      const def = relDef(w, r);
      return { path, label: def.label, type: "int", def, parse: (raw) => parseValue(def, raw),
        get: (s) => s.relations.find((x) => x.id === r.id).value, set: (s, v) => { s.relations.find((x) => x.id === r.id).value = v; } };
    }
    if ((m = /^item\.([a-z0-9-]{1,64})$/.exec(path))) {
      const it = (w.items || []).find((x) => x.id === m[1]);
      if (!it) return null;
      const def = { id: "item", label: it.name, type: "int", default: 0, min: 0, max: LIMITS.itemQty };
      return { path, label: it.name, type: "int", def, item: it.id, parse: (raw) => parseValue(def, raw),
        get: (s) => s.items.find((x) => x.id === it.id).qty, set: (s, v) => { s.items.find((x) => x.id === it.id).qty = v; } };
    }
    if ((m = /^held\.([a-z0-9-]{1,64})$/.exec(path))) {
      const it = (w.items || []).find((x) => x.id === m[1]);
      if (!it) return null;
      return { path, label: `Where the ${it.name} is`, type: "holder", def: { label: `Where the ${it.name} is` }, item: it.id, parse: (raw) => holderValue(w, raw),
        get: (s) => s.items.find((x) => x.id === it.id).holder || "",
        set: (s, v) => { const x = s.items.find((y) => y.id === it.id); if (v) x.holder = v; else delete x.holder; } };
    }
    if ((m = /^due\.([a-z0-9-]{1,64})$/.exec(path))) {
      const id = m[1], def = { id: "due", label: "Foretold", type: "string" };
      return { path, label: "Foretold", type: "string", def, parse: (raw) => (raw === "" ? { value: "" } : readDue(w, raw).error ? { error: "That isn't something that can be foretold here." } : { value: raw }),
        get: (s) => (s.marks && s.marks.due && s.marks.due[id]) || "", set: (s, v) => setDue(s, id, v) };
    }
    if ((m = /^vow\.([a-z0-9-]{1,64})$/.exec(path))) {
      /* R24: one promise, open or settled; "" when there is none by that id */
      const id = m[1], cur = w.marks && w.marks.vows && w.marks.vows[id], v = cur ? readVow(w, cur) : null, to = v && !v.error ? promiseeOf(w, v.to) : null;
      const def = { id: "vow", label: to ? `Promise to ${to.name}` : "A promise", type: "string" };
      return { path, label: def.label, type: "vow", def,
        parse: (raw) => (raw === "" || (typeof raw === "string" && !readVow(w, raw).error) ? { value: raw } : { error: "That isn't a promise this world can keep." }),
        get: (s) => (s.marks && s.marks.vows && s.marks.vows[id]) || "", set: (s, val) => setVow(s, id, val) };
    }
    if ((m = /^(opened|lost)\.([a-z0-9-]{1,64})$/.exec(path))) {
      const key = m[1], q = (w.quests || []).find((x) => x.id === m[2]);
      if (!q || !has(q, key === "opened" ? "opens" : "closes")) return null;
      const def = { id: "mark", label: `${q.title} (${key === "opened" ? "open" : "lost"})`, type: "boolean", default: false };
      return { path, label: def.label, type: "boolean", def, parse: (raw) => parseValue(def, raw),
        get: (s) => !!(s.marks && s.marks[key] && s.marks[key].includes(q.id)), set: (s, v) => setMember(s, key, q.id, v) };
    }
    if ((m = /^seen\.([a-z0-9-]{1,64})$/.exec(path))) {
      const e = (w.events || []).find((x) => x.id === m[1]);
      if (!e || e.once !== true) return null;
      const def = { id: "mark", label: `${e.title} (happened)`, type: "boolean", default: false };
      return { path, label: def.label, type: "boolean", def, parse: (raw) => parseValue(def, raw),
        get: (s) => !!(s.marks && s.marks.seen && s.marks.seen.includes(e.id)), set: (s, v) => setMember(s, "seen", e.id, v) };
    }
    if ((m = /^mind\.([a-z0-9-]{1,64})\.([a-z0-9-]{1,64})$/.exec(path))) { /* R30 */
      const p = personOf(w, m[1]), k = knowledgeOf(w, m[2]);
      if (!p || !k) return null;
      const def = { id: "mark", label: `${p.name} knows ${k.name}`, type: "boolean", default: false };
      return { path, label: def.label, type: "boolean", def, mind: p.id, parse: (raw) => parseValue(def, raw),
        get: (s) => mindKnows(s, p.id, k.id), set: (s, v) => setMind(s, p.id, k.id, v) };
    }
    if ((m = /^known\.([a-z0-9-]{1,64})$/.exec(path))) {
      const k = knowledgeOf(w, m[1]);
      if (!k) return null;
      const def = { id: "mark", label: `${k.name} (known)`, type: "boolean", default: false };
      return { path, label: def.label, type: "boolean", def, parse: (raw) => parseValue(def, raw),
        get: (s) => !!(s.marks && s.marks.known && s.marks.known.includes(k.id)), set: (s, v) => setMember(s, "known", k.id, v) };
    }
    if ((m = /^stand\.([a-z0-9-]{1,64})$/.exec(path))) {
      const sd = (w.standings || []).find((x) => x.id === m[1]);
      if (!sd) return null;
      const def = { id: "stand", label: standingName(w, sd), type: "int", default: 0, min: sd.min, max: sd.max };
      return { path, label: def.label, type: "int", def, standing: sd.id, parse: (raw) => parseValue(def, raw),
        get: (s) => s.standings.find((x) => x.id === sd.id).value, set: (s, v) => { s.standings.find((x) => x.id === sd.id).value = v; } };
    }
    if ((m = /^stock\.([a-z0-9-]{1,64})$/.exec(path))) return stockSlot(w, path, m[1]);
    if ((m = /^(broke|honoured)\.([a-z0-9-]{1,64})$/.exec(path))) return lawSlot(w, m[1], m[2], path); /* R26 */
    if ((m = /^env\.([a-z0-9-]{1,64})$/.exec(path))) return envSlot(w, path, m[1]); /* R27 */
    if ((m = /^time\.(.+)$/.exec(path))) {
      const key = m[1], what = happeningName(w, key);
      if (!what) return null;
      const def = { id: "time", label: `Turn of ${what}`, type: "stamp" };
      return { path, label: def.label, type: "stamp", def,
        parse: (raw) => (raw === "" || Number.isSafeInteger(raw) ? { value: raw } : { error: "A turn is a whole number." }),
        get: (s) => (s.marks && s.marks.time && has(s.marks.time, key) ? s.marks.time[key] : ""), set: (s, v) => setTime(s, key, v) };
    }
    if ((m = /^agenda\.([a-z0-9-]{1,64})$/.exec(path))) {
      const a = (w.agendas || []).find((x) => x.id === m[1]);
      if (!a) return null;
      const def = { id: "mark", label: `${actorName(w, a.who)}: ${a.goal} (over)`, type: "boolean", default: false };
      return { path, label: def.label, type: "boolean", def, parse: (raw) => parseValue(def, raw),
        get: (s) => !!(s.marks && s.marks.over && s.marks.over.includes(a.id)), set: (s, v) => setMember(s, "over", a.id, v) };
    }
    if ((m = /^motive\.([a-z0-9-]{1,64})$/.exec(path))) { /* R31: a motive that has ended */
      const mo = motiveOf(w, m[1]);
      if (!mo) return null;
      const def = { id: "mark", label: `${motiveWords(w, mo)} (ended)`, type: "boolean", default: false };
      return { path, label: def.label, type: "boolean", def, parse: (raw) => parseValue(def, raw),
        get: (s) => !!(s.marks && s.marks.ended && s.marks.ended.includes(mo.id)), set: (s, v) => setMember(s, "ended", mo.id, v) };
    }
    if ((m = /^(rule|quest)\.([a-z0-9-]{1,64})$/.exec(path))) {
      const rule = m[1] === "rule", it = ((rule ? w.rules : w.quests) || []).find((x) => x.id === m[2]);
      if (!it || (rule && it.once !== true)) return null;
      const key = rule ? "spent" : "done";
      const def = { id: "mark", label: rule ? `${it.name} (spent)` : `${it.title} (done)`, type: "boolean", default: false };
      return { path, label: def.label, type: "boolean", def, parse: (raw) => parseValue(def, raw),
        get: (s) => !!(s.marks && s.marks[key] && s.marks[key].includes(it.id)), set: (s, v) => setMember(s, key, it.id, v) };
    }
    return null;
  }
  /** Applies recorded changes (forwards, or backwards to their "from" values) to a copy of the world. */
  function applyChanges(w, changes, back) {
    const st = work(w);
    for (const c of changes) {
      const sl = slot(w, c.field);
      if (!sl) throw new Error("unknown path " + c.field);
      sl.set(st, back ? c.from : c.to);
    }
    return settle(st);
  }
  /* Everything an action can name: world fields, "<Name> <stat>", "<A> and <B> <relation>". Longest name wins. */
  const TARGETS = new WeakMap();
  function targets(w) {
    if (TARGETS.has(w)) return TARGETS.get(w);
    const out = [];
    for (const f of w.fields) out.push({ names: [f.label, f.id], path: f.id });
    for (const c of w.characters) for (const cf of w.charFields || []) out.push({ names: [`${c.name} ${cf.label}`, `${c.name}'s ${cf.label}`, `${c.name} ${cf.id}`], path: `char.${c.id}.${cf.id}` });
    for (const r of w.relations || []) {
      const a = nameOf(w, r.a), b = nameOf(w, r.b);
      out.push({ names: [`${a} and ${b} ${r.label}`, `${b} and ${a} ${r.label}`, `${a} & ${b} ${r.label}`, `${b} & ${a} ${r.label}`], path: `rel.${r.id}` });
    }
    for (const it of w.items || []) out.push({ names: [it.name, it.id], path: `item.${it.id}` });
    for (const e of w.entities || []) { const k = kindOf(w, e.kind); for (const kf of (k && k.fields) || []) out.push({ names: [`${e.name} ${kf.label}`, `${e.name}'s ${kf.label}`, `${e.name} ${kf.id}`], path: `ent.${e.id}.${kf.id}` }); }
    for (const sd of w.standings || []) { const who = (standerOf(w, sd.who) || { name: sd.who }).name, l = sd.label || "standing"; out.push({ names: [`${who} ${l}`, `${who}'s ${l}`], path: `stand.${sd.id}` }); }
    for (const t of out) t.lc = t.names.map(lower);
    TARGETS.set(w, out);
    return out;
  }
  const STARTS = [" ", ":", "=", "+", "-", "−", "→"], STARTS_COND = STARTS.concat(["<", ">", "!"]);
  function findTarget(world, text, cond) {
    const t = lower(text), starts = cond ? STARTS_COND : STARTS;
    let best = null;
    for (const tg of targets(world)) for (const n of tg.lc) {
      if ((t === n || starts.some((c) => t.startsWith(n + c))) && (!best || n.length > best.len)) best = { tg, len: n.length };
    }
    return best ? { slot: slot(world, best.tg.path), len: best.len } : null;
  }
  function targetByName(world, name) {
    const n = lower(name.trim());
    const tg = targets(world).find((x) => x.lc.includes(n));
    return tg ? slot(world, tg.path) : null;
  }

  /* ---------- conditions, triggers, effect lists and checks (the world's own rules) ---------- */
  const CMP = { "<=": (a, b) => a <= b, ">=": (a, b) => a >= b, "<": (a, b) => a < b, ">": (a, b) => a > b, "=": (a, b) => a === b, "==": (a, b) => a === b, "!=": (a, b) => a !== b, "is not": (a, b) => a !== b, "is": (a, b) => a === b };
  const MIND_COND = /^(.+?)\s+(knows|(?:does\s+not|doesn['’]t)\s+know)\s+(.+)$/i; /* R30 */
  /** readCond(w, text) -> { test(state) } | { error }. "Food <= 0", "at the Gate", "Lantern", "not Lantern", "fact: The seal broke". */
  function readCond(w, text) {
    const t = String(text == null ? "" : text).trim();
    let m;
    if (!t) return { error: "A condition is empty." };
    if (/^always$/i.test(t)) return { test: () => true };
    const lc = lawCond(w, t); if (lc) return lc; /* R26: "<Law> is broken" */
    const env = readEnvCond(w, t); if (env) return env; /* R27: "Weather is Storm" */
    /* R19: "knows <something>", "doesn't know <something>" and "turns since <happening> >= N". A world's own field or
       trait whose name happens to begin the same way is read as itself first. */
    if (some(w.knowledge) && (m = /^(?:(?:the party|we|everyone)\s+)?(knows?|(?:does\s+not|doesn['’]t|do\s+not|don['’]t)\s+know|not\s+knows?)\s+(.+)$/i.exec(t)) && !findTarget(w, t, true)) {
      const k = knownByName(w, m[2]), yes = /^knows?$/i.test(m[1]);
      if (!k) return { error: `Nothing called "${m[2].trim()}" can be learned in this world.` };
      return { test: (s) => !!(s.marks && s.marks.known && s.marks.known.includes(k.id)) === yes };
    }
    /* R30: "Sefa knows The Tide's Hour", "the Warden doesn't know …": what one person knows. Anything else falls through. */
    if (some(w.knowledge) && (m = MIND_COND.exec(t)) && !findTarget(w, t, true)) {
      const p = personByName(w, m[1]);
      if (p) {
        const k = knownByName(w, m[3]), yes = /^knows$/i.test(m[2]);
        if (!k) return { error: `Nothing called "${m[3].trim()}" can be learned in this world.` };
        return { test: (s) => mindKnows(s, p.id, k.id) === yes };
      }
    }
    /* R31: "Orrin wants The Lock key", "Orrin fears …", "Orrin doesn't want …": true while that motive is open */
    if (some(w.motives) && (m = MOTIVE_COND.exec(t)) && !findTarget(w, t, true)) {
      const p = personByName(w, m[1]);
      if (p) {
        if (motiveDepth) return { error: "What a motive is about, and its \"unless\", can't depend on a motive." };
        const aim = /fear/i.test(m[2]) ? "fears" : "wants", yes = /^(?:wants|fears)$/i.test(m[2]), mo = motiveByWords(w, p.id, aim, m[3]);
        if (!mo) return { error: `${p.name} has no motive "${aim} ${m[3].trim()}" in this world.` };
        return { test: (s) => (motiveState(w, mo, s) === "open") === yes };
      }
    }
    /* R24: "kept a promise to Sefa", "Mara broke a promise to Sefa", "owes a promise to Harbor Watch" (one still open) */
    if (some(w.promiseKinds) && (m = /^(?:(.+?)\s+)?(kept|broke|owes?)\s+(?:a\s+|the\s+|their\s+|its\s+)?promises?\s+to\s+(.+)$/i.exec(t)) && !findTarget(w, t, true)) {
      let by = null;
      if (m[1]) {
        if (PARTY.test(m[1].trim())) by = "";
        else { const c = byName(w.characters, m[1], (x) => x.name); if (!c) return { error: `There's no one called "${m[1].trim()}".` }; by = c.id; }
      }
      const to = promiseeByName(w, m[3]);
      if (!to) return { error: `There's no one or nowhere called "${m[3].trim()}" to be promised anything.` };
      const want = /^kept$/i.test(m[2]) ? "kept" : /^broke$/i.test(m[2]) ? "broken" : "open";
      return { test: (s) => promisesOf(w, s).some((v) => v.state === want && v.to === to.id && (by === null || v.by === by)) };
    }
    if ((m = /^turns?\s+since\s+(.+?)\s*(<=|>=|!=|==|=|<|>)\s*(\d{1,4})$/i.exec(t)) && !findTarget(w, t, true)) {
      const h = readHappening(w, m[1]);
      if (h.error) return h;
      const key = h.key, op = m[2], n = Number(m[3]);
      /* how many turns ago it last happened; a happening the world hasn't seen (since it began watching) reads as false */
      return { watch: key, test: (s) => { const at = s.marks && s.marks.time && s.marks.time[key]; return Number.isSafeInteger(at) && CMP[op]((s.turns || 0) - at, n); } };
    }
    if ((m = /^at\s+(.+)$/i.exec(t)) && some(w.places)) {
      const p = placeValue(w, m[1]);
      return p.error ? p : { test: (s) => ((s.marks && s.marks.at) || "") === p.value, place: p.value };
    }
    if ((m = /^(?:(.+?)\s+)?(?:has|have|holds?|carr(?:y|ies))\s+(.+)$/i.exec(t)) && some(w.items)) {
      const it = itemByName(w, m[2]);
      if (it) {
        if (!m[1] || /^(?:the\s+)?(?:party|we|us)$/i.test(m[1])) return { test: (s) => { const x = itemOf(s, it.id); return x.qty > 0 && !placeOf(w, x.holder || ""); } };
        const c = w.characters.find((x) => lower(x.name) === lower(m[1].trim()));
        if (!c) return { error: `There's no one called "${m[1].trim()}".` };
        return { test: (s) => { const x = itemOf(s, it.id); return x.qty > 0 && x.holder === c.id; } };
      }
    }
    if ((m = /^fact\s*[:\-–—]?\s*(.+)$/i.exec(t))) { const f = lower(m[1].trim()); return { test: (s) => s.facts.some((x) => lower(x) === f) }; }
    if ((m = /^(.+?)\s+remembers?\s*:?\s+(.+)$/i.exec(t))) {
      const who = memOwner(w, m[1]), what = lower(m[2].trim());
      if (!who) return { error: `There's no place or person called "${m[1].trim()}".` };
      return { test: (s) => memoriesOf(s, who.name).some((x) => lower(x).includes(what)) };
    }
    if ((m = /^not\s+(.+)$/i.exec(t))) {
      const sl = targetByName(w, m[1]);
      if (sl && sl.type === "boolean") return { test: (s) => sl.get(s) !== true };
    }
    const hit = findTarget(w, t, true);
    if (!hit && some(w.knowledge) && (m = MIND_COND.exec(t)) && !PARTY.test(m[1].trim()) && !/[:"“]/.test(m[1])) return { error: `There's no one called "${m[1].trim()}" to know anything.` }; /* R30 */
    if (!hit) return { error: `"${t}" isn't a condition I can read. Try "Food <= 0", "at the Gate" or "fact: …".` };
    const sl = hit.slot, rest = t.slice(hit.len).trim();
    if (!rest) return sl.type === "boolean" ? { test: (s) => sl.get(s) === true } : { error: `Say what ${sl.label} is compared with: "${sl.label} >= 3".` };
    if (!(m = /^(<=|>=|!=|==|=|<|>|is not|is)\s*(.+)$/i.exec(rest))) return { error: `"${t}" isn't a condition I can read.` };
    const op = lower(m[1]), raw = m[2].trim();
    let v;
    if (sl.type === "int" || sl.type === "number") {
      v = Number(raw.replace(/^[−–]/, "-"));
      if (!Number.isFinite(v)) return { error: `${sl.label} is compared with a number.` };
    } else {
      if (["<", "<=", ">", ">="].includes(op)) return { error: `${sl.label} isn't a number, so it can only be equal or not.` };
      const r = sl.type === "place" ? placeValue(w, raw) : parseValue({ ...sl.def, min: undefined, max: undefined }, raw);
      if (r.error) return r;
      v = r.value;
    }
    return { test: (s) => CMP[op](sl.get(s), v) };
  }
  /** A journey is a turn on which the party goes from one place to another. "every journey", "on a journey", "the party
      travels" and "on the road" all mean it, as a rule's when (the rule runs on each journey) or as an event's when (the
      event can only be drawn on the road). Arriving at the first place, from nowhere, is not a journey. */
  const JOURNEY = /^(?:(?:on|each|every)\s+(?:a\s+)?journey|(?:(?:when(?:ever)?|each time|every time)\s+)?(?:the party|the crew|anyone|someone|we)\s+(?:travels?|sets?\s+out)|on the road)$/i;
  function isJourney(when) { return JOURNEY.test(String(when == null ? "" : when).trim()); }
  /** What each journey costs in this world: the changes its journey rules make, in their own words, or "" if none. */
  function journeyCost(w) {
    return (w && w.rules || []).filter((r) => isJourney(r.when) && !(r.once && ((w.marks && w.marks.spent) || []).includes(r.id))).map((r) => String(r.then).trim()).filter(Boolean).join("; ");
  }
  /** R22: a rest is a turn on which the party stays where it is and rests ("rest", "we make camp"). "on rest", "every
      rest", "after a rest", "when the party rests" and "when we make camp" all mean it, as a rule's or a pursuit's when
      (it acts on each rest) or as an event's when (the event can only be drawn while the party rests). A world's own
      field or trait whose name reads the same is read as itself first, so no older world changes meaning. */
  const REST = /^(?:(?:on|each|every|after)\s+(?:a\s+)?(?:rest|camp)|(?:(?:when(?:ever)?|each time|every time)\s+)?(?:the party|the crew|everyone|we)\s+(?:rests?|(?:makes?|make)\s+camp|camps?))$/i;
  function isRest(when) { return REST.test(String(when == null ? "" : when).trim()); }
  const restWhen = (w, when) => isRest(when) && !findTarget(w, String(when).trim(), true);
  /** Does this world answer a rest? Only then is "rest" a verb here; anywhere else it stays the story's own words.
      R23: a world also answers a rest when a condition watches "turns since resting …" or a standing's deed is a rest. */
  function restful(w) {
    if (!w) return false;
    if ((w.rules || []).some((r) => restWhen(w, r.when)) || (w.agendas || []).some((a) => restWhen(w, a.when)) || (w.events || []).some((e) => has(e, "when") && restWhen(w, e.when))) return true;
    if ((w.markets || []).some((mk) => has(mk, "restock") && restWhen(w, mk.restock))) return true; /* R25: a market that restocks on a rest */
    if ((w.tracks || []).some((t) => has(t, "rest") || (t.on || []).some((x) => restWhen(w, x)))) return true; /* R27: a track a rest moves on */
    const restKey = (k) => k === "rest" || /^rest\./.test(k);
    if ((w.standings || []).some((sd) => (sd.deeds || []).some((d) => { const x = readDeed(w, d.on); return x.kind === "happen" && restKey(x.key); }))) return true;
    if (lawRests(w)) return true; /* R26: a law or custom whose deed is a rest */
    for (const k of watchedKeys(w)) if (restKey(k)) return true;
    return false;
  }
  /* the action: "rest", "the party rests a while", "we make camp for the night", "take a rest" */
  const REST_ACT = /^(?:(?:the party|the crew|everyone|we)\s+)?(?:rests?|takes?\s+a\s+rest|(?:makes?|make)\s+camp|camps?)(?:\s+(?:a while|for a while|awhile|for the night|the night|here|for now))?$/i;
  const restAct = (w, clause) => REST_ACT.test(String(clause).trim()) && restful(w) && !findTarget(w, String(clause).trim());
  /* R23: "rest 3", "rest for three turns", "camp for two nights". A rest lasts one turn, so that each turn's answers (its
     rules, pursuits, omens, events and standings) are drawn, named and recorded on their own; such a rest is refused with
     that reason, only in a world that answers a rest. */
  const REST_LONG = /^(?:(?:the party|the crew|everyone|we)\s+)?(?:rests?|takes?\s+a\s+rest|(?:makes?|make)\s+camp|camps?)\s+(?:for\s+)?(?:\d{1,4}|two|three|four|five|six|seven|eight|nine|ten|a few|several|many)(?:\s+(?:turns?|nights?|days?))?$/i;
  const restLong = (w, clause) => REST_LONG.test(String(clause).trim()) && restful(w) && !findTarget(w, String(clause).trim());
  /** What each rest brings in this world: the changes its rest rules make, in their own words, or "" if none. */
  function restCost(w) {
    return (w && w.rules || []).filter((r) => restWhen(w, r.when) && !(r.once && ((w.marks && w.marks.spent) || []).includes(r.id))).map((r) => String(r.then).trim()).filter(Boolean).join("; ");
  }
  /** A rule's "when": "every turn", "every 3 turns", "every journey", "on rest", "while <condition>" (each turn it holds) or "<condition>" (the turn it becomes true). */
  function readTrigger(w, when) {
    const t = String(when == null ? "" : when).trim();
    let m;
    if (/^every turn$/i.test(t)) return { kind: "every", n: 1 };
    if (isJourney(t)) return { kind: "journey" };
    if (restWhen(w, t)) return { kind: "rest" };
    if ((m = /^every\s+(\d{1,3})\s+turns$/i.exec(t))) return Number(m[1]) >= 1 ? { kind: "every", n: Number(m[1]) } : { error: "Every 1 turn or more." };
    if ((m = /^while\s+(.+)$/i.exec(t))) { const c = readCond(w, m[1]); return c.error ? c : { kind: "while", cond: c }; }
    const c = readCond(w, t);
    return c.error ? c : { kind: c.now ? "while" : "edge", cond: c }; /* R26: "<Law> is broken" acts each turn it is broken */
  }
  /** An effect list for a rule, an event or a choice: clauses joined by ";", each a change or "fact: …". */
  function readList(w, text, opts = {}) {
    const list = [];
    for (const raw of String(text == null ? "" : text).split(/\s*;\s*/)) {
      const c = raw.trim().replace(/[.!]$/, "").trim();
      if (!c) continue;
      let m;
      if ((m = /^fact\s*[:\-–—]\s*(.+)$/i.exec(c))) {
        const f = m[1].trim();
        if (!okText(f, LIMITS.fact)) return { error: `A fact is limited to ${LIMITS.fact} plain characters.` };
        list.push({ fact: f }); continue;
      }
      const om = readOmen(w, c);
      if (om) { if (om.error) return om; list.push({ omen: om }); continue; }
      const mem = readMemory(w, c);
      if (mem) { if (mem.error) return mem; list.push({ fact: mem.fact }); continue; }
      const ln = readLearn(w, c);
      if (ln) { if (ln.error) return ln; list.push(ln.who ? { learn: ln.id, who: ln.who } : { learn: ln.id }); continue; }
      const tl = readTell(w, c); /* R30: a telling is a turn's own action, never the world's script */
      if (tl) return { error: tl.error || TELL_NOW };
      const pr = readPromise(w, c);
      if (pr) {
        if (opts.inPromise) return { error: "Keeping or breaking a promise can't make another promise." };
        if (pr.error) return pr;
        list.push({ promise: pr }); continue;
      }
      const env = readEnvEffect(w, c); /* R27: "advance Tide", "Weather turns to Storm" */
      if (env) { if (env.error) return env; list.push({ env }); continue; }
      const e = readEffect(w, c);
      if (!e) return { error: `"${c}" isn't a change I can read.` };
      if (e.error) return e;
      if (e.op.kind === "set") { const r = e.op.slot.parse(e.op.raw); if (r.error) return r; }
      list.push({ op: e.op });
    }
    return { list };
  }
  /** A check: "Wits vs 12" (the best of the party, or the one named), "Mara Wits vs 12", or a world number "Hull vs 10". */
  function readCheck(w, text) {
    const m = /^(.+?)\s+(?:vs\.?|against|dc)\s*(\d{1,4})$/i.exec(String(text == null ? "" : text).trim());
    if (!m) return { error: `A check reads like "Wits vs 12".` };
    const name = m[1].trim(), vs = Number(m[2]);
    const sl = targetByName(w, name);
    if (sl) return sl.type === "int" ? { slot: sl, vs } : { error: `${sl.label} isn't a whole number, so it can't be checked.` };
    const cf = (w.charFields || []).find((x) => lower(x.label) === lower(name) || x.id === lower(name));
    if (cf) return cf.type === "int" ? { stat: cf, vs } : { error: `${cf.label} isn't a whole number, so it can't be checked.` };
    return { error: `There's no stat called "${name}".` };
  }

  /** A happening whose time a world can keep: "arriving at <place>", "leaving <place>", "learning <something>",
      "completing <quest>", "losing <quest>", "<quest> opened", an event's title, or (R23) "resting" / "resting at <place>".
      -> { key } | { error } */
  /* who was told and what, in a telling's deed or happening: a person, "the party" (R33, only where something is
     tellable: "@") or "anyone" ("*"); something to learn or "anything" ("*") */
  function tellWhom(w, who, what) {
    const anyone = /^(?:anyone|anybody|someone|somebody)$/i.test(who.trim()), party = tellableAny(w) && PARTY.test(who.trim());
    const p = anyone || party ? null : personByName(w, who);
    if (!anyone && !party && !p) return { error: `There's no one called "${who.trim()}" to be told anything.` };
    const anything = /^(?:anything|something)$/i.test(what.trim()), k = anything ? null : knownByName(w, what);
    if (!anything && !k) return { error: `Nothing called "${what.trim()}" can be learned in this world.` };
    return { to: anyone ? "*" : party ? "@" : p.id, what: k ? k.id : "*" };
  }
  const REST_HAPPENING = /^(?:resting|camping|making camp|(?:a|the(?:\s+last)?)\s+rest)(?:\s+(?:at|in)\s+(.+))?$/i;
  function readHappening(w, text) {
    const t = String(text == null ? "" : text).trim();
    let m;
    const quest = (name, key, need) => { const q = questByTitle(w, name); if (!q) return { error: `There's no quest called "${name.trim()}".` };
      if (need && !has(q, need)) return { error: `${q.title} has no ${need === "opens" ? "chance to wait for" : "way to be lost"}.` }; return { key: `${key}.${q.id}` }; };
    if ((m = /^(?:arriving|arrival|coming)\s+(?:at|to|in)\s+(.+)$/i.exec(t)) && some(w.places)) { const p = placeValue(w, m[1]); return p.error ? p : { key: "arrive." + p.value }; }
    if ((m = /^(?:leaving|departing(?:\s+from)?)\s+(.+)$/i.exec(t)) && some(w.places)) { const p = placeValue(w, m[1]); return p.error ? p : { key: "leave." + p.value }; }
    if ((m = /^(?:learning|discovering)\s+(.+)$/i.exec(t)) && some(w.knowledge)) { const k = knownByName(w, m[1]); return k ? { key: "known." + k.id } : { error: `Nothing called "${m[1].trim()}" can be learned in this world.` }; }
    if ((m = /^(?:completing|finishing)\s+(.+)$/i.exec(t))) return quest(m[1], "done");
    if ((m = /^losing\s+(.+)$/i.exec(t))) return quest(m[1], "lost", "closes");
    if ((m = /^(?:the chance of|opening)\s+(.+)$/i.exec(t))) return quest(m[1], "opened", "opens");
    if ((m = /^(.+?)\s+(?:was\s+)?(done|completed|complete|finished|lost|opened)$/i.exec(t)) && questByTitle(w, m[1])) {
      const v = lower(m[2]);
      return quest(m[1], v === "lost" ? "lost" : v === "opened" ? "opened" : "done", v === "lost" ? "closes" : v === "opened" ? "opens" : null);
    }
    const ev = eventByTitle(w, t) || ((m = /^(.+?)\s+(?:happened|happening|came)$/i.exec(t)) && eventByTitle(w, m[1]));
    if (ev) return { key: "event." + ev.id };
    if (some(w.laws) && (m = /^(?:breaking|the breaking of|a breach of)\s+(.+)$/i.exec(t)) && lawByName(w, m[1])) return { key: "law." + lawByName(w, m[1]).id }; /* R26 */
    /* R33: "telling Sefa about The Wreck", "telling the party about …", "telling anyone about anything", read after an
       event's own title so no older world changes meaning */
    if (some(w.knowledge) && (m = /^telling\s+(.+?)\s+about\s+(.+)$/i.exec(t))) {
      const tw = tellWhom(w, m[1], m[2]);
      return tw.error ? tw : { key: `tell.${tw.to}.${tw.what}` };
    }
    /* R23: "resting" (anywhere) or "resting at <place>", read after an event's own title so no older world changes meaning */
    if ((m = REST_HAPPENING.exec(t))) {
      if (!m[1]) return { key: "rest" };
      if (some(w.places)) { const p = placeValue(w, m[1]); return p.error || !p.value ? p.error ? p : { error: "Say which place the party rests at." } : { key: "rest." + p.value }; }
    }
    return { error: `"${t}" isn't something whose time this world keeps. Try "arriving at <place>", "completing <quest>", "learning <something>", "resting" or an event's title.` };
  }
  /** "learn <something>" in a rule, an event, a choice, a pursuit or a foretold change. -> { id, name } | { error } | null */
  function readLearn(w, clause) {
    if (!some(w.knowledge)) return null;
    const t = String(clause == null ? "" : clause).trim();
    let m = /^(?:learn|discover|uncover)\s*:?\s+(.+)$/i.exec(t), who = null;
    if (!m) {
      /* R30: "Sefa learns The Tide's Hour" (one person), "the party learns …" (the party, as "learn …") */
      const n = /^(.+?)\s+(?:learns?|discovers?|uncovers?)\s*:?\s+(.+)$/i.exec(t);
      if (!n || findTarget(w, t)) return null;
      if (!PARTY.test(n[1].trim())) { who = personByName(w, n[1]); if (!who) return null; }
      m = [n[0], n[2]];
    }
    const k = knownByName(w, m[1]);
    if (!k) return { error: `Nothing called "${m[1].trim()}" can be learned in this world.` };
    return who ? { id: k.id, name: k.name, who: who.id, whoName: who.name } : { id: k.id, name: k.name };
  }
  /** A deed a standing answers to, read from what a turn actually recorded. -> { kind, ... } | { error } */
  function readDeed(w, text) {
    const t = String(text == null ? "" : text).trim().replace(/[.!]$/, "").trim();
    let m;
    if ((m = /^(?:taking|stealing|looting)\s+(?:(.+?)\s+)?from\s+(.+)$/i.exec(t)) && some(w.places)) {
      const p = placeValue(w, m[2]);
      if (p.error || !p.value) return p.error ? p : { error: "Say which place it's taken from." };
      if (!m[1] || /^(?:anything|something|things|goods)$/i.test(m[1])) return { kind: "take", place: p.value };
      const it = itemByName(w, m[1]);
      return it ? { kind: "take", place: p.value, item: it.id } : { error: `There's no item called "${m[1].trim()}".` };
    }
    if ((m = /^choosing\s+(.+)$/i.exec(t))) {
      const label = bareName(m[1]);
      if (!(w.events || []).some((e) => (e.choices || []).some((c) => lower(c.label) === label))) return { error: `No event offers the choice "${m[1].trim()}".` };
      return { kind: "choose", label };
    }
    if (some(w.knowledge) && (m = /^telling\s+(.+?)\s+about\s+(.+)$/i.exec(t))) { /* R30; R33: "telling the party about …" */
      const tw = tellWhom(w, m[1], m[2]);
      return tw.error ? tw : { kind: "tell", to: tw.to === "*" ? "" : tw.to, what: tw.what === "*" ? "" : tw.what };
    }
    if ((m = /^(.+?)\s+remembers?(?:\s*:?\s+(.+))?$/i.exec(t))) {
      const who = memOwner(w, m[1]);
      if (!who) return { error: `There's no place or person called "${m[1].trim()}" to remember anything.` };
      return { kind: "memory", who: who.name, words: m[2] ? lower(m[2].trim()) : "" };
    }
    const h = readHappening(w, t);
    if (!h.error) return { kind: "happen", key: h.key };
    return { error: `"${t}" isn't a deed this world can notice. Try "taking from <place>", "<place> remembers <words>", "choosing <choice>", "completing <quest>", "losing <quest>", "arriving at <place>", "leaving <place>", "learning <something>" or "resting at <place>".` };
  }
  /* Did a happening take place between two states of one turn? (an event, by the list of events drawn in between) */
  const markIn = (s, k, id) => !!(s.marks && s.marks[k] && s.marks[k].includes(id));
  function happened(key, a, b, drawn, rested, told) {
    const at = (s) => (s.marks && s.marks.at) || "";
    if (key.startsWith("tell.")) { /* R33: a telling, only from the tellings this turn actually made */
      const [, to, what] = key.split(".");
      return (told || []).some((x) => (to === "*" || (to === "@" ? !!x.party : !x.party && x.to === to)) && (what === "*" || x.id === what));
    }
    /* R23: a rest takes place only on a turn whose action was a rest (never by a hand edit), at where the party is */
    if (key === "rest") return !!rested;
    if (key.startsWith("rest.")) return !!rested && at(b) === key.slice(5);
    if (key.startsWith("law.")) return lawBroke(a, b, key.slice(4)); /* R26: a breach, read from the record */
    const m = /^(done|lost|opened|known|event|arrive|leave)\.(.+)$/.exec(key), id = m[2];
    if (m[1] === "event") return (drawn || []).includes(id);
    if (m[1] === "arrive") return at(b) === id && at(a) !== id;
    if (m[1] === "leave") return at(a) === id && at(b) !== id;
    return markIn(b, m[1], id) && !markIn(a, m[1], id);
  }
  const andList = (xs) => (xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]);
  /** Why a deed counts this turn, in words, or null when it wasn't done between `a` and `b`. Only recorded things count:
      an item that left a place, a memory written, the answer given, a mark set, an arrival or a departure. */
  function deedCause(w, deed, a, b, factsFrom, picked, drawn, rested, told) {
    if (deed.kind === "tell") { /* R30: the tellings the turn's action recorded */
      const hit = (told || []).filter((x) => (!deed.to || (deed.to === "@" ? !!x.party : !x.party && x.to === deed.to)) && (!deed.what || x.id === deed.what));
      return hit.length ? andList(hit.map((x) => `${x.by ? x.byName : "the party"} told ${x.toName} about ${x.name}`)) : null;
    }
    if (deed.kind === "take") {
      const gone = (w.items || []).filter((it) => {
        if (deed.item && it.id !== deed.item) return false;
        const x = itemOf(a, it.id), y = itemOf(b, it.id);
        return x.qty > 0 && x.holder === deed.place && y.qty > 0 && !placeOf(w, y.holder || "");
      }).map((it) => `the ${it.name}`);
      return gone.length ? `${andList(gone)} ${gone.length > 1 ? "were" : "was"} taken from ${placeOf(w, deed.place).name}` : null;
    }
    if (deed.kind === "memory") {
      const head = lower(deed.who) + " remembers: ";
      const hit = b.facts.slice(factsFrom).find((f) => lower(f).startsWith(head) && lower(f).slice(head.length).includes(deed.words));
      return hit ? hit.replace(/[.!]$/, "") : null;
    }
    if (deed.kind === "choose") return picked && lower(picked) === deed.label ? `the party chose “${picked}”` : null;
    if (!happened(deed.key, a, b, drawn, rested)) return null;
    if (deed.key === "rest") return "the party rested";
    const [kind, id] = deed.key.split(/\.(.+)/);
    const q = (w.quests || []).find((x) => x.id === id), p = placeOf(w, id), e = (w.events || []).find((x) => x.id === id);
    switch (kind) {
      case "done": return `${q.title} was completed`;
      case "lost": return `the chance of ${q.title} was lost`;
      case "opened": return `the chance of ${q.title} came`;
      case "known": return `the party learned ${knowledgeOf(w, id).name}`;
      case "arrive": return `the party came to ${p.name}`;
      case "leave": return `the party left ${p.name}`;
      case "rest": return `the party rested at ${p.name}`;
      case "law": return `${lawOf(w, id).name} was broken`; /* R26 */
      default: return `${e.title} happened`;
    }
  }
  /** The happenings this world's conditions watch, so only those are given a time. Read fresh from the definition. */
  function watchedKeys(w) {
    const out = new Set(), see = (r) => { if (r && r.watch) out.add(r.watch); if (r && r.cond && r.cond.watch) out.add(r.cond.watch); };
    try {
      for (const r of w.rules || []) see(readTrigger(w, r.when));
      for (const a of w.agendas || []) { see(readTrigger(w, a.when)); if (has(a, "until")) see(readCond(w, a.until)); }
      for (const e of w.events || []) if (has(e, "when") && !isJourney(e.when) && !restWhen(w, e.when)) see(readCond(w, e.when));
      for (const q of w.quests || []) for (const k of ["goal", "opens", "closes"]) if (has(q, k)) see(readCond(w, q[k]));
      for (const k of w.knowledge || []) if (has(k, "learned")) see(readCond(w, k.learned));
      for (const c of w.presentation || []) if (!/^always$/i.test(c.when)) see(readCond(w, c.when));
      for (const mk of w.markets || []) { if (has(mk, "restock")) see(readTrigger(w, mk.restock)); for (const pr of mk.prices || []) see(readCond(w, pr.when)); }
      for (const l of w.laws || []) if (has(l, "witness")) see(readCond(w, l.witness)); /* R26 */
      for (const mo of w.motives || []) { see(motiveGoal(w, mo)); if (has(mo, "unless")) see(motiveUnless(w, mo)); if (has(mo, "when")) see(readTrigger(w, mo.when)); } /* R31 */
    } catch (_) { /* a damaged script is reported by validation */ }
    return out;
  }
  /* a world keeps time only for what it watches: after a definition change, times nobody reads any more are let go */
  function pruneTime(w) {
    const t = w.marks && w.marks.time;
    if (!t) return;
    const watch = watchedKeys(w), keep = {};
    for (const k of Object.keys(t)) if (watch.has(k)) keep[k] = t[k];
    w.marks = { ...w.marks, time: keep }; settle(w);
  }

  /* ---------- R24 promises: what the party (or one of its people) gives its word to do ----------
     A world allows promises only once its author defines at least one kind of promise (promiseKinds: [{ id, name,
     kept?, broken?, text? }]); "kept" and "broken" are effect lists in the world's own grammar, where "{to}" stands for
     the one promised and "{by}" for the one who promised. Nothing else happens when a promise is kept or broken: the
     engine never invents a consequence. A promise made in play is recorded in marks.vows as one string per promise,
     "<state>|<due>|<kind>|<by>|<to>|<condition>|<words>" (state "open", "kept@<turn>" or "broken@<turn>"; by is "" for
     the party), so it previews, commits, undoes, replays, branches and verifies like any change. Each turn an open
     promise whose condition holds is kept; one whose due turn ends without it is broken; either way a beat names the
     cause and the kind's own consequences run. */
  const kindOfPromise = (w, id) => (w.promiseKinds || []).find((k) => k.id === id) || null;
  const promiseeOf = (w, id) => (w.characters || []).find((c) => c.id === id) || placeOf(w, id) || (w.entities || []).find((e) => e.id === id) || null;
  const PARTY = /^(?:the party|the crew|we|us|i|everyone|all of us)$/i;
  function promiseeByName(w, raw) {
    const t = String(raw == null ? "" : raw).trim();
    if (!t) return null;
    const c = byName(w.characters, t, (x) => x.name);
    if (c) return c;
    const p = some(w.places) ? placeValue(w, t) : { error: true };
    if (!p.error && p.value) return placeOf(w, p.value);
    return byName(w.entities, t, (x) => x.name);
  }
  const VOW = /^(open|kept@(-?\d{1,7})|broken@(-?\d{1,7}))\|(-?\d{1,7})\|([a-z0-9-]{1,64})\|([a-z0-9-]{0,64})\|([a-z0-9-]{1,64})\|([^|\n]{1,200})\|([^|\n]{1,200})$/;
  /** readVow(w, value, strict) -> { state, at, due, kind, by, to, cond, words } | { error }. Strict also checks that an
      open promise still reads against this world: its kind, who made it, who is owed it, its condition, its consequences. */
  function readVow(w, value, strict) {
    const m = VOW.exec(String(value == null ? "" : value));
    if (!m) return { error: "A promise is damaged." };
    const state = m[1] === "open" ? "open" : m[1].startsWith("kept") ? "kept" : "broken";
    const v = { state, at: m[2] !== undefined ? Number(m[2]) : m[3] !== undefined ? Number(m[3]) : null, due: Number(m[4]), kind: m[5], by: m[6], to: m[7], cond: m[8], words: m[9] };
    if (!strict || state !== "open") return v;
    const k = kindOfPromise(w, v.kind), to = promiseeOf(w, v.to);
    if (!k) return { error: "A promise still open is of a kind this world no longer has." };
    if (v.by && !(w.characters || []).some((c) => c.id === v.by)) return { error: "A promise still open was made by someone who isn't in the world." };
    if (!to) return { error: "A promise still open is owed to someone or somewhere that isn't in the world." };
    const c = vowCond(w, v.cond);
    if (c.error) return { error: `The promise to ${to.name} (${v.words}) can't be checked any more: ${c.error}` };
    const q = vowConsequences(w, k, v);
    return q.error ? q : v;
  }
  /* what keeps a promise: an ordinary condition, read now; how long ago something happened can't be promised */
  function vowCond(w, text) {
    if (!okText(text, 200) || /[|\n]/.test(text)) return { error: "A promise's condition is limited to 200 plain characters." };
    const c = readCond(w, text);
    if (c.error) return c;
    if (c.watch) return { error: "A promise can't be held to how long ago something happened." };
    return c;
  }
  /** The kind's consequences for one promise, with {to} and {by} named. -> { kept, broken } (texts, "" when none) | { error } */
  function vowConsequences(w, k, v) {
    const out = { kept: "", broken: "" }, to = promiseeOf(w, v.to), by = v.by ? (w.characters || []).find((c) => c.id === v.by) : null;
    for (const x of ["kept", "broken"]) {
      if (!has(k, x)) continue;
      if (/\{by\}/.test(k[x]) && !by) return { error: `${k.name} names who made the promise ({by}), so say who promises: "Mara promises ${to ? to.name : "…"} to …".` };
      const text = k[x].replace(/\{to\}/g, to ? to.name : "").replace(/\{by\}/g, by ? by.name : "");
      const r = readList(w, text, { inPromise: true });
      if (r.error) return { error: `When ${k.name} is ${x === "kept" ? "kept" : "broken"}${to ? ` (to ${to.name})` : ""}: ${r.error}` };
      out[x] = text;
    }
    return out;
  }
  /* what the words promise, as a condition in the world's own terms */
  function vowGoal(w, mode, what, to) {
    const tryCond = (cond) => { const c = vowCond(w, cond); return c.error ? c : { cond }; };
    if (/^that$/i.test(mode)) { const r = tryCond(what); return r.error ? { error: `"${what}" isn't something this world can check: ${r.error}` } : r; }
    let m, cond = null;
    if ((m = /^(?:bring|give|return|deliver|hand(?:\s+over)?|carry)\s+(?:back\s+)?(.+?)(?:\s+(?:back\s+)?to\s+(.+))?$/i.exec(what)) && some(w.items)) {
      const it = itemByName(w, m[1]);
      if (it) {
        const named = m[2] && !/^(?:them|him|her|it)$/i.test(m[2].trim()) ? m[2].trim() : null;
        const who = named ? byName(w.characters, named, (c) => c.name) : (w.characters || []).find((c) => c.id === to.id) || null;
        if (!who) return { error: named ? `There's no one called "${named}" to bring the ${it.name} to.` : `${to.name} can't hold the ${it.name}, so say who should have it: "to bring the ${it.name} to <name>".` };
        cond = `${who.name} has ${it.name}`;
      }
    }
    if (!cond && (m = /^(?:come|go|return|travel|get|sail|be|meet\s+(?:them|him|her))\s+(?:back\s+)?(?:to|at|in)\s+(.+)$/i.exec(what)) && some(w.places)) {
      const p = placeValue(w, m[1]);
      if (!p.error && p.value) cond = `at ${placeOf(w, p.value).name}`;
    }
    if (!cond && (m = /^(?:learn|discover|uncover|find out)\s+(.+)$/i.exec(what)) && some(w.knowledge)) { const k = knownByName(w, m[1]); if (k) cond = `knows ${k.name}`; }
    if (!cond && !vowCond(w, what).error) cond = what;
    if (!cond) return { error: `"${what}" isn't something this world can check, so it can't be promised. Try "to bring the <item> to <name>", "to come to <place>", "to learn <something>" or "that <condition>".` };
    return tryCond(cond);
  }
  const PROMISE = /^(?:(.+?)\s+)?(?:promises?|swears?|vows?)\s+(?:to\s+)?(.+?)\s+(to|that)\s+(.+?)\s+(?:by\s+(?:the\s+end\s+of\s+)?turn\s+(\d{1,5})|(?:with)?in\s+(\d{1,3})\s+turns?)(?:\s+as\s+(?:an?\s+|the\s+)?(.+?))?$/i;
  /** readPromise(w, "Mara promises Sefa to bring the Ledger page by turn 6") -> { kind, by, to, cond, words, due } |
      { error } | null (not a promise, or a world that doesn't allow them). Every name, the condition and the kind's
      consequences are read against the world, so a promise to no one, or of something the world can't check, is refused. */
  function readPromise(w, clause) {
    if (!w || !some(w.promiseKinds)) return null;
    const t = String(clause == null ? "" : clause).trim().replace(/[.!]$/, "").trim();
    const m = PROMISE.exec(t);
    if (!m) {
      /* "Mara promises Sefa to bring the Ledger page", with no turn: a promise the world could never call broken */
      const n = /^(?:(.+?)\s+)?(?:promises?|swears?|vows?)\s+(?:to\s+)?(.+?)\s+(?:to|that)\s+\S/i.exec(t);
      if (n && (!n[1] || PARTY.test(n[1].trim()) || byName(w.characters, n[1], (x) => x.name)) && promiseeByName(w, n[2])) return { error: "Say when the promise is due: add “by turn N” or “within N turns”." };
      return null;
    }
    let by = "";
    if (m[1] && !PARTY.test(m[1].trim())) {
      const c = byName(w.characters, m[1], (x) => x.name);
      if (!c) return { error: `There's no one called "${m[1].trim()}" to make that promise.` };
      by = c.id;
    }
    const to = promiseeByName(w, m[2]);
    if (!to) return { error: `There's no one or nowhere called "${m[2].trim()}" to promise.` };
    if (to.id === by) return { error: "A promise is made to someone else." };
    const kind = m[7] ? byName(w.promiseKinds, m[7], (k) => k.name) : w.promiseKinds[0];
    if (!kind) return { error: `This world has no kind of promise called "${m[7].trim()}".` };
    const what = m[4].trim(), words = `${lower(m[3])} ${what}`;
    if (!okText(words, 200) || /[|]/.test(words)) return { error: "A promise is limited to 200 plain characters." };
    const goal = vowGoal(w, m[3], what, to);
    if (goal.error) return goal;
    const due = m[5] ? { abs: Number(m[5]) } : { in: Number(m[6]) };
    if (due.in !== undefined && (due.in < 1 || due.in > MAX_AHEAD)) return { error: `A promise can be due 1 to ${MAX_AHEAD} turns ahead.` };
    const v = { kind: kind.id, by, to: to.id, cond: goal.cond, words, due };
    const q = vowConsequences(w, kind, v);
    return q.error ? q : v;
  }
  const vowNo = (id) => { const m = /^v(\d+)-(\d+)$/.exec(id); return m ? [Number(m[1]), Number(m[2])] : [0, 0]; };
  const vowOrder = (a, b) => { const x = vowNo(a), y = vowNo(b); return x[0] - y[0] || x[1] - y[1] || (a < b ? -1 : a > b ? 1 : 0); };
  /** promisesOf(world, state?) -> every promise the state records, oldest first, with names for people:
      [{ id, state, at, due, in, kind, kindName, by, who, to, toName, cond, words }] */
  function promisesOf(w, s) {
    s = s || w;
    const vows = (s && s.marks && s.marks.vows) || {};
    return Object.keys(vows).sort(vowOrder).map((id) => {
      const v = readVow(w, vows[id]);
      if (v.error) return null;
      const k = kindOfPromise(w, v.kind), to = promiseeOf(w, v.to), by = v.by ? (w.characters || []).find((c) => c.id === v.by) : null;
      return { id, ...v, in: v.due - ((s && s.turns) || 0), kindName: k ? k.name : "promise", who: v.by ? (by ? by.name : "someone") : "the party", toName: to ? to.name : "someone" };
    }).filter(Boolean);
  }
  /* a definition change can't take away what an open promise still needs: who made it, who is owed it, its kind */
  function vowHold(before, next) {
    for (const v of promisesOf(before)) {
      if (v.state !== "open") continue;
      if (!kindOfPromise(next, v.kind)) return `A promise of the kind ${v.kindName} is still open (${v.who} to ${v.toName}: ${v.words}). It has to be kept or broken first.`;
      if (v.by && !(next.characters || []).some((c) => c.id === v.by)) return `${v.who} still owes ${v.toName} a promise (${v.words}). It has to be kept or broken first.`;
      if (!promiseeOf(next, v.to)) return `${v.toName} is still owed a promise (${v.words}). It has to be kept or broken first.`;
    }
    return null;
  }
  /* ---------- R25 Trade: what a place or a codex entry offers and wants, priced in the world's own things ----------
     A world opts in with markets: [{ id, who, text?, goods: [good], restock?, prices?: [shift] }]. Nothing is built in:
     there is no currency, no shop and no price until an author writes one, and a world without markets reads, plays
     and hashes exactly as before.
       who    a place, or a codex entry (a merchant, a guild); an entry trades where it is.
       good   { id, what, side, price, in, stock?, max? }: what changes hands (a world number such as "Lamp oil" or
              "Favours", or an item, by its path: a field id or "item.<id>"), "offers" (the party buys it) or "wants"
              (the party sells it), the price per one in another of the world's own numbers or items ("in"), and
              optionally how many it has left to trade (stock, path "stock.<good>") and what a restock fills it to (max).
       restock  when stock refills to max: any trigger a rule takes ("every 3 turns", "on rest", "Market standing >= 2").
       prices   shifts the author writes, never assumed: { by, when, side?, what? } ("price -1 when Market standing >= 2").
     A trade is the party's own action ("buy Lamp oil at the Market", "sell the Ledger page", "trade 2 Coin for Lamp oil"),
     checked against the world as it stands: the party must be where the market is, able to pay, the good must be dealt
     there and in stock. Each trade is ordinary recorded changes with a "trade" beat that names it and its price. */
  const TRADE = { markets: 24, goods: 12, prices: 8, qty: 99 };
  const TRADE_NOW = "A trade is something the party does itself, now, where a market is, so it can't be foretold or left to a roll.";
  const SIDES = ["offers", "wants"];
  const marketOf = (w, who) => (w.markets || []).find((mk) => mk.who === who) || null;
  const traderOf = (w, id) => placeOf(w, id) || (w.entities || []).find((e) => e.id === id) || null;
  const traderName = (w, mk) => (traderOf(w, mk.who) || { name: mk.who }).name;
  function traderByName(w, name) {
    const t = String(name == null ? "" : name).trim();
    if (!t) return null;
    const p = some(w.places) ? placeValue(w, t) : { error: true };
    if (!p.error && p.value) return placeOf(w, p.value);
    return byName(w.entities, t, (e) => e.name);
  }
  /** Where a market trades: its own place, or the place of the codex entry that keeps it ("" if it is nowhere). */
  function marketPlace(w, mk) {
    if (placeOf(w, mk.who)) return mk.who;
    const e = (w.entities || []).find((x) => x.id === mk.who);
    return (e && e.place) || "";
  }
  /** The markets the party can trade with in a state: those where it is, or in a world with no places, every one. */
  function marketsHere(w, s) {
    const at = (s.marks && s.marks.at) || "";
    return (w.markets || []).filter((mk) => (some(w.places) ? !!at && marketPlace(w, mk) === at : true));
  }
  /* what can change hands: a world number (int or number) or an item, by its path */
  function countSlot(w, path) {
    if (typeof path !== "string") return null;
    const f = w.fields.find((x) => x.id === path);
    if (f) return f.type === "int" || f.type === "number" ? slot(w, path) : null;
    return /^item\./.test(path) ? slot(w, path) : null;
  }
  function countByName(w, name) {
    const raw = String(name == null ? "" : name).trim().replace(/^(?:an?|the|some|my|our|their)\s+/i, "").trim();
    if (!raw) return null;
    if (countSlot(w, raw)) return raw;
    const find = (n) => {
      const f = w.fields.find((x) => (x.type === "int" || x.type === "number") && (lower(x.label) === lower(n) || x.id === lower(n)));
      if (f) return f.id;
      const it = itemByName(w, n);
      return it ? "item." + it.id : null;
    };
    return find(raw) || (/[^s]s$/i.test(raw) ? find(raw.slice(0, -1)) : null);
  }
  const countName = (w, path) => { const sl = countSlot(w, path); return sl ? sl.label : path; };
  const amountOf = (w, n, path) => `${n} ${countName(w, path)}`;
  /** How much of a thing the party has to trade with: a world number's value, or an item it carries (not one lying somewhere). */
  function partyHas(w, s, path) {
    const sl = countSlot(w, path);
    if (!sl) return 0;
    if (sl.item) { const it = itemOf(s, sl.item); return it.qty > 0 && !placeOf(w, it.holder || "") ? it.qty : 0; }
    return sl.get(s);
  }
  function goodOf(w, id) {
    for (const mk of w.markets || []) for (const g of mk.goods || []) if (g.id === id) return { mk, g };
    return null;
  }
  function stockSlot(w, path, id) {
    const hit = goodOf(w, id);
    if (!hit || !has(hit.g, "stock")) return null;
    const { mk, g } = hit, label = `${traderName(w, mk)} ${countName(w, g.what)} ${g.side === "offers" ? "for sale" : "wanted"}`;
    const def = { id: "stock", label, type: "int", default: 0, min: 0, max: has(g, "max") ? g.max : LIMITS.itemQty };
    const find = (s) => s.markets.find((x) => x.id === mk.id).goods.find((x) => x.id === g.id);
    return { path, label, type: "int", def, good: g.id, parse: (raw) => parseValue(def, raw), get: (s) => find(s).stock, set: (s, v) => { find(s).stock = v; } };
  }
  /** The price of one, in a state: the author's price moved by each of the market's own shifts whose condition holds. */
  function priceOf(w, s, mk, g) {
    let p = g.price;
    const why = [];
    for (const pr of mk.prices || []) {
      if ((pr.side && pr.side !== g.side) || (pr.what && pr.what !== g.what)) continue;
      const c = readCond(w, pr.when);
      if (c.error || !c.test(s)) continue;
      p += pr.by;
      why.push(`${Math.abs(pr.by)} ${pr.by < 0 ? "less" : "more"} while ${pr.when}`);
    }
    return { price: Math.max(0, p), base: g.price, why };
  }
  /* ---- reading a trade ---- */
  const COUNT_WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const TRADE_VERB = /^(?:buy|purchase|sell|trade|swap|barter)\s+\S/i;
  /** Is this clause a trade in this world? Only a world with a market reads one; anywhere else "buy" keeps its old meaning. */
  const tradeClause = (w, clause) => !!w && some(w.markets) && TRADE_VERB.test(String(clause).trim()) && !findTarget(w, String(clause).trim());
  /* "2 Lamp oil", "the Ledger page", "a Rope" -> { path, n, said } (said: the count was written) */
  function readLot(w, text) {
    const t = String(text == null ? "" : text).trim();
    const whole = countByName(w, t);
    if (whole) return { path: whole, n: 1, said: false };
    const m = /^(\d{1,4}|an?|one|two|three|four|five|six|seven|eight|nine|ten)\s+(.+)$/i.exec(t);
    const path = m && countByName(w, m[2]);
    if (path) {
      const n = /^\d/.test(m[1]) ? Number(m[1]) : COUNT_WORDS[lower(m[1])];
      return n >= 1 && n <= TRADE.qty ? { path, n, said: /^\d|^(?:one|two|three|four|five|six|seven|eight|nine|ten)$/i.test(m[1]) } : { error: `Trade 1 to ${TRADE.qty} at a time.` };
    }
    return { error: `There's nothing called "${t.replace(/^(?:an?|the|some)\s+/i, "")}" in this world to trade.` };
  }
  /** readTrade(w, clause) -> null (not a trade in this world) | { error } | { verb: "buy" | "sell" | "trade", lot | give & take, where? } */
  function readTrade(w, clause) {
    if (!tradeClause(w, clause)) return null;
    const t = String(clause).trim().replace(/[.!]$/, "").trim();
    let body = t, where = null, named = "", head = "";
    /* "… at the Market", "… from Oska", "… to the Guild", "… with Oska": the last such phrase that names a place or a codex entry */
    const re = /\s+(?:at|from|to|with|in)\s+/gi, cuts = [];
    let m;
    while ((m = re.exec(t))) cuts.push({ i: m.index, j: m.index + m[0].length });
    for (let k = cuts.length - 1; k >= 0; k--) {
      const who = traderByName(w, t.slice(cuts[k].j));
      if (who) { where = who; body = t.slice(0, cuts[k].i); break; }
      if (!named) { named = t.slice(cuts[k].j); head = t.slice(0, cuts[k].i); }
    }
    const verb = lower(/^\S+/.exec(body)[0]), rest = body.replace(/^\S+\s+/, "");
    /* "buy Lamp oil at Nowhere": the good reads, so it is the market that isn't there */
    const noMarket = () => named && !where && !readLot(w, head.replace(/^\S+\s+/, "").replace(/^.*?\s+for\s+/i, "")).error;
    let out;
    if (verb === "buy" || verb === "purchase" || verb === "sell") {
      const r = readLot(w, rest);
      if (r.error) return noMarket() ? { error: `There's no place or codex entry called "${named}" to trade with.` } : r;
      out = { verb: verb === "sell" ? "sell" : "buy", lot: r };
    } else {
      const f = /^(.+?)\s+for\s+(.+)$/i.exec(rest);
      if (!f) return { error: `Say what is traded for what: "trade 2 Coin for Lamp oil".` };
      const give = readLot(w, f[1]), take = readLot(w, f[2]);
      if (give.error) return give;
      if (take.error) return noMarket() ? { error: `There's no place or codex entry called "${named}" to trade with.` } : take;
      out = { verb: "trade", give, take };
    }
    if (where) out.where = { id: where.id, name: where.name };
    return out;
  }
  /** dealOf(w, s, trade) -> { error } | { mk, g, n, total, pr, buying }: which good of which market the trade is, checked
      against the state (where the party is, what it has, what is left). Bounds on what the party receives are checked
      when the changes are made. */
  function dealOf(w, s, tr) {
    const here = marketsHere(w, s);
    let pool;
    if (tr.where) {
      const mk = marketOf(w, tr.where.id);
      if (!mk) return { error: `${tr.where.name} doesn't trade.` };
      if (!here.includes(mk)) {
        const at = marketPlace(w, mk), own = at === mk.who;
        return { error: own ? `The party isn't at ${traderName(w, mk)}.` : at ? `${traderName(w, mk)} trades at ${placeOf(w, at).name}, and the party isn't there.` : `${traderName(w, mk)} isn't anywhere the party can reach.` };
      }
      pool = [mk];
    } else {
      if (!here.length) return { error: some(w.places) && !((s.marks && s.marks.at) || "") ? "The party isn't anywhere yet, so there's no one to trade with." : "There's no one to trade with here." };
      pool = here;
    }
    const asks = tr.verb === "buy" ? [{ side: "offers", what: tr.lot.path, n: tr.lot.n }]
      : tr.verb === "sell" ? [{ side: "wants", what: tr.lot.path, n: tr.lot.n }]
      : [{ side: "offers", what: tr.take.path, n: tr.take.n, cur: tr.give }, { side: "wants", what: tr.give.path, n: tr.give.n, cur: tr.take }];
    for (const a of asks) for (const mk of pool) {
      const g = mk.goods.find((x) => x.side === a.side && x.what === a.what && (!a.cur || x.in === a.cur.path));
      if (!g) continue;
      const T = traderName(w, mk), what = countName(w, g.what), n = a.n, buying = g.side === "offers";
      const pr = priceOf(w, s, mk, g), total = pr.price * n;
      if (a.cur && a.cur.said && a.cur.n !== total) return { error: `${T} ${buying ? "asks" : "pays"} ${amountOf(w, total, g.in)} for ${n > 1 ? n + " " : ""}${what}.` };
      if (has(g, "stock")) {
        const left = slot(w, "stock." + g.id).get(s);
        if (left < n) return { error: buying ? (left ? `${T} has only ${left} ${what} left.` : `${T} has no ${what} left.`) : (left ? `${T} will take only ${left} more ${what}.` : `${T} won't take any more ${what} for now.`) };
      }
      const pay = buying ? { path: g.in, n: total } : { path: g.what, n }, have = partyHas(w, s, pay.path);
      if (have < pay.n) return { error: buying ? `${n > 1 ? n + " " + what + " cost" : what + " costs"} ${amountOf(w, total, g.in)} at ${T}, and the party has ${have}.` : have ? `The party has only ${have} ${what} to sell.` : `The party has no ${what} to sell.` };
      return { mk, g, n, total, pr, buying };
    }
    const one = pool.length === 1 ? traderName(w, pool[0]) : "";
    if (tr.verb === "trade") return { error: `${one || "No one here"} ${one ? "doesn't trade" : "trades"} ${countName(w, tr.give.path)} for ${countName(w, tr.take.path)}.` };
    const what = countName(w, tr.lot.path), sells = tr.verb === "buy";
    const other = pool.some((mk) => mk.goods.some((x) => x.what === tr.lot.path && x.side === (sells ? "wants" : "offers")));
    return { error: `${one ? one + (sells ? " doesn't sell " : " doesn't buy ") : sells ? "No one here sells " : "No one here buys "}${what}${other ? (sells ? " (it buys it)" : " (it sells it)") : ""}.` };
  }
  /** The changes a deal makes, as [slot, new value] pairs on the state, or { error } when one would break a limit. */
  function dealMoves(w, s, d) {
    const { g, n, total, buying } = d, out = [];
    const move = (path, by) => {
      if (!by) return null;
      const sl = countSlot(w, path), cur = sl.get(s);
      if (sl.item && by > 0) {
        const it = itemOf(s, sl.item), lying = placeOf(w, it.holder || "");
        if (it.qty > 0 && lying) return `The ${it.name} lies at ${lying.name}, so more can't be added to it.`;
      }
      const next = sl.type === "number" ? Math.round((cur + by) * 1e9) / 1e9 : cur + by, r = bounded(sl.def, next);
      if (r.error) return r.error;
      out.push([sl, r.value]);
      if (sl.item && by > 0 && cur === 0 && itemOf(s, sl.item).holder) out.push([slot(w, "held." + sl.item), ""]); /* bought goods go into the pack */
      return null;
    };
    const why = move(buying ? g.in : g.what, buying ? -total : -n) || move(buying ? g.what : g.in, buying ? n : total);
    if (why) return { error: why };
    if (has(g, "stock")) { const sl = slot(w, "stock." + g.id); out.push([sl, sl.get(s) - n]); }
    return { moves: out };
  }
  /** What the story says of a deal: "Bought 2 Lamp oil at Market for 4 Coin (usually 3 Coin each: 1 less while …)." */
  function dealBeat(w, s, d) {
    const { mk, g, n, total, pr, buying } = d, T = traderName(w, mk), what = (n === 1 && /^item\./.test(g.what) ? "the " : "") + countName(w, g.what);
    const at = placeOf(w, mk.who) ? `at ${T}` : buying ? `from ${T}` : `to ${T}`;
    let t = `${buying ? "Bought" : "Sold"} ${n > 1 ? n + " " : ""}${what} ${at} for ${total ? amountOf(w, total, g.in) : "nothing"}`;
    if (pr.why.length) t += ` (usually ${amountOf(w, pr.base, g.in)}${n > 1 ? " each" : ""}: ${pr.why.join("; ")})`;
    t += ".";
    if (has(g, "stock")) { const left = slot(w, "stock." + g.id).get(s); t += buying ? ` ${T} has ${left} left.` : ` ${T} will take ${left} more.`; }
    return t;
  }
  /** Restocking: each good with a max whose stock is below it fills back up. -> [slot, value] pairs and the beat, or null. */
  function restockOf(w, s, mk) {
    const out = [], named = [];
    for (const g of mk.goods) {
      if (!has(g, "max")) continue;
      const sl = slot(w, "stock." + g.id);
      if (sl.get(s) < g.max) { out.push([sl, g.max]); named.push(`${countName(w, g.what)} (${g.max})`); }
    }
    return out.length ? { moves: out, beat: `${traderName(w, mk)} restocks: ${andList(named)}.` } : null;
  }
  /* ---- the author's side: shape, cross-references, scripts and the sheet's lines ---- */
  function checkMarket(mk) {
    if (!plain(mk) || !ID.test(mk.id) || !keysOnly(mk, ["id", "who", "text", "goods", "restock", "prices"])) return ["A market is damaged."];
    const errs = [];
    if (typeof mk.who !== "string" || !ID.test(mk.who)) errs.push("A market is kept by a place or a codex entry.");
    if (!optText(mk, "text", LIMITS.text)) errs.push(`A market's line is limited to ${LIMITS.text} characters.`);
    if (!optText(mk, "restock", 200)) errs.push("A market's restock is damaged.");
    if (!Array.isArray(mk.goods) || !mk.goods.length || mk.goods.length > TRADE.goods) errs.push(`A market deals in 1 to ${TRADE.goods} goods.`);
    else for (const g of mk.goods) {
      if (!plain(g) || !ID.test(g.id) || !keysOnly(g, ["id", "what", "side", "price", "in", "stock", "max"]) || typeof g.what !== "string" || !PATH.test(g.what) || typeof g.in !== "string" || !PATH.test(g.in)
        || !SIDES.includes(g.side) || !Number.isSafeInteger(g.price) || g.price < 0 || g.price > LIMITS.mod
        || (has(g, "stock") && (!Number.isSafeInteger(g.stock) || g.stock < 0 || g.stock > LIMITS.itemQty))
        || (has(g, "max") && (!has(g, "stock") || !Number.isSafeInteger(g.max) || g.max < 1 || g.max > LIMITS.itemQty || g.stock > g.max))) { errs.push("A market's good is damaged."); break; }
    }
    if (has(mk, "prices")) {
      if (!Array.isArray(mk.prices) || !mk.prices.length || mk.prices.length > TRADE.prices) errs.push(`A market has 1 to ${TRADE.prices} price shifts (leave them out when there are none).`);
      else for (const pr of mk.prices) if (!plain(pr) || !keysOnly(pr, ["by", "when", "side", "what"]) || !Number.isSafeInteger(pr.by) || pr.by === 0 || Math.abs(pr.by) > LIMITS.mod
        || !okName(pr.when, 200) || (has(pr, "side") && !SIDES.includes(pr.side)) || (has(pr, "what") && (typeof pr.what !== "string" || !PATH.test(pr.what)))) { errs.push("A market's price shift is damaged."); break; }
    }
    return errs;
  }
  function checkMarkets(w) {
    const errs = [], owners = new Set(), ids = new Set();
    for (const mk of w.markets) {
      if (!traderOf(w, mk.who)) { errs.push("A market is kept by a place or codex entry that isn't in the world."); continue; }
      const T = traderName(w, mk);
      if (owners.has(mk.who)) errs.push(`${T} keeps two markets.`);
      owners.add(mk.who);
      const deals = new Set();
      for (const g of mk.goods) {
        if (ids.has(g.id)) errs.push("Two goods share an id.");
        ids.add(g.id);
        if (!countSlot(w, g.what) || !countSlot(w, g.in)) { errs.push(`${T} trades in something that isn't a number or an item in this world.`); continue; }
        if (g.what === g.in) errs.push(`${T} can't trade ${countName(w, g.what)} for itself.`);
        if (deals.has(g.side + "|" + g.what)) errs.push(`${T} ${g.side === "offers" ? "sells" : "buys"} ${countName(w, g.what)} twice.`);
        deals.add(g.side + "|" + g.what);
      }
      for (const pr of mk.prices || []) if (pr.what && !mk.goods.some((g) => g.what === pr.what)) errs.push(`${T} shifts the price of something it doesn't trade.`);
    }
    return errs;
  }
  function tradeScriptErrs(w) {
    const errs = [];
    for (const mk of w.markets || []) {
      const who = `${traderName(w, mk)}'s trade`;
      if (has(mk, "restock")) { const t = readTrigger(w, mk.restock); if (t.error) errs.push(`${who}: ${t.error}`); }
      for (const pr of mk.prices || []) { const c = readCond(w, pr.when); if (c.error) errs.push(`${who}: ${c.error}`); }
    }
    return errs;
  }
  /** Why something can't be removed while a market depends on it (the keeper, or a thing traded), or null. */
  function tradeBlock(w, kind, id) {
    if (kind === "who") { const mk = marketOf(w, id); return mk ? `${traderName(w, mk)} keeps a market. Remove its trade first.` : null; }
    const path = kind === "item" ? "item." + id : id;
    for (const mk of w.markets || []) if (mk.goods.some((g) => g.what === path || g.in === path) || (mk.prices || []).some((p) => p.what === path))
      return `${traderName(w, mk)} trades in ${countName(w, path)}. Take it out of that market first.`;
    return null;
  }
  const STOCK = /(?:\s*,\s*|\s+)\(?\s*(?:stock\s+(\d{1,4})|(\d{1,4})\s+in\s+stock)\s*\)?\s*$/i;
  /** The sheet writes goods one to a line: "sells Lamp oil for 2 Coin, stock 3" / "buys Ledger page for 3 Coin". */
  function goodsLines(w, mk) {
    return ((mk && mk.goods) || []).map((g) => `${g.side === "offers" ? "sells" : "buys"} ${countName(w, g.what)} for ${amountOf(w, g.price, g.in)}${has(g, "max") ? `, stock ${g.max}` : has(g, "stock") ? `, stock ${g.stock}` : ""}`).join("\n");
  }
  /** -> { goods: [{ side, what, price, in, stock? }] } | { error }, names read against the world. */
  function readGoodsLines(w, text) {
    const goods = [];
    for (const line of String(text == null ? "" : text).split(/\n+/)) {
      let t = line.trim().replace(/[.;]$/, "").trim();
      if (!t) continue;
      let stock;
      const sm = STOCK.exec(t);
      if (sm) { stock = Number(sm[1] || sm[2]); t = t.slice(0, sm.index).trim(); }
      const m = /^(sells|offers|buys|wants)\s+(.+?)\s+for\s+(\d{1,4})\s+(.+)$/i.exec(t);
      if (!m) return { error: `Write a good as "sells Lamp oil for 2 Coin" or "buys Ledger page for 3 Coin", with ", stock 3" if it can run out.` };
      const what = countByName(w, m[2]), cur = countByName(w, m[4]);
      if (!what) return { error: `There's no number or item called "${m[2].trim()}" in this world.` };
      if (!cur) return { error: `There's no number or item called "${m[4].trim()}" to price it in.` };
      const g = { side: /^(?:sells|offers)$/i.test(m[1]) ? "offers" : "wants", what, price: Number(m[3]), in: cur };
      if (stock !== undefined) g.stock = stock;
      goods.push(g);
    }
    return { goods };
  }
  /** Price shifts one to a line: "price -1 when Market standing >= 2", "buying price +1 when …", "Lamp oil price -1 when …". */
  function priceLines(w, mk) {
    return ((mk && mk.prices) || []).map((p) => `${p.what ? countName(w, p.what) + " " : ""}${p.side === "offers" ? "buying " : p.side === "wants" ? "selling " : ""}price ${p.by > 0 ? "+" : ""}${p.by} when ${p.when}`).join("\n");
  }
  function readPriceLines(w, text) {
    const prices = [];
    for (const line of String(text == null ? "" : text).split(/\n+/)) {
      const t = line.trim().replace(/[.;]$/, "").trim();
      if (!t) continue;
      const m = /^(?:(.+?)\s+)??(?:(buying|selling)\s+)?prices?\s*([+\-−–]\s*\d{1,4})\s+(?:when|while|if)\s+(.+)$/i.exec(t);
      if (!m) return { error: `Write a price shift as "price -1 when Market standing >= 2" (or "buying price …", "selling price …", "Lamp oil price …").` };
      const p = { by: Number(m[3].replace(/\s+/g, "").replace(/^[−–]/, "-")), when: m[4].trim() };
      if (m[2]) p.side = lower(m[2]) === "buying" ? "offers" : "wants";
      if (m[1]) { const what = countByName(w, m[1]); if (!what) return { error: `There's no number or item called "${m[1].trim()}" whose price could shift.` }; p.what = what; }
      prices.push(p);
    }
    return { prices };
  }
  /* goods come as [{ side, what, price, in, stock?, max? }] (names or paths) or as lines; a good that stays keeps its id and
     what it has left (within its new limit), so redefining a market never quietly refills or empties it */
  function makeMarket(input, w, old) {
    let who = old ? old.who : null;
    if (!old) {
      const t = tidy(input.who), x = traderByName(w, t) || (w.places || []).find((p) => p.id === t) || (w.entities || []).find((e) => e.id === t);
      if (!x) return { error: t ? `There's no place or codex entry called "${t}".` : "Say which place or codex entry trades." };
      who = x.id;
    }
    const mk = { id: old ? old.id : tidy(input.id) || newId("mk"), who };
    setOpt(mk, "text", input.text === undefined && old ? old.text : input.text);
    let goods;
    if (input.goods === undefined) goods = old ? old.goods.map((g) => ({ ...g })) : [];
    else {
      const raw = Array.isArray(input.goods) ? { goods: input.goods } : readGoodsLines(w, input.goods);
      if (raw.error) return raw;
      goods = [];
      for (const x of raw.goods) {
        if (!plain(x)) return { error: "A good is damaged." };
        const what = countSlot(w, x.what) ? x.what : countByName(w, x.what), cur = countSlot(w, x.in) ? x.in : countByName(w, x.in);
        if (!what || !cur) return { error: `There's no number or item called "${!what ? x.what : x.in}" in this world.` };
        const side = SIDES.includes(x.side) ? x.side : /^(?:sells|sell|offers)$/i.test(tidy(x.side)) ? "offers" : /^(?:buys|buy|wants)$/i.test(tidy(x.side)) ? "wants" : null;
        if (!side) return { error: "Say whether the market sells or buys it." };
        const was = old && old.goods.find((g) => g.side === side && g.what === what);
        const g = { id: was ? was.id : tidy(x.id) || newId("gd"), what, side, price: Number(tidy(x.price)), in: cur };
        const num = (v) => (v === undefined || v === null || tidy(v) === "" ? undefined : Number(tidy(v)));
        const max = num(x.max) !== undefined ? num(x.max) : num(x.stock);
        if (max !== undefined) {
          g.stock = num(x.max) !== undefined && num(x.stock) !== undefined ? num(x.stock) : was && has(was, "stock") ? Math.min(was.stock, max) : max;
          g.max = max;
          if (max === 0) { delete g.max; }
        }
        goods.push(g);
      }
    }
    mk.goods = goods;
    setOpt(mk, "restock", input.restock === undefined && old ? old.restock : input.restock);
    let prices = input.prices === undefined ? (old && old.prices) || [] : Array.isArray(input.prices) ? input.prices : null;
    if (!prices) { const r = readPriceLines(w, input.prices); if (r.error) return r; prices = r.prices; }
    const out = [];
    for (const p of prices) {
      if (!plain(p)) return { error: "A price shift is damaged." };
      const o = { by: Number(String(p.by).replace(/^[−–]/, "-")), when: tidy(p.when) };
      if (p.side) o.side = p.side;
      if (p.what) { const what = countSlot(w, p.what) ? p.what : countByName(w, p.what); if (!what) return { error: `There's no number or item called "${p.what}" whose price could shift.` }; o.what = what; }
      out.push(o);
    }
    if (out.length) mk.prices = out;
    return { item: mk };
  }
  /* ---- the storyteller's and the table's view ---- */
  /** What the party could trade where it is now (the next turn's prices), for the table's market panel. Each good carries
      the action that previews it and, when the engine would refuse it as things stand, the reason. */
  function tradeHere(world) {
    if (!world || !some(world.markets) || !validateWorld(world).ok) return [];
    const s = { ...work(world), turns: world.turns + 1 };
    return marketsHere(world, s).map((mk) => {
      const T = traderName(world, mk), own = !!placeOf(world, mk.who);
      return { id: mk.id, who: T, keeper: mk.who, place: own, ...(mk.text ? { text: mk.text } : {}), ...(mk.restock ? { restock: mk.restock } : {}),
        goods: mk.goods.map((g) => {
          const buying = g.side === "offers", what = countName(world, g.what), pr = priceOf(world, s, mk, g);
          const d = dealOf(world, s, { verb: buying ? "buy" : "sell", lot: { path: g.what, n: 1, said: false }, where: { id: mk.who, name: T } });
          const moves = d.error ? null : dealMoves(world, s, d);
          const reason = d.error || (moves && moves.error) || null;
          return { id: g.id, side: g.side, what, price: pr.price, base: pr.base, in: countName(world, g.in), why: pr.why,
            ...(has(g, "stock") ? { left: g.stock } : {}), ...(has(g, "max") ? { max: g.max } : {}),
            have: partyHas(world, s, g.what), purse: partyHas(world, s, g.in),
            action: `${buying ? "buy" : "sell"} ${what} ${own ? "at" : buying ? "from" : "to"} ${T}`, ...(reason ? { reason } : {}) };
        }) };
    });
  }
  /** The brief's trade: every market, where it is, what it deals in at what price now, and what moves its prices. */
  function tradeBrief(world) {
    const s = { ...work(world), turns: world.turns + 1 }, here = marketsHere(world, s);
    return (world.markets || []).map((mk) => {
      const at = marketPlace(world, mk), deal = (g) => ({ what: countName(world, g.what), price: amountOf(world, priceOf(world, s, mk, g).price, g.in), ...(has(g, "stock") ? { left: g.stock } : {}) });
      return { who: traderName(world, mk), ...(at ? { at: placeOf(world, at).name } : {}), here: here.includes(mk),
        sells: mk.goods.filter((g) => g.side === "offers").map(deal), buys: mk.goods.filter((g) => g.side === "wants").map(deal),
        ...(mk.restock ? { restocks: mk.restock } : {}), ...(some(mk.prices) ? { prices: priceLines(world, mk).split("\n") } : {}) };
    });
  }
  /** Buy and Sell suggestions where the party is: only deals the engine would take as things stand. */
  function tradeSuggestions(world) {
    const out = [];
    for (const mk of tradeHere(world)) for (const g of mk.goods) if (!g.reason)
      out.push({ label: `${g.side === "offers" ? "Buy" : "Sell"} ${g.what}`, action: g.action, kind: g.side === "offers" ? "buy" : "sell", price: `${g.price} ${g.in}` });
    return out;
  }

  /* ---------- R26 Laws and customs: what a place, a codex entry or the whole world forbids or expects ----------
     A world opts in with laws: [{ id, name, who?, forbids | expects, at?, witness?, broken?, honoured?, text? }].
     Nothing is built in: a blank world has no law, no custom and no authority until its author writes one, and a world
     without laws reads, plays and hashes exactly as before.
       who       who holds it: a place or a codex entry (a guild, a temple); left out, the whole world holds it.
       forbids   the deeds it forbids, or expects: the deeds it expects (exactly one of the two), in the world's own
                 words, read like a standing's deeds (R19): "taking from Old Shrine", "arriving at Gate", "leaving Inn",
                 "choosing Lie", "resting at Inn", "learning <something>", "completing <quest>", an event's title, and
                 two that only laws read: "trading [at <place or market>]" and "breaking a promise [to <Who>]".
       at        where it applies: places by id. Left out, it applies at the place that holds it, or where the codex entry
                 holding it stands; a law held by the world, or by an entry that stands nowhere, applies everywhere.
       witness   a condition (readCond): a deed is witnessed only while it holds, and a deed done unseen breaks nothing.
       broken / honoured  what follows, in the world's own effect grammar, and only what the author wrote. A law that
                 forbids is broken by doing any of its deeds where it applies. A custom that expects is honoured the first
                 time one of its deeds is done during a stay where it applies (each turn, where it applies everywhere),
                 and broken when the party leaves those places without having honoured it.
     A breach is recorded at marks.broke[<law>] = the turn (path "broke.<law>"), and an expected deed already honoured
     during the current stay at marks.honoured (path "honoured.<law>"). Conditions read "<Law> is broken" (this turn; as a
     rule's or pursuit's when it acts every turn it holds) and "turns since breaking <Law> >= N"; a standing's deed may be
     "breaking <Law>". Laws are judged right after the action's own deeds (so rules, pursuits, quests and events answer
     them the same turn) and again after the world's reactions (a promise come due, an event); a law's own consequences
     never break another law. Every breach, honour and unseen deed is a named beat ("breach", "honoured", "unseen"). */
  const LAW = { laws: 24, deeds: 6, at: 12 };
  const lawOf = (w, id) => (w.laws || []).find((l) => l.id === id) || null;
  const lawByName = (w, name) => byName(w.laws, name, (l) => l.name);
  const lawDeeds = (law) => law.forbids || law.expects || [];
  const lawHeld = (w, law) => (law.who ? (standerOf(w, law.who) || { name: law.who }).name : "the whole world");
  /** Where a law applies: the places its author named, else the place that holds it, else where the codex entry holding it stands; null is everywhere. */
  function lawScope(w, law) {
    if (some(law.at)) return law.at;
    if (law.who && placeOf(w, law.who)) return [law.who];
    const e = law.who ? (w.entities || []).find((x) => x.id === law.who) : null;
    return e && e.place ? [e.place] : null;
  }
  const lawApplies = (w, law, at) => { const sc = lawScope(w, law); return !sc || (!!at && sc.includes(at)); };
  const LAW_DEEDS = `Try "taking from <place>", "<place> remembers <words>", "choosing <choice>", "completing <quest>", "arriving at <place>", "leaving <place>", "resting at <place>", "learning <something>", "trading at <place>", "breaking a promise" or an event's title.`;
  /** A deed a law answers to. -> { kind, ... } | { error }. R19's deeds, plus trading and breaking a promise. */
  function readLawDeed(w, text) {
    const t = String(text == null ? "" : text).trim().replace(/[.!]$/, "").trim();
    let m;
    if ((m = /^(?:trading|buying|selling|bartering)(?:\s+(?:at|with|in|from|to)\s+(.+))?$/i.exec(t))) {
      if (!some(w.markets)) return { error: "No one trades in this world, so trading can't be a deed here." };
      if (!m[1]) return { kind: "trade" };
      const who = traderByName(w, m[1]);
      if (!who || !(w.markets || []).some((mk) => mk.who === who.id || marketPlace(w, mk) === who.id)) return { error: `No one trades at "${m[1].trim()}".` };
      return { kind: "trade", where: who.id };
    }
    if ((m = /^breaking\s+(?:a|the|their|its|any|one's|our)\s+(?:promise|word|vow|oath)s?(?:\s+to\s+(.+))?$/i.exec(t)) && !lawByName(w, t.replace(/^breaking\s+/i, ""))) {
      if (!some(w.promiseKinds)) return { error: "This world has no promises to break." };
      if (!m[1]) return { kind: "vow" };
      const to = promiseeByName(w, m[1]);
      return to ? { kind: "vow", to: to.id } : { error: `There's no one or nowhere called "${m[1].trim()}" to be promised anything.` };
    }
    const d = readDeed(w, t);
    if (d.kind === "happen" && /^law\./.test(d.key)) return { error: "A law answers what the party does, not another law." };
    return d.error ? { error: `"${t}" isn't a deed this world can notice. ${LAW_DEEDS}` } : d;
  }
  /** Why a law's deed counts between two states of one turn, in words, or null. Only recorded things count. */
  function lawCause(w, d, a, b, ctx) {
    if (d.kind === "trade") {
      const mk = (ctx.traded || []).map((id) => (w.markets || []).find((x) => x.id === id)).find((x) => x && (!d.where || x.who === d.where || marketPlace(w, x) === d.where));
      return mk ? `the party traded with ${traderName(w, mk)}` : null;
    }
    if (d.kind === "vow") {
      const was = new Map(promisesOf(w, a).map((v) => [v.id, v.state]));
      const hit = promisesOf(w, b).filter((v) => v.state === "broken" && was.get(v.id) !== "broken" && (!d.to || v.to === d.to));
      return hit.length ? andList(hit.map((v) => `${v.who} broke a promise to ${v.toName}`)) : null;
    }
    return deedCause(w, d, a, b, ctx.factsFrom, ctx.picked, ctx.drawn, ctx.rested, ctx.told);
  }
  /* did a law's breach take place between two states of one turn (a standing's "breaking <Law>", "turns since breaking <Law>") */
  const lawBroke = (a, b, id) => { const x = (s) => (s.marks && s.marks.broke && has(s.marks.broke, id) ? s.marks.broke[id] : null); return x(b) !== null && x(b) !== x(a); };
  /** lawsJudge: the laws' answer to the deeds done between `a` and `s` (a working state of the turn being played). io
      carries the turn's own touch, beat, runList and errors, so every change is recorded and previewed like any other.
      All verdicts are reached before any consequence runs, so one law's consequences never break another law. */
  function lawsJudge(w, a, s, ctx, io) {
    const at = (x) => (x.marks && x.marks.at) || "", pa = at(a), pb = at(s), out = [];
    for (const law of w.laws || []) {
      const scope = lawScope(w, law), inA = !scope || scope.includes(pa), inB = !scope || scope.includes(pb);
      const flagged = !!scope && markIn(s, "honoured", law.id);
      if (!inA && !inB) { if (flagged) out.push({ law, kind: "clear" }); continue; } /* the party was moved away by hand */
      const why = [];
      for (const on of lawDeeds(law)) { const d = readLawDeed(w, on); const c = d.error ? null : lawCause(w, d, a, s, ctx); if (c && !why.includes(c)) why.push(c); }
      const seen = !has(law, "witness") || readCond(w, law.witness).test(s), cause = andList(why);
      if (law.forbids) { if (why.length) out.push({ law, kind: seen ? "breach" : "unseen", why: cause, verb: "broken" }); continue; }
      const left = !!scope && inA && !inB && !!pa;
      if (why.length && !flagged) out.push({ law, kind: seen ? "honoured" : "unseen", why: cause, verb: "honoured", stay: seen && !!scope && !left });
      else if (left && !flagged && !why.length) out.push({ law, kind: seen ? "breach" : "unseen", why: `the party left ${placeOf(w, pa).name} without ${andList(lawDeeds(law))}`, verb: "broken" });
      if (left && flagged) out.push({ law, kind: "clear" });
    }
    const said = (t) => String(t).trim().replace(/[.!]$/, "");
    for (const v of out) {
      const { law } = v;
      if (v.kind === "clear") { const sl = slot(w, "honoured." + law.id); io.touch(sl); sl.set(s, false); continue; }
      if (v.kind === "unseen") { io.beat("unseen", `Unseen: ${v.why}. ${law.name} holds only when ${said(law.witness)}, so it isn't ${v.verb}.`); continue; }
      const then = v.kind === "breach" ? law.broken : law.honoured;
      if (v.kind === "breach") { const sl = slot(w, "broke." + law.id); io.touch(sl); sl.set(s, ctx.turn); }
      if (v.stay) { const sl = slot(w, "honoured." + law.id); io.touch(sl); sl.set(s, true); }
      io.beat(v.kind, `${law.name} is ${v.verb}: ${v.why}.${then ? ` What follows: ${said(then)}.` : ""}`);
      if (then) io.runList(then);
    }
  }
  /* the record behind "broke.<law>" (the turn it was last broken) and "honoured.<law>" (honoured during this stay) */
  function lawSlot(w, kind, id, path) {
    const law = lawOf(w, id);
    if (!law) return null;
    if (kind === "broke") {
      const def = { id: "broke", label: `${law.name} (last broken)`, type: "stamp" };
      return { path, label: def.label, type: "stamp", def, parse: (raw) => (raw === "" || Number.isSafeInteger(raw) ? { value: raw } : { error: "A turn is a whole number." }),
        get: (s) => (s.marks && s.marks.broke && has(s.marks.broke, id) ? s.marks.broke[id] : ""),
        set: (s, v) => { const b = { ...((s.marks && s.marks.broke) || {}) }; if (v === "" || v === undefined) delete b[id]; else b[id] = v; s.marks = { ...(s.marks || {}), broke: b }; settle(s); } };
    }
    if (!law.expects || !lawScope(w, law)) return null;
    const def = { id: "mark", label: `${law.name} (honoured here)`, type: "boolean", default: false };
    return { path, label: def.label, type: "boolean", def, parse: (raw) => parseValue(def, raw), get: (s) => markIn(s, "honoured", id), set: (s, v) => setMember(s, "honoured", id, v) };
  }
  /** "<Law> is broken" (this turn), as a condition. -> { test, now } | null when the words don't name a law. */
  function lawCond(w, t) {
    if (!some(w.laws)) return null;
    const m = /^(?:when\s+)?(.+?)\s+(?:is|was|has been|gets|got)\s+(?:broken|breached)(?:\s+this\s+turn)?$/i.exec(t);
    const law = m && lawByName(w, m[1]);
    if (!law || findTarget(w, t, true)) return null;
    return { now: true, test: (s) => !!(s.marks && s.marks.broke && s.marks.broke[law.id] === (s.turns || 0)) };
  }
  /** Words that would break or honour a law by saying so ("break the Shrine Law", "the Shrine Law is broken") -> the law, or null. */
  function lawClaim(w, clause) {
    if (!w || !some(w.laws)) return null;
    const t = String(clause == null ? "" : clause).trim().replace(/[.!]$/, "").trim();
    let m;
    if ((m = /^(?:(?:we|the party|the crew|everyone)\s+)?(?:break|breaks|broke|breach|breaches|breached|honou?r|honou?rs|honou?red|keep|keeps|kept|obey|obeys|obeyed)\s+(.+)$/i.exec(t)) && lawByName(w, m[1])) return lawByName(w, m[1]);
    if ((m = /^(.+?)\s+(?:is|was|has been|gets|got)\s+(?:broken|breached|honou?red|kept|obeyed)(?:\s+this\s+turn)?$/i.exec(t)) && lawByName(w, m[1]) && !findTarget(w, t, true)) return lawByName(w, m[1]);
    return null;
  }
  const lawClaimError = (law) => `${law.name} is broken or honoured only by what the party does where it holds, so it can't be by saying so.`;
  /* does a law's deed make this world answer a rest (R23: then "rest" is a verb here) */
  const lawRests = (w) => (w.laws || []).some((l) => lawDeeds(l).some((on) => { const d = readLawDeed(w, on); return d.kind === "happen" && (d.key === "rest" || /^rest\./.test(d.key)); }));
  function checkLaw(l) {
    if (!plain(l) || !ID.test(l.id) || !keysOnly(l, ["id", "name", "who", "forbids", "expects", "at", "witness", "broken", "honoured", "text"])) return ["A law is damaged."];
    const errs = [], who = okName(l.name, LIMITS.label) ? l.name : "A law";
    if (!okName(l.name, LIMITS.label) || /[;|]/.test(l.name)) errs.push(`A law or custom needs a name of up to ${LIMITS.label} characters, without semicolons.`);
    if (has(l, "who") && (typeof l.who !== "string" || !ID.test(l.who))) errs.push(`${who} is held by a place or a codex entry.`);
    if (has(l, "forbids") === has(l, "expects")) errs.push(`${who} either forbids some deeds or expects them.`);
    const deeds = l.forbids || l.expects;
    if (deeds !== undefined && (!Array.isArray(deeds) || !deeds.length || deeds.length > LAW.deeds || !deeds.every((d) => okName(d, 200) && !/;/.test(d))))
      errs.push(`${who} names 1 to ${LAW.deeds} deeds, one to a line.`);
    if (has(l, "at") && (!Array.isArray(l.at) || !l.at.length || l.at.length > LAW.at || !l.at.every((x) => typeof x === "string" && ID.test(x)) || new Set(l.at).size !== l.at.length))
      errs.push(`${who} applies at 1 to ${LAW.at} places (leave it out to use the holder's own).`);
    for (const k of ["witness", "broken", "honoured"]) if (!optText(l, k, k === "witness" ? 200 : LIMITS.text)) errs.push(`${who}: ${k === "witness" ? "the condition for being seen" : `what ${k === "broken" ? "breaking" : "honouring"} it brings`} is too long or empty.`);
    if (!optText(l, "text", LIMITS.text)) errs.push(`${who}: its description is limited to ${LIMITS.text} characters.`);
    if (has(l, "forbids") && has(l, "honoured")) errs.push(`${who} forbids, and not doing something is never recorded, so it can't be honoured. Write a custom that expects a deed for that.`);
    return errs;
  }
  /* cross references: who holds each law, where it applies, its name */
  function checkLaws(w) {
    const errs = [];
    if (new Set(w.laws.map((l) => lower(l.name))).size !== w.laws.length) errs.push("Two laws or customs share a name.");
    for (const l of w.laws) {
      if (l.who && !standerOf(w, l.who)) errs.push(`${l.name} is held by a place or codex entry that isn't in the world.`);
      for (const p of l.at || []) if (!placeOf(w, p)) errs.push(`${l.name} applies somewhere that isn't in the world.`);
      if (l.expects && has(l, "broken") && !lawScope(w, l)) errs.push(`${l.name} applies everywhere, so the party never leaves it and it can't be broken. Name where it applies, or leave out what breaking it brings.`);
    }
    return errs;
  }
  /* every deed, witness and consequence must read against this world: a law never names what isn't there */
  function lawScriptErrs(w) {
    const errs = [];
    for (const l of w.laws || []) {
      for (const on of lawDeeds(l)) { const d = readLawDeed(w, on); if (d.error) errs.push(`${l.name}: ${d.error}`); }
      if (has(l, "witness")) { const c = readCond(w, l.witness); if (c.error) errs.push(`${l.name}: ${c.error}`); }
      for (const k of ["broken", "honoured"]) if (has(l, k)) {
        const r = readList(w, l[k]);
        if (r.error) errs.push(`${l.name}: ${r.error}`);
        else if (r.list.some((x) => x.promise)) errs.push(`${l.name}: a law's consequence can't make a promise.`);
      }
    }
    return errs;
  }
  /* ---------- R27 fictional environment: the world's own time of day, seasons, weather, tides ----------
     tracks: [{ id, name, kind: "cycle" | "table", states: [{ id, name, text?, weight?, lasts?, cues? }], state, since,
       every?, journey?, rest?, on?: [<when>], text? }]
     A track is something about the invented world that changes by itself, in the world's own terms: a time of day, a
     season, a weather, a tide. A cycle goes through its states in order; a table draws its next state by weight, with a
     seeded draw of its own (never the turn's dice), so the same world, turn and seed always draw the same. It moves on:
     - with time: a state lasts its own "lasts" (or the track's "every") turns, counted from the turn it began ("since");
       a journey or a rest can take more than one turn of a track's time ("journey", "rest");
     - on its own moments ("on": any rule's when, such as "on rest", "every journey", "every 3 turns", "while at Sea");
     - by the world's own effects: a rule, event, choice, pursuit or kept or broken promise that says "advance Tide",
       "redraw Weather" or "Weather turns to Storm".
     Never by saying so: a told turn, a roll's branch or a storyteller's answer that tries is refused. The author may set a
     track by hand (a recorded, undoable edit). Every move is an ordinary recorded change at env.<id>, valued
     "<state id>@<turn it began>", with an "environment" beat that names the cause ("Night falls: 4 turns have passed since
     Dusk."). Conditions read "<Track> is <State>" / "is not". Each state may name presentation cues (weather, light,
     scenery, ambience); present() plays them through the registry, so an unsupported cue is never shown, and nothing here
     reads real weather, time or place. A world without tracks keeps no trace of any of this. */
  const ENV = { tracks: 8, states: 12, on: 4, cues: 4, lasts: 999, span: 99, steps: 12 };
  const ENV_KINDS = ["particles", "light", "background", "ambience"];
  const ENV_VALUE = /^([a-z0-9-]{1,64})@(-?\d{1,7})$/;
  const trackOf = (w, id) => ((w && w.tracks) || []).find((t) => t.id === id) || null;
  const trackByName = (w, name) => byName(w.tracks, name, (t) => t.name);
  const envState = (t, id) => t.states.find((x) => x.id === id) || null;
  const envLasts = (t, id) => { const x = envState(t, id); return x && has(x, "lasts") ? x.lasts : t.every; };
  const envTimed = (t) => has(t, "every") || t.states.some((x) => has(x, "lasts"));
  const envSaid = (t) => `${t.name} follows the world's own time and rules, so it can't be changed by saying so.`;
  const envNames = (t) => andList(t.states.map((x) => x.name)).replace(/ and ([^,]*)$/, " or $1");
  function checkTrack(t) {
    if (!plain(t) || !ID.test(t.id) || !keysOnly(t, ["id", "name", "kind", "states", "state", "since", "every", "journey", "rest", "on", "text"])) return ["An environment track is damaged."];
    const errs = [], who = okName(t.name, LIMITS.label) ? t.name : "An environment track";
    if (!okName(t.name, LIMITS.label) || /[;,|@]/.test(t.name)) errs.push(`An environment track needs a name of up to ${LIMITS.label} characters, without commas.`);
    if (!["cycle", "table"].includes(t.kind)) errs.push(`${who} is either a cycle or a table.`);
    if (!optText(t, "text", LIMITS.text)) errs.push(`${who}: its description is limited to ${LIMITS.text} characters.`);
    const bad = (k, max) => has(t, k) && (!Number.isSafeInteger(t[k]) || t[k] < 1 || t[k] > max);
    if (bad("every", ENV.lasts)) errs.push(`${who}: each state lasts 1 to ${ENV.lasts} turns.`);
    for (const k of ["journey", "rest"]) if (bad(k, ENV.span)) errs.push(`${who}: a ${k} takes 1 to ${ENV.span} turns of its time.`);
    if (has(t, "on") && (!Array.isArray(t.on) || !t.on.length || t.on.length > ENV.on || !t.on.every((x) => okName(x, 200) && !/;/.test(x)))) errs.push(`${who}: 1 to ${ENV.on} moments that move it on (leave them out when there are none).`);
    if (!Array.isArray(t.states) || t.states.length < 2 || t.states.length > ENV.states) return errs.concat([`${who} has 2 to ${ENV.states} states.`]);
    for (const x of t.states) {
      if (!plain(x) || !ID.test(x.id) || !keysOnly(x, ["id", "name", "text", "weight", "lasts", "cues"])) { errs.push(`${who}: a state is damaged.`); continue; }
      if (!okName(x.name, LIMITS.label) || /[;,|@]/.test(x.name)) errs.push(`${who}: a state needs a name of up to ${LIMITS.label} characters, without commas.`);
      if (!optText(x, "text", 200)) errs.push(`${who}, ${x.name}: what the story says is limited to 200 characters.`);
      if (has(x, "weight") && (!Number.isSafeInteger(x.weight) || x.weight < 1 || x.weight > 100)) errs.push(`${who}, ${x.name}: a weight is 1 to 100.`);
      if (has(x, "lasts") && (!Number.isSafeInteger(x.lasts) || x.lasts < 1 || x.lasts > ENV.lasts)) errs.push(`${who}, ${x.name}: it lasts 1 to ${ENV.lasts} turns.`);
      if (has(x, "cues")) {
        if (!Array.isArray(x.cues) || !x.cues.length || x.cues.length > ENV.cues) errs.push(`${who}, ${x.name}: 1 to ${ENV.cues} cues (leave them out when there are none).`);
        else for (const c of x.cues) errs.push(...(plain(c) ? checkCue({ when: "always", ...c }) : ["A presentation cue is damaged."]).map((e) => `${who}, ${x.name}: ${e}`));
      }
    }
    if (errs.length) return errs;
    if (new Set(t.states.map((x) => x.id)).size !== t.states.length || new Set(t.states.map((x) => lower(x.name))).size !== t.states.length) errs.push(`${who}: two states share a name.`);
    if (!envState(t, t.state)) errs.push(`${who} is in a state it doesn't have.`);
    if (!Number.isSafeInteger(t.since) || Math.abs(t.since) > 9999999) errs.push(`${who}: the turn its state began is damaged.`);
    return errs;
  }
  /* across the world: names stay unambiguous for conditions and effects, and no state began on a turn not yet played */
  function checkTracks(w) {
    const errs = [], mine = new Set();
    const taken = new Set(targets(w).flatMap((x) => x.lc).concat([...(w.places || []), ...w.characters, ...(w.entities || []), ...(w.knowledge || [])].map((x) => lower(x.name))));
    for (const t of w.tracks) {
      const n = lower(t.name);
      if (mine.has(n)) errs.push(`Two environment tracks are called ${t.name}.`);
      if (taken.has(n)) errs.push(`${t.name} is already the name of something else in this world.`);
      if (t.since > w.turns) errs.push(`${t.name}: its state began on a turn not yet played.`);
      mine.add(n);
    }
    return errs;
  }
  function envScriptErrs(w) {
    const errs = [];
    for (const t of w.tracks || []) for (const x of t.on || []) { const r = readTrigger(w, x); if (r.error) errs.push(`${t.name}: ${r.error}`); }
    return errs;
  }
  /** The slot of one track: its value is "<state id>@<turn it began>"; an author may set it by a state's name. */
  function envSlot(w, path, id) {
    const t = trackOf(w, id);
    if (!t) return null;
    const def = { id: "env", label: t.name, type: "env", options: t.states.map((x) => x.name) };
    const parse = (raw) => {
      const s = typeof raw === "string" ? raw.trim() : "", m = ENV_VALUE.exec(s);
      if (m) return envState(t, m[1]) && Number(m[2]) <= (w.turns || 0) ? { value: s } : { error: `That isn't a state ${t.name} can be in here.` };
      const x = byName(t.states, s, (y) => y.name);
      /* set by hand, a state begins now; naming the state it is already in leaves it as it is */
      return x ? { value: x.id === t.state ? `${t.state}@${t.since}` : `${x.id}@${w.turns || 0}` } : { error: `${t.name} can be ${envNames(t)}.` };
    };
    return { path, label: t.name, type: "env", def, track: t.id, parse,
      show: (v) => { const m = ENV_VALUE.exec(String(v)), x = m && envState(t, m[1]); return x ? x.name : String(v); },
      get: (s) => { const x = trackOf(s, t.id); return `${x.state}@${x.since}`; },
      set: (s, v) => { const m = ENV_VALUE.exec(v), x = s.tracks.find((y) => y.id === t.id); x.state = m[1]; x.since = Number(m[2]); } };
  }
  /** "Weather is Storm", "the tide is not High", "Time of day = Night". A world's own field read the same way comes first. */
  function readEnvCond(w, text) {
    if (!some(w.tracks)) return null;
    const lt = lower(text).replace(/^the\s+/, "");
    for (const t of w.tracks.slice().sort((a, b) => b.name.length - a.name.length)) {
      const n = lower(t.name).replace(/^the\s+/, "");
      if (!lt.startsWith(n)) continue;
      const m = /^\s*(is not|isn['’]t|is|==|=|!=)\s*(.+)$/.exec(lt.slice(n.length));
      if (!m || findTarget(w, text, true)) continue;
      const x = byName(t.states, m[2], (y) => y.name);
      if (!x) return { error: `${t.name} can be ${envNames(t)}.` };
      const yes = !/^(?:is not|isn|!=)/.test(m[1]);
      return { test: (s) => { const y = trackOf(s, t.id); return !!y && (y.state === x.id) === yes; } };
    }
    return null;
  }
  /** "advance Tide", "advance the Weather by 2", "redraw Weather", "Weather turns to Storm", "set the Tide to Low".
      -> { track, steps } | { track, to } | { error } | null. Read in the world's own effects; refused when told. */
  function readEnvEffect(w, clause) {
    if (!w || !some(w.tracks)) return null;
    const c = String(clause == null ? "" : clause).trim().replace(/[.!]$/, "").trim();
    let m, t;
    if ((m = /^(?:advance|redraw|draw)\s+(?:the\s+)?(.+?)(?:\s+(?:by\s+)?(\d{1,2})(?:\s+(?:steps?|times?))?)?$/i.exec(c)) && (t = trackByName(w, m[1]))) {
      const n = m[2] ? Number(m[2]) : 1;
      return n >= 1 && n <= ENV.steps ? { track: t.id, steps: n } : { error: `${t.name} moves on 1 to ${ENV.steps} steps at a time.` };
    }
    if ((m = /^(?:the\s+)?(.+?)\s+(?:turns?|changes?|shifts?|becomes?|goes)\s+to\s+(.+)$/i.exec(c) || /^set\s+(?:the\s+)?(.+?)\s+to\s+(.+)$/i.exec(c)) && (t = trackByName(w, m[1]))) {
      const x = byName(t.states, m[2], (y) => y.name);
      return x ? { track: t.id, to: x.id } : { error: `${t.name} can be ${envNames(t)}.` };
    }
    return null;
  }
  /* the next state: a cycle's next in order, or a table's weighted draw (d of total, for the beat) */
  function envNext(t, cur, roll) {
    if (t.kind === "table") {
      const total = t.states.reduce((n, x) => n + (x.weight || 1), 0), d = 1 + Math.floor(roll() * total);
      let sum = 0;
      return { state: t.states.find((x) => (sum += x.weight || 1) >= d), d, total };
    }
    const i = t.states.findIndex((x) => x.id === cur);
    return { state: t.states[(i + 1) % t.states.length] };
  }
  function envBeat(t, from, nx, why) {
    const was = envState(t, from), to = nx.state, drawn = nx.total ? `, drawn ${nx.d} of ${nx.total}` : "";
    if (to.id === from) return `${t.name} holds at ${to.name}: ${why}${drawn}.`;
    const head = to.text ? to.text.replace(/[.!]+$/, "") : `${t.name} turns from ${was ? was.name : from} to ${to.name}`;
    return `${head}: ${why}${drawn}.`;
  }
  const envRoll = (w, t, ctx) => () => rng(mix(ctx.seed, w.id, w.rev, "env", t.id, ctx.draws++))();
  /** A turn's passing for every track: time first (a journey or a rest may take longer), then its own moments.
      ctx: { seed, turn, draws, apply(slot, value, beats) } from step(). */
  function envTurn(w, st, ctx, moved, rested) {
    for (const t of w.tracks || []) {
      const sl = slot(w, "env." + t.id), cur = trackOf(st, t.id), roll = envRoll(w, t, ctx), beats = [];
      let state = cur.state, since = cur.since;
      const put = (nx, why) => { beats.push(envBeat(t, state, nx, why)); state = nx.state.id; };
      if (envTimed(t)) {
        const span = moved ? t.journey || 1 : rested ? t.rest || 1 : 1;
        let note = span > 1 ? `; the ${moved ? "journey" : "rest"} took ${span} turns` : "", dur, n = 0;
        since -= span - 1;
        while ((dur = envLasts(t, state)) && ctx.turn - since >= dur && n++ < ENV.steps) {
          const was = envState(t, state).name;
          since += dur;
          put(envNext(t, state, roll), `${dur} turn${dur === 1 ? " has" : "s have"} passed since ${was}${note}`);
          note = "";
        }
      }
      for (const on of t.on || []) {
        const tr = readTrigger(w, on);
        if (tr.error) continue;
        const fires = tr.kind === "every" ? ctx.turn % tr.n === 0 : tr.kind === "journey" ? moved : tr.kind === "rest" ? rested : tr.kind === "while" ? tr.cond.test(st) : !tr.cond.test(w) && tr.cond.test(st);
        if (!fires) continue;
        since = ctx.turn;
        put(envNext(t, state, roll), tr.kind === "journey" ? "the party travelled" : tr.kind === "rest" ? "the party rested" : tr.kind === "every" ? (tr.n === 1 ? "a turn has passed" : `every ${tr.n} turns`)
          : tr.kind === "while" ? on : `now ${on}`);
        break;
      }
      const v = `${state}@${since}`;
      if (v !== sl.get(st) || beats.length) ctx.apply(sl, v, beats);
    }
  }
  /* who in the world moved a track, read from the effect list that did it */
  function envSource(w, text) {
    const r = (w.rules || []).find((x) => x.then === text);
    if (r) return `so the rule “${r.name}” says`;
    const a = (w.agendas || []).find((x) => x.then === text);
    if (a) return `${actorName(w, a.who)} saw to it`;
    const mo = (w.motives || []).find((x) => has(x, "does") && x.does.split(/\s*;\s*/).some((c) => c.trim().replace(/[.!]$/, "").trim() === text)); /* R31 */
    if (mo) return `${actorName(w, mo.who)} saw to it (${mo.aim} ${mo.what})`;
    for (const e of w.events || []) {
      if (e.then === text) return `as ${e.title} came`;
      for (const c of e.choices || []) if (c.then === text || c.else === text) return `after “${c.label}”`;
    }
    return "as the world's own rules say";
  }
  /** One effect from the world's own rules, events, choices, pursuits or promises: advance, redraw or turn to a state. */
  function envMove(w, st, ctx, op, text) {
    const t = trackOf(w, op.track), sl = slot(w, "env." + t.id), cur = trackOf(st, t.id), roll = envRoll(w, t, ctx), why = envSource(w, text), beats = [];
    let state = cur.state;
    if (op.to) {
      if (op.to === state) return;
      beats.push(envBeat(t, state, { state: envState(t, op.to) }, why)); state = op.to;
    } else for (let i = 0; i < op.steps; i++) { const nx = envNext(t, state, roll); beats.push(envBeat(t, state, nx, why)); state = nx.state.id; }
    ctx.apply(sl, `${state}@${ctx.turn}`, beats);
  }
  /** The cues the tracks' current states ask for; ones the registry lists as available come first, so a planned cue's
      fallback never takes the place of the real one. */
  function envCues(w, registry) {
    const caps = checkRegistry(registry), out = [];
    for (const t of w.tracks || []) { const x = envState(t, t.state); for (const c of (x && x.cues) || []) out.push({ cue: c.cue, params: c.params, source: "environment" }); }
    const rank = (c) => { const cap = caps && caps.get(c.cue); return cap && cap.status === "available" ? 0 : 1; };
    return out.map((c, i) => [c, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
  }
  /** Checks a track's cues against the capability registry: each must be in it, be weather, light, scenery or
      ambience, and use only settings the registry gives, within their limits. -> [errors] */
  function envCueErrors(t, registry) {
    const caps = checkRegistry(registry), errs = [];
    if (!caps || !t) return errs;
    for (const x of t.states || []) for (const c of (x && x.cues) || []) {
      const cap = caps.get(c.cue), at = `${t.name}, ${x.name}`;
      if (!cap) { errs.push(`${at}: there's no cue called ${c.cue}.`); continue; }
      if (!ENV_KINDS.includes(cap.kind)) { errs.push(`${at}: ${c.cue} isn't weather, light, scenery or ambience.`); continue; }
      for (const [k, v] of Object.entries(c.params || {})) {
        const spec = plain(cap.params) ? cap.params[k] : null;
        if (!spec) errs.push(`${at}: ${c.cue} has no setting called ${k}.`);
        else if (spec.type === "enum" && !(spec.options || []).includes(v)) errs.push(`${at}: ${c.cue} ${k} is one of ${(spec.options || []).join(", ")}.`);
        else if (spec.type === "number" && (typeof v !== "number" || (typeof spec.min === "number" && v < spec.min) || (typeof spec.max === "number" && v > spec.max))) errs.push(`${at}: ${c.cue} ${k} is a number from ${spec.min} to ${spec.max}.`);
        else if (spec.type === "string" && typeof v !== "string") errs.push(`${at}: ${c.cue} ${k} is a word.`);
      }
    }
    return errs;
  }
  /* the marks laws keep: a breach's turn for a law that is there and a turn already played; honoured flags for customs with a place */
  function lawMarkErrs(w, n) {
    const errs = [];
    for (const id of Object.keys(n.broke || {})) if (!lawOf(w, id) || n.broke[id] > w.turns) { errs.push("The world's record of broken laws is damaged."); break; }
    for (const id of n.honoured || []) { const l = lawOf(w, id); if (!l || !l.expects || !lawScope(w, l)) { errs.push("A custom marked as honoured isn't a custom with a place in this world."); break; } }
    if (new Set(n.honoured || []).size !== (n.honoured || []).length) errs.push("The world's marks repeat.");
    return errs;
  }
  /* after a definition change: forget breaches of laws that are gone, and honours that no longer fit */
  function tidyLawMarks(w) {
    const m = w.marks;
    if (!m || (!m.broke && !m.honoured)) return;
    const broke = {};
    for (const id of Object.keys(m.broke || {})) if (lawOf(w, id)) broke[id] = m.broke[id];
    const honoured = (m.honoured || []).filter((id) => { const l = lawOf(w, id); return l && l.expects && lawApplies(w, l, m.at || "") && !!lawScope(w, l); });
    w.marks = { ...m, broke, honoured }; settle(w);
  }
  /** Why a place or a codex entry can't be removed while a law depends on it (it holds the law, or the law applies there), or null. */
  function lawBlock(w, id) {
    const l = (w.laws || []).find((x) => x.who === id || (x.at || []).includes(id));
    return l ? `${l.name} ${l.who === id ? "is held" : "applies"} there. Change or remove that law first.` : null;
  }
  /* "taking from Old Shrine\narriving at Gate" <-> ["taking from Old Shrine", "arriving at Gate"]; places by name, comma separated */
  function makeLaw(input, w, old) {
    const pick = (k) => (input[k] === undefined && old ? old[k] : input[k]);
    const l = { id: old ? old.id : tidy(input.id) || newId("lw"), name: tidy(pick("name")) };
    const rawWho = input.who === undefined ? (old ? old.who || "" : "") : tidy(input.who);
    if (rawWho && !/^(?:the\s+)?(?:whole\s+)?world$/i.test(rawWho)) {
      const p = some(w.places) ? placeValue(w, rawWho) : { error: true }, e = (w.entities || []).find((x) => x.id === rawWho || lower(x.name) === lower(rawWho));
      const id = !p.error && p.value ? p.value : e ? e.id : null;
      if (!id) return { error: `There's no place or codex entry called "${rawWho}" to hold a law.` };
      l.who = id;
    }
    const mode = tidy(input.rule === undefined ? (old ? (old.expects ? "expects" : "forbids") : "forbids") : input.rule).toLowerCase();
    if (!["forbids", "expects"].includes(mode)) return { error: "A law either forbids some deeds or expects them." };
    const raw = input.deeds === undefined ? (old ? lawDeeds(old) : []) : Array.isArray(input.deeds) ? input.deeds : tidy(input.deeds).split(/\n+/);
    const deeds = raw.map(tidy).filter(Boolean);
    if (!deeds.length) return { error: `Name what ${l.name || "the law"} ${mode === "forbids" ? "forbids" : "expects"}: one deed to a line, such as “taking from Old Shrine”.` };
    l[mode] = deeds;
    const at = input.at === undefined ? (old ? old.at || [] : []) : Array.isArray(input.at) ? input.at : tidy(input.at).split(/\s*[,\n]\s*/).filter(Boolean);
    const places = [];
    for (const x of at) {
      const p = (w.places || []).find((y) => y.id === x || lower(y.name) === lower(tidy(x)) || lower(y.name.replace(/^the\s+/i, "")) === lower(tidy(x).replace(/^the\s+/i, "")));
      if (!p) return { error: `There's no place called "${tidy(x)}" for ${l.name || "the law"} to apply at.` };
      if (!places.includes(p.id)) places.push(p.id);
    }
    if (places.length) l.at = places;
    for (const k of ["witness", "broken", "honoured", "text"]) setOpt(l, k, pick(k));
    return { item: l };
  }
  /** The laws and customs that hold where the party is now (everywhere-laws included), for the stage. */
  function lawsHere(world) {
    if (!world || !some(world.laws) || !validateWorld(world).ok) return [];
    const marks = world.marks || {}, at = marks.at || "";
    return world.laws.filter((l) => lawApplies(world, l, at)).map((l) => ({ id: l.id, name: l.name, held: lawHeld(world, l), ...(l.forbids ? { forbids: l.forbids.slice() } : { expects: l.expects.slice() }),
      everywhere: !lawScope(world, l), ...(l.witness ? { witness: l.witness } : {}), ...(l.text ? { text: l.text } : {}),
      ...(l.expects && lawScope(world, l) ? { honoured: (marks.honoured || []).includes(l.id) } : {}),
      ...(marks.broke && has(marks.broke, l.id) ? { lastBroken: marks.broke[l.id] } : {}) }));
  }
  /* R26 in the brief, only in a world with laws: each law, who holds it, what it forbids or expects, where, when it is
     seen and what follows, whether it holds where the party is, and how long ago it was last broken */
  function lawsBrief(world) {
    if (!some(world.laws)) return {};
    const marks = world.marks || {}, at = marks.at || "";
    return { laws: world.laws.map((l) => { const sc = lawScope(world, l);
      return { name: l.name, heldBy: lawHeld(world, l), ...(l.forbids ? { forbids: l.forbids.slice() } : { expects: l.expects.slice() }),
        where: sc ? sc.map((p) => placeOf(world, p).name) : "everywhere", here: lawApplies(world, l, at), ...(l.witness ? { seenOnlyWhen: l.witness } : {}),
        ...(l.broken ? { broken: l.broken } : {}), ...(l.honoured ? { honoured: l.honoured } : {}), ...(l.text ? { text: l.text } : {}),
        ...(marks.broke && has(marks.broke, l.id) ? { lastBrokenTurnsAgo: world.turns - marks.broke[l.id] } : {}) }; }) };
  }
  /* "taking from Old Shrine" lines for the sheet, and back */
  const lawLines = (law) => lawDeeds(law).join("\n");
  /* how a track moves on, in words */
  function envMoves(t) {
    const out = [];
    if (has(t, "every")) out.push(`each state lasts ${t.every} turn${t.every === 1 ? "" : "s"}${t.states.some((x) => has(x, "lasts")) ? " unless it says otherwise" : ""}`);
    else for (const x of t.states) if (has(x, "lasts")) out.push(`${x.name} lasts ${x.lasts} turn${x.lasts === 1 ? "" : "s"}`);
    if (envTimed(t) && has(t, "journey")) out.push(`a journey takes ${t.journey} turns of it`);
    if (envTimed(t) && has(t, "rest")) out.push(`a rest takes ${t.rest} turns of it`);
    for (const x of t.on || []) out.push(/^(?:every|on|each|after|while|when)\b/i.test(x) ? x : `when ${x}`);
    out.push("and by the world's own rules");
    return out;
  }
  /** Each track as it stands, for the table and the storyteller: the state now, how long it has held and what comes next. */
  function environmentOf(world) {
    return (world.tracks || []).map((t) => {
      const x = envState(t, t.state), lasts = envLasts(t, t.state), i = t.states.indexOf(x);
      return { id: t.id, name: t.name, kind: t.kind, now: x.name, text: x.text || "", since: t.since, held: (world.turns || 0) - t.since, states: t.states.map((y) => y.name),
        ...(t.kind === "cycle" ? { next: t.states[(i + 1) % t.states.length].name } : {}), ...(lasts ? { changesIn: Math.max(1, lasts - ((world.turns || 0) - t.since)) } : {}),
        moves: envMoves(t), cues: (x.cues || []).map((c) => c.cue) };
    });
  }
  function envManifest(world) {
    return some(world.tracks) ? { tracks: world.tracks.map((t) => ({ name: t.name, kind: t.kind, now: envState(t, t.state).name, states: t.states.map((x) => x.name), moves: envMoves(t),
      reads: `${t.name} is ${t.states[0].name}` })) } : {};
  }
  function envBrief(world) {
    return some(world.tracks) ? { environment: environmentOf(world).map((e) => ({ track: e.name, now: e.now, ...(e.text ? { text: e.text } : {}), turnsSoFar: e.held,
      ...(e.next ? { next: e.next } : { next: "drawn by weight" }), ...(e.changesIn ? { changesIn: e.changesIn } : {}), movesOn: e.moves })) } : {};
  }
  const ENV_CANNOT = "Change an environment track (a time of day, a season, the weather, a tide) by saying so, in narration or an effect: it moves only with time, journeys and rests, and by the world's own rules. Conditions may read it (\"Weather is Storm\").";
  /* the world sheet writes states one to a line: "Night, lasts 4, cue light.mood tone=dark — Night falls." */
  function stateLines(t) {
    return ((t && t.states) || []).map((x) => [x.name, has(x, "lasts") ? `lasts ${x.lasts}` : "", has(x, "weight") ? `weight ${x.weight}` : "",
      ...(x.cues || []).map((c) => `cue ${c.cue}${Object.entries(c.params || {}).map(([k, v]) => ` ${k}=${v}`).join("")}`)].filter(Boolean).join(", ") + (x.text ? ` — ${x.text}` : "")).join("\n");
  }
  function readStateLines(text) {
    const states = [];
    for (const line of String(text == null ? "" : text).split(/\n+/)) {
      const l = line.trim();
      if (!l) continue;
      const cut = /^(.*?)\s+[—–|]\s*(.*)$/.exec(l) || /^(.*?)\s+-\s+(.*)$/.exec(l);
      const parts = (cut ? cut[1] : l).split(/\s*,\s*/), x = { name: parts[0].trim() };
      for (const p of parts.slice(1)) {
        let m;
        if ((m = /^lasts\s+(\d{1,4})(?:\s+turns?)?$/i.exec(p))) x.lasts = Number(m[1]);
        else if ((m = /^weight\s+(\d{1,3})$/i.exec(p))) x.weight = Number(m[1]);
        else if ((m = /^cue\s+([a-z][a-z0-9.-]{0,40})(?:\s+(.*))?$/i.exec(p))) {
          const params = {};
          for (const kv of String(m[2] || "").trim().split(/\s+(?=[a-z][a-zA-Z0-9]{0,23}\s*=)/).filter(Boolean)) {
            const q = /^([a-z][a-zA-Z0-9]{0,23})\s*=\s*(.+)$/.exec(kv.trim());
            if (!q) return { error: `Write a cue's settings as “kind=rain strength=0.8” (“${kv}” isn't one).` };
            const v = q[2].trim();
            params[q[1]] = /^-?\d+(?:\.\d+)?$/.test(v) ? Number(v) : v === "true" ? true : v === "false" ? false : v;
          }
          (x.cues = x.cues || []).push(Object.keys(params).length ? { cue: m[1].toLowerCase(), params } : { cue: m[1].toLowerCase() });
        } else return { error: `Write a state as “Night, lasts 4, cue light.mood tone=dark — Night falls.” (“${p}” isn't something a state can have).` };
      }
      if (cut && cut[2].trim()) x.text = cut[2].trim();
      states.push(x);
    }
    return { states };
  }
  /* states come as [{ name, … }] or as lines; a state keeps its id (and the track its state) across a redefinition */
  function makeTrack(input, w, old) {
    const pick = (k) => (input[k] === undefined && old ? old[k] : input[k]);
    const kind = lower(tidy(pick("kind")) || "cycle");
    const t = { id: old ? old.id : tidy(input.id) || newId("tk"), name: tidy(pick("name")), kind: /table|draw|weigh|random/.test(kind) ? "table" : /cycle|order|turn/.test(kind) ? "cycle" : kind };
    const raw = pick("states"), rs = Array.isArray(raw) ? { states: raw } : readStateLines(raw);
    if (rs.error) return rs;
    const used = new Set(), states = [];
    for (const s of rs.states) {
      if (!plain(s)) return { error: "A state is damaged." };
      const name = tidy(s.name), was = old && old.states.find((y) => lower(y.name) === lower(name));
      let id = tidy(s.id) || (was && was.id) || lower(name).normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "state";
      for (let n = 2; used.has(id); n++) id = `${id.replace(/-\d+$/, "")}-${n}`;
      used.add(id);
      const x = { id, name };
      setOpt(x, "text", s.text);
      for (const k of ["weight", "lasts"]) if (s[k] !== undefined && s[k] !== null && tidy(s[k]) !== "") x[k] = Number(tidy(s[k]));
      if (Array.isArray(s.cues) && s.cues.length) x.cues = s.cues.map((c) => (plain(c) && plain(c.params) && Object.keys(c.params).length ? { cue: c.cue, params: { ...c.params } } : { cue: plain(c) ? c.cue : c }));
      states.push(x);
    }
    t.states = states;
    if (old) {
      const keep = states.find((x) => x.id === old.state);
      if (!keep) { const o = envState(old, old.state); return { error: `${old.name} is ${o ? o.name : "in that state"} now, so that state can't go. Set ${old.name} to another state by hand first.` }; }
      t.state = keep.id; t.since = old.since;
    } else {
      const start = tidy(input.start), x = start ? byName(states, start, (y) => y.name) : states[0];
      if (start && !x) return { error: `${t.name || "The track"} has no state called "${start}".` };
      t.state = x ? x.id : ""; t.since = w.turns || 0;
    }
    for (const k of ["every", "journey", "rest"]) { const v = pick(k); if (v !== undefined && v !== null && tidy(v) !== "") t[k] = Number(tidy(v)); }
    const on = pick("on"), lines = Array.isArray(on) ? on.map(tidy).filter(Boolean) : tidy(on).split(/\n+/).map((x) => x.trim()).filter(Boolean);
    if (lines.length) t.on = lines;
    setOpt(t, "text", pick("text"));
    return { item: t };
  }
  /** add/update/remove a track; with opts.registry its cues are checked against the capability registry */
  function defineTrack(next, change, opts) {
    const r = defineItem(next, change);
    if (r.error || !r.item || !opts.registry) return r;
    const bad = envCueErrors(r.item, opts.registry);
    return bad.length ? { error: bad[0] } : r;
  }

  /* ---------- R2 shapes ---------- */
  const okName = (s, n = 80) => okText(s, n) && !!s.trim() && s === s.trim();
  const keysOnly = (o, allowed) => Object.keys(o).every((k) => allowed.includes(k));
  const optText = (o, k, n) => !has(o, k) || (okText(o[k], n) && o[k].trim() && o[k] === o[k].trim());
  function checkPlace(p) {
    if (!plain(p) || !ID.test(p.id) || !keysOnly(p, ["id", "name", "text", "links"])) return ["A place is damaged."];
    const errs = [];
    if (!okName(p.name)) errs.push("A place needs a name of up to 80 characters.");
    if (!optText(p, "text", LIMITS.placeText)) errs.push(`${p.name || "A place"}: the description is limited to ${LIMITS.placeText} characters.`);
    if (has(p, "links") && (!Array.isArray(p.links) || !p.links.length || p.links.length > LIMITS.places || !p.links.every((x) => typeof x === "string" && ID.test(x) && x !== p.id) || new Set(p.links).size !== p.links.length)) errs.push(`${p.name || "A place"}: its paths are damaged.`);
    return errs;
  }
  function checkRelation(r) {
    if (!plain(r) || !ID.test(r.id) || !keysOnly(r, ["id", "a", "b", "label", "value", "min", "max"])) return ["A relationship is damaged."];
    const errs = [];
    if (typeof r.a !== "string" || typeof r.b !== "string" || r.a === r.b) errs.push("A relationship joins two different characters.");
    if (!okName(r.label, LIMITS.label) || /[;]/.test(r.label)) errs.push(`A relationship needs a label of up to ${LIMITS.label} characters.`);
    for (const k of ["min", "max"]) if (has(r, k) && !Number.isSafeInteger(r[k])) errs.push("A relationship's limits are whole numbers.");
    if (!Number.isSafeInteger(r.value) || (has(r, "min") && r.value < r.min) || (has(r, "max") && r.value > r.max)) errs.push(`${r.label}: the value doesn't fit its limits.`);
    if (Number.isSafeInteger(r.min) && Number.isSafeInteger(r.max) && r.min > r.max) errs.push(`${r.label}: min is above max.`);
    return errs;
  }
  function checkRule(r) {
    if (!plain(r) || !ID.test(r.id) || !keysOnly(r, ["id", "name", "when", "then", "once", "text"])) return ["A rule is damaged."];
    const errs = [];
    if (!okName(r.name)) errs.push("A rule needs a name of up to 80 characters.");
    if (!okName(r.when, 200)) errs.push(`${r.name}: say when it happens.`);
    if (!okName(r.then, LIMITS.text)) errs.push(`${r.name}: say what it does.`);
    if (has(r, "once") && r.once !== true) errs.push(`${r.name}: "once" is either set or left out.`);
    if (!optText(r, "text", LIMITS.text)) errs.push(`${r.name}: its line is limited to ${LIMITS.text} characters.`);
    return errs;
  }
  function checkEvent(e) {
    if (!plain(e) || !ID.test(e.id) || !keysOnly(e, ["id", "title", "text", "chance", "when", "then", "choices", "once"])) return ["An event is damaged."];
    const errs = [];
    if (!okName(e.title)) errs.push("An event needs a title of up to 80 characters.");
    if (!optText(e, "text", LIMITS.placeText)) errs.push(`${e.title}: the description is limited to ${LIMITS.placeText} characters.`);
    if (!Number.isSafeInteger(e.chance) || e.chance < 1 || e.chance > 100) errs.push(`${e.title}: the chance is 1 to 100 in a hundred.`);
    if (has(e, "once") && e.once !== true) errs.push(`${e.title}: "once" is either set or left out.`);
    if (!optText(e, "when", 200)) errs.push(`${e.title}: bad condition.`);
    if (!optText(e, "then", LIMITS.text)) errs.push(`${e.title}: bad effects.`);
    if (has(e, "choices")) {
      if (!Array.isArray(e.choices) || !e.choices.length || e.choices.length > LIMITS.choices) errs.push(`${e.title}: 1 to ${LIMITS.choices} choices.`);
      else for (const c of e.choices) {
        if (!plain(c) || !keysOnly(c, ["label", "check", "then", "else"]) || !okName(c.label) || !optText(c, "check", 80) || !optText(c, "then", LIMITS.text) || !optText(c, "else", LIMITS.text)) { errs.push(`${e.title}: a choice is damaged.`); continue; }
        if (has(c, "else") && !has(c, "check")) errs.push(`${e.title}: "${c.label}" has an "else" but no check.`);
      }
    }
    if (!has(e, "choices") && !has(e, "then") && !has(e, "text")) errs.push(`${e.title}: an event needs a description, an effect or choices.`);
    return errs;
  }
  function checkQuest(q) {
    if (!plain(q) || !ID.test(q.id) || !keysOnly(q, ["id", "title", "goal", "text", "opens", "closes"])) return ["A quest is damaged."];
    const errs = [];
    if (!okName(q.title)) errs.push("A quest needs a title of up to 80 characters.");
    if (!okName(q.goal, 200)) errs.push(`${q.title}: say what completes it.`);
    if (!optText(q, "text", LIMITS.placeText)) errs.push(`${q.title}: the description is limited to ${LIMITS.placeText} characters.`);
    if (!optText(q, "opens", 200) || !optText(q, "closes", 200)) errs.push(`${q.title}: bad opening or closing condition.`);
    return errs;
  }
  /** R16 opportunities: where a quest stands in a state. "waiting" until its "opens" condition first holds, then "open"
      until it is "done", or "lost" if its "closes" condition holds first. Each step is a recorded mark, so it undoes. */
  function questState(w, s, q) {
    const m = (s && s.marks) || {};
    if ((m.done || []).includes(q.id)) return "done";
    if ((m.lost || []).includes(q.id)) return "lost";
    if (has(q, "opens") && !(m.opened || []).includes(q.id)) return "waiting";
    return "open";
  }
  function checkItem(x) {
    if (!plain(x) || !ID.test(x.id) || !keysOnly(x, ["id", "name", "text", "holder", "qty"])) return ["An item is damaged."];
    const errs = [];
    if (!okName(x.name, LIMITS.label) || /[;,]/.test(x.name)) errs.push(`An item needs a name of up to ${LIMITS.label} characters, without commas.`);
    if (!optText(x, "text", LIMITS.placeText)) errs.push(`${x.name || "An item"}: the description is limited to ${LIMITS.placeText} characters.`);
    if (!Number.isSafeInteger(x.qty) || x.qty < 0 || x.qty > LIMITS.itemQty) errs.push(`${x.name || "An item"}: the count is 0 to ${LIMITS.itemQty}.`);
    if (has(x, "holder") && (typeof x.holder !== "string" || !ID.test(x.holder))) errs.push(`${x.name || "An item"}: who holds it is damaged.`);
    return errs;
  }
  /* R14 Codex: the world's own kinds of thing (a faction, a settlement, a law, a ship: whatever this world has) and the
     things of each kind. Nothing is predefined: a new world has no kinds at all until its author adds one. */
  function checkKind(k) {
    if (!plain(k) || !ID.test(k.id) || !keysOnly(k, ["id", "label", "text", "fields"])) return ["A kind is damaged."];
    const errs = [];
    if (!okName(k.label, LIMITS.label) || /[;,]/.test(k.label)) errs.push(`A kind needs a name of up to ${LIMITS.label} characters, without commas.`);
    if (!optText(k, "text", LIMITS.placeText)) errs.push(`${k.label || "A kind"}: the description is limited to ${LIMITS.placeText} characters.`);
    if (has(k, "fields")) {
      if (!Array.isArray(k.fields) || !k.fields.length || k.fields.length > LIMITS.kindFields) errs.push(`${k.label}: 1 to ${LIMITS.kindFields} traits (leave them out when there are none).`);
      else k.fields.forEach((f, i) => errs.push(...checkField(f, k.fields.slice(0, i)).map((x) => `${k.label}: ${x}`)));
    }
    return errs;
  }
  function checkEntity(e) {
    if (!plain(e) || !ID.test(e.id) || !keysOnly(e, ["id", "kind", "name", "text", "place", "values"])) return ["An entry in the codex is damaged."];
    const errs = [];
    if (!okName(e.name, LIMITS.label) || /[;,]/.test(e.name)) errs.push(`A codex entry needs a name of up to ${LIMITS.label} characters, without commas.`);
    if (typeof e.kind !== "string" || !ID.test(e.kind)) errs.push(`${e.name || "A codex entry"}: its kind is damaged.`);
    if (!optText(e, "text", LIMITS.placeText)) errs.push(`${e.name || "A codex entry"}: the description is limited to ${LIMITS.placeText} characters.`);
    if (has(e, "place") && (typeof e.place !== "string" || !ID.test(e.place))) errs.push(`${e.name || "A codex entry"}: its place is damaged.`);
    if (has(e, "values") && !plain(e.values)) errs.push(`${e.name || "A codex entry"}: its traits are damaged.`);
    return errs;
  }
  /* R15 Meanwhile: what a character or a codex entry pursues on its own, between the party's turns. An agenda acts only
     on its trigger, only through the world's own effects, and every time it acts the story says who did what and why,
     so nothing happens off-screen without a name on it. "until" ends the pursuit for good once its goal is met. */
  function checkAgenda(a) {
    if (!plain(a) || !ID.test(a.id) || !keysOnly(a, ["id", "who", "goal", "when", "then", "until", "text"])) return ["A pursuit is damaged."];
    const errs = [];
    if (typeof a.who !== "string" || !ID.test(a.who)) errs.push("A pursuit needs someone to pursue it.");
    if (!okName(a.goal, 120)) errs.push("A pursuit needs a goal of up to 120 characters.");
    if (!okName(a.when, 200)) errs.push(`${a.goal || "A pursuit"}: say when they act.`);
    if (!okName(a.then, LIMITS.text)) errs.push(`${a.goal || "A pursuit"}: say what they do.`);
    if (!optText(a, "until", 200)) errs.push(`${a.goal || "A pursuit"}: bad "until".`);
    if (!optText(a, "text", LIMITS.text)) errs.push(`${a.goal || "A pursuit"}: its line is limited to ${LIMITS.text} characters.`);
    return errs;
  }
  /* R31: a motive's shape; what it is about, its "unless", "when" and "does" are read against the world in checkScripts */
  function checkMotive(mo) {
    if (!plain(mo) || !ID.test(mo.id) || !keysOnly(mo, ["id", "who", "aim", "what", "weight", "unless", "when", "does", "text"])) return ["A motive is damaged."];
    const errs = [], name = typeof mo.what === "string" ? mo.what : "A motive";
    if (typeof mo.who !== "string" || !ID.test(mo.who)) errs.push("A motive belongs to someone.");
    if (mo.aim !== "wants" && mo.aim !== "fears") errs.push(`${name}: a motive is something someone wants or fears.`);
    if (!okName(mo.what, 200) || /;/.test(mo.what)) errs.push("A motive says what it is about, in up to 200 characters, without semicolons.");
    if (has(mo, "weight") && (!Number.isSafeInteger(mo.weight) || mo.weight < 1 || mo.weight > MOTIVE.weight)) errs.push(`${name}: a motive's weight is a whole number from 1 to ${MOTIVE.weight}.`);
    for (const k of ["unless", "when"]) if (!optText(mo, k, 200) || (has(mo, k) && /;/.test(mo[k]))) errs.push(`${name}: bad "${k}".`);
    if (!optText(mo, "does", LIMITS.text)) errs.push(`${name}: what they do for it is limited to ${LIMITS.text} characters.`);
    if (!optText(mo, "text", LIMITS.text)) errs.push(`${name}: its line is limited to ${LIMITS.text} characters.`);
    if (has(mo, "when") && !has(mo, "does")) errs.push(`${name}: "when" says when they act on it, so say what they do.`);
    return errs;
  }
  function checkKnowledge(k) {
    if (!plain(k) || !ID.test(k.id) || !keysOnly(k, ["id", "name", "text", "learned", "tellable"])) return ["Something to learn is damaged."];
    const errs = [];
    if (has(k, "tellable") && k.tellable !== true) errs.push(`${k.name || "Something to learn"}: "tellable" is either set or left out.`); /* R33 */
    if (!okName(k.name) || /[;]/.test(k.name)) errs.push("Something to learn needs a name of up to 80 characters, without semicolons.");
    if (!optText(k, "text", LIMITS.placeText)) errs.push(`${k.name || "Something to learn"}: the description is limited to ${LIMITS.placeText} characters.`);
    if (!optText(k, "learned", 200)) errs.push(`${k.name || "Something to learn"}: bad condition for learning it.`);
    return errs;
  }
  function checkStanding(sd) {
    if (!plain(sd) || !ID.test(sd.id) || !keysOnly(sd, ["id", "who", "label", "value", "min", "max", "deeds"])) return ["A standing is damaged."];
    const errs = [];
    if (typeof sd.who !== "string" || !ID.test(sd.who)) errs.push("A standing belongs to a place or a codex entry.");
    if (has(sd, "label") && (!okName(sd.label, LIMITS.label) || /[;,]/.test(sd.label))) errs.push(`A standing's name is up to ${LIMITS.label} characters, without commas.`);
    for (const k of ["min", "max"]) if (has(sd, k) && !Number.isSafeInteger(sd[k])) errs.push("A standing's limits are whole numbers.");
    if (!Number.isSafeInteger(sd.value) || (has(sd, "min") && sd.value < sd.min) || (has(sd, "max") && sd.value > sd.max)) errs.push("A standing's value doesn't fit its limits.");
    if (Number.isSafeInteger(sd.min) && Number.isSafeInteger(sd.max) && sd.min > sd.max) errs.push("A standing's min is above its max.");
    if (has(sd, "deeds")) {
      if (!Array.isArray(sd.deeds) || !sd.deeds.length || sd.deeds.length > LIMITS.deeds) errs.push(`A standing answers to 1 to ${LIMITS.deeds} deeds (leave them out when there are none).`);
      else for (const d of sd.deeds) if (!plain(d) || !keysOnly(d, ["on", "by", "text"]) || !okName(d.on, 200) || /;/.test(d.on) || !Number.isSafeInteger(d.by) || d.by === 0
        || Math.abs(d.by) > LIMITS.mod || !optText(d, "text", LIMITS.text)) { errs.push("A standing's deed is damaged."); break; }
    }
    return errs;
  }
  function checkPromiseKind(k) {
    if (!plain(k) || !ID.test(k.id) || !keysOnly(k, ["id", "name", "kept", "broken", "text"])) return ["A kind of promise is damaged."];
    const errs = [];
    if (!okName(k.name, LIMITS.label) || /[;,|()]/.test(k.name)) errs.push(`A kind of promise needs a name of up to ${LIMITS.label} characters, without commas or brackets.`);
    for (const x of ["kept", "broken"]) {
      if (!optText(k, x, LIMITS.text)) errs.push(`${k.name || "A kind of promise"}: what ${x === "kept" ? "keeping" : "breaking"} it does is limited to ${LIMITS.text} characters.`);
      else if (has(k, x) && /\{(?!to\}|by\})[^}]*\}/.test(k[x])) errs.push(`${k.name || "A kind of promise"}: only {to} and {by} stand in for names.`);
    }
    if (!optText(k, "text", LIMITS.text)) errs.push(`${k.name || "A kind of promise"}: its description is limited to ${LIMITS.text} characters.`);
    return errs;
  }
  function checkCue(c) {
    if (!plain(c) || !keysOnly(c, ["when", "cue", "params"]) || !okName(c.when, 200) || typeof c.cue !== "string" || !/^[a-z][a-z0-9.-]{0,40}$/.test(c.cue)) return ["A presentation cue is damaged."];
    if (has(c, "params") && (!plain(c.params) || Object.keys(c.params).length > 8 || !Object.keys(c.params).every((k) => /^[a-z][a-zA-Z0-9]{0,23}$/.test(k) && prim(c.params[k]) && (typeof c.params[k] !== "string" || okText(c.params[k], 80))))) return [`The cue ${c.cue} has damaged settings.`];
    return [];
  }
  function listErrs(w, key, max, check, label) {
    if (!has(w, key) || w[key] === undefined) return [];
    const v = w[key];
    if (!Array.isArray(v) || !v.length || v.length > max) return [`${label}: 1 to ${max} (leave it out when there are none).`];
    const errs = [];
    v.forEach((x) => errs.push(...check(x)));
    if (!errs.length && v[0] && has(v[0], "id") && new Set(v.map((x) => x.id)).size !== v.length) errs.push(`${label}: ids repeat.`);
    return errs;
  }
  /** Shape and cross-reference checks for everything R2 adds. Scripts are read against the world last. */
  function checkModel(w) {
    const errs = [];
    errs.push(...listErrs(w, "places", LIMITS.places, checkPlace, "Places"));
    errs.push(...listErrs(w, "charFields", LIMITS.charFields, (f) => checkField(f), "Character stats"));
    errs.push(...listErrs(w, "relations", LIMITS.relations, checkRelation, "Relationships"));
    errs.push(...listErrs(w, "rules", LIMITS.rules, checkRule, "Rules"));
    errs.push(...listErrs(w, "events", LIMITS.events, checkEvent, "Events"));
    errs.push(...listErrs(w, "quests", LIMITS.quests, checkQuest, "Quests"));
    errs.push(...listErrs(w, "presentation", LIMITS.cues, checkCue, "Presentation"));
    errs.push(...listErrs(w, "items", LIMITS.items, checkItem, "Items"));
    errs.push(...listErrs(w, "kinds", LIMITS.kinds, checkKind, "Kinds"));
    errs.push(...listErrs(w, "entities", LIMITS.entities, checkEntity, "Codex"));
    errs.push(...listErrs(w, "agendas", LIMITS.agendas, checkAgenda, "Pursuits"));
    errs.push(...listErrs(w, "knowledge", LIMITS.knowledge, checkKnowledge, "Things to learn"));
    errs.push(...listErrs(w, "standings", LIMITS.standings, checkStanding, "Standings"));
    errs.push(...listErrs(w, "promiseKinds", LIMITS.promiseKinds, checkPromiseKind, "Kinds of promise"));
    errs.push(...listErrs(w, "markets", TRADE.markets, checkMarket, "Markets"));
    errs.push(...listErrs(w, "laws", LAW.laws, checkLaw, "Laws and customs"));
    errs.push(...listErrs(w, "tracks", ENV.tracks, checkTrack, "Environment tracks")); /* R27 */
    errs.push(...listErrs(w, "motives", MOTIVE.motives, checkMotive, "Motives")); /* R31 */
    if (errs.length) return errs;
    if (some(w.promiseKinds) && new Set(w.promiseKinds.map((k) => lower(k.name))).size !== w.promiseKinds.length) errs.push("Two kinds of promise share a name.");
    const places = w.places || [], cfs = w.charFields || [];
    if (new Set(places.map((p) => lower(p.name))).size !== places.length) errs.push("Two places share a name.");
    for (const p of places) for (const l of p.links || []) if (!places.some((x) => x.id === l)) errs.push(`${p.name} has a path to a place that isn't there.`);
    cfs.forEach((f, i) => { for (const o of cfs.slice(0, i)) if (o.id === f.id || lower(o.label) === lower(f.label)) errs.push(`The stat ${f.label} is defined twice.`); });
    if (new Set(w.characters.map((c) => lower(c.name))).size !== w.characters.length) errs.push("Two characters share a name.");
    for (const c of w.characters) {
      if (!cfs.length) { if (has(c, "stats")) errs.push(`${c.name} has stats but the world defines none.`); continue; }
      if (!plain(c.stats) || Object.keys(c.stats).length !== cfs.length) { errs.push(`${c.name}'s stats don't match the world's stats.`); continue; }
      for (const f of cfs) {
        if (!has(c.stats, f.id)) { errs.push(`${c.name} has no ${f.label}.`); continue; }
        const v = parseValue({ ...f, label: `${c.name} ${f.label}` }, c.stats[f.id]);
        if (v.error || v.value !== c.stats[f.id]) errs.push(`${c.name} ${f.label}: saved value doesn't fit.`);
      }
    }
    const items = w.items || [], taken = new Set(w.fields.map((f) => lower(f.label)));
    if (new Set(items.map((x) => lower(x.name))).size !== items.length) errs.push("Two items share a name.");
    for (const x of items) {
      if (taken.has(lower(x.name))) errs.push(`${x.name} is both a field and an item.`);
      if (x.holder && !w.characters.some((c) => c.id === x.holder) && !places.some((p) => p.id === x.holder)) errs.push(`${x.name} is held by someone who isn't in the world.`);
    }
    const kinds = w.kinds || [], ents = w.entities || [];
    if (new Set(kinds.map((k) => lower(k.label))).size !== kinds.length) errs.push("Two kinds share a name.");
    if (ents.length && !kinds.length) errs.push("The codex has entries but no kinds.");
    const named = new Set([...w.characters.map((c) => lower(c.name)), ...places.map((p) => lower(p.name)), ...items.map((x) => lower(x.name)), ...taken]);
    if (new Set(ents.map((e) => lower(e.name))).size !== ents.length) errs.push("Two codex entries share a name.");
    for (const e of ents) {
      if (named.has(lower(e.name))) errs.push(`${e.name} is already the name of something else in this world.`);
      const k = kindOf(w, e.kind);
      if (!k) { errs.push(`${e.name} is of a kind that isn't in the world.`); continue; }
      if (e.place && !places.some((p) => p.id === e.place)) errs.push(`${e.name} is somewhere that isn't in the world.`);
      const kfs = k.fields || [];
      if (!kfs.length) { if (has(e, "values")) errs.push(`${e.name} has traits but ${k.label} defines none.`); continue; }
      if (!plain(e.values) || Object.keys(e.values).length !== kfs.length) { errs.push(`${e.name}'s traits don't match ${k.label}.`); continue; }
      for (const f of kfs) {
        if (!has(e.values, f.id)) { errs.push(`${e.name} has no ${f.label}.`); continue; }
        const v = parseValue({ ...f, label: `${e.name} ${f.label}` }, e.values[f.id]);
        if (v.error || v.value !== e.values[f.id]) errs.push(`${e.name} ${f.label}: saved value doesn't fit.`);
      }
    }
    for (const a of w.agendas || []) if (!actorOf(w, a.who)) errs.push(`"${a.goal}" is pursued by someone who isn't in the world.`);
    if (some(w.motives)) { /* R31: each motive is someone's, at most MOTIVE.perPerson each, never the same one twice */
      const count = {}, seen = new Set();
      for (const mo of w.motives) {
        if (!personOf(w, mo.who)) { errs.push(`"${mo.aim} ${mo.what}" is held by someone who isn't in the world.`); continue; }
        count[mo.who] = (count[mo.who] || 0) + 1;
        const g = motiveGoal(w, mo), k = `${mo.who}|${mo.aim}|${g.kind && !g.error ? g.kind + "|" + lower(g.name) : bareName(mo.what).replace(/^the\s+/, "")}`;
        if (seen.has(k)) errs.push(`${motiveWords(w, mo)} is defined twice.`);
        seen.add(k);
      }
      for (const who of Object.keys(count)) if (count[who] > MOTIVE.perPerson) errs.push(`${actorName(w, who)} holds up to ${MOTIVE.perPerson} motives.`);
    }
    const lore = w.knowledge || [];
    if (new Set(lore.map((k) => lower(k.name))).size !== lore.length) errs.push("Two things to learn share a name.");
    if (some(w.standings)) {
      const others = new Set(targets(w).filter((t) => !/^stand\./.test(t.path)).flatMap((t) => t.lc)), mine = new Set();
      for (const sd of w.standings) {
        if (!standerOf(w, sd.who)) { errs.push("A standing belongs to a place or codex entry that isn't in the world."); continue; }
        const n = lower(standingName(w, sd));
        if (mine.has(n)) errs.push(`${standingName(w, sd)} is defined twice.`);
        if (others.has(n)) errs.push(`${standingName(w, sd)} is already the name of something else in this world.`);
        mine.add(n);
      }
    }
    if (some(w.markets)) errs.push(...checkMarkets(w));
    if (some(w.laws)) errs.push(...checkLaws(w)); /* R26 */
    if (some(w.tracks)) errs.push(...checkTracks(w)); /* R27 */
    const pairs = new Set();
    for (const r of w.relations || []) {
      if (!w.characters.some((c) => c.id === r.a) || !w.characters.some((c) => c.id === r.b)) errs.push(`${r.label} joins someone who isn't in the world.`);
      const k = [r.a, r.b].sort().join("|") + "|" + lower(r.label);
      if (pairs.has(k)) errs.push(`${r.label} between the same two characters is defined twice.`);
      pairs.add(k);
    }
    if (has(w, "marks")) {
      const m = w.marks, n = normMarks(m);
      if (!plain(m) || !keysOnly(m, ["at", "pending", "spent", "done", "due", "over", "opened", "lost", "seen", "known", "time", "vows", "broke", "honoured", "minds", "ended"]) || !n || canonical(n) !== canonical(m)) errs.push("The world's marks are damaged.");
      else {
        if (n.at && !places.some((p) => p.id === n.at)) errs.push("The party is somewhere that isn't in the world.");
        if (n.pending && !(w.events || []).some((e) => e.id === n.pending && some(e.choices))) errs.push("The waiting event isn't in the world.");
        for (const id of n.spent || []) if (!(w.rules || []).some((r) => r.id === id && r.once)) errs.push("A spent rule isn't in the world.");
        for (const id of n.done || []) if (!(w.quests || []).some((q) => q.id === id)) errs.push("A finished quest isn't in the world.");
        for (const id of n.over || []) if (!(w.agendas || []).some((a) => a.id === id)) errs.push("A finished pursuit isn't in the world.");
        for (const id of n.seen || []) if (!(w.events || []).some((e) => e.id === id && e.once === true)) errs.push("An event marked as happened isn't a once-only event in the world.");
        if (new Set(n.seen || []).size !== (n.seen || []).length) errs.push("The world's marks repeat.");
        if (new Set(n.over || []).size !== (n.over || []).length) errs.push("The world's marks repeat.");
        for (const id of n.ended || []) if (typeof id !== "string" || !motiveOf(w, id)) errs.push("A motive marked as ended isn't in the world."); /* R31 */
        if (new Set(n.ended || []).size !== (n.ended || []).length) errs.push("The world's marks repeat.");
        for (const k of ["opened", "lost"]) {
          for (const id of n[k] || []) if (!(w.quests || []).some((q) => q.id === id && (k === "opened" ? has(q, "opens") : has(q, "closes")))) errs.push("A quest's chance is marked but the quest has no such condition.");
          if (new Set(n[k] || []).size !== (n[k] || []).length) errs.push("The world's marks repeat.");
        }
        for (const id of n.lost || []) if ((n.done || []).includes(id)) errs.push("A quest is both done and lost.");
        for (const id of n.known || []) if (!knowledgeOf(w, id)) errs.push("The party knows something that isn't in the world.");
        if (new Set(n.known || []).size !== (n.known || []).length) errs.push("The world's marks repeat.");
        if (n.minds) for (const who of Object.keys(n.minds)) { /* R30: each one who knows is in the world, and knows only what it has, once */
          const p = personOf(w, who), list = n.minds[who];
          if (!p) { errs.push("Someone who isn't in the world knows something."); break; }
          if (list.some((id) => typeof id !== "string" || !knowledgeOf(w, id))) { errs.push(`${p.name} knows something that isn't in the world.`); break; }
          if (new Set(list).size !== list.length) { errs.push("The world's marks repeat."); break; }
        }
        if (n.time) {
          /* a world keeps time only for happenings its own conditions watch, and never for a turn not yet played */
          const keys = Object.keys(n.time), watch = watchedKeys(w);
          if (keys.length > LIMITS.stamps || keys.some((k) => !watch.has(k) || !happeningName(w, k) || n.time[k] > w.turns)) errs.push("The world's record of when things happened is damaged.");
        }
        if (new Set(n.spent || []).size !== (n.spent || []).length || new Set(n.done || []).size !== (n.done || []).length) errs.push("The world's marks repeat.");
        if (n.vows) {
          /* R24: each promise reads; an open one still reads against this world and is not past its turn */
          const ids = Object.keys(n.vows);
          if (ids.length > LIMITS.vows || ids.some((id) => !ID.test(id))) errs.push("The world's promises are damaged.");
          else {
            let open = 0;
            for (const id of ids) {
              const v = readVow(w, n.vows[id], true);
              if (v.error) { errs.push(v.error); break; }
              /* an undo can reopen a promise whose turn has gone by; the next turn settles it */
              if (v.state === "open") open++;
            }
            if (open > LIMITS.openVows) errs.push(`Up to ${LIMITS.openVows} promises can be open at once.`);
          }
        }
        if (n.broke || n.honoured) errs.push(...lawMarkErrs(w, n)); /* R26 */
        if (n.due) {
          const ids = Object.keys(n.due);
          if (ids.length > MAX_DUE || ids.some((id) => !ID.test(id))) errs.push("The foretold changes are damaged.");
          else for (const id of ids) { const d = readDue(w, n.due[id]); if (d.error) { errs.push("A foretold change is damaged: " + (d.error === "damaged" ? "it can't be read." : d.error)); break; } }
        }
      }
    }
    if (has(w, "origin")) {
      const o = w.origin;
      if (!plain(o) || !keysOnly(o, ["worldId", "rev", "digest", "name", "turn"]) || typeof o.worldId !== "string" || !ID.test(o.worldId) || !Number.isSafeInteger(o.rev) || o.rev < 1
        || typeof o.digest !== "string" || !HEX64.test(o.digest) || !okText(o.name, LIMITS.name) || !Number.isSafeInteger(o.turn) || o.turn < 0) errs.push("The branch record is damaged.");
    }
    if (!errs.length) errs.push(...checkScripts(w));
    return errs;
  }
  /** Every rule, event, quest and cue must read against this world, so a turn never meets a rule it can't run. */
  function checkScripts(w) {
    const errs = [], add = (who, r) => { if (r && r.error) errs.push(`${who}: ${r.error}`); };
    for (const r of w.rules || []) {
      add(`Rule "${r.name}"`, readTrigger(w, r.when));
      const l = readList(w, r.then); add(`Rule "${r.name}"`, l);
      if (!l.error && !l.list.length) errs.push(`Rule "${r.name}" does nothing.`);
    }
    for (const e of w.events || []) {
      if (has(e, "when") && !isJourney(e.when) && !restWhen(w, e.when)) add(`Event "${e.title}"`, readCond(w, e.when));
      if (has(e, "then")) add(`Event "${e.title}"`, readList(w, e.then));
      for (const c of e.choices || []) {
        if (has(c, "check")) add(`Event "${e.title}", "${c.label}"`, readCheck(w, c.check));
        for (const k of ["then", "else"]) if (has(c, k)) add(`Event "${e.title}", "${c.label}"`, readList(w, c[k]));
      }
    }
    for (const q of w.quests || []) {
      add(`Quest "${q.title}"`, readCond(w, q.goal));
      for (const k of ["opens", "closes"]) if (has(q, k)) add(`Quest "${q.title}"`, readCond(w, q[k]));
    }
    for (const a of w.agendas || []) {
      const who = `${actorName(w, a.who)}'s pursuit "${a.goal}"`;
      add(who, readTrigger(w, a.when));
      const l = readList(w, a.then); add(who, l);
      if (!l.error && !l.list.length) errs.push(`${who} does nothing.`);
      if (has(a, "until")) add(who, readCond(w, a.until));
    }
    for (const mo of w.motives || []) { /* R31 */
      const who = `${motiveWords(w, mo)}`;
      add(who, motiveGoal(w, mo));
      if (has(mo, "unless")) add(`${who}, unless`, motiveUnless(w, mo));
      if (has(mo, "when")) add(`${who}, when`, readTrigger(w, mo.when));
      if (has(mo, "does")) add(`${who}, does`, readMotiveDoes(w, mo));
    }
    for (const c of w.presentation || []) add(`Cue ${c.cue}`, readCond(w, c.when));
    for (const k of w.knowledge || []) if (has(k, "learned")) add(`"${k.name}"`, readCond(w, k.learned));
    for (const sd of w.standings || []) for (const d of sd.deeds || []) add(standingName(w, sd), readDeed(w, d.on));
    /* R24: a kind's consequences are read in full when a promise is made (who is owed it is known then); the parts that
       name no one ({to}, {by}) must read now */
    for (const k of w.promiseKinds || []) for (const x of ["kept", "broken"]) if (has(k, x)) {
      const fixed = k[x].split(/\s*;\s*/).filter((c) => !/\{(?:to|by)\}/.test(c)).join("; ");
      if (fixed.trim()) add(`${k.name}, when ${x}`, readList(w, fixed, { inPromise: true }));
    }
    errs.push(...tradeScriptErrs(w));
    errs.push(...lawScriptErrs(w)); /* R26 */
    errs.push(...envScriptErrs(w)); /* R27 */
    return errs;
  }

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
    for (const k of Object.keys(c)) if (!["id", "name", "facts", "stats"].includes(k)) errs.push(`Character: unknown property ${k}.`);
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
    for (const k of Object.keys(w)) if (!["id", "schemaVersion", "rev", "createdAt", "updatedAt", "visibility", "name", "premise", "seed", "fields", "values", "facts", "characters", "turns", "log",
      "places", "charFields", "relations", "rules", "events", "quests", "marks", "presentation", "origin", "items", "kinds", "entities", "agendas", "knowledge", "standings", "promiseKinds", "markets", "laws", "tracks", "motives"].includes(k)) errors.push(`Unknown world property ${k}.`);
    if (!errors.length) errors.push(...checkModel(w));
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
    define: ["rev", "kind", "at", "note", "digestBefore", "digestAfter", "prior", "hash"],
    turn: ["rev", "kind", "at", "proposalId", "action", "narration", "changes", "factsAdded", "rolls", "story", "digestBefore", "digestAfter", "turn", "source", "hash"],
    edit: ["rev", "kind", "at", "proposalId", "action", "narration", "changes", "factsAdded", "rolls", "story", "digestBefore", "digestAfter", "hash"],
    undo: ["rev", "kind", "at", "undoes", "action", "changes", "factsRemoved", "digestBefore", "digestAfter", "hash"],
  };
  function checkChanges(list) {
    return Array.isArray(list) && list.length <= LIMITS.changes && list.every((c) => plain(c) && Object.keys(c).every((k) => ["field", "label", "from", "to"].includes(k))
      && typeof c.field === "string" && PATH.test(c.field) && typeof c.label === "string" && c.label.length <= 200
      && prim(c.from) && prim(c.to) && c.from !== c.to) && new Set(list.map((c) => c.field)).size === list.length;
  }
  const checkStory = (list) => Array.isArray(list) && list.length >= 1 && list.length <= LIMITS.story
    && list.every((b) => plain(b) && keysOnly(b, ["kind", "text"]) && BEATS.includes(b.kind) && okText(b.text, LIMITS.beat) && b.text.trim());
  const checkFacts = (list) => Array.isArray(list) && list.length <= LIMITS.facts && list.every((x) => okText(x, LIMITS.fact) && x.trim());
  function checkRolls(list) {
    return Array.isArray(list) && list.length <= LIMITS.rolls && list.every((r) => plain(r) && Object.keys(r).every((k) => ["expr", "dice", "mod", "total", "vs", "outcome", "why"].includes(k))
      && (r.why === undefined || (okText(r.why, 200) && r.why.trim()))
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
    if (e.kind === "define") {
      if (!okText(e.note, 200)) errs.push(`${where}: bad note.`);
      if (has(e, "prior") && (created || !plain(e.prior) || !Object.keys(e.prior).length || !Object.keys(e.prior).every((k) => PRIOR_KEYS.includes(k))
        || canonical(e.prior).length > LIMITS.prior)) errs.push(`${where}: damaged record of the earlier definition.`);
    }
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
      if (has(e, "story") && !checkStory(e.story)) errs.push(`${where}: damaged story.`);
      if (has(e, "source") && sourceError(e.source)) errs.push(`${where}: damaged source.`);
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
    const r = rewind(w, 0);
    return r.error ? [r.error] : errors;
  }
  /** Walks back from the saved state to just after revision toRev, reversing each entry from its own record and checking
      that it rebuilds the entry's earlier digest. A define that changed the state can't be reversed, so the walk stops
      there ({ blocked }); one that left the state alone (a rename, presentation) is stepped over. */
  function rewind(w, toRev) {
    const log = w.log, st = work(w);
    for (let i = log.length - 1; i >= 0; i--) {
      const e = log[i];
      if (e.rev <= toRev) return { st, rev: e.rev };
      if (e.kind === "define") {
        if (e.digestBefore !== undefined && e.digestBefore === e.digestAfter) continue;
        if (!e.prior) return { st, blocked: e };
        /* a definition change keeps what it replaced, so the walk restores it and checks the earlier digest */
        for (const k of Object.keys(e.prior)) { if (e.prior[k] === null) delete st[k]; else st[k] = clone(e.prior[k]); }
        settle(st);
        if (digest(st) !== e.digestBefore) return { error: `Revision ${e.rev} can't be traced back: its record doesn't rebuild the earlier definition.` };
        continue;
      }
      /* read each change against the definition the world had at that point (st, with earlier definitions restored), so a
         later definition change (a stat or a quest condition removed) doesn't strand the history before it */
      for (const c of e.changes) {
        const sl = slot(st, c.field);
        if (!sl || sl.get(st) !== c.to) return { error: `Revision ${e.rev} records a change the state doesn't show.` };
        const back = sl.parse(c.from);
        if (back.error || back.value !== c.from) return { error: `Revision ${e.rev} records an earlier value that doesn't fit ${sl.label}.` };
        sl.set(st, c.from);
      }
      settle(st);
      if (e.kind === "undo") st.facts = st.facts.concat(e.factsRemoved);
      else {
        const n = e.factsAdded.length, tail = st.facts.slice(st.facts.length - n);
        if (n && canonical(tail) !== canonical(e.factsAdded)) return { error: `Revision ${e.rev} records facts the state doesn't show.` };
        st.facts = st.facts.slice(0, st.facts.length - n);
      }
      if (digest(st) !== e.digestBefore) return { error: `Revision ${e.rev} can't be traced back: its record doesn't rebuild the earlier state.` };
    }
    return { st, rev: log[0].rev - 1 };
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
  function placeField(world) {
    const named = world.fields.filter((f) => (f.type === "string" || f.type === "enum") && /\b(place|location|where|region|room|scene)\b/i.test(f.label + " " + f.id.replace(/_/g, " ")));
    return named.length === 1 ? named[0] : null;
  }
  /** One effect clause -> {op} | {error} | null (not an effect, so it is narration). An op names a slot. */
  function readEffect(world, clause) {
    let m;
    if ((m = /^(?:set)\s+(.+?)\s+(?:to|=)\s+(.+)$/i.exec(clause))) {
      const sl = targetByName(world, m[1]);
      return sl ? { op: { kind: "set", slot: sl, raw: m[2] } } : { error: `There's no field called "${m[1]}".` };
    }
    if ((m = /^toggle\s+(.+)$/i.exec(clause))) {
      const sl = targetByName(world, m[1]);
      if (!sl) return { error: `There's no field called "${m[1]}".` };
      return sl.type === "boolean" ? { op: { kind: "toggle", slot: sl } } : { error: `${sl.label} isn't a yes or no field.` };
    }
    if ((m = new RegExp("^(gain|add|get|find|earn|lose|spend|use|take|drop|pay)\\s+" + NUM + "\\s+(.+)$", "i").exec(clause))) {
      const sl = targetByName(world, m[3]);
      if (!sl) return { error: `There's no field called "${m[3]}".` };
      const sign = /^(lose|spend|use|take|drop|pay)$/i.test(m[1]) ? -1 : 1;
      return { op: { kind: "delta", slot: sl, by: sign * Number(m[2].replace(/[−–]/, "-")) } };
    }
    if ((m = /^(?:go|travel|move|walk|sail|ride|fly|head|return)\s+(?:back\s+)?(?:to|into|toward|towards)\s+(.+)$/i.exec(clause))) {
      if (some(world.places)) return { op: { kind: "set", slot: slot(world, "at"), raw: m[1], travel: true } };
      const f = placeField(world);
      return f ? { op: { kind: "set", slot: slot(world, f.id), raw: m[1] } } : null;
    }
    if (some(world.items)) {
      const ie = readItemEffect(world, clause);
      if (ie) return ie;
    }
    const hit = findTarget(world, clause);
    if (!hit) {
      const looks = /^([^\s=:+\-−→]{1,40}(?:\s[^\s=:+\-−→]{1,40}){0,3})\s*(?:[-+−–]\s*\d+(?:\.\d+)?|=\s*\S|→\s*\S|->\s*\S)\s*$/.exec(clause) || /^(.{1,40}?)\s*(?:=|→|->)\s*\S/.exec(clause);
      return looks ? { error: `There's no field called "${looks[1].trim()}". Add it in World first.` } : null;
    }
    const rest = clause.slice(hit.len).trim();
    if ((m = new RegExp("^([-+−–])\\s*(\\d+(?:\\.\\d+)?)$").exec(rest))) {
      return { op: { kind: "delta", slot: hit.slot, by: (m[1] === "+" ? 1 : -1) * Number(m[2]) } };
    }
    if ((m = /^(?:=|:|→|->|becomes|is now)\s*(.+)$/i.exec(rest))) return { op: { kind: "set", slot: hit.slot, raw: m[1] } };
    if (!rest) return { error: `Say what happens to ${hit.slot.label}: "${hit.slot.label} +1", "${hit.slot.label} = …".` };
    return null; /* "Gold glints in the dark" is narration that happens to start with a field name */
  }
  /* Items: "get the Lantern", "find a Rope", "use the Key", "drop the Lantern" (leave it here), "give the Key to Mara",
     "take the Lantern from Mara". Counts and moves are ordinary changes to item.<id> and held.<id>, so they show, commit
     and undo like any other. Anything that doesn't name an item is left to the rest of the grammar. */
  function readItemEffect(world, clause) {
    let m, it;
    const qty = (it) => slot(world, "item." + it.id), held = (it) => slot(world, "held." + it.id);
    if ((m = /^give\s+(.+?)\s+(?:to|back to)\s+(.+)$/i.exec(clause)) && (it = itemByName(world, m[1]))) {
      return { op: { kind: "set", slot: held(it), raw: m[2], give: true } };
    }
    if ((m = /^(?:take|get|grab)\s+(.+?)\s+(?:from|off)\s+(.+)$/i.exec(clause)) && (it = itemByName(world, m[1]))) {
      const from = holderValue(world, m[2]);
      if (from.error) return from;
      return { op: { kind: "set", slot: held(it), raw: "", give: true, from: from.value } };
    }
    if ((m = /^(?:drop|leave|set down|put down|bury|hide)\s+(.+?)(?:\s+(?:here|there|at\s+.+|in\s+.+))?$/i.exec(clause)) && (it = itemByName(world, m[1]))) {
      const at = /\s+(?:at|in)\s+(.+)$/i.exec(clause.slice(m[0].indexOf(m[1]) + m[1].length));
      if (!some(world.places)) return { op: { kind: "delta", slot: qty(it), by: -1 } };
      return { op: { kind: "set", slot: held(it), raw: at ? at[1] : "", leave: !at, give: true } };
    }
    if ((m = /^(?:get|find|take|pick up|grab|gain|earn|loot|buy|receive|collect|craft|forge|make)\s+(.+)$/i.exec(clause)) && (it = itemByName(world, m[1]))) {
      return { op: { kind: "delta", slot: qty(it), by: 1, pick: held(it) } };
    }
    if ((m = /^(?:use|spend|lose|break|consume|eat|drink|burn|throw|sell|use up)\s+(.+)$/i.exec(clause)) && (it = itemByName(world, m[1]))) {
      return { op: { kind: "delta", slot: qty(it), by: -1, spend: true } };
    }
    return null;
  }
  /** Where the party may go from here: along a path either way. A place with no paths at all is open to anywhere. */
  function reachable(world, st, to) {
    const from = (st.marks && st.marks.at) || "";
    if (!from || from === to) return null;
    const a = placeOf(world, from), b = placeOf(world, to);
    const joined = (a.links || []).includes(to) || (b.links || []).includes(from);
    const open = !(a.links || []).length && !(world.places || []).some((p) => (p.links || []).includes(from));
    return joined || open ? null : `There's no way from ${a.name} to ${b.name}.`;
  }
  /** Works out one op against the working state. Rules and events clamp numbers to their limits instead of failing. */
  function apply(op, st, opts = {}) {
    const sl = op.slot, cur = sl.get(st);
    if (op.kind === "toggle") return { value: !cur };
    let pickUp = false;
    if (sl.item) {
      const w = opts.world, it = itemOf(st, sl.item), at = (st.marks && st.marks.at) || "";
      const lying = it.qty > 0 ? placeOf(w, it.holder || "") : null, here = !!lying && lying.id === at;
      if (op.pick) {
        if (here) return { value: cur, pickUp: true };
        if (lying && !opts.forced) return { error: `The ${it.name} is ${whereIs(w, it)}.` };
        pickUp = it.qty === 0 && !!it.holder;
      }
      if (!opts.forced) {
        if (op.spend && it.qty < 1) return { error: `There's no ${it.name} to use.` };
        if (op.spend && lying && !here) return { error: `The ${it.name} is ${whereIs(w, it)}, not with the party.` };
        if (op.give) {
          if (it.qty < 1) return { error: `There's no ${it.name} to move.` };
          if (op.from !== undefined && (it.holder || "") !== op.from) return { error: `The ${it.name} is with ${whereIs(w, it)}.` };
          if (lying && !here) return { error: `The ${it.name} is ${whereIs(w, it)}.` };
        }
      }
      if (op.leave) { if (!at) return { error: "The party isn't anywhere yet, so there's nowhere to leave it." }; return { value: at }; }
    }
    if (op.kind === "delta") {
      if (sl.type !== "int" && sl.type !== "number") return { error: `${sl.label} isn't a number, so it can't go up or down.` };
      if (sl.type === "int" && !Number.isInteger(op.by)) return { error: `${sl.label} moves in whole numbers.` };
      let next = sl.type === "number" ? Math.round((cur + op.by) * 1e9) / 1e9 : cur + op.by;
      if (opts.clamp) {
        if (typeof sl.def.min === "number") next = Math.max(sl.def.min, next);
        if (typeof sl.def.max === "number") next = Math.min(sl.def.max, next);
      }
      const out = bounded(sl.def, next);
      if (pickUp && !out.error) out.pickUp = true;
      return out;
    }
    const r = sl.parse(op.raw);
    if (!r.error && op.travel && !opts.forced) { const why = reachable(opts.world, st, r.value); if (why) return { error: why }; }
    return r;
  }

  /** step(world, action, seed) -> a proposal. Pure: the same world, action and seed always give the same proposal.
      After the action's own effects the world reacts, in this order: arriving somewhere, the world's rules, quests
      that are now complete, and (unless the turn answered one) a chance of an event. R19 adds, where a world declares
      them: discoveries and the standings' answer to the action's own deeds right after arriving (so rules can read them),
      discoveries again before the event, and the standings' answer to the reactions' deeds last. R22: a turn the party
      rests ("rest", "we make camp") sets off the world's rest rules, pursuits and events in that same order. Every reaction is part
      of the proposal, so it is shown before anything is committed. */
  function step(world, action, seed) {
    const base = { kind: "turn", worldId: world && world.id, baseRev: world && world.rev, action: typeof action === "string" ? action.trim() : "", narration: "", changes: [], factsAdded: [], rolls: [], story: [], errors: [] };
    const v = validateWorld(world);
    if (!v.ok) return { ...base, ok: false, errors: ["This world can't be played until it's repaired: " + v.errors[0]] };
    const text = base.action;
    if (!text) return { ...base, ok: false, errors: ["Write what happens next."] };
    if (!okText(text, LIMITS.action)) return { ...base, ok: false, errors: [`An action is limited to ${LIMITS.action} plain characters.`] };
    const s = Number.isSafeInteger(seed) ? seed >>> 0 : world.seed;
    const st = work(world), touched = new Map(), narration = [], errors = [], rolls = [], facts = [], story = [];
    const turnNo = world.turns + 1;
    st.turns = turnNo; /* the turn being played: "turns since …" counts to it (not part of the state or its digest) */
    const beat = (kind, t) => { if (t && story.length < LIMITS.story) story.push({ kind, text: String(t).slice(0, LIMITS.beat) }); };
    const touch = (sl) => { if (!touched.has(sl.path)) touched.set(sl.path, { slot: sl, from: sl.get(world) }); };
    const addFact = (fact) => {
      if (!okText(fact, LIMITS.fact)) { errors.push(`A fact is limited to ${LIMITS.fact} plain characters.`); return; }
      if (world.facts.length + facts.length >= LIMITS.facts) { errors.push(`This world already holds ${LIMITS.facts} facts.`); return; }
      facts.push(fact); st.facts.push(fact);
    };
    const doOp = (op, opts) => {
      const r = apply(op, st, { world, ...opts });
      if (r.error) { errors.push(r.error); return false; }
      const was = op.slot.item && opts && opts.clamp ? canonical(itemOf(st, op.slot.item)) : null;
      touch(op.slot); op.slot.set(st, r.value);
      /* picking up an item that lies here moves it into the pack */
      if (r.pickUp && op.pick.get(st)) { touch(op.pick); op.pick.set(st, ""); }
      /* R33 fix: a world's own effect held at its limit ("use the Flask" with none left) changes nothing, and so, like a
         number held at its limit, says nothing: no item line for a change that didn't happen */
      if (op.slot.item && (op.pick || op.spend || op.give) && !(opts && opts.clamp && canonical(itemOf(st, op.slot.item)) === was)) {
        const it = itemOf(st, op.slot.item), n = it.name;
        if (op.pick) beat("item", it.qty > 1 ? `${n} goes into the pack (${it.qty} now).` : `${n} goes into the pack.`);
        else if (op.spend) beat("item", it.qty ? `${n} used (${it.qty} left).` : `The last ${n} is used.`);
        else beat("item", !it.holder ? `The ${n} goes back into the pack.` : placeOf(world, it.holder) ? `The ${n} is left ${whereIs(world, it)}.` : `${whereIs(world, it)} now carries the ${n}.`);
      }
      return true;
    };
    /* R25: one trade's changes, all or nothing, with a beat that names it and its price */
    const traded = []; /* R26: the markets traded with this turn, for a law's "trading at" */
    const trade = (tr) => {
      const d = dealOf(world, st, tr);
      if (d.error) { errors.push(d.error); return; }
      const r = dealMoves(world, st, d);
      if (r.error) { errors.push(r.error); return; }
      for (const [sl, v] of r.moves) { touch(sl); sl.set(st, v); }
      beat("trade", dealBeat(world, st, d));
      traded.push(d.mk.id);
    };
    /* R30: one telling, checked against the state as this turn has left it so far, with a beat that names it */
    const told = []; /* who told whom what this turn, for a standing's or a law's "telling …" */
    const toldLater = []; /* R31: tellings a motive made among the world's reactions, for the reactions' own deeds */
    /* the telling itself, once checked: the one told comes to know it, with a told beat. R33: told to the party, the
       party learns it as R19 learns (the known mark and its "learned" beat), so everything that answers learning answers it */
    const tellNow = (tl, list) => {
      beat("told", tl.asked ? `The party asks ${tl.byName} about ${tl.name}, and ${tl.byName} tells the party.` : `${tl.by ? tl.byName : "The party"} tells ${tl.toName} about ${tl.name}.`);
      if (tl.party) learn(tl.id);
      else { const sl = slot(world, `mind.${tl.to}.${tl.id}`); touch(sl); sl.set(st, true); }
      list.push(tl);
    };
    const tellIt = (tl) => {
      const why = tellRefusal(world, st, tl);
      if (why) { errors.push(why); return; }
      tellNow(tl, told);
    };
    const envCtx = { seed: s, turn: turnNo, draws: 0, apply: (sl, v, texts) => { touch(sl); sl.set(st, v); for (const x of texts) beat("environment", x); } }; /* R27 */
    /* R19: what the party learns and the standing it has come only from the world itself, never from saying so */
    const bySaying = (text) => { const r = readList(world, text); return !r.error && r.list.some((x) => x.learn || (x.op && x.op.slot.standing)); };
    const notBySaying = (sl) => errors.push(`${sl.label} follows what the party does, so it can't be changed by saying so.`);
    const KNOWN_ONLY = "What the party learns comes only from the world itself (a rule, an event, a choice or a discovery), so it can't be foretold by saying so.";
    /* R30: a person's learning foretold by saying so is refused in that person's words */
    const onlyBy = (change) => { const r = readList(world, change), x = !r.error && r.list.find((y) => y.learn && y.who); return x ? mindSaid({ whoName: personOf(world, x.who).name, name: knowledgeOf(world, x.learn).name }) : KNOWN_ONLY; };
    const learnSaid = (ln) => (ln.who ? mindSaid(ln) : `${ln.name} is learned only through the world itself: a rule, an event, a choice or a discovery.`);
    /* A roll's branch is split on commas and on "and", except where a part reads whole: "Mara and Sefa Trust +1" is one
       change between two people, and a memory's words keep their own "and". Parts that read only apart still split. */
    const readsWhole = (x) => { const e = readEffect(world, x), mem = readMemory(world, x), om = readOmen(world, x);
      return (!!e && !e.error) || (!!mem && !mem.error) || (!!om && !om.error); };
    const rollParts = (b) => b.split(/\s*,\s*/).flatMap((x) => (/\s+and\s+/i.test(x) && !readsWhole(x.trim()) ? x.split(/\s+and\s+/i) : [x]))
      .map((x) => x.trim()).filter(Boolean);
    /* R30: a branch that would teach a person, or hold a telling, is refused whichever way the dice fall */
    const mindIn = (parts) => {
      for (const c of parts) {
        const om = readOmen(world, c), r = om && !om.error ? readList(world, om.change) : null;
        if (r && !r.error && r.list.some((y) => y.learn && y.who)) return onlyBy(om.change);
        const ln = readLearn(world, c); if (ln && ln.who) return ln.error || mindSaid(ln);
        const tl = readTell(world, c); if (tl) return tl.error || TELL_NOW;
      }
      return null;
    };
    const runEffects = (list, where) => {
      for (const c of list) {
        const om = readOmen(world, c);
        if (om) { if (om.error) errors.push(om.error); else if (bySaying(om.change)) errors.push(onlyBy(om.change)); else foretell(om); continue; }
        const mem = readMemory(world, c);
        if (mem) { if (mem.error) errors.push(mem.error); else addFact(mem.fact); continue; }
        if (tradeClause(world, c)) { errors.push(TRADE_NOW); continue; }
        const ln = readLearn(world, c); if (ln) { errors.push(ln.error || learnSaid(ln)); continue; } /* R30: no one learns by a roll's say-so */
        const tl = readTell(world, c); if (tl) { errors.push(tl.error || TELL_NOW); continue; }
        const ev = readEnvEffect(world, c); if (ev) { errors.push(ev.error || envSaid(trackOf(world, ev.track))); continue; } /* R27 */
        const e = readEffect(world, c);
        if (!e) { errors.push(`"${c}" isn't a change I can read${where ? " " + where : ""}.`); continue; }
        if (e.error) { errors.push(e.error); continue; }
        if (e.op.slot.standing) { notBySaying(e.op.slot); continue; }
        doOp(e.op);
      }
    };
    const learn = (id, who) => {
      const sl = slot(world, who ? `mind.${who}.${id}` : "known." + id); /* R30: a person, or the party */
      if (sl.get(st)) return;
      touch(sl); sl.set(st, true);
      const k = knowledgeOf(world, id);
      if (who) beat("learned", `${personOf(world, who).name} learns ${k.name}.`);
      else beat("learned", `Learned: ${k.name}.${k.text ? " " + k.text : ""}`);
    };
    const runList = (text, opts) => {
      const r = readList(world, text);
      if (r.error) { errors.push(r.error); return; }
      for (const x of r.list) if (x.fact) addFact(x.fact); else if (x.omen) foretell(x.omen); else if (x.learn) learn(x.learn, x.who); else if (x.promise) promise(x.promise); else if (x.env) envMove(world, st, envCtx, x.env, text); else doOp(x.op, opts);
    };
    /* R24: a promise is recorded open, with its due turn; it is judged from the next turn on, never on the turn it's made */
    const made = new Set();
    const promise = (pr) => {
      const due = pr.due.abs !== undefined ? pr.due.abs : turnNo + pr.due.in;
      if (due <= turnNo) { errors.push(`A promise is due on a later turn than this one (turn ${turnNo}).`); return; }
      if (due - turnNo > MAX_AHEAD) { errors.push(`A promise can be due 1 to ${MAX_AHEAD} turns ahead.`); return; }
      if (readCond(world, pr.cond).test(st)) { errors.push(`That already holds (${pr.cond}), so there's nothing to promise.`); return; }
      const list = promisesOf(world, st);
      if (list.filter((v) => v.state === "open").length >= LIMITS.openVows) { errors.push(`Up to ${LIMITS.openVows} promises can be open at once.`); return; }
      if (list.length >= LIMITS.vows) {
        /* the world keeps the last LIMITS.vows promises: the oldest settled one is let go, as a recorded change */
        const old = list.find((v) => v.state !== "open");
        const so = slot(world, "vow." + old.id); touch(so); so.set(st, "");
      }
      const taken = (id) => !!((st.marks && st.marks.vows && st.marks.vows[id]) || (world.marks && world.marks.vows && world.marks.vows[id]));
      let n = 1;
      while (taken(`v${world.rev + 1}-${n}`)) n++;
      const id = `v${world.rev + 1}-${n}`, sl = slot(world, "vow." + id);
      made.add(id);
      touch(sl); sl.set(st, `open|${due}|${pr.kind}|${pr.by}|${pr.to}|${pr.cond}|${pr.words}`);
      const v = promisesOf(world, st).find((x) => x.id === id);
      beat("promise", `${v.who.charAt(0).toUpperCase() + v.who.slice(1)} promises ${v.toName} ${v.words}, by turn ${due}.`);
    };
    let omens = 0;
    const foretell = (om) => {
      const live = Object.keys((st.marks && st.marks.due) || {}).length;
      if (live >= MAX_DUE) { errors.push(`Up to ${MAX_DUE} things can be foretold at once.`); return; }
      const sl = slot(world, `due.o${world.rev + 1}-${++omens}`);
      touch(sl); sl.set(st, `${world.turns + 1 + om.n}:${om.change}`);
      beat("omen", `Foretold, ${om.n === 1 ? "next turn" : `in ${om.n} turns`}: ${om.change}.`);
    };
    const nextRoll = () => rng(mix(s, world.id, world.rev, rolls.length));
    const roomForRoll = () => { if (rolls.length < LIMITS.rolls) return true; errors.push(`Up to ${LIMITS.rolls} rolls in one turn.`); return false; };
    /* a d20 check against a stat: the named character's, the best in the party's, or a world number */
    const check = (chk, who) => {
      let mod, why;
      if (chk.slot) { mod = chk.slot.get(st); why = chk.slot.label; }
      else {
        let c;
        if (who) { c = st.characters.find((x) => lower(x.name) === lower(who)); if (!c) { errors.push(`There's no one called "${who}".`); return null; } }
        else c = st.characters.reduce((best, x) => (!best || x.stats[chk.stat.id] > best.stats[chk.stat.id] ? x : best), null);
        mod = c.stats[chk.stat.id]; why = `${c.name}'s ${chk.stat.label}`;
      }
      if (!Number.isSafeInteger(mod) || Math.abs(mod) > LIMITS.mod) { errors.push(`${why} is too large to roll with.`); return null; }
      if (!roomForRoll()) return null;
      const d = 1 + Math.floor(nextRoll()() * 20), total = d + mod;
      const roll = { expr: `1d20${mod ? (mod > 0 ? "+" : "−") + Math.abs(mod) : ""}`, dice: [d], mod, total, vs: chk.vs, outcome: total >= chk.vs ? "success" : "failure", why };
      rolls.push(roll);
      beat("check", `${why}: ${total} against ${chk.vs}, ${roll.outcome === "success" ? "a success" : "a failure"}.`);
      return roll;
    };
    const pendingAtStart = (st.marks && st.marks.pending) || "";
    const pendingEvent = pendingAtStart ? world.events.find((e) => e.id === pendingAtStart) : null;
    let chose = false, chosen = "", rested = false;
    const clauses = text.split(/\s*(?:;|\n)\s*/).map((c) => c.trim().replace(/[.!]$/, "").trim()).filter(Boolean);
    for (const clause of clauses) {
      let m;
      if ((m = /^fact\s*[:\-–—]\s*(.+)$/i.exec(clause))) { addFact(m[1].trim()); continue; }
      const claim = lawClaim(world, clause); if (claim) { errors.push(lawClaimError(claim)); continue; } /* R26 */
      const said = motiveClaim(world, clause); if (said) { errors.push(said); continue; } /* R31 */
      const ln = readLearn(world, clause);
      if (ln && !ln.error) { errors.push(learnSaid(ln)); continue; }
      const tl = readTell(world, clause); /* R30: a telling, the one way a person comes to know something by a turn's own action */
      if (tl) { if (tl.error) errors.push(tl.error); else if (pendingEvent) errors.push(`First answer "${pendingEvent.title}": choose 1 to ${pendingEvent.choices.length}.`); else tellIt(tl); continue; }
      const om = readOmen(world, clause);
      if (om) { if (om.error) errors.push(om.error); else if (pendingEvent) errors.push(`First answer "${pendingEvent.title}": choose 1 to ${pendingEvent.choices.length}.`); else if (bySaying(om.change)) errors.push(onlyBy(om.change)); else foretell(om); continue; }
      const pr = readPromise(world, clause);
      if (pr) { if (pr.error) errors.push(pr.error); else if (pendingEvent) errors.push(`First answer "${pendingEvent.title}": choose 1 to ${pendingEvent.choices.length}.`); else promise(pr); continue; }
      const mem = readMemory(world, clause);
      if (mem) { if (mem.error) errors.push(mem.error); else addFact(mem.fact); continue; }
      if ((m = /^roll\s+(\d{0,2})d(\d{1,4})\s*(?:([+\-−])\s*(\d{1,4}))?(?:\s+(?:vs\.?|against|dc)\s*(\d{1,5}))?(?:\s+then\s+(.+?))?(?:\s+else\s+(.+))?$/i.exec(clause))) {
        const count = m[1] ? Number(m[1]) : 1, sides = Number(m[2]), mod = m[4] ? (m[3] === "+" ? 1 : -1) * Number(m[4]) : 0;
        if (count < 1 || count > LIMITS.dice || sides < 2 || sides > LIMITS.sides || Math.abs(mod) > LIMITS.mod) { errors.push("Dice go from 1d2 to 20d1000, with a bonus up to 1000."); continue; }
        if (!roomForRoll()) continue;
        if ((m[6] || m[7]) && !m[5]) { errors.push("A roll with then or else needs a target: roll d20 vs 12 then …"); continue; }
        if (pendingEvent && (m[6] || m[7])) { errors.push(`First answer "${pendingEvent.title}": choose 1 to ${pendingEvent.choices.length}.`); continue; }
        const minded = mindIn([m[6], m[7]].filter(Boolean).flatMap(rollParts)); /* R30 */
        if (minded) { errors.push(minded); continue; }
        const next = nextRoll();
        const dice = Array.from({ length: count }, () => 1 + Math.floor(next() * sides));
        const total = dice.reduce((a, b) => a + b, 0) + mod;
        const roll = { expr: `${count}d${sides}${mod ? (mod > 0 ? "+" : "−") + Math.abs(mod) : ""}`, dice, mod, total };
        if (m[5]) { roll.vs = Number(m[5]); roll.outcome = total >= roll.vs ? "success" : "failure"; }
        rolls.push(roll);
        const branch = roll.outcome === "success" ? m[6] : roll.outcome === "failure" ? m[7] : null;
        if (branch) runEffects(rollParts(branch), `after the roll`);
        continue;
      }
      if (r2(world) && (m = /^check\s+(.+?)(?:\s+with\s+(.+?))?(?:\s+then\s+(.+?))?(?:\s+else\s+(.+))?$/i.exec(clause)) && /\s(?:vs\.?|against|dc)\s*\d/i.test(m[1])) {
        if (pendingEvent && (m[3] || m[4])) { errors.push(`First answer "${pendingEvent.title}": choose 1 to ${pendingEvent.choices.length}.`); continue; }
        const chk = readCheck(world, m[1]);
        if (chk.error) { errors.push(chk.error); continue; }
        const minded = mindIn([m[3], m[4]].filter(Boolean).flatMap((b) => b.split(/\s*,\s*/).map((x) => x.trim()).filter(Boolean))); /* R30 */
        if (minded) { errors.push(minded); continue; }
        const roll = check(chk, m[2]);
        if (!roll) continue;
        const branch = roll.outcome === "success" ? m[3] : m[4];
        if (branch) runEffects(branch.split(/\s*,\s*/).map((x) => x.trim()).filter(Boolean), "after the check");
        continue;
      }
      if ((m = /^choose\s+(.+?)(?:\s+with\s+(.+))?$/i.exec(clause)) && some(world.events)) {
        if (!pendingEvent) { errors.push("There's no event waiting for an answer."); continue; }
        if (chose) { errors.push("One answer per turn."); continue; }
        const pick = m[1].trim(), n = /^\d+$/.test(pick) ? Number(pick) : 0;
        const choice = n ? pendingEvent.choices[n - 1] : pendingEvent.choices.find((c) => lower(c.label).startsWith(lower(pick)));
        if (!choice) { errors.push(`"${pendingEvent.title}" has choices 1 to ${pendingEvent.choices.length}.`); continue; }
        chose = true;
        chosen = choice.label;
        beat("choice", `${choice.label}.`);
        const ps = slot(world, "pending"); touch(ps); ps.set(st, "");
        let branch = choice.then;
        if (choice.check) {
          const chk = readCheck(world, choice.check);
          const roll = chk.error ? (errors.push(chk.error), null) : check(chk, m[2]);
          if (!roll) continue;
          branch = roll.outcome === "success" ? choice.then : choice.else;
        } else if (m[2]) { errors.push(`"${choice.label}" doesn't need anyone in particular.`); continue; }
        if (branch) runList(branch, { clamp: true, forced: true });
        continue;
      }
      if (restAct(world, clause)) {
        if (pendingEvent) { errors.push(`First answer "${pendingEvent.title}": choose 1 to ${pendingEvent.choices.length}.`); continue; }
        if (!rested) { const here = placeOf(world, (st.marks && st.marks.at) || ""); beat("rest", here ? `The party rests at ${here.name}.` : "The party rests."); }
        rested = true;
        continue;
      }
      if (restLong(world, clause)) { errors.push("A rest lasts one turn, so the world can answer each turn on its own: rest, then rest again next turn."); continue; }
      /* R25: a trade, only in a world with a market; checked against the state as this turn has left it so far */
      const tr = readTrade(world, clause);
      if (tr) {
        if (tr.error) errors.push(tr.error);
        else if (pendingEvent) errors.push(`First answer "${pendingEvent.title}": choose 1 to ${pendingEvent.choices.length}.`);
        else trade(tr);
        continue;
      }
      const ev = readEnvEffect(world, clause); if (ev) { errors.push(ev.error || envSaid(trackOf(world, ev.track))); continue; } /* R27: never by saying so */
      const e = readEffect(world, clause);
      if (e && e.error) { errors.push(e.error); continue; }
      if (e) {
        if (pendingEvent) { errors.push(`First answer "${pendingEvent.title}": choose 1 to ${pendingEvent.choices.length}.`); continue; }
        if (e.op.slot.standing) { notBySaying(e.op.slot); continue; }
        doOp(e.op);
        continue;
      }
      narration.push(clause);
    }
    if (rested && some(world.places) && ((st.marks && st.marks.at) || "") !== ((world.marks && world.marks.at) || "")) errors.push("The party can't rest and travel in the same turn.");
    if (pendingEvent && !chose && !errors.length) errors.push(`"${pendingEvent.title}" waits for an answer: choose 1 to ${pendingEvent.choices.length}.`);
    /* R19: discoveries, time and standing. Each is a no-op in a world that doesn't declare it. */
    const watch = watchedKeys(world), drawn = [];
    function discover() {
      for (const k of world.knowledge || []) if (has(k, "learned") && !slot(world, "known." + k.id).get(st) && readCond(world, k.learned).test(st)) learn(k.id);
    }
    /* a watched happening that has just taken place is given this turn's number (the last time it happened) */
    function stamp() {
      for (const key of watch) {
        const sl = slot(world, "time." + key);
        if (sl && sl.get(st) !== turnNo && happened(key, world, st, drawn, rested, told.concat(toldLater))) { touch(sl); sl.set(st, turnNo); }
      }
    }
    /* each standing answers once to each of its deeds done since `base`, by the amount its author set, and says why */
    function ripple(base, factsFrom, picked, restedNow, toldNow) {
      for (const sd of world.standings) for (const d of sd.deeds || []) {
        const deed = readDeed(world, d.on);
        if (deed.error) continue;
        const why = deedCause(world, deed, base, st, factsFrom, picked, drawn, restedNow, toldNow);
        if (!why) continue;
        const sl = slot(world, "stand." + sd.id), was = sl.get(st), r = apply({ kind: "delta", slot: sl, by: d.by }, st, { world, clamp: true });
        if (r.error) { errors.push(r.error); continue; }
        touch(sl); sl.set(st, r.value);
        const by = r.value - was;
        beat("standing", `${sl.label} ${by ? (by > 0 ? "+" : "−") + Math.abs(by) : `stays at ${r.value}`}: ${why}.${d.text ? " " + d.text : ""}`);
      }
    }
    if (!errors.length) react();
    function react() {
      const at = slot(world, "at");
      /* a journey: the party was somewhere and is now somewhere else */
      const moved = !!(at && at.get(world) && at.get(st) && at.get(st) !== at.get(world));
      if (at && at.get(st) !== at.get(world) && at.get(st)) {
        const p = placeOf(world, at.get(st));
        beat("place", p.text ? `${p.name}. ${p.text}` : `${p.name}.`);
        const kept = memoriesOf(st, p.name).slice(-2);
        if (kept.length) beat("place", `${p.name} remembers: ${kept.join("; ")}.`);
      }
      if (some(world.tracks)) envTurn(world, st, envCtx, moved, rested); /* R27: time passes for the world's own environment */
      /* R19: what the action itself did (an answer, an arrival, a taking, a memory, a discovery) ripples first, so the
         world's rules, pursuits, quests and events can answer it this same turn */
      discover(); stamp();
      /* R26: laws and customs answer the action's own deeds before anything else, so the world can answer a breach this turn */
      const lawful = some(world.laws), lawIO = { touch, beat, errors, runList: (t) => runList(t, { clamp: true, forced: true }) };
      if (lawful) { lawsJudge(world, world, st, { factsFrom: world.facts.length, picked: chosen, drawn, rested, traded, told, turn: turnNo }, lawIO); stamp(); }
      const lawMid = lawful ? work(st) : null, lawFacts = st.facts.length;
      const rippling = some(world.standings);
      if (rippling) ripple(world, world.facts.length, chosen, rested, told); /* a rest (R23) and a telling (R30) are the action's own deeds */
      const mid = rippling ? work(st) : null, midFacts = st.facts.length;
      for (const o of foretold(world)) {
        if (o.turn > turnNo) continue;
        const sl = slot(world, "due." + o.id); touch(sl); sl.set(st, "");
        beat("omen", `As foretold: ${o.change}.`);
        runList(o.change, { clamp: true, forced: true });
      }
      for (const r of world.rules || []) {
        if (r.once && slot(world, "rule." + r.id).get(st)) continue;
        const t = readTrigger(world, r.when);
        const fires = t.kind === "every" ? turnNo % t.n === 0 : t.kind === "journey" ? moved : t.kind === "rest" ? rested : t.kind === "while" ? t.cond.test(st) : !t.cond.test(world) && t.cond.test(st);
        if (!fires) continue;
        runList(r.then, { clamp: true, forced: true });
        if (r.once) { const sl = slot(world, "rule." + r.id); touch(sl); sl.set(st, true); }
        if (r.text) beat("rule", r.text);
        else if (t.kind === "rest") beat("rule", `${r.name}, as the party rests.`); /* a rest rule always names itself */
      }
      /* R25: markets restock on their own schedule, after the world's rules */
      for (const mk of world.markets || []) {
        if (!has(mk, "restock")) continue;
        const t = readTrigger(world, mk.restock);
        const fires = t.kind === "every" ? turnNo % t.n === 0 : t.kind === "journey" ? moved : t.kind === "rest" ? rested : t.kind === "while" ? t.cond.test(st) : !t.cond.test(world) && t.cond.test(st);
        const r = fires ? restockOf(world, st, mk) : null;
        if (!r) continue;
        for (const [sl, v] of r.moves) { touch(sl); sl.set(st, v); }
        beat("trade", r.beat);
      }
      stamp();
      /* meanwhile: each open pursuit whose moment has come acts, by name; one whose goal is met ends for good */
      for (const a of world.agendas || []) {
        const sl = slot(world, "agenda." + a.id);
        if (sl.get(st)) continue;
        const who = actorName(world, a.who), met = () => has(a, "until") && readCond(world, a.until).test(st);
        if (met()) { touch(sl); sl.set(st, true); beat("meanwhile", `${who}: the pursuit is over (${a.goal}).`); continue; }
        const t = readTrigger(world, a.when);
        const fires = t.kind === "every" ? turnNo % t.n === 0 : t.kind === "journey" ? moved : t.kind === "rest" ? rested : t.kind === "while" ? t.cond.test(st) : !t.cond.test(world) && t.cond.test(st);
        if (!fires) continue;
        beat("meanwhile", `Meanwhile, ${who} ${a.text ? a.text.replace(/^\s*/, "") : `pursues “${a.goal}”`}${/[.!?]$/.test(a.text || "") ? "" : "."}`);
        runList(a.then, { clamp: true, forced: true });
        if (met()) { touch(sl); sl.set(st, true); beat("meanwhile", `${who}: the pursuit is over (${a.goal}).`); }
      }
      stamp();
      if (some(world.motives)) { motivesAct(moved); stamp(); } /* R31: people act on what they want or fear */
      quests();
      /* R24: promises are judged after the quests, and a kept or broken one's consequences can open, win or lose a quest
         this same turn */
      if (keep()) { stamp(); quests(); }
      discover(); stamp();
      draw(moved); stamp();
      if (some(world.motives)) { endMotives(); asideMotives(); stamp(); } /* R31: a motive whose aim came about this turn ends */
      if (lawful) { lawsJudge(world, lawMid, st, { factsFrom: lawFacts, picked: "", drawn, rested: false, traded: [], told: toldLater, turn: turnNo }, lawIO); stamp(); } /* R26: and the reactions' deeds */
      /* and what the world's own reactions did (a quest won or lost, an event's effects, a motive's telling) ripples last */
      if (rippling) ripple(mid, midFacts, "", false, toldLater);
    }
    /* how a motive's words read in the story: "that fact: The lamps are lit" reads "that the lamps are lit" */
    function saidMotive(t) {
      return String(t).replace(/^(that\s+)?fact:\s*/i, (m0, th) => th || "").replace(/^(that\s+)(The|A|An)\b/, (m0, th, a) => th + a.toLowerCase());
    }
    /* R31: motives. A motive whose aim has come about ends for good, with a beat that says what came about. */
    function endMotives() {
      for (const mo of world.motives || []) {
        const sl = slot(world, "motive." + mo.id);
        if (sl.get(st)) continue;
        const g = motiveGoal(world, mo);
        if (g.error || !g.test(st)) continue;
        touch(sl); sl.set(st, true);
        const who = actorName(world, mo.who);
        const cond = saidMotive(mo.what).replace(/^that\s+/i, ""), it = g.kind === "have" ? (/^the\s/i.test(g.name) ? g.name : `the ${g.name}`) : "";
        beat("resolved", mo.aim === "fears" ? `What ${who} feared has come: ${cond}.`
          : `${who} no longer wants ${saidMotive(mo.what)}: ${g.kind === "have" ? `${who} now holds ${it}` : g.kind === "know" ? `${who} now knows ${g.name}` : "it has come about"}.`);
      }
    }
    /* a motive set aside by its "unless" this turn, or taken up again, says so */
    function asideMotives() {
      for (const mo of world.motives || []) {
        if (!has(mo, "unless")) continue;
        const was = motiveState(world, mo, world), now = motiveState(world, mo, st), who = actorName(world, mo.who);
        const ing = `${mo.aim === "wants" ? "wanting" : "fearing"} ${saidMotive(mo.what)}`;
        if (was === "open" && now === "quiet") beat("resolved", `${who}: ${ing} is set aside for now, because ${saidMotive(ownCond(world, mo, mo.unless))}.`);
        else if (was === "quiet" && now === "open") beat("motive", `${who}: ${ing} again.`);
      }
    }
    /* each person with an open motive that is ready acts on one of them, at most MOTIVE.acts people in a turn (who comes
       first turns with each turn); when a person has more than one, the world's seeded draw picks, by weight */
    function motivesAct(moved) {
      endMotives();
      const fires = (t) => t.kind === "every" ? turnNo % t.n === 0 : t.kind === "journey" ? moved : t.kind === "rest" ? rested : t.kind === "while" ? t.cond.test(st) : !t.cond.test(world) && t.cond.test(st);
      const ready = (mo) => {
        if (!has(mo, "does") || motiveState(world, mo, st) !== "open") return false;
        if (has(mo, "when")) { const t = readTrigger(world, mo.when); if (t.error || !fires(t)) return false; }
        const d = readMotiveDoes(world, mo);
        return !d.error && d.parts.every((x) => !x.tell || !tellRefusal(world, st, x.tell));
      };
      const holders = [...world.characters, ...(world.entities || [])].filter((p) => world.motives.some((mo) => mo.who === p.id && has(mo, "does")));
      let acts = 0;
      for (let i = 0; i < holders.length && acts < MOTIVE.acts; i++) {
        const p = holders[(i + turnNo - 1) % holders.length], open = world.motives.filter((mo) => mo.who === p.id && ready(mo));
        if (!open.length) continue;
        let pick = open[0], note = "";
        if (open.length > 1) {
          const total = open.reduce((a, mo) => a + (mo.weight || 1), 0), d = Math.floor(rng(mix(s, world.id, world.rev, "motive", p.id))() * total);
          let sum = 0;
          pick = open.find((mo) => (sum += mo.weight || 1) > d);
          note = ` (drawn from ${open.length} of ${p.name}'s motives, weighing ${pick.weight || 1} in ${total})`;
        }
        acts++;
        const parts = readMotiveDoes(world, pick).parts, words = pick.text ? pick.text.replace(/[.!?]+$/, "") : parts.map((x) => x.words).join("; ");
        /* "Tollkeepers, fearing …" reads for a person and for a group alike */
        beat("motive", `${p.name}, ${pick.aim === "wants" ? "wanting" : "fearing"} ${saidMotive(pick.what)}${note}: ${words}.`);
        for (const x of parts) {
          if (!x.tell) { runList(x.list, { clamp: true, forced: true }); continue; }
          const why = tellRefusal(world, st, x.tell);
          if (why) { beat("motive", `${p.name} can't after all: ${why}`); continue; }
          tellNow(x.tell, toldLater); /* R33: to a person, or to the party */
        }
      }
      endMotives();
    }
    function quests() {
      for (const q of world.quests || []) {
        if (questState(world, st, q) === "waiting") {
          if (!readCond(world, q.opens).test(st)) continue;
          const so = slot(world, "opened." + q.id); touch(so); so.set(st, true);
          beat("quest", `A new chance: ${q.title}.${q.text ? " " + q.text : ""}`);
        }
        if (questState(world, st, q) !== "open") continue;
        if (readCond(world, q.goal).test(st)) {
          const sl = slot(world, "quest." + q.id); touch(sl); sl.set(st, true);
          beat("quest", `Quest complete: ${q.title}.`);
        } else if (has(q, "closes") && readCond(world, q.closes).test(st)) {
          const sl = slot(world, "lost." + q.id); touch(sl); sl.set(st, true);
          beat("quest", `The chance is gone: ${q.title}.`);
        }
      }
    }
    /* each open promise made before this turn: kept if its condition holds now, broken if its due turn ends without it.
       The beat names the cause, then the kind's own consequences (and nothing else) run. */
    function keep() {
      let any = false;
      for (const v of promisesOf(world, st)) {
        if (v.state !== "open" || made.has(v.id)) continue;
        const k = kindOfPromise(world, v.kind), held = readCond(world, v.cond).test(st);
        if (!held && turnNo < v.due) continue;
        const sl = slot(world, "vow." + v.id);
        touch(sl); sl.set(st, sl.get(st).replace(/^open/, `${held ? "kept" : "broken"}@${turnNo}`));
        const who = v.who.charAt(0).toUpperCase() + v.who.slice(1);
        if (held) beat("kept", `Promise kept: ${who} promised ${v.toName} ${v.words}, and now ${v.cond}.`);
        else beat("broken", `Promise broken: ${who} promised ${v.toName} ${v.words} by turn ${v.due}, and turn ${v.due} ${v.due === turnNo ? "ended" : "went by"} without it.`);
        const q = vowConsequences(world, k, v), then = q.error ? "" : q[held ? "kept" : "broken"];
        if (q.error) errors.push(q.error);
        else if (then) runList(then, { clamp: true, forced: true });
        any = true;
      }
      return any;
    }
    function draw(moved) {
      if (chose || (st.marks && st.marks.pending) || !some(world.events)) return;
      const open = world.events.filter((e) => !(e.once && slot(world, "seen." + e.id).get(st)) && (!e.when || (isJourney(e.when) ? moved : restWhen(world, e.when) ? rested : readCond(world, e.when).test(st))));
      if (!open.length) return;
      if (!roomForRoll()) return;
      const d = 1 + Math.floor(nextRoll()() * 100);
      rolls.push({ expr: "1d100", dice: [d], mod: 0, total: d, why: "fate" });
      let sum = 0;
      const ev = open.find((e) => (sum += e.chance) >= d);
      if (!ev) return;
      beat("event", ev.text ? `${ev.title}. ${ev.text}` : `${ev.title}.`);
      drawn.push(ev.id);
      if (ev.once) { const sl = slot(world, "seen." + ev.id); touch(sl); sl.set(st, true); }
      if (ev.then) runList(ev.then, { clamp: true, forced: true });
      if (some(ev.choices)) { const ps = slot(world, "pending"); touch(ps); ps.set(st, ev.id); }
    }
    settle(st);
    const changes = [];
    for (const [path, t] of touched) { const to = t.slot.get(st); if (to !== t.from) changes.push({ field: path, label: t.slot.label, from: t.from, to }); }
    const p = { ...base, narration: narration.join(". "), changes, factsAdded: facts, rolls, story, errors: [...new Set(errors)] };
    p.digestBefore = digest(world);
    p.digestAfter = digest(st);
    p.id = "p-" + sha256(canonical([world.id, world.rev, text, s])).slice(0, 24);
    p.ok = errors.length === 0;
    return p;
  }

  /** An author's direct edit of one value (a field, a stat, a relationship, where the party is, a quest's state), as a
      proposal that is undoable like a turn. R22: when the edit makes a happening the world watches take place (the party
      set down somewhere, a quest marked done, lost or open, something marked known), its time is kept as a turn would
      keep it, with the turn already played (the edit lands after it), and a "time" beat says so. Nothing else answers an
      edit: rules, pursuits, quests, discoveries, events and standings answer only turns, so a correction is never a deed. */
  function proposeEdit(world, path, raw) {
    const ok = world && Array.isArray(world.fields) && validateWorld(world).ok;
    const sl = ok && !["pending"].includes(path) && !/^(?:rule|time|vow|broke|honoured)\./.test(String(path)) ? slot(world, path) : null;
    const base = { kind: "edit", worldId: world && world.id, baseRev: world && world.rev, action: "", narration: "", changes: [], factsAdded: [], rolls: [], story: [], errors: [] };
    if (!sl) return { ...base, ok: false, errors: ["That field isn't in this world."] };
    const r = sl.parse(raw);
    if (r.error) return { ...base, action: `${sl.label} = ${raw}`, ok: false, errors: [r.error] };
    const cur = sl.get(world);
    const shown = sl.show ? sl.show(r.value) : sl.type === "place" ? (r.value ? placeOf(world, r.value).name : "nowhere") : typeof r.value === "boolean" ? (r.value ? "yes" : "no") : r.value;
    const p = { ...base, action: `${sl.label} = ${shown}`, changes: r.value === cur ? [] : [{ field: sl.path, label: sl.label, from: cur, to: r.value }] };
    if (!p.changes.length) return { ...p, ok: false, errors: [`${sl.label} is already ${shown}.`] };
    const after = applyChanges(world, p.changes), story = [];
    for (const key of watchedKeys(world)) {
      const ts = slot(world, "time." + key);
      if (!ts || ts.get(world) === world.turns || !happened(key, world, after, [])) continue;
      p.changes.push({ field: ts.path, label: ts.label, from: ts.get(world), to: world.turns });
      story.push({ kind: "time", text: `Set by hand: turns since ${happeningName(world, key)} count from ${world.turns ? "turn " + world.turns : "the start"}.` });
    }
    if (story.length) p.story = story.slice(0, LIMITS.story);
    p.digestBefore = digest(world);
    p.digestAfter = digest(applyChanges(world, p.changes));
    p.id = "e-" + sha256(canonical([world.id, world.rev, sl.path, r.value])).slice(0, 24);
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
  /* V4.2: a turn drafted from a private prompt, transcript or lore entry names where it came from, so the chronicle can
     lead back to it. Only a pointer and a fingerprint are kept: origin "lore" (an entry on Mythos's Lore wall) or
     "archive" (a record in a private archive file the player opened), the record's id and title, the file's name and
     the SHA-256 of the record's text. Nothing else is accepted, and a bad source refuses the whole turn. */
  const SOURCE_KEYS = ["origin", "id", "title", "file", "sha"];
  function sourceError(src) {
    if (!plain(src)) return "A source must be a record.";
    for (const k of Object.keys(src)) if (!SOURCE_KEYS.includes(k)) return `A source can't carry ${k}.`;
    if (!["lore", "archive"].includes(src.origin)) return "A source comes from the Lore wall or a private archive.";
    if (!okText(src.id, 128) || !src.id.trim()) return "A source needs its record id.";
    if (!okText(src.title, 160) || !src.title.trim()) return "A source needs a title of up to 160 characters.";
    if (has(src, "file") && (!okText(src.file, 160) || !src.file.trim())) return "A source file name is up to 160 characters.";
    if (has(src, "sha") && (typeof src.sha !== "string" || !HEX64.test(src.sha))) return "A source fingerprint is a SHA-256.";
    return null;
  }
  function cleanSource(src) {
    const out = { origin: src.origin, id: src.id.trim(), title: src.title.trim() };
    if (has(src, "file")) out.file = src.file.trim();
    if (has(src, "sha")) out.sha = src.sha;
    return out;
  }
  function commit(world, expectedRev, proposal, opts = {}) {
    const v = validateWorld(world);
    if (!v.ok) return { ok: false, error: "This world can't take changes until it's repaired." };
    if (!plain(proposal) || !["turn", "edit"].includes(proposal.kind)) return { ok: false, error: "Not a proposal." };
    if (world.log.some((e) => e.proposalId && e.proposalId === proposal.id)) return { ok: false, code: "duplicate", error: "That turn is already on the table." };
    if (proposal.worldId !== world.id) return { ok: false, code: "world", error: "That change belongs to another world." };
    if (expectedRev !== world.rev || proposal.baseRev !== world.rev) return { ok: false, code: "stale", error: `The world moved on (now revision ${world.rev}). Preview the action again.` };
    if (!proposal.ok) return { ok: false, code: "invalid", error: proposal.errors[0] || "That change isn't valid." };
    if (opts.source !== undefined && (proposal.kind !== "turn" || sourceError(opts.source))) return { ok: false, code: "source", error: proposal.kind !== "turn" ? "Only a turn can name a source." : sourceError(opts.source) };
    /* recompute from the world itself: a stored or edited proposal can't smuggle in values */
    const again = proposal.kind === "turn" ? step(world, proposal.action, opts.seed) : proposeEdit(world, proposal.changes[0] && proposal.changes[0].field, proposal.changes[0] && proposal.changes[0].to);
    if (!again.ok || again.id !== proposal.id || again.digestAfter !== proposal.digestAfter) return { ok: false, code: "mismatch", error: "That preview no longer matches the world. Preview it again." };
    const at = opts.now || nowIso();
    let next = applyChanges(world, again.changes);
    next.facts = world.facts.concat(again.factsAdded);
    next.turns = world.turns + (again.kind === "turn" ? 1 : 0);
    const entry = { rev: world.rev + 1, kind: again.kind, at, proposalId: again.id, action: again.action, narration: again.narration,
      changes: again.changes, factsAdded: again.factsAdded, rolls: again.rolls, digestBefore: again.digestBefore, digestAfter: again.digestAfter };
    if (again.story.length) entry.story = again.story;
    if (again.kind === "turn") entry.turn = next.turns;
    if (opts.source !== undefined) entry.source = cleanSource(opts.source);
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
      if (e.kind === "define" && e.digestBefore !== undefined && e.digestBefore === e.digestAfter) continue;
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
    const e = t.entry;
    const at = opts.now || nowIso();
    let next = applyChanges(world, e.changes, true);
    next.facts = world.facts.slice(0, world.facts.length - e.factsAdded.length);
    const after = digest(next);
    if (after !== e.digestBefore) return { ok: false, code: "digest", error: "The earlier state couldn't be rebuilt exactly, so nothing changed." };
    const entry = { rev: world.rev + 1, kind: "undo", at, undoes: e.rev, action: e.action, changes: e.changes.map((c) => ({ field: c.field, label: c.label, from: c.to, to: c.from })),
      factsRemoved: e.factsAdded.slice(), digestBefore: digest(world), digestAfter: after };
    next = bump(next, entry, at);
    return { ok: true, world: vouch(next), entry: next.log[next.log.length - 1] };
  }

  /* ---------- defining places, relationships, rules, events and quests (author changes, each a new revision) ---------- */
  const ITEMS = {
    Place: { key: "places", max: LIMITS.places, prefix: "pl", name: (x) => x.name, check: checkPlace, make: makePlace },
    Relation: { key: "relations", max: LIMITS.relations, prefix: "rl", name: (x) => x.label, check: checkRelation, make: makeRelation },
    Rule: { key: "rules", max: LIMITS.rules, prefix: "ru", name: (x) => x.name, check: checkRule, make: makeRule },
    Event: { key: "events", max: LIMITS.events, prefix: "ev", name: (x) => x.title, check: checkEvent, make: makeEvent },
    Quest: { key: "quests", max: LIMITS.quests, prefix: "qu", name: (x) => x.title, check: checkQuest, make: makeQuest },
    Item: { key: "items", max: LIMITS.items, prefix: "it", name: (x) => x.name, check: checkItem, make: makeItem },
    Agenda: { key: "agendas", max: LIMITS.agendas, prefix: "ag", name: (x) => x.goal, check: checkAgenda, make: makeAgenda },
    Knowledge: { key: "knowledge", max: LIMITS.knowledge, prefix: "kn", name: (x) => x.name, check: checkKnowledge, make: makeKnowledge },
    Standing: { key: "standings", max: LIMITS.standings, prefix: "sd", name: (x, w) => `the standing ${standingName(w, x)}`, check: checkStanding, make: makeStanding },
    PromiseKind: { key: "promiseKinds", max: LIMITS.promiseKinds, prefix: "pk", name: (x) => `the kind of promise ${x.name}`, check: checkPromiseKind, make: makePromiseKind },
    Market: { key: "markets", max: TRADE.markets, prefix: "mk", name: (x, w) => `trade at ${traderName(w, x)}`, check: checkMarket, make: makeMarket },
    Law: { key: "laws", max: LAW.laws, prefix: "lw", name: (x) => x.name, check: checkLaw, make: makeLaw },
    Track: { key: "tracks", max: ENV.tracks, prefix: "tk", name: (x) => `the environment track ${x.name}`, check: checkTrack, make: makeTrack }, /* R27 */
    Motive: { key: "motives", max: MOTIVE.motives, prefix: "mo", name: (x, w) => `the motive: ${motiveWords(w, x)}`, check: checkMotive, make: makeMotive }, /* R31 */
  };
  const tidy = (v) => (v == null ? "" : String(v).trim());
  const setOpt = (o, k, v) => { const t = tidy(v); if (t) o[k] = t; else delete o[k]; };
  function makePlace(input, w, old) {
    const p = { id: old ? old.id : tidy(input.id) || newId("pl"), name: tidy(input.name) };
    setOpt(p, "text", input.text);
    const raw = Array.isArray(input.links) ? input.links : tidy(input.links).split(/\s*[,\n]\s*/).filter(Boolean);
    const links = [];
    for (const l of raw) {
      const t = (w.places || []).find((x) => x.id === l || lower(x.name) === lower(tidy(l)));
      if (!t) return { error: `There's no place called "${l}" to make a path to.` };
      if (t.id !== p.id && !links.includes(t.id)) links.push(t.id);
    }
    if (links.length) p.links = links;
    return { item: p };
  }
  function makeRelation(input, w, old) {
    const who = (x) => { const t = tidy(x); const c = w.characters.find((c) => c.id === t || lower(c.name) === lower(t)); return c ? c.id : null; };
    const r = { id: old ? old.id : tidy(input.id) || newId("rl"), a: old ? old.a : who(input.a), b: old ? old.b : who(input.b), label: tidy(input.label || (old && old.label) || "Bond") };
    if (!r.a || !r.b) return { error: "A relationship joins two characters who are in this world." };
    const num = (v, d) => (v === undefined || v === null || tidy(v) === "" ? d : Number(tidy(v).replace(/^[−–]/, "-")));
    r.min = num(input.min, old ? old.min : -10); r.max = num(input.max, old ? old.max : 10);
    r.value = num(input.value, old ? old.value : Math.max(r.min, Math.min(r.max, 0)));
    for (const k of ["min", "max"]) if (r[k] === undefined) delete r[k];
    return { item: r };
  }
  function makeRule(input, w, old) {
    const r = { id: old ? old.id : tidy(input.id) || newId("ru"), name: tidy(input.name), when: tidy(input.when), then: tidy(input.then) };
    if (input.once === true || input.once === "true" || input.once === "on") r.once = true;
    setOpt(r, "text", input.text);
    return { item: r };
  }
  function makeEvent(input, w, old) {
    const e = { id: old ? old.id : tidy(input.id) || newId("ev"), title: tidy(input.title) };
    setOpt(e, "text", input.text);
    e.chance = input.chance === undefined || tidy(input.chance) === "" ? 20 : Number(tidy(input.chance));
    setOpt(e, "when", input.when); setOpt(e, "then", input.then);
    if (input.once === true || input.once === "true" || input.once === "on") e.once = true;
    const choices = (Array.isArray(input.choices) ? input.choices : []).map((c) => {
      const o = { label: tidy(c && c.label) };
      setOpt(o, "check", c && c.check); setOpt(o, "then", c && c.then); setOpt(o, "else", c && c.else);
      return o;
    }).filter((c) => c.label);
    if (choices.length) e.choices = choices;
    return { item: e };
  }
  function makeQuest(input, w, old) {
    const q = { id: old ? old.id : tidy(input.id) || newId("qu"), title: tidy(input.title), goal: tidy(input.goal) };
    setOpt(q, "text", input.text); setOpt(q, "opens", input.opens); setOpt(q, "closes", input.closes);
    return { item: q };
  }
  function makeItem(input, w, old) {
    const x = { id: old ? old.id : tidy(input.id) || newId("it"), name: tidy(input.name) };
    setOpt(x, "text", input.text);
    const q = input.qty === undefined || tidy(input.qty) === "" ? (old ? old.qty : 1) : Number(tidy(input.qty));
    x.qty = q;
    const h = input.holder === undefined ? { value: old ? old.holder || "" : "" } : holderValue(w, tidy(input.holder));
    if (h.error) return h;
    if (h.value) x.holder = h.value;
    return { item: x };
  }
  function makeAgenda(input, w, old) {
    const t = tidy(input.who === undefined && old ? old.who : input.who);
    const who = w.characters.find((c) => c.id === t || lower(c.name) === lower(t)) || (w.entities || []).find((e) => e.id === t || lower(e.name) === lower(t));
    if (!who) return { error: t ? `There's no one called "${t}" to pursue that.` : "Say who pursues it." };
    const a = { id: old ? old.id : tidy(input.id) || newId("ag"), who: who.id, goal: tidy(input.goal), when: tidy(input.when), then: tidy(input.then) };
    setOpt(a, "until", input.until); setOpt(a, "text", input.text);
    return { item: a };
  }
  /* R31: { who, motive: "wants The Lock key" } or { who, aim, what }, with weight, unless, when, does and text */
  function makeMotive(input, w, old) {
    const t = tidy(input.who === undefined && old ? old.who : input.who);
    const who = (w.characters || []).find((c) => c.id === t || lower(c.name) === lower(t)) || (w.entities || []).find((e) => e.id === t || lower(e.name) === lower(t));
    if (!who) return { error: t ? `There's no one called "${t}" to hold that motive.` : "Say whose motive it is." };
    let aim = tidy(input.aim === undefined && old ? old.aim : input.aim), what = tidy(input.what === undefined && old ? old.what : input.what);
    const line = /^(wants?|fears?)\s+(.+)$/i.exec(tidy(input.motive));
    if (line) { aim = /^f/i.test(line[1]) ? "fears" : "wants"; what = line[2].trim().replace(/[.!]$/, "").trim(); }
    else if (/^wants?$/i.test(aim)) aim = "wants"; else if (/^fears?$/i.test(aim)) aim = "fears";
    if (aim !== "wants" && aim !== "fears") return { error: "A motive is something someone wants or fears: \"wants The Lock key\", \"fears Tollkeepers standing <= -2\"." };
    const mo = { id: old ? old.id : tidy(input.id) || newId("mo"), who: who.id, aim, what };
    const wt = input.weight === undefined && old ? old.weight : input.weight;
    if (wt !== undefined && wt !== null && tidy(wt) !== "") { const n = Number(tidy(wt)); if (!Number.isSafeInteger(n) || n < 1 || n > MOTIVE.weight) return { error: `A motive's weight is a whole number from 1 to ${MOTIVE.weight}.` }; if (n !== 1) mo.weight = n; }
    for (const k of ["unless", "when", "does", "text"]) setOpt(mo, k, input[k] === undefined && old ? old[k] : input[k]);
    return { item: mo };
  }
  function makeKnowledge(input, w, old) {
    const k = { id: old ? old.id : tidy(input.id) || newId("kn"), name: tidy(input.name === undefined && old ? old.name : input.name) };
    setOpt(k, "text", input.text === undefined && old ? old.text : input.text);
    setOpt(k, "learned", input.learned === undefined && old ? old.learned : input.learned);
    const tellable = input.tellable === undefined && old ? old.tellable : input.tellable; /* R33: a person who knows it can tell the party */
    if (tellable === true || tellable === "true" || tellable === "on") k.tellable = true;
    return { item: k };
  }
  /* R24: a kind of promise, and what keeping and breaking one does ({to} and {by} stand for the names) */
  function makePromiseKind(input, w, old) {
    const k = { id: old ? old.id : tidy(input.id) || newId("pk"), name: tidy(input.name === undefined && old ? old.name : input.name) };
    for (const x of ["kept", "broken", "text"]) setOpt(k, x, input[x] === undefined && old ? old[x] : input[x]);
    return { item: k };
  }
  /* deeds come as [{ on, by, text? }] or as lines "taking from the Shrine: -2" */
  function makeStanding(input, w, old) {
    let who = old ? old.who : null;
    if (!old) {
      const t = tidy(input.who), p = placeValue(w, t), e = (w.entities || []).find((x) => x.id === t || lower(x.name) === lower(t));
      who = t && !p.error && p.value ? p.value : e ? e.id : null;
      if (!who) return { error: t ? `There's no place or codex entry called "${t}".` : "Say which place or codex entry holds the standing." };
    }
    const sd = { id: old ? old.id : tidy(input.id) || newId("sd"), who };
    setOpt(sd, "label", input.label === undefined && old ? old.label : input.label);
    const num = (v, d) => (v === undefined || v === null || tidy(v) === "" ? d : Number(tidy(v).replace(/^[−–]/, "-")));
    sd.min = num(input.min, old ? old.min : -10); sd.max = num(input.max, old ? old.max : 10);
    sd.value = num(input.value, old ? old.value : Math.max(sd.min, Math.min(sd.max, 0)));
    for (const k of ["min", "max"]) if (sd[k] === undefined) delete sd[k];
    const raw = input.deeds === undefined ? (old && old.deeds) || [] : Array.isArray(input.deeds) ? input.deeds : tidy(input.deeds).split(/\n+/).filter((x) => x.trim());
    const deeds = [];
    for (const d of raw) {
      if (plain(d)) { const o = { on: tidy(d.on), by: Number(tidy(d.by).replace(/^[−–]/, "-")) }; setOpt(o, "text", d.text); deeds.push(o); continue; }
      const m = /^(.+?)\s*:\s*([+\-−–]?\d{1,4})\s*$/.exec(tidy(d));
      if (!m) return { error: `Write a deed as "taking from the Shrine: -2".` };
      deeds.push({ on: m[1].trim(), by: Number(m[2].replace(/^[−–]/, "-")) });
    }
    if (deeds.length) sd.deeds = deeds;
    return { item: sd };
  }
  /* R21: the world sheet writes a standing's deeds one to a line, "taking from the Shrine: -2", with what the story says
     after a dash ("choosing Lie: -3 — Word travels fast."). Formatting only: define() still reads and checks every deed. */
  function deedLines(deeds) {
    return (Array.isArray(deeds) ? deeds : []).map((d) => `${d.on}: ${d.by > 0 ? "+" : ""}${d.by}${d.text ? " — " + d.text : ""}`).join("\n");
  }
  function readDeedLines(text) {
    const deeds = [];
    for (const line of String(text == null ? "" : text).split(/\n+/)) {
      const t = line.trim();
      if (!t) continue;
      const m = /^(.+?)\s*:\s*([+\-−–]?\d{1,4})(?:\s+[—–|-]\s*(.*?))?\s*$/.exec(t);
      if (!m) return { error: `Write a deed as "taking from the Shrine: -2", and what the story says after a dash if you like.` };
      const d = { on: m[1].trim(), by: Number(m[2].replace(/^[−–]/, "-")) };
      if (m[3]) d.text = m[3];
      deeds.push(d);
    }
    return { deeds };
  }
  /** add/update/remove one item of a collection on a working copy of the world, keeping its references whole. */
  function defineItem(next, change) {
    const m = /^(add|update|remove)(Place|Relation|Rule|Event|Quest|Item|Agenda|Knowledge|Standing|PromiseKind|Market|Law|Track|Motive)$/.exec(change.op), verb = m[1], kind = ITEMS[m[2]];
    const items = next[kind.key] || [];
    const i = verb === "add" ? -1 : items.findIndex((x) => x.id === change.id);
    if (verb !== "add" && i < 0) return { error: `That ${m[2].toLowerCase()} isn't in this world.` };
    const marks = next.marks || {};
    if (verb === "remove") {
      const gone = items[i];
      if (kind.key === "places" && marks.at === gone.id) return { error: `The party is at ${gone.name}. Move them before removing it.` };
      if (kind.key === "places") { const lies = (next.items || []).find((x) => x.holder === gone.id); if (lies) return { error: `${lies.name} lies at ${gone.name}. Move it before removing the place.` }; }
      if (kind.key === "places" && (next.standings || []).some((x) => x.who === gone.id)) return { error: `${gone.name} holds a standing toward the party. Remove that first.` };
      const held = (kind.key === "places" ? tradeBlock(next, "who", gone.id) || lawBlock(next, gone.id) : kind.key === "items" ? tradeBlock(next, "item", gone.id) : null); /* R25, R26 */
      if (held) return { error: held };
      if (kind.key === "events" && marks.pending === gone.id) return { error: `"${gone.title}" is waiting for an answer.` };
      items.splice(i, 1);
      if (kind.key === "places") for (const p of items) if (p.links) { p.links = p.links.filter((x) => x !== gone.id); if (!p.links.length) delete p.links; }
      if (kind.key === "rules" && marks.spent) next.marks = { ...marks, spent: marks.spent.filter((x) => x !== gone.id) };
      if (kind.key === "quests") { const mk = { ...(next.marks || {}) }; for (const k of ["done", "opened", "lost"]) if (mk[k]) mk[k] = mk[k].filter((x) => x !== gone.id); next.marks = mk; }
      if (kind.key === "agendas" && marks.over) next.marks = { ...marks, over: marks.over.filter((x) => x !== gone.id) };
      if (kind.key === "motives" && marks.ended) next.marks = { ...marks, ended: marks.ended.filter((x) => x !== gone.id) }; /* R31 */
      if (kind.key === "events" && marks.seen) next.marks = { ...marks, seen: marks.seen.filter((x) => x !== gone.id) };
      if (kind.key === "knowledge" && marks.known) next.marks = { ...marks, known: marks.known.filter((x) => x !== gone.id) };
      settle(next);
      if (items.length) next[kind.key] = items; else delete next[kind.key];
      return { note: `Removed ${kind.name(gone, next)}` };
    }
    if (verb === "add" && items.length >= kind.max) return { error: `Up to ${kind.max} ${kind.key}.` };
    const old0 = i >= 0 ? items[i] : null;
    const made = kind.make(plain(change.item) ? change.item : {}, next, old0);
    if (made.error) return made;
    const errs = kind.check(made.item);
    if (errs.length) return { error: errs[0] };
    if (items.some((x, j) => j !== i && x.id === made.item.id)) return { error: "That id is already used." };
    if (i >= 0) items[i] = made.item; else items.push(made.item);
    next[kind.key] = items;
    /* a quest that loses its opening or closing condition forgets that it opened or was lost */
    if (kind.key === "quests") { const mk = { ...(next.marks || {}) }; if (!made.item.opens && mk.opened) mk.opened = mk.opened.filter((x) => x !== made.item.id); if (!made.item.closes && mk.lost) mk.lost = mk.lost.filter((x) => x !== made.item.id); next.marks = mk; settle(next); }
    /* a rule that stops being "once" forgets that it fired */
    if (kind.key === "rules" && !made.item.once && marks.spent) { next.marks = { ...marks, spent: marks.spent.filter((x) => x !== made.item.id) }; settle(next); }
    if (kind.key === "events" && !made.item.once && marks.seen) { next.marks = { ...marks, seen: marks.seen.filter((x) => x !== made.item.id) }; settle(next); }
    /* R31: a motive that now belongs to someone else, or is about something else, hasn't ended */
    if (kind.key === "motives" && i >= 0 && marks.ended && (old0.who !== made.item.who || old0.aim !== made.item.aim || old0.what !== made.item.what)) { next.marks = { ...marks, ended: marks.ended.filter((x) => x !== made.item.id) }; settle(next); }
    return { note: `${verb === "add" ? "Added" : "Changed"} ${kind.name(made.item, next)}`, item: made.item };
  }

  /** R14 Codex: kinds, their traits and the entries of each kind, changed on a working copy of the world. Like character
      stats, a trait added to a kind gives every entry of that kind its starting value; a trait's type never changes. */
  function defineCodex(next, change) {
    const kinds = next.kinds || [], ents = next.entities || [];
    const done = () => { if (kinds.length) next.kinds = kinds; else delete next.kinds; if (ents.length) next.entities = ents; else delete next.entities; };
    const kindIx = (id) => kinds.findIndex((k) => k.id === id);
    switch (change.op) {
      case "addKind": case "updateKind": {
        const i = change.op === "updateKind" ? kindIx(change.id) : -1;
        if (change.op === "updateKind" && i < 0) return { error: "That kind isn't in this world." };
        if (i < 0 && kinds.length >= LIMITS.kinds) return { error: `Up to ${LIMITS.kinds} kinds.` };
        const input = plain(change.kind) ? change.kind : {}, old = i >= 0 ? kinds[i] : null;
        const k = { id: old ? old.id : tidy(input.id) || newId("kd"), label: tidy(input.label === undefined && old ? old.label : input.label) };
        setOpt(k, "text", input.text === undefined && old ? old.text : input.text);
        if (old && old.fields) k.fields = old.fields;
        const errs = checkKind(k);
        if (errs.length) return { error: errs[0] };
        if (kinds.some((x, j) => j !== i && (x.id === k.id || lower(x.label) === lower(k.label)))) return { error: `There's already a kind called ${k.label}.` };
        if (i >= 0) kinds[i] = k; else kinds.push(k);
        done();
        return { note: `${old ? "Changed" : "Added"} the kind ${k.label}` };
      }
      case "removeKind": {
        const i = kindIx(change.id);
        if (i < 0) return { error: "That kind isn't in this world." };
        const used = ents.find((e) => e.kind === change.id);
        if (used) return { error: `${used.name} is a ${kinds[i].label}. Remove it first.` };
        const gone = kinds.splice(i, 1)[0];
        done();
        return { note: `Removed the kind ${gone.label}` };
      }
      case "addTrait": case "updateTrait": case "removeTrait": {
        const i = kindIx(change.kind);
        if (i < 0) return { error: "That kind isn't in this world." };
        const k = { ...kinds[i] }, kfs = (k.fields || []).slice(), mine = ents.filter((e) => e.kind === k.id);
        const j = change.op === "addTrait" ? -1 : kfs.findIndex((f) => f.id === change.id);
        if (change.op !== "addTrait" && j < 0) return { error: "That trait isn't on this kind." };
        if (change.op === "removeTrait") {
          const gone = kfs.splice(j, 1)[0];
          for (const e of mine) { const v = { ...e.values }; delete v[gone.id]; if (Object.keys(v).length) e.values = v; else delete e.values; }
          if (kfs.length) k.fields = kfs; else delete k.fields;
          kinds[i] = k; done();
          return { note: `Removed ${gone.label} from ${k.label}` };
        }
        if (j < 0 && kfs.length >= LIMITS.kindFields) return { error: `A kind has up to ${LIMITS.kindFields} traits.` };
        const old = j >= 0 ? kfs[j] : null;
        const input = old ? { ...old, ...(plain(change.trait) ? change.trait : {}), id: old.id, type: old.type } : (plain(change.trait) ? change.trait : {});
        const r = makeField(input, kfs.filter((_, x) => x !== j));
        if (r.errors) return { error: r.errors[0] };
        if (old) {
          for (const e of mine) { const v = parseValue(r.field, e.values[old.id]); if (v.error) return { error: `${e.name}'s ${old.label} doesn't fit the new rule: ${v.error}` }; }
          kfs[j] = r.field;
        } else {
          kfs.push(r.field);
          for (const e of mine) e.values = { ...(e.values || {}), [r.field.id]: r.field.default };
        }
        k.fields = kfs; kinds[i] = k; done();
        return { note: `${old ? "Changed" : "Added"} ${r.field.label} on ${k.label}` };
      }
      case "addEntity": case "updateEntity": {
        const i = change.op === "updateEntity" ? ents.findIndex((e) => e.id === change.id) : -1;
        if (change.op === "updateEntity" && i < 0) return { error: "That entry isn't in the codex." };
        if (i < 0 && ents.length >= LIMITS.entities) return { error: `The codex holds up to ${LIMITS.entities} entries.` };
        const input = plain(change.entity) ? change.entity : {}, old = i >= 0 ? ents[i] : null;
        const kid = old ? old.kind : (() => { const t = tidy(input.kind); const k = kinds.find((x) => x.id === t || lower(x.label) === lower(t)); return k ? k.id : null; })();
        const k = kid && kinds.find((x) => x.id === kid);
        if (!k) return { error: "Pick a kind for the entry first." };
        const e = { id: old ? old.id : tidy(input.id) || newId("en"), kind: k.id, name: tidy(input.name === undefined && old ? old.name : input.name) };
        setOpt(e, "text", input.text === undefined && old ? old.text : input.text);
        const where = input.place === undefined ? (old ? old.place || "" : "") : tidy(input.place);
        if (where) { const pv = placeValue(next, where); if (pv.error) return pv; if (pv.value) e.place = pv.value; }
        if (k.fields) {
          const vals = {}, given = plain(input.values) ? input.values : {};
          for (const f of k.fields) {
            const raw = has(given, f.id) ? given[f.id] : old ? old.values[f.id] : f.default;
            const v = parseValue({ ...f, label: `${e.name} ${f.label}` }, raw);
            if (v.error) return { error: v.error };
            vals[f.id] = v.value;
          }
          for (const key of Object.keys(given)) if (!k.fields.some((f) => f.id === key)) return { error: `${k.label} has no trait ${key}.` };
          e.values = vals;
        }
        const errs = checkEntity(e);
        if (errs.length) return { error: errs[0] };
        if (ents.some((x, j) => j !== i && (x.id === e.id || lower(x.name) === lower(e.name)))) return { error: `The codex already has ${e.name}.` };
        if (i >= 0) ents[i] = e; else ents.push(e);
        done();
        return { note: `${old ? "Changed" : "Added"} ${e.name} (${k.label})` };
      }
      case "removeEntity": {
        const i = ents.findIndex((e) => e.id === change.id);
        if (i < 0) return { error: "That entry isn't in the codex." };
        const aim = (next.agendas || []).find((a) => a.who === change.id);
        if (aim) return { error: `${ents[i].name} is pursuing "${aim.goal}". Remove that first.` };
        const moved = (next.motives || []).find((x) => x.who === change.id); /* R31 */
        if (moved) return { error: `${ents[i].name} ${moved.aim} ${moved.what}. Remove that motive first.` };
        if ((next.standings || []).some((x) => x.who === change.id)) return { error: `${ents[i].name} holds a standing toward the party. Remove that first.` };
        if (tradeBlock(next, "who", change.id)) return { error: tradeBlock(next, "who", change.id) };
        if (lawBlock(next, change.id)) return { error: lawBlock(next, change.id) }; /* R26 */
        const gone = ents.splice(i, 1)[0];
        done();
        return { note: `Removed ${gone.name}` };
      }
    }
    return { error: "Unknown change." };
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
        if (tradeBlock(next, "field", change.id)) return { ok: false, code: "invalid", error: tradeBlock(next, "field", change.id) };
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
          if (some(next.charFields)) c.stats = Object.fromEntries(next.charFields.map((f) => [f.id, f.default]));
          next.characters.push(c); note = `Added ${c.name}`;
        } else {
          const i = next.characters.findIndex((x) => x.id === c.id);
          if (i < 0) return { ok: false, error: "That character isn't in this world." };
          if (next.characters[i].stats) c.stats = next.characters[i].stats;
          next.characters[i] = c; note = `Changed ${c.name}`;
        }
        break;
      }
      case "removeCharacter": {
        const i = next.characters.findIndex((x) => x.id === change.id);
        if (i < 0) return { ok: false, error: "That character isn't in this world." };
        const tie = (next.relations || []).find((r) => r.a === change.id || r.b === change.id);
        if (tie) return { ok: false, code: "invalid", error: `${next.characters[i].name} is in the relationship ${tie.label}. Remove that first.` };
        const kept = (next.items || []).find((x) => x.holder === change.id);
        if (kept) return { ok: false, code: "invalid", error: `${next.characters[i].name} holds the ${kept.name}. Give it to someone else first.` };
        const aim = (next.agendas || []).find((a) => a.who === change.id);
        if (aim) return { ok: false, code: "invalid", error: `${next.characters[i].name} is pursuing "${aim.goal}". Remove that first.` };
        const moved = (next.motives || []).find((x) => x.who === change.id); /* R31 */
        if (moved) return { ok: false, code: "invalid", error: `${next.characters[i].name} ${moved.aim} ${moved.what}. Remove that motive first.` };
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
      case "addPlace": case "updatePlace": case "removePlace":
      case "addRelation": case "updateRelation": case "removeRelation":
      case "addRule": case "updateRule": case "removeRule":
      case "addEvent": case "updateEvent": case "removeEvent":
      case "addQuest": case "updateQuest": case "removeQuest":
      case "addItem": case "updateItem": case "removeItem":
      case "addAgenda": case "updateAgenda": case "removeAgenda":
      case "addKnowledge": case "updateKnowledge": case "removeKnowledge":
      case "addStanding": case "updateStanding": case "removeStanding":
      case "addPromiseKind": case "updatePromiseKind": case "removePromiseKind":
      case "addMarket": case "updateMarket": case "removeMarket":
      case "addLaw": case "updateLaw": case "removeLaw":
      case "addMotive": case "updateMotive": case "removeMotive": { /* R31 */
        const r = defineItem(next, change);
        if (r.error) return { ok: false, code: r.code || "invalid", error: r.error };
        note = r.note;
        break;
      }
      case "addTrack": case "updateTrack": case "removeTrack": { const r = defineTrack(next, change, opts); if (r.error) return { ok: false, code: "invalid", error: r.error }; note = r.note; break; } /* R27 */
      case "addKind": case "updateKind": case "removeKind":
      case "addTrait": case "updateTrait": case "removeTrait":
      case "addEntity": case "updateEntity": case "removeEntity": {
        const r = defineCodex(next, change);
        if (r.error) return { ok: false, code: r.code || "invalid", error: r.error };
        note = r.note;
        break;
      }
      case "addStat": case "updateStat": {
        const cfs = next.charFields || [];
        if (change.op === "addStat" && cfs.length >= LIMITS.charFields) return { ok: false, error: `Up to ${LIMITS.charFields} character stats.` };
        const i = change.op === "updateStat" ? cfs.findIndex((f) => f.id === change.id) : -1;
        if (change.op === "updateStat" && i < 0) return { ok: false, error: "That stat isn't in this world." };
        const old = i >= 0 ? cfs[i] : null;
        const input = old ? { ...old, ...change.stat, id: old.id, type: old.type } : (change.stat || {});
        const r = makeField(input, cfs.filter((_, j) => j !== i));
        if (r.errors) return { ok: false, code: "invalid", error: r.errors[0], errors: r.errors };
        if (old) {
          for (const c of next.characters) { const v = parseValue(r.field, c.stats[old.id]); if (v.error) return { ok: false, code: "invalid", error: `${c.name}'s ${old.label} doesn't fit the new rule: ${v.error}` }; }
          cfs[i] = r.field; note = `Changed the stat ${r.field.label}`;
        } else {
          next.charFields = cfs.concat([r.field]);
          for (const c of next.characters) c.stats = { ...(c.stats || {}), [r.field.id]: r.field.default };
          note = `Added the stat ${r.field.label}`;
        }
        break;
      }
      case "removeStat": {
        const cfs = next.charFields || [], i = cfs.findIndex((f) => f.id === change.id);
        if (i < 0) return { ok: false, error: "That stat isn't in this world." };
        note = `Removed the stat ${cfs[i].label}`;
        cfs.splice(i, 1);
        for (const c of next.characters) { delete c.stats[change.id]; if (!cfs.length) delete c.stats; }
        if (!cfs.length) delete next.charFields;
        break;
      }
      case "setStats": {
        /* a character's starting stats, set by the author outside play (during play, stats change by turns or edits) */
        const c = next.characters.find((x) => x.id === change.id);
        if (!c) return { ok: false, error: "That character isn't in this world." };
        if (!some(next.charFields)) return { ok: false, error: "This world has no character stats yet." };
        const stats = { ...c.stats };
        for (const [k, raw] of Object.entries(plain(change.stats) ? change.stats : {})) {
          const f = next.charFields.find((x) => x.id === k);
          if (!f) return { ok: false, error: `There's no stat ${k}.` };
          const v = parseValue({ ...f, label: `${c.name} ${f.label}` }, raw);
          if (v.error) return { ok: false, code: "invalid", error: v.error };
          stats[k] = v.value;
        }
        c.stats = stats; note = `Set ${c.name}'s stats`;
        break;
      }
      case "setPresentation": {
        const cues = Array.isArray(change.cues) ? change.cues : [];
        const errs = cues.slice(0, LIMITS.cues + 1).flatMap((c) => checkCue(c));
        if (cues.length > LIMITS.cues) return { ok: false, code: "invalid", error: `Up to ${LIMITS.cues} presentation cues.` };
        if (errs.length) return { ok: false, code: "invalid", error: errs[0] };
        if (cues.length) next.presentation = clone(cues); else delete next.presentation;
        note = "Changed how the world is presented";
        break;
      }
      default: return { ok: false, error: "Unknown change." };
    }
    const held = vowHold(world, next);
    if (held) return { ok: false, code: "invalid", error: held };
    pruneTime(next);
    tidyLawMarks(next); /* R26 */
    tidyMinds(next); /* R30 */
    const at = opts.now || nowIso();
    const entry = { rev: world.rev + 1, kind: "define", at, note, digestBefore: digest(world), digestAfter: digest(next) };
    const prior = priorOf(world, next);
    const kept = world.log.reduce((n, x) => n + (x.prior ? canonical(x.prior).length : 0), 0);
    if (prior && kept + canonical(prior).length <= LIMITS.priorTotal) entry.prior = prior;
    const out = bump(next, entry, at);
    const chk = validateWorld(out);
    return chk.ok ? { ok: true, world: out, entry: out.log[out.log.length - 1] } : { ok: false, code: "invalid", error: chk.errors[0] };
  }

  /* ---------- timelines: inspecting any revision and branching from it ---------- */
  /** stateAt(world, rev) -> { ok, state } rebuilt from the log and checked against that revision's own digest. */
  function stateAt(world, rev) {
    const v = validateWorld(world);
    if (!v.ok) return { ok: false, error: "This world can't be read until it's repaired." };
    if (!Number.isSafeInteger(rev) || rev < 1 || rev > world.rev) return { ok: false, error: "There's no such revision." };
    const e = world.log.find((x) => x.rev === rev);
    if (!e) return { ok: false, error: `Revision ${rev} is older than the kept log.` };
    if (rev === world.rev) return { ok: true, state: work(world), entry: e };
    const r = rewind(world, rev);
    if (r.error) return { ok: false, error: r.error };
    if (r.blocked) return { ok: false, code: "blocked", error: `The world's definition changed at revision ${r.blocked.rev} ("${r.blocked.note}"), so earlier states can't be rebuilt from the log.` };
    const st = r.st;
    st.rev = rev;
    st.turns = world.turns - world.log.filter((x) => x.kind === "turn" && x.rev > rev).length;
    if (digest(st) !== e.digestAfter) return { ok: false, error: `Revision ${rev} couldn't be rebuilt exactly.` };
    return { ok: true, state: st, entry: e };
  }
  /** branch(world, rev, opts) -> a new world that starts from the state at that revision, with a record of where it came from. */
  function branch(world, rev, opts = {}) {
    const r = stateAt(world, rev);
    if (!r.ok) return r;
    const at = opts.now || nowIso(), st = r.state;
    const name = tidy(opts.name) || `${world.name} · from turn ${st.turns}`.slice(0, LIMITS.name);
    const w = { id: opts.id || newId("w"), schemaVersion: SCHEMA, rev: 1, createdAt: at, updatedAt: at, visibility: "private-local", name, premise: world.premise,
      seed: mix(world.seed, world.id, rev, "branch") };
    for (const k of ["fields", "values", "facts", "characters", "places", "charFields", "relations", "rules", "events", "quests", "marks", "presentation", "items", "kinds", "entities", "agendas", "knowledge", "standings", "promiseKinds", "markets", "laws", "tracks", "motives"]) if (st[k] !== undefined) w[k] = clone(st[k]);
    w.turns = 0;
    /* what was foretold keeps its distance: "3 turns from now" stays 3 turns from the branch's first turn */
    if (w.marks && w.marks.due) for (const id of Object.keys(w.marks.due)) {
      const d = /^(\d{1,7}):(.+)$/.exec(w.marks.due[id]);
      if (d) w.marks.due[id] = `${Math.max(1, Number(d[1]) - st.turns)}:${d[2]}`;
    }
    /* and what already happened keeps its age: something 4 turns ago is still 4 turns ago on the branch */
    if (w.marks && w.marks.time) for (const k of Object.keys(w.marks.time)) w.marks.time[k] -= st.turns;
    if (w.marks && w.marks.broke) for (const k of Object.keys(w.marks.broke)) w.marks.broke[k] -= st.turns; /* R26: a breach keeps its age */
    /* R24: a promise keeps its distance too: due "2 turns from now" stays so, and one kept 3 turns ago still was */
    if (w.marks && w.marks.vows) for (const id of Object.keys(w.marks.vows)) {
      const v = /^(open|kept|broken)(?:@(-?\d+))?\|(-?\d+)\|(.*)$/.exec(w.marks.vows[id]);
      if (v) w.marks.vows[id] = `${v[1]}${v[2] !== undefined ? "@" + (Number(v[2]) - st.turns) : ""}|${Number(v[3]) - st.turns}|${v[4]}`;
    }
    if (w.tracks) for (const t of w.tracks) t.since -= st.turns; /* R27: a state keeps its age on the branch */
    w.origin = { worldId: world.id, rev, digest: r.entry.digestAfter, name: world.name.slice(0, LIMITS.name), turn: st.turns };
    w.log = [sealed({ rev: 1, kind: "define", at, note: "World created", digestAfter: digest(w) }, [])];
    const chk = validateWorld(w);
    return chk.ok ? { ok: true, world: w } : { ok: false, error: chk.errors[0] };
  }
  /** recap(world, n) -> what a returning player needs before the next turn: the last few kept turns in one line each,
      the event still waiting, what is foretold soon, the quests still open and where the party stands. Read only; null
      for a world with no turns yet, or one that can't be read. */
  function recap(world, n = 3) {
    if (!world || !Array.isArray(world.log) || !validateWorld(world).ok || !world.turns) return null;
    const undone = new Set(world.log.filter((e) => e.kind === "undo").map((e) => e.undoes));
    const clip = (t) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > 140 ? t.slice(0, 139).replace(/\s+\S*$/, "") + "…" : t; };
    const line = (e) => {
      const lead = (e.story || []).find((b) => ["outcome", "event", "quest", "omen", "choice"].includes(b.kind));
      return clip(e.narration || (lead && lead.text) || e.action);
    };
    const kept = world.log.filter((e) => e.kind === "turn" && !undone.has(e.rev));
    const since = kept.slice(-Math.max(1, Math.min(6, n))).map((e) => ({ turn: e.turn, rev: e.rev, line: line(e),
      landed: (e.story || []).filter((b) => ["event", "quest", "omen"].includes(b.kind)).map((b) => b.kind) }));
    const marks = world.marks || {};
    const ev = marks.pending ? (world.events || []).find((e) => e.id === marks.pending) : null;
    const here = marks.at ? placeOf(world, marks.at) : null;
    const open = (world.quests || []).filter((q) => questState(world, world, q) === "open").map((q) => q.title);
    if (!since.length) return null;
    return { name: world.name, turns: world.turns, lastTurn: since[since.length - 1].turn, where: here ? here.name : "", since,
      waiting: ev ? { title: ev.title, choices: ev.choices.length } : null,
      soon: foretold(world).filter((o) => o.in <= 3).slice(0, 3).map((o) => ({ in: Math.max(1, o.in), change: o.change })),
      quests: open.slice(0, 3), moreQuests: Math.max(0, open.length - 3) };
  }
  /** timeline(world) -> the kept log as rows for a history view: what happened, and whether it can be inspected or branched. */
  function timeline(world) {
    const undone = new Map(world.log.filter((e) => e.kind === "undo").map((e) => [e.undoes, e.rev]));
    let barrier = 0;
    for (const e of world.log) if (e.kind === "define" && !e.prior && !(e.digestBefore !== undefined && e.digestBefore === e.digestAfter)) barrier = e.rev;
    return world.log.map((e) => ({ rev: e.rev, kind: e.kind, at: e.at, turn: e.turn, action: e.action || e.note || "", narration: e.narration || "",
      changes: (e.changes || []).length, facts: (e.factsAdded || e.factsRemoved || []).length, rolls: (e.rolls || []).map((r) => r.total),
      story: (e.story || []).map((b) => b.kind), undoneBy: undone.get(e.rev), undoes: e.undoes, reachable: e.rev >= barrier, source: e.source ? { ...e.source } : undefined }));
  }

  /* ---------- presentation: cues chosen only from a machine-readable capability registry ----------
     The fictional state never depends on presentation. present() looks at a committed entry and the world's own
     presentation cues and returns what the page should show or play, but only capabilities the registry lists as
     available (or whose provider the page has detected). Anything else is dropped with a reason, or replaced by the
     fallback the registry names. A storyteller can ask for cues, but it can't invent one. */
  function checkRegistry(reg) {
    if (!plain(reg) || reg.format !== "prometheus.mythos.capabilities" || !Array.isArray(reg.capabilities)) return null;
    const map = new Map();
    for (const c of reg.capabilities) if (plain(c) && typeof c.id === "string" && ["available", "planned"].includes(c.status)) map.set(c.id, c);
    return map;
  }
  function cueParams(cap, params) {
    const out = {};
    for (const [k, spec] of Object.entries(plain(cap.params) ? cap.params : {})) {
      let v = plain(params) && has(params, k) ? params[k] : spec.default;
      if (v === undefined) continue;
      if (spec.type === "number") { v = Number(v); if (!Number.isFinite(v)) continue; if (typeof spec.min === "number") v = Math.max(spec.min, v); if (typeof spec.max === "number") v = Math.min(spec.max, v); }
      else if (spec.type === "enum") { if (!Array.isArray(spec.options) || !spec.options.includes(v)) v = spec.default; if (v === undefined) continue; }
      else if (spec.type === "boolean") v = v === true;
      else if (spec.type === "string") { if (typeof v !== "string") continue; v = v.replace(/[\s\u0000-\u001f\u007f]+/g, " ").trim().slice(0, Math.min(80, typeof spec.max === "number" ? spec.max : 80)); if (!v) continue; }
      else continue;
      out[k] = v;
    }
    return out;
  }
  /* V4.2: a cue's parameters each have a role in the registry. presentation and story values are held to their limits above;
     a reference must name something the world already holds (refers: "place"), so no cue can bring a place into the story.
     With no world to check against (an older caller), a reference is kept and the stage ignores a name it can't find. */
  function unheldReference(cap, params, world) {
    if (!plain(world)) return null;
    for (const [k, spec] of Object.entries(plain(cap.params) ? cap.params : {})) {
      if (!plain(spec) || spec.role !== "reference" || !has(params, k)) continue;
      const v = String(params[k]).toLowerCase();
      if (spec.refers === "place" && !(world.places || []).some((p) => plain(p) && typeof p.name === "string" && p.name.toLowerCase() === v)) return `"${params[k]}" isn't a place in this world`;
    }
    return null;
  }
  /** resolveCues(requests, registry, opts) -> { cues, dropped }. opts.providers lists providers the page detected; opts.world, when
      given, is the world references are checked against. Resolving never changes the world. */
  function resolveCues(requests, registry, opts = {}) {
    const map = checkRegistry(registry), providers = new Set(opts.providers || []), cues = [], dropped = [];
    if (!map) return { cues, dropped: requests.map((r) => ({ id: r && r.cue, why: "no registry" })) };
    for (const r of requests) {
      const id = r && r.cue;
      let cap = map.get(id), via = null;
      if (!cap) { dropped.push({ id, why: "not in the registry" }); continue; }
      if (cap.status !== "available" && !providers.has(cap.provider)) {
        const fb = cap.fallback && map.get(cap.fallback);
        if (!fb || fb.status !== "available") { dropped.push({ id, why: `${cap.provider} isn't here yet` }); continue; }
        via = id; cap = fb;
      }
      if (cues.some((c) => c.id === cap.id)) continue;
      const params = cueParams(cap, r.params), unheld = unheldReference(cap, params, opts.world);
      if (unheld) { dropped.push({ id, why: unheld }); continue; }
      const cue = { id: cap.id, provider: cap.provider, kind: cap.kind, params };
      if (cap.lifetime) cue.lifetime = cap.lifetime;
      if (cap.motion) cue.motion = cap.motion;
      if (via) cue.standsInFor = via;
      if (r.source) cue.source = r.source;
      cues.push(cue);
    }
    return { cues, dropped };
  }
  /** present(world, entry, registry, opts): the cues for a world as it now stands, after this entry (if any). */
  function present(world, entry, registry, opts = {}) {
    const req = [];
    const changed = (p) => entry && (entry.changes || []).some((c) => c.field === p);
    if (entry && changed("at")) req.push({ cue: "transition.travel", params: { style: "voyage" }, source: "travel" });
    /* one title card per turn, the weightiest first: a finished quest, then a drawn event, then an arrival */
    const marks = world.marks || {}, story = (entry && entry.story) || [];
    const sealed = entry ? (world.quests || []).filter((q) => (marks.done || []).includes(q.id) && story.some((b) => b.kind === "quest" && b.text.includes(q.title))) : [];
    const drawn = entry && story.some((b) => b.kind === "event") && marks.pending ? (world.events || []).find((e) => e.id === marks.pending) : null;
    const arrived = entry && changed("at") && marks.at ? placeOf(world, marks.at) : null;
    if (sealed.length) req.push({ cue: "ui.banner", params: { text: sealed[0].title, tone: "triumph" }, source: "quest" });
    else if (drawn) req.push({ cue: "ui.banner", params: { text: drawn.title, tone: "omen" }, source: "event" });
    else if (arrived) req.push({ cue: "ui.banner", params: { text: arrived.name, tone: "chapter" }, source: "travel" });
    if (arrived) req.push({ cue: "map.focus", params: { place: arrived.name }, source: "travel" });
    for (const b of story) {
      if (b.kind === "event") req.push({ cue: "card.event", source: "event" });
      if (b.kind === "quest") req.push({ cue: "seal.quest", source: "quest" }, { cue: "sound.tone", params: { tone: "fanfare" }, source: "quest" }, { cue: "effect.ripple", params: { color: "gold" }, source: "quest" });
      if (b.kind === "rule") req.push({ cue: "pulse.rule", source: "rule" });
    }
    const thrown = ((entry && entry.rolls) || []).filter((r) => r.why !== "fate");
    if (thrown.length) req.push({ cue: "dice.tumble", source: "dice" }, { cue: "sound.tone", params: { tone: "dice" }, source: "dice" });
    const judged = thrown.filter((r) => r.outcome === "success" || r.outcome === "failure");
    if (judged.length && judged[judged.length - 1].outcome === "failure") req.push({ cue: "effect.quake", params: { strength: 0.35 }, source: "dice" });
    else if (judged.length) req.push({ cue: "effect.ripple", params: { color: "cyan" }, source: "dice" });
    if (entry && entry.kind === "undo") req.push({ cue: "transition.rewind", source: "undo" });
    req.push(...envCues(world, registry)); /* R27: the tracks' own states, before the world's general look */
    for (const c of world.presentation || []) {
      const cond = /^always$/i.test(c.when) ? { test: () => true } : readCond(world, c.when);
      if (!cond.error && cond.test(world)) req.push({ cue: c.cue, params: c.params, source: "world" });
    }
    for (const c of opts.extra || []) req.push({ ...c, source: c.source || "storyteller" });
    return resolveCues(req, registry, { ...opts, world });
  }

  /* ---------- the storyteller interface ----------
     Offline, the table's own storyteller is deterministic: it reads the world and offers next moves, and the world's
     rules, events and quests react to every turn. A language model (on the device, opt-in) plugs in through the same
     door: it gets modelBrief(world) and answers with a suggestion; fromSuggestion turns that into an ordinary proposal
     through step(), so the model can only propose changes the world can read, and only the player's confirmation
     commits them. Narration that would itself change the world is refused. */
  function suggestActions(world, limit = 6) {
    const out = [];
    if (!validateWorld(world).ok) return out;
    const pending = world.marks && world.marks.pending && world.events.find((e) => e.id === world.marks.pending);
    if (pending) {
      pending.choices.forEach((c, i) => out.push({ label: c.label, action: `choose ${i + 1}`, kind: "choice", check: c.check || null }));
      return out;
    }
    const here = world.marks && world.marks.at ? placeOf(world, world.marks.at) : null;
    if (some(world.places)) {
      const st = work(world);
      const cost = here ? journeyCost(world) : "";
      for (const p of world.places) if (!here || (p.id !== here.id && !reachable(world, st, p.id))) out.push({ label: `Go to ${p.name}`, action: `go to ${p.name}`, kind: "travel", ...(cost ? { cost } : {}) });
    }
    if (here) for (const it of world.items || []) if (it.qty > 0 && it.holder === here.id) out.push({ label: `Pick up the ${it.name}`, action: `get the ${it.name}`, kind: "item" });
    if (restful(world)) { const cost = restCost(world); out.push({ label: "Rest", action: "rest", kind: "rest", ...(cost ? { cost } : {}) }); }
    if (some(world.markets)) out.push(...tradeSuggestions(world));
    for (const q of world.quests || []) if (questState(world, world, q) === "open") out.push({ label: q.title, action: "", kind: "quest", hint: q.text || q.goal });
    return out.slice(0, limit);
  }
  /** manifest(world, registry, opts) -> what a storyteller may do in this world, read from the world itself.
      Every form under "verbs" is one the engine reads for this world as it stands (a world with no places offers no
      "go to"); "values" are the only things a change can move; "render" splits cues that play now from ones that would
      only stand in with a fallback; "cannot" names what no answer can do. The engine, not the storyteller, owns what is
      true: a storyteller narrates and proposes, and only the player's confirmation commits. */
  function manifest(world, registry, opts = {}) {
    const marks = world.marks || {}, pending = marks.pending ? (world.events || []).find((e) => e.id === marks.pending) : null;
    const ts = targets(world).map((t) => ({ t, sl: slot(world, t.path) })).filter((x) => x.sl);
    const types = new Set(ts.map((x) => x.sl.type));
    const numeric = types.has("int") || types.has("number"), checkable = types.has("int") || (world.charFields || []).some((f) => f.type === "int");
    const ints = (fs) => (fs || []).some((f) => f.type === "int" || f.type === "number");
    const verbs = [];
    const v = (form, does) => verbs.push({ form, does });
    if (pending) v("choose N", `Pick choice N of the waiting event "${pending.title}".`);
    else {
      if (some(world.fields) || ts.length) {
        if (numeric) v("<Field> +N / -N / = value", "Moves or sets a value.");
        else v("<Field> = value", "Sets a value.");
        v("set <Field> to <value>", "Sets a value.");
        if (types.has("boolean")) v("toggle <Field>", "Flips a yes or no value.");
        if (numeric) v("gain/lose N <Field>", "Adds to or takes from a number.");
      }
      if (some(world.characters) && ints(world.charFields)) v("<Name> <Stat> +N", "Moves one person's stat.");
      if ((world.relations || []).length) v("<A> and <B> <Relation> +N", "Moves a bond between two.");
      if ((world.entities || []).some((e) => ((kindOf(world, e.kind) || {}).fields || []).length)) v("<Codex entry> <Trait> +N / : value", "Moves or sets a codex entry's trait.");
      if (some(world.places)) v("go to <Place>", "Travels; the road may cost what the world says it costs.");
      if (restful(world)) v("rest", "The party rests where it is for the turn; the world's own rest rules, pursuits and events answer. It can't be combined with travel.");
      if (some(world.promiseKinds)) v("[<Name>] promise <Who> to <what> | that <condition> by turn N | within N turns [as <kind of promise>]",
        "Records a promise to a person, place or codex entry. The world keeps it when its condition holds and counts it broken when its turn ends without it; what follows is the world's own.");
      if (some(world.items)) {
        v("get/use/drop <Item>", "Moves or spends an item.");
        if (some(world.characters)) v("give <Item> to <Name>", "Hands an item to someone.");
      }
      if (some(world.markets)) {
        v("buy [N] <Good> [at <Market>]", "Buys from a market where the party is, at that market's own price, if the party can pay and it has some left.");
        v("sell [N] <Good> [at <Market>]", "Sells to a market where the party is that wants it, for that market's own price.");
        v("trade N <Thing> for <Good> [at <Market>]", "The same deal named by what changes hands; the amount must be the market's price.");
      }
      if (some(world.knowledge) && (some(world.characters) || some(world.entities))) v("<Name> tells <Name> about <something>", /* R30 */
        "Someone who knows something tells it to another person, both where the party is (its own people always are; a codex entry where it stands). \"tell <Name> about <something>\" is the party telling what it knows. Only what the teller knows, to someone who doesn't know it yet.");
      if (tellableAny(world) && (some(world.characters) || some(world.entities))) { /* R33 */
        v("<Name> tells the party about <something>", "Someone where the party is tells the party something they know that can be told (minds: canTell); the party then knows it, as if it had learned it. Only what the teller knows and the party doesn't know yet.");
        v("ask <Name> about <something>", "The party asks someone where it is; they tell the party, if they know it, it can be told and the party doesn't know it yet.");
      }
      if (some(world.places) || some(world.characters) || some(world.entities)) v("<Place or Name> remembers: <what>", "Leaves a memory that later turns can read.");
      v("fact: <new fact>", "Adds a fact to the world.");
      v("in <N> turns: <one change> (it happens then, not now)", "Foretells one change.");
      v("roll NdS[+M] [vs T then … else …]", "Rolls dice, with the world's own seed.");
      if (checkable) v("check <Stat> vs T [with <Name>]", "Tests a whole-number stat.");
    }
    const values = ts.map(({ t, sl }) => { const d = sl.def || {}; return { name: t.names[0], type: sl.type, ...(Number.isFinite(d.min) ? { min: d.min } : {}), ...(Number.isFinite(d.max) ? { max: d.max } : {}), ...(Array.isArray(d.options) ? { options: d.options.slice() } : {}),
      ...(sl.standing ? { follows: "deeds" } : {}) }; });
    const caps = checkRegistry(registry), seen = opts.providers || [];
    const live = (c) => c.status === "available" || seen.includes(c.provider);
    const all = caps ? [...caps.values()] : [];
    const env = all.filter((c) => live(c) && ["particles", "light", "background", "ambience"].includes(c.kind)).map((c) => c.id);
    return {
      format: "prometheus.mythos.manifest", version: 1,
      authority: "The engine owns what is true. You narrate and propose; nothing changes until the player confirms it.",
      verbs, values,
      names: { places: (world.places || []).map((p) => p.name), people: world.characters.map((c) => c.name), items: (world.items || []).map((x) => x.name), codex: (world.entities || []).map((e) => e.name) },
      ...(some(world.knowledge) ? { minds: mindsOf(world).map((x) => ({ who: x.who, knows: x.knows, ...canTell(world, x) })) } : {}), /* R30: names only; R33: what each could tell the party now */
      ...(some(world.motives) ? { motives: motivesOf(world).map((x) => ({ who: x.who, motive: x.motive, state: x.state })) } : {}), /* R31: names only */
      render: { now: all.filter(live).map((c) => c.id), later: all.filter((c) => !live(c)).map((c) => ({ id: c.id, ...(c.fallback ? { standsIn: c.fallback } : {}) })) },
      environment: { fictional: true, cues: env, note: "This world's weather, light and sound are its own. Real-world weather, time and place are never read here and never decide what happens.", ...envManifest(world) },
      limits: { effects: 8, facts: 4, cues: 6, narration: 600 },
      cannot: [
        "Invent a value, stat, place, person, item, codex entry or bond the world doesn't have. The player adds those.",
        "Change anything through narration alone.",
        "Use a cue that isn't in render.now, or an effect that isn't one of the verbs.",
        "Bring in real-world weather, time, place or people.",
        "Write anywhere outside this world, or commit a change: every change is a proposal the player confirms.",
        ...(pending ? ["Do anything but choose while an event is waiting."] : []),
        ...(some(world.standings) ? ["Move a standing (values marked follows: deeds) by saying so: it moves only by the deeds the world names, and by its own rules and events."] : []),
        ...(some(world.knowledge) ? [tellableAny(world) ? "Make the party learn something by saying so: it is learned only through the world's own rules, events, choices and discoveries, or when someone where the party is who knows something that can be told tells the party (\"<Name> tells the party about <something>\", \"ask <Name> about <something>\")." : "Make the party learn something by saying so: it is learned only through the world's own rules, events, choices and discoveries."] : []), /* R33 */
        ...(some(world.knowledge) && (some(world.characters) || some(world.entities)) ? ["Make a person know something by saying so, in narration or with \"<Name> learns …\": a person learns only through the world's own rules, events and choices, or when someone who knows it tells them, both present (\"<Name> tells <Name> about <something>\")."] : []), /* R30 */
        ...(some(world.promiseKinds) ? ["Keep or break a promise by saying so: it is kept only when its condition holds and broken only when its turn ends without it.", "Promise anything to someone the world doesn't have, or anything the world can't check."] : []),
        ...(some(world.laws) ? ["Break or honour a law or custom by saying so: it is broken or honoured only by the deeds its author named, done where it holds (and seen, where it says so); what follows is the author's own."] : []),
        ...(some(world.tracks) ? [ENV_CANNOT] : []),
        ...(some(world.motives) ? ["Give anyone a motive, change one or end one by saying so, in narration or an effect: what a person wants or fears is the author's, and a motive ends only when what it names comes about in the world. A person acts on a motive only as its author wrote, on the world's own draw."] : []), /* R31 */
        ...(some(world.markets) ? ["Set a price, a market's stock or what it deals in, or trade where no market is: prices and stock are the market's own, moved only by trades, its restock and the price shifts its author wrote."] : []),
      ],
    };
  }
  /** What a model needs to know to tell this world's story, and the only grammar it may answer in. */
  function modelBrief(world, registry, opts = {}) {
    const marks = world.marks || {}, here = marks.at ? placeOf(world, marks.at) : null;
    const pending = marks.pending ? world.events.find((e) => e.id === marks.pending) : null;
    const recent = world.log.filter((e) => e.kind === "turn").slice(-(opts.recent || 8)).map((e) => ({ turn: e.turn, action: e.action, story: (e.story || []).map((b) => b.text) }));
    const caps = checkRegistry(registry), man = manifest(world, registry, opts);
    return {
      world: { name: world.name, premise: world.premise, turns: world.turns },
      values: world.fields.map((f) => ({ name: f.label, type: f.type, value: world.values[f.id], min: f.min, max: f.max, options: f.options })),
      characters: world.characters.map((c) => ({ name: c.name, facts: c.facts, stats: c.stats ? Object.fromEntries((world.charFields || []).map((f) => [f.label, c.stats[f.id]])) : undefined })),
      relations: (world.relations || []).map((r) => ({ between: [nameOf(world, r.a), nameOf(world, r.b)], label: r.label, value: r.value })),
      place: here ? { name: here.name, text: here.text, paths: (world.places || []).filter((p) => p.id !== here.id && !reachable(world, work(world), p.id)).map((p) => p.name), ...(journeyCost(world) ? { road: journeyCost(world) } : {}) } : null,
      ...(restful(world) ? { rest: { does: "The party rests for one turn where it is, and the world answers.", ...(restCost(world) ? { brings: restCost(world) } : {}) } } : {}),
      quests: (world.quests || []).filter((q) => questState(world, world, q) !== "waiting").map((q) => ({ title: q.title, state: questState(world, world, q), done: questState(world, world, q) === "done", ...(q.closes && questState(world, world, q) === "open" ? { lostIf: q.closes } : {}) })),
      items: (world.items || []).map((x) => ({ name: x.name, count: x.qty, with: whereIs(world, x), text: x.text })),
      pursuits: (world.agendas || []).map((a) => ({ who: actorName(world, a.who), goal: a.goal, acts: a.when, does: a.then, until: a.until, over: !!(marks.over || []).includes(a.id) })),
      codex: (world.entities || []).map((e) => { const k = kindOf(world, e.kind); return { name: e.name, kind: k.label, text: e.text, at: e.place ? (placeOf(world, e.place) || {}).name : undefined,
        traits: (k.fields || []).length ? Object.fromEntries(k.fields.map((f) => [f.label, e.values[f.id]])) : undefined }; }),
      memories: [...(world.places || []), ...world.characters, ...(world.entities || [])].map((o) => ({ who: o.name, remembers: memoriesOf(world, o.name).slice(-6) })).filter((x) => x.remembers.length),
      foretold: foretold(world).map((o) => ({ in: o.in, change: o.change })),
      ...ripplesBrief(world),
      ...(man.minds ? { minds: man.minds } : {}), /* R30: what each person knows, by name */
      ...(some(world.motives) ? { motives: motivesOf(world).map((x) => ({ who: x.who, motive: x.motive, state: x.state, ...(x.weight > 1 ? { weight: x.weight } : {}),
        ...(x.unless ? { unless: x.unless } : {}), ...(x.does ? { does: x.text || x.does } : {}) })) } : {}), /* R31: what each person wants or fears, by name */
      ...promisesBrief(world),
      ...lawsBrief(world),
      ...(some(world.markets) ? { trade: tradeBrief(world) } : {}),
      ...envBrief(world),
      waiting: pending ? { event: pending.title, text: pending.text, choices: pending.choices.map((c) => c.label) } : null,
      facts: world.facts.slice(-20), recent,
      grammar: man.verbs.map((x) => x.form),
      can: { authority: man.authority, values: man.values, environment: man.environment, limits: man.limits, later: man.render.later },
      cannot: man.cannot,
      cues: caps ? [...caps.values()].filter((c) => c.status === "available" || (opts.providers || []).includes(c.provider)).map((c) => ({ id: c.id, kind: c.kind, does: c.describe, lasts: c.lifetime, params: c.params })) : [],
      answer: { narration: "prose, no effects", effects: ["effect clauses from the grammar"], facts: ["new facts"], cues: [{ cue: "an id from cues", params: {} }] },
    };
  }
  /* R19 in the brief, each part only when the world has it: what the party knows (never what it hasn't learned yet), each
     standing with the deeds that move it, and how long ago the happenings the world watches last took place. */
  function ripplesBrief(world) {
    const out = {}, marks = world.marks || {};
    if (some(world.knowledge)) out.knows = world.knowledge.filter((k) => (marks.known || []).includes(k.id)).map((k) => ({ name: k.name, ...(k.text ? { text: k.text } : {}) }));
    if (some(world.standings)) out.standings = world.standings.map((sd) => ({ name: standingName(world, sd), value: sd.value, ...(has(sd, "min") ? { min: sd.min } : {}), ...(has(sd, "max") ? { max: sd.max } : {}),
      movedBy: (sd.deeds || []).map((d) => ({ deed: d.on, by: d.by })) }));
    const time = marks.time || {}, keys = Object.keys(time).sort((a, b) => time[b] - time[a] || (a < b ? -1 : 1));
    if (keys.length) out.since = keys.map((k) => ({ what: happeningName(world, k), turns: world.turns - time[k] })).filter((x) => x.what);
    return out;
  }
  /* R24 in the brief, only in a world that allows promises: its kinds (and what keeping or breaking one does), the
     promises still open with how long is left, and the last few kept or broken. */
  function promisesBrief(world) {
    if (!some(world.promiseKinds)) return {};
    const all = promisesOf(world), name = (v) => ({ by: v.who, to: v.toName, what: v.words, kind: v.kindName });
    return { promises: {
      kinds: world.promiseKinds.map((k) => ({ name: k.name, ...(k.kept ? { kept: k.kept } : {}), ...(k.broken ? { broken: k.broken } : {}), ...(k.text ? { text: k.text } : {}) })),
      open: all.filter((v) => v.state === "open").map((v) => ({ ...name(v), due: v.due, turnsLeft: v.due - world.turns, keptWhen: v.cond })),
      settled: all.filter((v) => v.state !== "open").slice(-6).map((v) => ({ ...name(v), [v.state]: v.at })),
    } };
  }
  /** fromSuggestion(world, suggestion, registry) -> { ok, action, proposal, cues, dropped } | { ok:false, errors }. */
  function fromSuggestion(world, sug, registry, opts = {}) {
    const errors = [];
    if (!plain(sug)) return { ok: false, errors: ["The storyteller's answer isn't readable."] };
    const narration = typeof sug.narration === "string" ? sug.narration.replace(/[;\n\r]+/g, ", ").replace(/\s+/g, " ").trim().slice(0, 600) : "";
    const effects = Array.isArray(sug.effects) ? sug.effects.filter((x) => typeof x === "string").map((x) => x.replace(/[\n\r]+/g, " ").trim()).filter(Boolean).slice(0, 12) : [];
    const facts = Array.isArray(sug.facts) ? sug.facts.filter((x) => typeof x === "string").map((x) => x.replace(/[;\n\r]+/g, ", ").trim()).filter(Boolean).slice(0, 4) : [];
    if (narration) {
      const clause = narration.replace(/[.!]$/, "").trim(), e = readEffect(world, clause) || readMemory(world, clause);
      const vowed = readPromise(world, clause), learned = readLearn(world, clause);
      if (e || restAct(world, clause) || (vowed && !vowed.error) || tradeClause(world, clause) || lawClaim(world, clause) || readTell(world, clause) || (learned && !learned.error) /* R30 */ || motiveClaim(world, clause) /* R31 */ || /^in\s+\d+\s+turns?\s*[:,]/i.test(clause) || /^(fact\s*[:\-–—]|roll\s|check\s|choose\s)/i.test(clause)) errors.push("The narration would change the world by itself, so it was set aside.");
    }
    if (narration && readEnvEffect(world, narration.replace(/[.!]$/, "").trim())) errors.push("The narration would change the world by itself, so it was set aside."); /* R27 */
    for (const e of effects) {
      if (/;/.test(e)) { errors.push(`"${e}" holds more than one change.`); continue; }
      if (/^(roll|check|choose)\b/i.test(e) || /^fact\s*[:\-–—]/i.test(e) || restAct(world, e)) continue;
      if (lawClaim(world, e)) { errors.push(lawClaimError(lawClaim(world, e))); continue; } /* R26 */
      const said = motiveClaim(world, e); if (said) { errors.push(said); continue; } /* R31 */
      const ev = readEnvEffect(world, e); if (ev) { errors.push(ev.error || envSaid(trackOf(world, ev.track))); continue; } /* R27 */
      /* R24: a storyteller may propose a promise; the engine reads every name, the condition and the consequences */
      const pr = readPromise(world, e);
      if (pr) { if (pr.error) errors.push(pr.error); continue; }
      const tr = readTrade(world, e);
      if (tr) { if (tr.error) errors.push(tr.error); continue; }
      const om = readOmen(world, e);
      if (om) { if (om.error) errors.push(om.error); continue; }
      const mem = readMemory(world, e);
      if (mem) { if (mem.error) errors.push(mem.error); continue; }
      /* R30: no one learns by a storyteller's say-so; a telling is read here and checked by the engine when it is previewed */
      const ln = readLearn(world, e);
      if (ln) { errors.push(ln.error || (ln.who ? mindSaid(ln) : `${ln.name} is learned only through the world itself: a rule, an event, a choice or a discovery.`)); continue; }
      const tl = readTell(world, e);
      if (tl) { if (tl.error) errors.push(tl.error); continue; }
      const r = readEffect(world, e);
      if (!r) errors.push(`"${e}" isn't a change this world can read.`);
      else if (r.error) errors.push(r.error);
    }
    if (errors.length) return { ok: false, errors };
    const action = [narration, ...effects, ...facts.map((f) => "fact: " + f)].filter(Boolean).join("; ");
    if (!action) return { ok: false, errors: ["The storyteller didn't suggest anything."] };
    const proposal = step(world, action, opts.seed);
    const shown = resolveCues((Array.isArray(sug.cues) ? sug.cues : []).slice(0, 8).filter(plain).map((c) => ({ cue: c.cue, params: c.params })), registry, { ...opts, world });
    return { ok: proposal.ok, action, proposal, errors: proposal.errors, cues: shown.cues, dropped: shown.dropped, source: "storyteller" };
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
    const stamp = (r, g, worlds) => JSON.stringify({ ...r.doc, schemaVersion: SCHEMA, seq: g ? g.next.seq : (r.doc.seq || 0) + 1, tag: g ? g.next.tag : newId("save"), worlds });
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

  return { SCHEMA, KEY, ACTIVE_KEY, TYPES, LIMITS, sourceError, validateWorld, createWorld, makeField, parseValue, step, proposeEdit, commit, undo, undoTarget, define,
    replay, digest, sha256, canonical, createStore, importWorld, exportWorld, placeField, verifyHistory, idbLedger, CLAIM_TTL, SETTLE,
    stateAt, branch, timeline, present, resolveCues, suggestActions, modelBrief, fromSuggestion, readCond, readTrigger, readCheck, BEATS, whereIs, itemByName, readMemory, memoriesOf, readOmen, foretold, recap, questState, manifest, isJourney, journeyCost, isRest, restCost, SANDBOX,
    readDeed, readHappening, deedLines, readDeedLines, readPromise, promisesOf, readVow,
    readTrade, tradeHere, goodsLines, readGoodsLines, priceLines, readPriceLines,
    readLawDeed, lawsHere, lawLines,
    readEnvEffect, environmentOf, envCueErrors, stateLines, readStateLines,
    readTell, readLearn, mindsOf, canTell,
    motivesOf, motiveClaim, MOTIVE };
});
