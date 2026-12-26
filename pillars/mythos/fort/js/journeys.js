/* Journeys (Joseph, 22 Dec 2026: "It could have a tribute system, whereas the other AIs have to give me resources" · "it should all load up on carts"). The first of them is tribute: each town that has built
   something sends him what that town makes, on open carts, along the real road to his land. What it pays follows from what stands in it, so an empty town pays nothing and a bigger one pays more.
   Where a caravan is comes from the clock, so it travels while he is away. At the end of the road it is unloaded cart by cart into a heap, and his own people carry that to the stores (haul.js): it counts
   when it is there. No drawing here; caravan.js shows them. Tax, traders, escorts and expeditions are to use the same record. */
import { sum, GOODS } from "./goods.js";
/* each town's own colour, on its guards wherever they are (linear light) */
export const LIVERY = { joseph: [.25, .03, .026], sebastian: [.03, .09, .26], claude: [.32, .10, .025], chatgpt: [.03, .17, .10], gemini: [.13, .07, .30], grok: [.16, .16, .17] };
/* hours between two caravans of one town; how fast they go, tiles a second; what a cart holds; seconds to unload one; how far apart they drive */
export const EVERY = 21 * 3600e3, PACE = .5, HOLD = 160, UNLOAD = 9e3, GAP = 1.25, MOST = 5;
const h1 = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }, root = (n) => Math.sqrt(Math.max(0, n));
/* what a town of these pieces can send. count: { type: how many }. Fields and quarries are counted by the tile. Twice as many don't make twice the tribute */
export function dues(count) {
  const n = (...L) => L.reduce((a, [t, k]) => a + (count[t] || 0) * k, 0), o = { planks: 45 * root(n(["lumber", 1])), stone: 9 * root(n(["quarry", 1])), iron: 32 * root(n(["mine", 1], ["forge", .5])), food: 2.2 * root(n(["farm", 1], ["orchard", .3], ["vineyard", .3], ["pasture", .3], ["bakery", 20])), gold: 14 * root(n(["market", 1], ["bank", 2], ["dock", 1])) };
  const all = sum(o), k = all > HOLD * MOST ? HOLD * MOST / all : 1; for (const g in o) { o[g] = Math.round(o[g] * k / 10) * 10; if (!o[g]) delete o[g]; } return o;
}
export const counted = (blocks) => { const o = {}; for (const b of blocks) o[b.type] = (o[b.type] || 0) + 1; return o; };
/* this time's load: near what is due, never the same twice, in whole pieces, cart by cart, the heavy things together */
export function load(due, k) { const carts = []; let c = null, room = 0; for (const g of GOODS) { let n = Math.round((due[g] || 0) * (.85 + .3 * h1(k * 7.3 + g.length * 3.1)) / 10) * 10; while (n > 0) { if (room < 10) { carts.push(c = {}); room = HOLD; } const m = Math.min(n, room); c[g] = (c[g] || 0) + m; room -= m; n -= m; } } return carts; }
export class Journeys {
  /* towns: [{ owner, name, due, far }], far: tiles from their gate to the end of the road at his land; more: how much more they send than what stands there would (ventures.js). land(goods, cart): a cart is unloaded there. save: what save() gave back */
  constructor(towns, save, now = Date.now(), land = () => {}) {
    this.towns = towns.filter((t) => sum(t.due) >= 10); this.land = land; this.runs = {}; this.news = []; const S = save && typeof save === "object" ? save : {};
    this.towns.forEach((t, i) => { const q = S[t.owner], ok = Array.isArray(q) && Number.isFinite(q[0]) && Number.isInteger(q[1]) && Array.isArray(q[3]) && Math.abs(q[0] - now) < 9e10; /* the first ones are already on the road when he first looks: one is nearly there */ this.runs[t.owner] = ok ? { at: q[0], k: q[1], off: q[2] | 0, carts: q[3].map((c) => Object.fromEntries(GOODS.filter((g) => +c[g] > 0).map((g) => [g, +c[g]]))) } : this.next(t, now + [7 * 60e3, 5.2 * 3600e3, 12.4 * 3600e3, 16 * 3600e3, 19 * 3600e3][i % 5], 1); }); this.tick(now, true);
  }
  next(t, at, k) { return { at, k, off: 0, carts: load(t.more > 1 ? Object.fromEntries(Object.entries(t.due).map(([g, n]) => [g, n * t.more])) : t.due, k + t.owner.length * 31) }; }
  /* the clock goes on: whatever has arrived is unloaded, and the next one is on its way. away: he wasn't there to see it. More than three of one town's that he missed were sent home again */
  tick(now = Date.now(), away = false) {
    for (const t of this.towns) { let r = this.runs[t.owner], guard = 0; for (;;) {
      const due = Math.max(0, Math.min(r.carts.length, Math.floor((now - r.at) / UNLOAD))); while (r.off < due) { const c = r.carts[r.off++]; this.land(c, r.off - 1, t, away); if (r.off === 1) this.news.push({ type: "tribute", owner: t.owner, carts: r.carts, away }); }
      if (now < r.at + EVERY - this.long(t)) break; /* the empty carts are home and the next are loaded */ const at = r.at + EVERY; if (++guard > 3) { r = this.runs[t.owner] = this.next(t, at + Math.ceil((now - at) / EVERY) * EVERY, r.k + 1); break; } r = this.runs[t.owner] = this.next(t, at, r.k + 1); } }
  }
  long(t) { return t.far / PACE * 1e3; }
  /* where each caravan is: st: "wait" not left yet, "come", "unload", "home". s: tiles from the end of the road to its first cart; way 1 toward him, -1 away. left: ms until it arrives */
  list(now = Date.now()) {
    return this.towns.map((t) => { const r = this.runs[t.owner], left = r.at - now, done = r.at + r.carts.length * UNLOAD, o = { owner: t.owner, name: t.name, carts: r.carts, off: r.off, left, k: r.k }; if (left > this.long(t)) return { ...o, st: "wait", s: t.far, way: 1 }; if (left > 0) return { ...o, st: "come", s: left / 1e3 * PACE, way: 1 }; if (now < done + 4e3) return { ...o, st: "unload", s: 0, way: 1, part: Math.min(1, (now - r.at) / UNLOAD % 1) }; const s = (now - done - 4e3) / 1e3 * PACE; return s < t.far ? { ...o, st: "home", s, way: -1 } : { ...o, st: "wait", s: t.far, way: 1, left: r.at + EVERY - now }; });
  }
  save() { const o = {}; for (const t of this.towns) { const r = this.runs[t.owner]; o[t.owner] = [Math.round(r.at), r.k, r.off, r.carts]; } return o; }
}
/* in words: "in 23 minutes", "in 5 hours" */
export const inTime = (ms) => { const m = Math.max(1, Math.round((Number.isFinite(ms) ? ms : 0) / 6e4)); if (m < 60) return `in ${m} ${m === 1 ? "minute" : "minutes"}`; const h = Math.floor(m / 60), rem = m % 60; if (h < 24) return rem >= 5 ? `in ${h} ${h === 1 ? "hour" : "hours"} ${rem} min` : `in ${h} ${h === 1 ? "hour" : "hours"}`; const d = Math.floor(h / 24), rh = h % 24; return rh ? `in ${d} ${d === 1 ? "day" : "days"} ${rh} ${rh === 1 ? "hour" : "hours"}` : `in ${d} ${d === 1 ? "day" : "days"}`; };
