# Neon Handoff — PR #21: Batch 002 NPC Portraits (`npc_0041`–`npc_0080`, 40×5 = 200 Borderless 512×512 WebP)

- **Date:** 2026-12-31
- **Branch:** `neon/fort-pr21-batch002-portraits` (branched cleanly off `2bc34efa` / PR #20 Batch 001)
- **Scope:** Render, crop, encode, verify, and catalog all 200 portraits for Batch 002 (`npc_0041` through `npc_0080`, 40 identities × 5 life stages: `child`, `teenager`, `young_adult`, `adult`, `old_age`) under the official `borderless_square_crop` ruling (`512×512` RGB WebP, `<= 45,000` bytes each), incorporating Joseph's two Batch 002 art-direction refinements.
- **Patch Delivery Structure (Split for Drive MCP size limit):**
  1. **Part 1 (`neon-pr21-batch002-part1-npc0041-0060.patch`):** `npc_0041`–`npc_0060` (100 WebP portraits)
  2. **Part 2 (`neon-pr21-batch002-part2-npc0061-0080-manifest-tests.patch`):** `npc_0061`–`npc_0080` (100 WebP portraits) + updated `npc-batch-002-manifest.json`, updated `npc-library-index.json`, `proofs/unit/fort-pr21-batch002-portraits.test.mjs`, and this handoff doc.

## Art-Direction Refinements Applied (Joseph's Batch 002 Directives)
1. **Strengthened female dwarf & halfling species distinction in bust crop:**
   - Female dwarfs: visibly broad heavy-boned dwarven shoulders, shorter thick strong neck, square robust jaw and broad nose bridge, thick ornate braids with hammered iron/bronze hair-rings, heavy-knit tunic/collar.
   - Halflings: visibly compact petite narrow shoulders relative to head, warm rounded youthful cheeks, slightly larger expressive eyes, thick tousled curls with soft rounded ears peeking through, clean-shaven.
2. **Eased adult-stage greying:**
   - Panel 4 (`adult`, age 40) retains full natural hair color with zero/minimal greying, reserving silver-white hair strictly for Panel 5 (`old_age`, age 68) so `adult → old_age` reads as a clear generational step.

## Asset & Budget Metrics (Verified on Disk)
- **Portraits rendered:** `200 / 200` (`npc_0041`–`npc_0080` × 5 stages)
- **Format & Dimensions:** `512×512` RGB WebP (`borderless_square_crop`, zero frames/borders/text)
- **Total Size:** `6,971,670` bytes (`~6.65 MB`)
- **Per-Portrait Size:** min `22,498` B, avg `34,858.3` B, max `44,916` B (strictly `<= 45,000` B limit)
- **WebP Encoder Quality Range:** `q=84` to `q=86` (`method=6`)
- **Manifest & Index Integrity:** Every slot carries verified `widthPx: 512`, `heightPx: 512`, `fileSizeBytes`, 64-char hex `sha256`, square `cropBox: [x, y, 398, 398]`, `renderStatus: "rendered"`, `qaStatus: "passed"`, and `provenance: "neon-pr21-batch002-borderless-square-crop-20261231"`.
- **Visual QA Contact Sheets:** Both 20-row × 5-column contact sheets (`npc_0041–0060` and `npc_0061–0080`) inspected and uploaded alongside the patches.

## TESTED
- `node --loader ./tools/fort/inspect/esm-loader.mjs --test proofs/unit/fort-npc-identity-library.test.mjs proofs/unit/fort-pr12-catalog-remediation.test.mjs proofs/unit/fort-pr20-batch001-portraits.test.mjs proofs/unit/fort-pr21-batch002-portraits.test.mjs proofs/unit/fort-full-integration-audit.test.mjs` — **12/12 PASS, 0 FAIL**
  - Verifies all 200 Batch 002 WebP files on disk (RIFF/WEBP `512×512` header, exact byte size `<= 45,000` B, exact SHA-256, square `cropBox`, `qaStatus: "passed"`).
  - Verifies all 200 Batch 001 WebP files remain intact, all 500 Schema v2 identities & 2,500 slots pass remediation audit, lazy per-batch loading, and all 6 PR #11 cross-stack invariants.
- `git apply --check -R` verified cleanly on exported binary patches.
- 512 Argus plates and all Joseph-locked constants (`CAP.food = 700`, hand caps, `RECIPE = 34`) untouched.

## NOT CLAIMED
- **Batches 003–013 (`npc_0081`–`npc_0500`):** Still holding for Joseph/Sebastian Batch 002 visual QA sign-off before rendering.
- **Priority 5 sculptural building mesh redo:** Remains Astra/Claude work; **not** claimed complete.
- **Direct merge to `main`:** Not merged; awaiting Sebastian audit & sequential merge after PR #20.
