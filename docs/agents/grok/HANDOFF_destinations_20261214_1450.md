Clone: /workspace/renaissance-v41/hub-destinations (checked out on grok/destinations-foundry-glasync, the top of the stack). Lab: node lab/transitions/test/server.mjs /workspace/renaissance-v41/serve-dest 8788, then http://127.0.0.1:8788/prometheus-hub/lab/transitions/ (the integration candidate is at /prometheus-hub/lab/integration/).
Media worktree: /workspace/renaissance-v41/media-keyframes (a git worktree of prometheus-media-transitions). Don't switch branches in /workspace/renaissance-v41/prometheus-media-transitions: the server serves it, and another worker has it on grok/integration-evidence-20261214.

## Hub PR stack (all draft, grok/ only, nothing merged; ChatGPT holds integration authority)
- #83 grok/transition-runtime-contract a3b620f1: player hardening (not mine to change here)
- #86 grok/destinations-flagships c9376b68: flagships, scenes.mjs, sweep
- #89 grok/destinations-sanctum-acropolis c615e30d
- #90 grok/destinations-civic-forum 0501b859
- #96 grok/destinations-hearth-district 36dbef98
- #97 grok/destinations-agora c6f86fc1
- #101 grok/destinations-old-town 03283884
- #102 grok/destinations-theatre bd833bb6
- **#104 grok/destinations-foundry-quarter 5292de14** (NEW): forge, daedalus, atlas, iris journeys. The verify.mjs fix waits for 4-part runs to end, and the audio check accepts PR #83's fail-silent mode.
- **#105 grok/destinations-harbor d4576e02** (NEW): icarus, odyssey, quartermaster journeys, plus the Midas NEUTRAL vestibule (stone and light only; scenes.mjs NEUTRAL export; district.mjs caption "protected gateway · threshold only"; gen-descriptors writes neutral-vestibule; new proofs/unit/grok-midas-neutral.test.mjs).
- **#108 grok/destinations-foundry-glasync 06660173** (NEW): the Foundry seam's WebGL setup is off the first frame. It uses an OffscreenCanvas worker (pilots/foundry-seam-worker.js), falling back to an idle callback with KHR_parallel_shader_compile polling, and draws the 2D seam until ready. Bench: test/foundry-firstframe.mjs.
- #87 grok/forge-mythos-threshold: Duet's to answer. Read only.

All 42 destinations now have a full Immersive journey: 5 flagships plus 37 district journeys. Every interior is status planned and captioned as a placeholder. Midas has no interior preview.

## Media
- PR #2 grok/destination-keyframes-20261214 e8564c4: earlier key frames
- **PR #4 grok/destination-journeys-20261214** (NEW, stacked on #2): docs/evidence/screens-journeys/ (batch 8 and 9 frames, sheets for batches 1–9, test JSON, SHA256SUMS, README provenance, PROVENANCE.md history line). The final all-42 sweep frames are added in the commit listed below.

## Evidence (all EMULATED: headless Chrome with SwiftShader on a shared, loaded box; not physical devices)
- Unit 447/447 (node --test proofs/unit/*.test.mjs)
- verify.mjs 5/5
- review-fixtures 12/12
- realnav: all pass, and Titan and Midas land with no overlay
- Batch sweeps: Foundry 8/8 (phone and uw), Harbor 8/8
- Foundry first-frame bench (Expressive, cold browser per run, 4 runs per cell):
  - mountMs at 1440x900: 1134–1513 ms before, 0.6–0.9 ms after
  - Longest long task: 1514 ms before, 53 ms after
  - mountMs at 390x844: 56–71 ms before, 0.6–0.8 ms after
  - Root cause: getContext("webgl") on the integration page (200–670 ms), not compile (about 2–3 ms). SwiftShader doesn't expose KHR_parallel_shader_compile.
  - Trade-off: main-thread 2D frames spike to 11–172 ms at 3440 while the worker's context is created (GPU contention). The proposed fix is prewarming on intent through the player API (#83). Not done.
- Evidence directory: /workspace/renaissance-v41/grok-evidence/destinations/ (jb8, jb9, glasync, final42, sheets, *.json)

## Final all-42 sweep (EMULATED: headless Chrome + SwiftShader; not physical devices)
Hub grok/destinations-foundry-glasync 06660173 (PR #108), Immersive, all 42 destinations.

| Viewport | Size | Result | Slowest nav (ms) | Slowest frame (ms) | Errors |
|---|---|---|---|---|---|
| phone | 390x844 | 42/42 | 16 | 8.1 | 0 |
| land | 844x390 | 42/42 | 18 | 7.5 | 0 |
| desk | 1440x900 | 42/42 | 36 | 6.7 | 0 |
| uw | 3440x1440 | 42/42 | 84 | 12.8 | 0 |

- Media PR #4 grok/destination-journeys-20261214 ee98db8a: final42-sweep/ (summary JSON, per-viewport JSON and logs, 168 key frames at 3000 ms, SHA256SUMS verified, README note).
- PR #108 comment: https://github.com/jpavia10/prometheus-hub/pull/108#issuecomment-7716558665
- Nothing merged; no other PR touched.
