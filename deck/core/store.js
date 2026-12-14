/* The deck's one store. Every capability keeps one slice of state here; slices live in this browser's localStorage under
   prom.deck.<slice> and nowhere else. Nothing is ever sent to a server.
   Every slice exports and imports as a real, versioned JSON file (one capability, or the whole deck), and a seed file
   (the owner's private presets, kept in his Drive) loads through the same door.

   store.define(slice, { schema, init(), migrate?(data, from) })   register a slice
   store.get(slice)            the live object (read it; change it only inside update)
   store.update(slice, fn)     mutate, save, notify
   store.on(fn)                fn(slice) after every change (this tab or another)
   store.exportSlice / exportDeck / importFile / undoImport / wipe */

const NS = "prom.deck.";
const APP = "prometheus-deck";
const FORMAT = 1;
const defs = new Map(), cache = new Map(), subs = new Set(), mem = new Map(), baseline = new Map();
let undo = null;

const ls = (() => { try { const k = NS + "__t"; localStorage.setItem(k, "1"); localStorage.removeItem(k); return localStorage; } catch (e) { return null; } })();
const rawGet = (k) => (ls ? ls.getItem(k) : mem.has(k) ? mem.get(k) : null);
const rawSet = (k, v) => { if (ls) { try { ls.setItem(k, v); return true; } catch (e) { return false; } } mem.set(k, v); return true; };
const rawDel = (k) => { if (ls) ls.removeItem(k); else mem.delete(k); };
const emit = (slice) => { for (const f of subs) { try { f(slice); } catch (e) { console.error(e); } } };

/* Duet, DUET-RT-01 (12 Dec 2026): a stored slice this deck cannot read (saved by a newer deck, or cut short) is kept as it was. The view
   gets an empty copy to show, but no save may write over the stored one until a file is imported over it or the device is wiped. */
const kept = new Set();
const KEPT = "Part of this deck was saved by a newer version or is damaged, so it was kept as it was and nothing was saved over it. Reload to get the newer deck, or restore a backup.";
/* Claude Duet, 13 Dec 2026 (ChatGPT's independent review): a read that throws is not proof that nothing is stored. Such a slice is kept
   like a damaged one, so a later write that happens to work never puts fresh empty data over the real record. Once a read works again,
   saving resumes only if storage confirms there is no record; if there is one, the person is asked to reload so it loads. An empty
   string is damage, not absence. */
const unread = new Set();
const UNREAD = "This browser would not let the deck read part of its saved data, so your changes there are not saved and nothing was saved over it. Reload the page to try again.";
const RELOAD = "This browser can read the saved data again. Reload the page to load it; changes made since the failed read are not saved.";
function readRaw(k) { try { return { ok: true, raw: rawGet(k) }; } catch (e) { return { ok: false, raw: null }; } }
function load(slice) {
  const def = defs.get(slice); if (!def) throw new Error("unknown slice " + slice);
  let data = null;
  const r = readRaw(NS + slice), raw = r.raw;
  if (r.ok) baseline.set(slice, raw); else baseline.delete(slice);
  if (!r.ok) { kept.add(slice); unread.add(slice); store.lastError = UNREAD; data = def.init(); cache.set(slice, data); return data; }
  try { if (raw != null && raw !== "") { const o = JSON.parse(raw); data = o.schema === def.schema ? o.data : def.migrate ? def.migrate(o.data, o.schema) : null; } } catch (e) { data = null; }
  if (data == null) { if (raw != null) { kept.add(slice); store.lastError = KEPT; } data = def.init(); }
  cache.set(slice, data); return data;
}
function save(slice) {
  const def = defs.get(slice);
  if (unread.has(slice)) {
    const r = readRaw(NS + slice);
    if (!r.ok) { store.lastError = UNREAD; return false; }
    if (r.raw != null) { store.lastError = RELOAD; return false; }
    unread.delete(slice); kept.delete(slice); baseline.set(slice, null);   // storage now confirms there is no record
  }
  if (kept.has(slice)) { store.lastError = KEPT; return false; }
  // A tab may be stale even if its original load succeeded. Read again before every ordinary write.
  const current = readRaw(NS + slice);
  if (!current.ok) { kept.add(slice); unread.add(slice); store.lastError = UNREAD; return false; }
  if (!baseline.has(slice) || current.raw !== baseline.get(slice)) {
    kept.add(slice); store.lastError = RELOAD; return false;
  }
  const next = JSON.stringify({ schema: def.schema, saved: new Date().toISOString(), data: cache.get(slice) });
  const ok = rawSet(NS + slice, next);
  if (!ok) store.lastError = "This browser would not save (storage full or blocked). Export a backup now.";
  else baseline.set(slice, next);
  return ok;
}

