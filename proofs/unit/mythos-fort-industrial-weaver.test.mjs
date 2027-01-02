import test from "node:test";
import assert from "node:assert/strict";
import { Mesh } from "../../pillars/mythos/fort/js/build.js";
import { MODELS } from "../../pillars/mythos/fort/js/models.js";
import { insideOf } from "../../pillars/mythos/fort/js/inside.js";
import { reliefOf, placeOn } from "../../pillars/mythos/fort/js/yardstock.js";
import { BIG } from "../../pillars/mythos/fort/js/big.js";
import { Crafted } from "../../pillars/mythos/fort/js/crafted.js";
import { plot } from "../../pillars/mythos/fort/js/site.js";
import { model } from "../../pillars/mythos/fort/js/draw.js";
import { FOOT } from "../../pillars/mythos/fort/js/pieces.js";
import { LOOMS, HEMP, drawWeaver } from "../../pillars/mythos/fort/js/cloth.js";
import { batchClock } from "../../pillars/mythos/fort/js/shopwork.js";
import { RIGS } from "../../pillars/mythos/fort/js/wardrobe.js";
import { rig } from "../../pillars/mythos/fort/js/traffic.js";

const LV = [1, 2, 3, 4, 5];
const draw = (fn, l, lod = 0) => { const B = new Mesh(lod); fn(B, l); return B; };
const corner = (B, i) => [B.p[i * 3], B.p[i * 3 + 1], B.p[i * 3 + 2]];
const area = (B, i) => {
  const [a, b, c] = [0, 1, 2].map(k => corner(B, B.idx[i + k]));
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
};

test("weaver LOD budgets and monotonic growth across levels 1-5", () => {
  let prev = 0;
  for (const l of LV) {
    const t0 = draw(BIG.weaver, l, 0).idx.length / 3;
    const t1 = draw(BIG.weaver, l, 1).idx.length / 3;
    const t2 = draw(BIG.weaver, l, 2).idx.length / 3;
    console.log(`weaver L${l}: LOD0=${t0} LOD1=${t1} LOD2=${t2}`);
    assert.ok(t0 <= 12500, `L${l} LOD0=${t0} > 12500`);
    assert.ok(t1 <= 5500, `L${l} LOD1=${t1} > 5500`);
    assert.ok(t2 <= 800, `L${l} LOD2=${t2} > 800`);
    assert.ok(t0 > prev, `L${l} LOD0=${t0} not > L${l - 1} (${prev})`);
    prev = t0;
  }
});

test("weaver stays inside 3x2 footprint with zero bare surfaces, finite coordinates, and no static smoke or flame", () => {
  for (const l of LV) {
    for (const lod of [0, 1, 2]) {
      const B = draw(BIG.weaver, l, lod);
      assert.ok(B.p.every(Number.isFinite), `L${l}/${lod} non-finite vertex`);
      for (let i = 0; i < B.p.length / 3; i++) {
        const [x, , z] = corner(B, i);
        assert.ok(Math.abs(x) < 1.54 && Math.abs(z) < 1.04, `L${l}/${lod} out of bounds: ${x.toFixed(2)}, ${z.toFixed(2)}`);
      }
      if (lod === 0) {
        assert.equal(B.smokes.length, 0, `L${l} static smoke`);
        assert.equal(B.flames.length, 0, `L${l} static flame`);
        let bare = 0;
        for (let i = 0; i < B.idx.length; i += 3) {
          const a = B.idx[i] * 4;
          if (B.m[a] === 0 && B.c[a] * .3 + B.c[a + 1] * .59 + B.c[a + 2] * .11 >= 34) bare += area(B, i);
        }
        assert.ok(bare < .01, `L${l} bare area ${bare.toFixed(4)}`);
      }
    }
  }
});

test("weaver has zero disconnected floating pieces at levels 1-5", () => {
  for (const l of LV) {
    const B = draw(BIG.weaver, l, 0);
    const n = B.p.length / 3, box = [], up = Array.from({ length: n }, (_, i) => i);
    const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let i = 0; i < B.idx.length; i += 3) for (const k of [1, 2]) up[root(B.idx[i + k])] = root(B.idx[i]);
    for (let i = 0; i < n; i++) {
      const b = box[root(i)] ||= [9, 9, 9, -9, -9, -9], q = corner(B, i);
      for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], q[k]); b[k + 3] = Math.max(b[k + 3], q[k]); }
    }
    const L = Object.values(box), e = .020;
    const near = (a, b) => [0, 1, 2].every(k => a[k] <= b[k + 3] + e && b[k] <= a[k + 3] + e);
    const on = new Set(L.filter(b => b[1] < .065));
    let go = [...on];
    while (go.length) {
      const next = [];
      for (const b of L) if (!on.has(b) && go.some(a => near(a, b))) { on.add(b); next.push(b); }
      go = next;
    }
    const off = L.filter(b => !on.has(b));
    assert.equal(off.length, 0, `L${l}: ${off.length} loose pieces, first at ${off[0]?.map(v => v.toFixed(2))}`);
  }
});

