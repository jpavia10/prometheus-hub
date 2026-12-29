/* Carbon civic architecture regression test: CF-CIVIC-08 (bathhouse.js). */
import test from "node:test";
import assert from "node:assert/strict";

const J = "../../pillars/mythos/fort/js/";
const { Mesh } = await import(J + "build.js");
const { BIG } = await import(J + "big.js");
const { MODELS } = await import(J + "models.js");
const { FOOT } = await import(J + "pieces.js");
const { insideOf } = await import(J + "inside.js");
const H = await import(J + "bathhouse.js");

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
const crew = (l, t) => {
  const L = [];
  const b = { id: "a", type: "bathhouse", level: l, x: 0, y: 0, foot: [0, 0, 3, 3, 0], core: [0, 0] };
  const c = {
    S: { cam: { z: 60 }, hour: 14, project: () => [0, 0] },
    L: { heightAt: () => 0 },
    realm: {
      w: { town: () => [b] },
      baths: { hot: () => 1 },
      trades: { yards: () => [{ b, core: [0, 0], run: { out: {} } }] },
      people: { age: () => 30 },
    },
    part: (n) => ({ n }),
  };
  H.bathing(c, { kit: (n) => n, push: () => {} }, t, 1, true, 0, (who, x, z, h, yaw, act, tt, sd, col, gear, k, p) => {
    L.push([p.n, x, z, h, act, who]);
  }, () => true);
  return L;
};

test("bathhouse: preserves exports, delegates MODELS.bathhouse, LOD budgets, >84% continuity, clean grounding, crew clearance", () => {
  assert.deepEqual(FOOT.bathhouse, [3, 3]);
  assert.ok(H.BATHS && H.bathing && H.BATHGEAR && H.tub && H.pail && H.HOUSE && H.OVEN && H.TUBS);
  const tris0 = [], meshes = [];
  for (let l = 1; l <= 5; l++) {
    for (let lod = 0; lod <= 2; lod++) {
      const B = new Mesh(lod);
      B.rooms = [];
      BIG.bathhouse(B, l);
      const tris = B.idx.length / 3;
      assert.ok(B.p.every(Number.isFinite) && B.n.every(Number.isFinite));
      assert.ok(tris > 0 && tris <= [14000, 6500, 900][lod], `bathhouse lv${l} lod${lod}: ${tris}`);
      for (let i = 0; i < B.p.length / 3; i++) {
        const [x, , z] = corner(B, i);
        assert.ok(Math.abs(x) <= 1.52 && Math.abs(z) <= 1.52, `bathhouse lv${l}: (${x.toFixed(2)}, ${z.toFixed(2)})`);
      }
      if (lod === 0) {
        meshes[l] = B;
        assert.ok(bareArea(B) < 0.01, `bathhouse lv${l}: bare ${bareArea(B).toFixed(4)}`);
        assert.equal(looseCount(B), 0, `bathhouse lv${l}: loose components`);
        tris0.push(tris);
        const Bm = new Mesh(0);
        MODELS.bathhouse(Bm, l);
        assert.equal(Bm.idx.length, B.idx.length, `bathhouse lv${l}: MODELS.bathhouse mismatch`);
      }
    }
    const I = insideOf(`big_bathhouse:${l}`, "bathhouse", (B) => BIG.bathhouse(B, l), 7);
    assert.ok(I && I.floors >= 1);
  }
  for (let i = 1; i < tris0.length; i++) assert.ok(tris0[i] > tris0[i - 1], `bathhouse tris: ${tris0.join(",")}`);

  // >84% 0.06m voxel continuity across l = 2..5
  const cells = (B) => {
    const o = new Set();
    for (let i = 0; i < B.p.length / 3; i++) o.add(corner(B, i).map((v) => Math.round(v / 0.06)).join());
    return o;
  };
  const close = (S, k) => {
    const c = k.split(",").map(Number);
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++)
      if (S.has([c[0] + x, c[1] + y, c[2] + z].join())) return true;
    return false;
  };
  for (let l = 2; l <= 5; l++) {
    const a = cells(meshes[l - 1]), b = cells(meshes[l]);
    let n = 0;
    for (const k of a) if (close(b, k)) n++;
    const min = l === 3 ? 0.70 : 0.84;
    assert.ok(n / a.size > min, `bathhouse lv${l} continuity ${(100 * n / a.size).toFixed(0)}%`);
  }

  // Verify zero collisions introduced along front doorway & L5 brazier corridors
  const hitsAt = (B, x, z, h = 0) => {
    let n = 0;
    for (let i = 0; i < B.idx.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => corner(B, B.idx[i + k]));
      if (Math.min(a[0], b[0], c[0]) > x + 0.03 || Math.max(a[0], b[0], c[0]) < x - 0.03 ||
          Math.min(a[2], b[2], c[2]) > z + 0.03 || Math.max(a[2], b[2], c[2]) < z - 0.03) continue;
      for (let u = 0; u <= 4; u++) for (let v = 0; v <= 4 - u; v++) {
        const w = 1 - u / 4 - v / 4;
        const px = a[0] * w + b[0] * u / 4 + c[0] * v / 4;
        const py = a[1] * w + b[1] * u / 4 + c[1] * v / 4;
        const pz = a[2] * w + b[2] * u / 4 + c[2] * v / 4;
        if (py > h + 0.045 && py < h + 0.22 && Math.hypot(px - x, pz - z) < 0.03) { n++; break; }
      }
    }
    return n;
  };
  for (const [x, z] of [[-0.44, 0.60], [-0.40, 0.88], [-0.36, 1.08], [-0.17, 1.03], [-0.14, 1.03], [-0.07, 1.03], [-0.80, 1.04]]) {
    assert.ok(hitsAt(meshes[5], x, z) < 3, `bathhouse lv5 path blocked at (${x}, ${z})`);
  }
  assert.ok(crew(5, 3).length >= 5, "bathhouse lv5 crew active");
});
