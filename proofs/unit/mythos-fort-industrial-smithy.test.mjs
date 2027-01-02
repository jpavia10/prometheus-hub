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
import { FOOT, footFor } from "../../pillars/mythos/fort/js/pieces.js";
import { heatOf, SMITH_BELLOWS } from "../../pillars/mythos/fort/js/ironwork.js";
import { drawSmith, SMITH_PARTS, smithStock, smithLeft } from "../../pillars/mythos/fort/js/blacksmith.js";
import { RIGS } from "../../pillars/mythos/fort/js/wardrobe.js";
import { rig } from "../../pillars/mythos/fort/js/traffic.js";
import { coreKey } from "../../pillars/mythos/fort/js/estate.js";

const LV = [1, 2, 3, 4, 5];
const draw = (fn, l, lod = 0) => { const B = new Mesh(lod); fn(B, l); return B; };
const corner = (B, i) => [B.p[i * 3], B.p[i * 3 + 1], B.p[i * 3 + 2]];
const area = (B, i) => {
  const [a, b, c] = [0, 1, 2].map(k => corner(B, B.idx[i + k]));
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
};

test("smithy LOD budgets and monotonic growth across levels 1-5", () => {
  let prev = 0;
  for (const l of LV) {
    const t0 = draw(BIG.smithy, l, 0).idx.length / 3;
    const t1 = draw(BIG.smithy, l, 1).idx.length / 3;
    const t2 = draw(BIG.smithy, l, 2).idx.length / 3;
    console.log(`smithy L${l}: LOD0=${t0} LOD1=${t1} LOD2=${t2}`);
    assert.ok(t0 <= 12500, `L${l} LOD0=${t0} > 12500`);
    assert.ok(t1 <= 5500, `L${l} LOD1=${t1} > 5500`);
    assert.ok(t2 <= 800, `L${l} LOD2=${t2} > 800`);
    assert.ok(t0 > prev, `L${l} LOD0=${t0} not > L${l - 1} (${prev})`);
    prev = t0;
  }
});

