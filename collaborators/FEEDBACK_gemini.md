<!-- doc-status: current; normative: no (agent audit & delivery log) -->
# FEEDBACK from Neon (Gemini): Fort fort104–fort105 Stack & Open-Item Audit

**Date:** 2026-12-26  
**Base:** `origin/main` = `e83e5de` (`fort103`, PR #255 — Neon `fort94`–`fort102` + Sebastian `fort103` `#card` dialog z-index fix)  
**Branch:** `neon/fort-104` (branch-and-PR only; `main` untouched)  
**Grade (Joseph's 3/10 ceiling):** Fort remains **2/10** until live/phone verification on merged build.  
**Verification honesty:** All changes below are **read** and **tested** via Node 18 unit tests; **saw-live: none** (sandbox Chromium is blocked by administrator policy on `localhost`). Sebastian must click-verify live after merge.

---

## 1. Overlap Check vs. fort76–fort103 & FEEDBACK_muse.md

- **fort76–fort103**: All behaviors preserved intact (including Sebastian's `fort93` restart fix, `fort103` `#card:has([data-sure])` z-index 8 dialog layer fix, and Neon `fort94`–`fort102`).
- **`world.json` & economy constants (`realm.js`)**: **0 edits** — Economy Audit proposals from earlier entry still await Joseph's pick.
- **Note on `DEPLOY_STAMP.txt` prefix**: `origin/main` had `-fort102-` in `DEPLOY_STAMP.txt` prefix while `sw.js` had `-fort103-`; `fort104` synced both to `-fort104-`, then `fort105` bumped both to `-fort105-`.

---

## 2. fort104–fort105 Delivered Fixes (One Fix Per Commit)

| Stamp | Fix | Files | Click-Path Audit (DOM / Tap / Layer / First-Click) | Status |
|---|---|---|---|---|
| **fort104** | Unbury Stores panel toggles (`Rules` + habit switches) | `js/army.js`, `mythos-fort-stores-rules.test.mjs` | Promoted `Rules` (`Raiders`, `Build without limits`) and active town habit switches (`Smokeleaf`, `The tavern`, `The Red Lantern`, `Dice and cards`) directly below the 5 core resource rows, ahead of the long `"What your people make"` wares list, `"Beds and hands"`, and `"How it works"`. `#sheet[data-k="stores"]` is not rebuilt on tick (`news.live` only touches `works`; `panel()` only guards `save`), native `<dialog>` top-layer has no tap-eater, and `R.peace`/`R.free`/`R.comforts` are initialized on `Realm`. | **done** (`read`, `tested`) |
| **fort105** | Watermill water-adjacency placement check | `js/pieces.js`, `js/main.js`, `mythos-fort-watermill-placement.test.mjs` | Exported `needsWater(t)` and `hasAdjacentWater(tiles, isWetTile)` in `pieces.js`; `roomFor()` returns `"dry"` when placing/moving/resizing a `watermill` with no adjacent river/pond/moat (`heightAt < -1.15` or `isWater(L.name)`), `inTheWay("dry")` displays `"Put it beside water."`, and `openGround()` allows adjacent water tiles (blocking water only under the 2×2 footprint itself) so auto-place finds riverside spots. Existing built watermills in saves remain valid. `#card` sits at z8 (fort103) and disables `Build it here` (`off: !!why`). | **done** (`read`, `tested`) |

---

## 3. Code Audit of Remaining FM-7 / FM-8 Items (`read` only — no silent guesses)

- **Market Size free enlargement exploit (`read` at `main.js:47,123,128,159,162` & `realm.js:37,242–244`)**: Verified that `buildPlan()` bills `C.bill([b], (id) => mine.get(id))` -> `C.R.toward(b, was)` using `bulkOf(type, plan)` + `dear(s)`. For a 3×3 `market` (`COST = { wood: 440, stone: 240 }`), even adding a single yard tile (`g`, `sizeOf += 0.15`) raises `worth` by `+8 wood, +4 stone` (non-zero). The standard `Size -> pull -> Build it` path charges properly (matching FM-8's non-repro). Leaving open until Sebastian confirms whether a specific FM-7 path (e.g., `Full size` legacy upgrade at `main.js:269` or shrinking then re-enlarging) still reproduces live.
- **Claude/Gemini town-visit & Day freeze (`read` at `scene.js:74–156`)**: `fort84` frame-budget guards (`tryBatch`, `lackAt`, `tuftMap` cache) are present on `main`; live 1,000+ piece town-visit latency cannot be benchmarked in this sandbox (Chromium policy-blocked). Needs live verification by Sebastian.

---

# FEEDBACK from Neon (Gemini): Fort fort94–fort102 stack & Economy Audit

**Date:** 2026-12-26  
**Base:** `origin/main` = `f27f11c` (`fort93`, Sebastian's restart `keep()` bound fix, PR #254)  
**Branch:** `neon/fort-94-ring-count` (branch-and-PR only; `main` untouched)  
**Grade (Joseph's 3/10 ceiling):** Fort remains **2/10** until live/phone verification on merged build.  
**Verification honesty:** All code changes below are **read** and **tested** via Node 18 unit tests; **saw-live: none** (sandbox Chromium is blocked by administrator policy on `localhost`). Sebastian must click-verify live after merge.

---

## 1. Overlap Check vs. fort92/fort93 & FEEDBACK_muse.md

- **fort93 restart (`main.js:478` `keep0 = C.keep.bind(C)`, `anew.js`)**: **skipped-overlap** — untouched; restart stays one deduped control with two-step confirm, backup, undo, and anti-resurrection.
- **fort76–fort92**: All behaviors preserved intact (market bulk-buy confirm, build-refusal named amounts, toast z-index above tray/panels, remove confirm with salvage, barracks message, raid report, casualty alerts, beds honesty, seasonal minimap, save-sheet non-rebuild).
- **`world.json` & economy constants (`realm.js`)**: **0 edits** (strictly propose-only below).

---

## 2. fort94–fort102 Delivered Fixes (One Fix Per Commit)

| Stamp | Fix | Files | DOM / Tap-Path Audit | Status |
|---|---|---|---|---|
| **fort94** | Ring/shape confirm count mismatch (32 vs 28) | `js/main.js`, `mythos-fort-bulk-build-confirm.test.mjs` | `activeTilesOf(up)` filters out tiles where `wallTo()` adds 0 blocks; confirm header names both active tiles and multi-level block counts; `#card` is not rebuilt while confirm is open. | **done** (`read`, `tested`) |
| **fort95** | Menu search group mislabel (Bakery / Defense) | `js/menu.js`, `mythos-fort-menu.test.mjs` | `Menu.search()` updates `#pieces` `aria-label` to `Search results for <q>` / `Search` instead of leaving stale active tab (`Defense`); each result's `aria-label` includes its true group (`Food` for Bakery). `beat()` caches `!!this.seek` in key so buttons aren't rebuilt on tick. | **done** (`read`, `tested`) |
| **fort96** | Big map label overlap | `js/map.js`, `mythos-fort-map.test.mjs` | Pure `layoutLabels()` separates nearby labels (town, lord, neighbors, raiders' camp) vertically or flips left/right side within `[0.04, 0.96]`. Static spans with `pointer-events: none` never eat map canvas taps. | **done** (`read`, `tested`) |
| **fort97** | Build queue ETA + goal visibility | `js/foreman.js`, `js/ledger.js`, `mythos-fort-build-queue-eta.test.mjs` | `stateOf()` computes honest work duration ETA (`est`, `Est. about X minutes of work.`) for queued/waiting jobs; `worksPage()` renders `Current goal: ...` above queue; `worksLive()` updates `.goalsay` text in-place without rebuilding "Do first" buttons. | **done** (`read`, `tested`) |
| **fort98** | Goal pill hidden during raid | `fort.css`, `mythos-fort-warn.test.mjs` | Removed `body[data-warn] :is(#goal,#works){display:none}`; `#pills` already shifts below `#warn` via `top: var(--warned)` so `#goal` and `#works` remain visible and clickable below the raid strip; `body[data-warn=fire] #alarm{display:none}` preserved. | **done** (`read`, `tested`) |
| **fort99** | Toast expiry & link-dismiss UX | `js/warn.js`, `fort.css`, `mythos-fort-warn.test.mjs` | Default expiry raised `3200ms → 5500ms` (with `5000ms` floor for non-test toasts). Linked toasts render `span.msg`, `button.go`, and explicit `button.x` (`aria-label="Dismiss"`). Tapping `span.msg` or `×` dismisses cleanly without firing `m.fn()`; `#toast` only replaces children when `Q.on !== this.up`. | **done** (`read`, `tested`) |
| **fort100** | `"Show my town"` label & town name | `index.html`, `js/main.js`, `mythos-fort-show-label.test.mjs` | `#show` updated to `Tour this town` (and synced to `Tour <C.R.called>` in `panel()` without rebuilding the button); `showTown()` passes `C.R.called || me.name` to `script()` instead of hardcoded `"Joseph's Fort"`. | **done** (`read`, `tested`) |
| **fort101** | Save second-copy refused | `js/store.js`, `js/main.js`, `mythos-fort-save-second-copy.test.mjs` | Decouples primary IndexedDB `"joseph"` write from `"day-YYYY-MM-DD"` snapshot; prunes `day-*` snapshots beyond 7 days; on quota error, prunes all `day-*` and retries `"joseph"` once; surfaces `mine.secondError` in `saveSheet()`. Does not re-trigger `panel()` rebuilds. | **done** (`read`, `tested`) |
| **fort102** | Caravan timers & load visibility | `js/journeys.js`, `js/ventures.js`, `js/dispatch.js`, `mythos-fort-caravan-honesty.test.mjs` | `inTime()` formats hours+minutes (`in 1 hour 35 min`) and multi-day (`in 1 day 3 hours`) while preserving `<60m` test contract; `about()` shows return ETA while at partner town gates; `ventures.list()` exposes `planned` cargo so 0%-loaded caravans never show an empty cargo card. | **done** (`read`, `tested`) |

---

## 3. Economy Audit (PROPOSE-ONLY — Zero Constants Changed)

All figures below are **read** directly from `pillars/mythos/fort/js/realm.js:10–46` (`FINE = 4` for wood/stone/iron, `1` for food/gold):

1. **Wide Market Spread (`realm.js:45`)**:
   - `deal(r, l)` sets `sell = floor(v * (0.62 + 0.06 * l))` and `buy = ceil(v * (1.62 - 0.09 * l))`.
   - At Market Level 1: sell multiplier is `0.68`, buy multiplier is `1.53` → **2.25× buy/sell spread** (selling 200 wood yields ~7 gold; buying 200 wood costs ~17 gold). Even at Level 5: `0.92` vs `1.17` (1.27×).
   - **Proposal (awaiting Joseph's OK):** Narrow Level 1 spread to `sell: 0.72 + 0.05*l`, `buy: 1.42 - 0.07*l` (1.75× at L1 → 1.10× at L5) so emergency market trades aren't punishingly lopsided while keeping upgrades valuable.
2. **Gold Choke Point (`realm.js:15–21, 31`)**:
   - Starting gold is `160` (`START`), while a Keep costs `220` gold, Town Hall `160`, Bank `120`, Embassy `120`, Goldsmith `140`, and Level-1 Market produces only `6 gold/min` (with 3 hands), Tavern `2 gold/min`, Stall `0.75 gold/min`.
   - **Proposal (awaiting Joseph's OK):** Either lift Market Level-1 gold from `6 → 9/min` (and Stall `0.75 → 1.5/min`) OR reduce Keep/Town Hall gold costs by ~25% so mid-game progression isn't gated behind 30+ minutes of passive gold waiting.
3. **Storage Cap Ratios (`realm.js:42, 46`)**:
   - Base caps (`BASE`) are `wood 3,600 / stone 3,600 / food 700 / iron 1,200 / gold 900`.
   - A Warehouse adds `wood +3,600 / stone +3,600 / iron +1,600` (all ×`FINE=4`), whereas a Granary adds `food +900` (×1) and a Market adds `gold +400` (×1). Meanwhile `keep` requires `3,280 stone` (`820*4`) — 91% of base stone cap with zero margin unless a Warehouse is built first.
   - **Proposal (awaiting Joseph's OK):** Raise base `food` cap `700 → 1,200` (matching mid-sized winter food buffer) and `granary` `+900 → +1,400`, or surface a clear "Build Warehouse/Granary first" cap warning before players hit mid-game keeps.
