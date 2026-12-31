/* The orchards and the vineyards, and who picks there (Joseph, 30 Dec 2026: "Lack of farming animations tied to real production"). What they give, and when it stops, is decided in realm.js and
   production.js: every block of trees or vines has a yard of its own, where its fruit is heaped until the haulers come. The pickers set a ladder to a tree, climb it, pick a basket full and empty it on that heap, twice to a tree, and go on with
   the ladder on a shoulder; among the vines they go along the rows;
   when the heap can take no more they sit down beside it, in frost they prune, at night and in heavy rain they are at home. The others in this file's family: fields.js (the rules of the fields),
   fieldcrew.js (how somebody walks), farmhands.js (which draws these as well). No drawing here. */
import { Gang, Way, homeward, NIGHT, WET } from "./fieldcrew.js";
import { outputKey } from "./production.js";
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, fr = (v) => v - Math.floor(v), h1 = (n) => fr(Math.sin(n * 127.1 + 11.7) * 43758.5453);
const KINDS = new Set(["orchard", "vineyard"]), PACE = .78, LADEN = .66;
/* the ladder: how far from the trunk its foot stands (along x and along z), how high on it he works, and how far in that takes him */ export const FOOT = .36, UP = .26, IN = .105, CLIMB = .17;
export const pickersOf = (n) => clamp(Math.round(n * .14), 1, 3);

