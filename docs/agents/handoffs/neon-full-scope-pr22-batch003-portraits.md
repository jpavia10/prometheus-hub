# Neon Handoff — PR #22: Batch 003 NPC Portraits (`npc_0081`–`npc_0120`, 40×5 = 200 Borderless 512×512 WebP)

- **Date:** 2026-12-31
- **Branch:** `neon/fort-pr22-batch003-portraits` (branched cleanly off `78eacc71` / PR #21 Batch 002)
- **Scope:** Render, crop, encode, verify, and catalog all 200 portraits for Batch 003 (`npc_0081` through `npc_0120`, 40 identities × 5 life stages: `child`, `teenager`, `young_adult`, `adult`, `old_age`) under the official `borderless_square_crop` ruling (`512×512` RGB WebP, `<= 45,000` bytes each), continuing Joseph's thumbnail-scale species distinction push and confirmed adult-to-old-age greying step.
- **Patch Delivery Structure (Split for Drive MCP size limit):**
  1. **Part 1 (`neon-pr22-batch003-part1-npc0081-0100.patch`):** `npc_0081`–`npc_0100` (100 WebP portraits)
  2. **Part 2 (`neon-pr22-batch003-part2-npc0101-0120-manifest-tests.patch`):** `npc_0101`–`npc_0120` (100 WebP portraits) + updated `npc-batch-003-manifest.json`, updated `npc-library-index.json`, `proofs/unit/fort-pr22-batch003-portraits.test.mjs`, and this handoff doc.

## Art-Direction Refinements Applied (Joseph's Batch 003 Directives)
1. **Pushed female dwarf & halfling species distinction at small (128px thumbnail) size:**
   - **Female dwarfs (`npc_0082`, `npc_0094`, `npc_0112`, `npc_0118`):** Very broad heavy-boned square shoulders filling the lower frame, short thick strong neck, robust square jawline and wide nose bridge, thick ornate double braids clasped with visible hammered bronze hair-rings, heavy-knit wool/leather-trimmed collars.
   - **Halflings (`npc_0084`, `npc_0090`, `npc_0096`, `npc_0102`, `npc_0108`, `npc_0114`, `npc_0120`):** Visibly narrow petite sloping shoulders relative to a proportionally larger head, warm rounded youthful cheeks, large bright expressive eyes, voluminous tousled curls with soft rounded slightly tipped ears peeking through, clean-shaven.
2. **Confirmed adult→old_age greying step:**
   - Panel 4 (`adult`, age 40) retains full natural hair color with zero greying across all 40 identities; Panel 5 (`old_age`, age 68) delivers a clear generational step into silver-white hair and weathered elder lines.

## Asset & Budget Metrics (Verified on Disk)
- **Portraits rendered:** `200 / 200` (`npc_0081`–`npc_0120` × 5 stages)
- **Format & Dimensions:** `512×512` RGB WebP (`borderless_square_crop`, zero frames/borders/text)
- **Total Size:** `7,933,618` bytes (`~7.57 MB`)
- **Per-Portrait Size:** min `29,060` B, avg `39,668.1` B, max `45,000` B (strictly `<= 45,000` B limit)
- **WebP Encoder Quality Range:** `q=82` to `q=86` (`method=6`)
- **Manifest & Index Integrity:** Every slot carries verified `widthPx: 512`, `heightPx: 512`, `fileSizeBytes`, 64-char hex `sha256`, square `cropBox: [x, y, 398, 398]`, `renderStatus: "rendered"`, `qaStatus: "passed"`, and `provenance: "neon-pr22-batch003-borderless-square-crop-20261231"`.
- **Visual QA Contact Sheets:** Both 20-row × 5-column contact sheets (`npc_0081–0100` and `npc_0101–0120`) inspected and uploaded alongside the patches.

## TESTED
- `node --loader ./tools/fort/inspect/esm-loader.mjs --test proofs/unit/fort-npc-identity-library.test.mjs proofs/unit/fort-pr12-catalog-remediation.test.mjs proofs/unit/fort-pr20-batch001-portraits.test.mjs proofs/unit/fort-pr21-batch002-portraits.test.mjs proofs/unit/fort-pr22-batch003-portraits.test.mjs proofs/unit/fort-full-integration-audit.test.mjs` — **13/13 PASS, 0 FAIL**
  - Verifies all 200 Batch 003 WebP files on disk (RIFF/WEBP `512×512` header, exact byte size `<= 45,000` B, exact SHA-256, square `cropBox`, `qaStatus: "passed"`).
  - Verifies Batches 001 & 002 (400 portraits) remain intact, all 500 Schema v2 identities & 2,500 slots pass remediation audit, lazy per-batch loading, and all 6 PR #11 cross-stack invariants.
- `git apply --check -R` verified cleanly on exported binary patches.
- 512 Argus plates and all Joseph-locked constants (`CAP.food = 700`, hand caps, `RECIPE = 34`) untouched.

## NOT CLAIMED
- **Batches 004–013 (`npc_0121`–`npc_0500`):** Holding for Joseph/Sebastian Batch 003 visual QA sign-off before rendering.
- **Priority 5 sculptural building mesh redo:** Remains Astra/Claude work; **not** claimed complete.
- **Direct merge to `main`:** Not merged; awaiting Sebastian audit & sequential merge after PR #21.
