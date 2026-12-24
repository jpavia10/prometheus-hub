/* The raiders' camp (23 Dec 2026). They come from somewhere: once they have been at his town, scouts find the place, on open ground just over the border of his land (Joseph, 24 Dec: the camp "shouldn't be on my territory. It should be like just off to the side"). Raids set out from there and what they and the bandits on the
   roads carry off lies there in a heap. He can march on it and take everything back; then there are no raids for three quarters of an hour, the roads are quieter, and in time another band sets up
   somewhere else. They only defend it: nothing there comes for him by itself, and while he is away nothing happens to it. Drawn by scene.js (what stands there) and army.js (who does).
   It grows with the raids (24 Dec, Duet): three tents at first; after four raids they put a wall round it, one length after another, and he can watch them do it; after eight they move to an old watchtower with everything they have.
   Nobody walks through that wall: his soldiers go in by the gate. Where everything stands, and who stands where, is in bandits.js */
import { sum, GOODS, WOOD } from "./goods.js"; import { AROUND, berth, campSize, labor, walled, RAISED } from "./bandits.js";
export const REST = 45 * 60, REACH = 5.2, MOST = 18, OWN = 750, /* a long march: how far is far, how near a raider is near, and how much faster they walk */ LONG = 30, SIGHT = 26, BRISK = 2; const hyp = Math.hypot, PI = Math.PI;
/* their hoard lies here. RAISE: how many seconds two of them need for the next piece of wall. HOLD: how much a wall round them is worth when it is fought over */
export const HEAP = [-.35, 1.75], RAISE = 20, HOLD = 1.15;
const kind = (i, chief) => (i === 0 && chief ? "chief" : i % 3 === 2 ? "hunter" : "raider"), good = (o) => { const q = {}; for (const g in o || {}) { const k = g === "wood" ? "logs" : g; if (GOODS.includes(k) && +o[g] > 0) q[k] = (q[k] || 0) + Math.floor(+o[g]); } return q; };
export class Lair {
  constructor(R, save) { this.R = R; this.on = false; this.x = 0; this.y = 0; this.hoard = {}; this.until = 0; this.taken = 0; this.more = 0; this.big = 1; this.up = 0; this.toil = 0; R.lair = this; const s = save && typeof save === "object" ? save : null; if (!s) return; this.hoard = good(s.hoard); this.until = +s.until || 0; this.taken = s.taken | 0; if (this.taken && this.until > R.t) R.lull = this.until; if (s.on && Number.isFinite(s.x) && Number.isFinite(s.y) && s.n > 0) { this.on = true; this.x = s.x; this.y = s.y; this.big = [1, 2, 3].includes(s.big) ? s.big : 1; this.up = this.big === 2 ? Math.max(0, Math.min(RAISED.length, s.up | 0)) : 0; this.fence(); this.crew(Math.min(MOST, s.n | 0), !!s.chief && this.led()); } }
  men() { return this.R.men.filter((m) => m.lair && m.hp > 0); }
  /* what they think of him (peace.js), and how often they were at his town themselves: strangers from farther off don't count */ get mood() { return this.R.pact ? this.R.pact.mood : 0; } get raids() { return this.R.raid.n - (this.R.pact ? this.R.pact.strange : 0); }
  /* is their chief there: he can't be when he leads a raid, is dead, or rides for Lord Joseph */ led() { const R = this.R; return this.raids >= 3 && (!R.foe || R.foe.st === "out" && !R.foe.man()); }
  size() { return Math.min(MOST, 4 + Math.round(this.raids * .9)); }
  /* what was carried off ends up here, whether he has found the place or not */
  add(o) { const g = good(o); for (const k in g) this.hoard[k] = (this.hoard[k] || 0) + g[k]; }
  crew(n, chief) { for (let i = 0; i < n; i++) this.join(i, kind(i, chief)); }
  join(i, u) { const p = berth(this.big, i, this.up), m = this.R.man(u, 1, this.x + p.x, this.y + p.y); m.lair = 1; m.i = i; this.post(m, p); m.px = m.x; m.py = m.y; m.yaw = p.a; return m; }
  /* that is his place from now on, and he walks there */
  post(m, p) { m.hx = this.x + p.x; m.hy = this.y + p.y; m.home = p.a; m.seat = p.sit ? 1 : 0; m.lift = p.lift || 0; m.work = 0; if (hyp(m.x - m.hx, m.y - m.hy) > .3) this.R.go(m, m.hx, m.hy); }
  /* the wall stands on squares nobody can walk through, until the camp is gone */
  fence() { const R = this.R, old = this.wall ? [...this.wall] : [], T = this.on ? [...walled(this.big, this.up), ...(this.mood > 1 ? AROUND : [])] : []; this.wall = T.length ? new Set(T.map(([i, j]) => (Math.floor(this.x) + i) + "," + (Math.floor(this.y) + j))) : null; if (R.nav) for (const k of [...old, ...(this.wall || [])]) { const [x, y] = k.split(",").map(Number), q = R.q(x, y); if (q >= 0) R.nav[q] = R.look(x, y); } }
  /* are they left in peace just now: nobody of theirs in a fight, none of his soldiers near, no raid out */
  calm(L) { return !this.R.siege && !L.some((m) => m.aim) && !this.R.men.some((m) => !m.side && m.hp > 0 && hyp(m.x - this.x, m.y - this.y) < 16); }
  /* what more raids have made of them */
  grow(L) {
    const R = this.R, to = campSize(this.raids), rest = () => { for (const m of L) if (m.shift) { m.shift = 0; this.post(m, berth(this.big, m.i, this.up)); } }; if (!this.calm(L)) { rest(); return; }
    if (this.big === 1 && to > 1) { this.big = 2; this.up = 0; this.toil = 0; for (const m of L) this.post(m, berth(2, m.i, 0)); R.say("lairgrows", { x: this.x, y: this.y }); }
    if (this.big !== 2) return; if (this.up >= RAISED.length) { if (to > 2 && R.t >= (this.eyed || 0)) { this.eyed = R.t + 180; const p = this.spot([this.x, this.y]); if (p) this.move(p, L); } return; }
    /* two of them at it: whoever has the least to do comes first */ const H = L.filter((m) => m.u !== "chief").sort((a, b) => (b.i > 9 ? b.i : b.i > 6 ? -b.i : b.i - 9) - (a.i > 9 ? a.i : a.i > 6 ? -a.i : a.i - 9)).slice(0, 2); if (H.length < 2) return;
    let there = 0; H.forEach((m, n) => { const p = labor(this.up, n); if (m.shift !== this.up + 1) { this.post(m, p); m.shift = this.up + 1; } if (hyp(m.x - m.hx, m.y - m.hy) < .4 && !m.path) { m.work = 1; m.yaw = p.a; there++; } }); for (const m of L) if (m.shift && !H.includes(m)) { m.shift = 0; this.post(m, berth(2, m.i, this.up)); }
    if (!there || ++this.toil < RAISE) return; this.toil = 0; this.up++; this.fence(); if (this.up >= RAISED.length) { rest(); for (const m of L) this.post(m, berth(2, m.i, this.up)); } R.say("lairup", { up: this.up, done: this.up >= RAISED.length });
  }
  /* they pack up and go where an old tower stands, as many as they are, with all they have */
  move(p, L) { const n = L.length, chief = L.some((m) => m.u === "chief"); this.close(); [this.x, this.y] = p; this.on = true; this.big = 3; this.up = 0; this.fence(); this.crew(n, chief); this.R.say("lair", { x: this.x, y: this.y, n, big: 3, moved: 1 }); }
  /* is this his own ground: the square his town stands on, and a camp's width round it */
  his(x, y, w = 6) { const p = this.R.w.plot; return x > p.x0 - w && y > p.y0 - w && x < p.x0 + OWN + w && y < p.y0 + OWN + w; }
  /* open, dry, fairly level ground just over his border that can be walked to, away from the roads and from anything anybody built. The side his town lies nearest to comes first */
  spot(from = null) {
    const R = this.R, C = R.centre(), p = R.w.plot; if (!C) return null; const ok = (x, y) => { const q = R.q(x, y); return q >= 0 && R.map()[q] === 0; }, along = (c, o, k) => Math.max(o + 12, Math.min(o + OWN - 12, c + (R.rnd() - .5) * (90 + k * 14))), tries = [];
    for (let k = 0; k < 40; k++) { const out = 11 + R.rnd() * 14 + k * .5; for (const [x, y] of [[p.x0 - out, along(C[1], p.y0, k)], [p.x0 + OWN + out, along(C[1], p.y0, k)], [along(C[0], p.x0, k), p.y0 - out], [along(C[0], p.x0, k), p.y0 + OWN + out]]) tries.push([Math.round(x) + .5, Math.round(y) + .5, hyp(x - C[0], y - C[1]) + R.rnd() * 60]); }
    let walks = 0; for (const [x, y] of tries.sort((a, b) => a[2] - b[2])) { let good = ok(x, y), lo = 1e9, hi = -1e9; for (let i = 0; i < 16 && good; i++) for (const r of [2.4, 5]) { const X = x + Math.cos(i * PI / 8) * r, Y = y + Math.sin(i * PI / 8) * r; if (!ok(X, Y) || R.w.name(X, Y)) { good = false; break; } const h = R.w.h(X, Y); lo = Math.min(lo, h); hi = Math.max(hi, h); } if (!good || from && hyp(x - from[0], y - from[1]) < 24 || hi - lo > 1.5 || R.w.wild && !R.w.wild(x, y)) continue; if (R.route(C[0], C[1], x, y, 0, 0, 0) || R.route(...R.beside(C[0], C[1], {}) || C, x, y, 0, 0, 0)) return [x, y]; if (++walks > 8) return null; } return null;
  }
  open() { const p = this.spot(); if (!p) { this.until = this.R.t + 120; return false; } [this.x, this.y] = p; this.on = true; this.big = campSize(this.raids); this.up = this.big === 2 ? RAISED.length : 0; this.toil = 0; this.fence(); this.crew(this.size(), this.led()); this.R.say("lair", { x: this.x, y: this.y, n: this.men().length, big: this.big }); return true; }
  /* everyone who sits there hears a fight */
  alarm(by) { for (const m of this.men()) if (!m.aim) { m.aim = by.id; m.st = "hunt"; m.path = null; } }
  close() { this.on = false; this.fence(); this.R.men = this.R.men.filter((m) => !m.lair || m.hp <= 0); }
  /* the camp is a long walk away: with nobody near who means them harm his soldiers step out, and walk as they should once a raider is in sight */
  march() { const R = this.R, M = R.men, foes = M.filter((m) => m.side && m.hp > 0); for (const m of M) { if (m.side || m.hp <= 0) continue; const e = m.path && m.path.length && m.st === "move" ? m.path[m.path.length - 1] : null; m.brisk = !!e && hyp(e[0] - m.x, e[1] - m.y) > LONG && !foes.some((f) => hyp(f.x - m.x, f.y - m.y) < SIGHT); } }
  second() { this.march(); 
    const R = this.R; if (R.peace) { if (this.on) this.close(); return; } if (!this.on) { if (R.raid.n >= 1 && !R.siege && R.t >= this.until && R.centre() && !(R.free && !R.army)) this.open(); return; }
    /* a camp from before this rule, on his own ground: they strike it and set up over the border, with all they have */ if (this.his(this.x, this.y, 0) && !this.men().some((m) => m.aim)) { this.close(); this.until = R.t; return; }
    if (this.near()) { /* he has built where they were: they are gone before he looks */ this.close(); this.until = R.t + 60; return; } const L = this.men(); if (!L.length) { this.won(); return; } this.grow(L); if (!this.on || ++this.more < 240 || L.length >= this.size() || R.men.some((m) => !m.side && m.hp > 0 && hyp(m.x - this.x, m.y - this.y) < 16)) return; this.more = 0; const has = new Set(L.map((m) => m.i)); let i = 0; while (has.has(i)) i++; this.join(i, kind(i, this.led()));
  }
  near() { return this.R.w.town().some((b) => Math.abs(b.x - this.x) < 5 && Math.abs(b.y - this.y) < 5); }
  /* the last of them is down: all of it is his, and what they had themselves */
  won() { const R = this.R, n = Math.max(4, this.size()), got = good(this.hoard); got.gold = (got.gold || 0) + 60 + n * 14; got.iron = (got.iron || 0) + n * 20; const back = sum(this.hoard); this.on = false; this.fence(); this.hoard = {}; this.taken++; this.until = R.lull = R.t + REST; R.raid.at = Math.max(R.raid.at, this.until); R.raid.said = 0; if (R.haul && !R.instant) R.haul.heap(this.x + HEAP[0], this.y + HEAP[1], got); else for (const g in got) { const r = WOOD.includes(g) ? "wood" : g; R.res[g] += Math.max(0, Math.min(got[g], Math.max(R.cap[r], R.res[r]) - R.res[r])); } R.say("lairtaken", { x: this.x, y: this.y, got, back }); }
  /* what there is to see, for the card */
  looks() { return this.big > 2 ? "They hold an old watchtower, with a wall of logs round it and one gate." : this.big < 2 ? "A few tents round a fire." : this.up >= RAISED.length ? "A wall of logs stands round it, with one gate." : "They are putting up a wall of logs round it."; }
  /* how it would go, in a word: his men against theirs. might(u, xp) as beside a cart */
  odds(mine, might) { const s = (L) => L.reduce((a, m) => a + might(m.u, m.xp) * Math.max(.3, m.hp / m.max), 0), a = s(mine), b = s(this.men()) * (walled(this.big, this.up).length ? HOLD : 1); const k = a / Math.max(.1, b); return !mine.length ? "" : k > 1.7 ? "Your soldiers should win easily." : k > 1.1 ? "Your soldiers should win, with losses." : k > .75 ? "It could go either way." : "They are too strong for you yet."; }
  save() { const L = this.men(); return { on: this.on ? 1 : 0, big: this.big, up: this.up, x: this.x, y: this.y, n: L.length, chief: L.some((m) => m.u === "chief") ? 1 : 0, hoard: this.hoard, until: Math.round(this.until), taken: this.taken }; }
}
/* "north-east" of here: y grows to the south */
export const toward = (dx, dy) => { const a = Math.atan2(dx, -dy), k = Math.round(a / (PI / 4)); return ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][(k + 8) % 8]; };
