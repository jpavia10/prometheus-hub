<!-- doc-status: current; normative: no -->
# Fort 146 review for Sebastian

[PR #269](https://github.com/jpavia10/prometheus-hub/pull/269) · [GitHub Pages](https://jpavia10.github.io/prometheus-hub/) · 27 December 2026

**Release status** — Production served Fort 145 during this review. Fort 146 is a proposed update. Sebastian owns the merge and the production check. No personal town was opened. All settlements used for testing were local to isolated browser profiles.

## What reached production

[PR #267](https://github.com/jpavia10/prometheus-hub/pull/267) merged as `ed58a9a1529ac92f9ca31a99ee7edb4845033154`. Sebastian then committed [Fort 145](https://github.com/jpavia10/prometheus-hub/commit/7285994bd181b4ca62e3ac40ba701039e9e92521) directly. This review starts from `ba5845cbd32502c07e6772ab04d9ef33acedd876` on main.

| Build | Work found in history |
| --- | --- |
| 139 · 437491b | Carry and stage individual materials at stockyard scale. |
| 140 · 6441c77 | Exercise paid wall strokes, confirmation and demolition. |
| 141 · c64686a | Warehouse receiving bays and interiors furnished from stock. |
| 142 · 5460c7a | Hoists and staged house construction tied to the paid bill. |
| 143 · 5a77a26 | Crew timing for ropes, ladders, masonry and framing. |
| 144 · 35bd9c5 and 0675c82 | Keep phone placement taps clear of incoming news and retain readable construction counts. |
| 145 · 7285994 | Neon detail images, manifest, inspection cards and canonical building dimensions. Goods and unit helpers still needed menu controls. |

**Seen live** — A new browser profile opened [Mythos](https://jpavia10.github.io/prometheus-hub/pillars/mythos/) and tapped its ordinary Fort link with service workers enabled. The game opened and displayed the Lumber Camp illustration. Chromium reported a view-transition opt-in warning during navigation. The Fort still loaded. The deployment stamp, service worker, Fort index, CSS, manifest and 13 Fort modules matched the base checkout byte for byte. All 512 SVGs also matched. Each embedded WebP decoded at 640 × 480 with a distinct SHA-256 digest. This establishes file identity and dimensions. It does not establish the artistic quality of every illustration.

The production quarry helper gave **9.6 stone/min at internal grades 1 and 3**. Calling the multiplier as a function fixes this. The three quarry levels use grades 1, 3 and 5 internally. Their base rates are 9.6, 22.1 and 38.4 per minute. Actual yield still depends on the settlement. The warehouse already had its 3×2 footprint in the merged code. The regression check also verifies 2×3 after rotation.

## What players can inspect on the branch

[Manifest](../../../pillars/mythos/fort/art/detail-art-manifest.json) · [512 paths and test routes](../../../artifacts/screenshots/fort146/inventory.csv) · [Inspection UI](../../../pillars/mythos/fort/js/inspect.js) · [Detail calculations](../../../pillars/mythos/fort/js/detailpanel.js)

| Images | In-game route | Evidence |
| ---: | --- | --- |
| 393 | Build → choose any of 138 items → information button → picture → level | Selected each type with the game's picker and clicked its picture and every grade control. |
| 77 | Resource bar → Your stores → All goods | Opened each material or item, checked its picture and returned to the list. Relevant goods are also linked from inventory, warehouse, trade or equipment controls. |
| 22 | Army → Unit guide | Opened every unit, opponent and hero defined by the simulation. |
| 2 | Your stores → Hauling or Ships | Inspected the working carts and the ship reference. Ships are passing traffic. |
| 1 | Unit guide → Militia illustration | Reference only. No independent militia type or recruitment order exists. |
| 17 | Fields, residents, wood, building work, raider camp and incoming tribute | Staged nine crops, four resident roles and four world situations, then opened the actual game card and clicked its illustration. |

**512 accessible images** comprise 511 with a game subject and one reference-only militia image. No loose or duplicate file was needed. The images include multiple levels of the same building. The browser used DOM actions with a manual clock for this sweep, including staged world states. It checked the path, successful decoding, dimensions, uniqueness, notification element and unchanged town, construction, stock and troop selection across inspection. Replacing pictures now preserves any town notice that moved into the dialog.

| Phone | Desktop |
| --- | --- |
| [Before](../../../artifacts/screenshots/fort146/before390.jpg) · [After](../../../artifacts/screenshots/fort146/after390.jpg) | [Before](../../../artifacts/screenshots/fort146/before1440.jpg) · [After](../../../artifacts/screenshots/fort146/after1440.jpg) |
| [Warehouse levels](../../../artifacts/screenshots/fort146/warehouse-level5.jpg) · [Beams](../../../artifacts/screenshots/fort146/beams384.jpg) · [Hero](../../../artifacts/screenshots/fort146/hero384.jpg) | [Hero](../../../artifacts/screenshots/fort146/hero1366.jpg) · [Phone landscape](../../../artifacts/screenshots/fort146/menu-landscape.jpg) |

Pictures show controlled browser sessions, including the initial catalog comparison and the later enlarged cards. They are review evidence for this branch.

## Other Fort 146 changes

- Select a queued goal again to return to the site. The cost preview shows the timbers that will be paid without taking them out of storage. The existing wood substitution rules still apply.
- Route calculation and material payment had shared one variable. With the Fort 145 code, finding a path after paying for a town hall replaced the itemized bill with the string `[object Object]20`. A separate routing counter preserves the bill. The browser check now actually pays the current price of 9,240 stone before testing ashlar and lime. No town hall price was changed.
- A rack counted workshop timber as if it were in the warehouse. In a two-store test containing 120 logs of each species and 180 more logs elsewhere, the old view omitted all yew and half the ash. The new view indexes just the stored logs and shows all four lots of 120. Both regressions were reproduced against Fort 145.
- The dispatch queue considers in-transit stock, small leftover workshop loads, porter limits and the shared cart pool. Ordinary household supplies and work deliveries take turns. Explicit priority still wins. The cargo inspector reports active vehicles and loads.
- Held work stays on hold. Short absences respect material and crew limits. Longer absences still use the existing bulk settlement model. Slow frames can catch up more simulation steps.
- Fixed restart cancellation, serialized IndexedDB map writes, added read-back checks, surfaced storage failures and guarded the active writer with Web Locks. Browsers without those locks rely on the existing storage-event path. The backup map does not replace a complete town export.
- Added guards when switching between Tour and Walk, separated raid losses from theft, retained the underlying list when closing artwork and made more room for choices in landscape. There are no new services, fees, migrations or artwork copies. Prices, storage rules and shared world data remain unchanged.

## Shipping four houses

The [queue profile](../../../tools/fort/queue146.mjs) gives each house a paid order, advances the actual realm and carriers in 0.1-second increments, and records first material and completion times. Each row uses a fixed flat layout with a single wagon. Times are simulated seconds.

| Layout offset, spacing, grade | Fourth site receives material, 145 → 146 | All four finish, 145 → 146 |
| --- | ---: | ---: |
| −6 / 8, 3, 1 | 107.0 → 93.9 | 132.0 → 128.5 |
| 5 / 5, 2, 1 | 70.3 → 65.1 | 98.6 → 93.9 |
| −10 / 15, 4, 1 | 158.9 → 143.8 | 197.3 → 194.2 |
| −4 / 5, 3, 2 | 138.8 → 94.6 | 175.6 → 174.1 |
| 5 / 8, 3, 2 | 156.3 → 105.8 | 222.0 → 220.7 |

The first house finished at the same time in every pair. Sharing loads can delay the middle houses substantially. In the last layout the second house finished at 212.8 instead of 103.0. Using a warehouse and two carts gave identical before/after results for these five layouts. These are controlled comparisons. They do not predict every layout.

## What was exercised locally

- Chromium with software WebGL and emulated touch. This includes 384×832 and 832×384, 360×702, 390×844 and desktop checks at 1366×768 and 1440×900. The full build catalog was swept at the four phone sizes. All 138 entries were selectable at each size. Fullscreen entry and exit were checked separately. There was no physical S24 Ultra or device frame-rate measurement.
- A new settlement entered through the ordinary Fort page without test parameters. At 3× speed the player paid for a lumber camp, watched loaded carriers and repeated the same goal during construction. It returned to the active job. A house followed. Cancelling Start a new town left saving enabled. On reload the camp at (2505, 2508), house at (2504, 2511), empty job queue and 188.1 seconds of simulation time were restored. The Web Locks check kept a second tab from writing.
- Two consecutive Tour → Walk → Back to the map → Build → Look cycles completed with touch input at 384×832. Both camera modes closed, the clock advanced between cycles and the browser reported no script error. This short check does not measure frame rate.
- A separate synthetic Fort 145 save was opened on the same origin under Fort 146. The two original camp IDs, coordinates, levels and gold survived the switch. Canceling a restart, advancing a tick and reloading a second time preserved the new tick. No migration of a personal save or external sync was attempted.
- In a controlled settlement, an open yard, one warehouse and two warehouses retained the same totals for seven stocked goods. The grade 3 and grade 5 buildings split the 240 food into 90 and 150 indoors and the 1,040 stone into 390 and 650 outdoors. Stock by bay → material → close returned to the sheet. Both interiors supported floor changes and closing the roof. [Ground floor](../../../artifacts/screenshots/fort146/bay-ground.jpg) · [Upper floor](../../../artifacts/screenshots/fort146/bay-upstairs.jpg).
- The browser proof for clothing previously carried over 100 dressed people. Returning 94 spare outfits when the population fell to six prevented the tailor from being exercised. The food proof left home pantries full while simulating a shortage. Test setup now isolates those conditions. The assertions still require all three workshops to work and preserved food to be consumed. The livestock card now identifies pigs and eggs, and distinguishes blocked output, missing workers and finished goods awaiting pickup.

## Test record

| Check | Local result |
| --- | --- |
| Node unit suite | 2,318 passed, no failures or skips, including 15 Fort 146 tests. |
| Syntax and data | 1,231 JavaScript modules passed syntax checks. 302 JSON and web manifest files parsed. |
| Registry, service worker and integrity | Passed. Service worker audit found no missing files or broken references. |
| Branch delivery | All 19 checked release files and 512 illustrations matched the checkout on the local server. |
| In-game inspection | 512 distinct paths decoded on their corresponding controls. See the CSV for how each was reached. |
| Isolated browser scenarios | Construction and moving, home provisions, clothing workshops and livestock all returned the required results. |
| Full browser suites | No green result claimed. Earlier Fort runs reported a pending job, inherited test conditions and renderer crashes. The wider local run flagged TRANS-1, KIN-3D, KIN-ALBUM, WORLD-1, PILLAR-1, PLACE-1 and FORGE-1. It later stopped at the Garage log check when a record was undefined. No unrelated pillar was edited. The separate 40-page, 219-section script check passed. |

## Repeat the tests

From the repository root, with Node, Python, Playwright, Pillow and Chromium installed, run the server in one terminal and the checks in a second. Use an isolated browser profile for every settlement test.

```sh
python3 -m http.server 8377 --bind 127.0.0.1
```

```sh
node tools/registry/validate.mjs
node tools/audit/sw-precache-audit.mjs
node tools/audit/ecosystem-integrity.mjs
node --test proofs/unit/*.test.mjs
node tools/fort/queue146.mjs
python3 tools/fort/check_delivery.py http://127.0.0.1:8377/
python3 tools/fort/check_inspection.py http://127.0.0.1:8377/ --inventory /tmp/fort146.csv
diff -u artifacts/screenshots/fort146/inventory.csv /tmp/fort146.csv
python3 proofs/part.py fort http://127.0.0.1:8377/ --mock-weather --out /tmp/fort-proof.json
```

The delivery check compares the selected checkout and site byte for byte. Run it again from the published revision against https://jpavia10.github.io/prometheus-hub/ after release.

For the separate Hub checks use the `browser-proofs (rest)` job in [checks.yml](../../../.github/workflows/checks.yml), which sets up its own origin and public score fixture.

1. In a clean profile, navigate from [the Hub](https://jpavia10.github.io/prometheus-hub/) through Mythos and its Fort door. Verify the fetched stamp and the active service worker against the merged head. Repeat in a profile with the previous build cached. Preserve the profile's saves.
2. In an empty town, tap Next, inspect a lumber camp, return and confirm placement once. Watch stock fall only at confirmation and cargo arrive before building progress. Tap the same goal while busy, then build a house. Check refusal when the quoted price is unavailable. Compare the completed sites to the list after reloading.
3. Open Build → Trade → Warehouse, use the information control and tap the image, then compare all five levels. Confirm 3×2 for the standard footprint. Rotate and verify the footprint follows the plan. Tap a built warehouse, choose Look inside, open Stock by bay and inspect a material. Return to that sheet, then switch floors and replace the roof.
4. Tap the wood bar, open Your stores and All goods, filter for beams and move between timber types. Try Hauling and Ships. In Army, open the Unit guide and Sebastian. Check for a retained selection and no new placement, purchase, training or movement order. Repeat with the phone rotated and fullscreen enabled.
5. In Saved, select Start a new town and **Keep my town**. Advance the clock, reload and compare progress. While the settlement is open, load a second tab. Where Web Locks are supported, that tab should explain that the town is open elsewhere. Close the first tab, then retry.
6. For an upgrade check, serve the base from a disposable origin, create a test settlement and close the page. Replace the checkout served at that same origin with the candidate, reopen and verify the building IDs, levels, positions, goods, active jobs and next save. Keep a separate full export before using any personal town.

## Release checks still required

The warehouse controls and inspection paths have local browser evidence. A physical Galaxy S24 Ultra check, prolonged Tour and Walk use, gate alignment, distant auto-placement, night performance, long offline progress and every legacy save variant remain unverified. The project-wide browser run encountered timeouts outside Fort. Follow the final PR checks before merging. After deployment, record the merge SHA, live stamp, navigation path, fresh and returning browser results and any exceptions in the release handoff. A successful upload alone does not establish a working production release.
