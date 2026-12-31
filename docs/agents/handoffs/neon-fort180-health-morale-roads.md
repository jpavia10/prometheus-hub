# Neon Handoff — fort180 (Neon fort178 package, renumbered on integration): Health & Healer, Faith & Morale, and Road & Path Legibility

- **Branch**: `neon/fort178-health-morale-roads` (based on `origin/main` `b411b71` / `fort177`)
- **Target Stamp**: `fort180-places9-highwater3-arguscatalog1-argustitan1` (Sebastian renumbers on integration if needed)
- **Scope**: Read-only legibility across three ordered deliverables. Zero economy, raid, morale, movement, or simulation constants changed. All saves and all 512 Argus plates preserved.

## Deliverables

### D1 — Health & Healer Legibility (`pillars/mythos/fort/js/health-view.js`)
- `computeHealthView(R)` & `renderHealthSheet(el, data, opts)` surface:
  - **Wounded soldiers & sick/unwell villagers by name & severity** (`Critical <45%`, `Wounded`/`Sick`, `Weak`/`Recovering`), sorted worst-first with HP progress bar and `See` jump button.
  - **Healer assignments & ward bed capacity**: live reads from `ward.js` (`BEDS`, `MEND`, `bedsIn`, `LAME`, `HURT`, `R.ward.houses()`, `R.ward.inside()`, `R.ward.teams` litter teams, and staffed healers).
  - **Medicine stock & Apothecary status**: live `R.res.medicine` / `R.cap.medicine`, active `1.5×` ward healing boost, `+25 HP` automatic villager medicine dosing (`comforts.js`), and Apothecary recipe/wait status (`trades.js`).
  - **Bathhouse hygiene & health bonus**: live `R.baths.clean`, `R.baths.heat`, `R.baths.health()`, and `R.baths.places()`.
  - **Projected recovery**: per-soldier ward ETA (with/without `1.5×` medicine boost) and per-villager recovery rate (`+2 + 2×min(3, heals) HP/min` or `-7 HP/min` during hunger) toward exact age/healer/bathhouse health ceiling.
- **Entry points**: Healer (`healer`), Apothecary (`apothecary`), and Bathhouse (`bathhouse`) inspect cards (`main.js` `choose()`), Town Census (`census-view.js`), and Your Stores (`army.js` `ledger()`).

