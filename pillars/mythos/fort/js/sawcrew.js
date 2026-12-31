/* The sawmill at work, as it is seen from above (Joseph, 30 Dec 2026: "log feed, saw motion, workers completing tasks with their own animations"). trades.js decides everything: what is sawn, how fast, and when it stops. This only shows it,
   and never more than is so: a log lies by the saw for every forty timber in the mill's tray (what one batch takes); the saw goes when the batch goes on, and has come as far through the log as the batch has got; and the boards that
   have been sawn but not carried over yet are not in the yard but where they are seen (ASIDE, woodkit.js), so that all the boards that are drawn are all the boards there are.
   Grades 1 to 4: over each pit one man on the log and one under it, who also roll the next one on and lift the boards off. Grade 5: the wheel works the saw, one man sees to the logs, one to the gate and the boards. The rest carry. */
import { Crew, all, ease, mix, since } from "./crewkit.js";
import { train, DRIVE as D, PIT, SKID, STAGE, LOT, deckX, stageX, timberOrigin, localRig } from "./milldrive.js";
import { driveMill, millDeck } from "./milliron.js"; import { ASIDE, stretch } from "./woodkit.js"; import { DEEP } from "./yardkit.js"; import { glide } from "./gait.js";
const PI = Math.PI, HP = PI / 2, TAU = PI * 2, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, fr = (v) => v - Math.floor(v);
/* what one batch takes, and so what one log is worth (trades.js, RECIPE.sawmill) */ export const WORTH = 40;
/* Everything has its place from the building's own measures (milldrive.js: PIT, SKID, STAGE, LOT); only what a body needs is a number of its own here: how far it stands from the end of a log (END), from the planks of the pit (CLEAR), and from what
   it takes up (ARMS). FRONT: along the edge of the plot */
export { PIT, STAGE }; export const GROUND = .025, STROKE = .060; const END = PIT.half + .09, FAR = PIT.half + .14, CLEAR = PIT.v + PIT.edge + .04, ARMS = .185, FRONT = LOT.d / 2 - .025, RAIL = D.line, TOP = PIT.h + PIT.r;
/* where the logs lie on the deck, the next one first: three on the skids, two on those, one on top. A new one comes from behind */
const onSkid = (v) => { const [v0, h0] = SKID.back, [v1, h1] = SKID.front; return h0 + (h1 - h0) * (v - v0) / (v1 - v0) + SKID.thick / 2 + PIT.r - .004; }, THICK = PIT.r * 2 + .005, NEXT = SKID.front[0] - .070;
const SLOTS = [[0, 0], [1, 0], [2, 0], [.5, 1], [1.5, 1], [1, 2]].map(([k, up]) => { const v = NEXT - k * THICK; return [v, onSkid(v) + up * PIT.r * 1.8]; }), REAR = [SKID.back[0] - .142, onSkid(SKID.back[0]) + .01];
const slotAt = (i) => SLOTS[Math.min(i, SLOTS.length - 1)];
const none = () => ({ beams: 0, planks: 0 }), many = (o) => (o ? (o.beams || 0) + (o.planks || 0) : 0);
/* n boards as they lie on one another where a log was: [kind, along, across, up] of each. The beams undermost */
export function bundle(o) {
  const L = []; let y = 0; for (const [g, w, h, c] of [["beams", .0215, .0206, 6], ["planks", .0325, .0148, 4]]) { const n = Math.floor((o[g] || 0) + 1e-6); if (!n) continue; for (let i = 0; i < n; i++) { const k = i >> 1; L.push([g, (i & 1 ? .23 : -.23), (k % c - (c - 1) / 2) * w, y + Math.floor(k / c) * h]); } y += Math.ceil(Math.ceil(n / 2) / c) * h; } return L;
}
export const tall = (o) => { let y = 0; for (const [g, h, c] of [["beams", .0206, 6], ["planks", .0148, 4]]) y += Math.ceil(Math.ceil((o[g] || 0) / 2) / c) * h; return y; };

