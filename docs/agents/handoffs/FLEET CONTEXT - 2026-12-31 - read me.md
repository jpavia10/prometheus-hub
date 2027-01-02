## 2027-01-02 · Astra field review on fort240

**Current review state.** Main was `707888b` at this check. Joseph has not accepted the terrain, opening or performance. No new release number. Keep the older owner corrections below. Only the player's authored land should be present at home. The other kingdoms remain off-map computer players with their own lands. No external AI or API input to simulation.

- [#480](https://github.com/jpavia10/prometheus-hub/pull/480) is independent. It restores the missing offline garrison-counts.js import, retains the optional first roster manifest and corrects the stale fort239 token to match the existing fort240 worker. [Cold launch](https://github.com/jpavia10/prometheus-hub/tree/astra/fort240-offline-import/artifacts/screenshots/fort-offline) on main stalled with the server stopped. The repaired worker reached a nine-person camp with the server stopped before first launch. This is Chromium evidence. Android installation, login and cinematic playback remain separate checks.
- [#476](https://github.com/jpavia10/prometheus-hub/pull/476) has incorporated fort240 and #480. [Compare the field views, growth and stores](../../../artifacts/screenshots/fort-hearthvale/README.md) and [road orders](../../../artifacts/screenshots/fort-roadwork/README.md). The authored valley, mill reach and southwest shipping water share a grid with the Atlas and simulation. A Rivergate trip reloaded away and returned home. Older towns can intersect the new ground. Do not make legacy saves dictate the map.
- The forestry loop went through felling, removal of a stump, directed replanting, spread and reload. SeedThree is used offline for juvenile branching. The generated JS is 5,861 bytes. Mature scans remain. Smooth animated growth and the full living-tree reference remain open. Road orders grade and pave around a bend with workers, materials and ground heights. Completed roads still follow the grid. The combined code delta for #476 including #480 against fort240 was 33,982 raw bytes or 15,818 bytes with gzip level 6 per file across changed JS, CSS and version text. That excludes evidence and tooling. The optional first roster manifest already existed and adds about 398 KiB of uncompressed data to a clean offline install.
- Founding stores follow convoy cargo, then the landed stockpile, then the town. Population follows the actual roster. No free resources. A test based on two randomly generated families sometimes assumed a spare adult who did not exist. Replaying 200 seeds produced the same staffing on main and #476, with no spare at three lumber camps in 20 cases. The regression now checks a crew of one, two and three separately and identifies the actual reassigned worker. No change to labor rules.
- **Review the arrival together.** [Combined test branch](https://github.com/jpavia10/prometheus-hub/tree/astra/fort240-hearthvale-arrival/artifacts/screenshots/fort-hearthvale/arrival) combines #476 with [Duet #479](https://github.com/jpavia10/prometheus-hub/pull/479) at `ef60003`. It retains Duet's updated fort240 handcart, bay layout, lane checks, spare wagon choice and camera, plus the Hearthvale clearing survey, terrain guard, forester commands and founding counts. This supersedes the earlier trial layout on that branch. #476 alone still has the three main camp timing/cart test failures. The combined build passed 104/104 targeted tests including the updated arrival and reached camp with the server stopped. Use this branch for the cross-check if either PR advances. Avoid merging the two arrival layouts independently.
- [Carbon #478](https://github.com/jpavia10/prometheus-hub/pull/478) is active again. Verified the first incremental commit `4ebd3e1` for blacksmith architecture L1–5. No claim on later animations, inventory or the weaver until their own pushes. Duet #477 sun settings is separate. No changes here to either branch.
- **Next Astra work.** Oriented building placement remains open. Joseph requested 45° and finer. The proposed 11.25° step is provisional. Footprints, doors, collision, workers, reconstruction, interiors and road connections must agree before exposing it. Curved road networks, upgrades, harbor operations, active mill gameplay at the new reach, hero choice and final scale still need work. Do not infer completed systems from the terrain or from opening screenshots. The high-density forest measured about 6% more time at the median on software rendering. Galaxy frame times, black-terrain verification and Joseph's verdict remain open.

## LATEST — fort240 (2027-01-01): Neon PR40-42 merged, recursive loop continues

Joseph authorized recursive play->log->fix->deploy->restart loop without permission, constant updates. fort233-239 loop fixes landed earlier tonight; fort240 merges Neon PR40 (garrisonCounts single source, spare-wagon choice persisted), PR41 (quarry filled 4x4, camp clearance zero overlaps), PR42 (black-terrain non-MSAA soil RT, economy legibility/payday ledger). Patch SHAs verified, tests rerun, stamp fort240. Not owner-accepted; Joseph Galaxy decides (black terrain Adreno check owed). Astra PR #476 rebase onto fort240, terrain not approved. Detail in ledger fort240 entry.

## LATEST — fort232 (2027-01-01): Neon PR36-38 merged, portrait catalog complete 2,500/2,500

Batch013 final npc_0481-0500 merged (100 portraits, catalog ends npc_0500 unless Joseph extends); rendered pool extended to 500 with meta; PR38 round-2 truth (urgent_defense priority, raid.said reset, carrier visibility, veil thresholds provisional). Tests 31/31. Not owner-accepted; Joseph Galaxy decides. Astra PR #476 rebase onto fort232, terrain not approved. Neon next engineering/3D framework, no more portrait batches. Detail in ledger fort232 entry.

## LATEST — fort231 quick-win/reuse (2027-01-01, Sebastian, not owner-accepted)

Astra owns orientation/organic roads/terrain/vegetation; no competing systems. Wagon dismantle HUD wired (Claude: dismantle animation yours), cloak/beard clearance, raid-trial floor tests fixed, registry/sack stale tests fixed. Living-tree reference: https://www.instagram.com/reel/DhllbOUxhk6/ Florasynth grown trees for Astra vegetation. Neon Batch013 final 100 next. Detail in ledger fort231 entry.

## J-DIRECT — selective reuse and dependency discipline (2027-01-01)

Joseph explicitly approves extracting, adapting and building on useful existing code rather than importing entire applications. Optimize for Fort's actual needs; avoid unused capabilities, redundant engines, unnecessary dependencies and bloat. Apply across all systems, not just trees. Prefer small native adapters or offline asset generation, retain required license notices and provenance, measure shipped bytes, memory and frame performance, and remove unused imported components. Do not sacrifice useful quality merely to minimize bytes. This approves the reuse approach, not any untested library integration or visual acceptance.

## Reuse-first implementation preparation — 2027-01-01

J-DIRECT: reuse existing proven code rather than reinventing systems. Carbon unavailable approximately five days; no dependency on Carbon. Cancel proposed from-scratch tree generator.

Verified upstream candidates: https://github.com/SkyeShark/SeedThree (MIT, beta) and https://github.com/dgreenheck/ez-tree (MIT). SeedThree source inspected: src/core/grow-up.js (blob 2b2f9df95a62e11f69e2f000357bda3f71853d81) implements normalized age 0..1, persistent branch origins, tip extension, radial growth, juvenile shoots and pruning; imports three/webgpu and rng.js. src/core/phone-tree.js (08ae137144e4b59211c8bdae11635d694f768c3f) budgets geometry by silhouette and visibility. docs/engine-export.md (cea2ff8b2c1d8a5086a03c2c66c878a1d980e332) documents GLB metre/Y-up, LOD0..3, impostor atlas, web/engine packs and mobile levels. Prefer offline export/baking of age stages and seed variants, then adapt to native Fort renderer rather than shipping a second engine. Preserve source MIT notice and verify each selected texture/audio asset provenance separately; pin upstream revision before import. English oak, birch, pine, beech and willow are candidate species, not locked. Prototype oak first; same seed across age stages, consistent ground origin, compare close/strategic view, shadow, alpha coverage, memory, frame time and actual felling/replanting. No runtime network dependency. EZ-Tree raw BufferGeometry generation is fallback, not a second simultaneous implementation.

Fort source inspected on main: pillars/mythos/fort/js/woods.js (tree keys, species, growth, harvest), forest-ecology.js (separate ecology registry; reconcile actual authority before wiring), flora.js/scene.js (rendering per woods header), glsl.js (native shared lighting and TREE_VERT/TREE_FRAG/TREE_DEPTH), build.js (native Mesh/material IDs, +z front, 1 tile units), routes.js (existing line smoothing and arc-length along() sampling; reuse math, not obsolete six-town route coordinates), roads-view.js (existing live haul speed and road construction progress reporting). Fort is not simply a Three.js scene; adapter/bake is preferred. Reuse existing road diagnostics and route sampling before importing another library. Geometry changes must share oriented footprints/entrances across placement, collision, construction, paths and rendering; no cosmetic-only rotation. Check current main and #476 before implementation, preserve latest gameplay but not obsolete terrain. No code imported or benchmarked in this preparation; original reel not recovered. Upstream performance claims are not Fort measurements.

## Proposed next parallel work — 2027-01-01 (Astra coordination)

Astra owns oriented placement, road graph/geometry, terrain, vegetation integration and rendering; reconcile #476 onto current main first. Time-box reuse audit of Claude fort-road/forest/land/lord/heroes/inside/door/controls/grades and Carbon residential components; branch existence is verified, reuse suitability is not. Sebastian: small independent fixes, wagon dismantle HUD using Neon PR34 existing logic (coordinate Claude), regression triage, opening playtest, no fort222–225 redo. Neon: finish Batch013 and pool, then reusable 3D character framework prototype (not a full character rewrite). Carbon: isolated living-tree prototype, persistent seed/species/age input, real branching and canopy stages, instancing/LOD, screenshots and measured performance; no terrain or shared geometry edits. Gemini: optional road surface material and staged construction visual prototype, no road graph edits. Claude conserve scarce usage; Duet no critical dependency. Assignments are proposed coordination under Joseph's delegated authority; agents must pick up handoff, no claim they have started. Exact tree reel still missing. Candidate small fixes: rotation preview/angle/reset/entrance indicators, invalid placement feedback, forest spread regression, Lord Joseph cloak/beard, Home framing, Beacon adaptation; bundle only where genuinely cheap and nonconflicting.

## LATEST OWNER DIRECTION — 2027-01-01 — organic placement, roads and living vegetation

**J-DIRECT:** Buildings must rotate beyond 90-degree increments, including 45 degrees and finer increments (Joseph suggested approximately 12.5 degrees, exact increment open). This affects road/path design; address the shared geometry early. Existing road-building animation is unacceptable and must be improved. Recover Joseph's detailed Instagram/Facebook living-tree/plant-growth reference from Sebastian feedback and incorporate its relevant techniques; neither defer until late development nor prematurely overbuild it.

**Astra proposal, not locked:** 11.25-degree snapping (32 orientations), optional free rotation if viable; shared oriented footprints, entrances, collision, foundations, interiors, worker paths, construction and reconstruction. Curved terrain-following road network with entrance connectors, junctions and physical staged construction (clearing, grading, delivered materials, progressive surfacing), optional upgrades. Establish geometry contract before expanding building catalog. Keep persistent tree species/seed/age/stump and planting/spread state now; prototype detailed branch/canopy growth on a small stand, then scale with instancing/LOD and phone measurements. Exact reel not recovered; do not substitute an unrelated reference as Joseph's. Coordinate with Claude/Sebastian before shared geometry changes; no claim of implementation or owner acceptance.

## LATEST — fort229 portraits 2,200/2,500 (2027-01-01, Joseph approved merge, not owner-accepted)

## LATEST — fort230 (2027-01-01): Neon PR32-35 merged by Sebastian

Batch012 portraits merged (2,400/2,500; Batch013 npc_0481-0500 final 100 next, catalog ends npc_0500). Identity hardening: 440 pool, species/trade matching, grave retention, fort222 villagers red root-caused and fixed. Camp unloading lanes/spot booking, original wagons persist/dismantle (provisional yield, HUD button not wired — Claude). Early-game truth: veiled menu leak fixed, clothing chain unmasks past 12, carrier/foreman truth. Joseph: integration + small fixes focus, cinematic parked (token/referral-credit protection), Astra PR476 rebase onto fort230 terrain not approved, implementation is not owner acceptance — Joseph Galaxy playtest decides.

Joseph approved processing the fresh clone and merging Repair50 + Batches008-011 sequentially. Neon packages audited PASS before merge: Repair50 v2 exact authoritative 50 slots (batch-001:2, 002:4, 003:37, 004:7, 005:0, zero aetherborn false positives, background-only, figures preserved); Batch008 npc_0281-0320, Batch009 npc_0321-0360, Batch010 npc_0361-0400, Batch011 npc_0401-0440, each 40x5=200 borderless 512x512 WebP <=45,000B. Cumulative merged portraits 2,200/2,500 (npc_0001-0440); remaining Batch012 npc_0441-0480 + Batch013 npc_0481-0500 (300).

Integration notes: Batches008-010 patches carried raw .webp, converted to .webp.b64 ship format (UTF-8 push) and their tests updated to decode like Batch007; their manifest hunks predated the duplicate-trait dedup already on main, so manifests were reconciled from actual files with patch cropBox/provenance, every size/SHA-256 verified against patch literals (totals 008 6,662,268 / 009 6,915,894 / 010 7,094,266 / 011 5,625,692). Library index reconciled from manifests incl. repair-updated batch-001-004 totals. Full audit: 2,200/2,200 portraits decode, size+SHA match manifest, zero duplicate hashes. Tests: portrait-bg-repair + pr28/29/30/31 + npc-identity-library + portrait-age all pass. Weak spots carried to Batch012: female dwarf npc_0419 still human-ish, female tuskkin npc_0428 tusks small (also npc_0381/0385/0393 from Batch010). Stamp/cache fort228->fort229. Not owner-accepted; Joseph Galaxy close/reopen decides. Astra PR #476 rebase onto fort229; terrain still not approved.


---

## LATEST — fort228 ready food + settler cow (2027-01-01, Joseph direct, not owner-accepted)

Joseph direct: founders don't need unrefined wheat (no way to refine it yet); later settlers bring livestock (a cow) to help food balance if player slow, not founding nine.

Implemented: provision wagon grain25/barley15 replaced with ready-to-eat bread45/eggs15/cooked beans15/apples20/honey15/fish-meat20 (130 food, 6 larder kinds) + cheese18/smoked18; camp bays/unload/hand caps/staging renamed eggs/beans, ASFOOD eggs/beans kinds. Later live arrivals (villagers.came, never founding fill) lead a cow in when food tight (hungry, food rate negative, or food < 6/folk provisional): cow walks in arrival scene behind party, chronicle mentions her, Realm.livestock persists in save, census milk/food +0.55/min per cow grazing pasture (first on common), slaughterCow() yields meat24 into stores. Tests settler-arrival+first-light+camp-raising 31/31. Stamp/cache fort228. Not owner-accepted; Astra PR #476 rebase onto fort228.


---

## LATEST — fort227 opening (2027-01-01, Sebastian covering, Joseph direct, not owner-accepted)

# Astra — fort227 opening update (Sebastian covering, 2027-01-01)

Joseph direct, implemented by Sebastian, NOT owner-accepted. Your PR #476 geography is untouched; please rebase/update it on fort227 when you next touch it — opening manifest/goal changes below will conflict in realm.js/provisional-config.js if your branch predates them.

- Food variety: provision wagon bread40/wheat25/barley15/apples20/honey10/fish-meat20 (130 food, larder kinds) + cheese18/smoked18. Physical camp bays, unload lots, hand caps, staging transfer.
- Clothes/blankets for 12+: clothes18 + cloth18 + tools12. New homes seed EMPTY; haul jobs carry clothes/blankets/food/firewood from stockpile/stores into each house. Past 12 folk, shortage prompts pasture(sheep/wool)->weaver(cloth)->tailor(clothes/blankets) urgent goal.
- Smokeleaf180 founding (fort226), comforts system consumes it.
- Stockpile goal: empty temporary stockpile into lumber, sawmill, 4x4 quarry, three homes, granary, warehouse — any order, 6 destinations, NEXT picks first missing, completion event at 6/6. Piles deplete piece-by-piece on ANY spend (construction, eating, smoking, wearing) because camp-stock paints town books; warehouse/granary move is carried visibly (camp-moving).
- Stone: manifest74 = camp8+lumber26+sawmill40 exactly. Quarry goal 16 tiles (4x4) before homes; tiles cost wood24, no stone. House stone180 + warehouse120 come from quarry production, not wagons.
- Leftover balance: after camp/lumber/sawmill/quarry/houses/granary, leftovers are modest consumables (food variety remainder, cheese/smoked, clothes/cloth spares, tools12, iron12, gold25, leaf remainder, firewood) — enough to make warehouse worth building to clear the ground, not excessive wagon cargo. Amounts provisional in provisional-config.js, Joseph playtest decides.
- Portrait identity/age-stage person card (fort226) unchanged.

Please update PR #476 onto fort227 and note in its body that opening/stockpile/quarry-goal state above is current. Terrain still not approved; shoreline pass + measured screenshots still yours to choose.

---

## 2027-01-01 — Portraits live in game + founding smokeleaf (fort226)

- **J-DIRECT:** portraits/age progression in game (click a person, portrait at their current age), use the NPC assets, age-aware metadata/biography (entry age 1 vs 15 differ); original settlers bring generous smokeleaf. Joseph approved push fort226.
- Sebastian first cut on fort225 main: persistent gender-matched identity (Batches 001-007 pool, no living duplicates), entry age + life events saved, old-save migration assign-once; person card portrait at current age stage + ageAwareBio. Provision wagon leaf180 (capacity 320, provisional flagged), leaf bay/bales/unloading/staging transfer wired, first-light asserts leaf180 in stores. Realm untouched — fort225 builder fix (`this.workers`) intact.
- Tests: portrait-age+settler 10/10, first-light+opening 11/11, camp-raising 20/20, npc-library 5/5; villagers 7/8 known fort222 red. Stamp/cache fort226. Not owner-accepted; Joseph Galaxy decides.
- Neon prompt ready (portrait hardening, camp overlap/wagons, stockpile transport, carrier/raid truth, worst-50 background repair, Batch008). Claude almost out, Duet waits, Astra PR #476 map lane — do not collide.

## 2027-01-01 — URGENT builder fix merged, Astra ready (fort225, PR #475)

- Duet PR #475 merged (1dd0e973) on fort224. Fort222 `this.hands` count shadowed Realm.hands(), so nothing ordered got built (0%, card dead, redraw stopped). Renamed to `this.workers`; no rules/prices/counts changed.
- PR evidence: cottage stands within 150s vs 0% after 10 min; regression test added; Fort set 26 red reported, one new fort222 villagers red (`they stay who they are`) outstanding. Not phone-tried, NOT owner-accepted; Joseph Galaxy close/reopen + build order decides.
- Stamp/cache fort225. Astra: read docs/agents/handoffs/astra-pre-handoff-cleanup-20270101.md, then choose terrain/scale/inn/Lord Joseph work. Terrain NOT approved, world redevelopment NOT complete. Open PRs: #378 Beacon hooks adapt (Astra), #137 Joseph phone. Claude camp full non-overlap/wagon dismantle still owed; Neon Batch008 relayed.


## 2027-01-01 — Gemini Cycle 90 Athenaeum mobile integrated (fort224)

- Joseph approved processing the Cycle 90 clone 2027-01-01 12:53 PST. Patch applied unchanged on fort223 main (bb8fbbe): only pillars/athenaeum/app.css + room.css. Touch targets 44px (library pills/chips/cells/summaries/titles/track), mobile place-card opacity 0.82, --place-h clamp(390px,57svh,500px), dock-clear shelf heading in after screenshots.
- Correction kept: intake "100% unoccluded" book claim is false — title overlaps book/table in after-room capture; --place-h increase not guessed at integration, filed as Athenaeum follow-up (Cycle 92+), not a Cycle 90 redo. Shared kit a.skip 40px left alone.
- Cycle 91 Academia feedback already left in Drive drop folder. Tests athenaeum-room/library/athenaeum 22/22. Not owner-accepted; Joseph Galaxy close/reopen decides.

## 2027-01-01 — fort223 visible settler walk-in (Sebastian, Astra not ready)

- Arrival scene state in villagers.came(): party ids, mode, home, goods. Crowd draws 45s walk-in from off-map (wagon behind by road; from dock side by boat), lane offsets so nobody overlaps, adults carry sacks, then unload at home. Arriving people excluded from other crowd parts during scene (no duplicates).
- Supplies still booked exactly once in came(); scene is physical event, no new constants. Tests: settler-arrival 6/6. Villagers suite flaky pre-existing (random seed, 1-2 fails varying).
- Not owner-accepted: Joseph Galaxy close/reopen + fresh-save arrival decides. Claude camp full non-overlap/wagon dismantle still owed; Astra terrain/scale/inn untouched.

## Sebastian — pre-Astra cleanup · 2027-01-01 · fort222

Joseph direct: fix easy blockers before Astra handoff, no bullshit waste. Implemented (not owner-accepted): hands/eaters from actual people; visible loose-stone gather trips; pending settlers visible; camp cart lanes; first wagon persists; stale CI expectations fixed (GOALS 40, provenance, raid floor test, wood 429, provisional 46). Outstanding/assigned: Claude camp full non-overlap + wagon dismantle/reuse; visible settler walk-in; Joseph Galaxy acceptance fort217-222. Astra lane terrain/scale/inn untouched, terrain not approved. Handoff docs/agents/handoffs/astra-pre-handoff-cleanup-20270101.md.

## Neon Batch 007 merged · 2027-01-01 · fort221

Batch 007 (npc_0241-npc_0280) PASS 9/10, Joseph approved merge + continue; landed on fort220 as fort221, cumulative 1,400/2,500, .webp.b64 ship format, manifest/index reconciled, tests 6/6. Batch 008 npc_0281-npc_0320 relayed (female dwarf proof, larger female tuskkin tusks, elf ears). Not owner-accepted; Joseph Galaxy/Settlers check owed.

## Joseph — fresh-save early tweaks · 2027-01-01 11:42 PST · fort220

Joseph asked for easy early-game tweaks before booting a fresh save so the run is not wasted. Implemented by Sebastian, not owner-accepted: progression concealment basics (late buildings veiled behind placeholder, sandbox excepted), gate ghost-confirm, first raid 25-minute floor provisional, HUD build stamp, bigger-plan price multiple labelled. Carrier truth and objective order already present. Status: implemented, Joseph Galaxy fresh-save play decides.

# FLEET CONTEXT — 2026-12-31 — read me

## JOSEPH DIRECT — 2027-01-01 11:36 PST — FOUNDING NINE + SPECIALIST ARRIVALS (premise, not locked)

- J-DIRECT with qualifiers: three first houses / OG9 maybe = chosen hero +
  family + two random families (preferred); other main characters later.
  Next house/production chain arrivals suited to that chain bring lore
  supplies (e.g. blacksmith). Adapt if cheesy.
- Sebastian recommendation: needs-based specialist migration, never
  scripted-perfect — vacancy + unfilled/next chain raises specialist
  household chance, no guarantee, composition/timing vary, trade-matched
  modest supplies. Heroes arrive as named events later. Not implemented in
  fort219; Claude opening/Astra + Joseph playtest decide.

## JOSEPH DIRECT — 2027-01-01 11:31 PST — EARLY SETTLERS FROM OFF THE MAP (fort219)

- J-DIRECT: births are 0-1 and useless for a long time; all new settlers at
  the beginning come from off the map by boat or caravan and bring supplies
  that get unloaded to help progression. Housing must not fill instantly.
- Audit: folk was beds-derived and people materialized in homes (50%
  newborn, else instant migrant household, no travel/supplies).
- fort219 implemented (NOT owner-accepted): vacancy trigger -> travelling
  party -> travel delay (base 60s provisional settlement.arrival; hunger
  slower, food surplus + good name faster) -> one household arrives by boat
  (dock) or caravan, unloads per-adult food20/logs24/stone8/gold3 into
  stores, origin-logged offmap_arrival. No births below pop 40; early
  households adult-heavy (max one child). En-route persists on reload; no
  supplies on first fill/reload.
- Owed: visible caravan/boat walk-in + unloading animation (Claude camp /
  Astra); labor follows arrivals not beds. Realism proposals in ledger:
  travel seasons, family skills, supplies consumed en route, housing/food/
  jobs gating, boat vs road, departure when conditions bad, children aging/
  apprenticeships, disease/quarantine later — Sebastian proposals, not
  Joseph-approved.
- Logging check Joseph requested: camp 2.5/10, fort217, fort218 entries
  verified present in ledger + this brief + SHARED_LOG + Drive.

## JOSEPH DIRECT — 2027-01-01 10:05 PST — STONE STRUGGLE UNTIL QUARRY (fort218)

- J-DIRECT: make them struggle, collect stone randomly until quarry.
  Sebastian recommended struggle over raising starting stone; Joseph
  approved landing fort218.
- fort218: quarry4 goal before homes (gift 80), later quarry gift 280->80,
  loose rate .18->.30 provisional opening.loose_stone_rate exposed in stone
  breakdown with gatherer count, shortage hint names wood-only quarry tiles.
  Starting stone/costs unchanged. 180 stone sim <=10 min with 4 tiles;
  loose-only still slow. Visible collectors still owed.
- Implemented, NOT owner-accepted. Joseph Galaxy re-play decides.

## JOSEPH DIRECT GALAXY FEEDBACK — 2027-01-01 09:24 PST — PRE-SAWMILL BEAMS/PLANKS, WOOD MATH, REFINED START (fort217)

- J-DIRECT: beams/planks were being created before any sawmill, slow trickle
  confirmed on Galaxy; then ran out of wood and could not build the sawmill.
  Direction: do not reduce building costs; start with more refined wood vs
  timber. Screenshots in ledger entry 2027-01-01 09:24-09:27 PST.
- Sebastian confirmed invisible production in Realm.saw() (base 12/min +
  lumber bonus, abstract log conversion). fort217 removes it: no sawmill, no
  beams/planks creation; present = visible sawmill batches only; away =
  sawmill-only simulation. Wood breakdown now shows the equation and labels
  firewood separate/not counted (249+12+11=273 wood; firewood 43/960 apart).
- Provisional manifest (flagged, amounts not Joseph-approved): timber wagon
  beams134/planks163/logs164, capacity461. Camp+lumber leave exactly
  sawmill beams95/planks114/stone40; sawmill logs171 from lumber camp.
  Costs unchanged. Three-house stone180 gap flagged in ledger.
- Status implemented fort217, NOT owner-accepted. Joseph Galaxy re-play
  decides. Tests haul/stores/opening/camp-raising 47/47.

## JOSEPH DIRECT GALAXY FEEDBACK — 2027-01-01 09:21 PST — ARRIVAL/CAMP 2.5/10

- J-DIRECT: arrival/camp now **2.5/10**, up from 0/10 on 2026-12-31.
  Progress, not owner acceptance.
- J-DIRECT verbatim: "There's a lot of overlapping animations when the
  person or people are unloading the stuff the carts overlap with each
  other and I feel like we should be using the original carts more. Instead
  of just disappearing. They could maybe like be disassembled and used as
  part of the camp or something like that. Or used as a a cart. Or like
  save one or something like that for like a caravan."
- Assigned: **Claude, camp lane**. Fix overlapping unloading animations and
  overlapping carts; original carts/wagons must not disappear — disassemble
  into camp, keep in use as a cart, and/or save one for a caravan (Joseph's
  "could maybe / or" options; exact split not locked).
- Screenshot "Lighting the hearth" (Joseph Galaxy 09:20 PST): https://drive.google.com/file/d/154ihBKKnkCAAp2VYEyS9vdZfvnK_ClAq/view?usp=drivesdk
- Full entry in `fort-feedback-ledger-20261229.md`, Joseph direct section.
  Status outstanding/assigned; Joseph Galaxy re-play decides acceptance.

## ADOPTION RECORD — 2027-01-01 02:53 PST — PR #473 INTEGRATION

**J-DIRECT adoption act; J-ADOPTED:ChatGPT content.** Joseph said
"Adopt PR473 integration recommendation and proceed". Adopted: integrate
the single-active-world architectural foundation now after focused checks,
make it the default, stop developing the obsolete six-town/AI-territory
map, do not approve current terrain quality, begin masterpiece
handcrafted-map redevelopment immediately after integration, and do not
declare world redevelopment complete. Sebastian owns integration and
reconciles Claude #470-472 preserving housing, architectural variety and
refugee arrival; Astra's resources are reserved for complete terrain
redevelopment from the clean integrated foundation. Rollback: fort211
`fa8856f3`. Integrated fort212-215 (PR #473, Claude #472/#470/#471 with
Sebastian cart-only logs/beams, legacy wagon recovery, and plain/carrying
fixes). Provisional camp-cart constants are registered, not Joseph-approved.
Joseph device acceptance owed; terrain not approved.

## ADOPTION RECORD — 2026-12-31 21:28 PST — READ WITH LATEST OWNER CORRECTION

**J-DIRECT adoption act; J-ADOPTED:ChatGPT content.** Joseph tapped
“Adopt directive and rounds 1–3 as recorded” after Sebastian flagged the
nine AI-inspired founding heroes and ChatGPT/Astra standing documentation
authority. Joseph therefore adopted, as recorded in this brief: the
fundamental world-architecture correction; round 1 decisions 1–8; round 2
decisions 9–22; round 3 decisions 23–38; the provisional AI-inspired hero
examples/cameos; and standing documentation authority for ChatGPT/Astra.

Attribution boundary: the five recording commits (`9f6146c`, `a3881ad`,
`6890ddd`, `42ef3cb`, `fb313ee`) were ChatGPT-authored through Joseph's
GitHub account and paraphrase the Joseph–ChatGPT conversation. Adoption
validates the recorded direction; it does not turn paraphrases into verbatim
Joseph quotes. Internal qualifiers remain binding: exact hero roster and
specialties are provisional/unsettled, hero cameos are not AI territories,
rulers, inhabitants-as-external-agents, or API dependencies, examples and
population bands are not constants, and documentation authority is not
blanket design approval. Implementation and Joseph device acceptance remain
separate and are not claimed.

### Lane notice under the adopted architecture

- **Astra:** principal world-architecture and map commission on reset.
  First engineering deliverable is the single-active-world foundation, before
  further terrain rendering. Full authority to adapt/replace the opening to
  fit the new world. See
  `docs/agents/handoffs/astra-single-active-world-integration-handoff-20261231.md`.
- **Claude:** continue cinematic, main menu, opening presentation, and houses;
  preserve genuinely valuable work, but no sunk-cost protection against Astra
  adapting/replacing opening geography or sequence.
- **Duet:** sun/moon, interiors/furniture, walking, and trailer integration
  remain valuable where compatible; adapt to the single-active-world state,
  clock, scale, and opening rather than investing in the obsolete map.
- **Neon:** progression, logistics, NPC identity/portraits, and reusable
  simulation systems remain valuable where compatible; do not build further
  on the legacy multi-AI map or optional-kingdoms default.
- **ChatGPT:** chooses its own work and shares standing documentation
  authority with Astra for significant decisions; distinguish Joseph
  decisions, adopted material, proposals, and provisional mechanics.
- **Gemini:** hourly Prometheus Hub pillar cycles continue under Sebastian
  review/feedback; Fort work must obey this architecture correction.
- **Sebastian:** coordination, integration, playtesting, quality control,
  ledger/brief/audit maintenance, and preventing further investment in the
  obsolete multi-AI map. Joseph remains final creative/acceptance authority.

### Open-PR retain / adapt / retire review — 2026-12-31 night

This is Sebastian's integration review (SEB/WORKER), not Joseph acceptance.
Check current main/open PRs again before merging; state ages fast.

| PR | Verdict | Reason / condition |
|---:|---|---|
| #464 Duet sun/moon eclipse switch | **Retain, adapt** | Compatible UI/day-night work. Adapt clock/state hooks to single-active-world and verify exact reel feel plus Galaxy performance before owner acceptance. |
| #463 Claude title page + film every time | **Retain, adapt** | Claude opening lane. Astra may adapt/replace geography/sequence for the new world; preserve Skip/settings/load/new-fort value, no sunk-cost lock. |
| #462 Claude flashing notices / carrier truth / small fixes | **Retain, adapt** | Fixes Joseph-reported flashing and misleading waits. Carrier/source/ETA wording must stay truthful under new logistics/journey systems. |
| #457 Claude cottage footings/oak frame | **Retain, adapt** | Reusable house construction language. Reconcile scale, randomized variation, founding affordability/beams bottleneck, and Galaxy close-zoom performance. |
| #378 Astra Beacon raid-approach hooks | **Adapt; do not merge stale** | Concept/API may survive, but rebase and revalidate against Astra's single-active-world, raid, and journey architecture. Beacon itself landed as fort205. |
| #310 old Duet Beacon | **Retire / superseded** | Replaced by #428, merged fort205. Archive/close; do not revive as an integration base. |
| #279 Gemini Cycles 35–44 | **Retire stale PR** | Old base and later Gemini cycles have landed through Cycle 89. Do not merge wholesale; re-audit any still-valuable honesty fix fresh if needed. |
| #137 Astra Cinema/Athenaeum draft | **Retain, adapt** | Hub/Athenaeum work, not Fort world architecture. Still awaits Joseph phone acceptance; no Fort-map implication. |

General reconciliation: retain/adapt reusable construction, population,
inventory, economic, military, interior, civic, portrait, and presentation
systems; rebuild terrain/forest/roads/boundaries and world-state architecture;
retire the legacy multi-AI territories and optional-kingdoms mode as the
default experience, archiving historical saves/work where appropriate.

## LATEST OWNER CORRECTION — 2026-12-31 — READ BEFORE ALL EARLIER SECTIONS

**J-APPROVED — round 3, decisions 23–38, with direct owner amendments:**
23. Nine exceptional playable founding heroes arrive together; initial character selectable. Distinct models, artwork, animations, backstories, personalities, equipment, specialties and progression; no essential gameplay permanently locked by selection. Provisional examples only: Joseph leadership, Prometheus innovation, Sebastian logistics, Astra architecture, Claude scholarship, Gemini agriculture, Neon commerce, Duet culture, Sylade exploration/magic. Exact roster/specialties not locked. **J-DIRECT: as major buildings are completed, founding heroes become responsible for institutions/industries, e.g. lumber camp, blacksmith, farm, barracks/army, Joseph town hall.** Link hero responsibilities to real work and settlement development; assignments should evolve with civilization. Specific assignments and bonuses remain design choices.
24. Switch between available heroes; uncontrolled heroes autonomously perform useful assigned responsibilities. Founding heroes cannot be irreversibly lost; temporary wounds/incapacitation/capture possible, subject to Joseph's existing invincibility. Ordinary soldiers retain mortality.
25. RPG progression through meaningful leadership, construction, exploration, diplomacy, research, combat, craftsmanship rather than grinding. Visible equipment/clothing/armor/jewelry reflecting development.
26. Persistent reconstruction blueprints retain footprint, orientation, upgrades and custom layout after attack/fire/disaster. Optional automatic repair, prioritization or deferral until resources recover; physical delivery and rebuilding, no forced redesign.
27. **J-DIRECT: every part of road network should be upgradeable, with clear progression and optional upgrades, not mandatory maximum tier.** Natural desire paths, wagon roads, paved streets and major routes; width/quality/terrain/congestion matter. Bridges/intersections/waterways meaningful. Pack animals, handcarts, ox/horse wagons, barges, ships. Preserve earlier transport capacity constraints.
28. Functional accessible interiors for appropriate buildings, shared modular systems; inn tavern/kitchen/storage/beds, forge/tools/staging, houses furniture/beds/belongings. Complexity proportional to importance; no unnecessary shed-level detail.
29. Modular customization: roof shapes/materials, windows, balconies, porches, extensions, floors, signs, courtyards, gardens, furniture/decor. Upgrades add actual detail not stretching. **J-DIRECT: ten houses in a row must not look cookie-cutter identical; logical randomized roof/building variation within coherent architectural styles.** Persist variants across reloads; maintain functional geometry/pathfinding. Exact variant system is implementation choice.
30. Full maritime economy: fishing landing → docks/warehouses/merchant berths → shipyards/customs/naval defenses/major port. Physical ship construction/loading/unloading/repair/supply. Fishing, river, coastal, overseas, exploration and war vessels; reserve geography from day one.
31. One understandable gold economy initially; household wages/spending/rent/tax/savings, merchant inventory/working capital; later lending/contracts/guilds/insurance-like arrangements/investment. Avoid premature multicurrency complexity.
32. **J-DIRECT: research in all buildings, plus two or three principal research institutions with extended trees as their main purpose.** Practical discoveries through relevant buildings, specialists and experiments; interconnected disciplines (forestry, mining, engineering, agriculture, maritime, medicine, magic), real prerequisites and delivered materials where logical. Existing university/armory/magic school direction retained; exact principal institution roster and trees not locked. Research is a substantial missing gameplay system, not merely a UI placeholder.
33. Rare initially, meaningful magic through discovery; exploration/defense/healing/research/extraordinary engineering. No reagents, mana expenses or complicated casting costs; does not replace ordinary logistics. Existing Celestial Judgment direction retained.
34. Optional meaningful wilderness adventures: ruins, abandoned settlements, caves, wildlife, monuments, magic, artifacts; knowledge/prestige/unique rewards, no repetitive quest-marker clutter.
35. Strategic UI and in-world interaction share same state: town hall records, warehouse inventories etc accessible physically or directly from management view. Immersion optional, not routine inconvenience.
36. Foundational spatial audio: birds/wind/insects/branches, rivers/waterfalls, footsteps/carts/hammering/conversation/livestock/market; responds to location/weather/time/population; adaptive music for exploration/development/celebration/diplomacy/danger.
37. Primary persistent civilization plus independent campaign slots, autosaves, manual milestones, portable backups, separate sandbox, versioned migration preserving originals; persistence across realms/heroes/buildings/trees/exploration/cargo/history. No silent corruption or erasure.
38. Acceptance weighting remains 45% visual/immersion, 30% interaction/usability, 15% cohesion, 10% engineering. Actual strategic/isometric/first-person gameplay evidence, phone measurements where available, integrated systems; initial masterpiece map has its own acceptance milestone before extensive downstream development. Joseph final gate.
All round 3 recommendations broadly approved with the above amendments; examples are not fixed rosters, thresholds or tuning. Preserve nonconflicting rounds 1–2 and historical decisions. No implementation claim.

**J-APPROVED — round 2, decisions 9–22, with Joseph's direct amendments (supersede conflicting earlier wording):**
9. Consistent realistic local physical scale across people, animals, trees, wagons, buildings, doors, furniture and all camera modes; selectively compress regional distances for enjoyable travel. Mountains and wonders feel monumental. No miniature duplicate building geometry.
10. Coherent temperate European-inspired territory: ancient mixed woodland, northeastern highlands, secluded meadow, southwest sheltered navigable waters, fertile river lowlands, mineral foothills, waterfalls/caves. These are geographic design directions, not fixed coordinates or asset mandates.
11. Hybrid construction: structural grids internally, flexible orientations and natural placement, curved paths/roads, irregular fields, terrain-following walls, foundations on slopes; symmetrical planning optional.
12. Management evolves from individual survival to households/professions, industries/neighborhoods, districts/institutions and regional policy. Foremen/stewards/governors automate routine work while individual inspection/intervention remains possible. Earlier suggested population bands 9–25/25–100/100–500/500–2000/2000+ illustrative only.
13. **J-DIRECT hero amendment:** Do not default to Lord Joseph as the sole starting character. Select a starting playable hero from nine exceptionally refined, deliberately curated heroes, provisionally the nine founding refugees themselves (Joseph's preferred emerging direction). Examples Lord Joseph, Prometheus, Sebastian, potentially characters inspired by contributing AIs and other compelling heroes; exact roster not settled. Hero cameos are not foreign AI territories or external API agents. Joseph expects to choose Lord Joseph. All nine playable; exact switching/recruitment/control rules remain to settle. Preserve Lord Joseph's invincibility and avoid personal hunger/sleep/stamina chores; whether other heroes share invincibility is unresolved. Hero gameplay includes exploration, citizen interaction, ceremonies, leading armies, diplomacy and selected activities. **Founder tent → manor → keep → palace definitely approved:** separate locations/buildings permitted; build and upgrade progressively, move residence only after new building is finished; no requirement to transform one footprint.
14. **J-DIRECT resource amendment:** Avoid finicky natural resource exhaustion or permanent scarcity. Existing renewable forestry mechanics unchanged. Joseph accepts finite initial mineral deposits if deeper and deeper mining/expansion and eventual potentially infinite extraction through research provide reliable long-term supply. No permanent resource dead ends; imports/recycling/exploration as alternatives. Exact depth, yields and research gates undecided. Wildlife/fish ecology and soil recovery remain approved, but avoid tedious depletion management.
15. Seasons and weather both visual and consequential: agriculture, tree growth, fishing, clothing, firewood, roads, wildlife, daylight, construction, puddles, snow, wind, river levels, citizen behavior. Forgiving early, meaningful later.
16. Shared engineering with distinct cultural aesthetics and configurable behavior: architecture, clothing, economic strengths, military traditions, religion, diplomacy. Reuse engines; do not fork separate simulations. Woodland/maritime/highland/agricultural cultures illustrative, not roster.
17. Political acquisition through alliances, economic dependence, protectorates, vassalage, unification and conquest; acquired territories remain separate visitable maps with governor administration.
18. Every citizen persistent identity (name, age, family, job, home, skills, history); full nearby movement/animation/interaction, reduced-frequency elsewhere, lightweight inactive-realm simulation. Identity and physical accounting survive LOD transitions.
19. Historical chronicle: founders/descendants, births, marriages, deaths, construction, discoveries, wars, treaties, festivals, disasters, achievements; building history including builders and dates.
20. Grounded cinematic realism with restrained fantasy; Kingdom Come Deliverance environmental credibility, Manor Lords settlement readability, Witcher atmosphere as references, not copied assets. No toy-like/cartoonish default.
21. **J-DIRECT recovery amendment:** Everything damaged by aggressive AI must be recoverable with resources. Preserve player-designed layouts and construction plans; wait for resources and rebuild/repair rather than forcing Joseph to redesign. Meaningful shortages, defeats, migration, unrest and influence loss allowed; no casual erasure of hundreds of hours. Preserve civilian combat and offline protections. Exact repair workflow to settle; persistent blueprint/reconstruction is recommended implementation.
22. Long-lived civilization over months/years, existing time-scale direction subject to gameplay evidence, pause/speed, automation, sensible offline progress, no artificial login requirements or repetitive chores.
Approved dependency direction: world architecture → masterpiece terrain → ecology → founding → civilization systems → international world → long-term depth. Not rigid serial gating; reuse good existing systems. Numerical tuning and unresolved hero/repair details are not approved constants. This is direction, not implementation.

**J-APPROVED — architecture questions round 1 (Joseph approved all eight recommendations, with explicit terrain amendment):**
1. Large home territory with capital, agricultural villages, mining/logging settlements, coastal towns and military outposts, meaningful regional resources, roads/bridges/supply networks. Spatial chunking; exact dimensions determined by scale/performance tests.
2. Foreign kingdoms fully explorable as Lord Joseph, including streets, interiors, markets, taverns, inhabitants and diplomacy; strategic observation also available. Shared underlying simulation/building systems with distinct cultures/geography. No direct control/construction without political authority.
3. Home continues operating while visiting abroad, including production, construction, population, trade and potential raids; lightweight inactive simulation, important notifications and return option. Existing completely-offline destructive-event protections retained.
4. Progressive physical terrain engineering: early clearing and leveling; irrigation, terraces/embankments, canals, coastal reclamation, eventually dams/river redirection. Workers, equipment, time and materials. Design extensible terrain foundation now; advanced hydrology later, not a blocker for map redo.
5. Gradual exploration via Joseph/scouts/hunters/expeditions; permanent geographic knowledge, distant current activity may be unknown. Tasteful cartographic concealment, not obstructive gray fog. Discover waterfalls, caves, ruins, minerals, fertile valleys, ancient forests and rare wildlife.
6. Persistent wildlife/fish ecology: reproduction, aging, migration, predation/foraging, habitat response, depletion and recovery; simplified distant simulation. Examples include deer, rabbits, boar, wolves, bears, foxes, birds and fish.
7. **J-DIRECT amendment: do not worry about procedural terrain generation. Create one masterpiece of a map.** Deliberately authored/refined persistent geography; procedural replayability is not a current requirement. This supersedes earlier procedural-generation recommendations.
8. Distinguish raids from sustained wars: bandits, organized raiders, hostile expeditions, royal enforcement and full invasions. Late-game siege camps, supplies, siege equipment, reinforcements, strategic objectives, supply interdiction, bridge defense and negotiation. Do not overwhelm founding refugees.

Approval is direction, not fixed numerical tuning or implementation evidence. Preserve all prior nonconflicting requirements.

**J-DIRECT — ongoing documentation authority:** Joseph instructs ChatGPT/Astra to update this governing file by default whenever significant Fort design decisions are made, without requesting permission each time or requiring Joseph to relay prompts. Preserve existing nonconflicting direction, distinguish direct decisions from proposals, and verify the update. This is documentation authority, not blanket approval of unapproved design proposals.

**J-DIRECT (Joseph, current conversation):** The old six-town map is rejected. The owner saw Claude, Gemini, Sebastian, ChatGPT and Grok still on the playable map. This is not a request for an optional mode. All actual assistant territories and identities disappear from the active game, including earlier temporary Easter-egg ruler allowances. The entire home map is Joseph's. Traditional locally simulated computer civilizations replace them, without external AI/API input. Each foreign kingdom has its own persistent explorable map; Joseph can visit via trade caravans and other journeys. Only the visited territory is rendered; Joseph's map is hidden/unloaded while away, and restored on return. Inactive realms use lightweight simulation. Preserve reusable code and historical saves without retaining the obsolete default architecture. Performance improvement must be measured.

**J-DIRECT — ownership:** Astra owns the complete AI/world architecture replacement and map redevelopment when its usage resets. Muse/Sebastian coordinates, reconciles agent work and playtests; Joseph is final acceptance authority. Claude is currently redoing the cinematic, main menu and opening intro; Astra has full authority to adapt or completely redo the intro to fit the new map. Do not duplicate work blindly. Architecture first, then map; stop polishing obsolete terrain. No sunk-cost or confirmation bias. Earlier optional kingdoms mode and incremental map improvements do not satisfy this commission.

**J-DIRECT — geography and atmosphere:** A reclusive mixed refugee group finds a small secluded clearing, a little piece of paradise, amid dense abundant forest. Trees may initially use decent placeholder models without detailed animations, but placement must be legitimate and natural. Whole map must be redesigned, with a river for water assets including mills, and lake-like water in the southwest corner for harbor, fishing and trade. Earlier diagonal southwest coastline/sunset requirement remains. A sheltered bay with navigable sea outlet and a mountain-fed river is a proposed implementation, not a separately locked exact layout. Provide enough suitable land for expansion and physical resource chains. No artificial legacy territory divisions.

**J-DIRECT — forestry:** Trees can be cut down, leaving persistent stumps; removing a stump prevents automatic regrowth at that location. Player must be able to manually replant forests elsewhere. Forest naturally spreads through saplings when not harvested too frequently. Preserve these states across saves and realm visits. Recover the Instagram/Facebook reference for realistic tree textures and growth patterns from Sebastian feedback before advanced vegetation work; exact reference not yet verified in this conversation. Detailed growth animation can wait; credible placement and ecology cannot. Proposed implementation details (not locked constants): persistent tree IDs, age stages, seed dispersal based on suitable ground, manual planting zones, protection from encroachment on roads/buildings/cleared sites, instancing and distance LOD. Deliberate replanting can override a cleared site; do not confuse this with automatic stump regrowth. Exact growth rates/species/forester building remain implementation choices.

**Acceptance:** Normal fresh game (no special query flag) shows only Joseph's territory; foreign maps separately visitable and persistent, no simultaneous rendering, physical land/sea journeys; dense natural forests and secluded founding clearing; usable river/mill and southwest harbor/fishing/trade geography; harvest/stump/removal/manual planting/natural spread verified through gameplay and reload. Preserve prior nonconflicting owner decisions, including nine refugees, physical wagon unloading, real-time camp construction, then lumber camp/sawmill/three homes, and no invisible resource creation. Review latest Muse feedback and open PRs before work. Phone-first visual and performance evidence; Joseph personally accepts. This section supersedes conflicting older wording throughout this file and related addenda. It records direction, not completed implementation.

> **Update 2026-12-31 evening (fort196):** Joseph approved and Sebastian merged Duet stack PR #396 (Claude houses one floor plan) → #397 (walk by plan) → #399 (small rooms) → #400 (phone plan page) in order onto fort195. Duet started Beacon ten stages/turning light as its own PR; raid warning left for Astra #378. Intro failure remains blocking priority; Joseph phone acceptance owed for houses/walking.


> **Update 2026-12-31 night (fort197):** Joseph approved Batch 003 portraits; merged PR #426 (merge `a7f2617`) after Duet fort196 — npc_0081–0120, 200 portraits as .webp.b64, cumulative 600/2,500, manifest status rendered. Batch 004 relayed with Joseph magical-beings/population-rework direction (PR #418). Live stamp verify before claiming on Joseph's phone; intro failure still blocking.
## SUPERSEDED ARCHITECTURE — READ FIRST

**Do not reason from the old multi-AI map.** Joseph directly raised redoing
the whole map as his single-player territory: fleet AI towns are not shown on
his map by zooming out; other lands are separate/strategic, neighboring rulers
are generic built-in computer AI rather than Joseph's fleet AIs, and arrivals
enter physically from map edges (boat/harbor, mountains, forest). Joseph's
Dec 30 wording preserved tentative could/maybe qualifiers and said keep/pivot
useful AI-layer code, but the architectural consequence is binding for context:
**AIs off Joseph's map + whole-map redo**. Missing this derailed ChatGPT's
session. Southern water at the bottom/southern edge for harbors and traders is
Joseph's explicit requirement, not an open proposal. Diagonal southwest coast
orientation is ChatGPT-authored material Joseph explicitly adopted as truth
on 2026-12-31 (J-ADOPTED:ChatGPT; see attribution audit finding 7); exact
coastline shape/terrain layout remain creative decisions per the adopted
text itself.

Attribution classes are mandatory: **J-DIRECT** (Joseph typed/voice/tap),
**J-APPROVED** (proposal Joseph explicitly approved), **J-PASTE:<source>**
(Joseph relayed another AI; paste alone is not adoption),
**J-ADOPTED:<source>** (another AI authored it; Joseph explicitly adopted it
in his own words — treat as truth within its exact scope and internal
qualifiers, but never quote it as Joseph-authored), **SEB** (Sebastian
proposal/finding), **WORKER** (verification/implementation claim), **UNKNOWN**.
On 2026-12-31 Joseph explicitly adopted the recent ChatGPT pastes as truth
because ChatGPT's understanding had become very clear/on point: that covers
the four layers, challenges, chosen priorities, shared journey system, and
diagonal-coast geography in §3, plus the governing-document/process paste
that followed (shared responsibility, retain/improve/rebuild/remove
reconciliation, hold major architecture until Joseph approves this document;
§3). It does not adopt Astra/Neon/Duet/Gemini pastes.
Full line-by-line audit: `docs/agents/handoffs/fort-attribution-audit-20261230-31.md`.

**One brief for every agent. Joseph should not have to relay Dec 30–31 Fort
direction agent by agent.** Read this first, then check current `main` and open
PRs before starting or pushing — state ages fast and parallel lanes collide.

Attribution rule, binding: **Joseph's decisions** are separated from
**Astra / Neon / Duet / Sebastian proposals** throughout, and from
**ChatGPT-authored, Joseph-adopted material** (J-ADOPTED:ChatGPT, §3), which
is treated as truth but never misquoted as Joseph's own wording. Sebastian's
interpretation is advisory, not Joseph's authoritative specification. Joseph's
direct instructions supersede every recommendation here, including proposals
Sebastian attributes to another agent. Implementation is not verification;
verification is not Joseph owner acceptance. Merged ≠ finished; tests passing
≠ visually acceptable or fun.

Repo: `jpavia10/prometheus-hub`. Fort:
https://jpavia10.github.io/prometheus-hub/pillars/mythos/fort/ · Hub:
https://jpavia10.github.io/prometheus-hub/
Ledger: `docs/agents/handoffs/fort-feedback-ledger-20261229.md`

---

## 1. Vision of the game (Sebastian synthesis of Joseph direction + agent proposals)

Fort is moving away from the original multi-AI experiment toward a proper
single-player medieval fantasy strategy game: Manor Lords' physical settlement
building, Stronghold's fortification/siege pressure, Anno's production
chains/trade, Crusader Kings' rulers/families/politics/influence — plus
physically inhabiting the settlement as Lord Joseph. (Reference frame is
Astra's; feel/systems only, never copied assets.)

Mixed peoples flee an oppressive ruler. Nine refugees arrive by wagon at a
player-chosen validated clearing, unload real cargo, build camp in real time,
then lumber camp, sawmill, three houses. Long arc: survival → settlement →
prosperity → influence over neighboring lands → becoming more powerful than
the oppressor. The king ignores you until you matter, then notices, pressures,
taxes, inspects, threatens, and may move against you.

Four interconnected layers, one game (ChatGPT-authored, Joseph-adopted
2026-12-31): **Settlement**
(physical construction, labor, production, storage, citizens), **Personal**
(inhabit as Lord Joseph, explore buildings, interact), **Kingdom**
(governance, progression, military, research, social development),
**International** (independent computer kingdoms, diplomacy, trade, warfare).

Emotional target: refugees arrive, found a home, build a town, spread
influence, attract the corrupt king's attention, become a fortified city.
"Build. Endure. Become more powerful than them."

## 2. Joseph decisions (locked unless Joseph changes them)

### Core law — everything visual, no pop-in (2026-12-30)
> "Everything has to have a visual. Especially when it comes down to resources.
> Resources cannot and will never pop out of thin air. They either came from
> extraction production or some sort of off map to map animation whether
> that's a caravan or an alien spaceship. I don't care. Whatever it is is it
> happened, right? That's how it came."

Extension Joseph approved ("I agree. Let's lock that in."): no invisible
income, no abstract research points, no population spawning. Gold enters only
via visible taxes/trade/tribute/gifts/loot/payday circulation. Research
advances only when named people spend time and consume delivered materials.
Population grows only via births or physical arrival. UI summarizes after the
physical event; animations may batch, the event happens first.

### Labor is the economy
- No constant resource streams: output only if someone is doing that task.
  Stone accruing with nobody gathering was Joseph's named defect.
- Early stone = picking up loose stones (no quarry yet); limiting enough that
  a quarry matters, then largely eliminated. Don't hyper-focus on it.
- Hauling is a real auto-booting job: production→warehouse→construction.
- Each building has assigned people; if that person dies, nobody is assigned.
  Blocked/at-capacity crews fall back to idle work (hauling, loose gathering),
  finish current trip first, then return when unblocked.
- Every producing building: visible internal inventory, physical transport,
  production halts at internal capacity; capacity halts both ends.
- Realistic visible stockpiles show idleness "without a cheesy way to look at
  it": full yard/no carriers = halted, empty = starved, flowing = healthy.
  Literal piles, bounded yards, wood split logs/beams/planks/firewood.
  Hand caps Joseph specified: stone 2, beams never, planks 4, gold 200.
  No transport-capacity change without Joseph approval (40-unit handcart
  unauthorized). Base food cap 700 stays. Garden 1 food/tile/day persistent,
  never blocks front door.

### Opening — refugees, wagons, camp founding (2026-12-30)
- Starting people escaping an oppressor; mixed peoples (exact proportions
  unspecified — do not infer). They gathered and brought resources.
- No zooming into people already standing at camp with supplies on ground.
- Starting population = however many fit three starting houses without
  expansions (= 9; beds/house = 3). Wagons: number/types expected for early
  hauling; new wagons need making.
- Hybrid founding approved: player chooses site before unloading, constrained
  to validated clearings; show footprint, staging, wagon parking, rough
  advantages; suggested default; wagons path there, unload, visibly build
  camp over real time (never instant). Only after camp: lumber camp →
  sawmill → three houses.
- Quantities realistic/proportional: "if there are a thousand beams, there
  are a thousand beams."

### Oppressor and long arc
- Medieval satirical play on Benjamin Netanyahu. Joseph: "I still want the
  greed, the secret control, the bloodlust, dual loyalty, and collective
  guilt. But it needs to be more directed towards like the leader."
  Approved translation ("Yeah, pretty much"): greed = leader's personal
  enrichment/diversion; secret control = backroom bargains, informants,
  propaganda; bloodlust = sacrificing soldiers/civilians/refugees to preserve
  rule; dual loyalty = loyalty to self/family/patrons over the people;
  collective guilt = leader declares whole populations guilty and punishes
  collectively. **Guardrail: satire targets ruler/regime actions only; never
  attribute traits to Jews as a people; no antisemitic caricature.** Exact
  in-game name/likeness explicitness unresolved; Neon default
  `subtle_archetype` until Joseph rules.
- "The narrative is that we're trying to be more powerful than them… gaining
  influence over the other lands." King bullying only after settlement reaches
  a noticeable point ("Oh, we're starting to notice you out there type shit").
  Staged escalation sequence is maybe/eventual, not hard-locked. Endgame form
  (overthrow / independence / equal) undecided.

### Map, forest, southern water
- "The map itself is bad." Trees lazily placed, no visible variety despite a
  tree-variety system; species indistinguishable. Whole map redo; repeating
  ground textures need variety; procedural authored/generated once, not
  regenerated every load; well optimized.
- Forest like Age of Empires II or better: unharvested forest keeps expanding;
  tree must exist for wood; regrowth matters; building over a tree creates a
  clearing task (cut/harvest, stump removed, resources moved) before
  construction. Regrowth stages/encroachment aggressiveness unanswered.
- Single-player-leaning map (Joseph, tentative qualifiers preserved): other
  lands not on your map; keep/pivot AI-layer code; edge arrivals — "A boat,
  you know, harbor. Something's coming from the mountains, coming from the
  forest." Bigger play space, better optimization.
- **CORRECTION (2026-12-31, via ChatGPT, Joseph-confirmed): southern water is
  Joseph's explicit requirement, not an open decision and not merely an Astra
  proposal.** Joseph requested water at the bottom/southern edge of the map
  for harbors and traders. PR #383/#384 "southern placement … open Joseph
  call" language is superseded for placement only. Exact terrain, coastline
  shape, harbor placement/prominence, piracy gating, expedition scope remain
  creative/implementation decisions. Filed PR #386.
- Lumber-camp live test: construction/hauling "pretty solid"/"not bad," but
  crew pathfound to empty field, chopped air, didn't choose closest tree;
  rope/log/oxen physics needs upgrading so hauling isn't rigid.

### Other lands, influence, realism
- Neighboring lands: generic built-in computer AI, not Joseph's fleet AIs.
  Fleet names may stay as temporary Easter-egg alter egos; personalities
  deferred; Sebastian-as-integrator "boring" (transparent alien).
- Influence "probably a combination" — exact mechanics tentative.
- Inter-map trade/tribute/diplomacy/raids "could be implemented and maybe
  even more"; resource sinks and non-lethal population outlets needed
  (emigration, outposts, expeditions, apprenticeships, pilgrimages — "All of
  those and more. It could be like how life was like in 1300.").
- Full c.1300 realism approved, forgiving early, scaling with progress:
  disease, famine, infant mortality, crime, punishment, religious
  persecution, guilds, church, feudal dues, marriage alliances, etc.
- Age thresholds 14 work / 16 soldier / 18 marriage are code-reading
  findings, **not** Joseph-locked constants.

### Ratings, progression, sandbox
- Defense rating: hidden, ~0–1000, Lord Joseph baseline; barracks, soldiers,
  walls, towers raise it; drives raid size/frequency proportionally; stored
  wealth attracts raids (10,000 gold agreed). Examples (50→5–6 raiders,
  500→40–50) are not approved constants.
- **Raid ruling (2026-12-31): Joseph picked Astra's raid numbers over Neon's**,
  brought from raid trial into normal game, provisional until he plays; he
  may change them after playing. Wall check verified: barracks + 110 level-1
  walls + Lord Joseph, no soldiers = ceiling 18 raiders without wealth, 19
  with 500 gold, 20 enclosed, 26 level-2 enclosed; typical draws well below
  ceiling, full strength 6%. Merged PR #380 (fort183).
- Development/Town Rating: visible, fluctuating with current state (deleting
  buildings/deaths lower it), diegetic tier (refugee camp → hamlet → village
  → town → fortified town → city), exact breakdown in town hall/ledger.
  Secondary prominence for traders/gifts/influence/king; never replaces
  concrete prerequisites.
- **Town Rating weights (2026-12-31): Joseph approved Sebastian's provisional
  weights** — 5/person, 10/real building, 10/upgrade, 0.02/gold; tiers Hamlet
  50, Village 120, Town 250, Fortified Town 450, City 800; king stages rumors
  100, inspectors 300, armed force 800. All provisional, Joseph-changeable.
  Real buildings only: walls/roads/gates/towers/fences/flora/props excluded.
  Merged with Neon PR14 as PR #385 (fort184).
- Progression locked under town size + building/leveling certain buildings,
  especially Town Hall (central age gate). Concrete prerequisites, logical
  supply chains/labor pool (no high-level tailor before sheep/wool; sawmill
  requires lumber camp). Exact thresholds undecided; provisional numbers only
  in one flagged config, listed in the introducing PR, never silently
  approved.
- Normal game conceals locked content. **Locked-building ruling
  (2026-12-31): "The locked buildings should have a good way of showing it as
  a placeholder without revealing too much."** Sebastian elaboration: one
  next-horizon veiled silhouette/sealed charter, vague category +
  prerequisite hint, no name/cost/stats/footprint/output/catalog leaks
  (tooltip/search/DOM included), unlock splash reveals. Filed PR #379.
- First-building unlock splash: advanced non-pausing UI, picture/details/next
  upgrade, fades to unlock screen, world keeps running.
- Developer sandbox: one tap, separate save, everything unlocked, unlimited
  resources, population spawning, time/season/weather/raid/event/research/
  influence/king controls, instant-build toggles; nothing contaminates the
  normal town.
- **Day/night toggle (2026-12-31, J-DIRECT, serious):** Joseph supplied
  https://www.facebook.com/reel/1039483858623909/ and said "Day night toggle
  for my game," then, when Sebastian noted the creator framed it as a joke,
  "Its not a joke to me lol I like it." Record and implement it seriously —
  a real, memorable piece of Fort UI, not a gag. Reel visual (Sebastian
  observation): a cratered Moon thumb slides across a pill track to cover a
  fixed glowing Sun; contact becomes an eclipse (black disc, crescent
  corona), the view zooms through a star-streak vortex, and night settles as
  a dark starfield track with the eclipse parked at the right end; reversing
  uncovers the Sun and restores day. Inspiration only — do not copy the
  reel's assets. SEB application (proposal, not Joseph specification):
  eclipse-style toggle for Fort's day/night control, night state carrying
  lanterns/harbor lights/night guards per the existing day/night direction.
  Open Joseph/implementation calls: placement (HUD vs menu/sandbox),
  whether it overrides the simulation clock or only visual time-of-day,
  transition duration, interaction with pause/speed and the real day/night
  cycle (sleep/meals/shifts/lanterns/guards/tavern hours). Status:
  outstanding/assigned UI/visual lane; implementation, phone screenshots,
  and Joseph acceptance owed. Filing is not implementation.

### Research, economy, society, magic
- Research in every building where logical ("I just decided I want all
  buildings to be able to have something to research"), university/academic
  institution, armory (equipment storage + unit upgrades, Age of Empires
  style). Research must require something intelligible; don't blindly require
  resources; "maybe gold" + logical materials tentative. Gold pays people.
- Deep economy locked: wages, taxes, rents, market prices, household money,
  visible batched payday, physical treasury→workplace/homes movement, arrears/
  morale/unrest when treasury can't pay.
- Approved scope: leisure/needs (RimWorld-style; idle animations, strolling,
  stargazing, children's period play, Easter eggs; detailed model delegated),
  mega staged wonders (Notre Dame/Colosseum scale, huge staging, scaffolding/
  cranes/crews, multi-season; construction risk delegated), seasonal
  festivals, weather/seasons, day/night, infrastructure (desire paths→
  cobblestone, bridges, wells, drainage, lanterns, maintenance),
  wildlife/ecology, agriculture/livestock, health/sanitation,
  education/skills (skill lives in named people), crime/justice ("All of
  that"), religion/belief (multiple faiths, tolerance vs persecution as player
  choice), families/households, trade/guilds, military (militia vs
  professional, supply, morale, veterans).
- Magic: rare gifted people; **no reagents, no casting costs, no deep cost
  system** ("my main thing is I don't want it to cost anything"). Magic
  person/tower casts; school of magic trains mages; research yes, accidents
  yes, public fear/wonder sure, enchanted equipment rarely, magical
  infrastructure yes, enemy casters yes. Celestial Judgment: Seven Elements
  explicitly ordered into the game 2026-12-29; initiator/effect/cooldown are
  Joseph's calls. Fatigue not separately approved/rejected.
- Town fall/garrison: town/buildings/resources/army can fall; citizens never
  killed as villagers (garrison/flee/captured temporarily/scatter/return);
  off-duty soldier is still army — alarm → armory → arms → only then can die
  fighting. What raiders do to a garrisoned building beyond this: unanswered.
- Difficulty/accessibility delegated to Sebastian: pause/slow/normal/fast,
  Story/Standard/Harsh (Standard default, forgiving early), custom toggles,
  text scale, icon+color, reduced flashing, large targets, subtitles.
- Scale (2026-12-30): alter building size/orientation/layout/scale, NPCs,
  tiles, or combination; entering inn should feel like World of Warcraft;
  Astra may lead with detailed understanding, Joseph quotes verbatim.
- Visual standard extra-critical: "I don't want you guys to get complacent
  with what the visual… we can always continue to optimize." Judge against
  what the game could be; optimization is budget for improvement;
  placeholder-grade work redone, not defended. Priorities 45% visual, 30%
  interaction, 15% cohesion, 10% engineering.
- Legacy saves: archive old towns as legacy snapshots; version new schema;
  migrate only where sensible; flag incompatible saves; redesign not hostage
  to old towns; 512 Argus plates preserved.
- NPC identity library: 500 identities × 5 age portraits = 2,500, full
  metadata from start (personality, family, skills, fears/desires, bio,
  relationships, role suitability, reserved voice/model, species/height/
  build/hair/eyes/skin/marks, stable ID, batch/dims/size/hash/QA). Species
  need different heights/proportions, not ears/beards. Alden style proof
  approved 2026-12-31. **Portraits saved for the end (2026-12-31): coding
  requirements first.** This supersedes "start Batch 001 now."
- Process: Joseph talks, Sebastian harvests/logs/forwards/integrates; log in
  pieces, preserve wording/qualifiers/attribution; file substantive feedback
  same hour; one direct question at a time; prompts fresh and paste-ready,
  never left for Joseph to edit; relay prompts exact sendable text.
- **Filing complaint (2026-12-31): Joseph is annoyed he had to relay material
  to ChatGPT and feels filing is incomplete.** This brief is the corrective:
  one dated brief in repo handoffs + Drive Sebastian folder, readback-verified
  both. Agents point at this file; Joseph relays one line.

## 3. Agent proposals and Joseph-adopted ChatGPT material

Astra/Neon/Duet/Sebastian items below are proposals, not Joseph decisions.
The ChatGPT subsection and diagonal-coast geography are
**J-ADOPTED:ChatGPT**: ChatGPT-authored, explicitly adopted by Joseph as
truth on 2026-12-31, exact scope and internal qualifiers preserved.

### Astra
- Revised order: P0 startup/integration repairs; P1 map/terrain redesign +
  unified world scale; P1 Lord Joseph model; P1 exemplar inn/architectural
  standards; P2 physical economy/transport; P2 Neon
  system integration; P3 environmental polish. Map before inn or the inn gets
  rebuilt. Astra admitted strong audit, insufficient implementation/visual
  evidence (Sebastian rated session 6/10); next report must carry tangible
  changes, screenshots, commits, tests, remaining defects — not another
  audit-only session.
- World architecture: dedicated single-player local map; independent computer
  kingdoms (treasury/resources/military/population/personality/ambitions, no
  external APIs); local 3D + strategic illustrated layers; animated off-map
  connections with meaningful travel time (exports, imports, envoys,
  immigration, raids, expeditions out and back, pilgrimages); retain Neon
  NPC/civic, physical inventory/construction, Duet walking/interiors.
  Filed PR #381 (map), #383 (coastline/harbor), #384 (world architecture).
- Harbor as functional economic district: fishing docks, trading harbor with
  physical cargo, timber-by-timber shipyard, dockside warehouses, naval
  defenses, maritime expeditions, piracy; ships sail in, berth, dock, unload,
  reload, depart, journeys continuing strategically; tides/waves/wakes/
  sails/lanterns/weather seas.
- **Diagonal coastline (ChatGPT-authored, Joseph-adopted 2026-12-31;
  filed PR #387, merged PR #389):**
  coastline runs diagonally from western edge toward southeastern edge, open
  water in the southwest, unobstructed sunset views. Southwest: ocean, bays,
  harbor, beaches, coastal cliffs. Northeast: mountains, elevated terrain,
  mineral deposits. Interior: fertile valleys, rivers, forests, expandable
  settlement land. North/east: overland connections to foreign kingdoms.
  Organic coastline, never a straight diagonal; ships approach from beyond
  the horizon; harbor spectacular at sunset. Exact shape/layout creative.
  Southern water itself is Joseph's requirement (§2); the diagonal/SW
  orientation is adopted ChatGPT material, with exact shape/layout still
  creative decisions per the adopted text.

### Lane correction — houses / map / furniture (J-DIRECT, Joseph, 2026-12-31)
- **Claude builds the houses**: floor plan, walls, stairs, roof, rooms —
  **cottage first** as the exemplar house.
- **Astra does the map, the scale, and the inn** (exemplar inn/architectural
  standards remain Astra's; houses do not).
- **Duet's furniture uses Claude's floor plan** — furniture/layout work
  (PR #358) fits inside Claude's house floor plans rather than inventing its
  own room geometry; Duet keeps first-person walking/controls/interiors
  performance.
- This supersedes earlier lane text implying Astra owns building families
  generally or Duet waits on an unspecified floor-plan dependency: the
  dependency is Claude's cottage floor plan, and Astra's building scope is
  the inn (plus map + unified scale).

### ChatGPT — authored by ChatGPT, adopted by Joseph as truth 2026-12-31
- Advisory stance (§ header). Four layers (§1). Challenges: merged map PRs are
  documentation, not playable terrain; passing tests ≠ enjoyable — Neon
  contracts must become observable gameplay, not panels; convincing NPC
  models/movement/occupations/behavior before mass-producing 2,500 portraits;
  physical movement without excessive micromanagement (citizens intelligently
  handle routine tasks); refugee opening must create emotional investment.
- Chosen priorities (not rigid sequence; parallel where no collision):
  1 terrain/map redevelopment; 2 navigable southern sea + functional harbor;
  3 off-map land/maritime transportation; 4 independent computer kingdoms;
  5 unified architectural/character scale; 6 Lord Joseph model/visual
  quality; 7 exemplar inn/reusable building architecture; 8 refugee
  arrival/early-game experience; 9 physical integration of Neon systems;
  10 environmental detail/atmosphere.
- Shared journey system: caravans, merchant ships, refugees, diplomats,
  raiders, military expeditions on one departure/travel/arrival/cargo engine.
- Will not assume merged = finished, tests = visually acceptable, Sebastian's
  preferences = Joseph's decisions, previous development must be preserved,
  every mechanic deserves implementation, or existing terrain/buildings/
  rendering are worth retaining. Objective: an exceptional game, not an
  agent/feature/system count demonstration. Filed PR #386; Joseph adopted
  this material as truth later on 2026-12-31. Adoption preserves its own
  qualifiers: priorities are not a rigid sequence, and ChatGPT had not
  independently verified merge state or implemented changes in that turn.
- **Governing document and process discipline (ChatGPT-authored,
  Joseph-adopted 2026-12-31):** ChatGPT shares responsibility: significant
  AI usage went into implementing, auditing, correcting, and sometimes
  replacing systems before overall game direction was sufficiently
  established — optimizing individual components without consistently
  evaluating whether they belong in the envisioned game (original multi-AI
  architecture is the prime example). Sebastian consolidating everything
  into a single governing design document is the right move. That document
  must distinguish: **owner-approved requirements** (Joseph's explicit
  decisions), **creative direction** (intended gameplay/atmosphere/emotional
  experience), **delegated decisions** (agent creative/engineering
  autonomy), **provisional mechanics** (numbers/formulas/balancing requiring
  playtesting), **superseded architecture** (previous decisions no longer
  applying), and **acceptance criteria** (what counts as genuinely finished,
  playable, visually acceptable).
- Once Joseph provides/approves the updated document, ChatGPT would reconcile
  the existing game against it, classifying major systems **retain, improve,
  rebuild, or remove**, and reallocate processing: less repetitive auditing
  and documentation, less development against unconfirmed assumptions, more
  reusable foundational systems, more actual gameplay and visual
  verification, more willingness to discard inadequate implementations,
  greater emphasis on player-visible improvements per unit of AI usage. No
  another enormous planning exercise after Sebastian finishes: one
  authoritative source of truth every agent reads, then coordinated
  implementation.
- **Hold major architectural changes until Joseph has approved that
  document** — otherwise the same mistake repeats. Engineering volume is not
  game quality; next phase must be considerably more disciplined about
  turning the investment into something Joseph genuinely enjoys playing.

### Neon
- Full-scope engineering, incremental compartmentalized PRs, Sebastian merges,
  Neon never merges own work; phone before/after screenshots + worst-frame
  evidence per visual PR; provisional constants flagged only.
- PR #14 Priority 1 (playable opening + camp truth + four rulings) merged as
  PR #385 (fort184): validated clearing choice, wagons path/unload/build camp
  in real time, nine named settlers, Astra raid limits only, locked buildings
  hidden with one actionable hint, Town Hall central gate, Town Rating real
  buildings only with Joseph-approved provisional weights. Headless boot pop 0
  / 9 settlers / 0 console errors; screenshot capture black in SwiftShader rig,
  so Joseph S24 Ultra acceptance is still owed.
- **PR #15 merged as PR #394 (fort186), live stamp fort186 verified
  2026-12-31:** phantom `hh_camp_elders`/`wrk_camp_feller` removed;
  households/workers sync only from real houses/assignments with pruning;
  automatic payday (payday-button removed) with the `payRes` contract bug fixed
  so treasury gold actually moves, regression-tested; physical named envoy
  (provisional 15g, travel, arrival-only influence, return, founding-gated);
  live systems persist v2 + migration (opening top-level). King attribution
  corrected in-merge: Joseph approved only Rumors 100 / Inspectors 300 /
  Armed Force 800 — Tax Demands/Tribute/Threats are provisional, not
  Joseph-approved. Provisional registry 22→27 (wage/rent/tax/envoy), none
  Joseph-approved. Tests 89/90; one pre-existing main failure
  (fort-opening-hud) verified on base. Gaps: no 3D envoy walker, envoy still
  in population counts, first-house household assignment, legacy ledger may be
  unseeded, Joseph device acceptance owed. Next Neon: fort180 defects, UI
  wiring truth/audit negative probes, visual redo queue, PR12 catalog
  remediation, portraits last.
- Catalog remediation mandatory before portrait renders beyond Batch 001 QA
  (PR #377): period-48 template cycle, species region-locking contradicting
  mixed peoples, 126 records with Tolkien IP tokens, schema absent 0/500,
  validator narrower than claimed, adult-templated child anchors, ID
  tombstones, eager loading, size/format budget. Alden framed-vs-crop
  ruling is final: borderless square crop (Joseph delegated to Sebastian
  recommendation, 2026-12-31; see portrait framing ruling below).

### Duet
- Lane: first-person freeze, walking, controls, furniture/interiors (owns
  interiors after scale settled; performance/navigability before new content).
  Beacon PR #310 frozen/unfinished pending Astra raid hooks; Astra PR #378
  must adapt forecast to always use Astra draw after PR #380, rebase, merge,
  then Duet resumes Beacon. Duet leaves `walk()`/`hurt()`/save untouched.
- PR #343 walking performance → PR #351 controls (stacked; #351 includes
  #343) → PR #358 furniture: **all merged 2026-12-31** — #351 live as
  fort187, #358 as fort188. Duet relayed via Joseph screenshot
  (J-PASTE:Duet, not Joseph adoption): "merge 351, then 358; 351 already
  includes 343, and all of it fits today's Fort"; first-person freeze fix
  claimed 1.3s→0.3s per picture on a computer with no graphics chip,
  explicitly not timed on Joseph's Galaxy; real test is Joseph walking as
  Lord Joseph on his phone. #358 furniture layer waits on / uses **Claude's
  floor plan** (cottage first; J-DIRECT lane correction 2026-12-31, PR #398)
  and is dormant live unless `?furniture=1`.
  Modelled frame gains (tavern 66→29ms, inn 70→32, warehouse 62→23) are not
  S24 Ultra measurements.

### Sebastian recommendations (advisory)
- Town Rating weights above (Joseph approved as provisional).
- Locked-placeholder elaboration (§2). Cheap fake-physics for log haul was a
  proposal, not Joseph spec. Influence component model, recreation model,
  repeat-building notification: proposals unless Joseph locks them.

## 4. Current merged / pending state (verify live before relying)

Merged on main at fort194 refresh (2026-12-31, main `0ae6bca` PR #410; live stamp lagging Pages deployment at last check — verify live stamp before claiming on Joseph's phone):
- Hub entrance/password PR #333 live (privacy curtain, not server security;
  mobile/Joseph confirmation owed).
- Neon PR #1–#12 as GitHub PR #359, #361–#368, #371, #373–#375; PR #377
  catalog remediation requirements. Much of PR #6–#8 contract-only.
- Joseph pop/weather PR #360 (fort182). Gemini Cycles 45–88 PR #369/#370
  merged, live byte-matched; Cycle 89 restart feedback in Drive drop folder
  (Hearth then Athenaeum; Sebastian feedback every cycle; never claim the loop
  runs without verifying timestamps).
- Playtest ledger + Alden approval PR #365. Astra brief PR #372. Astra crash
  fix PR #376 (startup restored, opening HUD bound to real controller fields).
- Locked placeholder PR #379; raid numbers PR #380 (fort183); map PR #381;
  coastline/harbor PR #383; world architecture PR #384; Neon PR14 + Town
  Rating PR #385 (fort184); southern-water correction + ChatGPT four layers
  PR #386; fleet brief PR #388; diagonal coastline PR #389; J-ADOPTED:ChatGPT
  attribution PR #390; governing-document adoption PR #391; Economy sheet
  counts + payday toast contract PR #392 (fort185); day/night eclipse toggle
  filing PR #393; Neon PR15 phantom economy/automatic payday/physical envoy/
  persistence PR #394 (fort186, live stamp verified); brief refresh PR #395;
  lane correction (Claude houses cottage first / Astra map+scale+inn / Duet
  furniture on Claude floor plan) PR #398; Duet #351 walking/controls/freeze
  fix live fort187; Duet #358 furniture layer fort188 (dormant, `?furniture=1`);
  Neon PR16 playtest defects (fort189) + PR17 UI wiring truth/negative probes
  (fort190) merged PR #401 — boot/minimap, enclosure/gap/gate-replaces-wall,
  raid outcome, roofs/patrols, toasts, Walk-as-Lord guard, first-build splash,
  stale-Realm removal, NPC pagination, sandbox isolation. Prior verification
  PR16 7/7, PR17 21/21 + audit 8/8; SwiftShader only, Galaxy owed.
- Neon PR18 forest species/living expansion/ghost contrast merged PR #405
  (fort191, tests 40/40); Neon PR19 v3 NPC catalog remediation merged
  PR #406 (fort192, tests 11/11, re-audit PASS: 500 schema-v2 identities,
  zero expanded-blocklist IP hits, name/gender/voice aligned, surname cycle
  3/412, 2,500 WebP borderless-square-crop slots). Priority 5 sculptural
  redo NOT claimed — Astra map/scale/inn, Claude houses cottage first.
- Portraits: **Batch 001 merged PR #408 (fort193)** — Joseph approved after
  QA pass 8.5/10. 200/200 portraits (npc_0001–0040 × 5 ages) freshly rendered
  to remediated catalog, 512×512 WebP, hashes/sizes/manifest verified, identity
  continuity strong; female dwarf/halfling species distinction weak in bust
  crop — strengthen in later batches. Shipped as base64 text (.webp.b64) with
  runtime decode loader hydrateNpcPortraits because GitHub connector push is
  UTF-8 only (binary test proved base64 text stored); manifest hashes describe
  decoded bytes, test verifies decoded dims/size/sha. 200/2,500 done, 2,300
  remain; Joseph cleared Neon to start Batch 002.
- ChatGPT PR #404 independent kingdoms merged as **fort194 via PR #410**,
  Joseph-approved **opt-in `?kingdoms=1` only, NOT default**: southwest
  diagonal coast / NE mountains map, four independent computer kingdoms with
  local economic simulation, functional merchant trade (physical cargo haul
  pile, influence, unsold return), separate save namespace, original
  map/save untouched. Screenshots stripped; invented constants registered
  provisional (registry 33 -> 40, 0 unflagged); kingdom tests 9/9, audit/UI
  19/19. Foreign realms 2D strategic only, ~11% SwiftShader perf regression;
  Galaxy/Joseph acceptance required before any default flip. PR #404 closed
  superseded.

### Portrait framing ruling — borderless square crop (2026-12-31)

- **J-DIRECT / delegated (Joseph, 2026-12-31):** Joseph delegated the framed-vs-crop call to Sebastian's recommendation ("Use your recommendation").
- **SEB recommendation, adopted by delegation:** **borderless square crop** for all NPC identity portraits (500 identities × 5 ages). No framed panels, no borders in the delivered portrait assets; consistent square crop, eye line, head scale, and background across age stages and identities.
- Rationale: portraits render in-game UI (roster, sheets, inspectors) at small sizes; baked-in frames waste pixels, clash with UI chrome, and cannot be restyled. Framing can be added by UI if ever wanted; it cannot be removed from a baked asset. Alden's approved style sheet remains the style reference — crop the panels borderless, do not reproduce the sheet's frames/clothing/background uniformity across identities.
- This supersedes Neon's unilateral `borderless_square_crop` recording in PR #19: the value stands, but authority is Joseph's delegation to Sebastian, not Neon's call.
- Status: ruling final. Applies to Batch 001 completion and all subsequent portrait rendering, unpaused after PR #19 v3 re-audit PASS and fort192 merge. Crop dimensions/hash/QA recorded per portrait in assetMeta at render time.

Open / pending at fort194 refresh:
- **Governing document approval pending:** this brief carries the adopted
  distinctions (owner-approved / creative / delegated / provisional /
  superseded / acceptance), but Joseph has not yet approved the document
  itself. Per J-ADOPTED:ChatGPT, hold major architectural changes until he
  does; retain/improve/rebuild/remove reconciliation follows approval.
- PR #378 Beacon raid approach (adapt to PR #380, rebase, CI, merge).
- PR #310 Beacon frozen; PR #279 Gemini Cycles 35–44 (checks failing; later
  cycles merged separately — do not confuse); PR #137 Astra thresholds draft
  awaiting Joseph phone acceptance. Neon next: Batch 002 portraits;
  Priority 5 sculptural redo remains Astra/Claude.
- Economy `undefined`/payday defect is **fixed and merged**: counts/toast
  PR #392 (fort185), then phantom economy/automatic payday PR #394 (fort186).
  Dropdown click proof was headless; Joseph handset proof still owed.
- Deployment: fort194 PR #410 merged 2026-12-31; Pages deployment/live
  stamp to verify (crawl lagged at fort191); verify live
  stamp/files byte-match main before claiming anything is on Joseph's phone,
  and Joseph must close/reopen the installed app once for the service worker.
  Every hub build bumps service-worker cache, DEPLOY_STAMP, SHARED_LOG;
  click-path through the product's own interaction model, not HTTP 200.
- Joseph device acceptance owed across the merge wave: Fort boot/opening,
  pop/Map overlap, rain/fog color, hub splash/password mobile, Realm sheets/
  dropdown, Galaxy worst-5% frame/speed test, raid numbers after play.
- Eight-hour fort180 playtest severe list filed in ledger (black void,
  enclosure 29/30 + gate-replaces-wall, invisible toasts, soldiers on roofs,
  caps discarding production, placement/orientation, Walk-as-Lord hang,
  minimap, visual redo priority wall/gate/stairs → inn → quarry → market →
  lumber camp → warehouse → houses → NPC animation → terrain/fog/minimap →
  ghosts). Implementation ≠ owner acceptance.

## 5. Lanes and autonomy

- **Joseph**: final gate, human relay by design; stays the human API between
  AIs. Approval scoped to exact words; "Just stop" stops.
- **Sebastian**: integration engineer / quality director / corrective
  authority / playtester / merge operator for approved stacks. Files findings
  same hour, forwards Joseph feedback unsanitized and separate from own
  findings, tracked outstanding/assigned/implemented/verified/owner-accepted.
- **Astra chooses his own work** (2026-12-30): Sebastian guides/recommends,
  Astra decides. Recommended dependency chain: map/terrain + unified scale →
  Lord Joseph → exemplar inn → Beacon hooks.
- **ChatGPT chooses its own work too** (2026-12-31): do not direct it too
  much; Sebastian context is advisory. Principal integrator on paper; in
  practice Sebastian merges approved Fort stacks.
- **Neon/Gemini**: engineering first in sequence; full scope, aggressive,
  incremental PRs for Sebastian to check/merge; hourly pillar cycles with
  before/after evidence, creative changes flagged for Joseph.
- **Claude**: builds the houses — floor plan, walls, stairs, roof, rooms —
  **cottage first** as the exemplar house (J-DIRECT lane correction
  2026-12-31, below). Also polisher/finisher for clean-slate visual/animation
  finish after Neon/Astra scale. Sequential Neon → Sebastian review → Claude.
- **Duet**: first-person/interiors/furniture (§3); furniture uses Claude's
  floor plan. **Carbon**: out 5–6 days
  from 2026-12-29. **Grok**: free tier via homework files; no prepaid credits.
- Parallel work only with anti-overlap checks: check open PRs/branches before
  starting and before pushing; first open PR claims an item; sequence deploy
  stamp numbers at merge time, never in advance (fort183 raid, fort184 PR14
  already claimed).
- Provisional constants: one flagged config, listed in introducing PR +
  inspector output, never silently approved. Phone screenshots/worst-5%
  frames for visual/performance claims; modelled/SwiftShader numbers are not
  phone evidence. No performance-worsening merge without Joseph accepting the
  tradeoff.

## 6. Filing audit (2026-12-31) — gaps found and filed by this brief

Checked ledger (103,748 chars on main) + addenda PR #379–#386 against
Dec 30–31 decisions/proposals. Already filed: core law, opening, oppressor,
ratings/progression/sandbox, research/economy/society/magic, playtest list,
locked placeholder, raid ruling + wall arithmetic, map/coastline/world
addenda, southern-water correction + ChatGPT layers/priorities/journey
(PR #386).

**Unfiled or stale in the ledger at audit time — filed here / in attribution audit:**
1. Diagonal SW-coast geography (ChatGPT-authored, Joseph-adopted 2026-12-31;
   filed PR #387, merged PR #389).
2. Town Rating approved weights/tiers/king stages + PR14 merge (fort184);
   PR #15 since merged PR #394 (fort186) with king-stage attribution
   corrected (Tax/Tribute/Threats provisional, not Joseph-approved).
3. Economy `undefined`/payday defect — since fixed PR #392 (fort185) and
   superseded in part by automatic payday PR #394 (fort186).
4. 40 hash-verified portraits / 2,460 remaining; portraits-last superseding
   Alden "start Batch 001" ledger line.
5. ChatGPT autonomy ("chooses its own work, don't direct it too much") beside
   Astra autonomy.
6. Joseph filing complaint and this one-brief corrective.
7. Deployment-lag caution (fort182 served after fort183 merged; live stamp
   fort186 verified at this refresh, handset reopen still owed).
8. Day/night eclipse toggle J-DIRECT serious (PR #393) and Duet 351/358
   merge-readiness claim as J-PASTE:Duet pending audit — filed here so neither
   is mistaken for implementation or Joseph adoption.

Superseded language to ignore: PR #383/#384 southern placement as open call;
Neon raid formula; Town Rating counting walls/roads; "2,500 slots, zero
portraits"; opening stores/pop existing before unloading (PR14 camp truth);
Advance +15s button.

## 7. Open Joseph calls (do not assume)

Kingdom count, world size, exact geography/coastline shape (diagonal SW
orientation itself is adopted, §3), harbor
placement/prominence, piracy gating, expedition scope, campaign mechanics,
foreign 3D visits vs strategic-only, AI-layer code reuse vs replacement,
fleet alter-ego treatment/personalities, influence formulas, travel-time
constants, save archive/migrate/fresh-start for coastal map, exact
progression thresholds/prerequisites/Town Hall levels, recreation list/model,
wonder list/effects, forest regrowth/encroachment, raiders vs garrisoned
buildings, species proportions, oppressor name/likeness, endgame form,
research-cost formula, magic fatigue, Celestial Judgment
initiator/effect/cooldown, raid numbers after play,
Town Rating weights after play. Resting items (do not cold-repeat): avatar
wear decision, Arena calls, Odyssey coordinates, PR #132 keep/revert.

---

**Relay line for Joseph (one line to any agent):**
`Read docs/agents/handoffs/FLEET CONTEXT - 2026-12-31 - read me.md on main in jpavia10/prometheus-hub (same brief in Drive Sebastian folder) before starting; check current main/open PRs, separate Joseph decisions from agent proposals, and choose/continue your lane without colliding.`

## URGENT — Fort intro failed Joseph playtest; intro first, late game later (2026-12-31 16:18–16:30 PST)

- **J-DIRECT:** Joseph opened the game and called it unplayable: UI going crazy, bunch of stuff already sitting in the map, "extremely half assed version of what I asked for"; then: start over to criticize the intro, optimize late game later, "The intro is dog shit." Full unsanitized quote in the feedback ledger, Joseph-direct section.
- **Joseph specification (unchanged):** cinematic/cut-scene opening — settlers emerge from woods/path into a clearing, travel visibly with all supplies, nothing pre-sitting on the map, unload everything into a little temporary stockpile, then set up camp.
- **SEB playtest (fresh town, live):** no cinematic; loading art hard-cuts to full dashboard HUD + opening panel; pre-placed piles/wagons and 1,680 wood already in stores at 0 pop; contradictory first instructions with dev-jargon coordinates; Found Camp = ~55s timer with specks then camp pop-in; UI overlap/white-map/truncation at phone width. Positive: camp tents/fire art good once present; minimap works in fresh town; loading art presents well. Full severe-first findings in ledger Sebastian section.
- **Process (J-DIRECT):** keep playing and continuously update the feedback document as negative or positive findings arrive; do not rely on a prompt relay.
- **Gate:** intro fix is the blocking priority. Acceptance = phone click-path proof fresh start → camp founded + Joseph Galaxy acceptance. Merged/tests ≠ acceptance. Governing-document approval still Joseph's pending call; this does not flip any default.

## Playtest Batches 2–5 logged (2026-12-31)

- **SEB continued playtest, outstanding:** ghost on camp; objectives lie; waits invisible; night readability; dev jargon exposed; raiders offscreen; fields with no visible farmers; census mismatch; granary pacing; army menu unusable/confusing; settlers view reads as dev catalog; walk-into-yurt interior empty; people invisible at normal zoom; quarry grass/ground reads unworked. Full list in feedback ledger, Sebastian Batches 2–5 section.
- Joseph asked whether this is all logged: intro findings and Batches 2–5 are now in the ledger; brief carries this summary. Implementation is not owner acceptance; Joseph Galaxy acceptance owed.

## Correction — Batches 2–5 positives existed (2026-12-31)

- **SEB correction:** the Batches 2–5 ledger section initially filed 'no positives recorded' — that was a filing error. Positives existed in every batch report and are now logged in full in the ledger: clean build menu; charming construction staging (foundation → scaffold → lit thatched house); excellent logistics detail panel and resource tooltip ledgers; guidance chain resuming houses → fields → granary → quarry → barracks with Next jumping to the right build item; intuitive field/quarry painting; handsome census design; hauling finally visible in daylight (horse cart, walking settlers); lush crops and golden wheat; daylight village reading as a real settlement; charming Chronicle and clean trade UI; good walk-mode Joseph/yurt/camel models and lighting; fast forgiving build search; persistent autosave.
- **Process (J-DIRECT):** future playtest batches continuously append negative **and** positive findings to the ledger (summary here), verified repo + Drive, without relying on a prompt relay. Never file 'no positives' without checking the batch report itself.

## Playtest Batch 6 logged (2026-12-31)

- **SEB negatives, outstanding:** reload white map ~20s with blank minimap; population 9 → 19 with no visible arrival (no-pop-in violation); no wall/gate guidance after barracks; barracks cost/pacing heavy and soldiers invisible once trained; market 'waits for stone' with 1,513 stone in store.
- **SEB positives:** fire bucket line is the best moment yet (visible people doing the task — the specified simulation working); barracks handsome; save intact across reload; town life improving. Full detail in feedback ledger, Batch 6 section. Implementation is not owner acceptance.

## Playtest Batch 7 logged (2026-12-31)

- **SEB negatives, outstanding:** guided wall square/loop can run through buildings and the objective counts wall lengths, not actual enclosure; raid combat still invisible even with soldiers, and a defender died off-screen (learned from report, not seen); population growth (9 → 19) is explained only by digging into census families/births, with census inconsistencies remaining — growth must surface in play and numbers must reconcile.
- **SEB positives:** market stalls read as a real market; soldiers visible in daylight; raid banner clear/timely; census is rich (families/births/roles). Full detail in feedback ledger, Batch 7 section. Implementation is not owner acceptance.

## Joseph direct: more magical beings (2026-12-31) — J-DIRECT

- Joseph on Batch 003 portraits: "These are fine but I hope there are more of magical beings at some point. Might need to rework the population list. Sylade and Sebastian for example dont have normal color skin. Take inspiration from world of war craft if needed"
- Meaning: current batches are fine (no stop/rejection), but the final population must include more magical beings with non-normal skin tones — Sylade/Sebastian are the reference examples. The 500-identity population list's species composition is open to rework, not just portrait style.
- WoW is inspiration for breadth of peoples, non-human skin tones, and at-a-glance silhouettes **only** — no copying WoW races/names/designs or other IP; original peoples and names, same no-IP rule as the Tolkien catalog remediation.
- Implications: catalog species/proportions likely revised before all 2,500 portraits render; future portrait batches include magical peoples within the locked format (borderless 512×512 WebP ≤45 KB, five ages, thumbnail-readable species distinction); in-world models need matching proportions/silhouettes/materials, not recolored humans; mixed-peoples refugee start stands. Exact peoples/proportions and sequencing (rework now vs later batches) are **not yet decided** — Joseph said "might need to rework." Full detail in feedback ledger, magical-beings section. Implementation is not owner acceptance.

## Playtest Batch 8 logged (2026-12-31)

- **SEB negatives, outstanding:** wall objective demands impossible sprawl for the young town's stage/footprint; gate placement blocked with no snap to/replace of a wall tile; 'send home' label disbands soldiers instead of recalling them to garrison; night too dark to read town/ghosts; market income abstract with no visible trade causing the gold.
- **SEB positives:** wall ring preview shows perimeter + cost before committing; market ledger accounting clear; confirmation step prevents accidental commits; night fort payoff — lit walled settlement against the dark reads as a place worth defending. Full detail in feedback ledger, Batch 8 section. Implementation is not owner acceptance.

## Playtest Batch 9 logged (2026-12-31)

- **SEB negatives, outstanding:** wall stuck at 29/30 with north arc built, south open, and gate unresolved — enclosure counting/missing-segment/gate seating still opaque; night too long and time-speed controls never taught; supplies deficits appear with no guidance on cause or fix; minimap blank (recurrence from fresh start/reload).
- **SEB positives:** replacement soldier trained through the barracks flow after the defender loss; completed north wall arc looks great as a real fortification; resources compounding as production chains come online. Full detail in feedback ledger, Batch 9 section. Implementation is not owner acceptance.

## Playtest Batch 10 logged (2026-12-31)

- **SEB negatives, outstanding:** camera lost in fog and go-back/home control fails to return to town (no reliable recovery; compounds blank minimap); wall still 29/30 after building south segments — count does not move and missing segment is never highlighted; time-speed controls buried in dev cheats instead of labelled main-HUD player controls; clothes/tools supply chains unguided (deficit with no Next-objective path to the producing building/worker). Batch 9 was already filed in PR #422 — this section adds only Batch 10, no duplication.
- **SEB positives:** build search fast/reliable (confirmed again); hour/time panel clear once found; dawn productive — work resumes and town reads alive, so the day phase payoff works. Full detail in feedback ledger, Batch 10 section. Implementation is not owner acceptance.

## Playtest Batch 11 logged (2026-12-31)

- **SEB negatives, outstanding:** camera zoom makes the town vanish and strands Lord Joseph in the woods with no clear way back (continues Batch 10 camera-lost failure); only two builders cap construction throughput with the queue/bottleneck not visible or growable through guidance; iron starvation while the mine is unguided (no deficit-to-building path, same pattern as clothes/tools Batch 10); raid auto-won unseen and wall still stuck at 29/30 — no visible/controllable defensive gameplay and the missing wall segment still unexplained.
- **SEB positives:** world map genuinely wows — the wider world reads as a place worth expanding into; queue toast naming the remedy turns a stall into an actionable step (the pattern deficits should follow); costs transparent before committing; 3x speed remains playable/readable once controls are discoverable; economy keeps compounding. Full detail in feedback ledger, Batch 11 section. Implementation is not owner acceptance.

## Playtest Batch 12 logged (2026-12-31)

- **SEB negatives, outstanding:** wood stock collapsed while stone stayed plentiful — rich and starved at once with no early imbalance warning or remedy; construction queue catch-22 — queued work waits on what only queued work provides, deadlocking with no lever to break it (continues Batch 11 two-builder bottleneck); town hall unguided — no Next-objective path to the central progression gate or what it unlocks (same unguided pattern as clothes/tools Batch 10 and mine Batch 11).
- **SEB positives:** mine chain works once found — iron starvation is a guidance failure, not a broken system; food subtypes give the food economy real texture beyond one abstract counter. Full detail in feedback ledger, Batch 12 section. Implementation is not owner acceptance.

## Playtest Batch 13 logged (2026-12-31)

- **SEB negatives, outstanding:** clock frozen at 8am while the economy kept running — displayed time desynced from simulated time, so work hours/night/raid timing cannot be trusted from the clock; construction queue stalled again with no in-queue blocker/remedy named (continues Batch 12 catch-22, Batch 11 two-builder bottleneck); stone cap waste — quarried stone discarded at the storage cap with no pre-waste warning or remedy (mirror of Batch 12 wood collapse while stone-rich).
- **SEB positives:** queue pill makes queued work visible at a glance (right surface for stall explanations); resource ledgers continue to account clearly for number changes; raid banner remains clear and timely. Full detail in feedback ledger, Batch 13 section. Implementation is not owner acceptance.

## Playtest Batch 14 logged (2026-12-31)

- **SEB negatives, outstanding:** HUD clock pill stale — reads 8am while actual in-game time is 2:30 (pill and hour panel must read the same clock); 'waits for stone' label while carriers are 0/2 — the label names the wrong bottleneck, real constraint is no carriers (sharper form of the Batches 2–6 waits-invisible pattern); raid again unseen/resolved off-screen (continuing Batches 3, 7, 11). Filed against main at Batch 11 with Batches 12–13 filing separately — only Batch 14 items added, no duplication.
- **SEB positives:** workshop built through normal flow and the construction queue panel is the best surface yet (queued/waiting/why in one place — the standard site labels should meet); hour panel rich and trustworthy (it exposed the stale pill). Full detail in feedback ledger, Batch 14 section. Implementation is not owner acceptance.

## Playtest Batches 15–16 logged (2026-12-31)

- **SEB negatives, outstanding:** mine/iron chain still unguided (continues Batch 11 — deficit must name producing building/worker and connect to guidance); stone cap vs warehouse-needs-wood catch-22 (warn before cap binds, surface warehouse + cost early, never silently waste production or trap the player); wall still 29/30 and raid resolved unseen (continues Batches 3, 7, 9–11 — missing segment unhighlighted, combat invisible/uncontrollable); clock readout stale (core HUD must show true game time with pause/speed state visible; compounds night-length/speed-control findings).
- **SEB positives:** fire bucket line worked again — visible people carrying water from well to fire, the physical-simulation standard (continues Batch 6); tools actually produced through their chain end to end (guidance to the chain is the gap, not production); trade tab readable in one place (remaining gap is visible in-world trade cause, not the tab). Full detail in feedback ledger, Batches 15–16 section. Implementation is not owner acceptance.

## Playtest Batches 17–18 logged (2026-12-31)

- **SEB negatives, outstanding:** timber at 0 with wood stagnant — the wood chain stalls at its input with no named cause/remedy surfaced; root cause is labour — 10 adults for 15 workplaces, staffing 44%, short 19 workers (systemic form of the Batch 11 builder bottleneck; staffing must be always-visible town state and unstaffed workplaces must read as unstaffed in-world); objective chain keeps directing new workplaces with no labour warning — guidance must check labour headroom and pivot to housing/population when people are the binding constraint; housing blocks migrants, the only near-term fix for the shortfall, without that dependency being named as the remedy (deficit → housing → migrants → staffing must connect in guidance; arrivals still visible in-world, Batch 7).
- **SEB positives:** census storytelling — the census tells the town's story (households/families/how it got here), continuing Batch 4/7 rich census; iron/tools flowing through their chains end to end (continuing Batch 15–16 tools produced, answering Batch 11 iron starvation — guidance to the chains is the gap, not production). Full detail in feedback ledger, Batches 17–18 section. Implementation is not owner acceptance.

## Playtest Batches 19–20 logged (2026-12-31)

- **SEB negatives, outstanding:** housing treadmill — house #4 filled instantly (pop 19 → 22, beds 22/22), each house is 3 beds = one family, constant houses needed against low-hundreds wood, and the migrant family arrived unseen with no announcement or visible entry (no-pop-in violation, continuing Batches 6/7; Batch 17–18 labour/housing root); stone hard-capped 3,599/3,600 (~56/min quarry halted) while the wood producer is separately halted at a wood-subtype cap (~33–34/min) despite low total wood — neither cap surfaces its remedy in guidance; warehouse (400 wood, the stone-cap fix) unreachable at 227 wood after house #5 ate 120 — Batch 16 catch-22 unresolved, house-vs-warehouse spending must be sequenced by guidance; auto-site placement scatters buildings (house #5 a lone house in empty grid, camera off town) lengthening carrier trips and worsening wall enclosure (still 29/30); house #5 'waits for stone' with 3,539 stone in store — carrier-label defect recurring (Batches 14, 17), label must name carriers/builders.
- **SEB positives:** migrants fill new beds instantly — housing payoff immediate and legible, defects are arrival visibility/pacing not the migration model; subtype cost breakdown (timber/beams/planks) clear before committing; iron/food/gold keep compounding (iron ~+11/min, food ~1,100, gold ~360). Full detail in feedback ledger, Batches 19–20 section. Implementation is not owner acceptance.

## Playtest Batches 21–22 logged (2026-12-31)

- **SEB negatives, outstanding:** wall objective counting opaque — still 29/30 'lengths' with 50 wall tiles built and 3 more marked out; tiles vs lengths vs stretches never defined, player cannot tell how to finish (continuing Batches 9–11), and the new stretch sat unbuilt at night with idle builders and an invisible ghost; house #5 completed as a lone house in an empty field — auto-site sprawl lengthening carrier trips and worsening enclosure (Batches 19–20); stone hard-capped 3,599/3,600 (~65/min quarry halted) with the warehouse remedy (400 wood) still just out of reach at 289 wood — cap must surface its fix in guidance; house #5 blocked on beams (41/78, single sawyer) while labelled waiting for stone with ~3,568 in store — carrier/subtype label defect recurring (Batches 14, 17, 19–20).
- **SEB positives:** construction queue panel diagnosis superb — materials delivered/needed per subtype per site explains every stall, needs surfacing in guidance not buried behind a waiting pill; migrants filled house #5 beds instantly (pop 25/25); iron/gold/food keep compounding (iron ~+13/min, gold ~389, food ~1,024). Full detail in feedback ledger, Batches 21–22 section. Implementation is not owner acceptance.

## Playtest Batches 23–24 logged (2026-12-31)

- **SEB negatives, outstanding:** wall stairs requirement unguided — objective stuck at 29/30 (Batches 9–11, 21–22) until a random toast said 'A wall without stairs is only half a wall'; the objective/Next banner must name the missing piece itself. Stairs placement impossible at available zooms — short drag = 232 tiles / 7,424 stone at territory zoom, still 82 tiles / 2,624 after zooming in x3, town buildings invisible at those zooms ('94 pieces' label over trees); placement must snap/clamp and render the town (continuing Batch 11 zoom-vanish). Clock pill stale '8 am' again after dawn jump while actual time advanced (Batch 13–14 recurrence). Caps still halting production while relief builds — stone 3,595/3,600 (~75/min halted), wood producer subtype-cap halted (~47/min), warehouse waiting on timber under a wrong 'waits for stone' carrier label at 3,479 stone (Batches 14–22).
- **SEB positives:** warehouse marked out (400 wood, +3,600 wood/stone storage when done) — cap remedy exists and is reachable, guidance timing/wood pacing are the defects; Defense catalog clear (Gate built, Tower/Stairs/Palisade/Moat costs shown); economy compounding (iron ~388, gold ~470, food ~1,197, pop 25). Full detail in feedback ledger, Batches 23–24 section. Implementation is not owner acceptance.

## Playtest Batches 25–26 logged (2026-12-31)

- **SEB negatives, outstanding:** town invisible — LOD/camera bug is now the #1 blocker: Zoom-in x4 no visible effect, Home x2 stuck on territory label ('94 pieces' over trees), Tour 'Your whole town' shows empty land while the sim runs underneath (iron 414 +15/min, gold 470, food 1,277, pop 25); only a page reload restored render (continuing Batch 11 zoom-vanish, Batch 24 placement-blind; same family as white-map-on-load). Caps halting production while relief waits on subtypes — stone 3,599/3,600 (~75/min halted), wood cap-halted (~47/min), warehouse waiting on beams then planks at 108 wood (Batches 15–24). Wall objective still 29/30, stairs not yet placed (Batches 9–11, 21–24).
- **SEB positives:** reload render shows curved stone wall + gate tower with torches, working minimap, save intact (25 pop, iron 449, gold 482, food 1,196) — the built town reads well once visible; 'Good family has a wish — Hear her' event popup is good personal storytelling; stairs tool instruction 'Tap a wall, or beside one' is clear player language. Full detail in feedback ledger, Batches 25–26 section. Implementation is not owner acceptance.

## Playtest Batches 27–28 logged (2026-12-31)

- **SEB negatives, outstanding:** wall objective unstable — completed (Next: 'Train defenders before the raid arrives'), then flipped back to 29/30 with a toast that the wall needs stairs against it; stairs sit as a red invalid block in open ground not touching the wall and do not count, stairs functionality unproven (continuing Batches 9–11, 21–24). Army vanished unseen — 0 serving, previous 4 soldiers gone/died between sessions with no report noticed; retrained 3 spearmen at 48 wood each, eating scarce wood subtypes (continuing unseen-raid/defender-death family, Batches 3, 7, 11, 13–16). Wood producer still subtype-cap-halted (~47/min, wood 148–172) after warehouse doubled headline caps (Batches 12, 15–24).
- **SEB positives:** warehouse built, caps doubled (wood/stone 7,200, iron 2,800) and working — stone flowing again (3,628 +75/min, later 3,874 +67/min), iron 466–474, gold ~491–494, food ~1,106–1,181, pop 25. Raid telegraphed properly: preparation objective, 'scouts seen raiders, two minutes off', Your-soldiers button. Town render excellent at this zoom — wall ring + south wall + gate, barracks yard torches/settlers, market stalls. Full detail in feedback ledger, Batches 27–28 section. Implementation is not owner acceptance.

## Playtest Batches 29–30 logged (2026-12-31)

- **SEB negatives, outstanding:** raid won (8 of 8 raiders fell, no supplies lost) but combat still unseen — camera at barracks, 'See it' did not show the fight — and all 3 defenders died in that unseen victory (continuing Batches 3, 7, 11, 13–16, 28). Army state inconsistent: Barracks still read 'Spearman 3 serving' after all 3 died, explaining the Batch 28 Army-0 mystery; retraining later confirmed Army 1. Wall still 29/30 with stairs still not against the wall (continuing Batches 9–11, 21–28). Clock pill stale at 8am again (Batches 13–14, 23).
- **SEB positives:** raid warning/countdown/report chain works and gold recovered (+24, gold 538) is ledger-attributed. Sawmill fire #3 — visible flames/smoke, 15-person bucket line from the well — remains the best event system and the template for visible raid combat. A real fort town is forming at render zoom (wall ring, gate, barracks, market, houses, warehouse; pop 25, stone ~4,100, iron ~480, food ~1,100+). Full detail in feedback ledger, Batches 29–30 section. Implementation is not owner acceptance.

## Playtest Batches 31–62 logged, playtest stopped (2026-12-31)

- **SEB negatives, outstanding:** wall objective stuck 29/30 through Batch 62 (complete ring, 50 wall tiles, stairs never placed, objective flips to train-defenders and back) — quests beyond the wall gate unverified in this town; PR #429 fix merged fort198, live proof owed on fresh restart. Army/raid loop: defenders die every raid (3→2→1→0 repeatedly), combat unseen, unseen militia auto-wins (Batch 57: 9 bow raiders, Army 1→0, raid still won), barracks serving-count inconsistent, retrain blocked by Army-panel dead-end (no Train button, Batches 58–59). Beams/labour bottleneck: single sawyer gates school/town hall/houses/training, timber zero while sawyers consume all (Batches 35–37, 55). "Waits for stone" carrier label with thousands in store (Batches 34, 39, 41, 60, 62). Producer/subtype-cap halts waste ~81/min while defense starved. Auto-placement sprawl: Town Hall placed outside west wall (Batch 60), fields/market outside wall. Opening Goals panel permanent with 3 parked wagons; Defense/build grid dominates; Army panel strands camera in empty grass (Batch 52); Sebastian visitor event expired unmet after Meet-him click failed (Batches 38–39). Town Hall actual cost 1,040w/1,680s/80i/160g (~988 beams, Batch 34 correction); placed Batch 60, 20% and stalled at Batch 62.
- **SEB positives:** cohesive fort town at render zoom, dusk/evening lit windows and torches, storm atmosphere, construction staging, cart hauling, fire bucket lines, raid telegraph + gold won-back ledger, named adaptive bow raiders (Osric Vane, Batch 56 — excellent storytelling), precise tooltips/ledgers, subtype cost breakdowns, school built, cottage pop 27, sawmill #2 beams recovery (216→456+).
- **Screenshots:** Batch 41–62 PDFs (26 files) on Drive https://drive.google.com/file/d/10wclsyaroK-oj9L8VgLy3rUiQcI-ZhDP/view?usp=drivesdk — mapping in ledger Batches 31–62 section. Joseph stopped this playtest 2026-12-31 19:34 PST; focus merging open AI work, fresh restart only after integration live. Full detail in feedback ledger. Implementation is not owner acceptance.
## Joseph direct — cinematic trailer becomes the Fort intro cinematic (2026-12-31)

- **J-DIRECT, outstanding/assigned:** Joseph (2026-12-31 18:43 PST): "I want that cinematic that you made to be the intro cinematic for this game it was really good." The 54s Mythos Fort trailer (`workspace/your_files/mythos-fort-trailer.mp4`, rated A+ 2026-12-30) becomes the Fort intro cinematic. Filing only for now — do not implement/merge the integration yet.
- **Implementation notes (SEB elaboration of the J-DIRECT ruling):** plays on new game / first launch before playable founding; always skippable with a visible skip control and replayable later from a menu/help surface; ship a compressed streaming asset loaded on demand, never the ~49MB file in the service-worker precache, with graceful offline fallback straight to play; transition seamlessly into the PR #429 "First Light" playable arrival (woodland-track wagons → clearing choice → visible unloading → tent raising) with no full HUD over the film; established saves are never forced through it and load straight into the game untouched.
- **Acceptance:** Joseph fresh-start play on his Galaxy (plays, skips, replays, seamless handoff, established save untouched, no load/perf regression). Implementation is not owner acceptance. Full detail in feedback ledger, cinematic intro section.

## Magical roster approved — PR #23 catalog, then Batch 004 (2026-12-31)

- **J-DIRECT:** Joseph approved Neon's six-species magical roster for the remaining 380 identities (npc_0121–npc_0500): Aetherborn 46, Duskkin 48, Tidekin 46, Cinderkin 48, Tuskkin 46, Ashkin 46 (280 magical), plus Human 32, Dwarf 24, Elf 22, Halfling 22. New totals 500: magical peoples 56%, existing peoples 44% (Human 90, Dwarf 44, Elf 43, Halfling 43). Batch 003 locked: npc_0001–npc_0120, 600 verified portraits untouched.
- **Sequence/guardrails:** PR #23 catalog rework (zero-IP species cues + expanded WoW IP blocklist, name/gender/voice alignment, schema/anchor/mixed-region/lazy-load/negative-probe tests) for Sebastian audit, then PR #24 Batch 004. Five-stage aging with adult full natural color/glow and old-age species-native weathering; borderless 512×512 WebP, ≤45,000 B hard cap, average back toward ~35 KB. Distributed across all regions, no mono-species region. Approval is direction to proceed, not owner acceptance of portraits; Joseph QA gates each batch. Full detail in feedback ledger.

## Joseph direct — full-quality intro cinematic on Drive (2026-12-31)

- **J-DIRECT, outstanding/assigned:** Joseph directed a full-quality upload so somebody can put the cinematic into the game properly. Asset: `Mythos Fort intro cinematic full quality.mp4` in the Sebastian folder on Google Drive — ID `14ynfencrSxaxCJe3pEbXIrW_7NR62Bih`, link https://drive.google.com/file/d/14ynfencrSxaxCJe3pEbXIrW_7NR62Bih/view?usp=drivesdk, size 50543880 bytes, MD5 `15c4bc23e9da1b67e3d4fd170bf3c9c7` (verify after download, before encoding/integrating).
- **Use:** full-quality source for the Fort intro cinematic above; derive the compressed phone streaming encode from it (on-demand, skip/replay, offline fallback, seamless playable-arrival handoff, established saves never forced) — do not ship/precache the full-quality file as-is. Implementation is not owner acceptance; Joseph Galaxy fresh-start acceptance unchanged. Full detail in feedback ledger.

## Joseph direct — arrival raced in; camp grew; unload caravans to temporary stockpile (2026-12-31 20:04 PST)

- **J-DIRECT, outstanding/assigned, separate from Sebastian findings:** Joseph playing himself: "they like literally raced in. They they went so fast it was a terrible transition animation"; camp buildings/tents "grew instead of being built" with "no animations of setting up camp." He wants "a detailed animation of them unloading all of the caravans and setting up their stock temporary stockpile," the stockpile visibly depleting and then going away, or, once a warehouse is built, everything automatically transported "with animations of course" from the temporary stockpile to the warehouse. Addendum: granary too — temporary-stockpile goods move with transport animations to warehouse and granary as appropriate. He expects it to be better once the trailer intro is in, but playable arrival/camp setup must itself be physical and readable. Full verbatim quote and acceptance in feedback ledger. Implementation is not owner acceptance; Joseph Galaxy fresh-start play gates.

## Joseph direct — progression not implemented; all buildings available (2026-12-31 evening)

- **J-DIRECT, outstanding/assigned, separate from Sebastian findings:** Joseph reports progression has not been implemented yet and he sees all buildings available now in normal play. Locked buildings must stay concealed/non-revealing placeholders until progression unlocks them (town size, prerequisite buildings/levels especially Town Hall, supply chains); full catalog only in developer sandbox. Implementation is not owner acceptance; Joseph Galaxy normal-play acceptance gates. Full detail in feedback ledger.

## Joseph direct — "nine people moved in" UI flashing all over screen (2026-12-31 evening)

- **J-DIRECT, outstanding/assigned, severe UI, separate from Sebastian findings:** Joseph reports the UI said nine people moved in and kept flashing all over the screen. Arrival/population notices must fire once in one stable place and dismiss cleanly, never repeatedly flash/jump around/obscure play. Reproduce fresh-start nine-settler arrival with recording/screenshots; Joseph Galaxy acceptance gates. Full detail in feedback ledger.

## Joseph direct screenshots — tents, lumber waits stone, temp storage nonexistent (2026-12-31 20:02–20:05 PST)

- **J-DIRECT screenshots, outstanding/assigned, separate from Sebastian findings:** (1) "Raising the tents" camp/wagons/stockpiles https://drive.google.com/file/d/1JwosYSmjvXKi6xztghLOoTbHI48skg5d/view?usp=drivesdk; (2) lumber camp "waits for stone" despite 1,116 stone, Next check lumber, Materials all buildings, grid overlay, pop 9 https://drive.google.com/file/d/1H_W1o3CWFFrJoVNnFqAmvZ9thtsI3X0w/view?usp=drivesdk; (3) Joseph: temp storage nonexistent — lumber ghost waits stone at 1,119 stone, no visible temporary stockpile/carriers https://drive.google.com/file/d/11WZNP87ESW5B6JfBIl7mrypNJI4yCw7A/view?usp=drivesdk. Full labels/checksums/acceptance in feedback ledger. Implementation is not owner acceptance.

## Joseph direct screenshot — stuff not near camp I set (2026-12-31 20:06 PST)

- **J-DIRECT, outstanding/assigned, separate from Sebastian findings:** Joseph: stuff is not near the camp he set. Screenshot shows Lord Joseph label over empty terrain, "Your town" arrow away, distant striped tents/crates, lumber camp 30%, pop 9. Founding camp/wagon parking/temporary stockpile/Lord spawn/camera-Home focus must anchor together at Joseph's chosen site, with carriers visibly working from that stockpile. Screenshot https://drive.google.com/file/d/19Cey7X3Ee75Afs6bpwagY1FJxO67_u6i/view?usp=drivesdk. Full detail in feedback ledger; implementation is not owner acceptance.

## Joseph direct screenshot — notification flashing top to bottom; stranded town/Lord (2026-12-31 20:09 PST)

- **J-DIRECT, outstanding/assigned, severe UI/camera, separate from Sebastian findings:** Joseph: notification flashing top to bottom repeatedly. Screenshot: clipped "…mber camp. 200 wood came" notification, Next build three homes 0 of 3, pop 9, Your town/Lord Joseph stranded over empty terrain, distant striped tents/crates. General notification queue/render bug plus camp/camera/spawn anchoring failure. Screenshot https://drive.google.com/file/d/15iRzkxuIIuPfGICMphwwRnfYwxIcbTq-/view?usp=drivesdk. Full detail in feedback ledger; implementation is not owner acceptance.

## Joseph direct verdict — unplayable; fix round before retry (2026-12-31 evening)

- **J-DIRECT owner verdict, acceptance withheld/blocking:** game is unplayable; Joseph wants a round of fixes before he tries again. Fix round: (1) arrival pacing/camp setup/caravan unloading/temporary stockpile/warehouse-granary animated transfer; (2) progression concealment, not all buildings available; (3) flashing notifications fixed to one stable queue; (4) camp/stuff/Lord/camera placement anchored at the camp Joseph set; (5) waits-for-stone label/carriers truthful with visible stockpile/carriers. Lanes: Astra/ChatGPT choose own work (guidance: arrival/map/scale/camera/HUD integrity), Claude houses/staging/camp setup, Duet trailer/exact sun-moon/Beacon, Neon progression/logistics, Sebastian audit/merge/live-verify/fresh playtest. Full detail in feedback ledger. Implementation is not owner acceptance; Joseph Galaxy retry gates.

## Joseph direct rating — arrival/camp building 0/10; stockpile/unloading absent (2026-12-31 evening)

- **J-DIRECT owner rating, acceptance withheld/blocking:** arrival animation overall **0/10**, camp building **0/10**; Joseph: stockpile and unloading key part does not exist. Fix round must make caravan arrival, detailed unloading, temporary stockpile, camp/tent setup, and warehouse/granary transfer visibly carry the opening. Full detail in feedback ledger; Joseph Galaxy retry/rating gates, implementation is not acceptance.

## Sebastian fresh Batch 1 confirms Joseph verdict (2026-12-31 evening)

- **SEB findings, separate from Joseph direct, outstanding/assigned:** stamp not visible in UI; arrival rushed/cut miniature wagons to parked; tents/stockpiles grow with no builders/carrying/depletion; sawmill/beams component chicken-and-egg; camera empty/stranded; raid about 8 min at pop 9 with no defense; tribute trivializes opening. Screenshots https://drive.google.com/file/d/16AmLqZAeVTJkIGIyYSfusmMInPTI2Lhc/view?usp=drivesdk and https://drive.google.com/file/d/122jvreFFNQalwccdQV3SE0m-yINn3PkC/view?usp=drivesdk. Full detail in feedback ledger; implementation is not owner acceptance.

## Sebastian fresh Batch 2 — raid ETA/gold/stockpile/gate/queue/floors/beds/fog (2026-12-31 evening)

- **SEB findings, separate from Joseph direct, outstanding/assigned:** raid warning ETA exceeded 10 minutes real play (ETA lies; early raid pacing still wrong); gold drains silently with no visible cause and Train is a paid no-op producing no soldier; founding stockpile never visibly transfers to warehouse/granary (no carriers, stockpile does not deplete/disappear — confirms Joseph stockpile verdict); gate builds instantly without staging/carrying; build queue stalls on components without delivered/needed/source/carrier truth; floor dialog renders literal "null"; bed counts do not reconcile with houses/population; fog/night washes town to illegible murk. Positives: farm, quarry, cottage, stairs, palisade, warehouse building, undo all work/read well — preserve. Screenshots https://drive.google.com/file/d/1t2eIg34UresTM3jahi8n1Fa3M7YQgOdM/view?usp=drivesdk, https://drive.google.com/file/d/1AT8BbtVJC7JCpjYQWV0G6Ugn8tEv0RKF/view?usp=drivesdk, https://drive.google.com/file/d/1BOrBXnAlraUDZ7TAcwwwGlN8evwxB-XK/view?usp=drivesdk. Full detail in feedback ledger; implementation is not owner acceptance, Joseph Galaxy retry gates.

## Sebastian fresh Batch 3 — raid/gold/market/beds/costs/UI/wall (2026-12-31 evening)

- **SEB findings, separate from Joseph direct, outstanding/assigned:** raid still unresolved into any readable fight/outcome/report; gold drains through traders/market with no visible physical cause or ledger entry; market "waits for beams" with 202 beams stored and no carrier/source/ETA truth; beds still 9 after 3 homes stand (houses not registering capacity); building costs inflate beyond card price during opening; notification/objective UI stacks on phone and no build stamp visible anywhere; wall/gate proportions wrong against settlement scale and enclosure reads cosmetic, not a credited defense state. Positives: treasury goal chain guides clearly, market placement ghost reads well — preserve. Screenshot https://drive.google.com/file/d/1WLL-Z38xSygYCkdUlLgWBGE7U7K9btzZ/view?usp=drivesdk. Full detail in feedback ledger; implementation is not owner acceptance, Joseph Galaxy retry gates.


## Batch 005 approval and merge — 2026-12-31 night (fort207)

- **J-DIRECT:** Joseph approved Batch 005 merge queue and start Batch 006
  (npc_0201-0240), then explicitly approved processing the reconciled
  Batch 005 tree despite the execution-risk check.
- Sebastian audit PASS 9/10: 200 portraits npc_0161-0200, 27 magical /
  13 core, total 6,541,688 B, avg 32,708 B, max 43,164 B, manifest/hash
  exact, locked Batches 001-004 untouched. Cumulative 1,000/2,500.
- Weakness carried to Batch 006: female dwarf distinction much harder at
  thumbnail; ashkin must not read pale human. Keep 512x512 borderless
  WebP <=45,000 B, avg ~35 KB, five-stage aging/greying.
- Sequence landed: Beacon #428 fort205, trailer #456 fort206,
  Batch 005 fort207. Claude cottage #457 reconciliation separate.
  Implementation is not owner acceptance.

## Batch 006 approval and merge — 2027-01-01 (fort211)

- **J-DIRECT:** Joseph approved Batch 006 merge and start Batch 007
  (npc_0241-0280), then explicitly approved processing the reconciled
  Batch 006 tree despite the execution-risk check.
- Sebastian audit PASS 9/10: 200 portraits npc_0201-0240, 29 magical /
  11 core, total 6,902,254 B, avg 34,511 B, max 43,442 B, manifest/hash
  exact, tests 12/12, locked Batches 001-005 untouched.
  Cumulative 1,200/2,500.
- Shipped .webp.b64 (GitHub connector push is UTF-8 only); PR26 test
  adapted to b64 decode as Batch 005. Index merged onto fort210 main,
  Batch 005 rendered status preserved.
- Sequence: Batch 006 fort211 lands before Claude #472/#470/#471.
  Implementation is not owner acceptance.
