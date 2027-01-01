/* The ground beside a building site and the people who use it (Joseph, 30 Dec 2026: "Construction staging and use needs improvements").
   js/sitekit.js, js/site.js, js/sites.js. A real realm with real carriers and the real sites, with lists in place of the graphics card */
import test from "node:test"; import assert from "node:assert/strict";
import { Realm } from "../../pillars/mythos/fort/js/realm.js"; import { Haul, used } from "../../pillars/mythos/fort/js/haul.js"; import { Sites } from "../../pillars/mythos/fort/js/sites.js"; import { plot, pack, unpack, dayOf, whereIs } from "../../pillars/mythos/fort/js/site.js";
import { footFor, tilesOf, homely, plainPlan } from "../../pillars/mythos/fort/js/pieces.js"; import { planFoot, yardOf } from "../../pillars/mythos/fort/js/plan.js"; import { coreKey } from "../../pillars/mythos/fort/js/estate.js"; import { gauge } from "../../pillars/mythos/fort/js/stockyard.js"; import { pads, slot } from "../../pillars/mythos/fort/js/freight.js";
import { spans, goodAt, fits, armful, onYard, onStacks, bay, waitAt, Ways, groundFor } from "../../pillars/mythos/fort/js/sitekit.js"; import { sequence } from "../../pillars/mythos/fort/js/raising.js"; import { MAN_VERT } from "../../pillars/mythos/fort/js/army-gl.js"; import { lacks } from "../../pillars/mythos/fort/js/foreman.js";

const RICH = { logs: 9000, beams: 9000, planks: 9000, stone: 9000, iron: 800, food: 900, gold: 300, lime: 400, brick: 900, ashlar: 900, rooftile: 900 };
/* a town with a screen that only takes notes. roads: tiles that are road */
function town(list = [], roads = []) {
  const way = new Set(roads.map(String)), world = { plot: { x0: 2125, y0: 2125, center: [2500, 2500] }, camp: [2504.6, 2502.6], town: () => list, name: (x, y) => (way.has(Math.floor(x) + "," + Math.floor(y)) ? "road" : world.get(Math.floor(x), Math.floor(y))[0]?.type || null), get: (x, y) => list.filter((b) => tilesOf(b).some(([i, j]) => i === x && j === y)), bigAt: () => null, stack: () => 1, steps: () => 0, h: () => 0, top: () => 1, climb: () => 0, wet: () => false, steep: () => false };
  const R = new Realm(world, null, 1e12); new Haul(R); R.raid.at = 1e9; R.peace = true; Object.assign(R.res, RICH); const scene = { remove() {} }, put = { add(m) { m.parent = scene; } }, L = { heightAt: () => 0, name: world.name };
  const S = { time: 0, w: 800, h: 900, cam: { x: 2500, y: 2500, z: 44 }, main: put, shade: put, M: {}, land: { plots: [{ owner: "joseph" }] }, hits: [], geoCache: new Map(), project: () => [400, 400], touch() {}, spot() {}, when() {}, ready() {}, poise: () => ({ yaw: 0, k: 1 }), standing: () => [] };
  const heaps = new Map(); S.laid = { begin() { heaps.clear(); }, heap(id, sig, lay) { const P = []; lay((name, x, y, z, yaw) => P.push([name, x, y, z, yaw])); heaps.set(id, P); }, end() {}, clear() {} };
  const sites = new Sites(S, R, L, null, false), T = { list: [], push(b, ...v) { this.list.push([b, ...v]); }, kit: (n) => "~" + n, crew: (n) => n, under: "under" };
  return { R, S, sites, list, heaps, T, frame(dt) { S.time += dt; T.list.length = 0; S.hits.length = 0; sites.frame(); sites.draw(T, .262, 1); } };
}
const block = (type, x, y, level = 2, plan = null) => { const f = plan ? planFoot(plan, 0, 0, 0) : footFor(type, 0); return { id: type + x + "_" + y, type, x, y, level, rotation: 0, owner: "joseph", ...(f ? { foot: f } : {}) }; };
/* the site of one building, with its real bill */
function site(type, level = 2, plan = null, near = {}) {
  const t = town(), b = block(type, 2490, 2500, level, plan), f = b.foot; t.list.push(b); t.R.census(); const w = t.R.job(b, "up"), x0 = b.x - (f ? f[0] : 0), y0 = b.y - (f ? f[1] : 0), face = f ? f[4] : 0, own = homely(type) || f && f[5];
  const q = own ? { own: f ? [f[0], f[1]] : [0, 0], style: type, plan: f && f[5] || plainPlan(type), face, level, x0, y0 } : { plan: Array(f ? f[3] : 1).fill("1".repeat(f ? f[2] : 1)).join("/"), face, level, x0, y0, plain: { key: coreKey(type, !!f) + ":" + level, yaw: face * Math.PI / 2, k: 1 } }, y = t.R.haul.yard(b.id, w, b);
  Object.assign(q, { carried: 1, bill: w.need, bond: w.bond, need: w.need, tie: 1, yard: { x: y[0], y: y[1], a: y[2], b: y[3], h: 0, way: near.way || [] } }); return { w, b, q, y, n: t.R.hands(w.T), job: plot(q, null, w.T, near.free || (() => true)) };
}
const SOME = [["house", 1], ["house", 2], ["house", 4], ["cottage", 2], ["house", 3, "21/10"], ["chapel", 3], ["sawmill", 1], ["warehouse", 3], ["tavern", 3], ["windmill", 2], ["keep", 3]].map((a) => ({ name: a.join(" "), ...site(...a) }));
const drop = (d) => d.L.flatMap((s) => (s.kind === "take" ? [s] : []));

