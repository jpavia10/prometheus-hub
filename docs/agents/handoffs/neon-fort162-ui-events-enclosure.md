# Neon Handoff — Fort162 UI, Event Reachability & Enclosure Package

**Branch**: `neon/fort162-ui-events-enclosure` (based on `main` `14b63c1`)
**Deploy Stamp / SW Cache**: `fort161` → `fort162` (`DEPLOY_STAMP.txt`, `sw.js`)
**Author**: Neon (Simulation Integrity & Economy)
**Integrator**: Sebastian / Muse

---

## 1. Deliverables Summary

### Deliverable 1 — Rebuilt Top-Bar Resource Dropdowns (`wood`, `stone`, `food`, `iron`, `gold`)
- **Files**: `pillars/mythos/fort/js/ledger.js`, `pillars/mythos/fort/js/army.js`, `pillars/mythos/fort/fort.css`
- **What changed**:
  - Replaced the bare-text `#store-pop` readout with a phone-first (`390×844`) crafted breakdown panel across all five top-bar resources.
  - Every sub-resource tile now renders an icon (`subResourceIcon()`): authentic `goods.webp` sprite icons via `faces.good()` for all sprite-backed goods (`logs`, `beams`, `planks`, `firewood`, `stone`, `ashlar`, `brick`, `lime`, `flour`, `cheese`, `beer`, `iron`, `ore`, `coal`, `tools`, `gold`, `silver`, `jewels`, `silk`, `spice`, etc.) plus clean inline SVG fallbacks (`SUB_ICONS`) for all 8 larder varieties (`wheat`, `bread`, `apples`, `fish`, `eggs`, `honey`, `greens`, `venison`), `charcoal`, and extra trade wares.
  - Consistent header with resource icon, hero current amount vs. storage cap, fill progress bar (warning/full states), and color-coded net rate pill (`About +X / -X a minute`).
  - **Physical location breakdown (`WHERE IT IS`)**: grounded directly in `allocateStorage(R, { pack: false })` (`warehouses`, `granaries`, `vaults`, `camp`, `overflow`), household stores (`R.homes.totals()`), active carriers/carts in transit (`R.haul.hands`), workshop buffers (`R.trades.yards`), and staged construction sites (`R.works`).
  - Recent 5-minute activity chips (`RECENT ACTIVITY`) plus full-width `Open full ledger` button.

### Deliverable 2 — Reachable Event Toasts & Anti-Auto-Settle Guard
- **Files**: `pillars/mythos/fort/js/warn.js`, `pillars/mythos/fort/js/visit.js`, `pillars/mythos/fort/js/bazaar.js`, `pillars/mythos/fort/js/court.js`, `pillars/mythos/fort/js/traders.js`, `pillars/mythos/fort/js/main.js`, `pillars/mythos/fort/fort.css`
- **Root cause fixed**:
  - Actionable event toasts (`Hear them`, `Meet them`, `Meet him`, `Hear him out`) previously sat at `z-index: 25` (below panels/sheets), could hide under `body[data-plan]`, and lacked viewport-clamping against `#stores`, `#store-pop`, `#pills`, `#warn`, `#card`, `#tray`, and `#dock` on narrow phone viewports — causing events to time out and auto-settle without the player ever being able to tap the button.
- **What changed**:
  - Raised `#toast` to `z-index: 35` (`max-width: min(440px, calc(100vw - 24px))`, 44px minimum touch target on action buttons) and added `body[data-plan] #toast.keep.on { display: flex; }` so kept actionable toasts stay visible even during placement mode.
  - Updated `warn.js` `roost()` and `perch()` to clamp vertical coordinates inside the live viewport, prefer bottom clearance above open bottom panels (`#dock`, `#card`, `#tray`), fall back to top clearance below `#stores`/`#pills`/`#warn`, and expose `Voice.isActionReachable()` (verifying both viewport bounds and `document.elementFromPoint` hit-testing).
  - Marked trader, wish/marriage, dispute, companion visit, and captain offer toasts with `keep: true` (`visit.js`, `bazaar.js`, `court.js`, `traders.js`).
  - Added an anti-auto-settle guard in `court.js` and `traders.js` (`onHold` / `voice.isActionReachable()` wired in `main.js`): when an active event's toast button is unreachable (covered, offscreen, or hidden), its auto-settle countdown pauses instead of silently settling against the player.

### Deliverable 3 — Deterministic Enclosure Goal, Honest Raid Damage & Square Wall Mode
- **Files**: `pillars/mythos/fort/js/realm.js`, `pillars/mythos/fort/js/walls.js`, `pillars/mythos/fort/js/main.js`
- **Root cause fixed**:
  - `wallDefense()` previously computed flood-fill bounds over all town buildings (allowing distant outliers to exceed the BFS cell cap and stick the wall goal at 29/30 even on complete 67-tile rings), only checked single-origin tiles for multi-tile buildings, and had no automatic post-raid gate repair path after raiders forced a gate.
  - Square wall mode (`walls.js` / `main.js`) could mark only corner tiles instead of the full contiguous perimeter when players tapped two corners on touch screens.
