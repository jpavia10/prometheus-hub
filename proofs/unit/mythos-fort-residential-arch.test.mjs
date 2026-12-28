/* Carbon & Neon residential architecture regression tests (docs/agents/handoffs/carbon-fort-architecture.md).
   Verifies finite geometry, footprint bounds, triangle budgets, monotonic grade complexity, zero bare faces,
   interior registration, and Crafted/site.js staged construction decomposition. */
import test from "node:test";
import assert from "node:assert/strict";

const J = "../../pillars/mythos/fort/js/";
const { Mesh } = await import(J + "build.js");
const { MODELS } = await import(J + "models.js");
const { model } = await import(J + "draw.js");
const { Crafted } = await import(J + "crafted.js");
const { plot } = await import(J + "site.js");
const { insideOf } = await import(J + "inside.js");

const corner = (B, i) => [B.p[i * 3], B.p[i * 3 + 1], B.p[i * 3 + 2]];
const triArea = (B, i) => {
  const [a, b, c] = [0, 1, 2].map((k) => corner(B, B.idx[i + k]));
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return Math.hypot(
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0]
  ) / 2;
};

const bareArea = (B) => {
  let bare = 0;
  for (let i = 0; i < B.idx.length; i += 3) {
    const a = B.idx[i] * 4;
    if (B.m[a] === 0 && B.c[a] * 0.3 + B.c[a + 1] * 0.59 + B.c[a + 2] * 0.11 >= 34) {
      bare += triArea(B, i);
    }
  }
  return bare;
};

const seenAt = (job, p) => {
  let n = 0;
  for (let i = 0; i < job.T.length; i += 4) {
    if (p >= job.T[i] && p < job.T[i + 2]) n++;
  }
  return n;
};

test("roundhouse: grades 1..5 stay within 1x1 envelope, LOD budgets, zero bare area, and grow monotonically", () => {
  const caps = [5000, 1600, 350];
  const tris0 = [];
  for (let l = 1; l <= 5; l++) {
    for (let lod = 0; lod <= 2; lod++) {
      const B = new Mesh(lod);
      MODELS.roundhouse(B, l);
      const tris = B.idx.length / 3;
      assert.ok(B.p.every(Number.isFinite), `roundhouse lv${l} lod${lod}: non-finite positions`);
      assert.ok(B.n.every(Number.isFinite), `roundhouse lv${l} lod${lod}: non-finite normals`);
      assert.ok(B.u.every(Number.isFinite), `roundhouse lv${l} lod${lod}: non-finite UVs`);
      assert.ok(B.idx.every((i) => i < B.p.length / 3), `roundhouse lv${l} lod${lod}: bad index`);
      assert.ok(tris > 0 && tris <= caps[lod], `roundhouse lv${l} lod${lod}: ${tris} > ${caps[lod]}`);
      let maxXZ = 0;
      for (let i = 0; i < B.p.length / 3; i++) {
        const [x, , z] = corner(B, i);
        maxXZ = Math.max(maxXZ, Math.abs(x), Math.abs(z));
      }
      assert.ok(maxXZ <= 0.475, `roundhouse lv${l} lod${lod}: exceeds 0.475 (${maxXZ.toFixed(4)})`);
      assert.ok(B.smokes.length >= 1, `roundhouse lv${l} lod${lod}: missing smoke plume`);
      if (lod === 0) {
        assert.equal(bareArea(B), 0, `roundhouse lv${l}: bare area ${bareArea(B).toFixed(5)}`);
        tris0.push(tris);
      }
    }
  }
  assert.ok(tris0[0] < tris0[2] && tris0[2] < tris0[4], `roundhouse LOD0 tris not monotonic: ${tris0.join(", ")}`);
  assert.ok(tris0[0] < tris0[1] && tris0[1] < tris0[2] && tris0[2] < tris0[3] && tris0[3] < tris0[4], `roundhouse LOD0 strict progression broken: ${tris0.join(", ")}`);
});

test("roundhouse: interior rooms exist across all grades and Crafted/site.js construction completes cleanly", () => {
  for (let l = 1; l <= 5; l++) {
    const I = insideOf(`roundhouse:${l}`, "roundhouse", model, 7);
    assert.ok(I && I.floors === (l >= 5 ? 2 : 1), `roundhouse lv${l} unexpected floors: ${I && I.floors}`);
    for (let f = 0; f < I.floors; f++) {
      const B = new Mesh(2);
      I.draw(B, f);
      assert.ok(B.p.length > 0 && B.p.every(Number.isFinite), `roundhouse lv${l} floor ${f} invalid`);
    }

    const C = new Crafted();
    MODELS.roundhouse(C, l);
    const crafted = C.finish();
    const spec = { plan: "1", face: 0, level: l, x0: 2500, y0: 2500, plain: { key: `roundhouse:${l}`, yaw: 0, k: 1 } };
    const job = plot(spec, null, 80);
    assert.equal(seenAt(job, 1.0), crafted.p.length / 3, `roundhouse lv${l}: construction vertex mismatch`);
    assert.ok(job.cues.length > 5 && job.cues.every((c) => c.spot.every(Number.isFinite)), `roundhouse lv${l}: bad construction cues`);
  }
});

