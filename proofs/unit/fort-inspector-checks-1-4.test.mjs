/* Unit and baseline regression tests for Fort Inspector Part 1 (Checks 1–4).
   Every check (1–4) has at least one deliberately broken fixture that it catches
   AND at least one ruler-compliant good fixture that it passes.
   Imports all dimensions directly from pillars/mythos/fort/js/ruler.js. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DOOR, HEADROOM, STAIR, WAY, PERSON } from "../../pillars/mythos/fort/js/ruler.js";
import { enumerateBuildings, HOME_VARIANTS, DETAIL_LEVELS } from "../../tools/fort/inspect/catalog.mjs";
import { probeExterior } from "../../tools/fort/inspect/geometry-probe.mjs";
import { checkDoors } from "../../tools/fort/inspect/checks/check1-doors.mjs";
import { checkHeadroom } from "../../tools/fort/inspect/checks/check2-headroom.mjs";
import { checkStairs } from "../../tools/fort/inspect/checks/check3-stairs.mjs";
import { checkWalkability } from "../../tools/fort/inspect/checks/check4-walkability.mjs";
import { compareBaseline } from "../../tools/fort/inspect/baseline.mjs";
import { runInspector, DEFAULT_BASELINE_PATH } from "../../tools/fort/inspect/runner.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/* Helper: build a ruler-compliant 2-floor interior fixture with 2 ground rooms + stair + upper well */
function makeGoodTwoFloorInterior() {
  const storey = HEADROOM.home + 0.08;
  const base = 0.05;
  const y0 = base + 0.012;
  const y1 = base + storey + 0.012;

  /* 9 compliant steps ascending along +x from x = -0.10 to x = +0.26 */
  const steps = [];
  for (let i = 0; i < 9; i++) {
    const cx = -0.10 + i * STAIR.run;
    const h = STAIR.rise * (i + 1);
    steps.push({ cx: +cx.toFixed(4), cz: -0.35, h: +h.toFixed(4), yTop: +(y0 + h).toFixed(4) });
  }
  const stair = {
    floor: 0,
    x: 0.08,
    y: y0,
    z: -0.35,
    width: STAIR.w + 0.02,
    rise: STAIR.rise,
    run: STAIR.run,
    slope: +(STAIR.rise / STAIR.run).toFixed(3),
    dir: [1, 0],
    bottomPos: [steps[0].cx, -0.35],
    topPos: [steps[steps.length - 1].cx, -0.35],
    steps,
  };

  /* Well on floor 1 directly above the stair flight */
  const well = {
    floor: 1,
    box: {
      x0: steps[0].cx - 0.04,
      x1: steps[steps.length - 1].cx + 0.04,
      y0: y1,
      y1: y1 + 0.10,
      z0: -0.35 - (STAIR.w / 2 + 0.02),
      z1: -0.35 + (STAIR.w / 2 + 0.02),
    },
  };

  /* Two adjacent rooms on floor 0 sharing x = 0.50 wall (partition doorway at z in [-0.085, 0.085]) */
  const room0 = { x0: -0.50, x1: 0.50, z0: -0.50, z1: 0.50, side: [0, 1, 0, 0], doors: [[0, 0, DOOR.home.w]] };
  const room1 = { x0: 0.50, x1: 1.50, z0: -0.50, z1: 0.50, side: [0, 0, 0, 1], doors: [] };
  /* Upper floor room covering both stair arrival and free landing past topPos.x = 0.22 */
  const upperRoom = { x0: -0.50, x1: 0.80, z0: -0.50, z1: 0.50, doors: [] };

  /* Furniture tucked neatly against back-left corner, clear of door, corridor, and landings */
  const bed = { box: { x0: -0.45, x1: -0.25, y0: y0, y1: y0 + 0.12, z0: 0.15, z1: 0.42 } };

  return {
    hasInterior: true,
    floorsCount: 2,
    base,
    storey,
    floors: [
      { floor: 0, yFloor: y0, rooms: [room0, room1], stairs: [stair], wells: [], obstacles: [bed] },
      { floor: 1, yFloor: y1, rooms: [upperRoom], stairs: [], wells: [well], obstacles: [] },
    ],
  };
}

