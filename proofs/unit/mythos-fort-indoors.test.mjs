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
import { indoors, survey, hear, Floor, Cover, strips, rest, along, spot, sideOf, inShader, OUT } from "../../pillars/mythos/fort/js/indoors.js";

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

test("the light under a roof finds its places in the game's shader", () => {
  const { text, found, all } = inShader(LIGHT + OBJ_FRAG); assert.equal(found, all, "a place in glsl.js that indoors.js changes for its own copy has been reworded"); assert.ok(text.includes("litIn(alb,N,P,ao,wrap)")); assert.ok(!LIGHT.includes("litIn"), "the game's own text is untouched");
});

test("small sums", () => {
  assert.deepEqual(rest({ x0: 0, x1: 1, z0: 0, z1: 1 }, []), [[0, 1, 0, 1]]); assert.equal(rest({ x0: 0, x1: 1, z0: 0, z1: 1 }, [{ x0: -1, x1: 2, z0: -1, z1: 2 }]).length, 0);
  const left = rest({ x0: 0, x1: 2, z0: 0, z1: 1 }, [{ x0: 1, x1: 3, z0: 0, z1: 1 }]); assert.deepEqual(left, [[0, 1, 0, 1]]);
  const r = { x0: -1, x1: 2, z0: -1, z1: 1 }; for (let s = 0; s < 4; s++) { const [x, z] = spot(r, s, .3, 0), [u, off] = along(r, s, x, z); assert.ok(Math.abs(u - .3) < 1e-9 && Math.abs(off) < 1e-9, `side ${s}`); assert.equal(sideOf(...OUT[s]), s); }
  assert.equal(indoors("wall:1", "wall", model), null);
});
