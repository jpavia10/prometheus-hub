Emulated: headless Chrome 157.0.8103.78 (SwiftShader GL) on the build box; viewports emulated. Not physical devices. Run 2026-12-14T21:30:18.270Z to 2026-12-14T21:51:03.567Z.

| Viewport | Forward arrivals | Late (page busy, skipped) | Return journeys | Back/Fwd | Rapid x12 | Cleanup | Load failure | Missing assets | Offline | Reduced motion | Protected | Direct/deep | Carbon runtime |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 390x844 | 13/13 PASS | hearth, garage | 13/13 PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| 844x390 | 13/13 PASS | hearth, garage | 13/13 PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| 1440x900 | 13/13 PASS | hearth, garage | 13/13 PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| 3440x1440 | 13/13 PASS | foundry, hearth, garage | 12/13 FAIL | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |

## Latency, frame cost and memory (forward journeys)

| Viewport | Tap to nav start p50 / p95 (ms) | Baseline, adapter off (ms) | Tap to DOM interactive p95 (ms) | Skip: overlay removed p95 (ms) | Skip: next frame p95 (ms), n (app pages) | Skip x12 on candidate: next frame p50 / p95 (ms) | Overlay frame interval p95 (ms) | Long frames (>50 ms) | Max pilot draw (ms) / setup (ms) | Max LoAF (ms) / of which transition scripts (ms) | Peak canvas MB | Peak decoded image MB | Peak video frame MB | Peak JS heap MB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 390x844 | 2 / 3 | 1 / 1 / 1 | 437 | 27.8 | 30.5, n=2 | 20.4 / 135.8 (n=11) | 950 | 49 | 3.8 / 346.1 | 5631 / 347 | 2.5 | 0 | 0 | 41.94 |
| 844x390 | 2 / 6 | 3 / 1 / 3 | 487 | 1.5 | 53, n=1 | 72.7 / 144.5 (n=12) | 1016.6 | 50 | 6.0 / 575.4 | 9153 / 582 | 2.5 | 0 | 0 | 39.92 |
| 1440x900 | 4 / 8 | 3 / 1 / 1 | 673 | 260.5 | 409.3, n=2 | 13.1 / 108.9 (n=12) | 1099.9 | 47 | 5.4 / 511.7 | 9957 / 512 | 6.2 | 0 | 0 | 40.71 |
| 3440x1440 | 3 / 9 | 10 / 1 / 1 | 2311 | null | null, n=0 | 23.1 / 63.9 (n=12) | 1050 | 25 | 3.7 / 265 | 13170 / 266 | 6.1 | 0 | 0 | 30.02 |

## Cleanup after 24 in-document journeys (immersive, sound requested; half interrupted)

| Viewport | Δ DOM nodes | Δ listeners | Δ JS heap MB | Overlays left | Videos left | AudioContexts open | Focus leases left | WebGL contexts created | Media requests after final skip |
|---|---|---|---|---|---|---|---|---|---|
| 390x844 | 0 | 0 | 0.72 | 0 | 0 | 0 | n/a (shim) | 0 | 0 |
| 844x390 | 0 | 0 | 0.83 | 0 | 0 | 0 | n/a (shim) | 3 | 0 |
| 1440x900 | 0 | 0 | 0.62 | 0 | 0 | 0 | n/a (shim) | 0 | 0 |
| 3440x1440 | 0 | 0 | 0.72 | 0 | 0 | 0 | n/a (shim) | 1 | 0 |

## Per-destination forward journeys

### 390x844

