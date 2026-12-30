# Neon Handoff — `fort169` Legibility, Capacity Waste, Winter Food & Raid Calibration

- **Agent**: Neon
- **Base**: `origin/main` (`9b67f17`, `fort167`)
- **Branch**: `neon/fort169-legibility-calibration` (local checkpoint + `.patch` in Drive drop folder; **not pushed**, per Joseph's preference)
- **Release Stamp & SW Cache**: `fort169-places9-highwater3-arguscatalog1-argustitan1`
- **Date**: 2026-12-30

## 1. Deliverables Summary

### D1 — Live 47-Producer Inventory Verification & Under-Construction Stub Fix
- **Audit**: Exercised all **47** physical producer types (`producesGoods(type) === true`) inside a live `Realm + Haul + Trades + Fields + Hearths` simulation (`proofs/unit/mythos-fort-fort169-package.test.mjs`).
  - **Built producers (running & stopped)**: **47 / 47** read `sourceKind: "astra-live"` with `contractStub: false` (0 stubbed).
  - **Bug found & fixed (`pillars/mythos/fort/js/building-inventory.js`)**: **45 / 47** non-surface producers *while under construction* (`R.works[b.id]`) previously had no live `outputYard` yet and fell back to `PRODUCER_CONTRACT_CAP`, falsely rendering the `Contract cap` stub badge with legacy preview capacities. Fixed to read live `RECIPE[type] ? FULL : PILE` (`sourceKind: "astra-pending"`, `contractStub: false`) while preserving the legacy mock fallback when `R.outputYard` does not exist.
  - Added explicit `waiting` flag and tightened `halted` detection (`astraStore?.halted || stopped || yard?.halted || (isFull && isProducer) || R.fires?.shut?.(b.id)`).
- **Phone Proofs (`390×844`, 2x DPR)**:
  - `fort169-01-lumber-full.png` — Full Lumber Camp (`420 / 420`), `Full — production paused until carriers clear space.`, outbound cart ETA, zero stub badge.
  - `fort169-02-sawmill-halted.png` — Halted Sawmill (`240 / 260`), Astra's live `Waiting for pickup — the next batch needs 40 spaces.`, Beams/Planks icons, zero stub badge.
  - `fort169-03-quarry.png` — Connected 2-tile Quarry (`280 / 420` shared rack), `Producing — 1 carrier clearing output.`, outbound Quarry cart ETA, zero stub badge.

### D2 — Cap Waste Readout in Resource Dropdowns (Both-Ends Framing)
- Added `capWasteFor(R, r, n, c, rateValue)` in `pillars/mythos/fort/js/ledger.js` and rendered `.sp-alert.sp-waste` inside `renderStorePop()`.
- Surfaces three distinct states: **both ends full** (town storage + producer yards at cap), **town storage full**, or **producers at internal capacity** (even while warehouse space remains).
- Computes and displays the live **halted/lost rate per minute** (`~N/min halted` or `~N/min lost` for treasury) plus a plain-words suggestion explicitly referencing Joseph's **both-ends** framing (*"Production halts at capacity at both ends — even with store room open, carriers must clear full yards. Add or upgrade a warehouse for more carts."*).
- **Phone Proof**: `fort169-04-cap-waste-dropdown.png` (Wood dropdown showing `2 producers at cap · ~45/min halted` with both-ends guidance).

### D3 — Winter Food Warning & Honest Caravan ETA Before Ordering
- Added `winterFoodForecast(R, { V, now })` in `pillars/mythos/fort/js/ledger.js` using `DAY = 1500` s (`25` min/game day from `hours.js`) and live `Ventures.offer(owner, "buy", { food: HOLD })` round-trip timing.
- Wired into:
  - **Top-bar Food dropdown** (`ledger.js` / `army.js`): `.sp-alert.sp-winter` shows projected days of food at current consumption, daily net drain, and fastest food caravan town + round-trip ETA (`~24 min / 1d round trip — arrives in time if sent now`, or warns if food will run out before the caravan returns).
  - **Warning strip** (`warn.js` `foodOf()`): triggers `at: "winter"` during winter/approaching winter while there is still time to act (before the 45-minute crisis threshold), preserving exact non-winter legacy phrasing in `mythos-fort-warn.test.mjs`.
  - **Caravan dispatch pre-order** (`dispatch.js` `tell()`): surfaces the honest food caravan ETA vs projected days of food *before* the player clicks `Load the carts`.
- **Phone Proof**: `fort169-05-winter-food-warning.png` (`Winter food · ~2.4 days left`, `180 food on hand · ~75/day net drain`, `Fastest food caravan: Alderford (~24 min / 1d round trip) — arrives in time if sent now.`).

### D4 — Side-by-Side Dev Defense-Rating Calibration vs Astra `fort167` Raid Trial
- Updated `pillars/mythos/fort/js/defense-rating.js` to import Astra's live trial constants (`FIRST_RATING = 45`, `MUSTER = 90`, `RECOVERY = 900`, `EASE = 600`) from `raid-trial.js` and render a **three-way side-by-side comparison** inside the Dev Defense-Rating sheet:
  1. **Astra `fort167` Raid Trial** (amber card)
  2. **Neon Proposal (Calibration)** (ice-blue card, showing exact ceiling/cadence deltas, wealth-pull delta, and garrison retrain sustainability at 11s/unit)
  3. **Live `realm.js` (Standard)** (neutral card)
- Added a 4-row **Calibration benchmark table** (`Rating 50`, `Rating 120`, `Rating 500`, and highlighted `This town`).
- Explicitly labeled `PROPOSAL FOR JOSEPH'S APPROVAL — LIVE RAID CONSTANTS UNCHANGED`. **Zero live economy or raid constants modified.**
- **Phone Proofs**: `fort169-06-defense-calibration.png` (top hero & standing defenses) and `fort169-06b-defense-calibration-table.png` (side-by-side calibration cards + benchmark table).

### D5 — Town-News Legibility at Phone Size (`390×844`) & Anti-Auto-Settle Guard
- Updated `pillars/mythos/fort/js/townnews.js`, `pillars/mythos/fort/js/main.js`, and `pillars/mythos/fort/fort.css`:
  - High-contrast outstanding-request count badge (`data-waiting` on `#town-news` + `.news-count.has-wait` pill `3 waiting` on the `Waiting for you` heading).
  - Reopened hearing / visitor / trading-party rows (`.news-visit`) display a clear kind eyebrow (`COURT HEARING`, `VISITOR OFFER`, `TRADING PARTY`), full title, and full-width `>= 44px` brass action pill (`Hear the case ›`, `Hear him out ›`, `Meet them ›`) at `<= 440px`. All existing selectors (`#town-news`, `.news-visit`, `data-visit`, `.news-nav`, `.news-decision`, `.news-note`, `.news-book`) preserved for `check_town_news.py`.
  - Reachable `Event history` button added to `.news-nav` and `.news-actions` (wired via `eventHistory: eventHistorySheet` in `main.js`).
  - Anti-auto-settle guard (`Voice.isActionReachable()` in `warn.js`): now returns `"open"` for `"court"` and `"traders"` while the `town-news` sheet is open, preventing silent auto-settlement while the player is reviewing pending requests.
- **Phone Proof**: `fort169-07-town-news-phone.png`.

## 2. Verification & Test Results
- **New `fort169` package suite**: `proofs/unit/mythos-fort-fort169-package.test.mjs` — **7 / 7 passed**.
- **Existing Fort unit suites** (`fort162`, `fort163`, `producer-storage`, `raid-trial`, `court`, `menu` 12px CSS font floor, `winter`, `warn`, `stores-breakdown`, `caravan-honesty`, `events-construction`, `inventory-contract`) — **121 / 121 passed** (**128 / 128 total, 0 failures**).
- **Invariants verified**:
  - Zero economy or raid constants modified.
  - Zero tests weakened; saves and all 512 Argus plates preserved.
  - All new CSS in `pillars/mythos/fort/fort.css` maintains the `>= 12px` font floor.
  - `DEPLOY_STAMP.txt` and `sw.js` cache bumped to `fort169-places9-highwater3-arguscatalog1-argustitan1`.

## 3. Overlap Warnings & Integration Notes for Sebastian
- **Modified files**:
  - `pillars/mythos/fort/js/building-inventory.js` (D1 — coordinates with **Astra's** `production.js`; read-only on `outputYard`/`internalStore`, no simulation mutation)
  - `pillars/mythos/fort/js/ledger.js` (D2 + D3 — additive exports `capWasteFor`, `winterFoodForecast`, alert cards in `renderStorePop`)
  - `pillars/mythos/fort/js/army.js` (wires `this.R.ventures = this.V` and passes `{ V: this.V }` in `paintStorePop`)
  - `pillars/mythos/fort/js/dispatch.js` (D3 — additive pre-order food caravan ETA line in `tell()`)
  - `pillars/mythos/fort/js/warn.js` (D3 — additive `at: "winter"` branch in `foodOf()`; D5 — `town-news` sheet check in `Voice.isActionReachable()`)
  - `pillars/mythos/fort/js/defense-rating.js` (D4 — read-only import of `raid-trial.js` constants; no live raid logic touched)
  - `pillars/mythos/fort/js/townnews.js` & `pillars/mythos/fort/js/main.js` (D5 — preserves all `check_town_news.py` selectors; adds `eventHistory` callback)
  - `pillars/mythos/fort/fort.css` (appended `fort169` block at end of file; all font-sizes `>= 12px`)
  - `DEPLOY_STAMP.txt` & `sw.js` (bumped `fort167` → `fort169`)
  - `proofs/unit/mythos-fort-fort169-package.test.mjs` (new test file)
- **Boundary check**:
  - **Astra** (simulation): Zero simulation/economy/raid constants touched; reads Astra's `outputYard`/`internalStore` and `raid-trial.js` read-only.
  - **Duet** (Beacon & interiors): Zero overlap — no Beacon or interior files touched.
  - **Claude** (performance & finish): Minor CSS append at tail of `fort.css`; no render-loop or shader files touched.
- **How to apply**:
  ```bash
  git apply --check neon-fort169-legibility-calibration.patch
  git am neon-fort169-legibility-calibration.patch
  ```
