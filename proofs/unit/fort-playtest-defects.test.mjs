import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { Detail, FIRST } from "../../pillars/mythos/fort/js/detail.js";
import { skyAt } from "../../pillars/mythos/fort/js/sky.js";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { formatRaidOutcomeLine, buildRaidReportData } from "../../pillars/mythos/fort/js/raid-report.js";

const FORT_DIR = path.resolve("pillars/mythos/fort");

function makeTestWorld(blocks = []) {
  const byTile = new Map();
  for (const b of blocks) byTile.set(`${b.x},${b.y}`, b);
  return {
    plot: { x0: 2480, y0: 2480, w: 60, h: 60 },
    town: () => blocks,
    name: (x, y) => byTile.get(`${Math.floor(x)},${Math.floor(y)}`)?.type || "",
    bigAt: () => null,
    stack: (x, y) => (byTile.get(`${Math.floor(x)},${Math.floor(y)}`)?.type === "wall" ? 1 : 0),
    steps: () => 0,
    h: () => 1.0,
    top: () => 4.2,
    climb: () => 2.5,
    wet: () => false,
    steep: () => false,
    grade: () => 2,
  };
}

test("PR #16 Priority 3: Detail auto-drops quality on sustained slow frames (>260ms) while ignoring tab-away (>2500ms)", () => {
  const d = new Detail({ level: FIRST });
  // Tab-away pause should not drop quality
  assert.equal(d.shown(5000, 10000), null);
  assert.equal(d.level, FIRST);

  // Clear initial skip frames then feed 12 severe frames (320ms each — previously dropped by >260ms bug)
  let dropped = null;
  for (let i = 0; i < 30; i++) {
    const res = d.shown(320, 20000 + i * 320);
    if (res !== null) {
      dropped = res;
      break;
    }
  }
  assert.notEqual(dropped, null, "Detail should auto-drop on sustained 320ms frames");
  assert.ok(d.level < FIRST, `Expected level < ${FIRST}, got ${d.level}`);
});

test("PR #16 Priority 3: Dawn readability lifts mist/exposure/sky at 06:06", () => {
  const dawn = skyAt(6.1);
  assert.ok(dawn.mist <= 0.45, `Dawn mist too heavy (${dawn.mist})`);
  assert.ok(dawn.expo >= 0.9, `Dawn exposure too dark (${dawn.expo})`);
  assert.ok(dawn.sky[0] >= 0.45 && dawn.gnd[0] >= 0.2, "Dawn sky/ground luminance should stay readable");
});

test("PR #16 Priority 3: wallDefense exposes definition, gapTiles when open, interiorTiles when closed, and road-through-gate guidance", () => {
  // Open U-shaped wall with gap
  const openBlocks = [
    { id: "h1", type: "house", x: 2500, y: 2500, level: 1 },
    { id: "w1", type: "wall", x: 2498, y: 2498, level: 2 },
    { id: "w2", type: "wall", x: 2499, y: 2498, level: 2 },
    { id: "w3", type: "wall", x: 2500, y: 2498, level: 2 },
    { id: "w4", type: "wall", x: 2501, y: 2498, level: 2 },
    { id: "w5", type: "wall", x: 2502, y: 2498, level: 2 },
    { id: "w6", type: "wall", x: 2498, y: 2499, level: 2 },
    { id: "w7", type: "wall", x: 2498, y: 2500, level: 2 },
    { id: "w8", type: "wall", x: 2498, y: 2501, level: 2 },
    { id: "w9", type: "wall", x: 2498, y: 2502, level: 2 },
  ];
  const R1 = new Realm(makeTestWorld(openBlocks));
  const wd1 = R1.wallDefense();
  assert.ok(wd1.definition.includes("Continuous wall ring"));
  assert.equal(wd1.enclosed, false);
  assert.ok(wd1.gapTiles.length > 0, "Open wall should report gapTiles");

  // Closed 5x5 wall ring with a gate and no road yet
  const ring = [{ id: "h1", type: "house", x: 2500, y: 2500, level: 1 }];
  let wid = 1;
  for (let x = 2498; x <= 2502; x++) {
    for (let y = 2498; y <= 2502; y++) {
      if (x === 2498 || x === 2502 || y === 2498 || y === 2502) {
        if (x === 2500 && y === 2502) ring.push({ id: "g1", type: "gate", x, y, level: 1 });
        else ring.push({ id: `w${wid++}`, type: "wall", x, y, level: 2 });
      }
    }
  }
  const R2 = new Realm(makeTestWorld(ring));
  const wd2 = R2.wallDefense();
  assert.equal(wd2.enclosed, true);
  assert.equal(wd2.functionalGate, true);
  assert.equal(wd2.roadThroughGate, false);
  assert.ok(wd2.roadGuidance.includes("street"), "Should guide player to lay a street through gate");
  assert.ok(wd2.interiorTiles.has("2500,2500"), "Interior house tile must be in interiorTiles");
});

