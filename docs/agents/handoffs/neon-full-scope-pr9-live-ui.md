# Mythos Fort — PR #9 Handoff: Section 14 Live DOM Wiring & Audit Corrections

- **Branch**: `neon/fort-pr9-live-ui` (stacked on Sebastian's audited PR #4 `af65e8b` + PR #5–#8)
- **Scope**: Section 14 live DOM wiring (`fort-live-ui.js`, `index.html`, `hud-phone.css`, `main.js`) + all Sebastian/Joseph audit corrections.
- **Status**: **Unit-tested & inspector-verified; NOT yet live-browser-verified (see Honest Verification section below).**

## 1. Audit Corrections Applied
1. **`oppressor.satire_explicitness` default**: Changed from `"pointed_satire"` to **`"subtle_archetype"`** in `pillars/mythos/fort/js/provisional-config.js` (and updated `proofs/unit/fort-ratings-and-oppressor.test.mjs`) until Joseph rules.
2. **`AGE_THRESHOLDS_1300` (14 / 16 / 18)**: Explicitly marked in `pillars/mythos/fort/js/realism-1300.js` (`AGE_THRESHOLDS_1300_META.source = "code_reading_finding_not_joseph_locked"`, `josephLocked: false`) as **code-reading findings, not Joseph-locked**.
3. **Workshop recipe count**: Verified and recorded as **34** (`Object.keys(RECIPE).length === 34` in `pillars/mythos/fort/js/trades.js`, not 47).
4. **Provisional constant count**: Reconciled to **21** in `provisional-config.js` (including `oppressor.satire_explicitness`; **0 unflagged**; all carry `"PROVISIONAL — NOT JOSEPH-APPROVED"`).
5. **Contract-layer honesty**: Explicitly marked `GOALS` envoy-wagon arrivals and unrendered PR #5–#8 3D visuals (`LIVE_UI_CONTRACT_STATUS.envoyWagon3DRenderer`, `forestPhysics3DRenderer`) as **contract layers** until rendered and live-verified.
6. **Reconciled `mythos-fort-realm.test.mjs`** (3 stale assertions) with Sebastian's `af65e8b` commit (`baseCampBeds = 6` real settlers in camp tents, zero when camp is dispersed).

## 2. Section 14 Live DOM Wiring Shipped
- **`pillars/mythos/fort/js/fort-live-ui.js`** (new):
  - **Opening Founding HUD (`#fort-opening-host`)**: Wires `C.R.opening` (`OpeningFoundingController`) and `OPENING_OBJECTIVE_CHAIN` into Fort boot (`main.js`). Renders the 3 refugee wagons, arrival → validated clearing confirmation → unloading & real-time camp build progress bar → `Lumber Camp` → `Sawmill` → `Three Houses (0/3 → 3/3)` objective tracker with one-tap "Build" hooks.
  - **Live Town Hall / Economy / Influence Panels**:
    - `openTownHallSheet()`: Live non-monotonic Development Rating, Settlement Tier, King Attention stage + regime decree at the active explicitness dial (default `subtle_archetype`, live dial switcher for Joseph review), and Unlock horizon (`hidden` / `hidden_with_next_hint` / `silhouette`).
    - `openEconomySheet()`: Live `DeepEconomyLedger` batched payday cadence, circulating gold, household/worker payroll, arrears status, and payday trigger.
    - `openInfluenceSheet()`: Live `OtherLandsController` neighbor roster (Rivergate March, Lantern Vale, Ironwood Ridge, Glass-Spire Reach), stage/influence/resentment readouts, Trade Envoy action, and non-lethal population outlets.
    - `openRealmHubSheet()`: 1-tap hub from `#fort-realm-btn` linking Town Hall, Economy, Influence, Opening Objectives, and **Start a New Town (`anew.js`)**.
  - **Non-Pausing First-Build Unlock Splash (`#fort-unlock-splash`)**: Renders with `data-pauses-simulation="false"` and never pauses `C.R.step` or `requestAnimationFrame`.
- **Phone-Width (`390×844`) Resource Dropdown Layout Fix (`pillars/mythos/fort/hud-phone.css`)**:
  - Constrains `#store-pop` on `max-width: 759px` to `left: 10px; top: calc(114px + var(--safe-t)); width: min(264px, calc(100vw - 116px)); max-width: calc(100vw - 116px); max-height: min(52dvh, 340px); overflow-y: auto; z-index: 12;` so it stays inside the left HUD lane and does not overlap `#mapwrap`, `#when`, or `#side`.
- **`pillars/mythos/fort/index.html` & `pillars/mythos/fort/js/main.js`**:
  - Added `#fort-realm-btn`, `#fort-opening-host`, `#fort-unlock-splash`.
  - Wired `installFortLiveUI(...)` in `open()`, refreshed opening HUD in `settleTiles()`, and exposed `window.__fort.{liveUI, openRealmHub, openTownHall, openEconomy, openInfluence, openNewTown, triggerUnlockSplash}`.

## 3. Honest Verification Report
- **TESTED (Automated)**:
  - **87 / 87 unit tests PASS** (`0` failures across all 10 suites, including new `proofs/unit/fort-live-ui-and-audit.test.mjs`).
  - **Fort Sim Inspector**: `PASS (baseline=0, current=0, delta=0)` across all 8 families in `572ms`; **21 provisional constants registered, 0 unflagged**.
  - **Protected boundaries**: Joseph-locked constants (base food cap `700`; hand caps: stone `2`, beams never, planks `4`, gold `200`; carrying capacities) and all **512 Argus plates** untouched.
- **NOT CLAIMED / Blocked in Sandbox Container**:
  - Headless Chromium (`chromium --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage --window-size=390,844`) timed out (`exit=124`) loading `http://127.0.0.1:18766/pillars/mythos/fort/index.html?keep` / WebGL2 in this container.
  - Therefore **no `390×844` before/after screenshots, no live click-through proof, and no worst-5% `requestAnimationFrame` frame times are claimed here**. Please verify live click-through (opening flow, Town Hall/Economy/Influence sheets, `#store-pop` dropdown clearance, and `anew.js` Start a New Town) on a real browser/device before marking the slice live-playable.
