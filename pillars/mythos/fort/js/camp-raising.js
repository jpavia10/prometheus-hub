/* How nine people unload three wagons and set up their camp by hand (Joseph, 31 Dec 2026: the tents "grew instead of being built", and the unloading and the stockpile "does not exist").
   One clock, in seconds since the last wagon stood still, says where everybody is, what he has in his hands, what is still on the wagons, what lies on the stacks and how far every tent, rope and stone has got.
   All of it is worked out once, from nothing but what the wagons carry: the same load gives the same minute, whether the game counts it in tenths of a second or jumps, and a reload goes on where it was.
   Nothing here draws (opening-arrival-gl.js, camp-gl.js) and nothing here owns goods (opening-founding.js books every event of this plan in its ledger).
   Places are in tiles from the middle of the camp, x to the east and y to the south; a yaw of 0 looks south. */
import { PERSON } from "./ruler.js";
const hyp = Math.hypot, PI = Math.PI, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const WALK = 1.1, LADEN = 1.05; /* tiles a second, empty-handed and with a load */

/* ---------- the plan of the ground ---------- */
export const RING = .158, BANNER = [.52, -.70], TORCHES = [[-.56, -.50], [.80, -.10]];
/* side: where its canvas is laid out before it is drawn over the ridge */
/* Everything is measured by a grown person (ruler.js). A tent is for three sleepers, its ridge not quite one and a half times as high as they are; the middle one is the founder's, a little larger and better made than the others, with the
   banner by its door (Joseph, 31 Dec 2026, 21:28). w, l, h: how wide, how long and how high */
export const TENTS = [{ x: -1.14, y: -.66, yaw: .72, side: 1, w: .58, l: .68, h: 1.40 * PERSON }, { x: -.02, y: -1.28, yaw: .03, side: 1, w: .74, l: .84, h: 1.68 * PERSON, own: 1 }, { x: 1.13, y: -.72, yaw: -.66, side: 1, w: .58, l: .68, h: 1.40 * PERSON }];
/* where the wagons stop: turned away from the camp, so that their tails are to the stacks. len: half of it */
export const PARK = [{ x: 1.04, y: 2.36, yaw: .74, len: .49 }, { x: -.14, y: 2.24, yaw: .80, len: .35 }, { x: -1.18, y: 2.20, yaw: .84, len: .35 }];
/* The stockpile, a row of staked places on trodden earth. x: the middle of each; c, r: how many lie side by side and how many behind one another; u, v, h: how much room one takes, and how high. one: how many units a thing that is seen stands for */
export const ROW = { y: 1.02, d: .25, x0: -1.50, x1: 1.60, pass: [-1.02, -.74] };
export const BAYS = {
  logs: { x: 1.045, c: 20, r: 1, u: .0215, v: .45, h: .0205, kit: "ys_log" }, beams: { x: 1.435, c: 11, r: 1, u: .0215, v: .45, h: .0206, kit: "ys_beam" },
  planks: { x: .675, c: 6, r: 1, u: .0325, v: .45, h: .0148, kit: "ys_plank" }, firewood: { x: .43, c: 5, r: 2, u: .0305, v: .215, h: .0262, kit: "ys_billet" },
  food: { x: .075, c: 4, r: 3, u: .108, v: .125, h: .078, kit: "camp_sack", one: 10 }, gold: { x: -.235, y: 1.10, c: 1, r: 2, u: .09, v: .14, h: .052, kit: "p_coffer", one: 25 },
  iron: { x: -.375, y: 1.10, c: 4, r: 3, u: .037, v: .078, h: .021, kit: "p_iron" }, stone: { x: -1.26, c: 5, r: 5, u: .070, v: .088, h: .046, kit: "p_stone" },
  /* nobody brought any, but a town without a warehouse may come to have some */
  brick: { x: -1.64, c: 4, r: 8, u: .037, v: .055, h: .0176, kit: "ys_brick" }, ashlar: { x: -1.86, c: 4, r: 6, u: .052, v: .078, h: .029, kit: "yard_ashlar" },
};
/* the boards on edge between them, two high: sixteen of the planks they brought */
export const KERBS = [1.58, 1.288, .800, .548, .325, -.72, -1.045, -1.475];
/* the sheet over the food and the tools: front posts and back posts */
export const SHED = { x0: -.66, x1: .30, y0: .755, y1: 1.275, back: 1.03 * PERSON, front: 1.24 * PERSON };
/* where everybody is once it is done: x, y, which way he looks, what he does, and who the figure is */
const sit = (a, who, act = 10) => [Math.sin(a) * .47, Math.cos(a) * .47, a + PI, act, who];
export const SEATS = [sit(.5, "man"), sit(1.35, "bearded"), sit(2.5, "woman"), sit(-1.9, "farmer"), sit(-.6, "woman", 0), [.02, 1.56, PI, 0, "man"], [-.72, 2.36, 2.2, 11, "bearded"], [.50, -.50, -2.2, 0, "woman"], [.84, .42, -1.9, 11, "farmer"]];
/* How they come. w: beside which wagon; v, u: how far before its middle and how far to the right of it he walks; step: how long his stride is; way: he has one of his own. The eighth goes ahead with the banner, two lead horses by
   the bridle, one leads the last wagon and looks back for it, the two dwarves push that one where the ground is soft, and the oldest rides */
export const MARCH = [
  { w: 0, v: 1.10, u: -.34, step: 1 }, { w: 1, v: .98, u: .33, step: 1.06 }, { w: 2, v: -.56, u: .11, step: .95, push: 1 }, { w: 1, v: -.12, u: .43, step: .92 }, { w: 0, v: -.16, u: .46, step: 1.03 },
  { w: 2, v: .98, u: -.33, step: 1.02, back: 1 }, { w: 2, v: -.56, u: -.11, step: .97, push: 1 }, { w: 1, v: .245, u: .0, step: 1, ride: .190 }, { w: 0, v: 1.9, u: 0, step: 1, way: 1 },
];
export const LEADER = [BANNER[0] - .30, BANNER[1] + .16]; /* where he stands with it and calls the others in */

const turn = (x, y, yaw, u, v) => [x + Math.cos(yaw) * u + Math.sin(yaw) * v, y - Math.sin(yaw) * u + Math.cos(yaw) * v];
export const atTent = (k, u, v) => turn(TENTS[k].x, TENTS[k].y, TENTS[k].yaw, u, v);
export const atWagon = (w, u, v) => turn(PARK[w].x, PARK[w].y, PARK[w].yaw, u, v);
export const face = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);

