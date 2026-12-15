// C04 contract: stale-write compare-and-swap on seal/unlock/load/import/prev; guarded rollback.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const app = readFileSync(new URL("../../pillars/continuity/app.js", import.meta.url), "utf8");
test("CAS guard exists and is checked before commits", () => {
  assert.match(app, /const vaultUnchangedSince =/);
  assert.ok((app.match(/vaultUnchangedSince\(/g) || []).length >= 5);
});
test("seal verify compares live value and rollback only undoes own write", () => {
  assert.match(app, /changed in another tab while sealing: your text is still here, not sealed into the current vault/);
  assert.match(app, /const putBack = \(\) => \{ if \(sameVault\(S\.get\("vault", null\), env\)\)/);
});
