# Painted atlas · 20 December 2026

## Holding the picture through camera changes and Back · 21 December

The phone recording exposed failures on different sides of the room boundary. During the Sylade pullback a large dark rectangle covered the painting. At the Foundry entrance light still moved while the painting disappeared. Chromium also reproduced a loading frame when Back reconstructed the atlas. The exact phone tile dropout has not been reproduced on the physical device here.

Flights now reuse bounded textures and put the live camera in position under the move. The installed art stays aligned underneath the 8K still. A warm doorway starts its push while the transition code loads. On a native history traversal the same tab can show the matching public painting at the saved bounds until the live view takes over. There is no history interception. The operating system still controls its predictive Back animation.

Try [Sylade](https://jpavia10.github.io/prometheus-hub/?arrival=skip&place=agora&pillar=presence&entry=1), [Foundry](https://jpavia10.github.io/prometheus-hub/?arrival=skip&place=foundry-quarter&pillar=foundry&entry=1) or [Observatory](https://jpavia10.github.io/prometheus-hub/?arrival=skip&place=sanctum&pillar=observatory&entry=1). Pull back with **Return to entrance**, approach again, then **Step inside**. Compare the **Entrance** link with browser Back. In Sylade and Foundry also open the app and use Back twice.

The local Chromium runs used the published Worlds files. Results include a repeat of the Hearth district after a missed sampling window on the first run.

- All nine districts and 39 public exterior and doorway pairs passed the mid-flight camera and final position checks. The three neutral destinations stay outside this player.
- Observatory, Sylade and Foundry returned to the same camera within one CSS pixel at 384 × 832, DPR 3, and 1440 × 900. The test checks for a visible boot screen and a changed viewport during the return.
- The geometry monitor found no uncovered viewport edges in 2,628 portrait, 424 landscape and 74 ultrawide flight frames. This checks bounds. A compositor can still drop pixels inside a correctly positioned image.
- Cinema and Athenaeum passed both directions with full motion on phone and desktop, reduced motion, Save-Data and skip. These runs do not establish a sustained frame rate on a Galaxy.
- Foundry’s simulator mounted, its slider changed the simulated level and its sheet button advanced the drawing. The wider 390 × 844 smoke run still found the optional panel error documented below on 23 of 40 local apps. The other panels were left alone.

Run with a local Worlds checkout and a Playwright Chromium installation.

```sh
python tools/review/atlas_flights.py --media ../worlds/a
python tools/review/atlas_flights.py --history --media ../worlds/a --rooms presence foundry observatory
python tools/review/atlas_flights.py --history --desktop --media ../worlds/a --rooms presence foundry observatory
python tools/review/painted_thresholds.py
```

## Entering a room on a fast tap · 21 December

[Try the Observatory entrance](https://jpavia10.github.io/prometheus-hub/?arrival=skip&place=sanctum&pillar=observatory&entry=1). Tap **Step inside** immediately. The bronze panels swing under the fixed star fan. The telescope comes into view as the stone passes, then the camera settles on the brass meridian. After exploring, **Entrance** starts from the current view. Open scenes such as Piano and Odyssey dissolve through a feathered opening.

On a slow connection the doorway stays visible until a verified room preview or the full picture is ready. A late decode gets a dissolve. Tapping or pressing Escape removes the motion independently of the picture. If there is no usable interior at all, the entrance stays visible with a notice and the available links.

### Browser checks

In Chromium with a local copy of the published Worlds assets, the cold test blocked the exterior preload on all 39 public routes at 384 × 832 and DPR 3. All reached the room and returned, with 37 painted entries and two fallback dissolves. No sample lost both the source and destination pictures after the first image appeared. This checks decoded images in the document. A separate compositor check looks for blank rectangles in captured frames.

The first desktop sweep fell back to a dissolve on 22 warm routes under load. After separating the 8K upgrade from the entry decode, all 22 played both ways at 1440 × 900 on repeat. With 8K unavailable, all 39 phone routes also reached a standard picture and returned in accelerated functional checks. The three neutral routes did not start a painted move.

Slowed rasterization exposed a single blank frame on the return from Hearth. After bringing the bridge forward in page startup the repeat showed no such frame across Observatory, Hearth, Athenaeum, Cinema, Odyssey, Mythos and Piano. The flat-area detector flagged Cinema's bright screen and dark controls, which were checked visually. These are emulator checks. Frame rate and acceptance on a physical Galaxy remain unverified.

Run from the Hub checkout with Playwright and Chromium. For a local Worlds mirror, add `--media /path/to/prometheus-media-worlds/a` to the first two commands.

```sh
python tools/review/interior_handoff.py --cold
python tools/review/interior_handoff.py --desktop
python tools/review/blank_tile_probe.py --root . --out out/tiles --slow 6
```

[Explore the city](https://jpavia10.github.io/prometheus-hub/?arrival=skip) · [Choose a journey](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=observatory) · [Timing samples and route checks](public-tour.json) · [Phone](../../../artifacts/screenshots/atlas-release/phone.jpg) · [Desktop](../../../artifacts/screenshots/atlas-release/desktop.jpg)

Joseph approved the two reference journeys at 7/10 and requested the public rollout. Each trip follows the city, district, exterior, entrance and room, with each move reversed on the way home. The 9 district approaches, 39 exterior approaches, 39 entrance moves and 39 room crossings share a camera. Titan, Midas and Continuity retain neutral links. No world state, app data, live indicators or new paintings are generated. The broader living-world revision remains separate.

The normal city path uses ordinary links. Tap or press Escape to skip. A device that previously turned journeys off can opt back in with [transitions on](https://jpavia10.github.io/prometheus-hub/?arrival=skip&transitions=on). The guided player uses the same motion modules and preloads a single trip. Choose a destination from Journeys. Stay inside pauses after entry. Frame times appears after the return. Reduced motion and Save-Data select the light path. Keep a previously visited room available offline through the existing verified art cache. A cold or missing picture may instead use a short fade or proceed directly.

## What to look for

### Sanctum

- [Observatory](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=observatory) — Starlight travels around the brass meridian and across the star disk.
- [Aether](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=aether) — Wind crosses the armillary and sets the suspended brass weight swinging.
- [Retreat](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=elysium) — The pool reflects the portico, then a ripple runs past the daybed.

### Acropolis

- [Athenaeum](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=athenaeum) — Sunlight finds the bronze leaves and three pages lift from the desk.
- [Learning](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=academia) — A falling leaf leads the eye onto the span of the model bridge.
- [Science](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=archimedes) — A glint climbs the brass screw against the fall of the water.
- [Design](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=aesthetica) — The floor rose opens onto a fan of blue and gold peacock tiles.

### Civic Forum

- [Polis](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=polis) — Torchlight along the bronze door rolls over the ridges of the relief map.
- [Records](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=records) — A draft down the arcade lifts the top sheet in the open drawer.
- [Privacy](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=privacy) — The blue garden gate swings inward and light circles the inner knocker.
- [Aegis](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=aegis) — A small solar emblem becomes a bronze sun with a traveling rim of light.

### Hearth District

- [Hearth](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=hearth) — A fire behind the half-open door catches the windows of the model house.
- [Garage](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=garage) — Lantern light chases the spokes around the wheelwright’s bench.
- [Bastion](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=bastion) — Storm light moves across the lookout and catches the rim of the open chest.
- [Garden](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=demeter) — The garden gate parts and sunlight combs the rows of lavender.
- [Kitchen](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=ambrosia) — A warm kitchen draft lifts the right leaf of the cookbook.
- [Animals](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=artemis) — The stable gate opens and a path of light crosses the courtyard floor.

### Agora

- [Kairos](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=kairos) — The sundial gives way to a single arc of the clock pendulum.
- [Hermes](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=hermes) — Air from the courier gate catches the corner of a sealed envelope.
- [Sylade](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=presence) — A cut of afternoon sun climbs the carved laurel on the rostrum.
- [Marketplace](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=selling) — The market scales settle under the awning with one last tilt.

### Old Town

- [Kin](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=kin) — Jacaranda petals fall from the arch as the album opens under the tree.
- [Life story](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=chronicle) — Three stained-glass skies kindle in succession above the book.
- [Apollo](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=apollo) — Reflected light drifts from the temple pool onto the thermal steps.
- [Argus](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=argus) — A narrow glint turns on the magnifying lens over the album.

### Theatre District

- [Cinema](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=dionysia) — Embers rise by the steps and the curtain parts into a dusty shaft of projector light.
- [Music](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=orpheus) — A velvet fold draws back and sunlight brushes the harp strings in sequence.
- [Reading](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=calliope) — The river breeze lifts the illustrated page on the lectern.
- [Games](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=games) — A reflection slides along the ranks from the ivory pieces to the ebony knight.
- [Mythos](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=mythos) — Stars follow the curtain into the mountain sky and a tide crosses the island model.
- [Piano](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=piano) — The reflection on the painted lid falls down the keyboard in a silent run.

### Foundry Quarter

- [Foundry](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=foundry) — The slipway leads to a miniature hull, each rib catching the harbor light.
- [Forge](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=forge) — Sparks rising from the furnace trace the curled iron vine.
- [Technology](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=daedalus) — The armillary gleams and both silk wings of the mechanical bird lift.
- [Atlas](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=atlas) — Sunlight moves over the blue and gold beads in the counting frame.
- [Atelier](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=iris) — A slant of window light reveals the harbor reflected in the painted canvas.

### Harbor

- [Icarus](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=icarus) — Light off the water runs along the barrel of the tower telescope.
- [Odyssey](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=odyssey) — The gangway leads to the chart table and a reflection turns around the compass rose.
- [Quartermaster](https://jpavia10.github.io/prometheus-hub/lab/transitions/astra/watch/?to=quartermaster) — Dust crosses the receiving hall and the two pans settle into balance.

## Verification

Chromium exercised all 37 additional routes at 384 × 832 and 1440 × 900 on a local mirror. Each route used the three atlas moves, Step inside, Exit and three reverse moves. These checks assert direction, destination, both painted threshold results, muted audio and no page exceptions or internal 404s. Most functional runs used accelerated playback to test the sequence. They are excluded from timing. The original two routes have separate evidence below.

The table uses unaccelerated interactive round trips, with requestAnimationFrame sampling while a flight or threshold was present, excluding pauses and document loading. Software compositing with SwiftShader, DPR 1. The timing measures callback cadence. Physical Galaxy S24 Ultra performance remains unverified.

| Route | View | Intervals | Median | p95 | Worst |
| --- | --- | ---: | ---: | ---: | ---: |
| Mythos | 384 × 832 | 465 | 16.7 ms | 50.1 ms | 133.4 ms |
| Observatory | 384 × 832 | 529 | 16.7 ms | 33.4 ms | 166.6 ms |
| Mythos | 1440 × 900 | 195 | 66.6 ms | 116.7 ms | 266.7 ms |
| Observatory | 1440 × 900 | 201 | 66.5 ms | 116.6 ms | 283.3 ms |

First Fire keeps its source mounted until the aligned handoff is complete. The camera proof sampled 21 aligned handoff frames. It reported zero coverage failures over the nine districts in portrait and the supplementary landscape and ultrawide paths. The service worker restored Aether from cache offline after a warm visit. Separate mobile tests covered Escape, tap, reduced motion, Save-Data, opt-out and all three neutral links. Nine successive entrances retained only the active pair of art previews in session storage.

### Separate application issue

The city, district, entrance, room and tour checked clean at 390 × 844 and 1440 × 900. Of the 40 local app pages, 24 also raised a pre-existing InvalidCharacterError in a cockpit helper. The same 24 failed in the earlier checkout, with the same script and line. Those helpers pass a child to the attributes argument of h(), causing setAttribute to receive a numeric key. This can prevent an optional app panel from mounting after leaving the room. The journeys do not change those panels. Any repair should review the panels before re-enabling them, including their data and protected boundaries.

- studio-cockpit.js — kairos, apollo, piano, games, observatory, mythos
- homestead-cockpit.js — hearth, garage, bastion, aether, quartermaster
- sovereign-cockpit.js — selling, records, icarus, hermes, privacy, argus, polis, continuity, atlas, aegis
- journey-craft-cockpit.js — odyssey, forge, foundry

## Original approval material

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
