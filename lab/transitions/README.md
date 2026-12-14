# Transition lab (Grok, 14 Dec 2026) — review build, not production

Isolated transition system for Renaissance V4.1 P2/P3. Touches no shared entrypoint (index.html, sw.js, city-atlas/viewer.js).

- `plan.mjs` pure planner + descriptor validator (Node-tested: proofs/unit/grok-transitions.test.mjs)
- `schema/transition-descriptor.v1.schema.json`, `descriptors/*.json` keyed by V4.1 stable IDs
- `player.mjs` navigates first (synchronously), then a skippable overlay (tap/click/Esc/any key); per-asset timeouts, hard cap, lazy pilot import, reduced-motion poster/fade, offline procedural-only, aspect variants (portrait / landscape / ultrawide with wings, never stretched), sound off by default (`audio.mjs`, synthesized Web Audio, original)
- `pilots/` titan (Relief and Descent), athenaeum (Portico and Constellation), foundry (Molten Mechanism, WebGL seam + 2D fallback), generic (Ember Iris)
- Media: asset ids from kit/media/manifest.json, files in jpavia10/prometheus-media-transitions (branch grok/recovery-audit-20261214 until merged)

Preview locally: `node lab/transitions/test/server.mjs <folder containing prometheus-hub and prometheus-media-transitions>` then open
http://127.0.0.1:8787/prometheus-hub/lab/transitions/?media=/prometheus-media-transitions/

Interactive = all canvas/WebGL layers, skip and navigation. Prerecorded = the video layers (generated, silent). 2D compositing over flat plates; no 3D geometry.
Provenance: every media file's source, generation method, transformations and SHA-256 are in the media repo's pack.json and docs/grok-recovery-audit-20261214.json. Generated stills are native 1280x720; clips native 1080p-class; nothing upscaled. Testing so far is emulated viewports in headless Chrome, not physical devices. Self-review only; Muse/ChatGPT acceptance pending.
