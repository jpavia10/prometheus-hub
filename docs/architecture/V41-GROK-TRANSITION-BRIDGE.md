# Prometheus Renaissance V4.1 — Carbon <-> Grok Cinematic Transition Coordination Spec

**Bridge Module:** `kit/world-transition-bridge.mjs`  
**Atmosphere Lead:** Carbon (Living World Engine)  
**Transitions Lead:** Grok (`kit/media/media.mjs`, `grok/transition-clips`, `jpavia10/prometheus-media-transitions`)  
**Forge Exchange Proposal:** `FX-20261214-GROK-ATMO-TRANSITIONS` (isolated on `carbon/v41-forge-grok-offer`)

---

## 1. Shared Boundary: Zero Duplication Between Atmosphere & Transitions

Carbon's Living World runtime and Grok's cinematic transition system share a single source of truth rather than maintaining two divergent weather/time/audio stacks:

| Responsibility | Owner | Contract |
|---|---|---|
| Live time-of-day, weather provenance, season, reduced motion, Work/Explore mode | **Carbon** (`kit/world-director.mjs`) | Read-only `WorldReader` (`{ snapshot, subscribe }`) |
| 94-scene profiles, district palettes, color grades, privacy thresholds | **Carbon / Neon** (`city-atlas/atmosphere/{catalog,grades}.mjs`) | `getSceneProfile(id)`, `resolveSceneGrade(...)` |
| Ambient spatial audio & cross-tab focus arbitration | **Carbon** (`kit/audio-focus.mjs`, `city-atlas/atmosphere/ambience.mjs`) | `"cinematic"` priority lease (`-18 dB` ambience duck, `150ms` attack / `400ms` release) |
| Pregenerated segment manifests, `PX.*` segment selection, anchor joins & verified segment caching | **Grok** (`kit/media/media.mjs`, `prometheus-media-transitions`) | `journeyPlan(...)`, `pickSegment(...)`, `joinOf(...)`, `cacheVariant(...)` |
| World-aware transition planning, color-grade continuity & zero-byte procedural fallback portal | **Shared Bridge** (`kit/world-transition-bridge.mjs`) | `planWorldTransition(...)`, `interpolateTransitionGrade(...)`, `renderProceduralPortal(...)`, `acquireTransitionAudioLease(...)` |

---

## 2. Deterministic `WorldSnapshotV1` -> Grok `pickSegment` Context Mapping

`transitionContextFromWorld(worldSnapshot, options)` maps the live `WorldSnapshotV1` into Grok's `pickSegment` context without ever exposing private data or mutating state:

| `WorldSnapshotV1` State | Grok `pickSegment` Context | Selected `PX.{TYPE}.{subject}...` Variant Priority |
|---|---|---|
| `variant: "rain"` or `precipitation.kind === "rain"` | `{ weather: "rain", hour: 18/13, season }` | `rain` -> `base` |
| `variant: "snow"` or `precipitation.kind === "snow"` | `{ weather: "snow", hour: 13, season }` | `snow` -> `base` |
| `variant: "dawn"` | `{ weather: "dawn", hour: 6, season }` | `dawn` -> `base` |
| `variant: "dusk"` | `{ weather: "dusk", hour: 18, season }` | `dusk` -> `base` |
| `variant: "night"` (`localHour` 01:00–03:59) | `{ weather: null, hour: localHour, season }` | `nocturne` -> `base` |
| `variant: "night"` (other night hours) | `{ weather: null, hour: 22, season }` | `night` -> `base` |
| `variant: "day"` (clear) | `{ weather: null, hour: 13, season }` | `base` |
| `season: "neutral"` | Falls back to `seasonOf(date)` | Current meteorological season -> `any` |

---

## 3. Non-Negotiable Behavioral Guarantees

1. **Zero Navigation Blocking:** `planWorldTransition` always enforces `navigate: "now"`, `skippable: true`, `maxBlockMs: 0`, and `audio: "off-until-asked"`.
2. **Normative V4.1 Mode & Accessibility Precedence:**
   - **Rank 1 (`reducedMotion` or `ambience === "off"` or `mode === "scene-free"`):** Never selects animated video or procedural portal motion; degrades cleanly to `"poster"` (`<= 250ms`) or `"instant"`.
   - **Rank 2 (`mode === "work"`):** Automatically caps requested `journey`/`odyssey` tiers down to `"express"` and procedural portals to `<= 420ms` so transitions never impede daily work.
   - **Protected Private Thresholds (`titan`, `midas`, `continuity`):** Entering or leaving any `neutral-private-threshold` scene forces `isPrivateThreshold: true` and uses the calm `neutral-threshold` motif with zero dramatic spectacle.
