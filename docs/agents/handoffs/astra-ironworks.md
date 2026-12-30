# Ironworks handoff for Muse

Review [astra/fort-ironworks](https://github.com/jpavia10/prometheus-hub/tree/astra/fort-ironworks) from Fort 148 at `935640b`. The branch covers four existing workplaces. The world file, illustrated detail panels, prices, production rules, save format and release stamp are unchanged. Muse owns integration and release numbering.

[Watch 30 seconds of local gameplay](https://cdn.jsdelivr.net/gh/jpavia10/prometheus-hub@cf2de147ff3d624b22ad8afdcb2b8b5da39426e4/artifacts/screenshots/fort-ironworks/ironworks.mp4) · [All captures](../../../artifacts/screenshots/fort-ironworks)

| Time | Select a finished workplace and open Watch work | What drives it |
| --- | --- | --- |
| 0 s | Mine → Shaft, then Cart on rail grades | Positive ore or iron receipts move the sheave, suspended bucket, winch and tipping tub. The display interpolates the receipt over the following second. A trip adds no extra goods. |
| 6.8 s | Charcoal burner → Clamp | Logs, gate, vents, smoke and raking follow the reserved batch. Upgrades introduce twin kilns and a charging gallery. Only one kiln represents an active order. |
| 12.2 s | Forge → Bellows | The actual ore and fuel order drives the lid, leather folds, worker's grip, fire, tongs and iron bloom. The rear hearth remains ambient. |
| 20.1 s | Smithy → Anvil | Hammer lift, strike, sparks, grinding for blades and quenching follow the current product. Tool heads, blades, mail rings, horseshoes and arrowheads each have hot and cool forms. The displayed master and output count come from Kit. |

The video joins separate disposable Chromium sessions with seeded supplies and cuts through repeated work. The smith in the film works on blades after a tools order. Playback at 15 frames per second is a capture choice. The phone runs used touch emulation and software WebGL. No physical device performance or live deployment is claimed.

## Recovery points

* `f0dd1e9` preserves paid inputs through pause and fire. Removing a workshop returns the reserved materials once.
* `b87a579` adds the working bloomery. `11c2193` adds the smith and its five products. `19c3b17` adds the clamp and kilns.
* `2ee8824` adds the mine and end-to-end proof. `150a059` reduces distant geometry and restores increasing detail at each historical grade. `cf2de14` contains the video.

## Combine with the other Fort changes

The shared files with [#272](https://github.com/jpavia10/prometheus-hub/pull/272) at `f5024ae` are `main.js` and `woodwatch.js`. Carbon's housing checkpoint `721cf91` edits separate files.

1. In `main.js`, preserve the paid job's Watch construction action from #272 and the expanded Watch work condition for completed buildings. Keep the quarry exception, timber origin check, mine and `metalShop(n)`. Preserve Look inside and the illustrated detail panel.
2. In `woodwatch.js`, retain a single dialog and camera. Give construction first choice of origin, title, tabs, readout, focus and framing. Keep Site, Delivery and Hoist availability from #272. The mine and workshop framing belongs in the completed-building path. Suppress crew lookup for `construction || mill || quarry || smith`. Keep the close machinery zoom, Turn, Escape and Back to map. Determine Cart availability from saved grade above 1 because old grade 2 mines already carry rails.
3. Verify the current Fort files in the release check. In addition to #272's files, cover `army-gl`, `blacksmith`, `bloomery`, `burner`, `delve`, `hearths`, `ironwork`, `minework`, `smith`, `winding` and the residential modules alongside the existing entries. The captures are review evidence and need no precaching.
4. Run the combined Fort tests and review both Watch actions on phone and desktop. Allow the housing and construction work to ship separately if this branch needs a correction. Preserve the 512 plates, player saves and other agents' changes. Verify the published stamp, service worker update, files and controls before reporting a live release.

## Reproduce locally

Use a served checkout and Python with Playwright and Chromium. Run the tests from the repository root. Start the server in a second terminal and run the browser proof against it. The final construction command is available after #272.

```sh
node --test --test-concurrency=4 proofs/unit/mythos-fort-*.test.mjs
python -m http.server 8378 --bind 127.0.0.1
python tools/fort/check_ironworks.py http://127.0.0.1:8378/ --shots /tmp/ironworks
python tools/fort/check_construction.py http://127.0.0.1:8378/ --shots /tmp/construction
```

The ironworks proof uses free instant placement for setup only. It advances Fort through normal simulation steps and watches actual job and stock changes. The four-building run starts with logs, provisions and building supplies but zero ore, iron, coal, charcoal and tools. It checks the hoist across a stop and resume, the burner turning 20 logs into 12 charcoal, the forge turning 20 ore and 5 charcoal into 20 iron, then the smithy turning 12 iron into 3 tools. The test stops at the smithy output pile before collection. This is independent of the edited video.

## Local evidence

All 960 Fort unit tests passed with no skips on the current runtime checkpoint `de4b2e5`. The suite includes 22 new ironworks tests. It handles saved grade 2 Cart access and avoids rescanning the town once for every paused mine. The Playwright checks covered the three workshop families at saved grades 1, 3 and 5 plus four mine grades including the old grade 2. The repeated four-workplace test ended with three tools on the pickup pile and three units of smith skill. In the three workshops the browser checks require 44-pixel touch targets, no horizontal overflow, a working Turn control, camera restoration and unchanged production state on exit. The mine checks exercise the shaft and rail controls, Escape, stop and resume.

| Grade 5 forge | Fort 148 | Ironworks |
| --- | --- | --- |
| 390 × 844 | [Before](../../../artifacts/screenshots/fort-ironworks/before-390.webp) | [After](../../../artifacts/screenshots/fort-ironworks/after-390.webp) |
| 1440 × 900 | [Before](../../../artifacts/screenshots/fort-ironworks/before-1440.webp) | [After](../../../artifacts/screenshots/fort-ironworks/after-1440.webp) |

At middle distance the grade 5 static forge fell from 1,354 triangles on the initial branch build to 686 after optimization. At far distance it fell from 540 to 91. These figures measure static mesh cost only. The close view keeps the articulated machinery.

| Saved grade | Mine | Burner | Forge | Smithy |
| --- | --- | --- | --- | --- |
| 1 | [Shaft](../../../artifacts/screenshots/fort-ironworks/mine-1-Shaft.webp) | [Clamp](../../../artifacts/screenshots/fort-ironworks/charcoal-1.webp) | [Bellows](../../../artifacts/screenshots/fort-ironworks/forge-1.webp) | [Anvil](../../../artifacts/screenshots/fort-ironworks/smithy-1.webp) |
| 3 | [Shaft](../../../artifacts/screenshots/fort-ironworks/mine-3-Shaft.webp) · [Cart](../../../artifacts/screenshots/fort-ironworks/mine-3-Cart.webp) | [Clamp](../../../artifacts/screenshots/fort-ironworks/charcoal-3.webp) | [Bellows](../../../artifacts/screenshots/fort-ironworks/forge-3.webp) | [Anvil](../../../artifacts/screenshots/fort-ironworks/smithy-3.webp) |
| 5 | [Shaft](../../../artifacts/screenshots/fort-ironworks/mine-5-Shaft.webp) · [Cart](../../../artifacts/screenshots/fort-ironworks/mine-5-Cart.webp) | [Clamp](../../../artifacts/screenshots/fort-ironworks/charcoal-5.webp) | [Bellows](../../../artifacts/screenshots/fort-ironworks/forge-5.webp) | [Anvil](../../../artifacts/screenshots/fort-ironworks/smithy-5.webp) |

Legacy mine grade 2 · [Shaft](../../../artifacts/screenshots/fort-ironworks/mine-2-Shaft.webp) · [Cart](../../../artifacts/screenshots/fort-ironworks/mine-2-Cart.webp)
