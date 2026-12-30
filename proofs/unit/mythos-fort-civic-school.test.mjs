/* Carbon & Neon civic architecture regression test: CF-CIVIC-02 (school). */
import test from "node:test";
import assert from "node:assert/strict";

const J = "../../pillars/mythos/fort/js/";
const { Mesh } = await import(J + "build.js");
const { BIG } = await import(J + "big.js");
const { MODELS } = await import(J + "models.js");
const { FOOT } = await import(J + "pieces.js");
const { WORK } = await import(J + "crowd.js");
const { insideOf } = await import(J + "inside.js");
const { Crafted } = await import(J + "crafted.js");
const { plot } = await import(J + "site.js");
const { stepsOf } = await import(J + "grades.js");

const corner = (B, i) => [B.p[i * 3], B.p[i * 3 + 1], B.p[i * 3 + 2]];
const triArea = (B, i) => {
  const [a, b, c] = [0, 1, 2].map((k) => corner(B, B.idx[i + k]));
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
};
const bareArea = (B) => {
  let bare = 0;
  for (let i = 0; i < B.idx.length; i += 3) {
    const a = B.idx[i] * 4;
    if (B.m[a] === 0 && B.c[a] * 0.3 + B.c[a + 1] * 0.59 + B.c[a + 2] * 0.11 >= 34) bare += triArea(B, i);
  }
  return bare;
};
const looseCount = (B) => {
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
  return L.filter((b) => !on.has(b)).length;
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
const seenAt = (job, p) => {
  let n = 0;
  for (let i = 0; i < job.T.length; i += 4) if (p >= job.T[i] && p < job.T[i + 2]) n++;
  return n;
};

test("school: canonical 3x2 grades 1..5 stay within envelope, LOD budgets, zero bare/loose/bad normals, grow monotonically, and match MODELS delegation", () => {
  assert.deepEqual(FOOT.school, [3, 2]);
  assert.deepEqual(stepsOf("school"), [1, 3, 5]);
  const caps = [14000, 6500, 900];
  const tris0 = [];
  for (let l = 1; l <= 5; l++) {
    for (let lod = 0; lod <= 2; lod++) {
      const B = new Mesh(lod);
      B.rooms = [];
      BIG.school(B, l);
      const tris = B.idx.length / 3;
      assert.ok(B.p.every(Number.isFinite) && B.n.every(Number.isFinite) && B.u.every(Number.isFinite));
      assert.ok(B.idx.every((i) => i < B.p.length / 3));
      assert.ok(tris > 0 && tris <= caps[lod], `school lv${l} lod${lod}: ${tris} > ${caps[lod]}`);
      for (let i = 0; i < B.p.length / 3; i++) {
        const [x, , z] = corner(B, i);
        assert.ok(Math.abs(x) <= 1.47 && Math.abs(z) <= 0.97, `school lv${l} lod${lod}: out of bounds (${x.toFixed(3)}, ${z.toFixed(3)})`);
      }
      if (lod === 0) {
        assert.ok(bareArea(B) < 0.01, `school lv${l}: bare area ${bareArea(B).toFixed(4)}`);
        assert.equal(looseCount(B), 0, `school lv${l}: floating components`);
        for (let i = 0; i < B.idx.length; i += 3) {
          if (triArea(B, i) < 1e-6) continue;
          const q = B.idx[i];
          assert.ok(Math.hypot(B.n[q * 4], B.n[q * 4 + 1], B.n[q * 4 + 2]) > 60, `school lv${l}: bad normal`);
          assert.ok(Number.isFinite(B.c[q * 4 + 3]));
        }
        assert.ok(B.lights.length >= 2, `school lv${l}: insufficient night lights`);
        if (l === 5) assert.ok((B.clocks || []).length >= 2, "school lv5: missing clock dials");
        if (l > 2) assert.ok((B.win || 0) > 3, `school lv${l}: too few lit panes`);
        for (const p of WORK.school || []) {
          assert.ok(inTheWay(B, p[0], p[1], 0.05) < 3, `school lv${l}: WORK blocked at (${p[0]}, ${p[1]})`);
        }
        tris0.push(tris);
        const Bm = new Mesh(0);
        MODELS.school(Bm, l);
        assert.equal(Bm.idx.length, B.idx.length, `school lv${l}: MODELS.school mismatch`);
      }
    }
  }
  for (let i = 1; i < tris0.length; i++) {
    assert.ok(tris0[i] > tris0[i - 1], `school LOD0 tris not strictly monotonic: ${tris0.join(", ")}`);
  }
});

test("school: interior rooms register cleanly across grades 1..5 and Crafted/site.js construction completes with rafters before roofs", () => {
  for (let l = 1; l <= 5; l++) {
    const I = insideOf(`big_school:${l}`, "school", (B) => BIG.school(B, l), 7);
    assert.ok(I && I.floors === (l > 2 ? 2 : 1), `school lv${l}: unexpected floors ${I && I.floors}`);
    for (let f = 0; f < I.floors; f++) {
      const B = new Mesh(2);
      I.draw(B, f);
      assert.ok(B.p.length > 900 && B.p.every(Number.isFinite));
      assert.ok(B.idx.length / 3 < 14000);
    }
  }
  const C = new Crafted();
  BIG.school(C, 3);
  const o = C.finish();
  const spec = { plan: Array(2).fill("1".repeat(3)).join("/"), face: 0, level: 3, x0: 2500, y0: 2500, plain: { key: "big_school:3", yaw: 0, k: 1 } };
  const job = plot(spec, null, 150);
  assert.equal(seenAt(job, 1.0), o.p.length / 3);
  const half = seenAt(job, 0.5) / (o.p.length / 3);
  assert.ok(half > 0.12 && half < 0.93, `school lv3: half-time ratio ${half.toFixed(2)}`);
  assert.ok(job.cues.length > 15 && job.cues.every((c) => c.spot.every(Number.isFinite)));
  const less = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return true; };
  const roofs = new Map();
  for (const p of o.parts) if (p.eave !== undefined) {
    const k = p.eave.toFixed(3) + "|" + p.side;
    const g = roofs.get(k) || { rafters: [], roof: [] };
    g[p.stage].push(p.ord);
    roofs.set(k, g);
  }
  for (const g of roofs.values()) for (const a of g.rafters) for (const b of g.roof) {
    assert.ok(less(a, b), "school lv3: roof laid before rafters");
  }
});
