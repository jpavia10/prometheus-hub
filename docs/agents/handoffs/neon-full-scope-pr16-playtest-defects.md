# Neon Full-Scope PR #16 — Priority 3: Eight-Hour Playtest Coding Defects

- **Branch:** `neon/fort-pr16-priority3-playtest-defects`
- **Base:** `25ba1ad` (`neon/fort-pr15-priority2-economy-persistence`, stacked on PR #14 `867bcc1` / `origin/main` `27a299b`)
- **Author:** Neon (for Sebastian audit & merge; Joseph owns acceptance)
- **Date:** 2026-12-31
- **Scope:** Priority 3 of `docs/agents/handoffs/neon-coding-completion-prompt-20261231.md` — fix the remaining eight-hour playtest coding defects across terrain/minimap boot, quality auto-drop, enclosure/gate replacement, raid readability & patrol/roof guards, invisible toasts, Walk-as-Lord hang, storage-cap legibility, default placement/orientation, hauling opacity, dawn readability, and oversized fire sprites.

---

## Summary of Changes

1. **Fresh-start / reload black-void terrain & blank minimap (`scene.js`, `main.js`)**
   - `scene.js`: Forced `this.dirty = true` in `fit()` after canvas resize so the first frame after boot or resize always renders terrain instead of skipping on a stale dirty flag.
   - `main.js`: Ensured `#mini` initializes to `208×208` if zero-sized, and forced immediate `S.view(); S.frame(0); miniView();` on boot so neither the main WebGL viewport nor the minimap starts blank.
2. **Quality auto-drop (`detail.js`)**
   - Clamped slow frames (`260 < gap <= 2500ms`) to `260ms` and counted them as `LATE` instead of discarding them as tab-away pauses.
   - Lowered `WINDOW` from `60` to `30` and added an early quality drop after `12` consecutive severe frames (`> 80ms`).
3. **Enclosure counting, missing-segment highlights, gate replaces wall, road-through-gate guidance (`realm.js`, `main.js`, `fort-live-ui.js`)**
   - `realm.js` (`wallDefense()`): Added explicit `definition`, `gapTiles`, `missingSegments`, `roadThroughGate`, `roadGuidance`, and `interiorTiles`.
   - `main.js` (`canStand()` / `placeAt()`): Allowed `gate` to replace an existing `wall` tile atomically and emit road-through-gate guidance via toast when no road passes through the gate.
   - `fort-live-ui.js` (`openTownHallSheet()`): Surfaced the `Wall Enclosure` definition, missing-segment feedback, road guidance, and a `Highlight Wall Gap` action button.
4. **Raid outcome readability, spearmen off roofs, patrols out of buildings (`raid-report.js`, `realm.js`)**
   - `raid-report.js`: Exported `formatRaidOutcomeLine(data)` and rendered a bold `.rr-outcome` summary banner at the top of `renderRaidReport()`.
   - `realm.js` (`high(m)`, `walk(m, dt)`): Guarded `high(m)` so spearmen/soldiers on building tiles (`k === 1`) stay at ground height (`m.up = 0`) instead of snapping onto roofs; guarded `walk(m, dt)` so ground patrols encountering `k === 1` building tiles mark `m.stale = 1` and reroute instead of walking through buildings.
5. **Invisible toasts blocking controls (`fort.css`, `warn.js`)**
   - `fort.css`: Added `#toast:not(.on), #toast:empty { pointer-events: none !important; visibility: hidden; }`.
   - `warn.js` (`Voice.tick()`): Cleared `e.replaceChildren()`, `e.onclick = null`, and `e.dataset.at = ""` when hiding a toast.
6. **Walk-as-Lord hang guard (`main.js`)**
   - Wrapped `new Stroll(...)` in `walkHim()` and `stroll.frame(dt)` in `loop()` with `try/catch` + clean rollback to overhead camera if Walk-as-Lord throws or stalls.
7. **Storage-cap halt/discard legibility (`realm.js`, `fort-live-ui.js`)**
   - `realm.js`: Tracked per-resource storage cap halts/discards (`this.capStatus`) in `step()` and exposed `storageCapStatus()`.
   - `fort-live-ui.js` (`openEconomySheet()`): Surfaced explicit full/halted storage-cap banners in the Economy panel.
8. **Default placement inside wall & doors facing market (`main.js`)**
   - `openGround()` prefers `wd.interiorTiles` when the town is enclosed.
   - Added `faceNearestMarket(x, y)` to orient newly placed building doors toward the nearest market.
9. **Hauling opacity, dawn readability, oversized fire sprite (`scene.js`, `sky.js`, `fires.js`)**
   - `scene.js`: Raised hauling/waiting `M.plan` ghost opacity (`uGhost.w: 0.34 -> 0.58`).
   - `sky.js`: Tuned dawn (`6.1`) lighting and haze (`mist: 0.80 -> 0.38`, `sky: [.48, .46, .58]`, `gnd: [.22, .18, .17]`, `expo: 0.94`).
   - `fires.js`: Clamped fire sprite scale (`z <= 0.56`) and smoke scale (`<= 0.62`) in `blaze()`.
10. **Unit test coverage (`proofs/unit/fort-playtest-defects.test.mjs`)**
    - Added 7 unit tests covering quality auto-drop, wall enclosure definition/gaps/interiorTiles, gate replacing wall, roof/patrol guards, raid outcome banner formatting, storage-cap status, and dawn/fire/toast/walk guards.

---

## Verification Evidence

### TESTED
- **Unit & Integration Audit Suite:** `node --loader /tmp/esm-loader.mjs --test proofs/unit/fort-*.test.mjs` — **93 / 93 PASS (0 fail)**, including the 6-invariant Fort integration audit (`0` faults).
- **Live `390×844` Headless Chromium Mobile Verification (`capture-pr16.py`):**
  - `booted: true`, `errorCount: 0` (zero console/page errors)
  - `miniW: 208`, `miniH: 208`, `miniNonBlank: true`
  - `dawnMist: 0.38`
  - `enteredWalk: true`, `exitedWalk: true` (Walk-as-Lord enter & exit cleanly without hang)
  - `hasEnclosureDef: true`, `hasRaidOutcome: true`
  - **12-frame `rAF` timing (software SwiftShader WebGL):** `p50 = 1033.3 ms`, `p95 = 3649.8 ms`, `worst-5% mean = 3649.8 ms`
  - Visually inspected both `390×844` PNG screenshots (`pr16-phone-01-dawn-minimap.png`, `pr16-phone-02-raid-outcome.png`): dawn terrain and roads are bright and legible with zero black void, top-right minimap renders cleanly, and the Raid Report modal displays the bold outcome banner above the KPI breakdown.
- **Patch Hygiene:** Exported raw incremental `.patch` via `git format-patch -1 HEAD` and verified clean reverse-apply via `git apply --check -R`.

### NOT CLAIMED
- Not tested on physical iOS/Android hardware GPU (frame times above were measured on headless Chromium software SwiftShader WebGL, not a physical phone GPU).
- Not tested across a live 8-hour continuous soak session.
- Priority 4 (UI wiring truth & negative probes in integration audit CLI) and Priority 5 (visual redo queue & forest species variety rendered) are queued for PR #17 and PR #18.
- NPC portraits remain intentionally deferred until all coding priorities (1–5) are complete per Joseph's direction.

---

## Reconciliation onto fort187 (`afdb8127`, Sebastian prep 2026-12-31, pre-358/fort188)

Original patch `9a74980` was based on PR15-stack `25ba1ad`; applied to fort187 main with three conflicts, resolved as follows. **Stamp later** (after Duet 358 / fort188); this prep does not bump `DEPLOY_STAMP.txt`/`sw.js`.

1. **`detail.js` — PR16 hunk dropped as superseded.** fort187 already carries stronger stall handling (`STALL/RUN/AMONG/SUM/MEAN/THIN`, drop-3/thin, `D.street.after(D)`) than PR16's `WINDOW=30/SEVERE=80` clamp-and-count. Keeping fort187; the PR16 behavior test (sustained 320ms frames auto-drop, 5s tab-away ignored) still exercises it.
2. **`fort-live-ui.js` economy sheet** — storage-cap banner re-inserted against the fort187 `summary.*` shape.
3. **`main.js` Walk-as-Lord** — hero guard + `try/catch` around `new Stroll(...)` and `stroll.frame(dt)` re-applied preserving fort187's `D.street.after(D)`.
4. **Market-facing rotation fixed (audit defect).** As written, `openGround()` chose/validated ground with the old `rot`/footprint, then `faceNearestMarket(best…)` turned the piece — a non-square footprint could swing onto unchecked tiles. Now `faceNearestMarket(cx, cy)` runs from the search centre **before** `footFor(piece, rot)` and the `fits()` selection loop, so footprint, validation, ghost and plan all share one rotation. Trade-off: if the chosen spot ends up across the market from the search centre the door faces the centre-side direction, not perfectly at the market — validity over exact facing. Source-order regression assertions added to `fort-playtest-defects.test.mjs`.
5. **Minimap overlap (phone).** A top-perched toast (`data-at=top` / plan mode) spanned the full width over the 88px circular minimap (visible in `pr16-phone-01`). On `max-width:759px` it is now confined to the left lane (`left:10px; right:108px; max-width:calc(100vw - 118px); transform:none`), reserving the map + margins. CSS assertion added to the same test file.
