/* A building site: a house going up, changing or coming down, part by part, with the people who do it (Joseph, 23 Dec: "the construction and deconstruction
   animations have to be legit ... I want that to be extraordinary").
   Nothing here is an effect laid over a finished house. homes.js hands over the parts of the house he asked for and of the one that stands there. A part in
   both stays. One only in the old house is taken down, last up first down. One only in the new house is put up, in a crew's order. So a new wing opens the
   wall and the roof where it joins and leaves the rest alone. Each part has a moment, a way of moving, and someone at it (cues). realm.js keeps the time. */
import { matchBill, platesFor, yardFrame, openBays, orderFrame, yardLift, timeFrame } from "./raising.js";
import { spans, staging, onStacks, drawBay, drawTrodden, drawTrestles, drawBanker, drawTrough, drawReady, goodAt, fits, wet, armful, benchOf, HEAVY, waysOf } from "./sitekit.js";
import { madeOf } from "./made.js"; import { turns, breathe, WALK, HANDLE, STAY, brisk } from "./gangs.js"; import { Mesh, MAT as M, tone } from "./build.js"; import { home, STAGES, FLOOR } from "./homes.js"; import { Crafted } from "./crafted.js"; import { rising, works, aloft, upway } from "./rising.js"; import { model, placed } from "./draw.js"; import { piecesOf } from "./estate.js"; import { readPlan, cellsOf, doorIn, D4, sizeOf, yardOf } from "./plan.js";
const PI = Math.PI, HP = PI / 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, fr = (v) => v - Math.floor(v), ease = (k) => 1 - (1 - k) ** 3;
import { layRoad } from "./roadwork.js";
const ST = Object.fromEntries(STAGES.map((s, i) => [s, i])), HOW = { sink: 0, drop: 1, lower: 2, tilt: 3, lift: 4, swing: 5, daub: 6, slide: 7, set: 8, lay: 9, cob: 10, weave: 11, tackle: 12, sling: 13, grade: 14 };
/* how fast a load goes up on the rope, in tiles a second */ const HAUL = .45;
/* small work that goes with the one before it */ const WITH = { [ST.ridge]: ST.roof, [ST.dressing]: ST.joinery, [ST.wattle]: ST.stakes };
/* how long each kind of work takes, one against another */
const TOIL = { ground: 1.4, footing: 1.1, sill: 1, frame: .62, floor: .7, rafters: .42, stakes: .7, wattle: 2.6, panels: 3.2, roof: .5, ridge: .3, chimney: 2.2, joinery: .8, dressing: .7 };
/* how many are at it, as long as nobody has said (realm.js, hands) */ export const crewFor = (secs) => Math.max(2, Math.min(4, 1 + Math.round(brisk(secs) / 45)));
/* the model kit, noting which corners belong to which part */
class Kit extends Mesh { constructor() { super(0); this.parts = []; this.now = null; } part(stage, key, how, o = {}) { const v = this.p.length / 3, i = this.idx.length; if (this.now) { this.now.v1 = v; this.now.i1 = i; if (v > this.now.v0) this.parts.push(this.now); this.now = null; } if (stage >= 0) this.now = { stage, key, how, plate:o.plate, w: o.w ?? 1, lift: o.lift || 0, row: o.row || 0, run: o.run || 0, at: o.at, ...(o.ang !== undefined ? { ang: o.ang } : {}), ...(o.until ? { until: ST[o.until] } : {}), ...(o.spell ? { spell: o.spell } : {}), v0: v, i0: i }; } }
/* a house as parts: spec { plan, face, level, x0, y0 } with its corner on the land */
/* the Beacon stands under their hands for weeks: how it goes up, and where they stand, is in rising.js */ const isGreat = (q) => !!(q && q.plain) && /^big_beacon/.test(q.plain.key || "");
function partsOf(q, other) {
  if(q.plain?.road){
    const B=new Kit(),p=readPlan(q.plan),ox=q.x0+p.w/2,oz=q.y0+p.d/2;
    layRoad(B,q.plain.road,ST);
    for(const t of B.parts){
      middle(B,t,ox,oz);
      t.wing=0;
      t.strip=t.key;
    }
    return {B,ox,oz,parts:B.parts,q,p};
  }
  /* a building that says itself how it is put up (made.js) */
  const own = q.plain && !q.plain.draw && !q.plain.list && madeOf(q.plain.key); if (own) { const B = new Kit(), p = readPlan(q.plan), ox = q.x0 + p.w / 2, oz = q.y0 + p.d / 2, yaw = q.plain.yaw || 0, c = Math.cos(yaw), s = Math.sin(yaw), turn = (x, z) => [x * c + z * s, -x * s + z * c]; B.at(0, 0, 0, yaw, () => own.draw(B, own.level, true), q.plain.k); q.made = 1; q.straw = own.straw ? own.straw(own.level) : false; for (const t of B.parts) { if (t.at) { const [x, z] = turn(...t.at); t.at = [x + ox, z + oz]; } if (t.ang !== undefined) t.ang += yaw; middle(B, t, ox, oz); t.wing = Math.floor(t.key / 100); } const feet = own.feet(own.level).map((e, i) => { const [x, z] = turn(e.x, e.z), [a, b] = turn(e.a, e.b).map(Math.round); return { x: x + ox, z: z + oz, a, b, tx: Math.abs(b), tz: Math.abs(a), len: e.len, k: "f" + i }; }); return { B, ox, oz, parts: B.parts, q, p, feet }; }
  /* the other buildings are drawn as they always are, and crafted.js breaks what is drawn into stones, boards and courses. plain: { key, yaw, k } says which one, how it is turned and how large; or { draw } */
  if (q.plain) { const p = readPlan(q.plan), great = isGreat(q), C = great ? null : new Crafted(yardFrame(q)); if (C) q.plain.draw ? q.plain.draw(C) : q.plain.list ? laidOut(C, q) : C.at(0, 0, 0, q.plain.yaw, () => model(C, q.plain.key), q.plain.k); const B = great ? /* weeks of work, laid course by course (rising.js) */ rising(q, other) : C.finish(), ox = q.x0 + p.w / 2, oz = q.y0 + p.d / 2; for (const t of B.parts) { t.stage = ST[t.stage]; middle(B, t, ox, oz); t.wing = 0; } q.straw = B.straw; const feet = B.feet.map((e, i) => ({ ...e, x: e.x + ox, z: e.z + oz, k: "f" + i })); return { B, ox, oz, parts: B.parts, q, p, feet }; }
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

const DAYS = new WeakMap();
/* The whole job as one mesh and a list of cues. now: the house he wants, or null when it comes down for good. was: the one that stands there, or null.
   secs: how long it will take. free(x, y): is that tile open ground */
export function plot(now, was, secs, free = () => true, o = {}) {
  const N = now && partsOf(now, was), W = was && partsOf(was, now), great = isGreat(now || was), box = now || was, P = readPlan(box.plan), ox = box.x0 + P.w / 2, oz = box.y0 + P.d / 2; /* what is only there for a while (a trench is filled in again) is not there where a house has stood */ if (W) { const old = new Set(W.parts.filter((t) => t.until).map((t) => t.sig)); W.parts = W.parts.filter((t) => !t.until); if (N && old.size) N.parts = N.parts.filter((t) => !old.has(t.sig)); } const have = new Map(); if (W) for (const t of W.parts) have.set(t.sig, t); const kept = new Set(); if (N && W) for (const t of N.parts) if (have.has(t.sig)) { t.kept = 1; kept.add(t.sig); }
  const up = N ? N.parts.filter((t) => !t.kept) : [], down = W ? W.parts.filter((t) => !kept.has(t.sig)) : []; /* wing by wing in a big house, stage by stage; within a stage they work round the walls, or along one slope and then the other, from the bottom up */
  // GA-12. Complete the supporting structure across the entire footprint before
  // starting the next storey. A long L must not have a roof over an undug return.
  // Keep the model-specific order from Crafted for mills, keeps and workshops.
  const order = t => {
    if(t.strip!==undefined)return [t.stage,t.row,t.strip];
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
    if (t.ord) t.tier = t.ord[0]; else t.ord = order(t);
    if (t.g !== undefined) t.ord = [t.g, ...t.ord];
  }
  /* what of the ground beside it is spoken for (sitekit.js): known before anything is put up, so that nothing is put up in it */
  const taken = new Set(); for (const o of [N, W]) if (o) for (const [i, j] of cellsOf(o.q.plan)) taken.add((o.q.x0 + i) + "," + (o.q.y0 + j));
  const rank = box.yard || yardOf(box, free), yard = { x: rank.x, z: rank.y, a: Math.atan2(rank.a, rank.b) }, roads = new Set(rank.way || []);
  const open = (x, z) => free(x, z) && !taken.has(x + "," + z) && !roads.has(x + "," + z);
  /* the benches keep off the ground the cart needs, if there is other ground for them */ const lay = (is) => staging({ x: rank.x, z: rank.y, a: rank.a, b: rank.b, h: rank.h || 0 }, box.need, { bond: box.tie }, is, (x, z) => taken.has(x + "," + z)), stop = new Set(rank.stop || []);
  let stage = now && box.carried && box.need && box.yard ? lay((x, z) => open(x, z) && !stop.has(x + "," + z)) : null; if (stage && !stage.prep && stop.size) stage = lay(open);
  const yardBuild=yardFrame(now);
  if(yardBuild){openBays(N);orderFrame(up,ST,now.plain.yaw);}
  if(yardFrame(was)){openBays(W);orderFrame(down,ST,was.plain.yaw);}
  const raises=yardBuild ? yardLift(N,up,secs,free) : !was ? platesFor(N,up,secs,stage ? (x,z)=>onStacks(stage,x,z,.04) : undefined) : [];
  if (yardBuild) for (const t of up) delete t.tier; if (yardFrame(was)) for (const t of down) delete t.tier;
  up.sort(by); down.sort((a, b) => by(b, a));
  const work = (t) => TOIL[STAGES[t.stage]] * (t.w ?? 1), toil = (L, k) => L.reduce((a, t) => a + work(t) * k, 0), rid = !now ? 1 : great ? .01 : .32, D = toil(down, rid), U = toil(up, 1), all = Math.max(.01, D + U), fetch = now && !box.carried ? Math.min(5.5, secs * .13) / secs : 0, lead = now ? fetch + .03 : .03, tail = .035, span = 1 - lead - tail; /* the site is marked out first and cleared last */ const slow = Math.max(.004, .85 / secs), long = (t) => t.how === "daub" ? slow * 4.5 : t.how === "lay" || t.how === "weave" ? slow * .72 : slow; let c = 0;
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
  /* the walls' edges on the ground, outside: where people stand, and which way is out */
  const cells = new Set(); for (const o of [N, W]) if (o) for (const [i, j] of cellsOf(o.q.plan)) cells.add((o.q.x0 + i) + "," + (o.q.y0 + j)); let wall = { k: 1, set: cells }; const edges = []; for (const k of cells) { const [i, j] = k.split(",").map(Number); D4.forEach(([a, b], f) => { if (!cells.has((i + a) + "," + (j + b))) edges.push({ i, j, f, k: [i, j, f].join(), x: i + .5 + a * .4, z: j + .5 + b * .4, a, b, tx: Math.abs(b), tz: Math.abs(a), len: 1 }); }); }
  /* a house fills its tiles. Other buildings have walls where they have them, so people go to those, and round them */
  let feet = [N, W].flatMap((o) => o && o.feet || []); if (feet.length) { const solid = new Set(); for (const e of feet) for (let u = -e.len / 2; u <= e.len / 2 + .01; u += .06) for (const d of [0, .06]) solid.add(Math.floor((e.x + e.tx * u - e.a * d) * 8) + "," + Math.floor((e.z + e.tz * u - e.b * d) * 8)); wall = { k: 8, set: solid }; } else feet = edges;
  const near = new Map(), edgeAt = (x, z, nx = 0, nz = 0) => { const key = Math.round(x * 5) + "," + Math.round(z * 5) + "," + Math.round(nx * 3) + "," + Math.round(nz * 3), on = (e) => { const m = Math.max(.02, e.len / 2 - .1), v = clamp((x - e.x) * e.tx + (z - e.z) * e.tz, -m, m); return { ...e, u: v, px: e.x + e.tx * v, pz: e.z + e.tz * v }; }; let best = near.get(key); if (!best) { let bd = 1e9; for (const e of feet) { const m = Math.max(.02, e.len / 2 - .1), v = clamp((x - e.x) * e.tx + (z - e.z) * e.tz, -m, m), d = hyp(x - e.x - e.tx * v, z - e.z - e.tz * v) - (nx * e.a + nz * e.b) * .3; if (d < bd) { bd = d; best = e; } } near.set(key, best); } return on(best); };

  /* ---- the work cut into turns (gangs.js): which stretch of it is one man's, and when he is at it ---- */
  const men = o.crew || crewFor(secs), pace = o.pace || 1, arc = (t) => { if(t.strip!==undefined)return {x:t.x,z:t.z,arc:t.strip}; const e = edgeAt(t.x, t.z, t.nx / 127, t.nz / 127); const far = hyp(t.x - e.px, t.z - e.pz) > .6, x = far ? t.x : e.px, z = far ? t.z : e.pz; return { x, z, arc: Math.atan2(x - ox, z - oz) }; };
  const ROUND = 1.75, trip = (x, z, y) => 2 * (hyp(x - yard.x, z - yard.z) * ROUND + (y > .385 ? y : 0)) / (WALK * pace) + /* and up: handed up to the platform, or on the rope, hand over hand */ (!stage || y <= .385 ? 0 : y > FLOOR * .9 ? 2.2 + y / HAUL : 1.3), common = { /* the ridge is laid by who tiles the roof, and who hangs the doors finishes the house */ spell: (t) => (t.tier === undefined ? t.spell ?? WITH[t.stage] ?? t.stage : "all"), course: (t) => (t.tier !== undefined ? t.tier : WITH[t.stage] !== undefined ? 1e6 + t.stage : t.how === "lay" || t.how === "cob" || t.stage === ST.roof ? t.row : t.lift), name: (t) => STAGES[t.stage], toil: work, side: arc, trip, take: long, secs, men };
  const phases = [], gear = []; let gangs = [], floors = [];
  if (great && now) {
    /* the Beacon: course by course, each with its own moment, and its boards and cranes as the wall comes up to them */
    if (W) for (const t of down) { t.mx = t.x - W.ox; t.mz = t.z - W.oz; }
    floors = works(now.level, up, down, (...a) => gear.push(a), 1 - tail, slow);
    for (const t of up) { const p = phases.at(-1), name = STAGES[t.stage]; if (p && p.name === name) { p.end = Math.max(p.end, t.in1); p.count++; } else phases.push({ name, start: t.in0, end: t.in1, count: 1, removing: false }); }
  } else {
  { /* a spell is at least one walk to it, and for what has to be fetched one to the stack as well */ const least = (L) => { const n = Math.min(40, L.length), m = L.length / n; let w = 0; for (let i = 0; i < n; i++) { const p = arc(L[Math.floor(i * m)]); w += trip(p.x, p.z, L[Math.floor(i * m)].y) / n; } return (L[0].tier === undefined && L[0].stage === ST.ground ? w * .5 + 2.2 : (w + HANDLE + STAY) / men) / secs; }, ends = Object.values(spans(box.bill || box.need, { bond: box.bond || box.tie })).map((q) => q[1]), common_ = { spell: common.spell, least, fixed: ends }; breathe({ ...common_, parts: down, key: "out0", stop: up[0]?.in0 ?? 1 - tail }); breathe({ ...common_, parts: up, key: "in0", stop: 1 - tail }); }
  gangs = [...turns({ ...common, parts: down, key: "out0", end: "out1", stop: up[0]?.in0 ?? 1 - tail, gone: true }), ...turns({ ...common, parts: up, key: "in0", end: "in1", stop: 1 - tail, gone: false })];
  for (const g of gangs) { const p = phases.at(-1); if (p && p.name === g.name && p.removing === g.gone) { p.end = Math.max(p.end, g.to); p.count += g.parts.length; } else phases.push({ name: g.name, start: g.from, end: g.to, count: g.parts.length, removing: g.gone }); }
  }

  /* ---- one mesh: the kept, the new and the old, each corner with its moment ---- */
  const G = new Mesh(0), T = [], V = []; const add = (src, t, dx, dz) => { const B = src.B, b0 = G.p.length / 3; const n = Math.hypot(t.nx, t.nz), e = n > 14 || t.ang !== undefined ? null : edgeAt(t.x, t.z), ang = t.ang !== undefined ? t.ang : e ? Math.atan2(e.a, e.b) : Math.atan2(t.nx, t.nz), how = HOW[t.how] ?? 1; const pv = how === HOW.swing || how === HOW.tilt || how === HOW.daub || how === HOW.sink ? [t.x - ox, t.lo, t.z - oz] : [t.x - ox, t.y, t.z - oz]; if (how === HOW.swing) { /* a rafter turns on its foot */ let s = 0, sx = 0, sz = 0; for (let v = t.v0; v < t.v1; v++) if (B.p[v * 3 + 1] < t.lo + (t.hi - t.lo) * .25) { s++; sx += B.p[v * 3]; sz += B.p[v * 3 + 2]; } if (s) { pv[0] = sx / s + dx; pv[2] = sz / s + dz; } }
    const i0 = t.in0 ?? -2, i1 = t.in1 ?? -1, o0 = t.out0 ?? 9, o1 = t.out1 ?? 10, way = how + clamp(fr(ang / (2 * PI) + 1), 0, .998); for (let v = t.v0; v < t.v1; v++) { const q = v * 4; G.p.push(B.p[v * 3] + dx, B.p[v * 3 + 1], B.p[v * 3 + 2] + dz); G.n.push(B.n[q], B.n[q + 1], B.n[q + 2], B.n[q + 3]); G.c.push(B.c[q], B.c[q + 1], B.c[q + 2], B.c[q + 3]); G.m.push(B.m[q], B.m[q + 1], B.m[q + 2], B.m[q + 3]); G.u.push(B.u[v * 2], B.u[v * 2 + 1]); T.push(i0, i1, o0, o1); V.push(pv[0], pv[1], pv[2], way); } t.at4 = [(b0) * 4, t.v1 - t.v0]; for (let i = t.i0; i < t.i1; i++) G.idx.push(B.idx[i] - t.v0 + b0); };
  /* sticks inside a wall that stands can't be seen, so they aren't drawn */ let unseen = 0; if (N) for (const t of N.parts) if (t.kept && (t.stage === ST.stakes || t.stage === ST.wattle)) unseen += t.v1 - t.v0; else add(N, t, N.ox - ox, N.oz - oz); if (W) for (const t of down) add(W, t, W.ox - ox, W.oz - oz);
  const own = T.length; /* (so many of the moments are those of the building's own parts) */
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
  if(grow&&box.plain?.road){
    const rows=box.plain.road,release=new Map();
    for(const t of up){
      const row=rows[t.row];
      if(row&&t.stage===(row.stone?ST.footing:ST.ground))
        release.set(t.row,Math.max(t.in1,release.get(t.row)||0));
    }
    // Pull the grade line as the last stone on each strip is seated.
    for(const side of [0,2]){
      for(let i=0;i<rows.length;i++){
        const row=rows[i],a=row.start[side],b=row.end[side];
        thing(-1,release.get(i)??.94,"sink",0,B=>{
          if(row.first)B.box(a[0],a[1]-.02,a[2],.024,.156,.024,{...POLE,taper:.004});
          if(row.last)B.box(b[0],b[1]-.02,b[2],.024,.156,.024,{...POLE,taper:.004});
          B.bar([a[0],a[1]+.10,a[2]],[b[0],b[1]+.10,b[2]],.006,ROPE);
        });
      }
    }
  }else if (grow) for (const e of edges) { if (!(N && N.p.at(e.i - now.x0, e.j - now.y0))) continue; const tx = Math.abs(e.b), tz = Math.abs(e.a), o = .52, A = L(e.i + .5 + e.a * o - tx * .5, e.j + .5 + e.b * o - tz * .5), Q = L(e.i + .5 + e.a * o + tx * .5, e.j + .5 + e.b * o + tz * .5); thing(-1, strung, "drop", 0, (B) => { for (const [x, z] of [A, Q]) B.box(x, 0, z, .018, .10, .018, { ...POLE, taper: .003 }); B.bar([A[0], .075, A[1]], [Q[0], .075, Q[1]], .005, ROPE); }); }
  /* the yard: where the stuff lies. On open ground beside the door if there is some. */
  const ground = [Math.min(...edges.map((e) => e.i)), Math.min(...edges.map((e) => e.j)), Math.max(...edges.map((e) => e.i)) + 1, Math.max(...edges.map((e) => e.j)) + 1], near2 = []; if (box.carried) for (let z = Math.min(ground[1], Math.floor(rank.y)) - 2; z < Math.max(ground[3], rank.y) + 2; z++) for (let x = Math.min(ground[0], Math.floor(rank.x)) - 2; x < Math.max(ground[2], rank.x) + 2; x++) if (!cells.has(x + "," + z) && !free(x, z)) near2.push(x + "," + z);
  /* scaffolding, only where and while there is work above a man's reach. It climbs as the wall climbs: another lift of it when they need one */
  /* the Beacon has scaffolds and cranes of its own (rising.js) */ const high = great ? [] : [...down, ...up].filter((t) => t.y > .385 && t.stage < ST.dressing && (t.stage !== ST.floor || box.plain)), bays = new Map(), gap = 7 / secs; for (const t of high) { const e = edgeAt(t.x, t.z, t.nx / 127, t.nz / 127), a = t.in0 >= 0 ? t.in0 : t.out0, z = t.in0 >= 0 ? t.in1 : t.out1; if (box.plain && (hyp(t.x - e.px, t.z - e.pz) > .75 || yardBuild && e.len<.15)) continue; let n = 0, k = e.k + "|"; /* it stands only while there is work up there: between two spells of it, it is gone */ while (bays.has(k + n) && a > bays.get(k + n).b + gap) n++; k += n; const b = bays.get(k) || { e, a: 9, b: -9, h: 0, L: [] }; b.a = Math.min(b.a, a); b.b = Math.max(b.b, z); const y = t.eave !== undefined ? t.eave + .03 : Math.min(t.y, box.plain ? 9 : (Math.max(N ? N.p.at(e.i - now.x0, e.j - now.y0) : 0, W ? W.p.at(e.i - was.x0, e.j - was.y0) : 0) || 1) * FLOOR + .05); b.h = Math.max(b.h, y); b.L.push([y, a]); bays.set(k, b); }
  const decks = [...bays.values()].filter((b) => b.b > b.a).map((b) => { const lifts = []; for (let y = .23; !lifts.length || y <= b.h - .15 + .02; y += FLOOR) { let a = 9; for (const q of b.L) if (!lifts.length || q[0] > y + .10) a = Math.min(a, q[1]); if (a > 8) break; lifts.push({ y: Math.min(y, Math.max(.2, b.h - .13)), a: Math.max(.004, a - 2.4 / secs) }); } return { ...b, lifts, b: Math.min(1 - slow * (1.6 + .3 * lifts.length), b.b + (1 + b.h / (WALK * pace)) / secs) }; });
  /* where its poles or its ladder would stand in the stacks, a bay is carried by struts from the wall, and its ladder leans on the end of it, beside them */
  if (stage) for (const b of decks) {
    const { e } = b, h = e.len / 2, end = Math.max(.02, h - .03), P = (u, o) => [e.x + e.a * o + e.tx * u, e.z + e.b * o + e.tz * u];
    if (![[-end, .19], [0, .19], [end, .19], [0, .36], [Math.min(.34, end), .36]].some(([u, o]) => onStacks(stage, ...P(u, o), .03))) continue;
    const mid = (yard.x - e.x) * e.tx + (yard.z - e.z) * e.tz, ok = (s) => { const [x, z] = P(mid + s * .72, .15), k = Math.floor(x) + "," + Math.floor(z); return !cells.has(k) && free(Math.floor(x), Math.floor(z)); };
    b.side = ok(1) ? 1 : ok(-1) ? -1 : 1; if (stage.prep && ok(-b.side) && onStacks(stage, ...P(mid + b.side * .72, .15), .06)) b.side = -b.side; b.mid = mid;
  }
  let nth = 0; for (const b of decks) { nth++; const { e } = b, at = (u, o) => L(e.x + e.a * o + e.tx * u, e.z + e.b * o + e.tz * u), ang = Math.atan2(e.a, e.b), h = e.len / 2, end = Math.max(.02, h - .03), few = e.len < .45;
    b.lifts.forEach((q, k) => { const y = q.y, y0 = k ? b.lifts[k - 1].y : 0, off = b.b + (b.lifts.length - 1 - k) * .3 * slow, C = POLE.c, P = (u, o, h) => { const [x, z] = at(u, o); return [x, h, z]; };
      /* one row of poles, and the bearers run back into the wall, as masons did it */ for (const u of few ? [-end] : [-end, end]) thing(q.a, off, k || b.side ? "lift" : "tilt", ang, (B) => { stick(B, P(u, .19, k ? y0 + .1 : b.side ? y - .03 : -.02), P(u, .19, y + .17), .019, C); if (b.side && !k) stick(B, P(u, -.01, Math.max(.03, y - .20)), P(u, .19, y - .012), .017, C); });
      for (const u of few ? [0] : [-end, 0, end]) thing(q.a + slow, off, "lift", ang, (B) => stick(B, P(u, -.02, y - .013), P(u, .22, y - .013), .013, C));
      thing(q.a + slow * 1.6, off, "lift", ang, (B) => { for (const o of [.098, .146]) { const p = at(0, o); B.at(p[0], 0, p[1], ang, () => B.box(0, y - .006, 0, e.len + .02, .012, .040, { c: o > .1 ? "#c4a570" : "#b39360", ao: 1, skip: "n" })); } });
      if (!few && !(b.side && !k)) thing(q.a + slow, off, "lift", ang, (B) => { const s = k & 1 ? -1 : 1; stick(B, P(-end * s, .2, y0 + .02), P(end * s, .2, y), .011, C); });
      /* a ladder to it, at every bay of a house and every third of something bigger */ if (b.side && !k) thing(q.a + slow * 2, off, "lift", ang, (B) => {
        const u0 = b.mid + b.side * .72, u1 = b.mid + b.side * .53, H = y + .13, n = Math.round(H / .045), gone = b.side > 0 ? u1 - end : -end - u1;
        for (const o of [.085, .165]) stick(B, P(u0, o, 0), P(u1, o, H), .012, C);
        for (let i = 1; i <= n; i++) { const v = i / (n + 1), u = u0 + (u1 - u0) * v, r = H * v; stick(B, P(u, .085, r), P(u, .165, r), .010, "#c0a06c"); }
        if (gone > .03) for (const o of [.098, .146]) { const p = at((u1 + b.side * end) / 2, o); B.at(p[0], 0, p[1], ang, () => B.box(0, y - .006, 0, gone + .03, .012, .040, { c: o > .1 ? "#c4a570" : "#b39360", ao: 1, skip: "n" })); }
      }); else if (e.len > .3 && (!box.plain || nth % 3 === 0)) thing(q.a + slow * 2, off, "tilt", ang, (B) => { const m = Math.min(.30, h - .12), o0 = k ? .19 : .34, o1 = k ? .13 : .20, H = y - y0 + .12, n = Math.round(H / .045); for (const x of [m, m + .08]) stick(B, P(x, o0, y0), P(x, o1, y0 + H), .012, C); for (let i = 1; i <= n; i++) { const v = i / (n + 1), o = o0 + (o1 - o0) * v, r = y0 + H * v; B.poly([P(m, o, r - .006), P(m + .08, o, r - .006), P(m + .08, o - .004, r + .006), P(m, o - .004, r + .006)], { c: "#c0a06c", ao: 1 }); } }); }); }

  /* the wagon that brings it: in from the open, unloaded, and away again. No room for one, and the builders have carried it here themselves */
  let run = 0; for (let k = 1; k <= 6; k++) { if (!free(Math.floor(yard.x + rank.a * k), Math.floor(yard.z + rank.b * k))) break; run = k; } const cart = now && !box.quiet && !box.carried && run >= 2 ? { x: yard.x + rank.a * .62, z: yard.z + rank.b * .62, a: rank.a, b: rank.b, run, there: fetch, off: fetch + Math.min(.2, 4 / secs) } : null;
  { const ax = Math.abs(rank.b), az = Math.abs(rank.a), spot = (u, o) => L(yard.x + ax * u + rank.a * o, yard.z + az * u + rank.b * o); const mine = (S) => up.filter((t) => S.includes(STAGES[t.stage])), lvl = box.level, straw = soft(box);
    /* a heap of n things, one gone each time as much of the work is done; on the way down, one laid by each time that much is saved */
    const heap = (S, n, draw) => { const L1 = mine(S), L2 = now ? [] : down.filter((t) => S.includes(STAGES[t.stage])); for (let k = 0; k < n; k++) { if (L1.length) { const t = L1[Math.min(L1.length - 1, Math.floor((k + .4) / n * L1.length))]; const came = fetch + (n - 1 - k) / n * .02; thing(came, Math.max(came + slow * 1.2, t.in0 - slow), "lift", yard.a + PI, (B) => draw(B, n - 1 - k)); } if (L2.length) { const m = Math.max(1, Math.round(n * .45)); if (k < m) { const t = L2[Math.min(L2.length - 1, Math.floor((k + .8) / m * L2.length))]; thing(t.out1, 9, "drop", yard.a, (B) => draw(B, k)); } } } };
    /* where everything is carried (haul.js), what lies here is what has really come, and sites.js draws it */ const big = clamp(Math.round(4 + (U + D) / 9), 6, 20); if (!box.carried) { heap(["sill", "frame", "floor", "rafters"], big, (B, k) => { const row = k % 5, lay = Math.floor(k / 5), p = spot(-.40 + row * .036 + (lay % 2) * .018, -.02); B.at(p[0], .018 + lay * .034, p[1], ax ? 0 : HP, () => B.box(0, 0, 0, .032, .032, .46, { c: tone("#b8925c", .84 + .3 * fr(k * .37)), ao: 1 })); });
    heap(["footing", "chimney"].concat(lvl > 3 ? ["frame"] : []), Math.round(big * .7), (B, k) => { const a = k % 4, b = Math.floor(k / 4) % 2, y = Math.floor(k / 8), p = spot(-.02 + a * .062, -.05 + b * .075); B.box(p[0], y * .046, p[1], .056, .044, .062, { m: M.RUBBLE, c: tone("#b3a893", .85 + .3 * fr(k * .61)), ao: 1 }); });
    heap(["roof", "ridge"], Math.round(big * .8), (B, k) => { const a = k % 3, y = Math.floor(k / 3), p = spot(.30 + a * .07, -.03); straw ? B.at(p[0], .03 + y * .05, p[1], ax ? 0 : HP, () => B.blob(0, 0, 0, .042, { m: M.HAY, c: "#d2b160", sq: .62, seed: k, tiny: 1 })) : B.box(p[0], y * .03, p[1], .06, .028, .09, { m: M.TILE, c: lvl === 5 ? "#5d6470" : "#94583c", ao: 1 }); }); }
    if (!stage && mine(["panels"]).length) thing(fetch + .02, mine(["panels"]).slice(-1)[0].in1, "drop", 0, (B) => { const p = spot(.12, .2); B.box(p[0], 0, p[1], .2, .035, .13, { m: M.PLANK, c: "#7a5c3c", ao: 1 }); B.box(p[0], .026, p[1], .17, .014, .10, { m: M.PLASTER, c: "#cbb68f", ao: 1 }); }); /* the trough the daub is mixed in */
  }

  /* ---- what is set up on that ground: a place staked out for each material, the benches, the next pieces for the wall, and the jibs ---- */
  const spanOf = stage ? Object.fromEntries(Object.entries(stage.goods).map(([g, q]) => [g, q.span])) : {};
  const furnish = () => {
    const Y = stage.yard, turn = Math.atan2(Y.a, Y.b), y0 = Y.h, on = (B, x, z, yaw, fn) => { const p = L(x, z); B.at(p[0], y0, p[1], yaw, () => fn(B)); }, at = (u, v) => [Y.x + Y.b * u + Y.a * v, Y.z - Y.a * u + Y.b * v];
    /* first of all they tread it bare */ { let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (const g in stage.goods) { const b = stage.goods[g].bay; if (b) { u0 = Math.min(u0, b.u - b.w); u1 = Math.max(u1, b.u + b.w); v0 = Math.min(v0, b.v - b.d); v1 = Math.max(v1, b.v + b.d); } } if (u1 > u0) thing(-1, .992, "drop", turn, (B) => on(B, ...at((u0 + u1) / 2, (v0 + v1) / 2), turn, (B) => drawTrodden(B, (u1 - u0) / 2 + .15, (v1 - v0) / 2 + .15, Y.x + Y.z))); }
    for (const g in stage.goods) { const q = stage.goods[g], b = q.bay; if (b) thing(-1, Math.min(.972, q.span[1] + .004), "drop", turn, (B) => on(B, ...at(b.u, b.v), turn, (B) => drawBay(B, b, b.w > .1 && b.d > .1))); }
    const P = stage.prep; if (!P) return; const while_ = (T) => { let a = 9, b = -9; for (const g in stage.goods) if (T.includes(g)) { a = Math.min(a, stage.goods[g].span[0]); b = Math.max(b, stage.goods[g].span[1]); } return b > a ? [Math.max(.006, a - 3 / secs), Math.min(.968, b)] : null; }, s = P.s, v = P.v, put = (t, u, w, fn, how = "drop") => t && thing(t[0], t[1], how, turn, (B) => on(B, ...at(s * u, v + w), turn, fn));
    put(while_(["logs", "beams", "planks"]), 1.16, -.10, drawTrestles); put(while_(["stone", "ashlar", "brick"]), 1.09, .30, drawBanker);
    const clay = cues.filter((c) => wet(c) && !c.gone), mud = while_(["lime", "brick", "stone", "ashlar"]) || [1, 0]; if (clay.length) { mud[0] = Math.min(mud[0], Math.max(.006, clay[0].a - 3 / secs)); mud[1] = Math.max(mud[1], clay[clay.length - 1].b); } if (mud[1] > mud[0]) put(mud, 1.24, .32, (B) => drawTrough(B, clay.length > 0));
    /* the next three pieces, squared and dressed, lie at the foot of the ladder until their turn comes. They have left the stack and are not in the wall yet */
    { const t = while_(Object.keys(stage.goods)); put(t, .945, -.40, (B) => { for (const z of [-.10, .10]) B.box(0, -.004, z, .25, .016, .022, { m: M.PLANK, c: "#5f4229", ao: 1 }); }); }
    let n = 0; for (const c of cues) { const g = goodAt(spanOf, c.a); if (c.gone || !fits(c, g) || wet(c)) continue; const i = n++ % 3; /* never before any of it can have come */ const from = Math.max(.012, spanOf[g][0] + .3 / secs, c.a - 6.2 / secs); if (c.a - from > .4 / secs) thing(from, c.a, "lift", turn + PI, (B) => on(B, ...at(s * (.86 + i * .085), v - .40), turn, (B) => B.at(0, .013, 0, 0, () => drawReady(B, g)))); }
    for (const b of decks) if (b.rope) for (const [y, r] of b.rope) {
      const { e } = b, q = (o, h, u = r.w) => { const p = L(e.x + e.a * o + e.tx * u, e.z + e.b * o + e.tz * u); return [p[0], h, p[1]]; }, top = y + .30, off = b.b;
      thing(Math.max(.004, r.a - 3 / secs), off, "lift", Math.atan2(e.a, e.b), (B) => { stick(B, q(.19, y - .02), q(.19, top + .03), .021, POLE.c); B.bar(q(.03, top), q(.335, top), .022, { m: M.PLANK, c: "#765033", ao: 1 }); stick(B, q(.19, y + .14), q(.30, top - .01), .012, POLE.c); B.bar(q(.31, top - .035, r.w - .012), q(.31, top - .035, r.w + .012), .034, { m: M.PLANK, c: "#5b412b", ao: 1 }); stick(B, q(.302, top - .03), q(.302, .02), .006, ROPE.c); stick(B, q(.322, top - .03), b.side ? q(.31, .03) : q(.45, .10), .006, ROPE.c); });
    }
  };

  /* ---- cues: who has to be where, and when ---- */
  const cues = []; for (const g of gangs) { if (g.lone) continue; const n = g.parts.length, m = { x: 0, y: 0, z: 0, nx: 0, nz: 0 }; for (const t of g.parts) for (const k in m) m[k] += t[k] / n; const t = g.chief, e = edgeAt(m.x, m.z, m.nx / 127, m.nz / 127); cues.push(g.cue = { k: e.k, a: g.a, b: g.b, n, name: g.name, how: t.how, ...(t.tier !== undefined ? { all: [...new Map(g.parts.map((q) => [STAGES[q.stage] + q.how, { name: STAGES[q.stage], how: q.how }])).values()] } : {}), gone: g.gone, e, x: m.x, y: m.y, z: m.z, roof: ["roof", "ridge", "rafters", "chimney"].includes(g.name) && m.y > .3 }); }
  /* at the Beacon they go by the courses: a stretch of one is a man's work, and a crane that is set up again is nobody's stone */
  if (great && now) { const least = 2.3 / secs; let q = null; for (const t of up) { if (t.what) continue; const a = t.in0, b = t.in1, name = STAGES[t.stage], e = edgeAt(t.x, t.z, t.nx / 127, t.nz / 127), k = e.k; if (q && (q.name === name && q.k === k && b - q.a < least * 2.6 || b - q.a < least)) { q.b = Math.max(q.b, b); if (q.k !== k || q.name !== name) continue; q.n++; q.x += (t.x - q.x) / q.n; q.z += (t.z - q.z) / q.n; q.y += (t.y - q.y) / q.n; continue; } cues.push(q = { k, a, b, n: 1, name, how: t.how, gone: false, e, x: t.x, z: t.z, y: t.y, roof: ["roof", "ridge", "rafters", "chimney"].includes(name) && t.y > .3 }); } }
  const LOAD = { footing: "carrystone", chimney: "carrystone", sill: "carryplank", frame: "carryplank", floor: "carryplank", rafters: "carryplank", roof: soft(box) ? "carrywheat" : "carrystone", ridge: soft(box) ? "carrywheat" : "carrystone", stakes: "carryplank", wattle: "carryplank", panels: "carrysack", joinery: "carryplank", dressing: "carrybasket", ground: null }, ACT = { ground: [5, "hoe"], footing: [29, "hammer"], sill: [32, "hammer"], frame: [32, "hammer"], floor: [32, "hammer"], rafters: [32, "hammer"], stakes: [32, "hammer"], wattle: [58, null], panels: [58, null], roof: [32, "hammer"], ridge: [32, "hammer"], chimney: [29, "hammer"], joinery: [32, "hammer"], dressing: [5, null] };
  /* and it has to stand until he is done */ const deckAt = (e, t, y, end) => { let d = null; for (const b of decks) if (b.e.k === e.k && t >= b.a - 3 / secs && t <= b.b && end <= b.b - Math.min(.5, y / WALK) / secs) for (const q of b.lifts) if (q.y <= y - .02 && t >= q.a) d = {...q,off:b.b,bay:b}; return d; };
  for (const c of cues) { const e = c.e, m = Math.max(.02, e.len / 2 - .1), u = clamp((c.x - e.x) * e.tx + (c.z - e.z) * e.tz, -m, m), v = Math.min(.34, e.len / 2 - .04), dk = c.y > .3 ? deckAt(e, c.a, c.y, c.b) : null, at = (o, w) => [e.x + e.a * o + e.tx * w, e.z + e.b * o + e.tz * w]; c.face = Math.atan2(-e.a, -e.b); c.load = c.how === "lay" ? "carrystone" : c.how === "cob" ? "carrysack" : LOAD[c.name]; [c.act, c.gear] = c.how==="lay" ? [29,"hammer"] : c.how==="cob" ? [58, null] : ACT[c.name]; if (dk) { c.off=dk.off; const [gx, gz] = at(.36, v), [tx, tz] = at(.13, v); c.foot = [gx, gz]; c.top = [tx, dk.y + .02, tz]; const B = dk.bay; if (B.side) { c.foot = at(.125, B.mid + B.side * .74); const p = at(.125, B.mid + B.side * .53); c.top = [p[0], dk.y + .02, p[1]]; }
      /* what is too heavy for a ladder goes up on a rope, from a jib on the scaffold */ if (stage && dk.y > FLOOR * .9) { const g = goodAt(spanOf, c.a); if ((HEAVY.has(g) || dk.y > FLOOR * 1.8) && fits(c, g)) { const w = -Math.sign(v || 1) * Math.max(.02, e.len / 2 - .09), p = at(.31, w), f = B.side ? c.foot : at(.50, w), l = at(.13, w); c.hoist = { at: p, foot: [f[0], f[1]], from: [l[0], dk.y + .02, l[1]], y: dk.y }; (B.rope || (B.rope = new Map())).set(dk.y, { w, a: Math.min(B.rope.get(dk.y)?.a ?? 9, c.a) }); } } if (c.roof && c.y > dk.y + .3) { c.x += e.a * .05; c.z += e.b * .05; c.spot = [c.x + e.a * .10, c.y + .03, c.z + e.b * .10]; } else { const [x, z] = at(.12, u); c.spot = [x, dk.y + .02, z]; } } else { /* he stands where his hand is on the work: close to the wall, and only farther off when the scaffold is in his way */ const busy = decks.some((b) => b.e.k === e.k && !b.side && b.a < c.b && b.b > c.a); let [x, z] = at(busy || !stage || great ? .27 : .16, u); if (stage && onStacks(stage, x, z, .03)) [x, z] = at(.095, u); c.spot = [x, 0, z]; /* what lies in the open, away from every wall, he goes up to */ if (c.y < .3 && feet !== edges && hyp(c.x - e.px, c.z - e.pz) > .55) { const q = [c.x - e.a * .12, c.z - e.b * .12], solid = within(wall); if (![[0, 0], [.1, 0], [-.1, 0], [0, .1], [0, -.1]].some(([p, r]) => solid(q[0] + p, q[1] + r)) && !(stage && onStacks(stage, q[0], q[1], .03))) c.spot = [q[0], 0, q[1]]; } } }
  /* a mason kneels to a low course; at a higher one he stands, and spreads the mortar or taps the stone level */
  /* two in five of those who lay stone bring mortar for the others instead of another stone, and one in three timbers goes by the bench (dayOf) */
  let laid = 0, sawn = 0; for (const c of cues) { if (c.gone) continue; if (c.how === "lay") { const k = laid++ % 5; c.mortar = k === 1 || k === 3 ? 1 : 0; if (c.y - c.spot[1] > .11) [c.act, c.gear] = c.mortar ? [58, null] : [32, "hammer"]; } else if (c.load === "carryplank") c.bench = sawn++ % 3 === 1 ? 1 : 0; }
  const climb = great && now ? aloft(now.level, cues, ox, oz, floors) : null;
  if (stage) furnish();
  const job = { mesh: G, T, V, own, phases, lifts, climb, cues, cart, yard: [yard.x, yard.z], stage, span: ground, near: near2, ox, oz, secs, crew: men, pace, wall, inside: within(wall), edges, box, unseen,  stays: W ? W.parts.filter((t) => kept.has(t.sig)).length / W.parts.length : 0 };
  /* Their day, and the parts by it: a turn begins when he is there and not before. What nobody has come to is put up with the turn beside it */
  if (!climb) { const day = crewDays(job, men); DAYS.set(job, new Map([[men, day]])); follow(gangs, secs); }
  for (const g of gangs) for (const t of g.parts) { const [q, k] = t.at4 || [0, 0], x = g.gone ? 2 : 0, a = g.gone ? t.out0 : t.in0, b = g.gone ? t.out1 : t.in1; for (let v = 0; v < k; v++) { T[q + v * 4 + x] = a; T[q + v * 4 + x + 1] = b; } }
  for (const t of up) if (t.until) { let m = 1 - tail; for (const q of up) if (q.stage >= t.until && q.g === t.g && q.in0 < m) m = q.in0; const [q, k] = t.at4, a = Math.max(t.in1 + slow, m - 2.2 / secs + .8 / secs * fr(t.x * 7.3 + t.z * 3.1)); for (let v = 0; v < k; v++) { T[q + v * 4 + 2] = a; T[q + v * 4 + 3] = a + 1.1 / secs; } }
  if (o.audit) job.pieces = [...up.map((t) => [t.x, t.y, t.z, t.in0, t.in1, t.how === "tackle", STAGES[t.stage]]), ...down.map((t) => [t.x, t.y, t.z, t.out0, t.out1, false, STAGES[t.stage]])];
  return job;
}
/* the parts of each turn, moved to where a man is at it */
function follow(gangs, secs) {
  /* nobody could come: the one before or the one after it does this stretch too, whichever is nearer */
  for (const gone of [true, false]) { const L = gangs.filter((g) => g.cue && g.gone === gone); for (let i = 0; i < L.length; i++) { const g = L[i]; if (g.cue.from) continue; let p = null; for (let k = 1; k < L.length && !p; k++) { const A = L[i - k]?.cue.from ? L[i - k] : null, B = L[i + k]?.cue.from ? L[i + k] : null, d = (q) => hyp(q.cue.x - g.cue.x, q.cue.z - g.cue.z); p = A && B ? (d(A) <= d(B) ? A : B) : A || B; } if (!p) continue;
    const [u, v] = gone ? ["out0", "out1"] : ["in0", "in1"], after = L.indexOf(p) < i, n = g.parts.length, m = p.parts.length, share = Math.max(.15, Math.min(.6, n / (n + m))), w = p.b - p.a, put = (Q, a0, b0, a1, b1) => { const k = (b1 - a1) / Math.max(1e-9, b0 - a0); for (const t of Q) { const d = t[v] - t[u]; t[u] = a1 + (t[u] - a0) * k; t[v] = Math.min(b1, t[u] + Math.min(d, b1 - a1)); } };
    if (after) { put(p.parts, p.a, p.b, p.a, p.b - w * share); put(g.parts, g.a, g.b, p.b - w * share, p.b); p.parts = [...p.parts, ...g.parts]; } else { put(p.parts, p.a, p.b, p.a + w * share, p.b); put(g.parts, g.a, g.b, p.a, p.a + w * share); p.parts = [...g.parts, ...p.parts]; } g.parts = []; g.cue.idle = 1; } }
  for (const g of gangs) { if (!g.cue) continue; const t = g.cue.from ? g.cue.from[1] / secs : g.a; if (t <= g.a + 1e-4 || t >= g.b) continue; const k = (g.b - t) / (g.b - g.a), [p, q] = g.gone ? ["out0", "out1"] : ["in0", "in1"]; for (const e of g.parts) { e[p] = t + (e[p] - g.a) * k; e[q] = Math.min(g.b, t + (e[q] - g.a) * k); } g.a = t; }
}
/* The same site planned anew while it is under way, because more or fewer are at it now: what stands at p stays, and what is still to come comes. was, now: the moments of both plans, own of them of the building's parts, which are the same in both */
export function takeOver(was, now, own, p) {
  for (let i = 0; i < own; i += 4) { const a = was[i], b = was[i + 1], c = was[i + 2], d = was[i + 3];
    if (a > -1.5 && a < 8) { if (b <= p) { if (now[i + 1] > p) { now[i] = -2; now[i + 1] = -1; } } else if (a <= p) { now[i] = a; now[i + 1] = b; } else if (now[i] < p) { const w = Math.max(.002, now[i + 1] - now[i]); now[i] = p + .002 + .02 * Math.max(0, now[i]) / Math.max(.01, p); now[i + 1] = now[i] + Math.min(w, .02); } }
    if (c < 8) { if (d <= p) { if (now[i + 3] > p) { now[i + 2] = -.5; now[i + 3] = -.4; } } else if (c <= p) { now[i + 2] = c; now[i + 3] = d; } else if (now[i + 2] < p) { const w = Math.max(.002, now[i + 3] - now[i + 2]); now[i + 2] = p + .002 + .02 * Math.max(0, now[i + 2]) / Math.max(.01, p); now[i + 3] = now[i + 2] + Math.min(w, .02); } } }
  return now;
}
/* the days, worked out with the plan, for who keeps only a part of it (site-worker.js) */ export const lend = (to, from) => { if (DAYS.has(from)) DAYS.set(to, DAYS.get(from)); return to; };
/* is a spot inside a wall */
const within = ({ k, set }) => (x, z) => set.has(Math.floor(x * k) + "," + Math.floor(z * k));
/* a job made ready to be handed from the background thread to the picture, and opened again there */
export function pack(j) { const { mesh: G, inside, ...o } = j, box = { ...j.box }, m = { p: new Float32Array(G.p), n: new Int8Array(G.n), u: new Float32Array(G.u), c: new Uint8Array(G.c), m: new Uint8Array(G.m), idx: new Uint32Array(G.idx) }, T = new Float32Array(j.T), V = new Float32Array(j.V); void inside; if (box.plain) box.plain = { ...box.plain, draw: undefined }; return [{ ...o, box, mesh: m, T, V }, [...Object.values(m), T, V].map((a) => a.buffer)]; }
export const unpack = (m) => ({ ...m, inside: within(m.wall) });
const soft = (q) => q.plain ? !!q.straw : q.level < 3 || /^cottage/.test(q.style);

/* the way round the house on the ground, from a to b: straight if nothing stands between, else by its corners */
export function around(a, b, inside) {
  const hit = (p, q) => { const n = Math.ceil(hyp(q[0] - p[0], q[1] - p[1]) / .08); for (let i = 1; i < n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; if (inside(x + .08, z + .08) || inside(x - .08, z - .08) || inside(x + .08, z - .08) || inside(x - .08, z + .08)) return true; } return false; }; if (!hit(a, b)) return [a, b];
  const R = 4, x0 = Math.floor(Math.min(a[0], b[0])) - 5, z0 = Math.floor(Math.min(a[1], b[1])) - 5, w = (Math.ceil(Math.max(a[0], b[0])) + 5 - x0) * R, d = (Math.ceil(Math.max(a[1], b[1])) + 5 - z0) * R, id = (p) => clamp(Math.round((p[0] - x0) * R), 0, w - 1) + clamp(Math.round((p[1] - z0) * R), 0, d - 1) * w, pos = (k) => [x0 + (k % w) / R, z0 + Math.floor(k / w) / R]; const from = new Int32Array(w * d).fill(-2), Q = [id(a)], goal = id(b); from[Q[0]] = -1; for (let h = 0; h < Q.length; h++) { const k = Q[h]; if (k === goal) break; const x = k % w, z = Math.floor(k / w); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + i, Z = z + j, n = X + Z * w; if (X < 0 || Z < 0 || X >= w || Z >= d || from[n] !== -2) continue; const p = pos(n); if (n !== goal && (inside(p[0] + .06, p[1] + .06) || inside(p[0] - .06, p[1] - .06))) continue; from[n] = k; Q.push(n); } }
  if (from[goal] === -2) return [a, b]; const L = []; for (let k = goal; k >= 0; k = from[k]) L.push(pos(k)); L.reverse(); L[0] = a; L[L.length - 1] = b; const o = [a]; for (let i = 0; i < L.length - 1;) { let j = L.length - 1; while (j > i + 1 && hit(L[i], L[j])) j--; o.push(L[j]); i = j; } return o;
}
/* The day of a whole crew: every trip from the stack to the wall and back, fitted into the same clock that sets the parts. Whoever is free first takes the next
   piece of wall he can still be in time for. He goes to the stack the work is drawing on, takes a piece, carries it to the wall or to the ladder, hands it up or
   hauls it up when it is too heavy to climb with, sets it, and works on it until it is fast. What no wall is ready for he prepares at the bench. When there is
   no time for all that he goes straight to the next place, and after two of those to the bench if he can. Nobody is given work after the clock has passed it.
   L: [{ kind, t0, t1, c, ... }] kind: walk, take, hew, set, lift (up to the platform), pull (on the rope), prep, work */
