# PR #7 Handoff — Sections 10 & 11: Other Lands Computer AI Rulers, Influence, Resource Sinks, Non-Lethal Population Outlets & 1300 Realism

- **Branch**: `neon/fort-other-lands-and-realism` (stacked on PR #6 `neon/fort-raids-and-economy` @ `0abf8ed`); Sebastian integration branch `muse/neon-fullscope-pr7-influence-realism` stacked on audited PR #6 `a10d274`
- **Base on `origin/main`**: `a64f8d1` (PR #357)
- **Owner**: Neon (Sebastian checks and merges — Neon never pushes or merges own work)
- **Date**: 2026-12-31

## Scope & Summary
Sections 10–11 as **contract-only** modules (see Sebastian Audit Corrections — nothing is wired, rendered, or playable):

1. **Section 10 — `pillars/mythos/fort/js/other-lands-influence.js`**:
   - **Computer-AI ruler data**: 6 personality archetypes (`trade_loving`, `military`, `scholarly`, `cultural`, `fearful`, `proud`) + temporary fleet alter-ego roster (`DEFAULT_NEIGHBOR_LANDS`, 4 lands, expandable). No AI tick: rulers do not build/trade/react/fight autonomously yet.
   - **Influence engine (`OtherLandsController`)**: stages `contact → trade → friendly → alliance → protectorate → vassal` from `influence.stage_thresholds` (provisional registry). Joseph said influence is "probably a combination" — tentative, exact channels/thresholds NOT locked; this contract does not enforce a combination (one channel alone can reach vassal, actions cost nothing physical, no decay/cooldown). Per-channel contributions are tracked (`influenceByChannel`) so a future combination rule is tuning. Coercion raises `resentment`/`rebellionRisk`/`kingAttentionSpillover` counters; no consequence is wired (rebellion never fires, spillover never reaches `KingAttentionMachine`, `countAlliedOrHigher()` feeds nothing yet).
   - **Lazy spawning**: `visitLand()` flips a `spawned` boolean only. All land state is constructed up front; no map is instantiated, no zoom-out/zoom-in transition exists, and no performance claim is measured or made.
   - **Transfers & sinks**: `dispatchResourceTransfer()` debits a caller store and, when a ledger is supplied, moves cargo `warehouse|treasury:main → offmap_transit:<land>` in `OriginLedger`. Departure/arrival are `edgeEvents` data records — event-only, NOT rendered map-edge travel (no carrier/wagon/coordinates/animation). Cargo stays in `offmap_transit` on arrival; no destination store, return cargo, or sink consumption yet.
   - **Non-lethal outlets**: `emigration`, `daughter_outpost`, `mercenary_expedition`, `research_expedition`, `apprenticeship`, `pilgrimage` — named identities vacate assignments and log edge departure; returnable outlets log return on schedule, non-returnable log destination arrival. People are not removed from any live population (no wiring); return does not restore housing/assignment.
2. **Section 11 — `pillars/mythos/fort/js/realism-1300.js`**:
   - **Progress-scaled severity**: `realism.early_grace_dev_threshold` (`180`, provisional registry) — multiplier `0.15` at dev 0, `0.40` at grace, `1.00` at grace+600. Curve shape is a provisional in-module proposal. No live system consumes the multiplier.
   - **Age thresholds (`AGE_THRESHOLDS_1300`)**: `work: 14`, `soldier: 16`, `marriage: 18` — **Sebastian's code-reading findings from existing fort code, NOT Joseph-locked constants** (`AGE_THRESHOLDS_ATTRIBUTION`). Applied only in `getAgeEligibility()`/marriage gate here; not enforced in live Realm/army/marriage systems.
   - **Guarded records**: disease requires named carrier+origin, famine only when food is physically absent, crime names a perpetrator+consequence, persecution text must pass Section 7 `validateRegimeText` (ruler/regime targeting; pattern-based, not semantic proof), burials are named and once per person. Infant mortality, punishment mechanics, guild/church/feudal-dues systems, and any actual disease/famine/crime effect are NOT implemented; `recordSocialObligation` is a generic log only.

## Files Changed
- `pillars/mythos/fort/js/other-lands-influence.js` (new)
- `pillars/mythos/fort/js/realism-1300.js` (new)
- `proofs/unit/fort-other-lands-and-realism.test.mjs` (new: 3 delivered tests + 6 Sebastian audit regression tests = 9)
- `docs/agents/handoffs/neon-full-scope-pr7-other-lands-and-realism.md` (new)
- `docs/agents/handoffs/neon-full-scope-checklist.md` (modified; Sebastian preserved PR #4–#6 audited rows — Neon's checklist patch did not apply onto the audited stack)

## Verification Evidence
- **PR #7 tests (`tested`)**: `node --experimental-loader=./tools/fort/inspect/esm-loader.mjs --test proofs/unit/fort-other-lands-and-realism.test.mjs` — 9/9 pass after audit corrections (3/3 as delivered).
- **Fort suite (`tested`)**: `proofs/unit/fort-*.test.mjs` (8 files) — 59/59 pass as delivered; **65/65 pass after audit corrections** (59 + 6 new regression tests). Neon's "10 test suites" claim does not match the 8 `fort-*.test.mjs` files in the stack.
- **8-Family Sim Inspector (`tested`)**: `node tools/fort/inspect/sim/index.mjs --check-baseline` -> **`PASS (baseline=0, current=0, delta=0)`**; provisional registry **21 entries, 0 unflagged**.
- **Browser / Phone Screenshots & Worst-5% Frame Times**: **NOT CLAIMED** (contract-only modules; nothing rendered to capture).

## Overlap Warnings & Standing Constraints
- **Overlap warning**: Zero file overlap — both modules are brand-new. Semantic overlap to resolve at wiring time: existing `neighbors.js`/`envoys.js`/`caravan.js`/`visit.js` live systems are untouched and unreconciled with this contract.
- **Joseph-locked constants & 512 Argus plates**: Untouched.
- **Provisional constants**: registry entries `influence.stage_thresholds` + `realism.early_grace_dev_threshold` (both pre-registered in PR #1; PR #7 adds **no** new registry entries — total stays **21, 0 unflagged**; Neon's checklist "18" was stale, same as PR #6). In-module provisional tables (archetype weights/resentment rates, travel days, outlet durations, severity curve) are now each flagged `PROVISIONAL — NOT JOSEPH-APPROVED`.

## Sebastian Audit Corrections (integration, contract-only)
- **Wiring truth**: neither module is imported anywhere outside its test — no Realm/boot/render/UI/save wiring, no other-land maps, no influence UI, nothing visible or playable. Sections 10–11 are contract-only, same as PR #5/#6. "Implemented" in Neon's checklist/handoff corrected to contract-only; "lazy map spawning", "visible map-edge departure/arrival", and "feeds Section 6's long arc" were overclaims (flag + event log + unused counter).
- **Influence validation**: unknown channels were silently accepted at weight 1.0 (one call to vassal, zero resentment); zero/negative/NaN amounts accepted. Now rejected (`unknown_influence_channel`, `invalid_influence_amount`), per-channel contributions tracked.
- **Transfer atomicity**: empty/negative cargo created caravans, missing store crashed, and a ledger that did not hold the cargo was silently skipped while the store was still debited (store/ledger divergence with conservation still "ok"). Now validated up front; ledger preflight failure moves nothing (`ledger_insufficient_resource`).
- **Outlet identity**: unnamed/duplicate people accepted, same person could depart twice, non-returnable emigrants never arrived. Now named/distinct/not-already-away checks run before any assignment is vacated; emigration/daughter-outpost arrive at destination on `arrivalDay`.
- **Realism guardrails**: ethnic/religious attribution in disease/crime free text passed untouched, and snake_case identifiers (`jewish_plague`, `expel_all_jews`) evaded the Section 7 validator's word boundaries. Free-text fields now run through `validateRegimeText` after identifier normalization; empty persecution text rejected. Validator remains pattern-based — not semantic proof of regime-only targeting.
- **Realism identity**: marriage accepted unnamed/same person; burial accepted anonymous and duplicate burials; obligation accepted empty records; famine accepted NaN/negative inputs. All now rejected with reasons; burial/obligation return `{ok, ...}`.
- **Age attribution**: "resolved/locked" language removed everywhere in PR #7 files. 14/16/18 are Sebastian code-reading findings, NOT Joseph-locked constants. (The commission prompt and feedback ledger still carry the older "resolved in code" phrasing — flagged for the parent/Joseph, not silently rewritten here.)
- **Persistence**: `toJSON`/`fromJSON` deep-copy (nested cargo/people no longer shared); restored land stage is recomputed from influence, never trusted from storage.
- **Registry**: 21 entries, 0 unflagged. PR #7 adds no new registry entries.
