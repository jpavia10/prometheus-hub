/* A building site: a house going up, changing or coming down, part by part, with the people who do it (Joseph, 23 Dec: "the construction and deconstruction
   animations have to be legit ... I want that to be extraordinary").
   Nothing here is an effect laid over a finished house. homes.js hands over the parts of the house he asked for and of the one that stands there. A part in
   both stays. One only in the old house is taken down, last up first down. One only in the new house is put up, in a crew's order. So a new wing opens the
   wall and the roof where it joins and leaves the rest alone. Each part has a moment, a way of moving, and someone at it (cues). realm.js keeps the time. */
import { matchBill, platesFor, yardFrame, openBays, orderFrame, yardLift, timeFrame } from "./raising.js";
import { Mesh, MAT as M, tone } from "./build.js"; import { home, STAGES, FLOOR } from "./homes.js"; import { Crafted } from "./crafted.js"; import { rising, works, aloft, upway } from "./rising.js"; import { model, placed } from "./draw.js"; import { piecesOf } from "./estate.js"; import { readPlan, cellsOf, doorIn, D4, sizeOf, yardOf } from "./plan.js";
const PI = Math.PI, HP = PI / 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, fr = (v) => v - Math.floor(v), ease = (k) => 1 - (1 - k) ** 3;
const ST = Object.fromEntries(STAGES.map((s, i) => [s, i])), HOW = { sink: 0, drop: 1, lower: 2, tilt: 3, lift: 4, swing: 5, daub: 6, slide: 7, set: 8, lay: 9, cob: 10, weave: 11, tackle: 12, sling: 13 };
/* how long each kind of work takes, one against another */
const TOIL = { ground: 1.4, footing: 1.1, sill: 1, frame: .62, floor: .7, rafters: .42, stakes: .7, wattle: 2.6, panels: 3.2, roof: .5, ridge: .3, chimney: 2.2, joinery: .8, dressing: .7 };
/* the model kit, noting which corners belong to which part */
class Kit extends Mesh { constructor() { super(0); this.parts = []; this.now = null; } part(stage, key, how, o = {}) { const v = this.p.length / 3, i = this.idx.length; if (this.now) { this.now.v1 = v; this.now.i1 = i; if (v > this.now.v0) this.parts.push(this.now); this.now = null; } if (stage >= 0) this.now = { stage, key, how, plate:o.plate, w: o.w ?? 1, lift: o.lift || 0, row: o.row || 0, run: o.run || 0, at: o.at, v0: v, i0: i }; } }
/* a house as parts: spec { plan, face, level, x0, y0 } with its corner on the land */
function partsOf(q, other) {
  /* the other buildings are drawn as they always are, and crafted.js breaks what is drawn into stones, boards and courses. plain: { key, yaw, k } says which one, how it is turned and how large; or { draw } */
  if (q.plain) { const p = readPlan(q.plan), great = /^big_beacon/.test(q.plain.key || ""), C = great ? null : new Crafted(yardFrame(q)); if (C) q.plain.draw ? q.plain.draw(C) : q.plain.list ? laidOut(C, q) : C.at(0, 0, 0, q.plain.yaw, () => model(C, q.plain.key), q.plain.k); const B = great ? /* weeks of work, laid course by course (rising.js) */ rising(q, other) : C.finish(), ox = q.x0 + p.w / 2, oz = q.y0 + p.d / 2; for (const t of B.parts) { t.stage = ST[t.stage]; middle(B, t, ox, oz); t.wing = 0; } q.straw = B.straw; const feet = B.feet.map((e, i) => ({ ...e, x: e.x + ox, z: e.z + oz, k: "f" + i })); return { B, ox, oz, parts: B.parts, q, p, feet }; }
  if (/[a-z]/.test(q.plan)) return whole(q); const B = new Kit(), p = readPlan(q.plan); home(B, q.plan, q.level, q.face, true, q.own || [0, 0], q.style); const ox = q.x0 + p.w / 2, oz = q.y0 + p.d / 2;
  for (const t of B.parts) { if (t.at) t.at = [t.at[0] + ox, t.at[1] + oz]; middle(B, t, ox, oz); t.wing = Math.floor(t.key / 100); }
  return { B, ox, oz, parts: B.parts, q, p };
}
/* a building with what belongs to it (estate.js): each piece is taken apart by itself, and they go up one after the other. What he adds on one side is built there; nothing else is touched */
function whole(q) {
  const p = readPlan(q.plan), ox = q.x0 + p.w / 2, oz = q.y0 + p.d / 2, B = new Mesh(0), parts = [], feet = []; piecesOf(q.plan, q.level, q.face, q.own || [0, 0], q.style, true).forEach((g, n) => {
    const wing = g.what === "wing", K = wing ? new Kit() : new Crafted(); const tower = g.what === "core" && q.core, [dx, dy, dz] = !tower && g.at || [0, 0, 0]; tower ? placed(K, q.core) : g.raw ? g.raw(K) : g.draw(K); const F = wing ? K : K.finish(); if (dx || dy || dz) { for (let v = 0; v < F.p.length; v += 3) { F.p[v] += dx; F.p[v + 1] += dy; F.p[v + 2] += dz; } for (const e of F.feet) { e.x += dx; e.z += dz; } for (const t of F.parts) if (t.at) t.at = [t.at[0] + dx, t.at[1] + dz]; } const v0 = B.p.length / 3, i0 = B.idx.length; for (const k of ["p", "n", "c", "m", "u"]) { const to = B[k], from = F[k]; for (let i = 0; i < from.length; i++) to.push(from[i]); } for (let i = 0; i < F.idx.length; i++) B.idx.push(F.idx[i] + v0);
    for (const t of F.parts) { if (!wing) t.stage = ST[t.stage]; if (t.at) t.at = [t.at[0] + ox, t.at[1] + oz]; t.v0 += v0; t.v1 += v0; t.i0 += i0; t.i1 += i0; t.g = n; t.wing = wing ? Math.floor(t.key / 100) : 0; middle(B, t, ox, oz); parts.push(t); }
    if (wing) { const mine = new Set(g.cells.map((c) => c.join())); for (const [i, j] of g.cells) D4.forEach(([a, b], f) => { if (!mine.has((i + a) + "," + (j + b))) feet.push({ x: q.x0 + i + .5 + a * .4, z: q.y0 + j + .5 + b * .4, a, b, tx: Math.abs(b), tz: Math.abs(a), len: 1 }); }); } else for (const e of F.feet) feet.push({ ...e, x: e.x + ox, z: e.z + oz }); q.straw = q.straw || F.straw;
  }); feet.forEach((e, i) => { e.k = "f" + i; }); return { B, ox, oz, parts, q, p, feet };
}
/* a stretch of small pieces: their models where they stand, and for ground that is only laid (a field, a street, a ditch) the ground itself, a patch at a time */
function laidOut(C, q) {
  for (const it of q.plain.list) { const n = C.faces.length; placed(C, [it]); if (!it[0].startsWith("wallSeg")) continue; /* a stone wall is two faces with broken stone thrown in between, and that rises with them */ let top = 0, area = 0; for (const f of C.faces.slice(n)) { const y = f.V.map((v) => v.p[1]), lo = Math.min(...y); if (Math.max(...y) - lo > .03 || f.V[0].n[1] < 90) continue; const w = Math.max(...f.V.map((v) => v.p[0])) - Math.min(...f.V.map((v) => v.p[0])) + Math.max(...f.V.map((v) => v.p[2])) - Math.min(...f.V.map((v) => v.p[2])); if (w > area) { area = w; top = lo; } } const [x, y, z, yaw] = it[2], L = it[3][1]; for (let h = y + .13; h < top - .05; h += .13) C.at(x, 0, z, yaw, () => C.poly([[-.36, h, L], [.36, h, L], [.36, h, 0], [-.36, h, 0]], { m: M.RUBBLE, c: "#9a917f", ao: .78, uv: [[0, 0], [.72, 0], [.72, L], [0, L]] })); } for (const [x, y, z, m] of q.plain.soil || []) C.box(x, y - .05, z, 1, .066, 1, { ...SOIL[m] || SOIL.earth, skip: "nsew" }); }
