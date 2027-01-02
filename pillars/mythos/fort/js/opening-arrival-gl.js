import { FOLK } from "./camp.js";
import { BAYS, PARK, MARCH, HITCH, CARTEND, CARTSTOP, PARKED, SKID, onStack, onWagon, atWagon, goodsAt, personAt, stage, strikePlan, sheetAt, bundle, DOWN, along, boardsUp, boardsAt, TIP, BOARD } from "./camp-raising.js";
import { campLife, closing, closeEnd } from "./camp-life.js";
import { horsesAt, thingsAt, laden, inHand, HERD, FLAG } from "./camp-closing.js";
import { movingNow } from "./camp-moving.js";
import { fromSeat, SPEED } from "./camp-home.js";
import { PIECES, piecesAt, broken } from "./camp-breaking.js";
import { shownOf } from "./camp-stock.js";
import { freight } from "./freight.js";
import { tripOf, wagonOn } from "./camp-caravan.js";
import { localXY } from "./kingdom-settlement.js";
import { wagonAt, walkerAt, onWay } from "./camp-walkin.js";
import { WHEELS, WHEEL_R, ROLLS, TORCH_AT } from "./camp-parts.js";
/* Section 3 / Priority 1 — the refugees on the screen: the walk in, the unloading and the setting up of the camp.
   Everything is read off one clock (camp-walkin.js, camp-raising.js): this only puts it where the eye can see it. What is drawn on the wagons, in hands and on the stacks is counted piece by piece, and comes to
   what they brought. Tents, ropes and boards are camp-gl.js. */

/* what the nine of them wear: madder, woad, undyed wool, moss, walnut, weld, plum, grey, rust. Nobody is dressed like his neighbour */
const CLOTH = [
  [.22, .060, .035],
  [.045, .095, .17],
  [.27, .22, .15],
  [.075, .125, .045],
  [.13, .075, .035],
  [.29, .18, .045],
  [.12, .045, .095],
  [.15, .155, .15],
  [.26, .105, .040],
];

const HORSE_COATS = [
  [.20, .10, .05, 0],
  [.11, .06, .035, 0],
  [.30, .24, .17, 0],
  [.16, .07, .035, 0],
];

const SPECIES_MODEL = {
  human: ["man", "woman"],
  elf: ["woman", "man"],
  dwarf: ["bearded", "farmer"],
  halfling: ["farmer", "woman"],
};

const SPECIES_SCALE = {
  human: 1.0,
  elf: 1.04,
  dwarf: 0.84,
  halfling: 0.72,
};

const PI = Math.PI, fr = (x) => x - Math.floor(x), clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, soft = (v) => ((v = clamp(v)), v * v * (3 - 2 * v));
const near = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };
const BODIES = ["camp_wain", "camp_cover", "camp_tumbril"], MAN = .262;
/* one bundle as it is carried: how many side by side */
const WIDE = { logs: 8, beams: 8, planks: 2, stone: 2, firewood: 3, iron: 2, food: 1, gold: 1, leaf: 1 };
/* the models this needs, so that they can be made while the loading picture is up */
export const KITS = [...BODIES, "cart", "millSpinCampWheel", "millSpinBoard", "camp_hood", "camp_fold", "camp_roll0", "camp_roll1", "camp_roll2", "camp_rollhood", "camp_sack", "camp_torch", "camp_collar", "camp_skid", "camp_standard", "camp_stick", "hawkfly0", "hawkfly1", "hawkfly2", "hawkfly3", "cb_lean", ...new Set([1, 2].flatMap((w) => PIECES[w].map((p) => p[0]))), ...new Set(Object.values(BAYS).map((b) => b.kit))];
export const FIGURES = ["woman", "man", "farmer", "bearded", "horse", "hammer", "hoe"];

