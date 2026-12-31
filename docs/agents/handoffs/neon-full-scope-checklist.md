# Mythos Fort — Neon Full-Scope Engineering Checklist (2026-12-30)

Source commission: `docs/agents/handoffs/neon-full-scope-engineering-prompt-20261230.md`
Base commit on `origin/main`: `a64f8d1` (PR #357 merged; includes Fort Inspector Part 1 PR #334)
Drop folder for Sebastian: `1rh_YZLRKI921MUMyPt70cZoRcNv-Abgr`

## Section-by-Section Status

| Section | Title | Status | PR / Drop | Notes |
|---|---|---|---|---|
| **1** | Engineering Spine (Provisional Config, Origin Ledger, Save Archive, Assignment Contract) | **implemented** | PR #1 (`neon/fort-spine-and-inspectors`) | All 4 contracts shipped & unit-tested (14/14). |
| **2** | Inspectors Beyond Buildings (`tools/fort/inspect/sim/`, Families 1–8 + Baseline) | **implemented** | PR #1 (`neon/fort-spine-and-inspectors`) -> PR #4 (0 faults) | All 8 families + zero-flag CLI + `baseline.json` driven from **45 → 0 faults**. |
| **3** | Opening: Refugee Arrival & Camp Founding (Hybrid Founding, Wagons, Real-Time Build, Objective Chain) | **implemented** | PR #2 (`neon/fort-opening-founding`) + PR #4 (live `Realm` boot) | Engine + phone-first UI renderer; PR #4 constructs controller/objectives on `Realm` + save/restore, but DOM/boot/render/playable founding NOT wired. No screenshot/handset claim. |
| **4** | Living Map, Forest Regrowth, Encroachment, Clearing Tasks & Log-Haul Physics | **implemented** | PR #3 (`neon/fort-forest-and-log-haul`, stacked on PR #2) | `forest-ecology.js` + `log-haul-physics.js` + 6 unit/inspector tests (27/27 green; 0 faults on Families 3 & 4). 3D art/animation finish stays Claude's lane. |
| **5** | Core Law 1–5 Enforcement in Live `Realm` (No-Worker-No-Output, OriginLedger Wiring, Goal Gift Removal) | **implemented** | PR #4 (`neon/fort-realm-core-laws`, stacked on PR #3) | `baseCampBeds` escape hatch removed (strict zero-worker); all 39 `GOALS` declare `envoy_wagon` arrival + event/ledger record (NOT rendered — goods still enter stores immediately); 34-entry `RECIPE` workshop outputs logged in `OriginLedger` incl. away path; baseline **45 → 0** independently reproduced; delivered core-laws test file was empty, Sebastian wrote real tests. |
| **6** | Development Rating, Unlocks & King Attention | **contract-only** | PR #5 | Hidden defense rating, non-monotonic development rating/tiers/ledger, UnlockRegistry (locked-display modes), KingAttentionMachine gated at provisional dev 250. NOT wired into Realm/UI/raids; not visible/playable. |
| **7** | Oppressor & Satire Guardrails (Data-Driven Regime Content Dial) | **contract-only** | PR #5 | 5 themes, 6 decrees × 3 explicitness levels (18 variants, Sebastian-read: ruler/regime only, 0 violations/borderline), validator. Default corrected to safest `subtle_archetype` pending Joseph ruling. NOT wired into game. Registry total 21, 0 unflagged. |
| **8** | Raids, Defense Rating, Garrisoning & Celestial Judgment | **contract-only** | PR #6 | `raids-and-garrison.js`: garrison scoring (capacity-aware, Family 5), off-duty arm-first (unarmed never in combat), death vacancy, story raids, Celestial Judgment proposal (initiator/cooldown UNRESOLVED Joseph call, zero gold/reagent cost), post-raid reports/toasts. NOT wired into Realm/raids/rendering; not playable. |
| **9** | Research & Deep Economy (Batched Payday, Wages, Arrears) | **contract-only** | PR #6 | `deep-economy-research.js`: research catalog covers **5 building keys of 138 live TYPES** (not every building; `university` proposed, `lumber` live id), armory stock/issue/upgrades, batched payday + arrears with gold conservation. Ledger shapes corrected by Sebastian (Neon version recorded 0 events). NOT wired into Realm/UI; not visible/playable. |
| **10** | Influence & Non-Lethal Outlets (Inter-Land Stages) | **pending** | Queued: PR #7 / #8 | Provisional params (`influence.stage_thresholds`) registered. |
| **11** | 1300 Realism Scaling & Early Grace Threshold | **pending** | Queued: PR #8 | Provisional param (`realism.early_grace_dev_threshold`) registered. |
| **12** | Parallel Track: NPC Identity Library (500 × 5 Batches) | **pending** | Queued: Parallel Batch 001 | Spec read (`neon-npc-identity-library-20261230.md`); Batch 001 (40 × 5 = 200 portraits + style bible + manifest) queued next. |
| **13** | Scale, Interiors & Performance Dependencies | **pending** | Queued: PR #9 | — |
| **14** | Phone-First UI, Legibility, Objectives & Events | **in-progress** | PR #2 (`opening-founding-ui.js`) + ongoing | Opening founding & legacy archive cards shipped; live DOM wiring ongoing. |
| **15** | Opening Vertical Slice Proof, Progression Display Mode & Dev Sandbox | **contract-ready** | PR #1 (`progression.locked_display_mode`) + PR #2 | Awaits Joseph ruling (`hidden` vs `hidden_with_next_hint` vs `silhouette`). |
| **16** | Wonders, Construction Risk, Festivals, Weather, Day/Night, Ecology & Legacy Archive UI | **in-progress** | PR #1 (`save-archive.js`) + PR #2 (`renderLegacyArchiveNoticeHTML`) | Legacy archive contract & UI dialog shipped; wonders/festivals/weather queued. |
| **17** | Education, Crime/Justice, Religion/Belief & Final Zero-Fault Integration Audit | **pending** | Final PR | Will verify all 8 sim families + 10 building inspector checks green. |

## Standing Constraints Verified
- **Joseph-locked constants untouched**: base food cap `700`; hand caps (`stone 2`, `beams never`, `planks 4`, `gold 200`); carrying capacities untouched.
- **512 Argus plates**: untouched.
- **Provisional constants**: 21 entries in `provisional-config.js` (incl. opening wagon templates + camp cost, moved into the single registry by Sebastian during integration) (`PROVISIONAL — NOT JOSEPH-APPROVED`).
- **PR hygiene**: Neon commits locally and drops `.patch` + `.md` to Drive for Sebastian to review & merge; never pushes or merges directly.


Sebastian integration correction: default bedsPerStartingHouse was 4 (population 12), but realm.js BEDS.house = 3 at level 1, so default is now 3 and starting population is 9 = exact capacity of 3 starting houses. CONTRACT-ONLY: this PR does not wire into realm.js/fort.js DOM boot; not playable opening yet, no screenshot/worst-frame claim. Wiring + phone evidence owed in the next compartment.


Sebastian integration note: species yields moved into provisional registry as forest.species_yields (registry total 20, 0 unflagged); season counter persisted so repeated advanceSeason calls do not replay identical RNG. CONTRACT-ONLY: forest/physics modules are not wired into live Realm/rendering; species distinctness and rope/log physics are data/kinematics only, not visible in game yet. No screenshot/worst-frame/handset claim.

Sebastian integration note (PR #6): registry total **21, 0 unflagged** (Neon checklist said 18 — stale; PR #6 adds no new registry entries, it reuses `raids.garrison_defense_weight`, `raids.celestial_judgment_cooldown_sec`, `economy.payday_interval_days`, `economy.arrears_morale_penalty`, plus flagged provisional tables in-module). CONTRACT-ONLY: neither module is imported by Realm/fort boot/rendering; no screenshot/worst-frame/handset claim. Celestial Judgment initiator remains an unresolved Joseph call — the shipped default is a labeled proposal, not a lock.
