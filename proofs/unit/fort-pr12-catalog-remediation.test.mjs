/* PR #19 — PR #12 Catalog Remediation, Schema v2 Validator, Negative Probes & Lazy Loader Tests */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  NPC_IDENTITY_SCHEMA_VERSION,
  NPC_AGE_STAGES,
  PORTRAIT_BUDGET,
  validateNpcIdentity,
  NpcIdentityRegistry,
} from "../../pillars/mythos/fort/js/npc-identity.js";

const DATA_DIR = new URL("../../pillars/mythos/fort/data/", import.meta.url);
const indexData = JSON.parse(readFileSync(new URL("npc-library-index.json", DATA_DIR), "utf8"));
const loadBatch = (file) => JSON.parse(readFileSync(new URL(file, DATA_DIR), "utf8"));

test("PR12 Remediation: all 500 identities & 2,500 prompt anchors pass Schema v2 audit with zero IP tokens, 500 unique bios, diversified skeletons, broken surname period-48, .webp paths, and mixed-peoples region diversity", () => {
  assert.equal(indexData.schemaVersion, NPC_IDENTITY_SCHEMA_VERSION);
  assert.equal(indexData.framingRule, "borderless_square_crop");
  assert.match(indexData.framingRuling, /borderless_square_crop/i);
  assert.equal(indexData.portraitBudget.format, PORTRAIT_BUDGET.format);
  assert.equal(indexData.portraitBudget.maxTotalBytes, PORTRAIT_BUDGET.maxTotalBytes);

  const manifests = indexData.batches.map((b) => loadBatch(b.manifestFile));
  for (const m of manifests) {
    assert.match(m.framingRuling || "", /borderless_square_crop/i, `Missing framingRuling on ${m.batchId}`);
  }
  const reg = new NpcIdentityRegistry();
  assert.equal(reg.loadAllBatches(manifests), 500);

  const audit = reg.audit();
  assert.equal(audit.ok, true, `Audit errors: ${JSON.stringify(audit.errors.slice(0, 10))}`);
  assert.equal(audit.identityCount, 500);
  assert.equal(audit.totalSlots, 2500);
  assert.equal(audit.uniqueBios, 500, "all 500 bios must be unique");

  /* No species region-locking: every people group spans many mixed regions */
  for (const sp of ["human", "dwarf", "elf", "halfling", "aetherborn", "duskkin", "tidekin", "cinderkin", "tuskkin", "ashkin"]) {
    assert.ok(
      audit.regionDiversityByPeople[sp] >= 25,
      `${sp} only spans ${audit.regionDiversityByPeople[sp]} regions (region-locking regression)`
    );
  }

  /* Verify no period-48 cycle in region+trade OR surnames across batches 002-013 */
  let sameRegionTrade48 = 0;
  let sameSurname48 = 0;
  const surnameOf = (name) => String(name).trim().split(/\s+/).at(-1);
  for (let i = 41; i <= 452; i++) {
    const a = reg.get(`npc_${String(i).padStart(4, "0")}`);
    const b = reg.get(`npc_${String(i + 48).padStart(4, "0")}`);
    if (a.originRegion === b.originRegion && a.tradeArchetype === b.tradeArchetype) sameRegionTrade48++;
    if (surnameOf(a.name) === surnameOf(b.name)) sameSurname48++;
  }
  assert.ok(sameRegionTrade48 < 5, `Detected period-48 region+trade repetition (${sameRegionTrade48} matches)`);
  assert.ok(sameSurname48 < 10, `Detected period-48 surname repetition (${sameSurname48} matches)`);

  /* Verify expanded name pools, bio skeleton diversity, and 2,500 .webp paths */
  const firstNames = new Set();
  const surnames = new Set();
  const bioOpenings = new Map();
  let webpCount = 0;
  for (let i = 1; i <= 500; i++) {
    const rec = reg.get(`npc_${String(i).padStart(4, "0")}`);
    firstNames.add(rec.name.split(/\s+/)[0]);
    surnames.add(surnameOf(rec.name));
    const opening = rec.shortBio.split(/\s+/).slice(0, 3).join(" ");
    bioOpenings.set(opening, (bioOpenings.get(opening) || 0) + 1);
    for (const slot of Object.values(rec.stages)) {
      if (slot.assetPath.endsWith(".webp")) webpCount++;
    }
  }
  assert.ok(firstNames.size >= 180, `First-name pool too small (${firstNames.size})`);
  assert.ok(surnames.size >= 140, `Surname pool too small (${surnames.size})`);
  assert.ok(bioOpenings.size >= 150, `Bio skeleton openings insufficiently diverse (${bioOpenings.size})`);
  assert.ok(Math.max(...bioOpenings.values()) <= 18, `Single bio opening overused (${Math.max(...bioOpenings.values())})`);
  assert.equal(webpCount, 2500, "All 2,500 portrait assetPaths must use .webp");
});

test("PR12 Remediation: lazy per-batch loading fetches only the single requested batch on demand", async () => {
  const fetched = [];
  const reg = new NpcIdentityRegistry();
  reg.loadIndex(indexData, async (manifestFile) => {
    fetched.push(manifestFile);
    return loadBatch(manifestFile);
  });

  assert.equal(reg.loadedBatchIds.size, 0);
  const resolved = await reg.resolvePortraitLazy("npc_0245", 40);
  assert.equal(resolved.found, true);
  assert.equal(resolved.identityId, "npc_0245");
  assert.equal(resolved.stageId, "adult");
  assert.equal(resolved.framingRule, "borderless_square_crop");
  assert.match(resolved.assetPath, /\.webp$/);
  assert.deepEqual(fetched, ["npc-batch-007-manifest.json"]);
  assert.equal(reg.loadedBatchIds.size, 1, "only 1 batch should be loaded instead of all 13");
});

