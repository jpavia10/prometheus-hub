# Fort 160 · Connected quarry

Review after the cart and delivery work in [#300](https://github.com/jpavia10/prometheus-hub/pull/300). That package builds on the warehouse merge in #299. Keep both release entries and the final matching service worker cache when integrating. No changes to buyable levels, production constants, prices, wages or the save format.

The [December 28 direction](../../../collaborators/FEEDBACK_muse.md) came from Joseph playing his town. Adjacent quarry tiles now share a cut, outer strata, machinery and an open loading deck. The existing workshop shares still determine actual output. The cart follows rails around gaps. The camera uses that same path. On the selected tile choose **Watch work** and use **Site**, **Hoist**, **Landing** or **Cart**. During paid construction, use **Watch construction**. A single hand-worked floor has skids. The wider works have one hoist at four and twelve tiles in these examples. Larger sites can add headgear.

## December 29 · Joseph · direct

Joseph flagged the intersections at quarry corners. In the initial version each tile drew half rails to its centre, and unused branches crossed the shuttle. The revision runs one pair of rails from the cut to the loading deck. Each turn has concentric rails and radial sleepers. The truck rides the curve on its front and rear axles. A short stop leaves room for the headgear in a narrow cut.

| Same camera in the 12-tile test town | Earlier track | Revised track |
| --- | --- | --- |
| Corner | [Square overlap](../../../artifacts/screenshots/fort160/rail-unbent-corner.webp) | [Open curve](../../../artifacts/screenshots/fort160/rail-curve-corner.webp) · [Loaded cart](../../../artifacts/screenshots/fort160/rail-curve-turn.webp) |
| Full site | [Unused spurs](../../../artifacts/screenshots/fort160/rail-unbent-full.webp) | [Running line](../../../artifacts/screenshots/fort160/rail-curve-full.webp) |

In a separate geometry check I enumerated all 4,095 nonempty footprints in a 4 × 3 grid for two camp locations. All 24,150 joins met at the boundary. All 595,482 sampled cart positions stayed on the connected footprint.

At 1024 × 760, zoom 429, the close-up went from 34,165 triangles and 32 draw calls to 32,691 and 34. These are controlled poses in Chromium with software WebGL. Inspect every direction with the geometry tests. Check a fresh L-shaped cut and an old irregular site in the release build.

## Expanding and upgrading

Choose **This tile** for a single upgrade. On a phone, compare the prices for the [gantry](../../../artifacts/screenshots/fort160/390-gantry-quote.webp) and the [crane](../../../artifacts/screenshots/fort160/390-crane-quote.webp). The second price names the machinery and the number of eligible tiles. It advances the lowest benches one paid step and keeps higher ones unchanged. Wait until all crews have finished before ordering another site upgrade. Normal construction, call-off, undo and deliveries still apply.

Starting with four tiles, add eight adjacent tiles. The two upgrade orders for all twelve use 720 and 1,440 wood respectively at existing prices. In the controlled paid town each split into two six-tile jobs. Reopening the fresh test town kept one connected site with twelve grade-five tiles and no pending jobs. This verifies the layout and grades. The economy can continue to receive stock when a town reopens.

## Gameplay captures

The original captures use fort157 before the warehouse change. The corner comparison above uses the original quarry branch and this revision. The staged construction close-ups below come from the earlier single-tile upgrade test. The yard test uses a fresh isolated town, a manually driven clock and seeded layouts. Construction images come from paid upgrades with real deliveries.

| View | Phone before | Phone after | Desktop before | Desktop after |
| --- | --- | --- | --- | --- |
| One tile, hand tools | [1](../../../artifacts/screenshots/fort160/390-before-1-Site.webp) | [1](../../../artifacts/screenshots/fort160/390-1-Site.webp) | [1](../../../artifacts/screenshots/fort160/1440-before-1-Site.webp) | [1](../../../artifacts/screenshots/fort160/1440-1-Site.webp) |
| Four tiles, gantry | [4](../../../artifacts/screenshots/fort160/390-before-4-Site.webp) | [4](../../../artifacts/screenshots/fort160/390-4-Site.webp) | [4](../../../artifacts/screenshots/fort160/1440-before-4-Site.webp) | [4](../../../artifacts/screenshots/fort160/1440-4-Site.webp) |
| Twelve tiles, powered crane | [12](../../../artifacts/screenshots/fort160/390-before-12-Site.webp) | [12](../../../artifacts/screenshots/fort160/390-12-Site.webp) | [12](../../../artifacts/screenshots/fort160/1440-before-12-Site.webp) | [12](../../../artifacts/screenshots/fort160/1440-12-Site.webp) |

| Close-up | Touch, 390 × 844 | Desktop, 1440 × 900 |
| --- | --- | --- |
| Hoist | [Phone](../../../artifacts/screenshots/fort160/390-12-Hoist.webp) | [Desktop](../../../artifacts/screenshots/fort160/1440-12-Hoist.webp) |
| Loading deck | [Phone](../../../artifacts/screenshots/fort160/390-12-Landing.webp) | [Desktop](../../../artifacts/screenshots/fort160/1440-12-Landing.webp) |
| Loaded rail cart | [Phone](../../../artifacts/screenshots/fort160/390-12-Loaded.webp) | [Desktop](../../../artifacts/screenshots/fort160/1440-12-Loaded.webp) |
| Paid upgrades | [Gantry](../../../artifacts/screenshots/fort160/390-building-1.webp) · [Crane](../../../artifacts/screenshots/fort160/390-building-2.webp) | |

## Performance and limits

An isolated seeded 12-tile map frame, using identical zoom on each checkout and Chromium software WebGL, produced these scene counters. The cart and machinery share geometry but the additional rock faces and stations require additional batches. The cost on a physical handset remains unmeasured.

| Viewport | Triangles before | Triangles after | Draw calls before | Draw calls after |
| --- | ---: | ---: | ---: | ---: |
| 390 × 844 | 41,758 | 27,179 | 22 | 36 |
| 1440 × 900 | 52,757 | 36,532 | 32 | 46 |

On the 12-tile fixture, twelve jibs became one. Every test placement credited the sum of the individual production rates over simulated time. The cart moved six stones out of the visible pile and returned them on unloading. Physical displays show up to 240 whole stones per apron including the cart. The readout covers all whole units. Fractions stay in the economy.

## Reproduce

Serve the repository locally and run the following against the served root.

- `python3 tools/fort/check_workings.py http://127.0.0.1:8000 --worker --width 390 --shots /tmp/works`
- `python3 tools/fort/check_workings.py http://127.0.0.1:8000 --width 1440 --shots /tmp/works`
- `python3 tools/fort/check_quarry.py http://127.0.0.1:8000 --desktop --shots /tmp/upgrades`
- `python3 tools/fort/check_quarry_expansion.py http://127.0.0.1:8000 --shots /tmp/expansion`
- `python3 tools/fort/check_workings.py http://127.0.0.1:8000 --corner --shots /tmp/track`
- Use `--profile` with check_workings on each checkout for the seeded map frame. Use `--before` on fort157 for the original views.
- Run the full unit and Fort browser suites before release. On the combined town, recheck an old save, the paid construction path, the stock ledger and performance on an actual phone. Keep Joseph's personal save out of test fixtures.
