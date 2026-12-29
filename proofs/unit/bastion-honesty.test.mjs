// Bastion honesty (Cycle 35, 23 Dec 2026): hub command-palette card names Frazier Park, not Big Bear,
// and Bastion's page starts with no wrong-town strings or seeded user inventory.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const kitJs = readFileSync(new URL("../../kit/kit.js", import.meta.url), "utf8");
const bastionApp = readFileSync(new URL("../../pillars/bastion/app.js", import.meta.url), "utf8");
const bastionHtml = readFileSync(new URL("../../pillars/bastion/index.html", import.meta.url), "utf8");
const reservesHtml = readFileSync(new URL("../../pillars/bastion/reserves/index.html", import.meta.url), "utf8");

test("Bastion hub command-palette card names Frazier Park instead of Big Bear and Bastion has no wrong-town copy", () => {
  const m = kitJs.match(/\{\s*name:\s*"Bastion · Mountain Prep"[^}]+\}/);
  assert.ok(m, "PAL_ROUTES should include the Bastion · Mountain Prep entry");
  assert.doesNotMatch(m[0], /Big Bear/i, "Bastion command-palette subtitle must not name Big Bear");
  assert.match(m[0], /sub:\s*"Frazier Park storm & outage readiness"/);

  for (const [label, src] of [
    ["pillars/bastion/app.js", bastionApp],
    ["pillars/bastion/index.html", bastionHtml],
    ["pillars/bastion/reserves/index.html", reservesHtml],
  ]) {
    assert.doesNotMatch(src, /Big Bear/i, `${label} must not contain wrong-town "Big Bear"`);
  }
});