/* ---------- where each piece lies ---------- */
/* the k-th thing in its place on the stack: x, y and how high. Layer by layer, and every other layer of sacks lies in the hollows of the one below */
export function onStack(g, k) {
  const b = BAYS[g], n = b.c * b.r, l = Math.floor(k / n), j = k % n, c = j % b.c, r = Math.floor(j / b.c), off = g === "food" && l % 2 ? .45 : 0;
  return [b.x + (c - (b.c - 1) / 2 + (c < b.c - 1 ? off : 0)) * b.u, (b.y ?? ROW.y) + (r - (b.r - 1) / 2) * b.v, .009 + l * b.h];
}
/* and on its wagon: across, along (the horses are at +) and how high */
const BED = .135, TOPS = 20;
export function onWagon(w, g, k, load = {}) {
  if (w === 0) {
    const logs = Math.max(0, (load.logs || 0) - TOPS), under = BED + Math.ceil(logs / 28) * .0205, lay = (c, u, h, x, y0, i) => [x + (i % c - (c - 1) / 2) * u, (Math.floor(i / c) % 2 - .5) * .455, y0 + Math.floor(i / (c * 2)) * h];
    if (g === "beams") return lay(7, .0215, .0206, -.077, under, k);
    if (g === "planks") return lay(4, .0325, .0148, .084, under, k);
    if (k < logs) return lay(14, .0215, .0205, 0, BED, k);
    /* the last that were put on lie across the top, and come off first */
    const i = k - logs; return [(i % 10 - 4.5) * .0250, (i / 10 | 0) * .46 - .23, under + Math.max(Math.ceil((load.beams || 0) / 14) * .0206, Math.ceil((load.planks || 0) / 8) * .0148)];
  }
  if (g === "food") return [(k % 2 - .5) * .122, -.20 + Math.floor(k / 2) % 4 * .118, .112 + Math.floor(k / 8) * .078];
  if (g === "firewood") return [(k % 7 - 3) * .0290, -.235, .190 + Math.floor(k / 7) * .0262];
  if (g === "gold") return [.055, .215, .112 + k * .05];
  if (g === "iron") return [-.055 + (k % 4 - 1.5) * .037, .215, .112 + Math.floor(k / 4) * .021];
  return [(k % 3 - 1) * .078, -.245 + Math.floor(k / 3) % 6 * .070, .112 + Math.floor(k / 18) * .046];
}

/* ---------- ways round what stands there ---------- */
const box = (x, y, yaw, w, l) => ({ x, y, c: Math.cos(yaw), s: Math.sin(yaw), w: w / 2, l: l / 2 });
const SOLID = [...TENTS.map((t) => box(t.x, t.y, t.yaw, t.w, t.l)), box((ROW.x1 + ROW.pass[1]) / 2, ROW.y, 0, ROW.x1 - ROW.pass[1], .56), box((ROW.x0 + ROW.pass[0]) / 2, ROW.y, 0, ROW.pass[0] - ROW.x0, .56), box(0, 0, 0, .36, .36),
  ...PARK.map((p) => box(p.x + Math.sin(p.yaw) * .30, p.y + Math.cos(p.yaw) * .30, p.yaw, .34, p.len * 2 + .60))];
/* does the straight way from a to b go through it */
const hits = (q, a, b, m = .005) => {
  const P = (p) => { const x = p[0] - q.x, y = p[1] - q.y; return [x * q.c - y * q.s, x * q.s + y * q.c]; }, [x0, y0] = P(a), [x1, y1] = P(b), W = q.w - m, L = q.l - m; let t0 = 0, t1 = 1;
  for (const [o, d, h] of [[x0, x1 - x0, W], [y0, y1 - y0, L]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(o) >= h) return false; continue; } const u = (-h - o) / d, v = (h - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t1 > t0;
};
const clear = (a, b) => !SOLID.some((q) => hits(q, a, b)), G = .125;
const NODES = SOLID.flatMap((q) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => { const u = i * (q.w + G), v = j * (q.l + G); return [q.x + u * q.c + v * q.s, q.y - u * q.s + v * q.c]; })).filter((p) => !SOLID.some((q) => hits(q, p, [p[0] + 1e-4, p[1] + 1e-4], -.06)));
let SEEN = null;
export function route(a, b) {
  if (clear(a, b)) return [a, b];
  SEEN ||= NODES.map((p) => NODES.map((q) => (p !== q && clear(p, q) ? hyp(p[0] - q[0], p[1] - q[1]) : 0)));
  const n = NODES.length, D = NODES.map((p) => (clear(a, p) ? hyp(p[0] - a[0], p[1] - a[1]) : 1e9)), from = D.map(() => -1), done = D.map(() => false), last = NODES.map((p) => (clear(p, b) ? hyp(p[0] - b[0], p[1] - b[1]) : 1e9));
  for (;;) { let k = -1; for (let i = 0; i < n; i++) if (!done[i] && D[i] < 1e9 && (k < 0 || D[i] < D[k])) k = i; if (k < 0) break; done[k] = true; for (let i = 0; i < n; i++) if (SEEN[k][i] && D[k] + SEEN[k][i] < D[i]) { D[i] = D[k] + SEEN[k][i]; from[i] = k; } }
  let k = -1; for (let i = 0; i < n; i++) if (D[i] + last[i] < 1e8 && (k < 0 || D[i] + last[i] < D[k] + last[k])) k = i; if (k < 0) return [a, b];
  const P = [b]; for (; k >= 0; k = from[k]) P.unshift(NODES[k]); return [a, ...P];
}
const long = (P) => { let L = 0; for (let i = 1; i < P.length; i++) L += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
export const along = (P, s) => { for (let i = 1; i < P.length; i++) { const l = hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s <= l || i === P.length - 1) { const k = l ? clamp(s / l) : 0; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]; } s -= l; } return P[0]; };

/* ---------- the minute itself ---------- */
/* Who works with whom: people of one height carry between them. The last has nobody, and sees to the fire */
export const PAIRS = [[0, 4], [1, 5], [2, 6], [3, 7]], LONE = 8;
/* what he does, as the figures know it (army-gl.js) */
const STAND = 0, CALL = 11, PULL = 30, KNEEL = 20, TAP = 29, STRIKE = 32, TAKE = 55, PUT = 57, HAND = 58, PUSH = 19, DIG = 5, CARRY = 6, GO = 1;
const FLY = .22; /* how long a piece is on its way from where it lay into his hands, and out of them */

