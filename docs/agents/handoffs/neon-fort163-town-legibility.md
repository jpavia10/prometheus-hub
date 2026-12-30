# Handoff — Neon `fort163` ("Make the town legible at a glance")

- **Agent**: Neon (Simulation Integrity & Physical Economy)
- **Base**: `origin/main` (`cd46a4d`, live `fort162`)
- **Branch**: `neon/fort163-town-legibility`
- **Target Stamp / SW Cache**: `fort163` (`DEPLOY_STAMP.txt`, `sw.js` `fort163-places9`)
- **Integrators**: Sebastian (Muse) for merge & deploy; Astra for seamless live hookup of per-building internal storage simulation, halt-at-full, raid redesign, and defensive buildings (`keep`).

---

## 1. Deliverables Summary

### D1 — Building Inventory Inspect Panels (`pillars/mythos/fort/js/building-inventory.js`)
- Every producing and storage building (`lumber`, `sawmill`, `quarry`, `granary`, `warehouse`, and all `MAKES` / `RECIPE` / storage buildings) renders a phone-first **Building Inventory / Internal Storage** section inside `#card`:
  - Stored goods grid with sub-resource icons reusing `fort162`'s `subResourceIcon()` from `ledger.js` (also fixed `subResourceIcon()` to use `document.createElementNS("http://www.w3.org/2000/svg", ...)` in real browser DOM and fall through cleanly when `faces.good()` returns `null`).
  - Capacity & color-coded fill bar (`ok`, `warn >= 85%`, `bad` when full/halted).
  - Inbound (`Carrying in`) and outbound (`Carrying out`) carrier lists with live ETAs computed from `R.haul.hands` + `haulSpeed()`.
  - Plain-words status line (e.g., `"Full — production paused until carriers clear space."`, `"Waiting on timber."`, `"Producing — 1 carrier clearing output."`, `"Idle — no workers assigned."`).
- **Astra Coordination Contract (zero logic duplication)**:
  - `buildingInventoryData(R, b)` checks Astra's upcoming live fields **first** before falling back to Neon's inventory contract:
    - `b.internalStore` or `yard.internalStore` (`{ goods, capacity, full, halted, haltReason }`)
    - `yard.capacity` / `yard.cap` / `b.internalCap`
    - `yard.full` / `yard.halted` / `yard.haltReason` / `yard.waitingOn`
  - When Astra's fields are present, `sourceKind` switches to `"astra-live"` and the `"Contract cap"` preview badge disappears automatically.
  - When Astra's per-building producer cap is not yet present on a non-storage producer, `buildingInventoryData()` computes a deterministic preview cap from `PRODUCER_CONTRACT_CAP` × `ROOM(level)` × `grown(bulk(b))` and labels it honestly with a `"Contract cap"` badge (`contractStub: true`, `sourceKind: "contract-stub"`).
  - Storage buildings (`warehouse`, `granary`, `treasury`, `vault`) read live deterministic allocations from `allocateStorage(R, { pack: false })` (`sourceKind: "contract-storage"`).

### D2 — Hidden Defense Rating Readout, Dev-Only (`pillars/mythos/fort/js/defense-rating.js`)
- Strictly gated behind existing dev affordances (`?dev=1`, `?debug=1`, `?keep`, or `localStorage["fort-dev"] === "1"`). Hidden from normal players.
- Accessible via:
  - **"Defense rating (Dev)"** button in the Sky/Settings sheet (`skySheet()`) when in dev mode.
  - Keyboard shortcut **`Alt+Shift+D`** when in dev mode.
  - DevTools hooks: `window.__fort.defenseRating()` and `window.__fort.openDefenseRating()`.
