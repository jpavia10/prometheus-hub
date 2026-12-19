# Cinema and Athenaeum · owner review, 19 December 2026

This is a two-place pilot on top of [PR 136](https://github.com/jpavia10/prometheus-hub/pull/136) at `674f1582166a12b2782efdd2994e238b2125b2b9`. Joseph reviews on his phone. Claude handles integration after acceptance. No production rollout.

## Try both ways

Open the branch with `?arrival=skip&transitions=astra&place=city`. Use Directory to reach off-screen districts. Choose Theatre District → Cinema → Stage door → Step inside, or Acropolis → Athenaeum → Library doors → Step inside. Select Entrance, then use the top-left control three times to return through the exterior and district to the city. Tap anywhere during a move or press Escape to skip. The regular application links remain available. The query is carried between the two pages without changing the stored on/off preference. A direct room bookmark has no departure to animate.

**Cinema.** The two red banners guide the approach across the orchestra. At the threshold the stone advances faster than the room behind it. The real folds draw apart at their tiebacks, warm light travels down the steps and the lens lights the screen. Entrance reverses the movement and puts the masks back in the doorway.

**Athenaeum.** The gap between the bronze doors widens as their studded faces swing away. The desk comes into view before the stone leaves the frame. Sunlight travels from the loggia to the book and a leaf lifts from its spine. The page falls back and the bronze closes around the same view on the way out.

## Comparison

The left half of every frame is the default expressive pilot from the baseline. The right is the painted pilot. These are CDP captures of the actual routes in Chromium 158, with day lighting, the same fixed civil clock at page start, touch emulation at 384 × 832 and desktop at 1440 × 900, both at DPR 1. The existing public Worlds assets were mirrored locally and checked against manifest digests. External weather was unavailable. Recording runs used no worker. No new artwork or videos are downloaded by the player.

[Phone clips](Phone.mp4) · [Desktop clips](Desktop.mp4) · [Additional 390 × 844 captures](Charter.jpg)

Read sheets left to right, top to bottom. Each cell advances 100 ms from the action marker. Nearest preceding captured frames are held across gaps. The two sides align at the click command for each leg. The compact clips include the four threshold crossings. Full route recordings, frame maps and native viewport comparisons are delivered separately.

| Moment | Phone | Desktop |
|---|---|---|
| Cinema in | [Sheet](Cinema-in-Phone.jpg) | [Sheet](Cinema-in-Desktop.jpg) |
| Cinema out | [Sheet](Cinema-out-Phone.jpg) | [Sheet](Cinema-out-Desktop.jpg) |
| Athenaeum in | [Sheet](Athenaeum-in-Phone.jpg) | [Sheet](Athenaeum-in-Desktop.jpg) |
| Athenaeum out | [Sheet](Athenaeum-out-Phone.jpg) | [Sheet](Athenaeum-out-Desktop.jpg) |

## Timing

Separate uncaptured runs, one per row. Run `CHROMIUM=/path/to/chromium WORLDS=/path/to/prometheus-media-worlds python tools/review/painted_thresholds.py` with Playwright. These are requestAnimationFrame intervals within the adapter journey in software-rendered headless Chromium. The elapsed column measures playback. It excludes network navigation, 8K refinement and preparation. A median near 16.7 ms does not prove sustained 60 fps. Desktop software rendering missed the budget. Actual Galaxy S24 Ultra timing and visual approval remain open.

| Room | Width | Way | Elapsed ms | Intervals | Median ms | p95 ms | Worst ms |
|---|---:|---|---:|---:|---:|---:|---:|
| Cinema | 384 | in | 1610 | 97 | 16.7 | 16.8 | 16.8 |
| Cinema | 384 | out | 1530 | 84 | 16.7 | 16.8 | 66.7 |
| Athenaeum | 384 | in | 1620 | 88 | 16.7 | 16.7 | 116.5 |
| Athenaeum | 384 | out | 1563 | 81 | 16.7 | 33.2 | 100.1 |
| Cinema | 1440 | in | 1686 | 51 | 33.3 | 83.3 | 83.3 |
| Cinema | 1440 | out | 1504 | 58 | 16.8 | 49.9 | 50.0 |
| Athenaeum | 1440 | in | 1659 | 46 | 33.3 | 50.1 | 100.0 |
| Athenaeum | 1440 | out | 1530 | 46 | 33.3 | 66.7 | 83.4 |

[Raw intervals and skip results](timings.jsonl). Both directions completed with reduced motion and Save-Data. Escape interrupted entry and touch interrupted return. Both rooms and the route back worked in a separate warm-cache offline run with the installed worker. Empty caches cannot provide missing room artwork. The 8K scene upgrade can complete later on slow devices.

## Implementation and limits

A pre-rendered movie cannot follow a panned view. A full-screen procedural interlude hides the architecture. The chosen version uses the atlas camera, small registered copies of the public paintings, fixed cutouts, and Web Animations transforms and opacity. The original art is untouched. The masks use 1100 × 550 coordinates. The exterior copy is prepared from the displayed plate before departure, at up to 2304 pixels wide. The aperture uses the verified standard interior derivative, about 220 KB, warmed only for these exteriors on unconstrained connections. The ordinary 8K room and exterior readers retain their verification and recovery logic. The transition itself does not composite two 8K buffers.

The adapter observes ordinary links and starts the destination player. The bridge reads a one-use camera note and holds public art in the current tab's session storage. With no prepared pair it can use a shorter fade or direct navigation. Reduced motion uses a still crossfade. No transition sound or new preferences. Browser history traversal without a fresh note restores the page directly. Protected rooms stay outside the pilot. The private phone preview serves the same selected images from a same-origin mirror, leaves the production worker off and sends application links back to the live Hub.
