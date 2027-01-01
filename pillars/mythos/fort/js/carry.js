/* The same fort on his phone and his PC. Each browser keeps its own save and this page has no server, so the whole fort (buildings, stores,
   soldiers) goes across inside a link or a small file that he sends himself. It lies after the # of the link, which a browser never sends to
   the site. What was on the receiving device is set aside first and can be brought back. */
import { KEY, decode, encode } from "./store.js"; import { SAVE } from "./realm.js";
export const BEFORE = KEY + ".before", MARK = "fortgo1.";
const b64 = (u) => { let s = ""; for (const c of u) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }, unb64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), pipe = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
const read = (st, k) => { try { return JSON.parse(st.getItem(k)); } catch (_) { return null; } };
export async function pack(storage, more = {}) { const fort = read(storage, KEY), realm = read(storage, SAVE); return MARK + b64(await pipe(new TextEncoder().encode(JSON.stringify({ v: 1, at: new Date().toISOString(), ...more, fort, realm })), new CompressionStream("deflate-raw"))); }
export async function unpack(text) { const m = /fortgo1\.([A-Za-z0-9_-]+)/.exec(text || ""); if (!m) return null; const o = JSON.parse(new TextDecoder().decode(await pipe(unb64(m[1]), new DecompressionStream("deflate-raw")))); if (!o || o.v !== 1) throw new Error("not a fort"); if (o.fort) decode(JSON.stringify(o.fort)); return o; }
/* how many pieces and soldiers, and when it last changed */
export const sum = (o) => { const f = o && o.fort, r = o && o.realm; return { pieces: f && f.up ? f.up.length : 0, men: r && Array.isArray(r.men) ? r.men.length : 0, at: f && f.at || o && o.at || null }; };
export const here = (storage) => ({ v: 1, fort: read(storage, KEY), realm: read(storage, SAVE) });
/* put it in place of this device's fort. Its number must beat both copies kept here, or the older second copy would win on the next opening */
export async function take(o, storage, vault, keep = true) {
  const was = here(storage); let rev = was.fort ? +was.fort.rev || 0 : 0; if (vault) try { const t = await vault.get("joseph"); if (t) rev = Math.max(rev, +JSON.parse(t).rev || 0); } catch (_) { /* no second copy */ }
  if (keep && (sum(was).pieces || sum(was).men)) storage.setItem(BEFORE, JSON.stringify({ ...was, at: new Date().toISOString() }));
  const s = o.fort ? decode(JSON.stringify(o.fort)) : { up: new Map(), del: new Set(), seq: 0, at: null, sent: null }; s.rev = Math.max(rev, s.rev || 0) + 1; s.dev = Math.random().toString(36).slice(2, 6); const t = encode(s);
  if(storage.replaceTown) {
    storage.replaceTown(t,o.realm);
    if(vault)try{await vault.put("joseph",t);}catch(_){/* the atomic campaign stands */}
    return;
  }
  storage.setItem(KEY, t); if (storage.getItem(KEY) !== t) throw new Error("this browser didn't keep it"); if (vault) try { await vault.put("joseph", t); } catch (_) { /* the main save stands */ } /* the realm goes last, in one step: the game auto-saves it while the vault write waits, and an earlier removal would be undone by that save (restart kept the old stores, goal and soldiers) */ if (o.realm) storage.setItem(SAVE, JSON.stringify(o.realm)); else storage.removeItem(SAVE);
}
export const before = (storage) => { const o = read(storage, BEFORE); return o && o.v === 1 ? o : null; };
