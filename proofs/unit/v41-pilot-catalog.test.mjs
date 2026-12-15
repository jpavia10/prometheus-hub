import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { SCENE_CATALOG, getSceneProfile, validateSceneStateMatrix } from "../../city-atlas/atmosphere/catalog.mjs";
import {
  PILOT_MASKS,
  PILOT_IDS,
  RECONCILED_EXTERIOR_MASKS,
  ALL_RECONCILED_MASKS,
  RECONCILED_IDS,
  REMASTER_MANIFEST_PIN,
  REMASTER_PROVENANCE,
  deriveBaselineMask,
  getSceneMask,
} from "../../city-atlas/atmosphere/pilot-masks.mjs";
import { BASE_GRADES, DISTRICT_PALETTES, resolveSceneGrade } from "../../city-atlas/atmosphere/grades.mjs";
import { WORLD_VARIANTS } from "../../kit/world-director.mjs";

test("V4.1 §4.2 all 94 environments x 6 variants = 564 scene-state entries validate cleanly offline", () => {
  const res = validateSceneStateMatrix();
  assert.equal(res.ok, true, res.errors.join("; "));
  assert.equal(res.scenes, 94);
  assert.equal(res.checkedStates, 564);

  const counts = { city: 0, district: 0, exterior: 0, interior: 0 };
  for (const p of SCENE_CATALOG.list) counts[p.kind]++;
  assert.deepEqual(counts, { city: 1, district: 9, exterior: 42, interior: 42 });

  // Every interior stays honestly marked 'planned' (no fabricated interior coverage)
  const interiors = SCENE_CATALOG.list.filter((p) => p.kind === "interior");
  assert.ok(interiors.every((p) => p.status === "planned"));
});

test("V4.1 §4.1 & §13 privacy boundaries: Titan, Midas, and Continuity are neutral-private-threshold", () => {
  for (const id of ["titan", "midas", "continuity", "interior:titan", "interior:midas", "interior:continuity"]) {
    const p = getSceneProfile(id);
    assert.ok(p, `Missing profile ${id}`);
    assert.equal(p.privacy, "neutral-private-threshold");
    assert.equal(p.defaultAmbience, "off");
    assert.equal(p.maxIntensity, 0);
    assert.deepEqual(p.allowedEffects, []);
    assert.equal(p.audioProfile, "silent");
  }
});

