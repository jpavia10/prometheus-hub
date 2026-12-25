/* What the mages do with the sky: rain where he wants it, and lightning on whoever comes for the town (Joseph, 23 Dec 2026: "there's gonna be spells"; the shape of it after Muse's notes on "Storm", FM-2: aimed, instant,
   and to be read on a phone). The rain is real rain: the ground is wet, there are puddles, people go in, and the fields come on by a third while it falls (fields.js). A bolt finds a raider who stands in the ring, and hurts the
   ones close to him; nobody of his is ever touched. Between two calls the mages rest. No drawing here: tempest.js and storm.js show it. */
const hyp = Math.hypot, clampLevel = (b) => Math.max(1, Math.min(5, b.level || 1));
/* lv: the tower it takes. toll: what it costs. secs: how long it lasts. rest: how long before the next */
export const CALL = { rain: { lv: 2, toll: { gold: 60, candles: 4 }, secs: 170, rest: 200 }, storm: { lv: 3, toll: { gold: 150, candles: 6 }, secs: 24, rest: 150 } };
/* how wide the ring is, and how many bolts, by the tower's level; how long the clouds take, how long between two bolts, how hard one strikes and how far off it is still felt */
export const RING = [0, 0, 0, 3.2, 3.8, 4.6], BOLTS = [0, 0, 0, 6, 9, 13], GATHER = 3.4, EVERY = .52, FORCE = 118, FELT = 1.5, SCAR = 50;
export class Skies {
  constructor(Q) { this.Q = Q; this.R = Q.R; this.on = null; this.aim = null; this.rest = 0; this.scars = []; }
  level() { const b = this.Q.tower(); return b ? clampLevel(b) : 0; }
  foes() { return this.R.men.filter((m) => m.side && m.hp > 0); }
  price(k) { return this.R.free ? {} : { ...CALL[k].toll }; }
  /* who is in the ring at a place */
  look(x, y) { const r = RING[Math.max(3, this.level())], L = this.foes().filter((m) => hyp(m.x - x, m.y - y) <= r); return { x, y, r, n: L.length, bolts: BOLTS[Math.max(3, this.level())], price: this.price("storm") }; }
  /* where most of them are. Those who are on their way to the town come before those who sit in their camp */
  thick() { const r = RING[Math.max(3, this.level())], A = this.foes(), out = A.filter((m) => !m.lair), L = out.length ? out : A; let best = null; for (const o of L.slice(0, 60)) { const N = L.filter((m) => hyp(m.x - o.x, m.y - o.y) <= r); if (!best || N.length > best.n) best = { n: N.length, x: N.reduce((s, m) => s + m.x, 0) / N.length, y: N.reduce((s, m) => s + m.y, 0) / N.length }; } return best; }
  /* why it can't be done, or "" when it can */
  why(k, has, n = 1) { const b = this.Q.tower(); if (!b) return "tower"; if (this.level() < CALL[k].lv) return "level"; if (this.on || this.Q.on) return "busy"; if (this.rest > 0) return "rest"; if (k === "storm" && !n) return "nobody"; const p = this.price(k); for (const g in p) if (has(g) < p[g]) return g; return ""; }
  call(k, x, y, has, take) {
    const q = k === "storm" ? this.look(x, y) : null, no = this.why(k, has, q ? q.n : 1); if (no) return no; const p = this.price(k); for (const g in p) take(g, p[g]); const b = this.Q.tower(), f = b.foot || [0, 0, 4, 4, 0];
    this.on = { k, x, y, r: q ? q.r : 0, t: 0, n: 0, all: q ? q.bolts : 0, hit: 0, fell: 0, bolts: [], from: [b.x - f[0] + f[2] / 2, b.y - f[1] + f[3] / 2, clampLevel(b)], seed: (x * 7.13 + y * 3.71) % 1 }; this.aim = null; this.R.say("called", { k, x: this.on.from[0], y: this.on.from[1] }); return "";
  }
  /* what the sky does because of it, for storm.js; null: whatever it likes */
  weather() { const c = this.on; if (!c) return null; return c.k === "rain" ? { rain: .82, storm: 0, quick: 1 } : { rain: c.t < GATHER ? .35 : .7, storm: 0, quick: 1 }; }
  step(dt) {
    if (this.rest > 0) this.rest = Math.max(0, this.rest - dt); if (this.scars.length) { for (const s of this.scars) s.t += dt; if (this.scars[0].t > SCAR) this.scars.shift(); } const c = this.on; if (!c) return; c.t += dt;
    while (c.k === "storm" && c.n < c.all && c.t >= GATHER + c.n * EVERY) this.bolt(c);
    if (c.t >= CALL[c.k].secs) { this.on = null; this.rest = CALL[c.k].rest; this.R.say("calmed", { k: c.k, x: c.x, y: c.y, hit: c.hit, fell: c.fell }); }
  }
  /* one bolt: the one in the ring, or a step outside it, who has most of his own about him and hasn't had one yet */
  bolt(c) {
    const R = this.R, L = this.foes().filter((m) => hyp(m.x - c.x, m.y - c.y) <= c.r + 1); let to = null, bv = -1; for (const m of L) { const v = L.filter((o) => hyp(o.x - m.x, o.y - m.y) <= FELT).length + (m.struck === c.seed ? -3 : 0) + (m.u === "chief" ? 1.5 : 0) + R.rnd() * .8; if (v > bv) { bv = v; to = m; } }
    const a = R.rnd() * 6.28, d = Math.sqrt(R.rnd()) * c.r, x = to ? to.x : c.x + Math.cos(a) * d, y = to ? to.y : c.y + Math.sin(a) * d; for (const m of L) { const e = hyp(m.x - x, m.y - y); if (e > FELT) continue; const was = m.hp; m.struck = c.seed; m.stun = Math.max(m.stun || 0, 1.6 * (1 - .5 * e / FELT)); R.hurt(m, FORCE * (1 - .62 * e / FELT), null, 1); c.hit++; if (was > 0 && m.hp <= 0) c.fell++; }
    const B = { x, y, t: 0, n: c.n++, seed: R.rnd() }; c.bolts.push(B); this.scars.push(B); if (this.scars.length > 14) this.scars.shift(); R.say("bolt", { x, y, n: B.n, last: c.n === c.all });
  }
}
