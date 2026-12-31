# Neon PR #18 — Priority 5: Visual Redo Queue + Forest Species Variety & Living Expansion Rendered

- **Branch:** `neon/fort-pr18-priority5-visual-redo-forest` (branched cleanly off `origin/main` `b4cee79`)
- **Author:** Neon (coding & verification) | **Reviewer/Merger:** Sebastian | **Acceptance:** Joseph
- **Scope:** Priority 5 from `docs/agents/handoffs/neon-coding-completion-prompt-20261231.md` — rendered forest species variety (`beech` & `cedar` added alongside `oak`, `pine`, `birch`, `poplar`, `willow`, `ash`, `yew`, `shrub`), living forest expansion wired into live gameplay & WebGL chunk rendering, placement ghost contrast & horizon fog blend polish, and Priority 5 visual redo queue scale/placement audit.

## Summary of Changes

1. **Forest Species Variety Rendered (`pillars/mythos/fort/js/woods.js`, `flora.js`, `glsl.js`, `fellers.js`):**
   - Added `beech` (`KIND.beech = 9`, deciduous broadleaf, `CELLS.beech = [0, 2]`, `BARE.beech = [11, 12]`, `TREE.beech = "a beech"`) and `cedar` (`KIND.cedar = 1.08`, evergreen conifer `ev = 1`, `CELLS.cedar = [4, 15]`, `BARE.cedar = [4]`, `TREE.cedar = "a cedar"`).
   - Updated `TREE_FRAG` in `glsl.js` (both procedural and photo-atlas modes) so `beech` renders with silver-grey bark, mossy-green canopy, and copper-gold autumn foliage, and `cedar` renders with warm reddish bark and deep blue-teal conifer needles.
   - Updated `logsOf()` (`cedar` 28×, `beech` 25×) and `fellers.js` (`kindsOf`, `T_OF`) so lumber camps report and haul `beech` and `cedar` trunks.
2. **Living Forest Expansion Rendered (`pillars/mythos/fort/js/woods.js`, `flora.js`, `fellers.js`):**
   - Added `Woods.expanded` (`Map` keyed by negative cell-indexed IDs via `expKeyOf()` so they never collide with static tree keys) and `Woods.expand(now, maxNew, radius)` spawning living saplings near mature unharvested groves while avoiding water, high peaks, roads, buildings, and crowded trees (capped at 320 for frame-budget safety).
   - Updated `Woods.grown()` so living saplings grow smoothly from `0.18` scale to full maturity (`1.0`) over `SELF`, `wildWood()` in `flora.js` so expanded saplings render in WebGL without spurious felled stumps, `Woods.look(x, y)` so building clears overlapping saplings, and `Woods.save()` / constructor to persist expanded saplings in the existing string format (`cutCsv|expandedCsv`, 100% backward compatible).
   - Wired periodic `W.expand()` into `Fellers.step(dt)` (every 180s) and `Fellers.away(mins)`.
3. **Placement Ghost Contrast, Horizon Fog Blend & Visual Redo Audit (`pillars/mythos/fort/js/scene.js`, `visual-redo-audit.js`):**
   - Upgraded `scene.js` placement ghost colors (`ghostV`: valid emerald `[.28, .96, .48, .88]`, clear-trees amber `[.92, .86, .44, 2]`, invalid crimson `[1, .20, .18, .92]`) and planned blueprint opacity (`uGhost` alpha `.46`).
   - Smoothed distant horizon backdrop in `scene.js` `behind()` (`f[0] * .62, f[1] * .62, f[2] * .68`).
   - Added `pillars/mythos/fort/js/visual-redo-audit.js` verifying Priority 5 scale/placement contracts (`wall`/`gate`/`stairs`, `inn`, `quarry`, `market`, `lumber`, `warehouse`, `house`/`cottage`/`townhouse`/`manor`, 10 forest species, seasonal minimap).

## TESTED

- **Unit & Regression Suite (50/50 PASS, 0 failures):**
  - `node --loader ./tools/fort/inspect/esm-loader.mjs --test proofs/unit/fort-visual-redo-and-forest.test.mjs proofs/unit/fort-forest-and-log-haul.test.mjs proofs/unit/mythos-fort-woods.test.mjs proofs/unit/mythos-fort-tree-grounding.test.mjs proofs/unit/mythos-fort-seasonal-minimap.test.mjs proofs/unit/mythos-fort-map.test.mjs proofs/unit/fort-inspector-checks-1-4.test.mjs proofs/unit/fort-full-integration-audit.test.mjs`
  - Includes full-catalog Fort Inspector Checks 1–4 baseline regression check (`0` regressions) and PR #11 cross-stack integration audit.
- **Live `390×844` Headless Chromium WebGL Verification (`errorCount: 0`):**
  - Compiled updated `TREE_FRAG` with zero shader or runtime errors.
  - Verified live mixed-species forest (`totalNear: 1559` around clearing: `willow 622`, `oak 463`, `ash 152`, `pine 133`, `beech 118`, `cedar 42`, `yew 28`, `shrub 1`).
  - Verified live `W.expand()` (`beforeExp: 0 -> afterExp: 3`, `saveHasPipe: true`).
  - Verified live high-contrast placement ghost (`ghostOn: true`, `ghostV: [0.28, 0.96, 0.48, 0.88]`, `ghostBatches: 1`).
  - Measured 12-frame SwiftShader WebGL `rAF` timings: `p50: 528.7 ms`, `p95: 4379 ms`, `worst5Mean: 4379 ms`.
  - Visually inspected both `390×844` screenshots (`pr18-phone-01-forest-terrain-minimap.png`, `pr18-phone-02-placement-ghost.png`).

## NOT CLAIMED

- Hardware GPU mobile frame times (measured in headless SwiftShader software WebGL only).
- Full sculptural redesign of building meshes (`inn`, `quarry`, `market`, `lumber`, `warehouse`, `house` hierarchy): existing ruler-compliant meshes were preserved intact to guarantee zero regressions against Fort Inspector Checks 1–4 (`baseline.json`); any future mesh geometry overhaul should update `baseline.json` in a dedicated visual-art pass after Joseph's playtest feedback.
- NPC portrait rendering (queued last per Joseph's direction, now that coding Priorities 1–5 are complete).
