# Mythos Fort — Full-Scope Pass PR #2: Section 3 Opening (Refugee Arrival & Hybrid Camp Founding)

- **Branch**: `neon/fort-opening-founding` (stacked cleanly on PR #1 `neon/fort-spine-and-inspectors` `cb8b4b7`, off `origin/main` `a64f8d1`)
- **Depends On**: PR #1 (`neon-full-scope-pr1-spine-inspectors.patch`)
- **Author**: Neon (incremental PR #2 of Full-Scope Engineering Pass per `docs/agents/handoffs/neon-full-scope-engineering-prompt-20261230.md`)
- **Reviewer / Integrator**: Sebastian (patch exported; not pushed or merged by Neon)
- **Scope**: Section 3 (Refugee Arrival, Hybrid Founding Clearing Validation, Real-Time Unload & Camp Construction, Living Camp Idle Routines, Strict Post-Camp Objective Chain) + Phone-First Founding & Legacy Archive UI Renderer (`opening-founding-ui.js`)

---

## 1. What Changed & Why

- **`pillars/mythos/fort/js/opening-founding.js`** (new):
  - **Refugee Convoy & Mixed Peoples**: Starts in `convoy_arriving` -> `site_selection` (never zooms into people already standing at a camp with supplies on the ground). Starting population equals the exact bed capacity of 3 starting houses without expansions (`3 × bedsPerStartingHouse`). Mixed peoples (`human`, `elf`, `dwarf`, `halfling`) travel together with data-driven proportions (no hard-coded percentages).
  - **Physical Wagons & Zero Pop-In**: Spawns `getProvisional("opening.starting_wagons")` (default 3) wagons with explicit manifests (`PROVISIONAL_WAGON_TEMPLATES`), recording every single unit in `OriginLedger` (`originType: "starting_wagon"`, location `cart:<wagonId>`).
  - **Hybrid Founding Validation (`evaluateCampSite`, `suggestDefaultCampSite`)**: Validates clearings against `opening.clearing_min_radius`, rejects water/steep/blocked core tiles and cramped sites, computes rough site advantages (flat expansion room, close timber edge, accessible stone outcrop, water nearby), and previews 3×3 camp footprint + 2×2 temporary staging area + 3 wagon parking bays.
  - **Real-Time Unload & Camp Build**: On `confirmCampSite`, wagons path to bays, physically transfer 100% of cargo into `yard:temp_staging` via `OriginLedger`, consume `PROVISIONAL_CAMP_BUILD_COST` into the `construction` sink, and build the camp over `opening.camp_build_seconds` (45s provisional — never instant).
  - **Living Camp Idle Behavior**: When idle or awaiting site selection, refugees rotate visible camp routines (`tend_campfire`, `check_wagon_hitch`, `stack_staging_crates`, `fetch_water_bucket`, `scout_clearing_edge`, `mend_canvas_tarp`) with **zero** unattributed resource production.
  - **Strict Build Gating & Objective Chain (`OPENING_OBJECTIVE_CHAIN`)**: Blocks `lumber`, `sawmill`, and `house` placement until `camp_complete`, then enforces exact order: `found_camp` -> `place_lumber_camp` -> `place_sawmill` -> `build_three_houses` with zero `gift` pop-ins (0 faults under Family 1).
  - **Save/Reload Round-Trip**: Full `toJSON()` / `fromJSON()` preserving phase, wagon manifests, build progress, and `OriginLedger` without double-counting.
- **`pillars/mythos/fort/js/opening-founding-ui.js`** (new):
  - Phone-first (390px) semantic HTML renderer for the Hybrid Founding overlay (`renderFoundingOverlayHTML`) and Core Law 9 Legacy Save Archive Notice (`renderLegacyArchiveNoticeHTML`).
- **`proofs/unit/fort-opening-founding.test.mjs`** (new):
  - 7 unit & inspector proof tests covering convoy start, site validation, real-time unload/conservation (Family 4), living camp idle zero-pop-in (Family 7), strict objective chain (Family 1), mid-unload save/reload round-trip, and phone-first HTML rendering.

---

## 2. Files Touched (100% Additive on Top of PR #1)

- `pillars/mythos/fort/js/opening-founding.js` (new)
- `pillars/mythos/fort/js/opening-founding-ui.js` (new)
- `proofs/unit/fort-opening-founding.test.mjs` (new)
- `docs/agents/handoffs/neon-full-scope-checklist.md` (updated)
- `docs/agents/handoffs/neon-full-scope-pr2-opening-founding.md` (new)

---

## 3. Verification (`tested` / `saw live`)

- **Combined Unit & Inspector Suite (`tested`)**:
  - Command: `NODE_NO_WARNINGS=1 node --experimental-loader=./tools/fort/inspect/esm-loader.mjs --test proofs/unit/fort-opening-founding.test.mjs proofs/unit/fort-spine-and-sim-inspectors.test.mjs`
  - Result: **21 / 21 passed** in 1.67s (7 new PR #2 tests + 14 PR #1 tests).
- **Inspector Families Verified on Opening Slice (`tested`)**:
  - Family 1 (`inspectObjectives` on `OPENING_OBJECTIVE_CHAIN`): **0 faults**.
  - Family 4 (`inspectConservation` on post-founding `OriginLedger`): **0 faults**.
  - Family 7 (`inspectNoPopIn` over 30s living-camp idle horizon): **0 faults**.
- **Existing Live Baseline (`saw live`)**:
  - `origin/main` live 8-family sim baseline remains **45 / 45 PASS** (zero regression).

---

## 4. Provisional Values Used (All Labeled `PROVISIONAL — NOT JOSEPH-APPROVED`)

- From `provisional-config.js`: `opening.starting_wagons = 3`, `opening.camp_build_seconds = 45`, `opening.clearing_min_radius = 4`.
- In `opening-founding.js`: `PROVISIONAL_WAGON_TEMPLATES` (starting wagon capacities & load manifests) and `PROVISIONAL_CAMP_BUILD_COST` (`logs: 10, planks: 16, beams: 6, stone: 8`). All trivially configurable and awaiting Joseph approval after live play.
- Placeholder 3D wagon models are explicitly labeled in `presentationNote` as awaiting Claude/Astra 3D assets.

---

## 5. Compatibility, Overlap Warnings & Honest Non-Claims

- **Joseph-locked constants & 512 Argus plates**: Untouched.
- **Overlap warnings**: None — all new modules; does not yet wire into `realm.js` or `fort.js` DOM boot (that integration hook belongs in PR #3 alongside Core Law 1–5 live `Realm` wiring so Sebastian can review each compartment cleanly).
- **Phone Screenshots & Worst-5% Frame Times (`NOT CLAIMED`)**: Attempted headless `chromium --headless` capture at 390×844 in the sandbox container, which timed out (no dbus/headless display in container). No browser screenshot, worst-5% frame-time measurement, or handset tap-through is claimed for PR #2; Sebastian's local browser/phone verification remains the visual/perf acceptance gate.


Sebastian integration correction: default bedsPerStartingHouse was 4 (population 12), but realm.js BEDS.house = 3 at level 1, so default is now 3 and starting population is 9 = exact capacity of 3 starting houses. CONTRACT-ONLY: this PR does not wire into realm.js/fort.js DOM boot; not playable opening yet, no screenshot/worst-frame claim. Wiring + phone evidence owed in the next compartment.
