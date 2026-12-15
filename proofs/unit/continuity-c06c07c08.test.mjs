// C06-partial/C07/C08a contract: locked data() minimal, truthful claims/meter, dirty editor kept.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const app = readFileSync(new URL("../../pillars/continuity/app.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../../pillars/continuity/index.html", import.meta.url), "utf8");
const stage = readFileSync(new URL("../../pillars/continuity/stage.js", import.meta.url), "utf8");
test("locked data() exposes no sections/readiness/vault parameters", () => {
  assert.match(app, /if \(unlockedText === null\) return \{ sections: \[\], pct: null, vault: vault \? \{ sealed: true \} : null, unlocked: false \};/);
});
test("no zero-knowledge/wipe/centuries/zero-plaintext claims", () => {
  for (const src of [app, index, stage])
    assert.doesNotMatch(src, /zero-knowledge|wipe memory|centuries|ZERO PLAINTEXT/i);
});
test("meter penalizes common patterns, no bit promise", () => {
  assert.match(app, /common, guessable pattern/);
  assert.doesNotMatch(app, /bits ·/);
});
test("repaint preserves unsaved edits; recovery sheet carries no salt", () => {
  assert.match(app, /if \(!editorDirty\) \$\("#co-plain"\)\.value = unlockedText;/);
  assert.doesNotMatch(app, /Salt: \$\{vault\.salt\}/);
});
