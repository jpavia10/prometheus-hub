# Neon Handoff — `fort175` (renumbered from Neon fort174 on integration) Trade, Census & Construction Queue Legibility

- **Branch**: `neon/fort174-trade-census-queue` (branched from `origin/main` `1e79ca0` / `fort173`)
- **Stamp & SW Cache**: `fort175-places9-highwater3-arguscatalog1-argustitan1` (Sebastian: renumber on integration if another lane lands first)
- **Constraints**: Zero economy, price/spread, construction, carrier, or raid constants changed. Zero tests weakened. Saves and all 512 Argus plates preserved.

## Deliverables

### D1 — Market & Trade Legibility (`pillars/mythos/fort/js/trade-view.js`)
- **What changed**:
  - `computeTradeView(R, { journeys, now })`: reads live `R.prices(r)`, `WORTH`, and `LOT` (read-only) for wood, stone, food, and iron, surfacing current buy/sell prices, exact spread %, markup/discount vs base value, L1–L5 market spread ladder, recent session trade log (`recordTradeHistory`), and unified caravan & tribute schedule (`R.traders`, `journeys`, `R.pact`) with ETAs.
  - `evaluateTradeVerdict(R, { side, good, qty, goldTotal, source, who })`: plain-words pre-confirmation verdict for both Market lot trades and `Bazaar` caravan deals (emergency food buys, steep L1 spreads, storage overflow, risky food sales, gold reserve share, and Bazaar vs local Market rate comparison).
  - Wired into `bazaar.js` (`Bazaar.confirm()` now renders `.tv-verdict` before confirming; `"Trade & prices"` added to Bazaar header), `army.js` (`ledger()` adds `"Trade & prices"` and logs completed trades), and `main.js` (`tradeViewSheet()` + `"Trade & prices"` button on the **Market** inspect card).

### D2 — Population & Household Legibility (`pillars/mythos/fort/js/census-view.js`)
- **What changed**:
  - `computeTownCensus(R)`: computes bed occupancy vs home/camp capacity (`beds(R)`), households grouped by home building (`R.rooms` + unhoused/settlers' camp) with every member's name, age, role, and kin tag, workforce allocation by role, **who is idle and why** (infants/children under `ADULT`, paused workplaces in `R.stopped`, elders, no open workplace slot, age-gated slots), and recent life events (marriages/couples, births, arrivals, deaths from `R.people.log` and `R.graves`).
  - Wired into the **Town Hall** inspect card (`main.js` `choose()` -> `"Town census"`), the **population readout** (`#pop-btn` inside `#stores` in `army.js`, updated live in `count()` with `.warn` when unhoused > 0, keeping `#stores [data-r]` selectors untouched), and `army.js` `ledger()`.

### D3 — Construction Queue Legibility (`pillars/mythos/fort/js/queue-view.js`)
- **What changed**:
  - `computeQueueView(R, orderFn)` & `renderQueueViewSheet(...)`: builds directly on `foreman.js` (`stateOf`, `constructionReport`, `crew`, `carriers`, `crewSay`) without duplicating simulation rules. Shows every site in priority order (`#1..#N`), plain-words waiting-on reason, per-material staging pills (`got/need` with sub-resource icons and `Ready` / `+N en route` / `+N fetching` / `Short (X in store)` / `In store` tags), active carrier assignments with live ETAs, builder assignment, and estimated completion.
  - Wired into `main.js` `worksSheet()`, preserving `.row.work[data-id][data-rank]`, `Do first`, `Pause`/`Resume`, and `worksLive()` in-place refresh compatibility.

## Verification
- **Unit tests**: `62 / 62` passing across:
  - `proofs/unit/mythos-fort-fort175-package.test.mjs` (new: 5 test groups covering D1, D2, D3, wiring, constants, CSS 12px floor, lockstep stamp, and 512 Argus plates)
  - `proofs/unit/mythos-fort-fort173-package.test.mjs`, `fort169`, `fort163`, `fort162`, `menu`, `priority-queue-ui`, `build-queue-eta`, `stores-breakdown`, `raid-trial`.
- **Phone screenshots (`390×844` @ 2x DPR, visually inspected)**:
  - `fort174-01-trade-view.png`
  - `fort174-02-trade-verdict-confirm.png`
  - `fort174-03-town-census.png`
  - `fort174-04-construction-queue.png`

## Overlap & Integration Warnings (For Sebastian, Astra, Duet, Claude)
1. **Stamp & SW cache (`DEPLOY_STAMP.txt`, `sw.js`)**: Bumped from `fort173` → `fort174` by Neon; renumbered to `fort175` by Sebastian (Duet fort174 landed first) and added `trade-view.js`, `census-view.js`, `queue-view.js` to `sw.js` precache. Expected collision if another lane merges first; renumber in lockstep.
2. **Astra (returns 12:21)**: Zero edits to `realm.js`, `haul.js`, `traders.js`, `villagers.js`, `foreman.js`, or any economy/trade/construction/raid constants. If Astra later adds dynamic market price drift or new trader moods, `trade-view.js` reads `R.prices(r)` and `R.traders.list()` live so it will reflect changes automatically; `tierQuote()` in `trade-view.js` is only for the read-only L1–L5 spread ladder preview.
3. **Duet (interiors & Beacon)**: Zero edits to interior/peek/Beacon modules (`inside.js`, `peek.js`, `indoors.js`, `stroll.js`). `main.js` touches only `choose()` (adding `"Trade & prices"` on `market` and `"Town census"` on `townhall`), `worksSheet()`, and two new sheet functions (`tradeViewSheet`, `censusViewSheet`).
4. **Claude (stockpile presentation & animation finish)**: Zero edits to 3D geometry, rendering, or stockpile meshes. `fort.css` only appends new `#stores .pop-btn`, `.tv-*`, `.tc-*`, and `.qv-*` rules at EOF (all `font-size >= 12px`).
5. **`army.js` & `bazaar.js`**: Small surgical hooks in `stores()` (`#pop-btn` without `data-r`), `count()`, `ledger()`, and `Bazaar.confirm()`/`.open()`. Existing `#stores [data-r]` resource dropdowns and `worksPage`/`worksLive` in `ledger.js` are untouched.
