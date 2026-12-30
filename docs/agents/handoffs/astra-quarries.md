# Fort 160 · Connected quarry

Review after the cart and delivery work in [#300](https://github.com/jpavia10/prometheus-hub/pull/300). That package builds on the warehouse merge in #299. Keep both release entries and the final matching service worker cache when integrating. No changes to buyable levels, production constants, prices, wages or the save format.

The [December 28 direction](../../../collaborators/FEEDBACK_muse.md) came from Joseph playing his town. Adjacent quarry tiles now share a cut, outer strata, machinery and an open loading deck. The existing workshop shares still determine actual output. The cart follows rails around gaps. The camera uses that same path. On the selected tile choose **Watch work** and use **Site**, **Hoist**, **Landing** or **Cart**. During paid construction, use **Watch construction**. A single hand-worked floor has skids. The wider works have one hoist at four and twelve tiles in these examples. Larger sites can add headgear.

## Gameplay captures

The original captures use fort157 before the warehouse change. Candidate images are from the quarry branch before combining the two changes. The yard test uses a fresh isolated town, a manually driven clock and seeded layouts. Construction images come from paid upgrades with real deliveries.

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
| 390 × 844 | 41,758 | 28,653 | 22 | 34 |
| 1440 × 900 | 52,757 | 38,006 | 32 | 44 |

On the 12-tile fixture, twelve jibs became one. Every test placement credited the sum of the individual production rates over simulated time. The cart moved six stones out of the visible pile and returned them on unloading. Physical displays show up to 240 whole stones per apron including the cart. The readout covers all whole units. Fractions stay in the economy.

## Reproduce

Serve the repository locally and run the following against the served root.

- `python3 tools/fort/check_workings.py http://127.0.0.1:8000 --worker --width 390 --shots /tmp/works`
- `python3 tools/fort/check_workings.py http://127.0.0.1:8000 --width 1440 --shots /tmp/works`
- `python3 tools/fort/check_quarry.py http://127.0.0.1:8000 --desktop --shots /tmp/upgrades`
- Use `--profile` with check_workings on each checkout for the seeded map frame. Use `--before` on fort157 for the original views.
- Run the full unit and Fort browser suites before release. On the combined town, recheck an old save, the paid construction path, the stock ledger and performance on an actual phone. Keep Joseph's personal save out of test fixtures.
