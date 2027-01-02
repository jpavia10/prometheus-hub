import test from "node:test";
import assert from "node:assert/strict";

import { garrisonCounts, GARRISON_LABELS } from "../../pillars/mythos/fort/js/garrison-counts.js";
import { computeArmyDefenseView } from "../../pillars/mythos/fort/js/army-view.js";
import { computeDefenseRating } from "../../pillars/mythos/fort/js/defense-rating.js";
import { computeTownCensus } from "../../pillars/mythos/fort/js/census-view.js";
import { buildRaidReportData } from "../../pillars/mythos/fort/js/raid-report.js";
import { OpeningFoundingController } from "../../pillars/mythos/fort/js/opening-founding.js";

function makeMixedRealm() {
  const men = [
    /* 2 ready soldiers */
    { id: 1, u: "sword", side: 0, hp: 100, max: 100, up: false, beat: true },
    { id: 2, u: "bow", side: 0, hp: 80, max: 80, up: true, beat: false },
    /* 1 wounded soldier at home (not in ward) */
    { id: 3, u: "sword", side: 0, hp: 40, max: 100, inn: false, abroad: false },
    /* 1 soldier in healer's ward */
    { id: 4, u: "spear", side: 0, hp: 50, max: 100, inn: true, abroad: false },
    /* 1 soldier abroad on expedition */
    { id: 5, u: "knight", side: 0, hp: 160, max: 160, inn: false, abroad: true },
    /* 1 dead soldier (excluded) */
    { id: 6, u: "sword", side: 0, hp: 0, max: 100 },
    /* 1 enemy raider (excluded) */
    { id: 7, u: "raider", side: 1, hp: 60, max: 60 },
    /* 2 heroes (Lord Joseph + Captain — kept separate from regular soldiers) */
    { id: 10, u: "lord", side: 0, hp: 200, max: 200 },
    { id: 11, u: "captain", side: 0, hp: 120, max: 160 },
  ];

  const queue = {
    b_barracks: [
      { u: "sword", left: 12 },
      { u: "spear", left: 20 },
    ],
  };

  return {
    t: 600,
    men,
    queue,
    works: {},
    stopped: {},
    res: { wood: 100, stone: 100, food: 200, iron: 40, gold: 150 },
    cap: { wood: 500, stone: 500, food: 700, iron: 200, gold: 500 },
    has: { barracks: 1, healer: 1 },
    beds: 20,
    folk: 12,
    army: 7,
    rooms: [],
    slots: [],
    blocks: () => new Map([["b_barracks", { id: "b_barracks", type: "barracks", level: 1, x: 10, y: 10 }]]),
    w: { town: () => [{ id: "b_barracks", type: "barracks", level: 1, x: 10, y: 10 }] },
    people: {
      L: [],
      age: () => 25,
      name: (p) => p.name || "Settler",
      trade: () => "Worker",
      by: () => null,
      block: () => null,
      mood: 0.8,
    },
    mine() {
      return men.filter((m) => !m.side && m.hp > 0 && m.u !== "lord" && m.u !== "captain");
    },
  };
}

test("PR40 Item 1: garrisonCounts() cleanly separates ready, wounded, ward, abroad, training, and heroes with exact labels", () => {
  const R = makeMixedRealm();
  const gc = garrisonCounts(R);

  assert.equal(gc.ready, 2);
  assert.equal(gc.wounded, 1);
  assert.equal(gc.ward, 1);
  assert.equal(gc.inWard, 1);
  assert.equal(gc.abroad, 1);
  assert.equal(gc.training, 2);
  assert.equal(gc.totalSoldiers, 5);
  assert.equal(gc.ready + gc.wounded + gc.ward + gc.abroad, gc.totalSoldiers);
  assert.equal(gc.heroesTotal, 2);
  assert.equal(gc.heroesReady, 1);
  assert.equal(gc.heroesWounded, 1);
  assert.equal(gc.defenseEligible, 3); /* 2 ready + 1 wounded at home; excludes ward & abroad */
  assert.equal(gc.badge, 5);
  assert.equal(gc.labels.ready, "Ready");
  assert.equal(gc.labels.wounded, "Wounded");
  assert.equal(gc.labels.ward, "In ward");
  assert.equal(gc.labels.abroad, "Abroad");
  assert.equal(gc.labels.training, "In training");
  assert.match(gc.summaryLine, /2 ready/);
  assert.match(gc.summaryLine, /1 wounded/);
  assert.match(gc.summaryLine, /1 in ward/);
  assert.match(gc.summaryLine, /1 abroad/);
  assert.match(gc.summaryLine, /2 in training/);
});

