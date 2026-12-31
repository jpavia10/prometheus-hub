/* How people get about, for whoever draws them (crowd.js). Nothing here changes the town: it only says how what the town already knows is to be seen from one picture to the next.
   No drawing, no three.js, so all of it can be tested. */
const PI = Math.PI, TAU = PI * 2, fr = (v) => v - Math.floor(v), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (v) => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v), hyp = Math.hypot;
/* the short way round from b to a */
export const round = (a, b) => { const d = (a - b) % TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d; };

/* ---------- between two steps of the town ---------- */
/* The town moves in steps of a tenth of a second (realm.js, STEP). Whoever is drawn straight from it stands still for six pictures and then leaps: a carrier went .17 of a tile at a time. glide() answers with the same
   carrier, gang or batch of work (everything about it is read through to the real one) but with where he is, which way he faces, how far he has walked and how long he has been at it worked out for this very moment, a tenth of a
   second behind. */
export const STEP = .1;
const LINE = ["x", "y", "px", "py", "bx", "by", "walked", "t", "sawTime"], CLOCK = new Set(["walked", "t", "sawTime"]), SEEN = new WeakMap(); /* these only grow, and begin again at nothing: from there nobody goes back */
export function glide(o, R) {
  let g = SEEN.get(o); const t = R.t;
  if (!g) { const keys = LINE.filter((k) => Number.isFinite(o[k])); SEEN.set(o, g = { v: Object.create(o), keys, a: keys.map((k) => o[k]), b: keys.map((k) => o[k]), a0: o.a || 0, a1: o.a || 0, t0: t, t1: t }); }
  const K = g.keys, A = g.a, B = g.b, v = g.v;
  let new1 = t !== g.t1; for (let i = 0; i < K.length && !new1; i++) new1 = o[K[i]] !== B[i];
  if (new1) {
    /* called up, sent home or away for hours: he is simply there */ const gap = t - g.t1; let far = !(gap > 0 && gap < .75); for (let i = 0; i < K.length && !far; i++) if (!CLOCK.has(K[i]) && Math.abs(o[K[i]] - B[i]) > .2 + 5 * gap) far = true;
    for (let i = 0; i < K.length; i++) { const n = o[K[i]]; A[i] = far || CLOCK.has(K[i]) && n < B[i] ? n : B[i]; B[i] = n; } g.a0 = far ? o.a || 0 : g.a1; g.a1 = o.a || 0; g.t0 = far ? t : g.t1; g.t1 = t;
  }
  const k = g.t1 > g.t0 ? clamp(1 - (STEP - (R.acc || 0)) / (g.t1 - g.t0), 0, 1) : 1;
  for (let i = 0; i < K.length; i++) v[K[i]] = A[i] + (B[i] - A[i]) * k; v.a = g.a0 + round(g.a1, g.a0) * k; return v;
}
/* a workshop's yard, with the batch it is at seen the same way: a hammer that is worked out from the batch strikes in every picture and not ten times a second */
const YARD = new WeakMap();
export function batch(y, R) { let v = YARD.get(y); if (!v) YARD.set(y, v = Object.create(y, { run: { value: null, writable: true, enumerable: true } })); v.run = y.run ? glide(y.run, R) : y.run; return v; }

/* the town as it is at this very moment, for what is worked out from its clock (R.t) */
const TOWN = new WeakMap();
export function clocked(R) { let v = TOWN.get(R); if (!v) TOWN.set(R, v = Object.create(R, { t: { value: 0, writable: true, enumerable: true } })); v.t = R.t - STEP + (R.acc || 0); return v; }
/* What is paid in once a second (a quarry's block, its truck) goes round and round from 0 to 1. This lets it roll on evenly from one payment to the next, a payment behind, and only ever forwards. Answers with the same thing, that
   one number apart */
const ROLL = new WeakMap();
export function rolling(o, key, R) {
  let g = ROLL.get(o); const now = R.t + (R.acc || 0), v = o[key]; if (!Number.isFinite(now) || !Number.isFinite(v)) return o; if (!g) { ROLL.set(o, g = { v: Object.create(o, { [key]: { value: v, writable: true, enumerable: true } }), from: v, to: v, at: now, last: now, dur: 1 }); return g.v; }
  const here = () => { const d = g.to - g.from; if (!d || now - g.at >= g.dur) return g.to; return fr(g.from + (d < 0 ? d + 1 : d) * clamp((now - g.at) / g.dur, 0, 1)); };
  if (v !== g.to) { const gap = now - g.last; if (!(gap > 0 && gap < 2.5)) g.from = v; else { g.from = here(); g.dur = Math.max(.1, gap); } g.to = v; g.at = g.last = now; }
  g.v[key] = here(); return g.v;
}