const SOIL = { earth: { m: M.SOIL, c: "#6d5138", ao: 1 }, stone: { m: M.FLAG, c: "#a39a88", ao: 1 }, wood: { m: M.PLANK, c: "#a07a50", ao: 1 }, dug: { m: M.SOIL, c: "#4d3a29", ao: 1 } };
/* where a part is, which way it looks, and what it is known by: the same piece in the old house and the new one stays where it is */
function middle(B, t, ox, oz) { let x = 0, y = 0, z = 0, lo = 1e9, hi = -1e9, nx = 0, nz = 0, c = 0; for (let v = t.v0; v < t.v1; v++) { const a = B.p[v * 3], b = B.p[v * 3 + 1], d = B.p[v * 3 + 2]; x += a; y += b; z += d; if (b < lo) lo = b; if (b > hi) hi = b; nx += B.n[v * 4]; nz += B.n[v * 4 + 2]; c += B.c[v * 4] + B.c[v * 4 + 1] * 3 + B.m[v * 4] * 7; } const n = t.v1 - t.v0; Object.assign(t, { x: x / n + ox, y: y / n, z: z / n + oz, lo, hi, nx: nx / n, nz: nz / n }); t.sig = [t.stage, n, Math.round(t.x * 200 + .137), Math.round(t.y * 200 + .137), Math.round(t.z * 200 + .137) /* never on the edge between two numbers, as so many corners are */, c.toFixed(0)].join(); }
/* a pole, a plank, a rope: what a site is made of besides the house */
const POLE = { c: "#a98b5c", ao: 1 }, ROPE = { c: "#d8c8a0", ao: 1 };

/* The whole job as one mesh and a list of cues. now: the house he wants, or null when it comes down for good. was: the one that stands there, or null.
   secs: how long it will take. free(x, y): is that tile open ground */
