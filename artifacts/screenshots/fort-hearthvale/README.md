# Hearthvale field review

This is the authored home valley in [#476](https://github.com/jpavia10/prometheus-hub/pull/476). The founding survey includes the edge of the forest and the approach to the clearing. The mill reach and the southwest inlet are terrain for future development. The photographs below show the terrain, with no port or mill placed. The dusk shot uses the Atlas lookout.

| View | fort240 on main | Hearthvale on fort240 |
|---|---|---|
| Site selection | ![Main](old-clearing-phone-choice.jpg) | ![Founding survey and wagon cargo](paired-stores-phone-choice.jpg) |
| Forest cover | ![Main woods](before-phone-woods.jpg) | ![Hearthvale woods](after-phone-woods.jpg) |
| Mill bank | ![Former reach](before-phone-mill.jpg) | ![New reach](after-phone-mill.jpg) |
| Harbor | ![Former shore](before-phone-harbor.jpg) | ![Westhaven](after-phone-harbor.jpg) |
| Southwest dusk | ![Former lookout](before-phone-dusk.jpg) | ![New lookout](after-phone-dusk.jpg) |

## Young trees

The controlled stand uses three columns, oak, birch and pine, at four ages. Older juveniles have different branching from seedlings. The summer and winter cards use the same skeleton. Shapes change at age thresholds and scale between them. The mature stand still uses the game's existing tree scans. Continuous animated growth is left for a future pass.

| Season | Small copies of mature trees | Baked juvenile stages |
|---|---|---|
| Summer | ![Old summer](old-saplings-phone-summer.jpg) | ![New summer](saplings-phone-summer.jpg) |
| Winter | ![Old winter](old-saplings-phone-winter.jpg) | ![New winter](saplings-phone-winter.jpg) |

The [forester run](orders-phone.json) was separate from the fixture. A lumber crew felled a tree, a worker removed the stump, two manually planted trees and two naturally spread trees survived a reload. See [removal](orders-phone-removal.jpg) and [planting](orders-phone-planting.jpg). The [Rivergate run](journey-live-rivergate-phone.json) starts from the menu, travels, reloads away from home, returns and unloads. Only the active kingdom occupied the local plot.

## How to read the measurements

Chromium 140, SwiftShader, 390 × 844 CSS pixels, DPR 1. Five warmups, 40 panning frames with a one-pixel readback, median and mean of the slowest two in milliseconds. The browser ran on a shared host. Heap is one JS snapshot in MiB. This test cannot certify Galaxy frame rate, memory or Adreno behavior.

| Scene and revision | Median | Worst 5% | Calls | Triangles | JS heap |
|---|---:|---:|---:|---:|---:|
| [Main 707888b](before-phone-field.json) | 501.95 | 651.35 | 18 | 37,807 | 146.7 |
| [Valley 55cd53a](after-phone-field.json) | 531.90 | 636.80 | 18 | 39,744 | 149.3 |
| [Former saplings 0a90e2b](old-saplings-phone-growth.json) | 374.30 | 491.35 | 26 | 35,667 | 148.7 |
| [New saplings 55cd53a](saplings-phone-growth.json) | 326.55 | 438.55 | 26 | 27,835 | 161.8 |

The heavier forest cost about 6% more at the median. Tail timings varied across trials. In an earlier fort232 comparison, the denser view took 664.75 ms in the slowest 5% against 526.45 ms on main. The new measurements do not establish a speedup. The older sapling fixture predates fort240. The valley and sapling comparisons each used 19 textures. The 640 × 640 nursery replaces the two 1024 × 1024 fallback color targets on the photo path. No upstream engine or textures ship. The 5,861-byte sample module is generated with [the offline tool](../../../tools/fort/grow-saplings.mjs). [Credits](../../../pillars/mythos/fort/art/CREDITS.md).

Use the [field harness](../../../tools/fort/hearthvale-proof.cjs) with each selected revision served on localhost port 8787. Tags are `before`, `after`, `old-saplings`, `saplings`, `old-clearing`, `clearing` and `orders`, followed by `phone`. Use `node tools/fort/active-world.cjs live rivergate` for travel. The main comparison recorded a startup error reading towns. The candidate's build badge waits for the home panel and all candidate field runs reported zero page errors.

## Founding stores

The bar reads the wagon manifest until unloading starts. During unloading it counts only goods delivered to the yard and still there. The workforce and town purse stay unchanged until the founding controller finishes. The nine people in the bar come from the actual refugee roster. The test uses the existing 390 × 844 mobile viewport. It starts a fresh camp with the visible Make camp button and advances the real simulation between captures.

| Point in the opening | [Before](paired-original-phone-opening.json) | [After](paired-stores-phone-opening.json) |
|---|---|---|
| Site choice | ![Before choosing](paired-original-phone-choice.jpg) | ![Wagon manifest and nine people](paired-stores-phone-choice.jpg) |
| Unloading | ![Zeros while unloading](paired-original-phone-unload.jpg) | ![Only goods in the yard](paired-stores-phone-unload.jpg) |

[Later in construction](paired-stores-phone-tents.jpg) · [Completed camp](paired-stores-phone-camp.jpg) · [Reproduce in Chromium](../../../tools/fort/arrival-compat-proof.cjs)

The paired runs compare the same gameplay as f9f774c and c48e444. After five warmups the harness times 40 simulation and render steps from one third of the way through the unload, including a one-pixel readback. Both drew 39 calls and 69,534 triangles. Median and mean of the worst 5% were 686.65 and 964.95 ms before, 677.30 and 824.40 ms after. In [an earlier run during the large unit suite](stores-phone-opening.json) the latter averaged 1,673.25 ms in its slowest 5%. These samples show the variation on the shared software renderer. They cannot predict phone speed or establish that the HUD speeds up rendering.

Run the harness with tags `paired-original` and `paired-stores` against each served revision. The latter checks the changing labels, founder count, absence of clipping and return of working controls. The single-cart arrival experiments are [separate](https://github.com/jpavia10/prometheus-hub/tree/astra/fort240-hearthvale-arrival/artifacts/screenshots/fort-hearthvale/arrival).
