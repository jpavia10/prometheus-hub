// C03 contract: hide/pagehide/bfcache always lock (generation bump); seal/auth check generation.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const app = readFileSync(new URL("../../pillars/continuity/app.js", import.meta.url), "utf8");
test("scrub always locks, pending or not", () => {
  assert.match(app, /function scrubPlaintextRam\(\) \{[\s\S]*?lockVault\(/);
  assert.doesNotMatch(app, /if \(unlockedText !== null\) \{ lockVault\("Continuity auto-locked/);
});
test("pagehide and persisted pageshow lock", () => {
  assert.match(app, /addEventListener\("pagehide", scrubPlaintextRam\)/);
  assert.match(app, /addEventListener\("pageshow", \(e\) => \{ if \(e\.persisted\) scrubPlaintextRam\(\); \}\)/);
});
test("seal checks generation after awaits", () => {
  assert.ok((app.match(/if \(my !== vaultOp\) return;/g) || []).length >= 3);
});
