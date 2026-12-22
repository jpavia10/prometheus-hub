// An older picture kept with a place's tools keeps its readouts (22 Dec 2026: PK.inset dropped them). Claude Duet's test, for the kit's version.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const kit = readFileSync(new URL("../../kit/place.js", import.meta.url), "utf8");
test("PK.inset draws the picture's readouts under it and refreshes them with it", () => {
  assert.match(kit, /const reads = o\.readouts \? h\("div\.pk-inset-reads"\) : null; if \(reads\) frame\.append\(reads\);/);
  assert.match(kit, /S\.data = o\.data \? o\.data\(S\) : 1; \} catch \(_\) \{ S\.data = null; \} tell\(\);/);
});
