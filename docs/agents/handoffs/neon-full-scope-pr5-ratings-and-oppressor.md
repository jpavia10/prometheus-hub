# PR #5 Handoff — Sections 6 & 7: Development Rating, Unlock Registry, King Attention Stage Machine & Oppressor Regime Content Dial

- **Branch**: `neon/fort-ratings-and-oppressor` (stacked on PR #4 `neon/fort-realm-core-laws` @ `d0ec0fe`)
- **Base on `origin/main`**: `a64f8d1` (PR #357)
- **Owner**: Neon (Sebastian checks and merges — Neon never pushes or merges own work)
- **Date**: 2026-12-30

## Scope & Summary
Implements **Section 6** (Ratings, Development, Unlocks, King Attention) and **Section 7** (Oppressor & Satire Guardrails with Data-Driven Content Dial) in clean, serializable modules wired to `provisional-config.js` and verified against Inspector Family 8:

1. **Section 6 — `pillars/mythos/fort/js/development-rating.js`**:
   - **Hidden Defense Rating** (`computeHiddenDefenseRating`): stays hidden (`isHidden: true`, ~0–1000, Lord Joseph baseline ~1, wealth increases `raidAttractionFactor`).
   - **Visible Development Rating & `DevelopmentLedger`**: exact match to Family 8 formula (`wealth`, `population`, `buildings`, `upgrades` weights from `provisional-config.js`); strictly **non-monotonic** (losing buildings, upgrades, wealth, or population drops score and diegetic settlement tier immediately); tracks recent changes and produces Town Hall / City Ledger summaries (`renderTownHallSummary()`).
   - **Diegetic Settlement Tiers** (`PROVISIONAL — NOT JOSEPH-APPROVED`): `refugee_camp` → `hamlet` → `village` → `town` → `fortified_town` → `city`.
   - **`UnlockRegistry`**: gates buildings, traders, civic institutions, and wonders strictly by `requiredDev` + `prerequisites` (zero early bypass); respects `progression.locked_display_mode` (`hidden` | `hidden_with_next_hint` | `silhouette`); exports `toInspectorCases()` for Family 8.
   - **Data-Driven `KingAttentionMachine`**: stores Sebastian's proposed escalation sequence (`unnoticed` → `rumors` → `tax_demands` → `inspectors` → `tribute` → `threats` → `force`) purely as configurable proposal data (`DEFAULT_KING_ATTENTION_STAGES`), strictly gated behind `ratings.king_attention_min_dev` (`250`, provisional), and tracks the long arc (`refugee_settlement` → `noticed_town` → `regional_influence` → `surpasses_oppressor`).
2. **Section 7 — `pillars/mythos/fort/js/oppressor-regime.js`**:
   - **Binding Guardrails**: targets **strictly the individual ruler and regime machinery** (`targetScope: "ruler_and_regime"`), never Jews as a people, never an ethnicity or religion, zero antisemitic caricature tropes; `REFUGEE_IDENTITY_POLICY` codifies mixed peoples fleeing a ruler/regime.
   - **5 Approved Regime Themes**: `personal_enrichment`, `backroom_control`, `prolonged_war`, `self_over_people`, `collective_punishment`.
   - **Data-Driven Explicitness Content Dial**: `subtle_archetype` | `pointed_satire` | `explicit_parody`, controlled via `provisional-config.js` (`oppressor.satire_explicitness = "subtle_archetype"` (Sebastian correction: Neon defaulted to `pointed_satire`; Joseph has not resolved explicitness, so safest default applies), `PROVISIONAL — NOT JOSEPH-APPROVED`) and `OppressorRegimeController.setExplicitness(level)` without rewriting code.
   - **Automated Guardrail Validator (`validateRegimeText`, `auditRegimePack`)**: hard-fails ethnic/religious targeting, caricature tropes, or invalid target scopes; flags borderline lines (e.g., real-world names) for Joseph's review. All 6 authored decrees × 3 explicitness levels (18 variants) pass with **0 violations and 0 borderline warnings**.
3. **Provisional Config (`pillars/mythos/fort/js/provisional-config.js`)**:
   - Registered `oppressor.satire_explicitness` (`PROVISIONAL — NOT JOSEPH-APPROVED`; total registered provisional entries: `21`, unflagged: `0` (Sebastian reconciliation: merged main already had 20 after PR #361/#362 corrections added `opening.wagon_templates`, `opening.camp_build_cost`, `forest.species_yields`; Neon stack predated them and reported 18)).

## Files Changed
- `pillars/mythos/fort/js/development-rating.js` (new)
- `pillars/mythos/fort/js/oppressor-regime.js` (new)
- `pillars/mythos/fort/js/provisional-config.js` (modified: added `oppressor.satire_explicitness`)
- `proofs/unit/fort-ratings-and-oppressor.test.mjs` (new: 6 tests covering Sections 6 & 7 + Family 8 + broken/good guardrail checks)
- `docs/agents/handoffs/neon-full-scope-pr5-ratings-and-oppressor.md` (new)
- `docs/agents/handoffs/neon-full-scope-checklist.md` (modified)

## Verification Evidence
- **Unit & Integration Tests (`tested`)**: Run via `node --experimental-loader=./tools/fort/inspect/esm-loader.mjs --test` across all 8 test suites (PR #1–#5 + `mythos-fort-realm` + `mythos-fort-beds-honesty` + `mythos-fort-goal-granary`).
- **8-Family Sim Inspector (`tested`)**: `node tools/fort/inspect/sim/index.mjs --check-baseline` -> **`PASS (baseline=0, current=0, delta=0)`** across all 8 families, `21` provisional constants (`0` unflagged).
- **Browser / Phone Screenshots & Worst-5% Frame Times**: **NOT CLAIMED** (pure logic/data modules; container `chromium --headless` times out without dbus/display).

## Overlap Warnings & Standing Constraints
- **Overlap warning**: Only `provisional-config.js` is modified from PR #1; `development-rating.js` and `oppressor-regime.js` are brand-new modules with zero overlap against Claude/Duet/Astra files.
- **Joseph-locked constants**: Untouched (base food cap `700`; hand caps: stone `2`, beams never, planks `4`, gold `200`; carrying capacities).
- **512 Argus plates**: Untouched.
- **Provisional constants awaiting Joseph decision**: `oppressor.satire_explicitness` (`subtle_archetype` safest default), `ratings.dev_weight_*`, `ratings.king_attention_min_dev` (`250`), `SETTLEMENT_TIERS`, `DEFAULT_KING_ATTENTION_STAGES`, and `DEFAULT_UNLOCK_CATALOG`.

## Sebastian integration audit (2026-12-31)
- CONTRACT-ONLY: no existing Realm/DOM/UI/raid/unlock/king runtime imports these modules. Nothing here is visible or playable yet; no screenshot/worst-frame/handset claim.
- Sebastian read all 18 variants personally: every variant targets the ruler/regime machinery only; no ethnic/religious attribution, no real-world names, no caricature tropes. Validator result (0 violations, 0 borderline) confirmed by reading, not trusted blindly.
- Defense rating isHidden; development rating non-monotonic with tier drop + ledger; unlocks require dev + prerequisites and respect locked-display mode; king gate dev 250 and stage sequence remain PROVISIONAL / maybe-eventual, not Joseph-locked.
- Registry reconciled to 21 entries, 0 unflagged; no flags lost. Joseph-locked constants and 512 Argus plates untouched.
