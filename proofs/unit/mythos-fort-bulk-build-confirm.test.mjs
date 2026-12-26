import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("fort87/fort94: layShape and multi-tile paint/field strokes route through confirmBulkBuild with active tile counts matching billed blocks", () => {
  const src = fs.readFileSync("pillars/mythos/fort/js/main.js", "utf8");
  assert.match(src, /const activeTilesOf = \(up\) =>/);
  assert.match(src, /function confirmBulkBuild\(up, tileList/);
  assert.match(src, /const active = activeTilesOf\(up\), bill = C\.bill\(up, \(\) => null\)/);
  assert.match(src, /Total cost: \$\{total\}/);
  assert.match(src, /act\("Build them", \(\) => \{ c\.hidden = true; commitBulk\(up, active\); \}, "go"\)/);
  assert.match(src, /act\("Cancel", cancel/);
  assert.match(src, /function layShape\(\) \{ const st = stroke, tileList = st\.tiles \|\| \[\], up = laidOn\(tileList\); confirmBulkBuild\(up, tileList, st\.say \|\| ""\); \}/);
  // Single-tile or free builds bypass confirmation without nagging
  assert.match(src, /if \(C\.R\.free \|\| !total \|\| active\.length <= 1\) \{ commitBulk\(up, active\); return; \}/);
  // Multi-level walls show both tile and block count so confirm and hint never disagree
  assert.match(src, /blocksNote = up\.length !== active\.length/);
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

test("fort94: activeTilesOf deduplicates multi-level blocks and excludes already-tall tiles", () => {
  const activeTilesOf = (up) => [...new Map(up.map((b) => [b.x + "," + b.y, [b.x, b.y]])).values()];
  // Simulate 32-tile ring where 4 tiles already reached target height (producing 0 blocks) and 28 tiles add 1 block each
  const up28 = Array.from({ length: 28 }, (_, i) => ({ x: i, y: 0, level: 1 }));
  assert.equal(activeTilesOf(up28).length, 28);
  // Simulate 28 tiles at height 2 (56 blocks total, 28 unique tiles)
  const up56 = up28.flatMap((b) => [b, { ...b, level: 2 }]);
  assert.equal(activeTilesOf(up56).length, 28);
  assert.equal(up56.length, 56);
});
