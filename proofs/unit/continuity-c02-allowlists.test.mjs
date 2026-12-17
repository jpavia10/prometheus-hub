// C02 contract: exact envelope key allowlist, import key/section allowlists, honest import failure.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const app = readFileSync(new URL("../../pillars/continuity/app.js", import.meta.url), "utf8");
test("envelope allowlist is exactly the v1 key set encryptText writes", () => {
  assert.match(app, /ENVELOPE_KEYS = \["v", "kdf", "iter", "cipher", "salt", "iv", "ct", "updatedAt"\]/);
  assert.match(app, /unexpected or missing envelope fields/);
});
test("import allowlist rejects unknown keys and type-checks sections", () => {
  assert.match(app, /IMPORT_KEYS = \["vault", "sections", "legacySetup", "binderSeedV1"\]/);
  assert.match(app, /unknown Continuity key/);
  assert.match(app, /\["ready", "partial", "missing"\]\.includes\(sec\.status\)/);
});
test("import readback failure rolls back instead of toasting Imported", () => {
  assert.match(app, /would not save the import/);
  assert.match(app,/transaction\.commit\(before,data\)/);
  assert.doesNotMatch(app,/S\.load\(\{ pillar: "continuity", data \}\)/);
  assert.ok(app.indexOf("would not save the import") < app.indexOf('toast("Imported")'));
});
test("export is scoped and honestly named", () => {
  assert.match(app, /continuity_export_with_vault_/);
  assert.doesNotMatch(app, /continuity_meta_/);
});