test("the stack is what has come less what is used, piece for piece, from the first load to the last", () => {
  const t = town([block("warehouse", 2495, 2500, 3)]), b = block("house", 2490, 2500, 2); t.list.push(b); t.R.census(); const w = t.R.job(b, "up"); let looked = 0, most = 0;
  for (let i = 0; i < 4000 && t.R.works[b.id]; i++) {
    t.R.step(.05); t.R.events.splice(0); t.frame(.05); if (!t.R.works[b.id] || t.R.haul.hands.some((h) => h.cart && h.st === "drop")) continue; const u = used(w.need, w.t / w.T, w), L = t.heaps.get("skids/" + b.id) || [];
    for (const g of ["stone", "logs", "beams", "planks"]) { const kit = gauge(g).kit, n = L.filter((p) => p[0] === kit).length, want = Math.floor(Math.max(0, (w.got[g] || 0) - (u[g] || 0)) + 1e-7); assert.equal(n, want, `${g} at ${(w.t / w.T).toFixed(3)}`); most = Math.max(most, n); looked++; }
  }
  assert.ok(looked > 400 && most > 60, `${looked} ${most}`); assert.equal(t.R.works[b.id], undefined, "it was never finished");
});
test("every material has a place of its own beside the building: not inside it, not under its scaffold, no two in one place", () => {
  for (const { name, job, w } of SOME) {
    const st = job.stage; assert.ok(st, name); assert.deepEqual(Object.keys(st.goods), sequence(w).filter((g) => w.need[g] > 0)); const R = [];
    for (const g in st.goods) { const q = bay(g); if (!q) continue; if (pads[g]) for (const i of [0, 37, Math.min(559, Math.floor(w.need[g]) - 1)]) { const [u, v] = slot(g, i); assert.ok(Math.abs(u - q.u) <= q.w && Math.abs(v - q.v) <= q.d, `${name}: a piece of ${g} lies outside its place`); }
      for (const [s, e] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) assert.ok(!job.inside(...onYard(st.yard, q.u + s * q.w, q.v + e * q.d)), `${name}: ${g} inside the walls`); for (const [h, o] of R) assert.ok(Math.abs(q.u - o.u) >= q.w + o.w - .008 || Math.abs(q.v - o.v) >= q.d + o.d - .008, `${name}: ${g} lies in the ${h}`); R.push([g, q]); }
    /* nothing of the site that comes later than the places themselves stands in them */ const G = job.mesh, bad = new Set(); for (let v = 0; v < job.T.length / 4; v++) { if (job.T[v * 4] < 0 || G.p[v * 3 + 1] > .10) continue; const x = G.p[v * 3] + job.ox, z = G.p[v * 3 + 2] + job.oz; if (onStacks({ yard: st.yard, rects: st.rects.slice(0, R.length) }, x, z, -.03) && job.T[v * 4 + 2] < 2) bad.add(job.T[v * 4].toFixed(3)); } assert.equal(bad.size, 0, `${name}: a pole or a ladder stands in the stacks (${[...bad].slice(0, 4)})`);
  }
});
test("the benches stand on open ground: never on a road, in a building or on the stacks, and without such ground there are none", () => {
  for (const { name, job } of SOME) { const P = job.stage.prep; assert.ok(P, name); for (const k of ["saw", "bank", "mix"]) { assert.ok(!job.inside(...P[k].at), name); assert.ok(!onStacks({ yard: job.stage.yard, rects: job.stage.rects.slice(0, -1) }, ...P[k].at), `${name}: ${k}`); } }
  const y = SOME[1].job.stage.yard, X = Math.floor(y.x), Z = Math.floor(y.z), way = []; for (let j = -3; j < 4; j++) for (let i = 1; i < 4; i++) way.push(X + i + "," + (Z + j)); assert.equal(site("house", 2, null, { way }).job.stage.prep.s, -1, "the road is on the other side"); assert.equal(site("house", 2, null, { way: way.concat(way.map((k) => { const [x, z] = k.split(","); return 2 * X - x + "," + z; })) }).job.stage.prep, null); assert.equal(site("house", 2, null, { free: () => false }).job.stage.prep, null);
});
test("what he carries is what the work is drawing on at that moment, and what the wall is made of", () => {
  let loads = 0, up = 0, pails = 0, cut = 0; for (const { name, job, n, w } of SOME) { const S = spans(w.need, w); for (const g in w.need) { const [a, b] = S[g], u = used(w.need, (a + b) / 2, w); assert.ok(Math.abs(u[g] - w.need[g] / 2) < 1e-6, "the same sum as the account"); }
    for (let i = 0; i < n; i++) { const d = dayOf(job, i, n), L = d.L; for (let k = 0; k < L.length; k++) { const s = L[k]; if (s.kind === "take" && !s.g && !(L[k - 1]?.kind === "walk" && L[k - 1].air)) { assert.equal(s.load, "pailg", `${name}: ${s.load} from nowhere`); assert.equal(L[k - 1].what, "mix", "mortar that nobody mixed"); pails++; } if (s.kind !== "take" || !s.g || L[k - 1]?.kind === "walk" && L[k - 1].air) continue; if (L[k - 1]?.kind === "prep") { cut++; continue; } const p = s.t0 / job.secs, [a, b] = S[s.g]; assert.ok(p >= (a < .05 ? 0 : a - .004) && p < b + .02, `${name}: ${s.g} taken at ${p.toFixed(3)}, used from ${a.toFixed(3)} to ${b.toFixed(3)}`); assert.equal(s.load, armful(s.g)); let e = k + 1; while (e < L.length && L[e].kind !== "work" && L[e].kind !== "prep") e++; if (L[e]?.kind === "work") { assert.ok(fits(L[e].c, s.g), `${name}: ${s.g} for the ${L[e].c.name}`); loads++; if (L[e].c.top) up++; } } } }
  assert.ok(loads + pails > 150 && loads > 90 && up > 30 && pails > 40 && cut > 3, `${loads} pieces, ${up} up, ${pails} pails of mortar, ${cut} timbers cut`);
});
test("each trip is a whole one: he goes to the stack, takes, carries, sets it down and works on it, and is never in two places", () => {
  let whole = 0, bare = 0; for (const { name, job, n } of SOME) { const had = whole; for (let i = 0; i < n; i++) { const L = dayOf(job, i, n).L; let has = null, t = 0; for (const s of L) { assert.ok(s.t0 >= t - 1e-9 && s.t1 >= s.t0 && s.t1 <= job.secs, name); t = s.t1; if (s.kind === "take") { assert.equal(has, null, `${name}: he takes a second piece`); has = s.load; } else if (s.kind === "walk") assert.ok(!s.load || s.load === has, `${name}: ${s.load} out of nowhere`); else if (s.kind === "lift") has = null; else if (s.kind === "set") { assert.equal(s.load, has); has = null; if (s.last) whole++; } else if (s.kind === "work") { assert.equal(has, null, `${name}: he works with his arms full`); bare++; assert.ok(s.c.act === 30 || s.t0 >= s.c.a * job.secs - .1, `${name}: he works on a part that is not there yet`); } } }
    assert.ok(whole > had, `${name}: nobody brings anything`); }
  assert.ok(whole > bare * .45, `only ${whole} of ${bare} with a piece of his own`);
});
test("nobody walks through a wall, a stack or the house next door on his way", () => {
  for (const { name, job, n } of SOME) for (let i = 0; i < n; i++) { const d = dayOf(job, i, n); let bad = 0, all = 0, last = null; for (let t = 0; t < job.secs; t += .06) { const q = whereIs(d, t), [x, y, z] = q.p; assert.ok(q.p.every(Number.isFinite)); all++; if (y < .01 && q.walked !== undefined && (job.inside(x, z) && Math.min(x % 1, 1 - x % 1, z % 1, 1 - z % 1) > .16 || onStacks(job.stage, x, z, -.05))) bad++; if (last) assert.ok(Math.hypot(x - last[0], y - last[1], z - last[2]) < .10, `${name}: he jumps`); last = q.p; } assert.ok(bad < all * .02, `${name}: ${bad} of ${all} moments inside something`); }
  /* with a neighbour hard by, he goes round him */ const w = new Ways({ inside: (x, z) => x > 2 && x < 3 && z > 2 && z < 3, span: [2, 2, 3, 3], yard: [2.5, 3.6], near: ["1,2"], stage: null }), P = w.go([1.5, 1.6], [1.5, 3.4]); let through = 0; for (let k = 1; k < P.length; k++) for (let f = 0; f < 1; f += .05) { const x = P[k - 1][0] + (P[k][0] - P[k - 1][0]) * f, z = P[k - 1][1] + (P[k][1] - P[k - 1][1]) * f; if (x > 1.12 && x < 1.88 && z > 2.12 && z < 2.88) through++; } assert.equal(through, 0);
});

