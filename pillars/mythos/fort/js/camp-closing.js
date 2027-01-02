/* The camp is given up, in plain sight (Joseph: "No clipping/overlap, no pop-in"). When the last tent is down everybody has a bed at home, and three of them see to what is left: one throws earth on the fire, the torches are pulled up, the bench,
   the burnt ends and the stones of the hearth go onto the long wagon, the banner is taken up and set beside it, and the horses of the wagons that were taken apart are led over to the other two. Then they go home.
   What is left is the wagon that came first, laden with the camp, with its horses, the banner and the handcart: it stays, for a caravan. Before this all of it was gone at once, as soon as nobody was looking.
   Only counts and places here; drawn in opening-arrival-gl.js. */
import { Day, DOES, BARROW, PARK, RING, BANNER, TORCHES, CARTSTOP, PARKED, TO_PARKED, HITCH, LADEN, along, atWagon, face } from "./camp-raising.js";
const PI = Math.PI, hyp = Math.hypot, clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), soft = (v) => ((v = clamp(v)), v * v * (3 - 2 * v)), mix = (a, b, k) => a + (b - a) * k;
const near = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; }, long = (P) => { let L = 0; for (let i = 1; i < P.length; i++) L += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };

/* ---------- where it all comes to lie ---------- */
const Y0 = PARK[0].yaw, on = (u, v, h, turned = 0) => [...atWagon(0, u, v), h, Y0 + turned];
/* behind the sheets and the poles of the tents, at its tail: the floor of the tumbril on top of the poles, its two ends before it, the stones, the burnt wood, the torches upright in the corners */
const STONE = (i) => on((i % 4 - 1.5) * .066, -.445 - .088 * (i >> 2), .136, .2 * (i % 3 - 1)), STICK = (j) => on((j % 5 - 2) * .024, -.62, .146 + (j / 5 | 0) * .019, (j % 2 - .5) * .1), TORCH = (k) => on(k ? .118 : -.118, -.70, .265), BENCH = [on(0, -.03, .172), on(0, -.386, .166), on(0, -.404, .166)];
/* the banner: before the wagon, on the other side of its pole than its horses */
export const FLAG = [1.60, .04];
/* and where the two that were led over graze: pair by pair, across and down the map, and which way they look */
export const HERD = [[[2.74, .30, 2.5], [3.02, .08, 2.9]], [[2.64, 1.22, 2.2], [3.10, .88, 2.6]]];
/* the tiles all that needs, from the fire's own (camp-life.js). Two more for each pair that came over */
export const CARAVAN = [[2, 1], [2, 2], [2, 0]], HERDS = [[[3, 0]], [[3, 1]]];

/* ---------- the horses ---------- */
/* where the two of a wagon graze beside it (opening-arrival-gl.js, horses) */
export const grazing = (w) => { const q = PARK[w], [gu, gv] = q.graze, hx = q.x + Math.sin(q.yaw) * (q.len + HITCH.v), hy = q.y + Math.cos(q.yaw) * (q.len + HITCH.v), c = Math.cos(q.yaw), s = Math.sin(q.yaw); return [-1, 1].map((e) => { const u = e * (HITCH.u + .035) + gu, v = gv + (e > 0 ? .05 : -.03); return [hx + c * u + s * v, hy - s * u + c * v, q.yaw + e * .22]; }); };
const HORSE = .80, GAP = .62, LONG = [[0, 0, .06], [0, .13, .06], [0, -.13, .06]];
/* One of them takes both by the halter and goes before them. slot: which place of the herd. D: the day's plan. Returns what horsesAt reads */
export function leadOver(D, i, w, slot, after = 0) {
  const q = PARK[w], t = D.t, v = q.len + HITCH.v + .26 + Math.max(0, q.graze[1]) + .12, from = atWagon(w, q.graze[0], v), spot = HERD[slot]; D.go(i, from, { dwell: 1.5 }); D.till(i, after, DOES.stand); const t0 = t[i] + .9; D.act(i, 1.2, DOES.hand, { rate: 3, face: q.yaw + PI });
  /* round behind the long wagon and up on the far side of it, past where they are to stand */
  const P = [from, ...(w === 2 ? [[.35, 4.12]] : []), [1.45, 3.72], [2.62, 3.30], [3.24, 2.62], [3.26, 1.72], [3.34, slot ? 1.0 : .22]]; D.stroll(i, P, { v: HORSE }); D.act(i, 1.6, DOES.hand, { rate: 3, face: -PI / 2 });
  const H = grazing(w).map((h, n) => { const e = spot[n], W = [[h[0], h[1]], from, ...P.slice(1, -1), [3.16, e[1] + .42], [e[0], e[1]]], L = long(W); return { W, L, a0: h[2], a1: e[2], t0: t0 + .35 + n * GAP, t1: t0 + .35 + n * GAP + L / HORSE }; }); const led = { w, slot, H }, last = Math.max(...H.map((h) => h.t1)); /* nobody walks through them, nor through where they stand then */ [0, 1].forEach((n) => D.hold(`horse ${w}${n}`, H[n].t0, last + 40, (u) => { const h = horsesAt(led, u)[n]; return [h[0], h[1], h[2]]; }, LONG)); D.till(i, last - .6, DOES.stand, { face: -PI / 2 }); return led;
}
/* a moment of it: for each of the two [x, y, which way, is it walking, how far it has come] */
export const horsesAt = (led, u) => led.H.map((h) => { const s = clamp((u - h.t0) / (h.t1 - h.t0)) * h.L, p = along(h.W, s), a = along(h.W, Math.max(0, s - .17)), b = along(h.W, Math.min(h.L, s + .17)); let d = face(a, b); d = near(h.a0, d, soft(s / .45)); d = near(d, h.a1, soft((s - h.L + .5) / .5)); return [p[0], p[1], d, s > 0 && s < h.L, s]; });