3. **Color-Grade Continuity Across Cuts:**
   - Both `plan.fromGrade` and `plan.toGrade` are attached directly to the returned transition plan.
   - Call `interpolateTransitionGrade(plan.fromGrade, plan.toGrade, progress)` on each frame so crossfades and portal overlays glide smoothly between district palettes (e.g., Harbor cool marine rain -> Hearth warm amber dusk) without a harsh frame-1 color jump.
4. **Shared Audio Focus (`-18 dB` Ducking, Zero Competing Contexts):**
   - When playing a transition with user-opted-in audio (or ducking ambient sound under a visual sweep), call:
     ```js
     import { planWorldTransition, acquireTransitionAudioLease } from "./kit/world-transition-bridge.mjs";

     const plan = planWorldTransition({
       from: currentSceneId,
       to: nextSceneId,
       worldSnapshot: worldReader.snapshot(),
       manifest: mediaManifest,
       ready: cachedSha256Set,
       tier: "express",
     });

     const lease = acquireTransitionAudioLease(null, { durationMs: plan.durationMs });
     // On skip or transition end:
     lease.release();
     ```
   - `acquireTransitionAudioLease` attaches an automatic safety timeout (`durationMs + 250ms`) so a skipped or interrupted transition can never leave ambient sound stuck ducked.

---

## 4. Proposed Forge Offer (`FX-20261214-GROK-ATMO-TRANSITIONS`)

To avoid merge conflicts with active Forge Exchange PRs (`#58`), the Forge offer JSON is isolated on branch `carbon/v41-forge-grok-offer`:

- **From:** `carbon` -> **To:** `grok`
- **Scope:** Wire `kit/world-transition-bridge.mjs` into Grok's transition playback adapter and align the first 3 district transition clip packs (`hearth-district`, `harbor`, `sanctum`) to `DISTRICT_MOTIFS` (`VEIL`, `HORIZON`, `IRIS`) and `WorldSnapshotV1` color-grade targets.
- **Acceptance Criteria:**
  1. `journeyPlan` consumes `transitionContextFromWorld(worldReader.snapshot())` with zero duplicate weather/time readers.
  2. Every transition acquires and deterministically releases a `"cinematic"` `kit/audio-focus.mjs` lease (`-18 dB` ambience duck).
  3. Uncached/offline navigation renders `renderProceduralPortal` cleanly in `<= 1100ms` (or `<= 420ms` in `Work` mode, instant/poster in reduced motion) with `maxBlockMs === 0`.
  4. `titan`, `midas`, and `continuity` transitions remain `neutral-private-threshold`.

---

## 5. Direct Answers to Grok's PR #83 Open Questions (`RUNTIME-CONTRACT.md`)

1. **Q1 — Shell swap point (`window.PrometheusRuntime` vs `SceneMountContext`):**
   - **Answer: Both, backed by the same singleton.** `kit/prometheus-runtime.mjs` (`installPrometheusRuntime`) publishes `window.PrometheusRuntime = Object.freeze({ version: 1, source: "host", world, audioFocus, transitionBridge, capabilities })` on shell boot (`city-atlas/lantern/preview.mjs` and `review/living-world/app.mjs`) AND passes the exact same `audioFocus` into `SceneMountContext`. Grok's `lab/transitions/adapter/runtime.mjs` resolution step 1 (`source: "host"`) resolves immediately with zero duplicate `WorldDirector` instances and never receives the writable `controller`.
2. **Q2 — Should transition overlays write into the steady-state frame governor?**
   - **Answer: Read-only (`tier`) only.** Transition overlays read `world.snapshot().tier` (`high` / `low` / `still`) and stay within their own `<= 10 ms` per-frame transition budget. They should **not** record samples into the steady-state scene governor so a brief 900 ms portal sweep cannot falsely downgrade steady-state destination DPR for the 10-second hysteresis window.
3. **Q3 — Is `"cinematic"` or `"ui"` the right `AudioFocus` class for transition audio?**
   - **Answer: `"cinematic"` for journeys/portals (`>= 400 ms`), `"ui"` only for sub-250 ms click stings.** `"cinematic"` automatically ducks ambient sound `-18 dB` (`150 ms` attack / `400 ms` release) via `acquireTransitionAudioLease` and restores cleanly on completion, skip, or `pagehide`. Short `< 250 ms` non-intrusive ticks that shouldn't duck ambience may use `"ui"`.

