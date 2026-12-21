# Astra IV · Cinema and Athenaeum · 20 December 2026

**Private journeys** · [Cinema](https://prometheus-painted-doors-jp19.sylade.chatgpt.site/cinema/) · [Athenaeum](https://prometheus-painted-doors-jp19.sylade.chatgpt.site/athenaeum/)

**Start inside** · [The velvet circle](https://prometheus-painted-doors-jp19.sylade.chatgpt.site/cinema/?stay=1) · [The question desk](https://prometheus-painted-doors-jp19.sylade.chatgpt.site/athenaeum/?stay=1)

Use **Stay inside** while travelling to stop at the room with the light still moving. **Return to city** plays the way out. Tap the scene or press Escape to skip. **Frame times** reports animation callback intervals from this device after a round trip. Nothing is sent. The Prometheus wordmark opens [interactive navigation](https://prometheus-painted-doors-jp19.sylade.chatgpt.site/?arrival=skip&transitions=astra&place=city). The guided trip preloads one route. The interactive path uses real links, which can take longer on a cold connection.

**Cinema.** Follow a line of fires past the Theatre steps. Tiny incandescent fragments rise faster than the curling smoke. The dark red folds open toward a much paler light. Dust moves across the lens beam and falls out of focus close to the camera. The beam keeps playing on the painted screen until you turn back through the same curtain.

**Athenaeum.** Follow a patch of sun up the Acropolis. Flecks drift across the bronze doors and turn edge-on as the doors swing away. Light from the high arches reaches the desk. Three pages lift, then the fine fibers above the binding move on their own in the light. The return folds the leaves back into the book.

## Recordings and timing

[Astra III and IV at 384 × 832](v4-Phone.jpg) · [1440 × 900](v4-Desktop.jpg) · [Compositor fallback at 390 × 844](../../../artifacts/screenshots/astra4/compositor.jpg) · [Guided intervals](v4-tour.json) · [Interactive trials](v4-timings.jsonl)

Each pair compares the previous draft at `5978a205` on the left with IV on the right. Separate recordings and 100 ms samples accompany the review. The starts of individual moves are aligned. A shorter move or rest holds its last frame. These captures show the actual players without generated intermediate frames. Earlier comparisons with Grok are archived below.

Unrecorded Chromium 131 runs on a software renderer, DPR 1, SwiftShader WebGL 2 with software compositing. Public media came from a local mirror and the test browser blocked service workers. Callback intervals below exclude rests and document loading. They measure the browser's animation clock and do not establish hardware presentation speed.

| View | Guided trip | Median | p95 | Worst |
| --- | --- | ---: | ---: | ---: |
| 384 × 832 | Cinema | 16.7 ms | 50.0 ms | 250.0 ms |
| 384 × 832 | Athenaeum | 16.7 ms | 50.0 ms | 166.6 ms |
| 1440 × 900 | Cinema | 50.0 ms | 100.0 ms | 266.7 ms |
| 1440 × 900 | Athenaeum | 66.6 ms | 116.7 ms | 266.7 ms |

The 60 fps target remains open. Full motion is authored for 1.32–1.70 seconds. The longest observed guided moves took 1.82 seconds at phone size and 2.11 seconds on desktop. An earlier cold desktop trial with the entire browser renderer forced through SwiftShader reached the navigation safety cap. The cap stayed in place. GPU setup now waits for a cold page change to finish. The interactive desktop threshold uses a shorter camera move. S24 Ultra playback and Joseph's visual acceptance are pending.

## Integration

The two pilot IDs and the existing adapter stay behind `?transitions=astra`. No public rollout. Claude integrates after Joseph reviews. There are no changes to Titan, Midas, Continuity, the painted masters or the sound controls. The ordinary city and other destinations keep their existing atmosphere.

- The compositor animates transforms and opacity over existing art. The source remains in place while the masked door is prepared. The destination stays transparent until the opening starts. A cold arrival needs no GPU initialization for the door itself.
- The five supporting textures come from `tools/art/passage-light.cjs` with @napi-rs/canvas 0.1.100. No painting goes into the generator. They replace the previous seven pilot effect textures.
- The optional WebGL 2 layer uses one canvas per document, one static vertex buffer and a single point draw per frame. Its target covers the emitter bounds at up to 680,000 pixels independent of the master resolution. Particles use age, drift, illumination and defocus in the painting's coordinates. If the context is unavailable the light and textured dust can still move. With reduced motion or Save-Data the pilot omits the atmosphere and uses a short fade.
- The media and camera paths are unchanged. Cold navigation without a prepared image pair can fall back to the ordinary link. Offline playback depends on art already available on the device.

## Verification

- 20/20 interactive adapter checks passed on the final build. Both routes passed full, reduced, Save-Data, tap and Escape checks. Full room moves took 1.42–1.69 seconds. At 384 × 832 the four full moves each measured 16.7 ms median and 33.4 ms p95. The worst individual gap reached 300 ms.
- Eight additional guided checks passed. Both rooms rendered at 2.75× density, released their effects when motion was disabled, reattached them on resume and loaded the sharper exterior on pause. Both remained navigable with optional effects blocked after loading the art. Reduced motion and Save-Data requested no pilot textures or particle module.
- All 1,094 unit tests passed with no skips. Registry, service worker, JavaScript syntax and JSON checks passed.
- Wider smoke testing at 390 × 844 still found the same invalid attribute errors in 24 unrelated local apps documented under III. The five targeted paths had no uncaught script exceptions. The isolated harness blocked outside requests. No local 404 or horizontal overflow appeared in the 45 views. The broader app checks remain open.

This stays a draft on top of #136. Joseph reviews on his phone before any expansion or integration.

---

# Astra III · Cinema and Athenaeum · 20 December 2026

**Private phone trials** · [Cinema](https://prometheus-painted-doors-jp19.sylade.chatgpt.site/cinema/) · [Athenaeum](https://prometheus-painted-doors-jp19.sylade.chatgpt.site/athenaeum/)

Each trip plays four moves in, then four out. Tap the picture or press Escape to skip a move. At the end, **Frame times on this device** reports local animation callback intervals during playback. Measurements stay in the page. **Explore the city yourself** opens the atlas with `?arrival=skip&transitions=astra&place=city` for real navigation. The guided player keeps everything on one page and preloads a single route. No extra destinations, no sound changes, no ambient city changes. This stays a draft on top of #136 until Joseph reviews it on his phone. Claude handles integration.

**Cinema** should feel like passing through the heat of the braziers. Sparks bank over the theatre and part around the doorway. The narrow curtain glow opens into the much wider fan of the projector, with dust caught inside the beam. On the way out, the lens fades and the red folds close around the same opening.

**Athenaeum** should feel like following a glint from the hilltop to the page. Cool silver and gold sweep past the columns, warm reflections travel up the door studs and the sun picks out three turning leaves. The return folds the pages back toward their binding and draws the view down the hill.

## Compare

[Phone pairs](v3-Phone.jpg) · [Desktop pairs](v3-Desktop.jpg) · [Tour intervals](v3-tour.json) · [Room-page trials](v3-timings.jsonl)

Astra II is on the left and III on the right of each pair. Frames come from Chromium captures of the review players at matched offsets after each move starts. Separate MP4s and the 100 ms sequences are delivered to Joseph. The clips compare against the preceding pilot at `33b20458`. The earlier Grok comparison remains below.

## Cost and limits

The new light textures come from a deterministic authoring script, `tools/art/passage-light.cjs` (Node and @napi-rs/canvas 0.1.100). Only the selected palette loads. Hundreds of points share transform and opacity animations. The closest flakes tumble independently. Texture failures leave the painted camera move available. The high room derivative is 1774 × 887, with a standard fallback. The guided player can request the existing verified 4096 × 2048 exterior on pause or manual inspection. An early build that used those images throughout playback stalled during repeated decoding. The live atlas keeps its own 8K refinement path.

Unrecorded review player runs, Chromium 131, DPR 1, software rendering, local file fixture with the service worker blocked. All values below are milliseconds between animation callbacks during the eight movements. Separate instrumentation sampled once per callback. These measurements exclude rests and page loads. The recordings use separate runs.

| View | Trip | Median | p95 | Max |
| --- | --- | ---: | ---: | ---: |
| 384 × 832 | Cinema | 16.7 | 33.4 | 216.7 |
| 384 × 832 | Athenaeum | 16.7 | 33.4 | 166.6 |
| 1440 × 900 | Cinema | 41.7 | 100.1 | 166.7 |
| 1440 × 900 | Athenaeum | 50.0 | 83.4 | 133.3 |

Full adapter threshold playback was 1.54–1.76 seconds. All 20 checks in the room-page trials passed across full motion, reduced motion, Save-Data, tap and Escape. A separate cloud-browser review of Cinema showed 66.6 ms median and a 1066.4 ms worst gap. **60 fps is unproven on the S24 Ultra.** Software rendering missed that target. Test hardware performance before considering any expansion.

## Regression checks

Both 384 × 832 previews advanced at 2.75× pixel density, loaded a sharp exterior when paused, advanced without optional light assets, and made no particle requests under reduced motion or Save-Data. [High-density samples](../../../artifacts/screenshots/astra3/close.jpg) are captures of the review player at 775 ms into the first move. The 1,094 node tests, registry and service worker audits passed.

The wider 390 × 844 smoke run was **not clean**. Across 40 local apps and five atlas and tour views, the same 24 unrelated apps reported invalid attribute names before and after. The affected scripts are studio-cockpit.js, homestead-cockpit.js, sovereign-cockpit.js and journey-craft-cockpit.js. For example, kit/studio-cockpit.js line 686 passes a label where the helper assumes an attributes object. Garage also reported WebGL unavailable in the software-only runner. Neither pilot is among those failures. No shared cockpit files changed here.

---

## Archived Astra II · 20 December 2026

Two unmerged pilot routes on #136. Private owner previews of [Cinema](https://prometheus-painted-doors-jp19.sylade.chatgpt.site/cinema/) and [Athenaeum](https://prometheus-painted-doors-jp19.sylade.chatgpt.site/athenaeum/) preload the paintings and play all eight movements in one document. Select **Explore the city yourself** for the full navigation path, including page loads. In a checkout serve the repository root and open `lab/transitions/astra/watch/?to=cinema` or `?to=athenaeum`. Public Pages remains unchanged. Keep the rest of the map on its existing path pending Joseph’s phone decision.

**Cinema** follows the theatre across the water. Warm light catches the banners and traces the entrance. The stone and curtain folds move past at different speeds until the projector takes over. Return gathers the red fabric back into the doorway and pulls out past the district to the waterfront.

**Athenaeum** follows the uphill line to the Acropolis. A cooler glint picks out the columns and runs along the bronze doors. The open book catches the light as the doors swing away. The reverse retraces that line down the hill.

## Evidence for this revision

[Phone pairs](v2-pairs.jpg) show the repository click paths 0.8 seconds after each action. Read across, four in then four out per place. Grok #136 is on the left in each pair. Full comparisons delivered separately align both sides at each click and hold the earlier finish. They include page waits. Artwork and modules were served from a local fixture with a daytime clock and service workers blocked.

[Review player intervals](v2-tour.json) are milliseconds between animation callbacks during each move with recording off, pooled within a trip. Chromium used software rendering at DPR 1. One run per condition. These figures do not establish physical device performance.

| View | Route | Median | p95 | Worst |
| --- | --- | ---: | ---: | ---: |
| 384 × 832 | Cinema | 16.7 | 16.8 | 83.4 |
| 384 × 832 | Athenaeum | 16.7 | 16.8 | 150.0 |
| 1440 × 900 | Cinema | 16.7 | 50.0 | 366.6 |
| 1440 × 900 | Athenaeum | 33.3 | 66.7 | 266.6 |

[Separate threshold trials](v2-timings.jsonl) cover both directions with full, reduced, Save-Data and skip paths. Full threshold animation time ranged from 1.516 to 1.791 seconds excluding navigation. The full click path can take longer. Investigate long frames before expanding this pilot. No S24 hardware or signed-in hosted playback test. The repository player passed pause, replay, next, back, tap and Escape checks at both sizes. All 1,094 unit tests passed, along with the service worker audit and registry validation.

---

## Archive of the first submission

### Cinema and Athenaeum · owner review, 19 December 2026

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
