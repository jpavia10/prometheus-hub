/* The rooms at eye level (indoors.js, homework FD-25). They are built from what inside.js and the building's own model draw, so these
   tests go through every building he can build and look at what came out. */
import test from "node:test";
import assert from "node:assert/strict";
import "../../pillars/mythos/fort/js/models.js";
import { model } from "../../pillars/mythos/fort/js/draw.js";
import { Mesh } from "../../pillars/mythos/fort/js/build.js";
import { TYPES, footFor } from "../../pillars/mythos/fort/js/pieces.js";
import { SIZED } from "../../pillars/mythos/fort/js/plan.js";
import { insideOf, HEAD } from "../../pillars/mythos/fort/js/inside.js";
import { OBJ_FRAG, LIGHT } from "../../pillars/mythos/fort/js/glsl.js";
import { MAN_VERT, MAN_FRAG } from "../../pillars/mythos/fort/js/army-gl.js";
import { indoors, survey, hear, Floor, Cover, strips, rest, along, spot, sideOf, inShader, OUT, Ground, CELL, turned, Shell, pierce, Visit, OPENS, making, raising, pack, unpack, Far, Folk, folkShader, present, placed, figure, CRAFT, CRAFTS, MAN, Stock, packed, heaps } from "../../pillars/mythos/fort/js/indoors.js";

const keyOf = (t, l) => (SIZED.has(t) ? `home_${SIZED.get(t)}_0_0.0_${t}:${l}` : (footFor(t, 0) ? "big_" : "") + t + ":" + l);
/* every floor of every building at three levels; what inside.js itself can't draw is that file's own matter (mythos-fort-look-inside) */
const ALL = []; let mute = 0;
for (const t of Object.keys(TYPES)) {
  if (TYPES[t].surface || TYPES[t].link || TYPES[t].flora) continue;
  for (const l of [1, 3, 5]) {
    const key = keyOf(t, l), I = insideOf(key, t, model, 3); if (!I) continue; const S = survey(key, model);
    I.type = t; for (let f = 0; f < I.floors; f++) { let q; try { q = new Floor(I, S, f); } catch { mute++; continue; } if (q.rooms.length) ALL.push({ t, l, f, key, I, S, q }); }
  }
}

test("nearly every building has rooms to stand in", () => {
  assert.ok(ALL.length > 280, `${ALL.length} floors`); assert.ok(mute <= 6, `${mute} floors can't be drawn`);
  for (const t of ["house", "cottage", "bakery", "inn", "tavern", "keep", "townhall", "chapel", "school", "barracks", "warehouse"]) assert.ok(ALL.some((a) => a.t === t), t);
});

test("every ground floor can be entered from outside, and every room on it from another", () => {
  for (const { key, f, q } of ALL) {
    if (f) continue; assert.ok(q.doors.length, `${key} has a door`);
    /* go from the rooms with a door through every opening: a doorway, a partition, or a wall that isn't there */
    const R = q.rooms, seen = new Set(R.filter((r) => r.doors.some((d) => !d.way))), list = [...seen]; const near = (a, b) => a.x0 < b.x1 + .11 && a.x1 > b.x0 - .11 && a.z0 < b.z1 + .11 && a.z1 > b.z0 - .11;
    while (list.length) { const r = list.pop(); for (const o of R) if (!seen.has(o) && near(r, o) && ([0, 1, 2, 3].some((s) => q.holes(r, s).some((h) => h[4] === "open" || h[4] === "way")) || r.part.some(Boolean))) { seen.add(o); list.push(o); } }
    assert.equal(seen.size, R.length, `${key}: ${R.length - seen.size} rooms nobody can get to`);
  }
});

test("walls stand from the floor to the ceiling, not only as high as a shoulder", () => {
  for (const { key, q } of ALL) {
    const p = q.mesh.p; let top = 0; for (let i = 1; i < p.length; i += 3) { assert.ok(Number.isFinite(p[i]), key); top = Math.max(top, p[i]); }
    assert.ok(top > q.y + q.H - .001, `${key}: the ceiling`); assert.ok(q.H > .26, `${key}: ${q.H}`);
    for (const r of q.rooms) if (!r.round) for (let s = 0; s < 4; s++) { const L = s & 1 ? r.z1 - r.z0 : r.x1 - r.x0, H = q.holes(r, s); const whole = strips(L, r.H, H).reduce((n, [a, b, c, d]) => n + (b - a) * (d - c), 0) + H.reduce((n, h) => n + (Math.min(h[1], L / 2) - Math.max(h[0], -L / 2)) * (h[3] - h[2]), 0); assert.ok(Math.abs(whole - L * r.H) < L * r.H * .03, `${key} side ${s}: ${whole.toFixed(3)} of ${(L * r.H).toFixed(3)}`); }
  }
});

test("the windows are the ones he sees from the street", () => {
  let n = 0; for (const { key, S, q } of ALL) for (const w of q.windows) { n++; assert.ok(S.windows.some((o) => { const dx = o.x - w.x, dz = o.z - w.z, out = dx * w.nx + dz * w.nz; /* right before it, at most an arm's length further out */ return Math.abs(dx * w.nz - dz * w.nx) < .10 && out > -.13 && out < .46 && o.nx * w.nx + o.nz * w.nz > .9; }), `${key}: a window that the house doesn't have`); assert.ok(w.y >= q.y && w.y + w.h <= q.y + q.rooms[w.room].H, key); }
  assert.ok(n > 1200, `${n} windows`);
  /* a home whose walls stand further in than its rooms end has them too */ assert.ok(ALL.find((a) => a.key.endsWith("_house:3") && !a.f).q.windows.length >= 6);
});

test("nothing stands in a doorway", () => {
  for (const { key, q } of ALL) { const C = new Cover(q.mesh, q.y); void C; for (const r of q.rooms) for (const d of r.doors) if (d.way) { /* the middle of the way, a pace to this side */ for (const o of [.06, .10, .14]) { const [x, z] = spot(r, d.s, d.u, r.to[d.s] + o); assert.ok(!q.mesh.idx.length || !blocked(q, x, z), `${key}: something at the doorway on side ${d.s}`); } } }
  function blocked(q, x, z) { const B = q.mesh, p = B.p; for (const [i0, i1] of B.pieces) for (let i = i0; i < i1; i++) { const v = B.idx[i] * 3; if (Math.abs(p[v] - x) < .012 && Math.abs(p[v + 2] - z) < .012 && p[v + 1] > q.y + .05 && p[v + 1] < q.y + .22) return true; } return false; }
});

test("inside.js still draws a floor the way this file listens to it", () => {
  /* if this fails, build() in inside.js has a new way to draw its slabs or its low walls, and indoors.js must learn it */
  const I = insideOf("big_inn:3", "inn", model, 3), q = hear(I, 0); assert.equal(q.rooms.length, 2);
  for (const r of q.rooms) { assert.ok(r.wall && r.wall.c, "a wall and its color"); assert.ok(r.x1 - r.x0 > .3 && r.z1 - r.z0 > .3); }
  assert.ok(q.rooms.some((r) => r.doors.some((d) => !d.way && d.w > .1 && d.w < .4)), "a door in it"); assert.ok(q.mesh.pieces.length > 5, "furniture");
  /* the low walls themselves are gone */ const p = q.mesh.p; for (let i = 0; i < p.length; i += 3) assert.ok(Math.abs(p[i + 1] - (q.y + HEAD)) > 1e-9, "no low wall is left");
});

const GROUND = ALL.filter((a) => !a.f).map((a) => { const f = footFor(a.t, 0); return { ...a, G: new Ground(a.q, a.key, model, f ? [f[2], f[3]] : [1, 1]) }; });
const inRoom = (G, r, q) => { const [x, z] = G.mid(q); return G.indoors(x, z) && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1; };