/* one wagon, its wheels and its horses. s: how far it has rolled */
function wagon(T, H, i, q, s, t, size, k) {
  const { x, y, yaw } = q, h = H(x, y), c = Math.cos(yaw), n = Math.sin(yaw), at = (u, v) => [x + c * u + n * v, y - n * u + c * v], jolt = q.moving ? .0035 * Math.sin(s * 9 + i) : 0;
  /* it lies on the ground as the ground lies: a little lower where its wheels are */
  T.push(T.kit(BODIES[i]), [x, h + jolt, y, yaw], [0, fr(i * .37 + .17), 0, k]); T.push(T.under, [x, h, y, .30 * k], [.42, 0, 0, 0]); T.push(T.under, [...[at(0, .22)].map(([a, b]) => [a, H(a, b), b])[0], .22 * k], [.3, 0, 0, 0]);
  WHEELS[i].forEach(([v, w], j) => { for (const e of [-1, 1]) { const [X, Y] = at(e * w * k, v * k); T.push(T.kit("millSpinCampWheel"), [X, H(X, Y) + WHEEL_R[i] * k, Y, yaw + PI / 2], [0, fr(j * .3 + e * .2 + .5), s / (WHEEL_R[i] * k) + j + e, k * WHEEL_R[i] / .074]); } });
  if (!q.noHorse) horses(T, H, i, q, s, t, size, k); return { at, h: h + jolt };
}
/* where they stand before it */
const stood = (q, i) => [q.x + Math.sin(q.yaw) * (PARK[i].len + HITCH.v), q.y + Math.cos(q.yaw) * (PARK[i].len + HITCH.v), q.yaw];
/* its two horses: before it, led aside, and grazing. They stay with the camp when the wagon itself is taken apart */
function horses(T, H, i, q, s, t, size, k) {
  /* led over to the others when their wagon is gone, or there by now (camp-closing.js) */ if (q.pair) { q.pair.forEach(([X, Y, a, go, d], n) => { const e = n ? 1 : -1, sd = fr(i * .37 + .17 + e * .2); T.push(T.crew("horse"), [X, H(X, Y), Y, a + (go ? 0 : .10 * Math.sin(t * .11 + i * 2 + e))], [go ? 13 : fr(t * .021 + sd) < .82 ? 17 : 12, go ? d * 20 + i * 7 + e * 1.3 : t * .8 + i * 9 + e, sd, size * HITCH.size], HORSE_COATS[(i * 2 + n) % 4]); T.push(T.under, [X, H(X, Y), Y, .20 * k], [.38, 0, 0, 0]); }); return; }
  const [hx, hy, ha] = q.horse, loose = q.loose || 0, led = q.led || 0, [gu, gv] = PARK[i].graze; for (const e of [-1, 1]) {
    /* out of the shafts they are led a few steps aside, a little apart from one another, and put their heads down */
    const u = e * (HITCH.u + .035 * led) + gu * led, v = gv * led + (e > 0 ? .05 : -.03) * led, turn = ha + e * .22 * led + (led >= 1 ? .10 * Math.sin(t * .11 + i * 2 + e) : 0), X = hx + Math.cos(ha) * u * k + Math.sin(ha) * v * k, Y = hy - Math.sin(ha) * u * k + Math.cos(ha) * v * k, sd = fr(i * .37 + .17 + e * .2), walking = q.moving || led > 0 && led < 1;
    T.push(T.crew("horse"), [X, H(X, Y), Y, turn], [walking ? 13 : led >= 1 && fr(t * .021 + sd) < .82 ? 17 : 12, q.moving ? s * 20 + i * 7 + e * 1.3 : walking ? led * 9 + e : t * .8 + i * 9 + e, sd, size * HITCH.size], HORSE_COATS[(i * 2 + (e > 0 ? 1 : 0)) % 4]); T.push(T.under, [X, H(X, Y), Y, .20 * k], [.38, 0, 0, 0]);
    /* collar and traces, while they draw */ if (!loose) T.push(T.kit("camp_collar"), [X, H(X, Y), Y, turn], [0, .4, 0, k]); }
}
/* what is still on it. n: how many of each good */
function load(T, i, f, yaw, n, all, k) { for (const g in n) { const b = BAYS[g], one = b.one || 1, m = Math.ceil(n[g] / one - 1e-6); for (let j = 0; j < m; j++) { const [u, v, h] = onWagon(i, g, j, all), [X, Y] = f.at(u * k, v * k); T.push(T.kit(b.kit), [X, f.h + h * k, Y, yaw + (b.kit === "camp_sack" ? j * 1.9 : 0)], [0, fr(j * .618), 0, k]); } } }
/* and what goes along that nobody counts: three sheets, their cover, two torches */
function gear(T, i, f, yaw, k, off) { if (i !== 1) return; ROLLS.forEach(([u, v, h], j) => { if (off("rolls", j)) return; const [X, Y] = f.at(u * k, v * k); T.push(T.kit("camp_roll" + j), [X, f.h + h * k, Y, yaw], [0, .4, 0, k]); }); TORCH_AT.forEach(([u, v, h], j) => { if (off("torches", "off" + j)) return; const [X, Y] = f.at(u * k, v * k); T.push(T.kit("ys_pole"), [X, f.h + h * k, Y, yaw], [0, .4, 0, k * .6]); }); }

