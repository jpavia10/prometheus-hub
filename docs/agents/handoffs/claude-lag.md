# Fort 179 · The lag at home and in Claude's town

For Sebastian to integrate first, ahead of the other pieces. Joseph, 30 December, 11:28, on his phone: Home 7 frames a second (worst 5%: 466 ms), Claude's town 8 and 9. "The experience for me in my own small town was laggy also."

## Cause

The Fort paints what stands still into a picture and slides that picture as he moves. Drawing the whole scene instead is the dearest thing his phone does.

- **My Fort 171 made it worse in a living town.** To avoid one heavy frame after a change, it drew the whole scene for about 16 frames while the new picture was painted. Where something is being built or carried, the next change came before the picture was done, so the slow way never ended.
- **An older cause, there before last night:** while land is still being laid out, the whole scene was drawn in every frame. That is why Claude's large town was slow for as long as he looked at it.

## What changed

The game measures what a whole frame costs on this device. Where it takes longer than 30 ms:

- a changed picture is painted at once (one heavy frame, not sixteen);
- land that is still being laid out fills into the picture while the last one is shown;
- a building going up repaints only its own place;
- a quick zoom stretches the last picture further before painting again.

Fast devices keep the Fort 171 way. The speed test now also prints the build, how much was redrawn whole, and the processor time, so his next result says why and not only how slow.

## Numbers

A test browser at phone size, against live Fort 176. **Not Joseph's phone.** The machine was shared with other work, so these are counts and processor time, which a busy machine does not distort. "Drawing time" is a model: 0.12 ms a draw and 8 ms per 100,000 triangles.

| | Fort 176 | This |
| --- | ---: | ---: |
| Small living town, frames that drew everything | 29% | 3% |
| The same, processor time a frame | 7.3 ms | 3.9 ms |
| The same, frames shown in 15 s | 560 | 898 |
| The same on a modelled slow phone, median frame (against Fort 173) | 91 ms | 50 ms |
| Claude, whole town: drawing time, median / worst 5% | 48 / 79 ms | 3 / 8 ms |
| Claude, close: median / worst 5% | 11 / 99 ms | 10 / 76 ms |
| Gemini, streets: median / worst 5% | 12 / 89 ms | 12 / 32 ms |
| Home, quiet: median / worst 5% | 14 / 21 ms | 14 / 21 ms |
| Claude's town stands there in full (modelled slow phone) | 20.9 s | 13.3 s |

## What did not improve, or is not known

- **Claude's town close up** still has frames of 76 ms and more: the shadows of about 560,000 triangles are drawn again each time new land comes in. That is the next thing to go for.
- In one run of the speed test on a modelled slow phone, before the last changes to main, the worst 5% in Claude's whole town was 265 ms against 109 ms, although far more frames were quick. The heavy frames are the ones that paint a picture at once.
- A town takes a moment to fill in, as before. On a slow phone he sees it fill in rather than stutter.
- Whether 7 frames a second at Home had a further cause on his phone (heat, a long session) can't be told from here. The new lines in the speed test are for that.

## Files

`still.js`, `scene.js`, `main.js` (the speed test only), and a new test, `mythos-fort-lag.test.mjs`. **Overlap:** #310 (the Beacon) changes `still.js`, `scene.js` and `main.js` too.

No constant of the economy, transport or raids changed. No save field, no plate, no test weakened.

## One test of Neon's changed

`mythos-fort-fort177-package.test.mjs` asked for the exact stamp `fort177`, so every later release would have failed it. It now asks for 177 or later and the same number in both files, which is how Neon's Fort 175 test does it.

## Checks

- Before merging Fort 177: 1,194 Fort tests and 1,402 others pass. The indoor test needs about 3 GB, and was run by itself.
- Money guard passes. No page errors on load, in his town or in Claude's.
- The slid picture against the whole scene at one frozen moment: 0.23% of pixels differ clearly (`slid-against-whole.webp`: slid, whole, difference).
- Pictures: `artifacts/screenshots/fort178/`.
