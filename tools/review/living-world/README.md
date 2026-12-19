# The living sky: evidence (19 Dec 2026)

Headless Chrome with SwiftShader at 384x832 CSS, DPR 3 (Galaxy S24 Ultra size), `?arrival=skip`. Every number is **emulated**: useful only as before/after on the same machine, never as proof of how a phone feels.

| | before (main bfd699b8) | after (sky1) |
|---|---|---|
| rAF callback time per frame, mean (day / night) | 0.29 / 0.39 ms | 0.42 / 0.42 ms |
| rAF callback time, p95 | 0.7 / 0.8 ms | 0.9 / 1.1 ms |
| picture changing over 2.75 s (pixels > 4/255) | 0.67% / 0.67% | 9.65% / 3.44% |

Budget for all ambient layers: under 4 ms a frame, 30 fps cap, one shared loop, paused when hidden or covered, sprites painted once per mount, no per-pixel work. The rAF number measures script time only, not the GPU's compositing of the overlay canvas.

Files:
- `before-day-sky.gif`, `after-day-sky.gif`: the top of the phone screen, 12 frames over 3 s.
- `before-after-motionmap-day.jpg`: before, after, and where the picture moves (brighter = more change over 2.75 s).
- `before-after-night.jpg`, `sky-cmp.jpg`: night and the sky band side by side.
- `lamps-cmp.jpg`, `temple-cmp.jpg`: the three added city lamps on their painted lanterns (before above or left).
- `event-birds-day.jpg`, `event-shooting-star-night.jpg`, `event-foundry-bottom.jpg`: rare moments caught by `events.py`.
- `numbers.json`: the raw measurements.

Re-run against a local server (`python3 -m http.server 8765` in the repo root):

    python3 tools/review/living-world/measure.py http://127.0.0.1:8765/ OUT TAG
    python3 tools/review/living-world/events.py  http://127.0.0.1:8765/ OUT

Not checked here: a real phone (frame pacing, battery, how the drift reads in daylight on an OLED screen), the Acropolis rainbow (the waterfall sits outside the phone's default framing), Harbour lightning (needs rain at night together), fireflies (spring and summer only).
