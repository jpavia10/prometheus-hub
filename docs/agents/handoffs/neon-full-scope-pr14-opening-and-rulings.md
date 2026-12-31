# PR #14 Handoff — Priority 1 (Playable Opening + Camp Truth) & Joseph's 4 Stand-In Rulings

- **Branch:** `neon/fort-pr14-priority1-opening-camp-truth`
- **Base commit (`origin/main`):** `27a299b`
- **Author:** Neon (incremental PR for Sebastian audit & merge; Joseph owns acceptance)
- **Date:** 2026-12-31

---

## 1. Priority 1 — Playable Opening Vertical Slice & Camp Truth

Reconciled the three conflicting populations (`baseCampBeds = 6`, opening `9`, and `camp.js` drawn `15` folk + `4` phantom walkers + `2` wagons) into **one live truth** (`9` named founding settlers arriving on `3` physical wagons):

- **`pillars/mythos/fort/js/opening-founding.js`** (`OPENING_SCHEMA_VERSION = 2`):
  - 9 named mixed-peoples settlers (`Alden`, `Bram`, `Corin`, `Dara`, `Elowen`, `Fenn`, `Garrick`, `Hilda`, `Ivo`) with `origin: "refugee_convoy"` and live assignment synced via `syncAssignments(R.assignments)`.
  - `established` flag + `markEstablished()` so existing towns and legacy saves do NOT show the refugee founding HUD.
  - `previewCampSite(cx, cy)`, `campCenter()`, and `transferStagingToStores(realm, storeGoodsFn)`.
  - Full `toJSON()` / `fromJSON()` persistence across save/reload.
- **`pillars/mythos/fort/js/camp.js`**:
  - Reconciled to exact `9` `CAMP.FOLK` slots (was `15`), `0` `CAMP.WALKS` phantom log-haulers (was `4`), `3` `CAMP.WAGONS` bays (was `2`), `campOrigin(opening)` anchored to the chosen clearing, and `camped(blocks, opening)` returning `false` while opening is active (`!opening.established && opening.phase !== "camp_complete"`).
- **`pillars/mythos/fort/js/opening-arrival-gl.js`** *(new)*:
  - Live 3D WebGL2 instanced renderer (`drawOpeningConvoy`) for the 3 refugee wagons, 6 pulling horses, 9 named settlers (marching, scouting, unloading, hammering), 3D staging cargo piles (`s_logs`, `s_stone`, `p_food`), and 3D clearing footprint/staging/bay preview rings.
- **`pillars/mythos/fort/js/realm.js`**, **`scene.js`**, **`crowd.js`**:
  - Reconciled `baseCampBeds = 9`; `census()` sets `rawCampBeds = 0` while opening is active or once `established && houseBeds > 0` (no phantom camp beds glued onto houses).
  - Killed phantom wood/stone production when `!T.length`.
  - Stepped `this.opening.step(dt)` in real time inside `Realm.step(dt)` and transferred staged supplies to stores on `camp_complete`.
  - Marked legacy/established saves as `opening.markEstablished()` on restore/init.
- **`pillars/mythos/fort/js/fort-live-ui.js`**, **`main.js`**, **`hud-phone.css`**:
  - Fixed all 5 opening phase labels (`convoy_arriving`, `site_selection`, `wagons_pathing`, `unloading_and_building`, `camp_complete`).
  - **Removed "Advance Camp Build (+15s)" button completely** — founding runs strictly in real time.
  - Added "Pick Clearing on Map" tap-to-preview + "Found Camp Here" + expandable `Founding Settlers (9)` roster (Name · Species · Origin · Assignment).
  - Enforced `canPlaceBuilding` gating in `main.js` `placeAt()` and persisted opening via `C.keep()` on confirm & camp complete.

---

## 2. Joseph's 4 Authoritative Rulings Implemented (2026-12-31)

1. **Raids (`pillars/mythos/fort/js/defense-rating.js`)**:
   - Dropped Neon's separate raid formula (`neonModel`, `neonProposal`, `deltaCeiling`, `deltaCadenceMin`, and the Neon column in `renderDefenseRatingSheet`).
   - Uses Astra's `limits(...)` from `raid-trial.js` directly; raid code remains untouched with Astra.
2. **Locked Buildings (`pillars/mythos/fort/js/development-rating.js`)**:
   - Locked buildings stay hidden with **one hint of what's next** (`hidden_with_next_hint`).
   - `getVisibleCatalog` now filters locked items to **only those whose required buildings are already standing** (`missingPrerequisites.length === 0`), so the hint is always something the player can work toward immediately.
