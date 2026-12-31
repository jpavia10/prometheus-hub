# Fort 181 · Lighter shadows on slow phones

A small follow-up to the lag fix (Fort 179). Not urgent; integrate in any order.

**What.** Seen from close by, every building was drawn a second time in full detail for its shadow: half a million triangles in Claude's town, each time more land came into the picture. Where the game has measured that drawing is dear on this device, the shadow is now cast by the plainer model that is used from further off. What he sees stays in full detail. On fast devices, and in the street view, nothing changes.

| Triangles drawn for the shadows, one time | Before | After |
| --- | ---: | ---: |
| Claude's town, close (zoom 44) | 404,000 | 186,000 |
| Claude's town, zoom 26 | 620,000 | 292,000 |
| Gemini's streets, speed test | about 890,000 | about 563,000 |

**How much faster.** Little. In two pairs of runs of the speed test's own movement, with drawing time modelled (0.12 ms a draw, 8 ms per 100,000 triangles), the worst frame on the way to Gemini's streets went from 171 to 146 ms. Median and worst 5% were the same in all three views compared. A test browser, not Joseph's phone.

**Look.** The same moment with both kinds of shadow: 0.38% of pixels differ clearly, most of them smoke that had moved on (`artifacts/screenshots/fort181/`).

**Files.** `scene.js` (`Batch.cast`, `Scene.plainly`), new test `mythos-fort-shade.test.mjs`. Overlap: #310 changes `scene.js` too. No constant, save field or plate changed, no test changed.