/* ======================== CHECK 1: DOORS ======================== */

test("Check 1 (Doors): passes ruler-compliant standard and arched doors", () => {
  const homeSpec = { id: "good_cottage:1:1room", cls: "home" };
  const civicSpec = { id: "good_chapel:3", cls: "civic" };

  const fHome = checkDoors({
    spec: homeSpec,
    exterior: {
      detail: 0,
      doors: [{ source: "hand-drawn/arch", w: DOOR.home.w + 0.01, h: DOOR.home.h + 0.01, x: 0, y: 0.05, z: 0.4 }],
    },
    hasInterior: true,
  });
  assert.equal(fHome.length, 0, "Compliant home door should pass with zero faults");

  const fCivic = checkDoors({
    spec: civicSpec,
    exterior: {
      detail: 0,
      doors: [{ source: "B.door", w: DOOR.civic.w, h: DOOR.civic.h, x: 0, y: 0.08, z: 0.5 }],
    },
    hasInterior: true,
  });
  assert.equal(fCivic.length, 0, "Compliant civic door should pass with zero faults");
});

test("Check 1 (Doors): catches deliberately low, narrow, and missing doors", () => {
  const spec = { id: "broken_cottage:1:1room", cls: "home" };

  const fLowNarrow = checkDoors({
    spec,
    exterior: {
      detail: 0,
      doors: [{ source: "hand-drawn/arch", w: DOOR.home.w - 0.05, h: PERSON - 0.03, x: 0, y: 0.05, z: 0.4 }],
    },
    hasInterior: true,
  });
  assert.ok(fLowNarrow.some((f) => f.code === "door_too_low" && f.severity === "critical"), "Should catch door shorter than PERSON as critical");
  assert.ok(fLowNarrow.some((f) => f.code === "door_too_narrow"), "Should catch narrow door");

  const fMissing = checkDoors({
    spec,
    exterior: { detail: 0, doors: [] },
    hasInterior: true,
  });
  assert.ok(fMissing.some((f) => f.code === "door_missing"), "Should catch missing door on building with interior");
});

test("Check 1 (Doors): real probe detects arched & hand-drawn doors that B.door misses", () => {
  const specs = enumerateBuildings({ types: ["cottage", "chapel", "library", "healer", "granary"] });
  const targets = ["cottage:1:1room", "chapel:3", "library:1", "healer:3", "granary:1"];
  for (const id of targets) {
    const spec = specs.find((s) => s.id === id);
    assert.ok(spec, `Catalog must include ${id}`);
    const ext = probeExterior(spec, 0);
    assert.ok(ext.doors.length > 0, `probeExterior must detect hand-drawn/arched door on ${id}`);
    assert.ok(
      ext.doors.some((d) => d.source !== "B.door"),
      `${id} door should be detected via hand-drawn/arch or open-archway probe`
    );
  }
});

/* ======================== CHECK 2: HEADROOM ======================== */

test("Check 2 (Headroom): passes ruler-compliant floor and stair-step headroom", () => {
  const spec = { id: "good_home:2:2floor", cls: "home" };
  const interior = makeGoodTwoFloorInterior();
  const exterior = { bounds: { y1: interior.base + interior.storey * 2 + 0.30 } };

  const faults = checkHeadroom({ spec, exterior, interior });
  assert.equal(faults.length, 0, `Expected 0 headroom faults, got: ${JSON.stringify(faults)}`);
});