test("All 20 bespoke pilot masks + universal 42-exterior baseline masks are deeply frozen and strictly within logicalSize bounds", () => {
  const expectedPilots = [
    "city",
    "hearth-district",
    "hearth",
    "sanctum",
    "observatory",
    "harbor",
    "odyssey",
    "foundry-quarter",
    "foundry",
    "acropolis",
    "athenaeum",
    "civic-forum",
    "agora",
    "old-town",
    "theatre",
    "kairos",
    "elysium",
    "mythos",
    "kin",
    "bastion",
  ];
  assert.deepEqual([...PILOT_IDS].sort(), [...expectedPilots].sort());

  // Every single one of the 9 districts now has a bespoke pixel-verified pilot mask
  const districts = SCENE_CATALOG.list.filter((p) => p.kind === "district");
  assert.equal(districts.length, 9);
  for (const d of districts) {
    assert.equal(d.status, "active-pilot", `District ${d.id} must be active-pilot`);
    assert.ok(PILOT_MASKS[d.id], `District ${d.id} missing pixel-verified pilot mask`);
  }

  for (const id of expectedPilots) {
    const profile = getSceneProfile(id);
    const mask = PILOT_MASKS[id];
    assert.ok(profile && mask, `Missing pilot ${id}`);
    assert.ok(Object.isFrozen(profile));
    assert.ok(Object.isFrozen(mask));
    assert.ok(Object.isFrozen(mask.panes) && mask.panes.length >= 1);
    assert.ok(Object.isFrozen(mask.candles) && mask.candles.length >= 3);

    const [W, H] = profile.logicalSize;
    assert.ok(mask.depthPlanes && mask.depthPlanes.horizonY > 0 && mask.depthPlanes.horizonY < H, `${id}: invalid depthPlanes.horizonY`);
    assert.ok(mask.depthPlanes.midgroundY > mask.depthPlanes.horizonY && mask.depthPlanes.midgroundY < H, `${id}: invalid depthPlanes.midgroundY`);
    assert.ok(Array.isArray(mask.audioAnchor) && mask.audioAnchor[0] > 0 && mask.audioAnchor[0] < W && mask.audioAnchor[1] > 0 && mask.audioAnchor[1] < H, `${id}: audioAnchor out of bounds`);
    for (const [x, y, r] of mask.candles) {
      assert.ok(x > 0 && x < W && y > 0 && y < H && r > 0, `${id}: candle [${x},${y},${r}] out of bounds ${W}x${H}`);
    }
    for (const [x, y, rx, ry] of mask.foliageZones || []) {
      assert.ok(x >= 0 && x <= W && y >= 0 && y <= H && rx > 0 && ry > 0, `${id}: foliage out of bounds`);
    }
    for (const [x, y, r, rise] of mask.smokeVents || []) {
      assert.ok(x >= 0 && x <= W && y >= 0 && y <= H && r > 0 && rise > 0, `${id}: smokeVent out of bounds`);
    }
    for (const actor of mask.signsOfLife || []) {
      assert.ok(actor.x >= 0 && actor.x <= W && actor.y >= 0 && actor.y <= H, `${id}: signOfLife out of bounds`);
    }
  }

  // All 42 exteriors resolve cleanly: 39 public scenes get pilot or baseline mask, 3 private thresholds return null
  let publicWithMask = 0;
  let privateNull = 0;
  for (const ext of SCENE_CATALOG.list.filter((p) => p.kind === "exterior")) {
    const m = getSceneMask(ext);
    if (ext.privacy === "neutral-private-threshold") {
      assert.equal(m, null, `${ext.id} private threshold must return null mask`);
      assert.equal(deriveBaselineMask(ext), null);
      privateNull++;
    } else {
      assert.ok(m && Object.isFrozen(m) && m.depthPlanes && m.audioAnchor, `${ext.id} missing universal mask`);
      if (m.derivedBaseline) {
        assert.deepEqual(m.panes, [], `${ext.id} derived baseline must not fabricate unverified window panes`);
      }
      publicWithMask++;
    }
  }
  assert.equal(publicWithMask, 39);
  assert.equal(privateNull, 3);
});

