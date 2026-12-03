# Prometheus Grand Implementation Roadmap (Phases 0–8)
**Date:** 2026-12-02 | **Status:** Phases 0–1 & core Phase 2/8 gates implemented on `expedition/gemini-20261202`

## Phase 0 — Reconnaissance & Evidence Collection (`COMPLETED — WP1/WP2`)
- **Deliverables**: `01_ECOSYSTEM_INVENTORY.json`, `02_ARCHITECTURE_AUDIT.md`, `03_DEPENDENCY_GRAPH.json`, `04_DATA_QUALITY_REPORT.md`, `05_INTEGRATION_OPPORTUNITIES.json`, `09_QUALITY_SCORES.json`.

## Phase 1 — Data Integrity & Architecture Stabilization (`COMPLETED ON BRANCH — WP1/WP2/WP4`)
- **WP-1.1 (Done)**: Fix `kin.*` backup exclusion in `kit/bus.js` (`IMP-01`).
- **WP-1.2 (Done)**: Fix 114 static + 2 dynamic `sw.js` `SHELL` omissions via `tools/audit/sw-precache-audit.mjs` (`IMP-02`, `IMP-06`).
- **WP-1.3 (Done)**: Harmonize `pillar.json` `reads` schema across all 28 local pillars (`IMP-14`).
- **WP-1.4 (Decision Needed)**: Archive/redirect legacy `jpavia10/hephaestus-hearth` and resolve `presence` ↔ `sylade` ID/folder mismatch in `pillars.json`.
  - *Acceptance*: `ecosystem-integrity.mjs` reports `0` registry mismatches. *Rollback*: Revert `pillars.json` entry. *Effort*: 1h.

## Phase 2 — Shared Infrastructure & Reusable Components (`FOUNDATION SHIPPED — WP3`)
- **WP-2.1 (Done)**: `kit/bus.js` deterministic FNV-1a checksum + `PB.verifyBackup()` dry-run validator (`IMP-08`).
- **WP-2.2 (Done)**: `kit/search-index.js` universal client-side search engine (`IMP-09`).
- **WP-2.3 (Done)**: `kit/bridge.js` zero-backend same-origin bridge with zero-knowledge guard (`IMP-10`).
- **WP-2.4 (Done)**: `kit/cockpit-core.js` shared DOM/Canvas/JSON/diagnostics core (`IMP-11`).
- **WP-2.5 (Next)**: Refactor the 4 cockpits (`kit/*-cockpit.js`) to delegate `h`, `prepCanvas`, `readJson` to `kit/cockpit-core.js` and replace silent `catch (_) {}` blocks.
  - *Affected*: `kit/homestead-cockpit.js`, `sovereign-cockpit.js`, `studio-cockpit.js`, `journey-craft-cockpit.js`. *Effort*: 4h. *Rollback*: Single-commit revert.

## Phase 3 — Hub Operating Environment Evolution (`READY`)
- **WP-3.1**: Wire `kit/search-index.js` into `deck/app.js` as a `Cmd+K` / `/` universal command palette. *Effort*: 3h.
- **WP-3.2**: Wire `PB.verifyBackup()` + `PCockpitCore.getDiagnostics()` into `deck/views/system.js` with pre-restore dry-run summary & Argus binary warning. *Effort*: 2h.
- **WP-3.3**: Build deterministic Morning Briefing ranker in `deck/core/intel.js` (Money promo cliffs + Kairos/Kin dates + Bastion/Aether weather + Hearth snow-load). *Effort*: 4h.

## Phase 4 — Hearth Digital Twin & Property Intelligence (`READY`)
- **WP-4.1**: Add per-measurement `provenance` & `confidence` fields to `pillars/hearth/data/house-config.json` and eliminate `legacyRoomIdMap` drift in `pillars/hearth/app.js`. *Effort*: 4h.
- **WP-4.2**: Add Three.js clipping-plane floor cutaways & `BufferGeometryUtils` mesh merging in `pillars/hearth/js/viewer3d.js`. *Effort*: 5h.
- **WP-4.3**: Wire Hearth `permits.js` & `systems[]` to `records` via `PLinks`, to `kairos` via `PB.deadlines`, and publish non-conflated property financial summary via `PBridge.publish("hearth", ...)`. *Effort*: 3h.

## Phase 5 — Cross-Pillar Integration Rollout (`READY`)
- **WP-5.1**: Roll out `PLinks` (`kit/links.js`) from 2/28 → top 12 high-value pillars (`records`, `aegis`, `garage`, `kairos`, `money`, `continuity`, `argus`, `bastion`, `kin`, `athenaeum`, `odyssey`, `polis`). *Effort*: 6h.
- **WP-5.2**: Upgrade `titan-reliquary` to publish `PBridge.publish("titan", ...)` on load; add optional unlocked summary toggle to `midas-ledger` (strictly zero-knowledge). *Effort*: 4h.
- **WP-5.3**: Promote Hearth's `prometheus.argus.idbMeta` bridge into shared `kit/media-picker.js` for Garage, Kin, Records, and Continuity. *Effort*: 4h.

## Phase 6 — Automation & Local Intelligence (`PLANNED`)
- **WP-6.1**: Extend `PB.dumpAll()` with optional client-side ZIP bundle exporting `prometheus-argus` IndexedDB photo blobs. *Effort*: 5h.
- **WP-6.2**: Add `navigator.locks` + `BroadcastChannel` multi-tab write coordination in `kit/bus.js`. *Effort*: 3h.
- **WP-6.3**: Build Continuity Emergency Binder auto-completeness scorer reading `records`, `aegis`, and `PBridge.read("midas")`. *Effort*: 3h.

## Phase 7 — Advanced Visualization & Contextual Workspaces (`PLANNED`)
- **WP-7.1**: Interactive SVG/Canvas ecosystem dependency & `PLinks` graph view inside `deck/views/system.js`. *Effort*: 4h.
- **WP-7.2**: Context-adaptive Hub workspaces (*Storm Mode*, *Tax Season*, *Renovation Mode*). *Effort*: 4h.

## Phase 8 — Ecosystem-Wide Quality Assurance (`GATES SHIPPED — WP1/WP3/WP4`)
- **WP-8.1 (Done)**: Close all 6 zero-test pillars (`proofs/unit/zero-test-pillars.test.mjs`), add shared-infra tests (`shared-infra.test.mjs`), and wire `sw-precache-audit.mjs` + `ecosystem-integrity.mjs` into `.github/workflows/checks.yml`.
- **WP-8.2 (WP6 Final Pass)**: Run Playwright headless Chromium verification across local server (`proofs/run.py` + mobile `390×844` overflow/console-error audit) and consolidate final handoff packet for Claude.