/* ---------- who does what ---------- */
/* o: { crew: [a, b, c]; homes: for each, the way from the camp to his door; from: is he there already, and has to come; bench: the tumbril's floor stands there as one; pairs: whose horses are led over; park: nothing is left for the handcart to do } */
export function closingPlan(o) {
  const D = new Day([], { x: CARTSTOP[0], y: CARTSTOP[1], yaw: CARTSTOP[2] }), t = D.t, [a, b, c] = o.crew, things = [], led = [], out = {}; for (let i = 0; i < 9; i++) if (!o.crew.includes(i)) { D.p[i] = [99, 99 + i]; t[i] = 1e9; }
  /* the handcart stands where it stands */ D.hold("cart", 0, 120, () => CARTSTOP, BARROW);
  D.patient = 1; D.muster(o.crew, o.homes.map((h, j) => (o.from?.[j] ? h : null)));
  const take = (i, list, T = .62, more = {}) => { const t0 = t[i] + .2; list.forEach(([kit, from, to], n) => things.push({ kit, from, to, who: i, n, of: list.length, t0, t1: t0 + (kit === "cb_bed" ? .6 : .36), t2: 1e9, t3: 1e9, ...more })); D.act(i, T, DOES.take, { once: 1, face: more.face }); return things.slice(-list.length); }, lay = (i, L, T = L[0].kit === "cb_bed" ? .95 : .7, f = Y0) => { for (const q of L) { const T2 = q.kit === "cb_bed" ? .6 : .36; q.t2 = t[i] + .18; /* when he has turned to it */ q.t3 = q.t2 + T2; } D.act(i, T, DOES.put, { once: 1, face: f }); };
  /* behind the wagon, where there is room */
  const TAIL = [0, 1, -1].map((k) => ({ to: D.behind(0, k * 1.3) })), stow = (i, L) => { D.reach(i, TAIL, { v: LADEN, act: DOES.carry, dwell: .8 }); lay(i, L); };
  /* earth on the fire */
  D.go(a, [-.33, .10], { dwell: 4 }); out.t0 = t[a] + .9; D.act(a, 3.8, DOES.dig, { rate: 5, gear: ["hoe"], face: face([-.33, .10], [0, 0]) }); out.t1 = out.t0 + 1.9; out.t2 = out.t1 + 5.5;
  /* the torches */
  const torch = (i, k) => { const [x, y] = TORCHES[k]; D.go(i, [x + .03, y + .15], { dwell: 1.6 }); D.act(i, .9, DOES.hand, { rate: 4, face: PI }); out["torch" + k] = t[i] + .2; stow(i, take(i, [["camp_torch", [x, y, .13, 0], TORCH(k)]], .62, { how: "up", face: PI })); };
  torch(b, 0); torch(c, 1);
  if (o.bench) { const [x, y] = atWagon(2, 0, 0), S = [1, -1].map((s) => atWagon(2, s * (PARK[2].wide + .11), 0)), bed = [x, y, .060, PARK[2].yaw], ends = [1, -1].map((s) => [...atWagon(2, 0, s * .227), .033, PARK[2].yaw]);
    /* its floor on his shoulder, and the two ends in the other's arms */ const go = (i, s) => D.go(i, S[s], { dwell: 1.4 }); go(b, 0); const L1 = take(b, [["cb_bed", bed, BENCH[0]]], .8, { how: "shoulder", face: PARK[2].yaw - PI / 2 }); out.bench = L1[0].t0; go(c, 1); D.till(c, t[b] + .2); const L2 = take(c, ends.map((e, k) => ["cb_end", e, BENCH[1 + k]]), .7, { face: PARK[2].yaw + PI / 2 }); stow(b, L1); stow(c, L2); }
  /* the burnt ends, when it has stopped smoking, and the stones, two at a time: whoever is free */
  const free = (L = o.crew) => L.reduce((m, i) => (t[i] < t[m] ? i : m)), jobs = [(i) => { D.go(i, [-.29, .06], { dwell: 1 }); D.till(i, out.t2, DOES.stand, { face: PI / 2 }); out.wood = t[i] + .22; stow(i, take(i, Array.from({ length: 9 }, (_, j) => ["camp_stick", [.012 * (j % 3 - 1), .012 * (j / 3 | 0), .05 + .014 * (j % 3), j * .7], STICK(j)]), .7, { face: PI / 2 })); },
    ...[0, 2, 4, 6].map((k) => (i) => { const A = PI + (k + .5) * PI / 4, p = [Math.sin(A) * .36, Math.cos(A) * .36], L = [0, 1].map((j) => { const q = PI + (k + j) * PI / 4; return ["p_stone", [Math.sin(q) * RING, Math.cos(q) * RING, 0, q], STONE(k + j)]; }); D.go(i, p, { dwell: 1 }); D.till(i, Math.max(t[i], out.t2 - 1.5), DOES.stand); const T = take(i, L, .7, { face: A + PI }); out["stone" + k] = out["stone" + (k + 1)] = T[0].t0; stow(i, T); })];
  for (const j of jobs) j(free());
  /* the banner: he loosens the earth, draws it out, goes round before the wagon with it and sets it there */
  const flag = (i) => { const [x, y] = BANNER; D.go(i, [x - .30, y + .03], { dwell: 3 }); const t0 = t[i]; D.act(i, 1.5, DOES.dig, { rate: 5, gear: ["hoe"], face: PI / 2 }); out.loose = [t0 + .2, t[i]]; D.act(i, .9, DOES.hand, { rate: 3, face: PI / 2 }); out.draw = t[i] - .3; D.go(i, [FLAG[0] - .30, FLAG[1] - .02], { act: DOES.carry, v: LADEN, dwell: 3 }); D.act(i, .7, DOES.hand, { rate: 3, face: PI / 2 }); out.set = t[i] - .2; D.act(i, 1.5, DOES.tap, { rate: 2.6, gear: ["hammer"], face: PI / 2 }); };
  const first = free(); flag(first); const rest = o.crew.filter((i) => i !== first);
  if (o.park) { /* who is there first takes the handle that is farther off */ rest.sort((m, n) => t[m] - t[n]); D.pushCart(rest, PARKED.slice(0, 2), PARKED[2], TO_PARKED); D.hold("cart", D.cart.free, D.cart.free + 60, () => PARKED, BARROW); }
  /* the horses, one pair behind the other */
  let after = 0; (o.pairs || []).forEach((w, slot) => { const i = free(rest), q = leadOver(D, i, w, slot, after); after = q.H[0].t0 + 3.2; led.push({ ...q, who: i }); });
  const T1 = Math.max(...o.crew.map((i) => t[i])); /* and home; round the horses, and round the handcart where it stands now */
  o.crew.forEach((i, j) => { const west = o.homes[j][0][0] < -1, l = led.find((q) => q.who === i); if (west && l?.slot === 0) D.go(i, [3.34, -.46]); if (o.homes[j][0][0] < 2 && l && (l.slot === 1 || !west) && o.park) for (const p of west ? [[2.42, 3.0], [1.36, 3.04]] : l.slot ? [[2.42, 3.0]] : [[3.44, 1.5], [2.60, 3.06]]) D.go(i, p); }); D.dismiss(o.crew, o.homes);
  /* how much is left of the fire, the torches and the banner where they stood: the stages camp-parts.js draws them from */
  const S = (u) => ({ fire: (n) => (n === "lit" ? 1 - soft((u - out.t0) / (out.t1 - out.t0)) : n === "smoke" ? (u < out.t2 ? 1 : 0) : n === "ash" ? 1 : n.startsWith("wood") ? (u < out.wood ? 1 : 0) : u < out[n] ? 1 : 0), torches: (n) => { const k = n.slice(-1); return n.startsWith("in") || n.startsWith("lit") ? (u < out["torch" + k] - (n.startsWith("lit") ? .5 : 0) ? 1 : 0) : 0; }, banner: (n) => (n === "hole" ? 1 - soft((u - out.draw) / .8) : n === "fast" ? 1 - soft((u - out.loose[0]) / (out.loose[1] - out.loose[0])) : u < out.draw ? 1 : 0) });
  return { T: Math.max(...o.crew.map((i) => t[i])), T1, crew: o.crew, people: D.L, things, led, out, S, park: o.park, cartAt: (u) => D.cartAt(u), bad: D.bad, /* who has the banner, and how far it is in his hands or out of them: from where it stood, and to where it is set */ flag: (u) => (u < out.draw ? null : u >= out.set ? { at: FLAG, k: 0 } : { who: first, at: u < out.draw + 1 ? BANNER : FLAG, k: Math.min(soft((u - out.draw) / .5), soft((out.set - u) / .5)) }) };
}
/* the stages in which those three parts can be, for camp-gl.js */
export const LEFT = { fire: ["lit", "smoke", "ash", "wood0", "wood1", "wood2", ...Array.from({ length: 8 }, (_, i) => "stone" + i)], torches: ["in0", "in1", "lit0", "lit1"], banner: ["hole", "up", "set", "fast"] };