export const store = {
  lastError: null,
  define(slice, def) { defs.set(slice, { schema: 1, ...def }); cache.delete(slice); baseline.delete(slice); kept.delete(slice); unread.delete(slice); },
  slices: () => [...defs.keys()],
  get(slice) { return cache.has(slice) ? cache.get(slice) : load(slice); },
  update(slice, fn) { const d = store.get(slice); fn(d); save(slice); emit(slice); return d; },
  replace(slice, data) { store.get(slice); cache.set(slice, data); const ok = save(slice); emit(slice); return ok; },
  on(fn) { subs.add(fn); return () => subs.delete(fn); },
  uid: (p = "") => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
  /** True when no slice has ever been saved on this device (first run). */
  pristine() { return !defs.size || [...defs.keys()].every((s) => { const r = readRaw(NS + s); return r.ok && r.raw == null; }); },

  exportSlice(slice) { const def = defs.get(slice); return { app: APP, format: FORMAT, kind: "capability", capability: slice, schema: def.schema, exported: new Date().toISOString(), data: store.get(slice) }; },
  exportDeck() {
    const slices = {}; for (const [s, def] of defs) slices[s] = { schema: def.schema, data: store.get(s) };
    return { app: APP, format: FORMAT, kind: "deck", exported: new Date().toISOString(), slices };
  },
  /** What a file would do, without doing it: { ok, kind, label, slices: [{slice, known}], error } */
  inspect(obj) {
    if (!obj || obj.app !== APP) return { ok: false, error: "This is not a Prometheus deck file." };
    if (obj.format > FORMAT) return { ok: false, error: "This file comes from a newer deck. Update the deck first." };
    if (obj.kind === "capability") return defs.has(obj.capability) ? { ok: true, kind: obj.kind, label: obj.capability, slices: [{ slice: obj.capability, known: true }] } : { ok: false, error: `This deck has no "${obj.capability}" capability yet.` };
    if ((obj.kind === "deck" || obj.kind === "seed") && obj.slices) return { ok: true, kind: obj.kind, label: obj.label || "", slices: Object.keys(obj.slices).map((s) => ({ slice: s, known: defs.has(s) })) };
    return { ok: false, error: "This file has no deck data in it." };
  },
  /** Load a capability, deck or seed file. Slices in the file replace the same slices here; the previous state is kept for one undo. */
  importFile(obj) {
    const info = store.inspect(obj); if (!info.ok) throw new Error(info.error);
    const incoming = obj.kind === "capability" ? { [obj.capability]: { schema: obj.schema, data: obj.data } } : obj.slices;
    // A slice counts as loaded only once it is saved, and the undo is replaced only when something loaded (ChatGPT, HUB-GPT-03,
    // 11 Dec 2026: a refused write was reported as "Loaded", and a file that changed nothing wiped the undo of the last real import).
    const before = {}; const done = [];
    for (const [slice, part] of Object.entries(incoming)) {
      const def = defs.get(slice); if (!def || !part || part.data == null) continue;
      const data = part.schema === def.schema ? part.data : def.migrate ? def.migrate(part.data, part.schema) : null;
      if (data == null) continue;
      const r = readRaw(NS + slice); if (!r.ok) { store.lastError = UNREAD; continue; }   // the earlier record must be readable to keep its undo
      const raw = r.raw, had = cache.has(slice), prev = cache.get(slice), wasKept = kept.delete(slice), wasUnread = unread.delete(slice), hadBaseline = baseline.has(slice), prevBaseline = baseline.get(slice);   // a file loaded on purpose may replace a kept slice
      baseline.set(slice, raw); // Explicit import may replace a readable prior record, with undo.
      cache.set(slice, JSON.parse(JSON.stringify(data)));
      if (!save(slice)) { if (had) cache.set(slice, prev); else cache.delete(slice); if (hadBaseline) baseline.set(slice, prevBaseline); else baseline.delete(slice); if (wasKept) kept.add(slice); if (wasUnread) unread.add(slice); continue; }
      before[slice] = raw; done.push(slice);
    }
    if (done.length) undo = { before, at: Date.now() };
    for (const s of done) emit(s);
    return done;
  },
  canUndo: () => !!undo,
  undoImport() {
    // Duet, DUET-RT-02 (12 Dec 2026): Undo says it worked only when every slice is back; a refused write keeps the undo for another try.
    if (!undo) return false;
    const back = [], failed = [];
    for (const [slice, raw] of Object.entries(undo.before)) {
      let ok = true; if (raw == null) { try { rawDel(NS + slice); } catch (e) { ok = false; } } else ok = rawSet(NS + slice, raw);
      if (ok) { cache.delete(slice); baseline.delete(slice); kept.delete(slice); unread.delete(slice); back.push(slice); } else failed.push(slice);
    }
    for (const s of back) delete undo.before[s];
    if (failed.length) { store.lastError = "This browser would not put the earlier data back (storage full or blocked). Free some space and press Undo again."; for (const x of back) emit(x); return false; }
    undo = null; for (const x of back) emit(x); return true;
  },
  /** Forget everything on this device (after the caller has confirmed). */
  wipe() { for (const s of defs.keys()) { rawDel(NS + s); cache.delete(s); } undo = null; kept.clear(); unread.clear(); baseline.clear(); for (const s of defs.keys()) emit(s); },
};

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => { if (e.key && e.key.startsWith(NS)) { const s = e.key.slice(NS.length); if (defs.has(s)) { cache.delete(s); baseline.delete(s); kept.delete(s); unread.delete(s); emit(s); } } });
}
