# Neon PR #20 — Batch 001 NPC Portraits (`40×5 = 200` Borderless Square-Crop `512×512` WebP + Verified Metadata & Contact Sheets)

- **Branch:** `neon/fort-pr20-batch001-portraits` (stacked cleanly on PR #19 v3 `752a5312` / `fort192`)
- **Author:** Neon | **Reviewer/Merger:** Sebastian | **Acceptance:** Joseph
- **Framing Ruling Applied:** `borderless_square_crop (Sebastian recommendation, Joseph delegated 2026-12-31)` — `512×512` RGB WebP, `<= 45,000` bytes per portrait.
- **Scope:** Full Batch 001 (`npc_0001` through `npc_0040` × 5 life stages = **200 portraits**), all freshly rendered to match the remediated PR #19 v3 catalog identities, species silhouettes, skin/hair/eye/clothing/background descriptors, and borderless square framing.

## Summary of Deliverables

1. **200 Borderless Square-Crop WebP Portraits (`pillars/mythos/fort/assets/npc-portraits/batch-001/npc_0001..0040_<stage>.webp`):**
   - Exact count: **40 identities × 5 life stages** (`child`, `teenager`, `young_adult`, `adult`, `old_age`) = **200 WebP files**.
   - Exact dimensions: **200/200 verified `512×512` RGB** (RIFF/WEBP bitstream header parsed directly on disk).
   - File size budget (`<= 45,000 B` per portrait):
     - Total Batch 001 payload: **6.61 MB** (`6,928,996` bytes across 200 files)
     - Min file size: **22,604 B** (`22.1 KB`)
     - Max file size: **44,888 B** (`43.8 KB`, strictly `<= 45,000 B`)
     - Average file size: **34,645 B** (`33.8 KB`)
     - WebP quality floor: **q=84** (`method=6`, painterly sharpness preserved)
   - Visual & guardrail fidelity:
     - Same individual aging continuously from child -> teenager -> young adult -> adult -> old age across all 40 NPCs.
     - Mixed peoples silhouettes accurately represented across all 40 identities (human, dwarf, elf, halfling), modest high-collar homespun wool on all 80 child + teenager portraits, zero borders, zero frames, zero text, zero real-person likenesses.
     - `npc_0001` ("Alden of Ashbrook") preserves `status: "style_proof_approved_by_joseph_20261231"` and `renderStatus: "approved"`.
2. **Verified Manifest & Index Metadata (`npc-batch-001-manifest.json`, `npc-library-index.json`):**
   - Populated `renderStatus` (`"approved"` for `npc_0001`, `"rendered"` for `npc_0002..0040`), `widthPx: 512`, `heightPx: 512`, `format: "webp"`, `targetMaxBytes: 45000`, exact `fileSizeBytes`, exact 64-char hex `sha256`, exact square `cropBox: [x, y, w, h]`, `qaStatus: "passed"`, and `provenance: "neon-pr20-batch001-borderless-square-crop-20261231"` on all 200 slots.
   - Recorded `renderedSlots: 200`, `qaPassedSlots: 200`, and `totalRenderedBytes` on `npc-batch-001-manifest.json` and `npc-library-index.json`.
   - `argusPlatesUntouched: 512` preserved untouched.
3. **Visual QA Contact Sheets (Uploaded to Drive Alongside Patch):**
   - `batch-001-contact-sheet-part1-npc0001-0020.png` (`1048×3116`, all 100 portraits for `npc_0001–npc_0020`)
   - `batch-001-contact-sheet-part2-npc0021-0040.png` (`1048×3116`, all 100 portraits for `npc_0021–npc_0040`)
4. **Disk-Integrity & WebP Header Verification Test (`proofs/unit/fort-pr20-batch001-portraits.test.mjs`):**
   - Verifies all 200 WebP files exist on disk, parses actual WebP headers to confirm `512×512`, checks actual disk byte size `=== assetMeta.fileSizeBytes <= 45000`, and recomputes SHA-256 on disk to match `assetMeta.sha256` character-for-character.
   - Updated negative probe #5 in `proofs/unit/fort-pr12-catalog-remediation.test.mjs` to explicitly null out `assetMeta` fields on a cloned rendered slot now that `npc_0001` carries real populated metadata.

## TESTED

- **Full Unit, Schema, Negative-Probe & Disk-Integrity Suite (`11/11 PASS`, `0` failures):**
  - Command: `node --loader ./tools/fort/inspect/esm-loader.mjs --test proofs/unit/fort-npc-identity-library.test.mjs proofs/unit/fort-pr12-catalog-remediation.test.mjs proofs/unit/fort-pr20-batch001-portraits.test.mjs proofs/unit/fort-full-integration-audit.test.mjs`
  - Verified all 200 Batch 001 WebP files on disk (dimensions, byte size `<= 45 KB`, SHA-256, square `cropBox`, `qaStatus: "passed"`), full 500-NPC Schema v2 catalog audit, lazy per-batch loader, all 10 negative probes, and `argusPlatesUntouched: 512`.
- **Visual QA:** Inspected both full Batch 001 contact sheets (`npc_0001–0020` and `npc_0021–0040`) directly to verify borderless square framing, zero panel seams, zero clipped heads, consistent aging, and species/clothing fidelity across all 200 portraits.

## NOT CLAIMED

- **Batches 002–013 Portraits (`npc_0041–npc_0500`):** Pending Sebastian/Joseph QA acceptance of Batch 001 before scaling to Batches 002–013.
- **Priority 5 Sculptural Building Mesh Redo:** Remains Astra/Claude work and is NOT claimed complete.
