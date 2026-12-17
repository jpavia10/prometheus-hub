# Prometheus Renaissance V4.1 — Shared Living-World & Atmosphere Runtime Audit

**Commission:** Carbon & Neon Joint Development Commission (V4.1)  
**Baseline commit:** `662e90dbbdc7afa597b7d8a9f3795ebf7bf60cde` (`origin/main`)  
**Governing manual:** `Prometheus_Renaissance_Master_Implementation_Manual_V4.1.md` (SHA-256 `32693e0d89ce6d35012d4a4352f5ece1247c58987d51957e8929a96f8e99b88c`)  
**Scope boundary:** Zero edits to `city-atlas/viewer.js`, `index.html`, `sw.js`, `pillars.json`, `deck/core/reach.js`, or `kit/records.js` so active concurrent PRs (City Finder PR #53, Marketplace PR #52, Mythos R1 PR #50) merge cleanly without conflict.

---

## 1. Existing Engine & Media Infrastructure Audit

Before designing any new runtime module, every existing atmosphere, world, lighting, media, and audio surface on `origin/main` was inspected at exact source:

| Existing Module | Current Role | Strengths to Preserve | Gaps / Duplication | Decision |
|---|---|---|---|---|
| `city-atlas/viewer.js` & `city-atlas/camera.js` | Canonical city/district/exterior pan-zoom navigation, viewport-cover projection, history & entrance cards. | Logical coordinate spaces (`2896×1448` city, `1774×887` scenes), rotation-safe projection, dynamic opt-in hooks (`?worlds=preview`, `?hearth-light=`). | None in navigation ownership; must remain single owner of camera & history. | **Preserve untouched.** Attach via existing `preview.mjs` and `SceneMountContext` adapters. |
| `city-atlas/restoration.mjs` | Verified post-decode loader for 51 remastered environments (`prometheus-media-worlds`, 102 runtime derivatives, pinned SHA-256). | Strict same-origin / SHA-256 verification, bounded `prometheus-atlas-preview-v1` cache (cap 8), `saveData`/metered guard, clean revocation on navigation. | Works independently of atmosphere masks; lighting must re-multiply against upgraded `plate` (`[data-restored]`). | **Reuse & coordinate.** Compositor samples live `[data-restored] \|\| frame` plate directly. |
| `city-atlas/lantern/light.mjs`, `masks.mjs`, `preview.mjs` | Astra's opt-in 6-state Hearth lighting proof (`?hearth-light=dusk`). | Accepts V4.1 `WorldReader` facade, logical-space SVG/Path2D apertures multiplied against live plate (`maskTexture`), 48px touch controls, reduced-motion guard. | Only 3 scenes (`city`, `hearth-district`, `hearth`), flat full-viewport multiply grade, no real clock/weather provenance, no animated water/fog/foliage/home pulse, no audio or frame-time governor, hardcoded local fixture only. | **Adapt & extend** as the backward-compatible shell adapter over `kit/world-director.mjs` and `city-atlas/atmosphere/*`. |
| `kit/world.js` (`PKWorld`) | Living WebGL painting headers inside pillar apps (`art/worlds/world_<id>.webp` + `_depth` + `_lights`). | 30fps cap, offscreen/scroll/hidden pause, slow-device governor, WebGL fallback, ~3 KB depth/light maps. | Pillar-header specific; separate from city atlas scenes and does not consume `WorldSnapshotV1`. | **Keep scoped to pillar headers.** Do not replace or duplicate its WebGL loop inside city scenes. |
| `deck/core/atmo.js` | Legacy deck WebGL sky shader behind `legacy.html`. | Tiered performance step-down (`tier 2 -> 1 -> 0`), hidden/covered pause, lightning flash. | Tied to legacy deck DOM classes (`menu-on`, `town-home`); standalone procedural sky not aligned with painted city architecture. | **Preserve for `legacy.html`.** Do not run concurrently with city compositor. |
| `deck/core/weather.js` & `deck/core/season.js` & `deck/core/now.js` | Open-Meteo + NWS fetch/cache (`prom.deck.wx`), WMO mapping, northern/southern season ramps, clock override. | Pure `skyOf`, `phaseOf`, `seasonOf` helpers; caches `at` timestamp and marks `stale: true` on fetch failure. | `weather.js` caches raw lat/lon and alerts in `prom.deck.wx`; no 60-min freshness enforcement for world presentation, no `WorldSnapshotV1` contract. | **Adapt read-only.** `kit/world-director.mjs` reads sanitized condition/freshness fields only, never mutating or exposing coordinates/alerts. |
| `kit/audio.js` (`PKAudio`) & `deck/views/townsound.js` | `PKAudio`: procedural UI chimes (`prom.deck.sound === "1"`). `townsound.js`: spatialized field-recording soundscape (`audio/town/*.{webm,m4a}`, `audio/ir/*.{webm,m4a}`). | Rich CC0/Pixabay/OpenAIR field recordings already vetted in repo (`audio/town/CREDITS.md`, `audio/ir/CREDITS.md`), spatial panning, explicit opt-in. | Multiple uncoordinated `AudioContext`s (`kit/audio.js`, `townsound.js`, `deck/core/voice.js`, `deck/core/fx.js`, `pillars/piano/app.js`), no cross-tab focus lease or `-18 dB` foreground ducking. | **Consolidate focus via `kit/audio-focus.mjs`**, reuse existing CC0/OpenAIR stems + zero-byte procedural ambience in `city-atlas/atmosphere/ambience.mjs`. |
| `kit/media/media.mjs` & `kit/experience/registry.mjs` | Content-addressed verified asset caching and cross-pillar experience registry. | Strong SHA-256 verification, quality tier selection, provenance rules. | No world-runtime entries yet; `prometheus-media-audio` is currently empty (0 assets). | **Reuse conventions.** Follow exact provenance/SHA/budget rules for future pack assets. |

---

## 2. Target Consolidated Architecture (Zero Redundant Engines)

Per V4.1 §5 (four maintained shared kits, no fifth engine), all new modules belong cleanly to the **Scene + Atmosphere** and **Audio Focus** lanes:

1. **`kit/world-director.mjs`** — Single authoritative world-state director:
   - Produces deep-frozen `WorldSnapshotV1` objects (`version: 1`) + frozen continuous `atmosphere` sub-telemetry.
   - Enforces the 5-rank normative mode precedence table (**Accessibility/Safety > User Mode > Per-Pillar Override > Global Atmosphere > Scene Default**).
   - Enforces capability isolation: scenes receive a frozen `WorldReader` exposing **only** `["snapshot", "subscribe"]`; only the shell holds `ShellPreferences` (`setPreferences(patch, expectedRev)` persisting to `prometheus.world.preferences.v1`).
   - Enforces honest weather provenance (`actual` <= 60 min, `stale` > 60 min with exact `observedAtMs`, `fallback` offline, `artistic` explicit override) — never presenting stale or invented data as live conditions.
2. **`kit/city-signals.mjs`** — Strictly bounded `prometheus.city.signals.v1` contract (`{ schemaVersion: 1, pulse: "none"|"gentle", mood: "neutral"|"warm"|"cool" }`) derived purely from public scene grade and accessibility/motion state, with zero occupancy/household/schedule reads.
3. **`city-atlas/atmosphere/catalog.mjs`** — Declarative registry of all **94 planned environments** (`1` city + `9` districts + `42` exteriors + `42` explicitly `status: "planned"` interiors) validating all `94 × 6 = 564` scene-state entries against `SceneProfileV1`.
4. **`city-atlas/atmosphere/pilot-masks.mjs` & `grades.mjs`** — Neon's pixel-inspected architectural masks and district-coherent directional color grades for 11 flagship pilot scenes (`city`, `hearth-district`, `hearth`, `sanctum`, `observatory`, `harbor`, `odyssey`, `foundry-quarter`, `foundry`, `acropolis`, `athenaeum`).
5. **`city-atlas/atmosphere/compositor.mjs`** — Single steady-state composable environmental renderer (`mountScene`) with sky-segmented grading, texture-multiplied emissive windows/iron occlusion, water reflection shimmer, depth-aware fog/steam, astronomical starfield, wind-driven precipitation, vegetation breeze, adaptive rolling-2s frame-time governor, context-loss recovery, and zero-leak disposal.
6. **`kit/audio-focus.mjs` & `city-atlas/atmosphere/ambience.mjs`** — V4.1 §4.3 audio focus lease (`practice | media | cinematic | ambience | ui`, `-18 dB` ducking with 150ms attack / 400ms release, `BroadcastChannel` 2s heartbeat / 6s expiry, hidden-tab release) and restrained district soundscapes combining existing CC0/OpenAIR `audio/town` stems with zero-download procedural synthesis.

---

## 3. Master Plan V4.1 Evolution Proposals (Section 12)

Implementation uncovered three concrete specification refinements proposed for ChatGPT/Joseph review:

1. **Proposal V4.1-ATMO-01 (§4.1 `WorldSnapshotV1` Continuous Atmospheric Sub-Telemetry):**
   - *Observation:* The 6 discrete `variant` values (`dawn | day | dusk | night | rain | snow`) are essential to avoid raster explosion, but continuous visual/audio layers (wind-angled precipitation, harbor reflection chop, fog density, wet-stone sheen, starfield visibility, cloud cover) need bounded scalar parameters.
   - *Proposal:* Add an optional deep-frozen `atmosphere` object to `WorldSnapshotV1` (`cloudCover`, `fogDensity`, `windSpeedKph`, `windDirectionDeg`, `visibilityKm`, `precipitationIntensity`, `wetness`, `snowAccumulation`, `solarElevationDeg`). Existing consumers that ignore unknown snapshot fields (like `city-atlas/lantern/light.mjs` `treatment()`) remain 100% compatible.
2. **Proposal V4.1-ATMO-02 (§4.2 & §8.1 Hybrid Logical-Space Masks):**
   - *Observation:* `city-atlas/restoration.mjs` swaps 1774×887 interim plates for 2048×1024 / 4096×2048 remastered plates at runtime. Raster-only masks risk resolution mismatch and up to `56 MB` across 94 scenes.
   - *Proposal:* Standardize **logical-space declarative geometry masks** (sky horizon polygons, window/aperture paths, water polygons, foliage zones, frost ledges) multiplied against the live decoded painting texture in logical scene coordinates (`2896×1448` / `1774×887`). This keeps mask payload under `~35 KB` across all 11 pilots (0.06% of the 56 MB cap) and automatically inherits mullions, foliage silhouettes, and stone grain from both interim and 4K remastered plates. Reserve `prometheus-media-worlds` WebP raster masks strictly for scenes where pixel-crop review proves geometry+plate-multiply is insufficient.
3. **Proposal V4.1-ATMO-03 (Service Worker Cold-Offline Precache Adapter for ChatGPT):**
   - *Observation:* Because `sw.js` is reserved by ChatGPT's concurrent City Finder PR #53, our modules avoid modifying `sw.js`. Warm-offline works automatically via `sw.js` line 196 runtime caching, and `preview.mjs` degrades safely on cold-offline.
   - *Integration snippet for ChatGPT post-PR #53:* Append these exact 8 entries to `sw.js` `SHELL` when integrating into `main`:
     ```js
     "./kit/world-director.mjs",
     "./kit/city-signals.mjs",
     "./kit/audio-focus.mjs",
     "./city-atlas/atmosphere/catalog.mjs",
     "./city-atlas/atmosphere/grades.mjs",
     "./city-atlas/atmosphere/pilot-masks.mjs",
     "./city-atlas/atmosphere/compositor.mjs",
     "./city-atlas/atmosphere/ambience.mjs"
     ```
