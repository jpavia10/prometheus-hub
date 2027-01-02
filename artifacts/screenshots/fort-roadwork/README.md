# Road construction on a bend

This run starts the camp, submits one six-tile order through Fort's build helper and steps the simulation between captures. The helper controls the camera, hides the interface and advances the clock. The game supplies the stock, deliveries, assignments and finished tiles. The street requires 24 stone. All four runs finished 6/6 and cleared the active order. The finished road still uses the existing terrain surface and grid.

| Progress | [Before](https://github.com/jpavia10/prometheus-hub/commit/55cd53a78a0b0afff2049496cc480de7a5e2df86) | [After](https://github.com/jpavia10/prometheus-hub/commit/f9f774ceb0114db4dabbe09deef2fde208495112) |
|---|---|---|
| Cobble street at 42% | ![Previous first patches](before-phone-street-42.jpg) | ![Earth graded first](after-phone-street-42.jpg) |
| Cobble street at 68% | ![Gaps between patches](before-phone-street-68.jpg) | ![Stones laid in sequence](after-phone-street-68.jpg) |
| Cobble street at 89% | ![Previous bend](before-phone-street-89.jpg) | ![Paving around the bend](after-phone-street-89.jpg) |
| Dirt road at 68% | ![Previous track](before-phone-road-68.jpg) | ![Graded track](after-phone-road-68.jpg) |
| Completed surfaces | ![Finished cobbles](after-phone-street-100.jpg) | ![Finished dirt](after-phone-road-100.jpg) |

## Measurement

Chromium 140 with SwiftShader at 390 × 844 CSS pixels, DPR 1. At 68% progress, pan slightly and read back one pixel to include rendering work. Five warmups, then the mean of the two slowest of 40 samples in milliseconds. This software renderer is sensitive to other work on the host. These are observations from one run each, unsuitable for predicting device FPS or attributing a speedup.

| Order | Before | After |
|---|---:|---:|
| Cobble street | [696.0](before-phone-street.json) | [383.55](after-phone-street.json) |
| Dirt road | [528.9](before-phone-road.json) | [388.8](after-phone-road.json) |

Serve the selected checkout on localhost port 8787. From the candidate checkout run `node tools/fort/roadwork-proof.cjs before street` against the baseline, then use `after street` against the candidate. Replace `street` with `road` for dirt. The script uses Playwright, with optional `CHROMIUM_PATH`, `FORT_URL` and `FORT_EVIDENCE` overrides.