/* one site from first load to last, with whatever is done to it on the way. Everybody at it is watched in every frame */
const AT = new Set([3, 4, 5, 29, 30, 32, 58, 6, 55, 56]);
function watch(type, level, plan, deed, dt = 1 / 30) {
  const t = town([block("warehouse", 2495, 2500, 3), block("workshop", 2499, 2506, 3)]), b = block(type, 2490, 2500, level, plan); t.list.push(b); t.R.census(); const w = t.R.job(b, "up"), o = { ...t, b, w, max: 0, jumps: [], ended: [], n: 0 }, last = new Map();
  for (let i = 0; i < 15000; i++) { const before = t.R.works[b.id]; if (before && deed) deed(o, i * dt); t.R.step(dt); t.R.events.splice(0); t.frame(dt); const j = t.sites.jobs.get(b.id), men = [...(j && j.mates ? j.mates.L : []), ...t.sites.off], now = new Set(men); o.j = j; o.men = men;
    for (const m of men) { const l = last.get(m); if (l) { const d = Math.hypot(m.p[0] - l[0], m.p[1] - l[1], m.p[2] - l[2]); o.max = Math.max(o.max, d); o.n++; if (d > .13) o.jumps.push([+(i * dt).toFixed(1), +d.toFixed(2), m.mode]); } last.set(m, m.p.slice()); } for (const m of last.keys()) if (!now.has(m)) { o.ended.push({ m, p: last.get(m), t: i * dt }); last.delete(m); }
    if (o.each) o.each(o, i * dt); if (!t.R.works[b.id] && !t.sites.off.length) break; }
  return o;
}
test("nobody jumps, in any frame, while loads come late, and when it is done they walk home with what is left", () => {
  for (const [type, level, plan] of [["house", 2], ["house", 3, "21/10"], ["sawmill", 1]]) { const o = watch(type, level, plan); assert.ok(o.n > 1000); assert.deepEqual(o.jumps, [], type); assert.ok(o.max < .13); assert.equal(o.R.works[o.b.id], undefined); assert.ok(o.ended.length >= 2); const end = o.ended.slice(-2); for (const e of end) { assert.ok(e.m.load, "with empty hands"); assert.ok(Math.hypot(e.p[0] - 2495.5, e.p[2] - 2500.5) < 3.2, `he is gone at ${e.p}`); } }
});
test("nobody is up at a wall whose platform has been struck, not even one who is behind because a load came late", () => {
  let up = 0; for (const [type, level] of [["tavern", 3], ["house", 4]]) { const t = town([block("warehouse", /* far off: since buildings take longer the loads are in time from next door */ 2540, 2500, 3)]), b = block(type, 2490, 2500, level); t.list.push(b); t.R.census(); const w = t.R.job(b, "up"); let late = 0;
    for (let i = 0; i < 24000 && t.R.works[b.id]; i++) { t.R.step(1 / 30); t.R.events.splice(0); t.frame(1 / 30); const j = t.sites.jobs.get(b.id); if (!j || !j.mates) continue; if (w.wait) late++; for (const m of j.mates.L) if (m.p[1] > .12 && m.c && m.c.off !== undefined) { up++; assert.ok(w.t < m.c.off * j.job.secs + .3, `${type}: he stands in the air at ${(w.t / w.T).toFixed(3)}`); } }
    assert.ok(late > 30, "no load came late"); } assert.ok(up > 1000);
});
test("the staging ground lies alongside where the cart stops: off its way, off the road, clear of the scaffold and of the houses next door", () => {
  /* a house on one tile, the cart stops before its door */ const own = (x, z) => x > 10 && x < 11 && z > 10 && z < 11, Y = [10.5, 11.48, 0, 1], spots = (g, m, f) => { const o = []; for (let v = -.47; v <= .47; v += .094) for (let u = -.47; u <= .47; u += .094) o.push([g[0] + g[3] * u + g[2] * v, g[1] - g[2] * u + g[3] * v]); return o; };
  const street = (x, z) => z > 11 && z < 12, none = () => false; let n = 0;
  for (const from of [[2, 13], [19, 12], [10.5, 22], [3, 3]]) for (const road of [none, street]) for (const other of [none, (x, z) => (x > 9 && x < 10 || x > 11 && x < 12) && z > 10 && z < 11]) {
    const way = [from, ...(from[1] < 10 ? [[from[0], 11.48]] : []), [Y[0], Y[1]]], g = groundFor(Y, way, own, (x, z) => !own(x, z) && !road(x, z) && !other(x, z), other, false), P = spots(g); assert.ok(g.length === 5, "there was open ground"); n++;
    for (const [x, z] of P) { assert.ok(!own(x, z) && !road(x, z) && !other(x, z), `${from}: ${x},${z}`); assert.ok(Math.max(10 - x, x - 11, 10 - z, z - 11) > .3, "in the scaffold"); }
    /* the last stretch the cart comes along, and where it stands */ const [a, b] = way.slice(-2), L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < 1.6; d += .1) { const x = b[0] + (a[0] - b[0]) * d / L, z = b[1] + (a[1] - b[1]) * d / L; assert.ok(!P.some(([u, v]) => Math.hypot(u - x, v - z) < .1), `${from}: the cart drives over it`); }
    assert.ok(Math.hypot(g[0] - Y[0], g[1] - Y[1]) < 1.8, "too far to hand it across");
  }
  assert.equal(n, 16); assert.equal(groundFor(Y, [[2, 13], [10.5, 11.48]], own, none, none, false), Y, "no open ground: where the cart stops");
});
test("another pair of hands, one fewer, set aside and taken up again: everybody gets there on his own feet", () => {
  const o = watch("house", 3, "21/10", (o, s) => { if (s > 25 && s < 26) o.w.men = 2; if (s > 34 && s < 35) o.w.men = 4; if (s > 45 && s < 46) o.w.men = 1; if (s > 55 && s < 56) { o.w.held = 1; } if (s > 66 && s < 67) { o.w.held = 0; o.w.men = 3; } }); assert.deepEqual(o.jumps, []); assert.equal(o.R.works[o.b.id], undefined);
});
test("a site that waits has nobody working at it; they stand by the empty place, and walk back when the load is there", () => {
  const t = town([block("warehouse", 2495, 2500, 3)]), b = block("house", 2490, 2500, 2); t.list.push(b); t.R.census(); const w = t.R.job(b, "up"); t.R.haul.step = () => {}; w.got = { stone: w.need.stone, lime: w.need.lime || 0, ashlar: w.need.ashlar || 0, brick: w.need.brick || 0 }; let still = 0, worked = 0;
  const go = (s) => { for (let i = 0; i < s * 30; i++) { t.R.step(1 / 30); t.R.events.splice(0); t.frame(1 / 30); const j = t.sites.jobs.get(b.id); still = w.wait ? still + 1 / 30 : 0; if (w.eta > 0 || !j || !j.mates) continue; const P = t.T.list.filter((q) => ["man", "bearded"].includes(q[0])); if (still > 5) { for (const p of P) assert.ok(!AT.has(p[2][0]), `pose ${p[2][0]} while they wait`); for (const p of P) assert.ok([10, 59].includes(p[2][0])); } else if (!still && P.some((p) => AT.has(p[2][0]))) worked++; } };
  go(30); assert.ok(still > 5 && worked > 60, `${still} ${worked}`); const g = lacks(w), j = t.sites.jobs.get(b.id), q = j.job.stage.goods[g]; assert.equal(g, "beams"); assert.equal(Math.floor(t.R.haul.lies(w)[g] || 0), 0); assert.ok(!(t.heaps.get("skids/" + b.id) || []).some((p) => p[0] === gauge(g).kit), "and nothing lies in that place"); const c = onYard(j.job.stage.yard, q.bay.u, q.bay.v); for (const m of j.mates.L) assert.ok(Math.hypot(m.p[0] - c[0], m.p[2] - c[1]) < .62, "he stands somewhere else");
  const at = j.mates.L.map((m) => m.p.slice()); w.got = { ...w.need }; worked = 0; let last = at; for (let i = 0; i < 150; i++) { t.R.step(1 / 30); t.frame(1 / 30); const L = j.mates.L.map((m) => m.p.slice()); L.forEach((p, k) => assert.ok(Math.hypot(p[0] - last[k][0], p[1] - last[k][1], p[2] - last[k][2]) < .13)); last = L; if (t.T.list.some((q) => AT.has(q[2] && q[2][0]) && ["man", "bearded"].includes(q[0]))) worked++; } assert.ok(worked > 40, "nobody took it up again");
});
test("a site set aside is still: its clock, its walls and its people", () => {
  const o = watch("house", 3, "21/10", (o, s) => { if (s > 40 && !o.at) { o.w.held = 1; o.at = s; o.t0 = o.w.t; } if (o.at && s > o.at + 16 && !o.seen) { o.seen = 1; assert.equal(o.w.t, o.t0); assert.equal(o.j.mates.L.length, 0); assert.equal(o.sites.off.length, 0, "they are through the door"); assert.ok(!o.T.list.some((q) => ["man", "bearded"].includes(q[0]) && Math.hypot(q[1][0] - 2491, q[1][2] - 2502) < 1.5 && AT.has(q[2][0]) && !o.R.haul.hands.some((h) => Math.hypot(h.x - q[1][0], h.y - q[1][2]) < .2))); o.w.held = 0; } }); assert.ok(o.seen); assert.deepEqual(o.jumps, []);
});
test("with a street at the door the stacks lie beside it on open ground, a step from the cart, and never on the road", () => {
  for (const [type, level, plan] of [["house", 2, null], ["house", 3, "21/10"], ["warehouse", 2, null]]) { const b = block(type, 2490, 2500, level, plan), f = b.foot, roads = [], z = 2500 - (f ? f[1] : 0) + (f ? f[3] : 1); for (let x = 2470; x < 2512; x++) roads.push([x, z]); const t = town([block("granary", 2497, 2504, 2)], roads); t.list.push(b); t.R.census(); const w = t.R.job(b, "up"), stop = t.R.haul.yard(b.id, w, b), was = JSON.stringify(stop); let n = 0;
    for (let i = 0; i < 1200; i++) { t.R.step(.05); t.R.events.splice(0); t.frame(.05); for (const [name, x, , y] of t.heaps.get("skids/" + b.id) || []) { assert.notEqual(t.sites.L.name(x, y), "road", `${type}: ${name} on the road`); assert.ok(!tilesOf(b).some(([i, j]) => i === Math.floor(x) && j === Math.floor(y))); n++; } } assert.ok(n > 1000); assert.equal(JSON.stringify(w.yard), was); const at = t.sites.place(b.id, w, b); assert.ok(Math.hypot(at[0] - stop[0], at[1] - stop[1]) < 1.7); }
});
test("looking at it changes nothing: not what has come, what is used, how far it is or who is at it", () => {
  const t = town([block("warehouse", 2495, 2500, 3)]), b = block("house", 2490, 2500, 3, "21/10"); t.list.push(b); t.R.census(); const w = t.R.job(b, "up"); for (let i = 0; i < 500; i++) { t.R.step(.05); t.R.events.splice(0); t.frame(.05); } const snap = () => JSON.stringify([t.R.works, t.R.res, t.R.haul.hands.map(({ path, ...h }) => h), t.R.haul.heaps, t.R.save(1e12)]), was = snap(); assert.ok(w.t > 0 && w.hands); for (let i = 0; i < 400; i++) t.frame(.05); assert.equal(snap(), was);
  /* and a town that nobody looks at is built in exactly the same time */ const run = (look) => { const q = town([block("warehouse", 2495, 2500, 3)]), h = block("house", 2490, 2500, 2); q.list.push(h); q.R.census(); q.R.job(h, "up"); let n = 0; while (q.R.works[h.id] && n < 5000) { q.R.step(.05); q.R.events.splice(0); if (look) q.frame(.05); n++; } return n; }; assert.equal(run(true), run(false));
});
test("the plan of the ground and the days are the same from the other thread, and every pose they ask for is there", () => {
  const { job, q, w, n } = SOME[4], [m, move] = pack(plot(q, null, w.T)), far = unpack(structuredClone(m, { transfer: move })); assert.deepEqual(far.stage, JSON.parse(JSON.stringify(job.stage))); for (let i = 0; i < n; i++) for (let t = 0; t < w.T; t += 1.7) assert.deepEqual(whereIs(dayOf(far, i, n), t).p.map((v) => v.toFixed(5)), whereIs(dayOf(job, i, n), t).p.map((v) => v.toFixed(5)));
  const acts = new Set([10, 59]); for (const s of SOME) for (let i = 0; i < s.n; i++) { const d = dayOf(s.job, i, s.n); for (let t = 0; t < s.job.secs; t += .1) acts.add(whereIs(d, t).act); } for (const a of acts) assert.ok(a === 1 || a === 6 || MAN_VERT.includes(`a==${a})`) || MAN_VERT.includes(`a==${a}|`), `pose ${a}`); for (const a of [55, 56, 57, 58]) assert.ok(acts.has(a), `nobody uses pose ${a}`);
});
void yardOf; void drop; void goodAt; void waitAt;
/* Joseph, 31 Dec 2026, asked whether building should take longer so that somebody carries and sets every piece: "Yes for all buildings though" */
test("somebody is at work beside what goes up, and has brought it: in every kind of building, whoever is there to build it", () => {
  let near = 0, all = 0, own = 0, turns = 0; for (const [type, level, plan] of [["cottage", 1], ["cottage", 2], ["house", 1], ["house", 3, "21/10"], ["townhouse", 3], ["granary", 1], ["market", 1], ["tavern", 3], ["chapel", 3], ["windmill", 2], ["townhall", 3], ["keep", 3]]) for (const men of [0, 1]) {
    const { q, w, n } = site(type, level, plan), crew = men || n, job = plot(q, null, w.T, () => true, { crew, pace: 1 / Math.pow(crew / n, .8), audit: 1 }), D = Array.from({ length: crew }, (_, i) => dayOf(job, i, crew).L), W = D.flatMap((L) => L.filter((s) => s.kind === "work")), say = `${type} ${level}, ${crew} at it`; let here = 0, by = 0, N = 0;
    for (const [x, , z, a, b] of job.pieces) { const m = (a * .7 + b * .3) * job.secs; N++; let h = 0, c = 0; for (const s of W) if (m > s.t0 - .25 && m < s.t1 + .25) { h = 1; if (Math.hypot(s.c.spot[0] - x, s.c.spot[2] - z) < 1.05) c = 1; } here += h; by += c; }
    assert.ok(here > N * .95, `${say}: of ${N} pieces ${N - here} go up with nobody at work`); near += by; all += N;
    for (const L of D) for (let k = 0; k < L.length; k++) if (L[k].kind === "work" && L[k].c.act !== 30 && L[k].c.name !== "ground") { turns++; if (L[k - 1]?.kind === "set" && L[k - 1].last) own++; }
  }
  assert.ok(near > all * .85, `${near} of ${all} within a step of him`); assert.ok(own > turns * .8, `${own} of ${turns} turns begin with what he has brought`);
});
test("a building takes longer than it did, a small one most of all, and no more hands for it", async () => {
  const { unhurried, brisk } = await import("../../pillars/mythos/fort/js/gangs.js"), { TYPES } = await import("../../pillars/mythos/fort/js/pieces.js"), R = town().R; assert.ok(unhurried(18) > 55 && unhurried(18) < 75, "a cottage: about a minute"); assert.ok(unhurried(420) > 840 && unhurried(420) <= 900, "the largest: a quarter of an hour");
  for (let T = 9; T < 420; T += 7) { assert.ok(Math.abs(brisk(unhurried(T)) - T) < 1e-9); assert.equal(R.hands(unhurried(T)), Math.max(2, Math.min(4, 1 + Math.round(T / 45)))); assert.ok(unhurried(T + 7) > unhurried(T)); } void TYPES;
});
test("when more or fewer of them are at it than it was planned for, it is planned anew: what stands stays, and nothing comes twice", () => {
  const t = town([block("warehouse", 2495, 2500, 3)]), b = block("house", 2490, 2500, 4); t.list.push(b); t.R.census(); const w = t.R.job(b, "up"); let changes = 0, was = null, by = null, checks = 0;
  for (let i = 0; i < 12000 && t.R.works[b.id]; i++) { if (i === 1200) w.men = 1; if (i === 2200) w.men = 4; t.R.step(.05); t.R.events.splice(0); t.frame(.05); const j = t.sites.jobs.get(b.id); if (!j || !j.job) continue; const p = w.t / w.T, up = (J) => { const o = new Uint8Array(J.own / 4); for (let v = 0; v < J.own; v += 4) o[v / 4] = J.T[v + 1] <= p ? 1 : 0; return o; };
    if (by && j.job !== by && was && p > .01) { changes++; const now = up(j.job); assert.equal(now.length, was.length); let lost = 0; for (let v = 0; v < now.length; v++) if (was[v] && !now[v]) lost++; assert.equal(lost, 0, `${lost} corners of it vanished at ${p.toFixed(3)}`); checks++; } by = j.job; was = up(j.job); }
  assert.ok(changes >= 2 && checks >= 2, `planned anew ${changes} times`); assert.equal(t.R.works[b.id], undefined, "it was never finished");
});
