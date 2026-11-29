import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { TOWN_PLATES, selectTownPlate, skyPresetForPlate, effectivePlateMix, createPlateSlot, getSavedPlatePin, setSavedPlatePin } from "../../deck/core/town-plates.js";

test("all 12 painted town plates exist on disk in art/realm/plates/", () => {
  assert.equal(TOWN_PLATES.length, 12);
  for (const p of TOWN_PLATES) {
    const abs = path.join(process.cwd(), "art", "realm", p.file);
    assert.ok(fs.existsSync(abs), `missing ${abs}`);
    assert.ok(fs.statSync(abs).size > 20_000, `plate ${p.id} unexpectedly tiny`);
  }
});

test("selectTownPlate maps every solar phase and WMO weather condition deterministically", () => {
  assert.equal(selectTownPlate({ ph: 0.25 }).id, "dawn");
  assert.equal(selectTownPlate({ ph: 0.50 }).id, "midday");
  assert.equal(selectTownPlate({ ph: 0.69 }).id, "golden");
  assert.equal(selectTownPlate({ ph: 0.77 }).id, "dusk");
  assert.equal(selectTownPlate({ ph: 0.05 }).id, "night");

  assert.equal(selectTownPlate({ ph: 0.50, rain: 0.65 }).id, "rain-day");
  assert.equal(selectTownPlate({ ph: 0.05, rain: 0.65 }).id, "rain-night");
  assert.equal(selectTownPlate({ ph: 0.45, fog: 0.80 }).id, "fog-day");
  assert.equal(selectTownPlate({ ph: 0.04, fog: 0.80 }).id, "fog-night");
  assert.equal(selectTownPlate({ ph: 0.48, snow: 0.70 }).id, "snow-day");
  assert.equal(selectTownPlate({ ph: 0.02, snow: 0.70 }).id, "snow-night");
  assert.equal(selectTownPlate({ ph: 0.50, storm: 0.90, rain: 0.8 }).id, "storm-night");
});

test("manual plate pin overrides sky, provides matching audio/weather preset, and feathers on 6k macro zoom", () => {
  const mem = new Map();
  const st = { getItem: (k) => mem.get(k) || null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  assert.equal(getSavedPlatePin(st), "auto");
  setSavedPlatePin("storm-night", st);
  assert.equal(getSavedPlatePin(st), "storm-night");

  const pinned = selectTownPlate({ ph: 0.50 }, getSavedPlatePin(st));
  assert.equal(pinned.id, "storm-night");
  assert.equal(pinned.pinned, true);
  assert.equal(skyPresetForPlate("storm-night").storm, 1);

  assert.equal(effectivePlateMix(0.82, 1.2, true), 0.82);
  assert.ok(effectivePlateMix(0.82, 4.0, true) < 0.82);
});

test("createPlateSlot enforces <=1 auxiliary plate texture and calls deleteTexture on dispose", () => {
  let created = 0, deleted = 0;
  const mockGl = {
    TEXTURE0: 33984, TEXTURE_2D: 3553, RGBA: 6408, UNSIGNED_BYTE: 5121,
    TEXTURE_MIN_FILTER: 1, TEXTURE_MAG_FILTER: 2, TEXTURE_WRAP_S: 3, TEXTURE_WRAP_T: 4,
    LINEAR: 9729, CLAMP_TO_EDGE: 33071, LINEAR_MIPMAP_LINEAR: 9987,
    createTexture: () => ({ id: ++created }),
    deleteTexture: () => { deleted++; },
    activeTexture() {}, bindTexture() {}, texImage2D() {}, texParameteri() {}, generateMipmap() {}
  };
  const slot = createPlateSlot(mockGl, 4, true);
  assert.equal(slot.activeCount(), 1);
  assert.equal(created, 1);
  slot.upload({ width: 2560, height: 1086 });
  assert.equal(created, 1, "uploading a new condition plate reuses the single texture slot");
  slot.dispose();
  assert.equal(slot.activeCount(), 0);
  assert.equal(deleted, 1);
});
