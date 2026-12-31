import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  auditProvisionalRegistry,
  getProvisional,
  PROVISIONAL_STATUS,
} from "../../pillars/mythos/fort/js/provisional-config.js";
import { RECIPE } from "../../pillars/mythos/fort/js/trades.js";
import {
  AGE_THRESHOLDS_1300,
  AGE_THRESHOLDS_1300_META,
} from "../../pillars/mythos/fort/js/realism-1300.js";
import { OppressorRegimeController } from "../../pillars/mythos/fort/js/oppressor-regime.js";
import { OpeningFoundingController } from "../../pillars/mythos/fort/js/opening-founding.js";
import { OriginLedger } from "../../pillars/mythos/fort/js/origin-ledger.js";
import {
  LIVE_UI_CONTRACT_STATUS,
  snapshotRealmDevelopmentInputs,
  computeOpeningObjectivesState,
  ensureRealmLiveSystems,
  createUnlockSplashController,
} from "../../pillars/mythos/fort/js/fort-live-ui.js";

test("PR #9 Audit: provisional registry has 22 flagged entries and satire_explicitness defaults to subtle_archetype", () => {
  const audit = auditProvisionalRegistry();
  assert.equal(audit.count, 22, `Expected 22 provisional constants, got ${audit.count}`);
  assert.equal(audit.unflaggedCount, 0);
  assert.equal(getProvisional("oppressor.satire_explicitness"), "subtle_archetype");
  assert.equal(new OppressorRegimeController().explicitness, "subtle_archetype");
  assert.equal(PROVISIONAL_STATUS, "PROVISIONAL — NOT JOSEPH-APPROVED");
});

test("PR #9 Audit: workshop recipe count is 34 (not 47) and AGE_THRESHOLDS_1300 is marked code-reading finding, not Joseph-locked", () => {
  const recipeCount = Object.keys(RECIPE).length;
  assert.equal(recipeCount, 34, `Expected 34 workshop recipes in trades.js, got ${recipeCount}`);
  assert.equal(LIVE_UI_CONTRACT_STATUS.workshopRecipeCount, 34);
  assert.deepEqual(AGE_THRESHOLDS_1300, { work: 14, soldier: 16, marriage: 18 });
  assert.equal(AGE_THRESHOLDS_1300_META.source, "code_reading_finding_not_joseph_locked");
  assert.equal(AGE_THRESHOLDS_1300_META.josephLocked, false);
  assert.equal(LIVE_UI_CONTRACT_STATUS.envoyWagon3DRenderer, "contract_layer_not_3d_rendered");
  assert.equal(LIVE_UI_CONTRACT_STATUS.forestPhysics3DRenderer, "contract_layer_not_3d_rendered");
});

test("Section 14 Live UI: opening objectives progress cleanly from found_camp -> lumber -> sawmill -> 3 houses", () => {
  const ledger = new OriginLedger();
  const flatWorld = { wet: () => false, steep: () => false, name: () => 0 };
  const opening = new OpeningFoundingController({ world: flatWorld, ledger });
  const R = { opening, res: { gold: 100 }, folk: 9, t: 0, originLedger: ledger };

  let objs = computeOpeningObjectivesState(R, []);
  assert.equal(objs[0].id, "found_camp");
  assert.equal(objs[0].done, false);

  opening.arriveAtClearingEdge();
  assert.equal(opening.confirmCampSite(2500, 2500).ok, true);
  for (let i = 0; i < 120 && opening.phase !== 'camp_complete'; i++) opening.step(2);
  assert.equal(opening.phase, "camp_complete");

  objs = computeOpeningObjectivesState(R, []);
  assert.equal(objs[0].done, true);
  assert.equal(objs[1].done, false);

  const blocks = [
    { type: "lumber", level: 1 },
    { type: "sawmill", level: 1 },
    { type: "house", level: 1 },
    { type: "house", level: 2 },
    { type: "house", level: 1 },
  ];
  objs = computeOpeningObjectivesState(R, blocks);
  assert.equal(objs.every((o) => o.done), true);
  assert.equal(objs[3].current, 3);
  assert.equal(objs[3].target, 3);

  const devInputs = snapshotRealmDevelopmentInputs(R, blocks);
  assert.deepEqual(devInputs, { wealth: 100, population: 9, buildings: 5, upgrades: 1 });
});

test("Section 14 Live UI: ensureRealmLiveSystems attaches controllers with subtle_archetype default", () => {
  const R = { res: { gold: 120 }, folk: 9, t: 0, originLedger: new OriginLedger() };
  const sys = ensureRealmLiveSystems(R);
  assert.ok(sys.devLedger);
  assert.ok(sys.unlockRegistry);
  assert.ok(sys.kingAttention);
  assert.equal(sys.oppressorRegime.explicitness, "subtle_archetype");
  assert.ok(sys.deepEconomy);
  assert.ok(sys.otherLands);
  assert.equal(sys.otherLands.lands.size, 4);
});