/* what somebody has in his hands, and how it got there. P(i): where the one with that number is */
function carried(T, H, view, plan, t, P, at) {
  const [cx, cy] = at, G = (x, y) => H(cx + x, cy + y), put = (kit, x, y, h, yaw, seed = .4, k = 1) => T.push(T.kit(kit), [cx + x, h, cy + y, yaw], [0, seed, 0, k]);
  for (const c of plan.carried) {
    if (c.t0 > t) break; if (t >= c.t3) continue; if (c.how === "skid" || c.how === "cart") { rolling(c, plan, t, G, put); continue; } const A = P(c.a[0]), B = c.a[1] !== undefined ? P(c.a[1]) : null, b = BAYS[c.g], one = b?.one || 1, all = Math.ceil(c.n / one - 1e-6), gone = c.drops ? c.drops.filter((d) => d <= t).length : 0, s = A.k * MAN, take = soft((t - c.t0) / (c.t1 - c.t0)), drop = soft((t - c.t2) / (c.t3 - c.t2 || 1));
    /* where it is held: in the arms, on a shoulder, or between the two of them */
    let x, y, h, yaw, f = [Math.sin(A.a), Math.cos(A.a)], r = [Math.cos(A.a), -Math.sin(A.a)];
    if (B) { const d = [A.x - B.x, A.y - B.y], L = Math.hypot(...d), apart = soft((L - .26) / .10); x = (A.x + B.x) / 2; y = (A.y + B.y) / 2; yaw = near(A.a, Math.atan2(d[0], d[1]), apart); /* side by side they hold it before them */ const q = (1 - apart) * .17; x += f[0] * q; y += f[1] * q; h = G(x, y) + .160 * (s / MAN); }
    else { const on = { shoulder: [.045, .01, .775], arms: [0, .085, .56], sack: [-.01, -.032, .735], roll: [.05, .0, .80], torch: [.05, .05, .60], sticks: [0, .085, .55] }[c.how] || [0, .08, .6]; x = A.x + r[0] * on[0] * s / MAN + f[0] * on[1] * s / MAN; y = A.y + r[1] * on[0] * s / MAN + f[1] * on[1] * s / MAN; h = A.h + on[2] * s + (A.go ? .004 * Math.abs(Math.sin(A.ph)) : 0); yaw = A.a + (c.how === "arms" || c.how === "sticks" ? PI / 2 : c.how === "sack" ? .4 : 0); }
    /* boards are stood on end while he turns with them */ const up = c.how === "shoulder" && c.g === "planks" && !B && take > 0 ? boardsUp(plan, c, t) * (1 - drop) : 0; if (up > 0) { const q = boardsAt({ p: [0, 0], a: A.a }, up), m = s / MAN; x = A.x + q.x * m; y = A.y + q.y * m; h = A.h + q.h * m + .004; }
    /* on its way from where it lay, or to where it goes: at the height of the hands that hold it, and never through the air by itself */
    const fly = (X, Y, Z, a, from, to) => { if (take < 1 && from) { const k = take; X = mix(from[0], X, k); Y = mix(from[1], Y, k); Z = mix(from[2], Z, k) + .03 * Math.sin(k * PI); a = near(from[3], a, k); } else if (drop > 0 && to) { const k = drop; X = mix(X, to[0], k); Y = mix(Y, to[1], k); Z = mix(Z, to[2], k) + .02 * Math.sin(k * PI); a = near(a, to[3], k); } return [X, Y, Z, a]; };
    if (!c.g) {
      const on = (w, u, v, e) => { const [X, Y] = atWagon(w, u, v); return [X, Y, G(PARK[w].x, PARK[w].y) + e, PARK[w].yaw]; }, to = Array.isArray(c.to) ? c.to[0] : null, land = to && [to[0], to[1], G(to[0], to[1]) + to[2], to[3]];
      if (c.how === "roll") { const from = c.lay ? [c.lay[0][0], c.lay[0][1], G(c.lay[0][0], c.lay[0][1]) + c.lay[0][2], c.lay[0][3]] : c.roll === "hood" ? on(1, 0, .165, .21) : on(1, ...ROLLS[c.roll]); const q = fly(x, y, h, yaw, from, land && [land[0], land[1], land[2], land[3] + (c.roll === "hood" || c.lay ? 0 : PI / 2)]); put("camp_roll" + c.roll, q[0], q[1], q[2], q[3]); }
      else if (c.how === "torch") { const q = fly(x, y, h, 0, null, land && [land[0], land[1], land[2] + .15, 0]); put("camp_torch", q[0], q[1], q[2], 0); }
      else if (c.how === "sticks") { const m = c.parts.filter((p) => p <= t).length * 3 - gone * 3; for (let j = 0; j < m; j++) put("camp_stick", x + .004 * (j % 3), y, h + (j % 3) * .018 + (j / 3 | 0) * .020, yaw + (fr(j * .37) - .5) * .25, fr(j * .6)); }
      continue;
    }
    const wide = WIDE[c.g], lc = Math.cos(yaw), ls = Math.sin(yaw);
    for (let j = gone; j < all; j++) {
      const m = j - gone + (c.over || 0), row = Math.ceil((all - gone) / wide), col = m % wide, lay = Math.floor(m / wide), cols = Math.min(wide, all - gone + (c.over || 0) - lay * wide); let u = (col - (cols - 1) / 2) * b.u, v = 0, w = lay * b.h; void row;
      if (c.g === "stone") { u = 0; v = (m - (all - gone - 1) / 2) * .070; w = 0; } else if (c.g === "iron") { u = (m % 3 - 1) * .036; w = Math.floor(m / 3) * b.h; }
      const X = x + lc * u + ls * v, Y = y - ls * u + lc * v, lie = c.was - c.n + j * one, back = c.lay ? [...c.lay[j]] : c.from === "yard" ? [...onStack(c.g, Math.floor(lie / one)), 0] : typeof c.from === "number" ? (() => { const [a, d, e] = onWagon(c.from, c.g, Math.floor(lie / one), plan.loads[c.from]); return [...atWagon(c.from, a, d), G(PARK[c.from].x, PARK[c.from].y) + e, PARK[c.from].yaw]; })() : null;
      if (c.lay || c.from === "yard") back[2] += G(back[0], back[1]); const to = c.to === "yard" ? [...onStack(c.g, Math.floor(c.lands / one) + j), PI] : Array.isArray(c.to) && c.to[j] ? [...c.to[j]] : null; if (to) to[2] += G(to[0], to[1]);
      const q = fly(X, Y, h + w - (c.how === "shoulder" ? .004 : 0), yaw, back, to); if (up > 0) { /* their lower end does not go down into what lies under them */ const e = up * TIP, z = w * Math.cos(e) + BOARD / 2 * Math.sin(e) * Math.max(1 - take, drop), back = w * Math.sin(e), d = q[3]; T.push(T.kit("millSpinBoard"), [cx + q[0] - Math.sin(d) * back, q[2] - w + z + .0063, cy + q[1] - Math.cos(d) * back, d - PI / 2], [0, fr(j * .618), e, 1]); } else put(b.kit, q[0], q[1], q[2], q[3], fr(j * .618));
    }
  }
}
/* Timber: nobody has it in his hands. It rolls over the side of the long wagon, down the two poles and across the stack to where it stays; or onto the handcart, rides on it, and slides off where it is wanted. One piece after another */
function rolling(c, plan, t, G, put) {
  const b = BAYS[c.g], q = plan.cartAt?.(Math.min(t, c.how === "skid" ? 1e9 : Math.min(t, c.t2))), onCart = (r) => { const s = Math.sin(q.yaw), n = Math.cos(q.yaw), x = q.x + n * r[0] + s * r[1], y = q.y - s * r[0] + n * r[1]; return [x, y, G(q.x, q.y) + r[2], q.yaw]; }, show = (X, j) => put(b.kit, X[0], X[1], X[2], X[3], fr(j * .618));
  const between = (A, B, k, lift = .03) => [mix(A[0], B[0], k), mix(A[1], B[1], k), mix(A[2], B[2], k) + lift * Math.sin(k * PI), near(A[3], B[3], k)], lies = (L) => [L[0], L[1], G(L[0], L[1]) + L[2], L[3]], n = Math.ceil(c.n / (b.one || 1) - 1e-6);
  for (let j = 0; j < n; j++) {
    const u = c.each ? clamp((t - (c.how === "skid" ? c.t0 : c.t2) - j * c.each) / (c.roll || .7)) : clamp((t - (c.how === "skid" ? c.t0 : c.t2)) / Math.max(.05, c.t3 - c.t2));
    if (c.how === "cart") { const from = c.rel ? onCart(c.rel[j]) : c.from === "yard" ? (() => { const [x, y, h] = onStack(c.g, c.was - 1 - j); return [x, y, G(x, y) + h, 0]; })() : c.lay ? lies(c.lay[j]) : onCart([(j % 8 - 3.5) * b.u, 0, .16 + (j >> 3) * b.h]), to = lies(c.to[j]), k = c.rel ? soft(u) : soft(clamp((t - c.t0 - j * (c.t3 - c.t0) * .7 / n) / ((c.t3 - c.t0) * .3))); show(between(from, to, k), j); continue; }
    if (c.from === "ground") { show(between(lies(c.lay[j]), onCart(c.rel[j]), soft(u)), j); continue; }
    /* off the long wagon: the topmost first */
    const w = onWagon(0, c.g, c.was - 1 - j), [x0, y0] = atWagon(0, w[0], w[1]), base = G(PARK[0].x, PARK[0].y), A = [x0, y0, base + w[2]]; if (u <= 0) { show([...A, PARK[0].yaw], j); continue; }
    const end = c.to === "cart" ? onCart(c.rel[j]) : (() => { const [x, y, h] = onStack(c.g, c.lands + j); return [x, y, G(x, y) + h]; })(), edge = [SKID.from, y0, A[2] + .004], foot = c.to === "cart" ? [end[0] + .11, y0, end[2] + .02] : [SKID.to, y0, end[2] + .004], W = [A, edge, foot, end], D = [0]; for (let i = 1; i < 4; i++) D.push(D[i - 1] + Math.hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1], W[i][2] - W[i - 1][2]));
    /* slowly to the edge, faster down the poles, and out over the stack */ const d = D[3] * (u < .35 ? .315 * (u / .35) ** 2 : .315 + .685 * (1 - (1 - (u - .35) / .65) ** 1.7)); let i = 1; while (i < 3 && D[i] < d) i++; const k = clamp((d - D[i - 1]) / (D[i] - D[i - 1] || 1)); show([mix(W[i - 1][0], W[i][0], k), mix(W[i - 1][1], W[i][1], k), mix(W[i - 1][2], W[i][2], k), mix(PARK[0].yaw, PI, k)], j);
  }
}
/* the stacks as they are drawn here while the camp is being founded, and by stockyard.js afterwards: the same places */
export function stacks(goods, emit) { for (const g in goods) { const b = BAYS[g]; if (!b) continue; const m = Math.ceil(goods[g] / (b.one || 1) - 1e-6); for (let j = 0; j < m; j++) emit(b.kit, ...onStack(g, j), g === "food" ? j * 1.7 : 0, fr(j * .618)); } }