| Destination | District | Path | Tap to nav start (ms) | Result | Played (ms) | First frame (ms) | Skip next frame (ms) | Return |
|---|---|---|---|---|---|---|---|---|
| athenaeum (flagship) | acropolis | directory->exterior->entrance->Enter | 2 | complete (layered) | 1922 | 602 |  | complete via back-link |
| foundry (flagship) | foundry-quarter | directory->exterior->entrance->Enter | 2 | complete (layered) | 1951 | 489 |  | complete via browser-back |
| hearth (flagship) | hearth-district | directory->exterior->entrance->Enter | 1 | not played: late: page scripts ran 6711 ms after navigation start; the page is already usable |  |  |  | complete via back-link |
| mythos (flagship) | theatre | directory->exterior->entrance->Enter | 3 | complete (layered) | 1462 | 51 |  | complete via browser-back |
| observatory | sanctum | directory->exterior->entrance->Enter | 2 | complete (layered) | 1222 | 120 |  | complete via back-link |
| polis | civic-forum | directory->exterior->entrance->Enter | 1 | tap (layered) | 373 | 116 | 30.5 | complete via browser-back |
| garage | hearth-district | directory->exterior->entrance->Enter | 2 | not played: late: page scripts ran 3474 ms after navigation start; the page is already usable |  |  |  | complete via back-link |
| kairos | agora | directory->exterior->entrance->Enter | 2 | tap (layered) | 406 | 140 |  | complete via browser-back |
| apollo | old-town | directory->exterior->entrance->Enter | 2 | complete (layered) | 1386 | 131 |  | complete via back-link |
| games | theatre | directory->exterior->entrance->Enter | 2 | tap (layered) | 627 | 98 | 13.4 | complete via browser-back |
| forge | foundry-quarter | directory->exterior->entrance->Enter | 2 | tap (layered) | 348 | 119 |  | complete via back-link |
| odyssey | harbor | directory->exterior->entrance->Enter | 2 | tap (layered) | 622 | 147 |  | complete via browser-back |
| presence | agora | directory->exterior->entrance->Enter | 2 | complete (layered) | 1170 | 159 |  | complete via back-link |

### 844x390

| Destination | District | Path | Tap to nav start (ms) | Result | Played (ms) | First frame (ms) | Skip next frame (ms) | Return |
|---|---|---|---|---|---|---|---|---|
| athenaeum (flagship) | acropolis | directory->exterior->entrance->Enter | 2 | complete (layered) | 1655 | 241 |  | complete via back-link |
| foundry (flagship) | foundry-quarter | directory->exterior->entrance->Enter | 1 | complete (layered) | 1780 | 670 |  | complete via browser-back |
| hearth (flagship) | hearth-district | directory->exterior->entrance->Enter | 6 | not played: late: page scripts ran 12376 ms after navigation start; the page is already usable |  |  |  | complete via back-link |
| mythos (flagship) | theatre | directory->exterior->entrance->Enter | 2 | complete (layered) | 1459 | 51 |  | complete via browser-back |
| observatory | sanctum | directory->exterior->entrance->Enter | 3 | complete (layered) | 1124 | 64 |  | complete via back-link |
| polis | civic-forum | directory->exterior->entrance->Enter | 2 | tap (layered) | 531 | 111 |  | complete via browser-back |
| garage | hearth-district | directory->exterior->entrance->Enter | 1 | not played: late: page scripts ran 3348 ms after navigation start; the page is already usable |  |  |  | complete via back-link |
| kairos | agora | directory->exterior->entrance->Enter | 2 | tap (layered) | 759 | 108 |  | complete via browser-back |
| apollo | old-town | directory->exterior->entrance->Enter | 4 | complete (layered) | 1179 | 166 |  | complete via back-link |
| games | theatre | directory->exterior->entrance->Enter | 6 | tap (layered) | 348 | 91 | 53 | complete via browser-back |
| forge | foundry-quarter | directory->exterior->entrance->Enter | 4 | tap (layered) | 1395 | 1380 |  | complete via back-link |
| odyssey | harbor | directory->exterior->entrance->Enter | 6 | tap (layered) | 353 | 89 |  | complete via browser-back |
| presence | agora | directory->exterior->entrance->Enter | 1 | complete (layered) | 1310 | 226 |  | complete via back-link |

### 1440x900

