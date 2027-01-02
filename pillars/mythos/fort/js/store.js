/* Joseph's building, and nothing else. Every change is written the moment it is made.
     1. localStorage   prometheus.mythos.fort.v1      the working save (also inside the Hub's "Back up everything")
     2. IndexedDB      prometheus-mythos-fort / saves  a second copy of the same save, plus one kept per day
   A save holds only what differs from the shared world (world.json): blocks added or changed, and ids removed. When the shared
   world has caught up with a change, that change is dropped here, so nothing is ever counted twice.
   Nothing in this file uses the network: changes reach the shared world only as a change file Joseph sends, and his other devices
   only through cloud.js, if he turns that on. */
import { share, TYPES, plotOf, tilesOf, gives, goodFoot, footCode, footFrom } from "./pieces.js"; import { topOf } from "./wonder.js";
export const KEY = "prometheus.mythos.fort.v1", FORMAT = "mythos-fort-change", LIMIT = 200000;
const same = (a, b) => a && b && a.type === b.type && a.x === b.x && a.y === b.y && (a.rotation || 0) === (b.rotation || 0) && (a.level || 1) === (b.level || 1) && footCode(a.foot) === footCode(b.foot);
const sec = (iso) => Math.round(Date.parse(iso) / 1000), iso = (s) => new Date(s * 1000).toISOString();

export function encode(s) { const T = [], up = [...s.up.values()].map((b) => { let t = T.indexOf(b.type); if (t < 0) t = T.push(b.type) - 1; return [b.id, t, b.x, b.y, b.rotation || 0, b.level || 1, sec(b.placed_at), ...(b.foot ? [footCode(b.foot)] : [])]; }); return JSON.stringify({ v: 1, rev: s.rev, dev: s.dev, seq: s.seq, at: s.at || null, sent: s.sent || null, types: T, up, del: [...s.del] }); }
export function decode(text) { const o = JSON.parse(text); if (!o || o.v !== 1 || !Array.isArray(o.up) || !Array.isArray(o.types)) throw new Error("not a fort save"); const up = new Map(); for (const r of o.up) { const type = o.types[r[1]]; if (!Object.hasOwn(TYPES, type)) continue; up.set(r[0], { id: r[0], owner: "joseph", type, x: r[2], y: r[3], rotation: r[4], level: r[5], placed_by: "joseph", placed_at: iso(r[6]), ...(r[7] ? { foot: footFrom(r[7]) } : {}) }); } return { rev: +o.rev || 0, dev: String(o.dev || ""), seq: +o.seq || 0, at: o.at || null, sent: o.sent || null, up, del: new Set(o.del || []) }; }
const blank = () => ({ rev: 0, dev: Math.random().toString(36).slice(2, 6), seq: 0, at: null, sent: null, up: new Map(), del: new Set() });