test("weaver delegates menu preview, exposes furnished rooms, supports staged construction, keeps LOOMS, and opens .63x.63 pickup bay", () => {
  assert.deepEqual(LOOMS(1), [[-.02, .34]]);
  assert.deepEqual(LOOMS(3), [[-.30, .34], [.34, .34]]);
  assert.deepEqual(LOOMS(5), [[-.48, .34], [0, .34], [.48, .34]]);
  const m = draw(MODELS.weaver, 3, 0);
  assert.ok(m.idx.length > 0 && m.p.every(Number.isFinite));
  for (const l of [1, 3, 5]) {
    const I = insideOf(`big_weaver:${l}`, "weaver", model, 7);
    assert.ok(I && I.floors >= (l > 2 ? 2 : 1), `L${l} rooms`);
    for (let f = 0; f < I.floors; f++) {
      const B = new Mesh(2);
      I.draw(B, f);
      assert.ok(B.p.length > 900 && B.p.every(Number.isFinite), `L${l} floor ${f} pos=${B.p.length}`);
    }
    const B0 = draw(BIG.weaver, l, 0);
    const spot = placeOn(reliefOf(B0.p, B0.idx, 3, 2), .63, .63);
    assert.ok(spot, `L${l} has no .63x.63 pickup bay on 3x2 lot`);
  }
  const C = new Crafted();
  MODELS.big_weaver(C, 5);
  const o = C.finish();
  assert.ok(o.parts.length > 20 && o.p.every(Number.isFinite), "staged construction decomposition exists");
  assert.equal(o.parts.reduce((a, t) => a + t.v1 - t.v0, 0), o.p.length / 3);
  const f = FOOT.weaver;
  const desc = {
    plan: Array(f[1]).fill("1".repeat(f[0])).join("/"),
    face: 0, level: 5, x0: 2500, y0: 2500,
    plain: { draw: (B) => MODELS.big_weaver(B, 5) }
  };
  const j = plot(desc, null, 600);
  assert.ok(j && j.cues.length > 15, "construction cues generated");
});

test("weaver animation parts register cleanly and looms/wheel/dye hearth halt when inactive", () => {
  for (const name of Object.keys(HEMP)) {
    assert.ok(RIGS[name], `missing RIGS entry for ${name}`);
    const g = rig(name);
    assert.ok(g.idx.length > 0 && g.p.every(Number.isFinite), `${name} invalid geometry`);
  }
  const sample = (mode, level = 5, progress = .44) => {
    const b = { id: "wv-1", type: "weaver", level };
    const y = { b, run: mode === "idle" ? null : { need: { hemp: 12 }, out: { cloth: 10 }, t: 24 * progress, T: 24 } };
    const R = {
      stopped: { [b.id]: mode === "pause" },
      fires: { shut: () => mode === "fire" },
      instant: mode === "instant",
      trades: { pace: () => (mode === "unstaffed" ? 0 : 1) },
    };
    const parts = [], vapours = [];
    const clock = batchClock(R, y);
    drawWeaver((...a) => parts.push(a), y, clock, true, (...a) => vapours.push(a));
    return { clock, parts, vapours };
  };

  const act = sample("active", 5, .44);
  assert.equal(act.clock.active, true);
  assert.ok(act.parts.find(([n]) => n === "millSpinWeaverWheel")[4] > 0, "wheel rotates when active");
  assert.equal(act.parts.filter(([n]) => n === "weaverShuttle").length, 3, "3 shuttles at L5");
  assert.equal(act.parts.filter(([n]) => n === "weaverBeater").length, 3, "3 beaters at L5");
  assert.equal(act.parts.filter(([n]) => n === "weaverClothWeb").length, 3, "3 cloth webs at L5");
  assert.ok(act.parts.some(([n]) => n === "weaverFire"), "dye hearth fire lit when active");
  assert.ok(act.parts.some(([n]) => n === "weaverPaddle"), "dye paddle stirring when active");
  assert.ok(act.vapours.length > 0, "vat steam and dye chimney smoke rising when active");

  for (const mode of ["pause", "fire", "instant", "unstaffed", "idle"]) {
    const off = sample(mode, 5, .44);
    assert.equal(off.clock.active, false, mode);
    assert.equal(off.parts.find(([n]) => n === "millSpinWeaverWheel")[4], 0, `${mode} wheel rests`);
    assert.equal(off.parts.filter(([n]) => n === "weaverShuttle").length, 0, `${mode} no shuttle motion`);
    assert.equal(off.parts.filter(([n]) => n === "weaverClothWeb").length, 0, `${mode} no growing web`);
    assert.equal(off.parts.filter(([n]) => n === "weaverFire").length, 0, `${mode} no dye fire`);
    assert.equal(off.parts.filter(([n]) => n === "weaverPaddle").length, 0, `${mode} no stirring paddle`);
    assert.equal(off.vapours.length, 0, `${mode} no steam or smoke`);
  }
});
