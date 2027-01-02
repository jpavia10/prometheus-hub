/* How they come in (Joseph, 31 Dec 2026: "the caravans literally raced in"; "the animation of walking in needs to be way better"). He has chosen the clearing, and now nine people walk to it out of the woods, beside three wagons,
   in one move that never breaks off: along the ruts of the old lane, out into the grass, round to where each wagon is to stand. Everybody has a place in the line (MARCH, camp-raising.js), a stride of his own, and wanders a little in it.
   All of it follows from the clearing and the clock, like the minute that comes after it. Nothing is simulated, so nothing can be out of step: wheels, hooves and feet turn by the ground they have covered. */
import { PARK, MARCH, LEADER, CARTEND, HITCH, atWagon } from "./camp-raising.js";
const hyp = Math.hypot, PI = Math.PI, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), soft = (v) => ((v = clamp(v)), v * v * (3 - 2 * v));
/* how far behind the first wagon the others are, so that no horse walks into what goes before it; where on the track the first one is when they are first seen; the seconds it takes to get going and to come to rest */
const BEHIND = [0, 3.55, 6.45], CART = 1.62, AHEAD = 6.3, SPEEDUP = 1.1, STOP = 2;
/* everything that comes to a stand here: the three wagons, he who goes ahead, and the handcart */
const ENDS = [...PARK, { x: LEADER[0], y: LEADER[1], yaw: .9 }, { ...CARTEND, len: .25 }];

/* ---------- the track ---------- */
/* It is looked for on the land itself: from the clearing outward, over dry and even ground where nothing is built, between the trees as far from their trunks as can be, until it is long enough for three wagons and the walk. No place on
   any map is named here, so it does as well in a meadow as in a clearing that is shut in by forest. What it asks of the world: wet, steep, name (is something built there) and trees(x, y, r), and where there is an old lane (entryPoint) it
   likes to come along that */
