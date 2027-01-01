import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  NPC_IDENTITY_SCHEMA_VERSION,
  NPC_STAGE_IDS,
  resolveAgeStage,
  validateNpcIdentity,
  NpcIdentityRegistry,
  renderNpcPortraitSlotHTML,
} from "../../pillars/mythos/fort/js/npc-identity.js";

const manifestPath = new URL("../../pillars/mythos/fort/data/npc-batch-001-manifest.json", import.meta.url);
const batch001 = JSON.parse(readFileSync(manifestPath, "utf8"));

test("Section 12: Batch 001 manifest has exactly 40 identities x 5 stages = 200 portrait slots with zero errors or guardrail violations", () => {
  assert.equal(batch001.schemaVersion, NPC_IDENTITY_SCHEMA_VERSION);
  assert.equal(batch001.batchId, "batch-001");
  assert.equal(batch001.batchIdentityCount, 40);
  assert.equal(batch001.stagesPerIdentity, 5);
  assert.equal(batch001.batchPortraitSlots, 200);
  assert.equal(batch001.argusPlatesUntouched, 512);

  const registry = new NpcIdentityRegistry(batch001);
  const audit = registry.audit();
  assert.equal(audit.ok, true, `NPC audit errors: ${JSON.stringify(audit.errors)}`);
  assert.equal(audit.identityCount, 40);
  assert.equal(audit.totalSlots, 200);
  assert.equal(audit.expectedSlots, 200);
  assert.equal(audit.borderlineWarnings.length, 0);

  /* Mixed-peoples representation across refugees */
  assert.ok(audit.peopleCounts.human >= 15);
  assert.ok(audit.peopleCounts.dwarf >= 5);
  assert.ok(audit.peopleCounts.elf >= 5);
  assert.ok(audit.peopleCounts.halfling >= 5);

  /* npc_0001 style proof status preserved */
  const first = registry.get("npc_0001");
  assert.equal(first.name, "Alden of Ashbrook");
  assert.equal(first.status, "style_proof_approved_by_joseph_20261231");
});

test("Section 12: resolveAgeStage maps all 5 canonical life stages accurately", () => {
  assert.deepEqual(NPC_STAGE_IDS, ["child", "teenager", "young_adult", "adult", "old_age"]);
  assert.equal(resolveAgeStage(8), "child");
  assert.equal(resolveAgeStage(15), "teenager");
  assert.equal(resolveAgeStage(24), "young_adult");
  assert.equal(resolveAgeStage(41), "adult");
  assert.equal(resolveAgeStage(68), "old_age");
});

test("Section 12: building-panel portrait lookup & HTML slot renderer work for known and fallback NPCs", () => {
  const registry = new NpcIdentityRegistry(batch001);

  const resolved = registry.resolvePortrait("npc_0001", 40);
  assert.equal(resolved.found, true);
  assert.equal(resolved.name, "Alden of Ashbrook");
  assert.equal(resolved.stageId, "adult");
  assert.match(resolved.assetPath, /batch-001\/npc_0001_adult\.webp$/);

  const html = renderNpcPortraitSlotHTML(resolved);
  assert.match(html, /data-npc-id="npc_0001"/);
  assert.match(html, /data-stage="adult"/);
  assert.match(html, /Alden of Ashbrook/);

  const unknown = registry.resolvePortrait({ id: "npc_9999", name: "Unnamed Traveler" }, 22);
  assert.equal(unknown.found, false);
  const fallbackHtml = renderNpcPortraitSlotHTML(unknown);
  assert.match(fallbackHtml, /npc-portrait-fallback/);
  assert.match(fallbackHtml, /Unnamed Traveler/);
});

test("Section 12: validateNpcIdentity rejects Section 7 guardrail violations", () => {
  const bad = {
    ...batch001.identities[0],
    id: "npc_9991",
    shortBio: "A greedy cabal of bankers from the capital.",
  };
  const res = validateNpcIdentity(bad);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => /guardrail violation/i.test(e)));
});

test("Section 12: Full NPC Library Index (Batches 001-013) has 500 unique identities x 5 stages = 2,500 slots with 0 errors", () => {
  const indexUrl = new URL("../../pillars/mythos/fort/data/npc-library-index.json", import.meta.url);
  const idx = JSON.parse(readFileSync(indexUrl, "utf8"));
  assert.equal(idx.totalIdentities, 500);
  assert.equal(idx.totalPortraitSlots, 2500);
  assert.equal(idx.batchCount, 13);
  assert.equal(idx.argusPlatesUntouched, 512);

  const manifests = idx.batches.map((b) =>
    JSON.parse(readFileSync(new URL(`../../pillars/mythos/fort/data/${b.manifestFile}`, import.meta.url), "utf8"))
  );
  const fullReg = new NpcIdentityRegistry();
  assert.equal(fullReg.loadAllBatches(manifests), 500);

  const audit = fullReg.audit();
  assert.equal(audit.ok, true, `Full 500-NPC audit errors: ${JSON.stringify(audit.errors.slice(0, 5))}`);
  assert.equal(audit.identityCount, 500);
  assert.equal(audit.totalSlots, 2500);
  assert.equal(audit.borderlineWarnings.length, 0);
  assert.equal(audit.peopleCounts.human, 90);
  assert.equal(audit.peopleCounts.dwarf, 44);
  assert.equal(audit.peopleCounts.elf, 43);
  assert.equal(audit.peopleCounts.halfling, 43);
  for (const sp of ["aetherborn", "duskkin", "tidekin", "cinderkin", "tuskkin", "ashkin"]) {
    assert.ok(audit.peopleCounts[sp] >= 46, `Expected >=46 ${sp}, got ${audit.peopleCounts[sp]}`);
  }
});
