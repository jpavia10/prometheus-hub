# Neon PR #19 (Re-Audit Pass v3) — PR #12 Catalog Remediation (Schema v2, Expanded IP Purge, Gender/Voice Alignment, Pool Expansion, Diversified Bios, Honest `.webp` Metadata & Lazy Loader)

- **Branch:** `neon/fort-pr19-pr12-catalog-remediation` (single clean commit off `origin/main` `fdeae92d`)
- **Author:** Neon | **Reviewer/Merger:** Sebastian | **Acceptance:** Joseph
- **Framing Ruling (Recorded):** `borderless_square_crop (Sebastian recommendation, Joseph delegated 2026-12-31)` — `512×512` WebP, `<= 45 KB` per portrait, `<= 112.5 MB` total budget across 2,500 slots. Recorded on `PORTRAIT_BUDGET.framingRuling`, `npc-library-index.json`, all 13 batch manifests, and all 2,500 portrait slots.
- **Hard Gate:** NPC portrait rendering remains **PAUSED** until Sebastian's PR #19 re-audit passes. Priority 5 sculptural building mesh redo remains Astra/Claude work and is **NOT CLAIMED** complete.

## Re-Audit Fix Pass (All 6 Required Items Resolved)

1. **Expanded IP Purge & Validator Blocklist (`npc-identity.js`, Batches 001–013):**
   - Expanded `IP_BLOCKLIST_TOKENS` and `IP_BLOCKLIST_RE` to cover Tolkien, Silmarillion elf names (`beren`, `luthien`, `daeron`, `earendil`, `elenwe`, `finduilas`, `fingon`, `fingolfin`, `finrod`, `gwindor`, `idril`, `indis`, `maedhros`, `miriel`, `nienna`, `nimrodel`, `orodreth`, `orophin`, `silmarien`, `tauriel`, `vaire`, `varda`, `yavanna`, etc.), Hobbit, and D&D PHB halfling/dwarf/elf tokens (`tealeaf`, `goodbarrel`, `greenbottle`, `lidda`, `merric`, `wellby`, `alton`, `corrin`, `lyle`, `eldon`, `osborn`, `cade`, `garret`, etc.).
   - Purged every remaining IP token across all 500 identities and 2,500 prompt anchors (**0 hits** against the expanded list) while preserving `npc_0001` ("Alden of Ashbrook", `style_proof_approved_by_joseph_20261231`).
2. **Real Name / Gender / Voice-Pitch Alignment + Validator Enforcement (`npc-identity.js`, Batches 001–013):**
   - Aligned all 500 identities so first name, `gender`, and reserved `voice.pitch` match cleanly (**0** female baritones/tenors, **0** male altos/sopranos, **0** name/gender mismatches).
   - Added `KNOWN_FEMALE_FIRST`, `KNOWN_MALE_FIRST`, `MALE_ONLY_PITCH_RE`, and `FEMALE_ONLY_PITCH_RE` enforcement directly inside `validateNpcIdentity()`.
3. **Broke Surname Period-48 Cycle & Expanded Name Pools (`Batches 001–013`):**
   - Expanded clean medieval/folk pools to **221 unique first names** and **161 unique surnames** (`500/500` unique full names).
   - Reduced surname period-48 matches in Batches 002–013 from `306/412` down to **`3/412`** (expected random baseline `412/161 ≈ 2.6`) and region+trade period-48 matches to `< 5`.
   - Preserved mixed-peoples diversity (`>= 25` distinct origin regions per people group across `human`, `dwarf`, `elf`, `halfling`).
4. **Diversified Bio Skeletons (`Batches 001–013`):**
   - Replaced the 8 repeated bio templates with **64 distinct bio skeletons** across varied narrative openings, structures, and cadences (`500/500` unique `shortBio` strings, **216 distinct 3-word openings**, max single 3-word opening reuse **12**).
5. **Fixed All 2,500 `assetPath` Entries to `.webp` & Made `assetMeta` Validation Honest (`npc-identity.js`, Batches 001–013):**
   - Converted all **2,500/2,500** portrait `assetPath` entries from `.png` to `.webp` (`0` `.png` paths remaining).
   - Enforced `.webp` extension in `validateNpcIdentity()`.
   - Tightened `assetMeta` validation: requires `format === "webp"` and `targetMaxBytes <= 45000` on every slot; when `renderStatus === "rendered" || "approved"` or `qaStatus === "passed"`, strictly requires `512×512` dimensions, `0 < fileSizeBytes <= targetMaxBytes`, a valid 64-character hex `sha256`, and a valid `[x, y, w, h]` `cropBox` (`w > 0, h > 0`). Pending slots honestly keep `null` for unrendered metrics.
6. **Lazy Per-Batch Loading & Schema v2 Completeness (`npc-identity.js`, `npc-library-index.json`):**
   - Preserved `loadIndex()`, `batchIdForNpc()`, `ensureBatchLoaded()`, `resolvePortraitLazy()`, `neverReuseId: true`, `tombstones: []`, canonical `ageRange` alignment, child/teen `modest` attire and no-adult-trade-on-child rules, species-proportion silhouette cues, and `argusPlatesUntouched: 512`.

## TESTED

- **Unit & Negative-Probe Suite (`10/10 PASS`, `0` failures):**
  - Command: `node --loader ./tools/fort/inspect/esm-loader.mjs --test proofs/unit/fort-npc-identity-library.test.mjs proofs/unit/fort-pr12-catalog-remediation.test.mjs proofs/unit/fort-full-integration-audit.test.mjs`
  - Verified:
    - `500/500` identities & `2,500/2,500` prompt anchors pass Schema v2 audit with `0` errors and `0` borderline warnings.
    - `0` IP blocklist hits against the expanded Tolkien/Silmarillion/Hobbit/D&D list.
    - `0` name/gender or gender/voice-pitch mismatches across all 500 identities.
    - Surname period-48 cycle broken (`3/412` in Batches 002–013); `221` unique first names, `161` unique surnames, `500` unique full names.
    - `500/500` unique bios with `216` distinct 3-word openings (max reuse `12`).
    - `2,500/2,500` `.webp` `assetPath` entries (`0` `.png`), `framingRuling` recorded on index and all 13 manifests.
    - Mixed-peoples diversity (`>= 25` regions per people group) and `argusPlatesUntouched: 512`.
    - Lazy per-batch loading fetches only 1 batch (`npc-batch-007-manifest.json` for `npc_0245`) instead of all 13.
    - All **10 negative probes** pass: expanded IP rejection (`Gimli Oakenshield`, `Milo Tealeaf`, `Maedhros Finrod`, `Luthien Silmarien`), name/gender mismatch, gender/voice-pitch mismatch, `.png` `assetPath` rejection, dishonest `rendered` `assetMeta` rejection (missing `widthPx`/`fileSizeBytes`/`sha256`/`cropBox`), child adult-trade rejection, missing teenager modest cue, missing dwarf species-proportion cue, `ageRange` conflict, and tombstoned ID rejection.

## NOT CLAIMED

- **NPC Portrait Rendering:** PAUSED until PR #19 passes Sebastian's re-audit. Zero portrait images are committed or packaged in this patch.
- **Priority 5 Sculptural Building Mesh Redo:** Remains Astra/Claude work and is NOT claimed complete.
- **Visual/WebGL Screenshots:** Not applicable (data/schema/validator PR with no renderer or HUD changes).
