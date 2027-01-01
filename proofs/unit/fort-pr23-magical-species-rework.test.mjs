/* PR #23 — Magical-Species Population Rework (npc_0121–npc_0500), Expanded WoW IP Blocklist & Species Cues Tests */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  CORE_PEOPLE_GROUPS,
  MAGICAL_PEOPLE_GROUPS,
  NPC_PEOPLE_GROUPS,
  validateNpcIdentity,
  NpcIdentityRegistry,
} from "../../pillars/mythos/fort/js/npc-identity.js";

const DATA_DIR = new URL("../../pillars/mythos/fort/data/", import.meta.url);
const indexData = JSON.parse(readFileSync(new URL("npc-library-index.json", DATA_DIR), "utf8"));
const loadBatch = (file) => JSON.parse(readFileSync(new URL(file, DATA_DIR), "utf8"));

test("PR23 Rework: locked Batches 001-003 (npc_0001-0120, 600 portraits) remain untouched with original counts", () => {
  const lockedReg = new NpcIdentityRegistry();
  for (let i = 0; i < 3; i++) {
    lockedReg.loadManifest(loadBatch(indexData.batches[i].manifestFile));
  }
  const audit = lockedReg.audit();
  assert.equal(audit.ok, true, `Locked audit errors: ${JSON.stringify(audit.errors.slice(0, 5))}`);
  assert.equal(audit.identityCount, 120);
  assert.equal(audit.totalSlots, 600);
  assert.deepEqual(audit.peopleCounts, {
    human: 58,
    dwarf: 20,
    elf: 21,
    halfling: 21,
  });
});

test("PR23 Rework: full 500-NPC roster hits exact Joseph-approved 56/44 magical-to-core split across 10 species with mixed regions", () => {
  assert.equal(CORE_PEOPLE_GROUPS.length, 4);
  assert.equal(MAGICAL_PEOPLE_GROUPS.length, 6);
  assert.equal(NPC_PEOPLE_GROUPS.length, 10);
  assert.equal(indexData.speciesRosterVersion, "pr23_magical_10_species");

  const manifests = indexData.batches.map((b) => loadBatch(b.manifestFile));
  const reg = new NpcIdentityRegistry();
  assert.equal(reg.loadAllBatches(manifests), 500);

  const audit = reg.audit();
  assert.equal(audit.ok, true, `Full 500-NPC audit errors: ${JSON.stringify(audit.errors.slice(0, 10))}`);
  assert.equal(audit.identityCount, 500);
  assert.equal(audit.totalSlots, 2500);
  assert.equal(audit.uniqueBios, 500);

  const expectedTotals = {
    aetherborn: 46,
    duskkin: 48,
    tidekin: 46,
    cinderkin: 48,
    tuskkin: 46,
    ashkin: 46,
    human: 90,
    dwarf: 44,
    elf: 43,
    halfling: 43,
  };
  assert.deepEqual(audit.peopleCounts, expectedTotals);

  const magicalTotal = MAGICAL_PEOPLE_GROUPS.reduce((s, sp) => s + audit.peopleCounts[sp], 0);
  const coreTotal = CORE_PEOPLE_GROUPS.reduce((s, sp) => s + audit.peopleCounts[sp], 0);
  assert.equal(magicalTotal, 280, "56% of 500 = 280 magical peoples");
  assert.equal(coreTotal, 220, "44% of 500 = 220 core four peoples");

  /* Mixed regions: every single one of the 10 species spans >= 25 distinct origin regions */
  for (const sp of NPC_PEOPLE_GROUPS) {
    assert.ok(
      audit.regionDiversityByPeople[sp] >= 25,
      `${sp} only spans ${audit.regionDiversityByPeople[sp]} distinct origin regions`
    );
  }

  /* Verify 5-stage aging/greying guardrails & female dwarf distinction on reworked Batches 004-013 */
  let femaleDwarfsChecked = 0;
  for (let i = 121; i <= 500; i++) {
    const rec = reg.get(`npc_${String(i).padStart(4, "0")}`);
    assert.match(rec.stages.adult.promptAnchor, /zero premature/i, `${rec.id} adult anchor missing zero-premature-greying cue`);
    assert.match(rec.stages.old_age.promptAnchor, /(silver|frosted|weathered|faded)/i, `${rec.id} old_age anchor missing clear aging shift`);
    assert.match(rec.stages.adult.assetMeta.provenance, /^(pr23_magical_species_rework|pr\d+_batch\d+_magical)_v1$/, rec.id + " provenance " + rec.stages.adult.assetMeta.provenance);
    if (rec.peopleGroup === "dwarf" && rec.gender === "female") {
      femaleDwarfsChecked++;
      assert.match(rec.stages.adult.promptAnchor, /female dwarven proportions/i);
    }
  }
  assert.ok(femaleDwarfsChecked >= 8, `Expected >=8 female dwarfs in Batches 004-013, got ${femaleDwarfsChecked}`);
});

test("PR23 Negative Probes: validator rejects WoW IP tokens, missing magical species cues, and unrecognized peopleGroups", () => {
  const batch004 = loadBatch("npc-batch-004-manifest.json");
  const sample = batch004.identities[0];
  assert.equal(validateNpcIdentity(sample).ok, true);

  /* 1. World of Warcraft IP tokens rejected in names & promptAnchors */
  for (const wowName of [
    "Velen Draenei",
    "Sylvanas Windrunner",
    "Thrall Orgrimmar",
    "Malfurion Kaldorei",
    "Zandalari Tauren",
    "Illidan Nightborne",
  ]) {
    const bad = structuredClone(sample);
    bad.name = wowName;
    const res = validateNpcIdentity(bad);
    assert.equal(res.ok, false, `Expected WoW IP rejection for "${wowName}"`);
    assert.ok(res.errors.some((e) => /prohibited IP token/i.test(e)), `Expected IP error for "${wowName}"`);
  }

  /* 2. Missing species-proportion cue rejected for every new magical species */
  for (const sp of MAGICAL_PEOPLE_GROUPS) {
    const bad = structuredClone(sample);
    bad.peopleGroup = sp;
    bad.stages.adult.promptAnchor = "1300s painterly bust portrait of a person in a wool coat, neutral backdrop.";
    const res = validateNpcIdentity(bad);
    assert.equal(res.ok, false, `Expected species-cue rejection for ${sp}`);
    assert.ok(res.errors.some((e) => /species-proportion cues/i.test(e)), `Expected species-cue error for ${sp}`);
  }

  /* 3. Unrecognized peopleGroup rejected */
  const badGroup = structuredClone(sample);
  badGroup.peopleGroup = "unknown_folk";
  const resGroup = validateNpcIdentity(badGroup);
  assert.equal(resGroup.ok, false);
  assert.ok(resGroup.errors.some((e) => /unrecognized peopleGroup/i.test(e)));
  /* 4. Duplicate distinctiveTraits rejected (Sebastian audit fix) */
  const dup = structuredClone(sample);
  dup.distinctiveTraits = [dup.distinctiveTraits[0], dup.distinctiveTraits[1], dup.distinctiveTraits[0]];
  const resDup = validateNpcIdentity(dup);
  assert.equal(resDup.ok, false);
  assert.ok(resDup.errors.some((e) => /duplicate distinctiveTraits/i.test(e)));
});
