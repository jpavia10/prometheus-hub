/* A new town, and the ones he set aside (homework FD-23; Joseph, 24 Dec 2026: "There's no way to start a new town. Add one, with a clear warning
   and an automatic backup first"). Nothing is ever thrown away here. Before a new town begins, the old one goes three ways: a file in his
   downloads, a place on the shelf in this browser (IndexedDB, up to six towns), and the "earlier fort" that carry.js has always kept. It can only
   begin once one of the two on this device has been read back and is the same town. From the shelf any of them comes back with one tap. */
import { here, take, sum, before, BEFORE } from "./carry.js"; import { mark } from "./cloud.js";
export const SHELF = 6, KEPT = "kept-", NAMELESS = "The Fort";
export const nameOf = (o) => { const n = o && o.realm && o.realm.called; return typeof n === "string" && n.trim() ? n.trim() : NAMELESS; };
/* a name as he typed it: one line, nothing that isn't a name, short enough for the top of a phone */
export const tidyName = (t) => String(t || "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 26);
/* empty land. What stands on his land in the shared world is marked as taken away, or it would all be back on the next opening */
export const bare = (shared, now = new Date().toISOString()) => ({ v: 1, fort: { v: 1, rev: 0, dev: "", seq: 0, at: now, sent: null, types: [], up: [], del: [...shared] }, realm: null, at: now });
export async function shelf(vault) { if (!vault) return []; try { const ks = (await vault.keys()).filter((k) => typeof k === "string" && k.startsWith(KEPT)).sort().reverse(), L = []; for (const k of ks) { try { const o = JSON.parse(await vault.get(k)); if (o && o.v === 1) L.push({ id: k, at: k.slice(KEPT.length), o, name: nameOf(o) }); } catch (_) { /* one that can't be read is left where it is */ } } return L; } catch (_) { return []; } }
/* put a town on the shelf, and look whether it is really there. The same town is not kept twice */
export async function shelve(vault, o, now = new Date().toISOString()) {
  if (!vault || !(sum(o).pieces || sum(o).men || o.realm)) return null; const m = mark(o), L = await shelf(vault), same = L.find((q) => mark(q.o) === m && JSON.stringify(q.o.realm && q.o.realm.t) === JSON.stringify(o.realm && o.realm.t)); if (same) return same.id;
  const id = KEPT + now; try { await vault.put(id, JSON.stringify({ ...o, at: now })); const t = await vault.get(id); if (!t || mark(JSON.parse(t)) !== m) return null; } catch (_) { return null; } for (const q of L.slice(SHELF - 1)) { try { await vault.drop(q.id); } catch (_) { /* it stays a little longer */ } } return id;
}
/* set the town that is here aside, then clear the land. Returns where the old one is; throws, and changes nothing, when it is safe nowhere */
export async function begin({ storage, vault, shared = [], now = new Date().toISOString() }) {
  const was = here(storage), full = sum(was).pieces || sum(was).men || was.realm, id = full ? await shelve(vault, was, now) : null; let held = false;
  if (full) { try { storage.setItem(BEFORE, JSON.stringify({ ...was, at: now })); const b = before(storage); held = !!b && mark(b) === mark(was); } catch (_) { held = false; } if (!id && !held) throw new Error("there is no room in this browser to set your town aside, so nothing was changed"); }
  await take(bare(shared, now), storage, vault, false); return { id, held };
}
/* one from the shelf back on the land; the one that stands there takes its place on the shelf */
export async function bringBack(o, { storage, vault, now = new Date().toISOString() }) { const id = await shelve(vault, here(storage), now); await take(o, storage, vault, !id); return id; }

/* ---------- what he sees of it ---------- */
/* o: { el, act, sheet, where, told, close(), storage, vault, shared(), save(): writes what is here, file(): gives him the file and its name, again(name): opens the Fort afresh, sync: true when his other device follows, say(text) } */
export function askAnew(o) {
  const { el, act, sheet, where, told } = o, was = (o.save(), here(o.storage)), old = nameOf(was), days = was.realm && was.realm.t ? Math.max(1, Math.round(was.realm.t / 1500)) : 0; let name = "";
  const box = () => el("input", { type: "text", id: "town-name", maxlength: 26, placeholder: NAMELESS, value: name, autocomplete: "off", "aria-label": "A name for the new town", oninput: (e) => { name = e.target.value; } });
  const goes = `Everything on your land goes: the buildings, the people, the soldiers, what is in the stores and your town's book. You begin again with empty land and what a new town is given.${o.sync ? " Your other device gets the new town too." : ""}`;
  const first = () => sheet("anew", "Start a new town?", el("div", { class: "where" }, ...where("bad", `${old} leaves your land`, `${told(was)}${days ? `, ${days === 1 ? "one day" : `${days.toLocaleString("en-US")} days`} old` : ""}. ${goes}`), ...where("", "It is kept for you", "First you get a file of the whole town, and it is set aside in this browser as well. From there it comes back with one tap.")), el("label", { class: "named" }, el("span", {}, "Name the new one, if you like"), box()), el("div", { class: "acts" }, act("Back it up first", second, "go"), act("Keep my town", () => o.close())));
  const second = async () => { let f = ""; try { f = await o.file(); } catch (_) { o.say("The file couldn't be made, so nothing was changed."); return; }
    const sure = act("Clear the land and start", async () => { sure.disabled = true; try { await o.save(true); await begin({ storage: o.storage, vault: o.vault, shared: o.shared() }); await o.again(tidyName(name)); } catch (e) { sure.disabled = false; o.say(e.message[0].toUpperCase() + e.message.slice(1) + "."); } }, "no");
    sheet("anew", "Your town is backed up", el("div", { class: "where" }, ...where("", "In your downloads", f), ...where("bad", "This is the last step", `${old} leaves your land now, and ${tidyName(name) || "a new town"} begins.`)), el("div", { class: "acts" }, sure, act("Keep my town", () => o.close(), "go"))); };
  first();
}
/* the towns he set aside, for the page about his fort */
export function shelfRows(o, L) { const { el } = o; return L.map((q) => el("div", { class: "row kept" }, el("span", {}, el("b", {}, q.name), el("small", {}, o.told(q.o))), el("button", { type: "button", class: "act", "aria-label": `Bring back ${q.name}`, onclick: () => o.back(q.o) }, "Bring it back"))); }