class Picker {
  constructor(r, sd) { this.r = r; this.sd = sd; this.st = "home"; this.x = this.z = this.a = this.v = this.D = this.gait = this.idle = this.lag = this.tm = this.got = this.full = 0; this.act = -1; this.ph = sd * 6; this.o = { i: 0, x: 0, z: 0, a: 0 }; this.at = -1; this.leg = null; this.li = 0; this.job = 0; this.late = r * 5 + sd * 3; this.key = ""; this.none = 0; this.y = this.lean = 0; this.lean = -1; this.times = 0; this.move = 0; }
}
/* one block of trees or vines */
export class Grove {
  constructor(R, y, tiles) {
    this.R = R; this.y = y; this.kind = y.b.type; this.tiles = tiles; this.set = new Set(tiles.map((t) => t[0] + "," + t[1])); const X = tiles.map((t) => t[0]), Z = tiles.map((t) => t[1]); this.x0 = Math.min(...X); this.y0 = Math.min(...Z); this.w = Math.max(...X) - this.x0 + 1; this.d = Math.max(...Z) - this.y0 + 1; this.sd = h1(this.x0 * 3.1 + this.y0 * 7.7);
    /* up one row and down the next */ this.S = tiles.slice().sort((a, b) => a[1] - b[1] || (a[1] - this.y0 & 1 ? b[0] - a[0] : a[0] - b[0])); this.H = Array.from({ length: pickersOf(tiles.length) }, (_, r) => new Picker(r, fr(this.sd + r * .371))); this.t = undefined; this.why = "";
  }
  /* where he stands to pick from that one, and which way he looks: at the foot of his ladder, on the side of the tree one sees; or between two rows of vines */
  spot(i, h) { const t = this.S[((i % this.S.length) + this.S.length) % this.S.length]; if (this.kind === "orchard") return [t[0] + .5 + FOOT, t[1] + .5 + FOOT, -.75 * PI]; const k = i + h.r & 1; return [t[0] + .25 + .5 * h1(i * 3.3 + h.sd), t[1] + .5 + (k ? .185 : -.155), k ? PI : 0]; }
  /* the pile of what is picked, and beside it */
  pile(h) { return [this.y.x + (h.r - 1) * .24, this.y.y + (this.kind === "orchard" ? .36 : .5)]; }
  /* from where he is to there: down the lanes, and not through a tree or a row of vines */
  lanes(h, x, z) {
    if (this.kind === "orchard") { const z1 = Math.round(h.z), z2 = Math.round(z), X = Math.round((h.x + x) / 2); return z1 === z2 ? [[x, z1], [x, z]] : [[h.x, z1], [X, z1], [X, z2], [x, z2], [x, z]]; }
    if (Math.abs(h.z - z) < .1) return [[x, z]]; const e = h.x + x < 2 * this.x0 + this.w ? this.x0 - .12 : this.x0 + this.w + .12; return [[e, h.z], [e, z], [x, z]];
  }
  look() { const R = this.R, v = R.ver || 0; if (this.hv === v && this.home) return; this.hv = v; const F = { R, at: (x, y) => (this.set.has(x + "," + y) ? this : null) }; this.home = homeward(F, this, false, false); }
  /* he has just looked this way: they are in the middle of it */
  settle(off) { for (const h of this.H) { h.leg = null; h.v = h.D = 0; h.act = -1; h.full = 0; if (off) { h.st = "home"; continue; } h.st = "on"; h.at = Math.floor(h.r * this.S.length / this.H.length + fr(h.sd * 7) * 3); const p = this.spot(h.at, h); h.x = p[0]; h.z = p[1]; h.a = p[2]; h.job = 2; h.tm = 2 + 4 * h.sd; h.got = Math.floor(h.sd * 3); h.move = 0; h.times = h.r & 1; if (this.kind === "orchard") { h.lean = h.at % this.S.length; h.y = UP; } } }
  tick(t, night = 0, rain = 0, size = .3) {
    let dt = this.t === undefined ? 0 : t - this.t; const long = this.t === undefined || dt > 1.5 || dt < -1; dt = clamp(dt, 0, .25); this.t = t; const off = night > NIGHT || rain > WET, y = this.y, full = !!y.halted, frost = (this.R.hearths ? this.R.hearths.chill() : this.R.chill || 0) >= .85; this.why = off ? night > NIGHT ? "night" : "rain" : full ? "full" : ""; this.frost = frost; if (long) this.settle(off);
    for (const h of this.H) this.step(h, dt, t, size, off, full, frost); return this;
  }
  step(h, dt, t, size, off, full, frost) {
    let s = 0, to = h.a;
    if (h.st === "home") { if (off || full) return; h.late -= dt; if (h.late > 0) return; if (!this.home || this.hv !== (this.R.ver || 0)) this.look(); if (h.at < 0) h.at = Math.floor(h.r * this.S.length / this.H.length); const p = this.spot(h.at, h), q = this.home.path(p[0], p[1]); if (!q) { h.late = 9; return; } h.way = new Way(q.reverse()); h.D = h.v = 0; h.o.i = 0; h.st = "in"; h.job = 0; h.way.at(0, h.o); h.x = h.o.x; h.z = h.o.z; h.a = h.o.a; }
    if (h.st === "on" && off && h.job !== 4 && !(h.y > 0)) this.leave(h, t);
    if (h.st === "in" || h.st === "out") { const gap = h.way.L - h.D; h.v += (Math.min(PACE, gap / .35 + .05) - h.v) * Math.min(1, dt * 7); s = Math.min(gap, h.v * dt); h.D += s; h.way.at(h.D, h.o); h.x = h.o.x; h.z = h.o.z; to = h.o.a; if (gap - s < .01) { if (h.st === "in") { h.st = "on"; h.job = 2; h.tm = 5 + 2 * h.sd; } else { h.st = "home"; h.late = 2 + 6 * h.sd; h.at = -1; return; } } this.body(h, s, dt, size, "go"); }
    else if (h.job === 1 || h.job === 3) { const p = h.leg[h.li], last = h.li === h.leg.length - 1; s = this.cross(h, p[0], p[1], dt, h.full ? LADEN : PACE); if (h.lag < (last ? .02 : .10)) { if (last) { h.job++; h.tm = h.job === 2 ? 5.5 + 3.5 * h1(h.at + h.sd) : 1.6; } else h.li++; } to = s > 0 ? h.to ?? h.a : h.a; this.body(h, s, dt, size, "go"); }
    else if (h.job === 2 && this.kind === "orchard") {
      h.v = 0; to = this.spot(h.at, h)[2]; if (h.move) { /* done with this tree: the ladder over his shoulder, and on to the next */ h.move = h.times = 0; h.lean = -1; h.at++; this.go(h, 1); }
      else { if (h.lean < 0) h.lean = h.at % this.S.length; const down = full || off || h.tm <= 0 && h.rest, y = clamp(h.y + (down ? -1 : 1) * (h.act === 24 && !h.rest ? 0 : CLIMB) * dt, 0, UP), up = y !== h.y; h.y = y;
        if (up) { if (h.act !== 31) { h.act = 31; h.gait = 0; h.ph = 0; } h.ph += dt * CLIMB / .075 * PI; h.rest = 1; } else if (y > 0) { if (y >= UP) h.tm -= dt; this.body(h, 0, dt, size, "pick"); } else if (full) this.go(h, 3); else if (!off) { if (frost) { h.move = 1; h.tm = 0; } else { h.full = 1; this.go(h, 3); } } }
    }
    else if (h.job === 2) { h.v = 0; to = this.spot(h.at, h)[2]; if (full) this.go(h, 3); else { h.tm -= dt; this.body(h, 0, dt, size, "pick"); if (h.tm <= 0 && h.rest) { h.got++; if (h.got >= 3 && !frost) { h.full = 1; this.go(h, 3); } else { h.at++; this.go(h, 1); } } } }
    else { /* at the heap: out with it, and back to where he was; or there is no room for more, and he waits for the haulers */ h.v = 0; to = Math.atan2(this.y.x - h.x, this.y.y - h.z); if (full && !h.full) { h.tm = 1; this.body(h, 0, dt, size, "sit"); } else if (full) this.body(h, 0, dt, size, "wait"); else { h.tm -= dt; this.body(h, 0, dt, size, h.full ? "tip" : "wait"); if (h.tm <= 0) { h.full = h.got = 0; if (this.kind !== "orchard") h.at++; else if (h.lean < 0) h.move = 0; else if (++h.times > 1) h.move = 1; this.go(h, 1); } } }
    let q = (to - h.a) % (2 * PI); if (q > PI) q -= 2 * PI; if (q < -PI) q += 2 * PI; h.a += clamp(q * Math.min(1, dt * 8), -6 * dt, 6 * dt);
  }
  go(h, job) { const p = job === 1 ? this.spot(h.at, h) : this.pile(h); h.leg = this.lanes(h, p[0], p[1]); h.li = 0; h.job = job; h.v = 0; }
  leave(h, t) { if (!this.home || this.hv !== (this.R.ver || 0)) this.look(); const q = this.home.path(h.x, h.z); if (!q) { h.st = "home"; h.late = 9; return; } h.way = new Way(q); h.D = 0; h.o.i = 0; h.st = "out"; h.full = 0; h.job = 0; h.move = 0; }
  /* 24: up on his toes for it, and down again. 5: both hands among the leaves. h.rest: his arm is down, so he may go */
  body(h, s, dt, size, how) {
    const moving = dt > 0 ? s / dt > .035 : h.gait > 0; h.idle = moving ? 0 : h.idle + dt; h.rest = 1; if (moving) return this.pace(h, h.full || this.kind === "orchard" && h.lean < 0 && h.st === "on" ? 6 : 1, s, size);
    if (how === "pick") { if (this.kind === "orchard") { if (h.act !== 24) { this.hold(h, 24, dt); if (h.act !== 24) return; h.ph = 0; } h.ph = (h.ph + dt / 1.25) % 2; h.rest = h.ph < .12 || h.ph > 1.9 ? 1 : 0; return; } if (h.act !== 5) { this.hold(h, 5, dt); return; } h.ph += 2.6 * dt; return; }
    if (how === "tip") { if (h.act !== 54) { this.hold(h, 54, dt); return; } h.ph += 1.6 * dt; return; } this.hold(h, how === "sit" && h.idle > .5 ? 10 : 0, dt);
  }
}
for (const k of ["cross", "pace", "hold"]) Grove.prototype[k] = Gang.prototype[k];

/* every block there is, and the ones that are still there after something was built. The list is made anew only when the town says so */
export class Groves {
  constructor(R) { this.R = R; this.of = new Map(); this.L = []; this.map = null; }
  list() {
    const R = this.R; if (R.yards === this.map && this.ver === (R.ver || 0)) return this.L; this.map = R.yards; this.ver = R.ver || 0; const T = new Map(), L = []; for (const b of R.w.town()) if (KINDS.has(b.type)) { const k = outputKey(b), a = T.get(k); if (a) a.push([b.x, b.y]); else T.set(k, [[b.x, b.y]]); }
    const now = new Map(); for (const [k, tiles] of T) { const y = R.yards?.get(k); if (!y) continue; let g = this.of.get(k); const sig = tiles.length + "/" + y.b.type + "/" + tiles.map((t) => t.join()).join(); if (!g || g.sig !== sig) { g = new Grove(R, y, tiles); g.sig = sig; } g.y = y; now.set(k, g); L.push(g); } this.of = now; return (this.L = L);
  }
}
const kept = new WeakMap();
export function grovesOf(R) { let g = kept.get(R); if (!g) kept.set(R, g = new Groves(R)); return g.list(); }