/* Rooks go up out of the trees beside the track when the first of them come by. Where there are no trees there are no rooks */
const FLOCK = 13;
function rooks(T, H, op, t, K) {
  const s0 = K.s0[3] + 1.2; if (!K.perch) { const at = []; for (let d = 0; d < 5; d += 1.4) { const [x, y] = onWay(K.W[0], s0 + d); for (const q of op.world?.trees?.(x, y, 3.4) || []) if (q.k !== "shrub" && !at.some((o) => o.x === q.x && o.y === q.y)) at.push({ x: q.x, y: q.y, d: d }); } K.perch = at; } if (!K.perch.length) return;
  for (let i = 0; i < FLOCK; i++) {
    const q = K.perch[(i * 5) % K.perch.length], t0 = .9 + (1.2 + q.d) / K.V[0] * .8 + fr(i * .618) * 1.1, u = (t - t0) / 7; if (u <= 0 || u >= 1) continue;
    /* up and on ahead of them, each in its own curve */ const [ax, ay] = onWay(K.W[0], s0 + q.d + 3), dir = Math.atan2(ax - q.x, ay - q.y) + (fr(i * .37) - .5) * 1.3, d = u * 5 + u * u * 8, side = Math.sin(u * 4 + i) * .6, x = q.x + Math.sin(dir) * d + Math.cos(dir) * side, y = q.y + Math.cos(dir) * d - Math.sin(dir) * side, h = H(x, y) + .95 + u * 1.7 + .07 * Math.sin(t * 3 + i);
    T.push(T.kit("hawkfly" + (Math.floor(t * (9 + i % 3) + i) & 3)), [x, h, y, dir + .5 * Math.cos(u * 4 + i)], [0, fr(i * .3), 0, .74]); T.push(T.under, [x, H(x, y), y, .07], [.5 * (1 - u), 0, 0, 0]);
  }
}

/* sacks, baskets, crocks and bales on the handcart: the same things that lay under the sheet, side by side, and upon what timber there is */
function basketed(on, timber) { const out = []; let k = 0; const base = Object.keys(timber).length ? .215 : .158; for (const g in on) { const b = BAYS[g]; if (timber[g] || !b || !(on[g] > 0)) continue; for (let j = 0; j < Math.ceil(on[g] / (b.one || 1) - 1e-6); j++, k++) out.push([g, (k % 2 - .5) * .088, ((k >> 1) % 4 - 1.5) * .088, base + (k >> 3) * .062, b.kit, 1, k]); } return out; }
/* the stockpile on its way into the first store: the cart, what lies on it, and the three from the fire who are at it */
function moving(crowd, T, H, view, op, at, now, put, shown, busy = new Map()) {
  const q = movingNow(crowd.realm, now); if (!q) return; const c = q.P.cartAt(q.u), X = at[0] + c.x, Y = at[1] + c.y, h = H(X, Y), S = Math.sin(c.yaw), C = Math.cos(c.yaw); busy.set("cart", 1); for (const n of q.P.crew) busy.set(n, 1); if (!shown(crowd.S.project(X, h, Y), 500)) return;
  T.push(T.kit("cart"), [X, h, Y, c.yaw], [0, .3, 0, 1]); T.push(T.under, [X, h, Y, .26], [.42, 0, 0, 0]); const on = q.P.onCart(q.u), timber = {}; for (const g of ["logs", "beams", "planks", "stone", "iron", "firewood", "brick", "ashlar"]) if (on[g] > 0) timber[g] = on[g]; for (const [, u, v, e, kit, scale, i] of [...freight(timber), ...basketed(on, timber)]) T.push(T.kit(kit), [X + C * u + S * v, h + e, Y - S * u + C * v, c.yaw], [0, fr((i || 0) * .618), 0, scale]);
  for (const r of q.P.bare?.rig || []) if (q.u >= r.t0 && q.u < r.t1) T.push(T.kit(r.kit), [X + C * r.at[0] + S * r.at[1], h + r.at[2], Y - S * r.at[0] + C * r.at[1], c.yaw], [0, .4, 0, 1]);
  carried(T, H, view, q.P, q.u, crewed(crowd, H, op, q.P, q.u, at, put, shown), at);
}
/* those who are at some work in the camp: the very people who sat at the fire. Returns where the one with a number is */
function crewed(crowd, H, op, P, u, at, put, shown) {
  const A = {}; for (const n of P.crew) { const s = personAt(P, n, u), r = op.refugees[n], k = SPECIES_SCALE[r?.species] || 1, X = at[0] + s.p[0], Y = at[1] + s.p[1], h = H(X, Y), ph = s.go && s.act !== 30 ? s.walked * 26 / k : s.ph; A[n] = { x: s.p[0], y: s.p[1], h, a: s.a, k, go: s.go, act: s.act, ph, walked: s.walked || 0 }; if (r && shown(crowd.S.project(X, h, Y), 125)) put((SPECIES_MODEL[r.species] || SPECIES_MODEL.human)[n % 2], X, Y, h, s.a, s.act, ph, fr(n * .377 + .13), CLOTH[n % CLOTH.length], s.gear, k); } return (n) => A[n];
}

