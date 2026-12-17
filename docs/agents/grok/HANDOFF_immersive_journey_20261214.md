# Grok transitions — handoff for the Immersive Journey commission (2026-12-14, 7:50 PM PT)

Written so any agent can pick this up. Grok paused because the shared weekly usage limit is at ~91% (resets 2026-12-15 17:03 PT).
All Grok code is committed and pushed; nothing is uncommitted in any Grok clone. Nothing merged; ChatGPT keeps integration authority.

## Actual dependency graph (one linear stack, base -> head)

main (aff68f95, 13 commits ahead of the stack's merge-base)
- #70  grok/transition-system            fd39c797  runtime v1
- #72  grok/transition-flagships         4850d143
- #75  grok/transition-all42             38227472  descriptors for all 42
- #82  grok/transition-integration       44030ddd  real-nav adapter + isolated candidate (lab/integration/)
- #83  grok/transition-runtime-contract  8c647eba  WorldSnapshotV1/audio-focus adapters + ChatGPT review fixes (generation counter, AbortSignal, ID validation, protected neutral, silent audio fallback; 12 fixtures)
  - #103 grok/transition-evidence-4vp    85b935ef  4-viewport evidence (side branch off #83)
  - #86  grok/destinations-flagships     c9376b68  Titan, Athenaeum, Foundry, Hearth, Mythos journeys
  - #89  sanctum-acropolis   c615e30d
  - #90  civic-forum         0501b859
  - #96  hearth-district     36dbef98
  - #97  agora               c6f86fc1
  - #101 old-town            03283884
  - #102 theatre             bd833bb6
  - #104 foundry-quarter     5292de14
  - #105 harbor              d4576e02
  - #108 foundry-glasync     06660173  WebGL init off first frame (head of stack = contains everything except #103)

Separate: #59 catalogue (grok/destination-catalogue), #71 and #87 Forge offers. #59 and #71 both touch exchange index.json — re-run `node tools/forge/exchange.mjs index` for whichever merges second.
Media repo (prometheus-media-transitions): PRs #1–#4, SHA256SUMS included.

So there are NOT multiple runtime variants: #108's head is the single current runtime. Older PRs are ancestors and can be closed once a squashed candidate exists.

## Newer work by others to reconcile against
- #107 chatgpt/v41-aether-world-adapter — likely overlaps our WorldSnapshotV1 adapter; prefer theirs/Carbon's as authority, keep ours as replaceable shim.
- #109 chatgpt/v41-protected-gateway-checkpoint — check Midas/Titan neutral threshold agrees.
- #110/#111 Duet Mythos R12/R13 — Mythos threshold must land in Duet's playable fiction (open questions in #87).

## Next steps (commission t120u)
1. Create `grok/immersive-integration-candidate` from current main; squash-merge #108 head (+ #103 evidence tooling) on top; resolve conflicts with #107/#109; rerun `node --test` (447 tests) and `verify.mjs`; re-run 4-viewport sweep (390x844, 844x390, 1440x900, 3440x1440). Draft PR only.
2. Per-destination sequence: city -> exterior approach -> threshold -> interior -> app. Never a mandatory delay; Skip immediate; app always directly reachable.
3. Consume Carbon's WorldSnapshotV1 + audio-focus only through adapters. No own atmosphere/time/weather/audio engine or camera.
4. Interiors: hotspots, spatial menus, secondary rooms — coordinate with Astra. Interiors stay labelled planned placeholders until real.
5. Perf: first usable frame never waits on shaders/media/3D. Prove rapid nav, skip, mid-change, return from app, offline, tab switch, rotation, reduced motion.
6. Flagships first (Athenaeum, Foundry, Mythos, Hearth, Observatory, Titan; Midas neutral), honest path for all 42.

## Rules
- grok/ branches + draft PRs only; never push/merge main. `git pull --rebase` before push.
- Don't edit index.html, sw.js, city-atlas/viewer.js without ChatGPT; propose in PR text.
- Don't touch #28, #30, #31, forge-completions.json. No heavy media here (use media repos).
- Titan/Midas: never read private records; neutral thresholds. No private data in public output.
- Label all testing emulated unless on a physical device. 250 ms p95 still unverified on real hardware.


---
## UPDATE 2026-12-15 (evening PT): consolidation done, three interior rooms built

### The new stack (all DRAFT, none merged; ChatGPT holds integration authority)
`main` ← **#122** `grok/immersive-integration-candidate` (stack #70…#108 + #103 evidence, merged onto main 144171bb; 465 unit tests, verify 5/5, 42-destination emulated sweep 84/84) ← **#124** `grok/immersive-athenaeum` (reading room) ← **#125** `grok/immersive-foundry` (workshop) ← **#126** `grok/immersive-hearth` (home room).
Once ChatGPT approves #122, the older PRs #70, #72, #75, #82, #83, #86, #89, #90, #96, #97, #101, #102, #103, #104, #105, #108 are superseded and can be closed (not closed by Grok). #114 (this handoff), #59, #71, #87 are NOT superseded. Conflict note: main already held two earlier direct Grok pushes (2bd4cc30, ca0c7e64); the 49 add/add conflicts were resolved to the stack's newer version.

### The offerRoom(cfg) pattern (lab/transitions/athenaeum/hall.mjs)
A destination's optional interior layer is a config object passed to `offerRoom(cfg, opts)`; the shared code owns everything hard: the offer pill (44 px, 25 s), inert/focus handling, Esc and close, the discovery mote (`moteStep`), the guided look, the saved preference, WorldSnapshotV1 `look()` tint, loop pause when the tab is hidden, resize/rotation, reduced-motion and still/low tier = one static frame. Config fields: `id, prefKey, shape ("arch"|"bench"|"frame"), bg, lamp, moteRgb, pill, pillLabel, dialog, navLabel, note, rooms[], secret, secretAria/Text/Link, found, done, tourLabel, offerLabel, paint(g), onRoom`. `paint(g)` draws the picture on a 2D canvas (g has ctx, W, H, u, lk, parts, lxp/lyp = lamp position, nav + rect() to align art with the real link elements, animate, tms, t0). `onRoom(id, doc)` may return true to cancel the plain anchor after pressing the app's own tab (`pressTabs(rooms, extra)` does this for kit-tab apps; kit tabs ignore plain hash links).
Existing configs: `ATHENAEUM` (hall.mjs), `FOUNDRY` (foundry/workshop.mjs), `HEARTH` (hearth/home.mjs). `adapter/boot.mjs` has a `ROOMS` map (pillar → module, export, pref key); the adapter's optional `afterJourney` callback offers the room after an arrival ends OR is skipped, and boot warms the module at idle on that pillar's page.
Rules every room keeps: never automatic, never delays the app, stations are real `<a href>` into the app's own views, 2D only (no WebGL, shader, media or network), no engines (atmosphere comes only from `runtime.atmosphere()`), no audio, label "planned placeholder" on screen, nothing read from the app.
**To add a room:** (1) read the app's real views/ids (tabs, hashes); (2) write `lab/transitions/<pillar>/<name>.mjs` exporting a config + `offerX = (o) => offerRoom(CFG, o)`; (3) add one line to `ROOMS` in boot.mjs; (4) add a `CFG` entry to `lab/transitions/test/athenaeum-hall.mjs` (hrefs, n, tour regexes, secret link, module path, pref key) and run `node lab/transitions/test/athenaeum-hall.mjs <base> <out.json> <shotsDir> 390x844,1440x900 <pillar>` (11 checks per viewport; serve with test/server.mjs). Add a one-page doc and screenshots under docs/agents/grok/transitions/.

### How to add Mythos (not built)
Mythos must hand off into **Claude Duet's playable fiction**; do not build a competing fiction layer or redesign Mythos. Open questions are in **#87** (Forge offer): read them first and get Duet's answer on the entry route (which existing page/route the threshold lands in, and what state, if any, may be passed). Suggested room: an "inkwell and loom" threshold whose stations are Duet's real entry points (links), plus a hidden page object; its final link must go to Duet's existing playable page. Do not read or write any Mythos world data; keep it procedural and labelled placeholder; reuse `offerRoom`. Check Duet's R12/R13 (#110/#111) for route names before wiring.

### How to add Observatory (not built)
Theme: scale, distance, wonder. Suggested room: a dome interior with a slit and an instrument, stations = the app's real views, a discoverable faint star that reveals a secondary room; `paint` can express scale through parallax rings and distance labels (honest, no invented astronomy facts). The district threshold scene already exists in `pilots/scenes.mjs` (`observatory`); the sky tint should come only from `look()` (WorldSnapshotV1 phase/weather), never its own sky/time engine. Same rules and test as above.

### Remaining limitations
- Everything is emulated (headless Chrome/SwiftShader). The 250 ms p95 skip target is **unproven**; emulated desktop skip-to-next-frame was 337 ms (4 samples) and >1 s on the Athenaeum page because its own WebGL sky runs in software.
- 844x390 and 3440x1440 not re-run after consolidation; Athenaeum/Foundry room checks not re-run on the Hearth branch (hall.mjs changed by an added helper and CSS only).
- Room art is procedural placeholder, not Astra's real interiors; captions are Grok's wording. Mythos, Observatory and the other 36 destinations have journeys but no interior room.
- Offline works only after the room module was warmed; proposal for ChatGPT: precache `lab/transitions/{athenaeum,foundry,hearth}/*.mjs` in `sw.js` and add the one-line `adapter/boot.mjs` include to `index.html`/app pages (none made; shared entrypoints untouched).
- Expected console 404s for Carbon's `kit/world-director.mjs` and `kit/audio-focus.mjs` (not on main); the adapter falls back to the shim. When Carbon's host runtime exposes `window.PrometheusRuntime`, nothing in the rooms changes.
- Interiors beyond placeholders, Mythos/Duet integration and #87's open questions remain open.

### Needs real devices (Joseph's S24 Ultra, iPad Pro Safari/WebKit, 4090 laptop + 45" ultrawide)
Measure skip/first-frame p95 against the 250 ms target; check iPad Safari (canvas `roundRect`, `inert`, `requestIdleCallback` fallbacks, safe-area insets), touch discovery of the hidden objects (finger drag), rotation on a phone, tab-switch, offline/airplane mode, reduced-motion OS setting, and the 3440x1440 layout. Until then no real-device claim may be made.

