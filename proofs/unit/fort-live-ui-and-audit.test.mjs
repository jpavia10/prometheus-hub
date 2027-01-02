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

test("PR #9 Audit: provisional registry has 49 flagged entries and satire_explicitness defaults to subtle_archetype", () => {
  const audit = auditProvisionalRegistry();
  assert.equal(audit.count, 49, `Expected 49 provisional constants, got ${audit.count}`);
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
  assert.equal(r.opening.phase, "site_selection", "he chooses the clearing first (Joseph, 31 Dec 2026, 20:37)");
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

  /* time passes while he chooses, and nothing happens without him */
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
  const pushed = { kit: [], crew: 0, under: 0, folk: 0 };
  const fakeT = {
    kit: (n) => ({ k: "kit", n }),
    crew: (n) => ({ k: "crew", n }),
    under: { k: "under" },
    push(target) {
      if (target.k === "kit") pushed.kit.push(target.n);
      else if (target.k === "crew") pushed.crew++;
      else if (target.k === "under") pushed.under++;
    },
  };
  const fakeCrowd = {
    realm: r,
    S: { project: () => [100, 100] },
    L: { heightAt: () => 0 },
  };
  /* a town on the map, with the play in it: nobody there while he chooses, all of them once they come */
  const played = { ...flatWorld, refugeeStart: true, entryPoint: [2473, 2483] };
  const walk = new Realm(played);
  fakeCrowd.realm = walk;
  const draw = () => { Object.assign(pushed, { kit: [], crew: 0, under: 0, folk: 0 }); return drawOpeningConvoy(fakeCrowd, fakeT, 1, 1, 1.5, () => { pushed.folk++; }, () => true); };
  walk.step(0.1);
  assert.equal(draw(), true);
  assert.equal(pushed.kit.length + pushed.crew + pushed.folk, 0, "an empty valley while he chooses");
  assert.equal(walk.opening.confirmCampSite(walk.opening.previewSite.x, walk.opening.previewSite.y).ok, true);
  for (let i = 0; i < 50; i++) walk.step(0.1);
  assert.equal(draw(), true);
  assert.deepEqual(pushed.kit.filter(n=>/^camp_(wain|cover|tumbril)$/.test(n)), ["camp_wain","camp_cover","camp_tumbril"], "three distinct wagons");
  assert.equal(pushed.kit.filter(n=>n==="millSpinCampWheel").length, 12, "twelve wheels, turning by themselves");
  /* what is seen on the wagons is what they carry, one by one */
  for (const [kit, n] of [["ys_log", 164], ["ys_beam", 134], ["ys_plank", 163] /* fort217 refined wagon start, Joseph 1 Jan 2027 */, ["p_stone", 74], ["p_iron", 12], ["ys_billet", 20], /* fort227/228: varied food, clothes, blankets, tools: the same 64 things, each for what it is and no longer all of them sacks */ ["camp_sack", 5], ["p_fruit", 2], ["p_pods", 2], ["p_basket", 2], ["p_honey", 3], ["p_cheeses", 3], ["p_smoked", 3], ["p_hams", 2], ["p_clothes", 9], ["p_cloth", 9], ["p_tools", 6], ["p_leaf", 18], ["p_coffer", 1]])
    assert.equal(pushed.kit.filter(k=>k===kit).length, n, kit);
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

test("PR #15 Priority 2: zero invented hh_camp_elders/wrk_camp_feller, no on-demand payday button, no instant +12 Trade Envoy", () => {
  const uiSrc = readFileSync(new URL("../../pillars/mythos/fort/js/fort-live-ui.js", import.meta.url), "utf8");
  assert.doesNotMatch(uiSrc, /hh_camp_elders/, "Invented hh_camp_elders must be removed");
  assert.doesNotMatch(uiSrc, /wrk_camp_feller/, "Invented wrk_camp_feller must be removed");
  assert.doesNotMatch(uiSrc, /Run Batched Payday/, "On-demand payday button must be removed");
  assert.doesNotMatch(uiSrc, /ol\.applyInfluenceAction\(land\.id,\s*"trade_dependence",\s*12\)/, "Instant +12 Trade Envoy must be removed");

  const R = { res: { gold: 120 }, folk: 9, t: 0, originLedger: new OriginLedger() };
  const sys = ensureRealmLiveSystems(R);
  assert.equal(sys.deepEconomy.households.size, 0, "Empty town starts with 0 households");
  assert.equal(sys.deepEconomy.workers.size, 0, "Empty town starts with 0 workers");
});

test("PR #15 Priority 2: physical Trade Envoy requires named person + gold cost + travel time + return, and persists across Realm save/reload + v0 migration", async () => {
  const { Realm, LIVE_SYSTEMS_SCHEMA_VERSION, migrateLiveSystemsSave } = await import("../../pillars/mythos/fort/js/realm.js");
  const w = {
    plot: { x0: 2490, y0: 2490 },
    town: () => [{ id: "h1", type: "house", x: 2500, y: 2500, level: 1 }],
    name: () => 0, bigAt: () => null, stack: () => 0, steps: () => 0,
    h: () => 0, top: () => 0, wet: () => false, steep: () => false,
  };
  const r = new Realm(w);
  assert.equal(r.deepEconomy.households.size, 0);
  assert.equal(r.deepEconomy.workers.size, 0);

  const landId = [...r.otherLands.lands.keys()][0];
  const startGold = r.res.gold;
  const envoy = r.opening.refugees[0];

  /* Dispatch named envoy -> deducts 15g immediately, ZERO instant influence */
  const disp = r.otherLands.dispatchTradeEnvoy({
    landId,
    envoy,
    goldCost: 15,
    baseInfluence: 12,
    store: r.res,
    originLedger: r.originLedger,
    assignmentRegistry: r.assignments,
    day: 0,
  });
  assert.equal(disp.ok, true);
  assert.equal(r.res.gold, startGold - 15);
  assert.equal(r.otherLands.lands.get(landId).influence, 0, "Influence must NOT be granted instantaneously");
  assert.equal(r.otherLands.getBusyEnvoyIds().has(envoy.id), true);

  /* Double-dispatch of busy envoy must fail */
  const dup = r.otherLands.dispatchTradeEnvoy({ landId, envoy, goldCost: 15, store: r.res, day: 0 });
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, "envoy_already_away");

  /* Mutate ratings/oppressor dial and save -> reload round-trip */
  r.devLedger.update({ wealth: 160, population: 18, buildings: 8, upgrades: 0 }, { day: 1, reason: "test" });
  r.oppressorRegime.setExplicitness("pointed_satire");
  const saved = JSON.parse(JSON.stringify(r.save()));
  assert.equal(saved.liveSystemsVersion, LIVE_SYSTEMS_SCHEMA_VERSION);
  assert.ok(saved.liveSystems && saved.liveSystems.otherLands && saved.liveSystems.devLedger);

  const restored = new Realm(w, saved);
  assert.equal(restored.oppressorRegime.explicitness, "pointed_satire");
  assert.equal(restored.devLedger.current.score, r.devLedger.current.score);
  assert.equal(restored.otherLands.getBusyEnvoyIds().has(envoy.id), true, "In-transit envoy must persist across save/reload");

  /* Advance simulation days via Realm.step until envoy arrives and returns */
  const arrivalDay = disp.transit.arrivalDay;
  const returnDay = disp.transit.returnDay;
  restored.t = arrivalDay * 60 - 1;
  restored.step(2);
  assert.ok(restored.otherLands.lands.get(landId).influence > 0, "Influence granted on physical arrival day");
  assert.equal(restored.otherLands.getBusyEnvoyIds().has(envoy.id), true, "Envoy still returning until returnDay");

  restored.t = returnDay * 60 - 1;
  restored.step(2);
  assert.equal(restored.otherLands.getBusyEnvoyIds().has(envoy.id), false, "Envoy returned home on returnDay");

  /* Explicit v0 legacy save migration test */
  const mig = migrateLiveSystemsSave({ v: 1, res: { gold: 90 } });
  assert.equal(mig.version, LIVE_SYSTEMS_SCHEMA_VERSION);
  assert.equal(mig.migratedFrom, 0);
});

test("PR #15 audit: automatic payday actually moves treasury gold; sync prunes demolished houses/unassigned workers", async () => {
  const { Realm, syncDeepEconomy } = await import("../../pillars/mythos/fort/js/realm.js");
  let blocks = [{ id: "h1", type: "house", x: 2500, y: 2500, level: 1 }];
  const w = {
    plot: { x0: 2490, y0: 2490 },
    town: () => blocks,
    name: () => 0, bigAt: () => null, stack: () => 0, steps: () => 0,
    h: () => 0, top: () => 0, wet: () => false, steep: () => false,
  };
  const r = new Realm(w);
  r.opening.markEstablished();
  r.assignments.byPerson.clear(); r.assignments.byBuilding.clear();
  r.assignments.assign("lumber", "refugee_04");
  const goldBefore = r.res.gold;
  r.t = 7 * 60 - 1;
  r.step(2);
  assert.equal(r.deepEconomy.households.size, 1);
  assert.equal(r.deepEconomy.workers.size, 1);
  assert.equal(r.deepEconomy.workers.get("refugee_04").workplaceId, "lumber");
  /* wage 4 out, rent 2 back, tax floor(2*0.1)=0 => treasury -2, household +2 */
  assert.equal(r.res.gold, goldBefore - 2, "payday must move treasury gold");
  assert.equal([...r.deepEconomy.households.values()][0].gold, 2);
  assert.equal(r.deepEconomy.lastPaydayDay, 7);
  /* Demolish house + unassign: household/worker pruned, household gold returns */
  blocks = [];
  r.assignments.unassignPerson("refugee_04");
  syncDeepEconomy(r);
  assert.equal(r.deepEconomy.households.size, 0);
  assert.equal(r.deepEconomy.workers.size, 0);
  assert.equal(r.deepEconomy.treasuryGold, goldBefore, "household gold returns to treasury on prune");
});

test("PR #15 audit: envoy gold records from warehouse ledger location", async () => {
  const { Realm } = await import("../../pillars/mythos/fort/js/realm.js");
  const w = {
    plot: { x0: 2490, y0: 2490 },
    town: () => [],
    name: () => 0, bigAt: () => null, stack: () => 0, steps: () => 0,
    h: () => 0, top: () => 0, wet: () => false, steep: () => false,
  };
  const r = new Realm(w);
  r.originLedger.recordCreation({ commodity: "gold", qty: 100, originType: "starting_wagon", originRef: { eventId: "test" }, location: { kind: "warehouse", id: "main" }, tick: 0 });
  const landId = [...r.otherLands.lands.keys()][0];
  const disp = r.otherLands.dispatchTradeEnvoy({ landId, envoy: r.opening.refugees[0], goldCost: 15, store: r.res, originLedger: r.originLedger, day: 0 });
  assert.equal(disp.ok, true);
  assert.equal(disp.transit.ledgerRecorded, true);
  assert.equal(r.originLedger.locationQty({ kind: "offmap_transit", id: landId }, "gold"), 15);
});