/* The camp is given up (camp-closing.js): who is at it, what they carry, and what of it has come to rest on the long wagon and beside it. That is what stays of it, for a caravan. A: where the three of them are, while they are at it */
const benchGone = (op, now) => { const L = op.journey?.life; if (L?.kept) return !!L.bench; const C = closing(L); return Boolean(C?.out.bench !== undefined && now - L.close.t0 >= C.out.bench); };
const pairOf = (op, L, w, now, at) => { const slot = (L?.herd || []).indexOf(w); if (slot < 0) return null; let P = null; if (L.close?.pairs.includes(w)) { const C = closing(L), led = C.led.find((q) => q.w === w); P = L.kept || !led ? null : horsesAt(led, now - L.close.t0); } else { const q = broken(op, w, now); if (!q) return null; P = horsesAt(q.P.led[0], q.u); } return (P || HERD[slot].map((q) => [...q, false, 0])).map((q) => [at[0] + q[0], at[1] + q[1], ...q.slice(2)]); };
function caravan(crowd, T, H, op, L, at, now, put, shown, busy) {
  const C = L.kept ? null : closing(L), u = C ? now - L.close.t0 : -1, base = H(at[0] + PARK[0].x, at[1] + PARK[0].y), lay = (kit, [x, y, h, a], g = base) => T.push(T.kit(kit), [at[0] + x, g + h, at[1] + y, a], [0, .4, 0, 1]); let A = null;
  if (C && u >= 0 && u < C.T) { for (const n of C.crew) busy.set(n, 1); A = crewed(crowd, H, op, C, u, at, put, shown); if (!busy.has("cart")) { busy.set("cart", 1); const q = C.cartAt(u); handcart(T, H, at, [q.x, q.y, q.yaw]); } }
  if (L.kept) { if (!tripOf(crowd.realm)) for (const [kit, q] of restOf(L)) lay(kit, q); } else if (C && u >= 0) for (const q of thingsAt(C, u, A)) lay(q.kit, [q.x, q.y, q.h, q.yaw], H(at[0] + q.b[0], at[1] + q.b[1]));
  const f = L.kept ? { at: FLAG, k: 0 } : C && u >= 0 ? C.flag(u) : null; if (f) { const p = f.who !== undefined ? inHand(A?.(f.who) || { x: FLAG[0], y: FLAG[1], a: 0 }) : f.at, X = at[0] + mix(f.at[0], p[0], f.k), Y = at[1] + mix(f.at[1], p[1], f.k); T.push(T.kit("camp_standard"), [X, H(X, Y) + mix(-.05, .03, f.k), Y, mix(0, -.35, f.k)], [0, .3, 0, 1]); }
}
/* where the handcart stands when nobody has it */
const resting = (L) => (L.parked ? [PARKED[0], PARKED[1], L.parked < 0 ? -PARKED[2] : PARKED[2]] : CARTSTOP);
/* what of the camp lies on the long wagon: seen from the middle of the camp */
const restOf = (L) => [...DOWN.flatMap((k) => [["camp_roll" + k, sheetAt(k)], ...[0, 1, 2, 3].map((j) => [j < 2 ? "ys_log" : "ys_beam", bundle(k, j)])]), ...laden(L.bench)];
/* and that wagon when he travels by road (camp-caravan.js): with all that lies on it, its horses, and one who walks beside it. trip: where the party is. abroad: on the other side, where his own land is not to be asked */
export function drawKeptWagon(R, traffic, T, trip, size, k, abroad) {
  const S = traffic.S, now = R.t + (R.acc || 0), L = R.opening?.journey?.life, H = (x, y) => traffic.deck(x, y); if (!tripOf(R)) return; const q = wagonOn(R, trip, now, (x, y) => !traffic.shut(Math.floor(x), Math.floor(y)) && traffic.L.heightAt(x, y) > -1.1); if (!q) return; if (abroad) [q.x, q.y] = localXY(q.x, q.y);
  const p = S.project(q.x, H(q.x, q.y), q.y), z = S.cam.z; if (S.eye ? Math.hypot(q.x - S.eye.at[0], q.y - S.eye.at[2]) > 64 : p[0] < -16 * z || p[0] > S.w + 16 * z || p[1] < -16 * z || p[1] > S.h + 16 * z) return; traffic.on++; if (q.moving) traffic.rolling++;
  q.loose = q.led > 0 ? 1 : 0; q.horse = stood(q, 0); const t = now, /* in the steep of a pass its wheels stay on it */ mid = H(q.x, q.y), flat = (x, y) => mid + clamp(H(x, y) - mid, -.08, .08), f = wagon(T, flat, 0, { ...q, noHorse: 1 }, q.roll, t, size, k), turn = q.yaw - PARK[0].yaw, c = Math.cos(PARK[0].yaw), n = Math.sin(PARK[0].yaw);
  for (const [kit, [x, y, h, a]] of restOf(L)) { const dx = x - PARK[0].x, dy = y - PARK[0].y, [X, Y] = f.at((dx * c - dy * n) * k, (dx * n + dy * c) * k); T.push(T.kit(kit), [X, f.h + h * k, Y, a + turn], [0, .4, 0, k]); }
  horses(T, H, 0, q, q.roll, t, size, k); const [X, Y] = f.at(-.36 * k, (PARK[0].len - .1) * k); T.push(T.crew("bearded"), [X, H(X, Y), Y, q.yaw], [q.moving ? 1 : 0, q.moving ? q.roll * 26 : t * .8, .6, size], [...CLOTH[4], 0]); T.push(T.under, [X, H(X, Y), Y, .11 * k], [.34, 0, 0, 0]);
}
const handcart = (T, H, at, [x, y, a]) => { const X = at[0] + x, Y = at[1] + y; T.push(T.kit("cart"), [X, H(X, Y), Y, a], [0, .3, 0, 1]); T.push(T.under, [X, H(X, Y), Y, .26], [.42, 0, 0, 0]); };

