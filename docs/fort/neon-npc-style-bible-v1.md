# Mythos Fort — NPC Identity Library Style Bible v1.0 (Section 12)

- **Target Library Scale**: 500 distinct identities × 5 life stages = **2,500 durable portrait slots** (shipped in incremental batches; Batch 001 = 40 identities × 5 stages = 200 slots).
- **Status**: **Style Proof `npc_0001` (`Alden of Ashbrook`) generated in prior session — awaiting Joseph's visual sign-off before mass-generating Batch 001–013 renders.**

## 1. Visual Grammar & Continuity
- **Medium & Lighting**: Painterly 1300s northern/central European and Mediterranean frontier portraiture. Warm oak-and-tallow key light with soft parchment/slate-umber shadow falloff matching `fort.css` (`--panel: #1f1811`, `--brass: #e7b04a`, `--paper: #f1ecdc`).
- **Framing**: Bust / head-and-shoulders three-quarter view, centered eye-line at 38% from top, neutral atmospheric background (no modern studio backdrops, no text, no borders) so portraits drop cleanly into circular or rounded-square building-panel cards (`56×56` to `96×96` CSS px, rendered at `512×512` source).
- **5-Stage Aging Continuity**: Every identity preserves bone structure, eye color, nose/brow geometry, distinctive scars/freckles/birthmarks, and cultural garment motifs across all 5 canonical stages:
  1. `child` (ages 6–11): Rounded cheeks, bright wide eyes, simple wool/linen tunic.
  2. `teenager` (ages 14–17): Lengthening jaw, apprentice gear/scarf, earnest posture.
  3. `young_adult` (ages 20–28): Prime vigor, full trade attire, crisp gaze.
  4. `adult` (ages 34–48): Weathered skin, laugh/brow lines, seasoned craft tools or cloak clasps.
  5. `old_age` (ages 62–76): Silver/white hair, deep-set character lines, dignified elder shawl/hood.

## 2. Mixed-Peoples & Section 7 Guardrails (Binding)
- Refugees arrive from **mixed peoples and frontier provinces** fleeing the same regime's levies and seizures (`human`, `elf`, `dwarf`, `halfling` across varied regional heritages).
- **Zero ethnic or religious targeting; zero classic caricature tropes.** Every bio, trait list, and prompt anchor is automatically audited by `validateRegimeText(...)` in `pillars/mythos/fort/js/npc-identity.js`.

## 3. Asset Naming & Argus Compatibility
- **Asset path contract**: `pillars/mythos/fort/assets/npc-portraits/batch-001/npc_XXXX_<stage>.png`
- **Argus plate boundary**: All **512 existing Argus building plates remain 100% untouched**. NPC portraits register in their own manifest (`pillars/mythos/fort/data/npc-batch-001-manifest.json`) and resolve via `NpcIdentityRegistry.resolvePortrait(...)`.
- **Style Proof Gate**: `npc_0001` (`Alden of Ashbrook`) is marked `style_proof_approved_by_joseph_20261231`; `npc_0002`–`npc_0040` are marked `queued_for_batch_001_render` and ready for immediate batch rendering once Joseph approves or tweaks the `npc_0001` look.

- **Owner approval (2026-12-31)**: Joseph approved the Alden style proof (`workspace/user/files/1000038477_11_7vq1.jpg`) and directed Batch 001 to start. Cautions: clothing/background variety across identities; species proportions/silhouettes structurally distinct, not ears/beards only. Slots are not portraits until rendered and QA'd.
