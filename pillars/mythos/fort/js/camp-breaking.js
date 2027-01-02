/* A spare wagon is taken apart, in plain sight (Joseph, 1 Jan 2027: "Instead of just disappearing. They could maybe like be disassembled and used as part of the camp"; 2 Jan: "wagons persist/dismantle visibly").
   Two of them fetch the handcart to its tail, knock the irons off, draw the hoops and the stakes, and carry the boards to the stockpile, as many as hands hold. The wheels are rolled over to the long wagon, which is kept, and leaned there as its spare ones.
   Axles and pole go onto the handcart, which takes them to the logs: nobody has a log in his hands. When a warehouse stands, all of it rides there instead. Of the tumbril the floor stays, set down on its two end boards: a bench for the camp.
   What it gives is what it always gave (opening-founding.js, wagonDismantleYield). It is booked piece by piece as it is laid down, and not before. Only counts and places here; drawn in opening-arrival-gl.js. */
import { Day, DOES, PARK, PARKED, CARTSTOP, LADEN, OUT, IN, LOADED, BESIDE, TOWARD, atWagon, face, strikePlan, parkFrom } from "./camp-raising.js";
import { handCap } from "./carry-caps.js";
import { moveEnd, hands } from "./camp-moving.js";
import { closeEnd, standing, lying } from "./camp-life.js";
import { leadOver, BENCHED } from "./camp-closing.js";
const PI = Math.PI, hyp = Math.hypot, soft = (v) => ((v = v < 0 ? 0 : v > 1 ? 1 : v), v * v * (3 - 2 * v)), mix = (a, b, k) => a + (b - a) * k;
const near = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };

/* ---------- what a wagon is made of ---------- */
/* each piece as it is in the wagon: what it is, which good it becomes, and where: across, along, how high. In the order in which it comes off. The whole wagons are drawn from the same list (camp-parts.js), so nothing changes when the first is taken */
const CW = .135, TW = .132, both = (fn) => [-1, 1].flatMap(fn);
export const PIECES = [null,
  [...both((s) => [-1, 1].map((e) => ["cb_iron", "iron", s * (CW + .012), e * .325, .088])), ...[-.30, -.10, .10].map((z) => ["cb_hoop", "logs", 0, z, 0]), ...both((s) => [-.28, 0, .28].map((v) => ["cb_stake", "logs", s * (CW + .010), v, .082])),
    ["cb_seat", "planks", 0, .245, .178], ["cb_front", "planks", 0, .344, .110], ["cb_tail", "planks", 0, -.344, .110], ["cb_side", "planks", CW, 0, .148], ["cb_side", "planks", CW, 0, .108], ["cb_side", "planks", -CW, 0, .148], ["cb_side", "planks", -CW, 0, .108], ...Array.from({ length: 9 }, (_, i) => ["cb_floor", "planks", (i - 4) * .0300, 0, .094]),
    ["cb_axle", "logs", 0, -.22, .074], ["cb_axle", "logs", 0, .22, .074], ["cb_pole", "logs", 0, 0, 0]],
  [["cb_straps", "iron", 0, 0, .084], ["cb_side", "planks", TW, 0, .144], ["cb_side", "planks", TW, 0, .108], ["cb_side", "planks", -TW, 0, .144], ["cb_side", "planks", -TW, 0, .108], ["cb_axle", "logs", 0, -.22, .074], ["cb_axle", "logs", 0, .22, .074], ["cb_pole", "logs", 0, 0, 0],
    ["cb_bed", "", 0, 0, .094], ["cb_end", "", 0, .344, .110], ["cb_end", "", 0, -.344, .110]]];
/* its wheels: which side, and how far along. And where they lean afterwards: along the far side of the long wagon, those of the second before those of the first */
export const WHEEL_AT = [[-1, -.22], [1, -.22], [-1, .22], [1, .22]];
const ALONG = [-.27, -.09, .09, .27]; export const LEANS = (slot, j) => atWagon(0, -.165 - .046 - .032 * slot, ALONG[j]);
const WHEEL = .074;

/* and where the handcart stands meanwhile: across, along, and turned by how much */
const STANDS = [null, [-.30, -.85, 0], [0, -.85, 0]];