/* A wagon that is being taken apart, or has been: its pieces where they are at this moment, the two who are at it, and their handcart (camp-breaking.js). Returns whether that is how it is. busy: who sits at the fire no longer because of it */
function apart(crowd, T, H, view, op, i, at, now, put, shown, busy = new Map()) {
  const q = broken(op, i, now); if (q === null) return false; if (!q) return true; const { P, u } = q, [cx, cy] = at; if (!shown(crowd.S.project(cx + PARK[i].x, H(cx + PARK[i].x, cy + PARK[i].y), cy + PARK[i].y), 6 * crowd.S.cam.z)) return true; let A = null;
  if (q.busy) {
    for (const n of P.crew) busy.set(n, 1); A = crewed(crowd, H, op, P, u, at, put, shown);
    const c = P.cartAt(u), X = cx + c.x, Y = cy + c.y; busy.set("cart", 1); T.push(T.kit("cart"), [X, H(X, Y), Y, c.yaw], [0, .3, 0, 1]); T.push(T.under, [X, H(X, Y), Y, .26], [.42, 0, 0, 0]);
  }
  /* what lies on the stockpile by now (camp-stock.js) says where the next piece comes to lie */
  const yard = view?.lying || {}, lies = (g, j) => onStack(g, shownOf(g, yard[g] || 0) + j); /* the dark under it goes with it: it gets smaller, for it has no strength of its own to lose */ const dark = 1 - clamp(u / P.T * 1.4); if (dark > .02) T.push(T.under, [cx + PARK[i].x, H(cx + PARK[i].x, cy + PARK[i].y), cy + PARK[i].y, .28 * Math.sqrt(dark)], [.40, 0, 0, 0]);
  const taken = i === 2 && benchGone(op, now); piecesAt(P, u, A, lies).forEach((p, j) => taken && (p.kit === "cb_bed" || p.kit === "cb_end") && p.y > PARK[0].y + 1 || T.push(T.kit(p.kit), [cx + p.x, H(cx + p.b[0], cy + p.b[1]) + p.h, cy + p.y, p.yaw], [0, fr(j * .618), p.spin, 1])); return true;
}

