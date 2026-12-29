/* Carbon civic architecture regression test: CF-CIVIC-09 (firehouse.js). */
import test from "node:test";
import assert from "node:assert/strict";

const J = "../../pillars/mythos/fort/js/";
const { Mesh } = await import(J + "build.js");
const { BIG } = await import(J + "big.js");
const { MODELS } = await import(J + "models.js");
const { FOOT } = await import(J + "pieces.js");
const { insideOf } = await import(J + "inside.js");
const F = await import(J + "firehouse.js");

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

test("firehouse: preserves exports, delegates MODELS.firehouse, LOD budgets, floors, clean grounding", () => {
  assert.deepEqual(FOOT.firehouse, [3, 3]);
  assert.ok(F.WATCHES && F.watching && F.FIRERIG && F.FIREGEAR && F.cartAt && F.bucket && F.ladder);
  const tris0 = [];
  for (let l = 1; l <= 5; l++) {
    for (let lod = 0; lod <= 2; lod++) {
      const B = new Mesh(lod);
      B.rooms = [];
      BIG.firehouse(B, l);
      const tris = B.idx.length / 3;
      assert.ok(B.p.every(Number.isFinite) && B.n.every(Number.isFinite));
      assert.ok(tris > 0 && tris <= [14000, 6500, 900][lod], `firehouse lv${l} lod${lod}: ${tris}`);
      for (let i = 0; i < B.p.length / 3; i++) {
        const [x, , z] = corner(B, i);
        assert.ok(Math.abs(x) <= 1.52 && Math.abs(z) <= 1.52, `firehouse lv${l}: (${x.toFixed(2)}, ${z.toFixed(2)})`);
      }
      if (lod === 0) {
        assert.ok(bareArea(B) < 0.01, `firehouse lv${l}: bare ${bareArea(B).toFixed(4)}`);
        assert.equal(looseCount(B), 0, `firehouse lv${l}: loose components`);
        tris0.push(tris);
        const Bm = new Mesh(0);
        MODELS.firehouse(Bm, l);
        assert.equal(Bm.idx.length, B.idx.length, `firehouse lv${l}: MODELS.firehouse mismatch`);
      }
    }
    const I = insideOf(`big_firehouse:${l}`, "firehouse", (B) => BIG.firehouse(B, l), 7);
    assert.ok(I && I.floors === (l > 2 ? 2 : 1), `firehouse lv${l} floors=${I && I.floors}`);
  }
  for (let i = 1; i < tris0.length; i++) assert.ok(tris0[i] > tris0[i - 1], `firehouse tris: ${tris0.join(",")}`);
});