test("PR #16 Priority 3: spearmen never stand on roofs and patrols never walk through buildings", () => {
  const blocks = [{ id: "h1", type: "house", x: 2502, y: 2500, level: 1 }];
  const R = new Realm(makeTestWorld(blocks));
  const spear = R.man("spear", 0, 2502.5, 2500.5);
  spear.up = 1;
  const h = R.high(spear);
  assert.equal(h, 1.0, "Spearman on a building tile must stay at ground height, never lifted onto roof");
  assert.equal(spear.up, 0, "Spearman up flag must clear on building tile");

  // Patrol unit walking from (2501.5, 2500.5) toward blocked building at (2502.5, 2500.5)
  const patroller = R.man("spear", 0, 2501.5, 2500.5);
  patroller.path = [[2502.5, 2500.5, 0]];
  patroller.pi = 0;
  patroller.up = 0;
  const finished = R.walk(patroller, 1.0);
  assert.equal(finished, false);
  assert.equal(patroller.stale, 1, "Patroller hitting a building tile must trigger re-route (stale=1)");
  assert.ok(Math.floor(patroller.x) !== 2502, "Patroller must not step into building tile");
});

test("PR #16 Priority 3: storageCapStatus flags full/halted resources legibly", () => {
  const R = new Realm(makeTestWorld([]));
  R.res.wood = R.cap.wood;
  R.rate.wood = 12;
  const notices = R.storageCapStatus();
  const woodNotice = notices.find((n) => n.resource === "wood");
  assert.ok(woodNotice, "Full wood store must appear in storageCapStatus()");
  assert.equal(woodNotice.full, true);
  assert.equal(woodNotice.halted, true);
  assert.ok(woodNotice.notice.includes("Warehouse"), "Wood cap notice should suggest Warehouse");
});

test("PR #16 Priority 3: raid outcome line is clearly readable", () => {
  const rep = buildRaidReportData(null, { n: 6, down: 6, ran: 0, gold: 24, lost: [], mended: [], hit: [], took: {} });
  const line = formatRaidOutcomeLine(rep);
  assert.ok(line.includes("Raid repelled cleanly"));
  assert.ok(line.includes("6 of 6 raiders killed"));
  assert.ok(line.includes("24 gold recovered"));
});

test("PR #16 Priority 3: CSS/UI/rendering playtest fixes wired cleanly", () => {
  const css = fs.readFileSync(path.join(FORT_DIR, "fort.css"), "utf8");
  assert.ok(css.includes("#toast:not(.on),#toast:empty{pointer-events:none!important;visibility:hidden}"));

  const mainJs = fs.readFileSync(path.join(FORT_DIR, "js/main.js"), "utf8");
  assert.ok(mainJs.includes('if (type === "gate" && s.every((b) => b.type === "wall")) return "";'));
  assert.ok(mainJs.includes("faceNearestMarket("));
  assert.ok(mainJs.includes("Street view could not start. Returned to map."));
  assert.ok(mainJs.includes("wire(); mini(); S.view(); S.frame(0); miniView(); panel();"));

  // Market-facing rotation must happen before footprint selection/validation,
  // never after a spot is chosen (a late turn can swing the footprint unchecked).
  const openGround = mainJs.slice(mainJs.indexOf("function openGround()"));
  const faceAt = openGround.indexOf("faceNearestMarket(cx, cy)");
  const footAt = openGround.indexOf("footFor(piece, rot)");
  assert.ok(faceAt >= 0 && footAt > faceAt, "faceNearestMarket(cx, cy) must precede footFor(piece, rot) in openGround()");
  assert.ok(!openGround.includes("faceNearestMarket(best"), "rotation after selection reintroduces the unchecked-footprint bug");
  // Top-perched toast must stay out of the phone minimap lane (88px map + margins).
  assert.ok(css.includes("body #toast[data-at=top],body[data-plan] #toast.on{left:10px;right:108px"));

  const sceneJs = fs.readFileSync(path.join(FORT_DIR, "js/scene.js"), "utf8");
  assert.ok(sceneJs.includes("new THREE.Vector4(.55, .80, 1, .58)"));
});
