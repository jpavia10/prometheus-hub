<!-- doc-status: current; normative: yes -->
# Hearth: the plan after the 2 Dec 2026 review

An outside review (ChatGPT, 2 Dec 2026, read against main) scored Hearth 3.5/10 and the 3D dollhouse 8/100 (the owner's own score).
Its main point: the 3D house is not the product; the record of the house is, and the 3D view is one way into it.
Claude checked each finding against the code. This file lists what was true, what is fixed, and what is next, with the test each step must pass.
**No new Hearth features until steps 1 to 3 pass.**

## The findings, checked

| Finding | True? | State |
|---|---|---|
| Room sizes live in two places (Hearth's store and `data/house-config.json`); editing or adding a room does not change the 3D model | yes | **fixed d152** (step 1) |
| Stairs, furniture and some walls are placed by hard-coded numbers in `js/geometry-*.js`, not read from the config | yes | **fixed d152** (Gemini HEA-GEM-37) |
| The 3D lot is 58 x 88 ft; the config says about 50 x 70 ft | yes | **fixed d152**: 50 x 70 from the appraisal, in the config |
| Walk mode passes through walls and has no way to move on a phone | yes | **fixed d152**: walls stop you, doors let you through, a thumb pad moves you |
| The 3D frame loop kept running off screen | yes | **fixed d149**: no frames are requested off screen |
| "Contents worth" counts the purchase price when there is no value, and sends that to Midas and Aegis | yes | **fixed d150** (step 3) |
| A project's "before starting" gate could be ignored without a word | yes | **fixed d149**: starting a project the gate holds asks first |
| Upkeep had fixed 2026 dates and did not recur | yes | **fixed d149**: ticking a task logs the day and moves it to its next date by its cadence |
| The deck research cites both the 2022 and the 2025 California Residential Code; the 100 psf snow load is not confirmed for the parcel | yes | step 4 |
| No checks run on main | no | `checks` and `proofs-live` run on every push (GitHub check runs, not commit statuses); both passed on d148. `proofs/results.json` is an old local run (14 Nov) and is not the record; `STATUS.md` is |

## Steps

### 1. One room list (Claude) — done d152
- `data/house-config.json` is the one list of rooms: id, name, floor, size, position, and where each size came from (`provenance`).
- A size measured in Hearth is saved as an override of that room and the 3D model is rebuilt from config plus overrides.
- A room added in Hearth appears in the 3D model (as a box on its floor until it has a position).
- **Passes when:** changing the kitchen to 15 x 16 in Hearth changes the kitchen's walls in 3D and its label without a reload; a new room shows in 3D; the 19 rooms keep their ids, and every project, item and photo still opens its room.
- Checked d152 in a phone-size browser: the kitchen measured 15 x 16 reads "15x16 ft (measured in Hearth)" in 3D; a room added in Hearth (Workshop, 8 x 12) appears beside the house; all 20 rooms open their pages; 25 photos. (`house3d.js`)

### 2. A 3D model built only from the config (Gemini, one drop) — passed d152 (HEA-GEM-37)
Change only `pillars/hearth/js/` and `data/house-config.json`, keep the mount API in `js/README.md`, and add `rebuild(config)`.
- Every wall, opening, stair and fixture is read from the config; no coordinates in `js/` except the camera's.
- The lot comes from the config with its source; the 50 x 70 vs 58 x 88 question is answered there.
- Walk mode stays inside rooms and passes through doors only; on a phone a thumb pad moves you.
- On a Galaxy S24 Ultra (384 x 832 CSS px): at least 30 frames a second in Dollhouse, shadows no larger than 1024 px, the model up within 2 s of the config.
- With no WebGL the 2D plan shows every room on each floor with no label over another room.
- **Passes when:** the drop comes with a CHANGELOG that lists each line above and how it was checked, Claude's browser test passes it, and the rest of Hearth is unchanged.
- Checked d152: only js/ and the config changed; rebuild(config) works; the lot is 50 x 70 from the appraisal; walk stops at walls with a thumb pad on phones; shadows 1024; no frames off screen; the 2D plan clips every label to its room. Not yet proven: 30 frames a second on a real S24 Ultra (only software rendering here). Next round: names in narrow rooms are cut off in the 2D plan, and room labels overlap in the Dollhouse view.
- **d154 (5 Dec): Gemini's v17-v19 "studio" look merged onto this model** (owner: "Gemini did hearth work"). Gemini built v17-v19 on the
  d149 code, so as delivered they undid this step (stairs, furniture, decks and roof back to fixed numbers in js/, a 58 x 88 ft lot, no
  rebuild(), walk through walls, no thumb pad, 2048 shadows). Claude ported the look instead: v19's materials, sky, four light looks,
  sculpted furniture, pines, deck boards, gutters and Roof / Furniture / Yard toggles, with every position moved into the config
  (`fixtures` 38 -> 137, `lot.trees`/`shrubs`/`boulders`/`fencePosts`/`mailbox`, deck `plankFields`, roof `gutter`/`downspouts`/`rakes`,
  `lighting.points`; the trees moved inside the 50 x 70 lot). Static pieces are merged per material and room after each build: 192 draw
  calls a frame instead of about 1,300. Checked in a phone-size browser: v19's own pictures and the merge match view for view; rebuild()
  still widens the kitchen; walls still stop the walk; 2D plan without WebGL; no script errors. Software rendering: 7 frames a second
  outside (v19 as delivered: 4; d152: 13.5), so 30 on the S24 is still to be shown on the phone itself. Next round: HEA-GEM-41.

### 3. What things are worth (Claude) — done d150 (owner: "Do what you want")
- Items keep the price paid, the replacement cost and the market value as three fields; an unknown value stays unknown and is counted as unknown, not as the price paid.
- Midas and Aegis get the totals by kind (paid, replacement, market) and how many items have no value or no warranty papers.
- **Passes when:** an item with only a price paid adds nothing to "replacement value" and is counted under "no value yet". (Checked d150 in a phone-size browser: a test fridge with only a price paid and a test sofa with all three values: "To replace" holds only the sofa, "Paid" both, "No value yet" 1; the summary carries contentsValue 1200, contentsPaid, contentsMarket, itemsNoValue, itemsNoPapers.)

## Homework (2 Dec 2026)
Gemini: HEA-GEM-37 (step 2, the 3D rebuild), HEA-GEM-38 (photoreal cutaway pictures of each floor with tap areas per room), HEA-GEM-39 (step 4, the deck's code basis), HEA-GEM-40 (service life of 25 parts of the house). Muse: HEA-MUS-05 (second reader on HEA-GEM-39), HEA-MUS-06 (checks the cutaways against the photos). Queue pages: `pillars/hearth/docs/agents/QUEUE_gemini.md`, `QUEUE_muse.md`.

### 4. The deck's code basis (research)
- Which code edition Kern County enforces for a deck permit filed in 2026, and the ground snow load for the parcel's elevation, each from the county's or the state's own page.
- Until both are confirmed, Hearth labels its deck load numbers "not yet confirmed for this parcel".