/* ---------- up and down a street ---------- */
/* There and back between two ends of a street, keeping to one side, for ever. At the end he slows down, stands a while, and comes back in a half circle on the other side: he never flips round on the spot.
   w: { x0, y0, ux, uy (which way the street runs), len, side (how far off its middle), pace, rest (how long he stands at each end), off (where in his round he began) }. Answers into o: x, y, a (which way he faces), walked, going, rest */
const RAMP = .5;
export function stroll(w, t, o = {}) {
  const r = Math.max(.07, Math.abs(w.side)), n = w.side < 0 ? -1 : 1, D = PI * r + w.len, go = D / w.pace + RAMP, half = go + w.rest, u = fr(t / (2 * half) + w.off) * 2 * half, back = u >= half, e = back ? u - half : u;
  /* he gets going in half a second and stops in half a second */ const s = e >= go ? D : e < RAMP ? w.pace * e * e / (2 * RAMP) : e > go - RAMP ? D - w.pace * (go - e) * (go - e) / (2 * RAMP) : w.pace * (e - RAMP / 2);
  /* the half circle comes first, then the street */ const k = back ? -1 : 1, ux = w.ux * k, uy = w.uy * k, ex = back ? w.x0 + w.ux * w.len : w.x0, ey = back ? w.y0 + w.uy * w.len : w.y0; let c, q, d;
  if (s < PI * r) { const f = s / r; c = -Math.cos(f); q = Math.sin(f); d = 0; o.a = Math.atan2(-ux, -uy) + n * f; } else { c = 1; q = 0; d = s - PI * r; o.a = Math.atan2(ux, uy); }
  o.x = ex + ux * d - uy * r * n * c - ux * r * q; o.y = ey + uy * d + ux * r * n * c - uy * r * q; o.walked = (back ? D : 0) + s; o.going = e < go ? 1 : 0; o.rest = e >= go; return o;
}

/* ---------- how somebody of his size goes at that speed ---------- */
/* v: tiles a second, tall: how tall he is on the picture, in tiles. A foot stays where it was put down, and with the legs the model has one round of both then takes him 2 × sin(amp) × his scale further (the test works it out from the joints). So the swing of the
   thigh (amp) follows from how fast he goes and how often he steps. Faster is longer steps first and quicker ones after. load: shorter and quicker; old: shorter still. */
export const LEG = 2 / .92; const MOST = LEG * .78; /* no longer than his legs reach: beyond that he has to step quicker */
export function gait(v, tall, load = 0, old = 0, o = {}) {
  const p = v / tall, f = Math.min(2.7, Math.max(p / MOST, (.80 + .30 * p) * (1 + .14 * load + .16 * old))), L = Math.max(.12, p / f); /* how far in one round, in his own heights */
  o.amp = Math.asin(clamp(L / LEG, 0, .78)); o.per = TAU / (L * tall); /* what a tile adds to the phase */ o.run = p > 2.3; return o;
}

/* ---------- picking up and setting down ---------- */
/* a porter (haul.js, trades.js) at a heap or a landing: he stoops, takes hold and comes up with it, or the same the other way round, once, in just the time the town gives him for it. h.t runs from the whole of it down to nothing */
const DOES = { load: 1.1, lift: 1, take: 1.1, drop: .8, put: .8, tip: .8 }, UP = .84, HELD = .36, HANDS = { act: 0, ph: 0, has: false };
export function porter(h, going, full, o = HANDS) {
  const T = DOES[h.st]; if (going || !T) { o.act = going ? full ? 6 : 1 : 0; o.ph = h.walked * 26; o.has = !!(going && full); return o; }
  const k = clamp(1 - h.t / T, 0, 1), f = UP * (h.st === "load" || h.st === "lift" || h.st === "take" ? k : 1 - k); o.act = LIFT; o.ph = f * TAU; o.has = f > HELD; return o;
}

/* Carriers go the same ways and stop at the same heaps. Each keeps to his own line on the way and to his own place at the stop, so that two of them are two and not one: how far he is from where the town has him, in tiles. It goes over from
   the one to the other slowly, and he never hops aside. b: { x, y, u, v: his own } */
const BESIDE = new WeakMap();
export function beside(o, a, going, own, dt) {
  let b = BESIDE.get(o); const r1 = fr(own * .6180339887 + .21), r2 = fr(own * .7548776662 + .57); let x, y; if (going) { const s = (r1 < .5 ? -1 : 1) * (.035 + .075 * r2); x = -Math.cos(a) * s; y = Math.sin(a) * s; } else { const f = r1 * TAU, r = .05 + .08 * r2; x = Math.sin(f) * r; y = Math.cos(f) * r; }
  if (!b) { BESIDE.set(o, b = { x, y }); return b; } const k = 1 - Math.exp(-7 * clamp(dt, 0, .2)); b.x += (x - b.x) * k; b.y += (y - b.y) * k; return b;
}

