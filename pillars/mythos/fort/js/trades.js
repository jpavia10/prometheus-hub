/* Making one thing out of another (Joseph, 23 Dec 2026: "raw timber plus processed planks", and on 23 Dec at night a whole web of goods). A workshop has a tray for what it needs. Its people fetch that from
   the stores on their shoulders, work it, and lay what they made by the door, from where it is carried in like anything else. Nothing turns into something else out of sight. Every trade is one line in RECIPE.
   The first part is only rules; sawing() below shows the saw pit at work. */
import { MAT as M } from "./build.js"; import { hash2 } from "./land.js"; import { sum, CALL } from "./goods.js"; import { PITS, DECK } from "./works.js";
const PI = Math.PI, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, fr = (v) => v - Math.floor(v), MORE = [0, 1, 1.6, 2.3, 3.1, 4];
/* need: what one piece of work takes. make(R): what it becomes, or null when there is enough of it. secs: how long, with all hands at level 1. spare: what is always left in the stores for the builders and the
   table. ways: more than one way to do it, the first that can be done is done. tells: what the card says it makes in a minute. at, waits, full: how the card says it works, waits, and rests */
export const RECIPE = {
  sawmill: { need: { logs: 40 }, secs: 24, spare: { logs: 60 }, make: (R) => boards(R, 40), tells: ["Beams and planks a minute", 40], at: "Sawing", waits: "timber", full: "There are beams and planks enough, so the saw rests." },
  curing: { need: { tops: 10 }, secs: 40, load: 5, make: (R) => some(R, "leaf", 8, 200), tells: ["Smokeleaf a minute", 8], at: "Drying", waits: "hemp tops", full: "There is leaf enough for now." },
  weaver: { need: { hemp: 24 }, secs: 26, load: 12, make: (R) => some(R, "cloth", 8, 200), tells: ["Cloth a minute", 8], at: "Weaving", waits: "hemp", full: "There is cloth enough for now." },
  tailor: { need: { cloth: 6 }, secs: 20, load: 4, make: (R) => some(R, "clothes", 3, 60 + (R.folk || 0) * .5), tells: ["Clothes a minute", 3], at: "Sewing", waits: "cloth", full: "Everybody has something new to wear, so they rest their needles." },
  /* bread: a sack of flour feeds more people than the grain it came from */
  windmill: { need: { grain: 20 }, secs: 30, spare: { grain: 30 }, make: (R) => (R.has.bakery ? some(R, "flour", 20, 200) : null), tells: ["Flour a minute", 20], at: "Grinding", waits: "wheat, rye or oats", full: (R) => R.has.bakery ? "There is flour enough for now." : "Every household grinds a little here. A bakery would use far more." },
  bakery: { ways: [{ need: { flour: 10 }, make: (R) => bread(R, 17) }, { need: { grain: 10 }, make: (R) => (R.has.windmill || R.has.watermill ? null : bread(R, 12)) }], secs: 20, spare: { grain: 30 }, tells: ["Bread a minute, with flour", 17], at: "Baking", waits: "flour", full: "The granary can hold no more bread." },
  /* what is drunk: he pours what there is least of, so there is a choice */
  brewery: { ways: (R) => [["barley", 14, "beer", 12], ["fruit", 14, "cider", 11], ["honey", 9, "mead", 11]].sort((a, b) => R.res[a[2]] - R.res[b[2]]).map(([g, n, d, k]) => ({ need: { [g]: n }, make: (Q) => some(Q, d, k, 150) })), secs: 30, load: 6, spare: { barley: 10, fruit: 10, honey: 6 }, tells: ["Beer, cider or mead a minute", 12], at: "Brewing", waits: "barley, apples or honey", full: "The cellars are full." },
  winery: { need: { grapes: 14 }, secs: 34, load: 6, make: (R) => some(R, "wine", 9, 200), tells: ["Wine a minute", 9], at: "Pressing", waits: "grapes", full: "There is wine enough in the casks." },
  /* iron */
  charcoal: { need: { logs: 20 }, secs: 36, spare: { logs: 120 }, make: (R) => some(R, "charcoal", 12, 160), tells: ["Charcoal a minute", 12], at: "Smoldering down to", waits: "timber", full: "There is charcoal enough, so the clamps are left to cool." },
  forge: { ways: [{ need: { ore: 20, charcoal: 5 }, make: (R) => iron(R, 20) }, { need: { ore: 20, logs: 10 }, make: (R) => iron(R, 16) }], secs: 36, spare: { logs: 100 }, tells: ["Iron a minute, with ore and charcoal", 20], at: "Smelting", waits: "ore from a mine, and something to burn", full: "The stores can hold no more iron." },
  smithy: { ways: (R, y) => { const L = R.kit ? R.kit.wants(y ? y.b.level || 1 : 5) : []; return L.map((g) => WORKS_IRON[g]); }, secs: 24, load: 6, spare: { iron: 80 }, tells: ["Pieces a minute", 2.5], at: "At the anvil:", waits: "iron", full: "Everyone has what they need, so the fires are banked." },
}; RECIPE.watermill = RECIPE.windmill;
const WORKS_IRON = { tools: { need: { iron: 12 }, make: () => ({ tools: 3 }) }, arms: { need: { iron: 20 }, make: () => ({ arms: 2 }) }, shoes: { need: { iron: 10 }, make: () => ({ shoes: 4 }) }, mail: { need: { iron: 26 }, make: () => ({ mail: 2 }) } }; export { WORKS_IRON };
export const waysOf = (R, t, y) => { const r = RECIPE[t]; return typeof r.ways === "function" ? r.ways(R, y) : r.ways || [r]; };
/* what is kept with the food, and which kinds of it will do */
export const ASFOOD = { grain: ["wheat", "rye", "oats"], barley: ["barley"], fruit: ["fruit"], honey: ["honey"] }, SAYS = { grain: "grain", barley: "barley", fruit: "apples", honey: "honey" }; const named = (g) => CALL[g] || SAYS[g] || g;
export const have = (R, g) => { if (!ASFOOD[g]) return R.res[g] || 0; if (R.pantry) R.pantry(); const L = R.larder || {}; return Math.min(R.res.food, ASFOOD[g].reduce((a, k) => a + (L[k] || 0), 0)); };
export const take = (R, g, n) => { if (!ASFOOD[g]) { n = Math.min(n, Math.max(0, R.res[g] || 0)); R.res[g] -= n; return n; } n = Math.min(n, have(R, g)); let left = n; for (const k of ASFOOD[g].slice().sort((a, b) => (R.larder[b] || 0) - (R.larder[a] || 0))) { const q = Math.min(left, R.larder[k] || 0); if (q > 0) { R.larder[k] -= q; left -= q; if (R.larder[k] < .05) delete R.larder[k]; } } R.res.food -= n; return n; };
export const give = (R, g, n) => { if (!(n > 0)) return; if (!ASFOOD[g]) { R.res[g] = (R.res[g] || 0) + n; return; } if (R.pantry) R.pantry(); R.res.food += n; if (R.larder) R.larder[ASFOOD[g][0]] = (R.larder[ASFOOD[g][0]] || 0) + n; };
/* n of one thing, unless there is enough of it already */
const some = (R, g, n, top) => (R.res[g] + coming(R, g) >= Math.min(top, R.cap[g] || top) ? null : { [g]: n }), iron = (R, n) => (R.res.iron + coming(R, "iron") >= R.cap.iron ? null : { iron: n }), bread = (R, n) => (R.res.food + coming(R, "food") >= R.cap.food ? null : { food: n });
/* beams or planks, whichever is short, so that of all his wood about a third is beams and a quarter planks */
export const SHARE = { beams: .36, planks: .26 };
export function boards(R, n) { const p = R.res, all = p.wood + coming(R, "beams") + coming(R, "planks") + coming(R, "logs"), want = {}, o = {}; let miss = 0; for (const g in SHARE) { want[g] = Math.max(0, all * SHARE[g] - p[g] - coming(R, g)); miss += want[g]; } if (miss < n * .5) return null; const b = Math.round(n * want.beams / miss / 10) * 10; if (b) o.beams = b; if (n - b) o.planks = n - b; return o; }
const coming = (R, g) => { let n = 0; if (R.yards) for (const y of R.yards.values()) { n += y.goods[g] || 0; if (y.run && y.run.out) n += y.run.out[g] || 0; } return n; };
export const FULL = 260, CARRY = 40, WALK = 1.15;
export class Trades {
  constructor(R) { this.R = R; R.trades = this; this.hands = []; this.n = 0; }
  /* how much of it lies finished, or is being finished */ lying(g) { return coming(this.R, g); }
  yards() { const R = this.R, o = []; if (R.yards) for (const y of R.yards.values()) if (y.tray && RECIPE[y.b.type]) o.push(y); return o; }
  pace(y) { const R = this.R, l = y.b.level || 1, s = R.slots && R.slots.find((q) => q.b.id === y.b.id); return s ? MORE[l] * (y.big || 1) * clamp(R.work ?? 1, 0, 1) * (R.joy || 1) * (R.hungry ? .5 : 1) : 0; }
  held(y, g) { let n = y.tray[g] || 0; for (const h of this.hands) if (h.y === y.k && h.g === g) n += h.st === "fetch" || h.st === "take" ? h.want : h.n; return n; }
  step(dt) {
    const R = this.R; this.look = (this.look || 0) - dt; const Y = this.yards(); if (this.look <= 0) { this.look = .5; for (const y of Y) this.send(y); }
    for (const y of Y) { const r = RECIPE[y.b.type], v = this.pace(y); if (!y.run) { y.why = ""; if (!(v > 0)) y.why = "still"; else if (sum(y.goods) >= FULL) y.why = "full"; else { let any = false; for (const w of waysOf(R, y.b.type, y)) { const out = w.make(R, y); if (!out) continue; any = true; if (Object.keys(w.need).some((g) => (y.tray[g] || 0) < w.need[g] - .01)) continue; for (const g in w.need) y.tray[g] -= w.need[g]; y.run = { t: 0, T: r.secs, out, need: w.need }; break; } if (!y.run) y.why = any ? "wait" : "enough"; } } if (y.run) { y.run.t += dt * v; if (y.run.t >= y.run.T) { for (const g in y.run.out) { y.goods[g] = (y.goods[g] || 0) + y.run.out[g]; } this.made = (this.made || 0) + 1; if (y.b.type === "smithy" && R.kit) R.kit.made(y.run.out); y.run = null; } } }
    for (const h of this.hands) this.carry(h, dt); this.hands = this.hands.filter((h) => h.st !== "done");
  }
  /* somebody goes for more before the tray is empty */
  send(y) {
    const R = this.R, r = RECIPE[y.b.type]; if (!R.haul || !this.pace(y) || y.why === "enough") return; const on = this.hands.filter((h) => h.y === y.k).length; if (on >= Math.min(4, 1 + Math.ceil(MORE[y.b.level || 1] * .7))) return; const free = (g) => (R.free ? 1e9 : have(R, g) - ((r.spare || {})[g] || 0));
    for (const w of waysOf(R, y.b.type, y)) { if (!w.make(R, y) || Object.keys(w.need).some((g) => free(g) + this.held(y, g) < w.need[g])) continue; for (const g in w.need) { const want = Math.min(CARRY, w.need[g] * 3 * Math.max(1, Math.round(MORE[y.b.level || 1] * .6)) - this.held(y, g)); if (want < (r.load || 10) || free(g) < want) continue; const d = R.haul.depot(g, y.x, y.y); if (d[2] === y.b.id) continue; const h = { id: "t" + ++this.n, y: y.k, b: y.b.id, g, want, n: 0, x: y.x, y0: 0, px: y.x, py: y.y, a: 0, st: "fetch", t: 0, s: 0, walked: 0 }; h.path = R.haul.way([y.x, y.y], [d[0], d[1]]); this.hands.push(h); return; } return; }
  }
  carry(h, dt) {
    const R = this.R, y = R.yards && R.yards.get(h.y); if (!y) { if (h.n && !R.free) give(R, h.g, h.n); h.st = "done"; return; }
    if (h.st === "take") { h.t -= dt; if (h.t > 0) return; const n = R.free ? h.want : have(R, h.g) < 1 ? 0 : take(R, h.g, h.want); if (n < 1) { h.st = "done"; return; } h.n = n; h.path = R.haul.way([h.px, h.py], [y.x, y.y]); h.s = 0; h.st = "bring"; return; }
    if (h.st === "tip") { h.t -= dt; if (h.t > 0) return; y.tray[h.g] = (y.tray[h.g] || 0) + h.n; h.st = "done"; return; }
    const P = h.path, v = WALK * (h.n ? .92 : 1.12) * dt; h.s += v; h.walked += v; let i = 1; while (i < P.D.length - 1 && P.D[i] < h.s) i++; const a = P.P[i - 1] || P.P[0], b = P.P[i] || a, L = P.D[i] - P.D[i - 1] || 1, k = clamp((h.s - P.D[i - 1]) / L, 0, 1); h.px = a[0] + (b[0] - a[0]) * k; h.py = a[1] + (b[1] - a[1]) * k; if (hyp(b[0] - a[0], b[1] - a[1]) > .01) h.a = Math.atan2(b[0] - a[0], b[1] - a[1]); if (h.s >= P.L) { h.t = h.st === "fetch" ? 1.1 : .8; h.st = h.st === "fetch" ? "take" : "tip"; }
  }
  /* he was away for so many minutes: the work went on out of the stores */
  away(mins) { const R = this.R; for (const h of this.hands) if (h.n && !R.free) give(R, h.g, h.n); this.hands = []; if (R.free) return; for (const y of this.yards()) { const r = RECIPE[y.b.type]; let n = Math.floor(mins * 60 * this.pace(y) / r.secs); if (y.run) for (const g in y.run.need) give(R, g, y.run.need[g]); y.run = null; for (; n > 0; n--) { let did = false; for (const w of waysOf(R, y.b.type, y)) { const out = w.make(R, y); if (!out || Object.keys(w.need).some((g) => have(R, g) - ((r.spare || {})[g] || 0) < w.need[g])) continue; for (const g in w.need) take(R, g, w.need[g]); for (const g in out) R.res[g] += out[g]; if (y.b.type === "smithy" && R.kit) R.kit.made(out); did = true; break; } if (!did) break; } } }
  /* what lies in the trays and is being worked belongs to him too: for the saved copy */
  owed() { const o = {}, add = (g, n) => { if (!(n > 0)) return; const k = ASFOOD[g] ? "food" : g; o[k] = (o[k] || 0) + n; }; for (const y of this.yards()) { for (const g in y.tray) add(g, y.tray[g]); if (y.run) for (const g in y.run.need) add(g, y.run.need[g]); } for (const h of this.hands) add(h.g, h.n); return o; }
  say(b) { const y = this.yards().find((q) => q.b.id === b.id); if (!y) return ""; const r = RECIPE[b.type], and = (L) => L.length > 1 ? `${L.slice(0, -1).join(", ")} and ${L[L.length - 1]}` : L[0] || "", list = (o) => and(Object.entries(o).filter(([, n]) => n >= 1).map(([g, n]) => `${Math.floor(n)} ${g === "food" ? "bread" : named(g)}`)), lies = list(y.goods), t = list(y.tray), out = y.run && and(Object.keys(y.run.out).map((g) => (g === "food" ? "bread" : named(g)))); return `${y.run ? `${r.at} ${r.at === "Drying" ? "hemp tops" : out}. ` : y.why === "enough" ? (typeof r.full === "function" ? r.full(this.R) : r.full) + " " : y.why === "wait" ? `Waiting for ${r.waits}. ` : y.why === "full" ? "What is made waits to be carried in. " : ""}${t ? `Ready to use: ${t}.` : ""}${lies ? ` Done: ${lies}.` : ""}`.trim(); }
}