test("cottage, house, townhouse: grades 1..5 progress cleanly, stay within 1x1 envelope, zero bare area, and match MODELS delegation", async () => {
  const { home } = await import(J + "homes.js");
  const { SIZED } = await import(J + "plan.js");
  const caps = [8000, 1500, 400];
  for (const style of ["cottage", "house", "townhouse"]) {
    const plan = SIZED.get(style);
    const tris0 = [];
    for (let l = 1; l <= 5; l++) {
      for (let lod = 0; lod <= 2; lod++) {
        const B = new Mesh(lod);
        home(B, plan, l, 0, false, [0, 0], style);
        const tris = B.idx.length / 3;
        assert.ok(B.p.every(Number.isFinite) && B.n.every(Number.isFinite) && B.u.every(Number.isFinite), `${style} lv${l} lod${lod}: non-finite`);
        assert.ok(tris > 0 && tris <= caps[lod], `${style} lv${l} lod${lod}: ${tris} > ${caps[lod]}`);
        let maxXZ = 0;
        for (let i = 0; i < B.p.length / 3; i++) {
          const [x, , z] = corner(B, i);
          maxXZ = Math.max(maxXZ, Math.abs(x), Math.abs(z));
        }
        assert.ok(maxXZ <= 0.50, `${style} lv${l} lod${lod}: maxXZ ${maxXZ.toFixed(4)} > 0.50`);
        if (lod === 0) {
          assert.equal(bareArea(B), 0, `${style} lv${l}: bare area ${bareArea(B).toFixed(5)}`);
          tris0.push(tris);
          const Bm = new Mesh(0);
          MODELS[style](Bm, l);
          assert.equal(Bm.idx.length, B.idx.length, `${style} lv${l}: MODELS delegation mismatch`);
        }
      }
    }
    assert.ok(tris0[0] < tris0[2] && tris0[2] < tris0[4], `${style} LOD0 tris(1<3<5) broken: ${tris0.join(", ")}`);
  }
});

test("manor: grades 1..5 stay within 3x3 envelope, LOD budgets, zero bare area, grow monotonically, expose interiors, and construct cleanly", async () => {
  const { BIG } = await import(J + "big.js");
  const caps = [13500, 6000, 880];
  const tris0 = [];
  for (let l = 1; l <= 5; l++) {
    for (let lod = 0; lod <= 2; lod++) {
      const B = new Mesh(lod);
      BIG.manor(B, l);
      const tris = B.idx.length / 3;
      assert.ok(B.p.every(Number.isFinite) && B.n.every(Number.isFinite) && B.u.every(Number.isFinite), `manor lv${l} lod${lod}: non-finite`);
      assert.ok(tris > 0 && tris <= caps[lod], `manor lv${l} lod${lod}: ${tris} > ${caps[lod]}`);
      let maxXZ = 0;
      for (let i = 0; i < B.p.length / 3; i++) {
        const [x, , z] = corner(B, i);
        maxXZ = Math.max(maxXZ, Math.abs(x), Math.abs(z));
      }
      assert.ok(maxXZ <= 1.48, `manor lv${l} lod${lod}: maxXZ ${maxXZ.toFixed(4)} > 1.48`);
      assert.ok(B.smokes.length >= 1, `manor lv${l} lod${lod}: missing smoke plume`);
      if (lod === 0) {
        assert.equal(bareArea(B), 0, `manor lv${l}: bare area ${bareArea(B).toFixed(5)}`);
        tris0.push(tris);
        const Bm = new Mesh(0);
        MODELS.manor(Bm, l);
        let lMaxXZ = 0;
        for (let i = 0; i < Bm.p.length / 3; i++) {
          const [x, , z] = corner(Bm, i);
          lMaxXZ = Math.max(lMaxXZ, Math.abs(x), Math.abs(z));
        }
        assert.ok(lMaxXZ <= 0.48, `MODELS.manor lv${l}: maxXZ ${lMaxXZ.toFixed(4)} > 0.48`);
        assert.equal(Bm.idx.length, B.idx.length, `MODELS.manor lv${l} delegation mismatch`);
      }
    }
    const I = insideOf(`big_manor:${l}`, "manor", model, 7);
    assert.ok(I && I.floors >= 2, `manor lv${l} expected >= 2 floors, got ${I && I.floors}`);
  }
  assert.ok(tris0[0] < tris0[1] && tris0[1] < tris0[2] && tris0[2] < tris0[3] && tris0[3] < tris0[4], `manor LOD0 strict progression broken: ${tris0.join(", ")}`);
  const C = new Crafted();
  BIG.manor(C, 3);
  const crafted = C.finish();
  const job = plot({ plan: "111/111/111", face: 0, level: 3, x0: 2500, y0: 2500, plain: { key: "big_manor:3", yaw: 0, k: 1 } }, null, 150);
  assert.equal(seenAt(job, 1.0), crafted.p.length / 3, "manor lv3 construction vertex mismatch");
});