class Day {
  constructor(loads) {
    Object.assign(this, { loads, L: Array.from({ length: 9 }, () => []), t: Array(9).fill(0), p: [], f: [], E: [], C: [], P: {}, tail: [0, 0, 0], turn: [0, 0, 0], trips: 0 });
    /* they stand where they walked */
    MARCH.forEach((m, i) => { this.p.push(m.way ? LEADER : atWagon(m.w, m.ride ? .30 : m.u, m.v)); this.f[i] = m.way ? -2.2 : PARK[m.w].yaw; });
  }
  /* ---- one man ---- */
  act(i, T, act, o = {}) { if (T <= 1e-6) return this; const f = o.face ?? this.f[i]; this.L[i].push({ t0: this.t[i], t1: this.t[i] + T, p: this.p[i], f0: this.f[i], f, act, rate: o.rate || 0, once: o.once || 0, gear: o.gear || null }); this.f[i] = f; this.t[i] += T; return this; }
  go(i, to, o = {}) {
    const P = route(this.p[i], to), L = long(P), v = o.v || WALK; if (L < .012) return this;
    this.L[i].push({ t0: this.t[i], t1: this.t[i] + L / v, P, L, f0: this.f[i], act: o.act || GO, gear: o.gear || null, f: o.face }); const a = along(P, L - .04); this.f[i] = o.face ?? face(a, to); this.p[i] = to; this.t[i] += L / v; return this;
  }
  /* a few steps on which something hangs: he looks at it all the while, and how long they take is given */
  lean(i, a, b, T, f, act = CARRY) { this.L[i].push({ t0: this.t[i], t1: this.t[i] + T, P: [a, b], L: hyp(b[0] - a[0], b[1] - a[1]), f0: this.f[i], f, act, slow: 1 }); this.p[i] = b; this.f[i] = f; this.t[i] += T; return this; }
  till(i, t, act = STAND, o = {}) { if (t > this.t[i] + 1e-6) this.act(i, t - this.t[i], act, { rate: 2, ...o }); return this; }
  meet(a) { const t = Math.max(...a.map((i) => this.t[i])); for (const i of a) this.till(i, t); return t; }
  /* ---- goods ---- */
  count(k, g, t) { let n = k === "yard" ? 0 : this.loads[k][g] || 0; for (const e of this.E) if (e.t <= t + 1e-9 && e.g === g && e.at === k) n += e.n; return n; }
  ev(t, at, g, n, by, what) { this.E.push({ t, at, g, n, by, what }); }
  part(id, k, t0, t1 = t0) { (this.P[id] ||= {})[k] = [t0, t1]; }
  load(a, how, from, t, more = {}) { const c = { a, g: "", n: 1, how, from, t0: t, t1: t + FLY, t2: 1e9, t3: 1e9, ...more }; this.C.push(c); return c; }
  lands(c, t, to) { c.t3 = t; c.t2 = Math.max(c.t1, t - FLY); c.to = to; return t; }
  /* nobody takes from a tail while another is at it */
  turnAt(w, a, T) { const t = Math.max(this.tail[w], ...a.map((i) => this.t[i])); this.tail[w] = t + T; for (const i of a) this.till(i, t); return t; }
  /* He (or the two of them) takes n of a good off a wagon or a stack. Returns what they carry */
  take(a, src, g, n, how, o = {}) {
    const T = o.T || (a.length > 1 ? .72 : .50), t = typeof src === "number" ? this.turnAt(src, a, .16) : this.meet(a);
    for (const i of a) this.act(i, T, TAKE, { once: 1, face: o.face }); this.ev(t + T * .34, src, g, -n, a[0], src === "yard" ? "draw" : "take"); return this.load(a, how, src, t + T * .34, { g, n });
  }
  /* and lets it down. to: "yard", or a list of places [x, y, height, yaw] where the pieces are built in */
  put(a, c, to, o = {}) { const T = o.T || .46, t = this.meet(a), at = this.lands(c, t + T * .56, to); for (const i of a) this.act(i, T, PUT, { once: 1, face: o.face }); this.ev(at, to === "yard" ? "yard" : "use", c.g, c.n, a[0], to === "yard" ? "put" : "use"); return at; }

  /* ---- unloading ---- */
  behind(w, k = 0) { return atWagon(w, k * .105, -PARK[w].len - .12); }
  front(g, k = 0) { return [BAYS[g].x + k * .12, ROW.y + .40]; }
  /* four can be at one tail: two behind it and one at each corner */
  spot(w) { const k = this.turn[w] = (this.turn[w] + 1) % 4, e = k % 2 ? 1 : -1; return k < 2 ? [this.behind(w, e * .9), PARK[w].yaw] : [atWagon(w, e * (w ? .27 : .31), -PARK[w].len + .07), PARK[w].yaw - e * PI / 2]; }
  /* one man and as much as he can hold */
  trip(i, w, g, n, how) { const [at, f] = this.spot(w); this.go(i, at); const c = this.take([i], w, g, n, how, { face: f }); this.go(i, this.front(g, [-.8, .5, -.2, .9][this.trips++ % 4] * Math.min(1, BAYS[g].c * BAYS[g].u / .24)), { v: LADEN, act: CARRY }); this.put([i], c, "yard", { face: PI }); }
  /* two men and a bundle between them: the first goes ahead, the other follows at the length of it */
both(who, w, g, n, how) { this.lift(who, w, g, n, how); this.bring(who, (k) => this.front(g, k)); this.put(who, this.C[this.C.length - 1], "yard", { face: PI, T: .6 }); }
  lift([a, b], src, g, n, how) { const yard = src === "yard", at = (k) => (yard ? this.front(g, k) : this.behind(src, k)); this.go(a, at(-1)); this.go(b, at(1)); return this.take([a, b], src, g, n, how, { face: yard ? PI : PARK[src].yaw }); }
  bring([a, b], to) { this.go(a, to(-1), { v: LADEN, act: CARRY }); this.act(b, .36, STAND, { rate: 2 }); this.go(b, to(1), { v: LADEN, act: CARRY }); }
}

/* How much is taken at a time, and how it is held: what Joseph set for a pair of hands (HAND_CAP, haul.js) holds here too. Two stones, four boards, a sack; a pole or two on a shoulder; and a beam never by one person alone.
   Nothing is taken from under something else */
export const LOTS = { logs: 2, beams: 3, planks: 4, stone: 2, food: 1, firewood: 6, iron: 2, gold: 1 }; const HOW = { logs: "shoulder", beams: "bundle", stone: "arms", planks: "shoulder", food: "sack", firewood: "arms", iron: "arms", gold: "arms" };
const UNIT = (g) => BAYS[g].one || 1, EACH = [[0, "logs"], [0, "planks"], [1, "food"], [1, "firewood"], [2, "stone"], [2, "iron"], [2, "gold"]];

