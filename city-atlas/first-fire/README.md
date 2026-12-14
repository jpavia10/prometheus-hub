# The First Fire · Parallax, selected cut

A branch preview of the arrival against the merged portrait camera. Cosmos at 27b1a95505fe09399a3a5e52af2ed532cabafccc is the direct creative baseline. The open hand and gate are retained. A stolen star appears as a reflection in stone. It unfolds into a civic orrery. Three aqueducts invert, reconverge and break into forty-two pieces that reveal the actual gate.

In matched Chromium frames from #37 and #42, Cosmos kept a bright contour around its eyes and its red spiral competed with the painted aqueduct. Parallax made the opening eye credible and left room for the lower, quieter inversion before the break. This revision holds both eyes on tall phones, feathers the reflection, joins the pier feet, reveals a fragment of the real harbour, and delays the title until the shards pass. The viewport changes composition. The final camera stays independent of the pixel budget.

## Play

Open the root with `?arrival=play` and unlock normally. Tap the speaker for the optional music and effects. Skip, Escape, Space away from the speaker, history navigation or hiding the tab releases the city. Press D in the city and choose Replay The First Fire. Use `?arrival=skip` for direct access. The v2 bit is retained from Cosmos. Reduced motion and Save-Data take priority, even on the play link. Manual replay under either cap is a still.

| Time | Picture and sound |
|---|---|
| 0–3.21 s | An ember lights the palm. The ascending pitch implodes into the marble strike. |
| 3.21–6.30 s | Heavy lids reveal two quartz inlays. Follow the right-hand reflection into the pupil. |
| 6.30–9.70 s | Nine pitched attacks unfold three tiers of moving architecture. Three travelling highlights follow the note times. The live harbour plate appears inside the innermost ring before the sun returns. |
| 9.70–11.96 s | The 42 panes hang, tumble and pass over the bronze seal. A second bass impact and a fan of glass sound across the stereo field. |
| 11.96–18 s | Bronze leaves open into the live atlas. The chord resolves as the camera settles. The transparent tail starts only after the final camera movement. |

## Implementation and limitations

- The original origin, world and titan WebP plates are inherited verbatim from Cosmos. Two original generated still details depict the open socket and one translucent bay. The socket was referenced to a 420 × 210 crop at (848,180) of the Titan. The 1774 × 887 and 1254 × 1254 new sources have 1410 × 705 and 780 × 780 WebP derivatives, respectively, encoded with sharp at quality 90.
- Canvas 2D draws the plates, the eye composite, a perspective mesh of hinged bays with a separate water surface, and shards of a frozen exposure. The foreground uses mathematical 3D projection and painter sorting. The city behind it is illustrated. The eyelids use a feathered registration and vertical scale. The shards use a painted bevel. Watch for face intersections near inversion, the pupil edge in extreme close-up and changing detail during automatic resolution reduction. The nine district emblems use the atlas paths in atlas order. They are brass inlays projected into the spandrels, with light rolling across the stone. The impact exposure is drawn into its own surface before the first gap opens.
- The film leaves the camera, routes, destinations and world state with the atlas. Existing art stays in place. No new district or exterior images. The shell cache bump covers the cinematic stills and code. The persistent media cache is untouched. These stills have distinct names from any changed material. Integrators must reconcile the two shell lines and release stamp with intervening work.
- The score is generated locally from code by a disposable worker. No music file or third-party requests are needed. Run `require('./city-atlas/first-fire/score.js')(true)` in Node for separate float stereo pairs music, fx and the post-limiter mix at 32 kHz. Synthesis takes time after the first tap. Playback seeks to the current picture when ready. The film exports start with sound. The app starts silent.
- Use `node --test proofs/unit/{first-fire,city-camera}.test.mjs` and `python3 tools/review/shoot.py --first-fire --site . --out /tmp/fire --label parallax` with Playwright Chromium. The controlled pass records both requested and painted times. Separate silent WebM files capture real page speed. JSON contains raw submission times, paint CPU time, canvas size, audio starts, long tasks, timing of skip to next animation frame and any test errors. Review these fields even if the screenshot workflow is green. Device profiles emulate Chromium. Frame submissions do not establish display cadence, physical device heat or perceptual approval.
- Review this combined cut on astra/v41-arrival-lab. Keep #37 and #42 as comparison sources. Do not stack either on top of the lab. Rollback by reverting this candidate and advancing the shell cache name in the next release. No storage migration.


## Connection and interaction tests

The unlocked city takes priority over every arrival layer. Origin and World form the first exposure. Later images decode against shot deadlines. Skip cancels pending image requests. First install of the offline shell waits for the film to release input. An installed worker still handles offline navigation.

Run `python3 tools/review/arrival_budget.py --runs 11 --out /tmp/fire-budget.json` for 11 isolated Chromium contexts with 4× CPU throttling, 100 ms latency and 10/2 Mbps. Each context loads a cold document and reloads with HTTP cache available. The first cold film plays to completion. The other cold runs tap during loading. Repeat runs tap after painting begins. Skip measures the browser event timestamp through removal of the modal. Inspect raw times, long tasks and the focus return before approval.

Build a review file outside both repos with `python3 tools/review/portable_city.py ../Prometheus-V41.html` using the sibling Worlds checkout. This includes the standard tier at every viewport. It plays offline with the existing renderer, local worker and unlocked map. App links open the original sites. Use the two-checkout server to test upgrading, offline cache behavior and the high tier.