test("smithy stays inside 3x3 footprint with zero bare surfaces and finite coordinates", () => {
  for (const l of LV) {
    for (const lod of [0, 1, 2]) {
      const B = draw(BIG.smithy, l, lod);
      assert.ok(B.p.every(Number.isFinite), `L${l}/${lod} non-finite vertex`);
      for (let i = 0; i < B.p.length / 3; i++) {
        const [x, , z] = corner(B, i);
        assert.ok(Math.abs(x) < 1.56 && Math.abs(z) < 1.56, `L${l}/${lod} out of bounds: ${x.toFixed(2)}, ${z.toFixed(2)}`);
      }
      if (lod === 0) {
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

test("smithy has zero disconnected floating pieces at levels 1-5", () => {
  for (const l of LV) {
    const B = draw(BIG.smithy, l, 0);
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

test("smithy delegates menu preview, exposes furnished interior rooms, supports staged construction, and keeps open pickup bay", () => {
  const m = draw(MODELS.smithy, 3, 0);
  assert.ok(m.idx.length > 0 && m.p.every(Number.isFinite));
  for (const l of [1, 3, 5]) {
    const I = insideOf(`big_smithy:${l}`, "smithy", model, 7);
    assert.ok(I && I.floors >= (l > 2 ? 2 : 1), `L${l} rooms`);
    for (let f = 0; f < I.floors; f++) {
      const B = new Mesh(2);
      I.draw(B, f);
      assert.ok(B.p.length > 900 && B.p.every(Number.isFinite), `L${l} floor ${f} pos=${B.p.length}`);
    }
    const B0 = draw(BIG.smithy, l, 0);
    const spot = placeOn(reliefOf(B0.p, B0.idx, 3, 3), .62, .62);
    assert.ok(spot, `L${l} has no .62x.62 pickup bay on 3x3 lot`);
  }
  const C = new Crafted();
  MODELS.big_smithy(C, 3);
  const o = C.finish();
  assert.ok(o.parts.length > 20 && o.p.every(Number.isFinite), "staged construction decomposition exists");
  assert.equal(o.parts.reduce((a, t) => a + t.v1 - t.v0, 0), o.p.length / 3);
  const f = FOOT.smithy;
  const desc = {
    plan: Array(f[1]).fill("1".repeat(f[0])).join("/"),
    face: 0, level: 3, x0: 2500, y0: 2500,
    plain: { draw: (B) => MODELS.big_smithy(B, 3) }
  };
  const j = plot(desc, null, 600);
  assert.ok(j && j.cues.length > 15, "construction cues generated");
});

test("smithy animation parts register cleanly and static mesh carries no perpetual smoke or flame", () => {
  for (const name of Object.keys(SMITH_PARTS)) {
    assert.ok(RIGS[name], `missing RIGS entry for ${name}`);
    const g = rig(name);
    assert.ok(g.idx.length > 0 && g.p.every(Number.isFinite), `${name} invalid geometry`);
  }
  for (const l of LV) {
    const B = draw(BIG.smithy, l, 0);
    assert.equal(B.smokes.length, 0, `L${l} should not emit static smoke`);
    assert.equal(B.flames.length, 0, `L${l} should not emit static flame`);
  }
  assert.ok(Math.abs(SMITH_BELLOWS.x) < 1.5 && Math.abs(SMITH_BELLOWS.z) < 1.5);
});

test("smithy fire, bellows, smoke, sparks, flash, and crew respond strictly to active production state", () => {
  const sample = (mode, progress = 10 / 24) => {
    const b = { id: "sm-test", type: "smithy", level: 5 };
    const y = {
      b,
      tray: { iron: 12 },
      goods: {},
      run: mode === "idle" ? null : { need: { iron: 20 }, out: { arms: 2 }, t: 24 * progress, T: 24 },
    };
    const R = {
      stopped: { [b.id]: mode === "pause" },
      fires: { shut: () => mode === "fire" },
      instant: mode === "instant",
      trades: { pace: () => (mode === "unstaffed" ? 0 : 1) },
    };
    const parts = [], crew = [], auxCrew = [], vapours = [];
    const p = heatOf(R, y);
    drawSmith(
      (...args) => parts.push(args),
      y,
      p,
      (...args) => { crew.push(args); return true; },
      true,
      (...args) => vapours.push(args),
      (...args) => { auxCrew.push(args); return true; }
    );
    return { p, parts, crew, auxCrew, vapours };
  };

  // Active forging (mid-batch)
  const act = sample("active", 10 / 24);
  assert.equal(act.p.active, true);
  const lid = act.parts.find(([n]) => n === "millSpinSmithLid");
  assert.ok(lid && lid[4] > .06, "bellows lid lifts when active");
  assert.equal(act.parts.filter(([n]) => n === "smithFire").length, 2, "twin hearth flames at L5");
  assert.ok(act.parts.some(([n]) => n === "smithEmbers"), "embers glow when active");
  assert.ok(act.vapours.length > 0, "chimney smoke puffs rise when active");
  assert.equal(act.crew.length, 1);
  assert.equal(act.auxCrew.length, 1);
  assert.equal(act.auxCrew[0][3], 34, "bellows apprentice uses actor 34");
  assert.ok(Math.abs(act.auxCrew[0][0]) < 1.5 && Math.abs(act.auxCrew[0][1]) < 1.5, "apprentice stays inside 3x3 lot");

  // Hammer strike moment emits anvil flash and spark burst
  const hit = sample("active", .13 + .59 * (4.79 / 12));
  assert.ok(hit.parts.some(([n]) => n === "smithAnvilFlash"), "anvil flash on impact");
  assert.ok(hit.parts.some(([n]) => n === "coalSpark"), "sparks emitted on impact");

  // Paused, fire-closed, unstaffed, instant, and idle all halt cleanly
  for (const mode of ["pause", "fire", "unstaffed", "instant", "idle"]) {
    const off = sample(mode, .13 + .59 * (4.79 / 12));
    assert.equal(off.p.active, false, `${mode} should be inactive`);
    const offLid = off.parts.find(([n]) => n === "millSpinSmithLid");
    assert.equal(offLid?.[4], .06, `${mode} bellows rests closed`);
    assert.equal(off.parts.filter(([n]) => n === "smithFire").length, 0, `${mode} no hearth fire`);
    assert.equal(off.parts.filter(([n]) => n === "coalSpark").length, 0, `${mode} no sparks`);
    assert.equal(off.parts.filter(([n]) => n === "smithAnvilFlash").length, 0, `${mode} no anvil flash`);
    assert.equal(off.vapours.length, 0, `${mode} no chimney smoke or steam`);
    assert.equal(off.crew.length, 0, `${mode} no active smith`);
    assert.equal(off.auxCrew.length, 0, `${mode} no bellows apprentice`);
    if (mode === "idle") assert.equal(off.parts.filter(([n]) => n === "smithEmbers").length, 0, "idle coals stay cold");
  }
});

test("big_smithyyard clears decorative props, keeps .63x.63 pickup bay open, and conserves physical inventory 1:1", () => {
  assert.equal(coreKey("smithy", true), "big_smithyyard");
  assert.ok(typeof BIG.smithyyard === "function");
  for (const l of LV) {
    const preview = draw(BIG.smithy, l, 0);
    const live = draw(BIG.smithyyard, l, 0);
    assert.ok(live.idx.length > 0 && live.idx.length < preview.idx.length, `L${l} live clears static props`);
    assert.ok(live.p.every(Number.isFinite));
    assert.ok(placeOn(reliefOf(live.p, live.idx, 3, 3), .63, .63), `L${l} big_smithyyard needs .63x.63 pickup bay`);
  }

  const runStock = (level, tray, goods, run = null) => {
    const b = { id: "sm-inv", type: "smithy", x: 2500, y: 2500, rotation: 0, level, foot: footFor("smithy", 0) };
    const y = { b, tray: { ...tray }, goods: { ...goods }, run };
    const before = structuredClone(y);
    const laid = [];
    const S = {
      land: { heightAt: () => 0 },
      cam: { z: 120 },
      w: 1440,
      h: 900,
      project: () => [720, 450],
      laid: { heap: (key, stamp, fn) => fn((...args) => laid.push(args)) },
    };
    const ok = smithStock(S, y);
    const rest = smithLeft(y);
    assert.equal(ok, true);
    assert.deepEqual(y, before, "smithStock and smithLeft never mutate yard state");
    return { laid, rest };
  };

  // Empty tray, empty goods, no run -> zero staged items and empty remainder
  const empty = runStock(5, {}, {}, null);
  assert.equal(empty.laid.length, 0);
  assert.deepEqual(empty.rest, {});

  // Partial & overflow stock at L5: exact 1:1 staging + strict conservation
  const goods = { tools: 15, arms: 12, shoes: 14, mail: 6, arrows: 37, food: 4 };
  const full = runStock(5, { logs: 4, planks: 3, feathers: 15, coal: 5 }, goods, { need: { iron: 20 }, out: { arms: 2 }, t: 10, T: 24 });
  const countKit = name => full.laid.filter(([n]) => n === name).length;
  assert.equal(countKit("splitLog"), 4);
  assert.equal(countKit("ys_plank"), 3);
  assert.equal(countKit("p_feathers"), 2);
  assert.equal(countKit("fireCoal"), 13);
  assert.equal(countKit("smithBenchTool"), 12);
  assert.equal(countKit("smithRackSword"), 6);
  assert.equal(countKit("smithFlatSword"), 3);
  assert.equal(countKit("smithPegShoe"), 10);
  assert.equal(countKit("smithStandMail"), 4);
  assert.equal(countKit("smithArrowSheaf"), 3);
  assert.deepEqual(full.rest, { tools: 3, arms: 3, shoes: 4, mail: 2, arrows: 7, food: 4 });

  // Verify L1 lower fixture caps and conservation
  const lv1 = runStock(1, {}, { tools: 5, arms: 5, shoes: 6, mail: 3, arrows: 12 });
  assert.equal(lv1.laid.filter(([n]) => n === "smithRackSword").length, 3);
  assert.equal(lv1.laid.filter(([n]) => n === "smithPegShoe").length, 4);
  assert.equal(lv1.laid.filter(([n]) => n === "smithStandMail").length, 1);
  assert.deepEqual(lv1.rest, { tools: 0, arms: 2, shoes: 2, mail: 2, arrows: 2 });

  // Intermediate WIP bars + half-batch blank appear in drawSmith during active batch
  const parts = [];
  const y = { b: { id: "sm-wip", type: "smithy", level: 5 }, tray: { iron: 20 }, goods: {}, run: { need: { iron: 20 }, out: { arms: 2 }, t: 14, T: 24 } };
  const R = { stopped: {}, fires: { shut: () => false }, instant: false, trades: { pace: () => 1 } };
  drawSmith((...args) => parts.push(args), y, heatOf(R, y), () => true, true, () => {});
  assert.ok(parts.some(([n]) => n === "smithPreHeat"), "pre-heating bar visible in hearth");
  assert.ok(parts.some(([n]) => n === "hotBladeCold"), "cooled half-batch blank visible beside anvil");
});
