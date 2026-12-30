# Neon Handoff — `fort173` Carriers, State-Aware Objectives & Save/Reload Integrity Sweep

- **Branch**: `neon/fort173-carriers-objectives-saves` (off `origin/main` `407e226`, `fort169`, PR #316)
- **Target stamp / SW cache**: `fort173-places9-highwater3-arguscatalog1-argustitan1`
- **Owner / Integrator**: Sebastian (Muse)
- **Deliverable files in Drive drop folder (`1rh_YZLRKI921MUMyPt70cZoRcNv-Abgr`)**:
  - `neon-fort173-carriers-objectives-saves.patch`
  - `neon-fort173-carriers-objectives-saves.md` (this handoff)
  - `fort173-01-carrier-view-bottleneck.png` (`390×844` @ 2x)
  - `fort173-02-warehouse-carrier-entry.png` (`390×844` @ 2x)
  - `fort173-03-dropdown-carrier-entry.png` (`390×844` @ 2x)
  - `fort173-04-objectives-state-aware.png` (`390×844` @ 2x)

---

## Summary of Deliverables

### 1. Delivery Bottleneck Legibility (Carrier View)
- **New module**: `pillars/mythos/fort/js/carrier-view.js`
  - Read-only `computeCarrierView(R)` inspects live `R.haul` (`carts()`, `porters()`, `hands`, `left()`, `coming()`, `heaps`, `haulSpeed()`), `R.works`, and `R.yards` (`outputYard`).
  - Reports **fleet size** (carts busy/total with `160` cap, porters busy/total on foot), **queue depth** (total queued jobs + how many are **cart-only** for beams/logs/bulk stone), **average trip time** per leg computed from live `haulSpeed`, **starved buildings** (construction sites waiting on cart-only goods even when porters are delivering light planks, plus workshops starved for inputs in town stores), **halted producers** at internal output cap waiting for pickup, **active assignments** with sub-resource SVG icons and per-leg ETAs, and a **plain-words bottleneck diagnosis** with actionable guidance (e.g. build/upgrade Warehouse for another cart, or pave roads).
  - Phone-first renderer `renderCarrierViewSheet(el, faces, data, opts)` styled in `pillars/mythos/fort/fort.css` (all font sizes `>= 12px`, passing `mythos-fort-menu.test.mjs`).
- **Two live entry points**:
  1. **Warehouse / Storage / Halted building inspect panel** (`pillars/mythos/fort/js/building-inventory.js`): `.bi-carriers-btn` (`Carriers & delivery queue · Inspect ›`, 44px tap target).
  2. **Top-bar Stores dropdowns** (`pillars/mythos/fort/js/ledger.js` + `pillars/mythos/fort/js/army.js` `paintStorePop()`): `.sp-carriers-btn` with live badge (`1/1 carts · N queued ›`, tinted amber/red when bottlenecked).
- **Wired in `pillars/mythos/fort/js/main.js`**: `carrierViewSheet()`, `C.carriers`, and `onOpenCarriers` passed to `renderBuildingInventory`.
- **Constants untouched**: `CART = 160`, `MAN = 20`, and all `HAND_CAP` entries verified unchanged by unit test.

### 2. Objective Sequencing Honesty
- **Updated**: `pillars/mythos/fort/js/realm.js` (`urgentGoal()`, `blockingNeedFor(g)`, `goal()`) and `pillars/mythos/fort/js/main.js` (`NEXT` mappings for urgent objective IDs).
- **Root causes fixed**:
  1. **Shelter before lumber**: `urgent_housing` previously required `this.beds > 0`, so new towns with settlers sleeping in tents (`folk > 0, beds === 0`) skipped housing and demanded `"Build a lumber camp"`. Now `this.folk > 0 && (this.folk + (this.army || 0)) > (this.beds || 0)` fires `urgent_housing` (`"Build shelter — settlers are sleeping in the open"`), while empty worlds (`folk === 0`) preserve the existing `goal().id === "wood"` test invariant.
  2. **Food before military**: Widened `urgent_food` to fire when `foodRate < -0.5` with `< 45 min` runway (or winter chill `>= 0.9` with `< 62.5 min` runway), and added a `blockingNeedFor(g)` gate on military objectives (`barracks`, `four`, `range`, `bows`, `knights`) whenever `foodRate < -0.25`.
  3. **Winter fuel honesty**: Added `urgent_fuel` when winter homes are cold (`chill > 0.1` and `hearths.cold() > 0`).
  4. **Military prerequisites & spare workforce**: `blockingNeedFor(g)` checks standing `barracks`/`range`/`stable` before training troops, and blocks troop training with `urgent_housing` when `spare < 1` and all beds are full.
- **Constants untouched**: Zero economy constants or `GOALS` rewards/order modified.

### 3. Save & Reload Integrity Sweep
- **Audit result — 1 real persistence gap found and fixed**:
  - `Voice` event history (`pillars/mythos/fort/js/warn.js`, `this.log`) had **no `save()` / `restore()`** and was **not saved in `Realm.save()`** — every reload wiped `voice.history()` completely.
  - **Fix**: Added `Voice.save(limit = 30)` and `Voice.restore(entries)` in `warn.js` (preserving numeric `_seq` IDs cleanly without deduplication collisions), persisted `events` in `Realm.save()` / `Realm.restore()`, and wired `C.R.voice = voice` + `voice.restore(C.R.savedEvents)` in `main.js`.
- **Verified lossless across reload in `proofs/unit/mythos-fort-fort173-package.test.mjs`**:
  - Producer output yards (`outputs` receipts -> `R.yards` logs/stone/beams)
  - Workshop input trays & active in-progress batches (`batches` -> `y.tray`, `y.run` with exact `t`, `T`, `out`, `need`)
  - Active construction sites (`R.works` `need`, `got`, `pri`, `t`, `T`)
  - Returning in-transit carrier cargo (`Haul.save()` -> `heaps` via `returnCargo(h)`)
  - Home pantries (`HomeStores`)
  - `raidHistory`, `lastRaid`, and `casualties`
  - Pending `Court` hearing (`court.on`) and settled `court.history` (with `Villagers` restored)
  - Active `Traders` party at gates (`traders.runs.east.st === "here"`)
  - `Voice` event history (`events` -> `voice.history()`)
  - Full economy conservation (`verifyConservation(snapshotEconomy(before), snapshotEconomy(after), {}, 0.5) === true`) — zero double-counting or vanishing stock.
- **Honest save/reload caveats noted (no silent papering over)**:
  - **In-flight carrier deliveries to construction sites** (`st === "carry"` to a work site) intentionally do not serialize as ground heaps because those goods were already accounted for in `R.works[id].need - got` (re-dispatched from town stores on reload without double-counting); only returning pickup cargo (`st === "back"`/`"put"`) or surplus multi-drop cargo serializes to `heaps`.
  - **Restored `Voice` events** intentionally drop live JS action callbacks (`fn: null`) across JSON serialization, while keeping `text`, `category`, `label`, `hasAction`, `acted`, `dismissed`, and `at` intact for Town News history.

---

## Verification Results
- `proofs/unit/mythos-fort-fort173-package.test.mjs`: **9 / 9 passed**
- Full targeted Fort suite (`fort173`, `warn`, `menu`, `realm`, `objectives-agri-walls`, `goal-granary`, `haul`, `cart-batching`, `producer-storage`, `court`, `traders`, `home-storage`, `stores-breakdown`): **160 / 160 passed**
- **Note for Sebastian on `fort169` stamp test**: `proofs/unit/mythos-fort-fort169-package.test.mjs:371-372` hardcodes `/fort169-places9-highwater3-arguscatalog1-argustitan1/` (left untouched per no-weakened-tests rule). Our new `fort173` release hygiene test uses `Number(m[1]) >= 170` + lockstep equality between `DEPLOY_STAMP.txt` and `sw.js` so future stamps won't break it.
- **Argus plates**: `512` preserved.
- **Visual proofs**: All 4 `390×844` (2x DPR) phone screenshots captured via headless Chromium CDP and visually inspected (no clipping, no overflow, 44px+ tap targets, `>= 12px` font floor).

---

## Integration & Overlap Warnings
- **Sebastian (Integration)**:
  - Expected stamp/cache collision in `DEPLOY_STAMP.txt` and `sw.js` if another branch lands ahead of this patch; renumber `fort173` in lockstep as usual.
- **Astra (Simulation — out of tokens until 12:21)**:
  - `carrier-view.js` is strictly read-only against `haul.js` and `production.js` (`CART`, `MAN`, `HAND_CAP`, `haulSpeed`, `outputYard`) — **zero simulation constants or Haul dispatch rules changed**.
  - `realm.js` touched only in `urgentGoal()`, `blockingNeedFor()`, `goal()`, and the trailing `events` field in `save()` / `restore()`.
- **Duet (Interior walking)**:
  - No overlap with interior walking or building interior renderers.
- **Claude (Performance & finish)**:
  - `main.js` touched in imports (`carrier-view.js`), `carrierViewSheet()`, `C.carriers`, `renderBuildingInventory` options, `C.R.voice = voice` + `voice.restore(...)`, and `NEXT` urgent entries.
  - `fort.css` has `fort173` rules appended cleanly at the end (all `font-size >= 12px`).