test("he can walk in from the edge of the ground through a door, into every room, in every building", () => {
  for (const { key, q, G } of GROUND) {
    let edge = 0, floor = 0; for (let i = 0; i < G.n; i++) if (G.seen[i]) { if (G.edge(i)) edge++; if (G.kind[i] === 2) floor++; } assert.ok(edge > 0, `${key}: the way in begins at the street`); assert.ok(floor > 8, `${key}: ${floor} squares of floor`);
    for (const r of q.rooms) { let free = 0, got = 0; for (let i = 0; i < G.n; i++) if (inRoom(G, r, i) && G.fits(i)) { free++; if (G.seen[i]) got++; } assert.ok(got > 0 || free < 4, `${key}: a room of ${free} squares that he can't get into`); }
  }
});

test("a wall and a table stop him, and he never gets stuck: from wherever he is he finds the way back out", () => {
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const { key, G } of GROUND) {
    const start = G.outs.find((o) => G.seen[o.q]); assert.ok(start, key); let [x, z] = G.mid(start.q), a = rnd() * 6.28;
    /* he wanders about like somebody who isn't looking */ for (let i = 0; i < 900; i++) { if (rnd() < .06) a = rnd() * 6.28; const p = G.go(x, z, Math.cos(a) * .05, Math.sin(a) * .05); if (G.at(...p) < 0) continue; [x, z] = p; const q = G.at(x, z); assert.ok(G.seen[q], `${key}: he stands where nobody may`); assert.notEqual(G.kind[q], 1, `${key}: in a wall`); }
    /* and everything he can reach is one piece with the door */ const back = G.flood([G.at(x, z)]); assert.ok(back[start.q], `${key}: no way back from ${x.toFixed(2)}, ${z.toFixed(2)}`);
  }
});

test("the floor under him goes up to the door without a jump", () => {
  for (const { key, q, G } of GROUND) for (const o of G.outs) { let was = null; for (let u = o.end; u > -.10; u -= CELL * .5) { const h = G.height(o.d.x + o.d.nx * u, o.d.z + o.d.nz * u); if (was !== null) assert.ok(Math.abs(h - was) < .10, `${key}: ${was.toFixed(3)} to ${h.toFixed(3)} at ${u.toFixed(2)}`); was = h; } assert.ok(Math.abs(was - q.y) < .002, `${key}: ${was} and the floor is ${q.y}`); }
});

test("no room is without a flame of its own at night, and each hangs or stands inside the room", () => {
  for (const { key, f, q } of ALL) {
    for (const { q: p, k } of q.mesh.lamps) assert.ok(k > 0 && p.every(Number.isFinite) && q.rooms.some((r) => p[0] > r.x0 - .05 && p[0] < r.x1 + .05 && p[2] > r.z0 - .05 && p[2] < r.z1 + .05), `${key} floor ${f}: a flame outside the house`);
    for (const r of q.rooms) if (!r.round) assert.ok(q.mesh.lamps.some(({ q: p }) => p[0] > r.x0 && p[0] < r.x1 && p[2] > r.z0 && p[2] < r.z1), `${key} floor ${f}: a room in the dark`);
  }
});

test("a jug is rounder than it was drawn, no wider, and as high; and a floor stays light enough for a phone", () => {
  const jug = [[.009, .114], [.013, .124], [.010, .142], [.012, .146]], t = turned(jug); assert.ok(t.length > jug.length * 2); assert.deepEqual(t[0], jug[0]); assert.deepEqual(t[t.length - 1], jug[3]);
  for (let i = 1; i < t.length; i++) assert.ok(t[i][1] >= t[i - 1][1] - 1e-6 && t[i][0] > .008 && t[i][0] < .0145, String(t[i])); const lid = turned([[.036, 0], [.044, .035], [.044, .07], [.036, .1], [0, .1]]); assert.equal(Math.max(...lid.map((q) => q[1])), .1);
  for (const { key, f, q } of ALL) { const n = q.mesh.idx.length / 3; assert.ok(n < 60000, `${key} floor ${f}: ${n} triangles`); assert.ok(q.mesh.p.every(Number.isFinite), key); }
});

/* how much of the mesh a line from a to b goes through */
const hits = (M, a, b) => { let n = 0; const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; for (let t = 0; t < M.idx.length; t += 3) { const v = [0, 1, 2].map((k) => M.idx[t + k] * 3).map((i) => [M.p[i], M.p[i + 1], M.p[i + 2]]), e = v[1].map((q, i) => q - v[0][i]), f = v[2].map((q, i) => q - v[0][i]), h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], det = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (Math.abs(det) < 1e-12) continue; const s = a.map((q, i) => q - v[0][i]), u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det; if (u < 0 || u > 1) continue; const q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (w < 0 || u + w > 1) continue; const at = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det; if (at >= 0 && at <= 1) n++; } return n; };

test("a box taken out of a wall leaves the rest of it whole", () => {
  const q = (x, y) => [x, y, 0], V = [q(-1, 0), q(1, 0), q(1, 1), q(-1, 1)], B = { p: V.flat(), n: V.flatMap(() => [0, 0, 127, 0]), u: V.flatMap((v) => [v[0], v[1]]), c: V.flatMap(() => [100, 100, 100, 255]), m: V.flatMap(() => [4, 0, 0, 0]), idx: [0, 1, 2, 0, 2, 3] };
  const O = pierce(B, [[-.2, .3, .25, .75, -.1, .1]]); let area = 0; for (let t = 0; t < O.idx.length; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => O.idx[t + k] * 3).map((i) => [O.p[i], O.p[i + 1]]); area += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; for (const v of [a, b, c]) assert.ok(!(v[0] > -.19 && v[0] < .29 && v[1] > .26 && v[1] < .74)); }
  assert.ok(Math.abs(area - (2 - .25)) < 1e-6, String(area)); for (let i = 0; i < O.p.length / 3; i++) { assert.ok(Math.abs(O.u[i * 2] - O.p[i * 3]) < 1e-6); assert.equal(O.m[i * 4], 4); }
  assert.equal(hits(O, [0, .5, -1], [0, .5, 1]), 0); assert.equal(hits(O, [-.5, .4, -1], [-.5, .4, 1]), 1); assert.equal(pierce(B, [[3, 4, 0, 1, -1, 1]]).idx.length, 6);
});

test("from the street he looks in through every window and door, and from the rooms out", () => {
  for (const { key, q, l } of GROUND) {
    if (l === 1) continue; const H = new Shell(q, key, model), M = H.low; assert.equal(H.leaves.length, q.doors.length, key);
    for (const w of [...q.windows, ...q.doors]) { /* colored glass stays where it is */ if (w.stained) continue; const y = w.y + w.h / 2, a = [w.x - w.nx * .06, y, w.z - w.nz * .06], b = [w.x + w.nx * .036, y, w.z + w.nz * .036]; assert.equal(hits(M, a, b), 0, `${key}: something of the house stands in a hole at ${w.x.toFixed(2)}, ${w.z.toFixed(2)}`); }
    for (const v of H.leaves) { assert.ok(v.mesh.idx.length > 60 && [v.x, v.y, v.z, v.yaw].every(Number.isFinite), key); }
  }
});

/* a scene with nothing in it but what this file asks of one */
class V4 { set(...a) { this.v = a; } } class V3 { constructor(x = .3, y = .3, z = .4) { this.x = x; this.y = y; this.z = z; } set(...a) { [this.x, this.y, this.z] = a; } }
class Mat { constructor(o) { Object.assign(this, o); } } const box = () => ({ L: new Set(), remove(m) { this.L.delete(m); } });
class Pile { constructor(geo, mats) { this.geo = geo; this.list = { push() {} }; this.reset = this.commit = () => {}; this.list.reset = () => {}; this.meshes = mats.map(([p]) => { const m = { parent: p, visible: false }; p.L.add(m); return m; }); } }
const scene = () => ({ main: box(), shade: box(), batches: new Map(), cuts: null, U: { uCutBox: { value: new V4() }, uHaze: { value: new V3() }, uSky: { value: new V3() }, uSunCol: { value: new V3() } }, M: { obj: new Mat({ fragmentShader: LIGHT + OBJ_FRAG, uniforms: {} }), objD: new Mat({ fragmentShader: "", uniforms: {} }) } });

