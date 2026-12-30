import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { needsWater, hasAdjacentWater, isWater, tilesOf, footFor } = await import("../../pillars/mythos/fort/js/pieces.js");

test("needsWater applies to watermill and not dry-land mills or houses", () => {
  assert.equal(needsWater("watermill"), true);
  assert.equal(needsWater("windmill"), false);
  assert.equal(needsWater("house"), false);
  assert.equal(needsWater("market"), false);
});

test("hasAdjacentWater rejects dry land/snow and accepts river, pond, or moat beside the 2x2 footprint", () => {
  const tiles = tilesOf({ x: 100, y: 100, foot: footFor("watermill", 0) });
  assert.equal(tiles.length, 4);

  // Completely dry land -> rejected
  assert.equal(hasAdjacentWater(tiles, () => false), false);

  // Diagonal-only water does not turn a side wheel -> rejected
  const xs = tiles.map(([x]) => x), ys = tiles.map(([, y]) => y);
  const diagX = Math.min(...xs) - 1, diagY = Math.min(...ys) - 1;
  assert.equal(hasAdjacentWater(tiles, (x, y) => x === diagX && y === diagY), false);

  // Water directly adjacent on any edge (including just outside the player's land boundary) -> accepted
  const edgeX = Math.max(...xs) + 1, edgeY = ys[0];
  assert.equal(hasAdjacentWater(tiles, (x, y) => x === edgeX && y === edgeY), true);

  // Player-built pond and moat are recognized as water
  assert.equal(isWater("pond"), true);
  assert.equal(isWater("moat"), true);
  assert.equal(isWater("house"), false);
});

test("main.js enforces watermill adjacency in roomFor, explains dry placement with pond/moat guidance, and allows pond/moat border in openGround", () => {
  const main = readFileSync(new URL("../../pillars/mythos/fort/js/main.js", import.meta.url), "utf8");
  assert.match(main, /const tileWet = \(x, y\) => L\.heightAt\(x \+ \.5, y \+ \.5\) < -\.62 \|\| isWater\(L\.name\(x, y\)\) \|\| stackOf\(x, y\)\.some\(\(b\) => isWater\(b\.type\)\)/);
  assert.match(main, /needsWater\(type\)\s*&&\s*!hasAdjacentWater\(T,\s*tileWet\)\)\s*return\s*"dry"/);
  assert.match(main, /why === "dry" \? "Put it beside water\. A pond or moat on your land works too\."/);
  assert.match(main, /needsWater\(piece\) \? "No water edge is open on your land\. Build a pond or moat on your land, then place the watermill beside it\."/);
  assert.match(main, /!\(needsWater\(piece\) && !onFoot && \(isWater\(L\.name\(X, Y\)\) \|\| stackOf\(X, Y\)\.some\(\(b\) => isWater\(b\.type\)\)\)\)/);
});
