/* Making one thing out of another (Joseph, 23 Dec 2026: "raw timber plus processed planks", and on 23 Dec at night a whole web of goods). A workshop has a tray for what it needs. Its people fetch that from
   the stores on their shoulders, work it, and lay what they made by the door, from where it is carried in like anything else. Nothing turns into something else out of sight. Every trade is one line in RECIPE.
   The first part is only rules; sawing() below shows the saw pit at work. */
import { MAT as M } from "./build.js"; import { hash2 } from "./land.js"; import { sum, CALL } from "./goods.js"; import { PITS, DECK } from "./works.js";
const PI = Math.PI, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, fr = (v) => v - Math.floor(v), MORE = [0, 1, 1.6, 2.3, 3.1, 4];
/* need: what one piece of work takes. make(R): what it becomes, or null when there is enough of it. secs: how long, with all hands at level 1. spare: what is always left in the stores for the builders */
export const RECIPE = {
  sawmill: { need: { logs: 40 }, secs: 24, spare: { logs: 60 }, make: (R) => boards(R, 40), tells: ["Beams and planks a minute", 40], at: "Sawing", waits: "timber", full: "There are beams and planks enough, so the saw rests." },
  curing: { need: { tops: 10 }, secs: 40, load: 5, make: (R) => some(R, "leaf", 8, 200), tells: ["Smokeleaf a minute", 8], at: "Drying", waits: "hemp tops", full: "There is leaf enough for now." },
  weaver: { need: { hemp: 24 }, secs: 26, load: 12, make: (R) => some(R, "cloth", 8, 200), tells: ["Cloth a minute", 8], at: "Weaving", waits: "hemp", full: "There is cloth enough for now." },
  tailor: { need: { cloth: 6 }, secs: 20, load: 4, make: (R) => some(R, "clothes", 3, 60 + (R.folk || 0) * .5), tells: ["Clothes a minute", 3], at: "Sewing", waits: "cloth", full: "Everybody has something new to wear, so they rest their needles." },
};
/* n of one thing, unless there is enough of it already */
const some = (R, g, n, top) => (R.res[g] + coming(R, g) >= Math.min(top, R.cap[g] || top) ? null : { [g]: n });
/* beams or planks, whichever is short, so that of all his wood about a third is beams and a quarter planks */
export const SHARE = { beams: .36, planks: .26 };
export function boards(R, n) { const p = R.res, all = p.wood + coming(R, "beams") + coming(R, "planks") + coming(R, "logs"), want = {}, o = {}; let miss = 0; for (const g in SHARE) { want[g] = Math.max(0, all * SHARE[g] - p[g] - coming(R, g)); miss += want[g]; } if (miss < n * .5) return null; const b = Math.round(n * want.beams / miss / 10) * 10; if (b) o.beams = b; if (n - b) o.planks = n - b; return o; }
const coming = (R, g) => { let n = 0; if (R.yards) for (const y of R.yards.values()) { n += y.goods[g] || 0; if (y.run && y.run.out) n += y.run.out[g] || 0; } return n; };
export const FULL = 260, CARRY = 40, WALK = 1.15;
export class Trades {
  constructor(R) { this.R = R; R.trades = this; this.hands = []; this.n = 0; }
  yards() { const R = this.R, o = []; if (R.yards) for (const y of R.yards.values()) if (y.tray && RECIPE[y.b.type]) o.push(y); return o; }
  pace(y) { const R = this.R, l = y.b.level || 1, s = R.slots && R.slots.find((q) => q.b.id === y.b.id); return s ? MORE[l] * (y.big || 1) * clamp(R.work ?? 1, 0, 1) * (R.joy || 1) * (R.hungry ? .5 : 1) : 0; }
  held(y, g) { let n = y.tray[g] || 0; for (const h of this.hands) if (h.y === y.k && h.g === g) n += h.st === "fetch" || h.st === "take" ? h.want : h.n; return n; }
  step(dt) {
    const R = this.R; this.look = (this.look || 0) - dt; const Y = this.yards(); if (this.look <= 0) { this.look = .5; for (const y of Y) this.send(y); }
    for (const y of Y) { const r = RECIPE[y.b.type], v = this.pace(y); y.why = ""; if (!y.run) { let ok = v > 0; if (!ok) y.why = "still"; else if (sum(y.goods) >= FULL) { ok = false; y.why = "full"; } else for (const g in r.need) if ((y.tray[g] || 0) < r.need[g] - .01) { ok = false; y.why = "wait"; } if (ok) { const out = r.make(R, y); if (!out) y.why = "enough"; else { for (const g in r.need) y.tray[g] -= r.need[g]; y.run = { t: 0, T: r.secs, out }; } } } if (y.run) { y.run.t += dt * v; if (y.run.t >= y.run.T) { for (const g in y.run.out) y.goods[g] = (y.goods[g] || 0) + y.run.out[g]; this.made = (this.made || 0) + 1; y.run = null; } } }
    for (const h of this.hands) this.carry(h, dt); this.hands = this.hands.filter((h) => h.st !== "done");
  }
  /* somebody goes for more before the tray is empty */
  send(y) { const R = this.R, r = RECIPE[y.b.type]; if (!R.haul || !this.pace(y) || y.why === "enough") return; const on = this.hands.filter((h) => h.y === y.k).length; if (on >= Math.min(4, 1 + Math.ceil(MORE[y.b.level || 1] * .7))) return; for (const g in r.need) { const want = Math.min(CARRY, r.need[g] * 3 * Math.max(1, Math.round(MORE[y.b.level || 1] * .6)) - this.held(y, g)); if (want < (r.load || 10) || (R.free ? 1e9 : R.res[g] - ((r.spare || {})[g] || 0)) < want) continue; const d = R.haul.depot(g, y.x, y.y); if (d[2] === y.b.id) continue; const h = { id: "t" + ++this.n, y: y.k, b: y.b.id, g, want, n: 0, x: y.x, y0: 0, px: y.x, py: y.y, a: 0, st: "fetch", t: 0, s: 0, walked: 0 }; h.path = R.haul.way([y.x, y.y], [d[0], d[1]]); this.hands.push(h); return; } }
  carry(h, dt) {
    const R = this.R, y = R.yards && R.yards.get(h.y); if (!y) { if (h.n && !R.free) R.res[h.g] += h.n; h.st = "done"; return; }
    if (h.st === "take") { h.t -= dt; if (h.t > 0) return; const n = R.free ? h.want : Math.min(h.want, Math.max(0, R.res[h.g] || 0)); if (n < 1) { h.st = "done"; return; } if (!R.free) R.res[h.g] -= n; h.n = n; h.path = R.haul.way([h.px, h.py], [y.x, y.y]); h.s = 0; h.st = "bring"; return; }
    if (h.st === "tip") { h.t -= dt; if (h.t > 0) return; y.tray[h.g] = (y.tray[h.g] || 0) + h.n; h.st = "done"; return; }
    const P = h.path, v = WALK * (h.n ? .92 : 1.12) * dt; h.s += v; h.walked += v; let i = 1; while (i < P.D.length - 1 && P.D[i] < h.s) i++; const a = P.P[i - 1] || P.P[0], b = P.P[i] || a, L = P.D[i] - P.D[i - 1] || 1, k = clamp((h.s - P.D[i - 1]) / L, 0, 1); h.px = a[0] + (b[0] - a[0]) * k; h.py = a[1] + (b[1] - a[1]) * k; if (hyp(b[0] - a[0], b[1] - a[1]) > .01) h.a = Math.atan2(b[0] - a[0], b[1] - a[1]); if (h.s >= P.L) { h.t = h.st === "fetch" ? 1.1 : .8; h.st = h.st === "fetch" ? "take" : "tip"; }
  }
  /* he was away for so many minutes: the work went on out of the stores */
  away(mins) { const R = this.R; for (const h of this.hands) if (h.n && !R.free) R.res[h.g] += h.n; this.hands = []; if (R.free) return; for (const y of this.yards()) { const r = RECIPE[y.b.type]; let n = Math.floor(mins * 60 * this.pace(y) / r.secs); y.run = null; for (; n > 0; n--) { let ok = true; for (const g in r.need) if (R.res[g] - ((r.spare || {})[g] || 0) < r.need[g]) ok = false; const out = ok && r.make(R, y); if (!out) break; for (const g in r.need) R.res[g] -= r.need[g]; for (const g in out) R.res[g] += out[g]; } } }
  /* what lies in the trays and is being worked belongs to him too: for the saved copy */
  owed() { const o = {}; const add = (g, n) => { if (n > 0) o[g] = (o[g] || 0) + n; }; for (const y of this.yards()) { for (const g in y.tray) add(g, y.tray[g]); if (y.run) for (const g in RECIPE[y.b.type].need) add(g, RECIPE[y.b.type].need[g]); } for (const h of this.hands) add(h.g, h.n); return o; }
  say(b) { const y = this.yards().find((q) => q.b.id === b.id); if (!y) return ""; const r = RECIPE[b.type], g0 = Object.keys(r.need)[0], lies = Object.entries(y.goods).filter(([, n]) => n >= 1).map(([g, n]) => `${Math.floor(n)} ${CALL[g]}`).join(" and "), t = Math.floor(y.tray[g0] || 0), out = y.run && Object.keys(y.run.out).map((g) => CALL[g]).join(" and "); return `${y.run ? `${r.at} ${r.at === "Drying" ? CALL[g0] : out}. ` : y.why === "enough" ? r.full + " " : y.why === "wait" ? `Waiting for ${r.waits}. ` : y.why === "full" ? "What is made waits to be carried in. " : ""}${t ? `${t} ${CALL[g0]} ${g0 === "tops" ? "lie" : "lies"} ready.` : ""}${lies ? ` ${lies} done.` : ""}`.trim(); }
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
