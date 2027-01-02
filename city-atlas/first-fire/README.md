# The First Fire · Parallax

A branch preview of the arrival against the merged portrait camera. Cosmos at 27b1a95505fe09399a3a5e52af2ed532cabafccc is the direct creative baseline. The open hand and gate are retained. A stolen star appears as a reflection in stone. It unfolds into a civic orrery. Three aqueducts invert, reconverge and break into forty-two pieces that reveal the actual gate.

## Play

Open the root with `?arrival=play` and unlock normally. Tap the speaker for the optional music and effects. Skip, Escape, Space away from the speaker, history navigation or hiding the tab releases the city. Press D in the city and choose Replay The First Fire. Use `?arrival=skip` for direct access. The v2 bit is retained from Cosmos. Reduced motion and Save-Data take priority, even on the play link. Manual replay under either cap is a still.

| Time | Picture and sound |
|---|---|
| 0–3.21 s | An ember lights the palm. The ascending pitch implodes into the marble strike. |
| 3.21–6.30 s | Heavy lids reveal two quartz inlays. Follow the right-hand reflection into the pupil. |
| 6.30–9.70 s | Nine pitched attacks unfold three tiers of moving architecture. The background falls away to expose the structure before the sun returns. |
| 9.70–11.96 s | The 42 panes hang, tumble and pass over the bronze seal. A second bass impact and a fan of glass sound across the stereo field. |
| 11.96–18 s | Bronze leaves open into the live atlas. The chord resolves as the camera settles. The transparent tail starts only after the final camera movement. |

## Implementation and limitations

- The original origin, world and titan WebP plates are inherited verbatim from Cosmos. Two original generated still details depict the open socket and one translucent bay. The socket was referenced to a 420 × 210 crop at (848,180) of the Titan. The 1774 × 887 and 1254 × 1254 new sources have 1410 × 705 and 780 × 780 WebP derivatives, respectively, encoded with sharp at quality 90.
- Canvas 2D draws the plates, the eye composite, a perspective mesh of hinged bays with a separate water surface, and shards of a frozen exposure. The foreground uses mathematical 3D projection and painter sorting. The city behind it is illustrated. The eyelids use a feathered registration and vertical scale. The shards use a painted bevel. Watch for face intersections near inversion, the pupil edge in extreme close-up and changing detail during automatic resolution reduction. The district seals in the outer ring use atlas paths in atlas order.
- No camera, route, destination, world director or media pack changes. Existing art stays in place. No new district or exterior images. The shell cache bump covers the cinematic stills and code. The persistent media cache is untouched. These stills have distinct names from any changed material. Integrators must reconcile the two shell lines and release stamp with intervening work.
- The score is generated locally from code by a disposable worker. No music file or third-party requests are needed. Run `require('./city-atlas/first-fire/score.js')(true)` in Node for separate float stereo pairs music, fx and the post-limiter mix at 32 kHz. Synthesis takes time after the first tap. Playback seeks to the current picture when ready. The film exports start with sound. The app starts silent.
- Use `node --test proofs/unit/{first-fire,city-camera}.test.mjs` and `python3 tools/review/shoot.py --first-fire --site . --out /tmp/fire --label parallax` with Playwright Chromium. The controlled pass records both requested and painted times. Separate silent WebM files capture real page speed. JSON contains raw submission times, paint CPU time, canvas size, audio starts, long tasks, timing of skip to next animation frame and any test errors. Review these fields even if the screenshot workflow is green. Device profiles emulate Chromium. Frame submissions do not establish display cadence, physical device heat or perceptual approval.
- Integration is an alternative to merging #37. Keep the original five PRs for comparison. Rollback by reverting this candidate and advancing the shell cache name in the next release. No storage migration.

The locked entrance plays this Astra-refined Parallax arrival before releasing to the password screen; skip, Escape, media failure and the natural finish all release there. Reduced motion and Save-Data skip automatic animation.

## The film (opt-in, draft)

`?splash=film` plays a generated film in place of the painted arrival on that device until `?splash=classic`. The film block at the top of `arrival.js` (kept in that file so the page makes no extra request) holds the flag and file list, and `playFilm()` plays one `<video>` over the live city, muted until a tap on the film or the speaker (browsers block sound before a touch; if sound was on last time it tries again and falls back to muted), with Skip, Escape and Space, and fades the city in over the last 0.9 s. Reduced motion, Data Saver and 2G/3G keep the classic arrival, so those paths never download the film. If the film shows nothing for 6 s, or stalls for 4 s, it hands over to the city.

Files: `art/intro/first-fire-film-9x16.{av1.webm,mp4,jpg}` (the service worker never caches `art/intro/`; the browser streams them). Build them from the generated clips with `tools/media/first-fire-film.sh OUT clip1 clip2 clip3`: dissolves between clips, matched loudness (-16 LUFS), AV1 at 1080x1920 capped at 2.8 Mb/s, H.264 at 720x1280 with the same cap, a poster under 200 KB. Then set `duration` and `version` in that block and drop `placeholder`. Shots and timings: `python3 tools/review/first_fire_film.py --site . --out OUT --classic` (or the first-fire-film workflow).
