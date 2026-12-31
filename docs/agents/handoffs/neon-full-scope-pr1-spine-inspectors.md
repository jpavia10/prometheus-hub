# Mythos Fort — Full-Scope Pass PR #1: Engineering Spine & Inspectors Beyond Buildings

- **Branch**: `neon/fort-spine-and-inspectors` (off `origin/main` `a64f8d1`)
- **Author**: Neon (incremental PR #1 of Full-Scope Engineering Pass per `docs/agents/handoffs/neon-full-scope-engineering-prompt-20261230.md`)
- **Reviewer / Integrator**: Sebastian (patch exported; not pushed or merged by Neon)
- **Scope**: Section 1 (Engineering Spine Foundations) + Section 2 (Inspectors Beyond Buildings, Families 1–8 + CLI + Baseline + Unit/Regression Tests) + Running 17-Section Scope Checklist

---

## 1. What Changed & Why

### Section 1 — Engineering Spine (`pillars/mythos/fort/js/`)
1. **`provisional-config.js`** (Core Law 8): Single auditable registry for all 17 proposed/invented constants across the full-scope pass. Every entry is explicitly tagged `PROVISIONAL — NOT JOSEPH-APPROVED` with its unit, section, and the exact Joseph decision it awaits. Includes `getProvisional`, `describeProvisional`, `listProvisional`, `withProvisionalOverrides`, and `auditProvisionalRegistry`.
2. **`origin-ledger.js`** (Core Laws 1–3): `OriginLedger` tracking creation (`originType`, `originRef`), location transfers, and named consumption sinks across all physical locations (`internal_store`, `yard`, `carrier`, `cart`, `warehouse`, `household`, `construction_site`, `offmap_transit`, `treasury`). Enforces `created - consumed === sum(all current locations)`, catches unattributed production, over-capacity stores, and external world pop-ins, with full JSON round-trip.
3. **`save-archive.js`** (Core Law 9): Explicit schema versioning (`FORT_SAVE_SCHEMA_VERSION = 2`, `FORT_MIN_COMPATIBLE_VERSION = 2`), `classifySave`, non-mutating read-only `archiveLegacyTown`, and `buildIncompatibilityNotice` (`start_fresh`, `view_archive`, `export_archive`). Guarantees incompatible old towns are archived read-only and never silently deleted, corrupted, or reset.
4. **`assignment-contract.js`** (Core Law 4): `AssignmentRegistry` enforcing explicit `buildingId <-> personId` assignments, immediate vacancy on `onWorkerDeath`, idle-pool fallback on `onBuildingHalted`, and finish-current-trip-then-return semantics on `onBuildingResumed` / `completeFallbackTrip`, with JSON round-trip.

### Section 2 — Inspectors Beyond Buildings (`tools/fort/inspect/sim/`)
- **Zero-flag CLI**: `node tools/fort/inspect/sim/index.mjs [--families=1-8] [--horizon=180] [--update-baseline] [--check-baseline] [--json] [--out=...]` (auto-bootstraps `../esm-loader.mjs` on Node 18+).
- **8 Inspector Families**:
  1. `family1-objectives.mjs` — Audits `GOALS` predicates using `Realm.goalNow`'s `(R.has, R)` signature, catches duplicate IDs, vacuous empty-town completion, missing/throwing predicates, and Core Law 2 `gift` pop-ins.
  2. `family2-production.mjs` — Reproduces live zero-worker producer output (Core Law 1), internal-storage halt at cap & resume (Core Law 5), and blocked-worker fallback semantics (Core Law 4).
  3. `family3-hauling.mjs` — Checks closest-resource targeting, chopping empty air, resource-from-fog, felled-tree removal, and automatic hauling boot-up on live `Realm` + `Haul`.
  4. `family4-conservation.mjs` — Checks `OriginLedger` conservation, panel over-capacity honesty, and rate-vs-halted panel contradictions against live `buildingInventoryData`.
  5. `family5-raids.mjs` — Checks `defense-rating.js` dev-gating, villager non-combatant rule, off-duty soldier arm-first rule, proximity-vs-defense garrison scoring, and dead-worker assignment vacancy.
  6. `family6-save-reload.mjs` — Multi-state round-trip across 4 states: fresh town, mid-production (20s stepped), mid-haul in-flight cargo + `fallback_on_trip` assignment state, and legacy v1 archive contract.
  7. `family7-no-popin.mjs` — 180s live `Realm` horizon checking every positive resource/gold/population delta against visible-origin `OriginLedger` attribution (Core Laws 2–3).
  8. `family8-ratings-unlocks.mjs` — Development Rating formula & non-monotonic drop check, unlock gate enforcement, king attention minimum gate, and `auditProvisionalRegistry()`.
- **Non-Regression Baseline (`baseline.mjs` + `baseline.json`)**: Captures live `origin/main` fault counts and fails only when fault counts or fault codes regress (allowing steady burn-down toward 0 in subsequent PRs).

---

## 2. Files Touched (100% Additive)

- `pillars/mythos/fort/js/provisional-config.js` (new)
- `pillars/mythos/fort/js/origin-ledger.js` (new)
- `pillars/mythos/fort/js/save-archive.js` (new)
- `pillars/mythos/fort/js/assignment-contract.js` (new)
- `tools/fort/inspect/sim/harness.mjs` (new)
- `tools/fort/inspect/sim/families/family1-objectives.mjs` (new)
- `tools/fort/inspect/sim/families/family2-production.mjs` (new)
- `tools/fort/inspect/sim/families/family3-hauling.mjs` (new)
- `tools/fort/inspect/sim/families/family4-conservation.mjs` (new)
- `tools/fort/inspect/sim/families/family5-raids.mjs` (new)
- `tools/fort/inspect/sim/families/family6-save-reload.mjs` (new)
- `tools/fort/inspect/sim/families/family7-no-popin.mjs` (new)
- `tools/fort/inspect/sim/families/family8-ratings-unlocks.mjs` (new)
- `tools/fort/inspect/sim/baseline.mjs` (new)
- `tools/fort/inspect/sim/baseline.json` (new)
- `tools/fort/inspect/sim/runner.mjs` (new)
- `tools/fort/inspect/sim/index.mjs` (new)
- `proofs/unit/fort-spine-and-sim-inspectors.test.mjs` (new)
- `docs/agents/handoffs/neon-full-scope-checklist.md` (new)
- `docs/agents/handoffs/neon-full-scope-pr1-spine-inspectors.md` (new)

---

## 3. Verification & Live Baseline Results (`tested` / `saw live`)

- **Unit & Baseline Regression Suite (`tested`)**:
  - Command: `NODE_NO_WARNINGS=1 node --experimental-loader=./tools/fort/inspect/esm-loader.mjs --test proofs/unit/fort-spine-and-sim-inspectors.test.mjs`
  - Result: **14 / 14 passed** in 967ms (covers all 4 spine contracts, broken+compliant fixtures for all 8 inspector families, baseline comparator, and live non-regression against `baseline.json`).
- **Live 8-Family Sim Inspector on `origin/main` `a64f8d1` (`saw live`)**:
  - Command: `node tools/fort/inspect/sim/index.mjs --check-baseline`
  - Runtime: **596ms** (horizon = 180s)
  - Baseline check: **PASS** (`baseline=45, current=45, delta=0`)
  - Exact live faults uncovered on `origin/main`:
    - **Family 1 (`objective_chain`)**: **39 medium** (`objective_gift_pop_in`) — all 39 `GOALS` in `realm.js` grant direct resource gifts (`wood, stone, food, iron, gold`) without visible arrival/origin events (Core Law 2).
    - **Family 2 (`production_halt_resume`)**: **2 critical** (`output_without_worker`) — live reproduction of Joseph's named Core Law 1 defect: with quarry + lumber + sawmill + warehouse and **zero homes/workers**, `planks` accrued `+3.000` and `stone` accrued `+6.000` over 60s.
    - **Family 7 (`no_pop_in_horizon`)**: **4 critical** (`unattributed_horizon_delta`) — over 180s live sim, `logs (+7.708)`, `beams (+54.217)`, `planks (+49.154)`, and `stone (+46.806)` accrued without visible-origin `OriginLedger` attribution (Core Laws 2–3).
    - **Families 3, 4, 5, 6, 8**: **0 faults**.

---

## 4. Provisional Constants Enumerated (17 total, 0 unflagged)

Every entry below is marked `PROVISIONAL — NOT JOSEPH-APPROVED` in `pillars/mythos/fort/js/provisional-config.js`:

| Section | Key | Provisional Value | Unit | Awaits Joseph Decision |
|---|---|---|---|---|
| Section 3 | `opening.starting_wagons` | `3` | wagons | Starting wagon count & capacities after playable opening slice |
| Section 3 | `opening.camp_build_seconds` | `45` | seconds | Real-time camp construction pacing |
| Section 3 | `opening.clearing_min_radius` | `4` | tiles | Minimum validated clearing size for camp + staging + 3 houses |
| Section 4 | `forest.sapling_days` | `4` | game_days | Forest regrowth pace (stump -> sapling -> young -> mature) |
| Section 4 | `forest.encroachment_chance_per_season` | `0.12` | probability | Forest expansion aggressiveness near roads/farms/town edges |
| Section 6 | `ratings.dev_weight_wealth` | `0.05` | score_per_gold | Visible Development Rating formula weights |
| Section 6 | `ratings.dev_weight_population` | `10` | score_per_person | Visible Development Rating formula weights |
| Section 6 | `ratings.dev_weight_building` | `15` | score_per_building | Visible Development Rating formula weights |
| Section 6 | `ratings.dev_weight_upgrade` | `20` | score_per_upgrade_level | Visible Development Rating formula weights |
| Section 6 | `ratings.king_attention_min_dev` | `250` | dev_score | When oppressor/king first notices the town |
| Section 8 | `raids.garrison_defense_weight` | `1.8` | weight | Proximity vs defensive-quality weighting during villager garrisoning |
| Section 8 | `raids.celestial_judgment_cooldown_sec` | `300` | seconds | Celestial Judgment Seven Elements initiator, beam effect, cooldown |
| Section 9 | `economy.payday_interval_days` | `7` | game_days | Batched payday cadence |
| Section 9 | `economy.arrears_morale_penalty` | `8` | morale_points | Unpaid-wage arrears severity |
| Section 10 | `influence.stage_thresholds` | `{contact:0, trade:20, friendly:45, alliance:70, protectorate:90, vassal:115}` | influence_points | Inter-land influence progression stages |
| Section 11 | `realism.early_grace_dev_threshold` | `180` | dev_score | Early-game forgiving grace threshold for 1300 harsher realities |
| Section 15 | `progression.locked_display_mode` | `"hidden_with_next_hint"` | enum | Completely hidden vs next-horizon hint vs silhouette/teaser |

---

## 5. Compatibility, Overlap Warnings & Honest Non-Claims

- **Joseph-locked constants**: Untouched (base food cap `700`; hand caps `stone 2`, `beams never`, `planks 4`, `gold 200`; carrying capacities).
- **Saves & 512 Argus plates**: Untouched; no existing game module modified.
- **Overlap warnings**: None — all 20 files are brand new additions; zero merge conflicts expected with Claude, Astra, or Duet.
- **Browser / Phone Screenshots & Worst-5% Frame Times**: **N/A for PR #1** (pure logic contracts + headless Node simulation inspectors; zero UI/render/DOM changes). Phone-width before/after captures and worst-5% frame-time metrics will be attached starting with PR #2 (Section 3 Opening Vertical Slice).
- **Not claimed as `played`**: No live browser or handset playtest was run for PR #1; all claims above are `read`, `tested`, or `saw live` (headless Node sim).