export function plot(now, was, secs, free = () => true) {
  const N = now && partsOf(now, was), W = was && partsOf(was, now), box = now || was, P = readPlan(box.plan), ox = box.x0 + P.w / 2, oz = box.y0 + P.d / 2; const have = new Map(); if (W) for (const t of W.parts) have.set(t.sig, t); const kept = new Set(); if (N && W) for (const t of N.parts) if (have.has(t.sig)) { t.kept = 1; kept.add(t.sig); }
  const up = N ? N.parts.filter((t) => !t.kept) : [], down = W ? W.parts.filter((t) => !kept.has(t.sig)) : []; /* wing by wing in a big house, stage by stage; within a stage they work round the walls, or along one slope and then the other, from the bottom up */
  // GA-12. Complete the supporting structure across the entire footprint before
  // starting the next storey. A long L must not have a roof over an undug return.
  // Keep the model-specific order from Crafted for mills, keeps and workshops.
  const order = t => {
    const stage = t.stage, storey = Math.floor(t.key % 100 / 10);
    const floor = stage >= ST.sill && stage <= ST.floor;
    const rank = stage === ST.chimney ? ST.rafters - .5 : floor ? ST.sill : stage;
    const pitch = stage === ST.roof || stage === ST.rafters;
    const side = pitch && hyp(t.nx, t.nz) > 6 ? Math.atan2(t.nx, t.nz)
      : Math.atan2((t.at?.[0] ?? t.x) - ox, (t.at?.[1] ?? t.z) - oz);
    const course = stage === ST.roof ? Math.round(t.y * 40) : t.row;
    const lift = stage === ST.frame && t.how === "lift" ? 8 : t.lift;
    return [rank, floor ? storey : 0, stage, lift, stage === ST.chimney ? t.lo : course,
      t.wing, pitch ? Math.round(side / HP) : Math.round(side * 100), t.run, t.x + t.z];
  };
  function by(a, b) {
    for (let i = 0; i < a.ord.length; i++) {
      const d = a.ord[i] - b.ord[i]; if (d) return d;
    }
    return 0;
  }
  for (const t of [...up, ...down]) {
    t.ord ??= order(t);
    if (t.g !== undefined) t.ord = [t.g, ...t.ord];
  }
  const yardBuild=yardFrame(now);
  if(yardBuild){openBays(N);orderFrame(up,ST,now.plain.yaw);}
  if(yardFrame(was)){openBays(W);orderFrame(down,ST,was.plain.yaw);}
  const raises=yardBuild ? yardLift(N,up,secs,free) : !was ? platesFor(N,up,secs) : [];
  up.sort(by); down.sort((a, b) => by(b, a));
  const work = (t) => TOIL[STAGES[t.stage]] * (t.w ?? 1), toil = (L, k) => L.reduce((a, t) => a + work(t) * k, 0), rid = !now ? 1 : /^big_beacon/.test(now.plain?.key || "") ? .01 : .32, D = toil(down, rid), U = toil(up, 1), all = Math.max(.01, D + U), fetch = now && !box.carried ? Math.min(5.5, secs * .13) / secs : 0, lead = now ? fetch + .03 : .03, tail = .035, span = 1 - lead - tail; /* the site is marked out first and cleared last */ const slow = Math.max(.004, .85 / secs), long = (t) => t.how === "daub" ? slow * 4.5 : t.how === "lay" || t.how === "weave" ? slow * .72 : slow; let c = 0;
  for (const t of down) { t.out0 = lead + span * c / all; c += work(t) * rid; t.out1 = Math.min(1 - tail, Math.max(lead + span * c / all, t.out0 + long(t))); t.in0 = -2; t.in1 = -1; } for (const t of up) { t.in0 = lead + span * c / all; c += work(t); t.in1 = Math.min(1 - tail * .4, Math.max(lead + span * c / all, t.in0 + long(t))); t.out0 = 9; t.out1 = 10; }
  if(yardBuild)timeFrame(up,ST,box,1-tail,secs);
  else if(now&&!was)matchBill(up,ST,box,1-tail);
  // One plate gets a clear working interval per floor. Take that time
  // from the other framing operations on the same floor, never from
  // another material or an already-complete section.
  if (!yardBuild) for (const {t} of raises) {
    const i=up.indexOf(t), end=up[i+1]?.in0??1-tail;
    let k=i;
    while(k>0 && up[k-1].stage===t.stage && up[k-1].g===t.g)k--;
    const start=up[k].in0, duration=Math.min(2.65/secs,(end-start)*.4);
    if(k===i)continue;
    const ratio=(end-duration-start)/Math.max(1e-9,t.in0-start);
    for(let j=k;j<i;j++)up[j].in0=start+(up[j].in0-start)*ratio;
    t.in0=end-duration;
  }
  // A quick crew may place several stones concurrently. No upper layer
  // starts before the bed has settled. Reserve time inside each run instead
  // of extending hundreds of animations over the next stage of a short job.
  const phases = [];
  for (const [parts, start, end, stop] of [[down, "out0", "out1", up[0]?.in0 ?? 1-tail], [up, "in0", "in1", 1-tail]]) {
    for (let i=0, j; i<parts.length; i=j) {
      const first = parts[i], a = first[start];
      const course = t => t.how === "tackle" ? -1 : t.how === "lay" || t.how === "cob" || t.stage === ST.roof ? t.row : t.lift;
      for (j=i+1; j<parts.length; j++) {
        const t=parts[j];
        if (t.g !== first.g || t.stage !== first.stage || course(t) !== course(first)) break;
      }
      const b = parts[j]?.[start] ?? stop, room = b-a;
      for (let k=i; k<j; k++) {
        const t = parts[k], duration = Math.min(room*.48, long(t));
        const next = parts[k+1]?.[start] ?? stop;
        t[start] = a+(t[start]-a)*(1-duration/Math.max(room,1e-8));
        t[end] = Math.min(b, Math.max(next, t[start]+duration));
      }
      const name=STAGES[first.stage], last=phases.at(-1);
      if(last && last.name===name && last.removing===(parts===down)) { last.end=b; last.count+=j-i; }
      else phases.push({name, start:a, end:b, count:j-i, removing:parts===down});
    }
  }
  /* the walls' edges on the ground, outside: where people stand, and which way is out */
  const cells = new Set(); for (const o of [N, W]) if (o) for (const [i, j] of cellsOf(o.q.plan)) cells.add((o.q.x0 + i) + "," + (o.q.y0 + j)); let wall = { k: 1, set: cells }; const edges = []; for (const k of cells) { const [i, j] = k.split(",").map(Number); D4.forEach(([a, b], f) => { if (!cells.has((i + a) + "," + (j + b))) edges.push({ i, j, f, k: [i, j, f].join(), x: i + .5 + a * .4, z: j + .5 + b * .4, a, b, tx: Math.abs(b), tz: Math.abs(a), len: 1 }); }); }
  /* a house fills its tiles. Other buildings have walls where they have them, so people go to those, and round them */
  let feet = [N, W].flatMap((o) => o && o.feet || []); if (feet.length) { const solid = new Set(); for (const e of feet) for (let u = -e.len / 2; u <= e.len / 2 + .01; u += .06) for (const d of [0, .06]) solid.add(Math.floor((e.x + e.tx * u - e.a * d) * 8) + "," + Math.floor((e.z + e.tz * u - e.b * d) * 8)); wall = { k: 8, set: solid }; } else feet = edges;
  const near = new Map(), edgeAt = (x, z, nx = 0, nz = 0) => { const key = Math.round(x * 5) + "," + Math.round(z * 5) + "," + Math.round(nx * 3) + "," + Math.round(nz * 3), on = (e) => { const m = Math.max(.02, e.len / 2 - .1), v = clamp((x - e.x) * e.tx + (z - e.z) * e.tz, -m, m); return { ...e, u: v, px: e.x + e.tx * v, pz: e.z + e.tz * v }; }; let best = near.get(key); if (!best) { let bd = 1e9; for (const e of feet) { const m = Math.max(.02, e.len / 2 - .1), v = clamp((x - e.x) * e.tx + (z - e.z) * e.tz, -m, m), d = hyp(x - e.x - e.tx * v, z - e.z - e.tz * v) - (nx * e.a + nz * e.b) * .3; if (d < bd) { bd = d; best = e; } } near.set(key, best); } return on(best); };

  /* ---- one mesh: the kept, the new and the old, each corner with its moment ---- */
  const great = !!box.plain && /^big_beacon/.test(box.plain.key || ""), gear = []; let floors = []; if (great && now) { if (W) for (const t of down) { t.mx = t.x - W.ox; t.mz = t.z - W.oz; } floors = works(now.level, up, down, (...a) => gear.push(a), 1 - tail, slow); }
  const G = new Mesh(0), T = [], V = []; const add = (src, t, dx, dz) => { const B = src.B, b0 = G.p.length / 3; const n = Math.hypot(t.nx, t.nz), e = n > 14 || t.ang !== undefined ? null : edgeAt(t.x, t.z), ang = t.ang !== undefined ? t.ang : e ? Math.atan2(e.a, e.b) : Math.atan2(t.nx, t.nz), how = HOW[t.how] ?? 1; const pv = how === HOW.swing || how === HOW.tilt || how === HOW.daub || how === HOW.sink ? [t.x - ox, t.lo, t.z - oz] : [t.x - ox, t.y, t.z - oz]; if (how === HOW.swing) { /* a rafter turns on its foot */ let s = 0, sx = 0, sz = 0; for (let v = t.v0; v < t.v1; v++) if (B.p[v * 3 + 1] < t.lo + (t.hi - t.lo) * .25) { s++; sx += B.p[v * 3]; sz += B.p[v * 3 + 2]; } if (s) { pv[0] = sx / s + dx; pv[2] = sz / s + dz; } }
    const i0 = t.in0 ?? -2, i1 = t.in1 ?? -1, o0 = t.out0 ?? 9, o1 = t.out1 ?? 10, way = how + clamp(fr(ang / (2 * PI) + 1), 0, .998); for (let v = t.v0; v < t.v1; v++) { const q = v * 4; G.p.push(B.p[v * 3] + dx, B.p[v * 3 + 1], B.p[v * 3 + 2] + dz); G.n.push(B.n[q], B.n[q + 1], B.n[q + 2], B.n[q + 3]); G.c.push(B.c[q], B.c[q + 1], B.c[q + 2], B.c[q + 3]); G.m.push(B.m[q], B.m[q + 1], B.m[q + 2], B.m[q + 3]); G.u.push(B.u[v * 2], B.u[v * 2 + 1]); T.push(i0, i1, o0, o1); V.push(pv[0], pv[1], pv[2], way); } for (let i = t.i0; i < t.i1; i++) G.idx.push(B.idx[i] - t.v0 + b0); };
  /* sticks inside a wall that stands can't be seen, so they aren't drawn */ let unseen = 0; if (N) for (const t of N.parts) if (t.kept && (t.stage === ST.stakes || t.stage === ST.wattle)) unseen += t.v1 - t.v0; else add(N, t, N.ox - ox, N.oz - oz); if (W) for (const t of down) add(W, t, W.ox - ox, W.oz - oz);
  /* things of the site itself: fn draws them, they come at a and go at b */
  const thing = (a, b, how, ang, fn, quick = slow) => { const v0 = G.p.length / 3; fn(G); let x = 0, y = 1e9, z = 0; const n = G.p.length / 3 - v0; for (let v = v0; v < v0 + n; v++) { x += G.p[v * 3] / n; z += G.p[v * 3 + 2] / n; y = Math.min(y, G.p[v * 3 + 1]); } for (let v = v0; v < v0 + n; v++) { T.push(a, a < 0 ? a + .5 : a + quick, b, b + quick); V.push(x, y, z, HOW[how] + clamp(fr(ang / (2 * PI) + 1), 0, .998)); } };
  for (const a of gear) thing(...a);
  /* a pole, a bearer, a rung: three faces are plenty for something this thin */
  const stick = (B, a, b, w, c) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hyp(...d) || 1, up = Math.abs(d[1]) > l * .9 ? [1, 0, 0] : [0, 1, 0]; let s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; const m = hyp(...s) || 1; s = s.map((v) => v / m); const t = [(s[1] * d[2] - s[2] * d[1]) / l, (s[2] * d[0] - s[0] * d[2]) / l, (s[0] * d[1] - s[1] * d[0]) / l], R = w * .62, at = (p, k) => { const g = k * 2.0944 + .5236, x = Math.cos(g) * R, y = Math.sin(g) * R; return [p[0] + s[0] * x + t[0] * y, p[1] + s[1] * x + t[1] * y, p[2] + s[2] * x + t[2] * y]; }; for (let k = 0; k < 3; k++) B.poly([at(a, k + 1), at(a, k), at(b, k), at(b, k + 1)].reverse(), { c, ao: 1 }); };
  // A pair of shear legs, cross-head and two tackles. Both standing ends
  // stay at the sheaves. Moving ends and the actual plate share one motion
  // in SITE_VERT, including while reversing or holding the work clock.
  const lifts=[];
  for (const {t,a,b,len} of raises) {
    const x=t.x-ox,z=t.z-oz,h=t.y,turn=t.ang, span=Math.min(yardBuild ? .96 : .47,len*.39);
    const heel=yardBuild ? t.lo-.004 : h-.018;
    const ropeWidth=yardBuild ? .008 : .005;
    const pace=Math.min(.48/secs,t.in0/5,(1-t.in1)/5);
    const p=(u,d,y)=>[x+b*u+a*d,y,z-a*u+b*d];
    const off=t.in1+pace*.78, top=h+.219;
    const beam={m:M.PLANK,c:"#765033",ao:1}, iron={m:M.METAL,c:"#574936",ao:1};
    for (const s of [-1,1]) {
      const u=s*span;
      thing(t.in0-pace*3,off+pace,"tilt",turn,B=>{
        B.bar(p(u,.329,0),p(u,.119,top),.024,beam);
        B.bar(p(u,.048,0),p(u,.119,top),.021,beam);
        B.bar(p(u,.059,.045),p(u,.32,.045),.016,beam);
        stick(B,p(u,.32,.018),p(s*span*.38,.122,top),.007,ROPE.c);
      },pace);
    }
    thing(t.in0-pace*2,off,"lower",turn,B=>{
      B.bar(p(-span-.064,.119,top),p(span+.064,.119,top),.033,beam);
      for(const s of [-1,1]){
        const u=s*span*.69;
        B.bar(p(u,.119,top),p(u,.119,top-.06),.022,iron);
        B.bar(p(u-.018,.119,top-.044),p(u+.018,.119,top-.044),.029,beam);
        stick(B,p(u,.119,top-.049),p(s*span,.326,.084),.005,ROPE.c);
      }
    },pace);
    const cable=(A,D,w)=>{
      const i=G.p.length/3;
      stick(G,A,D,w,ROPE.c);
      for(let v=i;v<G.p.length/3;v++){
        T.push(t.in0,t.in1,t.in1+.04*pace,off);
        V.push(x,h,z,HOW.sling+clamp(fr(turn/(2*PI)+1),0,.998));
      }
    };
    for(const s of [-1,1]){
      const u=s*span*.69;
      const half=yardBuild ? .041 : .024;
      cable(p(u,.119,top-.04),p(u,0,h+.046),ropeWidth);
      for(const d of [-half,half])cable(p(u,0,h+.046),p(u,d,heel),ropeWidth);
      cable(p(u,-half,heel),p(u,half,heel),ropeWidth);
    }
    lifts.push({a:t.in0,b:t.in1,x:t.x,z:t.z,y:h,len,turn,span});
  }
  /* marking out: a peg at every corner, string between them */
  const L = (x, z) => [x - ox, z - oz], grow = up.length > 0, first = up.find((t) => box.plain ? t.stage !== ST.ground : t.stage > ST.footing), strung = first ? first.in0 : .1;
  if (grow) for (const e of edges) { if (!(N && N.p.at(e.i - now.x0, e.j - now.y0))) continue; const tx = Math.abs(e.b), tz = Math.abs(e.a), o = .52, A = L(e.i + .5 + e.a * o - tx * .5, e.j + .5 + e.b * o - tz * .5), Q = L(e.i + .5 + e.a * o + tx * .5, e.j + .5 + e.b * o + tz * .5); thing(-1, strung, "drop", 0, (B) => { for (const [x, z] of [A, Q]) B.box(x, 0, z, .018, .10, .018, { ...POLE, taper: .003 }); B.bar([A[0], .075, A[1]], [Q[0], .075, Q[1]], .005, ROPE); }); }
  /* scaffolding, only where and while there is work above a man's reach. It climbs as the wall climbs: another lift of it when they need one */
  /* the Beacon has scaffolds and cranes of its own (rising.js) */ const high = great ? [] : [...down, ...up].filter((t) => t.y > .385 && t.stage < ST.dressing && (t.stage !== ST.floor || box.plain)), bays = new Map(), gap = 7 / secs; for (const t of high) { const e = edgeAt(t.x, t.z, t.nx / 127, t.nz / 127), a = t.in0 >= 0 ? t.in0 : t.out0, z = t.in0 >= 0 ? t.in1 : t.out1; if (box.plain && (hyp(t.x - e.px, t.z - e.pz) > .75 || yardBuild && e.len<.15)) continue; let n = 0, k = e.k + "|"; /* it stands only while there is work up there: between two spells of it, it is gone */ while (bays.has(k + n) && a > bays.get(k + n).b + gap) n++; k += n; const b = bays.get(k) || { e, a: 9, b: -9, h: 0, L: [] }; b.a = Math.min(b.a, a); b.b = Math.max(b.b, z); const y = t.eave !== undefined ? t.eave + .03 : Math.min(t.y, box.plain ? 9 : (Math.max(N ? N.p.at(e.i - now.x0, e.j - now.y0) : 0, W ? W.p.at(e.i - was.x0, e.j - was.y0) : 0) || 1) * FLOOR + .05); b.h = Math.max(b.h, y); b.L.push([y, a]); bays.set(k, b); }
  const decks = [...bays.values()].filter((b) => b.b > b.a).map((b) => { const lifts = []; for (let y = .23; !lifts.length || y <= b.h - .15 + .02; y += FLOOR) { let a = 9; for (const q of b.L) if (!lifts.length || q[0] > y + .10) a = Math.min(a, q[1]); if (a > 8) break; lifts.push({ y: Math.min(y, Math.max(.2, b.h - .13)), a: Math.max(.004, a - 2.4 / secs) }); } return { ...b, lifts, b: Math.min(1 - slow * (1.6 + .3 * lifts.length), b.b + 1 / secs) }; });
  let nth = 0; for (const b of decks) { nth++; const { e } = b, at = (u, o) => L(e.x + e.a * o + e.tx * u, e.z + e.b * o + e.tz * u), ang = Math.atan2(e.a, e.b), h = e.len / 2, end = Math.max(.02, h - .03), few = e.len < .45;
    b.lifts.forEach((q, k) => { const y = q.y, y0 = k ? b.lifts[k - 1].y : 0, off = b.b + (b.lifts.length - 1 - k) * .3 * slow, C = POLE.c, P = (u, o, h) => { const [x, z] = at(u, o); return [x, h, z]; };
      /* one row of poles, and the bearers run back into the wall, as masons did it */ for (const u of few ? [-end] : [-end, end]) thing(q.a, off, k ? "lift" : "tilt", ang, (B) => stick(B, P(u, .19, k ? y0 + .1 : -.02), P(u, .19, y + .17), .019, C));
      for (const u of few ? [0] : [-end, 0, end]) thing(q.a + slow, off, "lift", ang, (B) => stick(B, P(u, -.02, y - .013), P(u, .22, y - .013), .013, C));
      thing(q.a + slow * 1.6, off, "lift", ang, (B) => { for (const o of [.098, .146]) { const p = at(0, o); B.at(p[0], 0, p[1], ang, () => B.box(0, y - .006, 0, e.len + .02, .012, .040, { c: o > .1 ? "#c4a570" : "#b39360", ao: 1, skip: "n" })); } });
      if (!few) thing(q.a + slow, off, "lift", ang, (B) => { const s = k & 1 ? -1 : 1; stick(B, P(-end * s, .2, y0 + .02), P(end * s, .2, y), .011, C); });
      /* a ladder to it, at every bay of a house and every third of something bigger */ if (e.len > .3 && (!box.plain || nth % 3 === 0)) thing(q.a + slow * 2, off, "tilt", ang, (B) => { const m = Math.min(.30, h - .12), o0 = k ? .19 : .34, o1 = k ? .13 : .20, H = y - y0 + .12, n = Math.round(H / .045); for (const x of [m, m + .08]) stick(B, P(x, o0, y0), P(x, o1, y0 + H), .012, C); for (let i = 1; i <= n; i++) { const v = i / (n + 1), o = o0 + (o1 - o0) * v, r = y0 + H * v; B.poly([P(m, o, r - .006), P(m + .08, o, r - .006), P(m + .08, o - .004, r + .006), P(m, o - .004, r + .006)], { c: "#c0a06c", ao: 1 }); } }); }); }

  /* the yard: where the stuff lies. On open ground beside the door if there is some */
  const rank = box.yard || yardOf(box, free), yard = { x: rank.x, z: rank.y, a: Math.atan2(rank.a, rank.b) };
  /* the wagon that brings it: in from the open, unloaded, and away again. No room for one, and the builders have carried it here themselves */
  let run = 0; for (let k = 1; k <= 6; k++) { if (!free(Math.floor(yard.x + rank.a * k), Math.floor(yard.z + rank.b * k))) break; run = k; } const cart = now && !box.quiet && !box.carried && run >= 2 ? { x: yard.x + rank.a * .62, z: yard.z + rank.b * .62, a: rank.a, b: rank.b, run, there: fetch, off: fetch + Math.min(.2, 4 / secs) } : null;
  { const ax = Math.abs(rank.b), az = Math.abs(rank.a), spot = (u, o) => L(yard.x + ax * u + rank.a * o, yard.z + az * u + rank.b * o); const mine = (S) => up.filter((t) => S.includes(STAGES[t.stage])), lvl = box.level, straw = soft(box);
    /* a heap of n things, one gone each time as much of the work is done; on the way down, one laid by each time that much is saved */
    const heap = (S, n, draw) => { const L1 = mine(S), L2 = now ? [] : down.filter((t) => S.includes(STAGES[t.stage])); for (let k = 0; k < n; k++) { if (L1.length) { const t = L1[Math.min(L1.length - 1, Math.floor((k + .4) / n * L1.length))]; const came = fetch + (n - 1 - k) / n * .02; thing(came, Math.max(came + slow * 1.2, t.in0 - slow), "lift", yard.a + PI, (B) => draw(B, n - 1 - k)); } if (L2.length) { const m = Math.max(1, Math.round(n * .45)); if (k < m) { const t = L2[Math.min(L2.length - 1, Math.floor((k + .8) / m * L2.length))]; thing(t.out1, 9, "drop", yard.a, (B) => draw(B, k)); } } } };
    /* where everything is carried (haul.js), what lies here is what has really come, and sites.js draws it */ const big = clamp(Math.round(4 + (U + D) / 9), 6, 20); if (!box.carried) { heap(["sill", "frame", "floor", "rafters"], big, (B, k) => { const row = k % 5, lay = Math.floor(k / 5), p = spot(-.40 + row * .036 + (lay % 2) * .018, -.02); B.at(p[0], .018 + lay * .034, p[1], ax ? 0 : HP, () => B.box(0, 0, 0, .032, .032, .46, { c: tone("#b8925c", .84 + .3 * fr(k * .37)), ao: 1 })); });
    heap(["footing", "chimney"].concat(lvl > 3 ? ["frame"] : []), Math.round(big * .7), (B, k) => { const a = k % 4, b = Math.floor(k / 4) % 2, y = Math.floor(k / 8), p = spot(-.02 + a * .062, -.05 + b * .075); B.box(p[0], y * .046, p[1], .056, .044, .062, { m: M.RUBBLE, c: tone("#b3a893", .85 + .3 * fr(k * .61)), ao: 1 }); });
    heap(["roof", "ridge"], Math.round(big * .8), (B, k) => { const a = k % 3, y = Math.floor(k / 3), p = spot(.30 + a * .07, -.03); straw ? B.at(p[0], .03 + y * .05, p[1], ax ? 0 : HP, () => B.blob(0, 0, 0, .042, { m: M.HAY, c: "#d2b160", sq: .62, seed: k, tiny: 1 })) : B.box(p[0], y * .03, p[1], .06, .028, .09, { m: M.TILE, c: lvl === 5 ? "#5d6470" : "#94583c", ao: 1 }); }); }
    if (mine(["panels"]).length) thing(fetch + .02, mine(["panels"]).slice(-1)[0].in1, "drop", 0, (B) => { const p = spot(.12, .2); B.box(p[0], 0, p[1], .2, .035, .13, { m: M.PLANK, c: "#7a5c3c", ao: 1 }); B.box(p[0], .026, p[1], .17, .014, .10, { m: M.PLASTER, c: "#cbb68f", ao: 1 }); }); /* the trough the daub is mixed in */
  }

  /* ---- cues: who has to be where, and when ---- */
  const cues = [], least = 2.3 / secs; let q = null; for (const t of great ? up.filter((v) => !v.what) /* a crane that is set up again is nobody's stone */ : [...down, ...up]) { const gone = t.in0 < 0, a = gone ? t.out0 : t.in0, b = gone ? t.out1 : t.in1, name = STAGES[t.stage], e = edgeAt(t.x, t.z, t.nx / 127, t.nz / 127), roof = ["roof", "ridge", "rafters", "chimney"].includes(name) && t.y > .3, k = e.k; if (q && q.gone === gone && (q.name === name && q.k === k && b - q.a < least * 2.6 || b - q.a < least)) { if (q.k !== k || q.name !== name) { q.b = Math.max(q.b, b); continue; } q.b = Math.max(q.b, b); q.n++; q.x += (t.x - q.x) / q.n; q.z += (t.z - q.z) / q.n; q.y += (t.y - q.y) / q.n; continue; } q = { k, a, b, n: 1, name, how:t.how, gone, e, x: t.x, z: t.z, y: t.y, roof }; cues.push(q); }
  const LOAD = { footing: "carrystone", chimney: "carrystone", sill: "carryplank", frame: "carryplank", floor: "carryplank", rafters: "carryplank", roof: soft(box) ? "carrywheat" : "carrystone", ridge: soft(box) ? "carrywheat" : "carrystone", stakes: "carryplank", wattle: "carryplank", panels: "carrysack", joinery: "carryplank", dressing: "carrybasket", ground: null }, ACT = { ground: [5, "hoe"], footing: [29, "hammer"], sill: [32, "hammer"], frame: [32, "hammer"], floor: [32, "hammer"], rafters: [32, "hammer"], stakes: [32, "hammer"], wattle: [5, null], panels: [5, null], roof: [32, "hammer"], ridge: [32, "hammer"], chimney: [29, "hammer"], joinery: [32, "hammer"], dressing: [5, null] };
  const deckAt = (e, t, y) => { let d = null; for (const b of decks) if (b.e.k === e.k && t >= b.a - 3 / secs && t <= b.b) for (const q of b.lifts) if (q.y <= y - .02 && t >= q.a) d = {...q,off:b.b}; return d; };
  for (const c of cues) { const e = c.e, m = Math.max(.02, e.len / 2 - .1), u = clamp((c.x - e.x) * e.tx + (c.z - e.z) * e.tz, -m, m), v = Math.min(.34, e.len / 2 - .04), dk = c.y > .3 ? deckAt(e, c.a, c.y) : null, at = (o, w) => [e.x + e.a * o + e.tx * w, e.z + e.b * o + e.tz * w]; c.face = Math.atan2(-e.a, -e.b); c.load = c.how === "lay" ? "carrystone" : c.how === "cob" ? "carrysack" : LOAD[c.name]; [c.act, c.gear] = c.how==="lay" ? [29,"hammer"] : ACT[c.name]; if (dk) { c.off=dk.off; const [gx, gz] = at(.36, v), [tx, tz] = at(.13, v); c.foot = [gx, gz]; c.top = [tx, dk.y + .02, tz]; if (c.roof && c.y > dk.y + .3) { c.x += e.a * .05; c.z += e.b * .05; c.spot = [c.x + e.a * .10, c.y + .03, c.z + e.b * .10]; } else { const [x, z] = at(.12, u); c.spot = [x, dk.y + .02, z]; } } else { const [x, z] = at(.27, u); c.spot = [x, 0, z]; } }
  const climb = great && now ? aloft(now.level, cues, ox, oz, floors) : null;
  return { mesh: G, T, V, phases, lifts, climb, cues, cart, yard: [yard.x, yard.z], ox, oz, secs, wall, inside: within(wall), edges, box, unseen, stays: W ? W.parts.filter((t) => kept.has(t.sig)).length / W.parts.length : 0 };
}
/* is a spot inside a wall */
const within = ({ k, set }) => (x, z) => set.has(Math.floor(x * k) + "," + Math.floor(z * k));
/* a job made ready to be handed from the background thread to the picture, and opened again there */
export function pack(j) { const { mesh: G, inside, ...o } = j, box = { ...j.box }, m = { p: new Float32Array(G.p), n: new Int8Array(G.n), u: new Float32Array(G.u), c: new Uint8Array(G.c), m: new Uint8Array(G.m), idx: new Uint32Array(G.idx) }, T = new Float32Array(j.T), V = new Float32Array(j.V); void inside; if (box.plain) box.plain = { ...box.plain, draw: undefined }; return [{ ...o, box, mesh: m, T, V }, [...Object.values(m), T, V].map((a) => a.buffer)]; }
export const unpack = (m) => ({ ...m, inside: within(m.wall) });
const soft = (q) => q.plain ? !!q.straw : q.level < 3 || q.style === "cottage";