test("PR40 Item 1 acceptance: badge, Army sheet, Defense rating, Town Census, and Raid report all match garrisonCounts()", () => {
  const R = makeMixedRealm();
  const gc = garrisonCounts(R);
  const army = computeArmyDefenseView(R);
  const def = computeDefenseRating(R);
  const census = computeTownCensus(R);
  const raid = buildRaidReportData(R, {
    raidNum: 1,
    won: true,
    n: 4,
    down: 4,
    ran: 0,
    gold: 25,
    lost: [],
    mended: [{ name: "Bram", role: "Spearman" }],
    hit: [],
    took: {},
    wonBack: {},
    at: Date.now(),
  });

  /* Army sheet matches garrisonCounts */
  assert.equal(army.garrison.totalSoldiers, gc.totalSoldiers);
  assert.equal(army.garrison.readySoldiers, gc.ready);
  assert.equal(army.garrison.woundedSoldiers, gc.wounded);
  assert.equal(army.garrison.wardCount, gc.ward);
  assert.equal(army.garrison.abroadCount, gc.abroad);
  assert.equal(army.garrison.trainingCount, gc.training);
  assert.equal(army.garrison.summaryLine, gc.summaryLine);

  /* Defense rating excludes ward and abroad and carries identical garrisonCounts */
  assert.equal(def.garrison.totalSoldiers, gc.totalSoldiers);
  assert.equal(def.garrison.ready, gc.ready);
  assert.equal(def.garrison.ward, gc.ward);
  assert.equal(def.garrison.abroad, gc.abroad);
  const soldiersRow = def.components.find((b) => b.id === "soldiers");
  assert.equal(soldiersRow.count, gc.defenseEligible);

  /* Census matches garrisonCounts */
  assert.equal(census.summary.soldiers, gc.totalSoldiers);
  assert.equal(census.summary.inTraining, gc.training);
  assert.equal(census.summary.garrison.ready, gc.ready);
  assert.equal(census.summary.garrison.ward, gc.ward);
  assert.equal(census.summary.garrison.abroad, gc.abroad);

  /* Acceptance: Raid report garrison matches Army identically */
  assert.ok(raid && raid.garrison);
  assert.equal(raid.garrison.totalSoldiers, army.garrison.totalSoldiers);
  assert.equal(raid.garrison.ready, army.garrison.readySoldiers);
  assert.equal(raid.garrison.wounded, army.garrison.woundedSoldiers);
  assert.equal(raid.garrison.ward, army.garrison.wardCount);
  assert.equal(raid.garrison.abroad, army.garrison.abroadCount);
  assert.equal(raid.garrison.training, army.garrison.trainingCount);
  assert.equal(raid.garrison.summaryLine, army.garrison.summaryLine);
});

test("PR40 Item 6: spare wagons choice ('kept' or 'dismantled') persists across save/reload and never re-offers", () => {
  const ctrl = new OpeningFoundingController();
  ctrl.emptyWagonsToYard();
  ctrl.settle();
  assert.equal(ctrl.phase, "camp_complete");
  assert.equal(ctrl.spareWagonsChoice, null);
  assert.equal(ctrl.hasSpareWagonsOffer(), true);

  /* Case A: player clicks "Keep the wagons" -> persisted across toJSON/fromJSON reload */
  const keepRes = ctrl.keepSpareWagons();
  assert.equal(keepRes.ok, true);
  assert.equal(ctrl.spareWagonsChoice, "kept");
  assert.equal(ctrl.hasSpareWagonsOffer(), false);

  const reloadedKept = OpeningFoundingController.fromJSON(JSON.parse(JSON.stringify(ctrl.toJSON())));
  assert.equal(reloadedKept.spareWagonsChoice, "kept");
  assert.equal(reloadedKept.hasSpareWagonsOffer(), false);
  assert.equal(reloadedKept.summary().spareWagonsChoice, "kept");

  /* Case B: player dismantles both secondary wagons -> persisted as 'dismantled', never re-offered */
  const ctrl2 = new OpeningFoundingController();
  ctrl2.emptyWagonsToYard();
  ctrl2.settle();
  const d1 = ctrl2.dismantleWagon("wagon_2");
  assert.equal(d1.ok, true);
  assert.equal(ctrl2.hasSpareWagonsOffer(), true); /* wagon_3 still available */
  const d2 = ctrl2.dismantleWagon("wagon_3");
  assert.equal(d2.ok, true);
  assert.equal(ctrl2.spareWagonsChoice, "dismantled");
  assert.equal(ctrl2.hasSpareWagonsOffer(), false);

  const reloadedDismantled = OpeningFoundingController.fromJSON(JSON.parse(JSON.stringify(ctrl2.toJSON())));
  assert.equal(reloadedDismantled.spareWagonsChoice, "dismantled");
  assert.equal(reloadedDismantled.hasSpareWagonsOffer(), false);
});
