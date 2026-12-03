# PROMETHEUS GRAND EXPEDITION — Executive Findings (Work Package 1)
**Date:** 2026-12-02 | **Repo HEAD:** `55aa960` | **Branch:** `expedition/gemini-20261202`

## 1. Verified Repository & Deployment State
- **Monorepo (`jpavia10/prometheus-hub`)**: 32 registry entries (`pillars.json` schema v4) = 1 Hub desk (`deck/`) + **28 local pillars** (`pillars/*`) + **2 active standalone external repos** (`midas-ledger`, `titan-reliquary-preview`) + **1 paused repo** (`fleet-command`).
- **Live GitHub Pages**: All 11 sampled endpoints (Hub, 6 local pillars, `midas-ledger`, `titan-reliquary-preview`, `hephaestus-hearth`, `fleet-command`) returned **HTTP 200**.
- **Baseline Test Suite**: `node tools/registry/validate.mjs` = `REGISTRY_OK (28/28)`; `node tools/guard/money.mjs` = `GUARD_OK`; `proofs/unit/*.test.mjs` = **130/130 pass** under Node ESM (`--experimental-default-type=module` on Node 18; native in CI Node 22).

## 2. Ten Most Consequential Ecosystem-Wide Problems (Evidence-Backed)
1. **Silent Backup Data Loss (`kit/bus.js:116,128`) — FIXED ON BRANCH**: `PB.dumpAll()` / `PB.loadAll()` matched only `/^(prometheus\.|prometheus-hub\.|prom\.deck\.|hearth\.)/`, silently dropping all 4 Kin user-data keys (`kin.asked`, `kin.lineage.view`, `kin.relate`, `kin.story`) from full-deck backup/restore.
2. **Severe Service Worker Precache Drift (`sw.js`) — FIXED ON BRANCH**: Manually maintained `SHELL` was missing **114 unique local `.js`/`.webmanifest` files** (122 `<script>`/`<link>` references across 22/28 pillars, including `kit/ref.js` used by 9 pillars). Existing `proofs/unit/links.test.mjs` checked only forward existence, never reverse completeness.
3. **Cross-Pillar Linking Engine 92.9% Unutilized (`kit/links.js`)**: `PLinks` is a 10.6KB bidirectional link engine, yet only **2/28 local pillars** (`hearth`, `foundry`) call it. 23 of 30 active destinations remain completely data-isolated.
4. **Hearth Dual-Repo Split & Stale Live Deployment**: `pillars.json` lists `hearth.repo = "jpavia10/hephaestus-hearth"` (still live on GitHub Pages, last modified `Nov 14, 2026`), while active Hearth (`house-config.json` v15.1, last modified `Dec 2, 2026`) lives in `prometheus-hub/pillars/hearth/`.
5. **Registry ID vs Directory Name Mismatch (`presence` <-> `sylade`)**: `pillars.json` registers `id: "presence"` with `home: "pillars/sylade"`, while `sw.js` `PILLAR_IDS` uses `"sylade"`. Any automated join on `pillar_id` silently breaks.
6. **Same-Origin Multi-Repo Blind Spot (`https://jpavia10.github.io`)**: Hub, Midas Ledger, and Titan Reliquary are all served from the **exact same browser origin**, meaning they share `localStorage`, `IndexedDB`, and `BroadcastChannel` — yet have zero live bridge (only static `deck/data/titan-bridge.json`) and no cross-repo key-collision guard.
7. **Unreconstructable Binary Backups (`prometheus-argus` IndexedDB)**: `PB.dumpAll()` snapshots only `prometheus.argus.idbMeta` (metadata), not actual photo blobs in `prometheus-argus`. Restoring a backup on a new device leaves Argus photo records orphaned without binaries.
8. **Zero Unit Test Coverage on 5 Active Pillars**: `selling`, `hermes`, `games`, `polis`, `mythos`, and `presence` (`sylade`) have **0 matched unit tests** in `proofs/unit/`.
9. **Deadlines Dataset Conflation (`data/deadlines.json`)**: Contains 71 tasks — 100% AI homework queue items (`gemini: 59, muse: 11, chatgpt: 1`, 2 overdue), separate from runtime `PB.deadlines` user deadlines.
10. **Missing Root `package.json` / Node Engine Pin**: Local `node --test` fails 13/89 tests on Node 18/20 with `Unexpected token 'export'` unless `--experimental-default-type=module` is passed (CI masks this by pinning Node 22).