export class Mill extends Crew {
  constructor(l) {
    super(GROUND); this.l = l; this.n = 0; this.k = 0; this.turn = 0; this.run = null; this.running = false; this.why = "still"; this.quiet = 9; this.spb = 24; this.lay = [-LOT.w * .38, LOT.d / 3]; this.door = [0, LOT.d * .7]; this.dust = 0; const X = deckX(l), Y = stageX(l);
    this.pits = X.map((x, i) => ({ i, x, sx: Y[i], log: null, owed: [], deck: [], stage: none(), dir: i & 1 ? -1 : 1, w: 0, ph: i * PI, saw: null })); const P = this.pits;
    if (l > 4) { /* the drive: how far round it is, how fast (1: at work), how far the gate is up, where the carriage stands */ Object.assign(this, { spin: 0, speed: 0, gate: 0, car: 1 }); P[0].A = this.man("0", "bearded", X[0] + PIT.half + .07, NEXT - .225, 0); P[0].B = this.man("1", "man", D.crank - .10, FRONT, PI); }
    else for (const p of P) { p.A = this.man(`saw${p.i}0`, "bearded", p.x - END, CLEAR, 0); p.B = this.man(`saw${p.i}1`, "man", p.x - PIT.half * .65, CLEAR, 0); }
    this.porters = Array.from({ length: l > 2 ? 2 : 1 }, (_, i) => this.man("bear" + i, i ? "man" : "bearded", P[P.length - 1].sx + (i ? .32 : -.32), FRONT, PI));
  }
  /* he looks this way for the first time, or again after a while: everybody is where his work would have him by now */
  begin() {
    for (const p of this.pits) { p.stage = none(); p.w = p.log && this.busy(p) ? 1 : 0; if (p.log) p.log.cut = clamp(p.log.cut, 0, .96); } this.stock(true); this.jobs = []; const go = this.running;
    if (this.l > 4) { this.speed = this.gate = go ? 1 : 0; const p = this.pits[0]; this.car = p.log ? p.log.cut : 0; this.jobs.push(this.wheel(p)); }
    else for (const p of this.pits) { p.saw = null; if (p.log) { const s = this.sawU(p), A = p.A, B = p.B; A.u = s + p.dir * .077; A.v = PIT.v; A.h = TOP; B.u = s + p.dir * .075; B.v = PIT.v + .014; B.h = .012; A.a = B.a = -p.dir * HP; } this.jobs.push(this.pit(p)); }
    this.porters.forEach((w, i) => this.jobs.push(this.carry(w, i)));
  }
  /* what trades.js has to say. run: the batch, t: how far it has got, pace: how fast it goes, why it doesn't, logs: what lies in the tray, lay: where the yard is */
  tell(q) {
    const first = !this.jobs.length, { run } = q; this.lay = q.lay || this.lay; this.door = q.door || this.door; const going = !!run && q.pace > 0 && q.why !== "full"; if (q.pace > 0 && run) this.spb = run.T / q.pace;
    /* between two batches nobody lays down his tools */ this.quiet = going ? 0 : this.quiet + this.dt; if (going || first) this.running = going; else if (this.quiet > .45) this.running = false; this.why = going ? "" : !(q.pace > 0) ? "still" : q.why === "wait" ? "wait" : q.why ? "full" : this.why || "wait"; this.logs = Math.floor((q.logs || 0) / WORTH + 1e-6);
    if (run !== this.run) { if (this.run) this.finished(this.run.out); if (run) this.begun(first ? clamp(q.t / run.T, 0, 1) : 0, q.goods || {}); this.run = run || null; } this.k = run ? clamp(q.t / run.T, 0, 1) : 0; if (first) this.begin(); this.stock();
  }
  /* A batch begins, and with it one log, at the pit whose turn it is. Where there are two pits each takes its time over it, twice as long as a batch lasts, so that both saws go: what the first half has made is the mill's already, and is
     reckoned as lying where it still is, in the log. batch: the one it belongs to, end: by when it should be through */
  begun(k, goods) {
    const P = this.pits, two = P.length > 1, put = (log, now) => { const p = P[this.turn++ % P.length]; if (now) p.log = log; else { if (p.owed.length) p.owed.shift(); p.owed.push(log); } }, cut = (v) => clamp((v - .24) / .76, 0, 1);
    if (this.jobs.length) { put({ batch: this.n + 1, end: this.n + (two ? 2 : 1), cut: 0, boards: null }); return; }
    if (two) { const b = Math.min(WORTH / 2, goods.beams || 0), q = Math.min(WORTH - b, goods.planks || 0); put({ batch: this.n, end: this.n + 1, cut: cut(.5 + k / 2), boards: { beams: Math.floor(b), planks: Math.floor(q) } }, true); } put({ batch: this.n + 1, end: this.n + (two ? 2 : 1), cut: cut(two ? k / 2 : k), boards: null }, true);
  }
  /* and ends: what it has made lies where the log lies, until it is carried over */
  finished(out) { this.n++; for (const p of this.pits) for (const o of [p.log, ...p.owed]) if (o && o.batch === this.n) { o.boards = { beams: out.beams || 0, planks: out.planks || 0 }; return; } }
  /* is there reason to go on at this pit? While the mill works, and until a log is through whose batch has been made */
  busy(p) { return p.log ? this.running || !!p.log.boards && this.why !== "still" : p.owed.length > 0 && (this.running || !!p.owed[0].boards && this.why !== "still"); }
  /* the logs on the deck: those of the batches that have begun, then those that wait. A new one is rolled in from the back */
  stock(now) {
    const P = this.pits; for (const p of P) { let want = p.owed.length; for (let i = 0; i < this.logs; i++) if ((this.turn + i) % P.length === p.i) want++; want = Math.min(want, SLOTS.length); while (p.deck.length > want) p.deck.pop(); while (p.deck.length < want) { const [v, h] = now ? slotAt(p.deck.length) : REAR; p.deck.push({ v, h }); }
      p.deck.forEach((g, i) => { const [v, h] = slotAt(i), d = hyp(v - g.v, h - g.h), s = .42 * this.dt; if (d <= s) { g.v = v; g.h = h; } else { g.v += (v - g.v) / d * s; g.h += (h - g.h) / d * s; } }); }
  }
  /* what has been sawn and is not in the yard yet */
  aside() { const o = none(), add = (q) => { if (q) for (const g in o) o[g] += q[g] || 0; }; for (const p of this.pits) { add(p.log && p.log.boards); for (const q of p.owed) add(q.boards); add(p.stage); } for (const w of this.porters) add(w.load); return o; }
  /* carriers may have come for some of it already: there are never more boards about than the mill has */
  trim(goods) { const o = this.aside(); for (const g in o) { let over = o[g] - (goods[g] || 0); if (over < .5) continue; for (const q of [...this.pits.map((p) => p.stage), ...this.pits.map((p) => p.log && p.log.boards), ...this.porters.map((w) => w.load)]) if (q && over > 0) { const k = Math.min(over, q[g] || 0); q[g] -= k; over -= k; } } }
  sawU(p) { return p.x + p.dir * PIT.run * (2 * p.log.cut - 1); }
  /* how fast the cut has to go on to be through when the batch is */
  haste(log, most) { return clamp((1 - log.cut) / Math.max((log.end - this.n - this.k) * this.spb, .3), .02, most); }