/* A horse and what it draws. When it has to go back the way it came the town turns the two about in one step; here they come round as a horse and cart do, in a bow, in about a second. x, y: the horse; bx, by: the axle. Answers with the axle and which way it all points */
const TOWED = new WeakMap(), BOW = 2.9;
export function towed(o, x, y, bx, by, dt) {
  const to = Math.atan2(x - bx, y - by); let q = TOWED.get(o); if (!q) TOWED.set(o, q = { yaw: to, bx, by, at: false }); const d = round(to, q.yaw); if (!(dt > 0) || dt > .4) q.yaw = to; else if (q.at || Math.abs(d) > .5) { q.at = Math.abs(d) > .04; q.yaw += clamp(d * 7 * dt, -BOW * dt, BOW * dt); } else q.yaw = to;
  const l = hyp(x - bx, y - by) || 1e-6; q.bx = x - Math.sin(q.yaw) * l; q.by = y - Math.cos(q.yaw) * l; return q;
}

/* ---------- one person, from picture to picture ---------- */
/* work that is done in strokes: when the strokes stop coming he does not stand there with the pick in the air */
const STROKES = new Set([3, 4, 5, 17, 27, 28, 29, 32, 43]);
export const WALKS = (a) => a === 1 || a === 2 || a === 6 || a === 41 || a === 42;
const IN = .28, OUT = .22, LIFT = 44, HEM = .60; /* in a long gown nobody takes longer strides than the gown lets them: it would stand out behind like a sail */
/* a person as he was last drawn. seed: what is his own */
export function person(seed = 0) { return { x: 0, y: 0, h: 0, a: 0, tx: 0, ty: 0, act: 0, ph: seed * TAU, amp: 0, w: 1, v: 0, seen: -9, vis: 1, way: 0, turning: 0, was: 0, last: 0, fast: false, gear: null, bye: undefined, stay: 0, idle: 0, seed }; }
const G = {};
/* The town says where somebody should be now and what he does (x, y, h, a, act, ph). This says how he gets there from where he was last seen: a person keeps on his feet. He turns in a third of a second and not in one picture;
   he comes out of one pose before he goes into the next; his legs go as far as he really moves; and if his work is suddenly somewhere else he walks over when that is near and open, or else he is gone in a moment
   here and comes up there. Whoever moves as he should is left exactly where the town has him.
   o: { n: which picture this is, dt, calm: false when the view itself has jumped (then all are simply there), tall, load, old, open(x0, y0, x1, y1), high(x, y), from: the door he comes out of if he was not on the picture until now, there: true and he does not come at all, but is simply there (at the edge of the picture, say), amble: he is off and in no hurry, at o.pace } */