/* ---------- who does what ---------- */
const split = (n, most) => { const o = []; for (; n > 0; n -= most) o.push(Math.min(n, most)); return o; };
/* w: which wagon. o: { crew: [a, b], yields, slot, homes: if they have gone home since, where each comes from, kept: the camp has been given up meanwhile: { slot: which place its horses get with the others, park: the handcart is not wanted any more }, store: when a warehouse stands, { way, end, door } } */
export function breakPlan(loads, w, o) {
  const D = new Day(loads, { x: CARTSTOP[0], y: CARTSTOP[1], yaw: CARTSTOP[2] }), t = D.t, [a, b] = o.crew, q = PARK[w], all = PIECES[w], held = [], wheels = [], events = [], Y = o.yields, S = o.store;
  for (let i = 0; i < 9; i++) if (i !== a && i !== b) { D.p[i] = [99, 99 + i]; t[i] = 1e9; }
  D.muster([a, b], o.homes);
  /* the handcart to its tail */
  const [cu, cv, cy] = STANDS[w]; D.pushCart([a, b], atWagon(w, cu, cv), q.yaw + cy, w === 1 ? [[-2.05, 1.85], [-1.45, 2.04], [-.95, 1.98]] : [[-2.02, 1.72], [-1.85, 1.86]]);
  const side = (s, v) => [atWagon(w, s * (q.wide + .125), v), q.yaw - s * PI / 2], next = {}, cartload = []; let slots = 0;
  const grab = (g, n) => { const L = all.map((p, k) => [p, k]).filter(([p]) => p[1] === g).map(([, k]) => k), i = next[g] || 0; next[g] = i + n; return L.slice(i, i + n); };
  const rec = (who, g, n, ids, t0) => { const c = { who, g, n, ids, t0, t1: t0 + .28, t2: 1e9, t3: 1e9 }; held.push(c); return c; }, land = (c, to, at) => { c.to = to; c.t3 = at; c.t2 = Math.max(c.t1, at - .28); }, book = (t, g, n) => events.push({ t, g, n });
  const loosen = (i, s, v, T) => { const [p, f] = side(s, v); D.go(i, p, { dwell: T }); D.act(i, T, DOES.tap, { rate: 2.6, gear: ["hammer"], face: f }); }, lift = (i, g, n, ids) => { const c = rec([i], g, n, ids, t[i] + .2); D.act(i, .55, DOES.take, { once: 1 }); return c; }, beside = (s, v = .05) => { const [x, y] = D.cart.pos, e = D.cart.yaw; return [x + Math.cos(e) * s * .20 + Math.sin(e) * v, y - Math.sin(e) * s * .20 + Math.cos(e) * v]; };
  /* he knocks something loose, takes it, and carries it to its place on the stockpile, or lays it on the handcart */
  const stow = (c) => { c.rel = slots; slots += c.n; cartload.push(c); };
  const store = (i, g, n) => { const c = lift(i, g, n, grab(g, n)), o2 = { v: LADEN, act: DOES.carry, dwell: 1 }; D.reach(i, D.fronts(g), o2); land(c, "yard", t[i] + .30); D.act(i, .5, DOES.put, { once: 1, face: PI }); book(c.t3, g, n); };
  const aboard = (i, s, g, n) => { const c = lift(i, g, n, grab(g, n)); D.go(i, beside(s), { v: LADEN, act: DOES.carry, dwell: .8 }); land(c, "cart", t[i] + .3); stow(c); D.act(i, .5, DOES.put, { once: 1, face: D.cart.yaw - s * PI / 2 }); };
  const wheel = (i, j) => { const [s, v] = WHEEL_AT[j], [p, f] = side(s, v); D.go(i, p, { dwell: 2 }); D.act(i, 1.5, DOES.tap, { rate: 2.6, gear: ["hammer"], face: f }); const c = { who: [i], t0: t[i] + .1, t1: t[i] + .6, t2: 1e9, t3: 1e9 }; wheels[j] = c; D.act(i, .6, DOES.hand, { rate: 3 }); D.go(i, atWagon(0, -.165 - .25, ALONG[j]), { v: LADEN, dwell: 1 }); D.act(i, .7, DOES.hand, { rate: 3, face: PARK[0].yaw + PI / 2 }); land(c, LEANS(o.slot || 0, j), t[i] - .1); };
  /* who is free first takes the next thing */
  const jobs = [], put = (i, s, g, n) => (S ? aboard(i, s, g, n) : store(i, g, n)), rods = Math.max(0, (Y.logs || 0) - 3);
  split(Y.iron || 0, Math.min(2, handCap("iron"))).forEach((n, k) => jobs.push((i, s) => { loosen(i, s, k % 2 ? .12 : -.20, 1.5); put(i, s, "iron", n); }));
  (rods ? [Math.min(3, rods), rods - Math.min(3, rods)] : []).filter((n) => n > 0).forEach((n) => jobs.push((i, s) => { loosen(i, s, -.05, 1.6); aboard(i, s, "logs", n); }));
  split(Y.planks || 0, Math.min(4, handCap("planks"))).forEach((n, k) => jobs.push((i, s) => { loosen(i, s, [-.12, .05, -.2, .1][k % 4], 1.7); put(i, s, "planks", n); }));
  for (const j of jobs) { const i = t[a] <= t[b] ? a : b; j(i, i === a ? -1 : 1); }
  for (const [i, j] of [[a, 0], [b, 1], [a, 2], [b, 3]]) wheel(i, j);
  /* what rested on them has come down, and the two of them see to the rest */
  const [pa, fa] = side(-1, 0), [pb, fb] = side(1, 0); let bench = null; D.go(a, pa, { dwell: 4 }); D.go(b, pb, { dwell: 4 }); let t0 = D.meet([a, b]);
  if (w === 2) { D.act(a, 2.2, DOES.kneel, { face: fa, rate: .5 }); D.act(b, 2.2, DOES.kneel, { face: fb, rate: .5 }); bench = [t0 + .3, t0 + 2.0]; }
  const last = Math.min(3, Y.logs || 0); if (last) { t0 = D.meet([a, b]); const c = rec([a, b], "logs", last, grab("logs", last), t0 + .3); D.act(a, .6, DOES.take, { once: 1, face: fa }); D.act(b, .6, DOES.take, { once: 1, face: fb }); D.go(a, beside(-1, 0), { v: LADEN, act: DOES.carry }); D.go(b, beside(1, 0), { v: LADEN, act: DOES.carry }); t0 = D.meet([a, b]); land(c, "cart", t0 + .3); stow(c); D.act(a, .5, DOES.put, { once: 1, face: D.cart.yaw + PI / 2 }); D.act(b, .5, DOES.put, { once: 1, face: D.cart.yaw - PI / 2 }); }
  /* off the handcart again: what is timber slides, the rest they carry in */
  const slide = (list, to, each) => { t0 = D.meet([a, b]) + .2; let k = 0; for (const c of list) for (const id of c.ids) { held.push({ who: [], g: c.g, n: 1, ids: [id], t0: t0 + k * each, t1: t0 + k * each, t2: t0 + k * each, t3: t0 + k * each + .7, to }); book(t0 + k * each + .7, c.g, 1); k++; } for (const i of [a, b]) D.act(i, .4 + k * each + .7, DOES.hand, { rate: 3 }); };
  const timber = cartload.filter((c) => c.g === "logs"), rest = cartload.filter((c) => c.g !== "logs");
  if (S) {
    const E = S.end, from = w === 1 ? [] : [[-1.2, 1.98], [-.9, 2.0]]; D.pushCart([a, b], E, face(S.way[S.way.length - 2] || D.cart.pos, E), [...(S.side === "west" ? [...(w === 1 ? [[-1.3, 2.03]] : []), [-2.12, 2.02], [-2.45, 1.65], [-2.45, 1.1], [-2.3, .45]] : [...from, [.10, 2.03], ...OUT[S.side]]), ...S.way.slice(1, -1)]); slide(timber, S.door, .14);
    for (const c of rest) { const i = t[a] <= t[b] ? a : b, s = i === a ? -1 : 1; D.go(i, beside(s, 0)); const e = rec([i], c.g, c.n, c.ids, t[i] + .2); D.act(i, .55, DOES.take, { once: 1, face: D.cart.yaw - s * PI / 2 }); D.go(i, [S.door[0] + s * .05, S.door[1]], { v: LADEN, act: DOES.carry }); land(e, S.door, t[i] + .3); D.act(i, .5, DOES.put, { once: 1 }); book(e.t3, c.g, c.n); }
    if (o.kept?.park) D.pushCart([a, b], PARKED.slice(0, 2), PARKED[2], [...S.way.slice(1, -1).reverse(), ...parkFrom(S.side === "west" ? [[-2.3, .45], [-2.45, 1.1], [-2.45, 1.65], [-2.12, 2.0], [-1.3, 2.03]] : IN[S.side])]); else D.pushCart([a, b], CARTSTOP.slice(0, 2), CARTSTOP[2], [...S.way.slice(1, -1).reverse(), ...(S.side === "west" ? [[-2.3, .45]] : [...OUT[S.side]].reverse().concat(IN[S.side].slice(-1), [[-1.3, 2.03], [-2.05, 1.85], [-2.25, 1.3], [-2.2, .7], [-2.05, .62]]))]);
  } else {
    D.pushCart([a, b], BESIDE.logs, PI, [...(w === 1 ? [] : [[-1.2, 1.98]]), LOADED, ...TOWARD]); slide(timber, "yard", .16);
    if (o.kept?.park) D.pushCart([a, b], PARKED.slice(0, 2), PARKED[2], [[.80, .72], [.60, .76], [-.2, .76], [-1.0, .68], [-1.75, .55], [-2.2, .75], [-2.3, 1.3], ...parkFrom(null)]); else D.pushCart([a, b], CARTSTOP.slice(0, 2), CARTSTOP[2], [[.80, .72], [.60, .76], [-.2, .76], [-1.0, .68], [-1.72, .52], [-1.98, .62]]);
  }
  /* nobody sits there any more: the bench goes onto the long wagon with the rest, and its horses are led over to the others */
  const led = []; if (o.kept) { D.around = 1;
    if (w === 2) { const P = all.map((p, k) => [p[0], k]), lay = (i, kit, to, how) => { const s = kit === "cb_bed" ? -1 : 1; D.go(i, side(s, 0)[0], { dwell: 1 }); const c = rec([i], how, 1, P.filter(([k]) => k === kit).map(([, k]) => k), t[i] + .2); D.act(i, .7, DOES.take, { once: 1, face: side(s, 0)[1] }); D.skirt(i, D.behind(0, 0), { v: LADEN, act: DOES.carry }); D.reach(i, [0, 1, -1].map((k) => ({ to: D.behind(0, k * 1.3) })), { v: LADEN, act: DOES.carry, dwell: .8 }); land(c, to, t[i] + .32); D.act(i, .55, DOES.put, { once: 1, face: PARK[0].yaw }); }; lay(a, "cb_bed", [BENCHED[0]], "planks"); lay(b, "cb_end", BENCHED.slice(1), ""); }
    led.push({ ...leadOver(D, a, w, o.kept.slot), who: a }); /* and home: to the west round behind them, and not between them */ const h = o.homes?.[0]; if (!h || D.doorway(h, 0)[0][0] < -1) for (const p of [[3.42, .42], [3.30, -.36]]) D.go(a, p, { dwell: .1 });
  }
  D.dismiss([a, b], o.homes);
  return { w, led, T: Math.max(t[a], t[b]), crew: [a, b], people: D.L, held, bench, wheels, events: events.sort((x, z) => x.t - z.t), cartAt: (u) => D.cartAt(u), bad: D.bad };
}

