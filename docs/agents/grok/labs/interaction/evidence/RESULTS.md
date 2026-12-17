# Interaction lab: evidence (14 Dec 2026)

**Method: emulated.** Headless Chrome driven by Playwright. Mobile profiles (390×844, 844×390, touch, DPR 2) use a 4× CDP CPU throttle; the 3440×1440 profile is unthrottled. This is **not** physical-device evidence: no Galaxy S24 Ultra or 45-inch OLED was used. Raw numbers: `results.json`. Re-run with `python3 tests/measure.py --out ./out` against a local static server.

Latency is event timestamp to the next painted frame (rAF plus a message-channel tick), over scripted pointer, key and slider input. Budget: p95 ≤ 250 ms. The Event Timing API figure is a second, coarser measure (8 ms granularity, only interactions of 16 ms or more).

| Demo | 390×844 p95 | 844×390 p95 | 3440×1440 p95 |
|---|---|---|---|
| artifact | 78.2 ms | 78.7 ms | 26.2 ms |
| door | 37.8 ms | 37.0 ms | 17.6 ms |
| passage | 52.0 ms | 50.6 ms | 17.9 ms |
| poi | 71.7 ms | 68.0 ms | 26.0 ms |

Worst single event (max): 153 ms (poi, landscape). Reduced motion (portrait): zero running CSS animations in all four demos; p95 41.5 to 76.9 ms. Offline (ultrawide, no network): no failed requests in any demo; p95 16.2 to 27.1 ms. No console errors, no horizontal overflow, no interactive target under 44 px at load on the audited profiles. Each demo was also completed by keyboard alone.

## Honest notes
- A first pass of the artifact demo had keydown p95 of 272 ms (portrait) and 384 ms (landscape) per event type, caused by a 640 px relief re-render blocking the main thread under throttle. Fixed by capping the settled render at 448 px on small viewports; the run above is the re-test. Per-type p95 is now under 250 ms for every demo and profile.
- Scripted input is not a human. Throttling approximates a slower CPU but not the S24's GPU, thermals or touch pipeline. Physical-device verification remains open.
- Screenshots in `screens/` are the 390×844 captures only (size). Landscape and ultrawide captures stay on the box.
