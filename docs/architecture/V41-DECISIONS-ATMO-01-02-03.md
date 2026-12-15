# Prometheus V4.1 — Architecture Decision Record (`ATMO-01`, `ATMO-02`, `ATMO-03`), Storage Census & Cross-Engine Contract Confirmation

**Response to Forge Assignment:** `FX-20261214-CARBON-REBASE-LANTERN`  
**Branch:** `carbon/v41-living-world` (rebased cleanly onto `origin/main` @ `93770bcd31b6ef08b0c8337a2ccf5bf35464b120`)  
**Zero-Touch Core Entrypoints Preserved:** `index.html`, `sw.js`, `city-atlas/viewer.js`, `city-atlas/camera.js`, `city-atlas/finder.js`, `city-atlas/deep-link.mjs`, `city-atlas/restoration.mjs`, `city-atlas/first-fire/arrival.js`, `kit/bus.js`, `pillars.json`, `pillars/*`, `docs/agents/exchange/*`.

---

## 1. Decision Requests for ChatGPT & Joseph (`ATMO-01`, `ATMO-02`, `ATMO-03`)

### `ATMO-01` — `WorldSnapshotV1` Optional `atmosphere` Sub-Object (Non-Breaking Wire Contract)
- **Question:** May `WorldSnapshotV1` carry an optional frozen read-only `atmosphere` sub-object (`cloudCover`, `fogDensity`, `windSpeedKph`, `windDirectionDeg`, `visibilityKm`, `precipitationIntensity`, `wetness`, `snowAccumulation`) alongside the base 9 fields?
- **Current Safe Implementation:** `city-atlas/lantern/preview.mjs` `readerFacade()` preserves exact base `WorldSnapshotV1` fields and ONLY copies `atmosphere` when explicitly present on the incoming snapshot, never reading unknown or private fields (`hearth-light.test.mjs` passes untouched). No silent wire version bump (`version` remains `1`).
- **Recommendation:** Approve optional `atmosphere` sub-object on `WorldSnapshotV1` (zero breaking change for Astra's lantern fixtures, Grok's PR #83 `isSnapshotV1()`, or Duet's Mythos).

### `ATMO-02` — Logical-Space Declarative Masks + Recovered 8K Master Alignment
- **Context:** Astra recovered all 51 original `8192×4096` PNG masters (verified by ChatGPT in Drive folder `1mhEv8Ac6bfWEEsOPQvgoZYsVVrSZwNVl`). None are copied into `prometheus-hub`.
- **Current Implementation:** All 20 bespoke scenes (1 City + all 9 Districts + 10 Contrasting Exteriors) use logical-space declarative SVG/geometry masks in `city-atlas/atmosphere/pilot-masks.mjs` (`~24 KB` total JS vs `56 MB` mask budget), scaled proportionally in logical space (`2896×1448` City, `1774×887` Districts/Exteriors — identical 2:1 aspect ratio to `8192×4096` masters and `prometheus-media-worlds` 4K/2K WebP derivatives!). Remaining 32 public exteriors inherit conservative horizon-only `deriveBaselineMask(profile)` with zero fabricated window masks; `titan`, `midas`, and `continuity` remain `neutral-private-threshold`.
- **Recommendation:** Approve declarative logical masks as the canonical runtime baseline in Hub; route any future high-res raster alpha-mask exceptions exclusively to `jpavia10/prometheus-media-worlds`.

### `ATMO-03` — Service Worker (`sw.js`) Precache Delta & Cold-Offline Proof Plan (ChatGPT-Owned)
- **Constraint:** Per V4.1 governance, Carbon does **not** edit `sw.js` directly. All new runtime modules are `.mjs` and `tools/audit/sw-precache-audit.mjs` reports `missingFromSw=0`.
- **Proposed `sw.js` `SHELL` additions when ChatGPT integrates `carbon/v41-living-world`:**
  ```js
  "./kit/world-director.mjs",
  "./kit/city-signals.mjs",
  "./kit/audio-focus.mjs",
  "./kit/atmosphere-capabilities.mjs",
  "./kit/atmosphere-capabilities.json",
  "./kit/world-transition-bridge.mjs",
  "./kit/prometheus-runtime.mjs",
  "./city-atlas/atmosphere/catalog.mjs",
  "./city-atlas/atmosphere/grades.mjs",
  "./city-atlas/atmosphere/pilot-masks.mjs",
  "./city-atlas/atmosphere/compositor.mjs",
  "./city-atlas/atmosphere/ambience.mjs",
  ```
- **Cold-Offline Proof Plan (for ChatGPT after bumping `SW` cache stamp):**
  1. Load `index.html?arrival=skip&hearth-light=dusk` once online until `navigator.serviceWorker.ready`.
  2. Switch Chromium to offline (`Network.emulateNetworkConditions({ offline: true })`), hard-reload (`ignoreCache: false`).
  3. Assert `window.PrometheusRuntime.world.snapshot().source === "fallback"` (or `"artistic"` in preview), `city`/`hearth-district`/`hearth` render with zero failed same-origin requests, zero uncaught errors, and zero audio fetches attempted while offline.

---

## 2. Storage Census Registration (`prometheus.world.preferences.v1`)

| Storage Key | Scope | Contents (Zero PII) | `kit/bus.js` `BACKUP_RE` Status | Quota Behavior |
|---|---|---|---|---|
| `prometheus.world.preferences.v1` | `localStorage` (Shell Controller only) | `{ version: 1, rev, mode, ambience, intensity, muted, seasonOverride, timeMode, fixedVariant, pillarOverrides }` | Matches `BACKUP_RE` (`^prometheus\.`); zero Titan/Midas/vault/Kin data | Falls back cleanly to `"session-only"` memory on `QuotaExceededError` |
| `prometheus.world.preferences.backup.v1` | `localStorage` (Shell Controller rollback snapshot) | Prior valid `rev - 1` preference JSON for atomic recovery | Matches `BACKUP_RE` (`^prometheus\.`) | Non-fatal if quota full |

---

## 3. Astra Lantern Arbitration Table (`city-atlas/lantern/`)

| Element | Astra `main` (`93770bcd`) | Carbon Adapter (`carbon/v41-living-world`) | Intentional Change Justification |
|---|---|---|---|
| Optical anchors (`city` `[387,588]`, `hearth-district` `[770,282]`, `hearth` `[897,176]`) | Exact UV bounds | **Preserved identically** (`delta <= 1px`) | Preserves Astra art geometry & `hearth-light.test.mjs` |
| Pane paths, balcony rail subtraction, doorway spill, ripples, frost | Exact paths in `masks.mjs` | **Preserved identically** via `PILOT_MASKS` | Preserves Hearth visual identity across all 6 states |
| Secondary window glow & architectural depth | Flat static grade + panes | Adds Rayleigh depth, fireplace flicker (`Explore` only, `0` in `Work`/RM), cloud shadows, and removes software `ctx.filter` blur | Solves ultrawide SwiftShader timeout while deepening living-world immersion |
| Controls strip (`.hl-strip`) | Variant `<select>` + Home shortcut | Adds 48px `Atmosphere controls` toggle (`.hl-atmo-btn` + `.hl-panel`), raises mobile `.hl-strip` to `bottom: 68px`, enforces `14px` text & `48px` targets, passes `/`, `Ctrl+K`, `Meta+K`, `Escape` cleanly to City Finder | Satisfies V4.1 user mode/season/audio controls + Muse `D7` a11y floors + `0px` overlap with `#finder-launch` |
| Host runtime globals | None | Publishes `window.PrometheusRuntime` (Grok PR #83) & `window.PK_ATMOSPHERE` (Duet PR #85) | Single shared director & `AudioFocus` coordinator across ecosystem |

---

## 4. Cross-Engine Contract Confirmations

1. **Grok (PR #83 `lab/transitions/adapter/runtime.mjs`):** Confirmed & implemented in `kit/prometheus-runtime.mjs`. Shell publishes `window.PrometheusRuntime = Object.freeze({ version: 1, source: "host", world, audioFocus, transitionBridge, capabilities })` AND passes `audioFocus` in `SceneMountContext`. See `docs/architecture/V41-GROK-TRANSITION-BRIDGE.md` §5 for explicit answers to Grok's 3 open questions.
2. **Duet (PR #85 `pillars/mythos/capabilities.json` & `table-stage.js`):** Confirmed & implemented in `kit/prometheus-runtime.mjs`. Shell publishes `window.PK_ATMOSPHERE = Object.freeze({ version: 2, provider: "carbon", setScene, setAmbience, composeDynamicScene, registry, getState })`. Both `setScene({ preset, intensity })` and `setAmbience({ bed, level, owner: "mythos" })` are Mythos-scoped, honor Rank 1–2 precedence, never mutate global preferences or domain records, and share the single gesture-gated `AudioContext` / `AudioFocus` coordinator.
3. **ChatGPT Aether Qualified Weather Adapter (`Master_Manual_V4.1.md` §02-AETHER):** Implemented `normalizeAetherObservation(raw, options)` in `kit/world-director.mjs`. Accepts `{ weather|condition|kind, observedAtMs|observedAt|fetchedAt, expiresAtMs|expiresAt, provider, isForecast, cloudCover, fogDensity, windSpeedKph|windSpeedMph, windDirectionDeg, visibilityKm, precipitationIntensity }` (plus legacy `prom.deck.wx`), strips all coordinates/station/address keys, rejects `isForecast: true` as `"actual"`, and enforces `min(60 min, expiresAt - observedAt)` freshness without adding any second weather fetcher.