/* ---------- seen ---------- */
export const SAW = {
  /* a squared log on the trestles, .92 long about its middle, lines snapped along it with a chalked string */
  sawlog(B) { B.log([-.46, 0, 0], [.46, 0, 0], .056, { c: "#8a6545" }); B.fine(() => { for (const z of [-.022, .022]) B.box(0, .054, z, .90, .003, .004, { m: M.PLANK, c: "#e9dcc0", ao: 1, skip: "b" }); }); },
  /* the pit saw: a tall blade, a handle across at the top and another below */
  pitsaw(B) { const t = .004; for (const s of [1, -1]) { const P = [[-.030, -.30, s * t], [.026, -.30, s * t], [.040, .30, s * t], [-.040, .30, s * t]]; B.poly(s > 0 ? P : P.slice().reverse(), { m: M.METAL, c: "#9aa0a6", ao: 1, uv: [[0, 0], [.1, 0], [.1, 1], [0, 1]] }); } for (const y of [.31, -.31]) B.bar([0, y, -.085], [0, y, .085], .016, { m: M.PLANK, c: "#7a5a3c" }); },
  sapling(B) { B.bar([0, 0, 0], [.006, .10, 0], .008, { m: M.LOG, c: "#6b5236" }); for (const [x, y, z, r] of [[0, .10, 0, .034], [.014, .072, .012, .022], [-.012, .068, -.010, .020]]) B.blob(x, y, z, r, { m: M.LEAF, c: "#6d9a4a", sq: 1.1, seed: 3 + y * 90, tiny: 1 }); B.bar([.036, 0, .01], [.038, .13, .01], .006, { m: M.PLANK, c: "#a98a5e" }); },
};
/* c: the crowd. One man on the log and one in the pit, the blade between them, going along the log as the work goes on */
export function sawing(c, T, t, size, big, night, put, shown) {
  const S = c.S, L = c.L, R = c.realm, Q = R && R.trades; if (!Q) return; for (const h of Q.hands) { const H = L.heightAt(h.px, h.py) + .02; if (!shown(S.project(h.px, H, h.py))) continue; const man = c.part("tr" + h.id, (p) => p.w === h.b, (p) => !p.w && R.people.age(p) >= 14); const full = h.st === "bring" || h.st === "tip", go = h.st === "fetch" || h.st === "bring", n = +h.id.slice(1); put(n % 3 ? "man" : "bearded", h.px + Math.cos(h.a) * .05 * (n & 1 ? 1 : -1), h.py, H, h.a, go ? full ? 6 : 1 : 5, go ? h.walked * 26 : t * 2.4, fr(n * .377), [.12, .075, .04], full ? ["carrylog"] : null, 1, man || null); }
  for (const y of Q.yards()) {
    const b = y.b, f = b.foot; if (!f || b.type !== "sawmill") continue; const X0 = b.x - f[0], Y0 = b.y - f[1], core = y.core || [X0 + f[2] / 2, Y0 + f[3] / 2]; if (!shown(S.project(core[0], L.heightAt(...core), core[1]), 3 * S.cam.z)) continue; const yaw = (f[4] || 0) * PI / 2, C = Math.cos(yaw), D = Math.sin(yaw), h0 = L.heightAt(...core) + .027, l = b.level || 1, at = (u, v) => [core[0] + C * u + D * v, core[1] - D * u + C * v], k = y.run ? clamp(y.run.t / y.run.T, 0, 1) : 0;
    PITS(l).forEach(([px, pz], i) => {
      const on = !!y.run && (i === 0 || true), w = fr(k * PITS(l).length + i * .5), ph = t * (l > 4 ? 5.2 : 3.4) + i * 1.7, bob = on ? Math.sin(ph) * .062 : 0, u = .30 - .60 * (on ? w : .5), have = on || (y.tray.logs || 0) > 0; if (have) { const [x, z] = at(px, pz); T.push(T.kit("sawlog"), [x, h0 + DECK + .012, z, yaw], [0, .5, 0, 1]); } if (!on) return; const [sx, sz] = at(px + u, pz); T.push(T.kit("pitsaw"), [sx, h0 + DECK - .02 + bob, sz, yaw], [0, .5, 0, 1]);
      /* sawdust falls */ for (let q = 0; q < 3; q++) { const e = fr(t * .8 + q / 3 + i * .2); T.push(T.under, [sx + (hash2(q, i, 2) - .5) * .06, h0 + DECK * (1 - e), sz + (hash2(q, i, 3) - .5) * .06, .05 + .08 * e], [0, -.34 * (1 - e), 0, 0]); }
      if (l > 4 || night > .8) return; const m = (j) => c.part(`${b.id}/saw${i}${j}`, (p) => p.w === b.id, (p) => !p.w && R.people.age(p) >= 16); const top = m(0), low = m(1); const [ax, az] = at(px + u - .15, pz), [bx, bz] = at(px + u - .17, pz + .02); if (top !== null) put("bearded", ax, az, h0 + DECK + .062, yaw + PI / 2, 3, ph + 1.6, .3 + i * .2, [.20, .135, .045], null, 1, top || null); if (low !== null) put("man", bx, bz, h0 - .012, yaw + PI / 2, 3, ph + 1.6, .6 + i * .2, [.075, .10, .045], null, .94, low || null);
    });
  }
}
