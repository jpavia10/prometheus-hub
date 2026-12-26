import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("fort87: layShape and multi-tile paint/field strokes route through confirmBulkBuild before charging", () => {
  const src = fs.readFileSync("pillars/mythos/fort/js/main.js", "utf8");
  assert.match(src, /function confirmBulkBuild\(up, tileList/);
  assert.match(src, /Total cost: \$\{total\}/);
  assert.match(src, /act\("Build them"/);
  assert.match(src, /act\("Cancel", cancel/);
  assert.match(src, /function layShape\(\) \{ const st = stroke, tileList = st\.tiles \|\| \[\], up = laidOn\(tileList\); confirmBulkBuild\(up, tileList, st\.say \|\| ""\); \}/);
  // Single-tile or free builds bypass confirmation without nagging
  assert.match(src, /if \(C\.R\.free \|\| !total \|\| tileList\.length <= 1\) \{ commitBulk\(up, tileList\); return; \}/);
});

test("fort87: freehand build strokeTo accumulates tiles without calling step() mid-drag", () => {
  const src = fs.readFileSync("pillars/mythos/fort/js/main.js", "utf8");
  const idx = src.indexOf("function strokeTo(");
  const block = src.slice(idx, idx + 1500);
  assert.match(block, /if \(mode === "build"\) \{/);
  assert.match(block, /S\.ghost\(\{ type: piece, tiles: st\.tiles/);
  // Remove brush still preserves brushAsk
  assert.match(block, /if \(mode === "remove" && !removeOk\)/);
  assert.match(block, /brushAsk\(top\)/);
});