3. **Town Hall Central Gate & Standing Buildings (`pillars/mythos/fort/js/development-rating.js`, `fort-live-ui.js`, `tools/fort/inspect/sim/families/family8-ratings-unlocks.mjs`)**:
   - `DEFAULT_UNLOCK_CATALOG` refactored so **Town Hall (`townhall`) is the central gate** opened right after the starter buildings stand (not 7th by score), and **Town Hall levels (`Lv 1 / Lv 2 / Lv 3`) open each stage**.
   - `UnlockRegistry.evaluate({ townHallLevel, standingBuildings })` checks ONLY `standing.has(p)` — an unlocked building no longer counts as built until it actually stands.
   - Building unlocks no longer depend on Development Rating; Town Rating governs only **traders, gifts, influence, and the king's attention**.
4. **Town Rating Counts Only Real Buildings (`pillars/mythos/fort/js/development-rating.js`, `fort-live-ui.js`)**:
   - Added `isRealBuilding(type)` and `countRealBuildings(blocks)` excluding wall/palisade/gate/tower/fence/hedge/aqueduct links, road/street/plaza/farm/quarry surfaces, flora, and `Land`/`Nature`/`Life`/`Decor` props (`stairs`, `watchfire`, torches, benches, etc.).
   - `snapshotRealmDevelopmentInputs(R, blocks)` now counts ONLY real buildings and their upgrades.
   - Verified on Joseph's example (34 people, 10 real buildings, 46 wall tiles, 160 gold): drops from **1,188 (City / Armed Force)** to **498 (Town / Royal Inspectors)** — `buildings = 10`, not `56`.

---

## 3. Verification Evidence (TESTED vs NOT CLAIMED)

### TESTED
- **Unit tests:** `123/123 PASS` (0 fail) across `proofs/unit/fort-*.test.mjs`, `proofs/unit/mythos-fort-realm.test.mjs`, and `proofs/unit/mythos-fort-fort169-package.test.mjs`.
- **Integration audit CLI:** `6/6 PASS` (`tools/fort/inspect/integration-audit.mjs`, 0 faults across all 8 sim families, 21/21 provisional constants flagged, 512 Argus plates untouched, `CAP.food = 700`, `RECIPE = 34`).
- **Live Headless Chromium Phone Verification (`390×844`, SwiftShader WebGL2):**
  - Booted `pillars/mythos/fort/index.html?new=1`: `booted: true`, `state1Phase: "convoy_arriving"`, `state1Folk: 0`, `settlerCount: 9`, `hadAdvanceBtn: false`.
  - Click-through verified: `previewValid: true` → `afterClickPhase: "wagons_pathing"` with 3 wagons + horses visibly rendered in 3D on the clearing road.
  - **Console errors / uncaught exceptions:** `0` (fixed `p_wood`/`p_stone` rig lookup bug in `opening-arrival-gl.js` → `s_logs`/`s_stone`).
  - **60-frame `rAF` timings (SwiftShader software WebGL2 baseline):** `p50: 266.6 ms`, `p95: 1866.6 ms`, `worst-5% mean: 2289.4 ms`, `max: 2516.6 ms`.
  - **Screenshots attached in Drive drop folder:** `pr14-phone-01-site-selection.png`, `pr14-phone-02-unloading-realtime.png` (both `390×844`).

### NOT CLAIMED
- Real physical phone GPU frame times (measured on SwiftShader software WebGL2 in headless Chromium only).
- Priorities 2–5 (killing remaining phantom economy buttons/households in `fort-live-ui.js`, `fort180` playtest defects, full UI wiring audit, visual redo queue) — scheduled for PR #15+ in sequence.
- NPC portrait rendering — held until all coding priorities 1–5 are verified per Joseph.


## Sebastian integration (2026-12-31, fort184)

- Rebased onto main `ee4aebb` (includes Astra raid numbers fort183). Conflicts resolved: defense-rating keeps Astra live/provisional labels with Neon formula dropped; fort-live-ui takes PR14 real-time opening; fort169 test asserts both.
- Joseph approved Sebastian Town Rating weights as **provisional**: population 5, real building 10, upgrade 10, gold 0.02. Tiers: Hamlet 50, Village 120, Town 250, Fortified Town 450, City 800. King: rumors 100, inspectors 300, armed force 800 (intermediates tax 200, tribute 450, threats 650). Examples: Joseph check 273.2 Town; medium 531 Fortified Town; large 1,560 City.
- Provisional registry now 22 (raid addition on main), 0 unflagged. Integration audit 6/6.
- Stamp fort184; Economy undefined fix must sequence as fort185.
- Headless 390x844 DOM boot verified pop 0 / valid clearing / 9 named settlers / 0 console errors. Screenshot capture was black in the SwiftShader rig — not visual proof; Joseph S24 Ultra acceptance owed. Stores pill still shows legacy starting totals before founding; Priority 2 phantom-economy cleanup remains.
