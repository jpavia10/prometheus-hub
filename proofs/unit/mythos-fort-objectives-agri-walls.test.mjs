import test from "node:test";
import assert from "node:assert/strict";
import { Realm, GOALS } from "../../pillars/mythos/fort/js/realm.js";
import { Fields } from "../../pillars/mythos/fort/js/fields.js";

function makeWorld(blocks = []) {
  const byCoord = new Map();
  for (const b of blocks) {
    const k = `${b.x},${b.y}`;
    const arr = byCoord.get(k) || [];
    arr.push(b);
    byCoord.set(k, arr);
  }
  return {
    plot: { x0: 2450, y0: 2450, x1: 2550, y1: 2550 },
    town: () => blocks,
    name: () => null,
    bigAt: () => null,
    stack: () => [],
    steps: () => 0,
    h: () => 0,
    top: () => 0,
    wet: () => false,
    steep: () => false,
    get: (x, y) => byCoord.get(`${x},${y}`) || [],
    grade: () => 1,
    loft: () => 0,
  };
}

test("NEON-FIX-05: state-aware objectives override prestige goals during food, housing, and defense emergencies", () => {
  const blocks = [
    { id: "h1", type: "house", x: 2500, y: 2500 },
    { id: "h2", type: "house", x: 2503, y: 2500 },
    { id: "h3", type: "house", x: 2506, y: 2500 },
    { id: "l1", type: "lumber", x: 2510, y: 2500 },
  ];
  const R = new Realm(makeWorld(blocks));
  // Advance progression to a prestige goal (e.g. "keep")
  R.next = GOALS.findIndex((g) => g.id === "keep");
  assert.equal(R.goal().id, "keep", "In stable state, linear progression goal shows");

  // Trigger food emergency
  R.hungry = true;
  const gFood = R.goal();
  assert.equal(gFood.id, "urgent_food");
  assert.equal(gFood.urgent, true);
  assert.equal(gFood.nextGoal, "keep");

  // Clear food emergency, trigger housing emergency (18 folk > beds)
  R.hungry = false;
  R.res.food = 500;
  R.folk = 18;
  assert.equal(R.goal().id, "urgent_housing");

  // Resolve housing, trigger imminent undefended raid
  R.beds = 24;
  R.raid = { at: R.t + 120, n: 1 };
  const gDef = R.goal();
  assert.equal(gDef.id, "urgent_defense");
  assert.equal(gDef.urgent, true);

  // Clear raid threat (and satisfy fort227 clothing/blanket stock for 18 folk) -> returns to keep
  R.raid = { at: R.t + 900, n: 1 };
  R.res.clothes = 30; R.res.cloth = 30;
  assert.equal(R.goal().id, "keep");
});

test("NEON-FIX-07: outdoor crops enter winter dormancy under frost and market passive gold requires actual goods in stock", () => {
  const blocks = [
    { id: "h1", type: "house", x: 2500, y: 2500 },
    { id: "m1", type: "market", x: 2504, y: 2500 },
    { id: "f1", type: "farm", x: 2510, y: 2500 },
    { id: "f2", type: "farm", x: 2511, y: 2500 },
  ];
  const R = new Realm(makeWorld(blocks));
  const F = new Fields(R);
  const field = F.L[0];
  field.ph = "grow";
  field.t = 1;

  // Summer: crop grows normally
  R.chill = 0;
  F.step(60);
  assert.ok(field.t > 1, "Outdoor crop grows in summer");
  assert.equal(field.dormant, false);

  // Winter: outdoor crop pauses growth and marks dormant
  const tWinterStart = field.t;
  R.chill = 1;
  F.step(120);
  assert.equal(field.t, tWinterStart, "Outdoor crop does not grow during winter frost");
  assert.equal(field.dormant, true);
  assert.equal(F.seasonStatus().winter, true);
  assert.equal(F.seasonStatus().dormantFields, 1);

  // Market gold requires actual goods in stock
  R.res.wood = 0; R.res.logs = 0; R.res.beams = 0; R.res.planks = 0;
  R.res.stone = 0; R.res.food = 0; R.res.iron = 0;
  R.census();
  assert.equal(R.rate.gold, 0, "Market generates 0 passive gold when town has zero tradeable goods");

  R.res.wood = 40;
  R.census();
  assert.ok(R.rate.gold > 0, "Market generates gold once actual goods exist in stock");
});

test("NEON-FIX-08: defensive wall and gate objectives require actual enclosure and functional gate placement", () => {
  // 1. 30 wall tiles in a straight line + standalone gate = NOT enclosed, NOT functional gate
  const lineBlocks = [
    { id: "h1", type: "house", x: 2500, y: 2500 },
    ...Array.from({ length: 30 }, (_, i) => ({ id: `w${i}`, type: "wall", x: 2490 + i, y: 2505 })),
    { id: "g1", type: "gate", x: 2500, y: 2510 },
  ];
  const Rline = new Realm(makeWorld(lineBlocks));
  const dLine = Rline.wallDefense();
  assert.equal(dLine.enclosed, false, "Straight wall line does not enclose town");
  assert.equal(dLine.functionalGate, false, "Standalone gate is not functional");
  assert.match(dLine.feedback, /enclose/i);

  const wallGoal = GOALS.find((g) => g.id === "wall");
  const gateGoal = GOALS.find((g) => g.id === "gate");
  assert.equal(Rline.goalNow(wallGoal).done, false, "Wall objective must not complete for unenclosed line");
  assert.equal(Rline.goalNow(gateGoal).done, false, "Gate objective must not complete for standalone gate");
  assert.ok(Rline.goalNow(wallGoal).hint, "Unmet wall objective includes diagnostic feedback hint");

  // 2. Closed 10x10 perimeter (36 wall tiles + 1 gate in perimeter) around house at (2500, 2500)
  const ringBlocks = [{ id: "h1", type: "house", x: 2500, y: 2500 }];
  let wid = 0;
  for (let x = 2495; x <= 2505; x++) {
    ringBlocks.push({ id: `wt${wid++}`, type: "wall", x, y: 2495 });
    if (x === 2500) ringBlocks.push({ id: "g1", type: "gate", x, y: 2505 });
    else ringBlocks.push({ id: `wb${wid++}`, type: "wall", x, y: 2505 });
  }
  for (let y = 2496; y <= 2504; y++) {
    ringBlocks.push({ id: `wl${wid++}`, type: "wall", x: 2495, y });
    ringBlocks.push({ id: `wr${wid++}`, type: "wall", x: 2505, y });
  }
  const open = new Realm(makeWorld(ringBlocks.filter(b=>!(b.x===2503 && b.y===2505))));
  const progress = open.goalNow(wallGoal);
  assert.equal(progress.now, 38);
  assert.equal(progress.done, false);
  assert.equal(progress.closeWall, true);
  assert.match(progress.say, /38 walls built/);
  assert.deepEqual(progress.wallTarget,[2503,2505]);
  assert.equal(open.goalNow(gateGoal).done, false);
  const Rring = new Realm(makeWorld(ringBlocks));
  const dRing = Rring.wallDefense();
  assert.equal(dRing.enclosed, true, "Closed perimeter encloses town house");
  assert.equal(dRing.gateInWall, true, "Gate sits inside wall line");
  assert.equal(dRing.functionalGate, true, "Gate bridges enclosed interior to outside");
  assert.equal(Rring.goalNow(wallGoal).done, true, "Wall objective completes once enclosed with >= 30 walls");
  assert.equal(Rring.goalNow(gateGoal).done, true, "Gate objective completes for functional gate in enclosing wall");
});
