# Fort 170 · No black flashes, and no frame that does everything at once

For Sebastian to integrate. **Bring in #315 first or together with this.** Without it the town's recount still swamps every frame, and most of what follows can't be felt.

**Result scope: a test browser at phone size with software drawing. It is not Joseph's phone.** His speed test after both are live is the one that counts.

## The black flashes

When the game lowers or raises its detail to suit the device, it gave the canvas its new size *after* drawing the frame. A canvas that is given a new size is wiped, so the frame that reached the screen was black. A new session does this several times in its first minute, which fits "especially at the beginning". The size is now given just before the next picture is drawn.

| Five changes of detail | Before | After |
| --- | ---: | ---: |
| Black frames shown | 5 | 0 |

## The first seconds

The loading screen lifted, and only then did the game send its large textures (single uploads of about 100 ms here) and use most of its shaders for the first time. That now happens before the screen lifts.

| After the loading screen has gone | Before | After |
| --- | ---: | ---: |
| First uses of a shader on a kind of target | 18 | 1 |
| Large texture uploads | all of them | none |

The cost is a longer loading screen: about 1.3 s longer here (2.5 s to 3.8 s) with software drawing. It should be less on a phone, but I have not measured that.

## Heavy frames

What stands still is painted once and slid. When that picture was no longer right, all sixteen strips of it were painted in a single frame, about 50 times in one speed test. No frame does that any more. After a change, the scene is drawn as it is for a few frames while the new picture is painted two strips at a time. In a zoom it is prepared ahead, or left out when he goes too fast for it to be of use.

Smaller things: planning where people walk is spread over idle moments (it was up to 68 ms at once for Gemini's town), the ground's triangle list sends only new rows while zooming (it was up to 3 MB again and again), and three.js no longer measures every new model just to sort it.

Both sides include #315. Processor slowed to a third.

| Whole speed test | Before, 4 runs | After, 2 runs |
| --- | --- | --- |
| Page work, mean of the worst 5% of frames | 114, 80, 69, 68 ms | 44, 38 ms |
| Page work, worst frame | 265, 171, 227, 199 ms | 125, 83 ms |
| Drawing calls, mean of the worst 5% | 392, 317, 336, 350 | 282, 283 |

Slowest 5% by view, in ms, from two runs of each taken in turn. Frames are shown in steps of 16.7 ms, so small gains do not appear:

| View | Before | After |
| --- | --- | --- |
| Whole land | 33, 17 | 33, 17 |
| Gemini, whole town | 50, 67 | 33, 17 |
| Gemini, streets | 33, 33 | 33, 17 |
| Claude, whole town | 33, 33 | 17, 17 |
| Claude, close | 33, 33 | 33, 33 |
| Woods | 17, 17 | 17, 17 |
| Home | 33, 33 | 33, 33 |

**Home and Claude close did not improve in that table.** What is left there is spread over many small things and the browser's own memory cleaning.

**The trade.** The scene is drawn whole a little more often: 4% of frames while looking around (it was under 1%) and 33% in zooms (it was 19%), at full processor speed. If a phone's graphics chip minds that, `GROW` in `still.js` is the number to raise.

## The picture is the same

Three views at 384×832, before and after, differ by less than one step in 255 on average: [home](../../../artifacts/screenshots/fort170/384-home-before.webp) and [after](../../../artifacts/screenshots/fort170/384-home-after.webp), [close](../../../artifacts/screenshots/fort170/384-close-before.webp) and [after](../../../artifacts/screenshots/fort170/384-close-after.webp), [Claude's town](../../../artifacts/screenshots/fort170/384-claude-town-before.webp) and [after](../../../artifacts/screenshots/fort170/384-claude-town-after.webp). The same frozen moment painted both ways differs by 0.64.

## Files, and who else is near them

`scene.js`, `still.js` and one condition in `turf.js`. No storage, hauling, raid, court, interior or interface file, no constant and no save format. Duet's frozen Beacon branch (#310) also changes these three files, and its lines in `still.js` and `scene.js` will need merging by hand.

Two existing tests looked for the wording of lines that are gone, and now look for what replaced them. In `mythos-fort-still.test.mjs`, the line that painted everything at once became the line that throws the old picture away. In `mythos-fort-rendering.test.mjs`, "plan streets only while there is time left in the frame" became "never plan a whole town inside a frame". `mythos-fort-smooth.test.mjs` adds 7 tests of the behavior itself.

## To repeat it

`python3 tools/fort/frames.py http://localhost:8390`, once for each version, each from its own folder. An early comparison of mine served the folder I was editing as the "before". Those numbers were thrown away and are not above.