test("he walks up to a door, it opens before him, he goes in and comes out, and it shuts behind him", () => {
  let n = 0; for (const { t, key, l, q, G } of GROUND) {
    if (l !== 3) continue; const f = footFor(t, 0), foot = f ? [f[2], f[3]] : [1, 1], S = scene(), said = [], b = { id: key, type: t, level: 3, x: 2500, y: 2500 }, yaw = n++ % 4 * Math.PI / 2;
    const v = new Visit({ S, Batch: Pile, toGeometry: () => ({ dispose() {} }), model, pieces: () => [[key, 2500, 1, 2500, yaw, 1]], foot: () => foot, heard: (w) => said.push(w) });
    const i = q.doors.findIndex((_, i) => G.seen[G.outs[i].q]), d = q.doors[i], end = G.outs[i].end, c = Math.cos(yaw), s = Math.sin(yaw), out = [d.nx * c + d.nz * s, -d.nx * s + d.nz * c], at = (o) => [2500 + (d.x + d.nx * o) * c + (d.z + d.nz * o) * s, 2500 - (d.x + d.nx * o) * s + (d.z + d.nz * o) * c];
    let [X, Z] = at(end + .02); let steps = 0; for (; steps < 40 && !v.W.on; steps++) v.frame(.05, X, Z, [X, Z], 0, [b]); /* he stands before it for a third of a second */ for (let k = 0; k < 6; k++) v.frame(.05, X, Z, [X, Z], 0, [b]); assert.ok(v.W.on, `${key}: the house opens up when he is near`); assert.equal(v.inside, false, key); assert.equal(S.cuts.length, 1);
    const walk = (dx, dz, far) => { for (let g = 0; g < far; g += .03) { const m = v.step(X, Z, dx, dz); if (m === null) break; const [a, b2] = m || [dx, dz]; X += a * .03; Z += b2 * .03; v.frame(.05, X, Z, [X, Z], 0, [b]); if (far > 5 && v.inside) break; } };
    walk(-out[0], -out[1], 6); assert.ok(v.inside, `${key}: he is in`); assert.ok(v.doors[i].to === 1 && v.doors[i].a > .3, `${key}: the door is open`); assert.ok(Math.abs(v.height(X, Z) - 1 - q.y) < .03, `${key}: he stands on the floor`); walk(-out[0], -out[1], .06); assert.equal(v.W.on.in, true, key);
    /* the camera comes in with him, under the ceiling and not in a wall, and from here the map would put him back before the door */ assert.ok(v.behind(X, Z) <= .5, key); assert.ok(v.roof(X, Z) - 1 > q.y + .2 && v.roof(X, Z) - 1 < q.y + q.H, key); assert.equal(v.clear(...at(-.02 + .3 * 0 - 9)), undefined, key); assert.equal(v.may(X, Z), true, key); { const p = v.out(X, Z); assert.equal(v.may(...p) ?? true, true, key); assert.ok(!G.indoors(...v.W.local(...p)), key); }
    walk(out[0], out[1], end + .5); assert.equal(v.inside, false, `${key}: he is out again`); assert.equal(v.out(X, Z), undefined); assert.equal(v.roof(X, Z), undefined);
    for (let k = 0; k < 40; k++) v.frame(.05, ...at(end + 1.2), at(end + 1.2), 0, [b]); if (v.W.on) assert.equal(v.doors[i].a, 0, `${key}: it shuts`); assert.equal(said[0], "open"); 
    v.frame(.05, 2540, 2500, [2540, 2500], 0, [b]); assert.equal(v.W.on, null); assert.equal(S.cuts, null); assert.equal(S.main.L.size + S.shade.L.size, 0, `${key}: nothing of it is left in the scene`); assert.equal(v.step(2540, 2500, 1, 0), undefined);
  }
  assert.ok(n > 45, String(n));
});

test("the light under a roof finds its places in the game's shader", () => {
  const { text, found, all } = inShader(LIGHT + OBJ_FRAG); assert.equal(found, all, "a place in glsl.js that indoors.js changes for its own copy has been reworded"); assert.ok(text.includes("litIn(alb,N,P,ao,wrap)")); assert.ok(!LIGHT.includes("litIn"), "the game's own text is untouched");
});

/* nearly every yard has a border of low stones: before 30 December each of them was a wall that nobody could see */
test("he comes over the low border of a yard, straight up to the door", () => {
  for (const [t, l] of [["library", 1], ["library", 3], ["library", 5], ["bank", 3], ["goldsmith", 3], ["mine", 3], ["falconry", 3], ["scriptorium", 3], ["gaming", 1], ["brewery", 1], ["warehouse", 1]]) {
    const key = keyOf(t, l), f = footFor(t, 0), Q = indoors(key, t, model, 3), G = new Ground(Q, key, model, f ? [f[2], f[3]] : [1, 1]), { d, end } = G.outs[0]; let last = null;
    for (let o = end; ; o += .02) { const x = d.x + d.nx * o, z = d.z + d.nz * o, m = G.may(x, z); if (m === null) break; assert.equal(m, true, `${key}: he stops ${o.toFixed(2)} before the door`); const h = G.high[G.at(x, z)]; assert.ok(h <= .08, `${key}: he stands ${h} high in the yard`); last = o; }
    assert.ok(last !== null && last > end + .1, key);
  }
});
/* and what is taller than that still stops him */
test("a churchyard wall is a wall, and its gate is a gate", () => {
  const key = keyOf("chapel", 3), f = footFor("chapel", 0), Q = indoors(key, "chapel", model, 3), G = new Ground(Q, key, model, [f[2], f[3]]); let gate = 0, wall = 0; const z = f[3] / 2 - .07; for (let x = -f[2] / 2 + .1; x < f[2] / 2 - .1; x += CELL) if (G.may(x, z)) gate++; else wall++; assert.ok(gate >= 1 && gate < 14, `${gate} squares of gate`); assert.ok(wall > 60, `${wall} of wall`);
});

/* a large house is made on another thread; what comes over is the same house */
test("a house comes back from the other thread as it left", () => {
  for (const [t, l] of [["keep", 3], ["chapel", 3], ["cottage", 1], ["windmill", 3]].filter(([t]) => TYPES[t])) {
    const key = keyOf(t, l), f = footFor(t, 0), foot = f ? [f[2], f[3]] : [1, 1], q = { key, type: t, seed: 3, foot }, run = () => { const g = making(q, model); let r = g.next(); while (!r.done) r = g.next(); return r.value; };
    const a = run(), [d, T] = pack(run()), b = unpack(structuredClone(d, { transfer: T })); assert.ok(T.length >= 20, key); assert.ok(T.every((x) => x.byteLength === 0), `${key}: something was copied that could have been handed over`);
    assert.equal(b.Q.doors.length, a.Q.doors.length); assert.equal(b.Q.mesh.idx.length, a.Q.mesh.idx.length); assert.deepEqual(b.Q.mesh.lamps, a.Q.mesh.lamps); assert.deepEqual([...b.H.low.idx.slice(0, 99)], a.H.low.idx.slice(0, 99)); assert.equal(b.H.leaves.length, a.H.leaves.length);
    for (let x = -foot[0] / 2; x < foot[0] / 2; x += .07) for (let z = -foot[1] / 2; z < foot[1] / 2; z += .07) { assert.equal(b.G.may(x, z), a.G.may(x, z)); assert.equal(b.G.indoors(x, z), a.G.indoors(x, z)); }
  }
});
/* and he never waits for it: it is asked for once, and if the other thread is no good the house is made here */
test("the other thread is asked once, a slow one is not waited for, and a dead one is done without", () => {
  const b = { id: "k", type: "keep", x: 0, y: 0, level: 3, rotation: 0, seed: 1 }, posts = [], w = { postMessage: (m) => posts.push(m), terminate() { this.gone = true; } }, F = new Far(w), V = Object.assign(Object.create(Visit.prototype), { model, asks: new Map(), crew: F, pieces: () => [["big_keep:3", 0, 0, 0, 0, 1]], foot: () => [7, 7] });
  const g = V.wait(b, "k:1"); assert.equal(g.next().done, false); assert.equal(g.next().done, false); assert.equal(posts.filter((p) => p.n > 0).length, 1); const again = V.wait(b, "k:1"); again.next(); assert.equal(posts.filter((p) => p.n > 0).length, 1, "asked twice");
  const m = making({ key: "big_keep:3", type: "keep", seed: 1, foot: [7, 7] }, model); let r = m.next(); while (!r.done) r = m.next(); const [d, T] = pack(r.value); w.onmessage({ data: { n: posts.at(-1).n, d: structuredClone(d, { transfer: T }) } }); const got = g.next(); assert.ok(got.done && got.value.Q.doors.length > 0 && got.value.at.length === 5);
  const h = V.wait({ ...b, id: "l" }, "l:1"); h.next(); w.onerror(); assert.equal(F.ok, false); assert.ok(w.gone); let s = h.next(), n = 0; while (!s.done && n++ < 200) s = h.next(); assert.ok(s.done && s.value.Q.doors.length > 0, "made here after all"); assert.ok(n > 3, "in small steps"); clearTimeout(F.nap);
});

