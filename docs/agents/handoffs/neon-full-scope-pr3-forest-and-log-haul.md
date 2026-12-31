# Mythos Fort — Full-Scope Pass PR #3: Section 4 Living Forest Ecology & Log-Haul Physics

- **Branch**: `neon/fort-forest-and-log-haul` (stacked cleanly on PR #2 `neon/fort-opening-founding` `c782ca8` -> PR #1 `cb8b4b7`, off `origin/main` `a64f8d1`)
- **Depends On**: PR #1 (`neon-full-scope-pr1-spine-inspectors.patch`) + PR #2 (`neon-full-scope-pr2-opening-founding.patch`)
- **Author**: Neon (incremental PR #3 of Full-Scope Engineering Pass per `docs/agents/handoffs/neon-full-scope-engineering-prompt-20261230.md`)
- **Reviewer / Integrator**: Sebastian (patch exported; not pushed or merged by Neon)
- **Scope**: Section 4 — Living Forest Ecology (mixed species, one-time seeded generation, stump->sapling->young->mature regrowth, seasonal encroachment, build-over-tree clearing tasks, building landscaping registry) + Cheap Fake Physics for Tree-Falling & Rope/Oxen/Log Haul.

---

## 1. What Changed & Why

- **`pillars/mythos/fort/js/forest-ecology.js`** (new):
  - **Species & Ground Variety (`TREE_SPECIES`)**: 5 visually distinct species (`oak`, `pine`, `birch`, `beech`, `cedar`) with crown shape, foliage palette, timber/firewood yields, and matching ground types (`loam`, `pine_needle`, `meadow`, `moss`, `rocky_edge`).
  - **One-Time Deterministic Procedural Forest (`generateInitialForest`)**: seeded PRNG with grove-coherent species clustering and clearing reservation, persisted via `toJSON()` / `fromJSON()` (never regenerated on reload).
  - **Closest-Tree Truth & No Infinite Wood (`selectClosestHarvestableTree`, `fellTree`)**: picks the strictly closest revealed living young/mature tree, transitions felled trees immediately to `stump` (`alive = false`), rejects re-chopping stumps/fog, and records physical `logs` + `firewood` extraction into `OriginLedger` (`originType: "extraction"`). Passes Family 3 & Family 4 with 0 faults.
  - **Build-Over-Tree Clearing Tasks (`requestClearForBuild`, `removeStump`, `markClearingHauled`, `isTileClearForStaging`)**: building over a tree requires `pending_fell` -> `pending_stump_removal` -> `pending_haul_clear` -> `clear_ready` before construction staging can proceed.
  - **Regrowth & Seasonal Encroachment (`advanceDays`, `advanceSeason`)**: stumps regrow through `stump -> sapling -> young -> mature` (`forest.sapling_days`) and unharvested mature trees spread saplings into adjacent open tiles (`forest.encroachment_chance_per_season`).
  - **Landscaping Layer (`VegetationRegistry`)**: buildings declare where plants grow (`ivy`, `flowerbox`, `hedge`, `orchard_row`) and `sinceDay`, growing over seasons cleanly separate from 3D building models.
- **`pillars/mythos/fort/js/log-haul-physics.js`** (new):
  - **`stepTreeFall`**: gravity-accelerated lean, branch sway, damped ground impact bounce, and dust burst trigger.
  - **`stepOxenLogHaul`**: non-rigid rope constraint with catenary sag vs taut tension, log yaw lag and wide swing on turns, rough-ground drag/dust, and oxen strain slowing speed uphill/under load.
- **`proofs/unit/fort-forest-and-log-haul.test.mjs`** (new):
  - 6 unit & inspector proof tests covering seeded mixed-species forest + round-trip, closest-tree & felling conservation (Family 3 & Family 4 = 0 faults), staged build clearing, stump-to-mature regrowth + seasonal encroachment, `VegetationRegistry`, and tree-fall/oxen log-haul fake physics.

---

## 2. Files Touched (100% Additive on Top of PR #2)

- `pillars/mythos/fort/js/forest-ecology.js` (new)
- `pillars/mythos/fort/js/log-haul-physics.js` (new)
- `proofs/unit/fort-forest-and-log-haul.test.mjs` (new)
- `docs/agents/handoffs/neon-full-scope-checklist.md` (updated)
- `docs/agents/handoffs/neon-full-scope-pr3-forest-and-log-haul.md` (new)

---

## 3. Verification (`tested` / `saw live`)

- **Combined Unit & Inspector Suite (`tested`)**:
  - Command: `NODE_NO_WARNINGS=1 node --experimental-loader=./tools/fort/inspect/esm-loader.mjs --test proofs/unit/fort-forest-and-log-haul.test.mjs proofs/unit/fort-opening-founding.test.mjs proofs/unit/fort-spine-and-sim-inspectors.test.mjs`
  - Result: **27 / 27 passed** in 1.83s (6 new PR #3 tests + 7 PR #2 tests + 14 PR #1 tests).
- **Inspector Families Verified (`tested` / `saw live`)**:
  - Family 3 (`inspectHauling` on `ForestEcology`): **0 faults**.
  - Family 4 (`inspectConservation` on felled logs/firewood in `OriginLedger`): **0 faults**.
  - Live `origin/main` 8-family baseline: **45 / 45 PASS** (zero regression).

---

## 4. Provisional Values, Compatibility & Honest Non-Claims

- **Provisional constants**: Uses `forest.sapling_days = 4` and `forest.encroachment_chance_per_season = 0.12` from `provisional-config.js` (`PROVISIONAL — NOT JOSEPH-APPROVED`). No Joseph-locked constants or 512 Argus plates touched.
- **Overlap warnings**: None — 100% new modules; 3D visual/animation finish for tree-falling, oxen/rope rendering, and vegetation plants remains Claude's lane.
- **Browser Screenshots & Worst-5% Frame Times**: **N/A for PR #3** (pure simulation & kinematics contracts; zero DOM/3D render changes). Nothing claimed as `played` on handset.


Sebastian integration note: species yields moved into provisional registry as forest.species_yields (registry total 20, 0 unflagged); season counter persisted so repeated advanceSeason calls do not replay identical RNG. CONTRACT-ONLY: forest/physics modules are not wired into live Realm/rendering; species distinctness and rope/log physics are data/kinematics only, not visible in game yet. No screenshot/worst-frame/handset claim.
