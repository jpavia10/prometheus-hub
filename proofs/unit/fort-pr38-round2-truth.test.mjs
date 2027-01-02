/* PR #38 — Engineering Round 2 Truth Tests:
   1. Carrier/stockpile transport visibility end-to-end
   2. Progression veil thresholds (provisional-config wired)
   3. Raid warning resolution in play & urgent_defense > urgent_clothing priority
*/
import test from "node:test";
import assert from "node:assert/strict";

import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { Haul } from "../../pillars/mythos/fort/js/haul.js";
import { footFor } from "../../pillars/mythos/fort/js/pieces.js";
import { veiledTown, shownInMenu, EARLY, EARLY_CLOTHING } from "../../pillars/mythos/fort/js/menu.js";
import { getProvisional, auditProvisionalRegistry } from "../../pillars/mythos/fort/js/provisional-config.js";
import { MUSTER } from "../../pillars/mythos/fort/js/raid-trial.js";

function flatWorld(types = []) {
  const list = types.map((type, i) => ({
    type,
    id: "b" + i,
    x: 2500 + i * 5,
    y: 2500,
    level: 1,
    rotation: 0,
    foot: footFor(type, 0),
  }));
  return {
    plot: { x0: 2125, y0: 2125 },
    camp: [2495, 2500],
    town: () => list,
    name: () => null,
    stack: () => 0,
    bigAt: () => null,
    get: () => [],
    steps: () => 0,
    h: () => 0,
    top: () => 0,
    wet: () => false,
    steep: () => false,
    grade: () => 4,
    loft: () => 0,
    paved: () => false,
  };
}

test("PR38-1: Carrier/stockpile transport visibility end-to-end — loads leave stockpile on visible carriers along path before arriving at site", () => {
  const w = flatWorld(["warehouse", "house"]);
  const R = new Realm(w, null, 1e12);
  R.res.wood = 200;
  R.res.stone = 200;
  const haul = new Haul(R);
  const siteId = "b1";
  const siteWork = { k: "up", t: 0, T: 100, need: { stone: 20, logs: 12 }, got: {} };
  R.works[siteId] = siteWork;

  // Before any carrier steps, nothing is teleported to the site
  assert.equal(siteWork.got.stone || 0, 0);
  assert.equal(siteWork.got.logs || 0, 0);

  // Step haul until a carrier/cart picks up and carries visible load along a real path
  let sawVisibleCarrier = false;
  let sawDelivery = false;
  for (let i = 0; i < 600; i++) {
    haul.step(0.5);
    const active = haul.hands.filter((h) => (h.st === "carry" || h.st === "go" || h.st === "load") && h.load && Object.keys(h.load).length > 0);
    if (active.length > 0) {
      sawVisibleCarrier = true;
      for (const h of active) {
        assert.ok(Number.isFinite(h.x) && Number.isFinite(h.y), "carrier must have finite world position");
      }
    }
    if ((siteWork.got.stone || 0) > 0 || (siteWork.got.logs || 0) > 0) {
      sawDelivery = true;
      break;
    }
  }
  assert.equal(sawVisibleCarrier, true, "expected visible carrier/cart with active load in haul.hands");
  assert.equal(sawDelivery, true, "expected carried goods to arrive at siteWork.got via transport");
});

test("PR38-2: Progression veil thresholds respect provisional-config (<=12 early only, >12 clothing unveiled, >=25 or townhall lifts veil)", () => {
  const liftFolk = getProvisional("progression.veil_lift_folk");
  const clothFolk = getProvisional("progression.early_clothing_folk");
  assert.equal(liftFolk, 25);
  assert.equal(clothFolk, 12);

  const audit = auditProvisionalRegistry();
  assert.equal(audit.unflaggedCount, 0);

  const small = { free: false, folk: 9, has: {} };
  assert.equal(veiledTown(small), true);
  assert.equal(shownInMenu(small, "house"), true);
  assert.equal(shownInMenu(small, "pasture"), false);
  assert.equal(shownInMenu(small, "bakery"), false);

  const mid = { free: false, folk: 13, has: {} };
  assert.equal(veiledTown(mid), true);
  for (const t of EARLY_CLOTHING) {
    assert.equal(shownInMenu(mid, t), true, `${t} should unveil above folk=${clothFolk}`);
  }
  assert.equal(shownInMenu(mid, "bakery"), false);

  const grown = { free: false, folk: liftFolk, has: {} };
  assert.equal(veiledTown(grown), false);
  assert.equal(shownInMenu(grown, "bakery"), true);

  const hall = { free: false, folk: 8, has: { townhall: 1 } };
  assert.equal(veiledTown(hall), false);
  assert.equal(shownInMenu(hall, "bakery"), true);

  const sandbox = { free: true, folk: 0, has: {} };
  assert.equal(veiledTown(sandbox), false);
  assert.equal(EARLY.has("house"), true);
});

test("PR38-3: Raid warning resolution in play — fires once inside warned().in, clears on arrival, resets on peace or reschedule, and urgent_defense outranks urgent_clothing", () => {
  const R = new Realm(flatWorld(["keep"]), null, 1e12);
  R.peace = false;
  const events = [];
  R.say = (kind, data) => events.push({ kind, data });

  const floor = getProvisional("raids.first_earliest_seconds");
  R.raids();
  assert.equal(R.raid.at, floor + MUSTER);
  assert.ok(!R.raid.said);

  // Enter scout warning window (< 60s before raid.at)
  R.t = R.raid.at - 30;
  R.raids();
  assert.equal(R.raid.said, 1);
  assert.equal(events.filter((e) => e.kind === "scouts").length, 1);

  // Calling again inside window must NOT spam duplicate scout warnings
  R.t = R.raid.at - 15;
  R.raids();
  assert.equal(events.filter((e) => e.kind === "scouts").length, 1);

  // Toggling peace clears raid.said cleanly so future raids re-warn
  R.peace = true;
  R.raids();
  assert.equal(R.raid.said, 0);

  // Turning peace back off re-issues warning once inside window
  R.peace = false;
  R.raids();
  assert.equal(R.raid.said, 1);
  assert.equal(events.filter((e) => e.kind === "scouts").length, 2);

  // If raid.at is pushed out past warning lead, raid.said resets to 0
  R.raid.at = R.t + 500;
  R.raids();
  assert.equal(R.raid.said, 0);

  // When raid arrives, raid.said clears and siege begins
  R.t = R.raid.at;
  R.raids();
  assert.equal(R.raid.said, 0);
  assert.ok(R.siege && R.siege.n >= 2);

  // During active raid with 0 defenders and low clothes, urgent_defense MUST outrank urgent_clothing
  R.folk = 15;
  R.beds = 20;
  R.res.food = 300;
  R.res.clothes = 0;
  R.res.cloth = 0;
  R.men = R.men.filter((m) => m.side); // zero living defenders
  const urg = R.goal();
  assert.equal(urg?.id, "urgent_defense");
});
