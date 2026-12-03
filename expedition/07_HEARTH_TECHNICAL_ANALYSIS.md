# Hephaestus Hearth — Technical & Data-Quality Analysis (Work Package 5)
**Date:** 2026-12-02 | **Scope:** `pillars/hearth/` (60 files, 9,508 lines) vs. legacy `jpavia10/hephaestus-hearth` (34 files, 4,765 JS lines)

## 1. Current State & Structural Split
- **Dual-Repo Ambiguity**: `pillars.json` lists `hearth.repo = "jpavia10/hephaestus-hearth"` (still live on GitHub Pages, last modified `Nov 14, 2026`), while the active, maintained application lives in `prometheus-hub/pillars/hearth/` (live `Dec 2, 2026`, `house-config.json` schemaVersion `15.1`).
- **Measured Canonical Model (`pillars/hearth/data/house-config.json` v15.1)**:
  - **4 Levels** (`ground`, `first`, `second`, `top`), **19 Rooms**, **29 MEP nodes**, **6 Systems**, **25 Verified Photos** (all 25 files exist on disk, 0 broken paths), **6 Explicit `missingPhotos`** (`attic`, `guest-bed`, `violet-room`, `violet-bath`, `master-deck`, `kitchen`), **0 Geometric Room Overlaps**, **0 Invalid MEP Room References** (all locked by `proofs/unit/expedition-integrity.test.mjs`).
- **Remaining Discrepancies**:
  1. `legacyRoomIdMap` (`deck2f -> deck2`, `deck1f -> deck1`, `violets-bath -> violet-bath`, `hall-bath -> violet-bath`, `mirror-room -> studio`) proves `pillars/hearth/app.js` still carries legacy room IDs that must be translated at runtime.
  2. `house-config.json` lacks per-measurement **provenance & confidence** tags — visually indistinguishable whether a wall/opening came from a tape measure, appraisal sketch, photo inference, or estimate.
  3. `7/16` (`43.8%`) of `try/catch` blocks in `pillars/hearth/` silently swallow errors.

## 2. Parametric Digital Twin Architecture (Honest Three.js Boundaries)
- **What Three.js (`kit/vendor/three/`) Can Do Reliably Today**:
  - Derive every room shell, floor slab, wall thickness, door/window cutout, and `deckRev7` (`23×10 ft`, 21 courses) assembly directly from `house-config.json` with zero hardcoded room coordinates in `geometry-interior.js`.
  - Add per-dimension provenance schema: `{ valueFt, provenance: "measured_tape" | "appraisal_sketch" | "photo_inferred" | "estimated", confidence: "high" | "medium" | "low", sourceRef }`. Render `estimated` geometry with a subtle dashed/translucent wireframe toggle so fictional precision is impossible.
  - Add Three.js clipping planes (`renderer.localClippingEnabled = true`) for true architectural floor-cutaway sections rather than static toggle groups, and merge static framing geometry via vendored `BufferGeometryUtils.js` for 60 FPS mobile performance.
- **What Should NOT Be Faked**:
  - Do not fabricate unseen structural framing (attic trusses, master-deck ledger hardware) until the 6 `missingPhotos` are captured.

## 3. Property Intelligence & Documentation Connections
- **Records (`PLinks`)**: Hearth already loads `kit/links.js`. Wire every item in `permits.js` and `systems[]` to `records` retention entries (permits, warranties, manuals, contractor invoices).
- **Argus (`prometheus.argus.idbMeta`)**: Hearth already reads Argus metadata; generalize photo attachment into a shared `kit/media-picker.js` with before/after timestamps.
- **Kairos (`PB.deadlines`)**: Auto-publish component service-life alerts (HVAC filter/service, water heater age, deck reseal, June 1 Kern County WUI hazard clearance from `polis/kern-rules.js`).
- **Aegis**: Cross-link Hearth inspection findings (e.g., Inspection 5.1.2 attic exhaust duct) and Frazier Park snow-load rules (`snow-rule.js`) to homeowners/wildfire insurance coverage.

## 4. Property Financial Intelligence (Zero Conflation with Midas)
Never collapse distinct real-estate figures into one number. Maintain 7 explicit fields in Hearth's property ledger and expose **only** a read-only aggregate via `PBridge.publish("hearth", ...)`:
1. `purchasePriceUsd` (historical basis — immutable)
2. `capitalImprovementsUsd` (IRS basis-increasing CapEx, linked to receipts in Records)
3. `maintenanceSpendUsd` (non-basis upkeep/repairs)
4. `outstandingCommitmentsUsd` (active contractor/material quotes)
5. `estimatedMarketValueUsd` (dated comps/appraisal, with `asOf` + `confidence`)
6. `replacementCostUsd` (rebuild cost for Aegis insurance adequacy — distinct from market value!)
7. `depreciatedComponentValueUsd` (derived from system install date & service life)
