/* Unit tests for PR #18 (Priority 5): Visual redo queue + forest species variety & living expansion rendered. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FORT_JS = path.resolve(__dirname, "../../pillars/mythos/fort/js");

const { Woods, groves, treesIn, logsOf, TREE, cellAt, SELF } = await import("../../pillars/mythos/fort/js/woods.js");
const { KIND, cellOf, bareOf, wildWood } = await import("../../pillars/mythos/fort/js/flora.js");
const { TREE_FRAG } = await import("../../pillars/mythos/fort/js/glsl.js");
const { auditVisualRedoQueue, FOREST_SPECIES } = await import("../../pillars/mythos/fort/js/visual-redo-audit.js");

const at = [2500, 2500];
const G = groves(at);
const makeLand = (over = {}) => ({
  forestAt: (x, y) => G(x, y),
  grove: G,
  heightAt: () => 2,
  plotAt: () => 1,
  tile: () => 0,
  ...over,
});
const far = () => 99;

test("forest generates mixed species including beech and cedar with valid flora cells, shader kinds, and timber yields", () => {
  const w = new Woods(makeLand(), far, null, at);
  const all = w.near(at[0], at[1], 110);
  const kinds = new Set(all.map((t) => t.k));

  assert.ok(kinds.has("oak"), "should generate oak");
  assert.ok(kinds.has("pine"), "should generate pine");
  assert.ok(kinds.has("birch"), "should generate birch");
  assert.ok(kinds.has("beech"), "should generate beech");
  assert.ok(kinds.has("cedar"), "should generate cedar");
  assert.ok(kinds.has("ash"), "should generate ash");

  for (const sp of FOREST_SPECIES) {
    assert.ok(TREE[sp], `TREE label missing for ${sp}`);
    const fk = sp === "yew" ? "wildyew" : sp;
    assert.equal(typeof KIND[fk], "number", `KIND missing for ${sp}`);
    assert.ok(cellOf(fk, 0.5) >= 0 && cellOf(fk, 0.5) < 16);
    assert.ok(bareOf(fk, 0.5) >= 0 && bareOf(fk, 0.5) < 16);
  }

  /* cedar is evergreen (0.5 < KIND < 1.5, distinct from yew >= 1.2) and beech is deciduous (KIND === 9) */
  assert.ok(KIND.cedar > 1.04 && KIND.cedar < 1.15, `cedar KIND ${KIND.cedar} must sit in evergreen cedar shader range`);
  assert.equal(KIND.beech, 9, "beech KIND must be 9");
  assert.ok(TREE_FRAG.includes("kind==9"), "TREE_FRAG must style beech (kind==9)");
  assert.ok(TREE_FRAG.includes("vI.w>1.04&&vI.w<1.15"), "TREE_FRAG must style cedar");

  assert.ok(logsOf({ k: "cedar", s: 2.8 }) > logsOf({ k: "birch", s: 2.3 }));
  assert.ok(logsOf({ k: "beech", s: 2.5 }) >= 60);
});

test("Woods.expand() spawns living saplings that grow over time, render in wildWood() without stumps, clear on build, and round-trip in save()", () => {
  const now = 1.8e12;
  const land = makeLand();
  const w = new Woods(land, far, null, at, now);

  const created = w.expand(now, 3, 92);
  assert.ok(created.length >= 1, "expand() should spawn living saplings near mature groves");
  assert.equal(w.expanded.size, created.length);
  assert.ok(w.news.length >= created.length, "expand() should mark affected 40x40 chunks dirty for WebGL rebuild");

  const sap = created[0];
  assert.ok(sap.key < 0, "expanded saplings use negative keys so they never collide with static keys");
  assert.ok(Math.abs(w.grown(sap.key, now) - 0.18) < 0.01, "new sapling starts at 0.18 growth scale");
  assert.ok(w.grown(sap.key, now + SELF * 0.5) > 0.5, "sapling grows over time");
  assert.equal(w.grown(sap.key, now + SELF * 1.1), 1, "sapling reaches full maturity");

  /* Verify wildWood() renders the expanded sapling in WebGL chunk output without emitting a stump */
  const [cx, cy] = cellAt(sap.key);
  const rendered = wildWood(land, cx, cy, far, w);
  assert.ok(rendered.n >= 1, "wildWood should output rendered trees");
  assert.equal(rendered.stumps.length, 0, "living expanded saplings must not emit felled stumps underneath them");

  /* Verify save() remains a string and restores expanded saplings cleanly */
  const saved = w.save();
  assert.equal(typeof saved, "string");
  assert.ok(saved.includes("|"), "save string encodes expanded saplings after pipe separator");
  const restored = new Woods(land, far, saved, at, now);
  assert.equal(restored.expanded.size, w.expanded.size);
  const restoredSap = restored.expanded.get(sap.key);
  assert.ok(restoredSap && restoredSap.k === sap.k);

  /* Verify building over/near an expanded sapling clears it via look(x, y) */
  restored.look(sap.x, sap.y);
  assert.equal(restored.expanded.has(sap.key), false, "look(x, y) should clear expanded saplings under newly built structures");
});

test("scene.js placement ghost and horizon fog blend have upgraded legibility", () => {
  const src = fs.readFileSync(path.join(FORT_JS, "scene.js"), "utf8");
  assert.ok(src.includes("[.28, .96, .48, .88]"), "valid placement ghost should use high-contrast emerald tint");
  assert.ok(src.includes("[1, .20, .18, .92]"), "invalid placement ghost should use high-contrast crimson tint");
  assert.ok(src.includes("new THREE.Vector4(.55, .80, 1, .58)"), "planned blueprint ghost opacity should be .58 (PR16 raised past PR18 .58)");
  assert.ok(src.includes("f[0] * .62, f[1] * .62, f[2] * .68"), "horizon backdrop should blend smoothly with fog");
});

test("visual redo queue audit passes all Priority 5 structural, species, and minimap checks", () => {
  const report = auditVisualRedoQueue();
  assert.equal(report.ok, true, JSON.stringify(report.checks));
  assert.equal(report.checks.length, 5);
});