/* in the game the models are made on another thread: a house may stand there for him before it is drawn */
test("a house that isn't drawn yet is asked again, and one without rooms isn't", () => {
  const b = { id: "k", type: "cottage", x: 0, y: 0, level: 1, rotation: 0, seed: 1 }; let n = 0, asked = 0; const V = Object.assign(Object.create(Visit.prototype), { model, kept: new Map(), none: new Set(), asks: new Map(), crew: null, doors: [], id: null, b: null, job: null, W: { on: null, leave() {} }, pieces: () => { asked++; return n > 40 ? [[keyOf("cottage", 1), 0, 0, 0, 0, 1]] : []; }, foot: () => [1, 1], show(e) { this.e = e; } });
  for (; n < 90 && !V.e; n++) V.frame(.05, 0, 1.2, [0, 1.5], 0, [b]); assert.ok(V.e && V.e.Q.doors.length, "it never opened"); assert.equal(V.none.size, 0); assert.ok(asked > 3 && asked < 20, `asked ${asked} times`);
});

/* the stairs: in every building of more than one floor they reach the next one, and from them its rooms are reached (not those of the keep's two side houses, which stand by themselves) */
test("every floor can be reached by stairs that fit", () => {
  let n = 0; const lost = []; for (const t of Object.keys(TYPES)) { if (TYPES[t].surface || TYPES[t].link || TYPES[t].flora) continue; for (const l of [3, 5]) {
    const key = keyOf(t, l), I = insideOf(key, t, model, 3); if (!I || I.floors < 2) continue; const S = survey(key, model), ft = footFor(t, 0), foot = ft ? [ft[2], ft[3]] : [1, 1]; let below = null; if (l === 5 && t !== "magetower" && t !== "granary") { const k3 = insideOf(keyOf(t, 3), t, model, 3); if (k3 && k3.floors === I.floors) continue; }
    for (let f = 0; f < I.floors; f++) {
      const Q = new Floor(I, S, f, false, below), G = new Ground(Q, key, model, foot); let free = 0, got = 0, step = 0, on = 0; for (let e = 0; e < G.n; e++) { if (G.kind[e] === 4 && !G.shut[e]) { step++; if (G.seen[e]) on++; } else if (G.kind[e] === 2 && G.fits(e)) { free++; if (G.seen[e]) got++; } }
      assert.ok(Q.mesh.p.every(Number.isFinite), key); if (step) { assert.ok(on > step * .97, `${key} floor ${f}: he comes only ${on} of ${step} squares up the stairs`); assert.ok(got > free * (t === "granary" ? .3 : t === "keep" ? .6 : .7), `${key} floor ${f}: he reaches ${got} of ${free}`); }
      if (Q.down) { const p = Q.down; assert.ok(Math.abs(p.y + p.rise - Q.y) < 1e-6, `${key} floor ${f}: the stairs end on it`); }
      if (f < I.floors - 1) { if (!Q.up) { lost.push(key); break; } assert.ok(Math.atan(Q.up.rise / Q.up.L) < 1.2, `${key}: a ladder, not a wall`); n++; } below = Q.up;
    } } }
  assert.deepEqual(lost, ["roundhouse:5"], "the lock-up is too small for stairs, and no other"); assert.ok(n > 45, String(n));
});

test("he goes up to the top of the house, step by step, and down and out again", () => {
  for (const [t, l] of [["keep", 3], ["inn", 3], ["windmill", 3], ["lighthouse", 3], ["magetower", 5], ["warehouse", 3], ["library", 3], ["townhouse", 3]]) {
    const key = keyOf(t, l), ft = footFor(t, 0), foot = ft ? [ft[2], ft[3]] : [1, 1], S = scene(), b = { id: key, type: t, level: l, x: 2500, y: 2500 }, v = new Visit({ S, Batch: Pile, toGeometry: () => ({ dispose() {} }), model, pieces: () => [[key, 2500, 1, 2500, Math.PI / 2, 1]], foot: () => foot });
    let X = 2500, Z = 2500 + Math.max(...foot) / 2 + .8, high = 0, most = 0; for (let k = 0; k < 60 && !v.W.on; k++) v.frame(.05, X, Z, [X, Z], 0, [b]); assert.ok(v.W.on, key); const floors = insideOf(key, t, model, 1).floors;
    const go = (u, w) => { const [a, c] = v.W.world(u, w), dx = a - X, dz = c - Z, d = Math.hypot(dx, dz); if (d < .012) return true; const m = v.step(X, Z, dx, dz); if (!m && d < .035) return true; assert.ok(m, `${key}: he is stuck on floor ${v.f} at ${v.W.local(X, Z).map((n) => n.toFixed(3))} on his way to ${[u, w].map((n) => n.toFixed(3))}`); const k = Math.min(.02, d) / Math.max(.3, Math.hypot(...m)); X += m[0] * k; Z += m[1] * k; v.frame(.05, X, Z, [X, Z], 0, [b]); const h = v.height(X, Z); most = Math.max(most, Math.abs(h - high)); high = h; return false; };
    /* the way there over the squares of the floor he is on */ const to = (goal) => { const G = v.G, a = G.at(...v.W.local(X, Z)), back = new Int32Array(G.n).fill(-2), L = [a]; back[a] = -1; let e = -1; for (let i = 0; i < L.length && e < 0; i++) { if (goal(L[i])) { e = L[i]; break; } for (const x of G.next(L[i])) if (x >= 0 && G.seen[x] && back[x] === -2 && G.level(L[i], x)) { back[x] = L[i]; L.push(x); } } assert.ok(e >= 0, `${key}: no way on floor ${v.f}`); const P = []; for (let x = e; x >= 0; x = back[x]) P.push(G.mid(x)); for (const p of P.reverse()) for (let k = 0; k < 12 && !go(...p); k++); };
    { const o = v.e.G.outs.find((o) => v.e.G.seen[o.q]); [X, Z] = v.W.world(...v.e.G.mid(o.q)); high = v.height(X, Z) ?? 1; const { d } = o; to((q) => { const [x, z] = v.G.mid(q); return v.G.kind[q] === 2 && (d.x - x) * d.nx + (d.z - z) * d.nz > .12; }); } assert.ok(v.inside, `${key}: in`); high = v.height(X, Z); most = 0;
    const along = (F, u) => { const c = Math.cos(F.a), s = Math.sin(F.a); return [F.x + u * c, F.z - u * s]; };
    for (let f = 0; f < floors - 1; f++) { assert.equal(v.f, f); const F = v.Q.up; for (let k = 0; k < 90 && !v.e.fl[f + 1]; k++) v.frame(.05, X, Z, [X, Z], 0, [b]); assert.ok(v.e.fl[f + 1], `${key}: floor ${f + 1} is made`); const foot = v.G.at(...along(F, -F.L / 2 - .048)); to((q) => q === foot); for (let k = 0; k < 90 && !go(...along(F, F.L / 2 + .05)); k++); assert.equal(v.f, f + 1, `${key}: he is up`); assert.ok(Math.abs(v.height(X, Z) - 1 - v.Q.y) < .02, `${key}: he stands on floor ${f + 1}`); assert.equal(v.W.on.fl[f + 1].rooms.meshes[0].visible, true); assert.ok(!v.W.on.fl[f - 1] || !v.W.on.fl[f - 1].rooms.meshes[0].visible, `${key}: two floors down is not drawn`); }
    assert.ok(most < .1, `${key}: he went up ${most.toFixed(3)} at one step`); { const p = v.out(X, Z); assert.ok(p && !v.e.G.indoors(...v.W.local(...p)), `${key}: from up there the map puts him before the door`); }
    for (let f = floors - 1; f > 0; f--) { const F = v.Q.down, top = v.G.at(...along(F, F.L / 2 + .048)); to((q) => q === top); for (let k = 0; k < 90 && !go(...along(F, -F.L / 2 - .05)); k++); assert.equal(v.f, f - 1, `${key}: he is down`); }
    to((q) => v.G.kind[q] === 3 && v.G.edge(q)); assert.equal(v.inside, false, `${key}: out`); v.frame(.05, 2540, 2500, [2540, 2500], 0, [b]); assert.equal(S.main.L.size + S.shade.L.size, 0, `${key}: nothing of it is left in the scene`);
  }
});