export class Mine {
  /* storage: a localStorage; vault: {get, put} for the second copy (may be null); plot: Joseph's plot; now(): ISO time */
  constructor({ storage, vault = null, plot, now = () => new Date().toISOString() }) { Object.assign(this, { storage, vault, plot, now }); this.shared = new Map(); this.s = blank(); this.undoStack = []; this.redoStack = []; this.problem = ""; this.note = ""; this.listeners = []; this.replica = 0; this.second = vault ? null : false; }
  static async open(o) { const m = new Mine(o); let a = null, b = null, raw = null; try { raw = o.storage.getItem(KEY); if (raw) a = decode(raw); } catch (e) { m.note = "The save on this phone could not be read."; try { o.storage.setItem(KEY + ".unreadable", raw); } catch (_) { /* kept in the second copy only */ } } if (o.vault) { try { const t = await o.vault.get("joseph"); if (t) { b = decode(t); m.second = !a || b.rev === a.rev && t === raw; } } catch (err) { m.second = false; m.secondError = err.message; } } if (b && (!a || b.rev > a.rev)) { m.s = b; m.note = a ? "Your newest changes came back from the second copy on this phone." : "Your fort was restored from the second copy on this phone."; m.write(true); } else if (a) m.s = a; return m; }
  onChange(f) { this.listeners.push(f); } tell() { for (const f of this.listeners) f(this); }
  /* the shared world's version of Joseph's town; returns what he should see */
  merge(sharedBlocks) { this.shared = new Map(sharedBlocks.map((b) => [b.id, b])); let caught = 0; for (const [id, b] of this.s.up) if (same(b, this.shared.get(id))) { this.s.up.delete(id); caught++; } for (const id of [...this.s.del]) if (!this.shared.has(id)) { this.s.del.delete(id); caught++; } /* one tile, two builders: what he did on this phone stands, and the change file says so */ const taken = new Map(); for (const b of this.s.up.values()) for (const [x, y] of tilesOf(b)) if (b.foot || !taken.has(x + "," + y)) taken.set(x + "," + y, b); for (const b of this.shared.values()) { if (this.s.up.has(b.id) || this.s.del.has(b.id)) continue; for (const [x, y] of tilesOf(b)) { const o = taken.get(x + "," + y); if (o && o.id !== b.id && !share(o.type, b.type) && !(o.foot && !b.foot && gives(b.type)) && !(b.foot && !o.foot && gives(o.type))) { this.s.del.add(b.id); break; } } } this.caught = caught; if (caught) { if (!this.pending().n) this.s.sent = null; this.write(); } return this.blocks(); }
  blocks() { const o = []; for (const [id, b] of this.shared) if (!this.s.del.has(id) && !this.s.up.has(id)) o.push(b); for (const b of this.s.up.values()) o.push(b); return o; }
  at(x, y) { return this.blocks().filter((b) => b.x === x && b.y === y).sort((a, b) => (a.level || 1) - (b.level || 1)); }
  pending() { let add = 0, change = 0; for (const id of this.s.up.keys()) this.shared.has(id) ? change++ : add++; return { add, change, remove: this.s.del.size, n: add + change + this.s.del.size }; }
  newId() { this.s.seq++; return `b-jos-${this.s.dev}-${this.s.seq.toString(36)}`; }
  get(id) { return this.s.up.get(id) || (this.s.del.has(id) ? null : this.shared.get(id)) || null; }
  /* one step: {up: [blocks], del: [ids]}. Written at once; group: join the previous step (a painted line is one undo) */
  commit(step, { group = false, silent = false } = {}) {
    const back = { up: [], del: [] }; this.adopt(); for (const b of step.up || []) { if (!Object.hasOwn(TYPES, b.type)) throw new Error("unknown piece " + b.type); if (!goodFoot(b)) throw new Error("a building of the wrong size"); if (tilesOf(b).some(([x, y]) => plotOf([this.plot], x, y) !== this.plot)) throw new Error("outside your land"); const was = this.get(b.id); was ? back.up.push({ ...was }) : back.del.push(b.id); } for (const id of step.del || []) { const was = this.get(id); if (was) back.up.push({ ...was }); }
    this.apply(step); if (!silent) { const top = this.undoStack[this.undoStack.length - 1]; if (group && top) { const seen = new Set([...top.up.map((b) => b.id), ...top.del]); top.up.push(...back.up.filter((b) => !seen.has(b.id))); top.del.push(...back.del.filter((id) => !seen.has(id))); } else { this.undoStack.push(back); if (this.undoStack.length > 120) this.undoStack.shift(); } this.redoStack = []; }
    this.write(); this.tell(); return back;
  }
  apply({ up = [], del = [] }) { for (const id of del) { this.s.up.delete(id); if (this.shared.has(id)) this.s.del.add(id); } for (const b of up) { this.s.del.delete(b.id); same(b, this.shared.get(b.id)) ? this.s.up.delete(b.id) : this.s.up.set(b.id, b); } }
  undo() { const st = this.undoStack.pop(); if (!st) return null; const back = this.commit(st, { silent: true }); this.redoStack.push(back); return st; }
  redo() { const st = this.redoStack.pop(); if (!st) return null; const back = this.commit(st, { silent: true }); this.undoStack.push(back); return st; }
  /* another tab may have saved since: take its save first, then add this change to it. Neither side is lost */
  adopt() { try { const t = this.storage.getItem(KEY); if (!t) return false; const o = decode(t); if (o.rev > this.s.rev) { const seq = Math.max(o.seq, this.s.seq); this.s = o; this.s.seq = seq; return true; } } catch (_) { /* unreadable: ours is the good one */ } return false; }
  async pruneVault(keepDays = 7) {
    if (!this.vault || !this.vault.keys || !this.vault.drop) return;
    try {
      const keys = (await this.vault.keys()).filter((k) => typeof k === "string" && k.startsWith("day-")).sort();
      const drop = keepDays <= 0 ? keys : keys.slice(0, Math.max(0, keys.length - keepDays));
      for (const k of drop) await this.vault.drop(k);
    } catch (_) { /* best effort */ }
  }
  write(quiet) {
    this.s.rev++; this.s.at = this.now(); const t = encode(this.s); this.problem = "";
    try { this.storage.setItem(KEY, t); if (this.storage.getItem(KEY) !== t) throw new Error("the browser did not keep it"); this.bytes = t.length; } catch (e) { this.problem = "This phone refused the main save (" + (e && e.name === "QuotaExceededError" ? "storage is full" : e.message) + ")."; }
    if (this.vault) {
      const day = this.s.at.slice(0, 10);
      // Only the newest queued revision may follow the write already in flight.
      const token = ++this.replica;
      this.second = null;
      this.vaultDone = Promise.resolve(this.vaultDone).then(async () => {
        if (token !== this.replica) return;
        try {
          try { await this.vault.put("joseph", t); }
          catch (err) {
            if (token !== this.replica) return;
            if (err?.name !== "QuotaExceededError" || this.problem) throw err;
            await this.pruneVault(0);
            if (token !== this.replica) return;
            await this.vault.put("joseph", t);
          }
          if (await this.vault.get("joseph") !== t) throw new Error("verification failed");
        } catch (err) {
          if (token !== this.replica) return;
          this.second = false;
          this.secondError = err?.name === "QuotaExceededError" ? "storage is full" : err?.message || "unavailable";
          if (this.problem) this.problem += " The second copy failed too. Save a backup file now.";
          if (!quiet) this.tell();
          return;
        }
        if (token !== this.replica) return;
        this.second = true; this.secondError = "";
        try { await this.vault.put("day-" + day, t); await this.pruneVault(7); } catch (_) { /* daily snapshot is best-effort */ }
      });
    }
    return !this.problem;
  }

