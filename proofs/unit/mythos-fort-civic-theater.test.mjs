/* CF-CIVIC-10: Theater (5x5, canonical steps 1, 3, 5) — dedicated module, monotonic LOD 0, budgets,
   footprint, bare surface, loose-part connectivity, WORK.theater actor clearance, interior cutaway,
   night lighting, and Crafted/site.js staged construction. */
import test from "node:test";
import assert from "node:assert/strict";
import { Mesh } from "../../pillars/mythos/fort/js/build.js";
import { BIG } from "../../pillars/mythos/fort/js/big.js";
import { MODELS } from "../../pillars/mythos/fort/js/models.js";
import { FOOT } from "../../pillars/mythos/fort/js/pieces.js";
import { WORK } from "../../pillars/mythos/fort/js/crowd.js";
import { insideOf } from "../../pillars/mythos/fort/js/inside.js";
import { Crafted } from "../../pillars/mythos/fort/js/crafted.js";
import { plot } from "../../pillars/mythos/fort/js/site.js";

const LV = [1, 2, 3, 4, 5];
const corner = (B, i) => [B.p[i * 3], B.p[i * 3 + 1], B.p[i * 3 + 2]];
const area = (B, i) => {
  const [a, b, c] = [0, 1, 2].map((k) => corner(B, B.idx[i + k]));
  const u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]);
  return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
};
const loose = (B) => {
  const n = B.p.length / 3, box = [], up = Array.from({ length: n }, (_, i) => i);
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < B.idx.length; i += 3) for (const k of [1, 2]) up[root(B.idx[i + k])] = root(B.idx[i]);
  for (let i = 0; i < n; i++) {
    const b = box[root(i)] ||= [9, 9, 9, -9, -9, -9], q = corner(B, i);
    for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], q[k]); b[k + 3] = Math.max(b[k + 3], q[k]); }
  }
  const L = Object.values(box), e = 0.012;
  const near = (a, b) => [0, 1, 2].every((k) => a[k] <= b[k + 3] + e && b[k] <= a[k + 3] + e);
  const on = new Set(L.filter((b) => b[1] < 0.06));
  let go = [...on];
  while (go.length) {
    const next = [];
    for (const b of L) if (!on.has(b) && go.some((a) => near(a, b))) { on.add(b); next.push(b); }
    go = next;
  }
  return L.filter((b) => !on.has(b));
};
const inTheWay = (B, x, z, r, lo = 0.06, hi = 0.23) => {
  let n = 0;
  for (let k = 0; k < B.idx.length; k += 3) {
    const v = [0, 1, 2].map((a) => corner(B, B.idx[k + a]));
    if (Math.min(v[0][0], v[1][0], v[2][0]) > x + r || Math.max(v[0][0], v[1][0], v[2][0]) < x - r ||
        Math.min(v[0][2], v[1][2], v[2][2]) > z + r || Math.max(v[0][2], v[1][2], v[2][2]) < z - r) continue;
    let hit = 0;
    for (let a = 0; a <= 8 && !hit; a++) for (let b = 0; b <= 8 - a && !hit; b++) {
      const u = a / 8, w = b / 8, s = 1 - u - w;
      const P = [0, 1, 2].map((i) => v[0][i] * s + v[1][i] * u + v[2][i] * w);
      if (P[1] > lo && P[1] < hi && Math.hypot(P[0] - x, P[2] - z) < r) hit = 1;
    }
    n += hit;
  }
  return n;
};

test("theater: MODELS.theater delegates to scaled BIG.theater within 1-tile preview", () => {
  for (const l of [1, 3, 5]) {
    const m = new Mesh(0), b = new Mesh(0);
    MODELS.theater(m, l); BIG.theater(b, l);
    assert.equal(m.idx.length, b.idx.length, `L${l} idx mismatch`);
    for (let i = 0; i < m.p.length; i += 3) {
      assert.ok(Math.abs(m.p[i]) <= 0.49 && Math.abs(m.p[i + 2]) <= 0.49, `L${l} preview bounds`);
    }
  }
});

test("theater: monotonic LOD 0, LOD budgets, footprint, bare surfaces, normals, and grounding", () => {
  const [fw, fd] = FOOT.theater;
  let prev = 0;
  for (const l of LV) {
    const counts = [0, 1, 2].map((lod) => {
      const B = new Mesh(lod); B.rooms = [];
      BIG.theater(B, l);
      assert.ok(B.p.every(Number.isFinite), `L${l}/${lod} finite`);
      const n = B.p.length / 3;
      for (let i = 0; i < n; i++) {
        const [x, , z] = corner(B, i);
        assert.ok(Math.abs(x) <= fw / 2 + 0.02 && Math.abs(z) <= fd / 2 + 0.02, `L${l}/${lod} bounds ${x},${z}`);
      }
      return B.idx.length / 3;
    });
    assert.ok(counts[0] > prev, `L${l} monotonic: ${counts[0]} <= ${prev}`);
    prev = counts[0];
    assert.ok(counts[0] <= 14000 && counts[1] <= 6500 && counts[2] <= 900, `L${l} budget ${counts}`);

    const B0 = new Mesh(0); B0.rooms = []; BIG.theater(B0, l);
    let bare = 0;
    for (let i = 0; i < B0.idx.length; i += 3) {
      const a = B0.idx[i] * 4;
      if (area(B0, i) >= 1e-6) {
        assert.ok(Math.hypot(B0.n[a], B0.n[a + 1], B0.n[a + 2]) > 60, `L${l} normal`);
        assert.ok(Number.isFinite(B0.c[a + 3]), `L${l} ao`);
      }
      if (B0.m[a] === 0 && B0.c[a] * 0.3 + B0.c[a + 1] * 0.59 + B0.c[a + 2] * 0.11 >= 34) bare += area(B0, i);
    }
    assert.ok(bare < 0.01, `L${l} bare ${bare.toFixed(4)}`);
    const L = loose(B0);
    assert.equal(L.length, 0, `L${l} loose: ${L.length} at ${JSON.stringify(L[0])}`);
    assert.ok(B0.lights.length + (B0.flames || []).length >= 2, `L${l} night lights`);
  }
});

test("theater: actors clear, cutaway interior works, and Crafted/site.js stages cleanly", () => {
  for (const l of LV) {
    const B = new Mesh(0); B.rooms = []; BIG.theater(B, l);
    for (const p of WORK.theater) {
      const n = inTheWay(B, p[0], p[1], 0.032);
      assert.ok(n < 3, `L${l} actor blocked at ${p[0]},${p[1]} (${n})`);
    }
    const I = insideOf(`big_theater:${l}`, "theater", (M) => BIG.theater(M, l), 7);
    assert.ok(I && I.floors >= (l >= 3 ? 2 : 1), `L${l} interior`);
  }
  const spec = { plan: Array(5).fill("11111").join("/"), face: 0, level: 3, x0: 2500, y0: 2500, plain: { draw: (B) => MODELS.big_theater(B, 3) } };
  const j = plot(spec, null, 150), C = new Crafted();
  MODELS.big_theater(C, 3);
  const o = C.finish();
  let seen = 0;
  for (let i = 0; i < j.T.length; i += 4) if (1.0 >= j.T[i + 1] && 1.0 < j.T[i + 2]) seen++;
  assert.equal(seen, o.p.length / 3);
});
