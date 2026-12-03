# Prometheus Ecosystem Architecture Audit (Work Package 2)
**Date:** 2026-12-02 | **Branch:** `expedition/gemini-20261202` | **Base Commit:** `55aa960`

## 1. Structural Topology (Measured)
Prometheus operates as a **static GitHub Pages personal operating environment** hosted on a single browser origin (`https://jpavia10.github.io`) split across one monorepo (`prometheus-hub`, 28 local pillars + `deck/` Hub + `kit/` shared runtime) and four standalone repositories (`midas-ledger`, `titan-reliquary-preview`/`titan-reliquary`, `hephaestus-hearth`, and paused `fleet-command`).

| Layer | Location | Files | Code Lines | Role |
|---|---|---:|---:|---|
| Central Hub | `deck/` + `index.html` | 46 | 8,312 | Navigation orrery, realms, deadlines, weather, system controls |
| Shared Kit | `kit/` (excl. vendored Three.js) | 18 | ~4,600 | Core UI (`kit.js`), Bus (`bus.js`), Links (`links.js`), 4 cockpits, CSS |
| Local Pillars | `pillars/*` (28 dirs) | 1,284 | ~142,000 | 25 cockpit-hosted + 3 custom (`athenaeum`, `kin`, `sylade`) |
| Midas Ledger | `jpavia10/midas-ledger` | 74 | 4,565 JS | Client-side AES-GCM encrypted financial ledger (`61` crypto refs) |
| Titan Reliquary | `jpavia10/titan-reliquary` | 68 | 2,072 JS | Portable coin/bullion vault viewer (`tr_theme_v1`) |
| Hephaestus Hearth (legacy) | `jpavia10/hephaestus-hearth` | 34 | 4,765 JS | Legacy standalone repo (live stale `Nov 14, 2026`); superseded by `pillars/hearth/` |
| Fleet Command (paused) | `jpavia10/fleet-command` | 39 | 5,261 JS | Paused tactical bridge (`paused: true` in `pillars.json`) |

## 2. Shared Infrastructure Concentration & Single Points of Failure
- **Extreme Hub-and-Spoke Concentration**: `kit/kit.js` (59.3 KB, 856 lines), `kit/bus.js` (8.7 KB), and `kit/prometheus.css` (59.1 KB) are loaded by **28/28 local pillars**. A syntax error or breaking API change in any of these three files breaks the entire local ecosystem simultaneously.
- **Zero Circular Dependencies Measured**: Dependency flow is strictly acyclic (`pillars/*` → `kit/*-cockpit.js` → `kit/kit.js` + `kit/bus.js`).
- **Four-Way Cockpit Duplication (`120.9 KB / 2,468 lines`)**:
  - `kit/homestead-cockpit.js` (35.3 KB, 716 lines, 5 pillars)
  - `kit/sovereign-cockpit.js` (32.0 KB, 618 lines, 11 pillars)
  - `kit/studio-cockpit.js` (32.8 KB, 705 lines, 6 pillars)
  - `kit/journey-craft-cockpit.js` (20.9 KB, 429 lines, 3 pillars)
  - **Measured Duplication**: Core DOM/Canvas/JSON helpers are reimplemented across cockpits: `h()` (4/4), `prepCanvas()` (4/4), `draw()` (4/4), `readJson()` (3/4), and `sfx()` (2/4). Extracting `kit/cockpit-core.js` removes 4-way drift on DPI scaling, safe JSON parsing, and ARIA focus management.

## 3. Cross-Pillar Isolation vs. Built-But-Unused Plumbing
- **`kit/links.js` (`PLinks`)**: 10.6 KB bidirectional link engine, active in only **2/28 pillars (7.1%)**: `hearth` and `foundry`.
- **Shared `localStorage` Keys**: Only **5 keys** are touched by more than one module across the entire monorepo (`prom.deck.cloak`, `prometheus.argus.idbMeta`, `prometheus.athenaeum.ideas`, `prometheus.kairos.events`, `prometheus.shared.wx`). **23 of 30 active destinations** are completely data-isolated.
- **`pillar.json` Manifest Drift**: 4 pillars (`athenaeum`, `forge`, `games`, `hearth`) omit the core `reads` array present in 24/28 manifests; 4 pillars (`aether`, `continuity`, `mythos`, `polis`) carry non-standard `group`/`hue` keys.

## 4. Same-Origin Multi-Repo Security & Bridge Architecture (`https://jpavia10.github.io`)
- **Zero Collisions Today**: `midas-ledger` (`midasKey`) and `titan-reliquary` (`tr_theme_v1`) have **0 overlapping `localStorage` keys** with `prometheus-hub`.
- **Critical Security Constraint Discovered**: `midas-ledger` contains **61 WebCrypto/AES-GCM/PBKDF2 references** and encrypts financial data client-side. Therefore:
  1. Hub MUST NEVER read Midas vault storage or touch `midasKey`.
  2. Any future Hub ↔ Midas bridge MUST be **opt-in, write-by-Midas-only while unlocked**, publishing only a minimal aggregate summary (`prometheus.bridge.midasSummary`) with explicit user consent — never raw transactions or credentials.
  3. By contrast, `titan-reliquary` is unencrypted and already has a static bridge schema (`deck/data/titan-bridge.json`, build `tr282`, 356 specimens, `$2,715.99` silver melt + `$482.53` gold melt + `$2,031.00` album slots); upgrading it to a live same-origin `prometheus.bridge.titanSummary` key is low-risk and zero-backend.