/* ---------- a moment of it ---------- */
/* where a piece on the handcart lies: across, along, how high */
const onCart = (k) => [(k % 6 - 2.5) * .0235, 0, .158 + Math.floor(k / 6) * .0215];
/* Every piece of it: { kit, x, y, h, yaw, b, spin }; h is above the ground at b. at(i): where the one with that number is. lies(g, j): where the j-th next of a good comes to lie on the stockpile */
export function piecesAt(P, u, at, lies) {
  const q = PARK[P.w], out = [], c = P.cartAt(u), base = [q.x, q.y], push = (kit, V, b, spin = 0) => out.push({ kit, x: V[0], y: V[1], h: V[2], yaw: V[3], b: b || [V[0], V[1]], spin }), between = (A, B, k, up = 0) => [mix(A[0], B[0], k), mix(A[1], B[1], k), mix(A[2], B[2], k) + up * Math.sin(k * PI), near(A[3], B[3], k)];
  /* what rests on an axle whose wheels are gone comes down with it */
  const gone = (j) => soft((u - P.wheels[j].t0 - .1) / .5), sunk = (v) => (v < 0 ? gone(0) + gone(1) : v > 0 ? gone(2) + gone(3) : (gone(0) + gone(1) + gone(2) + gone(3)) / 2) / 2 * (WHEEL - .012), k2 = P.bench ? soft((u - P.bench[0]) / (P.bench[1] - P.bench[0])) : 0;
  const home = ([kit, , a, v, h]) => { let e = h, z = v; if (kit === "cb_axle" || kit === "cb_pole") e -= sunk(v); else if (P.bench && kit === "cb_bed") e = mix(h, .060, k2); else if (P.bench && kit === "cb_end") { z = mix(v, v * .66, k2); e = mix(h, 0, k2); } const [x, y] = atWagon(P.w, a, z); return [x, y, e, q.yaw]; };
  const ride = (r) => { const [a, v, h] = onCart(r), s = Math.sin(c.yaw), n = Math.cos(c.yaw); return [c.x + n * a + s * v, c.y - s * a + n * v, h, c.yaw]; };
  PIECES[P.w].forEach((p, k) => {
    let V = home(p), b = base; for (const h of P.held) { const j = h.ids.indexOf(k); if (j < 0) continue; if (u < h.t0) break; const from = V, to = h.to === "cart" ? ride(h.rel + j) : h.to === "yard" ? [...lies(h.g, j), PI] : Array.isArray(h.to[0]) ? h.to[j] : [h.to[0], h.to[1], .05 + j * .015, c.yaw];
      if (u >= h.t3) { if (Array.isArray(h.to[0])) { V = h.to[j]; b = atWagon(0, 0, 0); continue; } if (h.to !== "cart") { V = null; break; } V = to; b = [c.x, c.y]; continue; } b = null;
      if (!h.who.length) { V = between(from, to, soft((u - h.t0) / (h.t3 - h.t0)), .03); break; }
      /* boards on the shoulder, irons and rods in the arms, the axles between the two of them */
      const A = at(h.who[0]), B = h.who[1] !== undefined ? at(h.who[1]) : null, f = [Math.sin(A.a), Math.cos(A.a)], r = [f[1], -f[0]], m = .262 * (A.k || 1); let H;
      if (B) H = [(A.x + B.x) / 2, (A.y + B.y) / 2, .140 + (j % 3) * .022, near(from[3], c.yaw, .5)]; else if (h.g === "planks") H = [A.x + r[0] * .047 + f[0] * .01, A.y + r[1] * .047 + f[1] * .01, .775 * m + j * .0150, A.a]; else H = [A.x + f[0] * (.085 + (j % 2) * .018), A.y + f[1] * (.085 + (j % 2) * .018), .50 * m + (j >> 1) * .018, A.a + PI / 2];
      V = between(from, H, soft((u - h.t0) / (h.t1 - h.t0))); const e = soft((u - h.t2) / (h.t3 - h.t2)); if (e > 0) V = between(V, to, e); break; }
    if (V) push(p[0], V, b);
  });
  /* the wheels: on their axles, rolled along beside him, and leaned against the other wagon */
  P.wheels.forEach((h, j) => { const [s, v] = WHEEL_AT[j], [x, y] = atWagon(P.w, s * .160, v), F = [x, y, WHEEL, q.yaw + PI / 2]; if (u < h.t0) return push("millSpinCampWheel", F, base, j * .7); const L = [...h.to, WHEEL, PARK[0].yaw + PI / 2]; if (u >= h.t3) return push("cb_lean", [L[0], L[1], 0, L[3]]); const A = at(h.who[0]), f = [Math.sin(A.a), Math.cos(A.a)]; push("millSpinCampWheel", between(between(F, [A.x + f[1] * .085 + f[0] * .05, A.y - f[0] * .085 + f[1] * .05, WHEEL, A.a + PI / 2], soft((u - h.t0) / .5)), L, soft((u - h.t2) / (h.t3 - h.t2))), null, (A.walked || 0) / WHEEL); });
  return out;
}