test("Check 2 (Headroom): catches low floor headroom and low stair-step headroom", () => {
  const spec = { id: "broken_headroom:1:2floor", cls: "home" };
  const interior = makeGoodTwoFloorInterior();
  /* Break 1: lower storey height below HEADROOM.home */
  interior.storey = HEADROOM.home - 0.10;
  /* Break 2: remove upper stair well so top step slams into ceiling slab */
  interior.floors[1].wells = [];
  const exterior = { bounds: { y1: interior.base + interior.storey * 2 + 0.10 } };

  const faults = checkHeadroom({ spec, exterior, interior });
  assert.ok(faults.some((f) => f.code === "floor_headroom_low"), "Should catch low floor headroom");
  assert.ok(faults.some((f) => f.code === "stair_step_headroom_low"), "Should catch low stair-step headroom");
});

/* ======================== CHECK 3: STAIRS ======================== */

test("Check 3 (Stairs): passes ruler-compliant stair width, slope, landings, and reachability", () => {
  const spec = { id: "good_stairs:1:2floor", cls: "home" };
  const interior = makeGoodTwoFloorInterior();

  const faults = checkStairs({ spec, interior });
  assert.equal(faults.length, 0, `Expected 0 stair faults, got: ${JSON.stringify(faults)}`);
});

test("Check 3 (Stairs): catches narrow, steep, blocked-landing, and unreachable stairs", () => {
  const spec = { id: "broken_stairs:1:2floor", cls: "home" };
  const interior = makeGoodTwoFloorInterior();
  const st = interior.floors[0].stairs[0];

  /* Break width and slope */
  st.width = STAIR.w - 0.05;
  st.rise = STAIR.rise * 2.0;
  st.run = STAIR.run * 0.6;
  st.slope = +(st.rise / st.run).toFixed(3);

  /* Block bottom landing (just before bottomPos.x = -0.10 along -x) */
  interior.floors[0].obstacles.push({
    box: { x0: -0.26, x1: -0.12, y0: interior.floors[0].yFloor, y1: interior.floors[0].yFloor + 0.20, z0: -0.45, z1: -0.25 },
  });
  /* Block top landing on upper floor (just past topPos.x = 0.22 along +x) */
  interior.floors[1].obstacles.push({
    box: { x0: 0.24, x1: 0.42, y0: interior.floors[1].yFloor, y1: interior.floors[1].yFloor + 0.20, z0: -0.45, z1: -0.25 },
  });

  const faults = checkStairs({ spec, interior });
  const codes = new Set(faults.map((f) => f.code));
  assert.ok(codes.has("stair_too_narrow"), "Should catch narrow stair");
  assert.ok(codes.has("stair_too_steep"), "Should catch steep stair");
  assert.ok(codes.has("stair_bottom_landing_blocked"), "Should catch blocked bottom landing");
  assert.ok(codes.has("stair_top_landing_blocked"), "Should catch blocked top landing");
  assert.ok(codes.has("stair_unreachable"), "Should catch unreachable stair");
});

/* ======================== CHECK 4: WALKABILITY ======================== */

test("Check 4 (Walkability): passes when person can walk from door to every room and stair", () => {
  const spec = { id: "good_walk:1:2room", cls: "home" };
  const interior = makeGoodTwoFloorInterior();

  const faults = checkWalkability({ spec, interior });
  assert.equal(faults.length, 0, `Expected 0 walkability faults, got: ${JSON.stringify(faults)}`);
});

