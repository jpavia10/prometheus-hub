/* The lumber camp at work, as it is seen from above. fellers.js decides everything: which gang is out, what it brings home and when. This shows what becomes of a trunk once it lies on the landing: it is rolled to the bench with peaveys, sawn
   into lengths with the long saw, and every length is carried to the rack. All of it was the town's from the moment it was unloaded; what has not come to the rack yet is not shown there but where it is (ASIDE, woodkit.js), so all the
   timber that is drawn is all the timber there is. When a trunk comes home before the last is sawn it is cut into fewer lengths, and when there is nothing left to saw they grind their axes, or rest. */
import { Crew, all, ease, mix, since } from "./crewkit.js"; import { stroke, BENCH, SITE, CAMP } from "./bench.js"; import { ASIDE, stretch } from "./woodkit.js";
import { timberOrigin, localRig } from "./milldrive.js"; import { people, outward, inward } from "./sawcrew.js";
const PI = Math.PI, HP = PI / 2, TAU = PI * 2, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, fr = (v) => v - Math.floor(v);
/* Every place comes from the camp's own measures (bench.js: BENCH and SITE; yardstock.js: CAMP). Where a trunk is let down (woodlanding.js, unloading), half its length, and the three places it may wait in; high: how high its middle is there */
const [V0, V1] = SITE.v, [H0, H1] = SITE.h; export const LAND = { u: (SITE.posts[0] + SITE.posts[1]) / 2, v: SITE.land, h: .166, half: .44 }, high = (v) => LAND.h + (LAND.v - v) * (H0 - H1) / (V1 - V0), WAITS = [V0 + .063, V0 + .176, LAND.v];
/* where the lengths fall, and where whoever brings them to the rack stands */ const FALLS = [[BENCH.x + .17, BENCH.z + .16], [BENCH.x + .17, BENCH.z + .28], [BENCH.x + .30, BENCH.z + .22]], RACK = [CAMP.logs.x, CAMP.logs.z - .31 - .115], LANE = V0 - .125;
/* seats on the log at the front, for when there is nothing to do; the grindstone (woodyard.js) */ export const SEATS = [.18, .50, .82].map((k) => [mix(SITE.seat.u[0], SITE.seat.u[1], k), SITE.seat.v]), STONE = SITE.stone;
/* a man at the end of a trunk, and behind it with his peavey */ const END = LAND.half + .09, BACK = .19, SIDE = BENCH.z + .23, REAR = BENCH.z - .23;
const FLOOR = .026;
export class Camp extends Crew {
  constructor(l) {
    super(FLOOR); this.l = l; this.trunks = []; this.log = null; this.lengths = []; this.beat = 0; this.pace = 1; this.busy = false; this.why = "still"; this.told = new Map(); this.saw = 0; this.door = [0, SITE.d * .7];
    this.P = this.man("bench/0", "bearded", BENCH.x, REAR, 0); this.Q = this.man("bench/1", "man", BENCH.x, SIDE, PI); this.D = l > 2 ? this.man("bench/2", "man", BENCH.x - .2, LANE + .09, PI) : null;
  }
  /* logs: what lies there in all, gangs: those of this camp, on: there are people for it */
  tell(q) {
    const first = !this.jobs.length; this.on = q.on; this.door = q.door || this.door; this.pace = clamp(q.pace || 0, .55, 1.4); let came = 0;
    for (const g of q.gangs || []) { const w = this.told.get(g.k); if (w && w.st === "stack" && g.st !== "stack" && w.load > 0) { this.arrive(w.load, w.kind, g.k); came++; } this.told.set(g.k, { st: g.st, load: g.st === "stack" ? g.load || 0 : 0, kind: g.tree ? g.tree.k : w && w.kind }); }
    const G = q.gangs || []; this.why = !q.on ? "still" : G.length && G.every((g) => g.st === "rest" && g.why) ? "full" : "";
    if (first) { if (q.on && q.logs >= 1 && this.why !== "full") { this.log = { a: BENCH.x + .22 - LAND.half * 2, b: BENCH.x + .22, worth: Math.min(q.logs, 48), left: 4 }; this.beat = 2.4; } this.jobs.push(this.bench()); if (this.D) this.jobs.push(this.fetch(this.D)); }
    /* it can never be more than there is: carriers may have come for it */ const L = [this.log, ...this.trunks, ...this.lengths, ...this.men.map((w) => w.load)].filter(Boolean); let n = 0; for (const t of L) n += t.worth; if (n > q.logs + 1e-6) for (const t of L) t.worth *= q.logs / n;
  }
  arrive(worth, kind, gang) { const free = WAITS.find((v) => !this.trunks.some((t) => Math.abs((t.to ?? t.v) - v) < .05)); if (free === undefined) { this.trunks[this.trunks.length - 1].worth += worth; return; } this.trunks.push({ worth, kind: kind || "oak", v: LAND.v, from: LAND.v, to: free, k: free === LAND.v ? 1 : -.45, gang }); }
  aside() { let logs = 0; for (const t of [this.log, ...this.trunks, ...this.lengths, ...this.men.map((w) => w.load)]) if (t) logs += t.worth; return { logs }; }
  go(dt, big) { super.go(dt, big); for (const t of this.trunks) if (t.k < 1 && !t.held) { t.k = Math.min(1, t.k + this.dt / 1.0); t.v = mix(t.from, t.to, ease(t.k)); } for (const p of this.lengths) if (p.k < 1) p.k = Math.min(1, p.k + this.dt / .45); }
  /* ---------- the bench ---------- */
  *bench() { for (;;) { if (this.log) { if (this.log.b - this.log.a < this.log.each * 1.2) { this.drop(this.log.worth, this.log.a, this.log.b); this.log = null; } else yield* this.cut(); } else if (!this.D && this.lengths.length) { /* the last two: one each */ if (this.lengths.length > 1) yield* all(this.bear(this.Q), this.bear(this.P)); else yield* all(this.bear(this.Q), this.tidy(this.P)); } else if (this.trunks.length && this.on) yield* this.roll(); else yield* this.rest([this.P, this.Q]); } }
  *tidy(w) { yield* w.walk(BENCH.x - .10, REAR, { face: .3, pole: "broom" }); for (let t = 0; this.lengths.length || this.Q.load; t += this.dt) { this.brush(w, t); yield; } }
  /* a broom goes to and fro */
  brush(w, t) { const k = this.big, q = t * 3.1, F = w.spot((.185 + .05 * Math.sin(q)) * k, .012 + .02 * Math.max(0, Math.cos(q)) * k), H = w.spot(.040 * k, .215 * k); w.at(mix(F[0], H[0], .6), mix(F[1], H[1], .6), mix(F[2], H[2], .6)); w.pole("broom", F, H); }
  drop(worth, a, b) { const busy = this.lengths.length, [u, v] = FALLS[busy % FALLS.length]; this.lengths.push({ worth, len: b - a, a, u, v, k: 0 }); }
  /* one length: he pushes the log along until enough stands out beyond the blade, and then they draw the saw, turn and turn about */
  *cut() {
    const { P, Q, log } = this; if (!log.each) log.each = (log.b - log.a) / log.left; const out = BENCH.x + log.each, mine = this.D ? null : this.lengths.length ? this.bear(Q) : null;
    yield* all(...[(function* (m) {
      if (log.b < out - .01) { yield* P.way([[Math.min(P.u, log.a - .02), BENCH.z - .20], [log.a - .115, BENCH.z]], { face: HP }); while (log.b < out - 1e-4) { const s = Math.min(out - log.b, .30 * m.dt); log.a += s; log.b += s; P.u = log.a - .115; P.walked += s; P.at(log.a, BENCH.y + .007, BENCH.z, { going: true }); yield; } }
      if (hyp(P.u - BENCH.x, P.v - REAR) > .02) yield* P.way([[BENCH.x - .30, REAR], [BENCH.x, REAR]], { face: 0 }); P.a = 0; })(this), ...(mine ? [mine] : [])]);
    if (hyp(Q.u - BENCH.x, Q.v - SIDE) > .02) yield* all(Q.way([[BENCH.x + .10, SIDE + .09], [BENCH.x, SIDE]], { face: PI }), (function* () { while (hyp(Q.u - BENCH.x, Q.v - SIDE) > .02) { P.be(0); yield; } })()); Q.a = PI; P.a = 0;
    while (this.beat < 9) {
      const here = P.here !== false && Q.here !== false; this.saw = clamp(this.saw + (this.on && here ? 2 : -2) * this.dt, 0, 1); if (!this.on && this.saw <= 0) { yield* this.rest([P, Q]); return; } const was = this.beat; this.beat += this.dt * 1.14 * this.pace * this.saw; if (was < 8 && this.beat >= 8) { log.b = BENCH.x; const w = log.worth / log.left; this.drop(w, BENCH.x, BENCH.x + log.each); log.worth -= w; log.left--; }
      const f = stroke(Math.min(this.beat, 8.999) / 1.14); P.be(27, -(f.phase + 1)); Q.be(27, f.phase + 1); yield;
    }
    this.beat = 0;
  }
  /* a trunk from the landing to the bench: one at each end, with peaveys */
  *roll() {
    const { P, Q } = this, t = this.trunks.reduce((a, b) => b.v < a.v ? b : a); while (t.k < 1) { P.be(0); Q.be(0); yield; } t.held = 1; const u0 = LAND.u, ends = [[P, -1], [Q, 1]];
    yield* all(P.way([[u0 - END - .02, BENCH.z - .02], [u0 - END, t.v + BACK]], { face: PI, pole: "pole" }), Q.way([[u0 + END + .02, LANE], [u0 + END, t.v + BACK]], { face: PI, pole: "pole" })); const v0 = t.v, h0 = high(v0), T = Math.max(1.2, (v0 - BENCH.z) * 3.4);
    const push = (going) => { for (const [w, s] of ends) { w.v = t.v + BACK; w.u = u0 + s * END; lever(w, [u0 + s * (LAND.half - .02), t.h + .030, t.v + .048], going); } }; t.h = h0; yield* this.wait(.3, () => push(false)); for (let k = 0; k < 1; k += this.dt / T) { const q = ease(k), was = t.v; t.v = mix(v0, BENCH.z, q); t.h = mix(h0, BENCH.y, clamp((q - .15) / .75, 0, 1)) + .012 * Math.sin(PI * k); for (const [w] of ends) w.walked += was - t.v; push(true); yield; }
    this.trunks.splice(this.trunks.indexOf(t), 1); /* more of them wait: this one is cut into fewer lengths */ const n = this.trunks.length; this.log = { a: u0 - LAND.half, b: u0 + LAND.half, worth: t.worth, left: n > 1 ? 2 : n ? 3 : 4 }; this.beat = 0;
  }
  /* one length on his shoulder, to the rack */
  *fetch(w) { for (;;) { if (this.lengths.length) yield* this.bear(w); else yield* this.rest([w]); } }
  *bear(w) {
    const p = this.lengths.find((q) => !q.mine); if (!p) return; p.mine = 1; yield* w.walk(p.u + .02, p.v + .15, { face: PI }); if (!this.lengths.includes(p)) return;
    yield* this.wait(1.0, (k) => { if (k > .45 && !w.load) { this.lengths.splice(this.lengths.indexOf(p), 1); w.load = { worth: p.worth }; } w.be(44, k * .80 * TAU, k > .55 ? ["carrylog"] : null); });
    yield* w.way([[BENCH.x, LANE], [SITE.posts[0] + .08, LANE - .01], RACK], { gear: ["carrylog"], face: 0 }); yield* this.wait(.9, (k) => { if (k > .5) w.load = null; w.be(44, (1 - k) * .80 * TAU, k < .45 ? ["carrylog"] : null); }); w.load = null; yield* w.way([[SITE.posts[0] + .08, LANE - .01], [BENCH.x - .2, LANE]]);
  }
  /* ---------- nothing to saw ---------- */
  more(w) { return w === this.D ? this.lengths.length > 0 : this.trunks.length > 0 && this.on || this.lengths.length > 0 && !this.D || !!this.log && this.on; }
  *rest(W) {
    const why = this.why, go = () => this.why !== why || W.some((w) => this.more(w)); if (why === "still") { yield* all(...W.map((w) => (function* (m) { yield* w.walk(w.u, LANE + .09); yield* w.walk(...m.door); w.on = false; while (!go()) yield; w.on = true; })(this))); return; }
    if (why === "full") { yield* all(...W.map((w) => (function* (m) { const [u, v] = SEATS[m.men.indexOf(w)]; yield* w.walk(u, v + .13); yield* w.walk(u, v, { face: 0 }); while (!go()) { w.be(10); yield; } yield* w.walk(u, v + .13); })(this))); return; }
    if (W.length > 1) { /* one turns the grindstone, the other holds an axe to it */ const [A, B] = W, [gu, gv] = STONE; yield* all(A.walk(gu, gv + .185, { face: PI }), B.walk(gu - .185, gv, { face: HP, gear: null })); for (let q = 0; !go(); q += this.dt * 5.2) { A.at(gu + .02, .165 + .030 * Math.sin(q), gv + .095 + .030 * Math.cos(q)); const s = .006 * Math.sin(this.t * 2.1); B.at(gu - .105, .178, gv); B.pole("pole", [gu - .020 + s, .243, gv], [gu - .235 + s, .125, gv]); yield; } return; }
    const [w] = W, spots = [[BENCH.x - .32, LANE + .09, 2.6], [BENCH.x + .14, LANE + .12, -2.7], [SITE.posts[0] + .14, LANE + .09, 2.2]]; for (let r = 0; !go(); r++) { const [u, v, a] = spots[r % 3]; yield* w.walk(u, v, { face: a, pole: "broom" }); for (let t = 0; t < 4.5 && !go(); t += this.dt) { if (r > 3) { w.lean("broom"); yield; continue; } this.brush(w, t); yield; } }
  }
}
/* he has a peavey in both hands, and its point is under what he rolls */
export function lever(w, F, going) { const k = w.crew.big, H = w.spot(.080 * k, .135 * k); w.at(H[0], H[1], H[2], { going }); w.pole("pole", F, [0, 1, 2].map((j) => H[j] + (H[j] - F[j]) * .5)); }

