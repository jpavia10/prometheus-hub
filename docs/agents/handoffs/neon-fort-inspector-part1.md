# Neon Handoff — Fort Inspector Part 1 (Checks 1–4)

- **Branch**: `neon/fort-inspector-part1`
- **Base commit**: `68cd586` (`pr-332` / `claude/fort-scale-trial` on top of `origin/main` `e3821f0`) — requires `pillars/mythos/fort/js/ruler.js` from PR #332.
- **Scope**: Drop 1 of the Fort Inspector commission (`tools/fort/inspect/` — Checks 1–4, baseline, and unit/regression tests).
- **Files touched**: **New files only.** Zero changes to `scene.js`, `still.js`, `indoors.js`, `crowd.js`, `homes.js`, `site.js`, `sites.js`, or any economy/raid/simulation constant. No building geometry was modified.

## What Shipped

1. **`tools/fort/inspect/index.mjs` + `runner.mjs` + `esm-loader.mjs`**
   - One-command, browser-free CLI (`node tools/fort/inspect/index.mjs`) that works directly on Node 18, 20, and 22+ (auto-bootstraps the local ESM loader on Node 18 when needed).
   - Flags: `--checks=1-4`, `--types=<csv>`, `--levels=<csv>`, `--out=<report.json>`, `--update-baseline`, `--check-baseline`, `--quiet`.
2. **`tools/fort/inspect/catalog.mjs`**
   - Enumerates all 356 Fort building specs across every building type (levels 1–5) and all 3 detail models (`Mesh(0)`, `Mesh(1)`, `Mesh(2)`), including all 4 required home shape variants (`1room` / `1`, `2room` / `11`, `Lshape` / `11/10`, `2floor` / `2`).
3. **`tools/fort/inspect/geometry-probe.mjs` + `navgrid.mjs`**
   - Instruments `Mesh(detail)` and `insideOf()` without altering any game module.
   - Detects both standard `B.door(w, h)` doors AND **arched / hand-drawn doors** (e.g., `cottage`, `house`, `townhouse`, `chapel`, `library`, `healer`) and **open framed archways** (e.g., `granary`) that `measure-buildings.mjs` reports as `null`.
   - Extracts monotonic ascending stair flights (excluding tables/shelves with legs), upper-floor stair wells, and furniture 2D/3D AABBs for `WAY`-padded walkability flood-fill.
4. **Checks 1–4** (all dimensions imported directly from `pillars/mythos/fort/js/ruler.js` — zero copied numbers):
   - `checks/check1-doors.mjs` (`DOOR, PERSON`): flags `door_too_low`, `door_too_narrow`, `door_missing`.
   - `checks/check2-headroom.mjs` (`HEADROOM, PERSON`): flags `floor_headroom_low` and `stair_step_headroom_low` (accounting for upper-floor stair wells).
   - `checks/check3-stairs.mjs` (`STAIR, WAY`): flags `stair_too_narrow`, `stair_too_steep`, `stair_bottom_landing_blocked`, `stair_top_landing_blocked`, `stair_unreachable`.
   - `checks/check4-walkability.mjs` (`WAY`): flags `entry_blocked`, `room_unreachable`, `walk_to_stair_blocked`.
5. **`tools/fort/inspect/baseline.mjs` + `tools/fort/inspect/baseline.json`**
   - Non-regression baseline captured against `pr-332` (`68cd586`).
   - Fails **only when a fault count gets worse**; fixing buildings always passes cleanly and reports improvements.
6. **`proofs/unit/fort-inspector-checks-1-4.test.mjs`**
   - 12 tests covering deliberately broken examples (caught) and ruler-compliant good examples (passed) for every check (1–4), real hand-drawn/arched door probing, catalog coverage, baseline comparator behavior, and full-catalog baseline non-regression.

## Baseline Snapshot (`pr-332` `68cd586`)

- **Specs inspected**: 356 building specs × 3 detail levels (1,068 meshes + 356 interiors)
- **Runtime**: **12.0s** (budget: `< 5 min`, no browser)
- **Total faults**: **2,432**
  - Check 1 (Doors): **1,458** (`door_too_low`: 752, `door_too_narrow`: 604, `door_missing`: 102)
  - Check 2 (Headroom): **431** (`floor_headroom_low`: 386, `stair_step_headroom_low`: 45)
  - Check 3 (Stairs): **407** (`stair_too_narrow`: 186, `stair_bottom_landing_blocked`: 146, `stair_top_landing_blocked`: 47, `stair_unreachable`: 28)
  - Check 4 (Walkability): **136** (`room_unreachable`: 109, `entry_blocked`: 14, `walk_to_stair_blocked`: 13)

## Verification

- `node tools/fort/inspect/index.mjs --check-baseline` → exit 0 (`12.0s`, 0 regressions).
- `NODE_NO_WARNINGS=1 node --experimental-loader=./tools/fort/inspect/esm-loader.mjs --test proofs/unit/fort-inspector-checks-1-4.test.mjs` → **12 / 12 pass** (`12.4s`).

## Next Drops Ready

- **Drop 2**: Part 1, Checks 5–10 (inside/outside agreement, gaps/floating/coplanar/inverted normals, out-of-bounds ground, 3-LOD outline matching, triangle budget, large flat untextured areas).
- **Drop 3**: Part 2, People in a live busy town (`>= 60s`).
- **Drop 4**: `report.json` + phone-first `report.html` (`384×832`) with worst 20 screenshots + contact sheets.
- **After Inspector**: `growth.js` (`>= 20` medieval ~1300 town plants, pure logic).