  /* ---------- to the shared world ---------- */
  changeFile(world = {}) { const c = { format: FORMAT, version: 1, owner: "joseph", made_at: this.now(), from: this.s.dev, rev: this.s.rev, world: world.hash || null, set: [...this.s.up.values()].map((b) => ({ ...b })), remove: [...this.s.del] }; return c; }
  markSent(how) { this.s.sent = { rev: this.s.rev + 1, at: this.now(), how, n: this.pending().n }; this.write(); this.tell(); }
  sentState() { const p = this.pending(); if (!p.n) return "none"; if (!this.s.sent) return "waiting"; return this.s.sent.rev >= this.s.rev ? "sent" : "more"; }
  /* blocks from a file: a full world export, an old phase-1 export, a backup or a change file. Only Joseph's, only legal ones; returns counts */
  importFile(o) { const list = Array.isArray(o.blocks) ? o.blocks : Array.isArray(o.set) ? o.set : null; if (!list) throw new Error("There are no blocks in that file."); const used = new Map(), flights = new Map(), up = [], dels = new Set(Array.isArray(o.remove) ? o.remove.filter((id) => this.get(id)) : []); let skipped = 0, foreign = 0; const lay = (b) => { for (const [x, y] of tilesOf(b)) { const k = x + "," + y, o = used.get(k); if (!o || !(o.foot && !b.foot)) used.set(k, b); } }; for (const b of this.blocks()) if (!dels.has(b.id)) { lay(b); if (b.type === "stairs") flights.set(b.x + "," + b.y, b.id); } for (const b of list.slice(0, LIMIT)) { if (!b || b.owner !== "joseph") { foreign++; continue; } const l = b.level === undefined ? 1 : b.level, k = b.x + "," + b.y, o2 = used.get(k), foot = Array.isArray(b.foot) ? b.foot.slice(0, 6) : null; if (!Object.hasOwn(TYPES, b.type) || !Number.isInteger(b.x) || !Number.isInteger(b.y) || plotOf([this.plot], b.x, b.y) !== this.plot || !(l >= 1 && l <= topOf(b.type)) || !goodFoot({ type: b.type, foot }) || foot && tilesOf({ ...b, foot }).some(([x, y]) => { const o = used.get(x + "," + y); return plotOf([this.plot], x, y) !== this.plot || o && o.id !== b.id && (o.foot || !gives(o.type)); })) { skipped++; continue; } if (o2 && o2.id !== b.id && !foot && !share(o2.type, b.type) && !(o2.foot && gives(b.type)) || b.type === "stairs" && flights.has(k) && flights.get(k) !== b.id) { skipped++; continue; } if (b.type === "stairs") flights.set(k, b.id); if (b.id && same(this.get(b.id), b)) continue; const q = { id: typeof b.id === "string" && b.id.length < 80 ? b.id : this.newId(), owner: "joseph", type: b.type, x: b.x, y: b.y, rotation: (b.rotation | 0) & 3, level: l, placed_by: "joseph", placed_at: Number.isFinite(Date.parse(b.placed_at)) ? new Date(b.placed_at).toISOString() : this.now(), ...(foot ? { foot } : {}) }; up.push(q); lay(q); } if (up.length || dels.size) this.commit({ up, del: [...dels] }); return { added: up.length, removed: dels.size, skipped, foreign }; }
}
/* the second copy */
export function openVault(name = "prometheus-mythos-fort") {
  let factory, db;
  try { factory = globalThis.indexedDB; } catch (_) { return null; }
  if (!factory) return null;
  const connect = () => db ||= new Promise((ok, no) => {
    let expired = false;
    const fail = e => { expired = true; clearTimeout(timer); no(e); };
    const timer = setTimeout(() => fail(new Error("storage timed out")), 5000);
    try {
      // Open the current version. Legacy clients can have an existing newer database.
      const r = factory.open(name);
      r.onupgradeneeded = () => r.result.createObjectStore("saves");
      r.onsuccess = () => {
        clearTimeout(timer);
        const d = r.result;
        if (expired) return d.close();
        d.onversionchange = () => { d.close(); db = null; };
        d.onclose = () => { db = null; };
        ok(d);
      };
      r.onerror = () => fail(r.error);
      r.onblocked = () => fail(new Error("another window is holding storage open"));
    } catch (e) { fail(e); }
  }).catch(err => { db = null; throw err; });
  const run = (mode, f) => connect().then(d => new Promise((ok, no) => {
    const t = d.transaction("saves", mode), q = f(t.objectStore("saves"));
    const timer = setTimeout(() => { try { t.abort(); } catch (_) {} no(new Error("save timed out")); }, 7000);
    t.oncomplete = () => { clearTimeout(timer); ok(q.result); };
    t.onerror = t.onabort = () => { clearTimeout(timer); no(t.error || q.error || new Error("save failed")); };
  }));
  return { get:k=>run("readonly",s=>s.get(k)), put:(k,v)=>run("readwrite",s=>s.put(v,k)),
    keys:()=>run("readonly",s=>s.getAllKeys()), drop:k=>run("readwrite",s=>s.delete(k)) };
}

