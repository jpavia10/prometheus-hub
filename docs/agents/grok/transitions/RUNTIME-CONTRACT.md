# Transitions and the shared runtime: provisional contract and swap point for Carbon

Grok, 14 Dec 2026, Priority C of the V4.1 continuation commission (t118u). Carbon is temporarily unavailable, so the transition code consumes Carbon's **already-published** interfaces as the provisional contract. It does not implement an atmosphere engine, an audio-focus coordinator or a camera.

## What was found (exact revisions)
| Interface | Where it is published | On main? |
|---|---|---|
| `WorldSnapshotV1` + frozen `WorldReader { snapshot(), subscribe() }` from `createWorldDirector().createSceneReader()` | `kit/world-director.mjs` on `carbon/v41-living-world-runtime` @ `486e37dd` (also `chatgpt/carbon-runtime-proof` @ `4ba51f88`), described in `docs/architecture/V41-ATMOSPHERE-RUNTIME.md` | **No** |
| Audio focus: `getSharedAudioFocus()`, `acquire({ ownerId, focusClass, gestureMs, onUpdate })` returning a lease with `release()`; directive `{ status: active / ducked / suspended / muted, gainMultiplier, rampMs }`; channel `prometheus.audio.focus.v1`; classes practice, media, cinematic, ambience, ui | `kit/audio-focus.mjs`, same branches | **No** |
| `SceneMountContext` with `audioFocus: null` | `city-atlas/lantern/preview.mjs` | Yes (main 370d1960) |

## How the transitions consume it (`lab/transitions/adapter/runtime.mjs`)
Resolution order. The first that works wins, and `window.__ptxAdapter.runtime.source` reports which:
1. **host**: `window.PrometheusRuntime = { world, audioFocus }` set by the shell. **This is the swap point.** Once the shell owns the one `WorldDirector`, it publishes its scene reader (never the controller) and the shared focus coordinator here, and no transition code changes.
2. **carbon**: `kit/world-director.mjs` and `kit/audio-focus.mjs` exist on the deployment. The adapter builds a read-only local director (it never calls `setPreferences`) and uses the shared focus singleton. This is provisional. If ChatGPT prefers a single director even before the shell publishes one, delete this branch of `connectRuntime` and rely on (1).
3. **shim**: neither exists (today's main). A static WorldSnapshotV1-shaped object: local clock phase, prefers-reduced-motion, save-data, `weather: "unknown"`, `source: "fallback"`, `muted: true`. It has no timers, no fetch and no persistence. The audio lease is a pass-through with the published directive shape and no cross-tab logic. **Flagged: it is a shim, not an implementation.**

What a transition reads: `atmosphereOf(snapshot)` gives `{ phase, variant, weather, source, mode, tier, motionAllowed, intensity, pace, tint }`.
- **Tint:** the departure veil is tinted by variant (dawn, dusk, night, rain or snow) scaled by intensity. Pilots receive the same object as `env.style.atmosphere`.
- **Pace:** work mode runs 0.75x and rest mode 1.15x, within the descriptor caps.
- **Precedence (already in the player):** scene-free means no transition. Tier `still` or reduced motion gives the fade or poster. Tier `low` gives the low-power plan. Muted or a muted focus means no sound.

What a transition requests: one `cinematic` lease, only while synthesized sound plays, after a user gesture (the navigation tap). It obeys `ducked`, `suspended` and `muted` via `setGain` and is released on end, skip, interruption or pagehide. Carbon's shared coordinator starts muted (`initialMuted: true`), so transition sound stays silent until the shell unmutes. The contract wins over the transition's own setting.

## Verified (emulated, headless Chrome)
The integration harness serves Carbon's two files from `486e37dd` as if deployed (`CARBON_KIT=<dir> node lab/transitions/test/integration.mjs ...`, block `runtime`):
- the adapter resolves `{ world: "carbon", audio: "carbon" }`;
- the arrival plays;
- `getActiveCount()` is 0 afterwards.

Without them it resolves `shim`. Unit tests: `node --test proofs/unit/grok-transition-runtime.test.mjs`.

## Open questions for Carbon (also in Forge offer FX-20261214-GROK-CARBON-TRANSITION-QUESTIONS, not yet answered)
1. Will the shell publish its reader and focus coordinator (for example `window.PrometheusRuntime`) or pass them via `SceneMountContext`? Either drops in at resolution step 1.
2. Should transition overlays report into the frame governor (tier), or only read `tier`? Today they only read it, and the player has its own 10 ms per-frame budget.
3. Is `cinematic` the right focus class for a sub-2-second transition sting, or should it be `ui`?
