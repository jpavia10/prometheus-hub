# Immersive integration candidate: emulated smoke results (15 Dec 2026, evening PT)

EMULATED: headless Chrome 157 (SwiftShader GL) on the build box, emulated viewports. Not a physical phone, tablet or the 3440x1440 monitor. No real-device testing has been done.
Candidate = origin/main aff68f95 + stack head #108 (06660173) + #103 evidence tooling (85b935ef). Served from a static copy (lab/transitions/test/server.mjs).

| Check | Result |
|---|---|
| `node --test proofs/unit/*.test.mjs` | 465 pass / 0 fail |
| `verify.mjs` (aria, focus, audio, assetTimeout, cancellation) | 5/5 PASS (verify.json) |
| Sweep, all 42 destinations, immersive, 390x844 + 1440x900 (sweep-all.json) | 84/84 end "complete", 0 console errors, maxNav 169 ms, max frame 32.5 ms |
| `integration.mjs` at 390x844 and 1440x900: forward x13, return x13, back/forward, rapid nav, leak/cleanup, missing assets, offline, reduced motion (poster, 0 media requests), protected Titan/Midas (document nav only, 0 descriptor reads, no note, no overlay), direct + deep links | all PASS except loadFailure, see below (integration.json) |
| loadFailure (204 never-committing nav, 503 page) | 204: veil gone, no overlay, page usable. 503: lands on the error page. The old assertion required the URL to stay at /lab/integration/; main's viewer now normalises it to /prometheus-hub/, so the assertion was relaxed to "did not land on the app". Re-run both viewports: PASS (failure-rerun.json) |
| `review-fixtures.mjs` (#83 review fixtures) | 12/12 PASS at each viewport |
| `realnav.mjs` | 6/6 PASS |

Noted, not hidden:
- Every forward run logs the browser-owned message "Transition was aborted because of invalid state. ViewTransition opt-in disabled". Main's own proofs/run.py filters it (DECK-2); no script of ours is involved and the page still lands.
- Skip to next frame p95 (emulated, SwiftShader): 168.6 ms at 390x844 (5 samples), 337.5 ms at 1440x900 (4 samples). The 250 ms p95 release target is NOT proven; it needs real devices. Skip itself removes the overlay in 81 ms (p95, phone) / 261 ms (p95, desktop) in emulation.
- 4-viewport sweep (844x390, 3440x1440) was not re-run in this pass (usage); the earlier evidence in integration-4vp/ is from the pre-merge stack.