export function drawOpeningConvoy(crowd,T,size,big,t,put,shown) {
  const R=crowd?.realm, op=R?.opening;
  if (!op || op.established) return false;
  const V=crowd.S, H=(x,y)=>crowd.L.heightAt(x,y), k=big, view=V.campView;
  const complete=op.phase==="camp_complete", at=op.campCenter?.()||[0,0], site=op.selectedSite;
  /* He is choosing: nobody is there yet */
  if (!complete && (!op.journey || !site)) return true;
  const now0=R.t+(R.acc||0), life=complete&&op.journey&&site?campLife(R,now0):null, seen=complete&&site&&shown(V.project(at[0],H(...at),at[1]),6*V.cam.z);
  if (life) { /* everything of it has been carried off or has come to rest beside the long wagon (camp-closing.js), and the burnt place has grown over */
    if (life.packed&&V.camp) { V.camp=false; V.dirty=true; }
    if (view) { const down={}; let busy=false; for (const d of life.down) { const P=strikePlan(op.plan,d.k), u=now0-d.t; down["tent"+d.k]=u<0?null:u<P.T&&u>=0?(busy=true,P.S(u)):false; } const C=closing(life), cu=C?now0-life.close.t0:-1; view.fade=1; if (C&&cu>=0) { const S=C.S(cu), f=Math.ceil(12*(1-clamp((cu-C.T)/40)))/12; view.fade=f; Object.assign(down,S); if (cu>C.T) down.fire=(n)=>n==="ash"?f:0; else busy=true; }
      /* and the stockpile, when nothing lies there any more */ const M=movingNow(R,now0), bare=M?.P.bare; if (bare&&M.u>=bare.t0) { down.shed=M.u<bare.t1?bare.shed(M.u):false; down.kerbs=M.u<bare.t1?bare.kerbs(M.u):false; if (M.u<bare.t1) busy=true; }
      view.down=Object.keys(down).length?down:null; const key=(bare?(M.u>=bare.t0)+(M.u>=bare.t1):"")+life.down.map(d=>d.k+(now0>=d.t)+(now0>=d.t+strikePlan(op.plan,d.k).T)).join()+(cu>=0)+view.fade; if (view.downKey!==key) { view.downKey=key; V.dirty=true; } if (busy&&(V.camp||view.stock)&&seen) view.frame(at,H,null,0,{ stock:!!view.stock, tents:!!V.camp, down }); } }
  const busyAt=new Map(); if (complete && op.journey && site) moving(crowd,T,H,view,op,at,now0,put,shown,busyAt);
  if (complete && (!op.journey || !site || !V.camp || !seen)) { /* fort222+PR34: original wagons never silently vanish — wagon 0 stays for the caravan, and secondary wagons stay parked until explicitly dismantled */ if (site && op.journey) { for (let i = 0; i < op.wagons.length && i < 3; i++) { /* he has taken it along (camp-caravan.js) */ if (!i && tripOf(R)) continue; const q = { x: at[0] + PARK[i].x, y: at[1] + PARK[i].y, yaw: PARK[i].yaw, s: 0, moving: false, ...(life?.kept ? { loose: 1, led: 1, pair: pairOf(op, life, i, now0, at) } : { noHorse: true }) }; q.horse = stood(q, i); const near = shown(V.project(q.x, H(q.x, q.y), q.y), 250); if (apart(crowd, T, H, view, op, i, at, now0, put, shown, busyAt)) { if (near && life?.kept) horses(T, H, i, q, 0, t, size, k); continue; } if (near) wagon(T, H, i, q, 0, t, size, k); }
    /* and the camp they gave up, on that wagon and beside it */ if (life?.kept && shown(V.project(at[0] + 1.9, H(at[0] + 1.9, at[1] + 1.35), at[1] + 1.35), 4 * V.cam.z)) { caravan(crowd, T, H, op, life, at, now0, put, shown, busyAt); if (!busyAt.has("cart")) handcart(T, H, at, resting(life)); } } return false; }
  const ahead=op.elapsedSec-op.pathStart+(R.acc||0)*(op.pace||1), K=op.walk, plan=op.plan, walking=op.phase==="wagons_pathing" && ahead<K.total, clock=complete?plan.T:Math.max(0,Math.min(plan.T,ahead-K.total)), now=walking||complete?null:goodsAt(plan,clock);

  const person=(i,x,y,h,a,act,ph,gear,kk)=>{ if(shown(V.project(x,h,y),125)) put((SPECIES_MODEL[op.refugees[i].species]||SPECIES_MODEL.human)[i%2],x,y,h,a,act,ph,fr(i*.377+.13),CLOTH[i%CLOTH.length],gear,kk); };
  const kOf=(i)=>SPECIES_SCALE[op.refugees[i]?.species]||1, stride=(i,step=1)=>26/(kOf(i)*step);

  /* ---- the wagons ---- */
  const rolled=[];
  for (let i=0;i<op.wagons.length&&i<3;i++) {
    const q=walking?wagonAt(K,i,ahead):{x:at[0]+PARK[i].x,y:at[1]+PARK[i].y,yaw:PARK[i].yaw,s:K.W[i].L,moving:false}; rolled.push(q.s);
    q.horse??=stood(q,i); if (complete) q.pair=pairOf(op,life,i,now0,at); if (!walking) { q.loose=complete?1:stage(plan,"horses","off"+i,clock); q.led=complete?1:soft(stage(plan,"horses","led"+i,clock)); }
    if (complete&&apart(crowd,T,H,view,op,i,at,now0,put,shown,busyAt)) { horses(T,H,i,q,q.s,t,size,k); continue; }
    if(!shown(V.project(q.x,H(q.x,q.y),q.y),250)) continue;
    const f=wagon(T,H,i,q,q.s,t,size,k); if(complete) continue;
    load(T,i,f,q.yaw,now?now.wagons[i]:op.wagons[i].manifest,plan.loads[i],k);
    gear(T,i,f,q.yaw,k,(id,n)=>!walking&&stage(plan,id,n,clock)>=1);
    if (i===1) { const back=walking?0:stage(plan,"hood","back",clock); if (!back) T.push(T.kit("camp_hood"),[q.x,f.h,q.y,q.yaw],[0,.4,0,k]); else if (back>=1&&stage(plan,"hood","off",clock)<1) T.push(T.kit("camp_fold"),[q.x,f.h,q.y,q.yaw],[0,.4,0,k]); }
    /* dust behind the wheels, as much as it goes fast */
    if (q.moving) { const v=Math.min(1,(K.at(i,ahead)-K.at(i,ahead-.3))/.25); for (const e of [-1,1]) for (let j=0;j<4;j++) { const c=fr(t*.55+j/4+i*.3+e*.13), p=onWay(K.W[i],q.s-PARK[i].len*.7-c*.42), side=e*(WHEELS[i][0][1]+c*.05), X=p[0]+Math.cos(q.yaw)*side, Y=p[1]-Math.sin(q.yaw)*side; T.push(T.under,[X,H(X,Y)+.02+c*.085,Y,(.06+.19*c)],[0,-.60*(1-c)*Math.min(1,c*6)*v,0,0]); } }
  }
  if (view) view.ruts(at,H,K,rolled);
  /* the handcart they push along behind the first wagon */
  if (walking) { const q=wagonAt(K,4,ahead), h=H(q.x,q.y); if (shown(V.project(q.x,h,q.y),250)) { T.push(T.kit("cart"),[q.x,h+.002*Math.sin(q.s*11),q.y,q.yaw],[0,.3,0,1]); T.push(T.under,[q.x,h,q.y,.26],[.42,0,0,0]); } }

  /* ---- the walk in ---- */
  if (walking) {
    op.refugees.forEach((_,i)=>{ if(i>8)return; const q=walkerAt(K,i,ahead), kk=kOf(i), g=H(q.x,q.y)+(q.h?q.h-.235*MAN*kk+.03:0); person(i,q.x,q.y,g,q.yaw,q.act,q.walked!==undefined&&q.act!==30&&q.act!==0?q.walked*stride(i,q.step):q.ph,null,kk);
      if (MARCH[i].way) { const X=q.x+Math.cos(q.yaw)*.035,Y=q.y-Math.sin(q.yaw)*.035; T.push(T.kit("camp_standard"),[X,H(X,Y)+.030+.006*Math.sin(q.act?q.walked*26:0),Y,-.35],[0,.3,0,1]); } });
    rooks(T,H,op,ahead,K); return true;
  }
  /* ---- the minute after it, and the camp they live in ---- */
  if (complete) {
    if (life?.close) caravan(crowd,T,H,op,life,at,now0,put,shown,busyAt); let carting=busyAt.get("cart")?null:life?.parked||life?.close?.park&&now0>closeEnd(life)?resting({parked:life.parked||1}):CARTSTOP; const busy=new Map(busyAt), away=new Map(life?.gone.map(g=>[g.i,g])||[]);
    for (const d of life?.down||[]) { const S=strikePlan(plan,d.k), u=now0-d.t; if (u<0||u>S.T) continue; const Q={}; for (const i of S.crew) { const q=personAt({people:S.people},i,u), kk=kOf(i), X=at[0]+q.p[0], Y=at[1]+q.p[1], ph=q.go&&q.act!==30?q.walked*stride(i):q.ph; Q[i]={ x:q.p[0], y:q.p[1], h:H(X,Y), a:q.a, k:kk, go:q.go, act:q.act, ph }; busy.set(i,1); person(i,X,Y,H(X,Y),q.a,q.act,ph,q.gear,kk); } carried(T,H,view,S,u,i=>Q[i],at); { const q=S.cartAt(u); carting=[q.x,q.y,q.yaw]; } }
    /* what is packed already lies on the wagons */
    for (const d of life?.down||[]) { const S=strikePlan(plan,d.k), u=now0-d.t, put=(kit,[x,y,h,a])=>T.push(T.kit(kit),[at[0]+x,H(at[0]+x,at[1]+y)+h,at[1]+y,a],[0,.4,0,1]); for (const c of S.carried) if (u>=c.t3) { if (c.how==="roll") put("camp_roll"+c.roll,c.to[0]); else if (Array.isArray(c.to)) c.to.forEach(q=>put(c.g==="logs"?"ys_log":"ys_beam",q)); } }
    if (carting) handcart(T,H,at,carting);
    for(const [i,[x,y,a,act]] of FOLK.entries()) {
      if(!op.refugees[i]||busy.has(i))continue; const g=away.get(i), sd=fr(i*.377+.13); let X=at[0]+x,Y=at[1]+y,yaw=a,c=act,ph=t*2.2+sd*40;
      /* he has a bed at home now, and walks there */
      if (g&&now0>=g.t&&!g.stay) { if (!g.to||g.in) continue; const W=fromSeat(R,at,g,[x,y]); let L=0; for (let j=1;j<W.length;j++) L+=Math.hypot(W[j][0]-W[j-1][0],W[j][1]-W[j-1][1]); const d=(now0-g.t)*SPEED; if (d>L) continue; const p=along(W,d), n=along(W,Math.min(L,d+.05)); X=at[0]+p[0];Y=at[1]+p[1];yaw=Math.atan2(n[0]-p[0],n[1]-p[1]);c=1;ph=d*stride(i); }
      else if(act===11&&fr(t/6+sd)>=.4)c=0;
      person(i,X,Y,H(X,Y),yaw,c,ph,null,kOf(i));
    }
    return true;
  }
  const P=op.refugees.slice(0,9).map((_,i)=>{ const q=personAt(plan,i,clock), kk=kOf(i), x=q.p[0], y=q.p[1]; let h=H(at[0]+x,at[1]+y), X=x, Y=y; /* she climbs down from where she sat */ if(MARCH[i].ride&&clock<.7){ const e=soft(clock/.7), [a,b]=atWagon(MARCH[i].w,MARCH[i].u,MARCH[i].v); X=mix(a,x,e); Y=mix(b,y,e); h+=(MARCH[i].ride-.235*MAN*kk+.03)*(1-e)+.06*Math.sin(e*PI)*(1-e); } return { x:X, y:Y, h, a:q.a, k:kk, go:q.go, act:q.act, ph:q.go&&q.act!==30?q.walked*stride(i):q.ph, gear:q.gear }; });
  P.forEach((q,i)=>person(i,at[0]+q.x,at[1]+q.y,q.h,q.a,q.act,q.ph,q.gear,q.k));
  carried(T,H,view,plan,clock,(i)=>P[i],at);
  { const q=plan.cartAt(clock), X=at[0]+q.x, Y=at[1]+q.y; if (shown(V.project(X,H(X,Y),Y),250)) { T.push(T.kit("cart"),[X,H(X,Y),Y,q.yaw],[0,.3,0,1]); T.push(T.under,[X,H(X,Y),Y,.26],[.42,0,0,0]); } }
  stacks(now.yard,(kit,x,y,h,a,seed)=>T.push(T.kit(kit),[at[0]+x,H(at[0]+x,at[1]+y)+h,at[1]+y,a],[0,seed,0,1]));
  /* the banner, until its foot is in the ground */
  if (stage(plan,"banner","set",clock)<=0) { const q=P[8], X=at[0]+q.x+Math.cos(q.a)*.035, Y=at[1]+q.y-Math.sin(q.a)*.035; T.push(T.kit("camp_standard"),[X,H(X,Y)+.030,Y,-.35],[0,.3,0,1]); }
  if (view) view.frame(at,H,plan,clock,{ worn:clamp((clock-3)/32), hood:stage(plan,"hood","back",clock)>0&&stage(plan,"hood","back",clock)<1 });
  /* chips and dust where somebody strikes */
  P.forEach((q,i)=>{ if(q.act!==32&&q.act!==29&&q.act!==5)return; const c=fr(t*1.1+i*.3), X=at[0]+q.x+Math.sin(q.a)*.15, Y=at[1]+q.y+Math.cos(q.a)*.15; T.push(T.under,[X,H(X,Y)+.02+c*.06,Y,.04+.09*c],[0,-.32*(1-c)*Math.min(1,c*6),0,0]); });
  return true;
}
