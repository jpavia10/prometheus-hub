# Hearthvale with Duet’s arrival

For integration review only. [Hearthvale](https://github.com/jpavia10/prometheus-hub/commit/d5fc02180c3eadcf75044e8ba3db6dd414ab907f) with [Duet's fort240 head](https://github.com/jpavia10/prometheus-hub/commit/ef6000337d76063c085bef7a52c459eeb88ec1a7) and the [offline fix](../../fort-offline/README.md). The two review branches remain independent. Check their heads before resolving later changes.

The updated camp geometry, two parking places for one handcart, clearance report, tent construction, camera, warehouse transfer code and spare-wagon choices come from #479. The older trial layout here has been superseded. The combined main.js and opening-shot.js keep the forest survey, terrain and startup guards, opening camera control, founding counts and forestry input. No release bump. No owner verdict.

| Stage | Hearthvale with the fort240 opening | Hearthvale with Duet’s arrival |
|---|---|---|
| Confirm | ![Older choice](../paired-stores-phone-choice.jpg) | ![Latest choice](paired-joint-stores-phone-choice.jpg) |
| Unload | ![Earlier camp](../paired-stores-phone-unload.jpg) | ![Handcart camp](paired-joint-stores-phone-unload.jpg) |
| Build | ![First layout](../paired-stores-phone-tents.jpg) | ![Tents and yard](paired-joint-stores-phone-tents.jpg) |
| Decide about the wagons | ![Earlier choice](../paired-stores-phone-camp.jpg) | ![A settled camp](paired-joint-stores-phone-camp.jpg) |

The real Make camp button starts each run. Simulation steps advance the scene. By the first capture at one third of unloading time, the earlier crew had delivered 128 wood and 30 stone. The new crew had delivered 180 wood, 35 food and 25 gold. Both completed with nine people, one home plot and 429 wood, 66 stone, 130 food, 12 iron and 25 gold. These counts follow deliveries. The test did not grant stock.

| [Phone viewport, 390 × 844](../../../../tools/fort/arrival-compat-proof.cjs) | Median ms | Worst 5% ms | Draw calls | Triangles |
|---|---:|---:|---:|---:|
| [#476 with fort240](../paired-stores-phone-opening.json) | 677.30 | 824.40 | 39 | 69,534 |
| [#476 with #479](paired-joint-stores-phone-opening.json) | 679.90 | 824.90 | 61 | 71,585 |

Chromium 140 with SwiftShader at DPR 1. Five warmups then 40 simulation and draw samples with readback. Worst 5% is the mean of the two slowest. This is one paired run, with more draws in the closer shot. Re-run on a Galaxy before judging performance. Tags are `paired-stores` and `paired-joint-stores`.

The [cold offline test](joint-offline.json) installed 331 cache entries under the standalone worker, stopped the server, opened a new tab and [completed camp](joint-offline-camp.jpg) without failed JS or JSON requests or page errors. See [the original control](../../fort-offline/README.md). The active home world, opening, camp, forestry, roads, stocks and offline test selection passed 120 of 120 on the combined tree. Run under Bash from the repository root.

```bash
node --test --test-concurrency=3 proofs/unit/{fort-{pr4*,first-light,live-ui-and-audit,opening-*,hearthvale,saplings,forester-orders,roadwork,active-world,founding-stores},mythos-fort-{camp-*,stores-*,villagers},shared-experience-offline,hub-entrance}.test.mjs
node tools/fort/offline-boot.cjs joint-offline .
```

Separate checks still owed include physical device input, Adreno terrain, long play and review of the finished world. This selection does not cover every Fort test.