test("PR12 Remediation Negative Probes: validator rejects expanded IP tokens, name/gender/pitch mismatches, .png paths, dishonest rendered assetMeta, adult trades on children, missing modest/species cues, ageRange conflicts, and tombstoned IDs", () => {
  const batch001 = loadBatch("npc-batch-001-manifest.json");
  const valid = batch001.identities[0];
  assert.equal(validateNpcIdentity(valid).ok, true);

  /* 1. Expanded IP tokens in name (Tolkien, Silmarillion, D&D PHB) */
  for (const ipName of ["Gimli Oakenshield", "Milo Tealeaf", "Maedhros Finrod", "Luthien Silmarien"]) {
    const badIp = structuredClone(valid);
    badIp.name = ipName;
    const r = validateNpcIdentity(badIp);
    assert.equal(r.ok, false, `Expected IP rejection for ${ipName}`);
    assert.ok(r.errors.some((e) => /prohibited IP token/i.test(e)), `Expected IP error for ${ipName}`);
  }

  /* 2. Name/gender mismatch */
  const badNameGender = structuredClone(valid);
  badNameGender.name = "Amina Ashbrook";
  badNameGender.gender = "male";
  const rNameGender = validateNpcIdentity(badNameGender);
  assert.equal(rNameGender.ok, false);
  assert.ok(rNameGender.errors.some((e) => /name\/gender mismatch/i.test(e)));

  /* 3. Gender/voice-pitch mismatch */
  const badVoicePitch = structuredClone(valid);
  badVoicePitch.gender = "female";
  badVoicePitch.name = "Amina Ashbrook";
  badVoicePitch.voice.pitch = "deep baritone";
  const rVoicePitch = validateNpcIdentity(badVoicePitch);
  assert.equal(rVoicePitch.ok, false);
  assert.ok(rVoicePitch.errors.some((e) => /gender\/voice-pitch mismatch/i.test(e)));

  /* 4. Non-.webp assetPath rejection */
  const badExt = structuredClone(valid);
  badExt.stages.adult.assetPath = "assets/npc-portraits/batch-001/npc_0001_adult.png";
  const rExt = validateNpcIdentity(badExt);
  assert.equal(rExt.ok, false);
  assert.ok(rExt.errors.some((e) => /must use \.webp format/i.test(e)));

  /* 5. Dishonest rendered assetMeta rejection (rendered slot missing dimensions/bytes/sha256/cropBox) */
  const badRenderedMeta = structuredClone(valid);
  badRenderedMeta.stages.adult.renderStatus = "rendered";
  badRenderedMeta.stages.adult.assetMeta.widthPx = null;
  badRenderedMeta.stages.adult.assetMeta.heightPx = null;
  badRenderedMeta.stages.adult.assetMeta.fileSizeBytes = null;
  badRenderedMeta.stages.adult.assetMeta.sha256 = null;
  badRenderedMeta.stages.adult.assetMeta.cropBox = null;
  const rMeta = validateNpcIdentity(badRenderedMeta);
  assert.equal(rMeta.ok, false);
  assert.ok(rMeta.errors.some((e) => /rendered assetMeta dimensions/i.test(e)));
  assert.ok(rMeta.errors.some((e) => /rendered assetMeta\.fileSizeBytes/i.test(e)));
  assert.ok(rMeta.errors.some((e) => /rendered assetMeta\.sha256/i.test(e)));
  assert.ok(rMeta.errors.some((e) => /rendered assetMeta\.cropBox/i.test(e)));

  /* 6. Adult trade directly applied to child promptAnchor */
  const badChildTrade = structuredClone(valid);
  badChildTrade.stages.child.promptAnchor = "1300s portrait of human carpenter child, modest wool tunic, natural human proportions.";
  const r2 = validateNpcIdentity(badChildTrade);
  assert.equal(r2.ok, false);
  assert.ok(r2.errors.some((e) => /adult trade title directly to child/i.test(e)));

  /* 7. Missing modest guardrail on teenager */
  const badTeen = structuredClone(valid);
  badTeen.stages.teenager.promptAnchor = "1300s portrait of human teenager, natural human proportions, leather vest.";
  const r3 = validateNpcIdentity(badTeen);
  assert.equal(r3.ok, false);
  assert.ok(r3.errors.some((e) => /modest attire guardrail/i.test(e)));

  /* 8. Missing species-proportion cue for dwarf */
  const badSpecies = structuredClone(valid);
  badSpecies.peopleGroup = "dwarf";
  badSpecies.stages.adult.promptAnchor = "1300s portrait of a person in a tunic, neutral backdrop.";
  const r4 = validateNpcIdentity(badSpecies);
  assert.equal(r4.ok, false);
  assert.ok(r4.errors.some((e) => /species-proportion cues/i.test(e)));

  /* 9. Age-range conflict with canonical resolver band */
  const badAge = structuredClone(valid);
  badAge.stages.child.ageRange = "6-11";
  const r5 = validateNpcIdentity(badAge);
  assert.equal(r5.ok, false);
  assert.ok(r5.errors.some((e) => /conflicts with canonical/i.test(e)));

  /* 10. Tombstoned / never-reuse ID rejection */
  const tombstones = new Set(["npc_0001"]);
  const r6 = validateNpcIdentity(valid, { tombstones });
  assert.equal(r6.ok, false);
  assert.ok(r6.errors.some((e) => /tombstoned/i.test(e)));

  const reg = new NpcIdentityRegistry();
  reg.registerTombstones(["npc_0001"]);
  assert.throws(() => reg.loadManifest(batch001), /Tombstoned NPC identity id/);
  assert.equal(NPC_AGE_STAGES.length, 5);
});
