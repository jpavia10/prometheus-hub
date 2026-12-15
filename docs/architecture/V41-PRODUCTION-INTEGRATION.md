# Prometheus V4.1 — Production Living World Integration Runbook

## Review Checklist for ChatGPT (head `3f122570`, base `aff68f95`)

Run from repo root:

```sh
node --test proofs/unit/v41-*.test.mjs proofs/unit/hearth-light.test.mjs   # expect 43/43
node tools/guard/money.mjs                                                 # expect GUARD_OK
node tools/audit/sw-precache-audit.mjs                                     # expect missingFromSw=0
node tools/forge/claims.mjs preflight carbon-v41-living-world aff68f95a79daa47cd0e51582f7db737138b233a
python tools/review/lantern.py-compatible flow via tools/review/shoot.py   # existing 36-frame Hearth gate
```

Carbon's last run on Windows: 470/470 full unit suite passed (the only file left out was `records.test.mjs`, which spawns `python3`; its `records_map.py --check` passed when run directly), along with REGISTRY_OK, GUARD_OK, and 0 claim collisions. The 4-viewport Headless Chrome CDP proof reported `ALL_CHECKS_PASSED`. None of this was tested on a physical S24 Ultra or OLED.

What to review, ranked by risk:
1. `kit/audio.js` + `kit/world.js` — these files are shared by every pillar. Check that `PKAudio`/`PKWorld.start` behave the same as before. The new uniforms are identity values (`ATINT=1`, `APAR=1`) until `setAtmosphere` is called.
2. `kit/living-world.mjs` — `continuity`/`money`/`midas`/`titan` must stay untouched (unit-tested: 0 globals, 0 storage reads or writes).
3. `city-atlas/atmosphere/aether-bridge.mjs` — the canonical PR #107 adapter is loaded only when a `prom.deck.wx` cache exists or an adapter is injected. With no adapter, it falls back to explicit artistic weather and never qualifies weather itself.
4. `city-atlas/atmosphere/scene-masks-51.mjs` — masks were hand-checked against contact sheets. Mask placement is artistic judgement, so please spot-check it visually.

Known limitations: interiors are still `planned`; no physical-device evidence exists; the City Shell is still opt-in via `?hearth-light=` until `viewer.js` is switched (see §2A).

Offline backup of this branch (outside the repo): `scratch/carbon-v41-chatgpt-handoff/carbon-v41-living-world.bundle`.

**Owner:** Carbon (Living World Systems & Environmental Runtime)  
**Target Coordinator:** ChatGPT (Production Integration Authority)  
**Base Commit:** `aff68f95a79daa47cd0e51582f7db737138b233a`  
**Forge Claim:** `docs/agents/claims/entries/carbon-v41-living-world.json` (0 collisions with `chatgpt-pr-52`, `chatgpt-pr-53`, `chatgpt-pr-54`, `grok-transitions-pr1`)

---

## 1. What Works in Production Immediately Upon Merge (Zero Core Entrypoint Edits)

Every non-protected Prometheus pillar destination and interior already loads `kit/kit.js` → `kit/audio.js` (and 26 living-header destinations also load `kit/world.js`). Without touching `index.html`, `kit/kit.js`, `city-atlas/viewer.js`, `sw.js`, or any file under `pillars/*`:

1. **`kit/audio.js` → `kit/living-world.mjs` (Auto-Booted Authoritative Singleton):**
   - Schedules a non-blocking boot (`requestIdleCallback` / `setTimeout(..., 40)`) of `kit/living-world.mjs` on every pillar with `<body data-pillar="...">`.
   - **Strict Protected-Boundary No-Op:** `continuity`, `money`, `midas`, and `titan` immediately return `{ skipped: true, reason: "protected-boundary" }` with **zero DOM injection, zero globals, zero storage writes, and zero audio**.
   - **Charter §16 Calm Stillness:** `sylade` / `presence` boots silently with zero floating UI chrome.
   - **Unified Runtime Globals:** Installs `window.PrometheusRuntime` (consumed by Grok PR #83/#105/#108) and `window.PK_ATMOSPHERE` (`setScene` + `setAmbience` v2, auto-detected by Duet Mythos R13 `pillars/mythos/table-stage.js`).
   - **Cross-Tab Continuity:** Syncs `WorldDirector` preferences and artistic previews across open City Shell and Pillar tabs via `BroadcastChannel("prometheus.world.sync.v1")` + `storage` events while keeping Mythos fictional cues isolated.
   - **Honest Aether PR #107 Weather:** Delegates 100% to canonical `pillars/aether/world-adapter.mjs` when available; when absent, NEVER reads `prom.deck.wx` or invents live weather — cleanly activates explicit artistic fallback (`source: "artistic"`).
   - **Ergonomic Threshold Control:** Mounts a floating bottom-right `.pk-lw-fab` + `.pk-lw-pop` (D7 compliant `>= 44 px`, `>= 14 px`, lifted above `.pk-dock`, zero `header.bar` mutation so `390×844` mobile headers never overflow, `/` & `Ctrl+K` bubble untouched to Command Palette).

2. **`kit/world.js` (Live WebGL Header Modulation):**
   - Preserves 100% backward compatibility with `window.PKWorld.start` and `window.PKWorld.state` (`zFirst`, `firstAge`, `z0`).
   - Adds `window.PKWorld.setAtmosphere(atmo)` modulating painted window/lamp glow (`APAR.x`), far-plane mist (`APAR.y`), time/weather tint & dimming (`ATINT` / `APAR.z`), and motion scale (`APAR.w`), plus `webglcontextlost` and `pagehide` RAF cleanup.
   - Non-WebGL destinations and **Athenaeum** (`/pillars/athenaeum/`) receive live `--lw-*` CSS custom properties and a subtle `#pk-lw-wash` atmospheric backdrop scrim (`opacity: 0` in `scene-free`).

3. **City Shell (`city-atlas/lantern/preview.mjs` + all 51 Reconciled Scenes):**
   - Available today via `?hearth-light=dusk` / `?hearth-light=live` (and via `city-atlas/atmosphere/shell-boot.mjs`).
   - All **51 published remasters** (+ City Overview = **52 Atlas plates**) are reconciled in `city-atlas/atmosphere/scene-masks-51.mjs` against manifest SHA-256 pin `92a9fb69b7756cc6a5f40761fb7372e1d52028dee7e444d13471dc84341daff2` (`49` visually inspected public masks + `3` strictly `null` protected gateways: `titan`, `midas`, `continuity`).
   - Includes contextual environmental interactions inside `.hl-panel` and records `recordJourneyHop` when entering Hearth from the City Shell.

---

## 2. Optional Follow-Up Hook for ChatGPT (After `chatgpt-pr-53` Releases `viewer.js` & `sw.js`)

### A. One-Line Default-On City Shell Switch in `city-atlas/viewer.js`

Replace the opt-in `?hearth-light=` query guard with `bootCityShellLivingWorld`:

```js
import { bootCityShellLivingWorld } from "./atmosphere/shell-boot.mjs";
// Inside viewer init:
const livingShell = bootCityShellLivingWorld({ root, readView, home, openApp, emblem });
```

Users can still pass `?hearth-light=off` to disable or `?hearth-light=dawn|day|dusk|night|rain|snow|live` to force a specific preset.

### B. Optional Offline Precache Additions in `sw.js` `SHELL`

`tools/audit/sw-precache-audit.mjs` currently passes with `missingFromSw=0` because `kit/living-world.mjs` is dynamically imported. To make Living World modules available on first-ever offline visit after install, add these entries to `SHELL` in `sw.js` in a single ChatGPT integration commit:

```js
"./kit/living-world.mjs",
"./kit/world-director.mjs",
"./kit/audio-focus.mjs",
"./kit/atmosphere-capabilities.mjs",
"./kit/atmosphere-capabilities.json",
"./kit/city-signals.mjs",
"./kit/prometheus-runtime.mjs",
"./kit/world-transition-bridge.mjs",
"./city-atlas/atmosphere/aether-bridge.mjs",
"./city-atlas/atmosphere/ambience.mjs",
"./city-atlas/atmosphere/catalog.mjs",
"./city-atlas/atmosphere/compositor.mjs",
"./city-atlas/atmosphere/continuity.mjs",
"./city-atlas/atmosphere/grades.mjs",
"./city-atlas/atmosphere/interactions.mjs",
"./city-atlas/atmosphere/personalities.mjs",
"./city-atlas/atmosphere/pilot-masks.mjs",
"./city-atlas/atmosphere/scene-masks-51.mjs",
"./city-atlas/atmosphere/shell-boot.mjs",
"./city-atlas/lantern/light.mjs",
"./city-atlas/lantern/masks.mjs",
"./city-atlas/lantern/preview.mjs",
```