export function raisingPlan(loads) {
  const D = new Day(loads), t = D.t, left = loads.map((l) => ({ ...l })), held = {}; /* left: nobody has been sent for it yet; held: kept back on the stacks for somebody */
  const open = (w, g) => left[w]?.[g] > 0 && !(w === 0 && g === "logs" && loads[0].logs - left[0].logs >= TOPS && (left[0].beams > 0 || left[0].planks > 0));
  const grab = (w, g) => { const n = Math.min(left[w][g], LOTS[g] * UNIT(g)); left[w][g] -= n; return n; };
  const lies = (g, n, at) => D.count("yard", g, at) - (held[g] || 0) >= n, keep = (g, n) => { held[g] = (held[g] || 0) + n; }, fetched = (g, n) => { held[g] -= n; };
  const beams = (who) => { if (!open(0, "beams")) return false; D.both(who, 0, "beams", grab(0, "beams"), HOW.beams); return true; };
  /* each goes where most is left to carry, so that the three wagons are empty at about the same time */
  const single = (i, list = EACH) => { const L = list.filter(([w, g]) => open(w, g)).sort((a, b) => left[b[0]][b[1]] / LOTS[b[1]] / UNIT(b[1]) - left[a[0]][a[1]] / LOTS[a[1]] / UNIT(a[1])); if (!L.length) return false; const [w, g] = L[0]; D.trip(i, w, g, grab(w, g), HOW[g]); return true; };
  const [A, B, C, E] = PAIRS;

  /* ---- a tent, by two of them. First its canvas, off the wagon ---- */
  const roll = (m, k) => {
    const s = TENTS[k].side, u = s * (TENTS[k].w / 2 + .27); D.go(m, D.behind(1, m % 2 ? .8 : -.8)); const at = D.turnAt(1, [m], .7), c = D.load([m], "roll", 1, at + .3, { roll: k }); D.act(m, .9, TAKE, { once: 1, face: PARK[1].yaw }); D.part("rolls", k, c.t0);
    D.go(m, atTent(k, u, -TENTS[k].l / 2 - .16), { v: LADEN, act: CARRY }); D.part("tent" + k, "roll", D.lands(c, t[m] + .45, [[...atTent(k, u, -TENTS[k].l / 2), .03, TENTS[k].yaw]])); D.act(m, .8, PUT, { once: 1, face: TENTS[k].yaw });
  };
  const FOOT = (q) => 2 * q.h - .45; /* where the middle of a post lies: its head at the ridge, the rest of it beyond the hole */
  const tent = ([a, b], k) => {
    const q = TENTS[k], s = q.side, w = q.w / 2, l = q.l / 2, at = (u, v) => atTent(k, u, v), yaw = (u, v) => q.yaw + Math.atan2(u, v), P = (n, t0, t1) => D.part("tent" + k, n, t0, t1);
    /* two beams for the posts and two poles for the ridge, off the stack */
    { const c = D.lift([a, b], "yard", "beams", 2, "bundle"); fetched("beams", 2); D.bring([a, b], (e) => at(-s * .54, e * .16)); P("beams", D.put([a, b], c, [-1, 1].map((z) => [...at(-s * (FOOT(q) / 2), z * (l - .02)), .011, q.yaw + PI / 2]), { face: yaw(s, 0), T: .7 })); }
    { D.go(b, D.front("logs")); const c = D.take([b], "yard", "logs", 2, "shoulder", { face: PI }); fetched("logs", 2);
      /* meanwhile the other digs the two holes for their feet */
      for (const z of [-1, 1]) { D.go(a, at(-s * .17, z * (l + .02))); const t0 = t[a]; D.act(a, 1.05, DIG, { rate: 6, face: yaw(s, 0), gear: ["hoe"] }); P(z < 0 ? "hole0" : "hole1", t0 + .2, t[a]); }
      D.go(b, at(-s * .56, 0), { v: LADEN, act: CARRY }); P("logs", D.put([b], c, [-1, 1].map((z) => [...at(-s * (q.h - .006), z * (l - .205)), .022, q.yaw]), { face: yaw(s, 0) })); }
    /* they are lashed together as they lie */
    D.go(a, at(-s * .53, -l + .02)); D.go(b, at(-s * .53, l - .02)); let T0 = D.meet([a, b]); for (const m of [a, b]) D.act(m, 1.5, KNEEL, { once: 1, face: yaw(s, 0) }); P("lash", T0 + .3, T0 + 1.2);
    /* and stood up: a man at each post, who walks in under it */
    T0 = t[a]; for (const [m, e] of [[a, -1], [b, 1]]) D.lean(m, at(-s * .53, e * (l - .02)), at(-s * .12, e * (l + .03)), 2.1, yaw(s, 0)); P("raise", T0, T0 + 2.1);
    /* one holds it, the other rolls out the canvas along its foot */
    D.go(a, at(s * (w + .27), -l - .10)); T0 = t[a]; D.lean(a, D.p[a], at(s * (w + .27), l - .06), 1.9, yaw(0, 1), PUSH); P("unroll", T0, T0 + 1.9); D.till(b, t[a] + .1, HAND, { rate: 2.2, face: yaw(0, -1) });
    /* two lines go over the ridge, and they haul it across from the far side */
    D.go(a, at(-s * (w + .34), -l * .62)); D.go(b, at(-s * (w + .34), l * .62)); T0 = D.meet([a, b]); for (const m of [a, b]) D.act(m, 2.9, PULL, { rate: 5.2, face: yaw(s, 0) }); P("lines", T0, T0 + 2.9); P("pull", T0 + .35, T0 + 2.8);
    /* pegs: three on a side, and one for the line at each end */
    const peg = (m, n, u, v, du, dv) => { D.go(m, at(u + du, v + dv)); const t0 = t[m]; D.act(m, .82, TAP, { rate: 2 * PI / .41, face: yaw(-du, -dv), gear: ["hammer"] }); P(n, t0 + .12, t0 + .78); };
    for (const [m, e, o] of [[a, -s, 0], [b, s, 3]]) for (let i = 0; i < 3; i++) peg(m, "peg" + (o + i), e * (w + .03), (m === a ? 1 : -1) * (i - 1) * (l - .05), e * .15, 0);
    peg(a, "guy1", 0, l + .30, .15, .03); peg(b, "guy0", 0, -l - .30, -.15, -.03);
    /* and the door is tied back */
    D.go(a, at(.15, l + .13)); D.go(b, at(-.15, l + .13)); for (const [m, n] of [[a, "door1"], [b, "door0"]]) { T0 = t[m]; D.act(m, 1.25, HAND, { rate: 4, face: yaw(0, -1) }); P(n, T0 + .2, T0 + 1.15); }
  };

  /* ---- the sheet over the food and the tools: the wagon's own cover ---- */
  const hood = ([a, b]) => { D.go(a, atWagon(1, -.25, -.20)); D.go(b, atWagon(1, .25, -.20)); const T0 = D.meet([a, b]); for (const [m, e] of [[a, -1], [b, 1]]) D.lean(m, D.p[m], atWagon(1, e * .25, .20), 2, PARK[1].yaw - e * PI / 2); D.part("hood", "back", T0 + .1, T0 + 1.9); };
  const shed = ([a, b]) => {
    const post = [[SHED.x0, SHED.y0], [SHED.x1, SHED.y0], [SHED.x0, SHED.y1], [SHED.x1, SHED.y1]];
    for (const [m, e] of [[a, 0], [b, 1]]) {
      D.go(m, D.front("logs", e ? .5 : -.5)); const c = D.take([m], "yard", "logs", 2, "shoulder", { face: PI }), dx = e ? .15 : -.15; fetched("logs", 2); c.drops = [];
      for (const j of [0, 1]) { const [X, Y] = post[e + j * 2], n = "post" + (e + j * 2); D.go(m, [X + dx, Y + (j ? .17 : -.17)], { v: LADEN, act: CARRY }); const t0 = t[m], f = face(D.p[m], [X, Y]); D.act(m, .5, HAND, { rate: 3, face: f }); D.act(m, 1.5, STRIKE, { rate: 2 * PI / .5, face: f, gear: ["hammer"] }); D.ev(t0 + .15, "use", "logs", 1, m, "use"); D.part("shed", n, t0 + .15, t[m]); c.drops.push(t0 + .15); }
      D.lands(c, c.drops[1], "built");
    }
    /* the cover lies folded on the wagon's fore end */
    D.go(a, atWagon(1, -.26, .20)); let t0 = t[a]; const c = D.load([a], "roll", 1, t0 + .3, { roll: "hood" }); D.act(a, .9, TAKE, { once: 1, face: PARK[1].yaw + PI / 2 }); D.part("hood", "off", c.t0); D.go(a, [SHED.x0 + .48, SHED.y0 - .20], { v: LADEN, act: CARRY }); D.part("shed", "roll", D.lands(c, t[a] + .45, [[(SHED.x0 + SHED.x1) / 2, SHED.y0 - .06, .03, PI / 2]])); D.act(a, .8, PUT, { once: 1, face: 0 });
    D.go(b, [SHED.x1 - .10, SHED.y1 + .30]); D.go(a, [SHED.x0 + .10, SHED.y1 + .30]); t0 = D.meet([a, b]); for (const m of [a, b]) D.act(m, 2.5, PULL, { rate: 5.2, face: PI }); D.part("shed", "lines", t0, t0 + 2.5); D.part("shed", "pull", t0 + .3, t0 + 2.4);
    for (const [m, x, n] of [[a, SHED.x0, "tie0"], [b, SHED.x1, "tie1"]]) { D.go(m, [x, SHED.y1 + .14]); t0 = t[m]; D.act(m, .9, HAND, { rate: 4, face: PI }); D.part("shed", n, t0, t[m]); }
  };
  /* ---- the boards that divide the stacks: each carries four, twice, and knocks two in at a time ---- */
  const boards = ([a, b], k) => {
    left[0].planks -= 8; for (const [m, e] of [[a, 0], [b, 1]]) {
      D.go(m, D.behind(0, e ? .8 : -.8)); const c = D.take([m], 0, "planks", 4, "shoulder", { face: PARK[0].yaw }); c.drops = [];
      for (const j of [0, 1]) { const i = k * 4 + e * 2 + j; D.go(m, [KERBS[i], ROW.y + .41], { v: LADEN, act: CARRY }); const t0 = t[m], at = t0 + .35; D.act(m, .62, PUT, { once: 1, face: PI }); D.ev(at, "use", "planks", 2, m, "use"); D.part("kerbs", i, at); c.drops.push(at, at); D.act(m, .9, TAP, { rate: 2 * PI / .45, face: PI, gear: ["hammer"] }); D.part("kerbs", "s" + i, t0 + .7, t[m]); } D.lands(c, c.drops[3], "built");
    }
  };
  /* ---- the fire: eight stones off the stack, two at a time, and dead wood from the edge of the clearing ---- */
  const ring = (m, k) => {
    D.go(m, D.front("stone", .6)); const c = D.take([m], "yard", "stone", 2, "arms", { face: PI }), a = PI + (k * 2 + .5) * PI / 4; fetched("stone", 2); c.drops = []; D.go(m, [Math.sin(a) * .31, Math.cos(a) * .31], { v: LADEN, act: CARRY });
    for (const j of [0, 1]) { const t0 = t[m], at = t0 + .37; D.act(m, .66, PUT, { once: 1, face: a + PI }); D.ev(at, "use", "stone", 1, m, "use"); D.part("fire", "stone" + (k * 2 + j), at); c.drops.push(at); } D.lands(c, c.drops[1], "built");
  };
  const sticks = (m) => {
    let c = null; for (let j = 0; j < 3; j++) { D.go(m, [-2.05 - .12 * j, .05 + .24 * j], { act: j ? CARRY : GO }); D.act(m, .75, TAKE, { once: 1 }); c ||= D.load([m], "sticks", "ground", t[m] - .4, { parts: [] }); c.parts.push(t[m] - .4); }
    D.go(m, [-.31, .02], { v: LADEN, act: CARRY }); c.drops = []; for (let j = 0; j < 3; j++) { const at = t[m] + .38; D.act(m, .7, PUT, { once: 1, face: PI / 2 }); D.part("fire", "wood" + j, at); c.drops.push(at); } D.lands(c, c.drops[2], "built");
  };
  const light = (m) => { D.go(m, [-.28, .10]); const t0 = t[m]; D.act(m, 2.6, KNEEL, { once: 1, face: face([-.28, .10], [0, 0]) }); D.part("fire", "smoke", t0 + .9, t0 + 1.7); D.part("fire", "lit", t0 + 1.7, t0 + 2.6); };
  /* ---- the torches they came with, and their banner ---- */
  const torch = (m, k) => {
    const [x, y] = TORCHES[k]; D.go(m, D.behind(1, k ? .8 : -.8)); const at = D.turnAt(1, [m], .5), c = D.load([m], "torch", 1, at + .3); D.act(m, .7, TAKE, { once: 1, face: PARK[1].yaw }); D.part("torches", "off" + k, at + .3); D.go(m, [x + .02, y + .15], { v: LADEN, act: CARRY });
    const t0 = t[m]; D.act(m, .5, HAND, { rate: 3, face: PI }); D.lands(c, t0 + .3, [[x, y, 0, 0]]); D.act(m, 1.1, STRIKE, { rate: 2 * PI / .55, face: PI, gear: ["hammer"] }); D.part("torches", "in" + k, t0 + .3, t[m]); const t1 = t[m]; D.act(m, .9, HAND, { rate: 4, face: PI }); D.part("torches", "lit" + k, t1 + .6, t[m]);
  };
  /* one digs the hole; he who carried it all the way puts its foot in and walks it up */
  const banner = (m, n) => {
    const [x, y] = BANNER; D.go(n, [x + .16, y + .10]); const t0 = t[n]; D.act(n, 2.2, DIG, { rate: 5, face: face([.16, .10], [0, 0]), gear: ["hoe"] }); D.part("banner", "hole", t0 + .3, t[n]);
    D.till(m, t0 + .5, CALL, { rate: 2.1 }); D.go(m, [x - .33, y + .02], { act: CARRY }); D.till(m, t[n], STAND, { face: PI / 2 }); const T0 = D.meet([m, n]); D.part("banner", "set", T0, T0 + .5); D.part("banner", "up", T0 + .5, T0 + 2.3); D.act(m, .5, CARRY, { face: PI / 2, rate: .01 }); D.lean(m, [x - .33, y + .02], [x - .13, y + .02], 1.8, PI / 2);
    D.act(n, 2.3, KNEEL, { once: 1, face: -PI / 2 }); D.part("banner", "fast", T0 + 2.3, T0 + 3.6); D.act(m, 1.3, HAND, { rate: 2, face: PI / 2 }); D.act(n, 1.3, STRIKE, { rate: 2 * PI / .5, face: -PI / 2, gear: ["hammer"] });
  };

  /* ---- who does what, in which order. While a job has to wait for something, they unload ---- */
  const frame = (w, at) => lies("beams", 2, at) && lies("logs", 2, at), book = () => { keep("beams", 2); keep("logs", 2); };
  const pool = (who) => who === A && beams(who) || who.map((i) => single(i)).some(Boolean) || who.length > 1 && beams(who);
  const job = (fn, when, pre) => ({ fn, when, pre }), Q = new Map([
    [A, [job(() => beams(A)), job(() => boards(A, 0)), job(() => beams(A)), job(() => boards(A, 1)), job(() => beams(A))]],
    [B, [job(() => { for (const i of B) single(i, [[0, "logs"]]); }), job(() => { for (const i of B) single(i, [[2, "stone"]]); }), job(() => { for (const i of B) single(i, [[0, "logs"]]); })]],
    [C, [job(() => hood(C)), job(() => { roll(C[0], 0); roll(C[1], 1); }), job(() => tent(C, 0), frame, book), job(() => tent(C, 2), frame, book)]],
    [[E[0], E[1], LONE], [job(() => { banner(LONE, E[0]); roll(E[1], 2); })]],
  ]), rest = new Map([
    [E, [job(() => tent(E, 1), frame, book), job(() => shed(E), (w, at) => lies("logs", 4, at), () => keep("logs", 4)), job(() => { torch(E[0], 0); torch(E[1], 1); }, (w, at) => at > 62)]],
    [[LONE], [...[0, 1, 2, 3].map((k) => job(() => ring(LONE, k), (w, at) => lies("stone", 2, at), () => keep("stone", 2))), job(() => sticks(LONE))]],
  ]);
  const live = new Set(Q.keys()); let guard = 0;
  while (live.size && guard++ < 4000) {
    let who = null, at = 1e9; for (const w of live) { const q = Math.max(...w.map((i) => t[i])); if (q < at) { at = q; who = w; } }
    const L = Q.get(who); if (L.length && (!L[0].when || L[0].when(who, at))) { const j = L.shift(); j.pre?.(); j.fn(); if (!L.length && who.length === 3) { live.delete(who); for (const [w, q] of rest) { Q.set(w, q); live.add(w); } } continue; }
    if (pool(who)) continue; if (!L.length) { live.delete(who); continue; }
    for (const i of who) D.act(i, .3, STAND, { rate: 2 });
  }
  /* the fire is lit when everything is in its place, and they sit down to it */
  const done = Math.max(...t.slice(0, 8)); D.till(LONE, done - 2.2); light(LONE); let end = 0; SEATS.forEach(([x, y, f, act], i) => { D.go(i, [x, y]); D.act(i, .5, act === CALL ? STAND : act, { face: f, rate: 1 }); end = Math.max(end, t[i]); }); SEATS.forEach(([, , , act], i) => D.till(i, end, act === CALL ? STAND : act, { rate: 1 }));

  /* every event in its order, with what there was before it: so the top piece goes first, and a new one comes to lie on top */
  const Ev = D.E.sort((a, b) => a.t - b.t || a.n - b.n), now = { yard: {} }; loads.forEach((l, w) => { now[w] = { ...l }; });
  for (const e of Ev) { const o = now[e.at]; if (!o) continue; e.was = o[e.g] || 0; o[e.g] = e.was + e.n; }
  for (const c of D.C) { if (!c.g) continue; const a = Ev.find((e) => e.t === c.t0 && e.g === c.g && e.by === c.a[0] && e.n < 0), b = c.to === "yard" && Ev.find((e) => e.t === c.t3 && e.g === c.g && e.by === c.a[0] && e.n > 0); c.was = a ? a.was : 0; c.lands = b ? b.was : 0; }
  const unloaded = Math.max(0, ...Ev.filter((e) => e.what === "put").map((e) => e.t)), first = Math.min(end, ...TENTS.map((_, k) => D.P["tent" + k]?.roll?.[0] ?? end));
  return { T: end, unloaded, first, people: D.L, events: Ev, carried: D.C.sort((a, b) => a.t0 - b.t0), parts: D.P, loads };
}