export function follow(q, x, y, h, a, act, ph, gear, o) {
  const dt = o.dt, fresh = q.seen < 0 || !o.calm; if (!fresh && STROKES.has(act)) { q.idle = Math.abs(ph - q.was) < 1e-5 ? q.idle + dt : 0; if (q.idle > .25) act = gear ? 0 : 40; } let walk = WALKS(act), hop = false; /* no time has gone by: whatever is new is simply so */ const still = dt <= 0;
  if (fresh) { q.x = q.tx = x; q.y = q.ty = y; q.h = h; q.a = a; q.act = act; q.was = ph; q.w = 1; q.v = 0; q.amp = walk ? -1 : 0; q.way = q.turning = 0; q.vis = o.calm && !still && !o.there ? 0 : 1; q.gear = gear; q.last = ph; if (o.calm && !still && o.from) { q.x = o.from[0]; q.y = o.from[1]; q.h = o.high ? o.high(q.x, q.y) : h; q.a = Math.atan2(x - q.x, y - q.y); q.way = 1; q.act = walk ? act : 1; q.amp = 0; q.gear = walk ? gear : null; } }
  else if (hyp(x - q.tx, y - q.ty) > .06 + 3.4 * dt) { /* somewhere else all at once: a step or two he takes in any case */ hop = true; const e = hyp(x - q.x, y - q.y); q.way = still ? 0 : e < .95 || e < 2.6 && o.open && o.open(q.x, q.y, x, y) ? 1 : 2; }
  /* how fast the place he is wanted at goes on itself */ let goes = still || fresh ? 0 : Math.min(2.4, hyp(x - q.tx, y - q.ty) / dt); q.seen = o.n; q.tx = x; q.ty = y; const x0 = q.x, y0 = q.y;
  if (q.way === 2) { /* gone here ... */ q.vis -= dt / OUT; if (q.vis > 0) return q; q.vis = 0; q.way = 0; q.x = x; q.y = y; q.h = h; q.a = a; q.act = act; q.gear = gear; q.w = 1; q.amp = walk ? -1 : 0; q.was = q.last = ph; return q; }
  if (q.vis < 1) q.vis = Math.min(1, q.vis + dt / IN);
  if (hop) goes = 0; if (q.way === 1) { /* he walks over */ const dx = x - q.x, dy = y - q.y, d = hyp(dx, dy), s = (o.amble ? o.pace : Math.min(2.7, Math.min(1.1, .55 + d * .4) + goes)) * dt; if (d <= s + .004) { q.way = 0; q.x = x; q.y = y; q.h = h; } else { q.x += dx / d * s; q.y += dy / d * s; q.h = o.high ? o.high(q.x, q.y) : h; a = Math.atan2(dx, dy); act = WALKS(act) ? act : 1; walk = true; } }
  else { q.x = x; q.y = y; q.h = h; }
  /* which way he faces: as he is told, unless it is all at once */ const da = round(a, q.a); if (Math.abs(da) > .45 + 2 * dt && !still) q.turning = 1; if (q.turning && !still) { const s = clamp(da * (1 - Math.exp(-11 * dt)), -9 * dt, 9 * dt); if (Math.abs(da) < .03) { q.a = a; q.turning = 0; } else q.a += s; } else if (!q.turning) q.a = a;
  /* how fast he really goes. Some walk where they are, in a wheel or at a mill: their phase says so */ let d = hyp(q.x - x0, q.y - y0); if (walk && d < 1e-5 && !fresh) { const e = Math.abs(ph - q.was); if (e < 2.5) d = e / 26; } q.was = ph;
  if (!still && !fresh) { const v = Math.min(4, d / dt); q.v = q.v ? q.v + (v - q.v) * (1 - Math.exp(-9 * dt)) : v; }
  /* one pose at a time */ const mine = WALKS(q.act);
  if (mine && walk) { if (q.act !== act) { q.act = act; q.gear = gear; } gait(q.v, o.tall, o.load, o.old, G); if (q.v > .02) q.ph += d * G.per; const to = q.v > .02 ? o.gown ? Math.min(G.amp, HEM) : G.amp : 0; if (q.amp < 0) q.amp = fresh ? -1 : to; else q.amp += clamp(to - q.amp, -3.2 * dt, 3.2 * dt); q.w = 1; q.gear = gear; }
  else if (mine) { /* he stops: the feet come together */ q.amp = Math.max(0, q.amp) - 3 * dt; if (q.amp <= .03 || still) { /* whoever stops with a load in his arms still has it there when he begins to set it down */ q.w = still || act === LIFT && q.act !== 1 && q.act !== 2 ? 1 : 0; q.act = act; q.amp = 0; q.gear = gear; } }
  else if (q.act === act) { q.w = Math.min(1, q.w + dt / .20); q.gear = gear; }
  else if (q.act === LIFT && walk) { /* he has it up, or has put it down: from there he steps off */ q.act = act; q.w = 1; q.amp = 0; q.gear = gear; }
  else { q.w -= dt / .13; if (q.w <= 0 || still) { q.act = act; q.w = still ? 1 : 0; q.amp = walk && still ? -1 : 0; q.gear = gear; } }
  if (q.act === act) q.last = ph; const p = q.v / o.tall; q.fast = p > (q.fast ? 2 : 2.5); return q;
}
/* what the shader is told (iB.x, army-gl.js): the pose, and in what lies between two whole numbers how far the legs swing, or how far he has got into the pose */
export const REACH = .45;
export const told = (q) => WALKS(q.act) ? (q.act === 1 && q.fast ? 2 : q.act) + (q.amp < 0 ? 0 : clamp(q.amp * REACH, .004, .45)) : q.act - REACH * (1 - clamp(q.w, 0, 1));
/* and how far through it: his own legs when he walks, what the town says when he works, and where he stopped while he comes out of a pose */
export const phase = (q) => WALKS(q.act) ? q.ph : q.last;
/* somebody the town has no more use for, a moment longer. False when he is gone */
export function fade(q, dt) { q.vis -= dt / OUT; if (WALKS(q.act)) q.amp = Math.max(0, q.amp - 3 * dt); return q.vis > 0; }
/* how big he is drawn while he comes and goes */
export const grown = (q) => q.vis >= 1 ? 1 : ease(q.vis);
