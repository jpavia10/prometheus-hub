/* The rooms at eye level (indoors.js, homework FD-25). They are built from what inside.js and the building's own model draw, so these
   tests go through every building he can build and look at what came out. */
import test from "node:test";
import assert from "node:assert/strict";
import "../../pillars/mythos/fort/js/models.js";
import { model } from "../../pillars/mythos/fort/js/draw.js";
import { TYPES, footFor } from "../../pillars/mythos/fort/js/pieces.js";
import { SIZED } from "../../pillars/mythos/fort/js/plan.js";
import { insideOf, HEAD } from "../../pillars/mythos/fort/js/inside.js";
import { OBJ_FRAG, LIGHT } from "../../pillars/mythos/fort/js/glsl.js";
import { indoors, survey, hear, Floor, Cover, strips, rest, along, spot, sideOf, inShader, OUT, Ground, CELL, turned } from "../../pillars/mythos/fort/js/indoors.js";

const keyOf = (t, l) => (SIZED.has(t) ? `home_${SIZED.get(t)}_0_0.0_${t}:${l}` : (footFor(t, 0) ? "big_" : "") + t + ":" + l);
/* every floor of every building at three levels; what inside.js itself can't draw is that file's own matter (mythos-fort-look-inside) */
const ALL = []; let mute = 0;
for (const t of Object.keys(TYPES)) {
  if (TYPES[t].surface || TYPES[t].link || TYPES[t].flora) continue;
  for (const l of [1, 3, 5]) {
    const key = keyOf(t, l), I = insideOf(key, t, model, 3); if (!I) continue; const S = survey(key, model);
    for (let f = 0; f < I.floors; f++) { let q; try { q = new Floor(I, S, f); } catch { mute++; continue; } if (q.rooms.length) ALL.push({ t, l, f, key, I, S, q }); }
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
    for (const r of q.rooms) if (!r.round) for (let s = 0; s < 4; s++) { const L = s & 1 ? r.z1 - r.z0 : r.x1 - r.x0, H = q.holes(r, s); const whole = strips(L, q.H, H).reduce((n, [a, b, c, d]) => n + (b - a) * (d - c), 0) + H.reduce((n, h) => n + (Math.min(h[1], L / 2) - Math.max(h[0], -L / 2)) * (h[3] - h[2]), 0); assert.ok(Math.abs(whole - L * q.H) < L * q.H * .03, `${key} side ${s}: ${whole.toFixed(3)} of ${(L * q.H).toFixed(3)}`); }
  }
});

test("the windows are the ones he sees from the street", () => {
  let n = 0; for (const { key, S, q } of ALL) for (const w of q.windows) { n++; assert.ok(S.windows.some((o) => Math.hypot(o.x - w.x, o.z - w.z) < .13 && o.nx * w.nx + o.nz * w.nz > .9), `${key}: a window that the house doesn't have`); assert.ok(w.y >= q.y && w.y + w.h <= q.y + q.H, key); }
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

test("the light under a roof finds its places in the game's shader", () => {
  const { text, found, all } = inShader(LIGHT + OBJ_FRAG); assert.equal(found, all, "a place in glsl.js that indoors.js changes for its own copy has been reworded"); assert.ok(text.includes("litIn(alb,N,P,ao,wrap)")); assert.ok(!LIGHT.includes("litIn"), "the game's own text is untouched");
});

test("small sums", () => {
  assert.deepEqual(rest({ x0: 0, x1: 1, z0: 0, z1: 1 }, []), [[0, 1, 0, 1]]); assert.equal(rest({ x0: 0, x1: 1, z0: 0, z1: 1 }, [{ x0: -1, x1: 2, z0: -1, z1: 2 }]).length, 0);
  const left = rest({ x0: 0, x1: 2, z0: 0, z1: 1 }, [{ x0: 1, x1: 3, z0: 0, z1: 1 }]); assert.deepEqual(left, [[0, 1, 0, 1]]);
  const r = { x0: -1, x1: 2, z0: -1, z1: 1 }; for (let s = 0; s < 4; s++) { const [x, z] = spot(r, s, .3, 0), [u, off] = along(r, s, x, z); assert.ok(Math.abs(u - .3) < 1e-9 && Math.abs(off) < 1e-9, `side ${s}`); assert.equal(sideOf(...OUT[s]), s); }
  assert.equal(indoors("wall:1", "wall", model), null);
});