/* ---------- it is begun, and it goes on ---------- */
const plans = new WeakMap();
const list = (op) => op?.journey?.breaking || [], planOf = (op, q) => { let P = plans.get(q); if (!P) plans.set(q, P = breakPlan(op.plan.loads, q.w, q)); return P; };
/* until when the handcart is wanted for it */
export const breakEnd = (op) => Math.max(-1e9, ...list(op).map((q) => q.t0 + planOf(op, q).T));
/* He has said so (the button): who takes it apart, and when, once the handcart is free. Returns what dismantleWagon does, and wait: in how many seconds they begin */
export function breakUp(R, id) {
  const op = R.opening, w = op.wagons.findIndex((q) => q.id === id), res = op.dismantleWagon(id); if (!res.ok || !op.journey || w < 1 || w > 2) return res;
  const J = op.journey, L = J.breaking ||= [], [cx, cy] = op.campCenter(), now = R.t;
  /* a warehouse: all of it goes there, as the town's own carriers would go */
  let store = null; const house = (R.w?.town?.() || []).find((b) => b.type === "warehouse" && !R.works?.[b.id]); if (house) { const f = house.foot || [0, 0, 1, 1], X = house.x - f[0] + f[2] / 2, Z = house.y - f[1] + f[3] / 2, half = Math.min(f[2], f[3]) / 2, dx = cx - X, dy = cy - Z, d = hyp(dx, dy) || 1, end = [X + dx / d * (half + .75) - cx, Z + dy / d * (half + .75) - cy], side = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "west" : "east") : dy < 0 ? "south" : "west", e = OUT[side][OUT[side].length - 1]; let way = [e, end]; try { const P = R.haul.way([cx + e[0], cy + e[1]], [cx + end[0], cy + end[1]]).P; if (P.length > 1) way = P.map((p) => [p[0] - cx, p[1] - cy]); } catch (_) { /* no way there yet: straight over */ } store = { way, end, side, door: [X + dx / d * (half + .12) - cx, Z + dy / d * (half + .12) - cy] }; }
  const V = J.life, over = V && (V.close || V.kept), H = hands(R, 2), t0 = Math.max(now + .4, H.ready, V?.close && !V.kept ? closeEnd(V) + .5 : 0, breakEnd(op) + .5, ...(J.life?.down || []).map((d) => d.t + strikePlan(op.plan, d.k).T + .5), moveEnd(R, op) + .5);
  L.push({ w, t0, crew: H.crew, homes: H.homes, store, ...(over ? { kept: { slot: (V.herd ||= []).push(w) - 1, park: !standing(op).length && (!lying(J) || J.move?.run) ? 1 : 0 } } : {}), slot: L.length, yields: { ...res.yields }, got: 0 }); return { ...res, wait: t0 - now };
}
/* what has been laid down by now is his, and not before (realm.js, step). give: storeGoods */
export function breaking(R, give) {
  const op = R.opening; for (const q of list(op)) {
    if (q.done) continue; const P = planOf(op, q), u = R.t - q.t0;
    while (q.got < P.events.length && P.events[q.got].t <= u) { const e = P.events[q.got++]; op.ledger?.recordTransfer({ commodity: e.g, qty: e.n, fromLocation: { kind: "yard", id: "temp_staging" }, toLocation: { kind: "warehouse", id: "main" }, carrierId: op.refugees[P.crew[0]]?.id, tick: Math.round(op.elapsedSec) }); give(R, { [e.g]: e.n }, { mode: "keep" }); }
    if (u >= P.T && q.got >= P.events.length) { q.done = 1; if (q.kept?.park && op.journey.life) op.journey.life.parked = Math.sin(P.cartAt(P.T).yaw) < 0 ? -1 : 1; }
  }
}
/* how far a wagon is. null: it stands whole; { P, u, busy }: they are at it, or done; false: it was broken up before this was kept, and nothing is left of it */
export function broken(op, w, now) { if (op.wagons[w]?.state !== "dismantled") return null; const q = list(op).find((k) => k.w === w); if (!q) return false; const u = now - q.t0; if (u < 0) return null; const P = planOf(op, q); return { P, u: Math.min(u, P.T), busy: u < P.T }; }