/* ---------- a moment of it ---------- */
/* what is where, by the plan: on the wagons, in hands, on the stacks, and built in */
export function goodsAt(plan, t) { const o = { wagons: plan.loads.map((l) => ({ ...l })), yard: {}, hands: {}, used: {} }; for (const e of plan.events) { if (e.t > t + 1e-9) break; const at = typeof e.at === "number" ? o.wagons[e.at] : e.at === "yard" ? o.yard : o.used; at[e.g] = (at[e.g] || 0) + e.n; o.hands[e.g] = (o.hands[e.g] || 0) - e.n; } return o; }
/* how far a stage of a part is: 0 not begun, 1 done */
export const stage = (plan, id, k, t) => { const q = plan.parts[id]?.[k]; return !q ? 0 : t >= q[1] ? 1 : t <= q[0] ? 0 : (t - q[0]) / (q[1] - q[0]); };
const mix2 = (a, b, k) => a + (b - a) * k, near = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };
export function personAt(plan, i, t) {
  const L = plan.people[i]; let lo = 0, hi = L.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (L[m].t0 <= t) lo = m; else hi = m - 1; }
  const s = L[lo], u = clamp((t - s.t0) / (s.t1 - s.t0)), k = clamp((t - s.t0) / .2);
  /* with the cart: in the shafts or behind it */ if (s.cart) { const q = s.cart(clamp(t, s.t0 + 1e-6, s.t1 - 1e-6)); return { p: turn(q.x, q.y, q.yaw, s.u, s.v), a: near(s.f0, q.yaw, k), act: s.act, walked: q.s, gear: null, go: 1 }; }
  /* what he once did, done backwards: he does not walk backwards for it */ if (s.back) { const q = personAt(s.back.plan, i, mix2(s.back.from, s.back.to, u)); if (q.go && !q.slow) q.a += PI; q.a = near(s.f0, q.a, k); return q; }
  if (s.P) { /* slow: he leans into it, and does not stride */ const e = s.slow ? u * u * (3 - 2 * u) : u, w = e * s.L, p = along(s.P, w), a = along(s.P, Math.max(0, w - .05)), b = along(s.P, Math.min(s.L, w + .05)), f = s.f ?? face(a, b); return { p, a: near(s.f0, f, k), act: s.act, walked: w, gear: s.gear, go: 1, slow: s.slow }; }
  return { p: s.p, a: near(s.f0, s.f, k), act: s.act, ph: s.once ? u * (s.act === KNEEL ? 2 : 1) : (t - s.t0) * (s.rate || 2), gear: s.gear, go: 0 };
}

