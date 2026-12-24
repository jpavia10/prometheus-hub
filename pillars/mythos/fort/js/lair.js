/* The raiders' camp (23 Dec 2026). They come from somewhere: once they have been at his town, scouts find the place, out on open ground beyond it. Raids set out from there and what they and the bandits on the
   roads carry off lies there in a heap. He can march on it and take everything back; then there are no raids for three quarters of an hour, the roads are quieter, and in time another band sets up
   somewhere else. They only defend it: nothing there comes for him by itself, and while he is away nothing happens to it. Drawn by scene.js (what stands there) and army.js (who does). */
import { sum, GOODS, WOOD } from "./goods.js";
export const REST = 45 * 60, REACH = 5.2, MOST = 18; const hyp = Math.hypot, PI = Math.PI;
/* what stands there: piece, x, y from the fire, the way it faces, size. ":p" is one of theirs (hideout.js) */
export const THINGS = [["campfire:3", 0, 0, .3, 1.15], ["hidetent:1:p", -1.75, -1.35, .9, 1], ["hidetent:1:p", .45, -2.15, -.1, 1.12], ["hidetent:1:p", 2.05, -.95, -1.05, 1], ["hidetent:1:p", -2.3, .75, 1.75, .94], ["totem:1:p", 1.05, .95, .4, 1], ["cart:2", 2.35, 1.1, .7, 1], ["torch:1", -1.05, -1.95, 0, .8], ["torch:1", 1.6, 2.0, 0, .8]];
/* sharpened stakes in a ring, open on two sides */ for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; if ([4, 5, 14].includes(i)) continue; THINGS.push(["stakes:1:p", Math.sin(a) * 4.1, Math.cos(a) * 4.1, a, 1]); }
/* their hoard lies here, and they have their places: by the fire, then at the gaps, then round about */
export const HEAP = [-.35, 1.75], place = (i) => (i < 7 ? { x: Math.sin(i * .9 + .5) * .62, y: Math.cos(i * .9 + .5) * .62, a: i * .9 + .5 + PI, sit: 1 } : i < 10 ? { x: Math.sin([4.5, 14, 5.2][i - 7] / 20 * 2 * PI) * 4.3, y: Math.cos([4.5, 14, 5.2][i - 7] / 20 * 2 * PI) * 4.3, a: [4.5, 14, 5.2][i - 7] / 20 * 2 * PI } : { x: Math.sin(i * 2.4) * (1.6 + i % 3 * .5), y: Math.cos(i * 2.4) * (1.6 + i % 3 * .5), a: i * 2.4 });
const kind = (i, chief) => (i === 0 && chief ? "chief" : i % 3 === 2 ? "hunter" : "raider"), good = (o) => { const q = {}; for (const g in o || {}) { const k = g === "wood" ? "logs" : g; if (GOODS.includes(k) && +o[g] > 0) q[k] = (q[k] || 0) + Math.floor(+o[g]); } return q; };
export class Lair {
  constructor(R, save) { this.R = R; this.on = false; this.x = 0; this.y = 0; this.hoard = {}; this.until = 0; this.taken = 0; this.more = 0; R.lair = this; const s = save && typeof save === "object" ? save : null; if (!s) return; this.hoard = good(s.hoard); this.until = +s.until || 0; this.taken = s.taken | 0; if (this.taken && this.until > R.t) R.lull = this.until; if (s.on && Number.isFinite(s.x) && Number.isFinite(s.y) && s.n > 0) { this.on = true; this.x = s.x; this.y = s.y; this.crew(Math.min(MOST, s.n | 0), !!s.chief && this.led()); } }
  men() { return this.R.men.filter((m) => m.lair && m.hp > 0); }
  /* is their chief there: he can't be when he leads a raid, is dead, or rides for Lord Joseph */ led() { const R = this.R; return R.raid.n >= 3 && (!R.foe || R.foe.st === "out" && !R.foe.man()); }
  size() { return Math.min(MOST, 4 + Math.round(this.R.raid.n * .9)); }
  /* what was carried off ends up here, whether he has found the place or not */
  add(o) { const g = good(o); for (const k in g) this.hoard[k] = (this.hoard[k] || 0) + g[k]; }
  crew(n, chief) { for (let i = 0; i < n; i++) this.join(i, kind(i, chief)); }
  join(i, u) { const p = place(i), m = this.R.man(u, 1, this.x + p.x, this.y + p.y); m.lair = 1; m.hx = m.x; m.hy = m.y; m.px = m.x; m.py = m.y; m.yaw = p.a; m.home = p.a; m.seat = p.sit ? 1 : 0; m.i = i; return m; }
  /* open, dry, fairly level ground out beyond his town that can be walked to, away from the roads and from anything he built */
  spot() { const R = this.R, C = R.centre(); if (!C) return null; let far = 0; for (const b of R.w.town()) far = Math.max(far, hyp(b.x - C[0], b.y - C[1])); const ok = (x, y) => { const q = R.q(x, y); return q >= 0 && R.map()[q] === 0; }; for (let k = 0; k < 90; k++) { const a = R.rnd() * 2 * PI, d = Math.min(340, far + 30 + R.rnd() * 22 + k * .4), x = Math.round(C[0] + Math.cos(a) * d) + .5, y = Math.round(C[1] + Math.sin(a) * d) + .5; let good = ok(x, y), lo = 1e9, hi = -1e9; for (let i = 0; i < 16 && good; i++) for (const r of [2.4, 5]) { const X = x + Math.cos(i * PI / 8) * r, Y = y + Math.sin(i * PI / 8) * r; if (!ok(X, Y) || R.w.name(X, Y)) { good = false; break; } const h = R.w.h(X, Y); lo = Math.min(lo, h); hi = Math.max(hi, h); } if (!good || hi - lo > 1.5 || R.w.wild && !R.w.wild(x, y)) continue; if (R.route(C[0], C[1], x, y, 0, 0, 0) || R.route(...R.beside(C[0], C[1], {}) || C, x, y, 0, 0, 0)) return [x, y]; } return null; }
  open() { const p = this.spot(); if (!p) { this.until = this.R.t + 120; return false; } [this.x, this.y] = p; this.on = true; this.crew(this.size(), this.led()); this.R.say("lair", { x: this.x, y: this.y, n: this.men().length }); return true; }
  /* everyone who sits there hears a fight */
  alarm(by) { for (const m of this.men()) if (!m.aim) { m.aim = by.id; m.st = "hunt"; m.path = null; } }
  close() { this.on = false; this.R.men = this.R.men.filter((m) => !m.lair || m.hp <= 0); }
  second() {
    const R = this.R; if (R.peace) { if (this.on) this.close(); return; } if (!this.on) { if (R.raid.n >= 1 && !R.siege && R.t >= this.until && R.centre() && !(R.free && !R.army)) this.open(); return; }
    if (this.near()) { /* he has built where they were: they are gone before he looks */ this.close(); this.until = R.t + 60; return; } const L = this.men(); if (!L.length) { this.won(); return; } if (++this.more < 240 || L.length >= this.size() || R.men.some((m) => !m.side && m.hp > 0 && hyp(m.x - this.x, m.y - this.y) < 16)) return; this.more = 0; const has = new Set(L.map((m) => m.i)); let i = 0; while (has.has(i)) i++; this.join(i, kind(i, this.led()));
  }
  near() { return this.R.w.town().some((b) => Math.abs(b.x - this.x) < 5 && Math.abs(b.y - this.y) < 5); }
  /* the last of them is down: all of it is his, and what they had themselves */
  won() { const R = this.R, n = Math.max(4, this.size()), got = good(this.hoard); got.gold = (got.gold || 0) + 60 + n * 14; got.iron = (got.iron || 0) + n * 20; const back = sum(this.hoard); this.on = false; this.hoard = {}; this.taken++; this.until = R.lull = R.t + REST; R.raid.at = Math.max(R.raid.at, this.until); R.raid.said = 0; if (R.haul && !R.instant) R.haul.heap(this.x + HEAP[0], this.y + HEAP[1], got); else for (const g in got) { const r = WOOD.includes(g) ? "wood" : g; R.res[g] += Math.max(0, Math.min(got[g], Math.max(R.cap[r], R.res[r]) - R.res[r])); } R.say("lairtaken", { x: this.x, y: this.y, got, back }); }
  /* how it would go, in a word: his men against theirs. might(u, xp) as beside a cart */
  odds(mine, might) { const s = (L) => L.reduce((a, m) => a + might(m.u, m.xp) * Math.max(.3, m.hp / m.max), 0), a = s(mine), b = s(this.men()); const k = a / Math.max(.1, b); return !mine.length ? "" : k > 1.7 ? "Your soldiers should win easily." : k > 1.1 ? "Your soldiers should win, with losses." : k > .75 ? "It could go either way." : "They are too strong for you yet."; }
  save() { const L = this.men(); return { on: this.on ? 1 : 0, x: this.x, y: this.y, n: L.length, chief: L.some((m) => m.u === "chief") ? 1 : 0, hoard: this.hoard, until: Math.round(this.until), taken: this.taken }; }
}
/* "north-east" of here: y grows to the south */
export const toward = (dx, dy) => { const a = Math.atan2(dx, -dy), k = Math.round(a / (PI / 4)); return ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][(k + 8) % 8]; };