const CELL = .5, FAR = 24, LONG = 17.5, SHORT = 11, AIRY = .95;
/* where the track ends and every wagon turns off to its own place, and which way it goes there */
const GATES = [[-3.5, .7, 1.42], [-3.3, -.5, 1.3], [-3.0, 2.0, 1.5], [-2.9, -1.7, 1.05], [-2.6, 3.4, 1.9]];
/* first with room to spare, and where the forest is too thick for that, squeezing by */
export const findTrack = (world, camp) => look(world, camp, .27, 8.5) || look(world, camp, .19, 8.5);
function look(world, camp, TRUNK, OUT) {
  const shut = (x, y) => { const a = Math.floor(x), b = Math.floor(y); return !!(world?.wet?.(a, b) || world?.steep?.(a, b) || world?.name?.(a, b)); }, n = Math.ceil(FAR / CELL), w = 2 * n + 1, at = (k) => [camp[0] + (k % w - n) * CELL, camp[1] + (Math.floor(k / w) - n) * CELL];
  /* how far the nearest trunk is */
  const wood = new Map(), key = (x, y) => Math.floor(x) + "," + Math.floor(y); for (const q of world?.trees?.(camp[0], camp[1], FAR * 1.42) || []) { if (q.k === "shrub") continue; const k = key(q.x, q.y); wood.has(k) ? wood.get(k).push(q) : wood.set(k, [q]); }
  const room = (x, y) => { let d = 9; const X = Math.floor(x), Y = Math.floor(y); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const q of wood.get((X + i) + "," + (Y + j)) || []) d = Math.min(d, hyp(q.x - x, q.y - y)); return d; };
  const free = (P, d = TRUNK) => P.every(([x, y]) => !shut(x, y) && room(x, y) > d), cost = new Float32Array(w * w); for (let k = 0; k < w * w; k++) { const [x, y] = at(k), u = x - camp[0], v = y - camp[1]; /* the ground of the camp itself is not driven over */ if (Math.abs(u) < 2.5 && v > -2.6 && v < 4) { cost[k] = 1e9; continue; } const d = shut(x, y) ? 0 : room(x, y); cost[k] = d < TRUNK ? 1e9 : 1 + 3.2 * Math.max(0, 1 - d / AIRY); }
  const lane = world?.entryPoint, near = lane && hyp(lane[0] - camp[0], lane[1] - camp[1]) < FAR - 2;
  let second = null; for (const [gu, gv, yaw] of GATES) {
    const gate = [camp[0] + gu, camp[1] + gv, yaw], fan = ENDS.map((q) => into(gate, q, camp)); if (!fan.every((P) => free(P))) continue;
    /* outward from there, always the cheapest first */
    const D = new Float32Array(w * w).fill(1e9), L = new Float32Array(w * w), from = new Int32Array(w * w).fill(-1), heap = [], k0 = Math.round(gu / CELL) + n + (Math.round(gv / CELL) + n) * w; const push = (k, d) => { let i = heap.length; heap.push([d, k]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const o = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return o; };
    D[k0] = 0; push(k0, 0); let best = -1, bs = 1e9; while (heap.length) {
      const [d, k] = pop(); if (d > D[k]) continue; const x = k % w, y = (k - x) / w, [X, Y] = at(k);
      if (L[k] >= SHORT && L[k] < LONG + 2) { /* A good place to come from: far enough, straight, out of the wood and not out of the open, from the far side of the picture and not from behind whoever looks (he looks north in the end), and along the lane if there is one */
        const u = X - camp[0], v = Y - camp[1], r = hyp(u, v), /* from outside, and not from some corner of the clearing */ q = (r < OUT ? 1e6 : 0) + 2.4 * Math.max(0, LONG - L[k]) + .7 * Math.max(0, L[k] - LONG) + 1.2 * (L[k] - r) + 5 * Math.max(0, v / r) + 2.5 * Math.max(0, u / r) + (room(X, Y) < 2 ? 0 : 2) + (d - L[k]) * .25 + (near ? .8 * Math.max(0, hyp(X - lane[0], (Y - lane[1]) * 2) - 2) : 0); if (q < bs) { bs = q; best = k; }
      }
      if (L[k] > LONG + 1) continue; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= w || b >= w) continue; const q = a + b * w, c = cost[q]; if (c > 1e8 || i && j && (cost[x + b * w] > 1e8 || cost[a + y * w] > 1e8)) continue; const s = CELL * hyp(i, j), e = d + s * (c + cost[k] * (k === k0 ? 0 : 1)) / 2; if (e < D[q] - 1e-6) { D[q] = e; L[q] = L[k] + s; from[q] = k; push(q, e); } }
    }
    if (best < 0 || bs > 1e5) continue; let P = []; for (let k = best; k >= 0; k = from[k]) P.push(at(k)); P[P.length - 1] = [gate[0], gate[1]];
    /* the steps of the lattice are pulled straight where there is room, and the corners rounded off as a wagon takes them */
    const line = (a, b) => { const m = Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / .2), o = []; for (let i = 0; i <= m; i++) o.push([a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m]); return o; }, airy = (a, b) => line(a, b).every(([x, y], i, A) => { const e = i * .2, f = (A.length - 1 - i) * .2, u = x - camp[0], v = y - camp[1]; return !shut(x, y) && room(x, y) > (e < .6 || f < .6 ? .30 : .52) && !(Math.abs(u) < 2.5 && v > -2.6 && v < 4); });
    const Q = [P[0]]; for (let i = 0; i < P.length - 1;) { let j = i + 1; for (let e = Math.min(P.length - 1, i + 12); e > i + 1; e--) if (airy(P[i], P[e])) { j = e; break; } Q.push(P[j]); i = j; }
    const e = Q[Q.length - 1], back = [e[0] - Math.sin(yaw) * .9, e[1] - Math.cos(yaw) * .9]; if (free([back], .30) && Q.length > 2 && hyp(Q[Q.length - 2][0] - e[0], Q[Q.length - 2][1] - e[1]) > 1.3) Q.splice(Q.length - 1, 0, back);
    let R = Q.flatMap((q, i) => (i ? line(Q[i - 1], q).slice(1) : [q])); for (let k = 0; k < 40; k++) R = R.map((q, i) => { if (!i || i === R.length - 1) return q; const o = [(R[i - 1][0] + 2 * q[0] + R[i + 1][0]) / 4, (R[i - 1][1] + 2 * q[1] + R[i + 1][1]) / 4]; return free([o], Math.min(.34, room(...q) - .002)) ? o : q; });
    R = R.filter((_, i) => i % 2 === 0 || i === R.length - 1).map((q) => q.map((v) => +v.toFixed(3))); const o = { gate: gate.map((v) => +v.toFixed(3)), P: R, /* and how far the next trunk is, so that nobody walks into one */ room: R.map(([x, y]) => +Math.min(1, room(x, y)).toFixed(2)) }, ways = PARK.map((p) => lay(o, p, camp).P); if (ways.every((P) => free(P, .22))) return o; if (ways.every((P) => free(P, .15))) second ||= o;
  }
  return second;
}
/* from one place and direction to another, as corners */
function curve(a, b, bow = .36) { const L = hyp(b[0] - a[0], b[1] - a[1]), h = L * bow, c = [a[0] + Math.sin(a[2]) * h, a[1] + Math.cos(a[2]) * h], d = [b[0] - Math.sin(b[2]) * h, b[1] - Math.cos(b[2]) * h], n = Math.max(8, Math.ceil(L * 5)), P = []; for (let i = 0; i <= n; i++) { const t = i / n, q = 1 - t; P.push([0, 1].map((j) => q * q * q * a[j] + 3 * q * q * t * c[j] + 3 * q * t * t * d[j] + t * t * t * b[j])); } return P; }
/* from the gate to where it is to stand, round the corner it takes on the way if it has one */
function into(gate, q, camp) { const on = ([x, y, a]) => [camp[0] + x, camp[1] + y, a], end = on([q.x, q.y, q.yaw]); return q.via ? [...curve(gate, on(q.via)), ...curve(on(q.via), end, .50).slice(1)] : curve(gate, end); }
/* the track, and from its end that curve */
function lay(track, q, camp) { let P = [...track.P, ...into(track.gate, q, camp).slice(1)]; /* the joint is rounded too */ for (let k = 0; k < 6; k++) P = P.map((q, i) => (i > track.P.length - 6 && i < track.P.length + 4 && i < P.length - 1 && i > 0 ? [(P[i - 1][0] + 2 * q[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * q[1] + P[i + 1][1]) / 4] : q)); const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, D, L: D[D.length - 1], trunk: D[track.P.length - 1], room: track.room || [] }; }
/* where that is after s tiles; before its beginning and after its end it goes straight on */
export function onWay(w, s) {
  const { P, D, L } = w; let i; if (s <= 0) i = 1; else if (s >= L) i = P.length - 1; else { let a = 1, b = P.length - 1; while (a < b) { const m = (a + b) >> 1; if (D[m] < s) a = m + 1; else b = m; } i = a; }
  const k = (s - D[i - 1]) / (D[i] - D[i - 1] || 1), a = P[i - 1], b = P[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
/* how far aside of the track somebody can walk there */
const aside = (w, s, u) => { let lo = 1, hi = w.room.length - 1, m = 1; if (hi < 1 || s >= w.D[hi]) return u; for (let e = -4; e <= 4; e++) { const q = Math.max(0, s + e * .22); lo = 1; hi = w.room.length - 1; while (lo < hi) { const k = (lo + hi) >> 1; if (w.D[k] < q) lo = k + 1; else hi = k; } m += Math.min(1, w.room[lo]) / 9; } m -= 1; return Math.sign(u) * Math.min(Math.abs(u), Math.max(.10, (m - .16) * 1.0)); };
const course = (w, s, r = .16) => { const a = onWay(w, s - r), b = onWay(w, s + r); return Math.atan2(b[0] - a[0], b[1] - a[1]); };
/* everything about one walk. track: findTrack; camp: the middle of the camp */
export function trek(track, camp, { speed = .85 } = {}) {
  const W = ENDS.map((q) => lay(track, q, camp));
  /* all set off at once and in their order, the last a little way down the track; the first keeps the pace, and each of the others comes to rest when it has room */
  const s0 = [...BEHIND.map((d) => AHEAD - d), AHEAD + MARCH[8].v, AHEAD - CART];
  const R = W.map((w, i) => w.L - s0[i]), flat = (i, v) => R[i] / v + SPEEDUP / 2 + STOP / 2, T0 = flat(0, speed), LAG = 1.5, T = [T0, T0 + .5, T0 + 1.6, flat(3, speed), T0 + .45], lag = [0, 0, LAG, 0, 0], V = R.map((r, i) => r / (T[i] - lag[i] - SPEEDUP / 2 - STOP / 2));
  /* the soft spot, a good way before the camp: the last and heaviest wagon all but sticks in it */
  const mire = { t0: T[2] * .50, t1: T[2] * .50 + 3.1 };
  const gone = (i, t) => { const v = V[i], q = T[i] - lag[i]; t = clamp(t, 0, T[i]); if (i === 2) t -= LAG * soft((t - mire.t0) / (mire.t1 - mire.t0)); return t < SPEEDUP ? v * t * t / (2 * SPEEDUP) : t > q - STOP ? R[i] - v * (q - t) * (q - t) / (2 * STOP) : v * (t - SPEEDUP / 2); };
  return { W, T, total: Math.max(...T), mire, V, s0, from: track.P[0], at: (i, t) => s0[i] + gone(i, t), gone };
}
/* a wagon at a moment: its middle, which way it stands, how far it has come (for its wheels), and its two horses, who are round the bend before it is */
export function wagonAt(K, i, t) {
  const Q = ENDS[i], s = K.at(i, t), w = K.W[i], n = Q.len * .62, a = onWay(w, s - n), b = onWay(w, s + n), stand = t >= K.T[i], v = Q.len + HITCH.v;
  const end = soft((s - (w.L - 1.1)) / 1.1), yaw = near(Math.atan2(b[0] - a[0], b[1] - a[1]), Q.yaw, end), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, c = onWay(w, s + v), hy = near(course(w, s + v), Q.yaw, end);
  return { x, y, yaw, s, moving: !stand, horse: [x + (c[0] - x) * (1 - end) + Math.sin(yaw) * v * end, y + (c[1] - y) * (1 - end) + Math.cos(yaw) * v * end, hy] };
}
const near = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };
/* One of the nine: where, which way, what he does, how far he has walked, how high he sits. act 1 walks, 19 pushes, 30 pulls, 10 sits, 11 waves, 0 stands (army-gl.js) */
export function walkerAt(K, i, t) {
  const m = MARCH[i], w = m.way ? 3 : m.w, T = K.T[w], left = T - t, env = clamp(left / 2.5), W = K.W[w], h = i * 2.17 + .6;
  if (m.ride) { const q = wagonAt(K, w, t); return { x: q.x + Math.sin(q.yaw) * m.v, y: q.y + Math.cos(q.yaw) * m.v, yaw: q.yaw, act: 10, ph: t * 2, h: m.ride }; }
  /* the two who push the handcart have it by the handles */
  if (m.cart) { const q = wagonAt(K, 4, t), c = Math.cos(q.yaw), n = Math.sin(q.yaw); return { x: q.x + c * m.u + n * m.v, y: q.y - n * m.u + c * m.v, yaw: q.yaw, act: left <= 0 ? 0 : 19, ph: t * 2, walked: left <= 0 ? undefined : K.gone(4, t), h: 0, step: m.step }; }
  if (m.way && left <= 0) return { x: W.P[W.P.length - 1][0], y: W.P[W.P.length - 1][1], yaw: near(.9, -2.2, soft(-left / .7)), act: left < -.9 ? 11 : 0, ph: t * 2.1, h: 0 };
  const stuck = w === 2 ? soft((t - K.mire.t0 + .2) / .7) * (1 - soft((t - K.mire.t1) / .8)) : 0, dv = (.055 * Math.sin(.53 * t + h) + .03 * Math.sin(1.1 * t + 2 * h)) * env * (1 - stuck) + (m.push ? .07 * stuck : 0), du = (.035 * Math.sin(.41 * t + 1.7 * h)) * env * (1 - stuck);
  const s = K.at(w, t) + (m.way ? 0 : m.v) + dv, u = m.way ? 0 : aside(W, s, m.u) + du, yaw0 = near(course(W, s, .45), m.way ? .9 : PARK[w].yaw, m.way ? 0 : soft((s - m.v - dv - (W.L - 1.1)) / 1.1)), [x, y] = place(K, w, m, s, u, dv, t, yaw0);
  /* he who leads the last wagon turns round to it, and leans on the bridle with both hands; the two behind it put their shoulders to it */
  const turned = m.back ? stuck : 0, standing = left <= 0;
  return { x, y, yaw: near(yaw0 + .05 * Math.sin(.7 * t + h) * env, yaw0 + PI, soft(turned * 1.15 - .1)), act: standing ? 0 : turned > .5 ? 30 : m.push && stuck > .3 ? 19 : 1, ph: standing ? t * 2 : turned > .5 ? t * 5 : 0, walked: K.gone(w, t) + dv + (m.push ? 1.6 * clamp((t - K.mire.t0) / (K.mire.t1 - K.mire.t0)) * .35 : 0), h: 0, step: m.step };
}
function place(K, w, m, s, u, dv, t, yaw) {
  const W = K.W[w], p = onWay(W, s), c = Math.cos(yaw), n = Math.sin(yaw), x = p[0] + c * u, y = p[1] - n * u; if (m.way) return [x, y];
  /* at the end he stands exactly where the minute that follows begins with him */
  const e = soft((K.at(w, t) - (W.L - 1.1)) / 1.1); if (!e) return [x, y]; const q = onWay(W, W.L), [ax, ay] = atWagon(w, m.u, m.v), X = q[0] - PARK[w].x + ax, Y = q[1] - PARK[w].y + ay, back = W.L - K.at(w, t); return [x + (X - Math.sin(PARK[w].yaw) * back - x) * e, y + (Y - Math.cos(PARK[w].yaw) * back - y) * e];
}
