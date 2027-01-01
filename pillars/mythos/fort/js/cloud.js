/* The same fort on every device, by itself (Joseph, 23 Dec: "You can use a private GitHub for the fort").
   The save is one file in his private repository. The key that opens it is one he makes on GitHub for that repository alone and pastes once on
   each device. It is kept in that browser under a name of its own, which no backup, link or export reads; it is never in this page or the
   project. Without a key nothing here runs and the Fort works as before.
   Two devices: every save names the version it was built on, and GitHub refuses it if someone saved in between, so nothing is written over
   unseen. If only the other device changed, its fort is taken. If both did, he is asked, and the one he leaves is set aside. */
import { KEY } from "./store.js"; import { SAVE } from "./realm.js"; import { pack, unpack, take, here, sum } from "./carry.js";
export const REPO = "jpavia10/fort-saves", FILE = "fort.txt", SECRET = "fort-sync-key", MEMO = "fort-sync-memo";
export const NEWKEY = "https://github.com/settings/personal-access-tokens/new?name=Fort+saves&description=" + encodeURIComponent("Lets the Fort save to fort-saves, and nothing else.") + "&target_name=jpavia10&expires_in=365&contents=write";
const API = "https://api.github.com/repos/" + REPO, slow = (ms, p) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error("GitHub didn't answer")), ms); })]).finally(() => clearTimeout(t)); };
export class SyncError extends Error { constructor(why, say) { super(say); this.why = why; } }
/* what matters in a fort, whatever device or moment it was saved on: the pieces, and what he has done with his soldiers and trade */
export const mark = (o) => { const f = o && o.fort, r = o && o.realm; const t = JSON.stringify([f ? f.up.map((u) => [u[0], f.types[u[1]], ...u.slice(2, 6), u[7] || 0].join()).sort() : [], f ? [...f.del].sort() : [], r && r.deeds || 0, ...(r?.campaign?.chronicle?.length?[r.campaign.chronicle.length,r.campaign.chronicle.at(-1)]:[])]); let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (a * 33 ^ c) | 0; b = (b * 31 ^ c) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const empty = (o) => { const s = sum(o); return !s.pieces && !s.men && !(o && o.fort && o.fort.del.length); };
export class Cloud {
  constructor({ storage, vault = null, fetch: f = (...a) => globalThis.fetch(...a), device = "device", now = () => new Date().toISOString() }) { Object.assign(this, { storage, vault, f, device, now }); this.state = this.key ? "idle" : "off"; this.listeners = []; this.busy = null; }
  get key() { try { return this.storage.getItem(SECRET) || ""; } catch (_) { return ""; } } get on() { return !!this.key; }
  get memo() { try { return JSON.parse(this.storage.getItem(MEMO)) || {}; } catch (_) { return {}; } } set memo(o) { this.storage.setItem(MEMO, JSON.stringify(o)); }
  onChange(g) { this.listeners.push(g); } set(state, say = "") { this.state = state; this.say = say; for (const g of this.listeners) g(this); }
  async call(path, o = {}, key = this.key) {
    let r; try { r = await slow(o.ms || 12000, this.f(API + path, { method: o.method || "GET", cache: "no-store", keepalive: !!o.last, headers: { Authorization: "Bearer " + key, Accept: o.raw ? "application/vnd.github.raw+json" : "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(o.body ? { "Content-Type": "application/json" } : {}) }, ...(o.body ? { body: JSON.stringify(o.body) } : {}) })); } catch (e) { throw new SyncError("offline", "Can't reach GitHub right now."); }
    if (r.status === 401) throw new SyncError("key", "GitHub doesn't know that key. It may have expired or been deleted."); if (r.status === 403 || r.status === 429) throw new SyncError(/rate limit/i.test(await r.clone().text().catch(() => "")) ? "wait" : "write", "That key can read your saves but not write them. It needs Contents set to Read and write."); return r;
  }
  /* try a pasted key; only one made for this repository alone is taken */
  async connect(text) {
    if(this.storage.syncEnabled===false)throw new SyncError("slot","Sync is only available for your home campaign.");
    const key = String(text || "").trim(); if (/^gh[pousr]_/.test(key)) throw new SyncError("wide", "That kind of key opens everything on your GitHub. Make one with the button above: it opens only your fort saves."); if (!/^github_pat_[A-Za-z0-9_]{20,}$/.test(key)) throw new SyncError("shape", "That doesn't look like the whole key. It starts with github_pat_.");
    const r = await this.call("", {}, key); if (r.status === 404) throw new SyncError("repo", "That key can't open fort-saves. When you make it, choose Only select repositories, then fort-saves."); if (!r.ok) throw new SyncError("odd", `GitHub answered ${r.status}. Try again in a minute.`); const o = await r.json(); if (o.private !== true) throw new SyncError("public", "fort-saves isn't private, so nothing was sent. Make it private on GitHub first.");
    this.storage.setItem(SECRET, key); this.storage.removeItem(MEMO); this.set("idle"); return true;
  }
  forget() { this.storage.removeItem(SECRET); this.storage.removeItem(MEMO); this.set("off"); }
  /* the save up there: null if there is none yet */
  async look(ms) { const r = await this.call("/contents/" + FILE, { ms }); if (r.status === 404) return null; if (!r.ok) throw new SyncError("odd", `GitHub answered ${r.status}.`); const o = await r.json(); let text = o.content ? atob(o.content.replace(/\s/g, "")) : ""; if (!text && o.size) { const q = await this.call("/contents/" + FILE, { ms, raw: true }); if (!q.ok) throw new SyncError("odd", `GitHub answered ${q.status}.`); text = await q.text(); } let fort; try { fort = await unpack(text); } catch (_) { fort = null; } if (!fort) throw new SyncError("bad", "The save on GitHub can't be read, so nothing here was changed."); return { sha: o.sha, fort }; }
  /* who has changed since the two were last the same: same, mine, theirs, both */
  async compare(ms) { const up = await this.look(ms), m = this.memo, mine = here(this.storage), k = mark(mine); if (!up) return { who: empty(mine) ? "same" : "mine", up }; const theirs = m.sha !== up.sha, k2 = mark(up.fort), changed = m.mark === undefined ? !empty(mine) : m.mark !== k; if (k === k2) { if (theirs && Date.parse(up.fort.at || 0) > (mine.realm && mine.realm.at || 0)) return { who: "theirs", up }; if (theirs) this.memo = { sha: up.sha, mark: k, at: this.now() }; return { who: "same", up }; } if (!theirs) return { who: changed ? "mine" : "same", up }; if (!changed) return { who: "theirs", up }; if (empty(up.fort)) return { who: "mine", up }; return { who: "both", up }; }
  /* bring the other device's fort in. keep: set this one aside first */
  async pull(up, keep = false) { await take(up.fort, this.storage, this.vault, keep); this.memo = { sha: up.sha, mark: mark(here(this.storage)), at: this.now(), by: up.fort.by || "" }; this.set("ok"); }
  /* send this one up, on top of the version it was built on */
  async push({ over = null, last = false } = {}) {
    const mine = here(this.storage), k = mark(mine), s = sum(mine), text = await pack(this.storage, { by: this.device }), sha = over || this.memo.sha, body = { message: `Fort: ${s.pieces} pieces, ${s.men} soldiers (${this.device})`, content: btoa(text), ...(sha ? { sha } : {}) }; if (last && body.content.length > 60000) last = false;
    const r = await this.call("/contents/" + FILE, { method: "PUT", body, last }); if (r.status === 409 || r.status === 422) throw new SyncError("newer", "Your other device saved in between."); if (r.status === 404) throw new SyncError("write", "That key can't write to fort-saves. It needs Contents set to Read and write."); if (!r.ok) throw new SyncError("odd", `GitHub answered ${r.status}.`); const o = await r.json(); this.memo = { sha: o.content.sha, mark: k, at: this.now(), by: this.device }; this.set("ok"); return true;
  }
  get dirty() { return this.memo.mark !== mark(here(this.storage)); }
  /* one round. ask(up): both changed. swap(): the other device's fort has been brought in. Rounds never overlap; one asked for meanwhile runs after */
  async round({ ask, swap, last = false } = {}) {
    if (!this.on || this.state === "ask") return this.state; if (this.busy) { this.again = true; return this.busy; }
    return this.busy = (async () => { try { if (this.state !== "ok" || this.dirty) this.set("busy"); if (last) { /* leaving: send what he did, and now and then just the stores */ if (this.dirty || Date.now() - Date.parse(this.memo.at || 0) > 240000) await this.push({ last }); this.set("ok"); return "ok"; } const c = await this.compare(); if (c.who === "mine") await this.push({ over: c.up && c.up.sha }); else if (c.who === "theirs") { await this.pull(c.up); if (swap) swap(c.up); } else if (c.who === "both") { this.set("ask"); if (ask) ask(c.up); return "ask"; } this.set("ok"); } catch (e) { if (e.why === "newer") { this.again = true; this.set("busy"); } else this.set(e.why === "offline" || e.why === "wait" ? "offline" : "error", e.message); } finally { this.busy = null; } if (this.again) { this.again = false; return this.round({ ask, swap }); } return this.state; })();
  }
}
