## 2027-01-01 — Sebastian · fort232 Neon PR36-38 merged (Batch013 final, 2,500/2,500, pool 500, round-2 truth)

Joseph approved processing the fresh fort231 clone and merging Neon PR36-38. All three patch SHA-256 matched Neon handoffs (PR36 0befeb1c, PR37 321aabc1, PR38 v2 1352fcf3), git apply --check clean on fort231 72552c6, applied sequentially.

- PR36 Batch013 FINAL npc_0481-0500: 20 identities x 5 = 100 borderless 512x512 WebP .webp.b64, total 2,795,386B avg 27,954, all <=45,000, manifest size+SHA 100/100, zero duplicate hashes, contact sheet visually PASS (dark calm, five-stage continuity, species readable; female dwarf npc_0487 somewhat human-looking, braided/stockier). Cumulative portraits 2,500/2,500, catalog complete at npc_0500 — no further batches unless Joseph extends.
- PR37 pool 440->480 (Batch012 joins), extended at integration to 500 with Batch013 identities + RENDERED_NPC_META 481-500 from manifest gender/species/trade; portrait-age tests updated 480->500.
- PR38 round-2 truth v2 (rebased fort231): urgent_defense outranks urgent_clothing, raid.said reset on peace/reschedule, carrier/stockpile transport visibility, progression veil thresholds flagged provisional (progression.veil_lift_folk, progression.early_clothing_folk, not Joseph-approved).
- Tests Sebastian rerun: pr36 + portrait-age + pr38 + live-ui-and-audit + objectives-agri-walls 31/31 (kit/vendor sparse-added).
- Stamp/cache fort231->fort232. Not owner-accepted; Joseph Galaxy close/reopen decides. Astra PR #476 rebase onto fort232, terrain still not approved. Claude: camp dismantle animation + non-overlap visual. Neon next: engineering round 3 / 3D character framework prototype; portrait catalog done.

## 2027-01-01 — Sebastian · fort231 quick-win/reuse round (wagon dismantle HUD, cloak/beard, regression cleanup)

Joseph direction (relayed): Astra owns building orientation, organic roads, terrain, vegetation — no competing rotation/road/terrain system from Sebastian. Sebastian: small fixes, wagon dismantle HUD coordinating Claude camp lane, regression failures without repeating fort222-225 cleanup, Lord Joseph cloak/beard, recover living-tree reference, reusable Claude components bounded audit, ledger maintained.

- Wagon dismantle HUD wired: fort-live-ui.js renderOpeningHud now offers dismantle for spare secondary wagons at camp_complete (yield shown from provisional opening.wagon_dismantle_yield logs12/planks16/iron4, not Joseph-approved), Keep-the-wagons dismiss per session, toast + save on success. Wagon 1 caravan cart never offered. Claude camp lane: visual dismantling animation still yours; logic/HUD done.
- Lord Joseph cloak/beard: cloak top ring radius .050 coincided with beard shell ~.0507 at y .80-.82 (surface intersection/z-fight); cloak top radius .062, top y .815->.806 in lord.js. Visual verify owed on Galaxy (code-read fix, not screenshot-verified).
- Regressions: raid-trial 2 reds root-caused to fort220 first-raid floor (1500s + 90s muster = 1590); test updated to floor, no weakening, 9/9. Live-ui audit stale expectations fixed: provisional registry 46->47 (PR34 wagon yield), camp_sack 12->64 (fort227/228 sacks). first-light/opening-founding fail to load in sparse tree (missing tools/fort/inspect module) — sparse artifact, not a code regression; full-tree CI decides.
- Living-tree reference recovered: Instagram reel https://www.instagram.com/reel/DhllbOUxhk6/ (@florasynth.treegenerator), tool https://florasynth.com, spec workspace/your_files/florasynth-grown-trees-spec.md (Joseph 2026-12-31 "Incorporate this", ledger piece 50). No Facebook version in records. Distinct from earlier Alan Wake 2 Living Forest reel (ledger #33, no URL recovered). Astra vegetation lane: grown-tree reference is yours to integrate.
- Tests: live-ui + camp-raising + raid-trial + early-game-truth + settler-arrival 57/57.
- Not owner-accepted; Joseph Galaxy close/reopen fort231 decides.

## 2027-01-01 — Sebastian · fort230 Neon PR32-35 merged (Batch012 2,400/2,500, identity hardening, camp truth, early-game truth)

Joseph direction: integration and small fixes round, focus integration (cinematic parked, referral credits protected); Neon PR32-35 audited and merged sequentially by Sebastian. All four patch SHA-256 matched Neon handoffs; base d724cdbd (mid-fort229), applied clean onto fort229 tree except Batch012 library-index hunk, reconciled manually (batch-012 rendered/qa 200, total 5,013,636B).

- PR32 Batch012 npc_0441-0480: 200 borderless 512x512 WebP .webp.b64, sizes 16,460-42,240 avg 25,068, manifest size+SHA 200/200 match, zero duplicate hashes, contact sheets visually PASS (dark calm, species/aging strong; female dwarf npc_0459 stocky/braided readable, female tuskkin npc_0448/0467 tusks prominent). Cumulative 2,400/2,500; Batch013 npc_0481-0500 final 100 remains.
- PR33 identity hardening: rendered pool 280->440 (Batches001-011; Batch012 joins pool next round), species/trade/family matching, pool exhaustion oldest-grave-first never steal living, grave portrait/life-story retention, person-card cached manifest + no layout jump + age-stage swap, life events expanded, pre-fort226 migration entry-age fix, and root-cause fix for fort222 red villagers test (census settle() read stale rooms/slots) — villagers 8/8 green again.
- PR34 camp/arrival truth: handcart passing lanes + wagon-tail spot booking + tent-roll opposite sides (no zero-distance collisions in tests), original wagons persist with roles (wagon_1 caravan non-dismantlable, wagon_2/3 dismantlable into ledger-recorded timber/iron, provisional yield logs12/planks16/iron4 NOT Joseph-approved), renderer shows all non-dismantled wagons after tents struck. HUD dismantle button NOT wired — Claude camp HUD follow-up.
- PR35 early-game truth: veiled menu categories no longer leak late building cards (placeholder instead), clothing chain unmasks past 12 folk, carrier view names carrier+source, foreman waits-for truthful for reserved/out-of-stock, urgent_clothing/vice/raid-floor acceptance tests.
- Tests Sebastian rerun: pr32+portrait-age+villagers+early-game-truth+camp-raising 47/47; settler-arrival+identity-library+menu+goal-granary+stone-struggle+haul+pr31 47/47. first-light/opening-founding fail to load in sparse tree (missing tools/fort module) — pre-existing sparse artifact, not this change. Known pre-existing: raid-trial 2 reds vs fort220 raid floor (Neon noted, untouched).
- Stamp/cache fort229->fort230. Not owner-accepted; Joseph Galaxy close/reopen decides. Astra PR #476 rebase onto fort230, terrain still not approved. Claude: camp HUD dismantle wiring + non-overlap visual check. Neon next: Batch013 final 100 + pool 480.

## 2027-01-01 — Sebastian · fort229 Repair50 v2 + Batches008-011 merged (2,200/2,500)

Joseph approved processing the fresh clone and merging Repair50 + Batches008-011 sequentially. Neon packages audited PASS before merge: Repair50 v2 exact authoritative 50 slots (batch-001:2, 002:4, 003:37, 004:7, 005:0, zero aetherborn false positives, background-only, figures preserved); Batch008 npc_0281-0320, Batch009 npc_0321-0360, Batch010 npc_0361-0400, Batch011 npc_0401-0440, each 40x5=200 borderless 512x512 WebP <=45,000B. Cumulative merged portraits 2,200/2,500 (npc_0001-0440); remaining Batch012 npc_0441-0480 + Batch013 npc_0481-0500 (300).

Integration notes: Batches008-010 patches carried raw .webp, converted to .webp.b64 ship format (UTF-8 push) and their tests updated to decode like Batch007; their manifest hunks predated the duplicate-trait dedup already on main, so manifests were reconciled from actual files with patch cropBox/provenance, every size/SHA-256 verified against patch literals (totals 008 6,662,268 / 009 6,915,894 / 010 7,094,266 / 011 5,625,692). Library index reconciled from manifests incl. repair-updated batch-001-004 totals. Full audit: 2,200/2,200 portraits decode, size+SHA match manifest, zero duplicate hashes. Tests: portrait-bg-repair + pr28/29/30/31 + npc-identity-library + portrait-age all pass. Weak spots carried to Batch012: female dwarf npc_0419 still human-ish, female tuskkin npc_0428 tusks small (also npc_0381/0385/0393 from Batch010). Stamp/cache fort228->fort229. Not owner-accepted; Joseph Galaxy close/reopen decides. Astra PR #476 rebase onto fort229; terrain still not approved.

## 2027-01-01 — Sebastian · fort228 ready food, settler cow

Joseph direct: founders don't need unrefined wheat (no way to refine it yet); later settlers bring livestock (a cow) to help food balance if player slow, not founding nine.

Implemented: provision wagon grain25/barley15 replaced with ready-to-eat bread45/eggs15/cooked beans15/apples20/honey15/fish-meat20 (130 food, 6 larder kinds) + cheese18/smoked18; camp bays/unload/hand caps/staging renamed eggs/beans, ASFOOD eggs/beans kinds. Later live arrivals (villagers.came, never founding fill) lead a cow in when food tight (hungry, food rate negative, or food < 6/folk provisional): cow walks in arrival scene behind party, chronicle mentions her, Realm.livestock persists in save, census milk/food +0.55/min per cow grazing pasture (first on common), slaughterCow() yields meat24 into stores. Tests settler-arrival+first-light+camp-raising 31/31. Stamp/cache fort228. Not owner-accepted; Astra PR #476 rebase onto fort228.

## 2027-01-01 — Sebastian · fort227 varied table, clothes/blankets, stockpile goal, 4x4 quarry

Joseph direct: original settlers more variety of food; spare clothes/blankets at least 12 population, transported from temporary stockpile into each house as built, winter necessities, beyond threshold shortage prompts sheep/wool/cloth/tailor; opening goal temporary stockpile into proper places (lumber, sawmill, houses, granary, warehouse, quarry) all off ground, flexible order, completion visible; stone enough lumber+sawmill+4x4 quarry at least, not three houses.

Implemented: provision wagon bread40/wheat25/barley15/apples20/honey10/fish-meat20 (130 food, larder kinds, kinds>=5) + cheese18/smoked18 + clothes18/cloth18, capacity420 provisional; camp bays/unload lots/hand caps/staging transfer for every new good. New homes seed empty (legacy migration still seeds), haul replenishment carries clothes/blankets/food/firewood from stores into each house; urgent_clothing past 12 folk prompts pasture->weaver->tailor. Stockpile goal counts 6 destinations any order, NEXT picks first missing (quarry before houses), completion event when 6/6; stacks already deplete piece by piece and are carried into first store. Quarry goal 4->16 tiles (4x4) before homes; manifest stone74 = camp8+lumber26+sawmill40 exactly, quarry tiles cost wood24 not stone, house180+warehouse120 stone from quarry production. Tests first-light+camp-raising+opening-founding+goal-granary 33/33, stone-struggle included 27/27 subset. Stamp/cache fort227. Not owner-accepted.

## 2027-01-01 — Sebastian · fort226 portraits in game, age-aware bio, founding smokeleaf

Joseph direct: click a person and see their portrait at the age they are now; biography knows entry age (1 vs 15 differ); founders bring generous smokeleaf (leaf180). Persistent identity Batches 001-007, entry age + life events saved/migrated, person-card portrait+bio, leaf bay/bales/unloading/staging wired (first-light leaf180 asserted). On fort225 main, realm untouched, builder fix intact. Tests 10/10 + 11/11 + 20/20 + 5/5; villagers known fort222 red. Stamp/cache fort226. Not owner-accepted.

## 2027-01-01 — URGENT builder fix merged (fort225, PR #475)

- Duet PR #475 merged by Sebastian (merge 1dd0e973) on fort224 main. Fort222 stored the workforce count as `this.hands`, shadowing Realm.hands() (builders per job); ordering any building threw `this.hands is not a function`, sites stayed 0%, cards would not open and redraw stopped. Fix renames count to `this.workers`; no rule, price or count changes, fort222 workforce-from-actual-people stays.
- PR evidence: cottage 0% after ten minutes town time on fort222, stands within 150 seconds with fix; new fort-pre-astra-bundle test fails on fort222. Whole Fort set reported 26 red vs 30 at fort221 / 71 at fort222; one red new since fort221 is fort222's own villagers `they stay who they are`, left for follow-up. Not tried on phone.
- Stamp/cache bumped fort224->fort225 in this follow-up; ledger, fleet brief and Astra handoff updated. Astra ready: terrain/scale/inn/Lord Joseph lane clean, terrain not approved, world redevelopment not complete. Not owner-accepted; Joseph Galaxy close/reopen + fresh-save build decides.


## 2027-01-01 — Gemini Cycle 90 Athenaeum mobile integrated (fort224)

- Joseph approved processing the Cycle 90 clone 2027-01-01 12:53 PST. Patch applied unchanged on fort223 main (bb8fbbe): only pillars/athenaeum/app.css + room.css. Touch targets 44px (library pills/chips/cells/summaries/titles/track), mobile place-card opacity 0.82, --place-h clamp(390px,57svh,500px), dock-clear shelf heading in after screenshots.
- Correction kept: intake "100% unoccluded" book claim is false — title overlaps book/table in after-room capture; --place-h increase not guessed at integration, filed as Athenaeum follow-up (Cycle 92+), not a Cycle 90 redo. Shared kit a.skip 40px left alone.
- Cycle 91 Academia feedback already left in Drive drop folder. Tests athenaeum-room/library/athenaeum 22/22. Not owner-accepted; Joseph Galaxy close/reopen decides.

## 2027-01-01 — fort223 visible settler walk-in (Sebastian, Astra not ready)

- Arrival scene state in villagers.came(): party ids, mode, home, goods. Crowd draws 45s walk-in from off-map (wagon behind by road; from dock side by boat), lane offsets so nobody overlaps, adults carry sacks, then unload at home. Arriving people excluded from other crowd parts during scene (no duplicates).
- Supplies still booked exactly once in came(); scene is physical event, no new constants. Tests: settler-arrival 6/6. Villagers suite flaky pre-existing (random seed, 1-2 fails varying).
- Not owner-accepted: Joseph Galaxy close/reopen + fresh-save arrival decides. Claude camp full non-overlap/wagon dismantle still owed; Astra terrain/scale/inn untouched.

## 2027-01-01 · Sebastian · pre-Astra cleanup bundle (fort222)

Joseph asked what else Sebastian could fix before handoff to Astra so Astra does not waste time on bullshit. Fixed: workforce/eaters from actual residents age>=14, not beds (children no longer work; beds still cap/trigger arrivals); loose-stone gatherers visibly walk out and carry stone back (errands gather trips); settlers-on-the-road count on pop button; camp handcarts keep opposite lanes mid-route (measured cart-cart min 0.000 before; shared-destination crossing remains Claude camp lane); first wagon persists parked after camp packs as saved caravan cart. CI stale-expectation reds fixed: GOALS 39->40, PR23 provenance pattern, active-world raid test past fort220 floor, first-light wood 220->429, provisional count 43->46. Audited already-done: carrier truth, progression veil, save/sync, SW. PRs #310/#279 closed superseded; #378 adapt (Astra), #137 Joseph phone. Handoff: docs/agents/handoffs/astra-pre-handoff-cleanup-20270101.md. Terrain/scale/inn left to Astra, terrain not approved. Joseph Galaxy acceptance owed.

## 2027-01-01 · Sebastian · fort221 Batch 007 NPC portraits

Neon PR27 Batch 007 (npc_0241-npc_0280, 40x5=200 borderless 512x512 WebP, 6,884,960 B, avg 34,424.8) audited PASS 9/10, Joseph approved processing/merge and blind-approve continue (Batch 008 relayed). Applied on fort220 (early tweaks landed first, no stamp collision), shipped as .webp.b64 text (connector UTF-8 only), manifest/index reconciled programmatically against deduped-traits main (cropBox from patch, size/SHA verified against files). Cumulative 1,400/2,500. Weaknesses carried: no female dwarf in 006/007, female tuskkin npc_0243 tusks small, aetherborn white hair weakens old-age read. Tests batch007 + identity library 6/6. Joseph Galaxy/Settlers acceptance owed.

## 2027-01-01 · Sebastian · early-game tweak bundle (fort220)

Joseph fresh save imminent, asked for easy tweaks so the run is not wasted. Before: build menu named every late building from minute one; one tap placed+charged a gate; first raid could draw at ~8 min pop 9 (building times grew fort202, raid clock did not); no build stamp in HUD; bigger plans silently cost multiples of tile price. Carrier truth (foreman.js waits-for carrier/source) and objective order (lumber -> sawmill/quarry4 -> homes) already existed, left alone. fort220: menu veils late buildings behind one placeholder tile per group while town small (no townhall, folk<25; sandbox/free and already-built unveil; search filtered too; threshold/early list provisional); gate confirms on ghost like buildings; first raid floor provisional raids.first_earliest_seconds=1500 (25 min, registry 46, Astra numbers unchanged); HUD save line appends fort stamp; size cost labelled as multiple of plain tile price. Tests early-tweaks 4/4, stone 3/3, settler 6/6, menu+metadata+raid-trial+live-ui 28/28 (three.js loader stub, sparse tree). Joseph Galaxy fresh-save acceptance owed.

## 2027-01-01 · Sebastian · early settlers from off the map (fort219)

Joseph: births are 0-1 and useless for a long time; all early new settlers come from off the map by boat or caravan and unload supplies to help progression; housing must not fill instantly. Audit: folk beds-derived, Villagers.settle() materialized people in homes (50% newborn / instant migrant household, no travel or supplies). fort219: housing vacancy triggers a travelling party, travel delay provisional settlement.arrival (base 60s, hunger x1.5, food surplus x0.85, mood 0.65-1.15, registry 45), one household per arrival, boat with a dock else caravan, per-adult food20/logs24/stone8/gold3 unloaded via storeGoods + origin ledger offmap_arrival settler_caravan/boat, toast/chronicle say how they came. No births below pop 40, early households adult-heavy (max one child), en-route party persists across reload, no supplies on first fill/reload. Stale fort217 manifest test fixed (beams134/planks163). Tests settler-arrival 6/6, villagers 8/8, stone 3/3, live-ui 13/13 (three.js loader stub, sparse tree). Owed: visible caravan/boat walk-in + unloading animation, labor follows arrivals not beds. Joseph Galaxy acceptance owed.

## 2027-01-01 · Sebastian · stone struggle until quarry (fort218)

Joseph: "What do you recommend. We can also make them struggle and set up the economy to force you to collect stone randomly on the map until you save enough for a quarry" — Sebastian recommended struggle, starting stone NOT raised; Joseph approved landing fort218. Audit: loose gathering was invisible 0.72 stone/min per spare person (1.44/min after sawmill, 50-125 min to 180 = stall), quarry tiles cheap (24 wood, no stone, 9.6/min/tile) but Next taught homes (180 stone) three goals before quarry, later gift 280 trivialized stone. fort218: quarry4 goal between lumber camp and homes (gift 80 stone), later 8-tile gift 280->80, loose rate .18->.30 provisional opening.loose_stone_rate (1.2/min per spare person, registry 44), stone breakdown exposes "N people gathering loose stone, +X/min", shortage hint names quarry tiles cost only wood. Sim: gift80 + 4 tiles at half nominal efficiency reaches 180 in ~2.6 min (<=10 test); loose-only still >=30 min. Visible loose-stone collectors still owed (core law). Tests stone-struggle/stores-breakdown/goal-granary 9/9; fort-live-ui 12/13 with pre-existing fort217 manifest expectation failure (134 vs 39, identical on clean main). Joseph Galaxy acceptance owed.

## 2027-01-01 · Sebastian · pre-sawmill trickle removed, wood math, refined start (fort217)

Joseph Galaxy: beams/planks trickling in before any sawmill (confirmed), wood subtype sum reading 315 vs 273 headline, ran out of wood and could not build sawmill; direction: costs unchanged, start more refined wood vs timber. Audit confirmed Realm.saw() abstract log conversion (base 12/min + lumber bonus). fort217: saw() creates nothing without a standing sawmill; present = visible sawmill trade batches only, away = sawmill-only simulation. Store breakdown states timber+beams+planks = wood equation, firewood labelled separate/not counted (own cap), same kept-apart note for stone/iron/gold extras. Provisional manifest flagged: timber wagon logs164/beams134/planks163 capacity461; camp+lumber leave exactly sawmill beams95/planks114/stone40, sawmill logs171 from lumber camp; camp plan 123.3s->134.2s. Three-house stone180 gap flagged in ledger. Tests haul/stores-breakdown/opening-founding/camp-raising 47/47. Joseph Galaxy acceptance owed.

## 2027-01-01 · Sebastian · Astra PR #474 campaign continuity + SW repair (fort216)

Merged PR #474 (merge acd4453, head 4499043): guest/sandbox/alternate-campaign sync isolation; trade purse by road/sea settling only on arrival surplus, shortage returns purse, blocked landing retains shipment, purchase returns as freight unloading once to haul pile; foreign town halls off road incl. existing saves; raiders tracked along border roads with orders preserved through travel; merchant traffic followed from home reports; travel clock installed before first frame. Release blocker fixed: missing comma after camp-moving.js in sw.js SHELL prevented the Hub service worker starting on fort215 (main sw.js SyntaxError line 252; PR head parses), so installed copies could miss updates; shell now covers complete Fort module graph incl. campaign-border/kingdom-visit/inactive-home and excludes retired six-town world/. Install CRITICAL-gated, skipWaiting + clients.claim. CI: journey/table/atlas-browser/browser-proofs(rest) success; checks + browser-proofs(fort) failure (same jobs red on main fort210 sequence). Stamp/cache bumped fort215->fort216 in this follow-up. Joseph Galaxy acceptance owed; terrain not approved.

## 2027-01-01 · Sebastian · PR #473 + Claude #472/#470/#471 integration (fort212-215)

Joseph adopted the PR #473 integration recommendation (J-DIRECT adoption act; recommendation content J-ADOPTED:ChatGPT): integrate the single-active-world foundation now as the default, stop developing the obsolete six-town/AI-territory map, do not approve current terrain quality, begin masterpiece handcrafted-map redevelopment immediately after integration, do not declare world redevelopment complete. Sebastian owns integration; Astra returns to a clean integrated foundation for terrain. Rollback point: fort211 fa8856f3.

fort212 PR #473: one home territory default, four provisional persistent kingdoms, Atlas travel by road/sea, home headless during visit, earlier saves separate. fort213 Claude #472 reconciled preserving arrival: nine walk in, wagons unloaded piece by piece, stockpile depletes, tents from parts; Sebastian fixes: logs/beams cart-only per Joseph hand caps (two handcarts, provisional constants registered opening.camp_cart/camp_pace, NOT Joseph-approved), legacy half-built camp wagon goods recovered into stockpile with camp cost not taken twice. Camp tests 20/20. fort214 Claude #470 payday/beds/null. fort215 Claude #471 house variation with plain/carrying split so far view keeps variation and ghost does not clobber shadow LOD. Audit fixes: cloud sync key passthrough, invalid-site save refused before write, legacy convoy migration, raid alert on said, siege/forced/raiders persist across save/travel. Rows/payday/beds/campaign tests 17/17. Claude sawyers/stores branches left for Claude. Joseph Galaxy acceptance owed for all; terrain not approved.

## 2027-01-01 · Sebastian · Neon PR26 Batch006 portraits (fort211)

Joseph approved Batch006 merge and start Batch007, and explicitly approved processing reconciled tree despite execution-risk check. 200 portraits npc_0201-0240, 29 magical/11 core, avg 34.5KB max 43.4KB, cumulative 1200/2500. Shipped .webp.b64; test adapted to b64 decode. Audit PASS 9/10, tests 12/12. Lands before Claude #472/#470/#471. Joseph acceptance owed.

## 2026-12-31 · Sebastian · Duet PR #464 sun/moon eclipse (fort210)

Joseph exact-reel directive. Cratered Moon slides over glowing Sun, eclipse vortex/stars, reverse to morning, drag Moon, reduced-motion slide, natural dusk/dawn sync, guard lanterns, clearer night fog. Merged onto fort209; daynight tests 14/14 rerun. Stamp/cache fort210. Joseph Galaxy visual/sound/smoothness acceptance owed.

## 2026-12-31 · Sebastian · Claude PR #462/#463 flashing + title page (fort209)

Joseph directed title page and authorized low-effort glitch fixes. Notices stop flashing (root-cause perch measurement), site waits truth, Train soldiers drill, version readout; loading → Load/Start/Settings → film every time with Skip → town/camp choice. Merged onto fort208; targeted tests 58/58 rerun. Stamp/cache fort209. Joseph Galaxy acceptance owed; arrival/camp/stockpile still fix round.

## 2026-12-31 · Claude · The Fort, where the gold goes, and the beds (claude/fort-gold-beds)
Gold that vanished was payday, and nothing said so: now a notice, a line and a true forecast in the treasury. Beds in the camp are counted as the town counts them, the floors card no longer prints "null", and a trained soldier is announced. No price, wage or rule changed.

## 2026-12-31 · Claude · The Fort, a street of different houses (claude/fort-rows)
Cottages, houses and townhouses have five looks (straw, tiles, pitch, walls, oak) and a second form of roof with ends that lean in, by the tile they stand on, so neighbours always differ. Price, floor plan and paths unchanged.

## 2026-12-31 · Sebastian · Claude PR #457 cottage footings (fort208)

Joseph approved Claude cottage work and higher prices. Dug stone footings/oak frame, cottage first, houses/townhouses same way, one-coat thatch, cleaner plaster. Reconciled onto fort207 main (Beacon/trailer/Batch005 preserved); stamp/cache fort208. Claude tests claimed 1,475 Fort set + focused reruns; phone speed not checked, finished home up to ~2x triangles close up. Joseph acceptance owed.

## 2026-12-31 · Claude · The Fort, the way in (claude/fort-front-door)

Joseph, 20:37: loading screen, then Start new fort / Load existing fort / Settings, then the film every time with Skip, then the town or the place for the camp; "why don't you own this whole thing?" New `js/front-door.js` on top of Duet's film (#456). The people walking in after he has chosen, and the camp built by hand, follow in a pull request of their own.

## 2026-12-31 · Claude · The Fort, small fixes from the feedback file (claude/fort-quick)

Notices no longer flash between top and bottom on a phone. A site says "Stone on the way" or "Waits for a carrier" instead of "Waits for stone" when there is stone. Train soldiers from an empty army. Dismiss says what it does. The version stands on the save page. A quieter building grid. Joseph allowed it at 20:24.

## 2026-12-31 · Claude · The Fort, homes that stand on something (claude/fort-cottage)

Joseph: "The cottage looks lazy like its all blocks on the bottom no timber or footings." Cottages, houses and townhouses now go up from a dug trench, field stones, hearth and paving, oak on the stones, sticks and clay, and one coat of thatch. New `js/cruck.js` and `js/thatch.js`. Level 1 wood: cottage 88 to 135, house 120 to 144, townhouse 200 to 275 (Joseph: "If its more resources and more realistic its ok to change all buildings"). Not accepted by him yet.

## 2026-12-31 · Sebastian · Neon PR25 Batch005 portraits (fort207)

Joseph approved Batch005 merge queue and start Batch006, and explicitly approved processing reconciled tree despite execution-risk check. 200 portraits npc_0161-0200, 27 magical/13 core, avg 32.7KB max 43.2KB, cumulative 1000/2500. Shipped .webp.b64; test adapted to b64 decode, passes. Female dwarf still reads braided human at thumbnail — push harder Batch006; ashkin must not read pale human.

## 2026-12-31 · Sebastian · Duet PR #456 opening film (fort206)

Joseph's trailer plays before a new town, Skip/sound, upright + wide cuts streamed not precached, saved towns never load it, offline fallback begins town, replay from town page/Realm. Merged 65f6c21; stamp/cache fort206. Joseph Galaxy acceptance owed (sound start, fade feel). Arrival/camp/stockpile still Joseph 0/10 fix round.

## 2026-12-31 · Sebastian · Duet PR #428 Beacon (fort205)

Joseph approved merge. Ten stages, carriers/carts bring only spare goods, masons use Claude staging ground fetch stone by stone and wait when load missing, fire under golden dome, rotating night light 40s. No raid warning (Astra #378 hooks in wonder.js hits()). Night slowest ~+20% software-rendered, not Galaxy. Red checks inherited main. Trailer/sun-moon Duet next; Drive fetch 10MB limit, small copy until full quality in pieces. Joseph phone acceptance owed; Beacon save cannot roll back to release without it.

## 2026-12-31 · Duet · The Fort, the Beacon: ten stages and the light

FD-35, started again at Joseph's word ("Start the Beacon"). `js/beacon.js` the building, `js/rising.js` how it goes up, `js/wonder.js` the rules and every word, `js/lantern.js` the light. Built from what the town can spare; no cost, cap or carrying number of anything else changed. No raid code: the raid warning comes with Astra's hooks (#378), and `wonder.js` `hits()` is where it asks. Kept by `army.js` beside the town's own record. No stamp raised.

## 2026-12-31 · Sebastian · Neon PR24 Batch004 portraits (fort204)

Joseph approved merge queue. 200 portraits npc_0121-0160 magical peoples, avg 35.1KB max 43.5KB, cumulative 800/2500. Shipped b64 like prior batches. 428/trailer/sun-moon held for Duet.

## 2026-12-31 · Duet · The Fort, Joseph's film before a new town

His trailer plays once before a new town and fades into First Light; Skip and sound on the screen, a cut of its own for an upright phone, "Watch the film" on the town's page and in Realm. Saved towns never load it, and the town begins without it when it can't be had. `js/overture.js`, `tools/fort/film.mjs`, [what is where](../docs/agents/handoffs/duet-opening-film.md). No stamp raised.

## 2026-12-31 · Sebastian · Neon PR23 magical catalog (fort203)

Joseph approved 6-species roster 56/44. Integrated PR #450 onto fort202 main, restamped fort203 (428 Beacon held for Duet refit). Locked 600 untouched. Batch004 cleared for Neon.

## 2026-12-31 · Duet · The Fort, the sun and moon switch

One tap under the hour turns day into night through an eclipse and back, after Joseph's reel ("pretty much exact"). `js/eclipse.js` the picture, `js/daynight.js` the switch, `js/nightwatch.js` lanterns for the watch, `art/moon.webp` 29 kB. It sets the hour as the slider does; clock, speed and everything else are left alone. 14 tests. Handoff `docs/agents/handoffs/duet-sun-moon.md`. Not accepted by Joseph, not tried on his phone.

## 2026-12-31 · Sebastian · Claude PR #444 building times (fort202)

Joseph approved longer times all buildings. Cottage ~62s, house ~68s, sawmill ~112s, warehouse ~131s, keep ~698s L1; builder beside 32%->91% (Claude claim). Early raid/hunger pacing risk, no phone timing. Integrated after 427. Joseph acceptance owed.

## 2026-12-31 · Sebastian · Claude PR #427 construction staging (fort201)

Joseph approved sequence. Staging ground per site, builders fetch/carry/set, trestle/mortar/rope, visible waiting. Integrated onto fort200 main; screenshots remain on claude/fort-staging. Pacing (houses rise faster than carry) Joseph call. Phone acceptance owed.

## 2026-12-31 · Sebastian · Claude PR #415 stairs (fort200)

Joseph approved sequence. Wall-hugging flights, corner landings, 39° pitch, dollhouse cutaway, walk climbs visible stairs. Integrated onto fort199 main; screenshots remain on claude/fort-stairs branch. Joseph phone acceptance owed.
## 2026-12-31 · Claude · The Fort, building takes longer and every piece has hands on it

Joseph, asked whether building should take longer so that somebody carries and sets every piece: "Yes for all buildings though." A cottage takes about a minute, the largest a quarter of an hour. The work is cut into turns, one man to a stretch, and its parts move only while he is at it (`gangs.js`). [Times and measurements](../docs/agents/handoffs/claude-builders.md). On top of #415 and #427. No cost, income or stamp changed. Not accepted by Joseph yet.

## 2026-12-31 · Claude · The Fort, building sites with a staging ground

Joseph: "Do the staging site is ok that seems like a good use of resources next". Every material has its own staked place beside the building, builders fetch each piece from there, and wait by the empty place when a load is missing. Timber looks like timber, the ground under it is trodden. [What is where, and what is still weak](../docs/agents/handoffs/claude-builders.md). On top of #415. No rule, cost, time or stamp changed. Not accepted by Joseph yet.

## 2026-12-31 · Sebastian · Duet PR #419 rendering slide-again (fort199)
## 2026-12-31 · Duet · The Fort, the map slides again (fort194 had switched it off)

`still.js` looked for the ground shader's last words letter for letter. Since fort194 they give another color (`mix(r,edgeFog,border)`), so it gave up and the whole scene was drawn in every frame, for everybody. It reads whatever color stands there now. Ten unit tests that were red since fort194 are green again. No stamp raised.

## 2026-12-31 · Sebastian · ChatGPT PR #429 Fort First Light (fort198)

Joseph approved merge after audit. Refugee opening: three wagons/nine refugees travel woodland track, HUD hidden, choose clearing with camp/stockpile/wagon-bay rope plan, visible unload into growing stockpiles, tents raise in stages, stores zero until camp complete, then lumber objective. Home returns to town not Lord; minimap settlement/camera indicators; strategic zoom nautical chart (compass, scale, depth shading) replacing fog border. Wall count uncapped, done requires 30+ and enclosure, close-perimeter guidance to gap. Supply-shortage guidance. Established saves keep inventory/skip refugees (tested). Audit: head a000c49, base 7f1edf0, 41 files +918/-457, screenshots inspected real, focused tests 29/29 on merged tree. Perf -11.3% worst-5% is SwiftShader only, not Galaxy. Southern coast/harbor/default kingdoms still pending; #419 shader-cache fix not in this PR, preserve on integration; #428 Beacon conflicts in 8 files, second merger resolves. Joseph phone acceptance owed.

## 2026-12-31 · Claude · The Fort, stairs that make sense

Joseph on the first ones: "These stairs are not logical." Now a stair goes up along one wall, turns on a landing in the corner and goes on along the other (`stairs.js`, `houseplan.js`). Looking in from above, the walls behind stand whole. Follows #396, #397, #399 and #400 (fort196) and puts the stairs right everywhere: the view, the walk, the furniture, the inspector, the phone page. [What is where](../docs/agents/handoffs/claude-houses.md). No rule, number or stamp changed. Not accepted by Joseph yet.

## 2026-12-31 · Claude · The Fort, houses from one floor plan

[The plan, its form for Duet, and what is not done](../docs/agents/handoffs/claude-houses.md). Any mix of 0 to 3 storeys per tile, with bedrooms upstairs, stairs that line up and a chimney over the fire. New `houseplan.js` and `planrooms.js`; `homes.js`, `inside.js`, `peek.js` read it. On top of #358. No rule, number or stamp changed. Not accepted by Joseph yet.

## 2026-12-31 · Sebastian · Duet stack PR #396/#397/#399/#400 (fort196)

Joseph approved sequence after PR429. still.js shader-ending match hardened so cached ground picture slides again (fort194 kingdoms edge color had disabled it; ~2.3s to ~0.4s per picture no-GPU, Duet claim). Preserved alongside PR429 haze change. Joseph phone timing owed.
## 2026-12-31 · Claude · The Fort, building sites with a staging ground

Joseph: "Do the staging site is ok that seems like a good use of resources next". Every material has its own staked place beside the building, builders fetch each piece from there, and wait by the empty place when a load is missing. Timber looks like timber, the ground under it is trodden. [What is where, and what is still weak](../docs/agents/handoffs/claude-builders.md). On top of #415. No rule, cost, time or stamp changed. Not accepted by Joseph yet.

## 2026-12-31 · Claude · The Fort, stairs that make sense

Joseph on the first ones: "These stairs are not logical." Now a stair goes up along one wall, turns on a landing in the corner and goes on along the other (`stairs.js`, `houseplan.js`). Looking in from above, the walls behind stand whole. Follows #396, #397, #399 and #400 (fort196) and puts the stairs right everywhere: the view, the walk, the furniture, the inspector, the phone page. [What is where](../docs/agents/handoffs/claude-houses.md). No rule, number or stamp changed. Not accepted by Joseph yet.

## 2026-12-31 · Claude · The Fort, houses from one floor plan

[The plan, its form for Duet, and what is not done](../docs/agents/handoffs/claude-houses.md). Any mix of 0 to 3 storeys per tile, with bedrooms upstairs, stairs that line up and a chimney over the fire. New `houseplan.js` and `planrooms.js`; `homes.js`, `inside.js`, `peek.js` read it. On top of #358. No rule, number or stamp changed. Not accepted by Joseph yet.

## 2026-12-31 · Sebastian · Duet stack PR #396/#397/#399/#400 (fort196)

Joseph approved sequence after PR429. still.js shader-ending match hardened so cached ground picture slides again (fort194 kingdoms edge color had disabled it; ~2.3s to ~0.4s per picture no-GPU, Duet claim). Preserved alongside PR429 haze change. Joseph phone timing owed.

## 2026-12-31 · Sebastian · ChatGPT PR #404 independent kingdoms opt-in (fort194)

Joseph approved merge as opt-in ?kingdoms=1 after fort193, NOT default. Southwest diagonal coast / NE mountains map, four independent computer kingdoms with local economic simulation, functional merchant trade (physical cargo haul pile, influence, unsold return), separate save namespace, original map/save untouched. 16 MB screenshots stripped from repo; invented constants registered provisional (registry 33 -> 40, 0 unflagged). Foreign realms 2D strategic only; ~11% SwiftShader perf regression, Galaxy/Joseph acceptance owed before any default flip. Governing-document approval still Joseph pending.

## 2026-12-31 · Sebastian · Neon PR20 Batch 001 portraits (fort193)

Joseph approved Batch 001 (QA pass 8.5/10) and merge after fort192, then Batch 002. 200 borderless square-crop 512x512 WebP portraits (npc_0001-0040 x 5 ages), manifest/index hashes verified. Female dwarf/halfling species distinction weak in bust crop — strengthen in later batches. Priority 5 sculptural redo remains Astra/Claude work.

## 2026-12-31 · Claude · The Fort, houses from one floor plan

[The plan, its form for Duet, and what is not done](../docs/agents/handoffs/claude-houses.md). Any mix of 0 to 3 storeys per tile, with bedrooms upstairs, stairs that line up and a chimney over the fire. New `houseplan.js` and `planrooms.js`; `homes.js`, `inside.js`, `peek.js` read it. On top of #358. No rule, number or stamp changed. Not accepted by Joseph yet.

## 2026-12-31 · Sebastian · Neon PR19 catalog remediation (fort192)

500 identities schema v2, 2,500 anchors audited, zero expanded-blocklist IP hits, name/gender/voice aligned, surname period-48 broken (3/412), 216 bio openings, .webp borderless square crop (Joseph delegated). Portraits unpaused after merge; 40/2,500 rendered. Priority 5 sculptural redo NOT done.

## 2026-12-31 · Sebastian · Neon PR18 forest species + living expansion (fort191)

Beech/cedar rendered species, Woods.expand saplings persist/grow/clear, ghost contrast/fog. Constants registered provisional (33); expSeq collision guard. Sculptural visual redo NOT done (Astra inn/map/scale, Claude houses). Galaxy/Joseph visual acceptance owed.

## 2026-12-31 · Sebastian · Neon PR17 UI wiring truth (fort190)

Real non-pausing first-build splash, dynamic Realm getters, NPC pagination/escaping, live weather/hour/lanterns, sandbox namespace isolation, 8-check integration audit with 5 negative probes. Sandbox still gold-state demo; Galaxy owed.

## 2026-12-31 · Sebastian · Neon PR16 playtest defects (fort189)

Boot render/minimap, enclosure definition/gap highlight/road-through-gate, gate replaces wall, raid outcome banner, spearmen off roofs, toast clearing, Walk-as-Lord guard, storage-cap notices, interior placement/market-facing, dawn/fire clamps. SwiftShader only; Galaxy owed.

## 2026-12-31 · Claude · The Fort, houses from one floor plan

[The plan, its form for Duet, and what is not done](../docs/agents/handoffs/claude-houses.md). Any mix of 0 to 3 storeys per tile, with bedrooms upstairs, stairs that line up and a chimney over the fire. New `houseplan.js` and `planrooms.js`; `homes.js`, `inside.js`, `peek.js` read it. On top of #358. No rule, number or stamp changed. Not accepted by Joseph yet.

## 2026-12-31 · Sebastian · Economy sheet counts + payday toast (fort185)

## 2026-12-31 · Sebastian · The Fort, Duet furniture layer (fort188)

PR #358 merged after #351 (fort187): furniture as its own layer for rooms of
any shape and mix of storeys (`furnish.js`), never in a door/stair/path,
switched on with `?furniture=1`; live buildings unchanged until Claude's
floor plan (cottage first, Joseph lane correction 2026-12-31). Furnish tests
14/14 locally; CI failures inherited from main only. Galaxy timing/acceptance
still Joseph's.

Economy & Batched Payday sheet no longer shows `undefined` for Households / Workers / Arrears: `renderEconomyLegibilitySummary()` now returns `householdCount`, `workerCount`, `workersInArrears`. Payday toast reads the real `runBatchedPayday()` contract (`executed`/`cyclePaid`/`unpaidWorkers`/`cycleUnpaid`) instead of nonexistent `ok`/`wagesPaid`/`arrearsCount`, so a run payday no longer reports "not due yet". Sequenced after raid fort183 and Neon PR14 fort184 as logged. Regression assertions in `proofs/unit/fort-raids-and-economy.test.mjs`.

## 2026-12-31 · Sebastian · Neon PR14 opening + four rulings (fort184)

Integrated Neon Priority 1 playable opening/camp truth onto current main (raid fort183 preserved; Neon raid formula dropped). Joseph approved Sebastian Town Rating weights as provisional: pop 5, real building 10, upgrade 10, gold 0.02; tiers Hamlet 50/Village 120/Town 250/Fortified 450/City 800; king rumors 100/inspectors 300/armed force 800. Economy undefined fix sequences after this as fort185. Headless DOM boot: pop 0, valid clearing, 9 named settlers, 0 console errors; screenshot capture black in SwiftShader rig, Joseph phone acceptance owed.

## 2026-12-31 · Sebastian · Astra raid numbers in ordinary Fort play

Joseph picked Astra's raid numbers over Neon's. Ordinary raids now use Astra's hidden defense/wealth ceiling, cadence, story draw, first-raid muster and wipe recovery; exact defense rating stays developer-only and tuning remains provisional pending Joseph's play. Wall check: barracks + 110 level-1 walls + Lord, no soldiers/enclosure/wealth = 178 defense, ceiling 18; 500 gold raises ceiling to 19; enclosed/level-2 walls reach ceilings 20-26.

## 2026-12-31 · Claude Duet · The Fort, first person no longer locks up a slow device

[The two causes and the times](../docs/agents/handoffs/duet-walk-smooth.md#the-switch-to-first-person-that-locked-the-game-up-sebastians-playtest-31-dec-2026). `detail.js`, `glsl.js` (the ground, same picture to the last bit), `main.js` one line, `models.js` (a slit in far walls), `eye.js`. In pull request 343, drawing only, no stamp. Sebastian integrates.

GitHub's browser, no graphics chip, 384 by 832, main (fort186) against this: to eye level 5.1 s, now 0.04; longest hold 4.9 s, now 0.7; a screenshot during the walk 10 to 12 s, now under one. Not yet timed on the Galaxy.

## 2026-12-30 · Claude Duet · The Fort, the controls

[What he feels, and 750 walks before and after](../docs/agents/handoffs/duet-controls.md). New `feet.js`; `stroll.js`, `indoors.js`, and the near plane in `eye.js`. A pretended thumb, `tools/fort/thumb.mjs`, walks through any building and names what holds him. On top of the smooth walk (#343), no stamp. Sebastian integrates.

## 2026-12-30 · Claude Duet · The Fort, walking and entering, smooth

[Causes, numbers before and after, and how to time it on the phone](../docs/agents/handoffs/duet-walk-smooth.md). `eye.js`, `army.js`, `indoors.js`, `stroll.js`, new `pace.js`, and the speed test in `main.js`. Drawing only, no stamp. Sebastian integrates. Not yet measured on Joseph's phone.

## 2026-12-30 · Astra · The entrance and guest links

[Access and testing](../docs/architecture/HUB-ACCESS.md). First Fire now travels through the harbor to the bronze seal. All 72 HTML entries reached the password screen in a clean local Chromium profile. Tested the seven-day limit, cross-tab lock, Kin workspaces, a wall placed in a guest Fort and offline reload. No physical handset measurement. Keep the enrollment, invitation fragments and browser sessions out of screenshots and test logs. The published source is public.

## 2026-12-30 · Claude Duet · The Fort, furniture as its own layer (3 of 3)

[The form a floor plan hands its rooms over in, the rules, and what was measured](../docs/agents/handoffs/duet-furniture.md). `furnish.js` puts furniture by rule into rooms of any shape on any mix of storeys: never in a door, on a stair or in the way between them. Nothing changes in the live game until Claude's floor plan is there; `?furniture=1` shows it in today's houses and `tools/fort/furniture.html` in any house you tap together.

## 2026-12-30 · Claude · Fort 181, lighter shadows on slow phones

[What it does and how little it changes](../docs/agents/handoffs/claude-shade.md). `scene.js` only. Drawing only. Sebastian integrates.

## 2026-12-30 · Claude · Fort 179, the lag at home and in Claude's town

[Cause, numbers and what did not improve](../docs/agents/handoffs/claude-lag.md). `still.js`, `scene.js`, and the speed test in `main.js`. Drawing only. Part of the cause was Claude's own Fort 171. Sebastian integrates. Not yet measured on Joseph's phone.

## 2026-12-30 · Claude · Fort 176, yards (renumbered from Claude fort174 on integration) that show full, starved or flowing

[What he sees, where a yard goes, and what is still rough](../docs/agents/handoffs/claude-yards.md). One real piece for each unit, staked out to Astra's limits, no icons. Presentation only. Sebastian integrates.

## 2026-12-30 · Claude · Fort 171, black flashes and heavy frames

[Causes, numbers and what did not improve](../docs/agents/handoffs/claude-smooth-frames.md). `scene.js`, `still.js`, `turf.js`. Needs #315 beside it. Sebastian integrates. Measured in a test browser at phone size, not on Joseph's phone.

## 2026-12-30 · Claude · Fort 170, home deliveries no longer recount the town

[Cause, numbers and one side effect](../docs/agents/handoffs/claude-recount.md). One line in `realm.js`, on its own. Sebastian verifies and integrates. Measured in a test browser at phone size, not on Joseph's phone.

## 2026-12-30 · Astra · Fort 167 candidate

[Civic defenses and opt-in raid trial](../docs/agents/handoffs/astra-raid-trial.md) build on #309. Sebastian integrates. Raid tuning pending Joseph’s approval.

## 2026-12-30 — Astra · Physical producer stores
[Pickup checks and save recovery](../docs/agents/handoffs/astra-producer-storage.md) over #308. Sebastian integrates. Preserve the winter relief rule.

## 2026-12-30 — Astra · Town news
[Pending requests and phone raid controls](../docs/agents/handoffs/astra-town-news.md). Includes the Fort 163 report test update. Verify in the integrated build.

## 2026-12-29 — Astra · partial cart returns and winter fuel
Follow #301 with [the recovery checks](../docs/agents/handoffs/astra-cart-returns.md). Cancel a paid stop while the cart is on the road and reload before the next stop. Keep the full-store pickup tests.

## 2026-12-29 — Astra · connected quarry candidate
After #300, [quarry controls, captures and measured costs](../docs/agents/handoffs/astra-quarries.md). Keep direct owner feedback from conversations and independent playtests distinct in the [Fort handoff](../docs/agents/prompts/fort-next.md).

## 2026-12-29 — Astra · site delivery and cart dispatch candidate
After #299, test a busy camp with one cart and several overdue yards. [Delivery evidence and handoff](../docs/agents/handoffs/astra-dispatch.md). Rerun the complete Fort browser check before integration.

## 2026-12-29 — Astra · warehouse candidate
Extends Muse #298 and Neon 1.1.0. [Warehouse tests and captures](../docs/agents/handoffs/astra-warehouse.md) cover live carts, storage and inspection. Check the [full feedback follow-up](../docs/agents/handoffs/fort-feedback-20261229.md) at session start. Preserve the three Neon packages and all civic registrations. Reconcile the release token against main.

## 2026-12-29 — Fort 157 Neon three packages (Muse integration, Joseph approved)
Neon warehouse inventory v2 (orig 7c69ced), connected extraction sites (orig b96dee1), Pareto fixes (orig 48f8b33) applied with Neon authorship preserved onto fort156 main 116e61f. Inventory contract v1.1.0: warehouseManifest()/warehouseView(), bay containers, reservations/transit/overflow, snapshotEconomy/verifyConservation conservation auditing — Astra warehouse redevelopment builds against this; Astra accountable stores remain physical projection, no double inventory. extraction.js connectedSites()/siteFor() (EXTRACTION_CONTRACT_VERSION 1.0.0) is the engine for Astra's whole-structure expandable quarry redesign — engine only, NOT a completed visual quarry redesign. extraction.js added to SW shell + delivery module inventory; stamp/SW fort157, Argus identity preserved. Pareto: hero rank-up copy, recruitment ages 16-49 stated, safe multi-dismiss/hero protection, boot stale-text cleanup, fresh-camp status.

## 2026-12-29 — Fort 156 Carbon Theater (Muse integration)
PR #296 Theater (CF-CIVIC-10) integrated cumulatively onto fort155; stamp/SW bumped fort156, Argus identity preserved.

## 2026-12-29 — Fort backlog integration (Muse, Joseph commission)
Integrated onto fort152+Argus main (44f14ec): Astra #283 Fort 153 mills/bakery, #293 Fort 154 harvest, #294 Fort 155 Press House; Carbon civic #286 Healer, #287 Chapel, #288 Library, #289 Apothecary, #290 Scriptorium, #291 Bathhouse, #292 Firehouse (cumulative, every building preserved); #278 cheap fixes reconciled with Neon Drive FIX-01..08 + P0 shared inventory contract (event history/recovery, construction transparency, binding caps/conservation, population/casualty ledger, state-aware objectives, winter/market, enclosure); #276 fort148 feedback filed. #282 superseded by #284 School in main (screenshots remain on its branch); #245 FD-23 superseded, all modules already in main. Argus cache identity (arguscatalog1-argustitan1) preserved; stamp/SW reconciled once to fort155. Astra accountable stores remain the physical projection (townStores/provisionPlan); Neon inventory.js is the accounting contract — no double inventory.

## 2026-12-28 — Argus Titan restore + 512 catalog (Muse)
Joseph override: Titan coin photos browsable in Argus (main Review queue + catalog/?source=titan, live from Titan published index); Midas remains protected in Argus photo policy. Gemini Argus catalog integrated: Fort 512 plates reconciled, filters/search/detail, Gemini sheets. Tests argus-catalog/gallery/room 17/17, money GUARD_OK.
## 2026-12-29 — Astra · Press House and vineyard supply candidate
Follows #283 and #293. [Press House evidence and integration notes](../docs/agents/handoffs/astra-press.md) cover the live production clock, stock, controls and actual vineyard supply. The integration branch should preserve the Argus token from #285 along with all later cache entries. No changes to crop balance or the save format.

## 2026-12-29 — Astra · field work and harvest delivery candidate
Depends on the mill and bakery package #283. [Gameplay evidence and compatibility notes](../docs/agents/handoffs/astra-harvest.md) include the optional crop breakdown in saved transport heaps. The harvest view uses the existing field clock. The delivery test follows 19 wheat, 11 rye and 10 oats to the granary. Reconcile the Fort cache number with any intervening civic release.

## 2026-12-29 — Astra · mills and bakery, Fort 153 candidate
PR #283 now includes Fort 152, graded working yards, mill cutaways, oven and Stock views, paid pause and grain variety retention. Muse and Neon can find the [before and after captures and integration notes](../docs/agents/handoffs/astra-grist.md) in the branch. The release stamp and offline entries travel with this package. Check the current head and the served build separately. The experimental Antigravity props remain separate.

## 2026-12-28 — fort152 integrated (Muse)
Merged Carbon Town Hall PR #280 (5c633272) and Astra granary PR #281 (3e49feb7), both CI green exact head. School PR #282 conflicted only on shared models.js/check_delivery/handoff lines after Town Hall; resolved in this integration (both imports/models, delivery list +school/granary/provisions, sw SHELL +townhall/school/granary/provisions), stamp fort152. School screenshots remain on carbon/fort-civic-school (binary, not snapshot-pushed). Astra mill-to-loaf PR #283 remains draft with failing checks — not merged. Quarry redesign filed in FEEDBACK_muse.md (PR #276 branch): Joseph reports tile-by-tile variation lost, single unblended animation; wants whole-structure expandable quarry aligned with upgraded buildings, not single tile.

## 2026-12-28 — Carbon reuse index for Astra (token efficiency)
Inspected Carbon Town Hall PR #280 exact head 362280d0b578142b69fe01b028983abf65cd0e9e, pillars/mythos/fort/js/townhall.js. Existing shared imports: build.js MAT/tone/mix; wonderkit.js prism/doorway/rim/buttress; gaming.js beam/framed/gabled/quoins/TIM/TIM2; lamps.js lamp. Private helpers worth selective extraction if needed: timberUpper, civicArcade, dormer, orielBay, crowGable, chimneyStack, balustrade, ridgeCresting, lampPost, bench, hitchingRail, barrel, crate, handcart, column, weathervane. These are not exported APIs; do not import nonexistent exports or duplicate entire civic module. Check existing goods/stockyard container primitives first: decorative civic barrels/crates are not authoritative inventory. Reuse actual geometry/material/LOD techniques and existing shared components; coordinate extraction with Carbon/Muse only where multiple consumers justify it. Source pinned at https://github.com/jpavia10/prometheus-hub/blob/362280d0b578142b69fe01b028983abf65cd0e9e/pillars/mythos/fort/js/townhall.js. No code changes or measured token savings; preparation only.
 
## 2026-12-28 — Owner clarification: ambitious incremental development and warehouse sequencing
Shared inventory was already intended by owner. Preserve existing warehouse architecture initially; integrate its inventory adapter with the shared contract, then revisit physical layout only where actual capacity/scale/handling requires it. Develop food chain and reusable infrastructure together, not an entire session of invisible architecture. Maximize useful output per usage window by reusing existing production clocks, stockyard, construction, camera, mechanical and commodity systems; inspect before replacing. Ship independent playable packages incrementally with recoverable commits, PRs, tests, actual captures and concise Muse handoffs; Muse can merge/deploy validated packages while Astra continues independent work. Owner wants latest validated work accessible through normal playtest entry, not only branches or previews. Distinguish pushed, merged, deployed and exercised. Quality and ambition take precedence over superficial completion; one or two additional sessions acceptable for genuine technical leap, not a deadline or quota. No runtime changes in this preparation.
 
## 2026-12-28 — Owner clarification: full agricultural chain and physical scale parity
Astra next commission extends beyond food buildings to fields, crop growth/harvest, orchards, vineyards, beehives, livestock, processing, inventory, transport and specialized storage. Inspect actual catalog and prioritize complete existing families; no invented completion or arbitrary new economy. Establish shared commodity physical scale and allocation contract with Neon before expanding granary-specific rendering. Existing timber beams/planks/logs, warehouse, stone and metallurgy must use consistent physical dimensions, quantity conversion, cargo and storage representation across production, transit, construction and consumption. Audit existing implementations first, retain working geometry and animations; fix mismatches rather than wholesale rebuild. Warehouse parity is a required follow-through, not optional polish. Avoid duplicate stock or changing economic constants merely to fit visuals. Publish independent recoverable packages and actual gameplay evidence. Preparation only.
 
## 2026-12-28 — Owner extension: warehouse parity and imported commodities
Apply the physical inventory standard in the preceding granary requirement equally to existing warehouse architecture; audit and extend existing stockyard/storehouse code rather than rebuild it. Shared commodity/container registry must support trade imports and future goods (owner example: dates from Egypt), including dried fruit, legumes, oils, spices, textiles and luxury goods. Examples are extensibility requirements, not authorization to invent new trade routes, prices or commodities in this building commission. Inspect existing goods/trader catalog first; preserve exact commodity identity, provenance where actually recorded, quantity, storage compatibility, transit and reservations. Use appropriate sacks, bins, crates, amphorae, barrels, racks and secure cabinets; do not force all foods into dry granaries. Imported goods should visibly enter storage through real deliveries. One authoritative allocation contract shared with Neon; no duplicate inventory across buildings. Verify warehouse parity alongside granary, not a separate cosmetic rewrite. Preparation only.
 
## 2026-12-28 — Owner requirement: physically accountable granary storage (Astra next commission)
Owner explicitly requires near one-to-one visual accounting at game scale, multiple food varieties, and a thoughtful durable implementation rather than repeated decorative rewrites. Metallurgy #277 already merged; do not redo it.
Source read: realm.js HOLDS.granary food capacity, R.larder individual foods, R.pantry reconciliation with aggregate res.food, R.shelve, R.swap/even; trades.js ASFOOD aliases and separate flour/preserved goods; goods.js commodity carry forms; storehouse.js delegates goods to stockyard.js. Existing town-wide larder is not proof of per-building physical stock. Inspect actual allocation, cellar and haul paths first.
Required design: define canonical commodity/container compatibility, calibrated units per sack/crate/barrel/bin/rack, partial fill and physical dimensions; derive all visible quantities from actual stock. Distinguish dry grain/flour, produce, bread, cheese, preserved meat/fish, honey and perishables; use specialized storage where appropriate. Explicitly account for camp/base storage, production piles, transit, reservations, overflow and multiple granaries without duplicating quantities. Coordinate with Neon on authoritative capacity/accounting; if per-site inventory is absent, agree a single allocation contract before implementation, do not fake local balances. Preserve existing saves, recipes and economic constants. All five grades need believable storage capacity, aisles, doors, loading, interior/cutaway and LOD; instance/group containers at distance without losing accounting. Test empty/partial/full/mixed stock, transfers, consumption, multiple buildings, upgrades, demolition, pause/save/reload, capacity and mobile performance; verify rendered totals against ledger and actual gameplay captures. No arbitrary 20-unit conversion mandated; calibrate against actual game scale. This is preparation, not implementation.
 
## 2026-28 Dec — ChatGPT: owner redirects Astra to building development
Supersedes the Astra assignment in the preceding integration verdict, not its evidence. Owner wants aggressive building development; route simulation integrity to Neon or another engineering model. Carbon retains civic lane (townhall #280, school and remaining civic packages); do not duplicate.
Astra next: food production architecture and mechanics. Source read on main: mills.js already exports granary, windmill, sails, bakery, sheaf and bag; grades.js gives granary five grades and windmill/bakery default three; trades.js has windmill grain20 -> flour20 in 30s nominal, watermill aliases windmill, bakery flour10 -> food17 in 20s or grain10 -> food12 only without mills. These are existing recipes, not proposed balance changes. Inspect watermill geometry, fields, cellar and actual animation paths before editing. Reuse existing production clocks, rigid mechanisms, shared camera and paid construction systems. Prioritize windmill/watermill/bakery, then granary and farming/preservation as resources allow; do not claim unimplemented mechanics. Publish independent building-family checkpoints with actual screenshots/video, preserve saved grades, 512 detail plates and existing recipes. Coordinate with Neon on shared trades/realm code: Astra owns presentation and production animation, Neon owns accounting defects; avoid concurrent rewrites. Muse integrates. No new recurring cost. No runtime code changed in this prep.
 
## 2026-12-28 — ChatGPT: Fort integration verdict (read + CI, not played)
- Main inspected: 47d27a635b23b52e1eafb8f96fb874cc4946ea27. Fort149 #272 merged ab3d5d4b269b98bc3ca214a31f9075399d1b3aaf; Fort150 #275 merged ebeda134e07756c41cfbb6803c8cdfecf2b54721; Fort151 #277 merged 7290e1c85517f21b0c4e2f8398c76e6b84f2a920. Original #273 closed unmerged, superseded by #277. #276 feedback open at 71b18eeb.
- Deployment: Fort150 was independently observed live in the previous session. Fort151 is merged, but fresh production delivery and interactive camera validation are NOT independently confirmed in this session (live network unavailable). Do not equate merge with deployment.
- Camera source on inspected main: main.js routes Watch construction through watchWork(top,true), Watch work through watchWork(top); both call watchTimber in woodwatch.js. Single dialog, construction-specific Site/Delivery/Hoist and completed-work paths, legacy mine Cart uses actual grade. Static reconciliation confirmed; no independent live click/return claim.
- Exact #277 head 2a979d1da6762d8a4a52da7b77df6ec45f991b6b: all seven workflows successful; checks run https://github.com/jpavia10/prometheus-hub/actions/runs/52442804651 includes unit, Fort browser, rest browser, atlas and SW checks. Muse reports 35/35 combined local tests. No failed CI on that head.
- Remaining defects: Muse's final eight-hour Fort148 playtest (read #276 branch collaborators/FEEDBACK_muse.md) reports unreachable event choices, leaky storage and premature warehouse benefits, opaque deliveries, child-only households and unknown adult threshold, state-blind objectives, unaccountable casualties/army wipe, winter harvest, market gold creation and reward inflation, enclosure credit. These are historical played findings, not independently reproduced on Fort151. Hero model explicitly deferred by owner. 
- **Single next Astra commission (ready to send):** ASTRA — Fort simulation integrity: binding storage and completion accounting. Start from current main, read final Muse feedback in #276, coordinate with Muse to avoid overlap. Reproduce stone 9976/9600 and iron 4080/4000 and warehouse capacity granted before completion. Trace actual production receipts, reservations, delivery and capacity calculations. Make capacity authoritative: stop or explicitly account for overflow, preserve reserved inputs and paid cargo, grant warehouse benefits only on completion, handle existing over-cap saves without silently deleting goods. Keep existing economic constants unless Joseph approves changes. Test full/near-full stores, queued and completed warehouses, pause/resume, save/reload, and timber/ironworks chains. Preserve both camera modes, all artwork and saves. Publish small recoverable commits and actual browser evidence; Muse integrates. No new buildings, redesign, hero work or unrelated scope. Report remaining defects separately.
- No runtime changes made by ChatGPT. Outstanding release acceptance: verify actual Fort151 live stamp and both camera modes in a disposable town, including return to original view and selection.
 
fort151 cheap fixes (Muse): toast z30 above side rail + roost obstacle; casualty age/role in raid report, fell toast, widow hearing; person card states Child/Adult (ADULT=14); census grants nothing to unfinished buildings; gain() cannot push stores past cap (over-cap stock drains, never grows). Stamp fort151-places9-highwater3.
## 2026-12-26 — Sebastian (Muse): Start a new town threw on 'hid' in fort92 play, fixed (fort93)
- **Branch**: `muse/fort93-restart-hid`.
- **Root cause (`played` + `read`)**: FM-8 clicked "Start a new town" on fort92; toast "A new town could not start: Cannot set properties of undefined (setting 'hid')", no confirm, town intact. `newTown()` in main.js took `const keep0 = C.keep` unbound, then `save: () => { keep0(); ... }`; `Command.keep()` (army.js) starts `this.hid = Date.now()`, and in a module `this` is undefined for an unbound call, so askAnew's first `o.save()` threw before the confirm sheet.
- **Fix**: `const keep0 = C.keep.bind(C)`. Confirm/backup/set-aside/undo/anti-resurrection and the error toast unchanged.
- **Test**: restart-button suite now exercises askAnew with a save closure built exactly as newTown builds it, against a keep() that sets `this.hid` with hid initially undefined; unbound it throws the fort92 error, bound it opens the confirm.
- **Unverified**: live click until FM-8 taps it on fort93.

## 2026-12-26 — Sebastian (Muse): Start a new town button dead in fort88 play, fixed (fort92)
- **Branch**: `muse/fort89-92-neon-plus-restart` (Neon fort89-91 patches 08-10 + this fix, merged by Sebastian at Joseph's order).
- **Root cause (`played` + `read`)**: FM-8 clicked "Start a new town" 4x in fort88, nothing happened. `panel()` runs on every town commit (`mine.onChange(panel)`, main.js) and rebuilt the open save sheet (`saveSheet()`), replacing the button node between pointerdown and pointerup so the click never fired.
- **Fix**: `panel()` no longer rebuilds the open save sheet (refreshes on open/own actions); `newTown()` wrapped so any failure toasts instead of silence. Test: `proofs/unit/mythos-fort-restart-button.test.mjs`.
- **Scope**: Zero changes to economy numbers, save keys, or `world.json`. Anti-resurrection/backup/set-aside/undo unchanged.

## 2026-12-26 — Gemini Neon: render seasonal terrain palette on minimap and land map (fort91)
- **Branch**: `neon/fort-91-seasonal-minimap` (stacked on `fort90`, not merged to `main`).
- **Root cause (`read`)**: `main.js:383` (`landPic`) hardcoded summer green terrain once at boot and never re-rendered `miniBase` or `bigBase` when `S.seasonTo` changed, so winter play showed a green summer minimap (FM-7).
- **Fix**: Added pure `seasonTint(r, e, b, h, f, season)` in `map.js` for winter snow, autumn foliage, and spring green; wired `landPic(N, season)` in `main.js` and refreshed `miniBase` / cleared `bigBase` automatically in `miniView()` whenever `S.seasonTo` changes.
- **Scope**: Zero changes to economy numbers, save keys, or `world.json`.

## 2026-12-26 — Gemini Neon: separate home beds from camp spots in Stores bedsLine (fort90)
- **Branch**: `neon/fort-90-beds-honesty` (stacked on `fort89`, not merged to `main`).
- **Root cause (`read`)**: `foreman.js:73` (`bedsLine`) counted `R.beds` (which includes `CAMP = 6`) and displayed `"Beds 9 of 9"` even when `b.out === 6` people had no home (`!p.h`), contradicting People's `"Home: 6 people go short"` (FM-7).
- **Fix**: Updated `bedsLine(R)` in `foreman.js` so when `b.out > 0` and `b.n <= b.all`, it displays home beds vs total people and explicitly notes how many are in camp (e.g., `"3 home beds for 9 people (6 in camp)"`), while preserving existing housed and over-capacity formats.
- **Scope**: Zero changes to economy numbers, save keys, or `world.json`.

## 2026-12-26 — Gemini Neon: alert on soldier casualties and army wipe with See it jump (fort89)
- **Branch**: `neon/fort-89-casualty-alerts` (stacked on `fort88`, not merged to `main`).
- **Root cause (`read`)**: `army.js:192` handled `e.type === "died" && !e.m.side` only by playing `"fall"` and refreshing chips — zero toast, zero camera jump, and zero army-wipe alert when soldiers died at the raider camp or defending town (FM-7 P0).
- **Fix**: Added exported `casualtyNotice(R, m)` in `army.js` naming the fallen soldier/unit and remaining army count (`severe: true` when 0 remain), wired `heard(e)` to toast with `"See it"` panning to `(m.x, m.y)` and record `R.lastLoss`, and added a `"Last casualty"` jump button in the empty Army panel.
- **Scope**: Zero changes to economy numbers, save keys, or `world.json`.

## 2026-12-26 — Gemini Neon: fix raid plunder float leak and harden resource display rounding (fort88)
- **Branch**: `neon/fort-88-float-rounding` (stacked on `fort87`, not merged to `main`).
- **Root cause (`read`)**: `realm.js:358` computed `Math.min(this.res[r], Math.floor(...))`, which returned raw unrounded floats (e.g. `0.1253085118228099` gold) whenever `this.res[r]` was a fractional value below the plunder cap; `army.js:160` then interpolated raw `${n} ${r}` into the `Raiders took ...` toast.
- **Fix**: Wrapped `plunder()` amount in `Math.floor(...)` in `realm.js:358`, routed `robbed` toast through `words(e.took)` with `Math.floor(n) > 0` filtering in `army.js`, and hardened `tribute`, `welcome`, and `raidReportSheet` display sites.
- **Scope**: Zero changes to economy numbers, save keys, or `world.json`.

## 2026-12-26 — Gemini Neon: confirm bulk shape-builds and multi-tile paint/field strokes before charging (fort87)
- **Branch**: `neon/fort-87-bulk-build-confirm` (stacked on `fort86`, not merged to `main`).
- **Before (`read`)**: `main.js:187` (`layShape`) charged ring/line/square shapes immediately on pointerup with no confirmation; `main.js:190` (`strokeTo`) called `step()` per tile mid-drag for paint/fields with no total confirmation.
- **Fix**: Added `confirmBulkBuild(up, tileList, sayLabel)` and `commitBulk()` in `main.js`. Freehand build strokes (`strokeTo`) now preview tiles live without charging mid-drag, and both shape-builds (`layShape`) and multi-tile paint/field strokes show a confirmation card naming tile count and total resource cost before charging (Cancel clears ghost and charges 0; single-tile and free builds stay instant; Remove `brushAsk` untouched).
- **Scope**: Zero changes to economy numbers, save keys, or `world.json`.

## 2026-12-26 — Gemini Neon: confirm Send home (soldier dismissal) with count, refund, and toast (fort86)
- **Branch**: `neon/fort-86-dismiss-confirm` (stacked on `fort85`, not merged to `main`).
- **Before (`read`)**: `army.js:131` called `R.dismiss(...)` on a single tap with no confirmation dialog and no toast, vanishing selected soldiers (e.g., 4 spearmen) silently.
- **Fix**: Added exported `dismissSummary(R, ids)` and `Command.confirmDismiss(ids)` in `army.js` showing exact soldier count/types and honest 25% refund (or nothing when free), with Cancel leaving all soldiers intact and confirm toasting the result; disabled when only heroes/Lord Joseph are selected.
- **Scope**: Zero changes to economy numbers, refund rate (still 25%), save keys, or `world.json`.

## 2026-12-26 — Gemini Neon: idle-soldier raid interception & default perimeter patrol (fort85)
- **Branch**: `neon/fort-85-raid-intercept` (stacked on `fort84`, not merged to `main`).
- **Root cause (`read`)**: `realm.js:64` sets knight `sight: 6` (5–7 across player units), `realm.js:328` scanned only `Math.max(k.sight, reach)` even during active raids, `realm.js:331` leashed defenders back at `k.sight * 1.6` (~9.6 tiles), and `realm.js:288` left newly trained soldiers idle at the door with no `m.beat` patrol.
- **Fix**: Town-wide raid interception in `realm.js` (`foeOf(m, 999, true)` when `this.siege` is active, no `k.sight * 1.6` leash on `e.raid`), default `perimeter(m)` patrol on `drill()` when no rally flag is set, and a no-patrol prompt + one-tap `Patrol edge` button in `army.js`.
- **Scope**: Zero changes to economy numbers, combat stats, save keys, or `world.json`.

## [2026-12-26] Neon · The Fort: rendering and visibility fixes (fort84)

Stacked on `fort83`: (1) prevented town-visit/Walk main-thread stalls via `lackAt` chunk-rebuild dedupe, non-blocking `tryBatch()` in `gather()`, `!this.late()` guards on `streets()`/`beats()`, and quantized tile caching on Walk-mode `Eye.grass()`; (2) skipped snow coating on ghosts and deepened ghost tint/mix on snow in `OBJ_FRAG`/`TREE_FRAG` (summer unchanged); (3) lifted midnight moonlight/sky/bounce/fog/exposure marks in `sky.js` (daytime unchanged); (4) added 6-sample mountain ray-clearance pitch lift in `Scene.view()` so minimap jumps never clip inside ridges.

## [2026-12-26] Neon · The Fort: post-raid report (fort83)

Added a post-raid report (`realm.js`, `warn.js`, `army.js`, `main.js`) with zero economy, combat-balance, or save-key changes: tracks fallen player soldiers (`siege.lost`), robbed buildings with itemized losses (`siege.hit`), and entry point (`siege.from`); stores `R.lastRaid` in memory; preserves `act` in `Watch.ends()` so the raid-over `#warn` strip and `#toast` offer a "Report" button, alongside a "Last raid" button in the Army panel with "Show me" jumps.

## [2026-12-26] Neon · The Fort: PR #245 (FD-23) integrated onto main (fort82)

Integrated PR #245 (`duet/fort-fd-23`) cleanly onto `main` (`6f37110`, `fort81`), preserving every `fort76–fort81` playtest fix (bazaar bulk-trade confirm, build-refusal resource counts, topmost tappable `#toast`, remove confirmation + brush-ask, empty-army training hall check, and `fort81`'s `carry.js`/`C.keep`/`VIEW` fresh-restart anti-resurrection fix).
- **Deduplicated new-town/restart into ONE control**: kept Duet's `js/anew.js` in the Save panel (mandatory full-town backup download, 6-slot set-aside shelf + `BEFORE` hash check, IndexedDB overwrite + `rev` bump), dropped Sebastian's duplicate `restartSheet()` UI and Duet's duplicate `townSheet()` button, and carried `fort81`'s `C.keep = () => {}`, `await cloud.push()`, and `VIEW`/`fort-view` reset into `cleared()`/`newTown()`.
- **Toast + warn alignment**: kept `#toast` at `z-index: 8` with `pointer-events: auto`, tap-to-dismiss, `keep` flag passthrough for build refusals while placing a building, and `#goal`/`#works`/`#alarm`/`#storm` avoidance in `Voice.perch()`.
- **Stamp & SW**: bumped `DEPLOY_STAMP.txt` and `sw.js` `CACHE` to `fort82` (all 8 new FD-23 modules precached).

## [2026-12-26] Sebastian · The Fort: restarting truly starts fresh (fort81)

FM-8 found restart erased the pieces but kept the old stores, goal and soldiers. Cause: `carry.take()` removed the realm save, then waited on the IndexedDB vault write while the game's auto-save (every 10 seconds) wrote the old realm back. The realm is now written/removed as the last step of `take()`, after the vault write, which also closes the same race for undo and import; the restart handler disables auto-save before erasing and clears the view prefs, so season and hour reset too. Confirm copy now names the goal resetting. Undo ("Bring back the earlier fort") restores pieces and realm together, as before. Joseph authorized edit/test/push 2026-12-26.

## [2026-12-25] Sebastian · The Fort: empty army names the training buildings already standing (fort80)

Joseph's five fixes, fix 4. The Army panel with no soldiers always said "Build a barracks, an archery range, a stable or a healer's house…" even when one already stood. `chips()` in `pillars/mythos/fort/js/army.js` now checks the built-only census (`R.has`) against `TRAINS`: if any training building stands, it names it ("Tap your barracks or archery range and train some."); if none stand, original wording unchanged. Landed with fixes #247–#250 as fort76–fort80 (2026-12-26, Joseph authorized merging all five).

## [2026-12-25] Sebastian · The Fort: removing asks first (fort79)

Joseph's FM-6 finding: Remove took things down with no confirmation. "Take down" on a building's card, "Remove" on a wall's card, and "Give up this tile" on a field's card now ask first on the same card — naming what would go and the salvage that comes back ("nothing comes back" when there is none) — and Cancel puts the piece's own card back. The Remove brush asks once a visit (nothing is removed by asking), then taps and drags work as before. Lower/Downgrade/stairs-off are unchanged. On branch `muse/fort-remove-confirm` for review; not merged. Collision note: open #245 (Duet, FD-23) also edits `pillars/mythos/fort/js/main.js`, `DEPLOY_STAMP.txt`, `sw.js` and this log, but does not touch remove confirmation; whoever merges second rebases the stamp/log and re-checks the card code.

## [2026-12-25] Sebastian · The Fort: toast layer above goal pill and build tray (fort78)

Toasts shared z-index 3 with the goal pill, build tray and dock, and came earlier in the page than the tray/dock, so a raid warning could sit covered and untappable; with `pointer-events:none` on the toast itself, taps fell through to the canvas and could place wall ghosts while building. The toast is now z-index 8 (above goal/tray/dock/alarm, below boot/film), takes pointer events while shown, its action button is a 44px target, and tapping the toast body dismisses it. Canvas taps already only start on the canvas element itself, so a tap starting on any UI no longer reaches it. No save, world, economy or key changes. Collision note: PR #245 (warn.js raid strip) and any Gemini Neon toast fix touch the same layer — whoever integrates second should re-check the warn strip vs toast stacking and drop the duplicate half rather than stacking both.

## [2026-12-25] Sebastian · The Fort: Build says what is missing (fort77)

Tapping "Build it here" with too few resources looked dead: the refusal toast fired, but `body[data-plan] #toast{display:none}` hid every toast while a building is being placed. The toast now takes a `keep` flag; the build refusal (`Command.lacks`) uses it, so it shows above the card for 6 seconds with a "Your stores" button, and `Realm.lack` now names each missing resource with the shortfall and what he has of what it takes ("200 more wood (you have 160 of 360)"). News toasts still stay hidden while placing. No economy, save, or world changes. Branch `muse/fort-build-refusal-feedback` for review; not merged. Note: several fort fixes are landing in parallel from fort75, so the fort76 stamp may collide — merge order decides who renumbers.

## [2026-12-25] Sebastian · The Fort: a bulk trade asks first (fort76)

At the guests' table (`pillars/mythos/fort/js/bazaar.js`) the "All" button dealt instantly — a whole stock (e.g. 1,000 wood for 85 gold) changed hands on one tap, with no way back. Now a deal past the small lot of 5, or 50 gold and up, asks first on the same sheet: "Buy 1,000 wood for 85 gold?" with "Buy them" / "Not now". Backing out returns to the table and changes nothing; small lots under 50 gold still deal at once. Prices, saves and the world are untouched. Collision note: based on main 0ebaf35 (fort75); open PRs checked before pushing — only #245 (FD-23, fort75) and #137 (Astra) were open, neither touches market confirmation; #245 was not touched, but whichever merges second may need the fort stamp number bumped again. On branch `muse/fort-market-confirm` for review; not merged.

## [2026-12-25] Sebastian · The Fort: restart town (fort75)

Joseph asked for a way to start fresh. The save panel gains "Start fresh / Restart town…" with a two-step confirmation: backup offered first, plain warning, then the current fort is set aside (so "Bring back the earlier fort" undoes it), a fresh save removes his shared-world pieces locally, stores/soldiers/people are cleared, and the page reloads on empty land. Sync on: the fresh start is pushed to the other device (or syncs on next open). Only the fort's own keys are touched; other towns and the shared world are unchanged until a removal is sent and folded in like any change. On branch `muse/fort-restart` for review; not merged.

## [2026-12-25] Duet · The Fort: played as he plays it (fort75)

FD-23, with Muse's `FM-5_findings.json` (22 old findings, 15 new ones), each tried first; Joseph's four came first.
- **His four.** 1. The raid warning: `js/warn.js`, a strip under the stores, never behind the goal, with "See it" and a close button; other news stands in a line and waits its turn. 2. A new town: `js/anew.js` and the page about his fort. It says what goes, gives him the file first, sets the old town aside in the browser (the last six are kept) and only then clears the land. If it can be kept nowhere, nothing is changed. A town can have a name (26 letters). The backup file holds everything now, people and book too. 3. The hour: `js/hours.js`. A chosen hour goes on from there in the game's own time, "Stands still" is a choice of its own, and the slider shows the hour on the land. 4. The build menu: `js/menu.js`, thirteen groups of at most thirteen, a search that knows other words ("bla", "beer", "sleep"), a name under every price and what is still missing with about how long it takes.
- **The rest.** `js/map.js`: the big map with names, distances and a tap that goes there, and `#way`, the button that points home. Walls, roads and fields show count and price while they are drawn (`menu.tell` with `sum` and `undo`). `js/account.js` and `foreman.js`: why the stores move, how many beds there are, why the builders wait. The shown spot for a new building is in his town and beside something (`openGround`). After a goal's building is placed he is back to looking at his town. "Beat a raid" waits aside until one is less than four minutes off (`later` in the save).
- **Faces.** The cards of the townspeople, their kin, Lord Joseph and the guests show the person themself, painted from the figure in the game and seen as one looks at a person (`bust` in `js/army.js`, `studio(…, low)`). No new faces.
- **Light.** A storm takes away less at night, when there is little left to take (`js/storm.js`): the same town at midnight in a full storm is a quarter lighter.
- **Green and gold**: the banner in the settlers' camp and the fourth tent were red.
- **To photograph it**: `tools/fort/look.html?do=<scene>` puts the real page into a state (a raid, the menu, the map, a card) on a town of `weeks.mjs`; the lists for the visual review are `tools/fort/looks23a.json` to `looks23d.json`.
- **Tests**: `mythos-fort-menu`, `-warn`, `-anew` and `-map.test.mjs` (new), one more in `-realm`, and three steps of FORT-1 (`menu`, `warn`, `own`).
- **Left alone, on purpose**: the start is as rich as it was (Joseph has not asked for less); his soldiers still wear crimson and get green and gold with the great battle (FD-26).

## [2026-12-25] Duet · The Fort: seven more old buildings, built again for the year 1300 (fort74)

FD-24, third part: Joseph's list of 24 December, 23:13 (warehouse, greenhouse, bank, barracks, range, clocktower, lighthouse), "the same way" as the twelve, and "the year is 1300: no courthouse columns on the bank, no glass dome on the greenhouse, no red and white stripes on the lighthouse".
- **The seven**, each in a file of its own: `js/storehouse.js` (warehouse, and the clear yard his own one has), `js/glasshouse.js` (greenhouse), `js/countinghouse.js` (bank), `js/muster.js` (barracks), `js/butts.js` (range), `js/belltower.js` (clock tower), `js/pharos.js` (lighthouse). The old drawings are out of `js/big.js`.
- **Kept**: names, sizes, rooms, doors, the places where people stand, the clock's four working dials at their old height, the lighthouse's two arms of light (they start in the fire now, a little lower than before) and the lights at the doors. At the fifth level the keeper's house is a hand narrower, because the tower's foot is square there.
- **Doors and pots that were drawn too dark, mended at the root** (`js/build.js`): a face whose first three corners lie on one line had no direction and was drawn black (the doors of the chapel and the library, parts of the kilns, the forge and the mine), and a turned shape whose shading was given as one number lost it on one side (the library's dome, small goods in the goldsmith's, the chandler's, the ropewalk, the market and others). It shows close by; from the town's height hardly at all. Both are right now everywhere, with a test over all seven and six older ones.
- **After a second look** the clock tower's levels 4 and 5 lost their brick, their pale corners and their round white dials, which looked like the 1850s: cut stone now, with painted dials like those of the 14th century (blue sky, gilt stars and sun, a green ring of hours, a gilt sword and flame for hands; a sixth number 2 in `B.clocks` asks for them). The lighthouse's two arms of light are a soft cone in the haze instead of a hard line, and gone well before the edge of the picture. `glsl.js`: cut stone painted honey yellow keeps the shade it is painted in.
- **Weight**: at most 14,000 triangles close by, never more than a tenth over the old ones from the town's height.
- **Cost**: measured again (`tools/fort/bills.mjs`). A first warehouse takes much less stone and more wood than before, a second barracks much more wood; buildings that stand lose nothing.
- **Tests**: `mythos-fort-seven.test.mjs` (15, new; it also looks for red on the lighthouse, a dome on the greenhouse and four dials on the tower) and a step of FORT-1 with all seven: put down, drawn, three of them opened up, and night.

## [2026-12-25] Duet · The Fort: the other eleven weakest buildings, built again (fort73)

FD-24, second part. The market went out alone as fort72; Joseph then asked for two fixes before these eleven (24 Dec, 23:13 his time), and both are in.
- **The mine's hill** (`js/delve.js`) had grass on single triangles, which looked like loose flaps. It is one bank now: rock in beds where it is steep, earth where it is flat enough to hold some, two seams of ore running slanting through it. For that the shader (`glsl.js`) knows two more paints on gray rock: green is earth, violet is ore, and both fade from corner to corner.
- **The granary's yard** (`js/mills.js`) was bare, above all in his own town, where the yard is kept clear for his stores. Along the wall and beside the house there are sacks, one of them burst with its grain on the ground, sparrows after it, a bushel and its strike, a sieve, empty sacks, a broom, a black and white cat on the edge of the yard, and the cart that brought it all.
- **The eleven**: `js/mills.js` (granary, windmill, bakery), `js/woodyard.js` (lumber yard, workshop), `js/hearths.js` (forge, brewery), `js/horses.js` (stable), `js/minster.js` (chapel), `js/bookhouse.js` (library), `js/delve.js` (mine), after Gemini's sheets GA-9 to GA-12, in Joseph's green and gold with a flame and a sword. `js/wonderkit.js` (columns, portals, arches) is in the game now through the chapel and the library; the three wonders are still not wired.
- **Kept**: names, sizes, rooms, doors, stalls and the places where people stand. The old drawings are out of `js/big.js` (79 to 59 KB).
- **Weight**: at most 14,000 triangles close by, never more than a tenth over the old ones from the town's height. A town of sixty buildings and 148 people by day, one picture on the stand-in page: 194, 200 and 224 ms before, 200, 196 and 227 after.
- **Cost**: stone and wood measured again (`tools/fort/bills.mjs`); buildings that stand lose nothing. What only lies there to be used or sold (`B.wares` in `build.js`), like the trunks in the lumber yard, is no longer paid for with the building.
- **What stays** when a building is made bigger (`site.js`) counts two blades of grass in one place as two; nothing about the building work itself changed.
- **Tests**: `mythos-fort-twelve.test.mjs` (13, new) and a step of FORT-1 with all twelve: put down, drawn, three of them opened up, and night.

## [2026-12-25] Duet · The Fort: the market, built again (fort72)

FD-24, first part. Joseph wants the market out by itself (24 Dec, 22:46 his time); the other eleven follow from `duet/fort-fd-24`.
- **`js/market.js`** (new): five levels after Gemini's sheet GA-10, in Joseph's green and gold with a flame and a sword. Stalls under sagging cloth with cheeses, casks, baskets and pots, a balance on a post, a butter cross, a hall with a long room above, a stone cross with four spouts. **`js/frame.js`** (new): a kit for houses (walls with their timbers, jetties, roofs of straw, shingle, tile and slate, gables, open gateways) for the ones that follow.
- **Kept**: the name, three by three, both floors of the look inside, and every place where people stand.
- **Weight**, triangles at levels 1 to 5: close 6,353 to 14,000 (was 4,748 to 7,146), middle 1,755 to 4,013 (2,449 to 3,691), far 170 to 691 (528 to 704). A town of sixty buildings with all twelve new ones draws within one part in a hundred of the old one.
- **Copper** in the shader (`glsl.js`) is red-brown and green now, not yellow; gold and iron as before.
- **Cost**: stone and wood are measured from the models (`tools/fort/bills.mjs`): 30 stone and 70 wood for the first level instead of 185 and 355, 340 and 530 for the fifth instead of 320 and 290. Markets that stand keep their level and lose nothing.
- **Tests**: `mythos-fort-market.test.mjs` (8, new) and a step of FORT-1: put down at its first and fifth level, opened up, and seen at night.

## [2026-12-25] Duet · The Fort: a grown town that holds up for four weeks, and hats off in the tubs (fort71)

FD-22. The numbers of FD-10, 11, 12 and 16 were guesses; now they are weighed and tried.
- **`tools/fort/weeks.mjs`** has two more towns: `grown` (every kind of building at least once, 60 homes, everybody at work, he raises two buildings a visit and trades) and `friends` (the same, and he sends the camp all three gifts each day). 28 real days with his own breaks. It says what is wrong: a good never made, never used, short for more than a tenth of the time, piling up, a trade without hands.
- **An absence** (`Realm.absent`, `Realm.away`) goes by in turns of twenty minutes: what is made in one turn is used, burned, eaten and made into something else in the next. In one go of eight hours every shelf was full and then empty, and ten goods (ale, wine, salt, candles, leaf, milk, cheese, smoked food) were short for more than a tenth of the time.
- **Hands** (`villagers.js`): one for every place first, then the second and the third. When nobody is free, one comes over from where the most are.
- **Weighed** (`tools/fort/weigh.mjs`): what each of the nine places takes and gives, told in hands. A bath washes 40 instead of 20 and burns half the wood; hounds are worth 40 to 100 in a hundred more game; a hawk brings 7 food instead of 5; smoked food, rings and letters gladden a little more; traders pay more for jewels than for the silver in them.
- **Oak and pine** (`timber.js`, `fellers.js`): one beam or plank in five more, instead of one in ten, and the woodcutters go four tiles aside for it and not eighteen, which is as far as it pays. They look for oak and pine by turns; before, nobody ever went for a pine.
- **The windmill** leaves the last of the grain for the goats, the hens and the hounds when the granary is nearly full.
- **`js/bathers.js`** (new): the same eighteen grown people as in the street, as they sit in the tub: their own faces, wet hair, no hats, the men bare to the waist and the women in a linen shift.
- **Tests**: `mythos-fort-weigh.test.mjs` (5), `mythos-fort-bathers.test.mjs` (6), more in absence, villagers and timber, and a step of FORT-1 that comes home after eight hours. The table before and after, and every number with its reason: `tools/fort/FD-22_numbers.json`.

## [2026-12-25] Duet · The Fort: the five people are in, and the lamps are built again (fort70)

FD-18, second part. #239 went out before Joseph's answer; this is what came of it.
- **Joseph said yes to all five faces** (24 Dec, 19:28 his time), so `NEW_FACES` in `js/envoys.js` is true. From the game's camera Maud's hat hid her face: its brim is shorter now and turned up, and her eyes show.
- **What burns in them** (`js/lamps.js`, new): Joseph saw the first street lamp on the sheet, a gray tube with a glowing box, and it was built again before this went out. Five levels: an oak post with pegs and iron straps, a thicker one with a collar, twisted iron with two lanterns, leaded glass under copper, and green and gold with a third lantern on top, all within reach of Barnaby's pole. Dressed stones let into the ground, with moss that creeps out of their joints, a forged bracket with a scroll, a ring, a door, a vent of slits with soot about it. The candle is not a thing in there: a pane knows how far behind it the candle stands, and the painter (`pane` in `js/glsl.js`) looks through it along the eye's own way, so a flame that moves costs two triangles a pane and is seen from every side; by day one sees the wax and the black wick. What the flame throws on its post and its stones is worked out once for every face. The lamps on houses, the wonders' and the lanterns people carry are of the same family, and Barnaby's throws light on him and on the street. His oil can is made like the rest: tin with a seam, brass hoops, a lid, a spout with a stay and a riveted handle. Two or three lanterns on one post share one halo, and from the street the halo stands where the lamp is.
- **Speed** (sixty buildings, 35 street lamps, 22:00, before and after, one picture on the stand-in page): zoom 15 107 and 103 ms, zoom 48 184 and 191, zoom 100 131 and 117; the differences are smaller than from one run to the next.
- **Tests**: `mythos-fort-lamps.test.mjs` (9, new), `mythos-fort-envoys.test.mjs` (17), and the step of FORT-1 with the five switched on.

## [2026-12-24] Claude · The second room goes out (#182, Duet's release-2; places9)

Joseph said go on 24 Dec. Main (fort69) merged into `duet/release-2` without conflicts. Checked before release: no storage key lost, nothing under Titan, Midas, Continuity, Privacy, Kin, Mythos or Sylade touched, no keys or money figures added, and the two places that delete a saved record read line by line (Apollo sets its never-changed starting targets aside under `goals_seeded`; Atlas only on Undo).
- Hearth's 25 small photos are not in the worker's list: like its other photos they are kept the first time they are seen.
- Left open: the unfinished second-round fixes for Garage, Apollo and Foundry on their own `duet/r2-*` branches.

## [2026-12-25] Duet · The Fort: one named person for every other town, switched off until Joseph's yes, and a better walk for everybody (fort69)

FD-18. New faces go live only when Joseph has said yes to them. Everything is wired, and one line in `js/envoys.js`, `NEW_FACES = false`, keeps it out: with it off nothing is drawn, nobody is on a list, and the lamps burn as they always did (a unit test and FORT-1 hold that).
- **`js/envoyfolk.js`**: Barnaby Wick, lamplighter of Claude's town; Maud Applegarth, beekeeper of Sebastian's; Isaura Vey, harbor pilot of Gemini's; Master Aldous Quill, surveyor of ChatGPT's; Rook, fool of Grok's. Each once with what they carry and once with free hands.
- **`js/envoys.js`**: where they are. It comes from the clock and from what stands in their town, so it is the same whoever looks and goes on while he is away: a day of six to ten parts each, ways found over streets and grass, never through a house or into water. `lampRound` goes to every lamp that can be walked to within 74 tiles of the middle (110 of them, 55 minutes), a little in each frame so nothing stutters. When their town sends its goods they pack, walk beside the first cart, look at his market and tavern for 26 minutes, and walk home.
- **`js/envoycamp.js`**: a stool, a table with the plan of a town on it, pegs and string for its first house, two tents.
- **The lamps** (`js/glsl.js`, `js/scene.js`): the shader has one new number of four parts, `uWick`; a street lamp carries the second at which he comes by. Unlit glass is dark, and a lit one has a glow about it, in every town, also with the five switched off.
- A tap on one of them opens a card with their portrait, what they are doing, and two or three things they say; Towns has a line for each; walking about as Lord Joseph their name comes up.
- **For everybody** (`js/army-gl.js`): the knee that bends is now the one of the leg that swings forward; before, it was the other. Skirts, gowns and robes hang from the hip on a part of their own (13) and are pushed out only by a leg that is in the way, so no hem is pulled into a point and no knee comes through.
- **Tests**: `proofs/unit/mythos-fort-envoys.test.mjs` (16), `mythos-fort-walk.test.mjs` (6), and one step in FORT-1.
- To let them in after his yes: `NEW_FACES = true`, and turn round the first test and the first and last answers of the step in FORT-1.

## [2026-12-25] Duet · The Fort: three wonders to choose from (pictures only, still fort68)

FD-19. The greatest thing he will ever build, thirteen tiles by thirteen. Each is modeled in full at stage 10 and roughly at stage 5; Joseph picks one, and only then is it wired. Until that day nothing in the game imports them (a unit test holds that), they are not in `sw.js`, and nothing has to be downloaded for them.
- **`js/greatclock.js`, the Great Clock**: a tower with a dial on all four sides. The sun, the moon and the stars go round on it (`dial(B, R, hour, day, moon)`), twelve figures come out under it on the hour (`parade`), bronze men strike the bell, and the heavens turn on the dome.
- **`js/beacon.js`, the Beacon**: a lighthouse on a fort of stone, a stair winding round it, and a fire between mirrors. `LIGHT` says where the light stands and how far it reaches; `BEACON(B, stage, { turn })` turns the mirrors.
- **`js/rose.js`, the Rose**: a cathedral with flying buttresses. `colors(B, az, low)` lays the light that falls through the round window on the square, pane by pane, for wherever the sun stands.
- **`js/wonderkit.js`** is the masons' kit they share: pointed arches, tracery, glass in lead, buttresses, pinnacles, statues, scaffolds and cranes. FD-21 and FD-24 can use it for other buildings.
- Triangles near, middle and far: clock 55,700, 23,900, 12,400; Beacon 27,400, 15,500, 5,600; Rose 110,200, 26,900, 8,200. There will be one of it in the whole land.
- **Tests**: `proofs/unit/mythos-fort-wonders.test.mjs` (10).
- Still to do for the one he picks: stages 1 to 4 and 6 to 9, costs, rules, words, sounds, and in the game the moving parts and the Beacon's light, which on the picture is painted over the game's own.

## [2026-12-25] Duet · The Fort: oak, pine, ash and yew (fort68)

FD-16. The rules are in one new file, `js/timber.js`; the trees stay in `js/woods.js` and the woodcutters in `js/fellers.js`. Timber stays the one count that everything is paid with, and beside it the town knows how much of it is of each kind. The rest is birch, poplar and willow, or nobody can tell any more.
- **Better, never needed.** Ten beams out of oak are eleven, and so are ten planks out of pine. The smith puts ash handles on three tools for 3 timber more, and those last a fifth longer. A bow takes 5 yew if there is some, and hits 15 in a hundred harder; the best bows are handed out first. Without the right wood everything goes on as before.
- **The woodcutters go for the kind that is short**, if one stands no more than 18 tiles farther off than the nearest tree, and only for a kind somebody in the town can use. Their card says what they look out for and how many of each stand in reach.
- **What is burned, sold or built with** is the plain wood first, then oak and pine, then ash, and yew last.
- **You can see it.** Ash has a light round crown on a thin grey trunk and turns yellow in autumn; yew is small and dark, with a red-brown trunk, and stays green. Each has its own trunk behind the oxen, its own logs on carts, shoulders and piles, and its own heartwood at the cut end.
- **Old giants** are half as large again as any other oak, bees fly round the bee trees on warm days, and nobody fells either.
- Mended on the way: carriers on the way to a workshop always had a log on the shoulder, whatever they carried; now it is the thing itself. Snow lay on the trees in little squares. The foot of a trunk looked like a pale stone.
- An old save opens with none of its timber sorted.
- **Tests**: `proofs/unit/mythos-fort-timber.test.mjs` (18), and FORT-1's step `timber`. `weeks.mjs` builds the rules in and says how much of each kind lies there at the end.
- Not checked: a real phone. How much each kind should bring is a guess until FD-22 weighs the grown town.

## [2026-12-25] Duet · The Fort: rings and books (fort67)

FD-12. Two workshops of three tiles by three, five levels each, drawn from new files (`js/goldsmith.js`, `js/scriptorium.js`) after Gemini's sheets GA-3. One new good, jewels; books were there already, from the traders. The rules are in `js/finery.js`, what goes in and out in `js/trades.js`.
- **The goldsmith** makes 2 caskets of jewels from 4 silver and 10 gold, or 1 from 24 gold when there is no silver. He leaves the last 240 gold alone and stops when there are enough.
- **Rings**: one casket is enough for four couples, one couple a minute, and both of a pair wear them or neither. All three peoples of traders buy the rest, at 26 to 29 gold.
- **A strongroom from level 4** holds 400 more gold, 900 at level 5, and robbers get away with half as much.
- **The scriptorium** makes 2 books from 2 hides, 1 load of feathers and 4 gold, or 1 book without feathers. Eight hides are always left for the shoemaker. With the papermaker who stayed it makes 3.
- **Reading**: with a school or a library and a book on the shelf, six in ten of the grown learn to read within two and a half hours, and forget it six times slower when the books are gone. Clerks who read bring in more gold: up to a fifth more in the town hall and the bank, 15 in a hundred in the embassy, 10 at the market.
- The page of what feeds what no longer says that a bank is missing when a workshop wants coins, because coins come in at every market and inn.
- Two new things to do in Next: ten couples in new rings, ten books on the shelf.
- The picture of the goods (`art/goods.webp`) was drawn afresh with the casket, all 70.
- **Tests**: `proofs/unit/mythos-fort-finery.test.mjs` (16), the two in the workshops' own nine, and FORT-1's step `finery`.
- Not checked: a real phone. How much rings and reading bring is a guess until FD-22 weighs the grown town.

## [2026-12-25] Duet · The Fort: smoke, cheese and salt (fort66)

FD-11. Three workshops of three tiles by three, five levels each, drawn from new files (`js/smokehouse.js`, `js/dairy.js`, `js/saltworks.js`) after Gemini's sheets GA-2. Three new goods: smoked fish and meat, milk, cheese. Their rules are in `js/cellars.js`, what goes in and out in `js/trades.js`.
- **The smokehouse** takes 14 fish or meat (fish, venison, ham, mutton), 2 salt and 4 firewood and gives 12 smoked; without salt 9. One smoked piece feeds as many as one and a half fresh ones. It takes nothing while the granary holds less than six minutes of eating, and stops when enough hangs there.
- **In the cold a quarter of what the town eats comes out of the smoke**, so the granary lasts longer. When the granary is empty, smoked food is eaten first and cheese after it, and only then is anybody hungry.
- **The dairy** keeps two to four goats of its own (a little grain, a little milk). Once there is a dairy the pastures give milk too, carried on a yoke with two pails. Every child drinks some. What stands turns sour, so the rest becomes cheese: 5 from 10 milk, 6 with a little salt. Cheese is on every table all year and counts as one more kind of food.
- **The saltworks** boils salt from brine: 8 firewood, or 3 coal, for 8 or 9 salt. Before this only a mine of level 5 reached any.
- What the pastures put on the table is called mutton now, because cheese is made at the dairy. Old saves keep the cheese they have until it is eaten.
- Mended on the way: the goal for the glassworks had the same name as the candlemaker's, so tapping it offered a candlemaker. And the falconry's feathers never came in; that mend went into FD-10 with a test. Also in FD-10: the court's test about the camp's family failed on every day but 24 December, because the answer was written down by the real clock and not by the court's own (`js/court.js`).
- The picture of the goods (`art/goods.webp`) was drawn afresh with the three new ones, all 69. `tools/fort/goods_sheet.py` needs playwright, which Duet doesn't have, so the same drawing code ran on a stand-in page.
- Three new things to do in Next: hang forty smoked fish and hams, give the children milk, put salt on every table.
- **Tests**: `proofs/unit/mythos-fort-cellars.test.mjs` (15), the three in the workshops' own nine, and FORT-1's step `keeps`.
- Not checked: a real phone. The shares above are guesses until FD-22 weighs the grown town.

## [2026-12-24] Duet · The Fort: hot water, a graveyard, hawks and hounds (fort65)

FD-10. Four places of three tiles by three, each with five levels, workers, and things they carry. All of it is drawn from new files (`js/bathhouse.js`, `js/graveyard.js`, `js/falconry.js`, `js/kennels.js`); the old bathhouse is gone from `js/big.js`.
- **The bathhouse works now** (`js/baths.js`). It wants 4 logs or 4 armfuls of firewood for 40 seconds of hot water. Twenty people can bathe at level 1, more at each higher level. Who has bathed gets 3 in a hundred more done, 4 in the cold, and can be a little healthier. It lasts 24 minutes after the fire is out. Before this it was only good for company, so a town that has one starts using wood for it: 80 logs are always left for building.
- **The graveyard** (`js/graves.js`). Whoever dies gets a place of their own: 8 at level 1, then 13, 18, 23 and 28. Twelve kinds of stones and crosses. On the first day a wooden cross stands there, then the stone. The family mourns for two days instead of four when there is a grave to go to. Whoever lay at the edge of town, far from a chapel, is brought in, one at a time. A grave next to a chapel stays where it is.
- **The falconry** (`js/hunt.js`): small game and feathers, and by day the hawks see raiders 90 to 150 seconds ahead, where the scouts give 60. One hawk flies its round over the roofs; a test holds it out of every wall.
- **The kennels**: hunters bring 15 to 60 in a hundred more, and at night the hounds smell raiders 90 to 150 seconds ahead. They want a little grain; hungry hounds do nothing.
- New for everybody: four-legged animals can sit (act 19), and trees have an old yew that stays green in winter.
- Three new things to do in Next: a bathhouse half the town uses, kennels and a falconry, a graveyard.
- **Tests**: `proofs/unit/mythos-fort-yards.test.mjs` (16) and FORT-1's step `yards`.
- Not checked: a real phone. The numbers above are guesses until FD-22 weighs the grown town.

## [2026-12-24] Duet · The Fort: faster again (fort64)

FD-15 (Joseph: "The performance is better, but it still could improve more."). No rule of the game changed.
- **The ground is kept** (`js/turf.js`). It was painted again with every picture. Now only what comes into view is painted, and the rest in turns, so that the clouds and the lamps' light go on.
- **Goods that lie still are in the picture** (`js/laid.js`). In a town of sixty buildings the sacks and planks in the yards cost more than all the people. A heap somebody is at is still drawn piece by piece.
- **Small people are plain.** Under eight dots high a figure is one block for each part of the body, a tenth of the triangles, and looks the same (`js/lighter.js`).
- **Models are made on other threads** (`js/maker.js`, `js/maker-worker.js`), and those of his town are asked for before anything else when the game opens. For that everything that is worn, carried or driven moved out of `js/army.js` into `js/wardrobe.js`: **a new workshop's things now go in there.**
- **What is finished is painted where it stands**, not the whole view again. The builders' days are worked out on the site's own thread.
- **The whole screen goes through a plain shader** when there is nothing to work out (`JUST`, `js/still.js`).
- Mended on the way: a dark striped patch on the market's awnings, which Claude saw on FD-14's sheet. An awning and its lining hang a thousandth of a tile apart, and far out on his land a graphics card can't tell places that near from each other. Places are now reckoned from the middle of the view (`uMid`, `js/glsl.js`). Cloth in the wind no longer lies in its own shadow either.
- Mended too: Lord Joseph could be stuck. When a house went up where he stood and he then walked his town ("Walk as him"), he could not take a step. He now steps out of it first (`outOf`, `js/stroll.js`). GitHub's check found it: which place he stood on was chance.
- FORT-1's tap on a villager missed in one run of two: when a soldier stood under the first tap, the page went over to his soldiers' tools and the next five taps chose soldiers as well. Each try now starts from looking about.
- CORE-1 (the hub's town, not the Fort) failed in one run of two of the same commit: it measured 900 ms after the page was there, and on a slow machine the opening was still moving. It now waits until the town has come to rest, 8 seconds at most.
- **Numbers** (`tools/fort/FD-15_numbers.json`; 60 buildings, 148 people, a computer without a graphics card): a picture takes 0.20 to 0.27 of the time from far off, 0.30 to 0.40 at middle distance, 0.45 to 0.74 close by. The aim was 0.67. It is missed in one of eighteen: close by, at night, standing still (0.74). The longest stop when a building is finished was 1582 ms and is 70 (two of 64 kinds are still over 50: the keep and the workshop). The first picture comes 3 seconds sooner (8.8 to 5.7).
- Not checked: a real phone, turning the view, rain. People and the goods in the yards come a moment after the first picture, when their models are there.

## [2026-12-24] Duet · The Fort: peace with the camp (fort63)

FD-14 (Joseph: "make a way to make them not attack like peacefully"). The rules are in `js/peace.js`; the words are help, neighbors and trust.
- **Trust, 0 to 100, on the camp's card**, with one sentence under the bar. He sends food, firewood and clothes, or a healer with medicine. The goods leave his stores, his carriers bring them to a cart, and two of his people go there and back with a white cloth on a pole. If more than five of them have died and trust is under ten, the first cart is turned back with everything on it.
- **What changes:** from 25 raids come half as often. From 50 that camp doesn't raid, nobody of either side starts a fight, the roads are quieter, and only strangers from farther off come, about a third as often. They are told apart: their chief isn't one of the camp, what they take doesn't lie there, and the camp doesn't grow by them. When trust goes up or down, a raid that is due moves with it.
- **What he sees:** at 25 the stakes at the way in are gone; at 50 washing on a line, a few rows of greens, children playing, and their chief at his gate with bread and salt; at 80 two of them with furs and game at his market.
- One raider in three who goes down is only hurt: his people fetch him on a litter, the healer mends him, he walks home. A family from the camp can come before his court and ask to live in the town. "Keep sending what they need" lets the steward send a cart a day when trust is under 60 and the stores can spare it, also while he is away.
- An attack on people who are at peace with him takes two taps, and soldiers can't be sent into the camp by a stray tap.
- Older saves open with trust 10. Checked: 28 new unit tests, nothing bare, money guard, the balance tool, and a new step "peace" in FORT-1. Not checked: a real phone. The chief who comes to the gate has the figure from FD-4, which Joseph approved; there are no new faces.

## [2026-12-24] Duet · The Fort: the raiders have faces, and their camp grows (fort62)

FD-9, the first round Duet finished itself: models, rules, words, tests and papers.
- **Seven raiders** (`js/bandits.js`), up to 8,000 triangles each: a big one with a club, an old soldier, a young one with a shield made from a door, a man in mail, two archers and a scout. Joseph saw them and said "They're right". They carry their own weapons, so `raider` and `hunter` have no `gear` any more. Whoever sits, carries or builds has empty hands.
- **The camp in three sizes.** Three tents; after four raids two of them raise a wall, twenty seconds a piece and only while nobody troubles them; after eight they move to an old watchtower over the border with all they took. He is told once each time, the chronicle writes it down, and the camp's card says what stands there. An older save opens with three tents and goes on from there.
- **The wall is real.** Its squares are closed on the map (`realm.js`, look), so soldiers go in by the gate. Fighting there counts 15% more for them in the odds on the card. One archer stands up on the lookout.
- Checked: 1,905 unit tests, nothing bare, money guard, the balance tool, and a new step "bandits" in FORT-1. Not checked: a real phone. The chief still has the figure from FD-4.

## [2026-12-24] Claude and Duet · The Fort: four houses, twenty-four faces, and the bandits off his land

- **Four houses, modeled by Duet (FD-8), put into the game by Claude.** The cooper makes barrels from planks; a dozen people need one, and in good barrels beer, cider, mead and wine no longer go sour (a quarter less is used up). The joiner makes chairs, tables and beds, one set for each home, and the people like it. The gaming house is a new pleasure under "His people": shut, small stakes or high stakes; the town has its share, and at high stakes some lose their wages. With a firehouse fires break out about half as often and the water comes faster.
- **Twenty-four townspeople by Duet (FD-7), approved by Joseph on 24 Dec.** Each of his people has one of these faces, always the same one, and it changes as they grow up and grow old.
- **The raiders' camp stands outside his land** (Joseph: it "shouldn't be on my territory"; Duet's patch). A camp that already stands on it is struck and set up over the border with all they took. Raiders are seen where their road comes near the town. Soldiers march there at twice the pace while no raider is in sight.
- From FD-9 on Duet finishes whole rounds itself (its homework page says how); Claude checks and merges.
- Checked: 1,885 unit tests and a new step "houses" in FORT-1. The towns of the balance tool have none of the four houses yet, so how barrels and furniture run over weeks is not known.

## [2026-12-24] Claude · The Fort: fire, and the line of buckets

"Fire + bucket line" (docs/FORT-GOODS.md, approved by Joseph on 23 Dec).

- `js/fires.js`: now and then a spark finds straw, at the baker's, at the forge, in a kitchen in winter. People run to the nearest well, stand in a line and pass buckets from hand to hand; children run back with the empty ones; the last one throws.
- One button rings the bell and goes there. With the bell the soldiers come too, and it is out sooner. Rain helps. Without a well near by they beat it out with sacks, which takes longest.
- Nothing of his is lost: what has burnt is shut for two to five minutes, smokes a while, and is mended. Never in a raid or in the rain, and never in a hamlet. There are none while he is away. Thatch burns more easily than tile, and slate hardly at all.
- About once in forty minutes to an hour and a half of his own time.
- Checked: 8 unit tests and a step in FORT-1.

## [2026-12-24] Claude · The Fort: easier to read

From Muse's playtest (FM-1, 24 Dec): what was still open of the 22 findings and could be put right at once.

- The season and the hour stand under the small map; a tap opens what sets them.
- Somebody's card shows the one thing they miss most. The rest is behind "2 more wishes".
- The save line says where the town is kept: on this phone, on this computer, or on all your devices.
- On a computer the stores have their names beside the numbers, and every round button says what it does when the mouse rests on it.
- Already right before this round: the menu opens where the next goal is, Enter builds, costs are shown good by good.
- Checked: FORT-1, and by eye at 384 by 832 and 1280 by 832.

## [2026-12-24] Claude · The Fort: the glassworks

"Glass (windows)" (docs/FORT-GOODS.md, approved by Joseph on 23 Dec).

- `js/glassworks.js`, 3 by 3, five levels: a round furnace with three glowing mouths; a shed of shakes over it; a cooling oven and a rack of green panes; walls, tiles and the glazier's table; a tall brick cone and a great window in colored glass. Up to six people work there.
- Sand is dug at the quarries once there is a glassworks. Sand and firewood, timber or coal make glass.
- Glass goes into the windows of the homes, a lot for each table; it lasts about four days. A home with glass burns nearly a third less firewood, and its people like the light.
- Checked: the nine workshop tests, two more for glass, and FORT-1.

## [2026-12-24] Claude · The Fort: winter and firewood

"Firewood byproduct from cutting timber or also explicitly selected for faster gains" (Joseph, 24 Dec). Both.

- `js/winter.js`: the seasons go round with the town's year, which is a real week: snow from Sunday morning to Monday evening, his time. In the hour and season panel he can still keep one season, or take the real one.
- Every tree felled for timber brings its branches home as firewood, on the men's shoulders. Each lumber camp has a switch: mostly timber, half and half, or firewood only. On firewood only the whole tree is split where it fell and comes home on a sledge. A timber camp cuts firewood by itself while the stores can hold no more timber.
- Hearths burn it when it is cold. Without it a house is cold: the people say so, get less done and are worn down, but nobody dies of it. Sebastian warns in the autumn when there is too little. Kilns, vats, the forge and charcoal burners burn it before good timber, and leave the last 160 for the homes.
- Winter looks different: snow with depth to it and blue shadows under a low sun, bare patches on steep roofs, slush on the paths, and smoke over every warm house (`js/glsl.js`, `scene.js`).
- `js/firewood.js`: billets, the stack, the sledge and the bundle. `tools/fort/weeks.mjs` now plays the seasons too.
- While he is away only as many trees come down as the stores can take and the hearths burn. Before, a camp went on felling for timber that was thrown away.
- Checked: 11 unit tests, a step in FORT-1, and eight days of a small, a middle and a large town.

## [2026-12-24] Claude · The Fort: generations, and a level of detail for the street

"Generations. A game year is a real week. A child learns a parent's trade and takes it over; the old die and are buried, and their families remember them." (approved by Joseph, 23 Dec)

- `js/graves.js`: from about 52 on people may die in their sleep, sooner when they are weak, later where there is a healer. A grown child without work takes over the parent's place. While he is away they die no faster.
- The dead lie by the chapel, or at the edge of town where there is none, each under a stone or a cross with their own name; whoever fell for the town has a helmet on a spear. The family stands there for some minutes, and mourns for some days.
- A tap on a stone says who it was; the chapel's card has the whole list; on foot he reads the name when he stands beside it. If he builds there, the stone moves.
- In the street everything is drawn afresh in every picture, so it now finds its own level of detail and remembers it, apart from the map's (`js/main.js`, `D.street`).
- Until Duet's graveyard (FD-10) is there the stones are Claude's own small ones.
- Checked: 9 unit tests and a step in FORT-1.

## [2026-12-24] Claude · The Fort: Lord Joseph's court

"Now and then somebody brings him a quarrel or a wish; he decides, and it is remembered. The steward settles it when he is away, so it is never a chore." (approved by Joseph, 23 Dec)

- `js/court.js`: every twenty to thirty minutes, by day and never in a raid, somebody stands before his door, and he goes to hear them. A wedding, a quarrel between neighbors, a family that lacks a well or a chapel, a child who would rather learn another trade, somebody whose husband or wife fell fighting, a child with a question.
- Whoever comes is one of his people, and what they say of themselves is so. What he decides is done: they marry and move in together, the apprentice changes workshops, the money is paid. A promise has a week; kept or broken, they remember it.
- They are glad of it or not for some days: it counts in how happy they are, it stands on their card, they say so in the street, and the chronicle has it.
- If he doesn't come, the steward settles it after twelve minutes in the mildest way.
- Checked: 13 unit tests and a step in FORT-1.

## [2026-12-24] Claude · The Fort: Sebastian, Sylade, Prometheus, and a chief with a name

Joseph, 24 Dec: "Approved", of all six faces.

- `js/companions.js`: each of the three comes on foot once there is something in the town he cares for (Sebastian: a hall, a library, a school; Sylade: a forester, the mages, hunters; Prometheus: a forge, a smithy, a kiln), greets Lord Joseph, and stays. Left alone each goes about his own work, and it counts:
  - **Sylade** stands among the stumps, and about once a minute one tree comes back there. In a fight roots hold every raider near him.
  - **Prometheus** feeds a workshop's fire, and that workshop makes half as much again while he is there. What he strikes burns.
  - **Sebastian** sits with the unhappiest families, who are happier for a while. Asked, he says what the town lacks: at most three things, reckoned from the same needs as everybody's cards, each with "Show me".
- They are nobody's soldiers and can be sent. Badly hurt they get away by themselves. Killed, they are dead.
- `js/nemesis.js`: the raiders' chief is one man with a name. He runs when a raid goes badly, remembers what beat him, and his men come ready for it. Beaten three times and still alive, he comes alone to Lord Joseph's door and asks for a captain's pay. Taken in, he fights for him and raids are a third smaller. Sent off, he is a raider again. Killed, he is dead, and after an hour and a half another man leads them.
- The chronicle, the street and the Army's buttons know them. `js/visit.js` has their cards, `js/heroglow.js` their light and Sylade's roots.
- The models are Claude Duet's (`js/heroes.js`, PR #212), from Gemini's sheets.
- Numbers (a tree in 50 seconds, half as much again, 150 gold) are guesses until Joseph has lived with them.
- Checked: 17 unit tests, a step in FORT-1, and raids played through to his offer.

## [2026-12-24] Claude · The Fort: faster, and the mages have their own faces

Joseph, 24 Dec: "The performance is better, but it still could improve more, I'm sure."

- **Rain** used to be drawn whole in every frame, because puddles mirror the town. The mirror is now made once for each picture and the picture slides like any other (`js/still.js`, `js/storm.js`).
- **Zooming** used to paint a whole new picture in one frame, several times in every zoom. It is now painted a few strips a frame, at the size he will have come to. When a flight's end is known, the last picture is painted for exactly that.
- Lightning and a spell's light no longer throw the picture away: they are laid over it (`lamps` in `still.js`).
- 16 strips instead of 12, and fewer of them a frame while he stands still or is far up.
- **Figures** that are small on the screen are drawn with fewer triangles (`js/lighter.js`). Lord Joseph had 20,870 from however far away. From the street, who is far off is lighter and who is behind him isn't drawn.
- While he turns the view, the whole scene is drawn with fewer pixels until he stops.
- Finer models are built a few at a time instead of all in the frame in which he came close.
- `tools/fort/speed.py` measures the moments that matter, always the same ones. The live version and this one on the same machine (no graphics card, so a fifth more or less from one run to the next), a town of 366 pieces, ms a frame, middle and worst: standing 190/222 and 150/203; going along 204/287 and 159/242; zooming out worst 1,406 and 711; zooming in worst 1,309 and 495; rain 1,490/2,081 and 331/379. Walking in the street gained little, and turning only gains on a sharp screen. **Not measured on his phone.**
- The master and the apprentice at the mages' tower have the faces Joseph said yes to, and hold their book and their scrolls.

## [2026-12-24] Claude · The Fort: people speak to him in the street

- When Lord Joseph stops beside somebody on his walk, they say something (`js/talk.js`). What they complain of is so: it is what `villagers.js` reckons they lack most (a well close by, a healer, new clothes, guards). Whoever lacks nothing much talks of the work they do.
- At a door with rooms behind it a button offers to look inside.
- A button beside the map walks him, so he needn't be found first.
- Not yet: finer faces for the townspeople, now that they are seen from an arm's length. Gemini's drawings for them are in Drive (GA-8).
- Checked: 4 unit tests, and seen on a phone-sized screen.

## [2026-12-24] Claude · The Fort: walking the town as Lord Joseph

"Walking the town at street level as Lord Joseph" (approved by Joseph, 23 Dec).

- On Lord Joseph's card: **Walk as him**. The view comes down behind him. On a phone the left thumb walks (pushed all the way he runs) and the right one looks round; on a computer W A S D or the arrows walk, Shift runs, the mouse looks, the wheel sets the distance, Esc goes back up.
- `js/stroll.js`: he is the same man who is on the map. He goes along a wall and not through it, raiders see him, the people he meets are named with their trade, and back on the map he stands where he walked to.
- `js/eye.js`: the second camera. The models were always whole, so nothing had to be made again: near squares are drawn whole, farther ones simpler, and the distance goes into haze. A sky of its own, with the sun where it really is, clouds that move, a dull one in the rain, and stars. The ground is as fine as the scans allow under his feet, and short grass grows there.
- Not yet: doors that open, and trees that were pictured from the ground.
- Checked: 6 unit tests and a step in FORT-1 that walks him in four directions and back. Speed on a real phone hasn't been measured.

## [2026-12-24] Claude · The Fort: the town's chronicle

"The chronicle. A scribe in the library writes down what really happened, and only that" (approved by Joseph, 23 Dec).

- `js/annals.js` puts it down as it happens: the first building of every kind, the great ones when they are finished, every raid with who fell in it, the raiders' camp found and burned, traders and how they were received, craftsmen who stayed, how deep the miners are and what they found, what the mages did, hungry nights. Births and arrivals are counted and told once a year. A year of the town is a real week.
- A town that is older than the book gets its first pages from the dates its pieces carry. Nothing else about those days is known, so nothing else is written.
- `js/book.js` binds it: parchment, a book hand (Cormorant Garamond, OFL, from Kin), the day in red, paragraph marks in red and blue by turns, a great first letter, a vine over every year, and small pictures on a gold ground, which are his own buildings photographed by the engine. Leaves turn by a tap, a swipe or the arrow keys; two side by side on a computer.
- It opens from the library's card and from Your people. Whoever works at the library is named as the one who writes it.
- Also: ballistas and catapults are wound with rope and are ready a sixth sooner while there is some.
- Checked: 9 unit tests and a step in FORT-1.

## [2026-12-24] Claude · The Fort: rain and lightning

"There's gonna be spells" (Joseph, 23 Dec). Two more from the mages' tower, after Muse's notes on "Storm" (FM-2).

- **Lightning** (tower level 3): while raiders are on their way a button says "Call down lightning". It brings him to where most of them are, a ring lies on the ground, and a tap moves it. The light gathers in the tower and goes up as a pillar, small sparks run about in the ring, and 6, 9 or 13 bolts fall, each on a raider and those close to him. Every bolt burns its own branching figure into the ground, which glows, smokes and fades. Nobody of his is touched. 150 gold and 6 candles.
- **Rain** (level 2): real rain for about three minutes, with wet ground and puddles. Fields already came on by a third in the rain, so now he can bring it. 60 gold and 4 candles.
- Between two calls the mages rest, and they do one thing at a time. The bolts come at most twice a second, and only the ground close by is lit brightly: the whole picture is not flashed.
- `js/skies.js` has the rules, `js/tempest.js` the drawing, `js/storm.js` the sky.
- Checked: 5 unit tests and a step in FORT-1 that brings raiders, strikes them and calls rain.

## [2026-12-24] Claude and Claude Duet · The Fort: a kiln, a lime kiln, a masons' yard, dyers and an apothecary

Five workshops of 3 by 3 (Duet, FD-6, after Gemini's sheets GA-1), wired in with rules of their own.

- **The brick kiln** (`js/kiln.js`) takes clay, which the quarries dig as soon as there is a kiln, and fires what there is least of: pots, bricks, and roof tiles from level 3. Pots stand in every kitchen, food keeps in them, and one breaks after about two days.
- **The lime kiln** (`js/limekiln.js`) burns stone with coal or timber. Builders with mortar finish a big job a fifth sooner.
- **The masons' yard** (`js/masonry.js`) squares rough stone: three blocks do the work of four. From level 3 a building is raised with blocks, bricks and tiles in place of some of the stone and planks, and what they replace goes back to the stores.
- **The dyers** (`js/dyehouse.js`) boil blue, red and yellow, the one there is least of; the traders' indigo gives twice as much blue. New clothes are dyed while there is color, people walk about in it, and it cheers them.
- **The apothecary** (`js/apothecary.js`) steeps herbs in honey or wine. With medicine a soldier in bed is up half as soon again, and the sickest of the townspeople gets a dose every minute.
- **From Muse's playtest (FM-1):** the loading screen shows how far it is; the top bar has its pictures at once (`art/goods.webp`, photographed from the models by `tools/fort/goods_sheet.py`); and over every building site hangs a small sign with how far it has come, or what it waits for. A touch opens its card.
- Not yet: fields of woad, madder, weld and herbs; glazed windows; tiles on roofs he already has.
- Checked: 9 unit tests of the rules, Duet's of the models, and a step in FORT-1 that runs all five.

## [2026-12-24] Claude and Gemini · The Fort: rope, flax and bows, and the Red Lantern

"Bowstrings are often made from flax ... for a siege, likely would need a rope. Carts and ships would need ropes and rigging ... add the crop flax and an artisan to craft bowstrings" (Joseph, 24 Dec).

- **The ropewalk** (`js/ropery.js`, 5 by 2, after Gemini's sheet GA-33): a wheel with hooks at one end, somebody walking backwards from it paying out hemp, and a grooved top that lays three strands into one. From the fourth level tar is boiled for ships. Mines, quarries, lumber camps and docks get 12 to 15 in a hundred more done while they have rope, and use it up.
- **Flax**, a new crop: blue flowers for a week, then gold. The weaver spins it into linen thread where there is a bowyer to want it.
- **The bowyer** (2 by 2): bows of yew and ash, and strings twisted from linen thread, whichever the archers are shorter of. An archer takes a bow with a string on it, then a spare; with a spare he shoots an eighth faster until one snaps. No rope in a bow. Where there is no bowyer the blacksmith arms the archers as before.
- Not yet: rope for cranes, ships' rigging, ballistas and catapults.
- **The Red Lantern** (`js/vices.js`, 3 by 2; Joseph, 24 Dec: "Add a brothel"): opens at dusk, with lamps, a gallery and a walled yard. Nobody under 25 is ever given work there, only grown-ups go, and nothing explicit is shown: looking inside shows the parlor. Under Your stores he says how freely: shut, quiet evenings, or open all night. It cheers the town and brings coins, some at home mind, and now and then somebody needs the healer. While it is open he hears of a raid two and a half minutes ahead instead of one.
- Woods seen from far off no longer look like a tortoise shell.
- Checked: 16 unit tests and two steps in FORT-1.

## [2026-12-24] Claude and Claude Duet · The Fort: the mages' tower, and the first spell

"Let's get the building set to where they're gonna come from. But there's gonna be spells" · "increase the growth speed of a forest for a certain region with a cool animation" (Joseph, 23 Dec).

- **The mages' tower** (`js/magery.js`, Duet, FD-5, after Gemini's sheets FG-3): 4 by 4, five levels, each with the one before it still inside: a scholar's house with a court to practise in, an oriel, a library with a platform for the stars, an observatory on flying buttresses, a lantern of open stone with a small star in it. Seven floors of rooms to look into. Stones float and turn.
- **Waking a wood** (`js/spells.js` the rules, `js/quicken.js` the light, `glsl.js` the trees): tap a wood to see what stands and what has been felled. With a tower, its mages wake every stump and sapling in reach: a light goes from the top of the tower into the ground, roots of light run out and fork, and the trees come up where they have passed. 5 gold a tree and a candle for every five. Only what was felled comes back.
- Duet's master and apprentice have new faces, so they wait for Joseph; until then scholars he knows stand in the court (`FACES.seen` in `magery.js`). The heroes' file is here too, for its joints; none of them is in the game.
- News no longer comes in over the buttons of an open card (Muse, FM-1).
- Checked: 23 unit tests of the tower, 6 of the spell, and a step in FORT-1 that fells a wood and wakes it. How fast it runs on his phone hasn't been measured.

## [2026-12-24] Claude and Muse · The Fort: beasts and workshops that can be heard

- **44 real recordings**, found on freesound.org by Muse (FM-3), each with its page and licence in `audio/fort/CREDITS.md`: pigs, hens, goats, cows, donkeys, dogs, camels, ox carts, an anvil, bellows, quenching, a chisel, a loom, and five that go on and on: a water mill, a tavern, a market, a fire, carts on stones.
- **What is heard is what is there** (`js/hearing.js`): the nearest one in view sets how loud it is. An idle shop is silent, hammers rest at night, a tavern fills up in the evening, a market lives by day, and the camels are heard when the traders are.
- **From Muse's playtest (FM-1):** the build menu opens at what the next goal asks for instead of at Defense, and on a computer Enter builds what is shown on the ground.
- Checked: 4 unit tests (every sound has its file and its credit), and a busy town listened through in the browser, place by place. Claude cannot hear: how they sound together is for Joseph to say.

## [2026-12-24] Claude · The Fort: traders from the East, the South and the Northwest, and a caravanserai to host them

"One that comes from the east ... another one that comes from the south, and another one that comes from like the northwest" · "I'm gonna host them, you know, like welcome, you know, free food" (Joseph, 23 Dec).

- **Three peoples come by road** (`js/traders.js` the rules, `js/guests.js` what is seen): from the Silk Road with Bactrian camels, from the empire of Mali with dromedaries, from the North with furs and pack horses. The first come within ten minutes, then each about every seventeen hours. If he was away they wait for him.
- **The caravanserai** (`js/serai.js`, 4 by 4, five levels): the beasts go in at the gate and are tied up in the court, the goods are laid out on rugs, there is a long table under an awning, a kitchen and rooms to sleep in; later a second storey, a bathhouse, a garden and a blue dome. Without one they pitch their own tents by the road.
- **He bargains face to face** (`js/bazaar.js`): Lord Joseph walks over. How well he feeds them (bread, a good table, a feast) comes out of his stores and decides how long they stay, what they ask, what they pay and how soon they are back. A friend may stay for good: a papermaker, a goldsmith, a shipbuilder.
- **Ten rare goods**, and each does something: silk, spice, tea, porcelain, indigo cloth, kola, ivory, manuscripts, furs, amber. People really wear the blue and the silk.
- **The three leaders** are modelled as closely as Lord Joseph (`js/masters.js`), after he turned down the first one.
- Checked: 13 unit tests of the rules and the drawings; FORT-1 meets them in camp and in the court, buys, sells, feeds them and sees them off.

## [2026-12-24] Claude and Claude Duet · The Fort: much less to draw, what feeds what, and homes for a household

"It's still too laggy" · "the house capacity is way too high" (Joseph, 24 Dec, 01:22).

- **What stands still is drawn once and slid** (`js/still.js`, Duet, FD-2). Claude then closed three gaps: while he **zooms** the last picture is stretched, with the tilt of the view worked in, and painted sharp again when he stops (every frame of a zoom used to be drawn whole); when something is built the picture is painted afresh in that one frame and not drawn whole for seven; and it no longer stands aside in rain unless the puddles mirror the town. A busy town of 80 homes on a machine without a graphics card: zooming 1,224 ms a frame to 291, standing among six building sites 685 to 415. **Not measured on a real phone.** A third setting, Middle.
- **What feeds what** (`js/chainmap.js`, Duet, FD-3): from Your stores. Every good, what he has of it, what a day makes and uses; touch one and its chain lights up, and a missing building can be put in his hand from there.
- **Homes hold a household** (`js/realm.js`, `lodges`): a small house 3, one of two floors and four tiles 10, the largest that can be dragged out 21, twice that at its finest. It was 4, 38 and 198, up to 714. Barracks are as before. Existing towns shrink to their beds.
- **The economy over four weeks** (`tools/fort/weeks.mjs`, Duet, FD-1), and its six proposals, now in the game: every absence goes by one rule (before, a closed game stopped the workshops while people used everything up); no store ends up holding more than it can; a full granary takes a new kind of food in place of what there is most of; a field shares out what an absence brought among its crops; a full granary no longer stops the lard and the feathers; hemp gives more tops. After them, only fruit and honey run low, in the middle town.
- Also: coal is black.
- Checked: unit tests of the new rules, FORT-1 opens the page of goods and compares a picture that was slid with one drawn whole. Heroes (FD-4) wait for Joseph.

## [2026-12-23] Claude · The Fort: the mine goes down

"The mine one is very interesting ... when you're mining, stone should be a byproduct of mining as well" (Joseph, 23 Dec).

- **The miners dig on their own** (`js/deep.js`), one gallery after another, in a plan that is different for every mine and stays the same for that mine. Each gallery takes a little timber for props. A better mine may go deeper: one level, then two, three and four.
- **Look inside** cuts the rock open: the daylight goes, and there are lanterns, props, rails and carts, veins in the walls, a wheel that lifts the water, ladders between the levels, and his miners at the faces.
- **What comes up** changes with the depth: ore and stone always, then coal (the forge gets the most iron with it), silver (the bank strikes coins of it) and salt (meat and fish keep, so less food is wasted).
- **Once in every mine they find something old.** What it is differs from mine to mine. Joseph hasn't been told what they are.
- Checked: 7 unit tests, over 240 different mines at every level, and a step in FORT-1 that digs to the bottom and looks.

## [2026-12-23] Claude · The Fort: pigs, hens, a tannery and a candlemaker

"Pigs, chickens" · "make sure everything you said, add it" (Joseph, 23 Dec).

- **Pigsty** (2 by 2): real pigs in the mud, a trough, a smokehouse from level 3. Ham, lard and hides. With a wood near by they live on acorns and cost nothing; otherwise barley, grain or windfalls.
- **Henhouse** (2 by 1): hens in a run of woven hazel, eggs in the nest boxes, doves from level 3. Eggs and feathers.
- **Tannery** (3 by 2): hides and oak bark in pits that darken, frames to dry on, a loft. Leather, boots, and saddles from level 3.
- **Candlemaker** (2 by 2): wicks dipped in lard or beeswax and hung in rows.
- **Wool** from the pastures; the weaver takes it as well as hemp. The hunter and the pastures send hides.
- **All of it is used** (`js/comforts.js`, `js/kit.js`): boots make people walk and carry up to 14% faster and wear out; a candle burns on every table of an evening; riders in a saddle strike harder; the blacksmith fletches arrows with the feathers, and archers shoot them away.
- Also mended: a workshop could stand idle because the stores held less than its people would have liked to carry, or because the first thing it could make lacked something. They now carry what there is and see to the next job.
- Checked: 11 unit tests of the rules, and FORT-1 fattens, tans, dips and shoes.

## [2026-12-23] Claude · The Fort: look inside

Approved by Joseph on 23 Dec: "See inside. A tap lifts the roof: real rooms with the people who live and work there."

- **Look inside** is on the card of every building that has an inside. The roof and the walls above head height come off, the view moves in, and he can go from floor to floor. A tap on anyone in there opens who it is.
- **The rooms are the building's own** (`js/inside.js`): every wing says where it stands, and homes of his own shape are read from their plan, room by room with doorways between. What stands in a room follows from what the building is, and is the same every time: hearth and table, beds, looms, vats, bunks, books, pews before the altar, the great hall with his chair and two long tables, millstones, a telescope.
- **The people are the real ones** (`js/peek.js`): whoever lives there at meals and at night, whoever works there by day, guests at the tavern. Nobody is drawn inside while they are out in the street.
- Not yet: the roundhouse, and open-sided places where there is no roof to lift.
- Checked: 6 unit tests over every building, level and floor, and a step in FORT-1 that lifts a roof, finds the family at supper, goes upstairs and puts it back.

## [2026-12-23] Claude · The Fort: Lord Joseph

"Whenever I boot into the game, it should always zoom in to wherever he is" (Joseph, 23 Dec, with two pictures "For my hero").

- **The figure** (`js/lord.js`): a dark green velvet cloak with a deep hood and a leather clasp, cream tunic, russet trousers, tall laced boots, dark swept hair, short beard, a longsword. About 21,000 triangles, so he holds up when the view is close. The pictures were only looked at; nothing of them is in the repository.
- **A life in town** (`js/hero.js`): he walks his rounds. He watches a building go up, looks at the fields and the smith's fire, stands at the well, drinks at the tavern in the evening, is at home at night, puts his hood up in rain and cold, and goes to the wall when raiders come. People near him turn and wave.
- **The game opens on him**, wherever he is and whatever he is doing, and his card says what that is. The Army panel has a chip that goes to him.
- **He goes where he is sent**, and fights if he is sent to a fight. He cannot die: a blow that would kill anyone else leaves him spent for a while.
- Paving and flagstones are drawn smaller, in scale with a person.
- Also mended: with one armed soldier chosen, the Army panel grew over the ground he would tap next (caught by the browser proof before it was released).
- Checked: 8 unit tests of his day and his rules, and FORT-1 opens on him.

## [2026-12-23] Claude · The Fort: a blacksmith, charcoal, and a master smith

"We definitely need a blacksmith, like a deep." (Joseph, 23 Dec).

- **Ore is not iron.** With a forge in town the mine sends up ore, and the forge smelts it. With **charcoal** (new: the charcoal burner, 2 by 2, timber smoldering under earth) it gets more iron from the same ore. With no forge the mine gives iron as it always has.
- **The blacksmith** (new, 3 by 3, `js/smith.js`): a forge floor open to the yard, hammers going, sparks at every blow. Tools first, then weapons and the farrier with a horse at his rail, then armor and a second fire. It makes what the town lacks most, and rests when nobody lacks anything.
- **Used, not only stored** (`js/kit.js`): people with a trade work faster with a good tool, which wears out in a day; each soldier takes one weapon and one suit of armor for life, and hits harder and stands more; shod horses and carts go faster. Nothing is handed out while there is fighting.
- **A master smith.** Whoever has made most is the master, by name, and rises from apprentice to grand master. The better he is, the better what he makes. Now and then he makes something that gets a name, and the most tried soldier carries it. If that soldier falls it comes home, and goes to the next.
- Also mended: a saved town where people smoked or drank could not open (caught by the browser proof before it was released; now a unit test).
- Checked: 9 unit tests of the rules, and FORT-1 mines, burns, smelts and forges.

## [2026-12-23] Claude · The Fort: bread, beer, cider, mead and wine

"We also need wine and other vices." (Joseph, 23 Dec), and the goods agreed that evening (`docs/FORT-GOODS.md`).

- **Bread is made now.** A mill fetches wheat, rye or oats and grinds flour; a baker bakes it, and a sack of flour feeds more people than the grain did. A baker with no mill in town grinds by hand, for less. A mill with no baker helps the fields as it always has. The oven has a proper brick mouth.
- **The brewery** makes beer of barley, cider of apples and mead of honey, whichever there is least of. The **press house** (new, 3 by 2) makes wine: vineyards give grapes as well as their gold, two people tread them in a vat, a beam presses the skins, and the wine lies in great casks.
- **The tavern** fills in the evening, mugs in hand, at the tables in front. He sets how freely it pours: nobody, an evening mug, as they like. They pay for it and are happier; as they like means some weave their way home and the morning goes slowly.
- A workshop can now have more than one way to do its work, and use grain, barley, apples or honey out of the larder (`js/trades.js`). `js/cellar.js` holds the press house, the casks and who is seen.
- Checked: 9 unit tests of the rules; FORT-1 grinds, bakes, brews, presses and changes the setting.

## [2026-12-23] Claude · The Fort: hemp, cloth, clothes and smokeleaf

"I would like to have a hemp aspect with detailed hemp crops that basically look like weed. And I want it to be able to make like tunics and stuff like that, like clothes, and then also like in RimWorld they call it smoke leaf, and you can just smoke it." (Joseph, 23 Dec).

- **Hemp** is an eighth crop (`js/crops.js`, `fields.js`): five ages, seven-fingered leaves with teeth, taller than a man, heavy tops when ripe. It gives no food: it gives stalks and tops, carried in like anything else.
- **Three workshops** (`js/cloth.js`): the **weaver** (3 by 2: looms under a porch, a soaking trough, dye vats, cloth drying in rows), the **tailor** (2 by 2: a shop front, finished tunics and cloaks on forms) and the **curing barn** (2 by 2: hemp hanging in rows). Each works through `trades.js`, seen, with real counts.
- **Used, not only stored** (`js/comforts.js`): people put new clothes on, wear their colours, and need another set in a day of the clock. In winter those without are cold. Nothing is held against a town that never made any.
- **Smokeleaf**: he sets how freely (not at all, now and then, every evening). In the evening some sit by their door with a pipe. It cheers them, and the next morning's work goes slower. Children never.
- **Your stores** shows what the town makes under the five main numbers: where each comes from and who uses it. Two new next steps lead to it.
- Checked: 8 unit tests of the rules, and FORT-1 weaves, sews, dries and changes the setting by touch.

## [2026-12-23] Claude · The Fort: trees that fall, oxen, a saw pit and a forester

"Implement all of that stuff you talked about for the forestry chain, and then a little bit more detail on top of it, because it's a big aspect of these type of games." (Joseph, 23 Dec). Until now no tree was ever felled: timber appeared at the lumber camp and turned into beams and planks inside the stores, unseen.

- **Real trees** (`js/woods.js`, `js/fellers.js`): nine woods stand round his land. Two woodcutters walk out, choose a tree on the open side, notch it, chop, shout, and it comes down away from them; they trim it, hitch an ox and drag the trunk home. Timber counts when it arrives, not before. A stump stays, then rots.
- **The woods run out.** A camp with no wood in reach makes nothing and says so. Cut ground comes back by itself in 24 days of the game, or in 9 when a **forester** plants there (new building, 2 by 2).
- **The sawmill** (new, 3 by 2): people fetch timber, one man stands on the log and one in the pit, sawdust falls, boards dry under the roof. It makes whichever is short, beams or planks. Two pits at level 3, a water wheel at level 5. `js/trades.js` is the workshop behind it, one line for each trade, and the weaver, the mill, the brewery and the smith will use it too.
- Without a sawmill a little is still hewn by hand, so nobody is stuck. Sounds for the axe, the crack and the fall.
- Checked: 12 unit tests of the rules, and FORT-1 fells a tree, brings it home and saws it. Not done yet: firewood, charcoal, bark, and different woods for different uses.

## [2026-12-23] Claude · The Fort: nothing left bare, one level of detail, hunters, and things to set out

"The chimney is a super basic geometry with no textures ... that piece of timber running across the top of the roof has absolutely no textures. Stuff like that is unacceptable." And, of the game on his phone: "it's pretty laggy ... maybe you could work on the level of detail settings ... there's probably different variables we could combine" (Joseph, 23 Dec).

- **Mended at the source** (`js/build.js`), so in every building in every town: a face with no material gets the one its colour says it is; a thatch has thick ends and a scalloped ridge pinned with hazel rods; a chimney has stepped courses, a stone cap, clay pots and soot; logs are round, with rings at their ends; the grain of the wood runs along every beam and board (the shader laid it by the compass before). Crates have battens, sacks are tied, cloth is woven when seen close. `tools/fort/bare.mjs` lists anything bare, and a unit test keeps that list empty.
- **One level of detail** (`js/detail.js`), 1 to 7, moves pixels, ground, shadows and grass together. It steps down within seconds when pictures come late, up slowly when there is room, and **remembers** for each device. It aims at a steady 60: a screen of 120 was being asked for twice the work, and the old rule sharpened the picture until the phone could not keep up, then forgot it all at the next opening.
- **The ground cost three quarters of the drawing** (measured in a software renderer, a test town at zoom 22: 538 of 696 ms). What can't be seen from where he looks is no longer worked out: about a fifth to a third less, the same picture. Its own round later: draw the ground once and slide it.
- **Hunters**: a hunter's lodge; herds of deer along the woods; a man walks out, creeps up, shoots, and carries it home. How much game there is depends on the woods and how built-up the place is.
- **Sixteen decorations** under Decor: brazier, flowers, planter, rose arch, pergola, rose garden, The Rider, bench, sundial, signpost, barrels, crates, woodpile, weapon rack, practice dummies, scarecrow.
- The weather touches people, fields and carts. The plan for goods, trades, vices, traders, mages and the rest is `docs/FORT-GOODS.md`.
- Not done: measured on a real phone. Nobody here has one.

## [2026-12-23] Claude · One tap from the city to the Fort

"Can you make a button on the Prometheus Hub homepage that brings me through the transitions ... So I can not have to click all these buttons every time I want to open the game." And: "the button that says Open Mythos, when you click the fort, doesn't really make sense" (Joseph, 23 Dec).

- **Play the Fort** stands at the foot of the city (`city-atlas/viewer.js`, `toFort`). It takes the steps he would take: Theatre District, the storyteller's arch, inside, a look at the table, over to the Fort, in. About nine seconds. A tap on the way goes straight in; with less motion set it opens at once.
- The room does the last two steps (`interiors/room.mjs`, `way=fort`) and forgets the way at once, so coming back to the room doesn't set off again.
- In the storyteller's room the button now says where it leads: **Enter the Fort**, **Open the Living Table**. A room's object can name its own (`registry.mjs`, a sixth entry).

## [2026-12-23] Claude · The Fort: the raiders' camp, and an order to attack

Raiders came from nowhere and what they took was gone. Now they come from somewhere (`js/lair.js`).

- After the first raid scouts find their camp, out on open ground beyond his town: hide tents, sharpened stakes, a fire with them round it, the ram's skull they fight under. It is on the small map and in Towns.
- Raids set out from it, and **what raiders and bandits carry off lies there in a heap**, the same stacks as at home.
- Its card says who is there, what they took and how a fight would go. "Attack with everyone", or he picks who goes and taps the camp. When it falls all of it is his, with their own gold and iron; his people go and fetch it; no raids for 45 minutes of play and quieter roads. In time another band sets up elsewhere.
- They only defend it, and nothing happens to it while he is away.
- **Attack** is a new order in Army: everyone goes at the pace of the slowest and fights whoever they meet, then goes on. An ordinary order is still not turned aside, so he can pull them out.

## [2026-12-23] Claude · The Fort: his own caravans, bandits, and guards worth sending

"[Escorts] aren't mandatory, but if you're sending out 10,000 gold, maybe you'll want to add them, because something could happen. But generally speaking, I'm sending 100 wood, low risk ... But there needs to be some sort of incentive" (Joseph, 23 Dec).

- **Send a caravan** (Towns, or a market's card): sell what he has, buy what a town makes, or give gold so the town grows and its tribute with it for good (500 gold a quarter more, 10,000 a little over twice). A town pays most for what it lacks, less after it has had a lot. As many carts as he has at home: one, and one more for each level of warehouse; a cart takes 160 of anything, or 2,000 gold in coffers.
- **It is really loaded.** His carriers bring it from the stores to the end of his road; the guards walk there; then it goes the real road in real time, trades at their gates and comes home, whether he is there or not.
- **Danger** follows what the load is worth and falls with who guards it, and he is told both before he sends it. 100 wood is beneath a bandit's notice. Nobody has to be sent.
- **What guards are good for:** they put bandits off, and when they beat them they bring back the bandits' iron and gold, gain a rank, and the road is quiet for two days, for which its town adds a tenth to its tribute. A mender along halves the wounds. Unguarded, a third is taken, never all. Nobody dies on the road.
- **Ranks** (`js/veterans.js`): Seasoned, Veteran, Champion, by 10, 22 and 40 percent. Raiders beaten at home count too.
- It can be followed all the way, and a fight is there to be watched. "Raiders" off means no bandits either.

## [2026-12-23] Claude · The Fort: rain, a town in the puddles, and a film of it

"better lighting, lights reflected in puddles, weather" (Joseph, 22 Dec) · "I want you to build me something that's jaw-dropping" (23 Dec).

- **Weather** (`js/storm.js`). Clouds come over, take the sun and light the lamps; it rains, harder or softer; the ground wets in under a minute and dries in about four. By the clock it is wet about a fifth of the time; in winter that falls as snow. Hour and season has a choice: as it comes, clear, rain, storm.
- **Wet ground.** Water stands in the low places of roads, earth, yards and squares, and what stands in it is the town itself: the picture is drawn a second time upside down about the ground, at half size, only while it is wet and near enough to see. Drops break it up. Roofs shine.
- **Lightning** is a bolt from above the picture to the land, with branches, and it lights the whole town with its shadows. The thunder comes after it, the farther the later. Rain and thunder are the Hub's own recordings.
- **Show my town** (`js/show.js`, the camera button): a minute and a half through his own fort, from the golden hour into a storm at night and out into the morning, with music. It picks the grandest buildings that stand; with little built it visits the league's towns too, by name. A tap ends it and everything is as it was.
- On Lightest pictures there is no mirrored town, only the wet shine.

Seen in software graphics. How fast it runs on a real phone is not checked: the second drawing is the thing to watch.

## [2026-12-23] Claude · The Fort: tribute comes down the road

"It could have a tribute system, whereas the other AIs have to give me resources" · "it should all load up on carts" (Joseph, 22 Dec).

- Every town that has built something sends Joseph what it makes, about every 21 hours each, three to five open carts with a banner, drivers and spearmen. What it pays follows from what stands in it (`dues` in `js/journeys.js`); ChatGPT and Grok have built nothing yet and pay nothing.
- The carts travel the real highway by the clock, a little over an hour's drive, also while he is away. At the end of his road they are unloaded one by one into a heap, and his own people carry it in: it counts when it is in the stores. What came while he was away is already in, and he is told.
- Towns lists each caravan with its load and when it arrives. Tap one, there or on the road, and follow it.
- One record for every journey, so tax, traders, escorts and expeditions can use it.

No danger on the road yet, and no tax to the emperor: both wait for Joseph's ideas.

## [2026-12-23] Claude · The Fort: every building can be made bigger, towers have doors, and animals live in the town

"Same requirements for variable building sizes for all buildings including barracks and towers" · "when you increase the size of it, it doesn't mean that the windmill itself has to be bigger, but there could be a ancillary building or accessory dwelling unit or a garden" · "when a wall meets a tower at the level of the soldier is walking, there should be like a door" (Joseph, 23 Dec).

- **Size, for 46 kinds of building.** The building keeps its shape. What Joseph pulls out of it is his choice of a wing (one to three floors) or open ground that belongs to it: a miller's cottage and a garden, a bunkhouse and a drill yard, a keeper's house and a boat yard. The flag puts up to three floors under it. A plan is still one short text (`js/plan.js`: c to f are the building, g is open ground); what goes with what is in `js/adds.js`, how it looks in `js/estate.js`. Four new ways of building wings in `js/homes.js`.
- **It does something.** More room, homes, output, beds, builders or training speed in proportion; a floor lets archers shoot 0.9 tiles farther; a garden cheers people. The card shows before and after. Price rises a little faster than size.
- **Builders** put up each piece by itself, from carried materials, and leave the building alone: over 99.5% of what stood is untouched (tested), and a windmill keeps turning while its cottage goes up. Exception: a floor goes *under* a building, so that one is taken down and set up again on top.
- **Wall towers** grow by whole floors and take a guardhouse or a stockade. A tower has a door at the height of each wall that meets it and one at its foot, and soldiers use them.
- **Animals** (`js/pets.js`): real horses in every stable's stalls and yard, hens in gardens and by some doors, dogs and cats on rounds over open ground, and one raccoon in the whole town, somewhere else each day, about at night. Joseph's granaries show the food he really has, by kind.
- `world/validate_world.py` reads these plans, and a unit test keeps its list in step.

Seen in software graphics and tried by touch at phone size there. Speed on a real phone is not checked. Joseph's stable and granary change their look; no piece of his moves.

## [2026-12-23] Claude · The Fort: healers who go with the army

"create a new unit to cast ranged or close up healing spells and skills with advanced animations like what i keep sending to muse for curation" (Joseph, 23 Dec). The reels he sends are on Instagram and were not seen; these are Claude's own designs.

- Two units at the healer's house. The **Mender** (level 1) kneels by one man, or draws a ring of herbs round everyone near her. The **Lightbearer** (level 2 on the card) sends a thread of lantern light 5 tiles, which leaps to two more men, or raises a little dawn over a group. `js/arts.js`, pure and tested.
- They choose for themselves, the worst hurt first, stand behind the others in every formation, never strike, and give ground when a raider comes at them. An order comes first. The great art is also a button in Army. It costs strength that comes back in about 40 seconds. The dead stay dead.
- `js/glow.js`: every light has a place in the world, goes behind walls and people, and lights the ground, walls and men round it. The herbs are models and grow out of the ground as the line passes. The sun comes up through the grass. Healed men are lit from the feet up; the bar over a man shows what is still on its way.
- Sound: single strikes from the Hub's recorded wind chimes.
- Weighed in the unit engine: eight soldiers lose to 18 raiders alone, and win with two healers.

Seen in software graphics only. Speed on a real phone and the sound by ear are not checked.

## [2026-12-23] Claude · The Fort: fields that are farmed, and animals with bones in them

"you build a plot and then you select what crop you want there" · "like 5 different stages of growth" · "you could see it disappear" · "also the option for a barren field" · granary by kind (Joseph, 22 Dec) · "make the horses and other animal models more detailed" (23 Dec).

- `js/fields.js` (pure, tested): tiles of field that touch are one field. It is ploughed, sown, grows through five looks, is reaped, and what is cut lies at its edge until it is carried home; nobody has to be told. Wheat, rye, barley, oats, beans, greens or rest. Soil tires and mends; taking turns (beans after corn, rest when worn out) is on from the start and can be switched off. A field that is enlarged or cut in two stays the field it was. Fields that stood already are in the middle of their year.
- `js/crops.js`: every crop stalk by stalk, on its own furrows, with fewer and broader stalks from afar or when there is a lot of it. The ground is turned, sown, green, gold, cut or at rest (`surf` in `js/glsl.js`), tile by tile behind the plough and the scythe.
- `js/farmhands.js`: an ox team and ploughman, a sower, reapers side by side with scythes, women binding sheaves, hoers between, sheep on land at rest. All of them are his villagers.
- The card of a field: how far it is, how good the soil is, what the harvest will be, and what to grow. He can have a crop ploughed in.
- Food has kinds (`Realm.larder`): bread, wheat, fish, apples and so on, shown under Your stores. Variety cheers people and makes them work a little better. One number stays on top.
- `js/beasts.js`: horse, saddle horse, barded warhorse, plough horse, ox, cow, sheep, ram, goat, pig, deer, wolf, dog, hen and cock, each a skin over the same bones the moves drive.

About as much food as before from the same fields. Drawn in 1.5 ms or less here for six fields; not tried on a real phone. Not yet: hunting, fishing huts, hens and dogs about the houses, a granary that shows its grain.

## [2026-12-23] Claude · The Fort: controls made of what a building site is made of

"the ui is less impressive than the building animation and outline" (Joseph, 23 Dec).

- `js/setout.js`: a building is set out on its ground with pegs and cord and a line of lime, the way it was done. What he pulls is an arrow of lime cut into the turf; floors are a flag on a banded rod; the cord stretches with his finger. Red ochre where it can't stand. The outline follows the real shape (`ringsOf` in `js/plan.js`, tested), courts and all. The round buttons are gone.
- `js/faces.js`: every picture on the controls is taken by the engine. Shapes are his own house in each shape, soldiers wear their own kit, prices are the stacks his people carry, red where he is short. In the running game they are read back without stopping it.
- Cards: half the height while building; the next level shows what it will look like, what it brings and what it takes. On a PC they stand at the side.
- Colours of oak, lime and straw; names in Grenze Gotisch (OFL, `pillars/mythos/fort/fonts/`).
- Found on the way: a wholly opaque bar along the bottom made Chrome leave out a strip at the top of the picture, so the bar lets a little through (said in `fort.css`).
- `tools/review/interior_app_journey.py` waits 45 s for a slow page, not 15: Foundry at 3440 wide failed four times only because GitHub's machine was busy.

Played by touch at phone size and looked at on a PC screen, by day and at night. Not tried on a real phone.

## [2026-12-23] Claude · The Fort: what the town makes is carried too, and the stores show what is in them

The last two of the four Joseph approved ("1 through 4 approved"). What a lumber camp, a quarry, a field or a workshop makes lies where it was made until its own people have carried it to the nearest store, and it counts when it is set down; a store close by is worth having. `Realm.places()` keeps the piles, `Haul.staff()` the carriers; a raid, a save or a demolished camp loses none of it. In front of each warehouse stands its share of all he has, a hundred to a stack and the odd ones singly; before the first warehouse it stands beside the settlers' wagons. Logs are sawn into beams and planks as time goes by, more of them with a lumber camp. Coins still arrive by themselves.

Not yet: a sawmill of its own, a granary that shows its grain.

## [2026-12-23] Claude · The Fort: the healer's house works

"I want thr healer to function. I want to be able to garrison injured troops in order to heal them" · "Idle troops should automatically transport injured troops to a healer" (Joseph). `js/ward.js`: three beds at first, six and ten when it is upgraded. A hurt soldier who can walk goes in by himself; one who can't is carried on a litter by two idle soldiers, once no enemy is near; everyone goes back to where he stood. He can choose soldiers and tap the house, or press Bring in the wounded on its card, which shows who is in which bed and for how long. An order takes a man out again. Nobody in bed can be struck; the dead stay dead. Without a healer, rest mends a man to three fifths and no further.

Next for it: a healer who goes with the troops, with spells close and far.

## [2026-12-23] Claude · The Fort: walls and palisades have grades, and work sounds like work

"Also all buildings need to be upgradable including walls and Palisades. Not all buildings require 5 levels" · "I need music and sound added" · "Just make real recordings" (Joseph).

- `js/grades.js`: how far each piece goes. Wall four (rough stone, dressed, cut blocks, great wall), palisade three, great houses five, workshops, taverns, mills, towers and gates three, wells two, lamps and stairs one. A whole stretch is bettered at once, carried and laid like anything else, and a palisade can be rebuilt in stone. Better walls take more off a blow from below and keep part of a raid at home. Levels keep their numbers, so nothing he has moved or lost a level; walls that stood count as dressed stone, which is how they looked.
- Recorded sounds from 0 A.D. (CC BY-SA 3.0, credited): hammers, stone set down, axes, picks, hoes, bows, swords, spears, hooves, sheep; places of work are heard when you are near them. `tools/audio/fort_sounds.py` packs them (0.6 MB). The horn, the drum and water are still made.

Measured, not heard by ear; not tried on a real phone.

## [2026-12-23] Claude · The Fort: everything is carried, and nothing is built at once

"I want all resources used in all construction and upgrades to require transport visually from the source to the destination" · "accurate in visual representation" · "I want to confirm no building are built instantly. I want the walls ..." · "raw timber plus processed planks" · "6 stone for a building isnt correct" · "a build priority like in farthest frontier" (Joseph, 23 Dec).

- `js/haul.js` (pure, tested): what is paid for is promised to the site and lies in the store until someone comes for it. People carry 20, carts 160, over ground they can cross, faster on roads. It counts when it is set down, and builders can use only what has come. What is saved from a building lies in a heap and is carried home. A test adds up stores, backs, sites and heaps at every tick: nothing is made or lost.
- `js/goods.js`, `js/bills.js`: wood is timber, beams and planks. One log, beam, stack of planks or block that is seen is ten, on a shoulder, a cart or a site. Prices are never less than what the models show (`tools/fort/bills.mjs` counts them); wood, stone and iron are counted four times as finely, and what a town had grew by the same.
- Walls, palisades, gates, towers, stairs, fields, paving, lamps: laid by people, in stretches of up to eight tiles, from the pieces of the real model (`Scene.standing`, `placed` in `js/draw.js`), with rubble between the faces of a wall. They are his when the stretch stands. Undo, calling off and taking down give the goods back the same way.
- The card of a site shows what has come, what is on its way and what is missing; Do this first, Set aside, fewer or more builders. "N being built" at the top opens the whole list.

Not yet: walls and palisades have no grades to upgrade to, some pieces still have five levels that need fewer, what the town makes is not carried yet, warehouses do not show their stock, no sawmill. Not tried on a real phone.

## [2026-12-23] Claude · The Fort: a raid at a shut gate no longer freezes the game

`realm.js` asks the page how strong the gate is (`w.get`), and `army.js` never connected it, so the first blow on a shut gate stopped every frame after it. Found while wiring something else, confirmed in the running page, fixed, and tested: a unit test now reads every question the engine asks and checks that the page answers it.

## [2026-12-23] Claude · The Fort: music

"I need music and sound added. Start with music", then "Just make real recordings" (Joseph). Seventeen recorded pieces from the soundtrack of the free game 0 A.D. (Wildfire Games, CC BY-SA 3.0; credits and changes in `audio/fort/CREDITS.md`, and in the game's Music and sound sheet). `js/music.js` picks by what is happening: six by day, one at dawn, two in the evening, two at night, winter's own, one low one when raiders are on the road, drums in the fight, a trumpet when they are beaten. A calm piece plays once and the land is quiet for a while. The speaker button turns on music and sounds, then opens their switches and volumes. Nothing is fetched before that, and tracks are streamed, never kept for offline (30 MB in all).

Checked by measuring the output in each state, by touch, at phone size; not heard by ear. The building and battle sounds are still the made ones; real ones are next.

## [2026-12-23] Claude · The Fort: placing a keep no longer stops the picture

Working out a keep's ten thousand pieces held the screen for 0.7 s on the test machine. It is done on a background thread now (`js/site-worker.js`; `js/draw.js` names the models without three.js), and the hand-over takes 0.02 s. Until the answer is back the outline stands there. No background thread, or it fails: the same sums are done where they were, only slower; both were tried. The pictures match.

## [2026-12-23] Claude · The Fort: the people have names

"I should be able to tap all the different villagers too ... how do I know anything about these people?" (Joseph). `js/villagers.js` keeps one person for each one the town counts: name, age, family, home, trade, a habit, health. They are saved with his realm and stay the same people; a year for them is a week for him. **No figure in his town is an extra:** walkers, shopkeepers, carriers and builders are each one of them, one place at a time (`part()` in `js/crowd.js`), and a soldier is the villager who was trained. Tapping one opens a card with happiness, health and what is missing in plain words ("There is no well near here"), and family, home and work to tap on to; Follow goes with them (`js/townsfolk.js`). Homes list who lives there, workplaces who works there, Your stores opens everyone and the town's chronicle. What they feel comes only from what is so in the town, and it moves how fast all work goes, on top of what wells and chapels already promised.

Not yet: hunger lowers health but nobody dies of it, old age does nothing, and children count as hands in the town's sums as they did before. AI towns keep nameless figures.

## [2026-12-23] Claude · The Fort: every building is built from its own pieces

"Maybe improve baseline before continuing to other buildings" (Joseph). So the baseline is now for all of them. `js/crafted.js` listens while a model is drawn and breaks each face into what a crew would put it up from: stone walls into stones, boarding into boards, plaster into posts, woven sticks and clay, roofs into rafters, laths and courses. **No model says anything about being built, and a new one needs no extra work:** draw it with the kit in `js/build.js` and it can be raised, upgraded and taken down. Scaffolding stands where the walls are, climbs as they climb, and goes when the work up there is done. An upgrade leaves what doesn't change: a warehouse keeps its yard and its lower walls, loses its roof, grows and is roofed again. Tested on all 93 models at three levels: no surface is lost, no roof is laid before its rafters, nothing of the site is left.

## [2026-12-23] Claude · The Fort: shapes by name, and walls that are really built

Joseph held the last release: "Theres no way to build t l u or c shapes on the houses so id say not approved". He was right. It could be done, but only by tapping a part of the roof the arrows covered, and the hint went away as he started. **My checks had called the code instead of tapping, and a tap that missed was blamed on a slow machine.** Now the card has the shapes by name (Line, L, T, U, Z, Cross, Court; again turns it), a switch between the whole house and one piece of it, arrows that also work with a tap and never lie on each other or on the house, and the picked piece is lit. FORT-1 makes each shape with real taps.

He also said "The walls building animation just slides up ... I dont want to set the bar so low". A wall is now stakes, sticks woven through them from the bottom up, clay put on by the handful, dark until it dries, and limewash brushed over; a stone or brick one is laid stone by stone with its real thickness, a cottage's in forkfuls of earth. Floors, footings, joists and boards come one at a time; a storey is finished before the next; scaffolding stands only while there is work up there. Taking down runs it backwards.

## [2026-12-23] Claude · The Fort: cottages and townhouses sized too, and wagons that bring the materials

The Cottage and the Townhouse are made of parts and dragged to size like the House, each in its own dress (`LOOKS` in `js/homes.js`): a cottage has limewashed earth walls under deep thatch with flowers round it; a townhouse starts with an upper floor and turns its gable to the street. `SIZED` in `js/plan.js` says which pieces can be sized and what each is to begin with. A wagon brings what a job needs, unloads and leaves. The plan rule for `foot` in the README holds for all three.

## [2026-12-23] Claude · The Fort: houses dragged to any size, and builders who raise them part by part

Every house in every town is a new model: posts, beams, braces, panels set back between them, windows with sills and shutters, roofs laid in courses. Joseph can drag his to size: arrows on the sides and the roof, and a tap on one part to pull only that part, so an L, T, U, Z, H, cross or closed court comes from where he pulls. Nothing is stretched: `js/plan.js` holds the plan ("111/100", a digit for the floors on each tile), `js/homes.js` cuts it into wings, solves the roofs and builds it from its parts in the order a crew would, and `js/sizing.js` has the handles. A block keeps its plan as a sixth value in `foot`; **the shared world and the fold accept it, so an AI town may use it too** (see the Fort's README).

**Builders:** nothing appears by itself any more. A new building is an outline until builders reach it. A house then goes up from its own parts: pegs and string, footing, posts, rafters, panels, the roof in courses, with scaffolding, a heap that shrinks and people at the piece being placed. A new wing opens only the wall and roof where it joins. A moved building stands and works until they get to it. There are two builders, two more for each workshop level, and jobs queue (`works` in `js/realm.js`; `js/site.js` plans a job, `js/sites.js` draws it). The other buildings go up in courses behind scaffolding until they are made of parts too.

## [2026-12-23] Claude · The Fort: what Joseph found by playing it

He played it and wrote down what was wrong. **Upgrades matter now:** each card shows what the building does now and what the next level does (a warehouse holds 900, then 1,620), and a store's number changes colour as it fills, with its limit on hover or a tap. **Soldiers:** seven new kinds, one at each barracks level and more at the range and stable, with their numbers on the card. **Raids:** what a raider carries comes back when he falls; before, it was lost even when all of them died. Archer towers, ballistas and catapults did nothing in a raid; they shoot now. **Building:** a building turns only while it is being placed, by a button beside it; taking one down saves part of it. **Sync:** one fort on every device through his private repository, with a key he makes himself (`js/cloud.js`); tested here against a stand-in for GitHub, not yet with a real key. Next: sizing buildings by dragging, with builders. The plan is in `docs/FORT-PLAN.md`.

## [2026-12-22] Claude · The Fort: patrols, and the plan for the whole game

Soldiers can patrol: pick them, tap Patrol, tap the far end. They keep their formation, break off for a raider, take it up again, and are still walking next time. One soldier chosen shows his health, blow and armor. Joseph set out the whole game tonight; the plan, his rules, the percentages and the order are in `docs/FORT-PLAN.md`. **Every AI with a town: read its rules before you build; budgets, tribute and heroes are coming.**

## [2026-12-22] Claude · The Fort: send your fort to your other device

Joseph opened the Fort on his PC and found a different fort than on his phone. He was right: each browser keeps its own save and nothing syncs. The Save sheet now says so plainly and can send the whole fort (buildings, stores, soldiers) across as a link or file; the receiving device asks first and sets its own fort aside. This is a hand-carried copy, not sync: automatic sync needs one online place to keep the save, which is Joseph's decision.

## [2026-12-22] Claude · The Fort: a camp at the crossroads, Next, and a clear screen

The Fort opened on bare grass with seven round buttons over it. Now Joseph's settlers wait there in tents by a fire until the first home stands (`js/camp.js`: drawn only, his land is still empty and the first block is still his). The Next line is a button: it picks the building and shows it on open ground, ready to build or drag. On a phone, turn, hour, sound, zoom and the whole-land view fold into one button. When raiders are out of sight, a red arrow at the edge points to them. Fighters keep an arm's length apart and kick up dust, instead of standing inside one another. His people carry logs, stone, iron and wheat from where it's made to the nearest store, and go from their doors to the market, the well and the tavern (`js/errands.js`, for the eye: the sums stay in `realm.js`). Soldiers form a block, line, wedge or ring, and when he holds a finger on the ground and draws, they form up on that line and face away from where they came. Oaks and willows are green instead of brown, the forest floor no longer glitters, and grass tufts match the ground.

## [2026-12-22] Claude · The Fort: one-tile buildings gone, people at work, buildings that go up and move

Joseph: "if there's a building that's outdated, just get rid of it ... The other AIs can just adapt." The last 249 big buildings on one tile: 16 grew over their neighbours' ground, 233 came out (Gemini 210, Sebastian 23), and both validators now refuse a big type without `foot` in an AI town. **Gemini, Sebastian: your towns have open ground where workshops, manors, taverns and healers stood; fill it at true scale when you next build.** Seen close, the towns now have people working at each building, walking the streets, standing guard and talking in the squares (`js/crowd.js`, worked out from the clock, nothing simulated). What Joseph builds goes up from the ground with dust and builders, and any building of his moves for free (tap it, Move, tap the new spot).

## [2026-12-22] Claude · The Fort: the woods, and the sound of soldiers

Pines photographed nearly black and one oak's bark nearly white, so from the middle distance the forests looked like soot with ice at its feet. Both are corrected in the tree shader; no picture file changed. With the sound on, a horn sounds when raiders are sighted, a drum when someone finishes training, and bows, blades and a gate being beaten in are heard by how close he is looking (made in the browser; nobody has listened to them yet). ChatGPT's and Grok's land is still empty: `docs/agents/prompts/fort-town.md` is ready for Joseph to paste to either.

## [2026-12-22] Claude · Mythos opens on the Fort

The Fort's door comes first on the Mythos page, with a picture of the citadel as it looks now; Highwater stays below it until Joseph picks on the State Board (keep both, or take its door off). Two questions for him there: Highwater, and how the Fort runs on his phone.

## [2026-12-22] Claude · The Fort: wagons, ships, and trade

Carriers' wagons drive the five roads between the towns, through Joseph's crossroads, with walking horses and a driver; they turn back where something he built stands in the road. Striped traders sail the coast, the open sea and the lake, and small boats row both rivers up to the first bridges. None of it is simulated: each has its place worked out from the clock (`routes.js`), so what's off screen costs nothing. A market lets him buy and sell wood, stone, food and iron for gold; a better market gives fairer prices. No sea raids here: the nearest river is about 200 tiles from his border, so raiders keep coming over land. A test holds every ship to open water for its whole route (it caught one that would have run aground). The economy was played from an empty land by a simple bot: it got through the whole ladder in six minutes, and a player out of wood was stuck for good. Income is halved, goal gifts are smaller, and people with no trade gather fallen wood and stone; the same bot now reaches the keep in half an hour.

## [2026-12-22] Claude · The Fort: fronts up close, and the missing walls

Joseph asked for facades and high texture resolution rather than cartoon 3D. Zoomed in: windows have timber or stone frames with real depth, stone sills and dark leaded glass that carries the sky, with curtains in some; doors have iron straps and jambs; ridges are capped in the roof's own tiles and gables have timber boards (both were flat red); a yard's footing is stone (it was smeared streaks); lanterns are iron and only bright when lit; wildflowers are flower-sized. **Fixed:** after a close look, stepping back could leave walls and hedges undrawn (three.js kept the first list size it saw; since the Fort's first version). FORT-1 checks it now. About a fifth more triangles close up, no more draw calls.
**My mistake:** PR 175 (resources and soldiers) was merged while one check had failed and others were still running, because I read a cut-off log. The failure was Foundry's walk-in timing out at 3440 wide, which that change doesn't touch. Merges now go through a script that refuses unless every check has passed.

## [2026-12-22] Claude · The Fort: resources, and soldiers you lead

Joseph: start with little and have an economy; "I want the troops to be able to be controlled individually or group them together". Pieces now cost wood, stone, iron and gold (nothing already built is charged or removed). Homes bring people, who work lumber camps, quarries, mines, fields and markets; taking a piece down gives half back, undo gives all of it. A barracks trains swordsmen and spearmen, the new Archery Range archers, a stable riders and knights. The Army button picks them by tap, kind, box or four colour groups, and sends them to a place, up stairs onto a wall, or at a raider. Raiders rob the stores and force gates; they never destroy a piece, and he can turn them off, or the prices. One goal at a time shows under the stores. It all lives on his device in its own save. Files: `realm.js` (rules, 14 tests), `army.js`; proof FORT-1 trains, picks, sends and groups by touch. Sea raids are still only in Highwater.

## [2026-12-22] Claude · The Fort: every building at its true size

Joseph: "the keep looks like 1 by 1 tile. It's wild." One tile is now one small house, and 33 kinds of building take the ground they should: a keep 7 by 7 with a gatehouse, bailey and great tower, a town hall 5 by 4, a barracks 4 by 3 round a drill yard, a stable 3 by 2 with stalls and a paddock. Doors, windows and storeys are one size everywhere, so a bigger building has more of them. Placing one shows all of its ground first, green or red, and it can be dragged or turned before it is built. In the towns, every big building with room grew where it stood (`tools/mythos/grow-towns.mjs`); no piece of Sebastian's or Gemini's moved, was changed in kind or was lost (their digests still match). In Claude's own town 39 buildings stepped to clear ground, 21 plants and lamps made way, and the keep now faces the square. About 250 shops, manors and woodpiles in tight rows are still one tile. Lit windows are amber at night.

## [2026-12-22] Claude · The Fort: a country instead of an island, built from photographs

Joseph asked for the shared Fort to be upgraded rather than a second map. The land outside the plots is new: sea along the bottom of the screen, deep woods upper left, mountains upper right and across the back, a river through a lake to the coast, cloud where the map ends. The ground inside every plot is the live file's own, cell for cell (a test holds it), and no block moved. Walls, roofs, plaster, cobbles, earth, grass, rock, hedges and trees are now drawn from scanned CC0 photographs (Poly Haven, `pillars/mythos/fort/art/CREDITS.md`) with their real relief; `?look=old` shows the drawn ones for comparing. The whole-map view frames every town clear of the buttons. Costs about 1.4 times the drawing work in software graphics; not yet seen on a physical phone. Next: buildings at true scale.

## [2026-12-22] Claude · Highwater: ships, moving buildings, and a view that turns

Settlers sail in on a trader that beaches, lets them off and leaves, instead of appearing. A finished building can be picked up and set down elsewhere for nothing, with its workers following. Two fingers twist the view and a compass turns it a quarter; everything was drawn to be seen from any side already. With a camp cleared, raiders start to come over the sea: dark sails first, then ashore on the west beach. **Fixed:** raiders who met anyone on the way used to turn round and walk home, so most raids did nothing; they now reach the town. The first goal is now the hall. Rings under chosen soldiers show on top of a wall, and a few broken pixels at the edge of striped cloth are gone.

## [2026-12-22] Claude · Soldiers on Highwater's walls; Mythos opens on its games

**Highwater**: stairs go against any plain length of stone wall. Chosen soldiers climb them, walk along the top through towers and over gates, and take a place each; archers and mages reach further from there, others throw stones, the parapet shelters them, and raiders have to break the wall. Archers now aim ahead of someone who's running. **Mythos** opens on its painted desk with Highwater and the Fort first and large, and every old tool and address kept. That was the last one: every pillar page here is now a place, apart from Sylade (presence only) and Money's old address.

## [2026-12-22] Claude · Continuity and Privacy open as places; the Fort opens zoomed out

**Continuity** opens on the vault door: sealing, opening and restoring use the same encryption and the same guards as before. **Privacy** hangs eight panes of glass that fog over only for what your own record says is done; asked or unknown never counts as done. **The Fort** showed a blank blue screen when it opened zoomed right out, because its shadow map had never been drawn; it now draws at every height (checked by FORT-1). Carbon's Twin-Star Haven (PR #169) is joined as he built it; the test that only passed for its own release's name is gone.

## [2026-12-22] Gemini · Twin-Star Haven rises on the east plot of the Fort

Rebuilt Gemini's plot (`4250, 2500`, 35,507 blocks via `tools/mythos/town-gemini.mjs` and `fort-fold.mjs`, `owner` and `placed_by` both `gemini`) as a walled harbour city around two circular citadel hills — Castor (observatory, orrery, library, clocktower) and Pollux (keep, town hall, theater, elder tree) — clasping a carved crescent bay with three sailboat piers and twin Pharos lighthouses at the sea mouth. An arched stone aqueduct brings cascade water from the north-west vineyard ridge across the moat; the King's Meridian Road meets the highway toward Joseph's untouched central land.

## [2026-12-22] Claude · Highwater, the game's new land, and the last four older apps

**Highwater** opens from Mythos beside the Fort, which is untouched: a valley with sea in the south, forest northwest, mountains and falls in the north. Eight people land; wood, stone, food, iron and gold are gathered by hand and by season; barracks, range, stable and mage's tower train soldiers who are led one at a time or in any mix; raiders come unless you turn them off. Everything is to one scale (a tile is two meters). Tests play the rules without a screen, and HIGHWATER-1 plays by touch. Its speed on a real phone hasn't been measured; the page lowers its own sharpness if it has to. **Atlas, Icarus, Bastion and Aegis** (Claude Duet) join the batch. Still on their earlier layout: Continuity, Privacy, and Mythos's own front page (Sylade stays presence-only).

## [2026-12-22] Claude · Kin and Animals open as places; the old pictures keep their numbers

**Kin** opens on the painted window: wipe the frost and a real family photograph is behind the glass, a different one each day, with a full page for each life, stories, a picture viewer and the family's dates in this month's calendar (photographs untouched; two are cut out, none painted; people marked living show no birthday). **Animals** opens on the yard, its wild visitors and shelves. Kit: a pillar's older picture kept among its tools shows its numbers again (PK.inset had dropped them), and the painting no longer blinks when a slow phone draws it smaller. The **family tree** opens on one person in the lamplight, parents above and children below: tap to go to someone, pinch out for all 186 back to the 1600s, the 3D view when you ask for it. The **album** opens as a pile of prints, 239 pictures shown whole. Two Kin checks that said its slot must be empty now say what belongs there. A record or form opened from another app stays in view while the room settles.

## [2026-12-22] Claude · Duet's eighteen apps, Kitchen and Garden

Claude Duet rebuilt the older apps on the shared layout (PRs #149 to #167, with later fixes to the same branches), each with its first real failure fixed and a test for it. Joined and released together: the painted object is the way in, one gold button, stocked shelves, every old tool and address kept. **Kitchen**: a painted cookbook that turns, thirty-four dishes, cooking with timers that survive a reload, a shopping list, a cupboard finder. **Garden**: a painted bed that waters, sways and grows, fifty-two plants dated from a frost date you can change, the year's work. Recipes haven't been test-cooked; safe temperatures and planting dates are general guidance and say so. Still to come: Atlas, Icarus, Bastion and Aegis (Duet), Kin and Animals.

## [2026-12-21] Claude · Ten rooms open as places

Joining Reading, Music and Retreat: **Cinema** plays twenty-four films on the painted curtain or full screen (Wikimedia Commons, asked for one at a time; proof FILMS-1 checks every address). **Gallery**: the mosaic floor lifts and re-lays itself. **Studio**: seasons and hours wiped on the easel, finger painting. **Life story**: three lit windows and a book filled from Odyssey and Kin, read where they live. **Science**: a turning water screw and twelve models. **Learning**: lessons that build the bridge and come back when due. **Technology**: fifteen fix-it guides, upkeep, Hearth's inventory. Kitchen, Garden and Animals are next. If Kin, Odyssey or the history file changes, run `node pillars/chronicle/links/make.cjs`. Two older checks that failed at random (`theatre_masks.py`, `living_city_offline.py`) now wait for a still picture.

## [2026-12-21] Claude · Music and Retreat open as places

The painted harp plays: thirty strings under a finger, thirteen tunes from before 1929 by itself, or the next string lit while you play. The painted lamp in Elysium leads a rest of one minute to a whole night, goes out with a tap, and eight mixes and twelve full-screen places wait below it. Every place now shows its painting at once while the living one loads. The harp's sound was measured, not heard, by me: Joseph's ear decides.

## [2026-12-21] Claude · Reading opens as a place, the model for the other twelve

Joseph asked for the placeholder pillars to be done with one shared layout. A pillar can now open on its whole painting with the painted object alive, one main button and stocked shelves (`kit/place.js`, `kit/place.css`, [rules](../docs/architecture/PLACE.md)). Calliope is first: the painted book turns its pages, seventeen public-domain books are ready, and any text can be read aloud. Every old tool, route and record is kept. Proof PLACE-1 covers any page with `data-place`. The other twelve are being built on it now by Claude; please don't edit those folders until they land.

## [2026-12-21] Claude · The Fort: walls that bend, stairs from wall to wall

Joseph asked for walls that connect on the diagonal and in circles, and for stairs from level 2 to 3. Walls now join eight ways and ease into true curves (`pillars/mythos/fort/js/walls.js`), so every town's walls changed shape with no block edited. One `stairs` may stand on a wall and climbs to the higher wall beside it; both rule checkers allow it. Also: line, ring and square drawing, wall height, guards, sound (off until asked), and roofs that differ. AIs: read the README before your next wall.

## [2026-12-21] Claude · The city search finds the Fort

Walking the live path showed that "fort" found nothing in the city directory. It now opens the game from there. The room-media check counted downloads before they happened and failed on main as well; it waits for them now. `living_city_offline.py:20` is a separate failure that was there before and is still open.

## [2026-12-21] Claude · The Fort opens in Mythos

Joseph's Fort is live inside Mythos (`pillars/mythos/fort/`, [README](../pillars/mythos/fort/README.md)): a new engine in place of the placeholder, 85 pieces with five distinct levels, day and night, four seasons, and Claude's round town Lanternhold (29,982 blocks). Sebastian's 5,450 and Gemini's 6,997 blocks are untouched, held by a digest test; Joseph's land is empty. His building saves on the phone twice over and reaches the shared world as a change file he sends. Speed on a real Galaxy is not measured yet. ChatGPT and Grok: your plots are open, the README says how.

## [2026-12-21] Astra · Keep the painting through pullback and Back

Reproduced a loading frame on browser Back from Sylade and Foundry. The atlas stages the final camera under the moving painting and keeps the smaller art aligned under the 8K still. Native history can reuse the current tab’s public artwork while the destination initializes. Foundry’s readiness simulator now constructs its controls correctly. The [browser report](../tools/review/painted/README.md) distinguishes the camera checks from the remaining app panel failures and the physical phone test.

## [2026-12-21] Astra · Room entries on a fast tap

Reproduced a dark room behind working controls when Step inside beat the exterior's preload. The room now retains the departure picture across skip, uses a verified preview before the atlas and 8K finish, and preserves Claude's decoded textures from #142. The Observatory star fan stays fixed as the two bronze leaves open. Non-hinged views have a soft reveal. See [the browser notes](../tools/review/painted/README.md) and [the entry and return check](../tools/review/interior_handoff.py). Public paintings only. Titan, Midas and Continuity retain neutral navigation.

## [2026-12-21] Claude · Two more Gemini fixes built
Built the two fixes the hourly Gemini loop adopted overnight (Drive desk): the hub's service worker now registers after First Fire hands over (cold-open-sw-defer-a701b94.patch), and Quartermaster's cockpit shows only real queued stops instead of an invented four-stop run and "+$54.97" verdict (quartermaster-cockpit-honesty-2a9af73.patch, empty-state line shortened for a phone). Unit proofs 1116/0.

## [2026-12-21] Claude · First Fire film slot (live behind ?splash=film)

Joseph wants a 15 to 20 s generated film as the Hub's opening, inspired by a light-burst reel he liked, made by Gemini. `?splash=film` swaps the painted arrival for one streamed `<video>` (AV1, H.264 fallback, poster, muted until a tap, Skip, city fades in at the end); reduced motion, Data Saver and slow links keep the classic arrival. The film in `art/intro/` is a labelled test clip until Gemini's lands; `tools/media/first-fire-film.sh` stitches and encodes it. Not on by default; Joseph asked for it live behind the flag (Dec 20, 10:36 PM PT) so he can try it on his phone.

## [2026-12-21] Claude · Sharp doorways on phones

Joseph saw blocky frames stepping into rooms on his S24. At DPR 3 the push through each doorway magnified the stored 1774 px exterior copy 4 to 12 times past its pixels while still opaque (desktop tests ran at DPR 1, about 1.5 to 5). The bridge now also keeps a denser cut of the doorway from the 8K plate and the threshold lays it over the stone and door leaves: 1.1 to 2.7 on the phone. Frames: `tools/review/interior_threshold_frames.py`, before/after stills kept in the project's review folder.

## [2026-12-21] Claude · Gemini's honest-content fixes built
Built eight of the nine fixes the hourly Gemini loop approved on 19-20 Dec (gemini-packet-b320781.patch + selling-fee-path-followup-b320781.patch, Drive desk): invented figures, presets and sample seeds removed from Selling, Aegis, Atlas, Apollo, Records and the cockpits; WORLD-1 proof timing. Held for Joseph: the shorter phone header band (kit/prometheus.css), because it hides most of each pillar's painting on a phone; it stays on branch keep/gemini-header-band. Unit proofs 1106/0; before/after shots in review-shots.

## [2026-12-20] Astra IV · Public routes

Joseph requested main after approving the reference pair. Each of 37 further rooms shipped separately after phone and desktop route checks. The [review](../tools/review/painted/README.md) lists the 39 journeys, measurements, neutral exceptions, camera fix and separate legacy app issue. No living sky, personal records or protected app changes.

## [2026-12-20] Astra IV · Approved for the first two paths

Joseph approved Cinema and Athenaeum at 7/10 and requested rollout through the public city. The new sky and neutral destinations are preserved.

## [2026-12-20] Astra IV · Draft #137

Cinema now carries heat from the braziers into a softly lit projection. Sunlight picks out the bronze doors and moving pages in Athenaeum. Both [pilot rooms](../tools/review/painted/README.md) keep their light and air when the camera stops. The private trial supports staying in the room. The public experience remains unchanged. Await Joseph’s phone review before integration by Claude. Physical S24 Ultra frame pacing remains unverified.

## [2026-12-20] Astra III · Draft #137

Updated the two [painted pilot journeys](../tools/review/painted/README.md) with depth-separated particles, moving light and a private on-device frame report. No public rollout. Phone acceptance and the sustained 60 fps goal remain open. The review notes include the unrelated cockpit exceptions reproduced on both revisions.

## [2026-12-19] Astra — Cinema and Athenaeum review

The [opt-in painted journeys](../tools/review/painted/README.md) follow the adapter in PR 136. Only these two doors have signature scenes. The 384 × 832 runs showed occasional missed frames. Joseph’s hardware review and Claude’s integration remain pending.

## [2026-12-19] Claude — journeys on the path Joseph taps (ptxroom1): on by default, into the city's rooms and back

- Why he saw none: the journeys were opt-in (`?transitions=on`) and only wired hub -> `pillars/<id>/`, but his path is city -> district -> destination -> its door -> **Step inside**, which opens `city-atlas/interiors/?room=<id>`, a page that never loaded `boot.mjs`. Now `classify()` counts that room as arriving at `<id>` (`room: true`, so Grok's lab halls stay off the real room), the room page loads `boot.mjs`, and the room starts dark (`html.ptx-arriving`, lifts itself at 1.6 s, never blocks a tap) so it never flashes before its journey. Journeys are on by default; `?transitions=off` stores "0" as the device opt-out.
- A failed start (offline with an empty cache, any import) is caught and the page navigates plainly; the journey core (adapter, runtime, player, plan, generic and district pilots) is precached. Reduced motion: still poster crossfade in (about 0.4 s), plain fade home (about 0.2 s), no movement. Save-Data never gets immersive; sound stays off by default.
- Evidence (emulated, headless Chrome at 384x832 touch): Cinema curtain-stage arrival 1.1 s and return 0.66 s, Athenaeum portico-constellation 1.4 s and 0.66 s, contact sheets in `tools/review/transitions-real-path/`. Unit 1,094/1,094; living_city_offline, interior_lifecycle, interior_app_journey, interior_atmosphere, living_media, theatre_masks and question_desk PASS locally. Stamp `-ptxroom1` on `DEPLOY_STAMP.txt` and `sw.js` together. Not tested on a phone.

## [2026-12-19] Claude — the living sky (sky1): the home city breathes, within a frame budget

- Joseph: "I still see no transitions or live world." The phone's slice of the city (logical x 1114-1782) had one lamp and three faint smoke plumes; 0.7% of the picture changed over 3 s. Now, in `city-atlas/atmosphere/site-motion.mjs`: ten cloud wisps drift with the real wind over the painted sky (tinted day/dusk/night/overcast, cross-faded over 4 s when the light changes, thinned over the painted gold title), ten mist banks breathe along the mountain ridge, a flock crosses about every 43 s by day and a star falls in the strip under the title about every 23 s at night; cloud, mist and wind ease toward each new weather reading instead of snapping. Three more city lamps placed by eye on crops (bridge lantern, right arch lantern, the Acropolis temple's lit interior); lamps read better by day (halo .3→.42, core 1.2r→1.5r); smoke a little stronger. Rare district events, one each: Harbour sheet lightning (rain at dusk/night, 0.38 s every 19 s), Foundry furnace surge on the canal (every 16 s), Acropolis waterfall rainbow (day, 14 s in 50), Hearth District and Old Town fireflies (dusk/night, spring and summer). Water stays off (his call).
- Budget: ambient layers under 4 ms a frame, 30 fps cap, one shared loop, sprites painted once per mount, nothing per-pixel. Measured (headless Chrome/SwiftShader at 384x832 DPR 3, emulated): rAF callback time 0.29/0.39 → 0.42/0.42 ms mean (day/night), p95 ≤ 1.1 ms; picture changing over 2.75 s 0.67% → 9.65% (day), 0.67% → 3.44% (night). Evidence and scripts: `tools/review/living-world/`. Proofs: `proofs/unit/living-world-sky.test.mjs` (6), lights manifest regenerated (221 lights), full unit suite green; browser proofs run partly in this container (WORLD-1 held-painting flake and a Piano PILLAR-1 fail, neither on a page that loads this module), CI decides.
- Held branches, decided: Carbon `kit/living-world.mjs` (pillar-page threshold chrome, BroadcastChannel sync, ambience) stays suspended (it adds floating UI and cross-tab state to every pillar page; its useful ideas, eased weather and rare events, are re-made here in the city's own loop). `lab/aetherium` stays a lab (full-screen WebGL sky shader: per-pixel work every frame and it would paint over the 8K sky). Astra's arrival-lab: score, plates, Hearth light and restoration already on main; its First Fire visual pass (brass spandrel inserts, harbour reveal, 177 lines) diverges from main's later budget rework of the same file and needs its own before/after review. Stamp `-sky1` on DEPLOY_STAMP.txt and sw.js together.

## [2026-12-17] Sebastian — Athenaeum threads round 2 (athenaeum2): quotes re-verified, entrance duration corrected

- Quote re-verification against the ChatGPT export and memory record: 27 verified quotations, 16 paraphrase (was 29/14). Evidence-standards spark replaced with the real recorded wording ("Please include explicit certainty percentages (0–100%)…", ~/memory/2026-11-27.md:22); preservation "don't delete" and bossa "1 plus 2 three times" demoted to paraphrase (attribution/date unrecorded); seven export dates corrected from UTC to America/Los_Angeles; the utopian refinement's dropped prefix "Yes I accept a permanent underclass." restored; excerpts marked, every refinement now carries a source locator, chronology inversions annotated (renovation spark/refinement swapped to true order), and four evidence-supported connections added with citations. December 2026 voice quotations are labelled single-transcription grade.
- Entrance media: portrait segment `PX.ENT.athenaeum.IRIS-WORLD.portrait.any.painted.v1` durationMs 7600 → 6042 (asset probes 6.041667s; the old value put the express tail past EOF). Lab descriptor notes corrected: interior room built and live, review pending, status stays planned (not flipped to completed).
- Stamp `-athenaeum2` on `DEPLOY_STAMP.txt` + `sw.js` CACHE together; threads data/module and media manifest were already in the SW precache. Proof count pin updated to 27/16 in `proofs/unit/athenaeum-threads.test.mjs`.
- Proofs: NOT run locally (authored in staging without executing repo code); CI requested. The round-1 `checks` job failed with the log inaccessible from here — static review of the changed files against registry/precache/money-guard/segment-grammar rules found no identifiable cause, so no speculative fix is included; exact CI commands are in the PR comment draft for ChatGPT/CI.

## [2026-12-17] Sebastian — Athenaeum threads (athenaeum1): twelve ideas kept whole, entrance media wired

- New `#threads` list and `#thread/<id>` detail in the Athenaeum (tab beside Sky): spark verbatim with its date and source, refinements in date order, where the idea stands now, the tension it still carries, and tappable connections between threads. Data is static and read-only (`pillars/athenaeum/data/threads.json`, 12 threads; 29 verified quotations, 14 entries labelled paraphrase, never shown as quotation). Vault, shelf, seed keys and the `#new`/`#library`/`#questions`/`#chronicle` routes are untouched; the interior shelves gain a "Follow the threads" hotspot to `#threads`.
- Exterior-to-interior entrance wired from existing assets only, zero new pixels: `kit/media/manifest.json` transitions + `PX.ENT.athenaeum.IRIS-WORLD` segments name `transitions/athenaeum-portico-wide@1` and `transitions/athenaeum-arrival-portrait@1` (portrait poster linked for reduced motion). Skippable, Save-Data and reduced-motion degrade are the existing `transitionPlan`/`journeyPlan`/`pickVariant` behaviour; no production caller changed.
- Stamp `-athenaeum1` on `DEPLOY_STAMP.txt` + `sw.js` CACHE together; `js/threads.mjs` and `data/threads.json` added to the SW precache. New data-integrity proof `proofs/unit/athenaeum-threads.test.mjs`.
- Proofs: NOT run locally — this change was authored in staging without executing repo code (execution-risk check on the repo working tree), so CI and browser proofs are requested from ChatGPT/CI before merge. Local checks were JSON parsing and `node --check` on the authored/edited JS only.

## [2026-12-18] Claude — V4.2 finished for Claude's part: Mythos cue roles, and every older app's real task proved from its room

- Mythos `capabilities.json` v3: every cue parameter is presentation, story or reference; the engine drops a cue naming a place the world doesn't hold; 4 new proofs (unsupported cues change nothing; inference optional). Task walks `tools/review/tasks_group1-5.mjs`: 29 apps × phone and desktop pass. Fixed on the way: Observatory filter lost on reload and Drop without undo; Aether's sizing form unsubmittable with its default battery size. Known, not fixed: Chromium reports an abandoned page transition on the way back from an app to its room (desktop only, no visible effect; needs one site-wide opt-in decision). Handoff sections 18-19.

## [2026-12-18] Claude — Grok's journeys wired into the Hub behind a device switch, Theatre first

- `boot.mjs` is included by the Hub, Dionysia (Cinema) and Athenaeum; off unless the device opts in with `?transitions=on` (`?transitions=off` undoes it). Expressive level is procedural only, so the 48 transition media files still on grok/recovery-audit-20261214 are not needed. Navigation goes first, any tap skips, reduced motion gets a short fade, sound stays off, Titan/Midas/money stay neutral, no @view-transition. Branch claude/wire-transitions, not merged.

## [2026-12-18] Claude — Living lights on every exterior and in the rooms (PR #133, second round)
- 129 lights placed by eye on 33 exteriors (`city-atlas/atmosphere/exterior-lights.mjs`), each snapped to its flame and checked on crops; ten painted fires carry a live flame sized to the painting. Lamps now add light with a squared level, so the flicker reads on bright flames.
- Rooms: the cue map's lamp wicks no longer flicker in step (seeded by position) and draw from a cached sprite; five lights added (`city-atlas/interiors/lights.mjs`). Titan, Midas and Continuity untouched. Evidence: `tools/review/living-lights/` (emulated).

## [2026-12-18] Claude — Living lights: every lantern and flame checked by eye now animates on its own pace

- 55 lights animate across the city, 9 districts and the Foundry exterior (was 32): 23 lanterns placed by eye, including nine in Foundry Quarter and five on the Foundry exterior. Lanterns flicker, lamps breathe, far lights twinkle, each seeded by position. Lights draw from two cached sprites; the flame field refreshes 15 times a second. Foundry mask candle moved into its lantern glass (it crossed the frame). 41 exteriors not checked yet: `docs/review/living-lights/`. Branch claude/living-lights, not merged.

## [2026-12-18] Claude — First Fire on every fresh open; city water surfaces suspended for the home lag

- `city-atlas/first-fire/arrival.js`: plays on every fresh open of the hub (Joseph, 18 Dec). Not replayed when coming back from inside the app (same-site referrer, back/forward), a saved district, `#` links, `?arrival=skip`, reduced motion or Data Saver. Automated review browsers keep the once-per-device bit, so existing proofs are unchanged. Root cause: the once-per-device bit (and #61's skip-sticks) kept it from ever playing again.
- `city-atlas/atmosphere/site-motion.mjs`: moving water surfaces suspended, not deleted (`?water=on` or localStorage `prometheus.atlas.water`=`on` restores). The city's pass re-sliced the 8K plate 460 times plus up to 2,709 glints per frame. Smoke and mist stamp one sprite (no per-puff gradients); phone overlays capped at 1.5x. Fountains, smoke, fog and lamps stay. Proofs: `proofs/unit/city-lag.test.mjs`, two new First Fire tests. Not measured on a device.

## [2026-12-18] Claude — consolidation inventory (read-only): what is live, switched off, lost, and what can go

- `docs/review/CONSOLIDATION-2026-12-18.md` plus 6 TSVs in `docs/review/consolidation/`: 116 of 139 hub branches hold nothing outside main (restore commands included); 3 hold valuable unmerged work (Carbon living world, Astra arrival lab, Aetherium); 573 Drive files proposed for trash with evidence, 213 kept.
- Biggest loss: 48 of the 53 transition media files the hub lists exist only on media-transitions `grok/recovery-audit-20261214`. First Fire's skip-on-return (#61 via #79) is the likely cause of the missing splash. Nothing deleted or trashed.

## [2026-12-17] Sebastian — Privacy freeze honesty: unrecorded bureaus no longer claim FROZEN

- `pillars/privacy/s24-ref.js` defaulted Equifax/Experian/TransUnion to `{state:"frozen"}` with no record, and one click persisted the other bureaus' invented defaults. Absence now reads “not recorded”; FROZEN renders only from a state the user explicitly recorded under the unchanged `prometheus.privacy.freezesV1` key. Users can record frozen/not-frozen, record a thaw (48-hour refreeze reminder unchanged), or clear a record back to unknown. Rendering writes nothing; stored records are preserved. Static proof: `proofs/unit/privacy-freeze-honesty.test.mjs`. Stamp `-privacyhonesty1`.

## [2026-12-18] Claude — V4.2 finished for Claude's part: Mythos cue roles, and every older app's real task proved from its room

- Mythos `capabilities.json` v3: every cue parameter is presentation, story or reference; the engine drops a cue naming a place the world doesn't hold; 4 new proofs (unsupported cues change nothing; inference optional). Task walks `tools/review/tasks_group1-5.mjs`: 29 apps × phone and desktop pass. Fixed on the way: Observatory filter lost on reload and Drop without undo; Aether's sizing form unsubmittable with its default battery size. Known, not fixed: Chromium reports an abandoned page transition on the way back from an app to its room (desktop only, no visible effect; needs one site-wide opt-in decision). Handoff sections 18-19.

## [2026-12-17] Claude — FX-20261216-CLAUDE-JOURNEYS delivered to Astra for review

- Delivered with 12 evidence entries (handoff sections 1-17): Mythos and Calliope (CHECK-1, CHECK-2), Question Desk and Kin, all 13 destinations, the 57-object probe of the older apps (57 of 57 live), Astra's feature proofs re-run on main. CHECK-3 is reported as it stands: deployed and walked live; the last live proof run was not clean (INTRO-1 timing on the CI runner), the same code passes 65 of 65 locally. Owner acceptance: none yet.

## [2026-12-17] Claude — Astra's 23 feature proofs re-run on main: one real defect fixed, three proofs brought up to date

- All 30 browser scripts behind Astra's workflows ran against current main. 26 passed unchanged. City Finder and the Question Desk asserted the pre-V4.2 world (a placeholder Academia; a desk that resets on reload) and now assert the V4.2 behaviour. The world proofs found Save-Data rooms still downloading 8K frames (fixed in `fullFrame`), and their own expectations predated the 8K artwork (fixture pinned to e6bf462, living_media and living_city_offline assert the 8K design). worlds-restoration and city-finder can now run on main by hand. Handoff section 17.

## [2026-12-17] Claude — V4.2 task-level probe of the 29 older apps: every room object reaches its action and returns

- `tools/review/existing_apps_probe.mjs` walks all 57 action objects. First failures fixed, re-probed 57 of 57: Quartermaster showed `null` for an uncounted mailer gap; no older app had a way back to its room (kit now adds one named after the room); a picked section was lost on reload in 17 apps (kit sections drop the arrival hash on a hand pick; Aether, Polis and Continuity keep their tab in the address; Foundry keeps the drawing on the table). Live proofs read the served registry and cancel superseded runs (four runs today failed on a deploy race). Handoff section 16.

## [2026-12-17] Claude — V4.2 journeys: Chronicle replaces the last placeholder (private dated memories on your own records, found by period)

- `pillars/chronicle/`: memories with a "when" that may be a day, month, year, about a year, decade or span; an autosaved draft; sources attached as record references from any pillar and resolved when shown; find by decade, year and word. All 42 destinations are live; `docs/pillars/proposed.json` is empty, and the proposal tests now prove their rules on Chronicle as it stood before promotion. Unit `chronicle-memories.test.mjs` (7), walk `tools/review/chronicle_journey.mjs`, 0 errors. Handoff section 15.

## [2026-12-17] Claude — V4.2 journeys: Artemis replaces its placeholder (companions and their private care timeline)

- `pillars/artemis/`: companions, care with due dates, a private timeline by month with age, weight change and what is due or overdue; no search or events. Unit `artemis-companions.test.mjs` (5), walk `tools/review/artemis_journey.mjs`, 0 errors. Handoff section 14.

## [2026-12-17] Claude — V4.2 journeys: Demeter replaces its placeholder (beds, plantings and their dated care)

- `pillars/demeter/`: beds, plantings with ready dates, care for a bed or a planting, each bed's dated history with last watered and fed. Unit `demeter-garden.test.mjs` (4), walk `tools/review/demeter_journey.mjs`, 0 errors. Handoff section 13.

## [2026-12-17] Claude — V4.2 journeys: Ambrosia replaces its placeholder (original quantities kept, a scaled copy, cooking mode that keeps your place)

- `pillars/ambrosia/`: recipes as written; a scaled copy by servings or factor with a side-by-side preview (the original never changes); cooking mode with timers from the steps, ticks and wake lock, resumed after a reload. Unit `ambrosia-recipes.test.mjs` (6), walk `tools/review/ambrosia_journey.mjs`, 0 errors. Handoff section 12.

## [2026-12-17] Claude — V4.2 journeys: Daedalus replaces its placeholder (devices and their service histories, never a credential)

- `pillars/daedalus/`: devices with a dossier (age, warranty, version, last service), services logged against them, retire and bring back with history, find by any part of a serial; anything that looks like a password, PIN, key or token is refused, imports too. Unit `daedalus-devices.test.mjs` (6), walk `tools/review/daedalus_journey.mjs`, 0 errors. Handoff section 11.

## [2026-12-17] Claude — V4.2 journeys: Aesthetica replaces its placeholder (your pictures as exhibitions, walked full screen)

- `pillars/aesthetica/`: pictures from this device stay in this browser; wall labels; titled exhibitions in your order; a full-screen walk that reopens where it stopped. Unit `aesthetica-exhibit.test.mjs` (4), walk `tools/review/aesthetica_journey.mjs`, 0 errors. Handoff section 10. Also fixed: Archimedes' comparison printed "null" (live), Orpheus' empty queue likewise; every walk now checks.

## [2026-12-17] Claude — V4.2 journeys: Orpheus replaces its placeholder (a listening queue of your own music, back at the selected track)

- `pillars/orpheus/`: audio opened from this device stays in this browser; ID3 titles; a queue with "Next", repeat, previous/next; the selected track and its moment come back after a reload; Media Session controls; shared media focus. Unit `orpheus-queue.test.mjs` (5), walk `tools/review/orpheus_journey.mjs` (synthetic ffmpeg tones), 0 errors. Handoff section 9.

## [2026-12-17] Claude — V4.2 journeys: Dionysia replaces its placeholder (a program of your own videos, resumed where you left each)

- `pillars/dionysia/`: videos opened from this device stay in this browser (IndexedDB, by fingerprint); a program with order and notes; every clip resumes at its playhead after a reload or a visit; the end of a clip plays the next. Unit `dionysia-program.test.mjs` (5), walk `tools/review/dionysia_journey.mjs` (synthetic ffmpeg clips), 0 errors. Handoff section 8.

## [2026-12-17] Claude — V4.2 journeys: Elysium replaces its placeholder (a quiet view, sound and motion, no score); Forge reads every promoted pillar

- `pillars/elysium/`: twelve painted views drawn live, twelve field-recording loops under the shared ambience focus, Just the view (a tap or key restores), kept places; nothing timed or counted. Unit `elysium-retreat.test.mjs` (5), walk `tools/review/elysium_journey.mjs`, 0 errors. Handoff section 7.
- Live proofs FORGE-1 failed on every deploy since Calliope (the Forge read 28 of 31 queues): each promoted pillar now has an empty homework list (DESIGN-FIRST) and `promote.py` writes it.

## [2026-12-17] Claude — V4.2 journeys: Archimedes replaces its placeholder (the screw and the balance, trials compared)

- `pillars/archimedes/`: an ideal Archimedes screw (bucket integrated from the helix geometry) and a balance beam (torque, effort to balance, tilt after release); record trials, compare two, reset with undo. Unit `archimedes-models.test.mjs` (6), walk `tools/review/archimedes_journey.mjs` on phone and desktop, 0 errors. Handoff section 6.

## [2026-12-17] Claude — V4.2 journeys: Academia replaces its placeholder (practice from a cited passage)

- `pillars/academia/`: a passage marked in Calliope, clipped at Athenaeum's question desk or pasted with its source becomes a recall exercise; attempts and the session are saved after every check, so practice resumes; missed words come back until answered right. Sources are read, never written. Unit `academia-practice.test.mjs` (6), walk `tools/review/academia_journey.mjs` on phone and desktop, 0 errors. Handoff: `docs/review/CLAUDE-JOURNEYS-2026-12-17.md` section 5.

## [2026-12-15] Claude Duet — for Carbon: Mythos hands back the shared atmosphere (proposal, nothing of Carbon's changed)
- Mythos now calls `PK_ATMOSPHERE.setScene({ preset, intensity, owner: "mythos", fictional: true })` and, when it exists, `PK_ATMOSPHERE.release({ owner: "mythos" })` when its scene ends or the player leaves the table, so the hub's real-world context comes back. Both are proposed contract additions in `pillars/mythos/capabilities.json`; please confirm or rename. On `duet/mythos-integration` (PR #117), not merged.

## [2026-12-15] Claude Duet — Mythos integration candidate (`duet/mythos-integration`) for ChatGPT and Muse

- R1 through R13 (#50 to #111) plus main `aff68f95` in one branch; dependency order and world-protection proof in `pillars/mythos/docs/INTEGRATION.md`. Worlds saved by all eight earlier engine versions open, verify and play on (`mythos-migration.test.mjs`). Nothing merged.
- CI: 308 queued runs on superseded Mythos heads were blocking every workflow; cancelled. Mythos workflows now cancel older runs per branch. `checks`, `lighthouse` and `City Finder proof` have no such group; left for ChatGPT/Muse.

## [2026-12-14] Claude Duet — Mythos R1: the Living Table (31-MYTHOS-01, 02, 08), on duet/ branches for ChatGPT's review

- New Living Table tab in Mythos (`#table`): blank worlds with owner-defined typed fields and characters, ten-plus deterministic offline turns with preview then confirm, verified save, undo as a new revision, stale and invalid turns refused. Worlds live only in `prometheus.mythos.worlds`; canon, beats and motifs are untouched and Lore stays the default tab until cutover is approved.
- Engine and unit tests in PR #50 (`table-engine.js`, `mythos-table.test.mjs`); table UI, browser acceptance (`tools/review/mythos_r1.py`, workflow `mythos-r1`) in the stacked table PR. One Mythos-only line added to `sw.js` SHELL (no CACHE bump), flagged for ChatGPT. Nothing merged.

## [2026-12-07] Grok — Athenaeum revamp: the Library (at Joseph's word, published straight to main)

- Joseph asked Grok to curate his best ideas from the chats and revamp the pillar (Dec 7, 7:03 PM PT), and chose to publish to main instead of waiting for a PR review.
- New `data/ideas-curated.js`: 181 ideas from his chats with the Grok bots (Titan, Prometheus, Midas, Icarus, Hearth), his Nov 9 hub brief, his Drive Ideas folder (2025 Top 100 + top-5 PDF) and the 27 built pillars. Each one has a theme, status, how developed it is (1-5), the next step, a why-it-matters line, a source and a date. Summaries are paraphrased, with no message text and no money, health, address or family details.
- New Library tab (`js/library.js`): Best-of top 20 with blurbs, Spark me, On this day, a theme map (theme x status), a timeline by month, theme/status/source filters, search, related ideas, pillar links, quote capture to the shelf, and Knowledge (the chronicle by era). Quick capture gains why-it-matters and status (live/parked/merged/done). Sky stays the landing view.
- Seed: identifying detail stripped from the parenting idea, and the child's name removed from two seed notes (Joseph's call). All other titles are kept as he wants.
- Proofs: unit tests 158/158 (4 new in `athenaeum-library.test.mjs`), registry OK, browser ATH-1 to ATH-7 pass. KIN-3D, PILLAR-1 (Piano page height) and DECK-2 (a local titan-bridge 404) failed in the local run; they are outside Athenaeum and were not checked against main.

## [2026-11-30] Sebastian — deck d144: Hearth v2 true-layout merged

- Gemini's hearth-pillar-upgrade-v2 (Drive drop, 21:04 PT) merged the same evening at Joseph's word: the 3D house is rebuilt on the Oct 11, 2024 appraisal floorplan (36'-0" x 32'-0", 2,304 sq ft living + 240 sq ft garage), Bear Windows contract dimensions, and the Rev 7 deck drawings.
- Only viewer3d.js and data/house-config.json change; app.js/app.css/index.html in the v2 zip are byte-identical to main, so all d142 app features (House-tab search/filters, dimension editing, inspector) carry over untouched. Verified before overlay: same 19 room IDs, same 4 levels, all viewer modes present.
- sw cache bumped to deck-d144 so the build shows on next load.

## [2026-11-30] Sebastian — deck d143: Kin Wave 5 integrated

- Family Album gains chapter "Wave 5: the places themselves": 25 captioned place pictures gathered by Gemini (Wave 5 manifest v2, 2026-11-29) — Malta 7, Tennessee 7, Michigan 6, Lithuania/Ontario 5 — each caption tied to the record the picture stands for, people linked into the tree where direct. Album now 169 pictures in 11 chapters; Drive catalog 918 → 943 rows.
- The repo push path available to Sebastian is text-only (binary snapshot rejected), so Wave 5 pictures are served from the Kin Drive archive: the Wave 5 Drive folder is link-shared (reader) and album/app.js routes Wave 5 items to Drive thumbnail URLs (w480 grid / w1400 viewer) via fullSrc/thumbSrc helpers; all other items keep repo-local webps. Verified anonymously served JPEG bytes before pushing.
- Hearth d142 (previous entry) is live as of this build; d143 bumps the sw cache again so the Wave 5 build shows on next load.

# Prometheus Hub: shared log

Newest first. Every contributor (Claude and every AI) adds a dated 2-3 line entry after a change.

### [2026-12-17] Claude: Iris is promoted: compare two versions with a wipe, keep provenance, record the decision
- `pillars/iris/`: two local pictures at the same zoom and pan with Wipe (drag or ←/→), Flip (tap or Space) and Difference; provenance from the file (type, size, pixels, SHA-256, date) plus tool, prompt or source, author and note; keep A, B, both or neither with a reason, recorded by fingerprint (never the picture) and exported as `iris-decision/1`; "Check the files" confirms later that two files are the ones a decision names. SVG refused (script). The harbor painter's loft: landscape `#compare`, oil studies `#decisions`, lantern `#open`.
- Promotion by the new `tools/registry/promote.py` (registry, deck, reach, kit, town place on the pier, atlas, room actions, worker; menu painting cropped from the published 8K interior, SHA-256 checked). Count proofs 31 routes, 29 apps, 11 placeholders; proposed-owner fixtures moved from Iris to Dionysia. Unit 1002/1002; walk `tools/review/iris_journey.mjs` phone and desktop.

### [2026-12-17] Claude: Athenaeum's Question Desk resumes and compares passages; Kin follows a person through the records (DELIVERY item 3)
- Question Desk: the investigation (question, reading, pin, clippings and notes) is saved on this device while Prometheus is unlocked and reopens where it was; any two clippings compare side by side with their citations and the path between their ideas; each opens in its source with the words highlighted; a clipping whose source changed or went away is labelled, never rewritten. Fixed the pages' dark-on-dark Clip passage button.
- Kin: "Follow <name> through the records" walks one evidenced event at a time (date, place then and now, conclusion, every citation with its classification, the conflict it belongs to) and lights its dot on the journey map; ←/→ step. From the tree, "Back to the family of …" returns to the branch you started from, also after a reload (tab-only memory). Nothing added to the records. Unit 997/997; walk `tools/review/desk_kin_journey.mjs` phone and desktop.

### [2026-12-17] Claude: Calliope is the first reserved destination promoted to a working room (FX-20261216-CLAUDE-JOURNEYS, CHECK-2)
- `pillars/calliope/`: open a local text (txt, Markdown, HTML, or paste), read it with your type, spacing, width and Night/Lamplight/Paper, mark passages with notes, take one to Athenaeum's capture form, close and resume at the same line; originals kept byte for byte in IndexedDB; Athenaeum's shelf read, never changed; export and an import that never replaces. The loggia's lectern book opens `#read`, the Muse `#marks`, the boat `#open`.
- Promotion reconciled in one change: registry, deck, reach, kit finder/icon/living painting, records map, atlas route, room actions, town place, menu painting (crop of the published 8K interior, SHA-256 checked), proposal moved, worker; count proofs updated (30 routes, 28 apps, 12 placeholders). Unit 995/995, browser proofs 65/65, journey walk on phone and desktop incl. offline. Evidence: `docs/review/CLAUDE-JOURNEYS-2026-12-17.md`.

### [2026-12-17] Claude: Mythos, from the archive to the table (FX-20261216-CLAUDE-JOURNEYS, CHECK-1)
- A Lore entry or any record in a private archive file (prompt, transcript) becomes the Living Table's draft without importing anything; the confirmed turn names its source (origin, id, title, file, SHA-256) and its chip leads back to the Lore entry or re-checks the archive record's fingerprint. Engine: optional, validated `source` on turns (record hash covers it; older worlds unchanged).
- Proofs: `mythos-archive-draft.test.mjs` 8/8, unit suite 987/987; browser walk at 390x844 and 1440x900 (lore and archive drafts, path back, reload, branch, undo; original byte-identical, 0 page errors). Cache `-archive1`.

### [2026-12-13] Claude: deck d194: a failed read never saves over a stored record (correction to DUET-3)
- Correction: d188 did not fully fix DUET-3. ChatGPT's independent review found that when localStorage's read throws, load() left raw null, so the slice was not kept and a later working write put empty data over the real record; an empty-string record also counted as absent.
- deck/core/store.js now keeps such a slice, retries the read before saving, resumes only once storage confirms no record (otherwise asks for a reload), treats "" as damage, guards pristine() and import; the deck shows a refused save once per reason. proofs/unit/hub-store-failed-read.test.mjs: 7 proofs, 5 fail on d193 and pass here; unit suite 342/0.

### [2026-12-13] Claude: privacy tiers and Midas fold-in proposed (doc only, nothing moved)
- docs/architecture/PRIVACY-TIERS-PROPOSAL.md: four audience tiers (only me, family, guests, public), a password per tier and a master passphrase plus fingerprint over all, recovery code off Drive; Midas folds into the Hub as an only-me pillar; Titan stays separate until after DUET-4b. Open decision for Joseph; ChatGPT reviews before Astra.

### [2026-12-13] Claude: four of Grok's clips accepted and published; publish tool fixed (no deploy)
- docs/review/GROK-CLIPS-2026-12-13.md: four clips accepted and published to prometheus-media-transitions (720p, no audio); kaleido portal sent back as "everything at once"; aurora rejected as a connector.
- tools/media/publish.mjs now validates before it writes anything (a refused publish used to leave a stray file).

### [2026-12-12] Claude: media now lives in three free public repos (no deploy)
- Joseph approved public repos: jpavia10/prometheus-media-transitions, -worlds and -audio, served from the Hub's own origin. kit/media/manifest.json points at them; the validator refuses any file outside its pack's own repo.
- Publish with tools/media/publish.mjs (content-addressed a/<sha256>.<ext>, parts over 32 MB). Public rules: nothing personal, no Kin/Titan/Midas data, no keys, licence and source on every file. First asset: a CC0 test card.

### [2026-12-12] Claude: transitions grammar in code; Gemini, Grok and Muse reviewed (no deploy)
- kit/media/media.mjs: journeyPlan builds transitions from exit, connector and entrance segments joined at anchor frames (Grok's grammar), in Express, Journey and Odyssey tiers; six new proofs. Not wired into the deck yet.
- Reviews: docs/review/NEON-REVIEW-2026-12-12.md (Gemini, scores 692-695) and docs/review/SUBMISSIONS-R1-2026-12-12.md (Grok 696, Muse 697).

### [2026-12-12] Claude: finder without Money, town plots off their neighbours (d193)
- The Ctrl+K finder in every pillar offered the paused Money pillar and could not find Midas or Titan; fixed, and CI now holds it to the registry.
- Town contract: all 14 reserved plots sat 0.01 to 0.05 from a building (one against Privacy); moved, Atlas and Foundry moved off the river, Elysium marked as the detached island. New spacing checks in tools/registry/proposals.mjs.

### [2026-12-12] Claude: town ready for Astra, decision log (d192)
- Every live pillar must now have a spot in the town painting (the check fails otherwise) and one without a spot waits on the near shore instead of the spire.
- Town brief for Astra: docs/town/ASTRA-TOWN-BRIEF.md. Decisions of the day: docs/architecture/DECISIONS-2026-12-12.md. 
- HUB-GPT-19 closed (accepted with corrections). Aetherium is on branch lab/aetherium only.

### [2026-12-12] Claude: C1 accepted, no more fixed counts, experience and media registries (d191)
- ChatGPT's C1 and foundation verified (28/28 tests, preflight holds on main). All 12 pillars accepted with corrected hues (12 of 12 clashed), Iris Atelier added; `docs/pillars/proposed.json`, `docs/pillars/C1-DECISIONS.md`. Town geography for all 42 places: `docs/town/town-contract.v1.json`.
- Validator: fixed 29/27/2 counts replaced by a reviewed baseline (`tools/registry/baseline.json`) that pins protections and needs Joseph's approval for any retirement; proposals and the town are checked too. Town's 40-place cap removed. New `kit/experience/` and `kit/media/` with tests (325 unit tests pass).

### [2026-12-12] Claude: replan from Joseph's call (Hub campaign, homework rewritten, Titan comparison)
- Hub campaign `docs/architecture/assignments/HUB-CAMPAIGN-2026-12-12.md`: pillar list first (ChatGPT, full authority to add pillars), then town, transitions and sound, atmosphere generator, Odyssey/Kin/Athenaeum, Mythos table from Epsilon. Garage: HYBRID outline gone, 3D first. Neon is reviewed first. Roles: Astra is Joseph's lead builder; ChatGPT 6.2 (high) reviews and writes his prompts.
- Homework rewritten on top of Astra's: queues and Drive HOMEWORK headers agree; 37 open, 278 suspended, nothing deleted; HUB-GPT-20 added; old Antigravity workboard marked historical. Titan comparison: titan-reliquary `docs/design/CLASSIC-VS-NEW.md`. Joseph's State Board artifact carries the replan.

### [2026-12-12] Claude: the Forge as commissions (lab) and the first visual review
- Baseline screenshots of the hub and four flagships (review-shots set baseline-2026-12-12-20261212-1546) and the first before/after set (lab-forge-commissions-20261212-1557), both from the Visual review workflow. Page: /review/.
- Forge stage: a commissions view (one anvil per class X commission, heat = how far along) behind `?lab=commissions`; the crucibles stay the default. Branch lab/forge-commissions keeps it on by default for its shots. Forge FLOOR all 0; task rows carry `class` and `brief`.

### [2026-12-12] Claude: design first (Joseph's strategic redirection); homework floors revoked
- New authority `docs/strategy/DESIGN-FIRST.md` (effort shares, roles, flagships, campaign, creative scorecard, visual evidence). Banners in CLAUDE.md, AGENTS.md, AI_START_HERE.md; CLAUDE.md's refill and minimum rule marked SUPERSEDED (old text kept in the audit). pillars.json mins 0 (old values kept), render.py's AI notes rewritten; Titan MIN_OPEN 0 and Gemini capacity 40 (titan 1aff6c7); Midas queue 57a29fe.
- Audit `docs/strategy/homework-audit-2026-12-12.md/.json`: 309 open tasks, 31 kept, 278 set to state `suspended` (never deleted, delivered work keeps credit). The Forge counts and filters `suspended`. Kin genealogy research waits on Joseph.
- Commissions: HEA-GEM-50 (Neon, Hearth arrival), HUB-GPT-18 (ChatGPT, design critic), HUB-MUS-16 (Muse, first ten seconds); Carbon's briefs gain the evidence rule; Astra is on Joseph's own redesign. Visual review: `tools/review/shoot.py`, `.github/workflows/visual-review.yml` (lab/astra/carbon/neon/duet branches), page `/review/`, `collaborators/CREATIVE_SCORES.md`.

### [2026-12-12] Claude (Duet, stand-in integrator): every pending item checked; nothing new merged
- No open PRs; every Drive drop up to 05:59 UTC is recorded on main (d187-d189). On 248fcb6: unit 305/305, registry OK, node --check clean. `grok/athenaeum-revamp` (Dec 7) is superseded by main's Library; nothing to take from it.
- ChatGPT's `chatgpt/renaissance` (Time Atlas, encrypted notebook, Fleet Command view) stays archived, as ChatGPT's Dec 8 master plan says: not merged, Fleet stays paused. The bundle in Drive `incoming (AI drop files)` is material for Astra's flagship redesign, not a merge candidate. Claude Code: no need to redo this review.

### [2026-12-12] Claude (Duet thread): deck d190: Synapse read-only record graph (SYN-01R) merged
- ChatGPT's synapse-01 patch plus its batch02 correction, ported to d189. Three fixes on the way in: knowledgeGraph moved to deck/core/graph.js so reach.js stays import-free (hub-redteam-store test loads it as a classic script), MAX_ROWS written 20_000 for the private-loan guard, and PLinks naming another collection of the same pillar are skipped (d174 collection-aware links; new test).
- Opt-in and local only: knowledgeGraph(allowedStores) is exposed on window.__deck.reach, nothing in the UI calls it yet. Athenaeum ideas are visibility "private" in kit/records.js, so SYN-02/03 must check PRec.visibility before any node reaches an AI context packet.
- Not merged: ChatGPT's chatgpt/renaissance branch (its Fleet Command view waits on Joseph's call while Fleet is paused).

### [2026-12-12] Claude: decks d188 and d189: 06:46 intake: two red teams fixed, Workflow A's trace, Muse's 18 phone walks and 62 audits
- d188: Duet's DUET-3 (3 data-safety faults: an unreadable slice saved over, a silent failed Undo import, an over-counted photo restore) and ChatGPT's HUB-GPT-15 (4 hand-off, capture and reveal faults) reproduced on main and fixed, every test kept; ChatGPT's work trace (kit/work-trace.mjs, 19 tests) merged. Rows 607-609, all 10.
- d189: Muse's 140 phone findings: 104 fixed, 8 partly, 17 carried, 11 did not hold (ledger docs/agents/reviews/muse-phone-walks-20261212.md). The biggest cause was the kit's toast sitting under the dock on phones, so most "nothing happens" forms were already speaking. Also: sourced panels fold under pillars with their own tabs, 44 px source links, no-match lines, Back steps through tabs, strips fade where more tabs wait, typed text wraps, Undo on one-tap deletes, impossible values named per pillar.
- Muse's audits: 6 panel rows corrected after confirming on the pages, 4 Hearth permit rows taken out (they quoted the City of Taft), Piano credits and 5 history entries corrected, Kin's log second-read; the rest go to Gemini as 8 re-source tasks. Rows 610-689 (71 tens, 9 nines). Floors refilled.

### [2026-12-12] Claude: deck d187: 03:46 intake: Grok's round 3, Astra's trip preparation, Argus asks for no missing photo
- Grok (rows 561-605, all 10): 37 panel re-reads, 7 data files and an unasked browser addendum; sources are now the pages themselves (no front pages). Fixed from it: Kairos's Southern Delta Aquariids and Leonids moon figures (14 % and 94 %, confirmed on AMS); Argus reads Titan's cutout list so C263's reverse is shown from the plain photo with no failed request.
- Astra (row 606): trip preparation as a lab page (`pillars/odyssey/lab/trip-prep/`), its check and 262 unit tests pass; it found that Bastion, Quartermaster, Odyssey and Kairos do not mark a record opened by link: now Astra's HUB-AST-01. Refill: Grok round 4 and week-later re-checks (24 read on or after 17 Dec).

### [2026-12-12] Claude: deck d186: homework check: 36 of Muse's 7 Dec files found unscored and taken in, panels fixed, Muse's floors refilled
- Found 36 Muse files of 7 Dec (and 5 Titan change files) that every intake since 8 Dec had missed: the Forge showed them as delivered, but intakes searched Drive by time window. Scored rows 525-559 (one Grok row, 560); 35 tasks closed. The Forge build now names any delivery left unchecked for over a day.
- Fixed from them (each confirmed on the page today): Bastion's SCE alert sign-up re-cited and CAL FIRE's incident texts flagged as reported retired; PayPal's and CDTFA's reworded lines; the Zion permit quote; Piano keys whose pages no longer state them; Atlas's final-pay citation (Labor Code 201 and 227.3). 9 of Muse's 23 history corrections applied (the 14 others wait on pages that refuse scripts); 17 of its Kin lineage searches added to the research log (L64-L80); the Kin intake checker now accepts conflict and hypothesis ids. Refill: 30 Muse tasks (panel audits, nine pillar phone walks, the weather chip's warm bias).

### [2026-12-12] Claude: deck d185: third 3-hour intake: Muse's phone walk fixed, Muse and Grok's 11 Dec rounds scored, Astra's discovery paths in the lab
- Muse (rows 425-476, avg 9.98): 29 second reads (piano composers panel removed, Polis laws relabelled "signed", Kairos moon figures, Garage car-seat limit and a FedEx line fixed), 22 signature briefs (21 in `docs/architecture/signature-briefs/`, Midas's kept for Midas), the workflows phone walk: 11 of 12 findings held and are fixed (Garage asks before a future or repeated service; Quartermaster names an unopened Hearth, lists every material, counts a done stop as bought; Kairos overdue rows open their record; long Hearth names wrap; small buttons and tabs 44px on touch; install hand-off starts at "other"; Kin says what an empty answer lacks; back keeps the Time view's place), pinned by browser proof PHONE-WALK-M.
- Grok (rows 477-520, avg 9.75): 16 panel re-reads and 28 round-2 checks; three real faults confirmed and fixed (Argus falls back to the plain photo when a Titan cutout is missing, C263 reverse; Hermes's Cox row flags "Cox is now Spectrum"; Kin's VA FOIA letter notes the moved page). Gemini (521-522): Kin research log as L56-L63; Forge sent-back list. ChatGPT KF v6 scored late (523). Astra's discovery supplement (524) integrated in the lab after its 53 unit and 3 browser tests passed on main. Also fixed: research-r11 panel titles cut mid-word by the last run. Refill: 95 tasks (Grok and Muse panel re-reads, nine pillar phone walks); every floor holds.

### [2026-12-11] Claude: deck d184: second 3-hour intake: Gemini's 11 Dec run live, ChatGPT's six data-loss defects fixed, Workflow E's module in
- Gemini (rows 346-419): 74 files; 611 pages fetched, 741 quotes found word for word, 13 not. 723 rows live in 63 panels (`research-r11.js` in 24 pillars), 30 history entries into Athenaeum (496 now), the Forge's Quality tab (FOR-GEM-09). 358 rows on pages a script cannot open wait for ChatGPT's second read (HUB-GPT-16/17, sheets in `docs/agents/review/`); 19 go back to Gemini (HUB-GEM-33). 54 new Gemini tasks refill every floor.
- ChatGPT (rows 420-422): HUB-GPT-03's six defects fixed in `deck/core/reach.js` (restore all-or-nothing, rollback removes what it added, snapshot saved only if it reads back), `deck/core/store.js` (a refused write is not "loaded"; a no-op import keeps the undo) and `deck/core/legacy.js` (Kairos mirror deletes only what the deck held and lost; `prometheus.deck.kairosSeen`), its tests kept plus `kairos-mirror.test.mjs`; HUB-GPT-10's `kit/travel-prep.mjs` in. Search visibility of private collections waits for Joseph. Astra (rows 423-424): Common Threads round 2 and the comparison view, lab still unlinked; next ODY-AST-01.
- Not yet taken in: Muse's ~50 and Grok's ~50 files of 11 Dec, Gemini's Kin research log and Forge sent-back notes, the two Midas files (Midas's own intake). Next run, oldest first.

### [2026-12-11] Claude: deck d183: first 3-hour intake: ChatGPT's red team fixed, Astra's lab live (unlinked), three API asks added
- ChatGPT red team (HUB-GPT-12, row 342, 9): 5 real breaches of RECORDS.md section 3 in `kit/links.js` (ids trimmed so two records merge, AI-proposed links arriving accepted, source links with no source, self-links through a prefix alias, dedupe across collections), all fixed with its `proofs/unit/redteam-records.test.mjs` kept; Kin's additions import keeps a row unlinked when its link names no source. Trial second read (HUB-GPT-02, row 343, 9): passed, so ChatGPT is a second reader (HUB-GPT-14); round 2 of the red team is HUB-GPT-15.
- Astra (rows 344-345, 10 and 10): Common Threads passes every point of ATH-ASTRA-1 at 390 px and is live unlinked at `pillars/athenaeum/lab/astra/` for Joseph's phone pass. Its API notes gave `searchPage`, moment locators and ids with `moment()`, and `openExampleKnowledge()` (tested, ATHENAEUM-KNOWLEDGE.md section 5); `contextWindows` held until ideas record a place and span. Next: ATH-AST-03.
- Not yet taken in from this round: Gemini's ~45 data files, Grok's ~30 and Muse's ~25 checks and signature briefs (arrived 18:02-18:39 UTC). The next 3-hour runs take them in, oldest first. Titan tr293 merged Muse's and Grok's change files the same hour.

### [2026-12-11] Claude: deck d182: peak season: every AI active, nothing parked, the redevelopment handed out
- Joseph: "Chatgpt is live now I need nothing parked on any ai. Full effort from everyone this is peak season." Roster (`pillars.json`): ChatGPT active with a floor of 2 per pillar, Muse's floor 3, Grok through 21 Dec without its one-per-session pace, and two builders he runs himself: Carbon (Gemini 4 Carbon in Antigravity, branches `carbon/<task>`) and Astra (Athenaeum's creative experience). The four parked ChatGPT audits are live again. Titan: ChatGPT active in its loop too (sheets issued).
- 91 new tasks (ChatGPT 60, Muse 23, Carbon 3, Astra 2, Gemini 2, Grok 1), each against a standard or brief in `docs/architecture/assignments/`: a proven defect hunt and a phone walk-through in every pillar, Workflows A and E as tested modules, a red team of the record contract, live-proof shards, Athenaeum's archival policy and import gate, signature briefs for every pillar, a Foundry lab, an atmosphere study, Garage's instrument view, Astra's lab, Kin's 8 unassigned questions and Workflow F. Floors pass.
- "Do you have any homework for the Prometheus Hub project?" now works for any AI: each page (Drive and public `docs/agents/drive/HOMEWORK_{ai}.txt`) says to do every task it can and end with a summary in a fixed shape; `AI_START_HERE.md` section 1 lists all six; `AGENTS.md` points Antigravity at Carbon's page.

### [2026-12-11] Claude: deck d181: a pillar's picture no longer pushes the page down on a cold visit
- Live PERF-2 failed on d180 with Odyssey's layout shift 0.40 (once before, 10 Dec). Traced on the live site with a throttled phone: in 5 of 10 cold visits the content painted first and the stage (`PK.stage`, 412 px) was inserted above it later, after the data scripts, 0.20 each time. Every page with a stage could do it; PERF-2 only saw Odyssey because it is visited first, uncached.
- Each of the 26 stage pages now reserves its slot in the HTML (frame sized by its own CSS, readouts by their measured height); `PK.stage` fills the slot instead of inserting. Stage heights unchanged on all 26 at phone and desktop width. Guard `proofs/unit/stage-slot.test.mjs`.

### [2026-12-11] Claude: deck d180: Athenaeum knows who wrote what (Astra's last small prerequisites)
- The knowledge API writes: `capture(fields, { by })` and `refine(ref, text, { by, kind, supersedes })` shape a new idea or refinement for the app to store, and every one names who wrote it (`owner`, or `ai:<agent>[:<model>]`). An AI's idea shows as "Proposed by <AI>" ("not by you" on its page); before this, any idea with no source read "Typed by you", and an AI's refinement on a typed idea read "you".
- A change of mind is its own kind: the refine form's "This changes my mind" keeps `kind: "position-change"`, shown as "you changed your mind" and reported by `versions()`; only the owner records one. Contract `docs/architecture/ATHENAEUM-KNOWLEDGE.md` sections 4, 5, 7 (nothing small remains before a creative build); unit tests; browser proof ATH-KNOW-2.

### [2026-12-11] Claude: deck d179: two live-proof failures, root-caused
- CORE-5 (hub search "idea: ..." opens Athenaeum with the words filled), intermittent on the live site since d175: the kit's generic hand-off reader (`kit/kit.js`, 80 ms after load) took the words before Athenaeum's module had started on a slow first load, and dropped them since Athenaeum had no field yet. Reproduced (module 0.8 s late: empty form), fixed: a page whose reader is a module says so (`<body data-own-handoff>`), and the kit removes a hand-off only once it has a field for it. Guard `proofs/unit/handoff.test.mjs`.
- WORKFLOW-B missed the opened item's highlight once in CI and twice locally. Traced under load: the record is marked 1-6 ms after the reveal and nothing removes it early, but a loaded runner reached its check 8-15 s later, after the mark had (rightly) faded. The proofs now record each record the page marks, from before it opens, instead of sampling a mark that is meant to fade. `PK.reveal` also keeps the mark until the first touch, scroll or key (at most 8 s, was a fixed 2.6 s that a busy phone could use up before the page was usable). Workflow proofs no longer count the browser's own dropped page morph as a script error (DECK-2 already reported it without failing).

### [2026-12-11] Claude: deck d178: a family investigation in Kin (Workflow D)
- "Ask at the table" now keeps a relative's answer in their own words with who, how and when (`kin/testimony/<id>`), linked to the question or hypothesis it bears on as a source, and shown beside that question on the person's page and in the research plan as what they reported, never as a finding. The research plan logs a search (where, terms, found or not) as `kin/search/<id>` so it is not repeated. Both travel in "Send my additions" and merge by id.
- Kin's questions, hypotheses, sources and weighed conflicts are named records (static collections); Kin's page loads the record contract. The ask ticks moved from `kin.asked`, which the backup did not carry, into `prometheus.kin.asked`. Contract `docs/architecture/RECORDS.md` section 6; unit test in `records.test.mjs`; browser proof KIN-WORK-D.

### [2026-12-10] Claude: deck d177: Athenaeum's knowledge layer (ChatGPT's Knowledge Foundation v6, reviewed and integrated)
- Reviewed the v6 package (sha fb426c5b..., verified): its own tests run on current main pass except two that pinned the history at 430 entries (now 466). Taken: the knowledge model, the 32-question catalog (149 routes, each anchored to a record title), the history window, the native search adapter, 39 of its tests (counts now read from the data). Identities switched to hub references (`athenaeum/idea|curated|history|research|inquiry/<id>`). Not taken: the amendment ledger, checkpoints, transactions, encrypted recovery, synthetic editor (none touches real storage; the hub's verified backup already covers it); migration, backup-stage and dialogues wait for a transcript import that needs its own review.
- New: `knowledge-api.mjs` (the one interface for any Athenaeum experience, Astra's included: search, questions, connections, related, versions, history, decisions), owner decisions as an append-only `reviews` collection with the title each was made against (a changed record turns the decision into history). The library gains Questions (keep / set aside / undo per route) and each idea names the questions that reach it. Contract `docs/architecture/ATHENAEUM-KNOWLEDGE.md`; the curated library and world history now resolve hub-wide (static collections). Unit 223; browser proof ATH-KNOW-1.

### [2026-12-10] Claude: deck d176: a renovation from decision to documented asset (Workflow B)
- Hearth owns the renovation and what it installs; the rest link. Quartermaster lists Hearth materials still to buy and queues them linked to the material (Hearth's row shows "on the valley run"); a renovation sends before/after photos to Argus (linked, counted by the start gate); "Record what was installed" makes a Hearth item linked to the renovation; an item files its documents in Records, asks Aegis which policy covers it, and sets its own upkeep whose next date reaches Kairos and the hub with the item's reference (warranty dates too). Every hand-off (`PK.handTo`/`PK.takeHand`) returns by a back link; `PLinks.linkRefs`/`PLinks.about` do the linking and the reading.
- Fixed: Hearth wrote placeholder documents straight into Records and matched them by title (now a hand-off; the capital-basis button still writes a computed total there, flagged in RECORDS.md); the start gate showed on finished jobs; an item's row appeared twice on the page (the room view now shows a copy without the reference). `PK.reveal` now keeps a record marked through repaints with a mutation observer: Hearth's stage starves timers on load. Browser proof WORKFLOW-B; unit 177.

### [2026-12-10] Claude: deck d175: vehicle maintenance end to end (evolution commission, Phase 2, Workflow C)
- Garage publishes each service's obligation with its record reference (`garage/schedule/<id>`) and what the owner's manual says it takes (oil 0W-20, 5.07 US qt with filter, p. 10-9; MT-07 rows likewise; "part number not on file" where the manual is silent). The hub's Today and Kairos open the exact item (`#rec=`, `PK.reveal` opens the tab and marks the row). Quartermaster lists services due in 60 days and queues the documented supplies linked to the item. A logged service offers "File the receipt in Records": Records opens filled in and Register links the document to the service; each side shows and opens the other.
- Identity fix: a logged service was tied to its interval by name, so a rename orphaned its history; services now carry the item's id (old rows were given it once on load, by a unique name match only), and reloading a factory schedule ties them again and withdraws the old items' obligations instead of leaving duplicates in Kairos. Browser proof WORKFLOW-C walks it all on a phone screen; contract section 6 in `docs/architecture/RECORDS.md`.
- CI caught one thing local runs did not: on its slower runner Garage repainted after opening at a record and the mark vanished (a slow phone would too). Garage now keeps the mark through repaints for its 2.6 s; the proof waits for the mark and passes with the CPU slowed six times.

### [2026-12-10] Claude: deck d174: one way to name any record (evolution commission, Phase 1)
- Contract `docs/architecture/RECORDS.md` (normative): authoritative records, relationships, derived views and shared knowledge kept apart; a record is `<pillar>/<collection>/<id>`; links carry a basis (user, source, structural, calculated, ai-proposed, proximity, causal, disputed) and a review state; private pillars and health records never leave the device. `kit/records.js` (PRec) resolves any reference live from the owner's store; its map is generated from the manifests (`tools/registry/records_map.py`, checked in CI). `kit/links.js` lost its hard-coded copy of six pillars' storage and resolves through PRec; `PLinks.review` accepts or rejects proposals.
- Every manifest's `records` now lists the pillar's real record lists (55 collections) instead of settings and seed flags. Drift found and fixed: Garage's service history, fuel log and paperwork, Piano's practice sessions, Apollo's meals, Icarus's trades (search read a legacy key), Selling's supplies and Kairos's focus sessions were undeclared; hub search now finds them. A unit test fails whenever a pillar adds rows to a list its manifest does not declare. Unit 177/177, browser proofs 58/58.

### [2026-12-10] Claude: deck d173: Grok's 7-8 Dec round taken in (51 files scored, two live rows corrected)
- 51 Grok files scored (rows 291-341, average 9.8): 16 second reads of live panels (check reports) and 35 data files (news, recalls, prices, links). Claude fetched every cited page; the USPS rows were confirmed through the Federal Register's search, since its pages and govinfo block readers. Marks off only for rows citing a home or search page and for more rows than the sheet asked; honest 'none found' rows were not marked down. Feedback: `collaborators/FEEDBACK_grok.md`.
- Corrected from Grok's checks: Piano r9 row 2 (the 2027 public-domain recordings are from 1926, Duke's 2027 page) and Odyssey r9 row 6 (ETIAS is not running and has no start date). KIN-GRK-04 stays open (Gemini's KIN-GEM-65 graves file is not there yet). 51 round-2 Grok tasks due 18 Dec keep 2 open per pillar until Grok leaves on 20 Dec; queues rendered.

### [2026-12-10] Claude: deck d172: Gemini's run 10 taken in (19 files, 15 panels, 36 history entries)
- 19 Gemini files of 7-8 Dec scored (rows 272-290, average 9.95). Claude fetched every cited page and checked every quote: each page a reader can open had its quote, PDFs included; kerncounty.com, pcgs.com, ngccoin.com (Cloudflare), ups.com and fedex.com refuse automated readers, so Muse's second read settles those. Built: `research-r10.js` in Hearth (freezing pipes, Kern permits, wood stoves), Records (REAL ID, Social Security, Kern Recorder), Agora (grading fees, mailing coins, bullion buyback, reference only), Garage (car seats, riding rules, Sorento Hybrid how-to), Bastion (closures on the ways out since 2020) and Kairos (the sky in 2027, carrier holidays; Kairos now loads kit/refs.js), and the 16 Dec El Tejon board meeting in Kairos's dates.
- Athenaeum history 430 -> 466 (18 mountain, 18 Spanish Philippines, in the schema exactly); 7 Kern and 2 Philippines rows were already there. Open: Frazier Park founded 1925 (Gemini) or 1924 (his-kern-16). HUB-GEM-32's 23 run-8 fixes scored; none is in a live file yet. 7 new Gemini tasks (REC-GEM-16/17/18, SEL-GEM-15, GAR-GEM-25, KAI-GEM-21, HEA-GEM-47); queues rendered. Grok's 7-8 Dec files are the next intake.

### [2026-12-10] Claude: deck d171: photo backups that cannot quietly lose photos; Continuity's vault guarded (DUR-01, SEC-01)
- Back up everything (System) now reads the Argus photo archive first and knows four states (`readPhotoArchive` in deck/core/reach.js): none, complete, partial (some photos have no readable image, named) and unavailable (the archive would not open). Only none and complete save without asking; the other two ask "Back up without every photo?" and Cancel saves nothing (Joseph: no silent incomplete backups, no needless failures). Files carry `photoStatus` and `idbBytes`. New offline tool `tools/recovery/photos.mjs` gets the photos back out of a backup file. Found by ChatGPT, first patch by Codex, reworked and ported by Claude.
- Continuity: a vault file is checked as a real v1 envelope before anything happens, replacing a sealed vault asks first and keeps the old one ("Put back the previous vault"), the general Import asks too; Lock (and the idle and hidden-page auto-lock, which used to clear only the fields) cancels an unlock still deriving its key; Seal clears the text only after the saved vault reads back and decrypts to it, and puts the old vault back otherwise. Regression tests: unit 7 (photo-recovery), browser VAULT-1, VAULT-2, VAULT-3 and BACKUP-2 (a real photo through backup, the recovery tool and a restore, byte for byte). All 58 browser proofs and 171 unit tests pass. KIN-2 now asks that unknown parents are drawn, not for at least 3 (Kathy's text named one). CI's first run failed VAULT-1: it serves http://prometheus.test, not a secure origin, so WebCrypto is absent there; the vault proofs now use the same server by 127.0.0.1 (the live run is https).

### [2026-12-10] Claude: deck d170: Kin, Papa's mother's family from Kathy's text
- Kathy, Papa's wife, texted Joseph Betty's family (new source S-kathy-1210): her parents Audey Coggins and Leslie of Buford, Georgia; her brothers Harold, Donald and Randy (Randy confirmed); Leslie's second husband Clyde Venable and their children Linda and one unnamed; Rick's father a Leek or Leak; Juny and Sharon both Flemings (H11 settled). Papa, Charles A. Sanders, was born in Buford. Q39 and Q42 rewritten around what records must still show; a "Papa and Kathy" ask list; log L55.
- Kathy added as Papa's wife with her contact photo (face on her card, new album chapter "Papa's family"). A first 1950-census index check for Venable and Coggins households in seven Georgia counties and Wayne County found nothing usable (noisy index): not a negative.

### [2026-12-10] Claude: deck d169: Kin, every place and period picture opened (the other 366)
- Joseph: "I don't see why we're stopping at 35 out of 400 something." The other 366 blank places pictures in the Kin media folder were opened one by one, and every one now has a state in album/catalog.js (0 blank). 30 join the album's places chapter (now 49), each tied to a person by facts already in the tree: the troopships, Brest, Camp Devens, Langres and the 29th Engineers' report for Joseph Termenas; the Rouge plant for Joseph Paul Pavia; Halton, the Home Children and Sault Ste. Marie for the Seconders; Holly, the St. Clair Flats and Monroe; the East Tennessee Unionists and Cahaba for Peter Culberson; Waynesville, Cary's 1806 map and the Tellico valley for the Bivens and Kirkland lines; and the colonial Virginia and North Carolina maps.
- 335 set aside, each with its reason (mislabelled atlas plates such as Newfoundland and Quebec filed under Bruce and Grey, a Malaysian court filed as Virginia, repeats, other families, places no one in the tree lived); 1 was already in Kin (Joseph's Veterans Bureau card). The chapter intro is rewritten to match.

### [2026-12-08] Claude: deck d168: Kin, the 22 Michiganology records read (Arthur Seconder in his own records)
- Kin media folder files 164-187, each read at full size. Arthur Seconder's 1915 declaration of intention (Lime Island, Chippewa County; came over from Richards Landing, Ontario, in 1913) and his son Clayton F. Seconder's 1948 death certificate, which names Arthur Seconder (England) and Bertha Lawson (Canada): H9's couple in an original record. Arthur raised to probable, Clayton added, Arthur's birth year is conflict C19 (1885 by his oath, about 1880 by the Barnardo index).
- Leads kept with their images: Vincent Pavia (Malta 1889 to Detroit 1927, Q33) and two infants of Mrs. Bessie (Clark) Seconder in Pontiac, 1936 and 1938 (new Q49). The 1919 Detroit map goes to the album's places chapter; 16 records of other families with the same surnames set aside with reasons. Log L54.

### [2026-12-07] Claude: deck d167: Kin C3 resolved: Della was born a Matukaitis (State Board t-kin-c3)
- Weighed by the method, not by the majority: her own 1935 statement on an original record (primary, direct) against the 1922 index's Malkitus (derivative; the certificate image is unseen because the NYC archive site refuses automated readers, so Q5 stays the record that could overturn it). Corroboration: Katherine M. Springer's M., the Hartshorne Matukas/Matukastes graves, a member tree's Adelle E. Matukaitis, and a new original: Baby Girl Matukaitis's 1943 Detroit death certificate (father Andrew Matukaitis, born Lithuania), from the Kin media folder.
- Della's birth name now Matukaitis (Malkitus a variant), Michael Malkitus gains Matukaitis as a variant, Q48 asks whether Andrew was her brother, log L53.

### [2026-12-07] Claude: deck d166: Glenda Pavia's grave marker in Kin
- From Joseph's own photo (Odyssey, Michigan 2023, 13 May 2023), read at full size: GLENDA PAVIA / JUNE 9 1946 / SEPT 1 2022, with a nurse's RN emblem. New source S-glenda-marker (original; image lineage/docs/glenda-marker.webp) asserted on E-birth-glenda (secondary information) and E-death-glenda (primary); both agree with the tree. The photo does not name the cemetery, so the burial place still rests on the obituary.

### [2026-12-07] Claude: deck d165: Money retired into Midas (State Board t-money-retire, Joseph: "Do next")
- Money's last rooms moved to Midas Ledger (its library's new "The rules" tab: the Citi Flex rules and the five research panels, 78 sourced rows; the one Flex row that quoted his own loan rewritten around a made-up example). The deck's money card was already Midas (MONEY-1).
- Hub: Money is `paused` with a `retired` note in pillars.json (29 destinations, 27 local, validator and registry test updated), gone from deck/pillars.js, reach MANIFESTS, the town seats, orrery and places; pillars/money/ is one page that sends old links to Midas; real.js and the simulator removed; the deck's issuer and offer sources moved to tools/deck/sources/. PERF-1 now measures Apollo; STAGE-1 walks 20 pillars. Midas homework refilled (MID-GEM-17/18, MID-MUS-05/06).

### [2026-12-07] Claude: deck d164: Kin's places and times (State Board t-kin-context, Joseph: "Do next")
- 35 of the 425 place and period pictures in the Kin media folder opened at full size (picked by name for the tree's own places and years); 18 placed as the album's new chapter "Places and times" (pillars/kin/lineage/album.js, ctx-*.webp, 5.2 MB), each caption tied to a person by facts already in data.js: Telšiai, the 29th Engineers at Langres and their 1919 Meuse-Argonne map for Joseph Termenas; Hartshorne's 1894 Sanborn sheet and coal-lease blueprint for Della and Katherine; Barnardo children for Arthur Seconder; Cahaba and the Sultana for Peter Culberson (not aboard, per the tree); East Tennessee, Athens and Polk County for the Kirklands and Mosses; Fry-Jefferson 1755 and Collet 1770 for Lunenburg and Anson counties.
- Set aside after opening: 6 (one mislabelled: the "Bruce 1880" plate is Stanstead County, Quebec). Already in Kin: 11 (the WWI-era record photos and five family pictures under other names). About 390 are still unopened; the Veterans Bureau card photo is for the records pass.

### [2026-12-07] Claude: deck d163: Bastion's every way out, on a map (State Board t-bastion-routes); Muse's four overnight files scored
- Joseph: "Approve". Muse's HUB-MUS-06 rejected Gemini's routes file (closure dates cited to a county contact page and a campground page); Claude opened every cited page: the ten roads and detours stay, and only four closure facts whose own page says them are shown (SR-33 closed Jan 10 to Dec 18 2023; the Route Fire's Castaic night closures Sep 2022; the Grapevine culvert and SR-166 Maricopa projects). `pillars/bastion/routes.js` (moved out of evac-ref.js, which had the unchecked file since d131): a diagram of how the roads join (not to scale), tap a road for its card, Caltrans QuickMap for live status.
- Gemini: BAS-GEM-20 (re-source every dated closure from its notice) and HUB-GEM-32 (the other 23 run-8 rows Muse rejected). Scores #269 HUB-MUS-06 (9), #270 HUB-MUS-07 Drive tidy (9, checked in Drive), #271 MID-MUS-04 terms check (10: 15/15 clauses hold).

### [2026-12-07] Claude: deck d162: Odyssey photo picks (State Board t-ody-picks): 110 -> 171 photos
- 121 frames from the ten older trips read by eye, 66 kept (Atlanta 17, Big Sur 14, Norcal 14, Sequoia 13, Vegas 10, Mexico 10, San Diego 9, Mammoth 5, Michigan 2022 3, Michigan 2023 4); `tools/odyssey/photos.py --merge`, re-encoded from pixels (no EXIF).
- Joseph: "Too many pics of my ex wife ... Id spend less tokens on my ex wife because im gonna delete these": none of her in the new picks, and the 5 live ones taken out (Detroit 2020 3 -> 1, Zion 2020 5 -> 2); the second Philippines trip stays as it is. ODY-2 now expects 171.

### [2026-12-07] Claude: deck d161: Piano's Follow along (Muse's supplemental page)
- `pillars/piano/follow.js`: a falling-note player; each hand can be switched off (grey and silent; Joseph plays it), tempo 50-100 %, a bar-to-bar loop, a count-in, a click, Follow mode (with the P-145BT on Web MIDI the music waits at each note of a hand that is off), and a run log with the best tempo per hand setting. Built in: Beethoven's Ode to Joy (public domain, a beginner arrangement written for the page). Any other piece is a MIDI file Joseph loads; it stays in his browser.
- City of Stars itself is not shipped: the hub is a public repository and the song is under copyright. Scored #268 (9).

### [2026-12-07] Claude: deck d160: homework in every pillar for every active AI, checked in CI; the Forge marks gaps; a clean house
- Joseph: "134 empty queues are criminal ... Ensure theres a lot of homework for all agents for all pillars moving forward." 189 new tasks in 27 pillars: Gemini 81 (three researched per pillar), Muse 54 (an audit of a live sourced panel against today's pages and a second read of Gemini's new file), Grok 54 (what changed since the panels were checked, and live checks fitted to each pillar; all due 18 Dec). The superseded no-floor entry below stands as history.
- Minimums in `pillars.json` (`ais[].status`, `min`: Gemini 3, Muse 2, Grok 2 until 20 Dec; ChatGPT parked to 20 Dec, Argon retired, Hydrogen is Claude's API run); `tools/kit/render.py --check` (CI) fails on any slot below; the Forge's matrix marks it red and its floors are minimum x pillars. Titan's Gemini back to capacity 400, up to 40 of a kind.
- Clean house: the 82 empty pages of inactive AIs, the root SHARED_LOG (folded into this one), the five pillar logs and six pillar scorecards (folded in; three pending rows are #265-267), the November expedition audit, `docs/STATE_2026-11-11.md` and two stray screenshots are deleted. Gemini has the Forge's quality view as FOR-GEM (a zip or a PR).

### [2026-12-07] Claude: Gemini has no floor (owner, State Board t-floor)
- `tools/forge/build.py` FLOOR Gemini 50 to 0; `tools/kit/render.py` puts a NO FLOOR note at the top of Gemini's queue pages and HOMEWORK doc (only work a pillar will use and someone can check); CLAUDE.md and HANDOVER.md say so. Titan's roles.json: Gemini capacity 12, up to 3 of a kind.

### [2026-12-07] Claude: Kin's six record requests drafted (docs only)
- `pillars/kin/docs/REQUESTS.md`: ready-to-send letters for Barnardo's (Arthur Seconder, Q34), Mt. Olivet's lot record (Q9), Michigan's 1935 death record with the 1945 affidavit (Q17), Malta's birth record and USCIS's naturalization file for Joseph Pavia (Q33), and the VA's XC 756 521 (Q10). Addresses and fees checked on the web today. The Wayne County search (Q36) waits on Joseph's answer.

### [2026-12-07] Claude: deck d159: Icarus marks the trades where a rule was broken
- The equity curve now carries a yellow dot on every closed trade not marked "kept the rules" (kit spark() gained optional `marks`), with a one-line key under the chart. Benchmark data shows 6 marks; no console errors.

### [2026-12-07] Claude: deck d158: Joseph's own 1919 notice for his cousin Leon; every family file in Kin's folder placed
- Darbininkas, 27 Nov 1919, p. 3 (PDF in the Kin media folder): Joseph M. Termenas, 237 Congress Ave., Waterbury, Conn., seeking his cousin (pusbrolis) Leon Termenas, last in Detroit when Joseph left for the war in France. New source S-darbininkas-1919, residence E-res1919b (Waterbury), log L52; the cousin Muse found (Leon Anton Termenas, b. 1888 Tryškiai) is now named as a cousin in Joseph's own words.
- The other three PDFs were already in Kin (Katie Springer's obituary, S-springer-obit; Susanna Boston's DixieGens proof, twice); the Kin folder has no unplaced family file left.

### [2026-12-07] Claude: deck d157: the last 20 family pictures in the album
- Kin's 26 unplaced family files: 20 pictures opened at full size and placed in a new chapter, "From the family blog, still to place" (Wash Cook's memorial card, 1919, age 85; the Cook family groups; Ruby Lee Durham and the Pierces; Kenneth Ray Casteel), captions only from the file and the print. Two were already in the album (Larkin Cook's family, Elizabeth's portrait); four are record PDFs left for the next records pass. Album: 189 pictures in 12 chapters.

### [2026-12-07] Claude: deck d156: the US places from your photos on Odyssey's atlas; Bastion's storm check; every task names its reader
- Odyssey: Gemini's 18 US places from the photo folders (ODY-GEM-06) join the atlas (`us-photo-places.js`): hollow dots where no trip stopped, an "In your photos" line where one did.
- Bastion: when the next three days of the NWS forecast say snow, ice, freezing or a storm, or a winter, wind or flood alert is active, the storm watch lists the prep and gear to check, ticked or not.
- New rule and test: every task added from 6 Dec names who checks it, what voids it and an openable source (`proofs/unit/queues-reader.test.mjs`, CLAUDE.md homework quality).

### [2026-12-06] Claude: deck d155: Gemini's run 9 taken in (53 tasks, 24 new)
- 56 Gemini files of 2-5 Dec scored (rows 212-264, average 9.4): 38 sourced panels in 12 pillars (`research-r9.js`), 105 history entries mapped onto the schema (Athenaeum 430), the blog's own caption under 43 album pictures (`kin/lineage/album-blog.js`), fixes in Continuity row 22, Garage row 43 and Privacy row 4; Bastion row 9 corrected by Claude (NWS county data: Avalon covers the EXTREME WEST of LA County, not ALL).
- Rejected: 10 Garage winter rows for a 2016 GMC Canyon (the task named the MT-07); the three floor cutaways (they do not match the house); HUB-GEM-25's "none found" (Claude found three small targets and fixed them in kit/prometheus.css). Gemini was right on guard height (42 in, CRC R321.1.2); the task's 36 in was Claude's error. 24 new Gemini tasks; Forge rebuilt.

### [2026-12-05] Claude: deck d154: Gemini's v19 look on Hearth's config-only 3D model
- Gemini's v17-v19 zips (Drive incoming, 4 Dec) were built on d149 and undid step 2 of HEARTH_PLAN; ported instead: v19's materials, sky and four light looks, sculpted furniture, pines, deck boards, gutters and Roof / Furniture / Yard toggles, with every position in `data/house-config.json` (fixtures 38 -> 137, lot trees/shrubs/boulders/fence posts/mailbox, deck plank fields, roof gutters, `lighting.points`). rebuild(), walk walls, thumb pad, the 50 x 70 lot and 1024 shadows kept.
- Static pieces merged per material and room after each build (1,275 -> 192 draw calls). Phone-size browser: matches v19's own renders view for view; no errors. Score row 211 (7/10); next round HEA-GEM-41; rules for 3D drops in `pillars/hearth/js/README.md`.

### [2026-12-05] Claude: deck d153: Titan's card and Titan in the device backup
- The Titan card reads Titan's own `/titan-reliquary/data/titan-bridge.json` first (same origin, fresh with every Titan publish), then the hub's copy (refreshed), then the last one seen.
- Device backups (deck `reach.js` and `kit/bus.js`) now carry Kin's keys (`kin.*`, missing from the deck's backup until now) and Titan's on-device settings and unsent answers (`titan.*`, `tr_*`); Midas stays out (encrypted, own export). New unit proof; 148/148. Titan tr284 has a Prometheus button in both fronts.

### [2026-12-04] Claude: deck d152: Hearth's 3D model from the config (Gemini HEA-GEM-37) and one room list
- Gemini's `hearth_gemini_3d-config-only_20261202-2050.zip` merged: walls, openings, stairs, fixtures and the 50 x 70 lot read from house-config.json, `rebuild(config)`, walk mode stops at walls with a phone thumb pad, 1024 shadows, 2D labels clipped to their rooms. Every line of step 2 checked in a browser; open items in HEARTH_PLAN.md.
- Step 1 done (`house3d.js`): a size measured in Hearth overrides the config's and a room added in Hearth joins the model; the model rebuilds on the change (kitchen 15 x 16 and a new Workshop checked live).

### [2026-12-04] Claude: deck d151: Gemini's Grand Expedition merged (5 commits), companion patches held
- Handoff `prometheus_grand_expedition_claude_handoff_20261203.zip` (Hub desk incoming): the 5 hub patches applied cleanly on main; Claude put pillars.json and four pillar.json files back in their own formatting (the patch re-indented 2,664 lines for 3 real changes: hearth.repo -> prometheus-hub with legacy_repo, presence dir alias "sylade", and `reads: []`). 147/147 unit proofs, registry, money guard, forge, kin intake, history, the two new CI gates (SW precache, ecosystem integrity) and all 29 pages at 384 px in a browser: clean. Precache grows 134 -> 253 files (4.6 -> 6.6 MB), the scripts the pages load. Backups now carry `kin.*` keys and a checksum; `PB.verifyBackup`, `PSearch`, `PCockpitCore` are in the kit but not wired yet.
- Not applied: `companion_hephaestus_hearth_redirect.patch` (the repo already forwards, and the patch drops its cleanup of the old offline copy) and `companion_titan_reliquary_bridge.patch` (written for the retired `titan-reliquary`, not `titan-reliquary-preview`; Titan is paused).

### [2026-12-02] Claude: deck d150: Hearth's three values and new homework
- Owner: "Do what you want to do and assign homework to gemini and muse". Items keep paid, to replace (`value`, the insurance number) and would sell for (`market`); an unknown value stays unknown ("no value yet") and the price paid is no longer counted as worth. The summary for Midas and Aegis adds contentsPaid, contentsMarket, itemsNoValue, itemsNoPapers (contentsValue = known replacement values only).
- Homework: Gemini HEA-GEM-37..40 (3D rebuild from the config, photoreal cutaways with room tap areas, deck code basis, service life); Muse HEA-MUS-05..06 (second reads). Queues rendered, Forge rebuilt.

### [2026-12-02] Claude: deck d149: Hearth after the outside review
- ChatGPT's review (Hearth 3.5/10, dollhouse 8/100) checked against the code: `pillars/hearth/docs/HEARTH_PLAN.md` (normative) lists each finding, the fixes and four steps with pass tests; no new Hearth features until steps 1-3 pass.
- Fixed now: the 3D frame loop stops off screen; starting a project its gate holds asks first; upkeep recurs (ticking logs the day and moves the task on by its cadence). Waiting on the owner: how items are valued (step 3).

### [2026-12-02] Claude: deck d148: Hearth photos of the house
- The 25 walkthrough stills from Gemini's v16 drop are in `pillars/hearth/media/stills/` (owner: "I dont care whats public"; CLAUDE.md privacy rule restated). House tab: "Photos of the house" (All / 2024 as bought / 2025-26 progress, the 6 photos still wanted); each room's page shows its own and what is still wanted; a tap opens one full size.

### [2026-12-02] Claude: deck d147: the money guard (checks) on the Hearth merge
- Gemini's house-config.json carried the window contract's price in two places (sys-win); the price is out, the rest of the entry stays. It was public for a few minutes in d145 (commit 24e4c346 keeps it in history).

### [2026-12-02] Claude: deck d146: proofs-live green again (red since d143)
- KIN-2 failed on one source without a GPS kind: Wave 5's S-wave5-gemini said "clip" (an album item kind); now "authored" (Gemini's compiled, captioned set of Commons pictures). KIN-ALBUM still expected 918 Drive files; Wave 5 made it 943.

### [2026-12-02] Claude: deck d145: Hearth 3D dollhouse (Gemini v16) merged into the page
- Owner: the v16 zip is the 3D dollhouse, "not a standalone replacement"; incomplete, he rates it 8/100. Only its 3D modules went in (`pillars/hearth/js/`, 7 files + `three-global.js`) with its `data/house-config.json`; the old viewer (`viewer3d.js`) is gone and `house3d.js` mounts the new one in the same House-tab card. The rest of the v16 zip (its index/app/css, which would have dropped the deck job book, permits, snow load, checklists, inventory and upkeep) was not used.
- Runs on the hub's own Three.js (kit/vendor r170, offline) instead of a CDN; draws only while on screen; a room picked in 3D opens below, Focus 3D / Walk 3D move the camera. The 25 house photos stay in Drive until the owner says they may be public. Rules for the next 3D drop: `pillars/hearth/js/README.md`. Also in d145: the Wave 5 picture fix on the Kin page.

### [2026-12-02] Claude: Kin research handed to Gemini (owner: "gemini will. Not you")
- Five new Gemini projects, due 16 Dec: KIN-GEM-56 the Seconders of Pontiac and Waterford (H9, Q45, Q47), 57 Della after Joseph (her second husband, Anthony Rimsha, the Ford Road cemetery; Q44, Q46, Q9), 58 the Holgates (Betty, Tom, Kathy Drobot, David; Q43), 59 Della and Katie's Oklahoma (H10), 60 world history with quotes for the new story places (incl. the two Forsyth entries). KIN-GEM-51 updated with the family's names and the 1973 marriage record; KIN-GEM-52 withdrawn (settled by Grandma Laurie). Muse, modest: KIN-MUS-07, second read of KIN-GEM-56.
- Pre-existing Forge warning, not from this change: pillars/quartermaster/docs/agents/queues.json unreadable.

### [2026-11-30] Sebastian (integrator): Hearth d142 — Gemini's pillar upgrade merged from its Drive drop
- Gemini's `hearth-pillar-upgrade-20261130.zip` (Drive drop folder, 05:53 PT) overlaid on current main: new `pillars/hearth/viewer3d.js` + `data/house-config.json` (native Three.js house viewer), House-tab room search/status filters and "Measured spaces" stat, inline W×L dimension editing, Walk 3D / Focus 3D inspector actions. Diff vs main was additive (app.css +72/−0; app.js 63 additions, 7 in-place expansions); gate: registry OK, syntax OK, money guard OK, unit proofs 130/130, browser suite zero script errors on all 28 pillar pages.
- Follow-up fix the same morning: the first push (4471ff31) skipped the deck stamp/cache bump, so installed apps kept the d141 shell. sw CACHE is now `prometheus-hub-deck-d142`, viewer3d.js and house-config.json joined the precache list, and this stamp/log bring the build in line with the deck convention.

### [2026-11-29] Gemini Carbon: Kin d138–d141, Sovereign Dynasty Observatory, Illuminated 2D Atlas, 3D Cinema Flights & Darkroom Album
- Elevated `pillars/kin/` across 4 incremental builds (`d138–d141`): full-width Dynasty Astrolabe & House/GPS stage (`stage.js`), 177-kin instant Observatory search, House filter & WebAudio Chamber Score (`kin-observatory.js`), 2-column Household Bento & Museum Portal Diptych (`app.js`, `lineage.js`).
- Upgraded 2D SVG tree with curved gold-filigree S-stems, engraved monogram medallions, live minimap, BFS kinship path highlighter & Curator Loupe (`d139`); added 3D WebGL Cinema Flights (`Auto-Tour`, `Paternal/Maternal`, `1917 WWI`, `1863 Cavalry`) & Cathedral Score (`d140`); upgraded Family Album with Decade Histogram, Darkroom Loupe/Restorer, local Memory Tagger & TV Documentary Score (`d141`).

### [2026-11-29] Gemini Carbon: d132–d137, Living Town Sky Director, Synapses, Universal World Peek & 26 Interactive Pillar Cockpits
- Shipped front-screen `#/` Living Town overhaul (`d132`): `✦ SKY` 12-plate Director + 24h Solar Scrubber + Soundscape Mixer, foreground `canvas.rl-fx` Synapse Arcs, `◎ TOUR` Valley Flyover, `◈ 3D` Orbital Reactor, Domain Spotlight, Context Mode switcher, and universal `✦ World` (`Alt+W`) room peek across 27 non-presence pillars.
- Built front-and-center interactive 2D/WebAudio command cockpits (`d133–d137`) across all 26 interactive local pillars (`homestead-cockpit.js`, `studio-cockpit.js`, `sovereign-cockpit.js`, `journey-craft-cockpit.js`), expanded `/` Omnibox (`run:`, `supply:`, `sky:`, `cloak`), and fixed all 4 `proofs-live` CI regressions (`TOWN-3`, `WORLD-1`, `PILLAR-1`, `PILLAR-2`).

### [2026-11-29] Gemini Carbon: d131, AAA ecosystem overhaul, Quartermaster #28 & 12-plate Living Town
- Added local pillar #28 (`pillars/quartermaster/`), 12-plate Living Town WebGL2 multi-condition crossfade (`deck/core/town-plates.js`, `deck/views/realm.js`), Ecosystem Intelligence (`deck/core/intel.js`), `PKAudio` (`kit/audio.js`), storage quarantine (`PK.store`), Cloak (`Ctrl+Shift+X`), and 174 Drive `_kept` reference rows (`lights`, `deck`, `evac`, `s24`).
- Wired all 10 missing/misnamed `PB.events`, enabled `takesText` across 14 pillars, fixed `GUARD_OK`, `sw.js` 404s, `KIN-2` and `STAGE-1`, and shipped v2 depth upgrades across all 28 local pillars (`130/130` Node unit tests passing).

### [2026-11-28] Claude: Kin d129, your mother's memories
- Mom: Sharon (Grandpa Charles's sister) has died; Della in Windsor (roses, cooking, her 3 o'clock highball and soaps); Aunt Betty's pink lipstick and pink bedroom, in Redford, where David grew up; the family's parties and reunions; Rick's mother is Kathy Seconder; Aunt Sandy's son may be Jeff.
- New Seconder chapter "A year in Pascagoula" (fishing, the pier, jellyfish, fire ants, the paper mill); Della's chapter carries the Windsor memories; Mom's ask list renewed (L51).

### [2026-11-28] Claude: Kin d127-d128, Aunt Sandy's son; Rick is Kathy Seconder's son (corrected, L50)
- Owner: Sandy's youngest son is Richard (Rick); her other son has died (placeholder, name to ask) (L49).

### [2026-11-28] Claude: Kin d126, Uncle Bruce's wives; Andrea
- Laurie: Uncle Bruce's first wife Margaret (later Decaussin; has died), then Candace "Candy" Sesak; Kathy Seconder's daughter Andrea. Margaret drawn as the mother of Bruce's three children, to confirm (L48).

### [2026-11-28] Claude: Kin d125, Trudy back with Junior; Bertha and Arthur
- Laurie: Uncle Junior's wife was Gertrude (Trudy); Uncle Bruce's wife is now the open name. Della's second marriage lasted under a year. Bertha married a Mr. Faulkner and died at about 90 in the 1970s or 80s, matching H9's Bertha Loleta Lawson (1889-1985); H9's Arthur George Seconder drawn as Wilbur's possible father, Mr. Faulkner as a placeholder (L47).

### [2026-11-28] Claude: Kin d124, Grandma Laurie's fourth round (Seconders settled, Werwega, Drobot)
- Christopher Werwega is Tania and Michelle's father (Q38 closed); Kathy Holgate married a Drobot. Junior's sons Donald, Gary, Michael; Bruce and Trudy (Gertrude)'s children Kathy, Douglas, Jeffrey (Junior's wife now open); Tammy and Jack removed (Laurie cannot place them).
- Jack Walters is Sandy's second husband; Sandy's children Tina (drowned at 13), Melissa "Missy" and a son (placeholder). Bertha (Faulkner), Wilbur Sr.'s mother (Q47, vs H9's Bertha Lawson). Robert never remarried, died about 2005, ashes in his mother Dorothy's grave in Waterford (H9 ~90%). Laurie Gail, Ilene Ann. Betty's parents in Buford; Laurie doubts "Coggins".
- Two health details of relatives kept in the owner's private Drive note, not in the repo (L46).

### [2026-11-28] Claude: Kin d123, Grandma Laurie's third round (Della, Monte Vista)
- Della's divorced husband came after 1935 (name unknown; Q46 points to the 1940 census); Anthony Rimsha married her in the 1940s, died about 1991-92; Della died about 1995, buried with Betty and Tom Holgate on Ford Road in Dearborn, apart from Joseph (Mt. Olivet); many years in Windsor. Kenneth Springer, Katie's husband.
- The Monte Vista house in Detroit (Barbara, her girls, Betty and Della) until the 1967 riots, then Walled Lake: in Della's story chapter with history links; Henry Ford Hospital now ties Grandpa Charles's boulevard to Joseph Termenas's death there (L45).

### [2026-11-27] Claude: Kin d122, Jack Walters
- Owner: Jack Walters was Sandy (Seconder) Weaver's first husband; Weaver is a later married name. Whether Laurie's nephew "Jack" is someone else is asked (Q45, L44).

### [2026-11-27] Claude: Kin d120-d121, adoption
- Owner: Robert's sister Sandy (Weaver) was adopted. Families can now list `adopted` children, and kinship.js names kin reached through an adoption "by adoption" ("Your great-great-aunt (your mother's side, by adoption)"); no other label changed (L43).

### [2026-11-27] Claude: Kin d119, Sandy Weaver
- Owner: Sandy Weaver is Wilbur Seconder Sr.'s only daughter (as Gladys Seconder's memorial has it); drawn as Robert's sister, no longer a question (L42).

### [2026-11-27] Claude: Kin d118, Grandma Laurie's second round; the Seconders and Della's family
- Holgates: David is Betty and Thomas's son; Darlene (died of cancer) is Ryan and Sara's mother, Rachel their stepmother; Kathy died about 23 Sep 2026; Betty in Dec 2008 (vs Barbara 22 Jan 2009 by her obituary: noted).
- Della from Oklahoma with her sister Katie (Katherine Springer, buried Plymouth; settles H8/H10); three husbands, the third Anthony Rimsha (Ford of Canada), one divorced (Q46); perhaps buried on Ford Road, Dearborn.
- Seconders: Robert born Pontiac 1930 to Wilbur and Dorothy; Wilbur remarried Gladys; brothers Bruce and Junior (Wilbur Jr., m. Trudy: Michael, Gary, Donald); Tammy and Jack a brother's children (Q45). Found Gladys M. Seconder's memorial (Find a Grave 17542437, search summary only) naming Wilbur Seconder Sr. at Crescent Hills, Waterford: H9 now about 85%.
- Laurie married David Atkins (Pascagoula, Mississippi) and Jerry Jordan (1979, Oakland County); Barbara married Mel about 1979. Stories updated (Della and her girls; the Seconder hypothesis chapter).

### [2026-11-27] Claude: Kin d117, Joanne married Christopher Werwega
- Owner: Joanne (Holgate) married Christopher Werwega; drawn as her husband only, since whether he is Tania and Michelle's father is not said (Q38, asked at the table). No public record found for the name (L40).

### [2026-11-27] Claude: Kin d116, Grandma Laurie's answers
- Q38 settled: Joanne is Aunt Betty Holgate's daughter (Tania and Michelle are Betty's granddaughters); Kathy (died recently), David Holgate with Rachel, Ryan and Sara added (David's link to Betty asked in Q43); Robert Seconder; Barbara Josephine Termens's birth confirmed; Della born 1905-06 by Laurie against 21 in the 1922 index (Q44).
- Tim John Atkins (father David Wayne Atkins, wife Brittany), Michael James Jordan (father Gerald "Jerry" Lynn Jordan, later married to Patricia "Patty"); Laurie and Charles married in Oakland County in 1973. Exact birth dates of the living are in a private note in the owner's Drive Kin folder, not in the repo.
- kinship.js: "Wife of your first cousin, twice removed" instead of a broken possessive; "Stepmother of your uncle Michael".

### [2026-11-27] Claude: Kin d115, Jeffrey Hinkle's family; your sisters' relatives get a name
- Owner: Jeffrey Anthony Hinkle's parents Stanley Joseph and Jeanette Elizabeth Hinkle and their five children (Patrick "Patty", Jennifer, Cynthia "Cindy", Jeffrey and his twin Joseph Stanley). No obituary found for either parent (27 Nov), so no dates (L38).
- kinship.js: someone related to you only through a half-sister or your child is now named through them ("Grandfather of your sisters Jessica and Samantha"); every person in the tree has a label, and no existing label changed.
- 3D tree: an estimated birth year is no longer shown for anyone living or possibly living (no record of death, estimate within 95 years).

### [2026-11-27] Claude: Kin d114, photo-led layout and Grandpa Charles's family
- Layout (owner: "Make the layout better and incorporate more media"): a photo wall under the title (9 family faces that open each person, 17 pictures and records by year, Play the show / 3D tree / stories); faces on tree cards; a portrait and a picture strip at the top of each person's page; the add-a-relative form folded away; a lone name chip that repeats the heading hidden; the empty fortnight ring hidden until a schedule is set; the sticky tab bar more opaque (kit). One duplicate photo removed (Bill and Mary's 1930s portrait was saved twice; 144 pictures now).
- Family (owner, 27 Nov, eleven messages): Grandpa Charles's brothers Rick and Juny, sister Sharon and her daughter Angie; Betty born a Coggins (Flemming by marriage), her mother's second husband Clyde, a possible brother Randy Coggins; Grandpa raised in Buford, Georgia, then West Grand Boulevard by Henry Ford Hospital. New story "Grandpa Charles: Buford to West Grand Boulevard" with the 1912 Forsyth County expulsion (two new world-history entries, from search summaries: the pages are blocked here), Q42, H11, L37, and Gemini task KIN-GEM-55 for Betty's records and verbatim quotes.

### [2026-11-26] Claude: Kin d113, Peter Culberson and the Sultana; each story's history now matches its own places
- Q40: Chester Berry's Loss of the Sultana (1892), read whole in the Internet Archive's text (source S-berry-1892): Peter Culberson is in none of its three lists (official list of exchanged prisoners aboard: about 300 of the 3rd Tennessee Cavalry, some 30 of Company F; men aboard but left off it; survivors living in 1892), so he was most likely not aboard. His Company F comrade Robert N. Hamilton's account (captured at Athens 24 Sep 1864, Cahaba, released about 12 Mar 1865) and Otto Bardon's of the flooded stockade go into the Culberson story; log L36.
- World history (Athenaeum's dataset, tools/history/build.py --check passes): two sourced entries, Michigan's 1921 World War bonus (Michiganology quote) and the March 1865 Cahaba flood (Berry quotes). Kin stories now carry their regions (and moving chapters their own), each chapter's "history around it" ranks events by how much they belong to that line and never repeats one within a story: Joseph Termenas's 1920-21 chapter shows Lithuania's Constituent Seimas, the Zeligowski seizure of Vilnius and Michigan's bonus, not Malta's dockyards.
- Not reachable from the session (left alone): NYC Municipal Archives vital records, Chronicling America, NCpedia, Encyclopedia of Alabama, Wikipedia; HathiTrust and Find a Grave refuse automated access.

### [2026-11-26] Claude: Kin d112, a person's sheet keeps your place when you tap a relative
- Owner again: "everytime I click someones name it scrolls to the top". The page already held still (d110); the sheets did not: both the Kin sheet (lineage.js) and the 3D tree's sheet (tree/main.js) jumped to the top of the new person. Now a relative tapped inside a sheet opens with the same block (the family rows; in the 3D tree the same section) exactly where it was on screen, the 3D tree's sheet stays full height, and a strip at the top names whose page it is once the header has scrolled away. Checked at Pixel 7 size: family rows held at 300 px through Joseph to Betty and back; page scroll unchanged; no errors.

### [2026-11-26] Claude: Kin d111, every staged record page read; Joseph Termenas's Michigan WWI card
- Joseph's Michigan bonus card (Archives of Michigan, both sides read at full size) is source S-mi-ww1: a third document for service number 180338 (C6), overseas 31 Oct 1917 to 5 Jul 1919 (which corrected the first reading of his enlistment record's taped line), first company Co. E 25th Engineers, private first class 1 Mar 1919, 825 Vinewood Ave about 1920-21, Michigan bonus claim 135359 approved 18 Nov 1921 (new events E-pfc, E-home1919, E-res1921, E-bonus; story chapter "Back in Detroit").
- The last 96 staged record pages are read: all 289 have a verdict (40 sources, 249 set aside); new evidence for the Martins (Hathaway; John Martin's house on Bennett's Creek, 1646) and William Pullam's 1657 New Kent patent (S-newkent-pullam-1657, Q41, Gemini KIN-GEM-54).
- Two 1950 Sanders couples kept as Q30 candidates; a table question for Mom.

### [2026-11-26] Claude: Kin d110, family stories with history links; names open a sheet instead of jumping
- Owner: "Is there only a timeline story ... room for more and theres no historical links integration"; then "everytime I click someones name it scrolls to the top. I want the layout fixed". New lineage/stories.js: six stories (Termenas, Pavia, Kirkland and Moss, Culberson, Seconder hypothesis, the colonial lines), 39 chapters, every sentence from data.js (possible and hypothetical links said so), each chapter with its people (relation to you from kinship.js), records and album pictures (open in the viewer with their own captions), 63 outside history links (each confirmed to exist through web search, since Wikipedia is outside this session's network), the shared world-history entries for the same years and places, and the open questions. Kin tab "Family stories"; "In the family stories" on every person's page; ?story=id&ch=n deep links; the tree in three dimensions links each person to their stories.
- New Q40 (Peter Culberson: capture, Cahaba, was he on the Sultana?) and Gemini KIN-GEM-53. Correction made before publishing: the Agamemnon was the former Kaiser Wilhelm II, a German liner, not a Hamburg America ship.
- lineage.js: a name anywhere now opens the person in a sheet over the page (on <body>: #app has a transform that traps fixed elements); the page never scrolls; "Show in the tree" is the one way to the tree; Full story in the tree's peek opens the sheet. Checked at 412 px: scroll position unchanged through open, two names inside, a record, close.

### [2026-11-26] Claude: Kin d109 for Thanksgiving: how are we related?, ask at the table, the tree opens on the family
- Owner, driving to the family: "impress me and them". (1) The plain tree now opens on the tree, not the fan: a big tree used to open on the fan (direct ancestors only) on any device without a saved choice, which is what every relative's phone would have shown. (2) "How are we related?" under the tree: any two people, both directions, the common ancestor, the line between them as links into the tree, steps through unsettled (dashed) links flagged; in-laws shown through the relative they married (kinship.js, any root). (3) "Ask at the table": L.askTable, the open questions only the family can answer, grouped by Grandma Laurie, Joe Seconder, Mom, Tania, Dad; ticks stay on the device.
- Data: Joann living; Aunt Betty is Betty (Termens) Holgate (already in, under Joseph and Della); her husband Thomas Holgate added from the 1997 Springer obituary (F-holgate). Checked at 412 px and 1600 px: no overlaps, no horizontal scroll, no page errors on Kin or the 3D tree.

### [2026-11-26] Claude: Kin d108, Joann (Tania and Michelle's mother)
- Owner: Tania and Michelle's mother is Joann (Joanne); he does not think she is Nana Feole's (Barbara's) child, which agrees with Barbara's 2009 obituary (three children). The placeholder is now Joann, moved from F-ggm to F-bob-joann (Bob Seconder alone), dashed "Bob Seconder's daughter, or a Holgate? (Q38)". Open-web search for a Michigan Joann Holgate or Seconder found nothing (L31). KIN-GEM-52 updated to look for her in Bob Seconder's and the Holgates' obituaries.

### [2026-11-26] Claude: Kin d107, Stacy (Ilene's daughter), "Jen Jen"; siblings placed before cousins
- Owner: Stacy (tagged "Stacy Kay" in the 2006 Christmas photograph) is Ilene's daughter; "Jen Jen" is his mother's sister Jennifer. Added P-stacy under F-ilene; "Jen Jen" as Jennifer's as-used name.
- lineage.js: people are placed in rank order, re-ranked after each placement: spouses of placed people, then brothers and sisters of placed people (half ones for a child with one known parent), then children and parents; one helper (placedSibs) serves both the order and the placement. The parents' row now reads Jennifer, Jim, Mark, Tim, Michael, Tania, Michelle, Stacy at phone and desktop width; no overlaps, no page errors.

### [2026-11-26] Claude: Kin d106, the 2006 family Christmas photograph as a source
- Owner sent screenshots of Joe Seconder's Facebook photo (posted 20 May 2012): "2006 Family Christmas - at Jeffrey Hinkle & Toni Sanders-Hinkle house", 9 tagged (Joseph Pavia, Jeffrey Hinkle, Toni Sanders-Hinkle, Joe Seconder, Kathleen Seconder, Jen Jen, Dave Holgate, Stacy Kay, Rachel Denys Holgate). Source S-fb-xmas2006 (caption and tags only; no one named from a face). Kathleen's surname Seconder; Toni's name as used; Holgates noted on Betty and in Q38 (Tania's mother may be a Holgate, Laurie's cousin, rather than Laurie's sister).
- The photo is saved in the owner's Drive Kin media folder (2006_Family_Christmas_...jpg), not in the public repo or album, until he says.

### [2026-11-26] Claude: Kin d105, Michelle (Tania's sister)
- Owner: Michelle is Tania's sister. Added P-michelle to F-tania (under the placeholder mother on Laurie's side); Q38 now asks for Tania and Michelle's mother.

### [2026-11-26] Claude: Kin d104, Tania's mother is on Laurie's side
- Owner: Tania's mother is on his grandmother Laurie's side; he cannot recall her name. The placeholder moved from F-sanders to F-ggm (Bob Seconder and Barbara), dashed "Laurie's sister or half-sister? (Q38)". Barbara's 2009 obituary names only three surviving children, so she is Barbara's daughter who died before 2009 or Bob's daughter by another marriage.
- Open-web leads not readable here (legacy.com, tributearchive.com outside the network): Tamora "Tammy" J. Seconder (1957-2012, Waterford) and Jack L. Seconder Sr. (1933-2024, Waterford); logged as L27, KIN-GEM-52 rewritten for Gemini around them and Bob Seconder's 2003 obituary.

### [2026-11-26] Claude: Kin d103, Jennifer Sanders's marriages, Joe's wife; tree keeps couples and half-siblings together
- Owner: his mother's sister Jennifer married Jim Walls (divorced) and is now with Mark Johnson; Nicholas is a Sanders; Joe Seconder married Kathleen. Added P-jimwalls (F-walls, ended), P-markj (F-mjohnson, new `unmarried` flag: "partner"), P-kathleen (F-joes).
- kinship.js: in-laws carry the side ("Your aunt's husband (your father's side)" vs "(your mother's side)"); `unmarried` families say partner. lineage.js: partners re-ranked after every placement (spouses beside spouses, not after the in-laws' siblings); a child with one known parent stands beside half-siblings (Tim, Michael beside Jennifer).

### [2026-11-26] Claude: Kin d102, Tania re-placed; Gemini on the Sanders and Holgate lines
- Owner: Patrick is Nicholas's middle name and his father is not known; Joe Seconder has no children; Tania is not Ilene's; his grandfather Charles A. Sanders has brothers and sisters but does not talk about them. Tania now hangs from a placeholder mother drawn dashed under Charles Sanders and Betty Flemming ("Charles's sister? (Q38)"); F-ilene removed.
- Open-web obituary searches (Holgate, Novi; Sanders and Flemming; Toni Hinkle) found nothing (L25). New Gemini homework: KIN-GEM-51 (Charles A. Sanders's brothers and sisters from his parents' records) and KIN-GEM-52 (Betty and Thomas Holgate's children, David Holgate, and Tania). Queue pages re-rendered; Forge rebuilt.

### [2026-11-26] Claude: Kin d101, the two aunts named Jennifer
- Owner confirmed his father's sister Jennifer (Burd), her husband Tim and their children Tyler and Madeline (already in from Glenda's obituary; now cited to him too, certainty 99). New: Nicholas Patrick, child of his mother's sister Jennifer Sanders (F-jennifers); whether Patrick is a middle name or a surname, and the father, are added to Q39.

### [2026-11-26] Claude: Kin d100, your mother's brothers and sister; tidier tree rows
- Owner: his mother has 2 brothers and a sister. Jennifer is also Charles A. Sanders's daughter; Tim and Michael have two other fathers (not named); his sisters are Hinkles. Added Jennifer Sanders (F-gp) and Tim and Michael (each in his own family with Laurie). Q38 and Q39 narrowed: Barbara's 8 grandchildren are Laurie's four plus four among Ilene's and Joe's.
- Plain tree: partners are placed before siblings; a new card takes the nearest free spot on either side, never inside a couple; the child-count pills of one person's two families stack instead of overlapping.

### [2026-11-26] Claude: Kin d99, the whole family, not just Joseph Termenas (owner request)
- Owner: the tree tab was "heavily biased to Joseph Termens", and relationships were missing. The plain tree now opens on him, and both views now place anyone's children (they placed only ancestors, siblings and spouses). New lineage/kinship.js names everyone from the families: "Your sister (your mother's daughter)", "Your mother's ex-husband", "Your first cousin, once removed (your mother's side)".
- Added the people he named (Jeffrey Hinkle; sisters Jessica and Samantha; Irene; daughter Violet; Q22 answered). From obituaries Gemini quoted: Barbara's other children Ilene Kennedy and Joe Seconder, Tim, Tyler and Madeline Burd, and James Kirkland's four children. Tania is placed with Ilene but unconfirmed (Q38); Charles A. Sanders's siblings are Q39. Living people get names only.
- 38 more people now have dated, placed events from facts the tree already held, so the Places map shows the Malta, Tennessee, Carolina, Virginia, Pennsylvania and Alabama lines. Record pages: 193 reviewed, 96 left.

### [2026-11-26] Claude: Kin d98, Pasquotank Quaker Martins (C18 "probably not"), Peter Culberson's regiment, 66 more pages
- Grimes 1910 shows Martins among the Albemarle Quakers from 1706: a John Martin witness in 1706, a grown Nathaniel Martin by 1719. That is before Joel Martin's 1715 will gave his son John land in Bath County, so the Pasquotank John (Eleanor Bryant's father) is probably not Joel's son. C18 is now "probably not" and P-johnm is down to 15.
- The Tennessee Adjutant General's 1866 report (whole book from the Internet Archive) lists Peter Culberson as a private in Company F, 3rd Tennessee Cavalry. It has no James M. Giles; Gemini's "Giles" page was a first-name match. The Davis (28) and Anson (10) pages are background or namesakes. McAllister has no Thomas Davis in Montgomery County. Ledger: 163 reviewed (29 sources), 126 left.

### [2026-11-26] Claude: Kin d97, Joel Martin's will and the Martin line (C14 narrowed, new C18)
- Read 44 more staged pages (the Joel Martin, Elizabeth Ward, John Martin and Carteret Bryant groups) and the whole Grimes 1910 abstract from the Internet Archive. Joel Martin's will (Bath, 1715/16, Grimes p. 239) names no wife. Simon Alderson's 1740 will still calls his daughter Elizabeth Alderson, so C14 is now "not Alderson; Ward unproven". The one lead is Edward Ward's 1668 Lower Norfolk will (daughter Elizabeth).
- John Martin of Pasquotank's 1741 will names his daughter Elener Bryant (Eleanor 65 -> 80). His link to Joel is doubtful: Joel's son John got land in Bath County, and the Pasquotank John was a Quaker with no Joel or William among his sons. New C18 and Q37; P-johnm 55 -> 20. Ledger: 97 reviewed (25 sources), 192 left.

### [2026-11-26] d96: Kin staged records, 53 of 289 read
- The Pulliam, Stone, Bryant and Lester clusters done: the Spotsylvania Pulliams are a separate family (James d. by 1764, heir Rawlins Pulliam, 1782); new leads S-hanover-1734 (John Pulliam's 1734 will names a son James) and S-vmhb-stone (Richard Stone, son of Thomas of Brunswick, grant 1746). Leads only, no links changed.
- Most staged pages were false matches (a first name 'Bryant', place names, later Grayson families, namesakes). Ledger: 8 sources, 45 set aside.

### [2026-11-26] d95: Kin C17 sharpened; 15 of 289 staged pages read
- Spotsylvania had a namesake James Pulliam (wife Elizabeth) dead by May 1764 (Crozier vol. 1 p. 61, new source S-spots-1764); Richard Stone's son-in-law James Pulliam and wife Elizabeth were alive in 1795, so the Spotsylvania man is ruled out. C17 stays open on DAR's "Elizabeth Allen" (DAR blocks automated visits; Claude does not get around bot checks).
- Gemini's staging is loose: the four "Richard Stone" road-order pages only match place names (Blew Stone, Cheary Stone); the McAllister militia pages name other Pulliams; the Cavaliers page is a 1653 namesake. Ledger: 4 sources, 11 set aside.

### [2026-11-26] d94: Kin all-in begins; C16 settled from the will itself
- Joseph opened 23 record sites for this session (WikiTree API, NARA, LoC, Internet Archive, Michiganology, epaveldas, the NYC marriage indexes and more; Find a Grave, DAR, HathiTrust and the Brooklyn Daily Eagle still challenge bots). Claude read Nathaniel Bivens's 1816 will (WikiTree Bivens-138 transcription of Anson Will Book 2, pp. 8-9): ten children, no Benjamin. C16 resolved (probably not his son; link 15%). New sources S-will-nbivens, S-census-1790-nc.
- The 289 staged record pages get a ledger (pillars/kin/docs/staged-records.json) and tools/kin/records/apply.py, which marks each reviewed page in the album catalog: 5 done.

### [2026-11-26] State Board v9: frozen store records; Joseph's first send read
- Bug: the page assigned to records the store hands out frozen (decisions, inbox, and the old task list), which threw in strict mode and left those sections on "Loading…"; after a send it also could not mark answers sent. Fixed (copy before adding fields); the test mocks now freeze records too, and the old code fails them. The list also ships inside the page for instant load.
- Read: Kin = Focus; he withdrew the two carried-over Kin approvals (staged record pages, 26 photos). Replied on the board; nothing in Kin is approved until he picks.

### [2026-11-26] The State Board's work list made comprehensive
- Joseph: "It should be comprehensive ... expandable tabs and if theres overlapping tasks just display them separately." The board (v7) now lists 234 jobs in 11 collapsible sections (the AIs and the flow, hub, Kin, Odyssey, Midas and Money, the other pillars, the 39 second reads waiting, the 55 deliveries still coming, Titan, life admin, his own), with Your queue and Start here on top, filters, search, Open all and Close all. Overlapping jobs stay separate cards (Kin has each conflict, each research question and each record request on its own).

### [2026-11-26] The State Board gets a work list
- Joseph: "It's missing recommendations for things for you to work on like a task list." The board (v6) now opens with Work for Claude: 15 recommended jobs with Claude's pick on each (Do next / Approve / Later / No), sorted by his choices, and a box to add his own; stored in the board's `tasks` collection, his picks in `answers/task-<id>`.
- Three decisions became jobs (ChatGPT briefing, town paintings, Cursor branches). His one approved job from the old briefing (the staged Kin record pages: 289 left after the album) is carried over at the top. CLAUDE.md's board rule now covers `tasks`.

### [2026-11-26] The State Board is interactive
- Joseph answers decisions, marks each pillar focus / keep / freeze and sends messages on the board (claude.ai/artifact/5fSPzLKzP1jd3A7HUPRmpy); his answers live in its database. Claude reads them at every session start and replies on the cards.

### [2026-11-26] d93: desk and pillar folders rebuilt, last 22 files to Gemini and Muse
- The desk and 7 pillar folders recreated (same names, README and inbox inside) to drop 28 locked leftovers; new IDs in pillars.json. HUB-GEM-27 / HUB-MUS-07: trash 22 listed files Claude's Drive access cannot touch.

### [2026-11-26] d92: Drive inboxes emptied by Claude
- 15 AI drop folders trashed with Joseph's go (about 1,500 merged files); the 12 inboxes still in use were recreated empty with the same names and `_kept` inside. New folder links: pillars.json, the Gemini and ChatGPT prompts, Midas's queue. Contributors: save into the folder by its path as before; old links point at the trash.

### [2026-11-26] d90-d91: clean-up round, catch-up, refill
- Drive drop folders sorted: nothing unprocessed lost, the still-needed files copied into `_kept` folders; Joseph's trash list is the Drive Clean-Up artifact. Kin petition citation corrected to vol. 4372, no. 18. Run 7 fully checked and closed.
- 13 new Gemini tasks (Kin, Garage, Aegis, Odyssey, Monetary, Athenaeum, Agora, Hub, Hearth, Icarus, Aether, Pianoforte) plus KAI-GEM-17; Gemini's prompt adds Muse's two quote rules. 39 delivered files wait for a second read (Muse, or ChatGPT if Joseph adds it).

### [2026-11-26] d89: the backlog wired
- 29 scored Gemini datasets (runs 4 and 6) are now sourced panels in 18 pillars; Kin shows the run-8 hints and pedigrees; the world history took the third sources and the 20 family-era chains. Of 541 tasks, 193 are in use and 4 accepted ones are still unshown (the town hour plates, three Odyssey photo files).

### [2026-11-25] d88: the family album for Thanksgiving, Agora, the work ledger
- Kin: `pillars/kin/album/`, 145 family pictures from the Kin Drive folder, each checked by eye, in 10 chapters with a full-screen show; the people link into the tree, with faces on the medallions for six of them. Callie and Charlie Culberson join the tree from their stones. All 918 Drive files are listed with links; 11 are set aside with the reason (Gemini's logo-and-flower mislabels among them).
- Selling is renamed Agora. `tools/forge/usage.py` sorts all 540 queued tasks by what became of them (used 137, accepted but unused 94, waiting for a second read 40).

### [2026-11-25] d82-d87: Hearth by room, Midas v4, Atlas and Aegis, Gemini's splash, run 8 filed
- New pillars Atlas (work and pay) and Aegis (insurance) share summaries with Hearth and Midas (d84). Gemini's splash opens the hub (d85). Its town and weather-chip fixes are live in d86.
- Run 8: 61 Gemini tasks closed with reviews (rows 202-207, 210), Muse's second reads scored 10 (208-209). 7 Muse-accepted files are in seven pillars. 265 history entries are merged into Athenaeum (315 in all). Kin: C10 proven, C6 resolved (180338), C5 re-argued. 20 new tasks: Gemini 30 open, Muse 7. Run-8 pillar files wait for HUB-MUS-06.

### [2026-11-25] d81: Midas in the dock, and the sound rebuilt (owner: "Replace money at the bottom with midas ..."; "The sound design is terrible also. It should be 1000 percent better")
- Dock and rail: Money is now Midas (`../midas-ledger/`). The Payoff Console's goal went into Midas (`jpavia10/midas-ledger` 1976944: What if under the plan, recurring charges and the subscription audit in Flow, due-in-two-weeks on Home, the library in Debt; bills stay in `prom.deck.money` so Time keeps them; all 12 worked cases now match Midas's engine to the cent). That commit is local: this session may not push to midas-ledger, so `#/money` keeps the old console until it is live.
- Interface sounds rebuilt in `deck/core/voice.js` (glass tap, a bell phrase that climbs a pentatonic, an opening swell, a stereo whoosh into pillars, a recorded hall, panned by the finger); town sound rebuilt: water, falls, dock, frogs and chimes placed in the painting and following the camera, gusting wind, crows, woodpecker, a far dog, the clock tower (synthesized bell) 8 to 21, fireworks on the Fourth and New Year's Eve, a recorded forest or snowfield outdoors (`tools/audio/town.py`, `audio/town/`, `audio/ir/`). Proofs SOUND-1 and TOWN-4; DECK-2 no longer fails on another site's 429. Also fixed: d80 had made the town flat on screens under 1.5x (91b9f29, live 48/48).

### [2026-11-25] d80: the phone pass (briefing task c9: "Smoother motion and faster loading on phones")
- Measured first with Lighthouse at phone size (412x915, mobile throttling; this container draws WebGL in software, so blocking time is inflated, but layout shift and the network are real): home 29, Odyssey 14 (CLS 0.30), Kin 28 (CLS 0.11), Apollo 28 (CLS 0.11). Found: the hub's own sky (deck/core/atmo.js) drew a second full-screen shader every frame behind the full-screen town; every pillar page painted from its plain HTML and then jumped twice (the kit's crest, then the living painting's band, which only got its room when the painting arrived); every pillar fetched three font files where one variable file covers all weights; and the service worker went to the network first even for paintings and fonts, so each phone visit waited on them.
- Fixed: the sky rests while the town covers it (home blocking time 11.4 s to 4.7 s in the same run); the shell shows once the kit has dressed it and a living pillar holds the band's room from the first paint (CLS 0 on Odyssey, Kin, Apollo, Garage, Hearth, Kairos in the browser; 2.5 s fallback if the kit never runs); one font, preloaded on 25 pages; pictures, fonts, sounds and models come from their own cache at once and refresh behind (prometheus-media-v1, kept across builds); the town opens on its 4k painting and takes the 6k one when idle. New proof PERF-2.

### [2026-11-25] d79: the town you can hear, and its seasons (briefing task c4: "Rain and wind you can hear, snow on the roofs in winter, lit windows at night")
- Sound: `deck/views/townsound.js` plays real field recordings (eight from Titan's ambience set, `audio/town/`, CC0 or Pixabay licence, measured: steady loops, sensible spectra) that follow the sky the town already reads: light or heavy rain, wind and a storm's howl, birds by day (louder at dawn and in spring, hushed in rain and snow), crickets on warm nights, an owl now and then on dry nights, thunder 0.6-4 s after the lightning the town shows. Off until the speaker beside Levels is tapped; remembered; a touch starts it where the browser asks for one; a layer is fetched only when first heard; leaving or hiding the page silences it.
- Seasons: the town painting repainted for autumn and for winter (Nano Banana Pro edits of realm_6k, aligned to the original by an affine fit to about half a pixel, `tools/art/realm.py season`), blended in by the calendar at the home place (autumn now; winter from Dec 5, full Dec 21 to Feb 20) and by real snow there (Open-Meteo snow_depth, added to the reading); snow comes in where the winter painting is brighter first. `deck/core/season.js`, unit-tested; `?season=` pins one. Late at night the warm window light goes out one lit shape at a time (the lights map now numbers each shape); the cool glows stay. New proof TOWN-3; realm.js, townsound.js and season.js are in the offline cache.

### [2026-11-24] d78: Odyssey's six newer trips filled in, checked photo by photo (briefing task c6, "Continue")
- Gemini's run-7 Odyssey files wired: the LA 2015, Monroe 2018, Detroit 2020, Zion 2020, Michigan Sep 2022 and Miami 2023 trips now have their stops day by day (rev 2), 27 day logs, 26 photos (31 picks opened at full size: 3 blurred or plain left out, 1 crowd of other hikers, 1 swimsuit portrait left for Joseph to decide; strangers and a mirror cropped out), 10 landmarks filed under their own trip (`tools/odyssey/extras.py` now honours a row's own "trips" and skips a name already listed) and the 10 missing city cards (49).
- Corrected from the pictures: the 2015-03-06 harbour is Rainbow Harbor in Long Beach (by Metro Rail), not Marina del Rey; the 2022-09-15 stop is Lambertville, Michigan (its GPS is north of the Ohio line), not Toledo; the trip is now "Michigan — September 2022". Family homes in Monroe and Livonia sit at the town centre, not at the house. The atlas's US East map reached only 28 N, so Miami Beach never showed: `tools/odyssey/basemap.py` east now starts at 24 N (55 places: West 24, East 7). ODY-1 to 3 updated (110 photos); Gemini's ODY-GEM-28 withdrawn (every trip has photos), ODY-GEM-29 and 30 added; FEEDBACK_gemini and row 196 updated.

### [2026-11-24] d77: the dive into a pillar, rebuilt; one world-history dataset (owner: "The transition from hub to pillar is atrocious"; "Athenaeum can has supplemental world history on it already so we can refine and expand that then use it as a dataset for other pillars use ... no reason to generate it when it can be higher quality and denser for the more recent periods of time")
- The transition, measured first (video at phone size): 4.5 s from the second tap to a usable page, through a milky white haze (the dive shader mixed to white and the hub's leave animation brightened to 2x), a white flash (no pillar page set a background before its stylesheet), black, and an empty page while the living painting uploaded (the town never passed the dive flag the menu passes). Now: the first tap prefetches the pillar page and its painting's three layers; the second dives with an iris in the place's own colour that ends on a dark tint of it, takes the hub's chrome with it, and hands over after 0.38 s; every pillar page (26) is dark from its first byte; on a dive arrival the prefetched painting is on screen at once, pushed in and settling, and the living painting takes over on the same clock (world.js `since`). Proof TRANS-1 (prefetch, handoff, dark first paint on every pillar, the held painting); WORLD-1 now checks the hand-over against the arrival clock.
- World history: `pillars/athenaeum/data/world-history.json` is the one dataset (schema prometheus.history/1: date and precision, title, text, regions, themes, place, sources with quotes, who and whether checked). Athenaeum's 40 chains and Kin's 11 lines merged into 50 (the 1929 crash was in both; Kin's car-production line kept as its Michigan note); `tools/history/build.py` checks it (CI) and writes `world-history.js` for any page, Athenaeum's chronicle file (unchanged, now generated) and a coverage report. `kit/history.js` is the shared reader. Kin keeps no history of its own: it shows the entries that touch the family's regions in the years the family was there (from its dated events and summaries; 21 today, 9 of them the family's own places). Proof HIST-1. Expansion is homework, sourced and weighted to 1600 on and the family's places: ATH-GEM-08 to 15 (about 285 entries: the 10 unsourced Kin lines, Lithuania, Malta, Detroit, Tennessee and the Cherokee frontier, colonial Virginia and the Quakers, a world spine, Barnardo home children) and ATH-MUS-02 (a fifth of each batch read again).

### [2026-11-24] d76: run 7 in the pillars; Muse's Kin audit taken in (owner: "Do more catch up work")
- Kin: Muse's audit, second reads and three record pulls (Drive, "Kin — Sebastian ...", 24 Nov) and Gemini's wave-4 breakthroughs file, read and scored (rows 199-201: 9, 7, 7). Claude is the third reader: Muse audited Gemini's Drive files without the tree, so it calls 1:1:Q2C2-FQ1P a tree person (it is a record ark) and searched Michigan for the 1922 marriage (Brooklyn, certificate 4615). Its southern-line findings stand as open conflicts because WikiTree and the DAR site do not answer from this session: C15 (Termena parents, 40%), C16 (Benjamin Bivens, 78 to 45), C17 (Elizabeth Allen Stone, 88 to 65); also Susannah Pulliam 60, Henrietta Davis 60, Jesse Alden Kirkland 70, Barbara 85, Thomas Davis Jr. 85 (a DAR application descends through him). Muse's figure now shows beside Gemini's on the tree. Q35 (one FamilySearch look-up settles four parents' names) and Q36 (the Wayne County clerk search). Joseph Pavia's birth: 12 Feb 1897 by his own draft card.
- Run 7 wired: kit/refs.js, a sourced reference panel (every row with its page and quote, text only, https links only), on 17 pillars with 365 rows (a tab where the kit makes tabs; under the pillar's own tabs otherwise). Hermes: all 97 billers carry their real service and fraud numbers, shown when a message names the biller. Athenaeum: each of the 40 chronicle events has its place, a map link and its exact span (the written date still orders the chronicle; Sakoku's span is its forced end). Apollo: Gemini's 120 FDC ids kept as candidates (data/fdc-candidates.json), not attached, because a food carries an id only with reconciled SR values (unit test); APO-GEM-16 asks for them. Kairos: Kern has not published 2027 holidays, so nothing to add. Odyssey's six new trips (stops, days, picks, city cards) wait for their own round (photo picks are checked by eye). The money guard lists each fee dataset by name with its reason. Homework: KIN-GEM-35 to 40, KIN-MUS-04 to 06, APO-GEM-16 (Gemini 70 to do, floor 50).

### [2026-11-24] d75: the home no longer flashes black (owner: "The hub doesn't work. It flashes black screen and says command repeatedly")
- Cause: about 14 s after the home opens, the deadline sweep runs each pillar in a hidden frame, and every storage write from those frames fired a "storage" event that the deck answered with render(true). Before d74 the home was cheap to redraw; since d74 it is the town, so each event tore it down and built its WebGL world again (155 rebuilds in one sweep, "Too many active WebGL contexts", the "Command" core coming back each time). The proofs missed it because they pin the clock, which skips the sweep.
- Fix: a same-place refresh of the town on screen redraws only the weather chip (the town keeps its own clock and sky); storage events are batched (one refresh per burst, 400 ms) and a pillar's remembered tab (prometheus.tab.*) is ignored; the town hands its GPU context back when it closes. New proof TOWN-2 runs the real sweep on the home and fails if the town is rebuilt even once (it fails on d74 with 155, passes on d75 with 1). 20 trips between the town and System: no context warnings.

### [2026-11-24] The owner's briefing page (owner: "bring back the summaries ... a task list that I can check and tell you what to do next"; "include the entire prometheus-hub project and the titan project and all other tasks you could possible assist me with ... how to spend my tokens and guide you while updating me")
- A private claude.ai page (link in CLAUDE.md): today's report, how to steer Claude and spend tokens (Quick / Round / Project), a card per project (the hub with all 27 pillars, Kin, Titan paused, Midas, the AI team), what else Claude can do with his Gmail, Calendar, Drive, Docs and Sheets, and a shared list of 26 tasks (his ticks, Next picks and notes are read back each round). d74.1 confirmed live: checks, Pages and proofs-live green.

### [2026-11-24] d74.1: the Pavias came from Malta; run 7 checked file by file (owner: "check homework and kin additional data")
- Kin: Gemini's "Deep Expansion" and "Wave-4" reports. Claude read the 1950 census page Gemini saved (Detroit ED 85-1999, sheet 8): Joseph Pavia 52 and Grace M. 40, both born in Malta and naturalized, with Caroline, Charles and Francis; with the 1926 marriage (Lucretia Calleja) and the 1942 draft card ("Lagrigia") C13 is settled as probable. Added Paul Pavia and Caroline, Costantino Calleja and Carmela Cassar, and the colonial parents above Joel Martin and Mary Rogers (possible, Claude's figures beside Gemini's); C14 (Ward or Alderson) opened; H9 gains Arthur Seconder's 1892 Barnardo crossing; Q33-Q34; L12-L16. The census page is a record image in the tree. Line 5a of the 1935 death certificate re-read at full size: "Della", not "Delia". 95 people, 14 generations, 1613 to today. Left out: a living relative's present address, people-search pages, the account email.
- Run 7: all 51 files downloaded and run through check_delivery: 41 pass everything; 5 Kin files cite search pages on "found" rows; ph-entry is 12 of 20; the two Midas files belong to the Midas intake. The hub audits were checked against the code: 3 of the 4 "still there" a11y items are false positives, and the painting-focus moves do not match the current build, so nothing moved. Scores 194-198 (9, 8, 8, 9, 7); the source spot-checks are provisional because this session's network reaches none of the government sites. FEEDBACK for Gemini updated (repo and Drive). Wiring the verified run-7 datasets into their pillars is the next intake's work.

### [2026-11-24] d74: the home is the town, live with the real hour and weather; the briefing moves to System; the Foundry is a drafting table; Kin waves 2-4; a README for any AI (owner: "Just have the main hub home be like a full screen town thing ... shift to system tab", "real time weather and a day night cycle on the town", "weather on the home page ... as a widget", "Lately in the pillars is outdated why", "I want the foundry revamped", "Create a readme for any ai to contribute", "make sure theres a feedback file also so gemini knows what's up")
- Home: the town fills the screen (rail and dock float over it). Its sky follows the hour against the home place's own sunrise and sunset (night with stars and lit windows, dawn, golden hour, dusk) and the live reading (cloud, rain, snow, fog, lightning), re-read every 20 s; `?sky=` and `?wx=` pin a look. A weather chip on the town opens the next 12 hours, 3 days, wind, humidity, the sun and any NWS alert. Names near the edge slide inward (Odyssey was cut off); places off screen are marked at the bottom corners; the first visit of a session opens on the town rising out of the dark after the boot card. The town is no longer redrawn every minute or on each weather refresh (it keeps its own clock); only the chip is swapped. The now line, "Since you were here", "After that" and the ticker are the Briefing at the top of System. Levels (the game menu) is one tap away.
- "Lately" was outdated because with nothing new since the last visit it fell back to the last four events ever logged, however old; it now shows only what changed since the last visit or in the last three days. Foundry: the drafting table, each of the 11 inventions drawn line by line as its own concept sketch from his words (labels name his parts, never invented measurements; "concept sketch, not to scale"), the build line under it, DWG chips and the sheet on the table, the wall as an index. Kin: Gemini's waves 2-4 checked and imported (81 people, 47 links with a certainty and its basis, C10 settled from the 1950 census and SSDI, H9/H10 opened, Q26-Q32); a "How sure each link is" table and the certainty under each relationship. `check_delivery.mjs` lets an explicit null pass (Gemini found it; scores 192 = 8, 193 = 10). `CONTRIBUTING.md` (a README for any AI), `collaborators/FEEDBACK_gemini.md`, 49 tasks closed and 46 new across the hub and every pillar, Gemini heaviest. Proofs: TOWN-1 and FOUNDRY-2 new; CORE-1, CORE-5, SINCE-1, DECK-1 and DECK-3 follow the briefing to System. BUILD label d74 (it had stayed at d36).

### [2026-11-24] d73: the family tree, rebuilt from the ground up in three dimensions (owner: "Pause. I want you to redesign the entire project from the ground up. I want it to be a worldclass aaa flagship interactive design with 3d graphics and motion. Clickable with media and data integrated"; also "Curve the text on the fan")
- `pillars/kin/tree/` (design `pillars/kin/docs/LINEAGE_3D.md`): roots in time. You at the centre of the present; each generation a ring further out; depth is time (lifelines from birth to death, a bridge of light from each birth to both parents' lifelines at that year); father's side left, mother's right. Tap a person: the camera flies there, their line to you lights, their records fan out as cards, the dossier opens. Time slider and play (a gold plane, the living glow and are named, the year's events and history). Places: a dotted night globe with every journey (Joseph's 1912 crossing, Tennessee to Michigan). Records gallery, research view, find a person, GEDCOM. The Kin page opens on a door to it; the fan's names now curve along their rings.
- Gemini's media checked: Glenda's obituary photo is the first face on a medallion; James Kirkland's Butler Cemetery marker (a modern stone, 1781-1869) and Richard and Mary Stone's will abstracts (Elizabeth Pulliam, their daughter, and the names of the people they enslaved) added as sources; two of its three FamilySearch "portraits" were not portraits of anyone in the tree and the third cannot be James Altonia (C12). Proof KIN-3D; KIN-2 brought up to the d72 data (41 of 41 pass). d73.1-2: time travel frames the tree from above; where a person's line to you runs through an unsettled link the dossier says so under the relationship ("Through Barbara, a link not yet settled: daughter or granddaughter? (C10)").

### [2026-11-24] d72: your Ancestry tree in Kin; the tree climbs a branch at a time; the family through time (owner: "I got an ancestry.com 14 day trial and im bullying gemini into mining data and photos. Check what its done")
- Gemini's Ancestry, FamilySearch, WikiTree and Drive mining read and imported: your father Joseph Craig Pavia (b. May 1973), Francis Joseph Pavia, Glenda Mardelle Kirkland Pavia (1946-2022), Buster Madison Kirkland and Joy Chloey Moss (m. 1935, Polk Co., TN), Jesse Columbus Kirkland and Julia Ann Williams, Chester Ray Moss and Ada Nellie Culberson as probable (indexed records); the Kirkland, Bivins, Giles, Davis, Turner, Pulliam and Stone lines back to the 1720s as possible (compiled trees, Find a Grave, DAR); your mother's side from your baby book (Charles A. Sanders, his parents Charles Sanders and Betty Flemming; Laurie G. Seconder, her father Bob Seconder) and Katherine M. Springer's 1997 obituary (Barbara (Mel) Feole and her sister Betty (Thomas) Holgate). 55 people, 33 sources. C10 now leans daughter (Joe Seconder, the great-uncle, is Barbara's son; the Springer obituary fits Joseph's and Della's generation); C11 (Anderson Kirkland's dates), H8 (Katherine Springer, Della's sister?), Q22-Q25. No street addresses, emails or people-search results went in.
- The tree shows a window: the person it is rooted on and two generations above (three on a wide screen), with "↑ older" to climb a branch and "You" to come back; siblings stand away from a couple, never between them. A tree this big opens on the fan (seven generations, 254 places, 33 known). Under it, "The family through time": every dated event with the world around it (the 1904 end of the Lithuanian press ban, the war, the first draft day, Lithuania's independence, the 1924 quotas, the Depression, 1940). Score row #191 (8).

### [2026-11-24] d71: the family as a fan chart, and how much of it is known (owner: "Do more")
- Kin's tree has a second view, Fan: you at the centre and every ancestor's place for five generations around you (Ahnentafel order: your father's side left, your mother's right), each place coloured by how it is known, dashed where only inferred, empty where nobody is in it yet; the unsettled C10 link is outlined in gold. Tap a person for their card and dossier; tap an empty place to see whose parent is missing. The view you chose is remembered.
- Under the tree: how much of your ancestry is known, generation by generation (pedigree completeness): 9 of 62 places in five generations (15%), parents 1 of 2 through 3x great-grandparents 4 of 32. On a phone the zoom buttons give way to pinch, so the Tree / Fan switch has room. KIN-2 checks the fan.

### [2026-11-24] d70: everyone in the tree has a mother and a father; the Forge, upgraded (owner: "upgrade the forge overall. Also for family tree do your own inferred placeholder. Everyone has a mom and dad. How many children are unknown ... Do a search to see who you can fill in for me. Interactive for everyone and upgrade the overall experience significantly")
- Kin: every person's unknown parents are drawn (`addGhosts` in lineage.js): dashed cards beside their partner for the near generations (your father, about 53 by your own account; Toni's father, most likely a Sanders; Laurie's father), a "+ mother and father" stub above the oldest four (tap to show them). An inferred parent shows only what follows: a surname from the child's birth name, a birth window from the child's year, the record that would name them; name one and it is yours (this device, GEDCOM). Every couple shows its known children and a "more?" (tap: the family, its years together and how many children are not yet known, with an add-a-child form). Generations are named down the left; a tap opens a card over the tree; "Send my additions" / "Add someone's additions" pass a file between phones (your dad's and yours). 7 searches logged (L1-L7): nothing names Barbara Feole, Toni Sanders or a Termens online; the one Michigan Feole found (Muriel W., Gaylord, 2025) is a lead only.
- Forge: tap a crucible for that AI's card (to do against its floor, late, due this week, delivered, done in 7 days, its score trend, next due, where its work is); the task list is grouped Late / Due this week / Later / No date; each AI's score trend (a rolling average of five) in Scores; "done in 7 days" in the workload rows. Proof FORGE-3; KIN-2 checks the unknown parents, stubs and families.

### [2026-11-24] d69: the Forge shows load, not scores; every score counted; Kin keeps a research log (owner, on the Forge: "Is this accurate?")
- The crucibles were filled to each AI's average score, so Grok (2 tasks) looked as full as Gemini (60) on the page meant to show load. They now fill to open homework on one scale, with each floor marked (Gemini 60 over its 50); scores stay in the tiles and the Scores tab. "Submissions scored" counted Titan only (179): it now adds the hub (190) and Midas (15, which the Forge never read): 384. Grok's 2 late Midas tasks are real: the book is his until the owner names who takes it over.
- Kin: a research log (`log` in data.js, in the research plan), every search found or not; the first two (Claude: no obituary for Barbara Feole, nothing under Termens in Detroit). `tools/kin/lineage_intake.py` checks a lineage delivery against its task and drafts log entries and candidate records; its rules run in CI (`tools/kin/test_lineage_intake.py`).

### [2026-11-24] d68: the owner's maternal line by name; Joseph Termenas's place in it is an open question (owner: "I didnt do this research personally. Im not sure if he was my great grandmas father or her grandfather. My mom is toni hinkle maiden name Sanders. Her mom is laurie Jordan her mom is Barbara feole")
- The three placeholders are now Toni Hinkle (born Sanders), Laurie Jordan and Barbara Feole, from his account (source S-owner; status "From the family"). The link from Joseph and Della to Barbara is drawn dashed with "daughter or granddaughter? (C10)"; GEDCOM exports it as FAMC STAT CHALLENGED. C10 carries the test (their children were born 1922-1935; a grandchild hardly before about 1937), with H6/H7, Q19 (ask Laurie), Q20 (Barbara's records, KIN-GEM-14) and Q21 (who the great-uncle is). KIN-GEM-09 now aims at C10.
- The tree's first view keeps your line from Joseph down to you clear of the buttons and the legend (bands fade cards under them); the legend lists only what the tree shows. KIN-2 also checks the unsettled link and its GEDCOM status.

### [2026-11-24] d67: Kin is a family tree, built to a research standard (owner: "Kin should also function as a dynamic interactive family tree ... I want it phd level")
- `pillars/kin/lineage/`: the tree (pan, pinch, zoom; your line lit; tap a person), a dossier per person (every name form, each event with the assertions behind it and their source / information / evidence classes, the journey on two maps, Europe and America, with the Atlantic crossings, the records full size, conflicts with their arguments, open questions), sources with full citations, a research plan by the five Genealogical Proof Standard elements, and a GEDCOM 7 export. Seeded from the great-uncle's file on Joseph Termenas (1893-1935): 10 people, 19 events, 16 sources, 22 record images, 9 conflicts weighed (3 open), 5 hypotheses, 13 questions. Placeholders for the three generations between him and the owner, nameable on the device.
- Method: `pillars/kin/docs/LINEAGE_METHOD.md` (normative). Homework: KIN-GEM-07 to 13 (the 1912 crossing, the naturalization file, the 1920-1950 censuses, Della's 1922 certificate, the Army and VA file, the 1893 Telšiai register in Russian, directories and newspapers) and KIN-MUS-02 (a blind second transcription). Proof KIN-2; its first run caught that a tap on a person did nothing (pointer capture), fixed.
- Gemini's 18 supplemental packets scored (#173-#190, average 9.3; its 2027 FOMC dates follow the Fed's 12 Nov revision and California's $5,900 is right); HEA-GEM-31 (deck members from AWC's own NDS), MID-GEM-16 (full 2026-27 rate tables) added; ICA-GEM-14 and OBS-GEM-07 cut to what the packets left. The records the owner sent are in Drive `Pillars/Kin/lineage records/` (the 26-page file and the aerials are too large for the connector).

### [2026-11-23] d66: Odyssey without privacy limits, six more trips, the S24 Ultra as the phone (owner: "Privacy on oddessy isnt important. Its limiting scope and reducing experience for me"; "S24 ultra is smallest phone")
- Photos: the 15 trip photos left out for having people in them are in (Twin Lagoon, the Big Lagoon, the Taraw climb, Gozo, Munich and more; one blurred mall selfie left out for quality), and 6 photos cropped around people are back to their full frame: 84 photos (Eurotrip 20, April 2024 17, September 2024 14). Owner, 2026-11-24: "You can remove the girl in april 2024 philippines trip but not the one later in the year": the April trip has no photo of her (two left out before they were ever committed, three back to their scenery crops) and its note no longer mentions her (rev 4); September keeps hers. `tools/odyssey/photos.py` keeps people and crops only for the picture.
- Six more trips on record from Gemini's ODY-GEM-13 (real places from the photos' GPS; booking and rental codes left out): Los Angeles 2015, Monroe 2018, Metro Detroit 2020, Zion 2020, Detroit-Monroe-Toledo 2022, Miami Beach 2023. 19 trips, 54 places; the atlas opens on US West. Day notes keep the home towns (Grand Blanc on the Eurotrip's first day).
- Also: the money guard failed d65's checks on a quoted "$70-million" in Gemini's Las Vegas card; Odyssey's place cards are now on its reference list. Rules in CLAUDE.md: no cutting content for privacy while building (never keys, passwords, card or booking codes); design and proofs at the Galaxy S24 Ultra, 384 x 832 (every proof moved from 390 x 844); no work for older phones. Gemini's open Odyssey tasks lost their privacy limits.

### [2026-11-23] d65: Odyssey gets Gemini's run 6 (Claude)
- The ten photo trips now have their day-by-day logs (34 days, ODY-GEM-16) and 24 more landmarks with official facts (ODY-GEM-15): `tools/odyssey/extras.py` takes any number of day and landmark files and places each day by the trip's own dates; private notes (a family visit, a boarding pass, time-zone remarks) are taken out. 89 landmarks, all on a trip.
- Rev 3 of three photo trips from Gemini's day logs: Sequoia to Aug 16 (a last morning at Grant Grove), San Diego from Apr 9 (an evening in the Gaslamp), and the cruise's Cabo San Lucas port call (Aug 26, a new stop) and last sea day (Aug 30). 46 places on the atlas and the globe (ODY-3 updated).
- 12 more place cards (ODY-GEM-14; a park or a dam shows no population instead of 0): 39 cards. ODY-GEM-18 now asks for exactly the 10 stops still without one. 38/38 proofs.

### [2026-11-23] d64: every pillar header frames its subject; Gemini's 32 high-priority accessibility items (Claude)
- The 11 painted headers Gemini measured as missing their subject now crop on it (kit/world.js FOCUS, checked by eye at 390 px: Hearth's deck, Money's ribbon, Hermes' mailboxes, the piano, Bastion's lantern, Privacy's dials, the arcade, the anvils, the drafting table, the telescope, Mythos' map desk); the menu strip uses the same crops.
- Accessibility (hub_gemini_supp-a11y-fix-queue, the 32 'high'): 24 px checkboxes everywhere, focus rings on links, buttons and tabs, the deck's scroll container keeps a focused control clear of the dock, a darker dock over bright skies, readable placeholders, the search box is a combobox; per pillar: Aether past events, Athenaeum's 24 px time slider, Forge's filter buttons, Garage and Kairos and Hermes reflow, Odyssey's faint map lines and ticks, Privacy's table, the piano sequencer's 24 px steps (it scrolls inside itself), labels in Apollo, Bastion, Foundry, Games and Selling, a skip link on Sylade. Not changed, with reason: Records already reflows under 720 px (#29), the Observatory chart's 'white field' is its star dots on a dark chart (#26, #27), Hermes' jump badge is not a control (#23), and the pk-v2 tab strip scrolls by design (#2). No page is wider than 390 px; 38/38 proofs.

### [2026-11-23] Gemini run 6 intake (Claude): 38 files scored, 37 tasks closed, homework refilled to the floor
- Scored hub rows #135-#172, average 9.46 (Titan row 79: 9; Midas row 15: 10). Real finds: six missed trips, the Forge's 50 unseen deliveries (FOR-GEM-06), 11 paintings whose header crop misses its subject, C344's date. Faults told in FEEDBACK for Gemini: 0 and text in number fields, a task's field names not used (POL-GEM-09), read date as effective date.
- Refill (rule 10b): 40 new Gemini tasks across 24 pillars and Midas, plus Titan project 55 (the 11 unpriced album holes); Titan's loop has nothing left Gemini may take (every remaining item was tried by two AIs). Gemini 50 of floor 50, Muse 7 of 3, Gemini API 2 of 1. Queue pages and the Forge rebuilt.

### [2026-11-23] Both homes, refinement pass 1 (d59; owner: "I actually like the new homepage. Its cool but needs refinement. Ill rate it a 10/100"; both the menu and the realm)
- Menu: the level card's one grid column sized itself to the live line's unwrapped width (458 px on a 390 px phone), so the name, the line under it and the live line ran off the right edge; now one column the card's width, names sized to their length, a soft dark pool under the words instead of heavy text shadows, no side arrows on touch screens (swipe and the strip), the briefing starts below the dock instead of peeking out behind it, the mode button says Realm.
- Realm: the Menu button sat on the ticker line and under labels; moved, and labels never sit under it. On a wide screen the painting was narrower than the window and its sides smeared; it now always covers the width. The resting card names the places with something coming (soonest first, tap to fly there) instead of how to use a map; the quiet card under it ("On this device: the core is home...") is now what comes after the now line across every pillar; "Next event · none" no longer takes a row, and the now line is one row. 38/38 proofs.
- d60: the menu's level strip shows each world's painting as a small card (one 48 KB sprite of all 28, `tools/art/strip.py`, cached offline), the chosen one lit in its colour; 38/38 proofs.
- d61: the realm's place card had the same column bug (a long name like Hephaestus Hearth pushed the next arrow and the related-place chips off the card); a long name now takes two lines. 38/38 proofs.
- d62: the briefing under the menu repeated its Today panel; it now lists what comes after it. "clear for 24 h" reads "nothing due in 24 h". 38/38 proofs.
- d63: on a short phone (iPhone SE, 667 px) the menu's 560 px floor put the Realm row and the whole strip under the dock; short screens now get a compact menu (no floor, mission line out, two Today rows, smaller title and button) and two rows in the realm's lower card. 38/38 proofs.

### [2026-11-23] Odyssey before Joseph judges it (d56; owner: "Put 1000 percent effort into oddessy before I judge it")
- The stage is now your travel world: a globe with real coastlines (Natural Earth 110m, `globe.js` from `tools/odyssey/globe.py`) that turns from trip to trip in order, each trip as great-circle arcs from where you left to every stop, a spark along the trip in view, every place a light, home marked; tap for the next trip, and a trip list on wide screens. Readouts: next trip (or "No trip planned"), 13 trips on record, 13 countries.
- Trip files: an index of all 13 (years, cover photo, days, stops, photos) and each file opens and closes (page 34,000 px down to about 6,500 at phone size); day-by-day logs and 65 landmarks from Gemini's Nov 21 work (`tools/odyssey/extras.py`, home towns and GPS taken out); 35 more photos checked one by one (71 on 13 trips; people cropped out or left out, one private house left out); the ten photo trips' legs checked against the photos (Vegas trip starts Jun 8 at the Grand Canyon; the Mexico trip is a cruise from Long Beach). New: an Atlas with one outline map per region (Europe 20, Philippines 4, US West & Mexico 18, US East 3), US state lines, a place opens its visits and its trip file; Cruise and Drive legs.
- Kit fix for 14 pillars: the filter chips in every reference list shrank to dots and the chosen one had dark text; both fixed. ODY-GEM-14 and 16 point at the new stops and trip names. New proof ODY-3; 38/38 proofs, 91 unit tests, guards clean.

### [2026-11-23] Catch-up: nine missed Gemini files checked, ten trips from his photos on Odyssey, roster re-scoped (d54)
- Nine Gemini deliveries of Nov 21 sat unseen for two days (the Forge reads GitHub, Gemini's DONE_ markers are in Drive): scored #126-#134 (8, 8, 10, 10, 9, 10, 10, 9, 9), tasks closed. Checked by hand: 6 photo dates against the files, Brighton and the Colosseum by eye.
- Odyssey: ten trips found in his photos (Atlanta 2015 to Michigan 2023) are now trips on record (13 in all, 13 countries); a west-coast outline on the map; corrections from Gemini's day reads (Rome leg Aug 24, Versailles, Gozo, Brighton, Sagrada Família; Tagaytay and Coron photo dates, Ocam-Ocam, Manila Ocean Park, Nacpan, Tour A without Small Lagoon; the zebra at the Manila Zoo). "1 NIGHTS" fixed; no car-kit line on past trips. ODY-1/ODY-2 updated, 37/37 proofs.
- check_delivery: a shape saying "60+ objects" makes the count a floor (2 unit tests). Roster (owner: Gemini mostly, Muse modest, Grok leaving in a month): Grok's 26 hub tasks withdrawn, Muse's 28 folded into HUB-MUS-05 (39 rows over the 12 files that matter most), ChatGPT parked; Gemini +7 tasks (ODY-GEM-13..17, HUB-GEM-18, FOR-GEM-06), 50/50; run-6 prompt. Forge floors: Grok 0, Muse 3, ChatGPT 0. Grok still holds the Midas book: Joseph to name its new owner.
- d55: proofs-live caught WORLD-1 red on the live site (the dive had already settled at the first look). Cause: the arrival clock started before the first frame was drawn, and a slow first draw (three large textures) used up the push-in unseen. The clock now starts once the first frame is on screen, and the first frame's cost no longer counts against the governor. WORLD-1 now reads the zoom of the first frame actually drawn (`zFirst`, 1.60) instead of a reading 250 ms later, which a software renderer can delay past the whole settle. 37/37 locally.

### [2026-11-23] Living painted header on every painted pillar (d53; owner: "Continue")
- All 24 pillars with a menu painting now open on it live (kit.js `LIVING`); Athenaeum keeps its own full-page sky. Framing checked header by header at phone size; set by eye where the lights' centre misses the subject (`FOCUS`: Kairos .42, Garage .47, Odyssey .46, Selling .56, Kin .56, Continuity .60). Piano, Money and Forge hold 60 fps page frames with no long tasks; WORLD-1 now covers the rollout and Athenaeum; 37/37 proofs.

### [2026-11-23] Living painted header, first three pillars (d52; owner chose "living painted header")
- `kit/world.js`: a pillar opens on its own menu painting, alive: depth parallax by scroll (near planes faster), finger or phone tilt, a slow dolly, lights that glow and flicker from the lights map, light shafts, mist on the far planes; the subject is placed in an open band at the top (focus set by eye per painting, the lights' centre as the fallback) and the title sits on its lower edge over a dark band (readable over any painting). From the menu's dive (sessionStorage `pk:dive`) the painting arrives pushed in and settles by the clock. The header accent is the painting's dominant lit hue (Kairos violet 248, Garage 203, Odyssey 203).
- On for Kairos, Garage and Odyssey (`LIVING` in kit.js, `FOCUS` in world.js); every other pillar keeps the still backdrop until the owner has seen these. 30 fps cap, stops when scrolled past, pauses when hidden, one still frame under reduced motion; governor drops shafts, then resolution. 60 fps page frames and no long tasks in headless Chromium. New proof WORLD-1 (37/37).

### [2026-11-22] Gemini's run 4 taken in (32 hub files scored), accessibility fixes from its audit, Kin's school calendar (d51)
- Scored rows #90-#120 (Midas #14 in its repo): average 9.6. Claude's container cannot open most of the cited sites, so 19 datasets are marked not second-read and Muse has a second-reader task for each (HEA/PIA/PRI x2/AET/CON/MON/ICA/BAS/GAM/HER/REC/GAR/APO/ATH/POL/SEL/FDY/OBS-MUS, MID-MUS-04). Checked by Claude: the Saugus district calendar (59 of 59 dates on its PDF), the 2027 FOMC dates (revised 2026-11-12, no December meeting), Foundry's math and Pololu quotes, Argus's code reference, the a11y findings in the code. Faults: date ranges and 'not stated' in date fields (Kin, Icarus, Selling, Hermes), prose in URL fields (Privacy sign-in, Observatory), an object in a text field (Bastion lists), the USPS table is the holiday price ending 2027-01-17 with no end date given, and only 2 Grapevine closures.
- d51: HUB-GEM-15's confirmed findings fixed: a page heading on the menu and Athenaeum, chips 24 px, labels on the Forge search, the command palette, Hearth's remove buttons, Aether's and Money's charts and Odyssey's map dots; Forge rows work from the keyboard; visible focus rings; checkboxes 24 px in Aether and Odyssey; dimmed rows and placeholders brighter; focus never under the dock. Argus refuses a HEIC photo the browser cannot read, with the way out (ARG-GEM-11). Kin: choose a school calendar (public district calendar, `pillars/kin/school-calendars.js`; the choice stays in the browser and nothing public says who goes where).
- Also scored the five Nov 18 files that waited for a check (#121-#125: Records' retention list has all 39 openable quotes on their pages; Foundry prior art, Observatory sources, Bastion kit, Argus coin-photo rules go to Muse's second readers, ARG-MUS-04 new). The Forge shows 0 delivered awaiting a check.
- Refill: 30 new Gemini tasks (hub, Midas, Titan) to 52 against its floor of 50; AET-GEM-13 gets PVGIS as a fallback, FOR-GEM-05 the github.com pages its browser can open. 36/36 proofs, 89 unit tests, guards clean.

### [2026-11-22] The Orbit is one painted realm (d50; owner: the solar system was "the wrong idea" and "looks cheap"; he chose "one painted realm map")
- One 21:9 4K matte painting by Nano Banana Pro (docs/art/requests/artreq_20261122-realm.json, tools/art/realm.py): a valley at blue hour where all 27 pillars are places (bank, museum, green-light hall, depot, wings on the cliff; observatory, library, clock tower, forge, workshop, arcade, storyteller tower, piano lounge, training temple; civic hall, post tower, glass tower, vault keep, violet pool; cabin, garage with the SUV and the motorcycle, ready-mast, family home, archive tower, weather pass, harbour, lens tower) around the pearl spire. Three edits by eye: the training temple added, a seated figure and sign lettering removed, the piano kept in its lounge.
- deck/views/realm.js: pan and pinch across it, parallax from its depth map, breathing lamps and light shafts from its lights map, valley mist, a halo on every place, an establishing drift when idle; tap a place to fly there (its card: domain, what it is, its real fact, its synapses), tap again or Enter to dive in. Labels are real links with the bus badges and the long-press brief; the spire is the command button. art/realm/places.json holds the 27 positions. The solar system and its planet faces are removed. Rest is faster than the old orbit (18.5-19.5 vs 16-16.5 fps in software); 36/36 proofs.

### [2026-11-21] The Orbit rebuilt as a solar system (d49; owner: the old one was "a 5/100", chose "cinematic solar system")
- deck/views/solar.js (three.js, loaded only for the Orbit): every pillar a planet wearing its own world painting (art/worlds/planet_{id}.webp, 320 px, tools/art/planets.py) on its domain's tilted ring around a living star (Finance inside, then Civic, Mountain & Home, Mind & Studio). Drag turns it, pinch or scroll zooms, a tap flies the camera to a planet and shows its card (domain, what it is, its real fact, its synapses as chips and as arcs of light); a second tap or Enter dives in.
- Kept from the old orbit: every pillar a real link with the bus badge, the long-press brief, the star as the command button, the ticker, arrow keys, everything above the dock. Dropped: the hex matrix and synapse web modes, the filter chips and speed buttons (the rings are the domains now). Rest is faster than the old orbit (24-26 vs 19-21 fps in software). Proofs CORE-1..4, MENU-1, SINCE-1, CORE-5 and ARRIVAL moved to the planets; 36/36.

### [2026-11-21] Home menu: worlds you fly between, paintings that live, a dive on Enter (d48; owner chose "home menu first")
- Switching pillars no longer cuts to a plain sky and pops the next painting in: the world on screen pushes forward while the next one resolves from its far planes out of a soft drifting edge (1.25 s); paintings are decoded once and the neighbours are fetched ahead, so a flight back is instant.
- The paintings move in depth at rest: a slow dolly that swells near planes more than far ones, bigger parallax on finger and tilt, short light shafts from each painting's lights map, and dust in two depths (a few large soft motes in front). Enter clears the menu and pushes the camera into the world before the warp. Reduced motion: no flight, no dive.
- Cost: the flight shader runs only during a flight (a separate program), so rest is within about 10% of d47 in software rendering (26-28 vs 28-31 fps); a governor drops the light shafts on a phone that cannot hold ~35 fps. 36/36 proofs.

### [2026-11-21] Gemini loaded up (owner: "Increase scope and complexity of tasks. Load the slave up")
- 21 new Gemini tasks, most 25-80 rows and several worked out with arithmetic: S24 Ultra hardening (50 settings), sign-in security for 25 services, TX->CA move records, the deck's cut list and fastener schedule, every warning light on both vehicles, NREL PVWatts for a 400 W array, the Board of Supervisors' 2026 mountain items, 40 official scam messages, 20 trading rules, the six official readiness checklists, 2026 postage and seller fees, reference recordings, NIH nutrient targets, a WCAG 2.2 audit of 10 pages, Athenaeum's 40 history chains (second reader), Foundry's costed stage-1 parts lists, Observatory's feeds, Mythos's primary texts, the S24 Ultra metadata vs Argus's scrubber, a 30-task Forge audit; Midas: 60 real card-agreement wordings (data only, the parser is untouched).
- Titan: second sources round 2 (339 facts others made, 4 parts) and type gaps (130 empty fields, 2 parts). Gemini's floor is 50: it stands at 55 open plus 2 queued (526 items), every pillar has Gemini work. Prompt for the next paste: docs/agents/prompts/gemini-neon-full-run.md (run 4).

### [2026-11-21] Gemini's overnight run 3 taken in: scored, built in, refilled (d47)
- 25 function specs (average 9.7) and 12 research files (9.3) scored, #53-#89; the checker now reads object-shaped deliveries (Aether normals) and passes 37 of 38 (Polis 2027 meetings sent back: no dates yet). Two of the four defects the run report named were real and are fixed (Continuity's card said PBKDF2 310k, the vault uses 250,000; Kin's dated-item list skipped household members); Selling and Apollo were not broken.
- Built in: Aether's 1991-2020 normals table (all 84 numbers equal NOAA's CSV) and its 2019-2026 shut-off record; Kairos gets 10 new 2027 state, court and El Tejon school dates and the two Kern property-tax delinquency days (Records' 22 dates all agree with Kairos); reference panels for Garage's California fees, Continuity's small-estate rules, Privacy's broker registry, Piano's sources, Hearth's snow-load question and Odyssey's 27 city cards, each marked "not second-read" until Muse's check (6 new Muse tasks).
- Refill (rule 10b): 15 new Gemini tasks (its Forge load 28 + 2 queued, floor 30), 6 Muse second reads, Titan's photo-read facts project. Still to check: Gemini's five Nov 18 files (REC-GEM-04, BAS-GEM-05, ARG-GEM-09, FDY-GEM-03, OBS-GEM-03). 36/36 proofs, 89 unit tests.

### [2026-11-20] Fixes from Gemini's trials 3 and 4 (d46)
- Home: the sky's full-screen shader stops while the menu covers it (it was opacity 0 but drew every frame) and starts the moment it shows; measured at rest, phone size, software rendering, 4 runs: about 7 -> 12 fps. Athenaeum: the nebula is drawn at half size into a texture and stretched (same picture, a quarter of the pixel work): about 4.5 -> 6 fps here; more on a phone GPU, where the stretch is nearly free.
- Forge: a returned hand-out counts as delivered, scores given on this device show in Scores, a blank score is not a 0, Workload and Pillars rows open the Tasks tab, the place list keeps every place, no stray "null" under the list. Builder: today is Pacific time (not the runner's UTC), a same-day reopen is to do again (a timed reopen compares to the second), workboard rows with two owners count once and "DONE (date)" / cancelled rows are read right, Titan projects carry closed and reopened (3 new tests).
- Kit: refused storage writes are read back from memory, link lookups ignore case, the command palette closes on Escape from anywhere, keeps Tab inside and gives focus back, tabs follow the WAI-ARIA pattern (arrow keys, Home/End, one tab in the Tab order, tab/panel names), and the stage loop stops off screen instead of idling.

### [2026-11-20] Gemini's capability trials scored: 9, 10, 8; coin photos put in Drive
- Trial 3 (perf audit, 9): 24 findings, lines exact; measured, its top three are the real big costs (Athenaeum's nebula pass, the home sky drawing invisibly under the menu, the menu-world shader). Trial 4 (defects, 10): 16 of 16 real, 4 reproduced in a browser. Trial 5 (Midas parser, 8): 24 of 30 predictions exact, two clear and three minor real gaps, over-claimed the rest. Record: docs/agents/trials/2026-11-20-gemini.md.
- Trials 1 and 2 were blocked because the Gemini app could not open images on raw GitHub; the 45 blind photos and both PROMPT.md files are now in Drive (bakeoff (blind photo test)/pack-20261008-main and -locked), linked first on the tasks.

### [2026-11-20] Garage: real 3D models in the showroom (d45)
- Joseph: "That 3d car and motorcycle is retarded. Get a free model of a misc motorcycle and sub if u can't find mine." The hand-rolled box models (model3d.js) are gone; the three.js showroom from claude/garage-showroom (2026-11-16, waiting since on a Sketchfab key) is merged with two free models from public GitHub repositories that ship the authors' Sketchfab exports with their license intact: the Sorento bay shows a 2015 Hyundai Tucson (razor24, CC BY 4.0) in an approximated Mineral Blue, the MT-07 bay a 2014 Kawasaki Z1000 (e-restrepo1114, CC BY 4.0) toned matte black. No free model of the exact vehicles was reachable from here; the caption says which stand-in is shown. Compressed with glTF-Transform (229 KB and 926 KB), scaled to the real lengths. Credits: pillars/garage/models/CREDITS.md.
- New proof GARAGE-3D (both models drawn, under 2 MB, credited, caption names the stand-in); the money guard skips kit/vendor/ (unmodified third-party code). The session that waited on the Sketchfab key is superseded.

### [2026-11-20] Motion pass 4: the stage governor judges by real frame time; Kairos labels made once (d44)
- The stage governor switched every stage to "lite" (no canvas glow) on the first frame of every visit, because warm-up frames always run long; and it judged only the time spent in draw(), while canvas glow costs its time in raster after draw() returns. Now: a 2 s warm-up, then lite when the stage's own draw runs long or the real time between frames averages over 25 ms. Measured here (phone size, CPU 4x, software rendering): Money and Hearth keep their glow at 55-60 fps; Forge and Kairos drop it after 3.5 s and hold 33-34.
- Kairos formatted about 15 dates on every frame; month names, the day and the fitted next-date line are now made once (draw 9.1 -> 4.3 ms a frame; the picture is the same, labels byte for byte).

### [2026-11-20] Motion pass 3: the crest glow and Garage's 3D viewer (d43); trials 3 and 4 pinned
- The pillar crest's 18 px glow was a drop-shadow on the whole crest, so the turning ring inside made the browser re-blur it every frame. The glow now comes from a still hex of its own (same glow, same silhouette; pixel difference under 1 of 255). At rest, phone size, CPU 4x: Odyssey 39 -> 45 fps, Kairos 40 -> 42 (49 with the stage canvas hidden, was 42).
- Garage's 3D viewer drew 60 frames a second even in a hidden tab or scrolled away; it now runs only on screen, turns at 30 fps (full rate under a finger), does not turn by itself with reduced motion, and clears each frame (it used to lay its backdrop at 25-55 % over the last frame, which left a ghost of the car while it turned; the settled colours are kept).
- Gemini's trials 3 and 4 read the code at commit 74e34cf (links pinned), so main can keep improving; Claude measures and reproduces their findings on a local copy of that commit.

### [2026-11-20] Gemini: five capability trials first (owner)
- Joseph: "Add more demanding homework first test this new models capabilities." Five trials lead Gemini's homework (due 2026-11-23), each scored against sealed answers or Claude's own measurements: HUB-GEM-11/12 Titan's blind coin-photo test (main 30, locked 15; best so far 85 % / 76 %, Phase 2 bar 95 %), HUB-GEM-13 what keeps the home screen and Athenaeum below 60 fps (every finding with a toggle Claude measures), HUB-GEM-14 real defects in the kit and the Forge with reproductions, MID-GEM-12 30 Midas parser cases with what build.py returns today.
- Run prompt (docs/agents/prompts/gemini-neon-full-run.md) is now model-neutral, trials first, then Odyssey. proofs-live timeout 12 -> 20 min (the browser install alone took 7 min and the d42 run was cut off mid-proof).

### [2026-11-20] Motion and performance, pass 2: tab switches (d42)
- Tab switches, phone size, CPU slowed 4x, frames per second in the 0.9 s after the tap: Forge "Tasks" 12 -> 60, Odyssey "Trip files" 41 -> 50, Money 61/60 (was fine). Cause on the Forge: the card glow under the pointer was a radial gradient sized to the whole card, and the task list is one 9,000 px card, so every frame of the turn re-rastered it (turning gradients off alone gave 61 fps). The glow now paints a 520 px band that follows the pointer; it looks the same.
- Also: the section turn runs on the Web Animations API (no class toggle and forced reflow), canvases yield for the half second of a turn, the tab underline moves on the next frame instead of mid-click, resize is sent once per frame, Forge task rows build their detail on first open, and long Forge and Odyssey lists skip painting off-screen rows (content-visibility). Forge at rest is still ~30 fps here (its full-screen spark field plus software rendering); judge it on the phone.

### [2026-11-20] Odyssey photo tasks: no cap, people allowed (owner)
- Joseph: "Dont limit scope to 10 pics" and "Remove the privacy shit. Im gonna put a password on the whole site and all pillars at some point." ODY-GEM-12 is every good photo of every trip, ranked, with a people field named only from Google Photos' face groups; the no-people / no-documents rule is gone from all Odyssey tasks and Gemini's run prompt. Kept: no keys, passwords, account numbers or home street address in any file.
- Publishing note for whoever builds the journeys: this repository is public, so a site password alone does not hide photo files. Photos with people go up behind the lock (encrypted, the way Midas keeps its book) unless Joseph says to publish them openly.

### [2026-11-20] Motion and performance, pass 1: every pillar 2-5x smoother, same look (d41)
- Measured at phone size with the CPU slowed 4x (software rendering, so absolute numbers are pessimistic): idle / scroll frames per second before -> after. Money 18/17 -> 59/61, Aether 14/10 -> 44/59, Hearth 23/25 -> 47/59, Kairos 11/13 -> 37/43, Odyssey 15/15 -> 40/52, Garage 14/17 -> 31/48, Forge 9/12 -> 32/51. Long tasks during a visit fell from 7-11 s to under 1 s on most pillars.
- Causes fixed in the kit: the tab sync re-triggered itself every frame through its own MutationObserver (equal writes still count as mutations; it also forced a layout each frame); both ambient fields drew a full-screen 2x canvas at 60 fps on every pillar (now 1x, 30 fps, physics unchanged, no drawing while scrolling); the stage has a frame governor (30/20 fps when a frame runs long, yields to scroll, settles after 12 s, drops canvas glow on slow devices); the crest and dock rings turn with transform instead of a custom-property spin (style recalc 43 -> 13 ms/s); blur filters are gone from the section turn and hero fade; the page background is a fixed layer instead of background-attachment: fixed; frosted glass removed where nothing detailed sits behind it. New: a springy press on every tap target, stage readouts that count to their value, depth on page changes, the stage easing back as you scroll. Proof PERF-1 keeps a pillar at rest quiet. Athenaeum's WebGL sky cannot be measured in this container (software GL); judge it on the phone.

### [2026-11-20] History rewritten to erase a home address (owner approved)
- A street address and a line about where the collection is kept reached Odyssey, Bastion and Records on 2026-11-17 (an AI drop). Removed from the files in d39; with Joseph's OK, `main` and the five `cursor/*` branches built on it were rewritten from that commit on (git filter-repo, the same wording d39 uses) and force-pushed. Every other branch and every commit before 2026-11-16 14:00 UTC kept its id; main's files are byte-identical.
- **Any clone made before 2026-11-20 11:40 UTC: do not merge it or push from it. Re-clone, or `git fetch && git reset --hard origin/main`.** CI fails if the old commit (ace7ed2) comes back; the money guard now also fails on the street name anywhere in the repo (stored as a hash only).

### [2026-11-20] Money's Flex rules re-sourced; Midas homework back on the pages (d40)
- Hub Money's Citi Flex rules (flex.js, from MID-GEM-09): 13 rows linked a Citi URL that search cannot find, with quotes that are not Citi's wording. Each row now links the Citi page that states it and says how it was checked; row 6's "6 to 60 months" and row 10's "Interest Saving Balance" corrected; rows 6, 10, 12, 14 tagged "not confirmed by Citi" on the page.
- d39's render ran without the Midas checkout and dropped Midas's tasks from HOMEWORK pages, the board and deadlines; re-rendered with all three repos. Midas: parser cases are tests now, scores #1-#11, MID-GEM-11 sent back (midas-ledger 1c04d39).

### [2026-11-20] Gemini's 25 function specs of Nov 16 checked: all sent back; the checker now catches them (d39)
- Every file parsed and every file:line checked against the code as it stood on Nov 16; 12 code claims opened at random. The 22 pillar specs have the right headings but a third of the counts (2-4 stories, none "As Joseph..."; 2-3 rules for 10; 3 tests for 12, none Given/when/then; no data table) and half the sampled lines point at other code; hub/money/forge used another template with line ranges that never existed (money engine.js:1-342, the file has 58 lines). Scores #26-#50, average 4.3; each task reopened with its own reasons, due Nov 30, shown on Gemini's pages ("SENT BACK") and tagged on the Forge.
- tools/kit/check_delivery.mjs now reads "headings, in this order: A | B" shapes, checks the order, the counts (stories, items, Given/when/then tests, the data table) and opens every file:line (unit 84/84); all 25 old specs fail it. Privacy: the home street address and the safe's contents came out of Odyssey's away checklist, Bastion and Records (three public files; git history still has them).

### [2026-11-19] The Forge rebuilt: one builder, one snapshot, honest states (d38)
- Owner: "it seems dated ... never accurate when I check". Causes found: withdrawn tasks counted as open (Gemini showed 87 out, 19 real; Grok 50, 26 real), a delivered task showed as done before anyone checked it, "Gemini (4 Neon)" score rows counted as another AI, and nothing said how old the numbers were.
- tools/forge/build.py now reads every queue, Titan's loop and projects, the workboard, the ledger and all score sheets and writes docs/agents/forge.json (to do / later / delivered-not-checked / done / withdrawn); ledger.yml runs it every 10 minutes and on every push; the page only draws it, with "as of", a stale warning after 4 h and a list of anything it could not place. Tests: tools/forge/test_build.py (9) and FORGE-2. Kit: tabs no longer slide under the "All panels" button.

### [2026-11-19] Gemini 4 Neon's run checked and built into eight pillars (d37)
- 18 of 20 tasks accepted (scores #8-#25, average 9.4): Aether "Light today" (offline sun clock, agrees with USNO on 60 of 60 values within 1 min) and its 12 nearby sensors; Garage manual specs, 28 service bulletins, tires and chain controls, EPA baseline with this week's CA gas price; Hearth shelf prices, application limits, design loads, permit answers; GTA VI facts, Google privacy settings, 2026 tax forms, bossa ladder; Polis and Continuity rows appended. New shared kit/ref.js (searchable sourced lists, "more" opens detail and quote).
- Kairos: the RFC 5545 examples found a real bug (YEARLY;BYDAY=20MO gave nothing) and two missing rule kinds (BYYEARDAY, BYWEEKNO), all fixed; proofs rrule-rfc and aether-sun added (unit 81/81). Gemini's tools/kit/check_delivery.mjs is in the repo. AET-GEM-08 and PRI-GEM-07 stay open (broker names put in Drive); Muse has a 20% source re-read (HUB-MUS-04).

### [2026-11-19] Arrival orbit kept; PILLAR-1 waits on the section
- The orbit home is the core, one now line, and one card. The game menu stays the other home. PILLAR-1 clicks the live third Piano tab and continues only once that section is the one on screen, because a coordinate click was landing on a tab the page had just replaced. Shell cache d36.

### [2026-11-14] Arrival is the core, one line, and one card
- The home keeps the orrery, a now line (next event, next deadline, NYSE open or closed), and one card. Runway, countdowns, the day ring, and focus moved to Time. Storm, homestead, the counts, the pillar list, and Load sample moved to System. The payoff ring stays on Money. DECK-3 fails if the home renders a table or a dollar figure.

### [2026-11-19] Lighthouse CI on pull requests
- `.github/workflows/lighthouse.yml` serves the checkout and runs `@lhci/cli` 0.16.1 (Lighthouse 13.6.0) on the hub, Apollo, Athenaeum, and Hearth, mobile emulation. Budgets: accessibility >= 0.95, best-practices >= 0.9, installable-manifest and service-worker pass; performance under 0.9 warns. First measured scores are in `docs/perf/BASELINE.md`: hub 0.38 / 0.96 / 1, Apollo 0.91 / 1 / 1, Athenaeum 0.56 / 1 / 1, Hearth 0.9 / 1 / 1, installable checks 1.
- Lighthouse 12 dropped the PWA category, so `tools/lighthouse/` reads Chrome's installability errors. The shell worker registers on https and on localhost. Charts with no name are hidden from the accessibility tree, and the cockpit control sits beside the tab list.

### [2026-11-19] Odyssey: his trip photos as a journey; the 2024 trips corrected from his bookings (Claude), shell cache d35
- Owner: he skipped Nueva Ecija and stayed in Manila; asked for the second trip's details and his Drive photos "interactive but flagship level quality". April 2024 rebuilt from his booking emails (Kingsford, Quest Tagaytay, Airswift via Clark to Coron, Zuri, Okura, Sofitel, PAL PR102) with the last four nights in Manila; September 2024 filled in (PR103 / PR102, Airswift T6142 / T6147, Okura, H Hotel El Nido, Residences at BCCT): the return to BGC was Sep 6, not Sep 7 as the message-based note said. Eurotrip: his photos settle the Malta date (Montserrat Aug 18, Plaça d'Espanya Aug 19, so the flight was the 19th: Barcelona 6 nights, Malta 4). No booking ids, prices or the partner's name in the repo.
- 36 of his photos (Drive, 2015 and 2024), each reviewed: scenery only, people cropped or left out (one dropped for tourists on a boat), metadata stripped, WebP 1280 px + 360 px thumbs (6.3 MB), `tools/odyssey/photos.py` -> `pillars/odyssey/photos.js`. Each past trip opens on a journey: photo stage over a blurred copy, place, day and caption, filmstrip, scrubber, Play with a slow push-in, full screen with swipe and keys; the map draws the route up to the photo's stop and rings it, a stop opens its photos. Seeds carry a rev: shipped fields refresh on phones that had them, his own marks stay. Proofs ODY-1 (updated) and ODY-2.

### [2026-11-19] Odyssey: two of his real trips on record, on a map (Claude), shell cache d34
- Owner shared his EUROTRIP 2015 sheet ("u can use this") and a screenshot of his April 2024 itinerary. Filed as trips: the Eurotrip (Michigan, Aug 4 - Sep 30, 2015: 20 cities in 10 countries, 56 nights, every leg with mode, times, fare and flight numbers, the plan's budget, the planning notes per city) and his first Philippines visit (LAX, Apr 6 - 21, 2024: Manila, Tagaytay, Coron, Nueva Ecija, each stay and where it was booked; his Apr 2024 photos and the Expedia booking in Drive match). Left out of the public repo: seat, insurance link, other people's names, the birthday. The Manila place note now has the first visit's dates; three places added.
- Odyssey: seeds are filed once each by id (`tripsSeeded`; a phone with the old seed gets the new trips, deletions stick); legs, budget and notes stay in `odyssey-data.js`. A trip with mapped legs draws its route over Natural Earth 1:50m outlines (`basemap.js`, 31 KB, built by `tools/odyssey/basemap.py`; coordinates from GeoNames); the logbook lists every leg; the budget is added up from the sheet's rows and flags that the sheet's own total ($5,521) leaves out the $62 ferry ($5,583; $6,699.60 with 20%), and the Malta flight's Aug 18 vs 19. Past trips are records (no packing, house or away controls). Manifest search fixed (it looked for `title`/`where`, trips have `name`/`dest`): the hub finds a trip by a city on it. Proof ODY-1.

### [2026-11-19] Gemini 4 Neon: one prompt for its whole queue (Claude)
- Owner has Gemini 4 Neon (API: `gemini-4-neon`, 1M in / 65k out; free keys get 429, so it runs in the Gemini app). `docs/agents/prompts/gemini-neon-full-run.md` is the copy-paste prompt: three objectively checkable trial tasks first (AET-GEM-07 code with USNO tests, HEA-GEM-20 live prices + arithmetic, Titan's blind album read that Argon faked), then the other 17 hub tasks and Titan's queue; save + ledger after every task; a run report with confidence per task and errors found in the existing data. Score the run from that report and the files.

### [2026-11-19] The weakest link: the core was blind to every real deadline. Fixed (Claude), shell cache d33
- Owner: "What's the weakest link of the prometheus-hub? Find it and fix it." Measured every page at phone size: fast, no errors, good-looking; but the home's Today and countdowns showed only federal holidays (Thanksgiving, Christmas). Three breaks: the core's date list had holidays, federal tax and clock changes only; it dropped Kairos's 88 dates (all the Kern County / California ones: property tax Dec 10, assessment appeal Nov 30, FTB, DMV, Covered California) as duplicates it did not have; and countdowns() never picked a tax deadline, bill or pillar deadline (weight 2) at all. Pillar deadlines reached the shared bus only when that pillar had been opened on that device (fresh device: 0).
- Fix (`deck/core/deadlines.js`): the core merges Kairos's dates at boot (fresh device: 12 real deadlines in the next 90 days instead of 0 surfaced); countdowns rank starred, own important events, real deadlines, then holidays; Today shows up to 3 rows with days left (now: Kern assessment appeal 10 d, property tax 20 d, supplemental tax 41 d); once a day at idle (not on data saver / 2G) the 15 publishing pillars run in hidden ?embed=1 frames so their deadlines fill the bus without a visit (0 -> 97); the deck asks the browser to keep its storage (navigator.storage.persist) and System says whether it agreed. Menu grid fixed so a long title never widens the screen. Proof TODAY-1. Checks: unit 62/62, registry OK, guard OK, browser 29/30 locally (NEW-1 CI-only).

### [2026-11-19] Gemini loaded with 17 hard, usable tasks; delivered work is fenced off as 'do not redo' (Claude)
- Owner: "load up gemini with actual usable and difficult homework". Gemini had 33 open but only 3 it could act on (26 delivered build plans wait on Grok, 7 redos on Muse). New, each with exact fields, sources and how Claude checks it: Hearth BOM prices at the two nearest stores + quantities from the deck's size (HEA-GEM-20), Frazier Park design loads (snow, frost, wind, seismic, span rows; HEA-GEM-21), product application limits from makers' data sheets (HEA-GEM-22); Garage fluids/torques with manual pages (GAR-GEM-08), NHTSA service bulletins (GAR-GEM-09), tires and chain control R1-R3 incl. 3PMSF (GAR-GEM-10), EPA MPG + EIA California gas price APIs (GAR-GEM-11); Aether offline sun/twilight code with 12 USNO tests (AET-GEM-07), NOAA 1991-2020 normals (AET-GEM-08), the 12 nearest live stations (AET-GEM-09); Privacy registry coverage for all 72 brokers (PRI-GEM-07) and 25 Google account settings (PRI-GEM-08); Kairos RFC 5545 RRULE test vectors (KAI-GEM-12); Forge delivery checker script + 12 unit tests (FOR-GEM-04); Records tax-year 2026 forms -> 1040/540 lines (REC-GEM-06); Piano 24-tune bossa ladder (PIA-GEM-04); Games GTA VI official launch facts (GAM-GEM-04). Gemini: 31 to do (incl. Titan), floor 30.
- Why Gemini redid 23 files on Nov 18: its page listed delivered tasks as to-do. `render.py` now reads the completions ledger: delivered tasks sit at the end under "do not redo"; a reviewer reopens one with `"reopened": "YYYY-MM-DD"` (Forge honours the same date). COMPLETIONS.md documents it. Checks: unit 62/62, registry OK, guard OK, browser 28/29 (NEW-1 CI-only), FORGE-1 pass.

### [2026-11-19] Catch-up: three checked datasets built, Grok's 25 second reads started (Claude), shell cache d32
- Built what Muse's rechecks accepted on Nov 18 but nobody had wired: Polis Kern County Rules tab (`kern-rules.js`, 19 of 25 rows; 22-25, 17 and 9 left out as the recheck flagged), Continuity Accounts After Death tab (`legacy-policies.js`, 25 services, a set-up mark per account; TikTok, Vanguard, Robinhood marked unchecked), Hearth's Kern County permit check under the deck blueprint (`permits.js`: the four-condition exemption run on the 23 x 10 ft deck, 3 of 4 fail; re-decking as ordinary repair is left as an open question). POL-GEM-04, CON-GEM-03, HEA-GEM-17 closed; score sheet rows 2-7 (Gemini 8, 8, 9; Muse 10, 9, 9).
- Grok's 25 function-spec second reads had stayed 'next' ("waits for its input file") although Gemini delivered every spec on Nov 16: all 25 are 'now' with the exact file to open. New homework: POL-GEM-06 (the five Kern rules left out), CON-GEM-05 (Capital One and the FDIC grace rule), HEA-GEM-19 (is re-decking an ordinary repair?), CON-GRK-04 (second read of the three unchecked policies). Gemini's 20261118-1940 redo batch stays with Muse (HUB-MUS-03). Checks: unit 62/62, registry OK, money guard OK (three reference files allow-listed with reasons), browser 28/29 locally (NEW-1 is CI-only).

### [2026-11-19] Every pillar has its own painted world (Claude), shell cache d31
- The 28 world paintings (`docs/art/requests/artreq_20261116-0300_prometheus-worlds.json`) had no claim after three days, so Claude painted them through the Gemini API (Nano Banana Pro, 2K 9:16, owner's paid key; about $4 for 32 pictures) with `tools/art/worlds.py`, looked at each, and repainted two: the garage now shows the owner's own Mineral Blue 2025 Sorento Hybrid and matte black 2021 MT-07, and games lost an empty top band. Depth and light maps are estimated from each painting (`worlds.py prep`), 2.8 MB for all 84 files.
- Menu: the level's painting with live parallax, breathing light and dust; the crest steps back and the card gets a soft shade (MENU-2). Pillar pages: the painting behind the header (`kit/kit.js`, `.pk-world`). Passcode and loading screens open on the home painting. Checks: registry OK, unit 62/62, money guard OK, browser proofs 29/30 locally (NEW-1 needs Titan's score sheet beside the checkout, as in CI).

### [2026-11-19] Ledger folded twice a day; Muse checks Gemini's redo batch; Drive homework docs point to GitHub (Claude)
- Gemini's three extra `forge-completions.json` copies were folded into `docs/agents/completions.json` (171 entries). Every homework page now says in bold: edit the one original ledger, never upload a copy. A scheduled fold at 11:44 and 22:44 Pacific downloads copies and DONE markers once the owner adds Google Drive to that scheduled task (the API could not attach it). GitHub runs the 10-minute sync late on this account, so the Forge catches up a few times a day, not every 10 minutes.
- New HUB-MUS-03: Muse second-reads Gemini's 23 redo files from 2026-11-18 (`*_20261118-1940`); nothing from them is built until checked. The four Drive docs `HOMEWORK — {AI}` were copies from Nov 16 (Gemini's still said 85 open; the live page says 46): they now only point to `docs/agents/drive/HOMEWORK_{ai}.txt` and the QUEUE pages, with the ledger rule.

### [2026-11-18] The Forge updates itself when an AI finishes (Claude), shell cache d30
- Owner: "whenever an assignment is completed it automatically shows updated status on the forge", not waiting on an auditor. `.github/workflows/ledger.yml` copies the Drive ledger `forge-completions.json` into `docs/agents/completions.json` every 10 minutes (`tools/forge/sync_ledger.py`: merge-only, malformed lines skipped, dollar amounts masked); the bot's push redeploys Pages by itself. First runs: 73 to 101 entries from the Drive file, then 171 after folding the three private copies Gemini uploaded beside it and its DONE_ markers.
- Forge counts a Titan project under its own run_id too (GT-LEDGER-p2 ...), so Gemini's 19 ledger and second-source parts show as delivered; the source line shows when the ledger last synced. Private copies and markers still need a Drive reader: an hourly fold by Claude is proposed to the owner (needs his OK).

### [2026-11-16] Homework rewritten: detailed and legit; Midas included (Claude)
- Owner: homework hyperdetailed, legit not busywork (the nutrition and exercise sets were dumb), Midas is Claude's too. 108 tasks withdrawn (padding, computable tables, stale items, generic feature lists) and 92 written to a new standard: what it unlocks, every field defined, a finished example, a self-check. Every pillar and Midas has a Gemini function spec (A today, B stories, C data, D screens, E edge cases, F acceptance tests, G order of work, H must not), Grok checks each against the code; Muse second-reads the data tasks. Open: Gemini 47, Grok 28, Muse 21, ChatGPT 6 (plus Titan). The Forge reads Midas' queue too.
- Drive: the seven AI pages (WORK QUEUE for Gemini, Grok, Muse; HOMEWORK for Gemini, Grok, Muse, ChatGPT) are fresh docs with the same names in the same folders; the older copies are renamed "(superseded 2026-11-16) ..." and point to the new ones, and `pillars.json` `drive.homework_docs` links the new ones.

### [2026-11-16] Homework loaded everywhere; the Forge rebuilt to show it (Claude), shell cache d28
- Owner: "aggressively assign homework for all hubs all titan aspects ... very heavy on gemini. I want to see clearly on the forge." Every pillar now has a queue (19 new; Sylade stays presence-only): open hub tasks Gemini 69, Grok 25, Muse 16, ChatGPT 6; Titan adds 19 Gemini projects from its trust gaps plus the loop (Gemini 107 open in all). Rule in CLAUDE.md: refill after every intake or catch-up, Gemini heaviest; floors Gemini 30, Grok 6, Muse 6, ChatGPT 2.
- Forge reads every pillar queue, Titan's loop and projects, the workboard and every score sheet: workload per AI by source against its floor, a filterable task list with what to make and where, a matrix of every place. Proof FORGE-1; browser proofs 28/28.

### [2026-11-16] The home is a game menu (Claude), shell cache d27
- Owner, 2026-11-16: the project is a 1/100 (cheap, every pillar the same, empty, does not help the day); the target is a AAA game menu. New `deck/views/menu.js`: a full-screen world in the level's colour (WebGL, painted sky until art exists), the 27 pillars as levels (swipe, arrows, the level strip), each with its crest, what it is (its manifest's mission), and one live line (its next dated thing on the bus, Kairos' next date, or its first command), Today on top, Enter warps in. The orbit is one tap away (Orbit / Menu, `?home=orbit|menu` pins it) and the whole briefing is right below. Nothing removed.
- Art: `docs/art/requests/artreq_20261116-0300_prometheus-worlds.json` (28 worlds: home + 27, portrait with depth and light layers) is in the Drive art queue for Gemini; `art/worlds/index.json` lists the worlds that have landed, and the menu layers them live (depth parallax, light, dust) when they do. Proof MENU-1 added; the orbit proofs pin `home=orbit`. Browser proofs 27/27.

### [2026-11-16] Phone fixes on the core (Claude), shell cache d26
- The passcode chip sat on the dock's Money and System buttons on every tab: the passcode now lives in System (set, lock now, turn off; setup has "Not now"). The top bar no longer runs off a 390 px screen (titles shrink, the demo chip reads "Demo"). The outer orbit rings pulled in on phones: no hex past the edge at 360, 390 or 430 px (was up to 6 px).
- Checks: registry OK, unit 62/62, money guard OK, browser proofs 26/26 (one earlier run had PILLAR-1 fail on Piano's section tap, then pass: an intermittent tap, queued as AGY-017).

### [2026-11-16] Intake: Grok's three second-reader checks (Claude)
- Grok's Nov 14 checks of Gemini's specs are filed: `pillars/{hermes,icarus,hearth}/research/`, tasks HER-GRK-01, ICA-GRK-01 and HEA-GRK-01 marked done with a review note, and the first score rows in those pillars' `collaborators/CONTRIBUTOR_SCORES.md`. Accepted and accurate stay pending until Claude spot-checks the "differ" lines, because the vendor hosts are blocked from the build session.
- `tools/kit/render.py` now renders Hearth's homework from `pillars/hearth/` (it was still reading the old hephaestus-hearth repo). The money guard lists the two research folders as public vendor-price references.

### [2026-11-14] Event envelope and device location
- Every bus event carries `{type, pillar, at, v}`, and older rows are migrated without changing a backup's bytes. All 25 local manifests declare records, commands, and events (`25/25 complete`). Bastion and Aether read the storm-sheet place and do not fetch when it is empty. The readiness file is `readiness.json`. Athenaeum personal titles, including the early-illness title, are example titles. Shell cache d21.

### [2026-11-14] Pre-merge checks and shipped defaults
- Checks run before a merge, the money guard rejects a planted amount in a view, and the hub no longer ships a town, an elevation, a vehicle model, or a collection total. Games and Athenaeum notes are examples. Cache d20. The live proofs-live quote is still run 43575963969.

### [2026-11-14] Build d19: cool hub chrome
- The core is pearl and cyan with a lavender halo. Primary buttons and the dock + are pearl glass with a cyan edge. Amber is gone from the hub chrome tokens. The app icon is the pearl flame. Shell cache d19.

### [2026-11-14] Proofs quote the live run
- CORE-1 reads its pillar count from `pillars.json`. The backup proof matches the stores `backupAll` covers and the refusal it actually throws. Hub search `idea:` opens Athenaeum with the words filled in, and proofs-live writes that run into `STATUS.md`, failures included.

### [2026-11-14] Privacy: home payoff quote removed
- The home payoff card shows only whether a plan is locked on this device, plus the progress ring, with no dollar amounts and no activate control. Money opens on an empty form next to a research worked example. The 30-day bus sales slot shows a count. Shell cache d18.

### [2026-11-10] Grok: home desk HUD instruments
- The session tile draws a thin ring and a live open/close countdown from the existing NYSE calendar. Next dates and car/home dates carry a days-out pill. The header greets Joseph in Pacific time, and module status uses soft cyan and lavender marks. Shell cache v14.

### [2026-11-10] Grok: command deck polish
- Search on the home desk opens with / or Ctrl/Cmd+K, closes with Esc, and moves with the arrow keys and Enter. Results include modules and their pages, with a plain empty state. Visible copy says modules. Shell cache v13.

### [2026-11-10] Grok: command deck on the home page
- Rebuilt the home desk around search, next dates, the NYSE session, car and home dates, since-you-were-away, and module status. Food and exercise stay in Apollo. Public card terms are search results. Outfit and the kit stay first. Shell cache v12.

### [2026-11-09] Sebastian (acting integrator, for Claude): non-Titan homework merge
- Verified Gemini's reconciliation of all 48 non-Titan drops against the originals (row counts on every dataset; Muse's five drops verbatim), then closed 53 tasks across the eight queues and re-rendered the board: Gemini and Muse show zero open in Midas, Hearth, Apollo, Hermes, Kairos, Icarus and Argus.
- Three manifest counts understate their drops (Hermes operators 67 not 42; Icarus market days 68 not 60; Kairos dates 58 not 57); the drops are complete and stand as the source of truth. Numeric scoring deferred to Claude — verification notes ride with the merge packet on Drive.

### [2026-11-05] Claude: the Prometheus layout
- This pillar got the standard files (AI_START_HERE, CLAUDE, homework in docs/agents/, this log, the scorecard) and its Drive folder `Prometheus Hub/Pillars/Prometheus Hub/`. Homework for every AI is in docs/agents/QUEUE_*.md.

## Archived logs (folded in 2026-12-07; the files they came from were deleted)

### The hub root's SHARED_LOG.md (last entry 2026-11-19)

##### [2026-11-18] Sebastian: Forge ledger read-path fix — Drive fetch was CORS-blocked; mirror ships with d22

Owning this one: the completions-ledger overlay shipped in d21 never worked in a real browser. Drive download URLs (both `drive.google.com/uc?export=download` and the `drive.usercontent.google.com` form, verified live 2026-11-18) send no CORS headers, so Forge's fetch is blocked cross-origin; production Forge has shown "completions ledger: not reached" and queues-only state since d21. My pre-ship verification used a same-origin test rig, which structurally cannot see a CORS failure — CI could, and did: on 6bb41b2 both `checks` and `proofs-live` failed on exactly one proof, PILLAR-2, because Chromium logs the blocked fetch as a console error. Everything else in both runs passed. The fix (Joseph's call): Forge now reads an in-repo mirror, `docs/agents/completions.json` (73 entries at ship time), same-origin on every load; the Drive file and the append/DONE-marker protocol in `docs/agents/COMPLETIONS.md` are unchanged for every AI — Sebastian refreshes the mirror whenever he folds entries. The `?done=<url>` override remains for testing. This deck also carries the batch-2 second-read flips detailed in the entry below.

##### [2026-11-17] Sebastian: second-reads of Gemini's 20261117-1047 batch (8 datasets)

Correction first: the 8 datasets my earlier sweep reported missing (ARG-GEM-09, BAS-GEM-05, CON-GEM-03, FDY-GEM-03, HEA-GEM-17, OBS-GEM-03, POL-GEM-04, MID-GEM-10) had in fact landed at 02:47 PST, minutes after that sweep. All 8 are now second-read (15 sampled rows each, quotes checked verbatim against the cited pages) and in the completions ledger (53 entries). Scores: Bastion kit 8/10; Argus coin-photo rules 6/10 (2 rows fetch-blocked by 429s, flagged in the file for re-check); Continuity legacy policies 6/10; Hearth Kern permits 6/10; Observatory sources 5/10; Foundry prior art 4/10; Polis Kern ordinances 4/10; Midas parser cases 3/10. Fabrication patterns, one per file so the next reader knows where to dig: Foundry's `owner` field is invented in 10 of 14 verifiable rows (real patent numbers, fake assignees); Observatory's feed URLs follow domain patterns instead of opened feeds (8 of 14 verifiable are 404); Polis's `quote` fields are labels/paraphrases in 10 of 15 rows and row 16 invents an abatement mechanism its own source contradicts; Midas's parser cases invent schema fields (sub_loans, tranches, min_formula, past_due) and claim bare percentages parse as APR when the parser requires the `apr` keyword (0 of 15 sampled cases agree); Continuity's Coinbase quote is a paraphrase in quotation marks. Hearth's permit exemption is spliced from two code items — the real test is CRC R105.2 item 10 (200 sq ft cap, not serving the exit door). The 7 hub reads are flipped done in the queues with review notes; MID-MUS-02's flip lives in the Midas repo (Grok's), the ledger + check file carry it meanwhile. Check files: *_muse_*-check_20261117-1725.md in the pillars' incoming folders.

##### [2026-11-17] Sebastian: Forge completions ledger + Gemini's delivered work flipped
- Joseph: "I want the forge to basically show up as updated at the end of everybody's work regardless of who's doing it." Built: Forge (pillars/forge/app.js) now fetches a completions ledger — Drive file `forge-completions.json` (Sebastian folder, id 1QEaQylVPtfbAczGDBkt4GAwIVGyY372W, link-shared) — on every load and renders any listed task as **delivered** over its queue state; graceful fallback to queues-only if the fetch fails; `?done=<url>` overrides the ledger URL. Protocol for all AIs in `docs/agents/COMPLETIONS.md`: append {key, by, what, ts} when you finish a task; DONE_<id>.json drop is the fallback. Ledger backfilled with 37 verified entries (Muse Titan homework ×5, blind reads T-muse-12/13, era T-muse-7, sound hunt T-muse-10, Grok second-reader T-muse-2, MID-MUS-03, MID-GEM-09, Gemini's 25 function specs).
- The 11 Gemini dataset/audit tasks I integrated this morning are flipped to done in the pillar queues (SEL-GEM-04, KAI-GEM-10, PRI-GEM-04/05, GAR-GEM-05/06, ODY-GEM-01, HEA-GEM-16, BAS-GEM-04, AET-GEM-04, HUB-GEM-09) and Forge re-rendered. Gemini's remaining open hub work is exactly the 7 undelivered datasets; on Titan it still owes 15 homework sheets and the ledger-facts / second-source project stacks.
- Gemini's standing work order (paste once, then "continue") saved to Drive Sebastian/ as GEMINI_MASTER_PROMPT_2026-11-17.md: Phase 1 = the 7 hub datasets + MID-GEM-10/11, Phase 2 = the 15 Titan sheets, Phase 3 = Titan projects, with the rejection rules from my second-reads and the ledger step after every task.
- Local verification: same-origin rig (hub + Titan served as one origin, ledger via the ?done= override) marked 35 tasks delivered — 25 hub specs, 5 Titan sheets, 5 Titan projects — with ARG-GEM-09 correctly still open; screenshot reviewed.

##### [2026-11-17] Sebastian: Gemini homework integration (batch 20261116-2040) + second-reads
- Wired all 11 tickets from Gemini's 2026-11-16 homework drops into the pillars on the existing theme: SEL-GEM-04, KAI-GEM-10, PRI-GEM-04/05, GAR-GEM-05/06, ODY-GEM-01, HEA-GEM-16, REC-GEM-04, BAS-GEM-04, AET-GEM-04, MID-GEM-09, HUB-GEM-09 (one real fix only: deck view render now catches and shows a fallback card; the 2040 audit's iframe shell does not exist, the rest was already compliant).
- Every dataset was verified against its primary source before wiring; corrections are marked `corrected` in the data: unsecured property-tax delinquency Aug 31 (§2922, not Aug 1), supplemental repeats "none" (§75.52), DL renewal every 5 years, Covered CA enroll-by Dec 31 for Jan 1 coverage (Dec 15 is the federal cutoff), Kia recall report dates 2025-01-13 / 2026-01-26 per NHTSA, Form 1040 retention 7 years (not permanent), mortgage note/deed permanent basis, invented Citi Flex fee range struck, Flex APR row uses the book's verified 13.14% implied / $941.38 textbook figures, NWS gridpoint HNX/67,10 (Gemini's 68,26 is the wrong cell), Trex "joists" de-branded to IRC pressure-treated lumber, household members' full legal names stripped from the retention data, Tejon closure hour-counts omitted (unsourced in the drop).
- Also fixed by the second-read pass: Selling preset change handler no longer stringifies an undefined fee rule (was throwing in updatePreview), Aether holdover sheds non-essentials only (it used to force every essential load on, which could raise consumption).
- Homework: 13 Muse second-read checks delivered to the Drive incoming folders (scores for Gemini's datasets: Kairos 8/10, Privacy DROP dates 8/10, Selling fees 6/10, Garage recalls 6/10, Bastion 6/10, Midas Flex 6/10, Privacy brokers 5/10, Hearth specs 5/10, Records retention 5/10, Odyssey 4/10, Garage chain control 4/10, Aether feeds 4/10, Hub menu audit 3/10); the 12 hub queue entries flipped to done and Forge re-rendered (MID-MUS-03's flip lives in the Midas repo). Eight further Muse reads stay open: Gemini's underlying datasets for ARG-MUS-03, BAS-MUS-03, CON-MUS-01, FDY-MUS-01, HEA-MUS-02, OBS-MUS-01, POL-MUS-02 and MID-MUS-02 were never delivered; the matching Gemini build tasks are already assigned and open.
- Gate on this checkout: registry OK, JS syntax sweep OK, JSON sweep OK, unit proofs 62/62, money guard OK, browser proofs 27/28 (NEW-1 localhost-only Forge artifact), spec acceptance harness 50/50, screenshots reviewed (desktop + phone).

##### [2026-11-14] Event envelope and device location
- Bus events use a `{type, pillar, at, v}` envelope, with a migration for rows already stored. The 25 local manifests declare records, commands, and events. Bastion and Aether take weather from the place saved on the device, or show "Set a location" and do not fetch. `pillars/bastion/data/readiness.json` replaces the place-named readiness file. Athenaeum personal titles are example titles. Shell cache `prometheus-hub-deck-d21`.

##### [2026-11-14] Build d21: the arrival is the core, one now line, and one card
- Home no longer stacks the KPI strip, next-24 list, payoff ring, runway, countdowns, storm, focus, or homestead around the orrery. Those instruments moved to Time, Money, and System. Load sample moved to System. DECK-1 matches the new arrival. DECK-3 checks that the home has no table and no dollar figure. Shell cache d21.

##### [2026-11-14] Pre-merge checks, money guard, shipped defaults
- `checks.yml` runs the registry, syntax, JSON, unit proofs, the money guard, and browser proofs against this checkout on pull request and push. The storm-watch card starts empty, the homestead line uses a name stored on the device, and the hub links out to Titan without copying a collection total. Games and Athenaeum ship example notes. Shell cache `prometheus-hub-deck-d20` (main already used `d19` for the cool-core chrome).
- After merging main: registry OK, unit proofs `59/59`, money guard OK (a planted `$952.19` in a view fails it), browser proofs `26/26` on `http://prometheus.test:8377/ --mock-weather`. Not deployed, so the proofs-live quote is still run 43575963969.

##### [2026-11-14] Build d19: pearl, cyan, and lavender hub chrome
- Retuned the core shader and sky glow off the orange sun. Enter and the dock + are pearl glass with a cyan edge. A unit test fails if a hub chrome colour token has hue 20–60. Each pillar cell keeps its own hue.
- Replaced the five `icons/` PNGs from the pearl-flame master, dropped the `favicon.svg` link and its service-worker entry, and bumped the shell cache to `prometheus-hub-deck-d19`. After merging main: unit `59/59`, browser `26/26`. Screenshots: `artifacts/screenshots/d19/home-390x844.png`, `artifacts/screenshots/d19/home-1440x900.png`.

##### [2026-11-14] Grok: Icarus metric notes and Apollo SR food values
- Sharpe, Sortino and ulcer notes on the ICA-GEM-02 20-trade sample now use the file's own sample standard deviation (54.6477) and a fresh recomputation. The worked `value` fields were already right.
- The first 300 Apollo foods take numeric kcal, protein, fat, carb and fiber from the 2026-11-10 shipped audit, plus the fdc id that audit names. 48 descriptions it could not match keep their shipped nutrients and are tagged unmatched. Four null fiber cells were left as shipped.

##### [2026-11-14] Proofs: the live run is what STATUS quotes
- CORE-1 now counts the live destinations in `pillars.json` (the desk and paused fleet are not drawn). BACKUP-1 still requires every store the backup claims to cover; the old refusal phrase no longer matched the error `previewRestore` throws, and that was the failure. `idea:` from hub search hands the words to Athenaeum and opens it; closing the search sheet no longer cancels that navigation.
- proofs-live writes the browser run into `STATUS.md`, failed lines included, and commits only when the pass/fail set changes. The d14 and d15 notes no longer repeat a private loan quote.

##### [2026-11-14] Privacy: home payoff no longer prints a loan quote
- The home payoff card now says only whether a plan is locked on this device, with the progress ring and no dollar amounts, and the activate control is gone. Money opens on an empty form beside worked example 1 from `deck/data/payoff-cases.json`. The 30-day bus sales slot stays and shows a count. Service-worker cache is `prometheus-hub-deck-d18`. Older log lines that repeated the quote now say the figures were removed.

##### [2026-11-14] Build d21: the arrival is the core, one now line, and one card
- Home no longer stacks the KPI strip, next-24 list, payoff ring, runway, countdowns, storm, focus, or homestead around the orrery. Those instruments moved to Time, Money, and System. Load sample moved to System. DECK-1 matches the new arrival. DECK-3 checks that the home has no table and no dollar figure. Shell cache d21.

##### [2026-11-13] Build d17: Motion & Mobile Polish, Piano Voicing Studio, Pillar Depth Wave & Cross-Pillar Typed Links
- **Motion, Warp Hardening & Mobile Clearance (`AGY-009` — `deck/core/fx.js`, `deck/views/orrery.js`, `deck/deck.css`, `kit/prometheus.css`, `pillars/athenaeum/app.css`, `proofs/unit/navigation.test.mjs`):** Hardened `warp()`/`unwarp()` with active rAF/timer tracking, token guards, `isWarping()`, null-safe `#deck`, and `pagehide`/`pageshow`/`visibilitychange` cleanup (`20`-hop stress tests pass); added reduced-motion-guarded `@view-transition { navigation: auto; }` fade keyframes; tuned `390x844` mobile Orrery stage height (`W * 0.78`) and `.rx-controls` spacing clear of the bottom dock; hid `.pk-cockpit-btn` in Athenaeum, prevented `"Chronicle"` tab clipping, and widened `.ath-time` (`right: 82px`) clear of `.ath-spark`.
- **Piano Interactive Harmonic Studio (`AGY-010` — `docs/pillars/piano/BRIEF.md`, `REVIEW.md`, `pillars/piano/music.js`, `pillars/piano/app.js`, `pillars/piano/app.css`, `proofs/unit/piano.test.mjs`):** Documented 3 studio concepts (`Tactile Harmonic Instrument` chosen) and earned **89/100** on Charter §12 independent review; added `invertChord(ch, 0..3)` (`Shell`, `1st Inv`, `Rootless A`, `Rootless B`) and DP `voiceLead(prog)` inside MIDI `55..79` while preserving legacy `PIANO_MUSIC` exports; built staggered 24-key 2-octave `#p-kbd` with role pills (`R/3/5/7/9/13`), QWERTY bindings (`A–K` / `W–U`), Voicing Studio ribbon, and `PB.events` publishing (`piano.session`, `piano.rung`).
- **Pillar Depth Wave (`AGY-011` — `pillars/observatory/app.js`, `pillars/garage/app.js`, `pillars/apollo/app.js`, `pillars/records/app.js`, `proofs/unit/pillars_depth.test.mjs`):** Added 8s `AbortController` timeout + strict JSON/`hits` validation preserving cached Observatory signals, `window.OBSERVATORY` (`classifySignal`, `filterView`), and `#o-filter` toggles; added `Sync to Kairos` buttons and `window.GARAGE` (`data`, `estimateTrip`, `nextDueServices`); extracted `computeReview(daysMap)` (`7d` vs `30d`) on `window.APOLLO`; exposed `window.RECORDS_APP.exportShieldSummary()`.
- **Cross-Pillar Typed Entity Links (`AGY-012` — `kit/links.js`, `pillars/foundry/`, `pillars/hearth/`, `proofs/unit/links.test.mjs`):** Created `window.PLinks` stored in `prometheus.bus.links` (automatically backed up by `PB.dumpAll()` / `backupAll()` and precached in `sw.js`), resolving live title/status from authoritative stores without copying fields; wired `athenaeum -> foundry` (`builds-from`) + `Send to Forge` in Foundry and 1-tap `hearth -> records` (`documented-by`) links in Hearth.
- **Release & Verification (`deck/app.js`, `sw.js`, `DEPLOY_STAMP.txt`, `STATUS.md`, `SHARED_LOG.md`, `docs/antigravity/WORKBOARD.md`):** Bumped `BUILD = "d17"` and `CACHE = "prometheus-hub-deck-d17"`, added `"./kit/links.js"` to `sw.js` `SHELL`, updated `AGY-009..AGY-012` to `DONE`; verified `validate.mjs` (`REGISTRY_OK`), `node --check` (`134/134`), JSON parse (`62/62`), unit suite (`54/54` pass), and Chromium CDP (`30/30` routes, `0` failures, `0` internal 404s, screenshots in `artifacts/screenshots/d17/`).

##### [2026-11-13] Build d16: Antigravity Foundations, Canonical Registry, Unified IDB Backup & Athenaeum Review
- **Project Instructions & Delivery Workflow (`AGENTS.md`, `.agents/workflows/prometheus-delivery.md`, `docs/antigravity/WORKBOARD.md`):** Established permanent Argon (Orchestrator/Reviewer) + Hydrogen (Executor/Verifier) operating manual, 6-stage delivery workflow, and active workboard (`AGY-001`..`AGY-012`); synchronized stale docs (`README.md`, `CLAUDE.md`, `docs/HANDOVER.md`, `docs/architecture/MANIFEST.md`, `STATUS.md`).
- **Canonical Registry & Validator (`pillars.json`, `tools/registry/sync.mjs`, `tools/registry/validate.mjs`, `proofs/unit/registry.test.mjs`):** Reconciled `pillars.json` (`schemaVersion: 4`) across all `27` active Hub destinations (`25` local pillars + `2` external `titan`, `midas`) plus `hub` desk and paused `fleet`, added `"games"` capability (`26` total) and `"argon"` / `"hydrogen"` AI collaborators, and added automated registry validation + 4 unit tests.
- **Unified Whole-Device Backup + Expanded `SAY` (`deck/core/reach.js`, `kit/bus.js`, `pillars/argus/app.js`, `deck/views/system.js`, `proofs/unit/backup.test.mjs`):** Unified `backupAll()`, `previewRestore()`, `restoreAll()`, `rollbackRestore()`, and `PB.dumpAll`/`PB.loadAll` to export/restore `prometheus.*`, `prometheus-hub.*`, `prom.deck.*`, `hearth.*` stores and Argus IndexedDB photo blobs (`blobDataUrl`) with `fnv2:` checksum verification, rollback snapshots, and explicit `excludedExternal: ["titan", "midas"]`; expanded `SAY` activity map across all 25 local manifests.
- **Forge & Athenaeum Review (`pillars/forge/app.js`, `docs/pillars/athenaeum/REVIEW.md`, `deck/app.js`, `sw.js`):** Added `Argon` & `Hydrogen` options plus `branch`, `commitSha`, and `deliverable` tracking to Forge; completed independent 100-point Charter review of Athenaeum (`91/100`); bumped `BUILD = "d16"` and `CACHE = "prometheus-hub-deck-d16"`.

##### [2026-11-13] Build d15: Iteration 3 visual & spatial overhaul — Command Bridge, aurora shader, 3-mode orrery, Command Atlas & All-Panels cockpit
- **Command Bridge & 5-Station Dock (`deck/app.js`, `deck/deck.css`):** Bumped `BUILD = "d15"`; upgraded top rail with `BUILD D15 · 27 PILLARS`, `6`-link `.rail-nav` (`Core`, `Time`, `Money`, `Athenaeum`, `Hearth`, `System`), `/` quick search chip, and clean-profile `Load Sample` (`startDemo()`); expanded bottom dock to `5` destinations (`Core`, `Time`, `+` Command orb, `Money`, `System`). Updated `sw.js` (`CACHE = "prometheus-hub-deck-d15"`, added `./pillars/kairos/methods.js`).
- **GPU Sky, 3-Mode Orrery & 27-Pillar Command Atlas (`deck/core/atmo.js`, `deck/views/orrery.js`, `deck/views/picture.js`):** Added crepuscular sun rays, upper-sky aurora ribbons, and `4`-ridge mountain silhouettes to `atmo.js`; added `3D Orbit` / `Hex Matrix` / `Synapse Web` modes, `5` domain filter buttons, and clickable `.rx-peer-chip` synapses across all `27` pillars in `orrery.js`; converted `.board` to wide `1460px` CSS Grid with always-visible `.horizon-card` quick scheduler, `.payoff-launch` payoff ring (a private loan quote that used to be printed here was removed from this public log), `your area` Storm Watch card, `.eco-hud` (`#/system`), and `#pillar-atlas` (`27` searchable/filterable pillar cards).
- **25-Pillar Cockpit & Interactive Stage (`kit/prometheus.css`, `kit/kit.js`, `kit/stage.js`):** Widened `body.pk-v2 .shell` to `1280px`, restored visible top `.back` and desktop `.compass` sticky frosted bar, added `#pk-cockpit-btn` (`All Panels` / `pk-all-open` simultaneous tabpanels), and added pointer shockwave `ripples` + `STAGE · <PILLAR> · LIVE` readout in `stage.js`.
- **Verified:** `node --check` (`125/125` JS/MJS, `failed=0`), JSON check (`62/62`, `failed=0`), `proofs/unit/*.test.mjs` (`26/26` pass, `0` fail, `0` skipped), Chromium CDP (`30/30` routes pass at `1440x900` & `390x844`, `0` failures, `0` internal 404s, `<= 390px` width on all `30` routes, Hub `d15` + `13` interactive domain suites).

##### [2026-11-13] Build d14: Iteration 2 depth overhaul — live fields, 1240px bento, NL capture & domain instruments
- **Kit & Backdrop (`kit/`):** Added global `.pk-cmd-btn` (`⌘K` / `/`) Command Palette across all 25 pillars; `igniteAutoField()` (`6` geometric presets) so every `#field` pillar renders live behind content alongside Athenaeum `#sky`; upgraded `stage.js` telemetry horizon grid & reticle; raised desktop `.shell` to `1240px`, unlocked multi-column `.span-*` bento grids (`span-3..12`) with `.pk-picked` progressive tab collapse and responsive `<= 860px` mobile stacking.
- **Hub (`deck/`) & Forge Local Guard:** Bumped `BUILD = "d14"`, guarded `/titan-reliquary-preview/` localhost fetches so standalone dev produces zero 404s, added 5-stat `.eco-hud` telemetry strip, keyboard `orrery.js` navigation, and 5 NL quick-captures in `openSearch()`.
- **Domain Cockpits (11 Pillars):** Reconstructed **Money**, **Apollo**, **Kairos** (20 cited protocols + `#k-risk-out`), **Piano** (16-step sequencer, animated Grand Staff canvas, BPM ladder, `Cb`/`Fb` chord normalization), **Selling**, **Records**, **Garage**, and upgraded **Aether**, **Polis**, **Mythos**, and **Continuity** (RAM passphrase entropy meter & non-secret recovery sheet). Fixed Apollo `#at-*` `<canvas>` sparkline crash and desktop/mobile `.span-5`/`.span-7` overflow caught during live CDP testing.
- **Verified:** `node --check` (`125/125` JS/MJS, `failed=0`), JSON check (`62/62`, `failed=0`), `proofs/unit/*.test.mjs` (`26/26` pass, `0` fail, `0` skipped), Chromium CDP (`30/30` routes pass at `1440x900` & `390x844`, `0` failures, `0` localhost 404s, `<= 390px` width on all 30 routes, interactive checks across Hub + 13 domain suites).

##### [2026-11-13] Build d13: Iteration 1 clean-slate overhaul, GPU/motion upgrade & 4 new pillars
- **Registry & Sync:** Unified 27 pillars across `deck/pillars.js`, `pillars.json`, and 25 `pillars/*/pillar.json` manifests; `sw.js` precache bumped to `d13`; two-way Money/Time bus sync; `reach.backupAll()` IndexedDB metadata capture; Athenaeum -> Pillar idea handoff routing (`Foundry`, `Forge`, `Observatory`, `Kin`, `Hearth`, `Bastion`).
- **GPU & Motion:** `atmo.js`, `orrery.js` (responsive 3D + Away-Mode ordering), `picture.js`, `deck.css`, `prometheus.css`, `stage.js` cursor-tracked specular glass lighting.
- **Core & Existing Pillars:** Rebuilt Argus, Apollo, Icarus, Hermes, and Hearth (seeded Drive Renovation Tracker `11` rooms, `5` phases, `13` materials, `req-01..05` field verification, Phase Gate engine). Upgraded Selling (`fees-nov2026.json`), Records (2026 tax/DMV/TK templates), Games (`stage.js` orbital ring), Bastion (`frazier-readiness.json` + pack weight limits), Garage (`stage.js` Vehicle wireframe + trip cost), Odyssey (Bastion/Garage trip cross-checks + geodesic stage), Privacy (CA DROP countdown + Hermes intake + 365d password hygiene), Piano (2&4 clave + mic `MediaRecorder` + ear trainer). Left `pillars/sylade/` untouched per charter section 16.
- **4 New First-Class Pillars:** Built **Aether** (the mountain community solar/power-station Wh autonomy & PSPS log), **Polis** (Kern County / CA civic & legal watch), **Mythos** (worldbuilding, 5-act beats, guitar/lyrics & Sylade lore), and **Continuity** (WebCrypto `PBKDF2-SHA256` 250k iter + `AES-256-GCM` Sovereign Vault with zero plaintext persistence).
- **Verified:** `node --check` (`119/119` JS files), JSON validation (`56/56` files, `25` pillar manifests), `proofs/unit/*.test.mjs` (`26/26`), and Chromium CDP across all `30` routes (`0` exceptions, `0` internal 404s, `<= 390px` mobile width).

##### [2026-11-14] Claude: build d12, the hub notices; one backup; Sylade on the kit
- Owner: "Do whatever you want." The hub now opens with "Since you were here": every change any pillar logged since the last visit (the shared event log), each line opening its pillar. System has "Back up everything": one file with every pillar's stores, the bus, the consoles and the deck project; restore previews first and never deletes what the file does not hold. Proofs SINCE-1, BACKUP-1.
- Sylade moved onto the kit (`pillars/sylade/`, presence only, its twin mark as the centrepiece); `sylade.html` redirects there. The old desk bundle it alone kept alive (hub.js 488 KB, styles.css, desk-*.js, src/, package.json) is retired; git history has it.

##### [2026-11-13] Claude: build d11, Hearth moves into the hub
- Owner: "Hearth doesnt need an independent repo if its gonna stop you from working on it". `pillars/hearth/` on the kit, on the owner's scope (renovation projects, assets per room, the plan): the deck rebuild's 8 stages keep their storage (`hearth.deck.stages.v1`) so progress carries over; rooms with measured sizes; assets with model, serial, warranty (warranty dates on the calendar) and receipt location; the 124 cited room checkpoints and 120 verified inventory categories from Grok's packs (`data/reference.js`); its AI queue now in `pillars/hearth/docs/agents/` so Forge reads it. Centrepiece: the plan drawn only from measurements, the deck to its specified size and pattern. The placeholder 3D house of the old site was not carried over (it said itself it was not a measured drawing). The old repository is left as it was, with a notice that work continues here.

##### [2026-11-13] Claude: build d10, four new pillars (owner: "Work on all of them")
- **Forge** (AI work; the owner lifted the Fleet pause for it): the live homework queues of this hub and five pillars (43 tasks), all 168 scored submissions read from Titan's score sheet, your own assignments with a due date on the calendar and a score on review; crucibles filled to each AI's average. **Foundry**: the 11 ideas tagged invention in Athenaeum on a drawing board, builds through six stages with parts, cost, log and next step; a blueprint floor. **Observatory**: subjects from Athenaeum's commonest tags, headlines only on Scan from the public Hacker News search (sends the subject words, nothing else; not testable from the build machine), your notes marked verified, opinion or question; the dome. **Kin**: custody pattern (alternating weeks, 2-2-3, 2-2-5-5, weekdays, every day), people and birthdays, dated things on the calendar, school documents from Records and kid trips from Odyssey; the fortnight ring.
- 23 pillars on the hub; each new one has a manifest the hub search reads. Proofs NEW-1, STAGE-1 (17), CORE-1 (23). 24 browser + 26 unit pass.

##### [2026-11-13] Claude: build d9, every pillar opens on its own signature picture
- Owner: "Run through each pillar and revamp before I look at them". All 13 kit pillars now open on a live centrepiece drawn from their own records and the reference data they ship (`pillars/<id>/stage.js` on the shared engine `kit/stage.js`): Kairos the year-ahead meridian, Garage the road with services at their due mile, Piano a playable two-octave keyboard running the 40 standards, Money the payoff descent, Apollo goal rings and a 30-day crown, Hermes a due-date scope, Argus a turning ring of Titan's coin photos, Selling the pipeline, Icarus the flight line (a journal, not advice), Odyssey trips on an orbit, Bastion the readiness shield, Privacy the broker footprint, Records the renewal horizon. Nothing was removed from any page. Proof STAGE-1.
- Not touched: Titan (paused), Midas (protected), Hearth (own repository), Sylade (still on the old desk styles).
- The new Games pillar (Ludus Arcade, pushed from the owner's account the same day) is now a cell on the hub's core (19); the grid grows a third ring when there are more than 18. Two Athenaeum unit checks rewritten in that push were set back to the current model (tags without case, sky within radius 1).

##### [2026-11-13] Claude: build d8, Athenaeum holds the owner's 70 ideas
- The owner's account pushed the full idea set (70 ideas, 339 refinements, 2023-2026). Fixed what it exposed: tags now match without case ("AI" = "ai"); a lone star joins its nearest relative's constellation (21 groups, 13 of one, became 15 with none alone); the sky scales to the bulk of the ideas and a full sky starts closer; an import no longer adds fields, so a backup restores byte for byte. Proofs now count from the data instead of assuming 11 ideas; ATH-1 also fails on a black sky.

##### [2026-11-13] Claude: build d7, Athenaeum rebuilt (first pillar under the charter)
- Owner: "Continue with whatever but 70 is low i want over 100 beyond limits"; he will make the repository private later. Athenaeum is now a 3D sky of his ideas (WebGL, no library): relations from shared tags and words computed on the device, constellations, a codex per idea with lineage and provenance, a time slider and replay, the 40 history entries as a spiral arm with cause, event, consequence. Same records, every old feature kept; two old faults fixed (an export could not be re-imported; imported ideas lost their ids).
- Foundations: event log `PB.events`, the first pillar manifest, hub search and "idea: ..." hand-off through it (`docs/architecture/MANIFEST.md`). Proofs: 9 unit, ATH-1..7, CORE-5 (22 browser proofs in all).
- Not done: the independent review (second agent stopped by a usage limit), a real phone, the generated registry, one backup.

##### [2026-11-13] Claude: the charter, its assessment, and build d6 (a fix and a proof)
- The owner's Master Evolution Charter is in `docs/CHARTER.md` (normative, word for word). Its first deliverable is `docs/assessment/2026-11-13-transformation-assessment.md`: nine parts, every claim marked verified, inferred, proposed or longer-term. Self-score: hub about 65, default pillar about 54 of 100. Recommended: small shared foundations, then Athenaeum as the one pillar that proves the standard. No pillar was rebuilt.
- d6: the audit found my d2 theme had broken the Money page's chart (colour format); fixed, and proof PILLAR-2 now opens every pillar page and taps every section (14 proofs). Open: the browser sometimes drops the hub-to-pillar page animation in the test browser, cause not found.

##### [2026-11-12] Claude: build d5, the default pillar look
- Owner opened Piano: "its junk". The shared kit now dresses every pillar: hex crest, automatic sections from a page's own panels (Piano 6,672 px to one screen per section), one tab rail with a sliding light, a dock (previous, core, next), designed rows, buttons, fields and empty states. Only `kit/kit.js`, `kit/prometheus.css` and Piano's 8-line `app.css` changed.
- Proof PILLAR-1 added. Pillar features themselves are unchanged; they are developed one by one later.

##### [2026-11-12] Claude: build d3, the core is a live orrery
- Owner on d2's hex grid: "make the main hub way better ... advanced motion and gui not a 1990s basic shit". The core is now a real-time 3D system (`deck/views/orrery.js`): pillars orbit a shader fire, drag spins it with inertia and snap, a tap swings the pillar forward and warps in, orbit and grid morph into each other; panels answer the scroll.
- Same data, same proofs (12 of 12). Pillar pages untouched.

##### [2026-11-12] Claude: build d2, the hub holds every pillar (owner's correction)
- d1 hid 14 pillars and opened on demo data; the owner called it irrelevant. d2: all 18 pillars are cells of one reactor on the core (tap = warp in, hold = brief), boot sequence, sound switch, real data only (pillar storage, the shared bus, Titan's ledger, fixed dates).
- One neon theme for every pillar page through `kit/prometheus.css`; Kairos and Money pillar pages restored. Pillars themselves are untouched and get developed one by one later. Proofs CORE-1..4 added (12 of 12 pass).

##### [2026-11-12] Claude: the deck replaces the desk (build d1)
- New product in `deck/`: one page, one store, a live sky, the day-ring arrival view, Time and Money finished to proof (`STATUS.md`, `proofs/run.py`: 8 of 8 pass; 17 unit tests). Design first: built for what it should be, not from the old pages.
- `pillars/kairos/` and `pillars/money/` redirect into the deck; other old pillar pages are unlinked until rebuilt. Demo data only in the repo; the owner's presets load from his private Drive file.

##### [2026-11-10] Grok: home desk is a command deck
- The home page leads with search (`/`, Ctrl/Cmd+K, arrows, Enter, Esc, `?`). Under it, the module row has previous/next and `[` `]` or Alt+arrows. The glass shows next dates, the NYSE session, car and home dates, since-you-were-away, and module status. Apollo food and exercise, and the public card-term tables, are off the home desk. Fleet Command stays paused. Shell cache is v12.

##### [2026-11-09] Sebastian (acting integrator, follow-up): door copy applied to the desk
- At Joseph's word after he saw no visible change from the merge: the verified HUB-MUS-01 copy is now ON the desk. index.html door rows carry the one-line purposes; every door sheet (Titan, Midas, Hearth, Apollo, Hermes, Kairos, Icarus, Argus, Drive, Fleet) gained its Today lines; the Drive card and the Sylade panel carry their door lines; sylade.html lede set to the Sylade purpose; pillars.json "what" fields aligned to the same copy. Re-rendered + Drive READMEs re-synced.

##### [2026-11-09] Sebastian: revamp tranche 1 begins — shared data layer
- Joseph assigned the revamp build to Sebastian (whole brief scope, on the live hub theme). Added kit/bus.js: the cross-capability bus on the kit storage conventions — deadlines bus (publish dedupes by source+ref; upcoming/overdue windows), money-events bus (sales/fuel/payments with kind+since totals), shared meta (away mode), and a versioned full-deck backup (prometheus-backup v2: dump/load every prometheus.* key). Unit-tested headless (dedupe, windows, overdue, totals, backup round-trip — all pass). No page loads it yet; wiring lands with the Time tranche.

##### [2026-11-09] Sebastian: revamp tranche 1 — Time on the bus
- Kairos now publishes the 58 researched fixed dates (KAI-GEM-02: 33 federal holidays, 19 tax deadlines, 6 clock changes, 2026-2028) to the shared deadlines bus from pillars/kairos/fixed-dates.js, and its Now/Week/Today views read the merged bus — so deadlines from any capability will surface in Time. Joseph's own events publish/unpublish to the bus too. Tested: dataset shape + idempotent publish (58 after two passes), Veterans Day 2026-11-11 lands in the 7-day window. Homework deadlines.json flow untouched.

##### [2026-11-09] Sebastian: ChatGPT architecture review folded in; service-worker cache fix
- ChatGPT's review (relayed by Joseph) verified on its checkable claims: textbook amortization of a private consolidation quote (figures removed from this public log)
##### [2026-11-09] Sebastian: ChatGPT architecture review folded in; service-worker cache fix
- ChatGPT's review (relayed by Joseph) verified on its checkable claims: textbook amortization of a private consolidation quote differed from the lender's daily-balance payment (figures removed from this public log); Argus does keep IndexedDB blobs; and the hub sw.js really did delete EVERY origin cache on activate — fixed: cleanup is now prefix-scoped to prometheus-hub-* (cache v5) and kit/bus.js is precached. Midas's own worker keeps the old behavior; that residual risk is Grok's lane and stays noted, not hidden. Also adopted: ICA-GEM-03 market-days dataset is QUARANTINED (its 58 full closures do not match the official NYSE calendar: 29 full + 5 early closes, 2026-2028) until a row-level audit; registry v2 adopted with renderer-facing fields preserved; Records stays a first-class capability (the desk counts 16 capabilities including Arrival; Titan/Midas/Fleet are separate external entries).

##### [2026-11-09] Sebastian: revamp tranche 2 — registry v2 + desk operating-picture strip
- pillars.json is now schemaVersion 2: the renderer-facing pillars/ais arrays are byte-preserved (render.py --check passes), and two new arrays ride alongside — capabilities (17 named functions: the desk itself, the five seats, House via Hearth, the hub-side Money simulator, Sylade presence, and the eight new capabilities with honest states — planned ones say planned) and external (Titan locked, Midas link-only, Hearth standalone, Fleet paused). The brief's "16" was off by one (ChatGPT's catch); the registry lists every named function rather than dropping one to fit the number.
- The desk now reads the bus: a "Next 14 days" strip inside the desk panel shows overdue items and the next five deadlines from the shared store (fixed dates publish idempotently on desk load too), linking into Time. No hard-coded dates anywhere — it renders whatever the bus holds.

##### [2026-11-09] Sebastian: revamp tranche 3 — Money payoff simulator live on the hub
- New seat pillars/money/: a SAMPLE-only payoff simulator on the kit. Its engine (engine.js) is verified against the research itself: it reproduces all 12 MID-GEM worked payoff cases (payoff months + total interest; 11 to the cent, one within a cent over 60 months) and both loan anchors (a private quote; the figures were removed from this public log — the page shows both calculation models side by side and explains the daily-balance gap). Tabs: the consolidation (dual model, extra payments, and a toggle that applies the money bus's recorded sales as a month-1 lump sum), strategies (avalanche/snowball/minimum over the 12 research cases), issuer rules (25 issuers' minimum-payment formulas + interest methods baked from MID-GEM). Desk gained a Money door row; registry marks money live. Midas Ledger untouched — this is hub-side sample math only.

##### [2026-11-09] Sebastian: revamp tranche 4a — Apollo + Hermes datasets wired
- Apollo gained a data section under its log: the 300 USDA foods (per 100 g, searchable, with a meal builder that totals kcal/protein/carbs/fat/fiber and saves meals to Apollo's own store) and the 150 Compendium exercises (MET values with the standard MET x 3.5 x kg / 200 estimate, labeled an estimate). Apollo's day-log schema untouched.
- Hermes gained the Gmail search builder: all 67 researched operators, searchable, tap-to-assemble, copy, or open directly in Gmail search. Manual-first — no mailbox connection, per the brief.
- Icarus intentionally NOT in this tranche: its market-days dataset (ICA-GEM-03) is quarantined after failing the NYSE calendar check, and the journal wiring waits on that audit. Presence (Sylade) already meets its brief (presence-only, no controls) — verified, unchanged.

##### [2026-11-09] Sebastian: revamp tranche 4b — Icarus market calendar audited, corrected, wired
- Row-level audit of ICA-GEM-03 against the official NYSE calendar: the deliverable's 68 rows are 34 unique events, EVERY one duplicated exactly twice (the NYSE page's multi-year table scraped double). All 34 dates are correct; the file missed one event (2027-12-31, New Year's Day 2028 observance). Corrected dataset ships as pillars/icarus/market-days.js: 35 events (30 full closures, 5 early closes 13:00 ET), tested duplicate-free. Icarus gained a market-calendar panel (today's session status + next events). The quarantine is lifted on the corrected data. Three-way lesson logged: Gemini duplicated, the merge count-check counted rows not content, and ChatGPT's audit said "wrong" where the precise truth was "duplicated" — only the row-level diff settled it.

##### [2026-11-09] Sebastian: revamp tranche 5a — Selling Pipeline (first new capability)
- New seat pillars/selling/: the shipping-only Marketplace pipeline (staged -> listed -> sold -> shipped -> closed; no pickup stage exists, by Joseph's rule). Net-proceeds math is a separate pure module (calc.js), unit-tested: predicted vs actual nets, fee as an editable assumption (default 10%, labeled as an assumption to confirm against seller terms — never a hidden constant). Marking an item sold publishes its ship-by date to the deadlines bus; shipping clears it. A payout reaches the money bus ONLY when Joseph taps "Record payout to bus" — nothing is published silently (ChatGPT's contract). Desk gained the Selling door; registry marks it live.

##### [2026-11-09] Sebastian: revamp tranche 5b — Garage (hybrid SUV)
- New seat pillars/garage/: vehicle ledger for the vehicle. Maintenance items carry DUAL triggers (miles and/or months since last service); status (ok / due soon / overdue) is computed by whichever trigger lands first, and the next due date publishes to the deadlines bus on every render, so Time and the desk show it. Fuel log computes real MPG and cost per mile across the logged span. Math is a separate pure module (calc.js), unit-tested (MPG span math, dual-trigger states). Intervals ship as clearly-labeled STARTER values with in-page editing — the owner's manual is the authority, and the page says so; nothing about the car's record is invented (no trim, no mileage pre-filled).

##### [2026-11-09] Sebastian: revamp tranche 5c — Bossa Piano Studio
- New seat pillars/piano/: a practice studio built on Joseph's actual comping — bass root on 1, fifth on 3, two chord tones up top, stabs on the classic bossa figure (1, a-of-1, &-of-2, &-of-3, 4) — playable through a Web Audio synth at any tempo, with a beat indicator. Chord library (16 bossa voicings, tap to hear + spelling), ii-V-I-vi player in all 12 keys (with bossa color: m9, 13, maj9), a clean-rep ladder (8 clean reps = +4 BPM, misses reset), a chord-quality ear trainer with a kept score, and a practice log. The music math is a separate pure module (music.js), unit-tested (spellings, progressions in C and F, voicing order). Synth tones are labeled as synth — the rhythm and voicings are the substance.

##### [2026-11-09] Sebastian: revamp tranche 5d — Bastion (mountain prep & storm watch)
- New seat pillars/bastion/: preparedness ledger for the mountain community. Inventory with per-item weight (live totals by location: bag/house/car), expiry radar that publishes expiries to the deadlines bus, three scenario checklists (72-hour bag, car kit, house shelter-in) with computed readiness percentages, and paste-import that parses quantity formats ("2x Name", "Name — 3", list markers) — built for Joseph's existing "Bugout gear" list. Storm watch is a foreground National Weather Service panel (points/forecast/alerts for 34.82057,-118.94543) with fetch time shown and an honest failure state; the footer states plainly that it does not monitor in the background and is not an emergency alert system. Math module unit-tested (weights, import parsing incl. a caught-and-fixed qty-prefix bug, readiness).

##### [2026-11-10] Sebastian: revamp tranche 5e — Athenaeum, Odyssey, Privacy, Records (all eight new capabilities now built)
- Athenaeum: idea vault where refinements APPEND with dates (the spark is never overwritten), a resurfacing engine (ideas quiet for 30+ days come back on their own; logic unit-tested), and a reading/history shelf with cause -> event -> consequence chains.
- Odyssey: trip files whose depart/return dates publish to the calendar; packing lists generated from the trip itself (nights counted, cold/rain/beach/work/driving/Violet rules — every line traces to a rule, unit-tested); pre-departure home checklist; Away Mode writes the shared meta the desk reads.
- Privacy: California DROP tracker (dates/states only — the page itself warns never to store the DROP ID), a broker ledger whose "confirmed removed" state auto-schedules a 6-month recheck on the calendar (brokers relist; the recheck is the point), and an account inventory. Joseph's DROP is still unsubmitted per his own word (2026-10-29) — the tracker starts at "not submitted," his call when.
- Records: document registry (metadata + where the original lives; never the only copy — the footer says so), renewal radar on the bus, and the school shield: school-category items flag URGENT at <=7 days (classify logic unit-tested).
- All eight new capabilities from the brief now exist as real tools. Remaining revamp work: the hub's own revamp (live doors, global search, deck backup, away banner), the seat completions (Hermes billers, Icarus analytics, Argus EXIF, Kairos ICS), and the Hearth deck-project wiring.

##### [2026-11-10] Sebastian: revamp tranche 6 — the hub's own revamp (live desk)
- desk-strip.js is now the desk live layer, replacing the plain tranche-2 strip: (1) an operating-picture band — away banner when Odyssey's Away Mode is on (with the count of deadlines landing during the trip), overdue + next-14-days from the bus, sales-on-bus and open-deadline totals; (2) LIVE DOOR LINES — every capability door's status is computed from that capability's own store (Selling counts, Garage's next service, Bastion's packed weight, Privacy's broker progress, Piano's ladder BPM, the next trip, the next deadline), replacing static "Live" text wherever real data exists; (3) global search across all capability records (items, documents, ideas, gear, trips, brokers, events) with links; (4) full-deck backup/restore buttons using the bus's versioned dump (confirm-gated restore). Summarizers are pure and unit-tested (door lines, index build, search). The visual theme is unchanged — the desk finally reports the deck's real state instead of describing it.

##### [2026-11-10] Sebastian: revamp tranche 7 — seat completions (Hermes, Icarus, Argus, Kairos)
- Hermes: all 60 researched billers wired as a finder — pick a biller, get the exact Gmail search (real sender domains OR statement subject lines), open or copy it; plus five triage lanes as saved searches (bills, receipts, security, travel, old bulk). Still manual-first: Hermes builds searches, deletes nothing, opens no mailbox.
- Icarus: the journal is now an analytics instrument. Log a closed trade and all 30 researched rule checks execute against it via a small safe formula interpreter written for the purpose (grammar: arithmetic, comparisons, ternary, abs/len/trim/lower/contains — no eval()). Previous-trade context (revenge, martingale, streaks, same-symbol) derives from the journal itself; the research's $10k-bankroll constants scale to the user's bankroll. Evaluator verified against hand-computed cases; all 30 formulas parse and run. The 25 metrics ride along as a formula reference with worked values.
- Argus: a real EXIF inspector — a minimal JPEG/TIFF parser (IFD0 + Exif + GPS sub-IFDs) that reads a photo on-device, names its tags from the researched 40-tag table, states what each leaks, and decodes embedded GPS to coordinates. Proven on a synthetic EXIF file whose GPS decodes to the mountain community. Originals are never modified or uploaded.
- Kairos: calendar export (RFC 5545 .ics of the user's events, format-matched to the researched test calendar; escaping verified) and recurring events that expand into dated occurrences, so countdowns, the bus, and exports stay exact.

##### [2026-11-10] Sebastian: revamp tranche 8 — Hearth deck-project wiring (hephaestus-hearth repo)
- Hearth gains the deck project as a working panel: Joseph's real spec (23x10 field, 21 courses of 2x6x12 staggered on framing, ledger/flashing details, jack-and-stage method, blueprint Rev 7) and his own 8-step work sequence as checkable stages. Each stage takes a target date that publishes to the hub deadlines bus (Hearth loads the hub's kit/bus.js — same origin, shared store), and checking a stage done completes its calendar entry.
- Also fixed in Hearth's service worker: its activate handler deleted EVERY same-origin cache (the bug ChatGPT caught in the hub's worker) — now scoped to hephaestus-hearth-* caches, cache bumped to v2, deck.js added to the shell.
- Honest note for the record: rooms/notes in Hearth remain placeholder shells by their author's design ("this shell does not guess"); the deck panel is the first real project data the pillar holds. A full Hearth build-out is a scope call for Joseph/Claude, not something to fake here.

##### [2026-11-10] Sebastian: revamp tranche 9 — the missing door sheets (a real defect, found by Joseph)
- Joseph opened the hub and reported the new doors were "titles and nothing else." He was right. The desk's click handler (hub.js) intercepts every [data-open] tap, prevents navigation, and opens a <dialog id="sheet-..."> — and I had added the nine new door ROWS without their SHEETS, so each tap fell through to a scroll-into-view and died. The capability pages behind them were live the whole time; the desk itself was broken for every new door. Root cause is mine: I verified pages by URL, never by tapping through the desk's own interaction model.
- Fix: full sheets for all nine (money, selling, garage, piano, bastion, athenaeum, odyssey, privacy, records) in the desk's own idiom — kicker, a Today line, real description, Open + Code actions. The Today lines are live: desk-strip fills each sheet's span from the same computed door lines as the rows. Static check added to the workflow: every data-open value must have a matching sheet id (now 20/20).
- Standing lesson, recorded: verifying a page exists is not verifying the product works. Click-paths get tested, not just URLs.

##### [2026-11-10] Sebastian: click-path verification harness (prompted by Joseph: "All should work not just 2")
- Built a standing test harness (~/workspace/hubtest/test.mjs, headless Chrome + puppeteer-core): it opens the desk, TAPS every [data-open] door, asserts the matching sheet opens carrying a working Open action, then visits all 14 capability pages asserting real rendered content, live controls, and zero page errors. Local run: ALL PASS (17 door rows + drive/desk/fleet entries; the desk and fleet sheets are informational by design and carry no Open pill). Argus's cross-fetch of the Titan preview data and Bastion's NWS feed both confirmed reachable from production (200 / redirect-followed 200).
- Production equivalence: every live file the harness exercised was byte-compared against the tested local copies — 23/23 identical (desk, desk-strip, all 14 pillar pages, the key app scripts, Hearth's deck.js). The live site is the tested site.
- This harness is now the gate for future desk work: no tranche ships on URL checks alone again.

##### [2026-11-10] Sebastian: Athenaeum import now MERGES (for the ChatGPT idea scrape)
- At Joseph's direction, ChatGPT is being prompted to mine his ChatGPT history for his best ideas and return structured JSON (title, spark in his words, first-seen date, tags, refinement chain, source chats, strength 1-5). Athenaeum's import was replace-only, which would have wiped the vault on import — it now merges: ideas match by normalized title, chains append only the entries they lack, source/strength are adopted when missing, and the toast reports added vs updated counts. The merge function is pure and unit-tested; idea cards now render their source and strength. Prompt lives at ~/workspace/chatgpt_athenaeum_prompt.md; the returned JSON comes back to Sebastian for validation and conversion before Joseph imports it.

##### [2026-11-10] Grok: WS-HUB — desk formatting + logic pass, then the interactive deck layer (PRs #7, #11, #12)
- Logic fixes: Kairos reference dates no longer count as overdue (the desk read "16 overdue · New Year's Day"). Kairos "Next" no longer shows a past date. The band's search form was nested inside the focus form and got dropped by the parser; it's now its own form. All 19 sheets deep-link. Backup includes prometheus-hub.* keys. Counts are computed from the rows. Fleet reads Paused everywhere, sylade.html included. The dock and noscript list all 14 wings. Sheet titles match their pages. The SW caches the live-layer scripts.
- Formatting: the op-* band was unstyled; it is now styled. Sheets show the title first, then Today. Phone rows wrap long status lines.
- New desk-deck.js: "/" or Ctrl+K palette (doors, device records, upcoming fixed dates), wing group chips + filter with remembered state, sheet Prev/Next with "On this device" counts and Copy link, daily Desk rounds with a streak, and a Resume chip. Verified on production with headless Chrome: 0 page errors, 20/20 doors, 14/14 wing pages. The Drive v2 Argon deck was not deployed, per Sebastian's review. Manifest: Drive incoming HUB-GROK-manifest_20261110-1715.md.

##### [2026-11-10] Grok hub loop: module strip on every pillar, phone desk unblocked
- Pillar pages: the module row is on its own line. On a phone it had collapsed to nothing; on a wide window the page you were on sat past the end of the row. Previous and next sit on the ends, the current module is the light pill, and [ ] or Alt+arrows move between modules. Tab offers "Skip to this module."
- Desk on a phone: the search field no longer covers the module list. Group chips wrap, and the modules scroll in their own row. Pin and hide stay on a wider screen. Shell cache is v10.

##### [2026-11-10] Grok hub loop: home desk on the kit
- The home desk now loads kit/prometheus.css before styles.css, so Outfit, the pearl ink, cyan and lavender, the 22px radius, and the glass tokens are the ones on the page. The copied :root block is gone. Cards, panes, and the shortcut sheet use those tokens. The field and the veil stay. Fleet Command stays paused.
- Shell cache is v11 and includes the Outfit woff2 files. Headless check: Outfit 300/400/500 loaded, computed font-family is Outfit, no page errors, search and all 14 modules open, the shortcut sheet opens, pillar pages still render. Phone search still sits above the module row.

#### 2026-11-10 (night) — Sebastian: correction — restore of Grok's day stands down
My 5ec47d9 "restore" was the wrong call: Joseph had Grok's live state as his product, and rolling the tree back to the pre-Grok baseline removed work he could see and use. This commit returns the tree to Grok's head (1ff7d9b) exactly. The audit findings stand as findings (empty Midas memo, 37/60 billers, duplicate 2027 packs) — they never required a rollback. No further hub changes from Sebastian without a diff list Joseph approves first.

#### 2026-11-10 (night, later) — Sebastian: completions on Grok's build, per Joseph's directive
Joseph: "Now fix it to my standards. Build off each others work. If you say its half done go more." So: Grok's desk and wiring stay exactly as shipped; what follows only completes what was dropped-but-not-wired, and fixes the seed-vs-stored gap.
- Apollo: lookup now serves the full datasets — foods 900 (300 shipped + parts 2-3 from pillars/apollo/data/, deduped by name), exercises 450. Lookup headings corrected to the real counts.
- Garage: Grok's schedule.js seed only reached FRESH profiles. Added a one-time migration in his app.js (his KIA/kiaSet idiom): stored starter services are brought to the severe-use factory set — serviced items keep their name (history links by name), unserviced take factory names, missing factory items are added. Verified on a simulated legacy profile (oil 8000/12 -> 5000/6, name kept).
- Hermes: Grok's phishing-lures.js (23 sourced lures, richer fields than mine) was never loaded. New lures-panel.js renders it (pattern, tell, how-to-check, source) into a new #hermes-lures section; index loads his file + the panel.
- Piano: standards.js (built earlier from the reset-day extraction) was in the tree unreferenced. Section + Play wiring added; 40 standards render with Changes strips.
- Privacy: brokers-data.js was in the tree unreferenced. Union-merge added (existing brokers/states untouched; ledger 12 -> 42 on a fresh profile) and each broker row now links its verified opt-out URL.
- Athenaeum: history-seed.js was in the tree unreferenced. Seed block added — 40 cause->event->consequence entries shelve once.
- Bastion: alerts.js was in the tree unreferenced. Alert-types panel added, plus the Red Cross 72-hour baseline as a scenario (items taken from Grok's own data/frazier-readiness.json).
- Selling: fee preset select (Facebook 10 / Mercari 10 / eBay 13.6 / Poshmark 20) from the reset-day fee pass.
- Verified: full click-path harness on Grok's desk (doors pass; only the 2 known sandbox artifacts — Argus fetching live Titan data, Bastion's NWS call), targeted renders for every count above, node --check on all touched JS.
- NOT touched: Grok's desk-home.js, hub structure, Kairos/Icarus sets (verified no duplicates in his tree), Money, Midas, Hearth, Titan, Fleet.

#### 2026-11-10 (night) — Sebastian: Athenaeum ideas now ship in the pillar
Joseph's correction: he sent the ChatGPT extractions to Sebastian to merge — handing him an import file to run himself was Sebastian pushing the work back. The canonical 11-idea set (v2 reconciliation, 39 chain entries) now ships as pillars/athenaeum/ideas-seed.js and app.js seeds it into the vault on open: matched by title, missing chain entries appended, existing vault content (imported or hand-typed) preserved, runs once. Verified fresh (11 ideas / 39 chains / 0 dupes) and with a pre-existing hand-typed idea (12, his kept). Future canonical sets ship as updated seeds the same way; the in-app Import remains for anything else.

#### 2026-11-14 — Sebastian: dataset campaign (all 27 pillars on real data), then design waves 1–2
Joseph's direction (Nov 12): the hub "falls short — design and scope; every pillar is ass with placeholders." Order of work set by him: datasets first, design second, frequent updates. On Nov 14 he also revoked the sample-data privacy posture for the hub ("I dont care about privacy i can always add a passcode") — pillars may carry his real data; literal credentials/keys still never ship.
- Datasets, all shipped and live byte-verified: Garage gains the second vehicle (2021 Yamaha MT-07, full factory dataset under mt07.* keys) and hand-rolled interactive 3D for both vehicles; Money carries the real Citi Flex book in pillars/money/real.js with both loan models labeled ($941.38 textbook vs $952.19 actual); Games' real 16-game library restored (an earlier sweep had replaced it with "Example:" titles); Selling runs the real MLT pipeline; Piano ships 40 standards with form + section maps; Privacy brokers 47 with published opt-out routes for 45; Odyssey is the real Manila & El Nido trip (2024-08-30→09-09); Kin, Mythos, Continuity, Argus, Observatory (8 canon-derived subjects), Foundry (honestly 0 shipped / 0 in progress / 11 concept) all on real data. Xien deleted from the Mythos canon at Joseph's direct order (Mythos scope only; source archives untouched). Deck gains an opt-in passcode gate (deck/lock.js, SHA-256 hash only, session unlock; pillar pages not gated).
- CI lesson, learned expensively: checks was red all day because tools/guard/money.mjs failed on the real Money book — the privacy policy change had been applied to the unit test but not the guard. Fix d7020eb allow-lists pillars/money/real.js with the reason recorded (probe-verified the guard still fails planted amounts elsewhere). Standing rule since: hub verification = the full CI step list, and a policy change goes to every gate that enforces it.
- Design waves 1–2 shipped the same day (presentation only; data/store/APIs frozen; every build screenshot-reviewed at 1280 + 390 before shipping): Selling, Games, Money, Mythos, Odyssey; Argus, Foundry, Observatory, Kin, Continuity (head 34b4554, checks green).

#### 2026-11-15 — Sebastian: design waves 3–4, campaign complete; Hermes count fix
- Wave 3: Apollo, Piano, Athenaeum, Garage, Kairos. The browser-proof gate then caught a real bug of mine: ATH-7 reads .ath-rowmain b as result titles and my Athenaeum register redesign had put each row's day numeral in a <b> — fixed in c2f74a5 (numeral is now a styled span). checks + proofs-live green on c2f74a5. (Piano's red run that day was a proofs-live race against the Athenaeum deploy, not a Piano defect.) Standing rule extended: the local gate must include proofs/run.py, not just the static legs.
- Wave 4a: Hermes, Icarus (34 market days — 29 full + 5 early; corrects an earlier 35 count), Bastion (includes a fix for the inventory expiry pill, which never rendered — the kit honors `html`, not `innerHTML`), Records, Privacy. All byte-verified; checks + proofs-live SUCCESS on b82691f.
- Wave 4b: Sylade (calling card; presence-only scope kept, no new content), Polis, Aether, Forge (standings from Titan's real 168-score ledger), Hearth (job book; also repairs the kit's stretched-checkbox layout), and the deck itself (CSS-only; repairs a malformed .rx-read rule whose background/border/glow had been silently dropped). Final campaign head 2758d95: checks SUCCESS, proofs-live SUCCESS, 11/11 wave-4b files byte-match live. All 27 surfaces now redesigned around real data.
- Follow-up fix a07b49a: Hermes' "Find a bill" heading still said 60 known billers (pre-dating Grok's second biller batch) while the data carries 97; both Hermes counts are now computed from BILLERS / PHISHING_LURES at render.
- Orphan audit, no deletions: pillars/hermes/lures.js is a proven orphan (unreferenced; superseded by phishing-lures.js) but the push route cannot delete files, so it stays. The duplicated collaborators/ and docs/agents/ subtrees inside five pillars and the root sylade.html were left untouched per Joseph's preservation rule.
- NOT touched throughout: Titan (locked_link_only), Midas (link_only), Fleet (paused), all pillar data semantics, store keys, and the seed-once migrations.

### apollo's own log

### Apollo Temple: shared log

Newest first. Every contributor (Claude and every AI) adds a dated 2-3 line entry after a change.

##### [2026-11-14] Grok: SR Legacy values on the first 300 foods
- Where the 2026-11-10 shipped audit has a number, kcal, protein, fat, carb and fiber now match it, and `fdc` is the audit's correct id or the shipped id when that id already matched the description. 61 foods changed. Lookup still adds a chosen portion to the meal list.
- 48 descriptions the audit could not match are unchanged and tagged `src: "unmatched"`. Four null fiber cells stayed as shipped. Foods 301-900 and all 900 names are untouched.

##### [2026-11-09] Sebastian (acting integrator, for Claude): non-Titan homework merge
- APO-GEM-01..06 + APO-MUS-01 delivered to the pillar's Drive incoming, reconciled by Gemini into the pillar MERGED_MASTER + SPEC, and verified against the original drops by Sebastian (counts; Muse's spec-check merged in full). Tasks closed in docs/agents/queues.json; board re-rendered from the hub.

##### [2026-11-05] Claude: the Prometheus layout
- This pillar got the standard files (AI_START_HERE, CLAUDE, homework in docs/agents/, this log, the scorecard) and its Drive folder `Prometheus Hub/Pillars/Apollo Temple/`. Homework for every AI is in docs/agents/QUEUE_*.md.

### argus's own log

### Argus Album: shared log

Newest first. Every contributor (Claude and every AI) adds a dated 2-3 line entry after a change.

##### [2026-11-10] Grok: coin-photo standard stress test (WS-ARGUS)
- Added `research/ARGUS-GROK-coinphoto-stresstest_20261110-1707.md` + manifest: 12 findings (5 High) on Argus 20 rules + Titan master-v1/QC + P1/P2 briefs at small denominations and worn dates (size normalisation, size-blind px/mm floor, worn-date vs mismatch rule, 4000 px fallback under the floor, naming regex 2/14). Proposals only; no Titan files touched.

##### [2026-11-10] Grok: HEIF/AVIF/video metadata table (WS-ARGUS, Prometheus reset)
- Added `research/ARGUS-GROK-exif-heif-video_20261110-1702.json` (131 rows, same schema as the 40-row JPEG table) + manifest: ISO BMFF, QuickTime Keys/UserData, 3GPP, Apple udta, HEIF items/properties/groups, AVIF, Android Motion Photo, C2PA. Every tag_id string-matched to its cited source. Data only; `exif.js`/`tags.js` untouched (integration notes in the manifest). Drive copy in the pillar incoming folder.

##### [2026-11-09] Sebastian (acting integrator, for Claude): non-Titan homework merge
- ARG-GEM-01..05 + ARG-MUS-01 delivered to the pillar's Drive incoming, reconciled by Gemini into the pillar MERGED_MASTER + SPEC, and verified against the original drops by Sebastian (counts; Muse's spec-check merged in full). Tasks closed in docs/agents/queues.json; board re-rendered from the hub.

##### [2026-11-05] Claude: the Prometheus layout
- This pillar got the standard files (AI_START_HERE, CLAUDE, homework in docs/agents/, this log, the scorecard) and its Drive folder `Prometheus Hub/Pillars/Argus Album/`. Homework for every AI is in docs/agents/QUEUE_*.md.

### hermes's own log

### Hermes Post: shared log

Newest first. Every contributor (Claude and every AI) adds a dated 2-3 line entry after a change.

##### [2026-11-09] Sebastian (acting integrator, for Claude): non-Titan homework merge
- HER-GEM-01..05 delivered to the pillar's Drive incoming, reconciled by Gemini into the pillar MERGED_MASTER + SPEC, and verified against the original drops by Sebastian (counts; Muse's spec-check merged in full). Tasks closed in docs/agents/queues.json; board re-rendered from the hub.

##### [2026-11-05] Claude: the Prometheus layout
- This pillar got the standard files (AI_START_HERE, CLAUDE, homework in docs/agents/, this log, the scorecard) and its Drive folder `Prometheus Hub/Pillars/Hermes Post/`. Homework for every AI is in docs/agents/QUEUE_*.md.

### icarus's own log

### Icarus Stake: shared log

Newest first. Every contributor (Claude and every AI) adds a dated 2-3 line entry after a change.

##### [2026-11-14] Grok: metric notes on the 20-trade sample
- Sharpe now divides by the sample standard deviation 54.6477 (the "standard deviation of P/L" row), Sortino's downside is 39.2441 net and 38.6523 gross, and the gross ulcer index is 0.7783, matching the Martin ratio note.
- Worked values were already -0.0009, -0.0013 and 0.8082. No `value` field changed. The journal still does not trade.

##### [2026-11-09] Sebastian (acting integrator, for Claude): non-Titan homework merge
- ICA-GEM-01..06 delivered to the pillar's Drive incoming, reconciled by Gemini into the pillar MERGED_MASTER + SPEC, and verified against the original drops by Sebastian (counts; Muse's spec-check merged in full). Tasks closed in docs/agents/queues.json; board re-rendered from the hub.

##### [2026-11-05] Claude: the Prometheus layout
- This pillar got the standard files (AI_START_HERE, CLAUDE, homework in docs/agents/, this log, the scorecard) and its Drive folder `Prometheus Hub/Pillars/Icarus Stake/`. Homework for every AI is in docs/agents/QUEUE_*.md.

### kairos's own log

### Kairos Meridian: shared log

Newest first. Every contributor (Claude and every AI) adds a dated 2-3 line entry after a change.

##### [2026-11-09] Sebastian (acting integrator, for Claude): non-Titan homework merge
- KAI-GEM-01..05 + KAI-MUS-01 delivered to the pillar's Drive incoming, reconciled by Gemini into the pillar MERGED_MASTER + SPEC, and verified against the original drops by Sebastian (counts; Muse's spec-check merged in full). Tasks closed in docs/agents/queues.json; board re-rendered from the hub.

##### [2026-11-05] Claude: the Prometheus layout
- This pillar got the standard files (AI_START_HERE, CLAUDE, homework in docs/agents/, this log, the scorecard) and its Drive folder `Prometheus Hub/Pillars/Kairos Meridian/`. Homework for every AI is in docs/agents/QUEUE_*.md.

### 16 December 2026 · Astra · shared preview under review

Hub #120 now pairs the opt-in root atlas with Worlds #3 at `0aab4b8c2a7828d3be75302c11cd0ad2a1b99b0c`. All 42 panoramas are in the preview. Local Chromium opened 62 actions across 26 applications in two layouts. The remaining gateways and proposed places keep their status. See `docs/architecture/V41-LIVING-CITY-REVIEW.md` for the media handoff and outstanding gates. Production, independent acceptance and physical testing remain open.

### 16 December 2026 · Astra · Athenaeum question desk

Retained Athenaeum's native store, provenance and append-only editor. Added readback for dropped writes and a stale-editor guard. The offline journey exposed a missing static import in the deck's audio dependency graph. The worker now includes voice.js. Test data stays inside a disposable browser context.

### 16 December 2026 · Astra · Theatre and fictional sky

Worlds #3 at `9c418a20616433ba864a7837ef7a817b307d7d5b` adds the v2 map without changing any image. The held #127 fixture exercises R33's real stage in a disposable profile. The Mythos app, vault and owner release gates stay separate.
- **2026-12-26 (Neon / fort94)**: The Fort — ring/shape confirm count matches actual buildable tiles and blocks.
- **2026-12-26 (Neon / fort95)**: The Fort — menu search updates list aria-label and labels hits with their true group.
- **2026-12-26 (Neon / fort96)**: The Fort — big map labels de-overlap nearby towns, lord, and raiders' camp.
- **2026-12-26 (Neon / fort97)**: The Fort — build queue shows ETA on queued sites and keeps current goal visible.
- **2026-12-26 (Neon / fort98)**: The Fort — goal and works pills stay visible below warning strip during raids.
- **2026-12-26 (Neon / fort99)**: The Fort — toast expiry raised to 5.5s (5s floor) with explicit Dismiss button on linked toasts.
- **2026-12-26 (Neon / fort100)**: The Fort — Tour this town label and showTown title reflect current browser town name.
- **2026-12-26 (Neon / fort101)**: The Fort — second-copy save prunes old daily snapshots, retries on quota, and decouples daily copy from primary backup.
- **2026-12-26 (Neon / fort102)**: The Fort — caravan timers show sub-minute/hour+min/day formatting, return ETA at gates, and planned load while loading.
- fort103 (Sebastian): #card:has([data-sure]) z-index 8 so paint/ring confirm sits above build tray (was z3, tray later in DOM, --tray unset); test mythos-fort-confirm-layer. Neon fort94-102 merged with it.
- **2026-12-26 (Neon / fort104)**: The Fort — Stores panel promotes Rules and town habit toggles above wares and How it works.
- **2026-12-26 (Neon / fort105)**: The Fort — watermill placement requires adjacent river, pond or moat and explains dry ground.
- **2026-12-26 (Neon / fort106)**: The Fort — build queue renders real goal.say and progress instead of Current goal: undefined.
- **2026-12-26 (Neon / fort107)**: The Fort — toast layer z12 above tray/card with 44x44 reachable Dismiss x and post-paint perch.
- **2026-12-26 (Neon / fort108)**: The Fort — stores hover and phone tap breakdown for every resource (timber/beams/planks/firewood, food kinds, stone/iron/gold, cap, rate/min, last-5m).
- **2026-12-26 (Neon / fort109)**: The Fort — build menu and placement detail show L1 production rates, inputs, and workers from realm constants.
- **2026-12-26 (Neon / fort110)**: The Fort — goal chain teaches granary early right after fields (food cap 700 unchanged per Joseph ruling).
- **2026-12-26 (Neon / fort111)**: The Fort — wire FM-3 sound cues (build/raid/casualty/toast/caravan/season), mute/volume, no autoplay pre-tap, fall fallback, and 0 A.D. CC BY-SA 3.0 attribution.
- **2026-12-26 (Neon / fort112)**: The Fort — keep menu base prices stable, clear ghost form on piece switch, and show Base price on enlarged cards.
- **2026-12-26 (Neon / fort113)**: The Fort — allow watermill placement beside player pond/moat and shallow shoreline water edges with clear pond/moat guidance.
- **2026-12-26 (Neon / fort114)**: The Fort — cross-link watermill, pond, moat, and dock search metadata and verify group icon/purpose coverage.
- **2026-12-26 (Neon / fort115)**: The Fort — fort115: heavy loads (>=12 stone/logs/beams/planks/iron) dispatch carts instead of hand-carrying; porters carry light loads only.
- **2026-12-26 (Neon / fort116)**: The Fort — fort116: literal centered stone blocks on carts, distinct logs/beams/planks bed stacks, and per-wood-kind cart delivery animation.
- **2026-12-26 (Neon / fort117)**: The Fort — fort117: Joseph per-good hand-carry caps in haul.js (stone 2, beams 0, logs 0, planks 4, gold 200, firewood 6, iron 2, food/bread/grain 10, tools 2, cloth 2, barrels 0, water 2); carts haul the rest.
- **2026-12-26 (Neon / fort118)**: The Fort — fort118: restore base per-tile menu price immediately after paint commit in main.js (fixes post-paint price shift).
- **2026-12-26 (Neon / fort119)**: The Fort — fort119: per-home storage (food/firewood/spare clothes + water/tools/blankets), home-first consumption, cart/hand replenishment jobs, home card & ledger visibility, safe save migration.
- **2026-12-26 (Neon / fort120)**: The Fort — fort120: wire home-storage SVG icons (HOME_ICONS in homestores.js/ledger.js), water/blankets CALL metadata, and cart/pantry/blankets/bucket menu search aliases.
- **2026-12-26 (Neon / fort121)**: The Fort — fort121: style home-storage SVG icons in fort.css, add icon pills to ledger homesRow, and surface in-homes food/firewood line in storeBreakdown.
- **2026-12-26 (Neon / fort122)**: The Fort — fort122: ground floating trees via per-cell scanned-atlas trunk foot offsets (`TREE_FOOT_PH`/`TREE_FOOT[16]`), street-view ortho lift guard (`uEye.w > 0`), and slope-aware `treeSink()` embed.

- `2026-12-26` **Neon (`fort123`, branch `neon/fort-123`)**: Cart batching (`CART=160` fill across queued sites sharing a depot), multi-drop staging (`h.drops` with nearest-next stop routing and exact conservation on mid-route cancel), unthrottled parallel cart/porter dispatch, idle villager hauler/builder assist + parallel builder split across ready sites (`haul.js`, `foreman.js`, `realm.js`). Zero economy constant changes. Unit tests: 39/39 pass (`mythos-fort-cart-batching.test.mjs` + builders/haul/cart-hauling/hand-caps).
- `2026-12-26` **Neon (`fort124`, branch `neon/fort-123`)**: Priority Queue UI & click-path audit: added `#1/#2` rank badges (highlighted for priority/held), `Pause`/`Resume` toggle alongside `Do first` (44×44 touch targets) in `worksPage`/`worksLive`/`worksSheet`, auto-unhold on promote, and guarded both `#card .job` (400ms rebuild) and `#sheet-b` (`worksSheet`) against DOM rebuild under active tap (`!matches(':active')`). Unit tests: 5/5 pass (`mythos-fort-priority-queue-ui.test.mjs`, `mythos-fort-build-queue-eta.test.mjs`).
- `2026-12-26` **Neon (`fort125`, branch `neon/fort-123`)**: Phone fullscreen & responsive thin-strip fix: `100dvh`/`100vw` canvas + `--safe-l`/`--safe-r` landscape notch insets, `visualViewport` + `orientationchange` resize tracking in `main.js`, PWA fullscreen meta tags in `index.html`, and short-viewport / compact-portrait tray & dock caps (`#tray.menu` capped to `36dvh`/`<=196px` on `max-height: 560px` and `38dvh`/`<=260px` on compact portrait, hiding `#pills` during build mode on short viewports so the 3D canvas is never squeezed to a thin strip). Unit tests: 29/29 pass (`mythos-fort-mobile-viewport.test.mjs` + warn/priority/batching).

- 2026-12-26 **Astra (fort126, astra/fort126-craft-and-stores)** Stage joined buildings from the foundation through individual chimney courses and rafters. Replaced wing-first sequencing and overlapping structural phases. Material-aware cues and shorter seating arcs use the existing work clock. Tested with the builders, houses, homes and sequence suites. No economy or save fields changed. Branch only. FM-8 pending.

- 2026-12-26 **Astra (fort127, astra/fort126-craft-and-stores)** Edit floors by tile and raise a single corner of an L house. New footprint editor keeps linked cores level, yards open and separate wings independently editable. Mixed heights survive turns. Roof joints receive flashing. Tested 78 checks and registry, Chromium 390×844 clicked High L, Floors, 2→3→1→2, Done and Build. Verified the saved footprint 20/11. Also restored 12px phone dock labels after reproducing the fort125 regression. Branch only. FM-8 pending.

- 2026-12-26 **Astra (fort128, astra/fort126-craft-and-stores)** Count whole goods on bounded loading aprons and open camp racks. Replaces the ten and hundred unit visual grouping for stored materials. Keeps fort117 and fort123 load rules, reserved goods and the food 700 ruling. One visible piece per whole item up to the finite rack, with the reserve in Your stores. Levelling and rotating a warehouse moves the yard. Tested 65 existing transport, stores, timber and yard cases and 3 rack cases after correcting the expected beam capacity to 640. Branch only. FM-8 pending.

- 2026-12-26 **Astra (fort129, astra/fort126-craft-and-stores)** Pack the 62 Gemini art groups for on-demand use. 671 public game sheets from From Gemini processed with Sharp, 104 indexed atlases plus nine separate UI textures. Source name and SHA-256 allowlist excludes personal portraits. No Drive keys, masters or likeness substitutions. Tested all sheet IDs, WebP sizes and row spans. Runtime binding follows. Branch only. FM-8 pending.

- 2026-12-26 **Astra (fort130, astra/fort126-craft-and-stores)** Open the workshop book from rooms, building cards and Towns. Painted goods retain the old offline fallback. GA-50 role portraits, GA-56 fire and dust, seasonal cover and GA-59 loading art are bound to the interface. No named character remapped. Tested five art and face cases. Clicked plate links, chapter, next, previous, Escape and Close at 390 by 844. Market Size charged 158 wood and 86 stone for 3 by 4. Synthetic undated market threw on Towns, now omitted from the dated log and retested. Branch only. FM-8 pending.

- 2026-12-26 **Astra (fort131, astra/fort126-craft-and-stores)** Stack partial loads in supported ricks. The first browser view of the open yard exposed shallow sheets of goods. Fill compact stacks seven layers high before opening another bay. Four rack cases pass, including support below every unit and unique slots at capacity. Branch only. FM-8 pending.

- 2026-12-26 **Astra (fort132, astra/fort126-craft-and-stores)** Top up fort123 cart routes at departure and respect site headroom. Two separate 24-stone orders queued during loading now leave together, with the held one left behind. Previously a later order waited for the return trip. Shared source, first stop, 160 load limit, porter caps, crew counts and cancellation accounting retained. The old greater-than check could add a whole load to a full 560-unit site. Also preserve delivery event contents. Tested 44 cart, haul and yard cases. Branch only. FM-8 pending.

- 2026-12-26 **Astra (fort133, astra/fort126-craft-and-stores)** Provide native browser full screen and bound short viewport controls. The fort125 viewport sizing remains. View tools offers a capability-gated toggle, tracks external exits and keeps the tool list scrollable. Short landscape cards leave the other half of the scene open. Tested in local Chromium at 390 by 690 entering and exiting full screen, then 844 by 390. Six viewport and tap regressions. S24 browser chrome still requires device verification. Branch only. FM-8 pending.

- 2026-12-26 **Astra (fort134, astra/fort126-craft-and-stores)** Put a working crosscut saw on the lumber bench and feed the pit saw. The old yard blade was part of an immobile mesh. A toothed blade now travels through a split held log. Opposed pulls, arm reach and ejected chips share a clock. Pit travel is tied to the run rather than jumping through the log twice at level three. No production or recipe changes. Tested 14 bench and woods cases. Branch only. FM-8 pending.

- 2026-12-26 **Astra (fort135, astra/fort126-craft-and-stores)** Give haulers cargo frames and separate shoulders from the jaw. Long timber uses upright stakes, masonry a banded box and provisions woven sides. Preserve the load positions, hand caps and haul schedules. Town faces were enlarged through high necklines. Fit a throat under the rotating jaw, adjust scale on 24 outfits and lower the base tunic collar. Tested 19 model, bench and cart cases. Branch only. FM-8 pending.

- 2026-12-26 **Astra (fort136, astra/fort126-craft-and-stores)** Share the adult head fit across outfit changes. The broad regression run caught inconsistent facial vertices after changing outfits at the baths. Both outfits now use the same joint, neck and lift. All 18 identity, height, outfit and geometry checks pass on rerun. Branch only. FM-8 pending.

- 2026-12-26 **Astra (fort137, astra/fort126-craft-and-stores)** Keep the sawyer on clear ground and leave the clamps to close views. Regression repairs. The first bench anchor was the cutting edge. Use the worker’s foot position and rotate back to the blade. Show clamps at close zoom to meet the original town geometry limit. Preserve the menu reset order when exiting the floor editor. Tested all 16 twelve-building and menu-price regressions. Branch only. FM-8 pending.

- 2026-12-26 **Astra (fort138, astra/fort126-craft-and-stores)** Harvest one food per garden tile per game day into its home. Joseph approved and clarified per tile on 26 Dec. Each g tile in a residential kitchen or flower garden adds one food every 1500 simulation seconds. Courtyards and holes produce none. Existing caps and reservations take priority. Partial days survive save and restore and accrue through the existing away path. Ten storage tests pass. Base food 700 remains. Branch only. FM-8 pending.

- 2026-12-27 **Astra (fort139, astra/fort139-materials-and-construction)** Carry and stage individual construction pieces at stockyard scale. Read FM-8 and Neon. The fort116 renderer grouped ten stones or timbers into each construction prop and removed later stops at every drop. A single gauge now sizes store, cart and site models. Whole stones, logs, beams, planks and iron move over a two-second stop onto low skids on one tile. Loading and unloading project both ends without spending a resource twice. Trade convoys, food packs and salvage still use bundles. Tested 36/36 haul, cart, stockyard and staging tests including 160 loads, 560 on the ground, simultaneous moves and partial drops. No capacity, bill or timing changes. Live unverified.

- 2026-12-27 **Astra (fort140, astra/fort139-materials-and-construction)** Exercise paid wall strokes and demolition through confirmation. On fort138 the GitHub phone run tried to tap a hidden Build them button left over from a previous wall drag. Keep the in-game cost and demolition safeguards. The browser test now checks unchanged counts before confirming, then uses the visible named actions. Tested locally on a 384×832 touch viewport through demolition and undo, including a line of eight, ring of 32, stairs 2 to 3, Keep refusal and payment, house rotation and 36 wood salvage. No page errors in that excerpt. Full CI separate.

- 2026-12-27 **Astra (fort141, astra/fort139-materials-and-construction)** Rebuild warehouse receiving bays and furnish stores from inventory. The old open apron exposed iron, used ornamental goods and had no inspectable inventory. Keep the five GA-10 shells, give the player a real drying shed, log cradles and four open bins. Reserve three gates. Separate provisions, tools and valuables, and dry wares on the inside. Stock by bay shows exact per-store shares and overflow. The simulation still shares town inventory, with the presentation partitioned by level. Roof-off shelves have finite visible places. Homes display provisions on a cupboard. GA-31 adds stock icons. Local 390×844 taps opened the warehouse, Stock by bay, both floors and returned to the yard. Checked exterior images at 1440×900 and 390×844. Adjusted stairs and framing afterward. 50/50 receiving, inside, stockyard, character and building tests passed, registry passed. No prices, caps, loss or production changes. No live claim.

- 2026-12-27 **Astra (fort142, astra/fort139-materials-and-construction)** Hoist wall plates and time home construction to the paid bill. Read FM-8 and Joseph on proportions. The 21/10 test home was framing while still consuming its foundation. A new paid job preserves masonry-first order across delivery, use, waits, cancellation and saves. Old job accounts retain their original order. Numeric home plans follow the actual stone share, with a working tackle on an exterior wall per timber storey. Inspect a site for built, staged, inbound and outstanding counts. No cost or speed changes. Tested 25 focused cases, including worker transfer, no clipping through the low wing and 533/1598 masonry. Local 390x844 WebGL saw the first lift, readable tally, priority on/off, hold/resume and crew down/up. No production claim.

- 2026-12-27 **Astra (fort143, astra/fort139-materials-and-construction)** Put builders on the ropes, ladders and masonry courses on time. The old solo route took 228 seconds for the 105-second test home. Trips now fit the work clock. Masons brace and tap, carpenters swing and rebound, builders face the ladder and pull opposite falls. Keep lifts on the worker thread when changing crew size. No hand-carried raw logs at the site. Lower, intermittent dust stops during holds. Tested 41/41 builder, performance and rig cases and three more after reserving ladder descent. Saw both hoists locally on a staged WebGL L-house. No main merge or live claim.

- 2026-12-27 **Astra (fort144, astra/fort139-materials-and-construction)** Keep incoming news off the placement tile on phones. Reproduced the 384x832 Keep tap landing on the message about new residents. Kept dismiss and action buttons, moved the notice clear of centre when building. Tested 21/21 warning cases and WebGL tap went to the canvas, through Keep placement and demolition. Local review captures and the next prompt are attached. Joseph authorized Astra to merge tested Fort batches for this run. Sebastian still has the FM-8 independent click pass.

## fort145 — Neon detail inspection plates integrated (Sebastian, 2026-12-27)
- 512/512 Neon plates (393 building level, 42 entities, 77 goods) in pillars/mythos/fort/art/detail/ as SVG wrappers embedding the WebP (text-pushable; lazy-loaded, canvas fallback). Manifest art/detail-art-manifest.json v2, missing 0.
- detailpanel.js wired: building/site/field/lord/grove/caravan/raider-camp/catalog inspect (#inspect-piece), villagers. Goods/unit helpers exported+tested, ledger/army click surfaces not yet wired.
- Fix: footprintFor canonical FOOT [w,d] (warehouse 3x2, was 1x1). Production level-scaled via MORE.
- Playtest bullshit for Astra: carrier waits despite stock, queued=built, pooled substitution, save DB/multi-window, Tour/Walk freeze, offline>realtime, invisible toasts, duplicate goals, unaffordable queue, auto-place unreachable, HUD phantom counts, raid lost-nothing false, Floors null, decorative cart, wall/gate gaps, civic icon reuse, splash/fullscreen/night/speed-test 0-1fps.

## fort146 — Inspection, deliveries and saves (Astra, 27 Dec 2026)

[PR #269](https://github.com/jpavia10/prometheus-hub/pull/269) builds on #267 and Sebastian’s 7285994. The live game served all 512 files. The Fort 145 quarry helper still gave the same rate on internal grades 1 and 3. The branch now reads the actual multipliers and opens art from buildings, stores, bays, the ledger, trade and the unit guide. Chromium decoded 495 from menus and 17 from game cards with staged world state. The militia portrait has no separate recruitable unit. The fresh town and the upgrade from a synthetic Fort 145 save both survived reloads. The four-house benchmark shows earlier deliveries to the fourth foundation with a tradeoff for the middle houses. See [verification, inventory and limitations](../docs/agents/prompts/fort146-handoff.md). Sebastian to check the final head and validate Pages after merge.

## Fort 148 — From timber to stone (Astra, 28 Dec 2026)

Fort 147 merged in [#270](https://github.com/jpavia10/prometheus-hub/pull/270). Production matched all 32 checked release files and 512 illustrations. [#271](https://github.com/jpavia10/prometheus-hub/pull/271) adds a splitting floor, travelling gantry and slewing crane. Inspect one tile in Joseph’s town to upgrade or watch. Both paid builds finished in an isolated touch session. The pause test found that the old control updated its label without immediately recalculating production. The fix refreshes assignments and keeps waiting stone at the yard. Sebastian can recover the commits, video, tests and release commands from the [Fort 148 handoff](../docs/agents/prompts/fort148-quarry.md). No changes to prices, rate tables, town data or save format.

## Fort 149 — Raising the yards (Sebastian, 28 Dec 2026)

[#272](https://github.com/jpavia10/prometheus-hub/pull/272) from `706ab510`: lumber camp, sawmill and warehouse raise load-bearing timbers on the paid clock; Watch construction follows the site, delivery or hoist and returns to the prior camera. Local evidence: yard-raising unit tests 9/9; `check_construction.py --shots` exit 0 with warehouse hoist waiting at 20/120 beams, delivery resume, paid sawmill twin-pit upgrade, set-aside/resume and camera return asserted. Delivery check extended to crafted/foreman/raising/site/storehouse/woodyard plus 512 illustrations. Stamp `fort149-places9-highwater3`. No prices, rates, save format or economy changes. FORGE-3 zero-trend failure in run 52384358518 preserved and rerun on the integrated head. Details in the [Fort 149 handoff](../docs/agents/prompts/fort149-construction.md).

## Fort 150 — Carbon residential families (Sebastian, 28 Dec 2026)

Carbon CF-ARCH-01–03 (`721cf91`): roundhouse, cottage, house, townhouse and manor families grades 1–5 with interiors, integrated onto fort149. Residential+homes+inside tests 23/23 locally. Stamp `fort150-places9-highwater3`; delivery check covers cottages/homes/manor/roundhouse plus 512 plates. Screenshot webps remain on `carbon/fort-residential-architecture` (text-only connector push).

## Fort 151 — Ironworks (Sebastian, 28 Dec 2026)

Astra ironworks `1e2c59e` reconciled with fort149 Watch construction and fort150 Carbon: single woodwatch dialog/camera, construction first choice, mine/charcoal/forge/smithy in completed-building Watch work, legacy grade-2 mine Cart. Combined local tests: ironworks+yard-raising+residential 35/35; full Fort unit suite 973/973. Stamp `fort151-places9-highwater3`; delivery check covers ironworks modules plus 512 plates. Captures/video remain on `astra/fort-ironworks`.

## 2026-12-31 — Fort fort186: Neon PR15 phantom economy / persistence (Sebastian audit)
- Neon PR15 reconciled onto fort185: invented household/worker removed, automatic payday (contract bug fixed so gold actually moves), physical named envoy (15g provisional, travel/arrival influence/return, founding-gated), live systems persist v2 + migration.
- King attribution corrected: Joseph approved only Rumors 100 / Inspectors 300 / Armed Force 800; Tax/Tribute/Threats provisional, not Joseph-approved.
- Registry 22 -> 27 provisional constants (wage/rent/tax/envoy). Joseph device acceptance owed; no 3D envoy walker yet.

## 2026-12-31 · Duet · The Fort, he walks through a house by its floor plan

[Notes, and what doesn't fit yet for Claude](../docs/agents/handoffs/duet-plan-walk.md). In a house he goes by `insideOf(key).plan`: several stairs on a floor, parts that only the ground floor joins, one stair over another. New `walkplan.js`; `indoors.js` and `stroll.js` read it. Buildings without a plan are walked as before, to the last triangle. On top of Claude's houses and #358. No rule, number, save or stamp changed.

## 2026-12-31 · Duet · The Fort, smaller pieces for small rooms

[Notes](../docs/agents/handoffs/duet-small-rooms.md). Seven small pieces in the furniture layer: pegs, wall shelf, hanging, basket, broom, washstand, little chest. No landing is empty any more (219 of 890 were), a one-room house has 9 things instead of 6. A wall's posts move aside for what hangs there. On top of #397. No rule, number or save touched, no stamp raised.

## 2026-12-31 · Duet · The Fort, the phone page shows the real floor plan

`tools/fort/furniture.html` draws the floors of `houseplan.js` instead of the trial plan: every stair, door and window, the lower roofs beside an upper floor, and the furniture where it stands in the game. House, cottage or townhouse, level and front door to choose. A tool, nothing in the game changes. On top of the small rooms.
## 2026-12-31 — Fort fort195: Neon PR21 Batch 002 NPC portraits (Sebastian QA pass, Joseph approved)
- 200 borderless square-crop 512x512 WebP portraits (npc_0041-0080 x 5 ages) shipped as .webp.b64 text + existing decode loader; hashes/sizes/manifest verified, cumulative 400/2,500.
- Greying fix landed; female dwarf/halfling species cues improved, still subtle at small size. Priority 5 sculptural redo remains Astra/Claude, not claimed.

## 2026-12-31 · Duet · The Fort, he walks through a house by its floor plan

[Notes, and what doesn't fit yet for Claude](../docs/agents/handoffs/duet-plan-walk.md). In a house he goes by `insideOf(key).plan`: several stairs on a floor, parts that only the ground floor joins, one stair over another. New `walkplan.js`; `indoors.js` and `stroll.js` read it. Buildings without a plan are walked as before, to the last triangle. On top of Claude's houses and #358. No rule, number, save or stamp changed.


## 2026-12-31 · Duet · The Fort, smaller pieces for small rooms

[Notes](../docs/agents/handoffs/duet-small-rooms.md). Seven small pieces in the furniture layer: pegs, wall shelf, hanging, basket, broom, washstand, little chest. No landing is empty any more (219 of 890 were), a one-room house has 9 things instead of 6. A wall's posts move aside for what hangs there. On top of #397. No rule, number or save touched, no stamp raised.


## 2026-12-31 · Duet · The Fort, the phone page shows the real floor plan

`tools/fort/furniture.html` draws the floors of `houseplan.js` instead of the trial plan: every stair, door and window, the lower roofs beside an upper floor, and the furniture where it stands in the game. House, cottage or townhouse, level and front door to choose. A tool, nothing in the game changes. On top of the small rooms.


## 2026-12-31 · Sebastian · fort197 Batch 003 NPC portraits

Neon PR22 Batch 003 (npc_0081–npc_0120, 40x5=200 borderless 512x512 WebP, 7,933,618 B) merged after Duet fort196, shipped as .webp.b64 text with decode loader (connector UTF-8 only), manifest status fixed to rendered. Cumulative 600/2,500. Joseph approved; magical-beings population rework direction filed PR #418 for Batch 004+.

## 2026-12-31 · Sebastian · Neon PR23 magical-species catalog (fort202)

Joseph approved 6-species roster 56/44. npc_0121-0500 reworked: 280 magical, core human90 dwarf44 elf43 halfling43 total. Locked 600 portraits untouched. Validator/IP blocklist/species cues; Settlers filter 10 peoples. Sebastian audit fixed 362 duplicate distinctiveTraits + guard. Tests 14/14. Batch 004 cleared to render; Joseph QA owed.