/* thirty people of a town: every fifth is a child, the first few work in the house or live there */
const townOf = (b, { live = 0, work = 0, hour = 11 } = {}) => { const L = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, s: i & 1, n: i, f: i % 7, h: i < live ? b.id : null, w: i < work ? b.id : i % 3 ? "elsewhere" : null, m: i === 29 ? 7 : 0, age: i % 5 === 4 ? 8 : 20 + i })), V = { L, age: (p) => p.age, home: (id) => L.filter((p) => p.h === id), staff: (id) => L.filter((p) => p.w === id), look: (p) => ({ who: p.age < 14 ? "girl1" : p.s ? "woman1" : "man1", k: p.age < 14 ? .75 : 1, coat: p.id }) }; return { people: V, hour }; };
test("who is in a house goes by the hour, and nobody is in two places", () => {
  const b = { id: "x", type: "cottage" }, ids = (r) => r.L.map((p) => p.id), at = (hour, o, out) => present(townOf({ ...b, ...o }, { live: 5, work: 0, hour, ...o }), { ...b, ...o }, out);
  assert.deepEqual(ids(at(23)), [1, 2, 3, 4, 5], "at night the whole family"); assert.ok(at(23).sleep); assert.ok(!ids(at(10)).includes(2), "by day who works is at work"); assert.ok(!ids(at(23, {}, new Set([3]))).includes(3), "who is seen in the street isn't in here");
  assert.deepEqual(ids(at(11, { type: "bakery", live: 0, work: 2 })), [1, 2]); assert.equal(at(23, { type: "bakery", live: 0, work: 0 }).L.length, 0); for (const h of [1, 7, 12.5, 15, 20]) assert.ok(!at(h, { type: "tavern", live: 0, work: 2 }).L.some((p) => p.m > 0), "no soldier in arms sits in the tavern"); assert.ok(ids(at(12.5, { type: "keep", live: 0, work: 3 })).length > 6, "his household eats in his hall"); assert.equal(present({}, b), null);
});
test("the street's shader for people fits under a roof", () => {
  const { vert, frag, found, all } = folkShader(MAN_VERT, LIGHT + MAN_FRAG); assert.equal(found, all, "a place in army-gl.js or glsl.js that indoors.js changes for its own copy has been reworded"); for (const a of [40, 41, 42, 43, 44, 45, 46]) assert.ok(vert.includes("a==" + a), String(a)); assert.ok(frag.includes("return litIn(")); const body = frag.slice(frag.lastIndexOf("void main(){")); assert.ok(!/uSky|uSunCol/.test(body), "no sky shines on them in here");
});
test("everybody has a place of his own, on the floor or on what he sits on, and nobody shuts the way", () => {
  let sit = 0, lie = 0, stand = 0, straw = 0; for (const [t, l, o] of [["cottage", 3, { live: 6 }], ["house", 4, { live: 7 }], ["manor", 3, { live: 9 }], ["tavern", 3, { work: 3 }], ["inn", 3, { work: 3 }], ["school", 3, { work: 1 }], ["chapel", 3, { work: 1 }], ["library", 3, { work: 2 }], ["cooper", 3, { work: 3 }], ["bakery", 3, { work: 2 }], ["goldsmith", 3, { work: 4 }], ["keep", 3, { work: 5 }]]) for (const hour of [11, 19, 23.5]) {
    const key = keyOf(t, l), ft = footFor(t, 0), foot = ft ? [ft[2], ft[3]] : [1, 1], S = scene(), b = { id: key, type: t, level: l, x: 2500, y: 2500 }; S.sites = { R: townOf(b, { ...o, hour }) }; const v = new Visit({ S, Batch: Pile, toGeometry: () => ({ dispose() {} }), model, pieces: () => [[key, 2500, 1, 2500, 0, 1]], foot: () => foot }), Z = 2500 + Math.max(...foot) / 2 + .8;
    for (let k = 0; k < 60 && !v.W.on; k++) v.frame(.05, 2500, Z, [2500, Z], 0, [b]); assert.ok(v.W.on, key); const { Q, G } = v.e.fl[0], L = v.folk.L, say = `${key} at ${hour}`; assert.ok(L.length <= 30); const from = G.outs.map((e) => e.q), bar = new Set(L.flatMap((e) => [...(e.bar || [])]));
    assert.equal(new Set(L.map((e) => e.p.id)).size, L.length, `${say}: somebody is there twice`); for (const e of L) { assert.ok(Q.rooms.some((r) => e.x > r.x0 && e.x < r.x1 && e.z > r.z0 && e.z < r.z1), `${say}: ${e.what} outside the rooms`); for (const q of L) if (q !== e) assert.ok(Math.hypot(q.x - e.x, q.z - e.z) > .06, `${say}: two in one place`); if (e.sits) { sit++; assert.ok(e.y >= Q.y - .012 && e.y < Q.y + .05); } else if (e.lies) { lie++; if (e.straw) straw++; assert.equal(hour, 23.5); } else { stand++; const q = G.at(e.x, e.z); assert.ok(q >= 0 && G.kind[q] === 2 && !Q.cover.at(e.x, e.z), `${say}: ${e.what} stands in something`); } }
    const free = v.folk.count(G, from, null), left = v.folk.count(G, from, bar); assert.ok(left >= (free - bar.size) * .9, `${say}: of ${free} squares he reaches ${left}`); v.leave(); assert.equal(v.folk.L.length, 0); assert.equal(S.main.L.size + S.shade.L.size, 0, `${say}: something is left in the scene`);
  }
  assert.ok(sit > 60 && lie > 5 && straw > 2 && stand > 15, [sit, lie, straw, stand].join());
});
test("whoever brings the cups round goes from table to table and back, over open floor", () => {
  for (const [t, l, o, hour] of [["tavern", 3, { work: 3 }, 19], ["inn", 3, { work: 3 }, 19], ["keep", 3, { work: 5 }, 19], ["gaming", 3, { work: 3 }, 20], ["house", 4, { live: 25 }, 15], ["cottage", 3, { live: 25 }, 15]]) {
    const key = keyOf(t, l), ft = footFor(t, 0), foot = ft ? [ft[2], ft[3]] : [1, 1], S = scene(), b = { id: key, type: t, level: l, x: 2500, y: 2500 }; S.sites = { R: townOf(b, { ...o, hour }) }; const v = new Visit({ S, Batch: Pile, toGeometry: () => ({ dispose() {} }), model, pieces: () => [[key, 2500, 1, 2500, 0, 1]], foot: () => foot }), Z = 2500 + Math.max(...foot) / 2 + .8;
    for (let k = 0; k < 60 && !v.W.on; k++) v.frame(.05, 2500, Z, [2500, Z], 0, [b]); const { G } = v.e.fl[0], L = v.folk.L, W = L.filter((e) => e.stops); assert.equal(W.length, 1, `${key}: one of them is on his feet`); const [e] = W, seen = new Set(); let far = 0, trips = 0, was = false, x = e.x, z = e.z;
    for (let k = 0; k < 3000; k++) { const on = v.folk.walk(e, .05, 9); assert.ok(Math.hypot(e.x - x, e.z - z) < .02, `${key}: he jumps`); far += Math.hypot(e.x - x, e.z - z); x = e.x; z = e.z; if (on) { const q = G.at(x, z); assert.ok(q >= 0 && G.seen[q], `${key}: he walks through something at ${[x, z].map((n) => n.toFixed(2))}`); assert.ok(!L.some((o) => o !== e && o.bar && o.bar.has(q)), `${key}: through somebody`); } if (was && !on) { trips++; seen.add(x.toFixed(1) + z.toFixed(1)); } was = on; }
    assert.ok(trips > 5 && far > 1 && seen.size > 1, `${key}: ${trips} times, ${far.toFixed(1)} tiles, ${seen.size} places`); assert.equal(v.folk.walk(e, .05, .1), false, "he doesn't walk into Lord Joseph"); v.leave();
  }
});
test("a figure is a townsman the game has already, and one it hasn't is nobody", async () => { const o = await figure("man1"); assert.ok(o.p.length > 900 && o.i.length > 900 && o.n.length === o.c.length); assert.equal(await figure("nobody"), null); });