/* ---------- a tent is struck ---------- */
/* When three more of them have a bed at home, a tent comes down, by the two who set it up and in the order they did it, backwards: the door, the pegs, the sheet off the ridge and rolled up, the frame laid down. Then all of it is put
   on the wagons. Returns, like the plan above, where the two are and what they carry, and S(t): the stages of the tent at that moment */
export const DOWN = [2, 0, 1]; /* the founder's is the last */
export const CREW = [PAIRS[2], PAIRS[3], PAIRS[2]];
const HURRY = 1.3, struck = new WeakMap();
export function strikePlan(plan, k) {
  let all = struck.get(plan); if (!all) struck.set(plan, all = {}); if (all[k]) return all[k];
  const D = new Day(plan.loads), t = D.t, [a, b] = CREW[k], q = TENTS[k], P = plan.parts["tent" + k], l = q.l / 2, s = q.side, at = (u, v) => atTent(k, u, v), T1 = Math.max(P.door0[1], P.door1[1]) - .05, T0 = P.raise[0], turnOf = Math.atan2(s, 0) + q.yaw;
  for (const i of [a, b]) { D.p[i] = SEATS[i].slice(0, 2); D.f[i] = SEATS[i][2]; D.L[i] = []; D.go(i, personAt(plan, i, T1).p); } const back = D.meet([a, b]), T = (T1 - T0) / HURRY;
  for (const i of [a, b]) { const e = personAt(plan, i, T0 + .01); D.L[i].push({ t0: t[i], t1: t[i] + T, f0: D.f[i], back: { plan, from: T1, to: T0 + .01 } }); D.p[i] = e.p; D.f[i] = e.a; t[i] += T; D.act(i, 1.1, KNEEL, { once: 1, face: turnOf }); } const loose = t[a] - .3;
  /* one takes the sheet, the other the two poles of the ridge, and together they fetch the posts */
  const sheet = [...at(s * (q.w / 2 + .27), -l), .03, q.yaw + PI / 2]; D.go(a, at(s * (q.w / 2 + .27), -l - .16)); const c1 = D.load([a], "roll", "ground", t[a] + .2, { roll: k, lay: [sheet] }); D.act(a, .6, TAKE, { once: 1 }); D.go(a, D.behind(1, -.8), { v: LADEN, act: CARRY }); D.lands(c1, t[a] + .3, [[...atWagon(1, 0, -.02), .16 + .09 * DOWN.indexOf(k), PARK[1].yaw]]); D.act(a, .6, PUT, { once: 1, face: PARK[1].yaw });
  D.go(b, at(-s * .56, 0)); const c2 = D.load([b], "shoulder", "ground", t[b] + .2, { g: "logs", n: 2, lay: [-1, 1].map((z) => [...at(-s * (q.h - .006), z * (l - .205)), .022, q.yaw]) }); D.act(b, .6, TAKE, { once: 1, face: turnOf }); D.go(b, D.behind(0, .8), { v: LADEN, act: CARRY }); D.lands(c2, t[b] + .3, [0, 1].map((j) => bundle(k, j))); D.act(b, .6, PUT, { once: 1, face: PARK[0].yaw });
  D.go(a, at(-s * .54, -.16)); D.go(b, at(-s * .54, .16)); const t2 = D.meet([a, b]), c3 = D.load([a, b], "bundle", "ground", t2 + .25, { g: "beams", n: 2, lay: [-1, 1].map((z) => [...at(-s * (q.h - .225), z * (l - .02)), .011, q.yaw + PI / 2]) }); for (const i of [a, b]) D.act(i, .7, TAKE, { once: 1, face: turnOf }); D.bring([a, b], (e) => D.behind(0, e)); const t3 = D.meet([a, b]); D.lands(c3, t3 + .35, [2, 3].map((j) => bundle(k, j))); for (const i of [a, b]) D.act(i, .7, PUT, { once: 1, face: PARK[0].yaw });
  for (const i of [a, b]) { const [x, y, f, act] = SEATS[i]; D.go(i, [x, y]); D.act(i, .4, act === CALL ? STAND : act, { face: f, rate: 1 }); }
  const S = (time) => { const at2 = T1 - (clamp(time - back, 0, T)) * HURRY; return (n) => (n === "roll" ? (time < c1.t0 ? 1 : 0) : n === "logs" ? (time < c2.t0 ? 1 : 0) : n === "beams" ? (time < c3.t0 ? 1 : 0) : n === "lash" && time > loose ? 0 : stage(plan, "tent" + k, n, at2)); };
  return (all[k] = { T: Math.max(t[a], t[b]), crew: [a, b], people: D.L, carried: D.C.sort((x, y) => x.t0 - y.t0), loads: plan.loads, S });
}
/* where the timber of a tent that is down lies on the first wagon: two poles and two posts of each, side by side */
export const bundle = (k, j) => { const n = DOWN.indexOf(k) * 4 + j; return [...atWagon(0, (n - 5.5) * .0225, -.02), .137, PARK[0].yaw]; };

