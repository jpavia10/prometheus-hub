import test from "node:test";
import assert from "node:assert/strict";
import { GROUPS, groupOf, forWhat, indexOf, find } from "../../pillars/mythos/fort/js/menu.js";
import { TYPES } from "../../pillars/mythos/fort/js/pieces.js";

test("fort114: watermill, pond, moat, and dock search metadata cross-link cleanly", () => {
  const idx = indexOf();
  assert.ok(find("watermill", idx).hits.includes("pond"), "searching watermill surfaces pond");
  assert.ok(find("watermill", idx).hits.includes("moat"), "searching watermill surfaces moat");
  assert.ok(find("stream", idx).hits.includes("watermill"), "searching stream surfaces watermill");
  assert.ok(find("river", idx).hits.includes("watermill"), "searching river surfaces watermill");
  assert.ok(find("river", idx).hits.includes("dock"), "searching river surfaces dock");
});

test("fort114: every piece has non-empty forWhat metadata and every group has a valid SVG icon path", () => {
  const groupIds = new Set(GROUPS.map((g) => g.id));
  for (const g of GROUPS) {
    assert.ok(typeof g.d === "string" && g.d.startsWith("M"), `group ${g.id} has valid SVG path`);
    assert.ok(g.say && g.say.length > 0, `group ${g.id} has subtitle`);
  }
  for (const t of Object.keys(TYPES)) {
    assert.ok(groupIds.has(groupOf(t)), `${t} belongs to a valid group`);
    assert.ok(forWhat(t).trim().length > 0, `${t} has non-empty forWhat copy`);
  }
});
