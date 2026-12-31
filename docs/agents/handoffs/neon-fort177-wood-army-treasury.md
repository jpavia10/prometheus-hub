# Neon Handoff — `fort177`: Wood Panel Over-Capacity Fix, Army & Defense Legibility, and Treasury Legibility

- **Agent**: Neon (Mythos Fort simulation integrity & legibility)
- **Base commit**: `b37fbf9` (`origin/main`, live `fort176` — Claude's yards)
- **Branch**: `neon/fort177-wood-army-treasury` (committed locally, not pushed)
- **Target stamp**: `fort177-places9-highwater3-arguscatalog1-argustitan1`
- **Deliverables**:
  1. **D1 — Wood Panel Over-Capacity Diagnosis & Truthful Accounting (`ledger.js`, `fort.css`)**
  2. **D2 — Army & Defense Legibility (`army-view.js`, `main.js`, `army.js`, `fort.css`)**
  3. **D3 — Treasury Legibility (`treasury-view.js`, `main.js`, `army.js`, `ledger.js`, `fort.css`)**

---

## 1. Summary of Changes

### D1 — Wood Panel Over-Capacity Fix (4 Root Causes Resolved)
1. **Firewood counted against wood limit (`pillars/mythos/fort/js/ledger.js`)**:
   - `inventory.js` allocates only `WOOD = ["logs", "beams", "planks"]` against `cap.wood`, while `firewood` is allocated separately as a ware (`cap.firewood = wareCap * 4`).
   - `buildLocations()` previously summed `st.logs + st.beams + st.planks + st.firewood` against `capObj.wood` (and summed `alloc.overflow.firewood` into wood overflow), causing warehouses to read over-capacity (e.g. `2,100 / 1,600`).
   - **Fix**: Count only `logs + beams + planks` against `cap.wood` and wood overflow. Surface warehouse/camp firewood on its own `"Firewood stacks"` row (`key: "store:firewood"`, `kind: "firewood"`, `(separate cap)`) and separate firewood overflow if present.
2. **Rate-versus-halted contradiction (`pillars/mythos/fort/js/ledger.js`, `fort.css`)**:
   - `#store-pop` previously displayed `About +55 a minute` right above `Storage full · ~55/min halted`.
   - **Fix**: Compute `displayRate` / `displayRateClass` in `storeBreakdown()` after `capWasteFor()`. When storage is full with positive nominal rate, show `"Halted (cap full)"` (or `"At cap · surplus lost"` for gold) with `.sp-rate.warn`, and clarify nominal halted output in `capWaste.detail`. When storage is open but producers are full, show `"~+X/min · N halted"`. The `storeRate(R, r)` export is preserved untouched for existing callers and tests.
3. **Missing row icons (`pillars/mythos/fort/js/ledger.js`)**:
   - `locIcon` in `renderStorePop()` and `ic` in `homesRow()` / `homeCardBlock()` previously called `el("svg", ...)`, which created HTML-namespace `<svg>` elements that render invisible in real browsers.
   - **Fix**: Added a namespace-safe `svgEl(...)` helper (`document.createElementNS("http://www.w3.org/2000/svg", ...)` in browsers, falling back to `el("svg", ...)` in Node unit tests) and added a `firewood` icon to `LOC_ICONS`.
4. **Header bleed (`pillars/mythos/fort/fort.css`)**:
   - `#store-pop` previously scrolled as one container with a transparent header.
   - **Fix**: Converted `#store-pop:not([hidden])` to `display: flex; flex-direction: column; overflow: hidden;` with non-scrolling `header` (`flex: 0 0 auto; flex-wrap: nowrap; min-width: 0;`), ellipsis `.sp-t`, and independently scrolling `.sp-l` (`flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain;`).
   - Also fixed a latent bug in `army.js:184` where clicking Carriers from `#store-pop` called `this.closeStorePop()` (non-existent) instead of `this.hideStore()`.

### D2 — Army & Defense Legibility (`pillars/mythos/fort/js/army-view.js`)
- `computeArmyDefenseView(R)` (strictly read-only; zero raid or defense constants changed):
  - **Garrison strength**: grouped by unit type (`ready`, `wounded`, `inWard`, `onWall`, `patrolling`), active heroes with HP (`Lord Joseph`, `Captain`, companions), and `R.kit` smithy weapons/armor counts.
  - **Training queue**: reads `R.queue` across all military buildings with cumulative ETAs, jump coordinates, and eligible recruits (`ages 16–49`).
  - **Walls & tower coverage**: reads `R.wallDefense()` and live blocks (`wall`, `palisade`, `gate`, `breachedGates`, `tower`, `ballista`, `catapult`, `keep`, `townhall`, `magetower`).
  - **Plain-words next-raid outlook**: translates `computeDefenseRating(R)` (`defenseScore`, `tierBand`, `wealthPull`, `live.size`, `live.nextRaidInSec`), `R.peace`, `R.pact.still()`, and active raiders into a clear player-facing outlook + one actionable suggestion. Dev-only `defenseRatingSheet` behind `isDevMode` remains untouched.
- **Entry points**: Barracks and Keep inspect cards (`main.js` `choose()`), Army panel (`army.js` `chips()`), and Your Stores (`army.js` `ledger()`).

### D3 — Treasury Legibility (`pillars/mythos/fort/js/treasury-view.js`)
- `computeTreasuryView(R)` (strictly read-only; zero economy, price, or wage constants changed):
  - **Gold on hand vs cap**, net rate per minute and per game day (`DAY_MIN = DAY / 60 = 25`), and vault / precious ware summary (`silver`, `jewels`).
  - **Projected balance by day**: Day 1, Day 3, and Day 7 projections with cap overflow and zero-runway detection.
  - **Income by source**: itemized `MAKES` gold earners (`market`, `bank`, `theater`, `townhall`, `inn`, `brewery`, `embassy`, `tavern`, `stall`, `vineyard`, `lavender`) scaled by live efficiency + leisure coin notes (`R.comforts`) + recent `R.books` inflows.
  - **Upkeep, wages & drains**: Captain's wage when sworn, visiting Serai guests, and recent `R.books` outflows.
- **Entry points**: Gold `#store-pop` dropdown (`ledger.js` / `army.js`), Bank, Market, and Town Hall inspect cards (`main.js` `choose()`), and Your Stores (`army.js` `ledger()`).

---

## 2. Verification

- **Unit & Regression Tests**: **65 / 65 passed** (`fail 0`):
  - `proofs/unit/mythos-fort-fort177-package.test.mjs` (new: 11 tests covering D1–D3, CSS 12px floor, wiring, stamp, SW precache, untouched constants)
  - `proofs/unit/mythos-fort-fort162-package.test.mjs`
  - `proofs/unit/mythos-fort-fort163-package.test.mjs`
  - `proofs/unit/mythos-fort-fort169-package.test.mjs`
  - `proofs/unit/mythos-fort-fort173-package.test.mjs`
  - `proofs/unit/mythos-fort-fort175-package.test.mjs`
  - `proofs/unit/mythos-fort-inventory-contract.test.mjs`
  - `proofs/unit/mythos-fort-ledger-icons.test.mjs`
  - `proofs/unit/mythos-fort-warehouse-inventory.test.mjs`
  - `proofs/unit/sw-precache-safety.test.mjs`
- **Phone Visual Proofs (`390×844` @ 2x DPR, visually inspected)**:
  - `fort177-01-wood-panel-fixed.png` — Wood `#store-pop` with non-bleeding header, `Halted (cap full)` pill, separate `Firewood stacks` row, and visible SVG icons on all 5 location rows.
  - `fort177-02-army-defense.png` — Army & defense sheet (`13/14` garrison, `Enclosed`, `~9 min · ~6 raiders`, `Citadel` outlook, unit breakdown, heroes, smithy gear, training queue).
  - `fort177-03-treasury.png` — Treasury sheet (`840 / 4,820`, `+14/min`, `+355/day`, Day 1/3/7 projections, itemized income & upkeep).
- **Invariants**:
  - Zero economy, raid, defense, or construction constants changed.
  - Zero tests weakened.
  - All 512 Argus plates untouched; saves untouched.
  - `fort.css` 12px font floor verified across all rules after `/* FD-23`.

---

## 3. Overlap Warnings for Sebastian (Integration)

- **`DEPLOY_STAMP.txt` & `sw.js`**: Expected stamp collision (`fort176` → `fort177`) if another lane lands first. Keep `./pillars/mythos/fort/js/army-view.js` and `./pillars/mythos/fort/js/treasury-view.js` in `sw.js` `SHELL` precache on renumber.
- **`pillars/mythos/fort/js/main.js`**:
  - Small additive edits only: 2 imports, 2 `C.*` properties (`C.armyView`, `C.treasury`), 4 building inspect button additions in `choose()` (`barracks`, `keep`, `bank`, `market`, `townhall`), 2 sheet wrapper functions (`armyViewSheet`, `treasuryViewSheet`), and `window.__fort` hooks.
  - **Active lane boundaries**: No changes to 3D rendering, animations, lumber/sawmill work visuals, interiors, or Beacon (Claude owns lumber/sawmill animation realism, furnished interiors, character animation finish, and loose-ends sweep; Duet owns interiors & Beacon; Astra chooses own work).
- **`pillars/mythos/fort/js/army.js`**:
  - Small additive edits in `paintStorePop()` (including fixing `this.closeStorePop()` → `this.hideStore()`), `ledger()` `.plate-links`, and `chips()`.
- **`pillars/mythos/fort/fort.css`**:
  - Updated `#store-pop` flex-column rules around line 502 and appended `.av-*` / `.tr-*` styles at EOF.