/* ---------- the stockpile is emptied into a store ---------- */
/* Three people and a handcart. goods: what is to go; way: from the camp to the store, as corners in the camp's measure; door: where it is set down there. They carry to the cart as much as hands hold, take it over, carry it in, and come
   back for more, as often as it takes. Returns what the plans above do, and where the cart is and what lies on it */
export const CARTFUL = 90, CARTSTOP = [-1.84, 1.34, -PI / 2];
export function movingPlan(goods, way, door) {
  const D = new Day([]), t = D.t, who = [0, 1, 2], left = { ...goods }, rolls = []; who.forEach((i) => { D.p[i] = [-1.5 - .2 * i, 1.75]; D.f[i] = PI; D.L[i] = []; });
  const thing = (g) => BAYS[g]?.one || 1, kinds = Object.keys(goods).filter((g) => BAYS[g] && goods[g] > 0), [CX, CY, CA] = CARTSTOP, rear = (x, y, a, u, v) => turn(x, y, a, u, v), W = [[CX, CY], ...way.slice(1)], L = long(W), end = along(W, L), before = along(W, Math.max(0, L - .3)), ea = face(before, end);
  /* where the cart is, and which way it stands: it is turned round within a few steps */
  const cartAt = (u) => { let q = null; for (const r of rolls) if (r.t0 <= u) q = r; if (!q) return { x: CX, y: CY, yaw: CA, s: 0 }; if (!q.W) return { x: end[0], y: end[1], yaw: ea, s: L }; const w = clamp((u - q.t0) / (q.t1 - q.t0)) * L, p = along(q.W, w), yaw = face(along(q.W, Math.max(0, w - .14)), along(q.W, Math.min(L, w + .14))), e = Math.min(1.3, L * .4), from = q.home ? ea : CA, to = q.home ? CA : ea; return { x: p[0], y: p[1], yaw: near(near(from, yaw, clamp(w / e)), to, clamp((w - L + e) / e)), s: w }; };
  const total = { ...goods }; let guard = 0;
  while (kinds.some((g) => left[g] > 0) && guard++ < 60) {
    /* to the cart, kind after kind, until it is full */
    let room = CARTFUL; const on = {}; while (room > 0) {
      const g = kinds.find((k) => left[k] > 0); if (!g) break; const two = g === "beams", n = Math.min(left[g], LOTS[g] * thing(g)), i = two ? 0 : who.reduce((a, b) => (t[b] < t[a] ? b : a)); left[g] -= n; on[g] = (on[g] || 0) + n; room -= thing(g) > 1 ? 4 : n;
      const team = two ? [0, 1] : [i]; if (two) D.lift(team, "yard", g, n, HOW[g]); else { D.go(i, D.front(g, [-.8, .5, -.2, .9][D.trips++ % 4] * .6)); D.take([i], "yard", g, n, HOW[g], { face: PI }); } const c = D.C[D.C.length - 1]; c.was = total[g]; total[g] -= n;
      const spot = (e) => rear(CX, CY, CA, e * .10, -.36); if (two) D.bring(team, spot); else D.go(i, spot(D.trips % 2 ? .8 : -.8), { v: LADEN, act: CARRY });
      const at = D.meet(team) + .28; D.lands(c, at, Array.from({ length: Math.ceil(n / thing(g)) }, (_, j) => [...rear(CX, CY, CA, 0, (j % 3 - 1) * .02), .16, CA])); for (const m of team) D.act(m, .5, PUT, { once: 1, face: CA }); D.ev(at, "cart", g, n, i, "load");
    }
    /* one between the shafts, two behind */
    const at = [[0, .47], [-.09, -.36], [.09, -.36]]; who.forEach((i) => D.go(i, rear(CX, CY, CA, ...at[i]))); const t0 = D.meet(who), T = L / .9;
    who.forEach((i) => { D.L[i].push({ t0, t1: t0 + T, cart: cartAt, u: at[i][0], v: at[i][1], L, f0: D.f[i], act: i ? PUSH : GO }); D.p[i] = rear(end[0], end[1], ea, ...at[i]); D.f[i] = ea; t[i] = t0 + T; }); rolls.push({ t0, t1: t0 + T, W, L });
    /* and in */
    for (const g of kinds) while (on[g] > 0) { const two = g === "beams", n = Math.min(on[g], LOTS[g] * thing(g)), i = two ? 0 : who.reduce((a, b) => (t[b] < t[a] ? b : a)), team = two ? [0, 1] : [i], spot = (e) => rear(end[0], end[1], ea, e * .10, -.36); on[g] -= n; if (two) { D.go(0, spot(-1)); D.go(1, spot(1)); } else D.go(i, spot(D.trips++ % 2 ? .8 : -.8)); const s = D.meet(team), c = D.load(team, HOW[g], "cart", s + .16, { g, n, lay: Array.from({ length: Math.ceil(n / thing(g)) }, () => [...end, .16, ea]) }); D.ev(s + .16, "cart", g, -n, i, "unload"); for (const m of team) D.act(m, .5, TAKE, { once: 1, face: ea });
      const dr = (e) => [door[0] + e * .09 * Math.cos(ea), door[1] - e * .09 * Math.sin(ea)]; if (two) D.bring(team, dr); else D.go(i, dr(i - 1), { v: LADEN, act: CARRY }); const a2 = D.meet(team) + .25; D.lands(c, a2, Array.from({ length: Math.ceil(n / thing(g)) }, () => [...door, .02, ea])); for (const m of team) D.act(m, .46, PUT, { once: 1 }); D.ev(a2, "store", g, n, i, "store"); }
    who.forEach((i) => D.go(i, rear(end[0], end[1], ea, ...at[i]))); const t1 = D.meet(who); if (!kinds.some((g) => left[g] > 0)) { rolls.push({ t0: t1 }); break; }
    const B = W.slice().reverse(); who.forEach((i) => { D.L[i].push({ t0: t1, t1: t1 + T, cart: cartAt, u: at[i][0], v: at[i][1], L, f0: D.f[i], act: i ? PUSH : GO }); D.p[i] = rear(CX, CY, CA, ...at[i]); D.f[i] = CA; t[i] = t1 + T; }); rolls.push({ t0: t1, t1: t1 + T, W: B, L, home: 1 });
  }
  const sumAt = (u, at) => { const o = {}; for (const e of Ev) { if (e.t > u) break; if (e.at === at) o[e.g] = (o[e.g] || 0) + e.n; } return o; }, Ev = D.E.sort((a, b) => a.t - b.t);
  return { T: Math.max(...t), crew: who, people: D.L, carried: D.C.sort((a, b) => a.t0 - b.t0), loads: [], events: Ev, cartAt, onCart: (u) => sumAt(u, "cart"), gone: (u) => sumAt(u, "yard"), home: (u) => sumAt(u, "store") };
}
