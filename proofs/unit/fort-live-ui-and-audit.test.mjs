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

test("PR #9 Audit: provisional registry has 21 flagged entries and satire_explicitness defaults to subtle_archetype", () => {
  const audit = auditProvisionalRegistry();
  assert.equal(audit.count, 21, `Expected 21 provisional constants, got ${audit.count}`);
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