test("every workshop has the tools of its trade, with room to walk round them and somebody to work at them", async () => {
  for (const [t, L] of Object.entries(CRAFTS)) for (const n of L.flat()) assert.ok(CRAFT[n], `${t}: ${n}`); const tools = new Set(Object.values(CRAFT).flatMap((c) => (c.at || []).map((a) => a[4])).filter(Boolean)); for (const g of tools) assert.ok(await figure(g), `nobody can hold ${g}`);
  const some = new Set(), none = []; let work = 0, all = 0; for (const { t, f, key, q } of ALL) { if (!q.kit) continue; const trade = !f && CRAFTS[t] && CRAFTS[t].length ? CRAFTS[t].flat() : null; if (trade) { all++; if (!q.kit.some((e) => trade.includes(e.name))) none.push(key); assert.ok(q.gone <= 3, key); } else assert.equal(q.gone, 0, `${key}: something had to go for what is only there for comfort`);
    for (const e of q.kit) { const c = CRAFT[e.name], [w, d] = c.size, co = Math.cos(e.a), si = Math.sin(e.a), r = q.rooms.find((r) => e.x > r.x0 && e.x < r.x1 && e.z > r.z0 && e.z < r.z1 && (!r.round || Math.hypot(e.x - (r.x0 + r.x1) / 2, e.z - (r.z0 + r.z1) / 2) < r.round)), say = `${key} floor ${f}: ${e.name}`; some.add(e.name); assert.ok(r, `${say} is in no room`);
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = e.x + u * w / 2 * co + v * d / 2 * si, z = e.z - u * w / 2 * si + v * d / 2 * co; assert.ok(x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1, `${say} sticks into the wall`); } for (const o of q.doors) assert.ok(Math.hypot(o.x - e.x, o.z - e.z) > .17, `${say} is in the door`);
    }
    for (const u of q.uses) if (u[6] !== undefined) { work++; assert.ok(!q.cover.at(u[0], u[1]) || u[3] === 10, `${key}: ${u[6] || "somebody"} at work stands in something`); }
  }
  assert.ok(some.size > 40, `${some.size} of ${Object.keys(CRAFT).length} are to be seen somewhere`); assert.ok(work > 45, String(work)); assert.ok(none.length < all * .15, none.join());
});
test("a house is lived in: made beds, things on the walls that are in nobody's way, and no bare rafters where the roof is flat", () => {
  const homes = ["house", "cottage", "townhouse", "manor"]; let hung = 0, beds = 0; for (const { t, f, l, key, q } of ALL) { if (homes.includes(t)) assert.ok(q.kit && q.kit.length >= 2, `${key} floor ${f}: ${q.kit && q.kit.length}`);
    /* what hangs doesn't count as standing in the way: under it one can walk up to the wall, unless something else stands there */
    const H = q.mesh.hung || [], bare = { p: q.mesh.p, idx: q.mesh.idx.filter((_, i) => !H.some(([a, b]) => i >= a && i < b)) }; if (H.length && l === 3) { const C = new Cover(bare, q.y); for (const e of q.kit) if (CRAFT[e.name].hung) { hung++; if (!C.at(e.x, e.z)) assert.ok(!q.cover.at(e.x, e.z), `${key} floor ${f}: ${e.name} shuts the way`); } }
    for (const u of q.uses) if (u[5] === "sleep") beds++; }
  assert.ok(hung > 100, `${hung} hang`); assert.ok(beds > 150, `${beds} beds`);
  const flat = (t, f) => ALL.find((a) => a.t === t && a.l === 3 && a.f === f).q.rooms.map((r) => !!r.flat); assert.ok(flat("serai", 0).every(Boolean), "the serai has a roof to walk on"); assert.ok(!flat("healer", 1)[0] && !flat("house", 0)[0]);
  /* and where he sees the rafters nothing of the house's own is drawn between him and them */ for (const [t, f] of [["healer", 1], ["embassy", 2], ["house", 0]]) { const L = ALL.filter((a) => a.t === t && a.l === 3 && a.f <= f).map((a) => a.q), sh = new Shell(L[0], keyOf(t, 3), model), M = f ? sh.raise(L) : sh.low, q = L[f], r = q.rooms[0], X = (r.x0 + r.x1) / 2 + .013, Z = (r.z0 + r.z1) / 2 + .007, { p } = M; for (let i = 0; i < M.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => M.idx[i + k] * 3), d = (p[b + 2] - p[c + 2]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 2] - p[c + 2]); if (Math.abs(d) < 1e-9) continue; const u = ((p[b + 2] - p[c + 2]) * (X - p[c]) + (p[c] - p[b]) * (Z - p[c + 2])) / d, v = ((p[c + 2] - p[a + 2]) * (X - p[c]) + (p[a] - p[c]) * (Z - p[c + 2])) / d; if (u < 0 || v < 0 || u + v > 1) continue; const h = u * p[a + 1] + v * p[b + 1] + (1 - u - v) * p[c + 1] - q.y; assert.ok(h < .05 || h > r.H + .055, `${t} floor ${f}: something at ${h.toFixed(3)} under the rafters`); } }
});
test("he can see how to get upstairs: nothing stands in the way from the door to the stairs, to the other doors or into a room, and he has room before the first step", () => {
  const all = (g) => { let r = g.next(); while (!r.done) r = g.next(); return r.value; }, more = []; for (const [t, l] of [["tavern", 3], ["inn", 3], ["magetower", 3], ["warehouse", 5], ["manor", 3], ["gaming", 3], ["townhall", 3], ["watermill", 3], ["forester", 3], ["keep", 1]]) { const ft = footFor(t, 0), foot = ft ? [ft[2], ft[3]] : [1, 1], e = all(making({ key: keyOf(t, l), type: t, seed: 3, foot }, model)); for (let f = 1; f < e.raw.I.floors; f++) { const g = all(raising(e.raw, f, foot)); if (g) more.push({ key: keyOf(t, l), f, q: g.Q }); } } assert.ok(more.length > 9);
  let ways = 0, ups = 0; for (const { key, f, q } of [...ALL.filter((a) => !a.f), ...more]) { if (q.held) for (const [x, z] of q.held) { ways++; assert.ok(!q.cover.at(x, z), `${key} floor ${f}: something stands in the way at ${x.toFixed(2)}, ${z.toFixed(2)}`); }
    if (q.up) { ups++; assert.ok(q.held && q.held.length > 3, `${key} floor ${f}: no way to its stairs`); const F = q.up, c = Math.cos(F.a), s = Math.sin(F.a); for (const u of [.04, .07]) { const o = -F.L / 2 - u; assert.ok(!q.cover.at(F.x + o * c, F.z - o * s), `${key} floor ${f}: something stands before the first step`); } } }
  assert.ok(ups > 30 && ways > 3000, `${ups} stairs, ${ways} squares`);
});
test("rooms, doors and stairs fit whoever walks in them: a man may stretch his arm under the ceiling, and walks through every door upright", () => {
  for (const { key, f, t, q } of ALL) { for (const r of q.rooms) assert.ok(r.H > MAN * (t === "roundhouse" ? 1.15 : 1.28), `${key} floor ${f}: a ceiling at ${r.H.toFixed(3)} for a man of ${MAN}`); for (const r of q.rooms) if (!r.round) for (let s = 0; s < 4; s++) for (const h of q.holes(r, s)) if (h[4] !== "window" && h[2] < .01) assert.ok(h[3] > MAN * 1.04, `${key} floor ${f}: an opening only ${h[3].toFixed(3)} high`); }
});
test("a warehouse shows the town's real stock and no more: the racks as the view from above has them, then the ground floor full, then upstairs; and it changes nothing in the store", async () => {
  const [ST, T, G, P, D] = await Promise.all(["stores", "traffic", "granary", "provisions", "goods"].map((n) => import(`../../pillars/mythos/fort/js/${n}.js`))), tools = { S: ST, T, G, P, D }, inside = Object.freeze({ flour: 640, beer: 90, iron: 64, tools: 230, cloth: 900, leather: 35, candles: 3 }), was = JSON.stringify(inside), sum = (L) => L.reduce((a, b) => a + b, 0);
  const { top, have } = heaps(inside, [3, 2, 3], tools), left = packed(have, tools), racks = ST.warehouseShelves(have, 1).flat(); assert.ok(top.every(Boolean), "a stack before each door"); assert.deepEqual(heaps({ flour: 40, tools: 3 }, [3, 2, 3], tools).top, [null, null, null], "but not of the last sacks"); for (const g in inside) assert.equal(sum(racks.filter((r) => r[0] === g).map((r) => r[1])) + sum(left.flatMap((b) => b[g] || [])) + sum(top.filter((q) => q && q[0] === g).map((q) => q[1] * P.parcelFor(g).units)), inside[g], `${g}: all of it is somewhere, and nothing twice`);
  for (const [bay, b] of left.entries()) for (const g in b) assert.equal(P.parcelFor(g).bay, bay, `${g} lies in the bay that keeps it`);
  for (const l of [1, 3, 5]) { const foot = [footFor("warehouse", 0)[2], footFor("warehouse", 0)[3]], all = (g) => { let r = g.next(); while (!r.done) r = g.next(); return r.value; }, e = all(making({ key: keyOf("warehouse", l), type: "warehouse", seed: 3, foot }, model)), F = [e.Q]; for (let f = 1; f < e.raw.I.floors; f++) F.push(all(raising(e.raw, f, foot)).Q);
    assert.ok(!F[0].uses.some((u) => u[5] === "write"), "no desks"); assert.equal(F[0].uses.filter((u) => u[6] === "quillg").length, 1, "one clerk"); for (const [f, q] of F.entries()) { assert.equal(q.shelves.length, 6, `level ${l} floor ${f}`); assert.ok(q.stages.length > 5, `level ${l} floor ${f}: ${q.stages.length} stages`); for (const p of q.stages) assert.ok(q.cover.at(p.x, p.z), "one walks round a stage, not through it"); }
    const count = (have) => { const st = new Stock({ W: {} }), n = []; st.tools = tools; const plan = st.plan(F[0], have), rest = plan.left; const real = { ...T.RIGS }; let k = 0; try { for (const g in real) T.RIGS[g] = (B) => { k++; }; for (const [f, q] of F.entries()) { k = 0; const m = new Mesh(0); for (const _ of st.floor(m, q, f, plan)); n.push([k, m.idx.length]); } } finally { Object.assign(T.RIGS, real); } return { n, rest: sum(rest.flatMap((b) => Object.values(b).map((L) => L.length))) }; };
    const full = count(inside), none = count({}); assert.equal(none.n.reduce((a, b) => a + b[0], 0), 0, "nothing is invented"); assert.ok(none.n.every((q) => q[1] > 3000), "an empty store has its barrels and crates waiting"); assert.ok(full.n[0][0] > 90, `${full.n[0][0]} packages on the ground floor`); if (l === 1) assert.ok(full.rest >= 0); else assert.ok(full.n[1][0] > 0 || !full.rest, "the rest is upstairs"); }
  assert.equal(JSON.stringify(inside), was);
});
test("a door opens for whoever comes to it and to nobody who walks past, and swinging costs the town nothing", () => {
  const key = keyOf("tavern", 3), ft = footFor("tavern", 0), foot = [ft[2], ft[3]], S = scene(), b = { id: key, type: "tavern", level: 3, x: 2500, y: 2500 }, v = new Visit({ S, Batch: Pile, toGeometry: () => ({ dispose() {} }), model, pieces: () => [[key, 2500, 1, 2500, 0, 1]], foot: () => foot }), step = (x, z) => v.frame(.05, x, z, [x, z], 0, [b]); for (let k = 0; k < 200 && !v.W.on; k++) step(2500, 2500 + foot[1] / 2 + 1.6); assert.ok(v.W.on, "it is made ready"); const d = v.e.Q ? v.e.Q.doors[0] : v.e.fl[0].Q.doors[0], [X, Z] = v.W.world(d.x + d.nx * d.deep, d.z + d.nz * d.deep), out = v.W.world(d.x + d.nx * (d.deep + 1), d.z + d.nz * (d.deep + 1)), n = [out[0] - X, out[1] - Z], side = [n[1], -n[0]], at = (o, u) => [X + n[0] * o + side[0] * u, Z + n[1] * o + side[1] * u];
  for (let i = 0; i <= 60; i++) step(...at(.42, -1.4 + 2.8 * i / 60)); assert.ok(v.doors[0].a < .02, `he walks past and it opens: ${v.doors[0].a}`); for (let i = 0; i < 40; i++) step(...at(1.6, 1.4 - 1.4 * i / 40)); S.dirty = S.shadowDirty = false; let first = 0; for (let i = 0; i <= 60; i++) { const o = 1.6 - 1.45 * i / 60; step(...at(o, 0)); if (!first && v.doors[0].a > .05) first = o; } assert.ok(v.doors[0].a > .95, "it is open when he is there"); assert.ok(first > .3, `it opens in time: ${first}`); assert.ok(!S.dirty && !S.shadowDirty, "nothing of the town is listed or shaded again for a door");
});
test("the button takes him where it says: in at the door, up the stairs, down again and out, on open floor all the way", () => {
  for (const [t, l] of [["tavern", 3], ["warehouse", 3], ["manor", 3], ["inn", 3]]) {
    const key = keyOf(t, l), ft = footFor(t, 0), foot = ft ? [ft[2], ft[3]] : [1, 1], S = scene(), b = { id: key, type: t, level: l, x: 2500, y: 2500 }, v = new Visit({ S, Batch: Pile, toGeometry: () => ({ dispose() {} }), model, pieces: () => [[key, 2500, 1, 2500, 0, 1]], foot: () => foot }); let x = 2500, y = 2500 + foot[1] / 2 + 1.2; const frame = () => v.frame(.05, x, y, [x, y], 0, [b]); for (let k = 0; k < 900 && !(v.W.on && v.e && v.e.fl); k++) frame();
    const d = v.e.fl[0].Q.doors[0], [ox, oz] = v.W.world(d.x + d.nx * (d.deep + .4), d.z + d.nz * (d.deep + .4)), [ix, iz] = v.W.world(d.x, d.z), look = (px, pz) => Math.atan2(px - x, pz - y) + Math.PI; x = ox; y = oz; frame(); assert.equal(v.offer(x, y, look(ix, iz) + Math.PI), null, `${key}: nothing when he looks away`);
    const go = (say, yaw) => { const o = v.offer(x, y, yaw); assert.equal(o && o.say, say, `${key}: ${o && o.say}`); const P = o.points.map((p) => [...p]); for (let k = 0; k < 900 && P.length; k++) { const [px, pz] = P[0], n = Math.hypot(px - x, pz - y); if (n < .05) { P.shift(); continue; } const s = v.step(x, y, (px - x) / n, (pz - y) / n); if (s) { x += s[0] * .02; y += s[1] * .02; } else if (s === undefined) { x += (px - x) / n * .02; y += (pz - y) / n * .02; } frame(); } assert.equal(P.length, 0, `${key}: ${say}: he gets stuck at ${v.W.local(x, y).map((q) => q.toFixed(2))}`); };
    go("Go in", look(ix, iz)); assert.ok(v.inside && v.f === 0, `${key}: he is in`); const here = [x, y]; for (let k = 0; k < 900 && v.e.fl.length < 2; k++) frame(); const up = v.e.fl[0].Q.up, c = Math.cos(up.a), s = Math.sin(up.a), P = (u) => v.W.world(up.x + u * c, up.z - u * s); [x, y] = P(-up.L / 2 - .08); frame(); go("Go up", look(...P(up.L / 2))); assert.equal(v.f, 1, `${key}: he is upstairs`); go("Go down", look(...P(-up.L / 2))); assert.equal(v.f, 0, `${key}: and down again`);
    [x, y] = here; frame(); go("Go out", look(ox, oz)); assert.ok(!v.inside, `${key}: he is out`); v.leave(); }
});
test("every floor of the keep has a purpose of its own: his rooms, council, treasury, armory, music and the watch, with walls between the posts and no fire on a rug", () => {
  const F = ALL.filter((a) => a.t === "keep" && a.l === 5).sort((a, b) => a.f - b.f).map((a) => a.q), need = [null, ["bath", "fireseats"], ["council", "chart"], ["hoard", "coffers"], ["rack", "butt"], ["harp", "spinwheel"], ["brazier", "rack"]]; assert.equal(F.length, need.length);
  let fires = 0; const all = new Set(); F.forEach((q, f) => { if (!f) return; const names = q.kit.map((e) => e.name); for (const n of need[f]) assert.ok(names.includes(n), `floor ${f}: ${n} is missing (${names.join(" ")})`); all.add([...new Set(names)].sort().join()); assert.ok(q.rooms.some((r) => r.posts), `floor ${f} carries itself`); assert.ok(!q.uses.some((u) => u[5] === "sleep"), `floor ${f}: nobody lies in his bed`);
    for (const e of q.kit) if (e.name === "brazier") { fires++; for (const [a, b, c, d] of q.mesh.rugs || []) assert.ok(e.x < a - .1 || e.x > b + .1 || e.z < c - .1 || e.z > d + .1, `floor ${f}: the fire stands on a rug`); } });
  assert.ok(fires > 2, `${fires} fires`); assert.equal(all.size, F.length - 1, "no two floors alike");
});
test("the animals of the house lie where nobody walks, and nobody is shut in by them", async () => {
  const seen = {}; for (const [t, l, o, tail] of [["kennels", 3, { work: 1 }, ""], ["keep", 3, { work: 5 }, ""], ["tavern", 3, { work: 3 }, ""], ["inn", 3, { work: 3 }, ""], ["windmill", 3, { work: 2 }, "b"], ["library", 3, { work: 2 }, "c"], ...["a", "b", "c", "d", "e", "f", "g", "h"].flatMap((q) => [["cottage", 3, { live: 4 }, q], ["manor", 3, { live: 5 }, q]])]) {
    const key = keyOf(t, l), ft = footFor(t, 0), foot = ft ? [ft[2], ft[3]] : [1, 1], S = scene(), b = { id: key + tail, type: t, level: l, x: 2500, y: 2500 }; S.sites = { R: townOf(b, { ...o, hour: 11 }) }; const v = new Visit({ S, Batch: Pile, toGeometry: () => ({ dispose() {} }), model, pieces: () => [[key, 2500, 1, 2500, 0, 1]], foot: () => foot }), Z = 2500 + Math.max(...foot) / 2 + .8;
    for (let k = 0; k < 60 && !v.W.on; k++) v.frame(.05, 2500, Z, [2500, Z], 0, [b]); const { Q, G } = v.e.fl[0], A = v.folk.tame, L = v.folk.L, say = key + tail; assert.ok(A, say); for (const e of A) { (seen[t] ||= new Set()).add(e.kind); assert.ok(Q.rooms.some((r) => e.x > r.x0 && e.x < r.x1 && e.z > r.z0 && e.z < r.z1), say); for (const q of L) assert.ok(!e.bar || q.lies || Math.hypot(q.x - e.x, q.z - e.z) > .10, `${say}: ${q.what} stands on the ${e.kind}`); if (e.bar) for (const q of e.bar) assert.ok(v.folk.bars(0, q)); }
    const from = G.outs.map((e) => e.q), bar = new Set([...A, ...L].flatMap((e) => [...(e.bar || [])])), free = v.folk.count(G, from, null), left = v.folk.count(G, from, bar); assert.ok(left >= (free - bar.size) * .88, `${say}: of ${free} squares he reaches ${left}`); v.leave(); assert.equal(v.folk.tame, null);
  }
  assert.equal(seen.kennels.size, 3); assert.ok(seen.keep && seen.keep.has("gazehound")); assert.ok(seen.tavern || seen.inn); assert.ok((seen.cottage?.size || 0) + (seen.manor?.size || 0) > 1, "a cat in one house, a dog in another"); for (const k of ["cat", "brachet", "talbot", "gazehound"]) assert.ok((await figure(k)).p.length > 600, k);
});
test("a flame of the street's doesn't hang in the air of a room, and burns again when he is gone", () => {
  let there = 0; for (const [t, l] of [["goldsmith", 3], ["forge", 3], ["keep", 3]]) {
    const key = keyOf(t, l), ft = footFor(t, 0), foot = ft ? [ft[2], ft[3]] : [1, 1], S = scene(), b = { id: key, type: t, level: l, x: 2500, y: 2500 }, Z = 2500 + Math.max(...foot) / 2 + .8; class Flame { constructor() { this.list = { A: new Float32Array(64), B: new Float32Array(64), n: 0 }; this.drawn = 0; } commit() { this.drawn = this.list.n; } }
    const F = new Flame(); S.B = { flame: F }; const v = new Visit({ S, Batch: Pile, toGeometry: () => ({ dispose() {} }), model, pieces: () => [[key, 2500, 1, 2500, .4, 1]], foot: () => foot }); for (let k = 0; k < 60 && !v.W.on; k++) v.frame(.05, 2500, Z, [2500, Z], 0, [b]); assert.ok(v.W.on, key);
    const { Q } = v.e.fl[0], r = Q.rooms[0], [X, Y] = v.W.world((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2), P = [[2600, 1.2, 2500, 7], [X, 1 + Q.y + .15, Y, 8], [X, 1 + Q.y + 3, Y, 9], [2500, 1.2, 2520, 10]], fill = () => { P.forEach((q, i) => { F.list.A.set(q, i * 4); F.list.B.set([i, 0, 0, 0], i * 4); }); F.list.n = P.length; };
    fill(); F.commit(); assert.equal(F.drawn, 3, `${key}: only the one in the room is left out`); assert.deepEqual([0, 1, 2].map((i) => F.list.A[i * 4 + 3]), [7, 9, 10]); assert.deepEqual([0, 1, 2].map((i) => F.list.B[i * 4]), [0, 2, 3]); F.commit(); assert.equal(F.drawn, 3); there++; v.leave(); fill(); F.commit(); assert.equal(F.drawn, 4, `${key}: all of them again`);
  }
  assert.equal(there, 3);
});
test("small sums", () => {
  assert.deepEqual(rest({ x0: 0, x1: 1, z0: 0, z1: 1 }, []), [[0, 1, 0, 1]]); assert.equal(rest({ x0: 0, x1: 1, z0: 0, z1: 1 }, [{ x0: -1, x1: 2, z0: -1, z1: 2 }]).length, 0);
  const left = rest({ x0: 0, x1: 2, z0: 0, z1: 1 }, [{ x0: 1, x1: 3, z0: 0, z1: 1 }]); assert.deepEqual(left, [[0, 1, 0, 1]]);
  const r = { x0: -1, x1: 2, z0: -1, z1: 1 }; for (let s = 0; s < 4; s++) { const [x, z] = spot(r, s, .3, 0), [u, off] = along(r, s, x, z); assert.ok(Math.abs(u - .3) < 1e-9 && Math.abs(off) < 1e-9, `side ${s}`); assert.equal(sideOf(...OUT[s]), s); }
  assert.equal(indoors("wall:1", "wall", model), null);
});