- Computes standing defense score from:
  - **Walls & gates** (`wall`, `palisade`, `gate`)
  - **Towers & batteries** (`tower`, `ballista`, `catapult`)
  - **Trained soldiers** (live player roster weighted by unit class)
  - **Town Hall** (`townhall`)
  - **Keep** (`keep` — shows `"Not yet built (ready for Astra)"` when absent and lights up automatically the moment Astra's keep lands)
  - **Mage Tower** (`magetower`)
- Plus secondary **Stored wealth pull** (treasury gold/silver + bulk goods, capped at `+60`).
- Displays implied raid ceiling & cadence side-by-side against current live `realm.js` raid math, explicitly bannered **`PROPOSAL FOR JOSEPH'S APPROVAL — LIVE RAID CONSTANTS UNCHANGED`**.

### D3 — Complete Post-Raid & Casualty Report + Persistent Event History (`pillars/mythos/fort/js/raid-report.js`, `realm.js`, `ward.js`, `army.js`, `main.js`)
- Rebuilt post-raid report (`raidReportSheet`) replacing the sparse/empty Last raid view:
  - Top KPI row: **Raiders killed (`X / N`)**, **Escaped**, **Fell**, **Mended**.
  - **Who fell**: Name, age, role, kin list (with relationship), plus `"See place"` camera jump.
  - **Who was mended**: Defenders admitted to or healed at the Healer's house (tracked via `R.recordMended()` hooked from `ward.js`).
  - **What was looted & from where**: Per-building breakdown (`Warehouse`, `Granary`, etc.) with sub-resource icons + `"See place"` camera jump.
  - **What was won back**: Goods recovered from fallen loot-carrying raiders (tracked in `R.hurt()` into `siege.wonBack`).
  - **Recovery guidance**: Actionable rebuild/retrain steps from `casualties.js` `recoveryGuidance()`.
  - **Earlier raids selector**: Switch between recent raids directly from the report sheet.
- **Persistent Event History (`eventHistorySheet`)**:
  - Accessible from the army/status chips (`"Event history"` beside `"Last raid"`) and from inside any raid report (`"Event history"` button), plus `window.__fort.eventHistory()`.
  - Lists persistent `R.raidHistory` (up to 10 raids, saved/restored in `realm.js` `save()` / `restore()` with clean legacy-save fallback) and recent town events from `voice.history(25)` with reachable `"Meet"` / `"Hear"` buttons for unanswered events.
- **Reachable Raid-Over Toast**: `army.js` `over` toast now passes `keep: true` (`12000ms`) so the `"Report"` button stays reachable on phone viewports instead of vanishing.

---

## 2. Changed & New Files

### New Files
- `pillars/mythos/fort/js/building-inventory.js`
- `pillars/mythos/fort/js/defense-rating.js`
- `pillars/mythos/fort/js/raid-report.js`
- `proofs/unit/mythos-fort-fort163-package.test.mjs`
- `docs/agents/handoffs/neon-fort163-town-legibility.md`

### Modified Files
- `pillars/mythos/fort/js/ledger.js` (fixed `subResourceIcon()` SVG namespace + null fallthrough)
- `pillars/mythos/fort/js/realm.js` (`raidHistory`, `recordMended()`, `wonBack` tracking in `hurt()`, `settle()`, `save()` / `restore()`)
- `pillars/mythos/fort/js/ward.js` (`R.recordMended()` calls on admit and heal)
- `pillars/mythos/fort/js/army.js` (`keep: true` on raid-over toast; `"Event history"` chip alongside `"Last raid"`)
- `pillars/mythos/fort/js/main.js` (wired `renderBuildingInventory` into `choose()`, replaced `raidReportSheet()`, added `eventHistorySheet()`, `defenseRatingSheet()`, dev button in `skySheet()`, `Alt+Shift+D`, `window.__fort` hooks)
- `pillars/mythos/fort/fort.css` (phone-first `.bi-*`, `.dr-*`, `.rr-*` styles; bumped 3 sub-12px `#store-pop` font sizes to `12px` to satisfy `mythos-fort-menu.test.mjs` 12px floor)
- `proofs/unit/mythos-fort-fort162-package.test.mjs` (updated `fort162` stamp assertion to monotonic `>= 162`)
- `DEPLOY_STAMP.txt` (`fort163`)
- `sw.js` (`fort163-places9` + precached `building-inventory.js`, `defense-rating.js`, `raid-report.js` in `SHELL`)

---

## 3. Overlap Warnings for Sebastian & Astra

- **`pillars/mythos/fort/js/realm.js`**: Touched `constructor` (`raidHistory = []`), `hurt()` (`wonBack` accumulation), `recordMended()`, `settle()` (`raidNum`, `wonBack`, `mended`, `raidHistory.unshift`), and `save()` / `restore()`. Zero economy or raid balance constants modified.
- **`pillars/mythos/fort/js/main.js`**: Touched top imports, `choose()` (`biNode` + `skipStorage: !!biNode`), `raidReportSheet()`, `eventHistorySheet()`, `defenseRatingSheet()`, `skySheet()` dev button, `keydown` (`Alt+Shift+D`), and `window.__fort`.
- **`pillars/mythos/fort/js/ward.js`**: Added two guarded `this.R.recordMended?.(...)` calls on patient admit and full heal.
- **`pillars/mythos/fort/js/army.js`**: Added `keep: true` on `over` raid toast and `"Event history"` button in `chips()`.
- **`pillars/mythos/fort/fort.css`**: Appended `.bi-*`, `.dr-*`, `.rr-*` rules at bottom (all `font-size >= 12px`).
- **`DEPLOY_STAMP.txt` & `sw.js`**: Bumped to `fort163` / `fort163-places9`; if Sebastian integrates another package alongside this one, bump sequentially and keep the three new JS files in `sw.js` `SHELL`.

---

## 4. Verification & Proof Artifacts

- **Unit Tests**: **138 / 138 PASS, 0 FAIL** across all 15 core Fort unit suites (`fort163-package`, `fort162-package`, `menu`, `raid-report`, `inventory-contract`, `population-casualties`, `realm`, `stores-breakdown`, `stores-rules`, `ward`, `warehouse-inventory`, `warn`, `detail-panel`, `detail`, `inspection146` including 512-plate partition check).
- **Constants & Saves**: Zero economy or raid constants changed; legacy saves without `raidHistory` restore cleanly to `[]`; 512 plates untouched.
- **Phone Viewport Proofs (`390×844`, 2x DPR, `overflowX: false` on all 6)**:
  1. `fort163_phone_building_lumber.png` — Lumber camp with sub-resource icons, `Contract cap` badge, fill bar, outbound `Cart 1 (~17s)`.
  2. `fort163_phone_building_quarry_full.png` — Quarry in full/halted state with red bar, `"Full — production paused until carriers clear space."`, inbound `Porter 2 (~13s)`.
  3. `fort163_phone_building_warehouse.png` — Warehouse live contract storage (`497 / 15,840`), 6 sub-resource icons, inbound/outbound carriers with ETAs.
  4. `fort163_phone_dev_defense_rating.png` — Hidden Dev Defense Rating sheet with proposal banner, standing defense breakdown, wealth pull, and live vs. proposed comparison.
  5. `fort163_phone_raid_report.png` — Complete Post-Raid Report with KPIs, fallen defenders + kin, mended defenders, per-building loot with icons, and won-back section.
  6. `fort163_phone_event_history.png` — Persistent Event History sheet with past raid reports and reachable `Meet` / `Hear` town event actions.