// One writer owns both the map and simulation until its page goes away.
// On browsers without Web Locks the existing storage-event reconciliation still runs.
export async function claimTown(locks, page, { attempts = 4, retryMs = 250, timeoutMs = 1000 } = {}) {
  if (!locks?.request) return true;
  // Reload can briefly overlap the old page releasing its lock. Retry briefly
  // (~1s) instead of hanging boot; release on both beforeunload and pagehide.
  for (let attempt = 0; attempt < attempts; attempt++) {
    const got = await Promise.race([new Promise((resolve) => {
      locks.request("prometheus.mythos.fort.writer", { ifAvailable: true }, lock => {
        if (!lock) { resolve(false); return; }
        return new Promise(release => {
          let done = false;
          const free = () => { if (!done) { done = true; release(); } };
          page.addEventListener("beforeunload", free, { once: true });
          page.addEventListener("pagehide", free, { once: true });
          page.addEventListener("pageshow", e => { if (e.persisted) page.location.reload(); });
          resolve(true);
        });
      }).catch(() => resolve(false));
    }), new Promise(r => setTimeout(() => r(false), timeoutMs))]);
    if (got) return true;
    if (attempt + 1 < attempts) await new Promise(r => setTimeout(r, retryMs));
  }
  return false;
}

/* ---------- a change small enough to travel inside a link ---------- */
const b64 = (u) => { let s = ""; for (const c of u) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const unb64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const pipe = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
export async function shrink(change) { const T = [], rows = change.set.map((b) => { let t = T.indexOf(b.type); if (t < 0) t = T.push(b.type) - 1; return [b.id, t, b.x, b.y, b.rotation || 0, b.level || 1, sec(b.placed_at), ...(b.foot ? [footCode(b.foot)] : [])]; }); const { set, ...rest } = change; void set; return "fort1." + b64(await pipe(new TextEncoder().encode(JSON.stringify({ ...rest, types: T, rows })), new CompressionStream("deflate-raw"))); }
export async function grow(text) { const m = /fort1\.([A-Za-z0-9_-]+)/.exec(text); if (!m) throw new Error("no fort change in that text"); const o = JSON.parse(new TextDecoder().decode(await pipe(unb64(m[1]), new DecompressionStream("deflate-raw")))); const { types, rows, ...rest } = o; return { ...rest, set: rows.map((r) => ({ id: r[0], owner: rest.owner, type: types[r[1]], x: r[2], y: r[3], rotation: r[4], level: r[5], placed_by: rest.owner, placed_at: iso(r[6]), ...(r[7] ? { foot: footFrom(r[7]) } : {}) })) }; }