  /* ---------- over the pit ---------- */
  *pit(p) { for (;;) { if (p.log && p.log.cut >= 1) yield* this.off(p); else if (p.log && (this.busy(p) || p.w > 0)) yield* this.saw(p); else if (!p.log && this.busy(p)) yield* this.load(p); else yield* this.rest(p); } }
  /* pull and pull: the one above draws it up, the one below draws it down, and it bites on the way down */
  *saw(p) {
    const { A, B } = p, d = p.dir, top = TOP, a = -d * HP, s0 = this.sawU(p);
    if (hyp(A.u - s0 - d * .077, A.v - PIT.v) > .03 || A.h < TOP - .08 || hyp(B.u - s0 - d * .075, B.v - PIT.v) > .04) yield* all(this.climb(p, s0 + d * .077), this.under(p, s0 + d * .075)); A.a = B.a = a; let idle = 0, take = p.saw ? 0 : 1; const from = p.saw;
    while (p.log.cut < 1) {
      const here = A.here !== false && B.here !== false, men = !(A.off || B.off); const go = this.busy(p); idle = go ? 0 : idle + this.dt; p.w = clamp(p.w + (go && here && take >= 1 ? 1.6 : -1.3) * this.dt, 0, 1); if (!go && p.w <= 0 && idle > 1.2) return; take = Math.min(1, take + this.dt / .5);
      p.ph += this.dt * TAU * .92 * p.w; if (go && (p.w > 0 || !men)) p.log.cut = Math.min(1, p.log.cut + this.dt * this.haste(p.log, .21) * (men ? p.w * (1 - .85 * Math.cos(p.ph)) : 1));
      const u = this.sawU(p), y = PIT.h + .006 + STROKE * Math.sin(p.ph), q = ease(take); p.saw = { u: from ? mix(from.u, u, q) : u, v: from ? mix(from.v, PIT.v, q) : PIT.v, y: from ? mix(from.y, y, q) : y, d };
      A.u = u + d * .077; A.h = top; A.v = PIT.v; B.u = u + d * .075; B.v = PIT.v + .010; B.h = .012; if (q >= 1) { A.at(u, y + .216, PIT.v); B.at(u, y - .154, PIT.v); } else { A.be(0); B.be(0); } yield;
    }
    p.w = 0;
  }
  *climb(p, u) { const { A } = p, side = Math.sign(A.u - p.x) || 1; if (A.h < TOP / 2) { yield* A.walk(p.x + side * FAR, PIT.v + .02); yield* A.walk(p.x + side * (PIT.half - .03), PIT.v, { h: TOP, pace: .7 }); } yield* A.walk(u, PIT.v, { h: TOP, pace: .7 }); }
  *under(p, u) { const { B } = p; if (B.v < CLEAR - .10 && Math.abs(B.u - p.x) > .3) yield* B.walk(p.x + Math.sign(B.u - p.x) * END, CLEAR); yield* B.walk(u, CLEAR); yield* B.walk(u, PIT.v + .010, { h: .012 }); }
  /* through it. They take the boards between them, one at each end, and set them down in front */
  *off(p) {
    const { A, B, log } = p, d = p.dir; yield* all(this.down(p, d), this.out(p, -d)); while (!log.boards) { A.be(0); B.be(0); yield; } log.at = { v: PIT.v, h: PIT.h - .045 };
    A.a = -d * HP; B.a = d * HP; const v0 = PIT.v, h0 = log.at.h, h1 = STAGE.h + tall(p.stage), grab = (going) => { for (const w of [A, B]) { w.v = log.at.v; w.at(w.u - Math.sign(w.u - p.x) * .060, log.at.h + .004, w.v, { going }); } };
    yield* this.wait(.35, () => grab(false)); for (let k = 0; k < 1; k += this.dt / 1.15) { const q = ease(k); log.at.v = mix(v0, STAGE.v, q); log.at.h = mix(h0 + .02 * Math.sin(PI * k), h1, q); const s = Math.abs(STAGE.v - v0) * this.dt / 1.15; A.walked += s; B.walked += s; grab(true); yield; }
    for (const g in p.stage) p.stage[g] += log.boards[g]; p.log = null; p.dir = -d;
  }
  *down(p, s) { const { A } = p, u = p.x + s * (END + .03), from = p.saw ? { ...p.saw } : null; if (A.h > TOP / 2) { const t0 = this.t; const G = A.walk(u, PIT.v, { pace: .8 }); for (;;) { const e = G.next().done; if (from) { const q = ease((this.t - t0) / .55); p.saw = { d: from.d, u: mix(from.u, p.x + s * (PIT.half + .01), q), v: mix(from.v, PIT.v - .15, q), y: mix(from.y, .19, q) }; } if (e) break; yield; } if (from) p.saw = { d: from.d, u: p.x + s * (PIT.half + .01), v: PIT.v - .15, y: .19 }; } else yield* A.walk(u, PIT.v); }
  *out(p, s) { const { B } = p, u = p.x + s * (END + .03); if (Math.abs(B.u - p.x) < PIT.half + .04) { yield* B.walk(B.u, CLEAR); yield* B.walk(u, CLEAR); } yield* B.walk(u, PIT.v); }
  /* the next one: a peavey at each end, and it is rolled from the deck onto the trestles; then a knock on the dog, and up */
  *load(p) {
    const { A, B } = p, sa = Math.sign(A.u - p.x) || 1; const ends = [[A, sa], [B, -sa]]; yield* all(...ends.map(([w, s]) => w.way([[p.x + s * FAR, PIT.v + .04], [p.x + s * END, NEXT - .20]], { face: 0, pole: "pole" }))); while (this.coming(p)) { A.lean(); B.lean(); yield; } if (!p.owed.length) return;
    const g = p.deck.shift() || { v: SLOTS[0][0], h: SLOTS[0][1] }, log = p.owed.shift(); log.at = { v: g.v, h: g.h, u: p.x }; p.log = log; log.rolling = 1; const v0 = g.v, h0 = g.h;
    const push = (going) => { for (const [w, s] of ends) { w.v = log.at.v - .20; w.u = p.x + s * END; const H = w.spot(.085, .130), F = [p.x + s * (PIT.half - .03), log.at.h + .035, log.at.v - .050]; w.at(H[0], H[1], H[2], { going }); w.pole("pole", F, [H[0] + (H[0] - F[0]) * .55, H[1] + (H[1] - F[1]) * .55, H[2] + (H[2] - F[2]) * .55]); } };
    yield* this.wait(.35, () => push(false)); for (let k = 0; k < 1; k += this.dt / 1.1) { const q = ease(k); log.at.v = mix(v0, PIT.v, q); log.at.h = mix(h0, PIT.h, q) + .018 * Math.sin(PI * k); for (const [w] of ends) w.walked += (PIT.v - v0) * this.dt / 1.1; push(true); yield; } log.at = null; log.rolling = 0;
    p.dir = -sa; const v1 = CLEAR - .04; yield* all(this.climb(p, this.sawU(p) + p.dir * .077), (function* (m) { yield* B.walk(p.x - sa * END, v1, { face: sa * HP }); yield* m.wait(.7, (t) => B.be(32, t * TAU, ["hammer"])); yield* m.under(p, m.sawU(p) + p.dir * .075); })(this));
  }
  /* the next one is still rolling down the skids */ coming(p) { const g = p.deck[0]; return !!g && hyp(g.v - SLOTS[0][0], g.h - SLOTS[0][1]) > .008; }
  /* nothing to do. With a log on the trestles he sits down on it; without one they stand by the empty deck. When the mill is shut they go home */
  *rest(p) {
    const { A, B } = p, idle = () => !this.busy(p), why = this.why; if (why === "still") return yield* all(this.home(A, idle), this.home(B, idle)); const s = Math.sign(A.u - p.x) || 1;
    const above = p.log && A.h > TOP / 2, sit = p.log && !above;
    yield* all(
      (function* (m) { if (above) yield* A.walk(p.x + s * .20, PIT.v + .012, { h: TOP, face: 0, pace: .6 }); else if (sit) { yield* A.walk(p.x + s * FAR, PIT.v); yield* A.walk(p.x + s * PIT.half * .65, PIT.v + .012, { h: TOP, face: 0, pace: .6 }); } else yield* A.walk(p.x + s * FAR, CLEAR - .04, { face: 0, pole: "pole" }); const h = A.h; for (let t = 0; idle() && m.why === why; t += m.dt) { if (p.log) { A.h = h - .052 * ease(t / .5); A.be(10); } else A.lean(); yield; } A.h = h; })(this),
      (function* (m) { if (B.v < CLEAR - .10 && Math.abs(B.u - p.x) < PIT.half + .04) yield* B.walk(B.u, CLEAR); yield* B.walk(p.x - s * PIT.half * (p.log ? .48 : .65), p.log ? CLEAR : STAGE.v, { face: .25 * s }); while (idle() && m.why === why) { B.be(many(p.stage) || p.log ? 0 : 10); yield; } })(this));
  }
  *home(w, idle) { yield* w.walk(w.u, Math.max(w.v, FRONT - .07), { h: GROUND }); yield* w.walk(...this.door); w.on = false; while (idle() && this.why === "still") yield; w.on = true; }

