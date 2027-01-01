# Neon Full-Scope PR #17 — Priority 4: UI Wiring Truth & Negative-Probe Integration Audit

- **Branch:** `neon/fort-pr17-priority4-ui-wiring-truth`
- **Base:** `b4cee79` (`origin/main` after Sebastian merged PR #394 / PR #15 and PR #395)
- **Author:** Neon (for Sebastian audit & merge; Joseph owns acceptance)
- **Date:** 2026-12-31
- **Scope:** Priority 4 of `docs/agents/handoffs/neon-coding-completion-prompt-20261231.md` — real first-build unlock splashes during play (non-pausing), verified 390×844 phone dropdown geometry with zero overlap, zero stale-Realm closures after new town, NPC roster pagination + async manifest re-render + HTML escaping, real live Wonders & Civic state (fixing hardcoded values and `Map.size` / `templateId` bugs), demonstrated Dev Sandbox isolation, and an upgraded 8-check Integration Audit CLI with 5 negative probes (zero tautologies).

---

## Summary of Changes

1. **Real first-build unlock splash during play, non-pausing (`fort-live-ui.js`, `main.js`)**
   - Added `liveUI.onBuildingCompleted(buildingOrType)` in `fort-live-ui.js`, wired into `main.js` at both `step()` (instant/crewless completed builds) and `onWork(e)` (completed crewed construction jobs).
   - Evaluates `progressionGate.onBuildingCompleted(type)` + `syncDevelopment("build_complete")` and displays `#fort-unlock-splash` (`data-pauses-simulation="false"`) once per real building type (ignoring walls/roads/decor).
   - Removed the premature splash that previously fired on tapping the opening-HUD Build shortcut button before placing a building.
2. **Zero stale-Realm / dead taps after new town (`fort-live-ui.js`, `fort-world-civic-ui.js`)**
   - Replaced stale `const R = C.R` and `const systems = ...` closures in both `installFortLiveUI` and `createWorldCivicSheets` with dynamic `getR()` / `getSystems()` / `getSys()` getters.
   - Automatically resets per-Realm UI tracking (`openingCollapsed`, `pickClearingMode`, `lastOpeningPhase`, `lastUnlockedCount`, `splash.shownIds`, pagination/filter state) whenever `C.R` is swapped on new town or reload.
3. **NPC roster pagination, async manifest re-render, and HTML/XSS escaping (`fort-world-civic-ui.js`)**
   - Added `PAGE_SIZE = 12` pagination (`Prev Page` / `Next Page` + `Page X / Y (A–B of N)` readout), resetting to page 1 on people-group filter change.
   - Wired `onLoaded` callback on `loadBatch001IntoRegistry()` so an already-open Settlers sheet automatically re-renders when Batch 001 finishes fetching.
   - Added `escapeHtml()` and escaped all interpolated NPC metadata (`name`, `peopleGroup`, `tradeArchetype`, `originRegion`, `shortBio`).
4. **Real Wonders & Civic live state — zero hardcoded values (`fort-world-civic-ui.js`)**
   - Fixed Wonders lookup to match active projects by `p.templateId === w.id` (instead of raw project ID key) and render real `Stage X/Y · stageName`.
   - Replaced hardcoded `"rain"`, hour `14`, and `hasStreetLanterns: false` with `resolveLiveWeatherKey(R, S)`, live `S.hour ?? R.hour`, live lamp/lantern check, and live ecology/building/population counts.
   - Fixed Civic sheet bugs where `sys.religion.clergy` (`Map`) and `sys.magic.giftedMages` (`Map`, previously misread as `sys.magic.mages` array) always showed `0`; added live standing civic institutions list (`School`, `Courthouse`, `Chapel`, `Minster`, `Library`, `Scriptorium`, `Healer's House`, `Apothecary`, `Theater`, `Bathhouse`, `Firehouse`, `Mage Tower`) and tolerance policy toggle.
5. **Dev Sandbox isolation demonstrated (`sandbox-and-progression.js`, `fort-world-civic-ui.js`)**
   - Added `isolatedState`, `mutateIsolatedResource()`, `saveToStorage()`, and `loadFromStorage()` to `DevSandboxSession`, strictly enforcing `SANDBOX_SAVE_NAMESPACE` (`mythos_fort_dev_sandbox_v1`) and rejecting writes to `NORMAL_SAVE_NAMESPACE` (`mythos_fort_town_save`).
   - Wired **Enter / Exit Dev Sandbox** and **Save Isolated (+500g)** controls in `openSandboxSheet()`, showing live proof that `Live Town Gold` stays untouched.
6. **Integration Audit CLI upgraded with negative probes & zero tautologies (`tools/fort/inspect/integration-audit.mjs`, `proofs/unit/fort-full-integration-audit.test.mjs`)**
   - Upgraded to 8 checks: (1) 8-family Sim Inspector compared against `baseline.json` (`baseline=0, current=0, delta=0`), (2) Provisional Config (27 constants, 0 unflagged), (3) Protected constants + pop9/camp truth + Joseph `HAND_CAP` limits, (4) Section 7 Regime guardrails, (5) 500×5 NPC library integrity, (6) Own buttons, hooks, all 8 sheets, dynamic `C.R` getters, and phone `#store-pop` CSS, (7) Sandbox runtime isolation, (8) 5 real negative probes (`runNegativeProbes()`) proving broken regime text, broken NPC records, missing prerequisites, illegal sandbox writes to `NORMAL_SAVE_NAMESPACE`, and sim baseline regressions all FAIL their validators.
7. **Unit test coverage (`proofs/unit/fort-ui-wiring-truth.test.mjs`)**
   - Added 5 dedicated unit tests covering first-build splash, `C.R` swap/new-town non-staleness, NPC pagination/escaping/re-render, real Wonders/Civic state, and Dev Sandbox isolation.

---

## Verification Evidence

### TESTED
- **Integration Audit CLI:** `node --loader ./tools/fort/inspect/esm-loader.mjs tools/fort/inspect/integration-audit.mjs` — **8 / 8 checks PASS**, including **5 / 5 negative probes** rejecting broken inputs.
- **PR #17 + Audit + Live UI Unit Tests:** `node --loader ./tools/fort/inspect/esm-loader.mjs --test proofs/unit/fort-full-integration-audit.test.mjs proofs/unit/fort-ui-wiring-truth.test.mjs proofs/unit/fort-live-ui-and-audit.test.mjs` — **21 / 21 PASS (0 fail)** (and 93/94 across `proofs/unit/fort-*.test.mjs`, where the sole failure is pre-existing legacy `fort-opening-hud.test.mjs` on `main` expecting pre-PR14 manual `arrive` button).
- **Live `390×844` Headless Chromium Mobile Verification (`capture-pr17.py`):**
  - **0 console/page errors** (`errorCount: 0`)
  - **12-frame `rAF` timing (software SwiftShader WebGL):** `p50 = 536.4 ms`, `p95 = 4480.6 ms`, `worst-5% mean = 4480.6 ms`
  - **Dropdown Geometry (`#store-pop` on `390×844`):** `visible: true`, rect `{ left: 10, top: 114, right: 274, bottom: 454, width: 264, height: 340 }`, `overlapMap: false`, `overlapWhen: false`, `overlapSide: false`, `overlapDock: false`, `withinViewport: true`.
  - **First-Build Splash:** `triggered: true`, `pausesSimulation: false`, `domVisible: true`, `data-pauses-simulation="false"`.
  - **Settlers Pagination:** `page1Cards: 12` (`Page 1 / 4`), clicked `Next Page` -> `page2Cards: 12` (`Page 2 / 4`).
  - **Wonders & Civic Live State:** `wondersHasLiveSkies: true`, `wondersHasHour: true`, `civicHasInstitutions: true`.
  - **Sandbox Isolation:** `liveGoldBefore: 160` -> `liveGoldAfter: 160` (`liveUntouched: true`), `sandboxSaved: true` under `mythos_fort_dev_sandbox_v1` with `5500` sandbox gold.
  - Visually inspected all 3 uploaded `390×844` PNG screenshots (`pr17-phone-01-dropdown-geometry.png`, `pr17-phone-02-settlers-pagination.png`, `pr17-phone-03-sandbox-isolation.png`).
- **Patch Hygiene:** Clean `git apply --check -R` reverse-apply on the exported `.patch`.

### NOT CLAIMED
- Not tested on physical iOS/Android GPU hardware (frame timings above are software SwiftShader WebGL).
- Pre-existing legacy `proofs/unit/fort-opening-hud.test.mjs` on `main` was intentionally left untouched in this PR.
- Priority 5 (visual redo queue + forest species variety & living expansion rendered) is queued next for PR #18; NPC portraits remain last per Joseph's direction.