/* the way round the house on the ground, from a to b: straight if nothing stands between, else by its corners */
export function around(a, b, inside) {
  const hit = (p, q) => { const n = Math.ceil(hyp(q[0] - p[0], q[1] - p[1]) / .08); for (let i = 1; i < n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; if (inside(x + .08, z + .08) || inside(x - .08, z - .08) || inside(x + .08, z - .08) || inside(x - .08, z + .08)) return true; } return false; }; if (!hit(a, b)) return [a, b];
  const R = 4, x0 = Math.floor(Math.min(a[0], b[0])) - 5, z0 = Math.floor(Math.min(a[1], b[1])) - 5, w = (Math.ceil(Math.max(a[0], b[0])) + 5 - x0) * R, d = (Math.ceil(Math.max(a[1], b[1])) + 5 - z0) * R, id = (p) => clamp(Math.round((p[0] - x0) * R), 0, w - 1) + clamp(Math.round((p[1] - z0) * R), 0, d - 1) * w, pos = (k) => [x0 + (k % w) / R, z0 + Math.floor(k / w) / R]; const from = new Int32Array(w * d).fill(-2), Q = [id(a)], goal = id(b); from[Q[0]] = -1; for (let h = 0; h < Q.length; h++) { const k = Q[h]; if (k === goal) break; const x = k % w, z = Math.floor(k / w); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + i, Z = z + j, n = X + Z * w; if (X < 0 || Z < 0 || X >= w || Z >= d || from[n] !== -2) continue; const p = pos(n); if (n !== goal && (inside(p[0] + .06, p[1] + .06) || inside(p[0] - .06, p[1] - .06))) continue; from[n] = k; Q.push(n); } }
  if (from[goal] === -2) return [a, b]; const L = []; for (let k = goal; k >= 0; k = from[k]) L.push(pos(k)); L.reverse(); L[0] = a; L[L.length - 1] = b; const o = [a]; for (let i = 0; i < L.length - 1;) { let j = L.length - 1; while (j > i + 1 && hit(L[i], L[j])) j--; o.push(L[j]); i = j; } return o;
}
/* Fit each builder's journeys into the same clock used by the mesh. A
   long job can afford a fetch. A short job needs a crew on the platform
   handing off pieces. Never run a backlog of gestures after the work. */
