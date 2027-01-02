import test from "node:test";
import assert from "node:assert/strict";
import { foundingStores } from "../../pillars/mythos/fort/js/ledger.js";
import { OpeningFoundingController } from "../../pillars/mythos/fort/js/opening-founding.js";

test("town stores take over as soon as the opening ends", () => {
  for (const opening of [undefined, null, { established: true }, { phase: "camp_complete" }]) {
    assert.equal(foundingStores(opening), null);
  }
});

test("founding counts one location at a time using the same commodity groups as the town", () => {
  const opening = {
    phase: "site_selection",
    summary: () => ({
      refugees: Array(9),
      remainingOnWagons: { logs: 4, beams: 5, planks: 8, firewood: 7, iron: 9, stone: 10, gold: 6, beans: 3, food: 2, cheese: 5 },
      stagingTotals: { logs: 1, planks: 1, eggs: 4, tools: 5, clothes: 4 }
    })
  };
  const cargo = { label: "On the wagons", people: 9, res: { wood: 17, stone: 10, food: 5, iron: 9, gold: 6 } };
  assert.deepEqual(foundingStores(opening), cargo);
  opening.phase = "wagons_pathing";
  assert.deepEqual(foundingStores(opening), cargo);
  opening.phase = "unloading_and_building";
  assert.deepEqual(foundingStores(opening), {
    label: "Camp stockpile", people: 9, res: { wood: 2, stone: 0, food: 4, iron: 0, gold: 0 }
  });
});

test("a fresh convoy reports only delivered goods during unloading without advancing the simulation", () => {
  const world = { wet: () => false, steep: () => false, name: () => 0 };
  const opening = new OpeningFoundingController({ world, entryPoint: [2490, 2500] });
  const start = foundingStores(opening);
  assert.equal(start.people, 9);
  assert.ok(start.res.wood > 0);
  assert.ok(opening.confirmCampSite(2500, 2500).ok);
  const yard = { kind: "yard", id: "temp_staging" };
  let partial = false;
  for (let step = 0; step < 600 && opening.phase !== "camp_complete"; step++) {
    opening.step(0.5);
    if (opening.phase !== "unloading_and_building") continue;
    const before = JSON.stringify(opening.toJSON());
    const stock = foundingStores(opening);
    assert.equal(JSON.stringify(opening.toJSON()), before);
    const qty = g => opening.ledger.locationQty(yard, g);
    assert.equal(stock.res.wood, qty("logs") + qty("planks") + qty("beams"));
    assert.equal(stock.res.stone, qty("stone"));
    assert.equal(stock.people, 9);
    if (stock.res.wood > 0 && Object.keys(opening.summary().remainingOnWagons).length) partial = true;
  }
  assert.ok(partial);
  assert.equal(opening.phase, "camp_complete");
  assert.equal(foundingStores(opening), null);
  assert.ok(opening.ledger.checkConservation().ok);
});
