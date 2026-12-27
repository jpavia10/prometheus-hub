## 2026-12-26 (14:55 PST) — Neon Stack `fort106`–`fort111` + `GA-48` Artwork + AI Budgets/Tribute Proposal

- **Base**: `origin/main` = `bd9def2` (`fort105` live, PR #256 `5dd215f`)
- **Branch**: `neon/fort-106` (branch-and-PR handoff bundle; **never merged to `main`**)
- **Honest Status Labels**: `read` (full source audit) / `tested` (Node 18 unit suite green) / `saw-live: none` (sandbox Chromium blocks `localhost` via `ERR_BLOCKED_BY_ADMINISTRATOR` — Sebastian to click-verify in FM-8 play after merge)
- **Self-Grade**: **2/10** on Joseph's **3/10** ceiling (no live browser click-verify from sandbox; geometry/cart/stockyard rendering parked for Claude until Wed 2026-12-30)

### Shipped Commits (`fort106`–`fort111`, sequential full `DEPLOY_STAMP.txt` + `sw.js` + `SHARED_LOG.md`)
1. **`fort106` (`d4c4997`) — Build Queue `"Current goal: undefined"` fix**:
   - Exported `goalText(R)` in `pillars/mythos/fort/js/ledger.js` reading `g.say || g.t` + progress `· ${g.now || 0} of ${g.n}`.
   - Click-path audit: read-only text in `#sheet`; `worksLive()` updates `.goalsay` text in-place without rebuilding action buttons; guards missing `R.goal()`.
2. **`fort107` (`1b45882`) — Toast layer & Dismiss `×` reachability**:
   - `pillars/mythos/fort/fort.css`: `#toast{z-index:12}` above `#tray`/`#card`/`#store-pop`, flex row layout, `44×44` `button.x` touch target.
   - `pillars/mythos/fort/js/warn.js`: `perch()` appends `#toast` last in `document.body` when no dialog is open and schedules `requestAnimationFrame` re-perch when `r.width === 0` on first paint.
   - Click-path audit: `#toast` sits at `z-index: 12` above tray/card; Dismiss `×` and action link are sibling flex children with `44×44` hit box and never rebuilt mid-click.
3. **`fort108` (`a22f3e3`) — Stores hover AND phone tap breakdown for EVERY resource**:
   - Exported `storeBreakdown(R, r)` in `ledger.js`: covers `wood` (`timber`, `beams`, `planks`, `firewood` + cap), `food` (larder kinds), `stone`/`iron`/`gold`, cap + status (`near cap`/`full`), rate/min, and last-5m ledger (`R.books.told(r)`).
   - `fort.css`: multi-line hover tooltip (`white-space: pre-line`, `pointer-events: none`, `z-index: 10`) on `#stores [data-r]` + `#store-pop` (`z-index: 9`, `44×44` close `×`).
   - `army.js`: `#stores` uses `<div role="group" tabindex="-1">` with `<button data-r>` cells (valid HTML, preserves `$("#stores").focus()`). Tapping any resource opens `#store-pop` without diving into the full ledger, includes a `"Your stores"` button, and `count()` updates `#store-pop` text nodes in-place without rebuilding Close `×` or `"Your stores"`.
4. **`fort109` (`7c5f07d`) — Build menu & placement detail L1 production rates**:
   - Exported `rateLine(t)` in `menu.js` strictly from `MAKES[t]` (`realm.js`) and `RECIPE[t]` (`trades.js`) — L1 output/min, inputs, and workers (zero invented constants).
   - Wired in `Menu.tell()` (`menu.js`) and `planAt()` (`main.js`). Pure read-only `<small class="rate">` / `<p class="rate">` text; zero tap interception or z-index impact.
5. **`fort110` (`35a359d`) — Goal chain teaches Granary early right after fields**:
   - Inserted `{ id: "granary", say: "Build a granary", ok: (h) => h.granary, gift: c(40, 20, 60) }` in `GOALS` (`realm.js`) immediately after `fields`, and mapped `granary: "granary"` in `NEXT` (`main.js`).
   - **Zero economy constants changed**: `BASE.food = 700` STAYS per Joseph's ruling; `HOLDS.granary.food = 900` unchanged.
6. **`fort111` (`f3e61a6`) — Sound FM-3 triggers, mute/volume, no autoplay pre-tap, attribution**:
   - Added `Sound.cue(kind)` (`sound.js`) strictly gated on `this.on && this.ac?.state === "running"` with 250ms per-cue throttle; added procedural fallback for `"fall"` (casualty) so casualties are audible even before `fall.webm` decodes.
   - Wired all 6 FM-3 triggers: `build` (`main.js` `sound.build`), `raid` (`army.js` `play("horn")`), `casualty` (`army.js` `play("fall")`), `toast` (`main.js` `sound.cue("toast")`), `caravan` (`army.js` `traders.news` -> `sound.cue("caravan")`), `season` (`main.js` `turnSeason` -> `sound.cue("season")`).
   - Updated `soundSheet()` attribution to credit `0 A.D.` by Wildfire Games under `CC BY-SA 3.0` for both music and sound effects.

### 2g. AI Budgets & Tribute Proposal (PROPOSE-ONLY — zero constants or `world.json` changed; awaiting Joseph)
1. **Neighbor AI Town Budgets (caps per town per game-day)**:
   - *Option A (Conservative)*: Each AI neighbor town gets a soft treasury cap of `400 gold` and `300` of each staple (`wood`/`stone`/`food`), regenerating at `50%` of player L1 base rates so neighbors stay alive without flooding caravan trade.
   - *Option B (Tiered by town size)*: Small hamlet `250g`, market town `600g`, fortified keep `1,200g`, scaling caravan lot sizes (`1x` / `1.5x` / `2x`).
2. **Tribute Schedule (for allied/vassalized camps or neighbor pacts)**:
   - *Option A (Seasonal)*: Once per season change (`turnSeason`), allied neighbor/camp sends a single tribute cart (`10%` of surplus, capped at `80 wood / 60 food / 40 gold`) — visible in `Your stores` last-5m ledger and triggers `sound.cue("caravan")`.
   - *Option B (Demand-driven)*: Player requests tribute on a 10-minute cooldown with trust cost (`-5` trust per demand, `0` cost if trust >= 80).
3. **Existing Economy Proposals Still Awaiting Joseph**:
   - Food cap `700` **CLOSED / STAYS** per Joseph's 2026-12-26 ruling.
   - Market spread (`2.25x -> 1.75x`) and gold choke (`market 6 -> 9/min` or keep/hall `-25%`) remain **propose-only**; untouched in code.

### 2h. Blocked / Deferred Items (Honest Accounting)
- **Market `Size` button / building sizing flow**: **BLOCKED** — requires live browser click-verify (sandbox Chromium blocks `localhost`) and intersects with geometry/layout sizing parked for Claude (returns Wed 2026-12-30).
- **Town-visit freeze**: **BLOCKED** — cannot reproduce in sandbox without live WebGL/localhost browser; needs Sebastian's FM-8 play stack trace / console log before patching blindly.
- **Geometry / cart animation / stockyard literal piles**: **PARKED FOR CLAUDE** (returns Wed 2026-12-30).

### Lane 1 Artwork Queue
- **`GA-48` (What They Eat, 4/4)**: **DONE & UPLOADED** to Drive `From Gemini` (`GA-48_1..4.png`, `GA-48_1..4.json`, `DONE_GA-48.json`).
- **Remaining Queue**: `GA-49`–`GA-62` (14 groups).

---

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

---

## 4. Fort112–Fort114 Log (2026-12-26, branch `neon/fort-112` on `2b6e6f9`)

- **Verification honesty**: `read` (source inspected), `tested` (Node unit tests green), `saw-live: none` (sandbox Chromium blocks `localhost` with `net::ERR_BLOCKED_BY_ADMINISTRATOR`; Sebastian click-verifies live after merge).
- **Grade**: **2/10** on Joseph's **3/10** ceiling.
- **Economy / World**: Zero changes to `world.json` or `realm.js` economy constants (`BASE`, `COST`, `MAKES`, `HOLDS`, `WORTH`, `deal`). Food cap `700` stays per Joseph's ruling; market spread / gold choke / AI budgets & tribute proposals remain propose-only awaiting Joseph.

| Stamp | Scope | Files | Click-Path Audit & Fix | Status |
|---|---|---|---|---|
| **fort112** (`e599392`) | Menu price ghost-size confusion | `js/menu.js`, `js/main.js`, `mythos-fort-menu-price-stability.test.mjs` | **DOM rebuild**: `planForm()` rebuilds `#card` only on placement/resize transitions, not town commits; `menu.beat()` updates in-place with key guard. **Tap eater / z-index**: inline text in `#card` (z8). **Undefined/stale state**: `unplan()` and `pickPiece()` now always clear `form = lastGood = null; brush1 = 0` even when `!plan`; `form` is tagged with `piece` and `planAt()` drops stale `form` when `form.piece !== piece`; enlarged `planForm()` cards display `Base: ...` (`basePriceSay(piece)` from `costOf(t, 1)`) beside `said(much)`. | **done** (`read`, `tested`, `saw-live: none`) |
| **fort113** (`c6dd04d`) | Watermill wet placement & water off-land boundary | `js/main.js`, `mythos-fort-watermill-placement.test.mjs` | **DOM rebuild / tap eater / z-index**: uses existing `#card` (z8) and `#toast` (z12, 44×44 dismiss). **Undefined/edge state**: `tileWet` lowers shoreline threshold to `< -.62` (matching `envoys.js` `DRY`) and checks `stackOf(x, y).some(b => isWater(b.type))` so freshly placed `pond`/`moat` always count; `openGround()` allows player-built `pond`/`moat` in the 1-tile outer border (`!onFoot`) instead of rejecting via `stands(X, Y)` while keeping the 2×2 footprint on dry land inside Joseph's plot (including adjacent off-land natural water); `inTheWay("dry")` and `putHere()` guide players to build a pond or moat on their land. | **done** (`read`, `tested`, `saw-live: none`) |
| **fort114** (`57946dc`) | Wireable metadata/icons (no geometry) | `js/menu.js`, `mythos-fort-menu-metadata.test.mjs` | **DOM rebuild / tap eater / z-index**: data-only `SEE` keyword cross-links (`watermill` ↔ `pond`/`moat`/`stream`/`river`, `dock` ↔ `water`/`river`/`lake`) + automated check that all `TYPES` have non-empty `forWhat` and all 13 `GROUPS` have valid SVG icon paths. | **done** (`read`, `tested`, `saw-live: none`) |

### Blocked (Honest)
- **Market `Size` action & town-visit freeze**: **blocked** — requires live WebGL/browser profiling & click-verification (sandbox Chromium blocks `localhost`) and touches 3D geometry/scene streaming (parked for Claude/Duet returning Wed 2026-12-30). Not claimed fixed.

### Artwork Queue (Lane 1)
- **GA-49 (What They Wear — 8/8)**: **done** — 8 PNGs (`GA-49_1.png`–`GA-49_8.png`, 2720×1530 matte gouache on `#5C6052`), 8 JSONs, and `DONE_GA-49.json` (17 files) uploaded to Drive `From Gemini`.
- **Remaining**: `GA-50`–`GA-62` (13 groups).

## 2026-12-26 — Gemini Neon (`fort115`–`fort116`, branch `neon/fort-115` on `6c3c281`) + `GA-52` Artwork

### Lane 1 — Artwork (`GA-52` Lord Joseph and the Heroes in Action)
- **DONE (12/12)**: Generated and uploaded 25 files (12 × 2720×1530 PNG + 12 JSON metadata with `story` & 3 `look_for` items + `DONE_GA-52.json`) to Drive `From Gemini`.
- **Remaining queue**: `GA-53`–`GA-62` (10 groups).

### Lane 2 — Joseph Cart Lane (`fort115`–`fort116`)
- **`fort115` (`844ded4`) — Heavy-load cart dispatch & light-only hand-carry (`haul.js`)**:
  - Root cause: `haul.js:50` blocked carts whenever `n < MAN * 3` (60), so single wall tiles (`24` stone) and short wall stretches (`48` stone) were refused by carts and hand-carried by foot porters (`MAN = 20` stone each).
  - Fix: Exported `HEAVY = Set(["stone","logs","beams","planks","iron"])`, `HEAVY_CART = 12`, `HEAVY_HAND = 10`. Carts now dispatch for any job or salvage heap with `>= 12` heavy units and haul up to full `CART = 160`. Foot porters skip heavy goods `>= 12` and only carry light goods (`<= MAN`) or small heavy remainders (`< 12`, capped at `HEAVY_HAND = 10`).
  - Tests: `proofs/unit/mythos-fort-cart-hauling.test.mjs` (4/4 pass) + `proofs/unit/mythos-fort-haul.test.mjs` (14/14 pass).
- **`fort116` (`72fd2b0`) — Literal cart load visuals & per-wood-kind delivery animation (`goods.js`, `traffic.js`, `sites.js`)**:
  - Fixed off-center stone block placement on cart bed (`aboard()` now centers 2×5 masonry rows at `±0.048` with running-bond stagger on upper courses).
  - Made wood-kind stacks on the cart bed distinct: `logs` stack in a 4-3-2-1 pyramid cradle overhanging the tail (`z = -0.02`), `beams` stack in a crisp 5-wide squared grid (`p_beams` refined to `.032×.032×.44`), and `planks` stack in 2 wide flat staggered columns.
  - Added pure helper `cartPiecePose()` in `goods.js` wired into `sites.js` so cart loading/unloading differs per material (`logs` roll off the side, `beams` slide straight off the rear tailboard, `planks` lift vertically and fan sideways, `stone` hefts and lowers off the bed).
  - Tests: `proofs/unit/mythos-fort-cart-visuals.test.mjs` (4/4 pass).
- **Guardrails verified**: Zero `world.json` or economy constant changes (food cap `700` untouched; market spread/gold choke/AI budget proposals remain propose-only); stockyard literal bounded rendering remains parked for Claude; `DEPLOY_STAMP.txt` + `sw.js` synced at `fort116`.
- **Verification**: `read` (`haul.js`, `goods.js`, `traffic.js`, `sites.js`, `mythos-fort-haul.test.mjs`, `FEEDBACK_muse.md`), `tested` (all listed unit tests green in Node), `saw-live: none` (sandbox Chromium blocks localhost; needs Sebastian live click-verify after merge).
- **Fort grade**: **2/10** (on Joseph's 3/10 ceiling).

## 2026-12-26 — Neon Update (fort117–fort119 + GA-53 Done)
- **Branch**: `neon/fort-117` stacked on `ce6279a` (`fort115`–`fort116` cart stack). Never merged to `main`.
- **Completed**:
  - `fort117` (`1dc7f8d`): Joseph per-good hand-carry caps in `haul.js` (`HAND_CAP`: `stone:2, beams:0, logs:0, planks:4, gold:200, firewood:6, iron:2, food/bread/grain/flour:10, tools:2, cloth/clothes:2, barrels:0, water:2, blankets:2`). Carts haul everything over cap or 0-cap. Updated `mythos-fort-cart-hauling.test.mjs` + added `mythos-fort-hand-caps.test.mjs`.
  - `fort118` (`f7eb253`): Fixed menu price partial FAIL after paint (`main.js` `commitBulk()` passed `talOf(up)` into `hintLine`, leaving `.m-cost` stuck on the multi-tile stroke total instead of restoring base price per tile). Passes `null` sum on commit while preserving Undo. Added `mythos-fort-menu-price-paint.test.mjs`.
  - `fort119` (`c9b958b`): Per-home storage (`homestores.js`, wired into `realm.js`, `winter.js`, `comforts.js`, `haul.js`, `ledger.js`, `army.js`, `main.js`). Every home stores `food`, `firewood`, `clothes` (spare clothes) + inferred `water`, `tools`, `blankets`; consumption draws from homes first before town stores; low homes (<40%) queue real `haul.loads["home:<id>"]` cart/hand replenishment jobs; visible on home building card and ledger (`Home storage`); safe migration for old saves without `homes`. Added `mythos-fort-home-storage.test.mjs`. Zero changes to town `BASE`/`HOLDS`/`START` economy constants (`BASE.food` stays `700`).
- **Proposed Per-Home Caps (awaiting Joseph sign-off / tuning)**:
  - `cottage` L1: food 18, firewood 14, spare clothes 3, water 6, tools 2, blankets 3
  - `house` L1: food 24, firewood 18, spare clothes 4, water 8, tools 2, blankets 4
  - `townhouse` L1: food 36, firewood 24, spare clothes 6, water 12, tools 3, blankets 6
  - `manor` L1: food 60, firewood 40, spare clothes 10, water 20, tools 4, blankets 10
  - Level scaling: `round(base * (1 + 0.35 * (level - 1)))`.
- **Parked / Blocked**:
  - Home interior visuals and literal bounded stockyard rendering remain parked for Claude (Wed 2026-12-30).
  - Economy proposals (market spread, gold choke, AI budgets) remain propose-only awaiting Joseph; town food cap stays 700.
  - Sandbox Chromium blocks `localhost` (`saw-live: none`; Sebastian FM-8 click-verifies live).
- **Artwork**: `GA-53` (The Other Towns, 14/14 pictures — 29 files incl. PNG+JSON+`DONE_GA-53.json`) uploaded to Drive `From Gemini`. Remaining queue: `GA-54`–`GA-62` (9 groups).
- **Self-Grade**: 2/10 (Joseph ceiling 3/10).

## 2026-12-26 — Neon Update (fort120 + GA-54 Done)
- **Branch**: `neon/fort-120` stacked on `ecc4544` (`fort119` live via PR #260). Never merged to `main`.
- **Completed**:
  - `fort120` (`a836b47`): Wireable metadata & icons (no geometry, no economy/HOME_CAPS edits):
    - Exported `HOME_ICONS` (16x16 SVG paths for all 6 `HOME_GOODS`) in `homestores.js` and wired inline `<svg class="hs-ic" aria-hidden="true">` icons into `homeCardBlock()` in `ledger.js`.
    - Added `water: "water"` and `blankets: "blankets"` to `CALL` in `goods.js` so bill/tooltip lookups never return `undefined`.
    - Added menu search metadata aliases (`SEE` in `menu.js`) for `cart`/`carts`/`wagon` (`warehouse`), `pantry` (`house`/`cottage`/`townhouse`/`manor`), `blankets` (`weaver`/`tailor`), and `bucket`/`buckets` (`well`).
    - Added `proofs/unit/mythos-fort-icons-metadata.test.mjs` (45/45 pass across Neon `fort106`–`fort120` + `haul` suites).
- **Blocked / Parked**:
  - Market `Size` / town-visit freeze remain **blocked** (require live WebGL/localhost browser profiling + 3D geometry/scene streaming; sandbox Chromium blocks `localhost`).
  - `HOME_CAPS` unchanged while awaiting Joseph sign-off; economy food cap stays `700`; market/gold/AI proposals remain propose-only awaiting Joseph; stockyard & home interior visuals parked for Claude (Wed 2026-12-30).
- **Artwork**: `GA-54` (Ships, Boats and Travelers, 6/6 pictures — 13 files incl. PNG+JSON+`DONE_GA-54.json`) uploaded to Drive `From Gemini`. Remaining queue: `GA-55`–`GA-62` (8 groups).
- **Self-Grade**: 2/10 (Joseph ceiling 3/10).

## 2026-12-26 — Neon Update (fort121 + GA-55 Done)
- **Branch**: `neon/fort-121` stacked on `d8ef777` (`fort120` merging). Never merged to `main`.
- **Completed**:
  - `fort121` (`8e16a94`): Ledger & stores breakdown home-storage icon/metadata polish (zero geometry or economy changes):
    - Added `.hs-ic`, `.homestores`, and `.homes-grid`/`.homes-pill` styling in `fort.css`.
    - Upgraded `homesRow()` in `ledger.js` to render 6 icon-labeled SVG pills (`HOME_ICONS` + `HOME_LABELS` + `aria-label`) alongside the text summary.
    - Surfaced `In N home(s): have/cap food|firewood` in `storeBreakdown()` (`ledger.js`) when hovering/tapping Food or Wood on the top bar.
    - Added `proofs/unit/mythos-fort-ledger-icons.test.mjs` (48/48 pass across Neon `fort106`–`fort121` + `haul` suites).
- **Blocked / Parked**:
  - Market `Size` / town-visit freeze remain **blocked** (require live WebGL/localhost browser profiling + 3D geometry/scene streaming; sandbox Chromium blocks `localhost`).
  - `HOME_CAPS` and market/gold/AI economy proposals remain unchanged awaiting Joseph sign-off (`BASE.food` stays `700`); stockyard & home interior visuals parked for Claude (Wed 2026-12-30).
- **Artwork**: `GA-55` (What Time and Trouble Do to a House, 8/8 four-stage strips — 17 files incl. PNG+JSON+`DONE_GA-55.json`) uploaded to Drive `From Gemini`. Remaining queue: `GA-56`–`GA-62` (7 groups).
- **Self-Grade**: 2/10 (Joseph ceiling 3/10).

## 2026-12-26 — Neon Update (fort122 + GA-56 Done)
- **Branch**: `neon/fort-122` stacked on `8c5a849` (`fort121` live). Never merged to `main`.
- **Completed**:
  - `fort122` (`fb259ef`): Tree grounding investigation and 3 code-side fixes (zero `world.json` or economy changes):
    1. **Scanned tree atlas (`art/trees-n.webp`) per-cell trunk foot**: Pixel-alpha inspection (`alpha >= 0.42`, WebGL `flipY=true`) found 5 cells whose lowest opaque trunk pixel sat above the hardcoded `0.20` UV foot: `ash` cell 2 (`0.277`), `willow` cell 6 (`0.205`), `bare` cells 11/12 (`0.254`), `barebirch` cell 13 (`0.279`), plus `pine4` cell 4 (`0.197`). Exported `TREE_FOOT_PH` in `flora.js` and added `uniform float uTreePh` + `const float TREE_FOOT[16]` in `TREE_VERT` (`glsl.js`) so photo-atlas trees use their per-cell foot while procedural trees retain `0.20`.
    2. **Street View (`eye.js`, `uEye.w > 0.`) ortho lift bug**: `scene.js` kept `uTanP = tan(0.66)` and `uCosP = cos(0.66)` active during perspective Street View, so `TREE_VERT` lifted trees by `fr * uTanP` (~0.60 tiles / ~4.8m). Guarded `TREE_VERT` so `uEye.w > 0.` sets `fr = 0.`, `cosP = 1.`, `tanP = 0.`, and clamped `max(uCosP, .18)` in ortho.
    3. **Slope-aware grounding embed**: Exported `treeSink(land, x, y, s)` in `woods.js` (`0.04 + Math.min(0.18, dh)`) and applied it in `treesIn()` (replacing flat `h - .03`), and bumped `scene.js` `tree()` embed from `.03` to `.04`.
    - Added `proofs/unit/mythos-fort-tree-grounding.test.mjs` (73/73 pass across Neon `fort106`–`fort122` + `woods` + `haul` suites; `saw-live: none`).
    - **Claude geometry note**: Billboard cards on steep cliffs or close-up 3D roots/trunks remain a Claude geometry lane (Wed 2026-12-30) if FM-8 still sees billboard edge lift on extreme slopes.
- **Blocked / Parked**:
  - Market `Size` / town-visit freeze remain **blocked** (require live WebGL/localhost browser profiling + 3D geometry/scene streaming; sandbox Chromium blocks `localhost`).
  - `HOME_CAPS` and market/gold/AI economy proposals remain unchanged awaiting Joseph sign-off (`BASE.food` stays `700`); stockyard & home interior visuals parked for Claude (Wed 2026-12-30).
- **Artwork**: `GA-56` (FIRE, SMOKE, LIGHT, WEATHER — 8/8 eight-frame strips on pure black; 17 files incl. PNG+JSON+`DONE_GA-56.json`) uploaded to Drive `From Gemini`. Remaining queue: `GA-57`–`GA-62` (6 groups).
- **Self-Grade**: 2/10 (Joseph ceiling 3/10).

---

## 2026-12-26 — Neon Update (`fort123`–`fort125`, branch `neon/fort-123`)

- **Artwork Lane**: Complete (`GA-01` through `GA-62` all uploaded to Drive `From Gemini`). No artwork lane active.
- **Fort Grade**: **2/10** (ceiling 3/10). `saw-live: none` (sandbox headless Chromium blocks `localhost`); Sebastian FM-8 click-verifies live.

### 1. Cart & Builder Bottleneck Audit + `fort123` Fix (`b359584`)
- **Pre-`fort123` Audit (`haul.js`, `realm.js`, `foreman.js`)**:
  - **Cart count**: Started at `1` cart; each completed `warehouse` added `+level`, capped at `9` (`free` mode min `5`).
  - **Porter count**: `Math.max(2, Math.min(22, 2 + Math.floor((R.spare || 0) * 0.7)))`.
  - **Speed & load/drop**: `WHEEL = 1.05` (`×1.12` kit carts, `×1.7` paved road, `×(1 - 0.3*mud)` off-road, `×0.92` loaded / `×1.12` empty); `PACE = 1.15`; cart load `2.4s`, drop `2.0s`.
  - **Bottleneck #1 (Dispatch throttle)**: `haul.js:69` dispatched at most `n < 1` carrier every `0.42s`, starving multi-cart fleets.
  - **Bottleneck #2 (Single-site half-empty carts)**: `haul.js:60` bound a cart (`CART = 160`) to a single site (`h.w = id`). Four 24-stone wall stretches triggered 4 separate 15%-full round trips.
  - **Bottleneck #3 (Idle villager pool / serial builders)**: `realm.js:183` assigned all `want(w)` builders to site #1 while ready site #2 sat at 0 hands, and idle villagers (`R.spare`) gave no active-site build assist.
- **`fort123` Code Changes (zero economy constants changed)**:
  - Unthrottled parallel dispatch in `haul.js` (`look = 0.32s`, dispatches all idle carts then all idle porters in parallel).
  - Cart batching & multi-drop staging (`h.drops = [{ id, load, yard }, ...]`): fills up to `CART = 160` across queued sites sharing the same depot (respecting priority order first, then nearest-next stop routing), shrinks `h.load` per drop for literal `sites.js` cart rendering, updates `foreman.js` `bring()`/`taken()` for downstream stops, and guarantees 100% resource conservation if a mid-route stop is cancelled.
  - Idle villager hauler/builder pool: raised porter utilization (`floor(spare * 0.85)`, cap `24`), split free builders across ready non-prioritized sites in parallel when `Haul` is active (preserving legacy non-`Haul` builder test), and added non-hauling idle villager assist (`helperBoost` up to `+50%`).

### 2. Permanent Fleet Cap Proposal (Propose-Only for Joseph — No Constants Changed)
Currently cart fleet cap is warehouse-only (`1 + sum(warehouse.level)`, max `9`). Proposed permanent fleet expansion for Joseph sign-off:
- **Option A — Workshop Cart Bay (extends existing `workshop`)**:
  - Each `workshop` level adds `+1 cart` (and raises max fleet cap from `9` → `14`), no new building required.
- **Option B — Dedicated Stable / Wainhouse (recommended for Stronghold feel)**:
  - **L1 Wainhouse / Stable** (`160 wood [40 logs, 60 beams, 60 planks], 80 stone, 60 gold`): `+2 carts`, raises fleet cap to `12`.
  - **L2 Heavy Stables** (`240 wood, 140 stone, 120 gold`, requires Blacksmith horseshoes): `+2 carts` (cap `16`) and upgrades new carts to 2-horse wagons (`CART = 320`).
  - **L3 Royal Stables**: `+2 carts` (cap `20`), `+15%` road speed.
- Awaiting Joseph's sign-off before adding any building cost or cap constants.

### 3. Resource Framework Audit & Proposal (Propose-Only for Joseph — No Constants Changed)
- **Audited Current State (`goods.js`, `realm.js`, `homestores.js`, `traders.js`)**:
  - **5 Top-Bar Core Resources**: `wood` (`logs` + `beams` + `planks`), `stone`, `food` (larder kinds: `bread`, `grain`, `beans`, `greens`, `fruit`, `fish`, `mutton`, `venison`, `ham`, `eggs`, `honey`), `iron`, `gold`.
  - **53 Local Wares (`WARE`) + Trader `RARE` goods**: full craft chains already exist in `goods.js` (`firewood`, `hemp`/`cloth`/`clothes`/`leaf`, `flour`, `beer`/`cider`/`mead`/`wine`, `ore`/`coal`/`silver`/`salt`/`jewels`, `milk`/`cheese`/`smoked`/`charcoal`, `tools`/`arms`/`shoes`/`arrows`/`mail`, `wool`/`hides`/`leather`/`boots`/`saddles`, `lard`/`candles`/`feathers`, `clay`/`sand`/`glass`/`barrels`/`furniture`/`pots`/`brick`/`rooftile`/`lime`/`ashlar`, `bluedye`/`reddye`/`yellowdye`, `medicine`, `flax`/`linen`/`strings`/`bows`/`rope`).
  - **Home Storage (`homestores.js`)**: 6 household goods (`food`, `firewood`, `clothes`, `water`, `tools`, `blankets`).
- **Proposed Framework & Progression Tiers (awaiting Joseph)**:
  - **Tier 1 (Camp)**: `logs`, `stone`, `firewood`, `food`, `water`.
  - **Tier 2 (Town Crafts)**: `beams`, `planks`, `flour`/`bread`, `hemp`/`cloth`/`clothes`, `iron`, `tools`, `rope`, `barrels`, `blankets`.
  - **Tier 3 (Masonry & Comfort)**: `ashlar`, `brick`, `rooftile`, `lime`, `glass`, `furniture`, `candles`, `cheese`, `smoked`, `arms`, `bows`, `arrows`, `boots`, `shoes`.
  - **Tier 4 (Citadel & Trade)**: `coal`, `silver`, `jewels`, `mail`, `saddles`, `medicine`, dyes, trader `RARE`.
  - **New Resource Gap**: `water` and `blankets` exist in `HOME_GOODS` (`homestores.js`) but are not yet town-level `WARE` items with explicit well/weaver production & bucket/cart hauling. Propose adding `water` (wells/aqueducts) and `blankets` (weaver from `wool`/`cloth`) once Joseph approves.
  - **3-Role Storage Split + Stronghold Literal Piles Spec (Claude Geometry)**:
    1. **Open Stockpile / Yard**: bounded outdoor pad for bulk construction goods (`logs`, `beams`, `planks`, `stone`, `ashlar`, `brick`, `rooftile`, `iron`, `ore`, `coal`, `firewood`). Literal 1-to-1 piece count (`70 beams` looks like `70 beams`), fill footprint before stacking height, overflow stated in ledger.
    2. **Granary**: food-only vault (`BASE.food = 700` stays).
    3. **Warehouse → Home Storage**: enclosed craft/wares store feeding per-home buffers (consumed from home first).

### 4. Priority Queue UI & Click-Path Audit (`fort124`, `70dbe97`)
- **Click-Path Findings**:
  - `main.js:32` (`C.after`) previously called `j.replaceWith(workCard(id))` every `400ms` unconditionally, destroying DOM under an active finger tap on `"Do this first"`, `"Set aside"`, `−`, `+`, or `"Call it off"`.
  - `main.js:32` (`news.live`) could rebuild `#sheet-b` via `worksSheet()` while the user was pressing a queue button.
- **Fixes**:
  - Guarded both `#card .job` and `#sheet-b` live updates with `!matches(":active")`.
  - Added `#1/#2/...` rank badges (color-coded for priority/paused), `Pause`/`Resume` toggle alongside `Do first` (44×44 touch targets) in `ledger.js`/`main.js`/`fort.css`, auto-unhold on promote, and in-place `worksLive()` updates without DOM rebuilds.

### 5. Phone Fullscreen & Responsive Thin-Strip Fix (`fort125`, `40257f1`)
- **Root Causes**:
  - `fort.css` used `height: 100%` instead of `100dvh`, lacked `--safe-l`/`--safe-r` landscape notch insets, and had `@media(min-width:760px) and (max-height:560px){#tray.menu{height:min(264px,calc(100dvh - 110px))}}`, which squeezed the 3D canvas to a 0–58px thin strip on phone landscape (`<= 560px` tall) and left only ~21% open viewport on compact portrait phones (`<= 740px`).
  - `main.js` `size()` read `innerWidth`/`innerHeight` instead of `window.visualViewport` and did not listen to `orientationchange`.
- **Fixes**:
  - `100dvh`/`100vw` canvas + `--safe-l`/`--safe-r` insets, PWA fullscreen meta tags in `index.html`, `visualViewport` + `orientationchange` tracking in `main.js`, `#tray.menu` capped to `min(196px, 36dvh)` on `max-height: 560px` and `min(260px, 38dvh)` on compact portrait (`<= 740px`), compact `#dock` (`44px`), and `#pills` hidden during build mode on short viewports.

### 6. Still Blocked / Parked / Awaiting
- **Awaiting Joseph**: `HOME_CAPS`, permanent cart fleet cap (Workshop/Stable), resource framework progression/new resources, market spread/gold choke, AI budgets/tribute. (`BASE.food = 700` untouched.)
- **Parked for Claude (Wed 2026-12-30)**: buildings, per-tile floors, Stronghold literal stockpile rendering, home interiors, animations, character neck. Astra 5% hold.
- **Blocked Honest**: market `Size`/town freeze (no code change without root-cause repro).