export function dayOf(job, j, n) { if (job.climb) return highDay(job, j, n); let D = DAYS.get(job); if (!D) DAYS.set(job, D = new Map()); if (!D.has(n)) D.set(n, crewDays(job, n)); const d = D.get(n)[j]; return { L: d.L, start: d.start }; }
/* A day at the Beacon (rising.js). The courses have their moments already, and there are more of them than four men can be at, so each has every n-th stretch and goes to the ones he can be in time for. On the ground he fetches a piece first, if there is time.
   Up there the crane brings the stone: he goes from one stretch to the next along the boards, and moves up with them */
const LONG = 24;
function highDay(job, j, n) {
  const st = job.stage, sec = job.secs, speed = WALK, ways = waysOf(job), V3 = (p) => [p[0], 0, p[1]], flat = (a, b) => ways.go([a[0], a[2]], [b[0], b[2]]).slice(1).map(V3), u = (j - (n - 1) / 2) * .19, start = st ? V3([st.yard.x + st.yard.b * u + st.yard.a * .66, st.yard.z - st.yard.a * u + st.yard.b * .66]) : [job.yard[0] + u * .9, 0, job.yard[1] + .08];
  const legs = (P) => { let len = 0; const L = P.map((p, i) => { if (i) len += hyp(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2]); return len; }); return { P, L, len }; }, go = (a, b) => legs(a[1] > .5 || b[1] > .5 ? upway(job.climb, a, b, flat) : [a, ...flat(a, b)]);
  /* nobody up there stands about until it's his turn again; and when his boards are moved up he goes with them */
  const all = job.cues.filter((_, i) => i % n === j), mine = all.flatMap((c, i) => { const b = Math.max(c.b, (all[i + 1]?.a ?? c.b) - .5 / sec); return c.then && c.off < b ? [{ ...c, b: c.off - .5 / sec }, { ...c, a: c.off, b, spot: c.then, off: undefined }] : [{ ...c, b, off: undefined }]; });
  /* to the stack the work is drawing on, or to the trough when that is no stone, and back with it */
  const errand = (from, c, p) => {
    if (!st || !c.load || c.high || from[1] > .5) return null; const g = goodOf(st, p), q = fits(c, g) ? st.goods[g] : c.how === "lay" && st.prep ? st.prep.mix : null; if (!q) return null; const P = V3(q.at), mix = q !== st.goods[g], load = mix ? "pailg" : armful(g), more = mix ? {} : { g };
    return [{ w: go(from, P) }, ...(mix ? [{ kind: "prep", dur: .9, what: "mix", p: P, face: q.face }] : []), { kind: "take", dur: .5, load, p: P, face: q.face, ...more }, { w: go(P, c.spot), load, ...more }, { kind: "set", dur: .5, load, p: c.spot, face: c.face, ...more }];
  };
  const far = (S) => S.reduce((d, s) => d + (s.w ? s.w.len : 0), 0), rests = (S) => S.reduce((d, s) => d + (s.w ? 0 : s.dur), 0);
  const L = []; let at = start, t = 0; const put = (S, c, pace) => { for (const s of S) { const d = s.w ? s.w.len / pace : s.dur; if (d > .00001) L.push({ kind: "walk", load: null, ...s, c, t0: t, t1: t + d }); t += d; } };
  for (const c of mine) {
    const a = c.a * sec, b = c.b * sec, hold = Math.min(.42, (c.b - c.a) * sec * .52); if (b - Math.max(t, a) < hold) continue; let S = [{ w: go(at, c.spot) }]; if (t + far(S) / speed > b - hold) continue;
    { const E = errand(at, c, c.a); if (E && t + far(E) / speed + rests(E) < Math.max(t, a) + (b - Math.max(t, a)) * .4) S = E; }
    const d = far(S), e = rests(S), pace = clamp(d / Math.max(.01, a - t - e), .64, speed); t = Math.max(t, a - d / pace - e); put(S, c, pace);
    /* he has minutes at one stretch: a stone is set and made fast, and then he fetches the next */
    for (let E; (E = errand(c.spot, c, t / sec)) && t + LONG + far(E) / speed + rests(E) + LONG < b; ) { L.push({ kind: "work", t0: t, t1: t + LONG, c }); t += LONG; put(E, c, speed); }
    L.push({ kind: "work", t0: t, t1: b, c }); t = b; at = c.spot;
  }
  return { L, start };
}
function crewDays(job, n) {
  const st = job.stage, sec = job.secs, speed = WALK * (job.pace || 1), ways = waysOf(job);
  const heap = [job.yard[0], 0, job.yard[1]], V3 = (p) => [p[0], 0, p[1]];
  const startOf = (j) => st ? V3([st.yard.x + st.yard.b * (j - (n - 1) / 2) * .19 + st.yard.a * .66, st.yard.z - st.yard.a * (j - (n - 1) / 2) * .19 + st.yard.b * .66]) : [heap[0] + (j - (n - 1) / 2) * .17, 0, heap[2] + .08];
  const legs = (P) => { let len = 0; const L = P.map((p, i) => { if (i) len += hyp(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2]); return len; }); return { P, L, len }; };
  /* along the ground. home: b is the place that many ways lead to */
  const flat = (a, b, home) => ways.go([a[0], a[2]], [b[0], b[2]], home).slice(1).map(V3);
  const climb = (c) => c.top ? [V3(c.foot), c.top, c.spot] : [c.spot];
  const walk = (P, load) => ({ kind: "walk", w: legs(P), load: load || null });
  const long = (S) => S.reduce((q, s) => { s.w ? q.len += s.w.len : q.dur += s.dur; return q; }, { len: 0, dur: 0 });
  /* from where he is: back down first if he is up */
  const off = (last) => climb(last).reverse(), end = (S) => { const P = S[S.length - 1]; return P; };
  const direct = (last, c) => { const A = off(last), B = climb(c); return [walk([...A, ...flat(end(A), B[0]), ...B.slice(1)])]; };
  /* with something in his arms from p to c, and up if it is up there */
  const bring = (p, c, load, heavy) => {
    const S = [], set = { kind: "set", dur: .5, load, p: c.spot, face: c.face, last: 1 }, F = (q) => [p, ...flat(p, V3(q), true)]; if (!c.top) return [walk([p, ...flat(p, c.spot, true)], load), set];
    if (c.hoist) { const h = c.hoist; S.push(walk(F(h.foot), load), { kind: "set", dur: .42, load, p: V3(h.foot), face: c.face }, { kind: "pull", dur: .4 + h.y / HAUL, p: V3(h.foot), face: c.face, air: [h.at[0], h.at[1], .03, h.y + .09] }, { ...walk([V3(h.foot), ...flat(V3(h.foot), V3(c.foot)), c.top, h.from]), air: [h.at[0], h.at[1], h.y + .09, h.y + .09] }, { kind: "take", dur: .38, load, p: h.from, face: c.face }, walk([h.from, c.spot], load), set); return S; }
    if (heavy) { const up = [c.top[0], c.top[1] + .012, c.top[2]]; S.push(walk(F(c.foot), load), { kind: "lift", dur: .6, p: V3(c.foot), face: Math.atan2(c.top[0] - c.foot[0], c.top[2] - c.foot[1]), pass: [c.foot[0], c.foot[1], .19, up[0], up[2], up[1]] }, { ...walk([V3(c.foot), c.top]), air: [up[0], up[2], up[1], up[1]], lies: 1 }, { kind: "take", dur: .34, load, p: c.top, face: c.face }, walk([c.top, c.spot], load), set); return S; }
    S.push(walk([...F(c.foot), c.top, c.spot], load), set); return S;
  };
  /* the whole of it for one cue, at the moment he would set out. plain: by the shortest way, without the trough or the bench */
  const trip = (last, c, t, plain) => {
    if (c.gone || !c.load) return null; const A = off(last), g0 = end(A), to = (q) => [...A, ...flat(g0, V3(q.at))];
    if (!st) { const load = c.load === "carrylog" ? "carrybeam" : c.load; return [walk([...A, ...flat(g0, heap)]), { kind: "take", dur: .5, load, p: heap, face: job.face ?? null }, ...bring(heap, c, load, false)]; }
    if (wet(c) || c.mortar && !plain && st.prep) { if (!st.prep) return null; const q = st.prep.mix; return [walk(to(q)), { kind: "prep", dur: .9, what: "mix", p: V3(q.at), face: q.face }, { kind: "take", dur: .4, load: "pailg", p: V3(q.at), face: q.face }, ...bring(V3(q.at), c, "pailg", false)]; }
    let g = goodOf(st, t / sec); const far = st.goods[g]; if (!far) return null; g = goodOf(st, (t + hyp(g0[0] - far.at[0], g0[2] - far.at[1]) / speed) / sec); const q = st.goods[g], load = armful(g), fit = fits(c, g), what = benchOf(g); if (!fit && (!what || !st.prep)) return null;
    const S = [walk(to(q))]; if (g === "logs" && fit) S.push({ kind: "hew", dur: 1.05, p: V3(q.at), face: q.face, g }); S.push({ kind: "take", dur: .5, load, p: V3(q.at), face: q.face, g });
    /* cut to length on the trestles before it goes up */
    if (fit && c.bench && !plain && st.prep && what === "saw" && g !== "rooftile") { const b = st.prep.saw, P = V3(b.at); return S.concat([walk([V3(q.at), ...flat(V3(q.at), P, true)], load), { kind: "set", dur: .42, load, p: P, face: b.face }, { kind: "prep", dur: 1.3, what, p: P, face: b.face, stretch: 1 }, { kind: "take", dur: .4, load, p: P, face: b.face }], bring(P, c, load, HEAVY.has(g))).map((s) => ({ ...s, g })); }
    if (fit) return S.concat(bring(V3(q.at), c, load, HEAVY.has(g)).map((s) => ({ ...s, g })));
    const b = st.prep[what]; S.push({ ...walk([V3(q.at), ...flat(V3(q.at), V3(b.at), true)], load), g }, { kind: "set", dur: .45, load, p: V3(b.at), face: b.face, g }, { kind: "prep", dur: .8, what, p: V3(b.at), face: b.face, g, stretch: 1 }); /* what is drawn on now is no use in this wall: he leaves it at the bench, and takes along what has been made ready there */ const own = c.load === "carrylog" ? "carrybeam" : c.load; S.push({ kind: "take", dur: .4, load: own, p: V3(b.at), face: b.face, g }, ...bring(V3(b.at), c, own, false)); return S;
  };
  /* the same as far as the bench, when no wall can use it yet */
  const toBench = (last, t) => {
    if (!st || !st.prep) return null; const A = off(last), g0 = end(A); let g = goodOf(st, t / sec); if (!g) return null; g = goodOf(st, (t + hyp(g0[0] - st.goods[g].at[0], g0[2] - st.goods[g].at[1]) / speed) / sec); const q = st.goods[g], what = benchOf(g), load = armful(g), at = V3(q.at); if (!what) return null; const b = st.prep[what];
    return [walk([...A, ...flat(g0, at)]), { kind: "take", dur: .5, load, p: at, face: q.face, g }, { ...walk([at, ...flat(at, V3(b.at), true)], load), g }, { kind: "set", dur: .45, load, p: V3(b.at), face: b.face, g }, { kind: "prep", dur: .9, what, p: V3(b.at), face: b.face, g, stretch: 1 }];
  };
  const span = (S) => { const q = long(S); return q.dur + q.len / speed; };
  /* lays the steps out from t0. The one that can be drawn out takes up what time is left before a; nothing is set before its bed is ready */
  const emit = (out, S, c, t0, a, b) => { let q = t0; const spare = Math.max(0, Math.min(2.6, a - t0 - span(S))); for (const s of S) { let d = s.w ? s.w.len / speed : s.dur; if (s.stretch) d += spare; if (s.last) d = Math.max(q, Math.min(a - .08, b - .8)) - q + s.dur; if (d > .00001) out.push({ ...s, c, t0: q, t1: q + d }); q += d; } return q; };
  /* the two falls of a tackle are worked from under opposite ends of its crosshead, by the first two of them */
  const pulls = (j) => j < 2 ? (job.lifts || []).map((l) => { const a = Math.sin(l.turn), b = Math.cos(l.turn), u = (j ? 1 : -1) * (l.span ?? Math.min(.47, l.len * .39)); return { a: l.a, b: l.b, act: 30, face: l.turn + PI, name: "tackle", spot: [l.x + a * .390 + b * u, 0, l.z + b * .390 - a * u] }; }).sort((p, q) => p.a - q.a) : [];
  /* when he can set out at the earliest, so that what he goes to fetch is what the work has come to by then: before that it may not even have been brought */
  const due = (S, t0) => { let t = 0; for (const s of S) { if (s.kind === "take" && s.g) { const q = st && st.goods[s.g]; return q && q.span[0] > .041 ? Math.max(t0, q.span[0] * sec + .02 - t) : t0; } t += s.w ? s.w.len / speed : s.dur; } return t0; };
  const men = Array.from({ length: n }, (_, j) => { const start = startOf(j); return { j, t: 0, last: { spot: start }, start, L: [], pulls: pulls(j), turns: 0 }; });
  /* until when he can stay at c: until it is done, until the platform is struck, until he has to be at the rope */
  const until = (m, c) => { let b = c.b * sec; if (c.top) b = Math.min(b, c.off * sec - legs(climb(c)).len / speed); const p = m.pulls[0]; return p ? Math.min(b, p.a * sec - span(direct(c, p)) - .06) : b; };
  /* to the rope, when his time there comes */
  const rope = (m) => { const p = m.pulls.shift(), S = direct(m.last, p), at = p.a * sec, t0 = Math.max(m.t, at - span(S)); if (t0 + span(S) > p.b * sec - .08) return; const q = emit(m.L, S, p, t0, at, 1e9); m.L.push({ kind: "work", t0: q, t1: p.b * sec, c: p }); m.t = p.b * sec; m.last = p; };
  /* a good while until he is needed: he prepares a piece meanwhile */
  const meanwhile = (m, t) => { for (let k = 0; k < 3 && t - m.t > 2.6; k++) { const S = toBench(m.last, m.t); if (!S || due(S, m.t) !== m.t || m.t + span(S) > Math.min(t - .35, sec * .985)) return; const p = S[S.length - 1]; m.t = emit(m.L, S, { spot: p.p, b: 1, face: p.face }, m.t, Math.min(t - .35, m.t + span(S) + 1.5), 1e9); m.last = { spot: p.p }; } };
  /* The turns of the work (gangs.js) in their order, each for whoever can be there in time with what it takes. Is nobody, then for who is there first; and he goes straight to it when there is no time to fetch anything */
  for (const c of [...job.cues].sort((p, q) => p.a - q.a || p.b - q.b)) {
    const a = c.a * sec; for (const m of men) while (m.pulls.length && m.pulls[0].a < c.a) rope(m);
    let best = null; for (const m of men) { const b = until(m, c), least = Math.min(.7, (c.b - c.a) * sec * .5); if (b - Math.max(a, m.t) < least) continue;
      const way = (S, cost) => { if (!S) return; const at = due(S, Math.max(m.t, a - span(S))), come = at + span(S); if (b - come < least) return; const v = Math.max(0, come - a - .12) * 1.6 + cost - Math.min(6, a - m.t) * .03 + Math.max(0, c.b * sec - b) * 2; if (!best || v < best.v) best = { m, S, at, a, b, v }; }; /* what the work draws on may have changed by the time he has to set out */ const fetch = (plain) => { const S = trip(m.last, c, m.t, plain); if (!S) return null; const t0 = a - span(S); return t0 > m.t + .3 && trip(m.last, c, t0, plain) || S; };
      if (c.load) { if (c.mortar || c.bench) way(fetch(0), 0); way(fetch(1), c.mortar || c.bench ? .25 : 0); } way(direct(m.last, c), c.load && !c.gone ? 9 : 0); }
    if (!best) continue; const { m, S, b } = best; let { at } = best; if (at - m.t > 2.6) { const was = [m.last, m.t, m.L.length]; meanwhile(m, at); if (m.last !== was[0]) { const S = c.load && trip(m.last, c, Math.max(m.t, a - 5), 1) || direct(m.last, c), t0 = due(S, Math.max(m.t, a - span(S))); if (t0 + span(S) <= Math.max(a + .1, at + span(best.S) + .1)) { best.S = S; at = t0; } else /* he would be late for it: he leaves the bench alone */ { [m.last, m.t] = was; m.L.length = was[2]; } } }
    const t = Math.min(b, emit(m.L, best.S, c, at, a, b)); m.L.push({ kind: "work", t0: t, t1: b, c }); m.t = b; m.last = c; m.turns++; if (!c.from || t < c.from[1]) (c.from ||= []).splice(0, 2, n, t); void S;
    /* what comes off the old house is carried to the heap */
    if (c.gone && c.load) { const A = climb(c).reverse(), w = walk([...A, ...flat(end(A), heap, true)], c.load === "carrylog" ? "carrybeam" : c.load), need = .85 + w.w.len / speed, next = m.pulls[0] ? m.pulls[0].a * sec : 1e9; if ((!c.top || m.t + .4 + w.w.len / speed < c.off * sec) && m.t + need < Math.min(sec * .985, next - 3)) { m.t = emit(m.L, [{ kind: "take", dur: .4, load: w.load, p: c.spot, face: c.face }, w, { kind: "set", dur: .45, load: w.load, p: heap, face: null }], c, m.t, 0, 1e9); m.last = { spot: heap }; continue; } }
    /* a platform can be struck before the building is complete: he is down in time, even when this is the last thing he does */
    if (c.top) { const e = legs(climb(c).reverse()); m.L.push({ kind: "walk", t0: m.t, t1: m.t + e.len / speed, w: e, c }); m.t += e.len / speed; m.last = { spot: e.P[e.P.length - 1] }; }
  }
  for (const m of men) { while (m.pulls.length) rope(m); meanwhile(m, sec * .97); }
  return men;
}
const goodOf = (st, p) => { let last = ""; for (const g in st.goods) { last = g; if (p < st.goods[g].span[1] - 1e-9) return g; } return last; };
/* what is seen of the piece that is not in his hands: on the rope, on the edge of the platform, on the bench */
const piece = (s, f) => s.pass ? { g: s.g, at: [s.pass[0] + (s.pass[3] - s.pass[0]) * f * f, s.pass[2] + (s.pass[5] - s.pass[2]) * f + .05 * Math.sin(f * PI), s.pass[1] + (s.pass[4] - s.pass[1]) * f * f], a: s.c.face } : s.air ? { g: s.g, at: [s.air[0], s.air[2] + (s.air[3] - s.air[2]) * f, s.air[1]], a: s.c.face, hung: !s.lies } : null;
/* where he is at a moment, what he does there and what he has in his hands. ph: how far through it he is, when it is done once and not over and over */
export function whereIs(day, t) {
  const L = day.L; let k = L.length - 1; while (k > 0 && L[k].t0 > t) k--; const s = L[k]; if (!s || t < s.t0) return { p: day.start, a: null, act: 59, ph: t, gear: null, idle: 1 };
  const c = s.c, over = t > s.t1;
  if (s.kind === "work") return over ? { p: c.spot, a: c.face, act: 59, ph: t - s.t1, gear: null, up: !!c.top, c, idle: 1 } : { p: c.spot, a: c.face, act: c.act, elapsed: t - s.t0, gear: c.gear ? [c.gear] : null, up: !!c.top, c };
  if (s.kind !== "walk") {
    const o = { p: s.p, a: s.face ?? null, c, up: s.p[1] > .02, g: s.g, kind: s.kind }, f = clamp((t - s.t0) / Math.max(.01, s.t1 - s.t0), 0, 1), left = s.t1 - t; if (over) return { ...o, act: 59, ph: t - s.t1, gear: null, idle: 1 };
    if (s.kind === "take") return { ...o, act: 55, ph: f, gear: f > .46 ? [s.load] : null };
    /* he may have to wait with it in his arms until the bed is ready */
    if (s.kind === "set") { const d = Math.min(.5, s.t1 - s.t0), q = 1 - left / d; return q < 0 ? { ...o, act: 6, ph: 0, gear: [s.load] } : { ...o, act: 57, ph: q, gear: q < .54 ? [s.load] : null }; }
    if (s.kind === "lift") return { ...o, act: 57, ph: 1 + f, gear: null, piece: piece(s, f) };
    if (s.kind === "pull") return { ...o, act: 30, elapsed: t - s.t0, gear: null, piece: piece(s, f * f * (3 - 2 * f)) };
    if (s.kind === "hew") return { ...o, act: 3, elapsed: t - s.t0, gear: ["axe"] };
    return { ...o, act: s.what === "bank" ? 29 : 5, elapsed: t - s.t0, gear: [s.what === "bank" ? "hammer" : s.what === "saw" ? "sawg" : "hoe"], bench: s.what === "mix" ? null : s.g };
  }
  const q = clamp((t - s.t0) / Math.max(.01, s.t1 - s.t0), 0, 1) * s.w.len, { P, L: D } = s.w; let i = 1; while (i < P.length - 1 && D[i] < q) i++; const a = P[i - 1], b = P[i] || a, l = (D[i] || 0) - D[i - 1] || 1, f = clamp((q - D[i - 1]) / l, 0, 1), dx = b[0] - a[0], dz = b[2] - a[2], steep = Math.abs(b[1] - a[1]) > hyp(dx, dz);
  /* he looks along the wall he climbs, not where he came from */
  return { p: [a[0] + dx * f, a[1] + (b[1] - a[1]) * f, a[2] + dz * f], a: hyp(dx, dz) > .001 ? Math.atan2(dx, dz) + (steep && b[1] < a[1] ? PI : 0) : null, act: over ? 59 : steep ? s.load ? 56 : 31 : s.load ? 6 : 1, ...(over ? { ph: t - s.t1, idle: 1 } : { walked: q }), climb: steep && !over, gear: s.load && !over ? [s.load] : null, piece: over ? null : piece(s, f), c, g: s.g };
}
void ease; void sizeOf;