- **What changed**:
  - Made `wallDefense()` deterministic: derives wall-only bounding box (`Uint8Array` BFS up to 120,000 cells), checks full multi-tile footprints via `tilesOf()`, and tracks forced/breached gates honestly (`breachedGates`, `mendingIn`) so a breached ring reports the real breach rather than silently failing or sticking.
  - Added automatic post-raid gate mending (`mendGates(dt)` ticked in `Realm.step()`) so forced gates repair automatically after a deterministic cooldown (60s) and restore enclosure status cleanly.
  - Fixed `walls.js` `squareTiles()` to emit the full contiguous clockwise perimeter (never corners only) and added two-tap corner-to-corner `shapeAnchor` support in `main.js` alongside drag.

---

## 2. Constraints Verification
- **Economy constants**: Unchanged (zero modifications to resource yields, costs, capacities, wages, or prices).
- **Existing tests**: Zero tests weakened or removed.
- **Save compatibility**: Preserved (new `breachedGates`/`mendingIn` fields are derived/optional with clean defaults on legacy saves).
- **Deploy stamp & SW cache**: Bumped `fort161` → `fort162` in `DEPLOY_STAMP.txt` and `sw.js`.

---

## 3. Automated Test Results (113/113 PASS, 0 FAIL)
Executed via Node ESM test runner across 10 Fort test suites:
- `proofs/unit/mythos-fort-fort162-package.test.mjs`: **8/8 pass** (new regression suite covering D1, D2, D3, and `fort162` stamp/SW bump)
- `proofs/unit/mythos-fort-stores-breakdown.test.mjs`: **3/3 pass**
- `proofs/unit/mythos-fort-warn.test.mjs`: **21/21 pass**
- `proofs/unit/mythos-fort-court.test.mjs`: **14/14 pass**
- `proofs/unit/mythos-fort-traders.test.mjs`: **13/13 pass**
- `proofs/unit/mythos-fort-objectives-agri-walls.test.mjs`: **3/3 pass**
- `proofs/unit/mythos-fort-realm.test.mjs`: **32/32 pass**
- `proofs/unit/mythos-fort-events-construction.test.mjs`: **6/6 pass**
- `proofs/unit/mythos-fort-inventory-contract.test.mjs`: **10/10 pass**
- `proofs/unit/mythos-fort-warehouse-inventory.test.mjs`: **3/3 pass**

---

## 4. Phone-Viewport (`390×844`, 2x DPR) Visual Proof
Captured in headless Chromium (`mobile: true`) and visually inspected:
- **Resource dropdowns**: `fort162_phone_dropdown_{wood,food,stone,iron,gold}.png` — all 5 render crisp sub-resource icons (`goods.webp` sprites + SVG larder icons), hero total/cap bar, rate pill, and `WHERE IT IS` physical storage rows cleanly inside 390px width.
- **Event toasts (all 5 event types)**:
  - `fort162_phone_toast_traders.png` (`"Meet them"`, build tray open): `inViewport: true`, `hitSelf: true`, `voiceReachable: true` (`top: 176..220`, 44px height)
  - `fort162_phone_toast_wish.png` (`"Hear them"`, building card open): `inViewport: true`, `hitSelf: true`, `voiceReachable: true` (`top: 554..598`, 44px height)
  - `fort162_phone_toast_visit.png` (`"Meet him"`, wood dropdown open): `inViewport: true`, `hitSelf: true`, `voiceReachable: true` (`top: 711..755`, 44px height)
  - `fort162_phone_toast_dispute.png` (`"Hear them"`, raid warning + card open): `inViewport: true`, `hitSelf: true`, `voiceReachable: true` (`top: 554..598`, 44px height)
  - `fort162_phone_toast_captain.png` (`"Hear him out"`, `data-plan="1"` + card open): `inViewport: true`, `hitSelf: true`, `voiceReachable: true` (`top: 20..64`, 44px height)

---

## 5. Overlap Warnings & Integration Notes for Sebastian (Muse)
- **Shared files touched**:
  - `pillars/mythos/fort/fort.css`: `#store-pop` styles and `#toast` z-index (`35`) + `body[data-plan] #toast.keep.on`. If Artemis/Cycle 69 adjusts dock clearance or HUD z-indices, keep `#toast` above `#card`, `#tray`, `#store-pop`, and `#dock` (≥35) and below modal `#sheet` backdrops.
  - `pillars/mythos/fort/js/main.js`: `COVERS` array, `voice.isActionReachable()` hold wiring for `court`/`traders`, and `shapeAnchor` two-tap square wall mode.
  - `pillars/mythos/fort/js/realm.js`: `wallDefense()` and `mendGates(dt)` in `step()`.
  - `DEPLOY_STAMP.txt` and `sw.js`: bumped to `fort162`; if integrating alongside another release, bump to the next sequential `fortNNN` tag.
- **How to apply**:
  ```bash
  git am neon-fort162-ui-events-enclosure.patch
  # or cherry-pick the commit from neon/fort162-ui-events-enclosure
  ```
- **Delivery note**: Sandbox lacks GitHub push credentials; patch (`neon-fort162-ui-events-enclosure.patch`), this handoff, and phone screenshots are uploaded to Drive drop folder `incoming (AI drop files)/` (`1rh_YZLRKI921MUMyPt70cZoRcNv-Abgr`).