test("Section 14 Live UI: non-pausing unlock splash sets pausesSimulation=false and deduplicates by id", () => {
  const fakeHost = {
    id: "fort-unlock-splash",
    dataset: {},
    hidden: true,
    innerHTML: "",
    classList: {
      set: new Set(),
      add(c) { this.set.add(c); },
      remove(c) { this.set.delete(c); },
    },
    querySelector() { return null; },
  };
  const fakeDoc = {
    getElementById(id) { return id === "fort-unlock-splash" ? fakeHost : null; },
  };
  const splash = createUnlockSplashController({ doc: fakeDoc });
  const first = splash.show({ id: "lumber_first", title: "Lumber Camp Unlocked", detail: "Keep going." });
  const dup = splash.show({ id: "lumber_first", title: "Lumber Camp Unlocked", detail: "Keep going." });
  assert.equal(first, true);
  assert.equal(dup, false);
  assert.equal(fakeHost.dataset.pausesSimulation, "false");
  assert.equal(fakeHost.hidden, false);
  assert.match(fakeHost.innerHTML, /Lumber Camp Unlocked/);
  splash.hide();
  assert.equal(fakeHost.hidden, true);
});

test("Section 14 Live UI: index.html, main.js, and hud-phone.css carry live wiring & phone #store-pop fix", () => {
  const html = readFileSync(new URL("../../pillars/mythos/fort/index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../../pillars/mythos/fort/hud-phone.css", import.meta.url), "utf8");
  const mainJs = readFileSync(new URL("../../pillars/mythos/fort/js/main.js", import.meta.url), "utf8");

  assert.match(html, /id="fort-realm-btn"/);
  assert.match(html, /id="fort-opening-host"/);
  assert.match(html, /id="fort-unlock-splash"[^>]*data-pauses-simulation="false"/);

  assert.match(css, /#store-pop\s*\{[\s\S]*max-width:\s*calc\(100vw - 116px\)/);
  assert.match(css, /\.fort-opening-host/);
  assert.match(css, /\.fort-unlock-splash/);

  assert.match(mainJs, /import\s*\{\s*installFortLiveUI\s*\}\s*from\s*"\.\/fort-live-ui\.js"/);
  assert.match(mainJs, /installFortLiveUI\(/);
  assert.match(mainJs, /openTownHall:/);
  assert.match(mainJs, /openEconomy:/);
  assert.match(mainJs, /openInfluence:/);
  assert.match(mainJs, /openNewTown:/);
});

import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import * as CAMP from "../../pillars/mythos/fort/js/camp.js";
import { drawOpeningConvoy } from "../../pillars/mythos/fort/js/opening-arrival-gl.js";

test("PR #14 Priority 1: three populations reconciled to 9 named settlers with zero phantom production", () => {
  assert.equal(CAMP.FOLK.length, 9, "camp.js drawn folk must match 9 founding settlers");
  assert.equal(CAMP.WALKS.length, 0, "zero phantom log-chopping walkers in camp.js");
  assert.equal(CAMP.WAGONS.length, 3, "camp.js must match 3 opening wagons");

  const flatWorld = {
    plot: { x0: 2125, y0: 2125 },
    list: [],
    town: () => flatWorld.list,
    name: () => 0,
    bigAt: () => null,
    stack: () => 0,
    steps: () => 0,
    h: () => 0,
    top: () => 0,
    wet: () => false,
    steep: () => false,
  };
  const r = new Realm(flatWorld);
  assert.equal(r.baseCampBeds, 9);
  assert.equal(r.opening.startingPopulation, 9);
  assert.equal(r.opening.established, false);
  assert.equal(r.opening.phase, "convoy_arriving");
  /* Zero phantom working beds or production before camp is founded */
  assert.equal(r.beds, 0);
  assert.equal(r.folk, 0);
  assert.equal(r.rate.wood, 0);
  assert.equal(r.rate.stone, 0);
  assert.equal(r.rate.food, 0);

  /* Named settlers with origin & live assignments */
  assert.equal(r.opening.refugees.length, 9);
  for (const ref of r.opening.refugees) {
    assert.ok(ref.name && ref.name.length > 1);
    assert.equal(ref.origin, "refugee_convoy");
    assert.ok(ref.assignment);
    assert.equal(r.assignments.byPerson.get(ref.id)?.buildingId, ref.assignment);
  }
});

test("PR #14 Priority 1: playable real-time founding via Realm.step(dt), established saves hide HUD, and save/reload persists opening", () => {
  const flatWorld = {
    plot: { x0: 2125, y0: 2125 },
    list: [],
    town: () => flatWorld.list,
    name: () => 0,
    bigAt: () => null,
    stack: () => 0,
    steps: () => 0,
    h: () => 0,
    top: () => 0,
    wet: () => false,
    steep: () => false,
  };
  const r = new Realm(flatWorld);

  /* Real-time convoy arrival -> site_selection */
  for (let i = 0; i < 30; i++) r.step(0.1);
  assert.equal(r.opening.phase, "site_selection");

  /* Player previews & confirms validated clearing on map */
  const preview = r.opening.previewCampSite(2512, 2508);
  assert.equal(preview.valid, true);
  const conf = r.opening.confirmCampSite(2512, 2508);
  assert.equal(conf.ok, true);
  assert.equal(r.opening.phase, "wagons_pathing");

  /* Save/reload mid-opening preserves exact phase & selectedSite */
  const midSave = JSON.parse(JSON.stringify(r.save()));
  const restored = new Realm(flatWorld, midSave);
  assert.equal(restored.opening.phase, "wagons_pathing");
  assert.equal(restored.opening.selectedSite.x, 2512);
  assert.equal(restored.opening.selectedSite.y, 2508);
  assert.equal(restored.opening.established, false);

  /* Step real time until wagons path, unload, and finish building camp */
  for (let i = 0; i < 1200 && restored.opening.phase !== "camp_complete"; i++) restored.step(0.1);
  assert.equal(restored.opening.phase, "camp_complete");
  assert.equal(restored.beds, 9);
  assert.equal(restored.folk, 9);
  assert.equal(restored.rate.wood, 0, "still zero phantom wood before a Lumber Camp stands");
  assert.deepEqual(CAMP.campOrigin(restored.opening), [2512.5, 2508.5]);

  /* Established save (with existing buildings and no opening payload) marks established=true */
  const estWorld = { ...flatWorld, list: [{ id: "h1", type: "house", x: 2500, y: 2500, level: 1 }] };
  estWorld.town = () => estWorld.list;
  const legacySave = { v: 1, t: 400, deeds: 3, res: { wood: 200, stone: 100, food: 300, iron: 20, gold: 50 } };
  const estRealm = new Realm(estWorld, legacySave);
  assert.equal(estRealm.opening.established, true);
  assert.equal(estRealm.opening.phase, "camp_complete");

  /* 3D opening convoy renderer emits wagon, horse, settler, and preview draw calls */
  const pushed = { kit: 0, crew: 0, under: 0, folk: 0 };
  const fakeT = {
    kit: (n) => ({ k: "kit", n }),
    crew: (n) => ({ k: "crew", n }),
    under: { k: "under" },
    push(target) {
      if (target.k === "kit") pushed.kit++;
      else if (target.k === "crew") pushed.crew++;
      else if (target.k === "under") pushed.under++;
    },
  };
  const fakeCrowd = {
    realm: r,
    S: { project: () => [100, 100] },
    L: { heightAt: () => 0 },
  };
  const drew = drawOpeningConvoy(fakeCrowd, fakeT, 1, 1, 1.5, () => { pushed.folk++; }, () => true);
  assert.equal(drew, true);
  assert.equal(pushed.kit, 3, "3 opening wagons drawn in 3D");
  assert.equal(pushed.crew, 6, "6 pulling horses drawn in 3D");
  assert.equal(pushed.folk, 9, "all 9 named founding refugees drawn in 3D");

  /* Verify Advance +15s cheat button is completely gone from fort-live-ui.js */
  const liveUiSrc = readFileSync(new URL("../../pillars/mythos/fort/js/fort-live-ui.js", import.meta.url), "utf8");
  assert.doesNotMatch(liveUiSrc, /Advance Camp Build/);
  assert.doesNotMatch(liveUiSrc, /step_build/);
});

test("Ruling 4: snapshotRealmDevelopmentInputs counts ONLY real buildings (excludes walls, roads, fences, decor)", () => {
  const realBuildings = [
    { type: "townhall", level: 1 },
    { type: "lumber", level: 1 },
    { type: "sawmill", level: 1 },
    { type: "granary", level: 1 },
    { type: "market", level: 1 },
    { type: "house", level: 1 },
    { type: "house", level: 1 },
    { type: "house", level: 1 },
    { type: "house", level: 1 },
    { type: "house", level: 1 },
  ];
  const wallsAndRoads = [
    ...Array.from({ length: 46 }, () => ({ type: "wall", level: 1 })),
    ...Array.from({ length: 20 }, () => ({ type: "road", level: 1 })),
    { type: "gate", level: 1 },
    { type: "fence", level: 1 },
    { type: "torch", level: 1 },
  ];
  const R = { res: { gold: 160 }, folk: 34 };
  const inputs = snapshotRealmDevelopmentInputs(R, [...realBuildings, ...wallsAndRoads]);
  assert.deepEqual(inputs, { wealth: 160, population: 34, buildings: 10, upgrades: 0 });
});