  /* ---------- the boards, on somebody's shoulder ---------- */
  *carry(w, i) { const last = this.pits[this.pits.length - 1]; for (let r = i; ; r++) { const p = this.pits.length > 1 ? [this.pits[i % 2], this.pits[1 - i % 2]].find((q) => many(q.stage) > 0) : many(last.stage) > 0 ? last : null; if (p) yield* this.bear(w, p, i); else if (this.why === "still" && !this.running) yield* this.home(w, () => !this.running && !this.pits.some((q) => many(q.stage))); else yield* this.sweep(w, i, r); } }
  *bear(w, p, i) {
    yield* w.walk(p.sx + (i & 1 ? .17 : -.17), STAGE.v + ARMS, { face: PI }); const g = p.stage.beams > 0 ? "beams" : "planks", n = Math.min(p.stage[g], this.l < 3 ? 20 : 40); if (!(n > 0)) return; const gear = [g === "beams" ? "carrybeam" : "carryplank"];
    yield* this.wait(1.05, (k) => { if (k > .45 && !w.load) { const m = Math.min(n, p.stage[g]); p.stage[g] -= m; w.load = { ...none(), [g]: m }; } w.be(44, k * .80 * TAU, k > .62 ? gear : null); });
    const [lu, lv] = this.lay, v0 = STAGE.v + .12, d = hyp(p.sx - lu, v0 - lv) || 1, r = (DEEP + .14) / 2 + .14, u = lu + (p.sx - lu) / d * r, v = lv + (v0 - lv) / d * r; yield* w.walk(u, v, { gear, face: Math.atan2(lu - u, lv - v) }); yield* this.wait(.95, (k) => { if (k > .5) w.load = null; w.be(44, (1 - k) * .80 * TAU, k < .42 ? gear : null); }); w.load = null;
  }
  /* sawdust. When there are no logs to come he goes on for a while, and then he leans on his broom */
  *sweep(w, i, r) {
    const X = this.pits[(r >> 1) % this.pits.length].x, spots = this.l > 4 ? [[D.crank - .42, FRONT, -2.2], [D.crank + .26, FRONT - .07, 2.6], [D.crank + .70, STAGE.v, -2.4]] : [[X + .24, CLEAR + .04, 2.7], [X - .30, CLEAR + .03, -2.6], [X + .52, CLEAR + .03, -2.2]], [u, v, a] = spots[(r + i) % spots.length], busy = () => this.pits.some((q) => many(q.stage) > 0) || this.why === "still" && !this.running, k = this.big;
    yield* w.walk(u, v, { face: a, pole: "broom" }); const tired = !this.running && r > 3;
    for (let t = 0; t < (tired ? 7 : 4.2) && !busy(); t += this.dt) { if (tired) { w.lean("broom"); yield; continue; } const q = t * 3.1, z = (.185 + .050 * Math.sin(q)) * k, x = .02 * Math.sin(q * .5) * k, F = w.spot(z, .012 + .020 * Math.max(0, Math.cos(q)) * k, x), H = w.spot(.040 * k, .215 * k), at = [0, 1, 2].map((j) => mix(F[j], H[j], .60)); w.at(at[0], at[1], at[2]); w.pole("broom", F, H); yield; }
  }

