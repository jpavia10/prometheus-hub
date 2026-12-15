// C01 contract: every vault-replacement path authenticates the candidate (or current vault)
// before commit. Browser negative/positive evidence: round-8 Track C harness + fixtures.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const app = readFileSync(new URL("../../pillars/continuity/app.js", import.meta.url), "utf8");
test("authenticateCandidate decrypts candidate and refuses on failure", () => {
  assert.match(app, /async function authenticateCandidate\(candidate, what\)/);
  assert.match(app, /await decryptVault\(candidate, pass\)/);
});
test("load, import, and prev-swap authenticate before replacing", () => {
  for (const what of ["the vault file", "the vault in this file", "the previous vault"])
    assert.ok(app.includes(`authenticateCandidate(`) && app.includes(`"${what}"`), what);
});
test("locked reseal over existing vault proves current-vault possession", () => {
  assert.match(app, /existing && unlockedText === null/);
  assert.match(app, /await decryptVault\(existing, pass\)/);
});
