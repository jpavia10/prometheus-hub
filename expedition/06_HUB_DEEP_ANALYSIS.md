# Prometheus Hub — Deep Analysis (Work Package 5)
**Date:** 2026-12-02 | **Scope:** `deck/` (46 files, 8,312 lines), `index.html`, `pillars.json`, `sw.js`, `kit/`

## 1. Is the Hub an Operating Environment or a Link Collection?
**Honest Verdict:** Today, the Hub is **halfway between a curated launcher and an operating environment**.
- **What already feels like an OS**: Shared visual language (`deck.css` 122.5 KB + `kit/prometheus.css` 59.1 KB), ambient atmosphere (`deck/core/atmo.js`, `weather.js`, `season.js`, `townsound.js`), unified navigation views (`orrery.js`, `realm.js`, `menu.js`, `picture.js`), a shared storage bus (`kit/bus.js`), and a single-click full-deck backup (`PB.dumpAll()`).
- **What keeps it feeling like a launcher**:
  1. **Shallow cross-pillar awareness**: Only 5 `localStorage` keys are shared across >1 module; 23 of 30 active destinations share zero runtime data with the Hub.
  2. **No universal record search / `Cmd+K` palette**: `deck/app.js` filters pillars, not records, deadlines, events, or cross-pillar links. (Our WP3 `kit/search-index.js` now provides the zero-dependency indexing core ready to wire into `deck/app.js`.)
  3. **Deadlines conflation**: `data/deadlines.json` (71 items) holds AI homework queue tasks, separate from user deadlines in `PB.deadlines`.
  4. **Silent error swallowing**: `57/105` (`54.3%`) of `try/catch` blocks in `deck/` swallow exceptions silently.
  5. **Siloed flagship apps**: `midas-ledger` and `titan-reliquary-preview` live in separate repos on the exact same GitHub Pages origin (`https://jpavia10.github.io`) without a live bridge.

## 2. Static GitHub Pages Feasibility Boundary
Do **not** add a backend just to sound sophisticated. Here is the exact line:
- **100% Feasible on Static GitHub Pages Today**:
  - Universal `Cmd+K` command & record palette (`kit/search-index.js`).
  - Deterministic Morning Briefing engine (synthesizing Money 45-day promo cliffs, Kairos/Kin school dates, Bastion/Aether mountain weather + Hearth snow-load, and Garage/Atlas deadlines).
  - Zero-backend same-origin summary bridge (`kit/bridge.js`) connecting Titan, Hearth, and opt-in unlocked Midas on `https://jpavia10.github.io`.
  - Bidirectional record linking (`kit/links.js` rolled out beyond `hearth`/`foundry` to all 28 pillars).
  - Verifiable offline backups with checksums (`PB.verifyBackup()` shipped in WP3) and complete SW precaching (`SHELL`: 418 assets, 0 missing).
- **Genuinely Requires External Sync / Backend (Do Not Fake Locally)**:
  - Automatic cross-device real-time state sync without manual Drive/JSON backup export.
  - Automated bank/brokerage transaction ingestion or background push notifications when the browser is closed.
  - Server-side binary storage for `prometheus-argus` IndexedDB photo blobs (best solved locally via Drive folder sync or ZIP export bundle rather than a paid backend).

## 3. Priority Hub Upgrades (Sequenced in Roadmap Phase 3)
1. Wire `kit/search-index.js` into `deck/app.js` with a global `Cmd+K` / `/` modal.
2. Surface `PB.verifyBackup()` dry-run status + `argusBinaryWarning` in `deck/views/system.js` before every restore.
3. Replace `deck/data/titan-bridge.json` static reads with `PBridge.read("titan")` + fallback to static JSON when absent.
4. Separate AI queue tasks (`data/deadlines.json`) from personal deadlines (`PB.deadlines`) cleanly in `deck/views/time.js`.
5. Replace silent `catch (_) {}` blocks in `deck/core/store.js` and `deck/core/deadlines.js` with `PCockpitCore.reportError()` surfaced in `deck/views/system.js`.