  /* ---------- the wheel ---------- */
  /* where whoever sees to the logs waits: at the end of the deck */ side(p) { return [p.x + PIT.half + .07, NEXT - .225]; }
  *wheel(p) { const { A, B } = p; this.jobs.push(this.drive()); for (;;) { if (p.log && p.log.cut >= 1) yield* this.draw(p); else if (p.log) yield* this.feed(p); else if (this.busy(p)) yield* this.dogs(p); else yield* this.wait4(p); void A; void B; } }
  /* the water is let on and shut off; the wheel takes a while to get going and longer to come to rest, and the saw goes with it */
  *drive() { for (;;) { this.gate = clamp(this.gate + (this.running || this.busy(this.pits[0]) ? 1.4 : -1.4) * this.dt, 0, 1); this.speed = this.speed + clamp((this.gate > .5 ? 1 : 0) - this.speed, -.36 * this.dt, .75 * this.dt); this.spin += this.dt * TAU * 1.45 * this.speed; yield; } }
  /* he sees to the gate: it goes by a long lever at the front */
  levered(w) { const b = [D.crank - .10, .020, FRONT - .075], k = this.big, q = ease(this.gate), top = [b[0], .205 * k, b[2] + mix(.025, -.020, q)]; w.a = PI; w.at(mix(b[0], top[0], .8), mix(b[1], top[1], .8), mix(b[2], top[2], .8)); w.pole("pole", b, top); }
  *feed(p) {
    const { A, B, log } = p; let rest = 0;
    yield* all(B.walk(D.crank - .10, FRONT, { face: PI }), A.walk(...this.side(p), { face: -.7, pole: "pole" }));
    while (log.cut < 1) { const go = this.busy(p); rest = go ? 0 : rest + this.dt; if (go || this.speed > .3) log.cut = Math.min(go ? 1 : .995, log.cut + this.dt * this.haste(log, .34) * this.speed * (1 - .5 * Math.cos(this.spin))); this.car = log.cut; if (rest > 3 && this.why === "still") { yield* all(this.home(A, () => !this.running), this.home(B, () => !this.running)); return; } A.lean(); this.levered(B); yield; }
  }
  /* the boards are drawn off to the side with a hook, and the carriage runs back for the next */
  *draw(p) {
    const { A, B, log } = p; const u0 = D.crank - .5 * D.travel; while (!log.boards) { this.levered(B); yield; } yield* B.walk(p.sx + .10, STAGE.v + .22, { face: PI, pole: "pole" }); log.at = { u: u0, v: RAIL, h: D.bed - .045 }; const h0 = log.at.h, h1 = STAGE.h + tall(p.stage);
    for (let k = 0; k < 1; k += this.dt / 1.05) { const a = ease(k / .4), q = ease((k - .3) / .7); log.at.u = mix(u0, p.sx, a); log.at.v = mix(RAIL, STAGE.v, q); log.at.h = mix(h0, h1, q * q); const H = B.spot(.070, .125), F = [log.at.u + .20, log.at.h + .07, log.at.v + .05]; B.at(...H); B.pole("pole", F, [H[0] * 1.35 - F[0] * .35, H[1] * 1.35 - F[1] * .35, H[2] * 1.35 - F[2] * .35]); if (k > .5) this.car = Math.max(0, this.car - this.dt / .8); A.lean(); yield; }
    for (const g in p.stage) p.stage[g] += log.boards[g]; p.log = null; while (this.car > 0) { this.car = Math.max(0, this.car - this.dt / .8); A.lean(); B.be(0); yield; }
  }
  *dogs(p) {
    const { A, B } = p; const G = (function* (m) { yield* B.walk(D.crank - .10, FRONT, { face: PI }); for (;;) { m.levered(B); yield; } })(this); { const C = all(A.walk(...this.side(p), { face: -.7, pole: "pole" }), (function* (m) { while (m.car > 0) { m.car = Math.max(0, m.car - m.dt / .8); yield; } })(this)); while (!C.next().done) { G.next(); yield; } } while (this.coming(p)) { A.lean(); G.next(); yield; } if (!p.owed.length) return;
    const g = p.deck.shift() || { v: SLOTS[0][0], h: SLOTS[0][1] }, log = p.owed.shift(), u1 = D.crank + .5 * D.travel; log.at = { u: p.x, v: g.v, h: g.h }; p.log = log; log.rolling = 1; const { v: v0, h: h0 } = g; A.a = 0;
    for (let k = 0; k < 1; k += this.dt / .95) { const q = ease(k); log.at.u = mix(p.x, u1, q); log.at.v = mix(v0, RAIL, q); log.at.h = mix(h0, D.bed + .002, q) + .016 * Math.sin(PI * k); A.u = log.at.u + PIT.half + .07; A.v = log.at.v - .21; A.walked += (RAIL - v0) * this.dt / .95; const H = A.spot(.085, .130), F = [log.at.u + PIT.half - .03, log.at.h + .035, log.at.v - .05]; A.at(H[0], H[1], H[2], { going: true }); A.pole("pole", F, [0, 1, 2].map((j) => H[j] * 1.55 - F[j] * .55)); G.next(); yield; }
    log.at = null; log.rolling = 0; this.car = 0;
  }
  *wait4(p) { const { A, B } = p, why = this.why, idle = () => !this.busy(p); if (why === "still") return yield* all(this.home(A, idle), this.home(B, idle)); yield* all(A.walk(...this.side(p), { face: -.7, pole: "pole" }), B.walk(D.crank - .10, FRONT, { face: PI })); while (idle() && this.why === why) { this.car = Math.max(0, this.car - this.dt / .8); A.lean(); this.levered(B); yield; } }
}

