# PR #8 Handoff — Sections 13–17: Scale Contract, Progression Gates, Dev Sandbox, Living World Systems, Civic Society & Bounded Magic

- **Branch**: `neon/fort-world-systems-and-civic` (stacked on PR #7 `neon/fort-other-lands-and-realism` @ `fc815fd`)
- **Base on `origin/main`**: `a64f8d1` (PR #357)
- **Owner**: Neon (Sebastian checks and merges — Neon never pushes or merges own work)
- **Date**: 2026-12-31

## Scope & Summary
Completes the simulation/logic/contract implementation for **Sections 13, 14, 15, 16, and 17** in three zero-overlap modules:

1. **Sections 13–15 (`pillars/mythos/fort/js/sandbox-and-progression.js`)**:
   - `createScaleContract()`: scale-agnostic adapter so Astra's scale verdict and Duet's interiors drop in cleanly.
   - `SupplyChainProgressionGate`: Town Hall central age gate + logical supply-chain/labor prerequisites (`sawmill` requires `lumber_camp`; `tailor` requires `sheep_pasture` + `wool` + Town Hall 1 + 16 people), plus non-pausing first-of-a-building unlock splash (`pausesSimulation: false`).
   - `DevSandboxSession`: strictly isolated save namespace (`mythos_fort_dev_sandbox_v1` can never write to `mythos_fort_town_save`).
   - `DIFFICULTY_PRESETS` (`story`, `standard`, `harsh`) + custom per-town toggles + accessibility defaults (`iconAndColorAlways: true`, `minTapTargetPx >= 44`).
2. **Section 16 (`pillars/mythos/fort/js/world-living-systems.js`)**:
   - `WonderProjectManager`: multi-season staged mega-projects (`cathedral`, `colosseum`, `grand_university`) with physical material staging, deterministic delays from visible causes only (weather, missing materials, raid, no crew), and partial usability on unfinished structures.
   - `WEATHER_EFFECTS`, `evaluateDayNightSchedule` (torchlight night work slower/riskier, children indoors at dark), `generateImperfect1300Forecast` (`exactFutureGuaranteed: false`), `runSeasonalFestival` (real food/gold cost + visible visitors), and `LivingWorldEcology` (depletable wildlife, soil quality/crop rotation/fallow/seed stock, density-scaled sanitation).
3. **Section 17 (`pillars/mythos/fort/js/civic-society-and-magic.js`)**:
   - `EducationRegistry`: knowledge lives in named specialists; losing a specialist without training a successor genuinely loses that town capability.
   - `JusticeSystem`: named perpetrators, watch investigation, hearings, visible sentences.
   - `ReligionSystem`: real clergy, chapel rites, Section 7 guardrail-checked policy decrees.
   - `BoundedMagicSystem`: zero reagents, zero mana/casting costs (`reagentsRequired: false`, `castingCostGoldOrMana: 0`), rare gifted mages and Mage Towers.

## Files Changed
- `pillars/mythos/fort/js/sandbox-and-progression.js` (new)
- `pillars/mythos/fort/js/world-living-systems.js` (new)
- `pillars/mythos/fort/js/civic-society-and-magic.js` (new)
- `proofs/unit/fort-world-systems-and-civic.test.mjs` (new: 3 comprehensive suites covering Sections 13–17)
- `docs/agents/handoffs/neon-full-scope-pr8-world-systems-and-civic.md` (new)
- `docs/agents/handoffs/neon-full-scope-checklist.md` (modified)

## Verification Evidence
- **Unit & Inspector Suite (`tested`)**: Run via `node --experimental-loader=./tools/fort/inspect/esm-loader.mjs --test` across all 11 test suites (PR #1–#8 + legacy Realm suites).
- **8-Family Sim Inspector (`tested`)**: `node tools/fort/inspect/sim/index.mjs --check-baseline` -> **`PASS (baseline=0, current=0, delta=0)`** across all 8 families.
- **Browser / Phone Screenshots & Worst-5% Frame Times**: **NOT CLAIMED** (pure sim/logic PR; container `chromium --headless` times out without dbus/display).

## Overlap Warnings & Standing Constraints
- **Overlap warning**: Zero overlap — all 3 runtime modules are brand-new files.
- **Joseph-locked constants & 512 Argus plates**: Untouched.
- **Provisional constants**: All numeric proposals flagged `PROVISIONAL — NOT JOSEPH-APPROVED`.

Sebastian integration note: contract-only modules, not wired into Realm/boot/render/UI. Scale contract is an adapter, not Astra's scale verdict. Provisional registry remains 21 entries, 0 unflagged. Sandbox namespace separate from normal save namespace; live isolation verified at PR9/11 wiring stage.