/* ---------- seen ---------- */
const VIEW = new WeakMap();
export const campOf = (y) => VIEW.get(y);
/* this camp's bench, its landing, and whoever is at them. Answers with what is not in the rack yet */
export function campAt(c, T, put, y, o, big = 1) {
  const R = c.realm, b = y.b, gangs = R.fellers ? R.fellers.gangs.filter((g) => g.id === b.id && g.kind === "fell") : null, sig = [o.x, o.z, o.yaw, b.level || 1].join(); let m = VIEW.get(y); const dt = m ? since(m, R) : NaN;
  if (!m || m.sig !== sig || !(dt >= 0)) { VIEW.set(y, m = new Camp(b.level || 1)); m.sig = sig; since(m, R); } const logs = Math.floor(y.goods.logs || 0), pace = gangs && gangs[0] ? gangs[0].pace : R.work > 0 ? 1 : 0, on = R.work > 0 && pace > 0 && (!!gangs || logs > 0 && y.sawTime > 0);
  m.dt = dt >= 0 ? dt : 0; m.tell({ logs, gangs, pace, on, door: y.x === undefined ? null : inward(o, y.x, y.y) }); m.go(m.dt, big); if (!gangs && !on) return m; ASIDE.set(y, { ...m.aside(), at: c.S.time });
  const W = outward(o), rig = localRig(T, o), log = (a, e, h, v) => { const p = W(a, h, v), q = W(e, h, v); stretch(T, "millSpinLog", p[0], p[1], p[2], q[0], q[1], q[2], .92); };
  for (const t of m.trunks) { const h = t.h ?? high(t.v), p = W(LAND.u + LAND.half, h - .052 * LAND.half * 2, t.v); T.push(T.kit("trunk_" + (["oak", "pine", "ash", "yew", "birch"].includes(t.kind) ? t.kind : "oak")), [p[0], p[1], p[2], o.yaw + HP], [0, -.3, 0, LAND.half * 2]); }
  if (m.log) log(m.log.a, m.log.b, BENCH.y, BENCH.z); for (const p of m.lengths) { const k = ease(p.k), u = mix(p.a, p.u - p.len / 2, k); log(u, u + p.len, mix(BENCH.y, FLOOR + .052, k * k), mix(BENCH.z, p.v, k)); }
  people(c, T, put, b.id, m, o, W); const f = stroke(Math.min(m.beat, 8.999) / 1.14), near = m.P.here !== false && m.Q.here !== false && m.P.act === 27, y0 = BENCH.y + BENCH.r + .015; if (near) rig("crossSaw", BENCH.x, y0 - f.depth, BENCH.z + f.slide); else /* it lies across the two trestles meanwhile, or in its cut */ if (m.log && m.beat > 0) rig("crossSaw", BENCH.x, y0 - f.depth, BENCH.z); else rig("crossSaw", BENCH.x + .30, BENCH.y + .037, BENCH.z);
  if (near && m.saw > .3 && f.cutting && Math.abs(f.velocity) > .3) for (let i = 0; i < 4; i++) { const g = fr(m.beat * 3.2 + i / 4), s = Math.sign(f.velocity); rig("sawChip", BENCH.x + (i - 1.5) * .016, y0 - f.depth - .01 - g * g * .20, BENCH.z + s * (.045 + g * .10), 0, 1.15, g * 9); }
  return m;
}
