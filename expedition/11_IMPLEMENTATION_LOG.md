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