### D2 — Faith & Morale Legibility (`pillars/mythos/fort/js/morale-view.js`)
- `computeMoraleView(R)` & `renderMoraleSheet(el, data, opts)` surface:
  - **Town-wide morale**: `R.people.mood` %, band (`High spirits` / `Content` / `Restless` / `Low morale`), and live `R.joy` output multiplier.
  - **What is raising vs lowering morale (plain words)**: food variety (`R.kinds()`), bathhouse (`R.baths.joy()`), comforts/cellars/finery/hearths/traders, civic & faith buildings, hunger, unmet household needs (`Faith`, `Company`, `Water`, `Food`, `Home`, `Bath`), and high-vice slow-morning drag.
  - **Morale by household**: groups `R.people.L` by home (`p.h` / Settlers' camp), computes live `R.people.happy(p)` and `R.people.needs(p)`, sorts **lowest-morale households first**, and lists missing needs + active court memory.
  - **Responsible buildings & events**: counts every standing civic/faith building (`chapel`, `shrine`, `theater`, `bathhouse`, `tavern`, `well`, `fountain`, `statue`, `library`, `school`, `clocktower`, `garden`, etc.) and lists active `R.court.feel` festival/ruling memories and pending `R.court.owed` promises.
- **Entry points**: Chapel (`chapel`), Theater (`theater`), Bathhouse (`bathhouse`), and Town Hall (`townhall`) inspect cards (`main.js` `choose()`), Town Census (`census-view.js`), and Your Stores (`army.js` `ledger()`).

### D3 — Road & Path Legibility (`pillars/mythos/fort/js/roads-view.js`)
- `computeRoadsView(R)` & `renderRoadsSheet(el, data, opts)` surface:
  - **Road network coverage**: completed & in-progress paved road tiles (`road`, `street`, `plaza`, `bridge`), weighted paved % across active corridors, mud penalty %, and exact cart (`+70%`, higher in mud) / porter (`+35%`) road speedups computed via live `haulSpeed()`.
  - **Slowest routes**: measured directly from live carrier trips (`R.haul.hands`), active construction sites (`R.works` depot → site), and active producer → depot corridors (`R.haul.way()` / `R.haul.depot()`).
  - **Ranked road-upgrade recommendations**: deduplicated per corridor, ranked by cart-weighted time saved per trip, showing unpaved tile count, exact seconds saved per trip, and a `See` button pointing to the unpaved midpoint.
- **Entry points**: Warehouse (`warehouse`), Workshop (`workshop`), Road (`road`), and Street (`street`) inspect cards (`main.js` `choose()`), Carrier View (`carrier-view.js`), and Your Stores (`army.js` `ledger()`).

## Files Touched
- **New**:
  - `pillars/mythos/fort/js/health-view.js`
  - `pillars/mythos/fort/js/morale-view.js`
  - `pillars/mythos/fort/js/roads-view.js`
  - `proofs/unit/mythos-fort-fort180-package.test.mjs`
  - `docs/agents/handoffs/neon-fort180-health-morale-roads.md`
- **Modified**:
  - `pillars/mythos/fort/js/main.js` (imports, `C.healthView` / `C.moraleView` / `C.roadsView`, `choose()` buttons, sheet openers, `window.__fort` hooks)
  - `pillars/mythos/fort/js/army.js` (`Your stores` `.plate-links` buttons for Health, Morale, Roads)
  - `pillars/mythos/fort/js/census-view.js` (`Health & healers` & `Faith & morale` footer buttons)
  - `pillars/mythos/fort/js/carrier-view.js` (`Roads & paths` footer button)
  - `pillars/mythos/fort/fort.css` (`.hv-*`, `.mv-*`, `.rv-*` phone-first styles, all `font-size >= 12px`, high-contrast `#f4ead5` parchment ink)
  - `DEPLOY_STAMP.txt` & `sw.js` (bumped to `fort180-places9-highwater3-arguscatalog1-argustitan1`, precaching the 3 new modules)

## Verification
- **Unit & Contract Tests**:
  - `proofs/unit/mythos-fort-fort180-package.test.mjs`: **7 / 7 passing** (health/healer, faith/morale, roads/paths, wiring, `fort180+` stamp lockstep, precache, CSS `12px` floor).
  - Targeted Neon regression suites (`fort169`, `fort173`, `fort175`, `fort177`, `fort178`): **38 / 39 passing** (the sole expected mismatch is `fort177`'s literal `fort177` stamp assertion now that `DEPLOY_STAMP.txt` is bumped to `fort180`; untouched per "no test weakened").
  - Zero simulation constants changed (`ward.js`, `villagers.js`, `realm.js`, `comforts.js`, `baths.js`, `haul.js`, `court.js` untouched).
- **Phone Screenshots (`390×844` @ 2× DPR, visually inspected)**:
  - `fort178-01-health-healer.png`
  - `fort178-02-faith-morale.png`
  - `fort178-03-roads-paths.png`

## Overlap Warnings for Collaborators
- **Sebastian (Integration)**: `DEPLOY_STAMP.txt` and `sw.js` are bumped to `fort180`; renumber both in lockstep if another PR lands ahead of this patch. Note that `fort178`'s own test asserts `>= 178` so renumbering forward will stay green.
- **Astra**: Zero overlap with producer/storage/raid simulation files; `health-view.js`, `morale-view.js`, and `roads-view.js` are pure read-only consumers.
- **Duet (Interiors & Beacon)**: Zero overlap with interior/walking/Beacon files.
- **Claude (Animation & Finish)**: Zero overlap with animation, mesh, or yard rendering files; only appended `.hv-*`/`.mv-*`/`.rv-*` classes at the end of `fort.css`.

- **Sebastian integration**: applied against fort179 main (`55bd5c5`), renumbered fort178 → fort180 (Duet took fort178, Claude lag fort179); stamp/sw/test/handoff renumbered in lockstep.