## 3. Ten Highest-Value Opportunities (Including Frontier Surprises)
1. **Zero-Backend Same-Origin Mesh (`https://jpavia10.github.io`)**: Because Hub, Midas, and Titan share one origin on GitHub Pages, a lightweight read-only `prometheus.bridge.*` contract unlocks live net-worth (Titan + Hearth + Midas) and cross-repo notifications with **zero server infrastructure**.
2. **Universal Client-Side Command Palette (`Cmd+K`)**: Index `pillars.json`, `PB.deadlines`, `PB.events`, `PLinks`, and pillar manifests in-memory for instant jump-to-record across all 30 pillars.
3. **Hearth <-> Records <-> Aegis <-> Kairos Homestead Loop**: Connect Hearth's canonical `house-config.json` (19 rooms, 29 MEP, 6 systems) to Records permits/warranties, Aegis insurance/wildfire risks, and Kairos maintenance schedules via `PLinks` + `PB.deadlines`.
4. **Shared Argus Photo Evidence Picker (`kit/media-picker.js`)**: Generalize Hearth's `prometheus.argus.idbMeta` bridge so Garage, Kin, Records, and Continuity attach verified photos without duplicating blobs.
5. **Automated CI Precache & Integrity Gate**: Wire `tools/audit/sw-precache-audit.mjs` and `tools/audit/ecosystem-integrity.mjs` into `.github/workflows/checks.yml` so offline drift and unbacked storage keys can never regress again.
6. **Deterministic Local Intelligence (Zero-LLM Daily Briefing Engine)**: Synthesize Money 45-day promo cliffs, Kairos/Kin school dates, Bastion/Aether mountain weather + Hearth snow load, and Garage/Atlas deadlines into a ranked morning action queue.
7. **Verifiable Disaster-Recovery Backup Bundle**: Upgrade `PB.dumpAll()` with SHA-256 checksums, restore dry-run validation, and optional Argus IDB binary export.
8. **Hearth Parametric Digital Twin Provenance Layer**: Tag every room/opening/MEP dimension in `house-config.json` with `provenance` (`measured_tape`, `appraisal_sketch`, `photo_inferred`, `estimated`) and `confidence` so 3D geometry never disguises estimates as ground truth.
9. **Continuity Estate-Readiness Live Score**: Auto-audit Records, Aegis, and Midas coverage against `pillars/continuity/binder-seed.js` to flag missing beneficiary/title/policy items.
10. **Cockpit Consolidation Audit (`kit/*-cockpit.js`)**: 4 cockpit files total 120KB (2,468 lines) across 25 pillars — extracting shared table/filter/drawer primitives will cut maintenance overhead and unify keyboard/ARIA accessibility.

## 4. Work Package 1 Concrete Implementations (All Tested on `expedition/gemini-20261202`)
| # | Implementation | Affected Files | Measured Impact |
|---|---|---|---|
| 1 | Fix silent Kin backup data-loss bug | `kit/bus.js` | Unbacked user keys: **4 → 0** (`kin.*` round-trips in `PB.dumpAll`/`loadAll`) |
| 2 | Service Worker precache auditor + auto-sync | `tools/audit/sw-precache-audit.mjs`, `sw.js` | Missing offline assets: **114 → 0** (`SHELL` 302 → 416 entries) |
| 3 | Ecosystem integrity & data-quality scanner | `tools/audit/ecosystem-integrity.mjs` | 6 automated invariants verified in <1s |
| 4 | Repeatable 12-dimension quality scorer | `tools/audit/quality-score.mjs`, `expedition/09_QUALITY_SCORES.json` | 31 destinations scored; mean rose **7.97 → 8.16 / 10** |
| 5 | Regression test suite (incl. Hearth canonical check) | `proofs/unit/expedition-integrity.test.mjs` | Full suite: **134/134 tests pass** (0 failures) |
