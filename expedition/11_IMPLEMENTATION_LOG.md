# Implementation Log — Work Package 1 (`expedition/gemini-20261202`)

### IMP-01: Fix Silent Backup Data-Loss Bug for Kin (`kit/bus.js`)
- **Original Problem**: `PB.dumpAll()` and `PB.loadAll()` in `kit/bus.js:116,128` used `/^(prometheus\.|prometheus-hub\.|prom\.deck\.|hearth\.)/`, silently excluding `kin.asked`, `kin.lineage.view`, `kin.relate`, and `kin.story`.
- **Solution**: Extended both regexes to `/^(prometheus\.|prometheus-hub\.|prom\.deck\.|hearth\.|kin\.)/`.
- **Verification**: New unit test in `proofs/unit/expedition-integrity.test.mjs` confirms all 4 `kin.*` keys round-trip byte-for-byte while excluding unrelated keys.
- **Limitations**: Does not yet back up `prometheus-argus` IndexedDB binary blobs (scheduled for WP3).

### IMP-02: Service Worker Precache Completeness Auditor & Sync (`tools/audit/sw-precache-audit.mjs`, `sw.js`)
- **Original Problem**: 114 unique local `.js`/`.webmanifest` files referenced by `<script>`/`<link>` in `pillars/*/index.html` (including `kit/ref.js` used by 9 pillars) were absent from `sw.js` `SHELL`.
- **Solution**: Built `tools/audit/sw-precache-audit.mjs` (audit + `--fix` mode) and synced all 114 missing entries into `sw.js` (`SHELL` count: 302 → 416).
- **Verification**: `sw-precache-audit.mjs` exits `0` with `missingFromSw=0, missingOnDisk=0, brokenRefs=0`; locked by unit test.
- **Limitations**: Scans static HTML `<script>`/`<link>` tags; dynamically `fetch()`ed JSON/JS inside pillar scripts will be added in WP3.

### IMP-03: Cross-Pillar Ecosystem Integrity Scanner (`tools/audit/ecosystem-integrity.mjs`)
- **Original Problem**: No automated tool checked registry-vs-folder parity, backup key coverage, SW completeness, JSON validity, Hearth geometry overlaps, and PLinks adoption together.
- **Solution**: Built zero-dependency ESM scanner running all 6 checks and exiting non-zero on critical regressions.
- **Verification**: Exits `0` after WP1 fixes; verified in `expedition-integrity.test.mjs`.

### IMP-04: Repeatable 12-Dimension Quality Framework Scorer (`tools/audit/quality-score.mjs`)
- **Original Problem**: No evidence-based, repeatable scoring across the 30+ destinations.
- **Solution**: Implemented 12-dimension rubric scoring 31 active destinations strictly from repo signals (`expedition/09_QUALITY_SCORES.json`).
- **Verification**: Mean score moved from `7.97/10` (before WP1) to `8.16/10` (after WP1). Blind spots (runtime UX, mobile touch, live latency) documented for WP6 Playwright pass.

### IMP-05: Automated Expedition Regression Suite (`proofs/unit/expedition-integrity.test.mjs`)
- **Original Problem**: No unit tests guarded `kin.*` backup, reverse SW precache completeness, or Hearth `house-config.json` overlaps/photo paths/MEP refs.
- **Solution**: Added 4 deterministic Node tests covering all four invariants.
- **Verification**: `134/134` tests pass (`130` existing + `4` new).

---
## Work Package 2 — Data Intelligence Deep Dive (`2026-12-02`)

### IMP-06: Dynamic `fetch()` Service Worker Precache Auditor v2 & Sync (`tools/audit/sw-precache-audit.mjs`, `sw.js`)
- **Original Problem**: Static HTML auditing missed 2 dynamically `fetch()`ed JSON datasets (`./pillars/bastion/data/readiness.json` and `./pillars/selling/data/fees-nov2026.json`), leaving Bastion and Selling incomplete offline.
- **Solution**: Extended `sw-precache-audit.mjs` to scan all static-string same-origin `fetch()` calls across `deck/`, `kit/`, and `pillars/` JS files and synced both missing JSONs into `sw.js` (`SHELL` 416 → 418).
- **Verification**: Locked by updated `proofs/unit/expedition-integrity.test.mjs`; `11` dynamic fetches scanned, `0` missing.

### IMP-07: Automated Data-Quality Auditor (`tools/audit/data-quality-audit.mjs`)
- **Original Problem**: No automated tool scored dataset freshness, duplicate IDs, overdue dates, `pillar.json` schema parity, or silent-catch error-handling ratios.
- **Solution**: Created zero-dependency ESM auditor evaluating 12 core datasets (mean DQ `94.3/100`), `pillar.json` parity (`4/28` missing `reads`), and silent-catch ratios (`54.3%` in `deck/`, `75.0%` in `kin/`).
- **Verification**: Covered by new regression test in `proofs/unit/expedition-integrity.test.mjs`; full suite `135/135` pass.

---
## Work Packages 3, 4 & 5 — Shared Infrastructure, Zero-Test Closure & Deep Analysis (`2026-12-02`)

### IMP-08: Backup Integrity Checksums & Restore Dry-Run Verifier (`kit/bus.js`)
- Added deterministic FNV-1a `checksum`, `argusBinaryWarning`, and `PB.verifyBackup(obj)` dry-run validator (100% backwards-compatible with v2 backups).

### IMP-09: Universal Cross-Pillar Search & Command Indexer (`kit/search-index.js`)
- Built zero-dependency client-side `PSearch` indexing `pillars.json`, `pillar.json` manifests, `PB.deadlines`, `PB.events`, and `PLinks`.

### IMP-10: Zero-Backend Same-Origin Bridge (`kit/bridge.js`)
- Built `PBridge` (`prometheus.bridge.<source>`) for `titan`, `hearth`, and opt-in unlocked `midas` with strict zero-knowledge guard rejecting sensitive fields (`midasKey`, `password`, `token`, `secret`, `ssn`, etc.) and 14-day staleness detection.

### IMP-11: Shared Cockpit Primitive Core (`kit/cockpit-core.js`)
- Extracted `h`, `prepCanvas`, `readJson`, `safeStore`, and `reportError` + `prometheus.bus.diagnostics` capped ring buffer to replace silent catches.

### IMP-12: CI Gate Integration (`.github/workflows/checks.yml`)
- Wired `node tools/audit/sw-precache-audit.mjs` and `node tools/audit/ecosystem-integrity.mjs` directly into pre-merge CI.

### IMP-13: Zero-Test Pillar Closure (`proofs/unit/zero-test-pillars.test.mjs` & `shared-infra.test.mjs`)
- Added 10 new unit tests covering all 6 previously untested pillars (`selling`, `hermes`, `games`, `polis`, `mythos`, `sylade`) plus all 4 new WP3 shared-infrastructure modules.

### IMP-14: `pillar.json` Manifest Schema Parity
- Added `"reads": []` to `athenaeum`, `forge`, `games`, and `hearth` manifests (28/28 schema parity).