| Destination | District | Path | Tap to nav start (ms) | Result | Played (ms) | First frame (ms) | Skip next frame (ms) | Return |
|---|---|---|---|---|---|---|---|---|
| athenaeum (flagship) | acropolis | directory->exterior->entrance->Enter | 6 | complete (layered) | 1500 | 280 |  | complete via back-link |
| foundry (flagship) | foundry-quarter | directory->exterior->entrance->Enter | 8 | complete (layered) | 2337 | 610 |  | complete via browser-back |
| hearth (flagship) | hearth-district | directory->exterior->entrance->Enter | 2 | not played: late: page scripts ran 11629 ms after navigation start; the page is already usable |  |  |  | complete via back-link |
| mythos (flagship) | theatre | directory->exterior->entrance->Enter | 3 | complete (layered) | 1332 | 47 |  | complete via browser-back |
| observatory | sanctum | directory->exterior->entrance->Enter | 1 | complete (layered) | 1134 | 35 | 268.7 | complete via back-link |
| polis | civic-forum | directory->exterior->entrance->Enter | 7 | tap (layered) | 505 | 78 |  | complete via browser-back |
| garage | hearth-district | directory->exterior->entrance->Enter | 6 | not played: late: page scripts ran 4358 ms after navigation start; the page is already usable |  |  |  | complete via back-link |
| kairos | agora | directory->exterior->entrance->Enter | 2 | tap (layered) | 355 | 338 |  | complete via browser-back |
| apollo | old-town | directory->exterior->entrance->Enter | 4 | tap (layered) | 1122 | 318 |  | complete via back-link |
| games | theatre | directory->exterior->entrance->Enter | 2 | tap (layered) | 520 | 501 |  | complete via browser-back |
| forge | foundry-quarter | directory->exterior->entrance->Enter | 4 | tap (layered) | 1281 |  |  | complete via back-link |
| odyssey | harbor | directory->exterior->entrance->Enter | 6 | tap (layered) | 359 | 118 |  | complete via browser-back |
| presence | agora | directory->exterior->entrance->Enter | 4 | complete (layered) | 1329 | 135 | 409.3 | complete via back-link |

### 3440x1440

| Destination | District | Path | Tap to nav start (ms) | Result | Played (ms) | First frame (ms) | Skip next frame (ms) | Return |
|---|---|---|---|---|---|---|---|---|
| athenaeum (flagship) | acropolis | directory->exterior->entrance->Enter | 2 | complete (layered) | 1537 | 835 |  | complete via back-link |
| foundry (flagship) | foundry-quarter | directory->exterior->entrance->Enter | 5 | not played: late: page scripts ran 2689 ms after navigation start; the page is already usable |  |  |  | complete via browser-back |
| hearth (flagship) | hearth-district | directory->exterior->entrance->Enter | 2 | not played: late: page scripts ran 16089 ms after navigation start; the page is already usable |  |  |  | complete via back-link |
| mythos (flagship) | theatre | directory->exterior->entrance->Enter | 2 | complete (layered) | 1553 | 233 |  | complete via browser-back |
| observatory | sanctum | directory->exterior->entrance->Enter | 9 | complete (layered) | 1548 | 311 |  | complete via back-link |
| polis | civic-forum | directory->exterior->entrance->Enter | 5 | tap (layered) | 343 | 91 |  | complete via browser-back |
| garage | hearth-district | directory->exterior->entrance->Enter | 6 | not played: late: page scripts ran 10120 ms after navigation start; the page is already usable |  |  |  | complete via back-link |
| kairos | agora | directory->exterior->entrance->Enter | 2 | tap (layered) | 330 | 139 |  | complete via browser-back |
| apollo | old-town | directory->exterior->entrance->Enter | 2 | complete (layered) | 1127 | 90 |  | complete via back-link |
| games | theatre | directory->exterior->entrance->Enter | 4 | tap (layered) | 345 | 336 |  | complete via browser-back |
| forge | foundry-quarter | directory->exterior->entrance->Enter | 3 | error: locator.click: Timeout 30000ms exceeded.
Call log:
  - waiting for locator('a[hr | 392 | 372 |  |  |
| odyssey | harbor | directory->exterior->entrance->Enter | 3 | tap (layered) | 352 | 148 |  | complete via browser-back |
| presence | agora | directory->exterior->entrance->Enter | 2 | complete (layered) | 1248 | 361 |  | complete via back-link |

## Failing or notable checks (raw)

- 3440x1440 returnJourneys: {"pass":false,"played":12}