export function dayOf(job, j, n) {
  const heap=[job.yard[0],0,job.yard[1]];
  const start=[heap[0]+(j-(n-1)/2)*.17,0,heap[2]+.08];
  const legs=P=>{
    let len=0;
    const L=P.map((p,i)=>{
      if(i)len+=hyp(p[0]-P[i-1][0],p[1]-P[i-1][1],p[2]-P[i-1][2]);
      return len;
    });
    return {P,L,len};
  };
  const flat=(a,b)=>around([a[0],a[2]],[b[0],b[2]],job.inside).slice(1).map(p=>[p[0],0,p[1]]);
  const climb=c=>c.top?[[c.foot[0],0,c.foot[1]],c.top,c.spot]:[c.spot];
  const journey=(from,to,fetch=false)=>{
    if(job.climb&&(from?.high||to.high))return [legs(upway(job.climb,(from||{spot:start}).spot,to.spot,flat))];
    const A=from?climb(from).reverse():[start], B=climb(to);
    const g=A[A.length-1];
    return fetch ? [legs([...A,...flat(g,heap)]),legs([heap,...flat(heap,B[0]),...B.slice(1)])]
      : [legs([...A,...flat(g,B[0]),...B.slice(1)])];
  };
  // The two falls are worked from under opposite ends of the crosshead.
  const pulls=j<2?(job.lifts||[]).map(l=>{
    const a=Math.sin(l.turn),b=Math.cos(l.turn),u=(j?1:-1)*(l.span??Math.min(.47,l.len*.39));
    return {a:l.a,b:l.b,act:30,face:l.turn+PI,name:"tackle",
      spot:[l.x+a*.390+b*u,0,l.z+b*.390-a*u]};
  }):[];
  let mine=job.cues.filter((_,i)=>i%n===j); if(job.climb)mine=mine.flatMap((c,i)=>{const b=Math.max(c.b,(mine[i+1]?.a??c.b)-.5/job.secs); return c.then&&c.off<b?[{...c,b:c.off-.5/job.secs},{...c,a:c.off,b,spot:c.then}]:[{...c,b}];}); /* nobody up there stands about until it's his turn again */
  const out=[], speed=1.10, sec=job.secs;
  let last=null,t=0;
  for(const c of [...mine,...pulls].sort((a,b)=>a.a-b.a || b.act-a.act)){
    const pulling=c.act===30;
    const a=c.a*sec;
    let b=c.b*sec;
    if(!pulling){
      if(pulls.some(l=>l.a<=c.a&&c.a<l.b))continue;
      const next=pulls.find(l=>l.a>c.a);
      if(next && (next.a-c.b)*sec<12)
        b=Math.min(b,next.a*sec-journey(c,next)[0].len/speed-.06);
    }
    // A platform can be struck before the building is complete. Reserve
    // a real way down, even when this is the last task for this builder.
    const exit=c.top?legs(climb(c).reverse()):null;
    if(exit)b=Math.min(b,c.off*sec-exit.len/speed);
    const hold=pulling ? .08 : Math.min(.42,(c.b-c.a)*sec*.52);
    if(b-Math.max(t,a)<hold)continue;
    let route=journey(last,c),distance=route[0].len;
    if(t+distance/speed>b-hold)continue;
    if(c.load&&!c.gone&&!pulling&&!c.top&&!last?.high&&(!last?.top||a-t>2)){
      const via=journey(last,c,true),d=via[0].len+via[1].len;
      if(t+d/speed<=b-hold&&d<=distance+Math.max(1.5,(a-t)*.82)){
        route=via;distance=d;
      }
    }
    const pace=clamp(distance/Math.max(.01,a-t),.64,speed);
    t=Math.max(t,a-distance/pace);
    for(let i=0;i<route.length;i++){
      const w=route[i],duration=w.len/pace;
      if(duration>.00001)out.push({kind:"walk",t0:t,t1:t+duration,w,load:i?c.load:null});
      t+=duration;
    }
    out.push({kind:"work",t0:t,t1:b,c});
    t=b;last=c;
    if(exit){
      const ground=exit.P.at(-1);
      out.push({kind:"walk",t0:t,t1:t+exit.len/speed,w:exit});
      t+=exit.len/speed;
      last={spot:ground};
    }
  }
  return {L:out,start};
}
/* where he is at a moment */
export function whereIs(day, t) {
  const L = day.L; let k = L.length - 1; while (k > 0 && L[k].t0 > t) k--; const s = L[k]; if (!s || t < L[0].t0) return { p: day.start, a: null, act: 0, gear: null }; if (s.kind === "work") { const c = s.c; if (t > s.t1) return { p: c.spot, a: c.face, act: 0, gear: null, up: !!c.top }; return { p: c.spot, a: c.face, act: c.act, elapsed:t-s.t0, gear: c.gear ? [c.gear] : null, up: !!c.top }; }
  const q = clamp((t - s.t0) / Math.max(.01, s.t1 - s.t0), 0, 1) * s.w.len, { P, L: D } = s.w; let i = 1; while (i < P.length - 1 && D[i] < q) i++; const a = P[i - 1], b = P[i] || a, l = (D[i] || 0) - D[i - 1] || 1, f = clamp((q - D[i - 1]) / l, 0, 1), dx = (b[0] - a[0]), dz = (b[2] - a[2]), steep = Math.abs(b[1] - a[1]) > hyp(dx, dz); return { p: [a[0] + dx * f, a[1] + (b[1] - a[1]) * f, a[2] + dz * f], a: hyp(dx, dz) > .001 ? Math.atan2(dx, dz) + (steep && b[1] < a[1] ? PI : 0) : null, act: t > s.t1 ? 0 : steep ? 31 : s.load ? 6 : 1, walked: q, climb: steep && t<=s.t1, gear: s.load && !steep && t<=s.t1 ? [s.load] : null };
}
void ease; void sizeOf;