/* ---------- seen ---------- */
const COATS = [[.20, .135, .045], [.075, .10, .045], [.16, .055, .035], [.12, .075, .04]], TOOL = { pole: "millSpinPole", broom: "millSpinBroom" }, SEEN = new WeakMap();
/* a crew is drawn: its men, and what is in their hands. When the town deals out its work anew everybody who still belongs here keeps the place he has */
export function people(c, T, put, id, crew, o, W, names) {
  const R = c.realm; crew.men.forEach((w, i) => { if (!w.on) { w.here = false; return; } const role = names ? names(w) : `${id}/${w.role}`, mine = w.man, man = c.part(role, (p) => p === mine && (p.w === id || !p.w), (p) => p.w === id && !crew.men.some((v) => v !== w && v.man === p), (p) => !p.w && R.people.age(p) >= 16); if (man === null || man === undefined) { w.off = true; w.here = false; w.man = null; return; } w.off = false; w.man = man; const [x, h, z] = W(w.u, w.h, w.v), key = man || w, q = c.who && c.who.get(key);
    /* he is still on his way to where his work begins: until he is there his tools lie still */ w.here = !q || q.seen < 0 || !q.way && hyp(q.x - x, q.y - z) < .09; put(w.who, x, z, h, o.yaw + w.a, w.act, w.ph, fr(i * .377 + .13), COATS[i % 4], w.gear, 1, man || null, key);
    if (w.tool && w.here) { const a = W(...w.tool.a), b = W(...w.tool.b); stretch(T, TOOL[w.tool.kind], a[0], a[1], a[2], b[0], b[1], b[2], 1); } });
}
/* where a yard is that stands in the town, told in the measure of the plot of o */
export const inward = (o, x, z) => { const C = Math.cos(o.yaw), S = Math.sin(o.yaw), dx = x - o.x, dz = z - o.z; return [C * dx - S * dz, S * dx + C * dz]; };
export const outward = (o) => { const C = Math.cos(o.yaw), S = Math.sin(o.yaw); return (u, y, v) => [o.x + C * u + S * v, o.h + y, o.z + C * v - S * u]; };
/* every sawmill that is on the picture */
export function milling(c, T, put, shown, big) {
  const S = c.S, L = c.L, R = c.realm, Q = R.trades; for (const y of Q.yards()) {
    const b = y.b; if (b.type !== "sawmill" || !b.foot || S.sites && S.sites.hides(b.x, b.y)) continue; const o = timberOrigin(b, L); if (!o || !shown(S.project(o.x, o.h, o.z), 3 * S.cam.z)) continue; const l = b.level || 1, sig = [o.x, o.z, o.yaw, l].join(); let m = SEEN.get(y); const dt = m ? since(m, R) : NaN;
    if (!m || m.sig !== sig || !(dt >= 0)) { SEEN.set(y, m = new Mill(l)); m.sig = sig; since(m, R); } const at = S.sites && S.sites.yards && S.sites.yards.spots.get(b.id), g = y.run && glide(y.run, R); m.dt = dt >= 0 ? dt : 0;
    m.tell({ run: y.run, t: g ? g.t : 0, pace: Q.pace(y), why: y.why, logs: y.tray && y.tray.logs, goods: y.goods, door: inward(o, y.x, y.y), lay: at ? inward(o, at.x, at.z) : null }); m.go(m.dt, big); m.trim(y.goods); ASIDE.set(y, { ...m.aside(), at: S.time }); paint(m, c, T, put, b, o, y);
  }
}
function paint(m, c, T, put, b, o, y) {
  const rig = localRig(T, o), W = outward(o), log = (name, u0, u1, h, v) => { const p = W(u0, h, v), q = W(u1, h, v); stretch(T, name, p[0], p[1], p[2], q[0], q[1], q[2], 1); }, lot = (g, u, h, v) => { for (const [k, x, z, up] of bundle(g)) rig(k === "beams" ? "s_balk" : "s_board", u + x, h + up, v + z, 0, 1, HP); }, H = PIT.half;
  people(c, T, put, b.id, m, o, W); /* what is less than a log lies under the eaves, piece by piece */ millDeck(rig, { tray: { logs: (y.tray && y.tray.logs || 0) % WORTH } });
  const [cu, cv] = [D.crank, RAIL]; for (const p of m.pits) {
    for (const g of p.deck) log("millSpinLog", p.x - H, p.x + H, g.h, g.v); lot(p.stage, p.sx, STAGE.h, STAGE.v); const q = p.log;
    if (q && q.rolling) log("millSpinLog", q.at.u - H, q.at.u + H, q.at.h, q.at.v); else if (q && q.at && q.boards) lot(q.boards, q.at.u ?? p.x, q.at.h, q.at.v);
    else if (q && m.l > 4) { /* what is left of the blade is sawn */ const x = cu + (.5 - q.cut) * D.travel, a = x - H, e = x + H; if (cu > a + .004) log("millSpinBoards", a, Math.min(cu, e), D.bed, cv); if (e > cu + .004) log("millSpinLog", cu, e, D.bed, cv); }
    else if (q) { const s = m.sawU(p), a = p.x - p.dir * H, e = p.x + p.dir * H, w = q.cut >= 1 ? e : q.cut <= 0 ? a : s; if (Math.abs(w - a) > .004) log("millSpinBoards", a, w, PIT.h, PIT.v); if (Math.abs(e - w) > .004) log("millSpinLog", w, e, PIT.h, PIT.v); }
    if (p.saw) { rig("pitsaw", p.saw.u, p.saw.y, p.saw.v, 0, 1, p.saw.d > 0 ? 0 : PI); if (p.w > .2 && Math.cos(p.ph) < .1) for (let i = 0; i < 6; i++) { const f = fr(p.ph / PI + i / 6 + .13 * p.i); rig("sawChip", p.saw.u - p.dir * (.012 + .05 * f) + .02 * Math.sin(i * 5), PIT.h - .05 - f * f * (PIT.h - .10), PIT.v + .05 * Math.sin(i * 3.3) * (.4 + f), 0, 1.15, i + 6 * f); } }
  }
  if (m.l > 4) { const p = m.pits[0], t = train(m.spin); driveMill(rig, m.run, m.gate > .5, { ...t, gate: m.gate, carriage: cu + (.5 - m.car) * D.travel, biting: m.speed > .15 && !!p.log && !p.log.rolling && p.log.cut > .01 && p.log.cut < 1 && Math.sin(m.spin) > -.1 }); }
}
