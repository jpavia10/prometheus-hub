# Neon PR #15 — Priority 2: Approved Town Rating Weights, Phantom Economy Removal & Live Systems Save Persistence

- **Branch:** `neon/fort-pr15-priority2-economy-persistence` (incremental on top of PR #14 `867bcc1`)
- **Author:** Neon
- **Reviewer / Merger:** Sebastian (`jpavia10/prometheus-hub`)
- **Acceptance Owner:** Joseph
- **Status:** Sebastian-audited, reconciled onto fort185 main, merged as fort186 (see audit notes at end) (portraits remain saved for last per Joseph's direction)

---

## Scope Delivered

### 1. Town Rating Weights & King Thresholds (attribution corrected by Sebastian audit)
- **`pillars/mythos/fort/js/provisional-config.js`**:
  - Weights/tiers below were already on main (PR #14/fort184): Sebastian provisional defaults approved by Joseph 2026-12-31, changeable after play:
    - `dev_weight_population`: `5` per person
    - `dev_weight_building`: `10` per real building (walls, roads, fences, decor excluded per Ruling 4)
    - `dev_weight_upgrade`: `10` per upgrade level
    - `dev_weight_wealth`: `0.02` per gold
    - `king_attention_min_dev`: `100`
- **`pillars/mythos/fort/js/development-rating.js`**:
  - Updated `SETTLEMENT_TIERS`: `Refugee Camp (0)`, `Hamlet (50)`, `Village (120)`, `Town (250)`, `Fortified Town (450)`, `City (800)`.
  - King stages on main: `Rumors (100)`, `Tax Demands (200)`, `Inspectors (300)`, `Tribute (450)`, `Threats (650)`, `Armed Force (800)`. **Joseph approved ONLY Rumors 100 / Inspectors 300 / Armed Force 800.** Tax Demands, Tribute and Threats are pre-existing Neon/Sebastian provisional stages, NOT Joseph-approved; Neon PR15's proposed 475/625 offsets were not applied.

### 2. Phantom Economy Removal
- **`pillars/mythos/fort/js/fort-live-ui.js`**:
  - Removed invented `hh_camp_elders` household and `wrk_camp_feller` worker.
  - Added `syncEconomyFromRealm(R, blocks)` so `DeepEconomyLedger` registers households and workers **only** from real standing houses and assigned people (zero on fresh camp).
  - Removed the on-demand `"Run Batched Payday"` button; replaced with automatic payday cadence readout (every 7 game days, stepped automatically inside `Realm.step(dt)` when real workers exist) and live `Real Households` / `Assigned Workers / Arrears` counters.
  - Replaced instant `+12` `"Trade Envoy"` button with `"Send Envoy (15g)"` dispatching a physical named settler (`findAvailableEnvoy(ol)` from `R.opening.refugees`) with `-15g` treasury deduction, travel time, and zero instant influence.
- **`pillars/mythos/fort/js/other-lands-influence.js`**:
  - Added `getBusyEnvoyIds()`, `dispatchTradeEnvoy({ landId, envoy, goldCost, baseInfluence, store, originLedger, assignmentRegistry, day })`, and `advanceDay(currentDay)` handling `en_route` → `returning` (influence granted only upon arrival) → `returned`.

### 3. Live Systems Save Persistence & Schema Migration
- **`pillars/mythos/fort/js/realm.js`**:
  - Exported `LIVE_SYSTEMS_SCHEMA_VERSION = 2` and `migrateLiveSystemsSave(save)` for explicit forward migration from legacy/v0/v1 saves.
  - Constructed `devLedger`, `unlockRegistry`, `kingAttention`, `oppressorRegime`, `deepEconomy`, and `otherLands` directly in `Realm` constructor (zero invented households/workers).
  - Stepped automatic payday (when `workers.size > 0` and day cadence reached) and `otherLands.advanceDay(liveDay)` inside `Realm.step(dt)`.
  - Persisted `liveSystemsVersion` and `liveSystems` (all 6 live systems; `opening` persists top-level, not inside `liveSystems`) in `Realm.save()` and restored/migrated cleanly in `Realm.restore(s)`.

---

## Verification Evidence

### TESTED
1. **Unit Test Suite (`node --loader /tmp/esm-loader.mjs --test proofs/unit/fort-*.test.mjs`)**:
   - **86/86 tests PASS (0 fail)** across all Fort unit suites, including:
     - `PR #11 Final Integration Audit: all 6 cross-stack invariants pass with zero faults`
     - `PR #15 Priority 2: zero invented hh_camp_elders/wrk_camp_feller, no on-demand payday button, no instant +12 Trade Envoy`
     - `PR #15 Priority 2: physical Trade Envoy requires named person + gold cost + travel time + return, and persists across Realm save/reload + v0 migration`
     - `Full-catalog baseline regression check completes under 5 minutes with zero regressions`
2. **Live `390×844` Headless Chromium Phone Verification (`?new=1`, SwiftShader WebGL)**:
   - Console/runtime exceptions: **`0`** (`errorCount: 0`).
   - Economy sheet (`pr15-phone-01-economy-sheet.png`): `hasRunPaydayBtn: false`, `hasRealHouseholdsZero: true`, `hasZeroWorkers: true`, `liveSystemsVersion: 2`, `Treasury Gold: 160`, `Circulating Gold: 160`.
   - Influence sheet live click-through (`pr15-phone-02-influence-envoy.png`): clicked `Send Envoy (15g)` on `Rivergate March · Margrave Astra` → `goldBefore: 160`, `goldAfter: 145`, `activeEnvoys: 1` (`envoyName: "Alden"`), `instantInfluence: 0`, button disabled to `En Route`, toast `Alden departed for Rivergate March (15g). Arrives Day 3, returns Day 6.`
   - Frame times (12-frame rAF sample under headless SwiftShader CPU WebGL, `#sheet` closed): `p50: 2733.3 ms`, `p95: 5166.5 ms`, `worst-5% mean: 5166.5 ms` (software-rendered SwiftShader baseline; not hardware mobile GPU timing).
3. **Patch Integrity**:
   - Incremental patch verified cleanly with `git apply --check -R`.

### NOT CLAIMED
- Hardware phone GPU frame rates (only headless SwiftShader CPU WebGL measured above).
- 3D world-space walking figure for the off-map Trade Envoy leaving the map edge (envoy dispatch, gold deduction, travel days, arrival influence, return day, and UI `En Route` state are live and persisted; physical 3D map-edge envoy walker belongs to visual/world-space polish).
- Priority 3 `fort180` playtest defect fixes (queued next in PR #16).
- NPC portrait rendering (held for the end per Joseph's direction).


---

## Sebastian Audit & Reconciliation Notes (2026-12-31, fort186)

- Patch did not apply cleanly onto fort185 main: Town Rating weights/tiers and Economy counts were already on main. Reconciled manually; fort185 Economy counts retained, on-demand payday button removed in favor of automatic cadence.
- **Payday contract bug fixed:** `Realm.step` checked `payRes.ok`/`wagesPaid`/`arrearsCount`, but `runBatchedPayday` returns `{executed, cyclePaid, cycleUnpaid, unpaidWorkers}` — automatic payday would never have moved treasury gold. Fixed, with a regression test proving gold moves (treasury -> household, rent back).
- Economy sync now prunes demolished-house households (gold returns to treasury) and unassigned workers, extracts `workplaceId` from assignment records, and runs inside `Realm.step` before payday (not only when the Economy sheet opens).
- Envoy dispatch is gated until camp founding completes/established; OriginLedger source tries treasury then warehouse (founding gold lands in warehouse) and records `ledgerRecorded` honestly when neither holds the cost (legacy saves).
- New invented constants registered provisional (registry 22 -> 27): wage 4/cycle, rent 2/cycle, household tax 0.1, envoy cost 15g, envoy base influence 12. None Joseph-approved.
- Remaining gaps: no 3D map-edge envoy walker; envoy not removed from population counts; all assigned settlers (incl. opening roles) count as wage workers once a house stands; household assignment is first-house for everyone; legacy-save ledger treasury may be unseeded (`ledgerRecorded:false`); SwiftShader frame times are not phone GPU evidence; Joseph device acceptance owed.