/* Every thing of it at a moment: { kit, x, y, h, yaw, b }, h above the ground at b. at(i): where the one with that number is, and how big. */
export function thingsAt(P, u, at) {
  const out = []; for (const [id, q] of P.things.entries()) {
    if (u < q.t0) continue; if (u >= q.t3) { out.push({ id, kit: q.kit, x: q.to[0], y: q.to[1], h: q.to[2], yaw: q.to[3], b: atWagon(0, 0, 0) }); continue; }
    const A = at(q.who), m = .262 * (A.k || 1), f = [Math.sin(A.a), Math.cos(A.a)], r = [f[1], -f[0]]; let V;
    if (q.how === "shoulder") V = [A.x + r[0] * .05 + f[0] * .01, A.y + r[1] * .05 + f[1] * .01, .80 * m, A.a]; else if (q.how === "up") V = [A.x + r[0] * .05 + f[0] * .05, A.y + r[1] * .05 + f[1] * .05, .60 * m, 0]; else if (q.kit === "camp_stick") V = [A.x + f[0] * .085, A.y + f[1] * .085, .53 * m + (q.n % 3) * .018 + (q.n / 3 | 0) * .018, A.a + PI / 2 + (q.n % 2 - .5) * .1]; else { const e = (q.n - (q.of - 1) / 2) * (q.kit === "p_stone" ? .070 : .018), side = q.kit === "p_stone" ? 1 : 0; V = [A.x + f[0] * (.085 + (side ? 0 : e)) + r[0] * (side ? e : 0), A.y + f[1] * (.085 + (side ? 0 : e)) + r[1] * (side ? e : 0), .50 * m, A.a]; }
    const fly = (X, Y, k, up) => [mix(X[0], Y[0], k), mix(X[1], Y[1], k), mix(X[2], Y[2], k) + up * Math.sin(k * PI), near(X[3], Y[3], k)]; V = fly(q.from, V, soft((u - q.t0) / (q.t1 - q.t0)), .02); const d = soft((u - q.t2) / (q.t3 - q.t2)); if (d > 0) V = fly(V, q.to, d, .03); out.push({ id, kit: q.kit, x: V[0], y: V[1], h: V[2], yaw: V[3], b: u < q.t2 ? [A.x, A.y] : atWagon(0, 0, 0) });
  } return out;
}

/* ---------- what stays ---------- */
/* what lies on the long wagon of it by now, when nobody has it in his hands any more: the same places. bench: was there one */
export const laden = (bench) => [...[0, 1].map((k) => ["camp_torch", TORCH(k)]), ...(bench ? ["cb_bed", "cb_end", "cb_end"].map((kit, k) => [kit, BENCH[k]]) : []), ...Array.from({ length: 9 }, (_, j) => ["camp_stick", STICK(j)]), ...Array.from({ length: 8 }, (_, i) => ["p_stone", STONE(i)])];
export const BENCHED = BENCH;
/* in whose hands the banner is; the pole a little before his shoulder */
export const inHand = (A) => [A.x + Math.cos(A.a) * .035, A.y - Math.sin(A.a) * .035];