test("All 51 published remasters (+ City Overview = 52 plates) are reconciled with verified manifest pin & pixel-bounded masks", () => {
  const manifest = JSON.parse(fs.readFileSync(path.resolve("kit/media/manifest.json"), "utf8"));
  const remasters = manifest.assets.filter((a) => a.id.startsWith("worlds/remaster-"));
  assert.equal(remasters.length, 51);
  const digest = crypto.createHash("sha256").update(JSON.stringify(remasters), "utf8").digest("hex");
  assert.equal(REMASTER_MANIFEST_PIN, "92a9fb69b7756cc6a5f40761fb7372e1d52028dee7e444d13471dc84341daff2");
  assert.equal(digest, REMASTER_MANIFEST_PIN, "REMASTER_MANIFEST_PIN must match exact SHA-256 of 51 remasters");

  // Provenance covers all 51 published remasters (48 public visual masks + 3 neutral-private-threshold gateways)
  assert.equal(Object.keys(REMASTER_PROVENANCE).length, 51);
  assert.equal(Object.keys(RECONCILED_EXTERIOR_MASKS).length, 29);
  assert.equal(RECONCILED_IDS.length, 49, "1 City + 9 Districts + 39 Public Exteriors = 49 reconciled visual masks");

  let publicReconciled = 0;
  let privateNeutral = 0;
  for (const row of remasters) {
    const id = row.atlas.id;
    const prov = REMASTER_PROVENANCE[id];
    assert.ok(prov && prov.remasterId === row.id, `Missing/mismatched provenance for ${id}`);
    const profile = getSceneProfile(id);
    assert.ok(profile, `Missing catalog profile for remaster ${id}`);
    const mask = getSceneMask(profile);
    if (profile.privacy === "neutral-private-threshold") {
      assert.equal(prov.classification, "neutral-private-threshold");
      assert.equal(mask, null, `${id} protected gateway must remain strictly null`);
      privateNeutral++;
    } else {
      assert.equal(prov.classification, "bespoke-visual-mask");
      assert.ok(mask && Object.isFrozen(mask), `${id} must have deeply frozen reconciled mask`);
      assert.notEqual(mask.derivedBaseline, true, `${id} must NOT fall back to unmeasured derivedBaseline`);
      const [W, H] = profile.logicalSize;
      assert.ok(mask.depthPlanes.horizonY > 0 && mask.depthPlanes.horizonY < H, `${id}: invalid horizonY`);
      assert.ok(mask.depthPlanes.midgroundY > mask.depthPlanes.horizonY && mask.depthPlanes.midgroundY < H, `${id}: invalid midgroundY`);
      assert.ok(mask.audioAnchor[0] > 0 && mask.audioAnchor[0] < W && mask.audioAnchor[1] > 0 && mask.audioAnchor[1] < H, `${id}: audioAnchor OOB`);
      assert.ok(Array.isArray(mask.candles) && mask.candles.length >= 1, `${id}: expected at least 1 architectural light anchor`);
      for (const [x, y, r] of mask.candles) {
        assert.ok(x > 0 && x < W && y > 0 && y < H && r > 0, `${id}: candle [${x},${y},${r}] OOB`);
      }
      for (const [x, y, rx, ry] of mask.foliageZones || []) {
        assert.ok(x >= 0 && x <= W && y >= 0 && y <= H && rx > 0 && ry > 0, `${id}: foliage OOB`);
      }
      for (const [x, y, r, rise] of mask.smokeVents || []) {
        assert.ok(x >= 0 && x <= W && y >= 0 && y <= H && r > 0 && rise > 0, `${id}: smokeVent OOB`);
      }
      for (const actor of mask.signsOfLife || []) {
        assert.ok(actor.x >= 0 && actor.x <= W && actor.y >= 0 && actor.y <= H, `${id}: signOfLife OOB`);
      }
      publicReconciled++;
    }
  }
  assert.equal(publicReconciled, 48);
  assert.equal(privateNeutral, 3);
  assert.ok(ALL_RECONCILED_MASKS.city && Object.isFrozen(ALL_RECONCILED_MASKS.city));
});

test("V4.1 §4.2 asset byte budgets: grade presets <= 64 KB and logical hybrid masks well under 56 MB cap", () => {
  const gradesBytes = fs.statSync(path.resolve("city-atlas/atmosphere/grades.mjs")).size;
  const masksBytes = fs.statSync(path.resolve("city-atlas/atmosphere/pilot-masks.mjs")).size;
  const masks51Bytes = fs.statSync(path.resolve("city-atlas/atmosphere/scene-masks-51.mjs")).size;
  const catalogBytes = fs.statSync(path.resolve("city-atlas/atmosphere/catalog.mjs")).size;
  assert.ok(gradesBytes <= 64 * 1024, `grades.mjs ${gradesBytes}B exceeds 64 KB budget`);
  assert.ok(masksBytes + masks51Bytes + catalogBytes <= 512 * 1024, `masks+51+catalog ${masksBytes + masks51Bytes + catalogBytes}B exceeds budget`);

  // Verify district palettes produce distinct nuanced grades rather than identical flat tints
  const obsNight = resolveSceneGrade("sanctum", "night", "night", "winter");
  const foundryNight = resolveSceneGrade("foundry", "night", "night", "winter");
  const harborRain = resolveSceneGrade("harbor", "rain", "dusk", "autumn");
  assert.ok(obsNight.skyStarAlpha > foundryNight.skyStarAlpha, "Observatory/Sanctum must have higher astronomical sky clarity than Foundry");
  assert.ok(harborRain.hazeAlpha > obsNight.hazeAlpha, "Harbor rain must have higher sea fog/haze than clear Sanctum night");
  assert.equal(Object.keys(BASE_GRADES).length, WORLD_VARIANTS.length);
  assert.ok(Object.keys(DISTRICT_PALETTES).length >= 10);
});