test("Check 4 (Walkability): catches blocked front entry, unreachable room, and blocked path to stair", () => {
  /* Case A: front door immediately blocked by a chest */
  const intEntry = makeGoodTwoFloorInterior();
  intEntry.floors[0].obstacles.push({
    box: { x0: -0.20, x1: 0.20, y0: intEntry.floors[0].yFloor, y1: intEntry.floors[0].yFloor + 0.20, z0: 0.25, z1: 0.49 },
  });
  const fEntry = checkWalkability({ spec: { id: "blocked_entry:1", cls: "home" }, interior: intEntry });
  assert.ok(fEntry.some((f) => f.code === "entry_blocked"), "Should catch furniture blocking front door");

  /* Case B: interior doorway to room 2 blocked AND corridor to stair blocked */
  const intRooms = makeGoodTwoFloorInterior();
  /* Block partition doorway at x = 0.50, z in [-0.15, 0.15] */
  intRooms.floors[0].obstacles.push({
    box: { x0: 0.35, x1: 0.65, y0: intRooms.floors[0].yFloor, y1: intRooms.floors[0].yFloor + 0.20, z0: -0.18, z1: 0.18 },
  });
  /* Seal off stair strip along z = -0.20 across room0 */
  intRooms.floors[0].obstacles.push({
    box: { x0: -0.49, x1: 0.49, y0: intRooms.floors[0].yFloor, y1: intRooms.floors[0].yFloor + 0.20, z0: -0.24, z1: -0.12 },
  });
  const fRooms = checkWalkability({ spec: { id: "blocked_rooms:1", cls: "home" }, interior: intRooms });
  const codes = new Set(fRooms.map((f) => f.code));
  assert.ok(codes.has("room_unreachable"), "Should catch unreachable second room");
  assert.ok(codes.has("walk_to_stair_blocked"), "Should catch blocked path to stair");
});

/* ======================== CATALOG & BASELINE REGRESSION ======================== */

test("Catalog covers all home variants (1room, 2room, Lshape, 2floor) and all 3 detail levels", () => {
  assert.deepEqual(DETAIL_LEVELS, [0, 1, 2]);
  const specs = enumerateBuildings();
  assert.ok(specs.length >= 200, `Expected full Fort catalog, got ${specs.length} specs`);
  for (const homeType of ["cottage", "house", "townhouse"]) {
    for (const v of HOME_VARIANTS) {
      assert.ok(
        specs.some((s) => s.type === homeType && s.variant === v.id && s.level === 1),
        `Catalog must include ${homeType}:1:${v.id}`
      );
    }
  }
});

test("Baseline comparator passes improvements and fails only when a fault count gets worse", () => {
  const baseline = JSON.parse(fs.readFileSync(DEFAULT_BASELINE_PATH, "utf8"));

  /* Improvement: fixing cottage:1:1room door faults must PASS */
  const improved = structuredClone(baseline);
  improved.totals.byCheck["1"] = Math.max(0, improved.totals.byCheck["1"] - 3);
  improved.totals.totalFaults = Math.max(0, improved.totals.totalFaults - 3);
  improved.byBuilding["cottage:1:1room"].byCode.door_too_low = 0;
  const cmpImproved = compareBaseline(improved, baseline);
  assert.equal(cmpImproved.ok, true, "Fixing faults must pass baseline check");
  assert.ok(cmpImproved.improvements.length > 0, "Should record improvements");

  /* Regression: adding 1 extra fault on any building must FAIL */
  const regressed = structuredClone(baseline);
  regressed.totals.byCheck["1"] += 1;
  regressed.totals.totalFaults += 1;
  regressed.byBuilding["cottage:1:1room"].byCode.door_too_low =
    (regressed.byBuilding["cottage:1:1room"].byCode.door_too_low || 0) + 1;
  const cmpRegressed = compareBaseline(regressed, baseline);
  assert.equal(cmpRegressed.ok, false, "Increasing a fault count must fail baseline check");
  assert.ok(cmpRegressed.regressions.length >= 1, "Should report the regression");
});

test("Full-catalog baseline regression check completes under 5 minutes with zero regressions", () => {
  assert.ok(fs.existsSync(DEFAULT_BASELINE_PATH), "Committed baseline.json must exist");
  const baseline = JSON.parse(fs.readFileSync(DEFAULT_BASELINE_PATH, "utf8"));
  const report = runInspector({ checks: [1, 2, 3, 4] });

  assert.ok(report.durationMs < 5 * 60 * 1000, `Inspector took ${report.durationMs}ms, exceeding 5-minute budget`);
  const cmp = compareBaseline(report.summary, baseline);
  assert.equal(
    cmp.ok,
    true,
    `Baseline regression detected:\n${cmp.regressions.map((r) => r.message).join("\n")}`
  );
});
