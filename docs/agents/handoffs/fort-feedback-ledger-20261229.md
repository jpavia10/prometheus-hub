## 2027-01-02 — Sebastian · fort244 Neon PR43-46 negatives sprint integrated

Joseph approved processing Neon PR43-46 (entire 38-item scope). Four Drive patches SHA-256 matched handoff (PR43 64ffd146, PR44 b1a2da3d, PR45 eafcedcc, PR46 a8684f78), applied sequentially PR43->44->45->46 on fort243 main, zero conflicts. Tests: fort-pr40..46 suites 34/34 pass; winter+peace 41 pass/3 fail, identical 3 on clean main (pre-existing). Locked constants untouched (food cap 700, hand caps, RECIPE 34, EARLY_SPRING 0.18); provisional economy.early_stall_gold_per_min=0.75 and economy.quarry_stone_per_tile_min=2.4 flagged NOT Joseph-approved. Stamp/cache fort244.

- Recount 38: DONE 26 (1,2,6,7,10,11,12,13,15,17-32,38), PART 9 (3 SW/4G timing, 4 black terrain, 5 portrait void, 8 tent clipping, 9 cart overlap, 33 phone UI, 34 bands/night, 35 founding/load pacing, 36 film/timber) pending live 412x915/Galaxy screenshot proofs — Neon sent none (sandbox localhost blocked), Sebastian capturing. BLOCKED 3: 14 wages vs stall + 16 quarry rate (Joseph balance), 37 terrain/scale (Astra #476). Duet blockers: animated unloading overlap, founding pacing, timber framing. Not owner-accepted; Joseph Galaxy close/reopen owed.

## 2027-01-02 — Sebastian · fort242 early-spring start (J-DIRECT)

Joseph: "The game should always start early spring." New towns anchor their year at early spring on founding (Hearths.springAt, saved with the town); summer about 1.7 days later, first winter about 5.2 days after founding. Existing towns carry no anchor and keep the old shared season clock, so no standing town's season jumps; fixed-season and real-season choices still override after start. Joseph Galaxy acceptance owed, not owner-accepted.

## 2027-01-02 — Sebastian · fort241 Duet #479 + #481 merged in order (arrival/camp rebuild, camp leaves/caravan)

Joseph relayed Duet: merge #479, then #481 right after, before starting a new town. Done in that order on fort240/#480 main: #479 merged d6599f77, #481 merged 44a22578. Stamp/cache bumped fort240->fort241 in this commit. Playtest loop restarting fresh on fort241; Joseph Galaxy acceptance still owed, not owner-accepted.

- **CLAUDE — camp rebuild notice (Duet asked Sebastian to tell you first):** #479/#481 rebuild much of your walk-in/camp insides (fort213-fort228) and are built on them. Whoever works on camp/arrival next starts from main fort241 / docs/agents/handoffs/duet-fort-arrival.md, not the old camp code. One handcart now (not two), timber rolls off over poles, second phantom load removed (start tighter: 130 food ~40 min, pace ~2 min arrival).
- #479: nine walk in with 3 wagons+handcart, lanes unload by hand, tents raised piece by piece, stockpile depletes with use and is carried to first warehouse/granary, spare wagons persist or dismantle board-by-board with timber reaching stock. No-overlap timetable test (fort232 had 414 stands-in-something).
- #481: house near fire no longer vanishes tents; people pack camp visibly, stockpile sheet/poles/boards carried in as last load, fire/seat/torches/stones to long wagon, first wagon stays loaded as caravan (does not travel yet), horses join it. Plank-on-shoulder brushes somebody 3x while unloading (down from 5) — still open.
- Duet evidence: real-browser taps at phone size, films/screenshots in artifacts/screenshots/duet-fort-arrival + duet-fort-camp-leaves; Fort tests 1665 pass/25 fail, all 25 pre-existing on fort240. Not seen on a physical phone.

## 2027-01-01 — Sebastian · fort240 Neon PR40-42 merged (garrison truth, quarry/camp clearance, black terrain/economy)

Joseph ordered recursive playtest/fix loop without permission, constant updates; Neon PR40-42 patches from Drive drop integrated by Sebastian. All three patch SHA-256 matched Neon handoff (PR40 ff79f496, PR41 2e02dd6c, PR42 397bda71), git apply --check clean on fort239 94db78f, applied sequentially PR40->41->42, zero conflicts.

- Context fort233-239 (same loop, earlier tonight): Continue film/sawmill gate/build default/wagon yields/stripes/save-lock (233), film preload/portrait framing (234), SW cache-first load (235), arrears cap/resources HUD (236), raid re-alert/ETA (237), stone guidance/camera clamp/founding pace/timber/buttons (238), camp founding regression fix (239). Playtest verified fort237 portrait/HUD/yields and fort239 camp valid immediately; founding still ~2.5 min.
- PR40 items 1+6: garrison-counts.js single source (ready+wounded+ward+abroad=total; training/heroes separate) wired army-view/defense-rating (excl. abroad)/census/raid-report/army badge; spareWagonsChoice persisted, reload never re-offers.
- PR41 items 2+4: quarry filled 4x4=16 (area pieces), walls keep hollow ring, objective counts built only; camp footprints SAT OBB zero overlaps, handcarts moved clear of bays, CAMP_FOOTPRINTS/campClearanceReport exported.
- PR42 items 3+5: dedicated non-MSAA soil RT (Adreno black bands), turf drop on Still.drop, 5-min sunBucket cache key, glsl log2(0) guard; arrearsCleared/payday ledger, earlyIncome + declinePath runway/recovery in treasury view.
- Tests Sebastian rerun: PR40+41+42 new suites 12/12; opening-founding/hud/raids-economy/live-ui/early-game-truth/pr38 36/37 with 1 pre-existing fort239 failure (stale foreman string from fort238) fixed at integration -> rerun below. node --check clean on all edited JS. Neon phone screenshots PART (sandbox localhost blocked); programmatic camp-clearance PNG in Drive drop.
- Stamp/cache fort239->fort240. Not owner-accepted; Joseph Galaxy close/reopen decides, esp. black terrain on Adreno 750. Astra PR #476 rebase onto fort240, terrain still not approved.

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

## 2027-01-01 — Portraits in game, age-aware biography, founding smokeleaf (fort226)

- **J-DIRECT:** Joseph: Neon could implement portraits and age progression into the game — click somebody, only that portrait at that age; use the assets being made; expanded metadata/biographies, entry age matters (age 1 vs age 15 different biography). Also: original settlers come with a generous amount of smokeleaf. Joseph approved push as fort226.
- Implemented by Sebastian (first cut; Neon hardens): persistent gender-matched NPC identity assignment from rendered Batches 001-007 (npc_0001-0280, no duplicate among living until pool spent), saved/restored with entry age + life events, old saves migrate by assigning once. Person card lazily loads the batch manifest and shows the portrait at the person's CURRENT age stage (child/teenager/young adult/adult/old age), so aging updates it; ageAwareBio differentiates entry age (baby no trade/skills, grew-here teenager vs arrived-at-15 with a childhood elsewhere, adult trade/family/desires, elder retrospective) with recorded life events appended.
- Smokeleaf: provision wagon manifest leaf180, capacity 140->320 (provisional-config flagged). Vice already in game (comforts.js pipe policy Not at all/Now and then/Every evening, evening morale, slow mornings, curing barn, stores policy; beer/cider/mead/wine, dice, Red Lantern policy-controlled; period framing only). Leaf wired through camp unloading properly: stockpile bay under the sheet, bales of 10 carried by hand, wagon placement, staging-to-stores transfer — first-light test asserts res.leaf=180 after founding, wagons parked empty. Camp plan T 141s with the heavier provision wagon.
- Reconciled onto fort225 main (307c9e4 incl. forge snapshot); realm.js untouched, fort225 `this.workers` builder fix intact, no `this.hands =` regression. Stamp/cache fort225->fort226.
- Tests: portrait-age + settler-arrival 10/10, first-light + opening-founding 11/11, camp-raising 20/20, npc-identity-library 5/5. Villagers suite 7/8 — known pre-existing fort222 red `they stay who they are`, assigned Neon, not this change.
- Status: implemented fort226, NOT owner-accepted. Joseph Galaxy close/reopen: HUD fort226, tap a person (portrait matches age, bio matches entry age), smokeleaf in stores after founding, pipe policy visible. Neon next: harden identity (species/trade matching, pool exhaustion, grave retention), camp overlap/wagon reuse, background repair + Batch008. Astra PR #476 terrain lane untouched.

## 2027-01-01 — URGENT builder hands shadow fix (fort225, PR #475)

- Defect (Duet PR #475, merged Sebastian merge 1dd0e973): fort222 workforce count `this.hands` shadowed Realm.hands(); any ordered building stayed 0%, card would not open, redraw stopped, every town hit. Fix: count renamed `this.workers`; no rule/price/count change.
- Evidence from PR: cottage stands within 150 seconds vs 0% after ten minutes on fort222; regression test added. Whole Fort set 26 red reported (fort221 30, fort222 71); one new-since-fort221 red is fort222 villagers `they stay who they are`, outstanding follow-up, not PR #475. Phone not tried.
- Status: implemented fort225, NOT owner-accepted. Joseph Galaxy close/reopen, confirm HUD fort225, order a building and watch builders finish it. Astra handoff updated; Astra ready for terrain/scale/inn/Lord Joseph, terrain not approved.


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

# Fort feedback ledger · 2026-12-29 (fort161 integration)

Standing rule (Joseph, 2026-12-29): ALL substantive Joseph gameplay criticism,
requested features, visual complaints and design preferences are forwarded to
development agents through shared repository feedback files, in dated categories
separate from Muse's independent playtest findings. Substance and specificity
are preserved — not sanitized into vague suggestions, nothing silently omitted.
Status per item: outstanding / assigned / implemented / verified / owner-accepted.
Implementation alone is NOT owner acceptance.

## Joseph — Direct · 2027-01-01 11:36 PST · founding nine, hero family, specialist arrivals

- J-DIRECT premise with qualifiers intact ("maybe", "preferred", adapt if
  cheesy — NOT locked): the three first houses / original nine (OG9) could
  be the chosen hero + their family, plus two random families; other main
  characters come later. Then, as the next house / production chain opens,
  arrivals suited to that next chain bring lore-appropriate supplies (e.g.
  a blacksmith family when smithing opens). Joseph: adapt it if it reads
  cheesy/scripted.
- Sebastian recommendation (separate, not Joseph-approved): needs-based
  specialist migration, not scripted-perfect. Vacancy + an unfilled chain
  (built workplace with no skilled hands, or the next unlocked chain) raises
  the chance a suitable specialist household is among the travelling
  parties; it is never guaranteed, timing/composition vary, sometimes a
  generalist family comes instead and the specialist arrives a party or two
  later. Supplies match the trade (blacksmith: iron, charcoal, tools;
  miller: grain, millstones' dressing tools; fisher: nets, salt) but stay
  modest so the chain still must be worked. Main characters (heroes) arrive
  as named events later, not as generic migrant rolls. Founding nine as
  hero family + two random families is a founding-composition choice for
  Claude/Astra opening lane + Joseph playtest; not implemented in fort219.
- Status: outstanding / assigned — Claude opening/camp lane + Astra world;
  Joseph decides composition and cheese threshold on play.

## Joseph — Direct · 2027-01-01 11:31 PST · early settlers come from off the map (fort219)

- J-DIRECT, verbatim substance: "all of the new settlers since people who are
  born are you know zero and one years old they're not useful for a long time.
  All the new settlers at the beginning of the game should come from off the
  map whether that be on a boat or a caravan. And when they arrive have them
  bring supplies with them that get unloaded to help like the progression."
- Joseph follow-up: housing capacity should not fill instantly; wants realism
  suggestions and everything logged (suspected recent items not logged —
  verified below, they are).
- Sebastian audit (separate from Joseph direction): population was
  beds-derived (realm.js folk = beds - army) and Villagers.settle() created
  people instantly inside homes — 50% a newborn to a resident couple, else a
  migrant household materializing with no travel, no boat/caravan, no
  supplies. Pop-in, against core law and Joseph's direction.
- Recommendation adopted for implementation: housing vacancy is the trigger
  (beds > people sets a party travelling), travel takes time modified by
  food surplus/hunger and the town's good name (mood), one household per
  arrival, supplies unload into stores on arrival. Not instant fill.
- Implemented fort219 (implemented, NOT owner-accepted; Joseph Galaxy
  re-play decides): provisional settlement.arrival (registry 45) — earlyPop
  40 (no births below it, migrant households adult-heavy, at most one
  child), travelSeconds 60 base (hunger x1.5, food surplus x0.85, mood
  factor 0.65-1.15), per-adult supplies food20/logs24/stone8/gold3 unloaded
  via storeGoods + origin ledger offmap_arrival settler_caravan/settler_boat
  (boat when a dock stands, caravan otherwise). Toast + chronicle say how
  they came and that supplies unloaded. En-route party persists across
  reload (arriveIn); first filling/reload grants no supplies. Stale fort217
  manifest test expectation fixed (beams134/planks163).
- Still owed / assigned: visible physical arrival — caravan/boat entering
  the map, settlers walking to their home, supplies visibly unloaded
  (Claude camp lane / Astra world); workforce (folk) still beds-derived, so
  labor should follow arrivals, not beds; visible loose-stone collectors
  (fort218) same family of debt.
- Realism suggestions filed for Joseph/fleet (Sebastian proposals, NOT
  Joseph-approved): travel seasons (winter/storm delays, spring surge);
  family composition + skills (arriving trades fill town gaps, named
  specialties); supplies consumed en route (longer/harsher journey = less
  unloaded, or they arrive hungry); housing/food/jobs gating (vacancy +
  food surplus + open jobs attract, shortage deters); boat vs road (dock/
  harbor = faster, larger parties, different goods; road = wagons that can
  stay/be dismantled per camp feedback); departure if conditions bad
  (hunger/raids/no beds -> families leave by caravan, visible); children
  aging into work at 14 with apprenticeships; disease/quarantine later
  (arrivals inspected/held at gate when sickness is in town or abroad).
- Logging verification (Joseph asked): camp 2.5/10 entry below (2027-01-01
  09:21 PST, this ledger + brief + Drive screenshot), fort217 beams/math/
  manifest entry (09:24 PST), fort218 stone entry (10:05 PST) — all present
  in this ledger, the fleet brief, SHARED_LOG, and Drive mirrors.

## Joseph — Direct · 2027-01-01 10:05 PST · stone struggle until quarry (fort218)

- J-DIRECT verbatim: "What do you recommend. We can also make them struggle
  and set up the economy to force you to collect stone randomly on the map
  until you save enough for a quarry"
- Sebastian recommendation (separate): struggle, do NOT raise starting
  stone. Audit: loose gathering invisible at 0.72/min per spare person
  (1.44/min after sawmill; 50-125 min to the 180 stone three homes need =
  stall, not struggle); quarry tile 24 wood / zero stone / 9.6 stone/min,
  four tiles ~38/min nominal, but GOALS taught homes three goals before
  quarry and the later quarry gift was 280 stone.
- Joseph approved landing fort218 (process fresh clone).
- Implemented fort218 (implemented, NOT owner-accepted): quarry4 goal
  "Lay four tiles of quarry" between lumber camp and homes, gift 80 stone;
  later eight-tile gift reduced 280 -> 80; loose rate .18 -> .30 provisional
  opening.loose_stone_rate (1.2/min per spare person, registry count 44);
  stone stores breakdown exposes gatherer count + rate; stone shortage hint:
  "Stone comes from a quarry — tiles cost only wood — or slowly from loose
  stone your spare people gather."
- Simulation test: gift80 + four quarry tiles at half nominal efficiency
  reaches 180 stone in ~2.6 min (asserted <=10); loose-only with 2 spare
  folk still >=30 min, so quarry remains the relief. Starting stone and
  building costs unchanged.
- Still owed: visible loose-stone collectors (walk to scattered stones,
  hand-cap 2, carry home) — rate is exposed but animation is not yet
  physical. Joseph Galaxy re-play/rating decides acceptance.

## Joseph — Direct Galaxy feedback · 2027-01-01 09:24-09:27 PST · beams/planks before sawmill, wood math, opening refined wood

- J-DIRECT verbatim: "I don't understand how beams and planks are being
  created if the sawmill hasn't been constructed yet and there's a slow
  trickle I confirmed it."
- Screenshot 1 (Galaxy 09:24 PST): wood 218/3,600, about +74/min, timber 209,
  beams 4, planks 4, firewood 26/960; lumber camp built, sawmill next at
  380 wood / 40 stone (components timber171/beams95/planks114/stone40):
  https://drive.google.com/file/d/1ZaR0ryc2yyBRkmByXQX6Q9eBvQmABYDv/view?usp=drivesdk
- Screenshot 2: wood 273, timber 249, beams 12, planks 11, firewood 43.
  Subtype sum read as 315 against the 273 headline:
  https://drive.google.com/file/d/1_sa0eW5zb1awLm3oZEm1BemrbFo20z2C/view?usp=drivesdk
- J-DIRECT direction (relayed): starting watch/setup, built lumber camp, ran
  out of wood, could not build sawmill. Do not reduce building costs from
  baseline; start with more refined wood vs timber.
- Sebastian audit (separate from Joseph): CONFIRMED invisible production.
  Realm.saw() converted logs to beams/planks abstractly every gain tick:
  base 12/min with any folk and wood>=40, +10/min per lumber camp while
  trades awake, +26/min per lumber camp in away simulation, capped at
  beams 36% / planks 26% shares. Starting beams39/planks49 were exactly
  camp (6/16) + lumber L1 (33/33) consumption, so screenshot beams4/planks4
  and later 12/11 were newly created, not starting stock. The +74/min is the
  displayed wood rate (lumber nominal 52/min before work/joy/spare gathering),
  not beams/planks creation; wood total is logs+beams+planks only.
- Sebastian audit, subtype math: accounting was internally correct, UI was
  the bug. Wood = timber+beams+planks (249+12+11=272, headline 273 with
  fractional rounding). Firewood is a separate ware with its own cap
  (43/960) and is not counted in wood; listing it in the same grid implied
  315. Same presentation pattern for stone/iron/gold extras.
- Implemented fort217 (implemented, NOT owner-accepted; Joseph Galaxy
  re-play decides): Realm.saw() creates nothing without a standing sawmill;
  while Joseph is present only visible sawmill trade batches (fetched,
  carried, laid by the door) make beams/planks; abstract conversion remains
  only for away simulation with a sawmill standing. Store breakdown now
  states the equation plainly ("249 timber + 12 beams + 11 planks = the 273
  wood above. Firewood 43/960 is kept apart and not counted in wood."),
  firewood labelled separate with dashed tile; stone/iron/gold extras get
  the same kept-apart note.
- Opening simulation at unchanged baseline costs: manifest was logs164/
  beams39/planks49/stone74. Camp (logs10/beams6/planks16/stone8) + lumber L1
  (logs154/beams33/planks33/stone26) consumed all wood and left stone40,
  exactly sawmill stone, but sawmill L1 needs logs171/beams95/planks114 --
  refined wood could only come from the invisible trickle, and conversion
  ate the logs the sawmill also needed. Joseph ran out of wood.
- Implemented provisional (flagged in provisional-config, NOT
  Joseph-approved amounts): timber wagon beams39->134 (+95), planks49->163
  (+114), capacity 252->461, logs164 unchanged. After camp+lumber exactly
  beams95/planks114/stone40 remain for the sawmill; its logs171 are the
  lumber camp first work (nominal 52 logs/min before work/joy/hauling).
  Camp-raising plan duration 123.3s -> 134.2s with the heavier wagon.
- Three homes after sawmill (house L1 x3): logs87/beams282/planks63/
  stone180. Sawmill must saw 345 refined from 345 logs (batch 40 logs/24s,
  nominal 100/min before pace/hauling); total lumber output needed across
  sawmill+homes is 171+87+345=603 logs. Stone180 for three houses has no
  starting source left (manifest stone exactly consumed by camp+lumber+
  sawmill) -- quarry/loose-stone gap flagged, not changed here.
- Tests: haul + stores-breakdown + opening-founding + camp-raising 47/47.

## Joseph — Direct Galaxy feedback · 2027-01-01 09:21 PST · arrival/camp 2.5/10

- J-DIRECT rating: arrival/camp is now **2.5/10**, up from Joseph's
  2026-12-31 **0/10** verdict. Progress, not owner acceptance; fix round
  continues before the opening can be called accepted.
- J-DIRECT, verbatim: "There's a lot of overlapping animations when the
  person or people are unloading the stuff the carts overlap with each
  other and I feel like we should be using the original carts more. Instead
  of just disappearing. They could maybe like be disassembled and used as
  part of the camp or something like that. Or used as a a cart. Or like
  save one or something like that for like a caravan."
- Defects/direction, unsanitized: unloading people/animations overlap each
  other; carts overlap each other during unloading; original carts/wagons
  disappear instead of remaining accounted for and reused. Joseph's
  suggested directions (qualifiers preserved — "could maybe", "or"):
  disassemble original carts into camp material/structure, keep using a
  cart as a cart, and/or save one for a caravan. Exact split is not locked;
  disappearance/pop-out is the defect.
- Screenshot (Joseph Galaxy, 09:20 PST, "Lighting the hearth / Soon we'll
  need timber for our homes"): tents, hearth, stockpile rows, wagons/carts
  and oxen visible; carts clustered/overlapping at left of stockpile.
  Drive: https://drive.google.com/file/d/154ihBKKnkCAAp2VYEyS9vdZfvnK_ClAq/view?usp=drivesdk
  (local source `workspace/user/files/1798824051138_0_pjqe.jpeg`,
  294,657 B, md5 `891fdd6e7d178c7815236119847b758f`, Drive copy verified
  same size/md5 in Sebastian folder.)
- Evidence label: Joseph firsthand Galaxy play + screenshot. Sebastian
  inspected the screenshot only; animation overlap is Joseph's firsthand
  report, not Sebastian-played.
- Status: **outstanding / assigned — Claude, camp lane** (walk-in camp
  successor work). Acceptance: no overlapping unloaders or carts in motion;
  every original wagon/cart visibly persists, is disassembled into camp,
  remains in use as a cart, or is saved for caravan use — none vanish;
  Joseph Galaxy re-play and rating decide acceptance.

## 2027-01-01 · Joseph adoption + integration status (fort212-215)

- J-DIRECT: Joseph adopted PR #473 integration recommendation and directed
  proceed; content J-ADOPTED:ChatGPT. Single-active-world default;
  obsolete AI-town map stopped; terrain NOT approved; masterpiece
  handcrafted map next (Astra); world redevelopment not complete.
- Implemented (not owner-accepted): fort212 foundation, fort213 walk-in
  camp/unloading/stockpile/tents with cart-only logs/beams + legacy wagon
  recovery, fort214 payday/beds/null, fort215 house variation.
- Joseph Galaxy acceptance owed: arrival/camp, Atlas road/sea visit/return,
  payday/beds, house variation far view. Provisional camp-cart values
  await his playtest.

## Joseph — Direct feedback

### 2026-12-29 · Internal storage and physical collection (direct)
- Lumber camps, sawmills and every other producer need visible stock, physical
  collection and a real stop when the rack cannot hold the next load.
  [Implemented and locally verified in the Fort 165 candidate](astra-producer-storage.md).
  Live tap-through and owner acceptance pending.

### 2026-12-30 · Capacity halts production at BOTH ends; stockpiles show idle (direct, new detail)
- Joseph, 2026-12-30 07:58 PST, piggybacking on cap waste: "once [a] storage
  facility reaches capacity obviously it's not going to be able to accept
  anymore. Same goes for [the] production facility itself. ... there's a
  lumber camp — I don't want you to use these numbers exactly but let's just
  say it can hold 40 logs. Until the logs are picked up and taken to the
  sawmill it's not going to be taking any more logs out of the forest. That
  should apply for everything."
- So capacity halt is symmetric: destination storage full → cannot accept;
  producer internal storage full → production/extraction stops until goods are
  physically picked up and transported out. Applies to every producing
  building, not only lumber. Example numbers (40 logs) are illustrative, NOT
  approved constants.
- "And since we're going to have realistic storage stockpiles in production
  buildings then you'll be able to tell if it's idle also. Without a cheesy
  way to look at it." Visible physical stockpile is the idle/blocked readout:
  full yard + no carriers moving = halted; empty = starved; flowing = healthy.
  No cheesy status-icon substitute for the world showing it.
- Status: outstanding/assigned — Astra simulation (internal capacity +
  halt-at-full, both ends), Neon legibility (cap-waste surfacing must
  reference this framing), Claude polish (stockpile presentation). Owner
  acceptance pending; implementation alone is not acceptance.
- Ledger discipline (Joseph, 2026-12-30 07:58 PST): new details get written
  into this ledger when given — do not claim an item is "already in the
  ledger" without updating it. Constant updating is the standing expectation.

### 2026-12-29 · Raid design (direct, verbatim substance)
- Hidden defense-rating metric drives raid size ceiling AND frequency. Rating
  starts ~0–1 (Lord Joseph himself counts as an army). First raid triggered by
  elapsed time OR crossing a defense threshold (barracks built, few soldiers
  trained, walls/archer towers raise rating). Proportional scale: rating ~50 →
  raid of 5–6; rating ~500 → raid of 40–50. [Fort 167 trial implemented, tuning and acceptance open](astra-raid-trial.md)
- High defense rating does NOT mean every raid is intense. Story raids drawn
  under the ceiling: mad wizard, revolting workforce from a nearby work camp off
  the map edge, bandits. Rare full-strength raid at the ceiling.
  [Fort 167 trial implemented, tuning and acceptance open](astra-raid-trial.md)
- Stored wealth is a secondary pull: "if I had 10,000 gold somebody might want
  to take it." Rich-and-defenseless towns attract attention.
  [Fort 167 trial implemented, tuning and acceptance open](astra-raid-trial.md)
- Enemy spellcasters: Joseph will build a mage tower and cast spells; enemies
  (wizard) must cast back in some form depending on enemy type. Walls stop
  bandits, not fireballs — defense composition matters, not just amount.
  [Fort 167 trial implemented, tuning and acceptance open](astra-raid-trial.md)
- Recovery window after an army wipe (Muse refinement Joseph engaged with):
  rating pressure pauses/decays so retraining can compound.
  [Fort 167 trial implemented, tuning and acceptance open](astra-raid-trial.md)

### 2026-12-31 · Astra raid numbers in ordinary game (Joseph ruling)
- Joseph picked Astra's raid numbers over Neon's and directed that they move
  from the raid trial into the normal game; Sebastian integrates. Joseph may
  still change them after he plays, so tuning remains provisional.
- Wall check filed with the integration: barracks + 110 level-1 walls + Lord
  Joseph, no soldiers/enclosure/wealth = defense 178 and ceiling 18 (mean
  seeded draw about 9.4; full ceiling is the rare 6% draw). The often-quoted
  19 needs about +12 wealth pull (for example 500 gold gives +11 and ceiling
  19). Enclosed level-1 walls reach 203/ceiling 20; level-2 walls reach
  235.8/ceiling 23, or 260.8/ceiling 26 enclosed. Walls therefore do raise
  raid pressure proportionally and can outweigh an absent garrison.
- Status: implemented in ordinary raids; owner play/acceptance pending.

### 2026-12-29 · Civic defenses (direct)
- Town hall arrows, keep barrage and mage tower frost fire
  [implemented and tested locally](astra-raid-trial.md). Integration and playtest pending.

### 2026-12-28/29 · Quarry (direct)
- Old tile-by-tile variation lost; current repeated animation does not blend,
  poorly implemented. Whole expandable structure aligned with upgraded
  buildings, not single-tile stamps: benches/faces/terraces, blended
  production-synced animation, grades 1–5 staged construction, literal stone
  and shared pickup, Watch parity, captures at 1/4/11+ tiles and grades,
  saves/prices/rates preserved absent approval.
  [implemented #301 fort160 — curved rails, shared machinery, whole-site
  upgrades, cart camera; NOT owner-accepted; live gameplay verification owed]
- Lord Joseph model: recognizable at close zoom from the one passport-quality
  reference already given (do not ask for more), head/neck proportions fixed
  (Dec 26 no-neck complaint stands until verified), LOD Watch/close vs town
  zoom, before/after captures. Back-end lane, do not interrupt building work.
  [outstanding — assigned: Astra back-end]
- Warehouse build animation generic, needs major improvement.
  [implemented in part #299 fort158 warehouse bays/live deliveries;
  NOT owner-accepted]

### Standing design direction (direct, prior dates, still binding)
- Physical truth first: buildings built piece by piece, resources staged
  realistically at proper scale/quantity, procedural construction and
  real-time animations, humans complete tasks with their own animations.
  Economy numbers are backend tuning, second. [assigned: all]
- Joseph's town center, each AI its own town, big map, long roads, built
  block by block; realistic, not cartoonish. [assigned: all]
- Base food cap 700 stays. AI towns never charged. No transport capacity /
  carrying change without Joseph approval (40-unit handcart unauthorized).
  Hand caps: stone 2, beams never, planks 4, gold 200.
  Economy proposals only (market spread, gold choke, AI budgets, HOME_CAPS)
  — no constants without approval. [binding constraints]
- Cart/delivery waiting is a top frustration: idle villagers as
  builders/haulers, permanent cart fleet, batching, multi-drop staging,
  priority UI. [implemented in part #300 fort159 dispatch + #302 recovery;
  NOT owner-accepted; 1-cart bottleneck still observed in playtest]
- Priorities 45% visual/immersion, 30% interaction/usability, 15% cohesion,
  10% engineering. Green CI is never acceptance. Done = live and visible on
  Joseph's real tap path in the installed app after close/reopen.
  [binding constraints]
- Findings filed the same hour they are reported, never held to session end.
  [binding process rule]

## Muse — Independent playtest findings

### 2026-12-29 · fort157 12-hour playtest (isolated town; Joseph's save untouched)
P0:
- Raid scaling 3→26 raiders in ~2h at 3x; army repeatedly wiped even in
  victory (26/26 beaten, army 0 after); Sebastian died; loot losses
  1,880 wood / 457 food / 372 gold in 5 min; training 11s/unit cannot keep
  up; queue resets on wipe so recovery never compounds; "Last raid" camera
  shows empty field, no casualty names/counts in that view.
  [outstanding — Joseph's defense-rating design above is the directed fix]
- Winter food: override winter drained food 436→0 in 20 min, fields stop, no
  actionable warning; emergency caravan ETA 58 min too slow.
  [partially addressed #302 winter fuel production; food warning/caravan
  latency outstanding]
P1:
- Event toasts render below viewport/behind panels; Hear/Meet buttons
  unreachable/covered; events auto-settle without player (traders, Hayward
  wish, Sebastian visit, Lucy Brook wish, ladder/song disputes). Sometimes
  top-visible; one Hear action worked. [outstanding]
- Enclosure goal stuck 29/30 despite 67 wall tiles/two rings, regressed
  after raid damage, no auto-repair, cleared inconsistently; square wall
  mode marks only corners. [outstanding]
- Delivery capacity: 1 cart / 7 carriers; builds waited for stone despite
  922 in stock; beams/planks stall upgrades.
  [implemented in part #300/#302; verify in combined gameplay]
- Cap waste: wood/stone/food/gold hit caps (9,600/9,600/2,200), +120 stone/min
  wasted for hours. [outstanding — overflow accounting/sink]
Verified working in play: event recovery (fire out, mended x3, healer mended
raider +10 trust, loot won back), delivery carts/tribute/caravans, warehouse/
keep capacity, household/marriage/beds/chapel promise, named casualty +
graveyard, emergency bell, winter snow/firewood 1,920, trade/market,
enclosure rings, recruitment, dismissal refunds, conservation (trees
1,256→1,138, lumber paused at cap).

### 2026-12-28 · fort148 8-hour playtest (earlier build; retest on fort161)
- Toasts invisible/covered; economy minting (starting stores, tribute/market,
  winter crops, quarry +170 stone/min, caps exceeded); objectives ordering
  (lumber before shelter, disconnected walls, keep slab, military while food
  collapsed); combat attrition/raids 20/loot swings/casualty ambiguity;
  child-only house; move unfinished homes; newborn portrait; storage
  accounting; tree counts 1,274 vs 758; stale loading text; Look-inside
  freeze; gate silent fail; cost headlines; construction waits.
  [many implemented fort153–161; each requires combined-gameplay retest
  before closing — see fort-feedback-20261229.md verification table]

## Integration state at fort161 (2026-12-29 evening)
- Merged: #300 fort159 dispatch (e70dc03), #301 fort160 connected quarry
  (40e041d), #302 fort161 recovery/winter (a35b220). Stamp
  fort161-places9-highwater3-arguscatalog1-argustitan1 in DEPLOY_STAMP + sw.js.
- Open PRs: #279 Gemini Cycles 35–44 (checks failing, Joseph word owed),
  #137 Astra painted thresholds draft (Joseph phone acceptance owed).
- Astra developing persistent civic hearings + interactive Town news —
  check for subsequent PR; do not duplicate.
- Carbon out 5–6 days (from Dec 29); no new Carbon civic PRs; Clocktower/
  Bank/Graveyard not yet delivered. [CORRECTED 2026-12-30: all three
  already exist in the game catalog — see correction at end of file.] Neon: no new Drive deliveries since
  fort157 packages. Gravity: gravity/fort-produce-crate branch (produce
  components, unwired, no PR/handoff) — not validated, not integrated.
  Gemini Drive cycles 57–66 atmosphere patches await Joseph visual judgment.
- Genuine blockers: physical handset/installed-app click-through and
  existing-save verification owed; browser-proofs (fort) CI failure
  pre-existing since before #299, cause not isolated (logs need admin).

---

# Fort feedback ledger — audit additions · 2026-12-30

Audit scope: Joseph's direct Fort gameplay criticism, feature requests, visual
complaints and design preferences in conversation 2026-12-23 → 2026-12-30,
compared against `docs/agents/handoffs/fort-feedback-ledger-20261229.md`
as merged at fort161 (PR #303) and still unchanged on main at fort167.
Items below were MISSING from that ledger (or present only in diluted form).
Substance preserved unsanitized. Status: outstanding / assigned / implemented /
verified / owner-accepted. Implementation alone is NOT owner acceptance.
Nothing below is owner-accepted unless explicitly stated.

Already in ledger and NOT repeated here: raid defense-rating design + story
raids + wealth pull + enemy spellcasters + wipe recovery; quarry whole-structure
redesign; Lord Joseph model; warehouse build animation; physical-truth-first;
town-center/AI-towns/long-roads; food cap 700; AI towns never charged; hand
caps; no unapproved economy/transport constants; cart/delivery frustration;
45/30/15/10 priorities; findings filed same hour.

## Joseph — Direct feedback (missed items)

### 2026-12-29 evening / 2026-12-30 · Production storage, capacity, visible idleness
- Every producing building (lumber camp and sawmill first thing he builds):
  "I should be able to see the inventory of whatever's produced… watch it be
  transported to the warehouse once the internal storage capacity of that
  building reaches capacity then it should stop production until enough is
  physically transported out of that building into the other warehouse.
  There's a layer of realism that's missing and there's also tweaks needed
  for every building in that case."
  [implemented in part: Neon fort163 inventory panels read Astra fields with
  labeled contract-cap stub; Astra fort165 producer-storage halt merged in
  #311 stack — NOT owner-accepted; Joseph tap-through owed]
- 2026-12-30 refinement (the detail that triggered this audit): capacity
  halts BOTH ends of the chain. A storage facility at capacity cannot accept
  more; same for the production facility itself. Example (numbers explicitly
  NOT to be used exactly): a lumber camp that can hold 40 logs takes no more
  logs out of the forest until logs are picked up and taken to the sawmill.
  Applies to everything. [assigned: Astra simulation / Neon legibility]
- With realistic visible stockpiles in production buildings you can tell if a
  building is idle from the world itself, "without a cheesy way to look at
  it" — full yard + no carriers = halted, empty = starved, flowing = healthy.
  Do not substitute status-icon cheese for physical stockpiles.
  [assigned: Astra/Neon; NOT owner-accepted]

### 2026-12-29 evening · Defensive buildings
- Town hall must have defensive features like an archer tower: light arrows
  if a raider gets close. Keep gets something heavier — cannon or barrage.
  Add a couple more towers, including a mage/magic tower that casts spells.
  All feed the defense rating. [implemented in part: fort167 civic defenses
  in #311 stack — NOT owner-accepted; mage tower existence/acceptance owed]

### 2026-12-29 evening · Performance and resource UI (Joseph playing fort161)
- "Occasionally there's random black flashes like frame drops… especially at
  the beginning of the experience." [outstanding — assigned: Neon profiling /
  shader-texture warm-up]
- Phone speed test 2026-12-29 21:16 PT (411×839, detail 1/7): 60 fps
  headline everywhere but slowest-5% frames 17 ms whole land + both Gemini
  views, 100 ms Claude whole town, 216 ms Claude close, 83 ms Woods,
  233 ms Home. Close-zoom hitches are the experience; headline fps is not.
  [outstanding — assigned: Neon/Astra; report worst-5%, not headline]
- Top-bar resource dropdowns: clicking wood separates planks/beams/etc. but
  there are no icons for the different things "and the way that it's laid
  out now overall for all of them is poor." [implemented fort162 dropdowns
  with sub-resource icons/where-it-is — NOT owner-accepted]

### 2026-12-29 · Construction animation standard (Notre-Dame reel)
- Built3D Notre-Dame construction reel is "a very good example of the
  construction that almost is the same animation style"; Sebastian to use it
  as Astra inspiration with zero Joseph relay work. Brief merged PR #304.
  [assigned: Astra — staged construction, visible load paths, materials
  prepared before lift; NOT owner-accepted]

### 2026-12-29 · Spells explicitly ordered / designated
- Celestial Judgment: Seven Elements — "I want this spell in the game"
  (first spell explicitly ordered, not just inspiration; seven sigil rings
  stacking, white beam). Spec filed; initiator, beam effect, cooldown still
  Joseph's calls. [outstanding — assigned: Astra/magic lane]
- Necromancer summon designated by Joseph himself: "skeletons or zombie
  spawn or demon etc." Summoning school enters roster. [outstanding]
- Earlier magic roster/open decisions still Joseph's (Dec 21–28, 44 pieces):
  cast at each other vs own-town spectacle; signature school per town;
  Judgment Joseph-only?; Primary Fear castable or forbidden; no spell deletes
  another town's blocks without Joseph's rule; big spells telegraph/wind-up
  before firing (Exu static-before-bloom). Nothing relayed automatically —
  Joseph stays human API. [outstanding — Joseph decisions owed]

### 2026-12-27/28 · Building quality, detail panel, piles
- Multi-level town center and school were stone levels/pedestal under the
  same building, not true floors. Check ALL buildings against the new
  quality and building-animation standards. [assigned: Astra/Carbon;
  civic pedestal identity NOT owner-accepted]
- Building detail panel: clicking a building opens bottom-bar/side UI with
  building info, hyper-detailed pre-generated art asset and metadata.
  Ambitious Neon lane; Joseph can keep saying continue.
  [implemented fort145 512 plates + panels — NOT owner-accepted in full;
  blemishes: toast overlap, clipped resident chip, non-sticky header/X,
  empty-ground tap does not dismiss]
- Clicking a resource pile on the ground should show its picture, detail
  and stack count. [implemented fort147 pile-click — live click-path owed,
  NOT owner-accepted]
- Acceptance is a working, accessible, persistent, visibly improved live
  Fort on Joseph's Galaxy S24 Ultra viewport — not uploads, not passing
  tests. [binding constraint]

### 2026-12-26 · Resource realism specifics (voice, direct)
- Per-tile floor height for certain buildings: L-shaped house with one tile
  two-story, rest single-story. [implemented in part fort127 — NOT
  owner-accepted]
- Lumber-yard animation unrealistic/cheesy in first person.
  [implemented in part fort134/147 — NOT owner-accepted]
- Stronghold Crusader-style stockpile: resources visibly pile up
  beam-for-beam, deeply satisfying, wanted even if building requirements
  and resources must be adjusted or new resources added. Literal count
  realism (70 beams stored looks like 70) with bounded, physically plausible
  stacking — current unbounded stacking outside is unrealistic.
  Warehouse/stockpiling may need major adjustments; resource framework is
  not really set yet. [assigned: Astra; NOT owner-accepted]
- Wood as distinct physical forms (timber/beams/planks/firewood); hover/tap
  breakdown for EVERY resource, not just wood, without diving into ledger;
  delivery animation must visually distinguish timber, beams and planks in
  the cart. [implemented in part fort106/162 — NOT owner-accepted]
- Wall construction hauling unrealistic: people hand-carrying 24 stone
  blocks with no cart. Heavy loads go by cart; do not wait for Claude
  unless necessary. [implemented in part fort115/116/123–125]
- Delivery wait core frustration specifics: carts making tiny trips (~2
  stone) instead of filling to capacity and multi-dropping; idle villagers
  haul/build; stage materials at multiple buildings for builders later;
  permanent cart fleet hybrid approved into Neon prompt.
  [implemented in part — 1-cart bottleneck still observed fort157 playtest]
- Every home stores a level of key resources: food, firewood, spare clothes
  (+ water/tools/blankets). HOME_CAPS values await Joseph sign-off.
  [implemented fort117–120 — caps NOT owner-approved]
- Trees float. [implemented fort122 grounding — NOT owner-accepted]
- Lord Joseph character model has no neck — "ridiculous."
  (In ledger under Lord Joseph; Dec 26 origin preserved here.)
- Phone browser non-fullscreen leaves only a thin strip, effectively
  unplayable (friend, same phone). [implemented in part fort123–125/133]
- Garden added to a house should account for a small amount of food
  production; garden placement must not default to/block the front door —
  side placement, player customizability is the point.
  [implemented fort138 1 food/tile/day — placement NOT owner-accepted]
- Look-only decorative cart that mimics the haul system is a confusion trap;
  delete placed one so builders' time is not wasted.
- Site lumber camps by zooming out to find trees; do not place on treeless
  mud / walk character around to scout.
- Placeholder/compartmentalized development affirmed: gameplay, metadata,
  icons, resource depth continue while artwork/buildings are placeholders;
  all Claude-specified artwork keeps generating in parallel; do NOT ask Neon
  for procedural building geometry (capability gap, Claude's lane).
- Astra has full authority to redo anything poorly implemented however he
  thinks correct, without maintaining Sebastian/Joseph bias. Next Astra
  priorities after fort138: unused Gemini artwork into actual gameplay,
  expand selectable building catalog, functional furnished interiors,
  occupational animations/industrial production, architecture/construction.
  [assigned: Astra; furnished interiors + unused-art-in-gameplay outstanding]
- Claude's Wednesday work should mostly be finishing assets, buildings and
  animations. [assigned: Claude polisher lane]

### 2026-12-23 → 25 · Fairness, restart, environment, voice
- Sebastian wipe own fort base and start fresh to be fair after Claude's
  updates (no unlooted/free resources); AI towns never charged while Joseph
  is — AI budgets + tribute remain propose-only, Joseph's call.
  [outstanding — Sebastian wipe staged, never live; budgets unapproved]
- In-game restart/start-fresh required (no clearing site data): backup
  offered, current town set aside and bring-back-able, old town cannot
  resurrect. [implemented fort75/81/93 — restart regression broke once and
  was repaired; click-the-actual-control rule stands]
- No merge is done until the actual named control is clicked live in play;
  unit tests necessary, not sufficient. Hearing something broke is
  discouraging. [binding process rule]
- three.js environmental techniques to Astra with Joseph's three additions:
  shared reusable environmental engine (not per-district hardcoding);
  spatial accuracy via depth/occlusion/environmental masks; measured
  performance budget adapting resolution/particle density/effects before
  sacrificing visual quality, real S24 Ultra vs desktop emulation.
  [assigned: Astra]
- Future Warcraft-style unit voice barks (lumberjack "ready to work") via
  ElevenLabs; Sebastian built-in voice test was terrible. Account/key ahead
  of need, vault storage. [outstanding — setup unconfirmed]
- Adult-age threshold: determine empirically, do not report unverifiable.
  (Resolved in code: work 14, soldiers 16+, marriage 18+.)
- Argus is cross-project asset viewer: Fort 512 plates filterable alongside
  Titan coin photos; Titan override explicit, Midas stays protected.
  [implemented PR #285 — rendered-grid tap-through owed]

### Process rules affecting development agents (direct, binding)
- Findings filed same hour, never session end (already in ledger) AND:
  forward ALL Joseph direct feedback unsanitized, separate categories,
  tracked to owner-accepted; constantly update the ledger — new detail is
  not "already in there" until verified in the file. (2026-12-30 correction)
- Summaries substantive, framed around what is left to develop; ultra-brief
  reads dismissive. Handoffs detailed/blunt with repro evidence.
- Fresh updated prompts given ready to paste; Joseph never edits manually.
  Ambitious prompts, not easy ones; he can keep saying continue.
- Neon does not need to push; Sebastian checking his work before main is
  better. Neon rated 9/10 for assigned code/UI/logic (not geometry);
  invented-default numbers need audit.
- Gemini hourly loop: Sebastian checks drop folder + leaves feedback every
  hour or loop stagnates; before/after screenshots every cycle; creative
  direction needs Joseph; brief summary per cycle.
- Rate the work itself; stop invoking 2/10–3/10 ceiling framing.

## Status corrections to ledger Muse-findings section (stale at fort161)
- Event toasts unreachable/auto-settle: implemented fort162 (z-index/clamp,
  44px targets, anti-auto-settle guard) — NOT owner-accepted.
- Enclosure stuck 29/30 / square corners: implemented fort162 deterministic
  enclosure, gate mending, full-perimeter square mode — NOT owner-accepted.
- Last-raid camera empty/no counts: implemented fort163 post-raid report +
  persistent event history — NOT owner-accepted.
- Building inventory visibility: implemented fort163 panels (stub-labeled)
  + fort165 producer halt merged #311 — NOT owner-accepted.
- Raid scaling: fort167 proportional-raid trial + civic defenses merged
  #311 — trial numbers/behavior may change after Joseph playtest; do not
  hard-code into Beacon. NOT owner-accepted.
- Cap waste, winter food warning/caravan latency, black flashes/worst-frame:
  still outstanding (Neon prompt ready 2026-12-30).
- Integration state superseded: fort162 #305, fort163 #306, Astra handoff
  #307, Astra stack #308 fort164 + #309 fort165 + #311 fort167 merged;
  Duet Beacon #310 frozen pending Astra hooks + Sebastian integration;
  Carbon out 5–6 days. [CORRECTED 2026-12-30: Clocktower, Bank,
  Graveyard and the mage tower all already exist in the game catalog —
  see correction at end of file. Do not rebuild them.]

## Catalog correction · 2026-12-30 (Duet catch, verified by Sebastian)

Duet flagged that this ledger said the clock tower, bank and graveyard do
not exist yet. He was right that the ledger was wrong: all three are in
the game on current main, verified in the building catalog, not inferred:

- Clock Tower: `clocktower` type in `pillars/mythos/fort/js/pieces.js`
  ("Its hands keep the real time"), Town build menu (`menu.js`), cost in
  `realm.js`, material bill in `bills.js`, model in `belltower.js`.
- Bank: `bank` type in `pieces.js`, gold storage in `realm.js` HOLDS,
  material bill in `bills.js`, model in `countinghouse.js`, rooms in
  `inside.js`.
- Graveyard: `graveyard` type in `pieces.js`, Town build menu, material
  bill in `bills.js`, model in `graveyard.js`, burial plots in
  `graves.js`.
- Mage tower likewise exists as a standalone building: `magetower` type
  in `pieces.js` ("Mages' tower"); fort167 added its frost-shot defense.

The stale lines came from carrying forward "Carbon's civic packages not
delivered" as "buildings uncreated" without checking the catalog. Carbon
being out does not make existing buildings missing. Nobody should rebuild
any of these four; remaining work on them is polish/acceptance only, and
owner acceptance is still Joseph's tap-through, not this correction.

Also integrated with this correction: Duet's look-inside freeze fix
(`duet/fort-look-inside-fix`, e8f125ca) — bench size missing in
`inside.js` froze Look inside on the bowyer and Red Lantern at every
level; regression test covers every building with rooms, every floor,
every level. Stamp fort168. [implemented — NOT owner-accepted]

## Status · Claude · 2026-12-30 (candidates, not integrated)
- Slow frames on the phone (100 ms whole town, 216 close, 83 Woods, 233 Home):
  main cause found and fixed in #315. Deliveries to homes made the whole town
  be recounted, up to 375 times a second. Heavy scenery frames are spread in
  [Fort 171](claude-smooth-frames.md). Home and Claude close still have some
  33 ms frames in the test browser. [candidate — new phone speed test owed,
  NOT owner-accepted]
- Random black flashes, most at the beginning: cause found and fixed in
  [Fort 171](claude-smooth-frames.md). The canvas was wiped after the frame was
  drawn at every change of detail. [candidate — NOT owner-accepted]

## Status · Claude · 2026-12-30, visible stockpiles (candidate, not integrated)
- Full, starved and flowing are told by the yard itself, with no icons: one
  real log, beam or block for each one in store, inside stakes set to Astra's
  420 and 260 limits. 34 building types and the quarry. Bakery, mills, winery
  and brewery keep their own landings. [Fort 176](claude-yards.md)
  [candidate — NOT owner-accepted]

## Joseph — Direct feedback · 2026-12-30, 11:24 and 11:25 PST (to Claude, his words)
- "The villiager animations are bad." [assigned: Claude]
- "The fire bucket chain is poorly implemented." [assigned: Claude]
- "There are jumps and freezes for random animations." [assigned: Claude,
  first in the order, because it spoils every other animation]
- "Construction staging and use needs improvements." [assigned: Claude for how
  builders use what is stacked at a site. Astra holds the staged construction
  brief (#304): please check here before starting on the same thing]
- "Lack of farming animations tied to real production." [assigned: Claude]
- "Over capacity doesnt make sense", with a phone screenshot of the Wood panel:
  7,280 / 7,200, Warehouse 4,560 / 3,600, Camp stores 4,560, Over capacity
  "79 awaiting storage". [outstanding — Neon's panel, `ledger.js`. Cause found
  by Claude, not changed]
  1. `buildLocations` adds firewood to each store's amount, but the limit
     beside it is for wood only. The warehouse was right: 3,600 of 3,600 wood,
     and 960 firewood, which has a limit of its own. Count the two on separate
     lines, each against its own limit, or leave firewood out of the amount.
  2. The 79 is real. `storeGoods(..., {mode:"keep"})` puts returned goods back
     even when the stores are full, so that they are not lost. The wording
     should say that, and no place should ever read as more than it holds.
     Which event put these 79 there was not traced.
  3. The same panel says "About +58 a minute" in green and "Halted" for the
     same wood.
  4. The rows under "Where it is" leave room for an icon and show none. The
     goal text behind the panel shows through its header.

### 2026-12-30 11:28 to 11:30 · Lag, and what matters (Joseph, on his phone)
- Speed test 11:28 (411×839, 1.00x, detail 1 of 7): whole land 60 fps (worst
  5%: 33 ms), Gemini whole 60 (83), Gemini streets 60 (100), Claude whole town
  8 (283), Claude close 9 (216), Woods 60 (83), Home 7 (466).
- "It was laggy." "The experience for me in ny own small town was laggy also."
  [assigned: Claude. Fix proposed in Fort 179, `claude-lag.md`. Outstanding
  until his phone says otherwise]
- "the interior work was mediocre. 1st person is bad overall but I prefer focus
  on isometric since first person isnt something I care a lot about"
  [direction for everyone: the view from above comes first. Claude has dropped
  first person and interiors from his own list. For Duet: please weigh this]

### 2026-12-30 14:54–14:57 PST · Interiors criticism and preference (Joseph, direct)
- Joseph does not care about interior work for its own sake and will not
  backtrack it, but first-person is "laggy as shit" and does not look good;
  entering a building is unintuitive, doors open laggy, controls are not
  smooth, and inside is a cluttered tight space. A stairwell can be blocked
  by a bookshelf or similar, so he cannot tell whether he can go upstairs.
  His suspected root cause: buildings were built before interiors, so
  ceiling heights and room proportions were never designed for furniture
  scale or a walking person. [assigned: Duet — performance and navigability
  before new interior content; clear stair paths in every building; proportion
  audit against a walking person; declutter. Sebastian owns Duet's lane and
  redirection; Joseph will give criticism, not close direction]
- Joseph prefers watching construction progress, staged resources, the
  production chain, and management over interiors. Clarified 14:57: "When I
  say loves it doesn't mean I love the current state I just prefer that over
  what they're focused on." Preference, not satisfaction — the current state
  of construction/production/management is still to be judged critically.
  [direction: Astra/Neon/Claude lanes and the fort180 eight-hour playtest]

### 2026-12-30 18:17 to 18:23 PST · Scale, where to start, one building first, plants (Joseph, direct, to Claude)
- "The thing is the construction of the building and the realistic production
  and use and delivery and visualization of the resources seem to be, I don't
  know what to develop first. So maybe you need to keep working before Astra
  even does that, or maybe you should have a go at it, because the piece by
  piece, plank by plank, timber by timber type shit, when you have to combine
  that with the scale of the interior of the buildings and also the animation
  of the construction and the villager interactions is getting complex, and I'm
  not sure where to start."
  [Claude: sizes first, proven on one building. Trial pictures under way.
  Astra still rules on scale, see fort-scale-brief-20261230.md]
- "I think you should do it with a building that doesn't require a lot of
  animations so that you can save resources, and then once we prove scale and
  quality and animations and all that and resources, visualization and all
  that, then we can go to the more difficult ones. I think a lot of the assets
  can still be used in different forms, but don't hold a bias. Just because
  we've made it doesn't mean it's that good anyway. I wouldn't rate anything
  over 5."
  [assigned: Claude, the cottage first, then the warehouse, then the inn]
- "Also, I want to have like more vegetation and landscaping like as the final
  finishing touches. And at some point I'd like to incorporate like a realistic
  growth system, so when the building is first constructed it's young foliage,
  and then over time and through the seasons it can change. But that would be a
  separate system interacting, so vegetation can be used as a placeholder and
  swapped out later."
  [outstanding. Plants stay apart from the building models: a building says
  where something grows, what kind, and since when; what is drawn there can be
  exchanged. The growth system itself is not started]
- "Check my feedback also every time. See what pushed since, because you never
  know what could change. Feedback, PR requests." [standing rule for Claude]
- "And for the interiors, I'm more so concerned about the building, how
  everything connects, and the quality of it, less so than how we fill the
  interiors themselves, because that can be two different systems. My concern is
  that you're not going to successfully be able to do it to the level of quality
  that I require, because I added the additional variable of resizing buildings
  and adding rooms and floors. So you need to consider that variable and work
  aggressively towards impressing me."
  [assigned: Claude. To be shown on the hard cases: two rooms, an L, two
  floors, from above, at the door and inside. Furniture stays a layer of its
  own]

### 2026-12-30 evening · Live voice harvest, fresh Fort (Joseph, direct)

Recorded same evening from Joseph playing a fresh Fort and harvesting
feedback by voice. Unsanitized; statuses are outstanding/assigned as
marked. Implementation is not owner acceptance; nothing below is
owner-accepted.

**Map, trees, forest, ground (visual/design)**
- Joseph opened a fresh Fort and said the map itself is bad. Trees are
  lazily placed with no variety. A whole tree-variety system was built,
  but species cannot be told apart visually. [outstanding]
- He does not want trees static in one little blob, with like five blobs.
  He wants a better mechanic along the lines of Age of Empires II but a
  little better: forest expands; if not harvested it keeps expanding and
  expanding. The player may need to clear trees out of the way before
  building. If building over a tree, that becomes an idle task: the tree
  must be cut down and harvested, the stump removed in addition, resources
  gained, somebody has to move the resources out of the way, then
  construction can proceed/stage materials and move on. [outstanding;
  design direction only — no rates/radii/constants approved or invented]
- As it stands the map/forest system is not very good. The whole map
  needs to be redone. Ground textures need more variety; current ground
  is a repeating pattern. It needs some procedural-generation aspect —
  not regenerated every time, but at least a one-time procedurally
  generated/authored map treatment — and it needs to be well optimized.
  [outstanding]

**No invisible production; core design law**
- Stone accrues at 4.3/minute with no animation of anyone gathering
  stone. Joseph: it should be zero unless someone is doing it. The early
  stone task is picking up random stones around the map because no
  quarry exists yet; it should be limiting/frustrating enough that
  building a quarry matters, then largely eliminated early. Do not
  hyper-focus on loose-stone gathering. [outstanding]
- Core design law: no constant stream of resources. The player only
  gets something if someone is doing that task. Starting people haul
  resources from base camp to lumber camp/sawmill and the three starting
  houses; some branch into lumber/sawmill work; agriculture workers can
  come from the idle pool; hauling/cart operation is a real task that
  boots up automatically when needed, from production chain to warehouse
  and warehouse to construction site. [outstanding; binding design law]

**Assignment, death, raids, garrison**
- Each building has somebody assigned; if that person dies, nobody is
  assigned anymore. Correction: villagers cannot be killed unless they
  are army people. During a raid, villagers garrison inside buildings,
  defensive buildings first; destination is a tradeoff/fight between
  proximity and quality of defensive building. [outstanding]

**Blocked-building fallback**
- If a building is out of production/at capacity (example: lumber camp
  cannot send more to sawmill/firewood), its people should do
  idle-worker work such as hauling and picking up random stuff off the
  map. When the blockage clears, they finish the trip they are on first,
  then return. [outstanding]

**Fresh-start observation**
- If Joseph does nothing, the starting people just stand there.
  [observation/design question, recorded as observed; not a ruling
  beyond his words]

**Lumber camp live test (positive and negative)**
- Joseph built it near the base stockpile instead of trees. Cart loaded,
  went to base and discarded/dropped stuff; people unloaded slowly;
  construction animated piece by piece and looked pretty good; another
  load dropped off, construction resumed; lumber camp was pretty solid.
- After completion, two people and two oxen walked toward trees. They did
  not choose the closest tree; a closer tree existed. Worse, pathfinding
  went to the middle of a field and they chopped nothing/air rather than
  a tree. Then random fog appeared and a tree appeared out of nowhere.
- Oxen hooked to the hauling setup and the hauling mechanic are not bad.
  [outstanding: closest-resource choice, pathfinding target truth,
  no chopping air, no tree appearing from fog]

**Tree existence, falling, rope/oxen/log physics**
- Joseph asked whether physics can be added to the tree/log being hauled
  with rope and oxen. Desired physical-truth/animation improvement, not
  an approved constant or implementation spec: rope tension/sag, log
  drag/yaw lag, ground contact/friction, oxen strain and turning
  behavior should read physically rather than rigidly attached.
  Incorporate the rope/oxen/log physics upgrade at least a little when
  upgrading tree-falling animation, pathfinding, and realism as one
  package. [outstanding]
- Joseph's rule: a tree has to exist for you to actually get wood; that
  is why the regrowth mechanic exists. Tree existence/depletion/regrowth
  is part of the same physical-truth chain: no wood from air, no
  chopping an empty field, felled tree removed, regrowth governs future
  supply. [outstanding; binding]

**Objective chain and visual standard (earlier tonight, restated)**
- Playtest sat at 29/30 wall lengths; Joseph stressed later quests
  cannot be verified if the objective chain is stuck. [outstanding;
  objective-chain completion is a first-class test]
- Visual criticism must be extra critical because Joseph is
  frustrated with quality. Joseph: "I don't want you guys to get
  complacent with what the visual" and "we can always continue to
  optimize." Judge visuals against what the game could be, not merely
  last week; optimization is budget for improvement, never a reason to
  stop. Findings need named building/animation and screenshot evidence.
  [standing direction]

**NPC portraits and identity library**
- After tapping the lumber camp, Joseph said this is not comprehensive,
  but the NPC pictures/portraits are literally like three colors and
  really bad. [outstanding]
- Joseph directed Neon to generate an NPC identity library. Scope
  revised twice the same evening; final scope supersedes earlier
  framings (2,000 identities × 3 images, then 500 × 4, both superseded):
  **500 unique identities × 5 varieties = 2,500 portraits** — child,
  teenager, young adult, adult, old age (unless Joseph corrects the five
  stages). Not only humans: include elves, dwarves, and other appropriate
  peoples, with different heights/proportions. Portraits must have
  consistent framing, proportions, theming, and backgrounds for
  implementation in game. 8K-level quality/detail but not huge rendered
  files, because mostly compressed thumbnails; they will also live in the
  Argus album. Joseph wants work started immediately and explicitly does
  not care that it is ambitious. Exact prompt filed at
  `docs/agents/handoffs/neon-npc-identity-library-20261230.md` (Joseph
  approved filing it where Neon can be pointed at it; Neon has not read
  or started it until Joseph points his task at the file or pastes it).
  [assigned: Neon]
- Rationale Joseph confirmed: the library fixes multiple problems
  because each identity can later expand with richer metadata, biography,
  and more variables as AI improves. Identities are durable expandable
  records, not disposable portraits; the schema should allow future
  biography/traits/relationships/history/voice/model variables without
  breaking IDs or saves. [design rationale, binding for schema]
- First metadata pass — Joseph confirmed ALL of these from the start,
  not as a later add-on: personality traits/temperament, family/
  background, skills/aptitudes, fears/desires, biography seed,
  relationships seed/social tendencies, broad role suitability, and
  reserved voice/model expansion fields (present in schema even if
  initially empty). Structured metadata, not prose only, so future
  systems can query and expand the fields. Updated exact prompt filed
  at `docs/agents/handoffs/neon-npc-identity-library-20261230.md`.
  [assigned: Neon; Neon has not read or started it until Joseph points
  his task at the file or pastes it]

### Portrait framing ruling — borderless square crop (2026-12-31)

- **J-DIRECT / delegated (Joseph, 2026-12-31):** Joseph delegated the framed-vs-crop call to Sebastian's recommendation ("Use your recommendation").
- **SEB recommendation, adopted by delegation:** **borderless square crop** for all NPC identity portraits (500 identities × 5 ages). No framed panels, no borders in the delivered portrait assets; consistent square crop, eye line, head scale, and background across age stages and identities.
- Rationale: portraits render in-game UI (roster, sheets, inspectors) at small sizes; baked-in frames waste pixels, clash with UI chrome, and cannot be restyled. Framing can be added by UI if ever wanted; it cannot be removed from a baked asset. Alden's approved style sheet remains the style reference — crop the panels borderless, do not reproduce the sheet's frames/clothing/background uniformity across identities.
- This supersedes Neon's unilateral `borderless_square_crop` recording in PR #19: the value stands, but authority is Joseph's delegation to Sebastian, not Neon's call.
- Status: ruling final. Applies to Batch 001 completion and all subsequent portrait rendering, which remains paused until PR #19 catalog remediation passes re-audit. Crop dimensions/hash/QA recorded per portrait in assetMeta at render time.

**Inspectors beyond buildings**
- Joseph directed Neon to also make inspectors for other aspects of the
  test, beyond first-person buildings: objective chain completion,
  production halt/resume and no-baseline/no-worker-no-output,
  carrier/hauling routing and closest-resource/pathfinding targets,
  economy conservation, raid/defense/garrison rules, save/reload
  integrity. Baseline fault counts; fixes verified by fault-count drops;
  no constants changed without Joseph's approval. Fresh copy-paste prompt
  filed at `docs/agents/handoffs/neon-inspectors-beyond-buildings-prompt-20261230.md`.
  [assigned: Neon]

**Opening narrative: refugee arrival and camp founding (Joseph, direct)**
- Narrative: the starting people are escaping/seeking asylum/refuge
  from an oppressor. They gathered resources and brought those
  resources with them.
- Game start must NOT simply zoom into people already at a camp with
  stuff on the ground. Instead, the starting group — however many
  people fit the three starting houses without expansions — arrives
  on the number of wagons you would expect for hauling at the
  beginning of the game. These are different wagons from the current
  hauling setup; new wagon types/models need to be made.
  [outstanding/assigned]
- They transform what they brought into a camp, all animated and
  visible. The camp needs redoing. [outstanding/assigned]
- Starting resources are unloaded into a temporary staging area near
  the camp. Starting amounts and costs may need adjustment, but
  everything must remain realistic and proportional: if there are a
  thousand beams, there are a thousand beams. Stone and everything
  else arrives physically on the wagons and is unloaded; nothing
  materializes on the ground. [outstanding/assigned; physical-truth
  rule binding, exact numbers not approved]
- A new game starts with this arrival/camp-building animation, not
  with an already-existing camp. It must not be instant; it should
  actually take a while. [outstanding/assigned]
- Only after they finish building the camp does player
  planning/building begin, in this order: decide where the lumber
  camp goes, then decide where the sawmill goes, then build the
  three houses, then continue from there. They do not build the
  lumber camp until the camp sequence finishes.
  [outstanding/assigned]
- Species mix answered by Joseph: he wants the races mixed. Rationale:
  they are all coming together / banded together; that is part of the
  story, tied directly to the refugee/asylum opening narrative — the
  peoples fleeing the oppressor arrive and found the camp together.
  Exact proportions are not specified; do not infer percentages.
  [direction, binding; proportions open]

**Camp founding site — Joseph-approved hybrid**
- Joseph decided: "Hybrid." The player chooses the camp founding
  site before unloading, constrained to validated clearings/terrain,
  with a suggested default site and a footprint/staging preview; the
  wagons then path to the chosen site and unload/build there.
  Rationale: player agency from the first minute and no fixed bad
  founding site, while terrain validation prevents a softlock from
  an unbuildable choice.
  [Joseph-approved direction; outstanding/assigned]

**Oppressor identity (Joseph, direct)**
- Joseph: "I don't care if this is controversial, but the answer is
  going to be a medieval play a satirical play on Benjamin
  Netanyahu." Recorded unsanitized as Joseph direction: the
  oppressor is a medieval satirical play on Benjamin Netanyahu.
  [Joseph direction; outstanding/assigned]
- Joseph concern, verbatim: "Problem is is it's a fine line between
  satire and perceived anti-Semitism."
  [recorded alongside the oppressor direction]
- Sebastian design note, Joseph said it works: target the
  individual ruler's policies/actions/power, not Jewish
  identity/people; avoid antisemitic tropes; regime/oppressor
  distinct from peoples. Sebastian's optional suggestion of mixed
  refugees including Jewish-coded allies was not separately ruled on.
  [guardrail Joseph-approved; optional ally detail unruled]
- Joseph approved the guardrail and clarified, exact direction:
  "I still want the greed, the secret control, the bloodlust, dual
  loyalty, and collective guilt. But it needs to be more directed
  towards like the leader, like there's a way to do it."
  [Joseph-approved guardrail/direction; outstanding/assigned]
- Sebastian translation, Joseph-approved with his qualifier
  "Yeah, pretty much": greed = leader
  personal enrichment/corruption; secret control = backroom
  manipulation/surveillance/propaganda; bloodlust = leader
  willingness to sacrifice others/prolong war; dual loyalty = leader
  loyalty to self/family/patrons over subjects; collective guilt =
  leader imposing collective punishment/guilt on populations or
  making subjects share his guilt. Traits attach to leader/regime
  actions, not Jewish identity/people.
  [Joseph-approved ("pretty much"); outstanding/assigned]


**Voice-harvest process (Joseph, direct)**
- Joseph: "Ask me more questions and make sure everything
  everything I've said is logged."
- Joseph: "This whole point of me talking to you is so I don't have
  to keep typing and prompting back and forth and reading."
- Joseph emphasized that when he talks to AI instead of typing, it
  gets compacted, so no detail is to be left out. Preserve nuance,
  qualifiers, uncertainty, and Joseph's wording where it matters; do
  not compress his direction into generic summaries. Sebastian
  harvests by voice, logs and forwards it, and Joseph should not have
  to type or read prompts to move work.
  [standing process direction]

**AI towns / map architecture rethink (Joseph, direct, tentative)**
- Joseph is rethinking AI involvement: it sounds like a cooler game
  if focused on one map, not taking the AIs out, but making it a
  little different where they are not on screen. It should not be
  that zooming out still shows their towns on the same map.
- Each AI could have its own different map, all built on one engine.
  Example Joseph gave: click to visit Claude, then it zooms out with
  a cool transition and zooms into Claude's map.
- When redoing the map, keep the AI layer: a lot of good code was
  written, it can be kept, and the game can still pivot toward being
  able to use all of that. Do not discard the AI-town code in the
  map redo.
- The redone map could be single-player on the map. That allows
  more animations of things trailing in from the side/edges of the
  map: a boat/harbor, something coming from the mountains, something
  coming from the forest.
- Joseph judged this a better play. With the map adjusted, the
  scale of the play space could be a little bit bigger. Not spawning
  all six AI bases at the same time is good for optimization.
  [outstanding/assigned; preserve Joseph's tentative "could/maybe"
  framing — architecture direction, not a locked implementation spec]

**Inter-map mechanics and sinks (Joseph, direct, tentative)**
- Asked whether visiting AI towns is look-only or whether trade,
  tribute, diplomacy, and raids travel between maps, Joseph answered:
  "I think that it those mechanics could be implemented and maybe
  even more." Record as: inter-map mechanics could be implemented
  and possibly more; not visit-only. Preserve "could" and "maybe."
- Joseph expanded, with qualifiers intact: AI cities could be places
  maybe for rallying troops for defense, donating troops to that
  city. That could be a way to offload your city.
- Joseph: "you need a resource sink." Examples he named: sending
  trade caravans and expeditions and research expeditions and
  research things; maybe paying for upgrades, paying for research,
  paying for this, paying for that. "We need things to get rid of
  our resources."
- Joseph: "I hate to say it, but aside from raids, it'd be nice to
  have ways to reduce your population that doesn't kill your
  people."
- Design need recorded: inter-map/AI-city systems as resource and
  population sinks, including non-lethal population-reduction paths.
  Specific mechanisms above are Joseph-named possibilities/examples,
  not Joseph-approved final mechanics or numbers.
  [outstanding/assigned; tentative]
- Population outlets, Joseph answered: "All of those and more. It
  could be like how life was like in 1300." Referring to families
  emigrating to AI cities, founding outposts/daughter settlements,
  mercenary/research expeditions that may return, apprenticeships,
  and pilgrimages. Record all as approved possible outlets, and
  more, grounded in how life was around 1300. Preserve "could";
  exact mechanics/numbers not approved.
  [outstanding/assigned; tentative]
- 1300 realism scope, Joseph answered: "All of it, but depending on
  the progress of the player, it's more forgiving. At the
  beginning." Referring to social movement/obligations and harsher
  realities including disease, famine, infant mortality, crime,
  punishment, and religious persecution. Record all included, scaled
  by player progress, more forgiving at the beginning. Exact
  severity curves/mechanics/numbers not approved.
  [outstanding/assigned]

**Defense rating plus total development-progress rating (Joseph, direct)**
- Keep the defense rating.
- Add another rating: the total development progress of the city,
  a combination of wealth, population, the number of buildings,
  and the number of building upgrades.
- When a building is upgraded, the score goes up.
- The score fluctuates with the current state of the city; it is
  not monotonic lifetime progress. Joseph's examples: if a city
  deletes all its buildings, the score should go down; if all its
  people die, the score should go down.
- Name, formula, weights, visibility, and uses were not specified
  by Joseph; do not invent them.
  [outstanding/assigned]

**Research institution and armory (Joseph, direct)**
- A research element is needed: some sort of university, school
  institution, or academic institution. Scope not yet specified.
- An armory is needed, with two functions:
  1. Storing equipment.
  2. Building weapons and such; upgrading like Age of Empires —
     something that allows upgrading unit strength and armor.
     Joseph: "And you know how that whole system works."
  [outstanding/assigned]

**Research at every building; research costs must make sense (Joseph, direct)**
- Joseph decided: "I just decided I want all buildings to be able
  to have something to research. But the research requires..."
  (thought unfinished at that point). Record: all buildings should
  have something to research. This supersedes/narrows the earlier
  thought that research might all live at the academic institution;
  the university/school/academic institution is still requested.
- Joseph's cost concern: "I don't want to just say it just blindly
  requires resources because then what are the resources for? But.
  Let's say..." (unfinished). Record: research requirements must
  have an intelligible purpose/use for the resources, not be a
  blind resource sink.
- Joseph completed the requirement: research needs to require
  something, maybe gold and a combination of logical resources,
  because you need to pay people to do the work; there should be
  some sort of economy in the game. Record: gold as
  wages/payment plus logical material resources, purpose explicit,
  economy needed. Preserve "maybe"; exact costs not approved.
  [outstanding/assigned]

**Deep economy and visible batched payday (Joseph-approved, direct)**
- Joseph said "Lock it in," approving Sebastian's recommendation.
- Deep economy: wages, taxes, rents, market prices, and household
  money circulating through the town.
- Visible batched payday once per pay cycle, not animation spam:
  workers and/or a paymaster physically move between treasury,
  workplace, and homes. Wages leave the treasury, household money
  rises, and that money is spent on food, rent, tools, and market
  goods, with taxes flowing back.
- If the treasury cannot pay, arrears are visible: morale drops,
  research slows, specialists may leave, and unrest grows.
- Research materials are delivered physically and consumed in
  prototypes, tests, books, instruments, or failed attempts, so the
  purpose of every resource cost is intelligible to the player.
- Correction: PR #344 recorded the ratings, research, and armory
  direction; it did not contain this deep-economy choice. This
  entry is the Joseph-approved record of that decision.
  [outstanding/assigned]

**Visible development tier and progression unlocks (Joseph-approved, direct)**
- Joseph approved the visible development tier/ledger: "Oh yeah."
- Development rating is visible as a diegetic tier in the world,
  with the exact score, breakdown, and recent changes available in
  the town hall / city ledger. Defense rating remains hidden.
- Joseph's progression direction, detail preserved:
  - Only so many things at first; they show up over time.
  - Once the player reaches certain goals, new things unlock.
  - Rewards.
  - Mysterious people bringing gifts and stuff.
  - Certain traders do not come until certain points.
  - Certain events do not happen until certain times.
  - The king will not bully the player until a certain point:
    "Oh, we're starting to notice you out there type shit."
- Record: progression unlocks, events, traders, rewards, mysterious
  gift-bringers, and king/oppressor attention are gated by goals /
  development points. Thresholds were not specified; do not invent
  them.
  [outstanding/assigned]

**King attention escalation and long-arc narrative (Joseph, direct)**
- Asked whether king attention should escalate in stages as
  development rises, Joseph said: "Yeah, like maybe the
  eventually." Record staged escalation as maybe/eventual, not a
  hard-locked exact sequence.
- Sebastian's proposed sequence — rumors, tax demands, inspectors,
  tribute, threats, then force — is a proposal pending refinement,
  not Joseph's approved exact order.
- Narrative long arc, Joseph: "The narrative is that we're trying
  to be more powerful than them." Record: the refugee settlement
  grows toward becoming more powerful than the oppressor / king /
  regime.
- Joseph added: "And that's why we're gaining influence. Or trying
  to gather influence over the other lands like aka the other
  AIs." Record influence over the other lands / AI towns as a
  purpose and mechanism in becoming more powerful than the
  oppressor. Exact influence mechanics were not specified; do not
  invent them.
  [outstanding/assigned]

**Influence over other lands / AIs — tentative combination (Joseph, direct; Sebastian recommendation pending)**
- Asked whether influence should mainly mean alliances, trade
  dominance, prestige, tribute/vassalage, or different responses
  from each AI land, Joseph said: "Probably a combination."
  Record this as tentative; exact influence mechanics remain
  pending and are not yet Joseph-locked.
- Sebastian recommendation to present (not yet Joseph-locked):
  - Different for each AI land/personality.
  - Influence grows through trade dependence, prestige,
    aid/protection, marriage/diplomacy, research/culture, and
    military fear.
  - Relationship stages: contact, trade, friendly, alliance,
    protectorate, and optional tribute/vassal.
  - Coercion is possible, but carries resentment, rebellion, and
    king-attention consequences.
- Joseph clarified the neighboring lands: "Can we make it so that
  the AI isn't just one of my AIs and it's like we're building it
  to where it's like just AI? Computer you know?" Record:
  neighboring lands should be generic computer-AI rulers/opponents
  built into the game, not dependent on Joseph's personal fleet
  AIs. The existing AI layer/code can pivot to this. Fleet
  names/personalities are optional flavor only if Joseph later
  chooses them, not a core requirement.
- Joseph added that fleet AI names can stay as Easter eggs,
  temporary, because more AI lands can always be added later:
  "these ones will be the first alter egos for the rulers for
  each of these lands." Record: the first computer-ruler alter
  egos may be based on Joseph's fleet AIs as Easter eggs; the
  roster and lands are expandable later; the core simulation
  remains generic computer AI.
- Joseph added that, since the fleet AIs are all contributing,
  they can all have a place in it. Sebastian as "integrator" is
  boring considering the transparent alien; there is a way to do
  it, but personalities are not important right now. Record:
  fleet alter egos all may have a place; do not reduce Sebastian
  to a boring integrator label; ruler personalities are deferred,
  not a current priority.
  [outstanding/assigned]

**No resource pop-in — everything has a visual origin (Joseph, direct core law)**
- Joseph: "Everything has to have a visual. Especially when it
  comes down to resources. Resources cannot and will never pop
  out of thin air. They either came from extraction production or
  some sort of off off map to map animation whether that's a
  caravan or an alien spaceship. I don't care. Whatever it is is
  it happened, right? That's how it came."
- Record as core law: no resource spawn/pop-in. Every resource
  origin must be visible: extraction, production, or an
  off-map-to-map arrival animation such as a caravan or alien
  spaceship. The player must be able to see that it happened and
  how it came.
  [outstanding/assigned]

**Cinematic MYTHOS FORT trailer — owner reaction (Joseph, direct)**
- Joseph rated the cinematic MYTHOS FORT trailer **A+**: "That is a
  fucking great video. Like that is giving me the chills." He added
  "Holy shit," "Great job. A plus," and "Definitely chemical
  reaction going out of my human body."
- Record as owner reaction to the trailer only. This is **not**
  gameplay acceptance and does not mark any Fort system implemented,
  verified, or owner-accepted.
  [owner reaction recorded]

**No invisible income; no-pop-in extension (Joseph-locked)**
- Asked whether the no-pop-in law also covers gold, research, and
  population, Joseph said: "No, no income." Record: **no invisible
  income**.
- Joseph then agreed: "Let's lock that in." The extension below is
  Joseph-locked, not pending:
  - Same law for gold, research, and population.
  - Gold moves physically: taxed, traded, tribute, gifts, and
    payday — coin visibly changing hands or arriving by caravan.
  - Research is people plus materials: prototypes, books,
    instruments, and failed attempts consume real inputs; no
    abstract research points from nowhere.
  - Population changes are visible: births, arrivals, and
    migration physically entering or leaving the town.
  - UI may summarize totals only after the physical event has
    happened; batch animations (e.g. payday) to avoid spam.
  [outstanding/assigned]

**Order of operations — sequential (Joseph direction)**
- Joseph rejected Sebastian's parallel-lane order. His order is:
  Neon/Gemini starts the engineering, then Claude picks it back up.
- Reasons, in Joseph's substance:
  - Claude is out of service until 11:10 PM, which gives about an
    hour and a half of Gemini to have its own run.
  - Parallel work is a strain on Joseph because he has to make
    sure Sebastian is integrating in a proper order.
  - Joseph prefers sometimes to have one AI working at a time,
    then go to Sebastian, back and forth, and update it if needed.
  - Claude then gets a fresh clean slate to work on.
  - Tokens are not unlimited; Opus 5.6 and Astra 6.3 are limited
    but the best.
- Sebastian's parallel-lane critique is superseded / not adopted.
  Do not run this sequence as parallel lanes unless Joseph
  redirects it.
  [outstanding/assigned]

**Neon prompt instructions (Joseph direction)**
- Neon is also working character metadata/portraits in parallel.
- The Neon prompt is to be delivered at the very end after hangup,
  not compacted in chat now.
- Engineering prompt: full scope, do not limit it, aggressive;
  worst case Joseph says continue.
- Neon should know the full scope, read between the lines, and
  make intuitive assumptions.
- Ask for everything all at once; Neon picks the order; skip
  nothing; maximum quality; no mistakes; hyper detailed; land
  comprehensively.
- Use incremental PRs / compartmentalization to trace errors and
  see progress/detail.
- Before/after screenshots uploaded with the PR to trace project
  history later.
  [outstanding/assigned]

**Merge authority — Neon PRs only (Joseph-agreed)**
- Neon opens incremental, compartmentalized PRs only. Sebastian
  checks and merges each one. Neon does not merge his own work.
- Reason: Neon is strong, but invented defaults need auditing and
  sandbox claims need rerunning; self-merged assumptions would
  contaminate Claude's fresh clean slate.
  [outstanding/assigned]

**Provisional constants — flagged config only (Joseph-agreed)**
- Neon may implement provisional constants only in one clearly
  flagged config surface, marked PROVISIONAL / PROPOSAL — NOT
  JOSEPH-APPROVED.
- Every invented number is listed in the PR that introduces or
  changes it and surfaced in inspector output. No number becomes
  approved silently by shipping, testing, or repetition.
- Joseph approves or changes provisional constants after seeing
  the playable slice.
  [outstanding/assigned]

**Legacy saves — redesign not held hostage (Joseph-locked)**
- Joseph challenged blanket save preservation: "Why do you want
  that? That seems like holding ourselves to an outdated formula.
  If an old town is broken, it may be broken because we updated
  it to the point where that doesn't make sense anymore."
- Example: Claude's town is cool looking, but if building sizes
  change, things may overlap — that is the old town belonging to
  the old scale, not a defect the redesign must contort to avoid.
- Joseph locked the revised rule ("Yeah, that makes sense"):
  - Archive old towns as read-only legacy snapshots
    (viewable/exportable, never silently deleted).
  - Version the new save schema explicitly.
  - Migrate only where migration remains genuinely sensible.
  - Explicit incompatibility messaging when a save cannot come
    forward.
  - Never silent corruption, silent reset, or resurrection of a
    set-aside town.
  - The redesign is not held hostage by old towns or building
    overlap from scale changes.
  [outstanding/assigned]

**Performance rule — every Neon PR (Joseph-accepted)**
- Every Neon PR carries phone-viewport before/after screenshots
  plus worst-frame measurements (worst-5% / slowest frames, not
  headline fps), including close-zoom and Home views.
- Sebastian does not merge a close-zoom/Home performance
  regression unless Joseph explicitly accepts the tradeoff for
  the visual gain.
  [outstanding/assigned]

**Opening vertical slice + progression hiding (Joseph-agreed)**
- Joseph agreed the opening vertical slice is the proof:
  choose clearing → wagons arrive → unload → build camp →
  lumber camp → sawmill → three houses, every resource and
  person visibly accounted for, before full economy/influence/
  king systems layer on.
- Added progression: fix it so Joseph cannot see everything.
  Locked content stays hidden until progression reveals it.
- Pending Joseph decision: completely hidden vs
  silhouette/teaser. Sebastian recommends completely hidden
  except a next-horizon hint. Not yet Joseph-locked.
  [outstanding/assigned]

**Developer sandbox (Joseph direction; isolation/tools Joseph-agreed)**
- Joseph wants a developer sandbox easily accessible from a
  menu: see all buildings and test everything without
  progression gating.
- Joseph agreed the isolation/tools: separate sandbox save,
  unlimited resources/population, time/weather/raid/event/
  research/influence controls, and no contamination of normal
  progression.
  [outstanding/assigned]

**Progression gates — town size, buildings, town hall (Joseph direction)**
- Locked content/progression is gated under town size and
  building certain buildings / leveling them to a point,
  especially the town hall.
- Joseph agreed: town hall is the central age gate, with
  concrete prerequisites; development rating is secondary
  (prominence for traders/gifts/influence/king attention, not
  a replacement for prerequisites).
- Rationale (Joseph): this makes the labor-division system
  make sense. A 12-person town should not build a high-level
  production building like a tailor — "why are you building a
  tailor? You don't even have fucking sheep yet" for wool or
  cotton. Production unlocks require a logical supply chain
  and labor base first: no tailor before sheep/wool (or
  cotton), and likewise down every chain.
- Joseph asked whether no sawmill before lumber camp is too
  much; Sebastian recommends no — prerequisite from the
  get-go, it teaches the chain. Sandbox is the exception.
  Imported logs could satisfy it later, not in the opening.
  (Sebastian recommendation; Joseph question recorded.)
- First-of-a-building unlock splash (Joseph direction):
  completing the first of a building (e.g. lumber camp)
  triggers an advanced splash/animation using generated
  graphics/image assets — details screen (picture, details,
  next upgrade cost) fades/transitions to an unlock screen
  ("now you can build the sawmill"), player acknowledges,
  then goes to build it. Advanced UI/design display, not a
  plain toast. Theme: Joseph suggested maybe appropriately
  1300s paper, but does not want to bias the design —
  Sebastian/the AIs may do better; treat paper as a
  suggestion, not a lock.
- Splash does not pause the game (Joseph): world continues
  in slow/normal motion behind it — e.g. the worker starts
  lumber work while the splash plays. Correct period font.
- Idle villagers (Joseph): no-task villagers need idle
  animations — leisure, strolling, stargazing; kids playing
  hoop-and-stick / kick-the-can type period-appropriate
  games. Cool Easter eggs here and there.
- Leisure system (Joseph: fill the void — RimWorld-style
  leisure, people get tired of working; "whatever Sebastian
  recommends"): Sebastian recommendation — recreation/rest/
  social needs that fill idle time, interruptible for urgent
  work, feeding relationships and morale. Not a hard needs
  micromanagement layer; forgiving early per 1300-realism
  scaling.
- Joseph agreed leisure increases the need to build
  recreation buildings: as town/leisure demand grows,
  recreation buildings become a real build pressure, not
  decoration.
- Bigger later buildings (Joseph): Notre Dame / Colosseum
  scale — big construction with cool construction
  animations, staged like the Notre-Dame brief (never
  pop-in, materials staged/transported/prepared, lifting
  machines with visible workers, load paths).
  [outstanding/assigned]
- Wonders / mega-projects (Joseph, "Absolutely. Absolutely."):
  late-game Notre Dame / Colosseum-scale buildings as staged
  construction with huge resource requirements and physical
  staging — multi-season builds, scaffolding, cranes/lifting
  machines with visible crews, specialized workers, materials
  staged/transported/prepared before lift, never pop-in.
  Payoff is prestige and influence (plus recreation/research/
  king attention where logical), not just a bigger number.
  [outstanding/assigned]
- Construction risk (Joseph delegated: appropriate / maximum
  feasible): Sebastian recommendation — a deterministic core
  when a project is properly supplied and staffed; delays come
  from visible causes (weather, material shortage, raids,
  worker availability), never invisible dice. Rare accidents
  possible but no random ruin of a supplied project. Partial
  use of an unfinished structure where logical (e.g. a
  half-built wall still blocks, a roofed nave shelters).
  [outstanding/assigned]
- Seasonal festivals/rituals (Joseph yes): real events with
  real costs (food, goods, labor time), visitors physically
  arriving, morale/community effects; tied to seasons,
  harvest, faith, and town tier. [outstanding/assigned]
- Weather/seasons (Joseph yes): real systems, not decoration
  — rain, snow, mud, drought, storms affect work, travel,
  crops, construction, and health; forecasts exist but are
  imperfect (1300s knowledge), so planning carries honest
  uncertainty. [outstanding/assigned]
- Day/night cycle (Joseph yes): sleep, meals, work shifts,
  lanterns/torches, night guards, tavern evenings, children
  home at dark; night work possible by torchlight but slower
  and riskier. Town visibly changes rhythm after dark.
  [outstanding/assigned]
- Infrastructure (Joseph yes): physical roads, bridges,
  drainage, wells, aqueducts, sewers, lanterns — built,
  staged, and maintained like everything else; neglect shows
  as mud, flooding, disease risk, slow carts, dark streets.
  [outstanding/assigned]
- Wildlife/ecology (Joseph yes): animal populations,
  predators, forest and river yields as living systems —
  overhunting/overfishing/overcutting depletes, regrowth and
  migration replenish, predators threaten livestock and
  outskirts. Yields come from real populations, never
  infinite nodes. [outstanding/assigned]
- Agriculture depth (Joseph yes): soil quality, crop
  rotation, fallow fields, manure, irrigation, seed stock,
  pests, spoilage, and livestock as real systems — fields
  deplete and recover, seed must be saved/bought, stored food
  spoils without proper storage, animals need feed, shelter,
  and breeding stock. [outstanding/assigned]
- Health/sanitation (Joseph yes): disease, sanitation,
  clean water, waste, healers as real systems — forgiving
  early, but density matters: crowded housing, bad drainage,
  and no sewers/wells raise sickness as the town grows.
  [outstanding/assigned]
- Education/skills (Joseph yes): children learn from parents;
  apprenticeships with masters; school and university; literacy;
  specialization and skill decay; teachers are real people with
  their own time and skills; knowledge can be lost if specialists
  die or leave before passing it on. Skill lives in named people,
  not in an abstract town pool. [outstanding/assigned]
- Crime/justice (Joseph: all of the listed system): crime and
  justice as real systems — theft and other offenses driven by
  need, opportunity, and character; guards/watch, investigation,
  accusation and evidence, courts/hearings, restitution, fines,
  imprisonment, exile, and harsher period punishment where the
  player allows it; corruption and false accusation possible;
  safety and justice (or their absence) feed morale, migration,
  trade, and reputation. Forgiving early, scaling with town size
  and density per the 1300-realism rule. Exact offenses,
  penalties, and numbers not approved. [outstanding/assigned]
- Religion/belief (Joseph yes, listed system): faith as a real
  system — chapel/church and clergy as real people, worship,
  holy days and festivals, marriages/funerals/burial rites,
  charity and poor relief, pilgrims and pilgrimages, moral
  authority and its friction with town rule, differing beliefs
  among mixed peoples, tolerance vs persecution as a player
  choice with consequences, and faith feeding morale, cohesion,
  influence, and king attention. Exact doctrines, denominations,
  and numbers not approved; satire/oppressor guardrails already
  recorded still bind. [outstanding/assigned]
- Families/households (Joseph yes, listed system): households as
  real units — courtship and marriage, children and child-rearing,
  extended family and kin networks, household money/food/stores,
  inheritance, widowhood and orphans, adoption/fostering, family
  reputation and feuds, households splitting/merging/migrating as
  units. People belong to families first, jobs second.
  [outstanding/assigned]
- Trade/guilds (Joseph yes, listed system): markets and merchants
  as real people with stock, prices moving with supply/demand/
  season/news, caravans and trade routes to other lands, guilds
  for crafts with masters/apprentices, quality standards,
  monopolies and guild politics, tolls/tariffs, credit and debt,
  smuggling where bans/taxes invite it. Trade is physical goods
  moving, never an income dial. [outstanding/assigned]
- Military (Joseph yes, listed system): soldiers as real people
  drawn from the population — recruitment, training, equipment
  from the armory, pay and upkeep, morale and experience,
  veterans and wounds, garrison/patrol/escort duties, militia vs
  standing force, officers and command, desertion when unpaid or
  hopeless; taking farmers/craftsmen into the army costs the town
  their labor. Builds on defense-rating/raid/garrison direction
  already recorded. [outstanding/assigned]
- Magic scope clarified (Joseph, exact): "No reactions needed"
  [recorded as spoken; in context likely "reagents"]. "It's just
  a magic person who can cast spells or magic tower that can cast
  spells." No deep magic rules/costs system: casting needs no
  reagents and no spell-cost economy.
- Magic refined (Joseph): no casting costs; school of magic to
  train mages yes; magic research yes; magical accidents yes;
  public fear/wonder sure; enchanted equipment rarely; magical
  infrastructure yes. Casters are a magic person or a magic
  tower; no reagents. This bounds the magic system: spectacle
  and consequence around casters, not a resource-rules subsystem.
  [outstanding/assigned]
- Magic rarity (Joseph): gifted people are rare. Main thing,
  restated: magic costs nothing. Enemy casters yes, in sequence
  (enemy spellcasters appear in the progression sequence, matching
  the earlier direction that enemies cast back once the player's
  mage tower/spells exist). [outstanding/assigned]
- Contradiction flagged by Joseph, resolution PENDING: tension
  between the town being able to fall and citizens garrisoning in
  the most appropriate location during raids. Joseph noted the
  contradiction himself; how both hold (what "fall" means if
  citizens are safely garrisoned, what happens to garrisoned
  buildings/people when a town falls) is not yet decided. Do not
  resolve this silently in implementation; surface options to
  Joseph. [pending Joseph decision]
- Citizens protected (Joseph): citizens don't die — consistent
  with the earlier correction that villagers cannot be killed
  unless they are army people, garrisoning during raids.
- Army work-life balance concern (Joseph): soldiers have lives
  off duty (rest, leisure, family), which means off-duty soldiers
  are technically not at war / not on duty when a raid lands.
  How readiness, recall/mustering time, and off-duty vulnerability
  work is unresolved. [resolution pending — do not silently
  decide; surface options to Joseph]
- Town-fall / garrison / off-duty resolution (Joseph-approved;
  supersedes the two pending entries above): the town, buildings,
  resources, and army CAN fall — but citizens are never killed as
  villagers. During a fall/raid citizens garrison, flee, are
  captured, or scatter and return afterward. An off-duty soldier
  is still army: on alarm he leaves his off-duty life, runs to
  the armory/post, arms himself, and only then can he die in
  combat; before he is armed he is not killed as a civilian.
  Readiness, distance to armory/post, and armory placement
  therefore matter mechanically. [outstanding/assigned]
- Difficulty/control (Joseph delegated the pick; Sebastian
  recommendation): pause / slow / normal / fast time control;
  Story / Standard / Harsh difficulty presets with Standard the
  default and forgiving early; custom toggles for raids, disease,
  famine, crime, magic, and king attention so Joseph can shape
  the simulation per town. Sandbox remains separate.
- Accessibility (Sebastian recommendation under same delegation):
  text scaling, icon+color (never color alone), reduced flashing,
  large tap targets and one-handed phone play, subtitles and
  visual sound cues. [outstanding/assigned]
- Process (Joseph, explicit, end of voice harvest): send all PRs;
  when everything is caught up, then deliver the Neon prompt. Do
  not report the prompt ready until all batches are merged and
  verified on main. Joseph is done with questions and hanging up.

### 2026-12-30 late · Joseph phone screenshots (direct)

- Joseph exact: "6 pop overlap ui" (2026-12-30 23:16 PT,
  screenshot `workspace/user/files/1798701407862_9_0e14.jpeg`).
  Top resource pill (650 wood, 762 stone, 236 food, 120 iron,
  160 gold) extends under the circular Map; the "6 pop" pill is
  partially obscured/overlapped by Map and the resource bar at
  phone width. Fix must prevent overlap at ~390px and Joseph's
  Galaxy width while preserving readability, tap targets,
  resource values/labels, pop, and Map. [outstanding/assigned]
- Joseph exact: "Washed out supplies and buildings in rain and
  fog" (screenshot
  `workspace/user/files/1000038462_10_1nz4.jpg`). Camp supplies
  and buildings render pale beige/gray with low material
  contrast/saturation and are hard to distinguish in storm/fog;
  the 6-pop overlap repeats. Atmosphere must not erase building/
  supply colour, value separation, silhouettes, or readability.
  [outstanding/assigned]

## Sebastian — Independent playtest findings · 8-hour fort180 playtest (2026-12-30 16:12 – 2026-12-31 00:20 PST)

Independent Sebastian findings from an isolated fresh town
(`fort180-playtest`); Joseph's save untouched. This section is
separate from Joseph direct feedback above. Final state: pop
34/34 beds, wood 10,733/7,200, stone 10,736/7,200, food
1,037/1,600, iron 330, gold 3,300/3,300; 110+ wall tiles built;
objective chain advanced to "Give the enclosing wall a working
gate," which remained BLOCKED at session end. Every item below
is outstanding/assigned; implementation alone is not owner
acceptance, and none of these is owner-accepted.

### Severe / objective-blocking

- Fresh start renders white, then a black void for ~4 minutes
  with floating people/wagons and no loading state after the HUD
  appears. First impression of a new town is a broken void.
  [outstanding/assigned — Neon boot/loading, Claude visual]
- Enclosure objective is opaque and was stuck at 29/30 for
  hours: 61–64 wall tiles existed while only 29 counted as
  "enclosing"; closing visible gaps did not increment the count;
  marked tiles stalled 5+ minutes with no builder status; the
  objective never highlights the missing length or defines
  "enclosing" vs total wall. A 46-tile ring around the core
  finally completed it, proving the count is ring-perimeter
  based. Required: highlight the missing enclosure segment,
  explain enclosing vs total, show builder queue/hauling reason
  for stalled tiles. [outstanding/assigned — Neon objective
  legibility]
- Gate objective blocked at session end: a gate placed east
  built as a tower inside the ring and did not count; a gate on
  the wall was red/invalid ("a wall already stands there");
  removing one tile still left double-thick wall overlap; no
  road-through-gate guidance or highlight. Required: gate must
  be able to replace a wall tile, validate road-through-gate
  before placement, and say plainly why a placement does not
  count. [outstanding/assigned — Neon placement/objectives]
- Wall square tool produced an offset/double enclosure and huge
  house-sized corner platforms; double-thick overlap then
  poisons gate placement and stairs. [outstanding/assigned —
  Neon wall tool, Astra wall geometry]
- Raiders repeatedly announced "minutes off," then moved away
  with no raid outcome, report, or resolution the player can
  read. Threat signalling without consequence reads as broken.
  [outstanding/assigned — Neon raid legibility]
- Spearmen scatter outside the wall, stand on townhouse/inn
  roofs and chimneys for long periods, and their patrol line
  crosses walls and roofs. "No way to get there — wall needs
  stairs" persisted despite stairs built in the inner trench.
  Army pathing/stairs failure is systemic, not cosmetic.
  [outstanding/assigned — Neon army pathing, Claude polish]
- Invisible toast overlays block Dismiss and other controls
  ("covered") — UI that cannot be seen intercepts taps.
  [outstanding/assigned — Neon UI]
- Walk-as-Lord mode hung page reads/screenshots for minutes;
  viewport collapsed to portrait, then recovered. First-person
  entry must not freeze the session. [outstanding/assigned —
  Duet interiors/controls, Neon performance]
- After reload, terrain/buildings were a black void at 1–5pm
  summer with floating NPCs, wagons, smoke, and torches;
  picture quality had auto-dropped to 1/7. Setting Middle/Day
  restored terrain. Reload must restore the world, not a void,
  and quality auto-drop must not silently gut the scene.
  [outstanding/assigned — Neon render/boot]
- Save panel warned "No verified backup map (Connection is
  closing because of: The database was closed to copy its
  storage.)"; shared world showed 145 unsent pieces. Backup and
  shared-world sync state must be trustworthy and legible.
  [outstanding/assigned — Neon save/sync]

### Economy / simulation legibility

- Tribute caravans and shared-world stores inflated a supposedly
  fresh economy; a new town must start from its own physical
  arrival, not inherited/shared stock. [outstanding/assigned —
  Neon opening/Core Law]
- "Waits for stone/timber" displayed despite thousands in store;
  hauling/queue opacity hides why construction stalls.
  [outstanding/assigned — Neon hauling legibility]
- Storage caps repeatedly halted/lost production: wood/stone
  over 10k against 7,200 caps, ~15 gold/min lost at the treasury
  cap. Cap waste must surface before it silently eats output
  (see Joseph capacity-halt direction above).
  [outstanding/assigned — Neon legibility, Astra storage]
- Food rate display disagreed with observed drops; displayed
  rates must match simulation truth. [outstanding/assigned —
  Neon]
- Default building placement put warehouse/bank outside the
  wall with doors facing away from the market; nearly every
  building defaults to the same NW–SE axis, doors SW, regardless
  of market/street/wall. Placement defaults must respect the
  town the player built. [outstanding/assigned — Neon
  placement, Astra orientation/scale]
- Minimap is grey/blank with diamond icons and no terrain; it
  does not function as a map. [outstanding/assigned — Neon UI,
  Claude visual]
- Dawn 6–7am was near-black and unreadable; day/night grading
  must keep the town legible at dawn. [outstanding/assigned —
  Claude visual]
- House fire flame sprite covered the whole house; bucket line
  barely visible. Fire response must read at town scale.
  [outstanding/assigned — Claude visual]

### Extra-critical visual / scale audit (redo priority order)

Judge against what the game could be; optimization is budget
for improvement, not a reason to stop. Placeholder-grade work
gets redone, not defended.

1. Wall system — worst offender: walkway width equals a
   townhouse footprint (~2 tiles, ~3–4 NPC heights wide),
   corner platforms are house-sized slabs, parapet is an ankle
   lip, arrow slits are tiny marks near the base, flagstones
   are NPC-torso scale, gate tower ~10 NPC heights with huge
   crenellations. Thickness, platforms, parapet, gate
   replacement, and stairs all need the redo.
   [outstanding/assigned — Astra geometry, Neon systems]
2. Inn vs WoW-inn standard — only ~1.3× house height and ~2×
   footprint, door faces SW away from market, no readable
   sign/porch/stable, windows tiny, plot a large empty dirt
   rectangle; townhouse ≈ inn height undermines hierarchy.
   Needs 3–4× cottage footprint, clear 2–3 storey massing,
   door/sign/porch facing street/market, NPC door clearance,
   silhouette distinct from townhouse/warehouse.
   [outstanding/assigned — Astra scale/exemplar]
3. Quarry — renders as a low perimeter wall enclosing empty
   dirt; reads as a fort foundation, not a quarry.
   [outstanding/assigned — Astra]
4. Market — oversized empty dirt plot, 3 tiny stalls at random
   orientation. [outstanding/assigned — Astra/Claude]
5. Lumber camp — benches/frames oversized, roof a huge thatch
   slab on poles. [outstanding/assigned — Astra/Claude]
6. Warehouse — ghost/model roof is a huge triangular fin;
   footprint preview larger than the stated 3×2.
   [outstanding/assigned — Astra/Neon ghost accuracy]
7. Houses/townhouse hierarchy — roof-dominated cottages (roof
   ~60% of height, door slit ~1 NPC); hierarchy between house,
   townhouse, and inn does not read. [outstanding/assigned —
   Astra scale]
8. NPC animation/pathing/markers — NPCs slide/teleport between
   views, face camera regardless of travel, spearmen markers
   larger than bodies, smoke puffs pop, wagons slide, patrol
   dotted line cuts through roofs/walls, soldiers stand on
   roofs/chimneys/platforms. [outstanding/assigned — Neon
   pathing, Claude animation]
9. Terrain/grass/dirt/fog/minimap — grass is repeating
   scribble/noise, dirt flat grey-brown with hard rectangular
   plot edges, roads are wall-width flat ribbons, wall
   flagstone texture repeats at wrong scale, thatch texture
   reused across house/inn/lumber/warehouse, fog is a flat
   translucent overlay that kills depth, shadows are long black
   slabs, buildings sit on plinths like stickers, granary on
   stilts with stairs to an elevated door, well roof/bucket
   oversized vs NPC, field rows are dense striped texture with
   oversized crop blades, barracks courtyard NPCs look like
   mannequins under a thatch slab that dwarfs the walls.
   [outstanding/assigned — Claude visual, Astra geometry]
10. Gate/stairs models and placement ghosts — red/blue/green
    translucent blocks clash and misrepresent footprint.
    [outstanding/assigned — Neon ghosts, Claude visual]

Status for this whole section: outstanding/assigned as marked.
Implementation is not verification, and verification is not
owner acceptance; Joseph device/play acceptance is still owed
for every item.

### Joseph direct approval · NPC Batch 001 style proof (2026-12-31)
- Joseph approved the Alden style proof image (`workspace/user/files/1000038477_11_7vq1.jpg`) and directed Batch 001 to start (40 identities x 5 ages = 200 portraits).
- Style cautions recorded: clothing/background variety across identities; species proportions/silhouettes must differ structurally, not ears/beards only.
- Status: owner-approved style direction; Batch 001 portraits themselves remain outstanding until delivered and QA'd.

### Joseph direct ruling · Locked buildings placeholder (2026-12-31)
- Joseph, 2026-12-31 10:20 PST, exact words: "The locked buildings should
  have a good way of showing it as a placeholder without revealing too much"
- Ruling: locked buildings are represented by a placeholder; the placeholder
  must not reveal too much about what is locked. This refines the progression
  direction that normal play must not show the whole catalog from the start.
- Status: outstanding/assigned — Neon progression/UI, Astra/Claude visual
  treatment. Implementation is not verification, and verification is not
  owner acceptance; Joseph device/play acceptance is owed.

#### Sebastian design elaboration (not Joseph's words)
- Show only the next horizon: the next locked step is represented by a
  placeholder, while the rest of the locked catalog stays hidden. Do not
  render a full locked-building grid, list, search result, tooltip, or
  normal-mode developer view that leaks future content.
- Placeholder form: a fogged/veiled silhouette or a sealed charter, in the
  game's period visual language. It should read as an intentional mystery
  and a goal, not as a broken, greyed-out, or placeholder-grade asset.
- Reveal limits: no building name, cost, stats, footprint, output, upgrade
  chain, or exact future catalog position. A vague category is allowed
  (for example, a place of learning, worship, trade, or defence) without
  identifying the building itself.
- Prerequisite hint: tapping the placeholder gives a plain-words hint about
  the broad condition that opens the next horizon — town size, a prerequisite
  building, or a building/Town Hall level — without naming the locked
  building or exposing the full prerequisite chain beyond that next step.
- Reveal moment: when the prerequisite is met, the first-unlock splash is
  the reveal — name, generated image, details, and next upgrade information
  appear there, non-pausing, consistent with the earlier unlock-splash
  ruling. Before that moment, the placeholder stays sealed.
- Sandbox exception: the separate developer sandbox may show everything;
  normal progression may not borrow that visibility.
- Accessibility: the placeholder and its hint must not rely on colour alone;
  use icon/form plus text, large tap targets, and reduced-flashing-safe
  treatment.
- Acceptance evidence owed: phone screenshots of the locked placeholder,
  its tapped hint, and the unlock reveal; a check that name/cost/stats do
  not leak through tooltips, search, or the normal-mode DOM; Joseph
  device/play acceptance.

### Astra map-redesign addendum · 2026-12-31

- Filed as `docs/agents/handoffs/astra-map-redesign-addendum-20261231.md`.
- Joseph direct feedback carried forward without weakening it: "The map
  itself is bad"; trees are lazily placed with no visible species variety;
  forest must not remain static in one/five blobs; unharvested forest keeps
  expanding; building over a tree requires cutting, harvesting, stump
  removal, resource gain/movement, then construction; the whole map needs a
  redo with varied ground instead of a repeating pattern and a one-time
  procedural/authored treatment rather than regeneration every load, well
  optimized. [outstanding/assigned — Astra map/terrain]
- Joseph opening/map architecture also carried forward: hybrid founding in
  validated clearings with footprint/staging/wagon-parking preview and
  suggested default, wagons pathing to the chosen site; tentative one-player
  map with other lands on separate maps/same engine, AI/other-lands code kept
  for the pivot, edge arrivals by harbor/mountains/forest, possibly a little
  larger play space, and optimization from not spawning every AI base at
  once. Preserve Joseph's tentative qualifiers on the other-lands model.
  [outstanding/assigned]
- Astra proposal, not Joseph approval of every detail: map redesign is a
  foundational omission, ahead of the exemplar inn. Revised order is P0
  startup/integration repairs; P1 map/terrain redesign, unified world scale,
  Lord Joseph model, exemplar inn/architectural standards; P2 building
  families, physical economy/transportation, Neon system integration; P3
  environmental polish. Astra scope to reconcile: world scale, geography
  (mountains/valleys/forests/rivers/elevation), organic terrain generation,
  geography-driven settlement, natural resources tied to physical transport,
  overhead plus first-person exploration, S24 Ultra rendering budgets, and
  legacy-save archive/migrate/fresh-start decision. Astra explicitly had not
  recovered Joseph's complete map feedback yet and must reconcile it before
  implementing; current map architecture is not preserved merely from sunk
  cost. [assigned — Astra; implementation/verification/owner acceptance all
  outstanding]

### Astra southern coastline & harbor addendum · 2026-12-31

- Filed as
  `docs/agents/handoffs/astra-southern-coastline-harbor-addendum-20261231.md`.
- Joseph prior direction carried forward without strengthening it: the map
  leaning single-player (tentative qualifier preserved) allows animations
  trailing off the side of the map — "A boat, you know, harbor. Something's
  coming from the mountains, coming from the forest" — with edge arrivals
  by boat/harbor, mountains, and forest, a theatrical refugee intro, and
  optimization from not spawning every AI base at once. The no-pop-in core
  law binds all shipping: cargo is loaded, carried, unloaded, and stored
  physically, and travel takes meaningful time. Inter-map trade/tribute/
  diplomacy/raids remain tentative ("could be implemented and maybe even
  more"). [outstanding/assigned]
- Astra proposal, not Joseph approval of every detail: the southern edge
  of the playable map is a navigable coastline opening into a larger sea,
  required from the beginning of the map redesign, exact terrain/harbor
  placement/coastline shape still creative decisions. The harbor is a
  functional economic district: fishing docks (vessels depart, catch,
  return), trading harbor (foreign merchant ships, physical cargo),
  shipyard (timber-by-timber construction from local materials), dockside
  warehouses (barrels/crates/sacks unloaded into storage), naval defenses
  (coastal towers, patrol vessels, fortifications), maritime expeditions
  (trade, exploration, military), and piracy/coastal raids. Ships sail in
  from beyond the map, berth, dock, unload, reload, and depart, with
  journeys continuing in the strategic simulation. Presentation: tides,
  waves, wakes, animated sails, harbor lanterns, weather-dependent sea
  conditions, convincing overhead and first-person at unified scale.
  [assigned — Astra map/terrain with Neon systemic contracts; southern
  placement, harbor prominence, piracy gating, and expedition scope are
  open Joseph calls; implementation/verification/owner acceptance all
  outstanding]

### Astra proposal · World architecture (2026-12-31; not a Joseph ruling)
- Full addendum:
  `docs/agents/handoffs/astra-world-architecture-addendum-20261231.md`.
- Astra proposes moving Fort from the original multi-AI experiment toward a
  proper single-player medieval fantasy strategy game: the playable 3D map is
  dedicated to Joseph's territory; other kingdoms do not occupy sections of
  the local map.
- Astra proposes independent computer-controlled kingdoms governed by local
  game logic, not external AI models/APIs: each with treasury, resources,
  military strength, population, political personality, diplomatic
  relationships, and strategic ambitions; developing independently and
  reacting to economic conditions, relationships, military opportunities, and
  historical events. No API costs, internet dependency, or external AI
  requirements.
- Astra proposes two interconnected layers: a fully rendered local 3D map
  (terrain, buildings/citizens, construction/production, walking/exploration,
  physical battles, detailed resources) and an illustrated strategic world
  map (independent kingdoms, diplomacy/politics, trade routes/travel,
  military campaigns, international economy). Foreign kingdoms need not all
  be rendered in 3D.
- Astra proposes animated off-map connections with meaningful travel time:
  exports loaded onto wagons that travel off-map; imports by caravans that
  unload at warehouses; mounted envoys to the town hall; refugee families
  walking in; raid scouts/infantry/cavalry emerging from distant roads;
  expeditions marching out and returning with supplies/prisoners/spoils;
  pilgrims arriving at religious buildings. Goods do not teleport; armies do
  not vanish from simulation when they leave.
- Astra development direction: substantial local-terrain redesign; replace
  external AI/API faction architecture; develop computer kingdoms, strategic
  map, and shared off-map transportation engine; connect trade/diplomacy to
  computer factions; adapt raids/warfare to geopolitical simulation; retain
  and integrate Neon NPC/civic systems; retain and improve physical
  inventory/construction and Duet walking/interiors. Creative reference:
  Manor Lords + Stronghold + Anno + Crusader Kings, plus physically inhabiting
  the settlement. References are feel/systems only, not copied assets/mechanics.
- Attribution boundary: this is Astra's Dec 31 proposal. Joseph's Dec 30
  direction remains separate and partly tentative: one player map could work;
  other lands could have separate maps on one engine with a visit transition;
  keep/pivot the AI/other-lands code rather than discarding it; edge arrivals
  by boat/harbor/mountains/forest; inter-map mechanics could be implemented
  and maybe more; influence is probably a combination; neighboring rulers
  should be generic built-in computer AI, with fleet names allowed temporarily
  as Easter-egg alter egos and personalities deferred.
- Open Joseph rulings: separate foreign 3D map visits vs strategic-layer-only;
  how much existing AI-layer code is reused vs replaced; fleet alter-ego
  treatment; kingdom count; world size; geography; campaign mechanics;
  influence formulas/thresholds; travel-time constants; save
  archive/migrate/fresh-start treatment. None are approved by this filing.
- Status: outstanding/assigned — Astra architecture/map, Neon systems
  integration, Duet walking/interiors retention, Sebastian integration and
  acceptance evidence. Implementation is not verification, and verification
  is not owner acceptance; Joseph device/play acceptance is owed.

### Correction · Southern coastline is Joseph's requirement; ChatGPT four layers (2026-12-31)
- Full addendum:
  `docs/agents/handoffs/chatgpt-correction-four-layers-20261231.md`.
- **Joseph (explicit requirement, correcting PR #383/#384):** water at
  the bottom/southern edge of the playable map for harbors and traders.
  Southern coastline placement is not an open decision and not merely an
  Astra proposal; the "southern placement … open Joseph call" language
  in PR #383/#384 is superseded for placement only. Exact terrain,
  coastline shape, harbor placement/prominence, piracy gating, and
  expedition scope remain creative/implementation decisions.
- **ChatGPT advisory stance:** Sebastian's interpretation is advisory,
  not Joseph's authoritative specification; Joseph's direct instructions
  supersede Sebastian's recommendations, including proposals Sebastian
  attributes to ChatGPT. ChatGPT chooses its own work. It will not
  assume merged = finished, tests passing = visually acceptable,
  Sebastian's preferences = Joseph's decisions, previous development must
  be preserved, every proposed mechanic deserves implementation, or
  existing terrain/buildings/rendering are worth retaining. It had not
  independently verified Sebastian's merge state or implemented changes
  in that turn. Central objective: an exceptional game, not a
  demonstration of agent/feature/system count.
- **ChatGPT four layers, one game:** Settlement (physical construction,
  labor, production, storage, citizens); Personal (inhabit as Lord
  Joseph, explore buildings, interact with people); Kingdom
  (governance, progression, military, research, social development);
  International (independent computer-controlled kingdoms, diplomacy,
  trade, warfare). Not four loosely connected applications.
- **ChatGPT challenges:** three merged map PRs are documentation, not
  implemented playable terrain; hundreds of passing tests do not mean
  enjoyable — Neon contracts must become observable gameplay, not more
  panels; convincing NPC models/movement/occupations/behavior before
  mass-producing 2,500 portraits; physical resource movement without
  excessive micromanagement — citizens intelligently handle routine
  tasks; refugee opening must create emotional investment, kingdom must
  feel earned.
- **ChatGPT chosen priorities (not rigid sequence; parallel where no
  collision):** 1 terrain/map redevelopment; 2 navigable southern sea +
  functional harbor; 3 off-map land/maritime transportation;
  4 independent computer kingdoms; 5 unified architectural/character
  scale; 6 Lord Joseph model/visual quality; 7 exemplar inn/reusable
  building architecture; 8 refugee arrival/early-game experience;
  9 physical integration of Neon simulation systems; 10 environmental
  detail/atmosphere.
- **ChatGPT proposal:** one shared journey system — caravans, merchant
  ships, refugees, diplomats, raiders, and military expeditions on the
  same departure/travel/arrival/cargo mechanics.
- Status: outstanding/assigned — ChatGPT self-directed, Astra map/scale,
  Neon observable-gameplay integration, Duet walkability, Sebastian
  integration/evidence. Implementation is not verification, and
  verification is not owner acceptance; Joseph device/play acceptance is
  owed.

## Diagonal coastline geography · 2026-12-31 (proposal; Joseph southern-water correction)

Full addendum: `docs/agents/handoffs/diagonal-coastline-geography-addendum-20261231.md`.
Design filing only — not an implemented map change, not live verification,
not owner acceptance.

- Correction to PR #383 attribution: southern water is not an open
  decision. Joseph explicitly requested water at the bottom of the map
  for harbors and traders (ChatGPT correction relayed 2026-12-31). The
  harbor-systems content in PR #383 remains proposal content.
- Proposal relayed 2026-12-31, not a Joseph ruling on the diagonal: the
  coastline runs diagonally from the western edge toward the southeastern
  edge, open water occupying the southwest, for unobstructed sunset views
  across the sea. The proposer treats the southwestern coastal
  orientation as a firm design requirement; exact coastline shape and
  terrain layout remain creative decisions.
- Proposed geography: southwest open ocean, natural bays, harbor,
  beaches, coastal cliffs; northeast mountains, elevated terrain,
  mineral deposits; interior fertile valleys, rivers, forests,
  expandable settlement land; north and east overland connections to
  foreign kingdoms; western horizon sunsets, golden-hour lighting,
  reflections on animated water.
- Coastline organic, not a perfectly straight diagonal. Ships approach
  from beyond the visible horizon. Harbor spectacular at sunset:
  illuminated buildings, moving sails, water reflections.
- Open: Joseph ruling on the diagonal orientation; exact coastline
  shape, harbor placement, terrain layout; harbor prominence, piracy
  gating, expedition scope; legacy-save treatment shared with the map
  redesign.
- Status: outstanding/assigned — map/terrain lane, Sebastian integration
  and acceptance evidence. Implementation is not verification, and
  verification is not owner acceptance; Joseph device/play acceptance is
  owed.

### Day/night toggle — reel inspiration (2026-12-31)

- **J-DIRECT (Joseph, typed):** "Tell me more about this:
  https://www.facebook.com/reel/1039483858623909/ — Day night toggle for my
  game." Joseph explicitly wants a day/night toggle for Fort and supplied
  this reel as the reference.
- **J-DIRECT (Joseph, typed, same day):** "Its not a joke to me lol I like
  it." The reel's creator framed the toggle as a joke ("peak web design");
  Joseph does not. Record and implement it seriously as a real piece of
  Fort UI — do not dismiss, tone down, or treat it as a gag feature.
- **Reel visual (Sebastian observation of the supplied reel):** a
  photorealistic cratered Moon disc is the toggle thumb on a pale pill
  track, a glowing Sun fixed at the right end, no labels. Clicking slides
  the Moon right to cover the Sun; on contact the Moon darkens to a black
  silhouette with only a crescent/corona sliver of Sun remaining, the
  background flips cream → black starfield, and the view zooms through a
  full-frame star-streak vortex before settling on a dark starfield pill
  with the eclipse parked at the right end (night). Clicking again reverses
  it: Moon retreats left, Sun uncovered, grey cratered Moon and pale track
  restored (day).
- **SEB application (Sebastian proposal, not a Joseph specification):**
  implement Fort's day/night control as an eclipse-style toggle — Moon disc
  slides over the Sun, starfield/vortex transition into night (lanterns,
  harbor lights, night guards per existing day/night direction), reverse
  motion restores day. Exact placement (HUD vs. menu/sandbox), whether it
  overrides the simulation clock or only the visual time-of-day, transition
  duration, and interaction with pause/speed controls and the real
  day/night cycle (sleep, meals, shifts, lanterns, night guards, tavern
  hours, children home, torchlight work) remain open implementation/Joseph
  calls. Inspiration only — do not copy the reel's assets.
- **Status:** outstanding/assigned to the UI/visual lane; implementation,
  phone screenshots, and Joseph acceptance owed. Filing is not
  implementation, and implementation is not owner acceptance.

### Houses with any mix of storeys · 2026-12-31, 11:47 PST (Joseph, direct, to Claude)

- **J-DIRECT:** "I want to be able to make second and third stories in any orientation. Imagine a 4x4 or an L-shaped house: one tile could have 3 stories, one could have 2, one could have 1, and then any combination of that in any order." "Inside, it should not be one big open room with tall grand ceilings. It should be a second floor with bedrooms or something like that." "So every floor needs its own outline in the plan, with its own rooms, doors and stairs. The walls, the roof and the inside should all follow it."
- **J-APPROVED (11:59, to Claude):** Claude builds the houses (floor plan, walls, stairs, roof, rooms), cottage first. Astra does the map, the scale and the inn. Duet's furniture uses Claude's floor plan. The fleet brief of 12:00 still lists Claude as polisher only.
- Status: implemented in Claude's pull request for the outside and the view from above, before and after pictures attached. The walk inside is outstanding, assigned to Duet. Not verified on his phone, not owner-accepted.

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
- Status: outstanding/assigned — Claude cottage floor plan first; Astra
  map/scale/inn; Duet furniture against Claude's plan. Filing is not
  implementation; Joseph acceptance owed.

## Joseph direct feedback — Fort intro is dog shit, start over (2026-12-31 16:18–16:30 PST)

Status: **outstanding / assigned Sebastian + Neon/ChatGPT (opening) — implementation is not owner acceptance.**
Attribution: **J-DIRECT** (Joseph voice, transcribed; transcription artifacts preserved, unsanitized).

> Jesus Christ he grew up with play test and fix his game I can't it's unplayable. And for the record when I said it needs to start out as it should start out like a like a cinematic like a cut scene and then of them like coming out of a clearing or something. out of the woods or out of the out of a path and then it just shows them travel with all their supplies so there shouldn't be anything sitting on the map. When I get there and then they travel they unload everything and then they set up their camp so they set up like a little stockpile area temporary one. I open it up first of all the UI is going crazy it's fucking crazy. Unplayable. And there's just a bunch of shit sitting in the map. And half assed I half assed extremely half assed version of what I asked for.

> Okay boot up a play test now in the browser. Start. Getting feedback ASAP. Boot violet instantly don't wait for an hour because I'm going to start ChatGPT up in like 40 minutes.

> You should be starting over so you can criticize the intro we can optimize the late game later on. The intro is dog shit.

> Keep playing and eyes for prompt later Actually just keep updating the feedback document. Don't rely on a prompt update it as you find a negative finding or a positive finding just continuously update it.

### Joseph specification restated (substance unchanged)

1. Start over for the intro; criticize/fix the intro first, optimize late game later.
2. Opening must be a cinematic/cut scene: settlers emerge from the woods/path into a clearing.
3. Show them travel with all their supplies; nothing already sitting on the map.
4. On arrival they unload everything into a little temporary stockpile area, then set up camp.
5. Current state: UI going crazy, unplayable, bunch of stuff sitting in the map, extremely half-assed version of what he asked for.
6. Process: keep playing and continuously update this feedback document as negative or positive findings arrive; do not rely on a prompt relay.

<!-- Sebastian findings section: separate from Joseph direct feedback above. -->

## Sebastian intro playtest findings — fresh town, live build (2026-12-31 16:19–16:27 PST)

Attribution: **SEB** (browser playtest, fresh town `intro-playtest-dec31`; prior save backed up first, none deleted; `?kingdoms=1` not checked — intro priority).
Status: **outstanding / assigned opening fix — implementation is not owner acceptance.**

### Severe (negative)

1. **No cinematic at all; intro is a dashboard, not an arrival.** Fresh town → loading art → hard cut into full game UI on a clearing. No empty-map establishing shot, no refugees emerging from woods, no traveling down a path with supplies, no arrival moment. First playable frame already has town name + 6-resource HUD (1,680 wood / 1,040 stone / 240 food / 120 iron / 160 gold / 0 pop), "Next: Build a lumber camp", minimap + Summer/5pm, 11 unlabeled icon buttons, bottom Look/Build/Remove/Army/Undo/Towns bar, and a large "The Fort Opening · Arrival" panel. Army/Remove/Towns/Realm Panels are irrelevant noise in minute one.
2. **Stuff already sitting on the map before anyone arrives/unloads.** First frame: pre-placed piles in the clearing (picket/fence pieces, crates/barrels, stone pile, logs), two loaded wagons parked far apart, one tiny figure alone. Panel says "Your land is empty" and "Founding Settlers (9)" while HUD says 0 pop and no 9 refugees are visible. Resources already in HUD before unloading; unloading later inflates numbers (wood 1,680→1,749, food 240→360, gold 160→185) with no visible cause.
3. **Contradictory first instructions.** "Next: Build a lumber camp" vs panel "Choose a Validated Clearing" / "Found Camp Here" / "Founding site: awaiting site — 7.1, 7.1" / "Click a clearing on the map". Player told to build, found, and click a clearing at once; "validated clearing" and raw coordinates are dev jargon. "Realm Panels" button overflows/clips the panel edge.
4. **"Found Camp" is a timer, not unload→stockpile→camp.** Click: camera violently jumps far out, status "Unloading the refugee wagons… 0.8s / 55s" with progress bar. Settlers are tiny specks, not carrying supplies; no temporary stockpile visibly grows; panel invents a "Staging pad" matching neither map piles nor HUD. At ~55% wagons "parked empty" but no camp; at 100% camp pops in fully formed (3 tents, campfire, torches, crates, horses, wagons scattered, one stranded). ~55 seconds watching specks + a bar, then pop-in. None of Joseph's five beats staged: empty map → emerge woods/path traveling with supplies → arrive clearing → unload temporary stockpile → build camp.
5. **UI chaos/overlap on load and phone width.** Existing-town first load: map completely white/blank, floating "Lord Joseph" label, blank minimap, full HUD + "Tribute from the Free Folk" popup stack (7 notices); map appeared only after interaction/resize. At ~500px width: save/town panel fills screen, top HUD truncated, bottom bar crowded, minimap blank grey circle. Post-camp panel: 3 "parked empty" wagon cards + 3 identical yellow Build buttons (Lumber/Sawmill/Houses simultaneously) + "Place lumber" + "Realm Panels" — no single guided next step.

### Root causes (code-verified, Sebastian analysis)

- No cinematic in code: wagons spawn already on map, move east, flip to site selection after ~2 seconds; camera parks on Lord Joseph/plot heart, never follows convoy.
- Full static HUD + ~350px opening panel + Next pill + toasts from frame one; on phone most of the screen.
- Legacy START purse renders 1,680/1,040/240/120/160 before founding, double-counting wagon manifests.
- Map pre-dressed: road cross, neighbor towns/shared-world blocks, Lord Joseph pre-placed, minimap markers; default open loads existing save so founding may never appear without New Town.
- Panel-first design: site selection is a form with coordinates/roster/objectives before camp exists.

### Positive findings

- Camp tents/fire look good once popped in — art is not the problem; staging/UI gating is.
- Minimap works in the fresh town (blank only in existing-town load).
- Loading art ("The Fort / Raising the land…") presents well before the hard cut.

### Fix direction / acceptance

Hide all chrome (resources, Army/Remove/Towns/right rail, toasts queued) until camp founded; start on truly empty clearing (no piles/wagons/stores), camera on woods/path, refugees+wagons travel in with supplies, one-tap clearing confirm, unload visibly builds one temporary stockpile, tents/camp raise progressively, stores stay 0 until camp_complete then equal unloaded totals, HUD fades in after with one objective (lumber camp). Established saves unchanged. Acceptance: phone-viewport click-path screenshots/video fresh start → camp founded, then Joseph Galaxy acceptance. Merged/tests do not count.

## Joseph direct feedback — the stairs, and the building site next (2026-12-31 16:08 PST, to Claude)

Attribution: **J-DIRECT** (typed in Claude's chat, with a picture of #396's small house).

> These stairs are not logical

> Do the staging site is ok that seems like a good use of resources next

- **Stairs.** What was wrong: one straight flight, as steep as a ladder (54 degrees), that ended in a corner and rose above the cut walls into the air. Now: up along one wall, a landing in the corner, on along the other, at 39 degrees, in every house, in the view from above and in the walk. Status: **rebuilt, in a pull request (#415). fort196 (#396, #397, #399, #400) went in before it with the straight stairs, so the game has those until #415 is merged. Not accepted by Joseph.**
- **Building site.** His go-ahead for the staging ground and the builders who use it (`claude/fort-builders`). Status: **in a pull request (`claude/fort-staging`, #427, on top of the stairs); not merged, not live, not accepted by Joseph.** It also answers part of "waits invisible" (Batches 2 to 5): when a load is missing, the builders walk to its empty place and wait there.

## Sebastian playtest findings — Batches 2–5, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest after intro batch, per Joseph direction to keep playing and continuously update this document with negative and positive findings).
Status: **outstanding / assigned — implementation is not owner acceptance.** Joseph asked whether this is all logged; as of this append, yes for the items below. Earlier batches/intro findings are in the sections above.

### Negative findings

1. **Ghost on camp** — placement/build ghost renders over/through the camp, obscuring what is actually there.
2. **Objectives lie** — objective text/state does not match the real game state; player is told to do things already done, not yet possible, or not actually required.
3. **Waits invisible** — workers/buildings wait (for materials, hauling, assignment) with no visible reason on the map or panel; stalls read as the game doing nothing.
4. **Night** — night state hurts readability/playability; scene/UI too dark or unclear to keep playing confidently.
5. **Dev jargon** — developer terminology exposed to the player (ids, coordinates, internal state names) instead of plain game language.
6. **Raiders offscreen** — raiders act/threaten from offscreen with no readable approach, warning position, or outcome the player can follow.
7. **Fields no farmers** — fields exist without visible farmers working them; production, if any, is not shown as people doing the task.
8. **Census mismatch** — census/population counts disagree between panels/HUD/visible people; numbers cannot be trusted at a glance.
9. **Granary pacing** — granary unlock/build/use pacing is off relative to food need and objective flow; arrives too late, too early, or without a clear reason to build it when prompted.
10. **Army menu** — army menu is confusing/unusable in play; raising, seeing, and commanding soldiers is not readable from the menu.
11. **Settlers dev catalog** — settlers/people view reads as a developer catalog rather than the town's people; identity/role/state not presented as a player-facing roster.
12. **Walk yurt empty** — walking/looking inside a yurt shows an empty interior; entering a home does not show lived-in space, people, or furniture.
13. **Zoom no people** — at normal zoom levels people are effectively invisible/too small to read; the town does not read as inhabited while playing.
14. **Quarry grass** — quarry area renders with grass/ground treatment that reads wrong for a worked quarry; extraction site does not look worked.

### Positive findings — CORRECTION (2026-12-31)

Correction: an earlier filing of this section wrongly said no positives were recorded in Batches 2–5. Positives **did** exist in every batch report; the error was in filing, not in play. The verified positives are:

**Batch 2 (lumber → sawmill → 3 homes):**
- Build menu itself is clean: categories, icons, cost, 'Next' tag, plain-English description, consistent 'Place it / Build it here' flow.
- Construction staging reads well once started: foundation → posts → scaffold frame → finished thatched house with lit windows and chimney smoke — genuinely charming.
- Building detail panel logistics transparency is excellent depth: delivered/needed, cart capacity, round-trip time, builders, upkeep.
- Resource tooltips break down subtypes (timber/beams/planks) and daily flows.
- Objectives panel + Next banner keep direction when not contradicting themselves; autosave ('Saved on this computer') always visible; minimap, season/clock, census work.

**Batch 3 (3rd house → fields → granary):**
- Guidance chain resumed after houses: Next banner → sow fields → build granary, one clear step at a time; clicking Next jumps straight to the correct build item with ghost ready — best flow so far.
- Field painting (drag tiles + confirm) is intuitive.
- 3rd-house completion reward and 'Houses Built' popup are clear.
- Census panel design is handsome and readable (portraits, roles, morale bars) — data consistency is the defect, not the design.
- Resource tooltip ledgers ('Last 5m…') are genuinely excellent accounting.
- Daylight village (thatched houses, chimney smoke, sawmill, plowed strips) looks like a real settlement forming; autosave persistent.

**Batch 4 (granary, Army, Realm, well, hauling):**
- Hauling/production finally visible in daylight: horse cart parked at the granary site during construction, settlers walking between houses/sawmill/fields, chimney smoke.
- Fields sprouted into lush green crop rows — best visual payoff yet; granary finished as a proper thatched storehouse; well built with little roof.
- Village at 1pm genuinely looks like a settlement: 3 houses, sawmill, lumber shed, granary, well, crop fields.
- Build search ('well water' → Well, Spring, Aqueduct…) is fast and forgiving; Next-banner chain continues reliably (fields → granary → quarry); resource ledgers remain excellent.
- Raid report format (strength, losses, loot, advice) is a good template once combat is visible/controllable.

**Batch 5 (quarry, Town news/trade, zoom, Walk as Joseph):**
- Town news/Chronicle is charming and clear (raid, tribute, traders entries with actions like 'Meet the trading party'); trade UI clean (goods, prices, buy 1/5/20, sell prices, fair-dealing note).
- Quarry painting is the same smooth drag+confirm as fields; objective chain advanced quarry → 'Build a barracks' (defense finally guided).
- Wheat fields turning golden is a lovely payoff.
- Walk-mode Joseph/yurt/camel models and lighting look good (spawn location/context is the defect, not the models).
- Resource ledgers credit sources by name (e.g. 'the quarry +96').

### Continuous-update rule (J-DIRECT, 2026-12-31)

Keep playing and continuously update this feedback document as negative **or positive** findings arrive; do not rely on a prompt relay. Every future batch appends both negatives and positives here (and a summary line in the fleet brief), verified in repo + Drive. Never record 'no positives' unless the batch report itself says none — check the report before filing.

## Sebastian playtest findings — Batch 6, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`).
Status: **outstanding / assigned — implementation is not owner acceptance.**

### Negative findings

1. **Reload white map ~20s, minimap blank** — reloading leaves a white/blank map for about 20 seconds and the minimap stays blank; no readable loading state tying the wait to progress.
2. **Population 9 → 19 with no arrival** — population jumped from 9 to 19 without any visible arrival (no wagon/boat/caravan/migration beat), violating the no-pop-in law: people must physically arrive or be born in households.
3. **No wall/gate guidance** — after barracks, no objective/guidance introduces walls or a gate; defense progression dead-ends without teaching enclosure.
4. **Barracks cost/pacing, soldiers invisible** — barracks cost and build pacing are heavy for this stage, and once trained, soldiers are not visibly present/readable in town.
5. **Market waits for stone with 1,513 in store** — market construction stalls 'waits for stone' despite 1,513 stone in stores; same invisible-logistics pattern as lumber/house/granary.

### Positive findings

- **Fire bucket line is the best moment yet** — villagers forming a bucket line to fight fire is exactly the visible, physical, people-doing-the-task simulation Joseph specified; preserve and build on it.
- **Barracks is handsome** — building reads well and looks good once standing.
- **Save intact** — reload preserved the town/save correctly (white-map wait aside).
- **Life improving** — town life/readability is improving as systems come online; daylight settlement, crops, hauling, and bucket line show the intended direction working when staged visibly.

## Sebastian playtest findings — Batch 7, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; market completion, wall/gate probe, raid with soldiers, population-growth explanation).
Status: **outstanding / assigned — implementation is not owner acceptance.**

### Negative findings

1. **Wall square loop runs through buildings; objective counts lengths, not enclosure** — the guided wall square/loop can be laid through standing buildings, and the objective counts wall lengths placed rather than whether the town is actually enclosed. A player can satisfy the counter without a working enclosure, and is not taught to route the wall around the settlement or check for gaps. Enclosure truth (closed ring, gate replacing a wall tile, road through gate) must be what the objective measures and shows.
2. **Raid combat still invisible; a defender died off-screen** — even with soldiers trained, the raid resolves without visible combat the player can watch or direct, and a defender's death is learned from the report rather than seen. Combat remains a banner/report event, not gameplay; who fought, where, and why someone died is not readable on the map.
3. **Population growth explanation is buried in census; inconsistencies remain** — the 9 → 19 jump (Batch 6) is explained only by digging into the census (families/births), with no arrival/birth beat surfaced in play, and census figures still contain inconsistencies between panels. Growth must be visible as it happens (births in households, arrivals by road/boat/caravan) and census numbers must reconcile everywhere they appear.

### Positive findings

- **Market stalls** — completed market reads as a real market with stalls; trade has a visible home in town.
- **Soldiers visible in daylight** — trained soldiers are now visibly present in town in daylight (contrast Batch 6 invisibility); defense has a readable presence.
- **Raid banner** — raid warning banner itself is clear and timely; the gap is visible combat/resolution, not the warning.
- **Census is rich** — census depth (families, births, roles) is genuinely rich and explains growth when found; the defect is burial/inconsistency, not lack of data.

## Joseph direct: more magical beings in the population (2026-12-31) — J-DIRECT

Joseph, on seeing the Batch 003 NPC portraits (npc_0081–npc_0120):

> "These are fine but I hope there are more of magical beings at some point. Might need to rework the population list. Sylade and Sebastian for example dont have normal color skin. Take inspiration from world of war craft if needed"

Attribution: **J-DIRECT** — Joseph's own words, 2026-12-31. Status: outstanding / assigned (Neon catalog + portraits; Astra/Claude models). Filing is not implementation or owner acceptance.

### What Joseph ruled

- Batch 003 portraits are **fine** — this is not a rejection of the current batches or a stop order on portrait production.
- He hopes there are **more magical beings** in the population **at some point** — the current human/elf/dwarf/halfling mix, all with normal human skin tones, is not magical enough as the final population.
- The **population list itself might need reworking** — i.e. the 500-identity catalog's species composition is open to revision, not just portrait rendering style.
- **Sylade and Sebastian are the reference examples**: beings in this world do not all have normal-color skin. Sebastian is a translucent magical being (teal/luminous, not human skin tone); Sylade likewise is not normal-skin-colored. The population should include beings like them.
- **World of Warcraft may be used as inspiration if needed** — for the breadth of playable peoples, non-human skin tones (blues, greens, purples, greys), silhouettes, and how distinct peoples read at a glance. Inspiration only: **no copying** WoW races, names, designs, or other Blizzard IP — original peoples, original names, original art direction, same no-IP rule already applied to Tolkien material in the catalog remediation.

### Implications (SEB elaboration, not Joseph wording)

- **Species catalog:** the 500-identity list (currently human/elf/dwarf/halfling, regions roughly human 66 / halfling 45 / dwarf 44 / elf 40 in the remediated catalog) likely needs new magical peoples added and proportions revisited before all 2,500 portraits are rendered — reworking the list after rendering everything would waste batches. Exact new peoples, proportions, and whether the total stays 500 are **not yet decided**; Joseph said "might need to rework," not a locked spec.
- **Portraits:** future batches should include non-normal skin tones and clearly magical features (luminosity/translucency cues, unusual pigmentation, crests/horns/markings where they fit the people) while keeping the locked format: borderless square crop, 512×512 WebP, ≤45 KB, five age stages, same-person aging, modest child/teen. Species distinction must read at thumbnail size — the same bar already applied to female dwarfs/halflings.
- **Models:** in-world NPC models must eventually match — distinct heights, proportions, silhouettes, and skin/material treatment per people, not recolored humans. This ties into the existing rule that species need different proportions, not just ears/beards, and into Astra's unified scale work.
- **Mixed peoples stand:** starting refugees remain mixed peoples who banded together escaping the oppressor; magical beings belong in that mix, not segregated by region (the PR19 remediation already removed species region-locking).
- **Sequencing question for Joseph/Neon:** whether to pause and rework the population list now (before Batch 004+) or finish more batches of the current list and add magical peoples in later batches / a catalog v3. Not decided in this message — do not assume either way.

## Sebastian playtest findings — Batch 8, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; wall/gate attempt, soldiers, market income, night).
Status: **outstanding / assigned — implementation is not owner acceptance.**

### Negative findings

1. **Wall objective demands impossible sprawl** — the guided wall objective pushes a ring/sprawl larger than the young town can sensibly enclose or afford at this stage, so following the objective literally produces an oversized, impractical perimeter instead of a tight defensible enclosure around what exists. Objective sizing must scale to the actual settlement footprint and stage, and say what the ring is meant to protect.
2. **Gate placement blocked, no snap** — placing a gate in the wall line is blocked and the ghost does not snap to a wall tile / replace a wall segment, so the one opening the town needs cannot be seated where the wall already stands. Gate must snap to and replace a wall tile, validate the road-through-gate path, and explain any remaining block in plain language at the ghost.
3. **'Send home' label disbands instead** — the control labelled as sending soldiers home disbands the unit rather than returning it to town/garrison, so a routine recall action destroys trained soldiers the player paid to raise. Label and effect must match: recall-to-garrison and disband are different actions and must be separate, clearly named controls (disband, if kept, needs confirmation).
4. **Night unreadable** — at night the town/map is too dark to read buildings, people, wall line, or placement ghosts, so play effectively stalls or proceeds blind until daylight. Night needs readable moonlight/lantern contrast, lit windows/paths, and ghost/objective legibility without flattening the night mood (see positive below).
5. **Market income abstract** — market income arrives as numbers without a visible cause: no stalls selling, customers, coin changing hands, or trader departure carrying goods away that the player can connect to the gold gained. Per the no-pop-in law, income must be traceable to visible trade (customers at stalls, caravan/ship loading and departing, tax/payday circulation), with the ledger summarizing afterward.

### Positive findings

- **Ring preview with cost** — the wall ring preview shows the proposed perimeter and its cost before committing, which is the right placement contract; the defect is objective sizing/gate seating, not the preview itself.
- **Market ledger** — market income/expense accounting in the ledger/tooltip is clear and traceable once found; the gap is visible in-world cause, not the books.
- **Confirmation step** — the confirm-before-commit step on placement/spending works and prevents accidental commitments.
- **Night fort payoff** — once walls/torches/windows are up, the fort at night has a real payoff look: lit settlement against the dark reads as a place worth defending. Preserve that mood while fixing night readability for play.
## Sebastian playtest findings — Batch 9, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; wall completion attempt, night, supplies, minimap).
Status: **outstanding / assigned — implementation is not owner acceptance.**

### Negative findings

1. **Wall stuck at 29/30, south open, gate unresolved** — the wall reached 29/30 with the north arc built and the south still open, and the gate question remained unresolved, so the town was neither enclosed nor given a clear path to finish enclosure. This is the same enclosure-opacity failure seen in earlier playtests (count vs actual ring, missing segment not highlighted, gate seating unclear): the objective must show exactly which segment is missing, whether the ring actually encloses the town, and how the gate seats in the line, instead of leaving the player at 29/30 guessing.
2. **Night too long, speed controls untaught** — night lasts too long relative to what the player can do in it, and the time-speed controls are never taught, so the player sits through a long dark stretch without knowing they can speed it up (compounds Batch 8 night unreadability). Teach pause/speed controls in the opening guidance, label the controls, and tune night length/readability so night is a phase of play, not a waiting room.
3. **Supplies deficits with no guidance** — supply deficits appeared with no guidance on what is short, why, or what to build/assign to fix it. A deficit must name the resource, the cause (consumption vs production vs hauling), and the next actionable step, the way the Next-objective chain guides buildings.
4. **Minimap blank** — the minimap was blank, giving no orientation for town, wall line, or where things are (recurrence of the blank/grey minimap seen on fresh start and reload in earlier batches). Minimap must render terrain/town reliably from first load and after reload, or say plainly why it cannot.

### Positive findings

- **Replacement soldier trained** — after losing a defender, training a replacement worked through the barracks flow; the military pipeline (train → replace losses) functions end to end.
- **North wall looks great** — the completed north wall arc reads as a real fortification and looks great; the wall art/massing payoff is there when the ring actually gets built.
- **Resources compounding** — resource stocks are compounding as production chains come online; the economy's growth curve is starting to reward the buildings placed, even where individual income causes remain abstract (Batch 8).

## Sebastian playtest findings — Batch 10, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; dawn after the long night, wall/gate retry, supply chains).
Status: **outstanding / assigned — implementation is not owner acceptance.**
Note: Batch 9 was already filed (PR #422) before this append; items below are only what Batch 10 adds, cross-referenced where they continue a Batch 8/9 defect rather than duplicating it.

### Negative findings

1. **Camera lost in fog, 'go back' fails** — the camera got lost in fog away from the town and the go-back/home control did not return the view to the settlement, leaving the player stranded looking at fog with no reliable way home (compounds the blank minimap, Batch 9). There must always be a working, labelled return-to-town control, and fog must not be able to swallow the camera with no recovery.
2. **Wall still 29/30 after building south segments** — after adding segments on the open south side (Batch 9: north arc built, south open), the count stayed at 29/30, so building more wall did not move the objective and nothing said which segment the counter actually wants. This proves the count is not simply 'segments built': the objective must highlight the exact missing segment(s), state whether the ring encloses, and explain why added segments did not count.
3. **Speed controls buried in dev cheats** — the time-speed controls exist but are buried in a dev/cheats surface instead of the normal player UI, so a player sitting through the long night (Batch 9) has no discoverable way to speed time. Pause/speed are core player controls: labelled, in the main HUD, taught in opening guidance; dev cheats stay separate in the sandbox.
4. **Clothes/tools supply chains unguided** — continuing Batch 9's unguided supplies deficits: clothes and tools are needed (households/soldiers) but no guidance chain leads to producing them — no Next objective, no 'build X / assign Y' path from deficit to fix. Each supply need must connect to its production chain in guidance the way lumber → sawmill → houses is guided, with the deficit naming the building/worker that resolves it.

### Positive findings

- **Build search** — searching the build menu by name/need finds the right building fast (already noted in Batches 2–5; confirmed again here as the reliable way to locate unguided buildings like the clothes/tools producers above — search works, guidance is the gap).
- **Hour panel** — the hour/time panel is clear and useful once found; the defect is discoverability of speed controls (above), not the time readout itself.
- **Dawn productive** — once dawn arrives the town becomes productive and readable again: work resumes, production chains move, and the settlement reads as alive — the day phase works; night length/readability and speed access are what need fixing, not the cycle's payoff.

## Sebastian playtest findings — Batch 11, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; camera/zoom, construction queue, iron supply, raid, world map, time speed).
Status: **outstanding / assigned — implementation is not owner acceptance.**

### Negative findings

1. **Camera zoom makes the town vanish; Joseph stranded in the woods** — zooming the camera caused the town to vanish from view and left Lord Joseph stranded out in the woods with no clear way back to the settlement. This continues the Batch 10 camera-lost-in-fog failure in a new form: zoom must keep the town anchored/findable (zoom toward the settlement or a labelled return-to-town control that always works), and Joseph's position must never become a stranding the player cannot recover from.
2. **Two builders are the construction bottleneck** — construction throughput is capped by only two builders, so queued building work waits on builder availability rather than on resources or player decisions. If builder count is a real constraint it must be visible (who is building what, what is queued behind them) and growable through a guided path (more builders as population/housing grows), instead of silently serialising every project.
3. **Iron starvation with the mine unguided** — iron ran out/starved production while the mine that resolves it was never guided to: no Next objective or deficit-to-building path led from 'no iron' to 'build/assign a mine'. Same pattern as clothes/tools (Batch 10): every supply deficit must name its producing building and worker and connect to guidance, so a starved chain is a decision, not a dead end.
4. **Raid auto-won unseen; wall still 29/30** — a raid was auto-won without the player seeing the fight (continuing the invisible-combat findings of Batches 3 and 7), and the wall objective remained stuck at 29/30 (Batches 9–10). A raid the player neither sees nor influences, against a wall whose missing segment is still unexplained, gives no defensive gameplay: combat must be visible and controllable, and the enclosure objective must highlight exactly what is missing.

### Positive findings

- **World map wow** — the world map genuinely wowed: the wider world reads as a place worth expanding into, which is the strategic-layer payoff the design promises. Preserve that first-impression impact as kingdoms/trade connect to it.
- **Queue toast remedy** — the construction-queue toast that names the remedy (what is waiting and what unblocks it) works: it turns a stall into an actionable next step. This is the pattern deficits and bottlenecks above should follow.
- **Costs transparent** — building/action costs are transparent before committing; the player can plan around real numbers instead of discovering them after placement.
- **3x speed playable** — at 3x the game remains playable and readable, so faster time is a viable way through slow phases once the speed controls are discoverable in the main HUD (Batch 10: currently buried in dev cheats).
- **Economy compounding** — the economy continues to compound as production chains come online (continuing Batch 9); growth rewards the buildings placed even where individual income causes remain abstract.

## Sebastian playtest findings — Batch 12, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; resource balance, construction queue, town hall guidance, mine chain, food subtypes).
Status: **outstanding / assigned — implementation is not owner acceptance.**
Note: Batch 11 is filed in the section above; items below are only what Batch 12 adds, cross-referenced where they continue an earlier defect rather than duplicating it.

### Negative findings

1. **Wood collapse while stone-rich** — wood stock collapsed even as stone stayed plentiful, so the town was simultaneously rich and starved depending on the resource, with no guidance surfacing the imbalance before it bit. Resource health must be readable at a glance per chain (production vs consumption vs stock), and a collapsing staple must warn early with its remedy — more lumber capacity/workers, rebalanced spending — the way the queue toast names its remedy (Batch 11), instead of the player discovering an empty woodpile after the fact.
2. **Construction queue catch-22** — the construction queue can deadlock against itself: queued work waits on capacity/resources that only queued work would provide, so nothing advances and the player has no obvious lever to break the stall (continues the two-builder bottleneck, Batch 11). The queue must detect a self-blocking state, say plainly what is waiting on what, and offer a way out — reprioritise, cancel, or assign more builders — rather than silently serialising into a standstill.
3. **Town hall unguided** — the town hall, the central progression/age gate, has no guidance chain leading to it: no Next objective or deficit-to-building path tells the player when or why to build/upgrade it, even though unlocks hang off it. Same unguided pattern as clothes/tools (Batch 10) and the mine (Batch 11), but worse for the building progression depends on: guidance must name the town hall step, its prerequisites, and what it unlocks, before the player stalls against locked content with no explanation.

### Positive findings

- **Mine chain works once found** — once located/built, the mine chain functions: iron production comes online through a readable extraction chain, so the Batch 11 iron starvation is a guidance failure, not a broken system. Preserve the chain; fix the path that leads players to it.
- **Food subtypes** — food is tracked in subtypes rather than one abstract number, giving the food economy texture (what people actually eat/store) that a single counter cannot. Keep subtype accounting visible in storage/census so variety, shortages of a specific food, and trade value can be read at a glance.

## Sebastian playtest findings — Batch 13, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; clock/economy sync, construction queue, stone storage cap, queue pill, ledgers, raid banner).
Status: **outstanding / assigned — implementation is not owner acceptance.**
Note: Batch 12 is filed in the section above; items below are only what Batch 13 adds, cross-referenced where they continue an earlier defect rather than duplicating it.

### Negative findings

1. **Clock frozen at 8am while the economy keeps running** — the in-game clock stuck at 8am even as production/economy numbers kept moving, so displayed time and simulated time desynced. The player cannot trust the clock to plan around work hours, night, raids, or payday (compounds Batch 9's long-night and Batch 10's buried speed controls): clock, day phase, worker schedules, and economy ticks must stay visibly in sync, and a stalled clock must never silently diverge from a running economy.
2. **Construction queue stalled** — the queue stalled again in play, continuing the Batch 12 catch-22 and Batch 11 two-builder bottleneck: work sat queued without advancing and without a clear in-queue explanation of what it was waiting on or how to unblock it. The queue must name its blocker per item (builders, materials, prerequisite) and offer the lever — reprioritise, cancel, add builders — at the point of stall, not only in a toast.
3. **Stone cap waste** — stone production ran into the storage cap and the surplus was wasted, the mirror image of Batch 12's wood collapse while stone-rich: one chain overflows and discards output while another starves. Cap-full production must warn before waste, halt cleanly or redirect labour, and surface the storage remedy (more storage, spend/convert, rebalance workers) instead of silently throwing away quarried stone.

### Positive findings

- **Queue pill** — the queue pill makes queued work visible at a glance; it is the right surface for the stall explanation above — keep it, and put the blocker/remedy text in it.
- **Ledgers** — the resource ledgers continue to account clearly for where numbers came from (confirmed again; the accounting layer remains a strength even where the underlying flow stalls or caps).
- **Raid banner** — the raid banner remains clear and timely (confirmed again from Batch 7), giving the warning a readable surface even though the combat itself is still unseen (Batches 3, 7, 11).

## Sebastian playtest findings — Batch 14, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; workshop, construction queue, clock/hour panel, raid).
Status: **outstanding / assigned — implementation is not owner acceptance.**
Note: filed against a main whose latest playtest section was Batch 11; Batches 12–13 were being filed separately. Items below are only what Batch 14 adds, cross-referenced where they continue an earlier defect rather than duplicating it.

### Negative findings

1. **Clock pill stale — reads 8am when actual time is 2:30** — the HUD clock pill did not track the simulation clock, still showing 8am while the actual in-game time (hour panel) was 2:30. A stale clock misleads every time-based decision (work hours, nightfall, raid timing, construction pacing) and undermines trust in the other HUD readouts. The pill and the hour panel must read from the same clock and update together; if the pill is intentionally a coarse phase indicator it must be labelled as such, not present a wrong hour as fact.
2. **'Waits for stone' while carriers are 0/2 — label names the wrong bottleneck** — a site reported 'waits for stone' while its carrier count was 0/2, so the stated blocker (stone supply) was not the real one (no carriers assigned/moving). This continues the 'waits invisible' pattern of Batches 2–6 in a sharper form: not just invisible logistics, but a status label that points the player at the wrong fix. The waiting reason must name the actual constraint — no carriers, carriers en route with ETA, source empty, destination full — and match the detail panel's numbers.
3. **Raid unseen** — a raid again resolved without the player seeing the fight (continuing Batches 3, 7, and 11: raiders attack/resolve off-screen, outcome learned from banner/report). Defensive gameplay still has no visible, controllable moment: the player must see raiders approach, where contact happens, and be able to influence it (muster, position, garrison) before the outcome is decided.

### Positive findings

- **Workshop built; queue panel is the best yet** — the workshop completed through the normal build flow, and the construction queue panel was the best surface of the session: what is queued, what is waiting, and why reads clearly in one place. This is the standard the waiting labels above should meet — the panel already knows the real bottleneck; the site label should say the same thing.
- **Hour panel rich** — the hour/time panel is rich and clear once opened (continuing Batch 10's positive): it was the source that exposed the stale clock pill, which is exactly why it works — detailed, trustworthy time information in one place. The fix needed is the pill agreeing with it and the panel being discoverable, not the panel itself.

## Sebastian playtest findings — Batches 15–16, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; mine/iron, storage caps, wall/raid, clock, fire, tools, trade).
Status: **outstanding / assigned — implementation is not owner acceptance.**
Note: filed at the detail level supplied in the batch summaries, expanded only in plain meaning with no invented repro steps. Items continuing earlier defects are cross-referenced rather than duplicated as new findings.

### Negative findings

1. **Mine/iron chain still unguided** — the mine/iron supply problem recurred in continued play (continuing Batch 11 iron starvation with the mine unguided): iron need does not lead the player through a guided deficit-to-building path to building/assigning a mine. Every supply deficit must name its producing building and worker and connect to Next-objective guidance, so a starved chain is a decision, not a dead end.
2. **Stone cap / warehouse wood catch-22** — stone storage hit its cap while the warehouse that would raise storage capacity itself needed wood, leaving the player in a catch-22 between a capped stockpile and the building meant to relieve it. Storage caps must never silently waste production or trap the player: warn before the cap binds, show what is being lost/halted, and guidance must surface the warehouse (and its material cost) before the cap becomes the blocker — with a recovery path if the warehouse's own inputs are the scarce resource.
3. **Wall still 29/30; raid unseen** — the wall objective remained stuck at 29/30 (continuing Batches 9–11) and a raid resolved unseen (continuing Batches 3, 7 and 11 invisible combat). The missing wall segment is still not highlighted/explained, enclosure still does not read as actual protection, and combat the player neither sees nor influences gives no defensive gameplay.
4. **Clock stale** — the in-game clock readout went stale (did not keep up with actual game time), so the player could not trust the displayed hour for planning work, night, or speed decisions (compounds Batches 9–10 night length and buried speed controls). The clock is core HUD: it must always show true current game time, and any pause/speed state must be visible beside it.

### Positive findings

- **Fire bucket line** — the house-fire bucket line worked again (continuing Batch 6's best moment): visible people carrying water from the well to the fire is the specified physical simulation working — cause, action and outcome all readable in-world. Preserve and use as the standard other systems are judged against.
- **Tools produced** — the tools supply chain produced: tools were actually made through their production chain rather than only appearing as an unguided deficit (contrast Batches 9–10 clothes/tools guidance gap). The chain can complete end to end; guidance to it is the remaining gap, not the production itself.
- **Trade tab** — the trade tab works as a readable surface for trade: buying/selling and trade state are legible in one place (continuing Batch 5 clean trade UI and Batch 8 market ledger). The remaining gap is visible in-world cause (caravans/ships arriving, goods moving), not the tab itself.

## Sebastian playtest findings — Batches 17–18, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; wood/timber stock, labour/staffing, objective guidance, housing/migration, census, iron/tools).
Status: **outstanding / assigned — implementation is not owner acceptance.**
Note: filed at the detail level supplied in the batch summaries, expanded only in plain meaning with no invented repro steps. Items continuing earlier defects are cross-referenced rather than duplicated as new findings.

### Negative findings

1. **Timber at 0, wood stagnant** — timber stock hit 0 and overall wood stopped growing, so the wood chain (lumber → sawmill → beams/planks) stalled at its input while buildings/objectives still demanded wood products. A zero-input stall must surface as a named cause with a remedy (which workplace is unstaffed or which stand is exhausted, and what unblocks it — the Batch 11 queue-toast pattern), not as silently flat numbers the player discovers by hovering.
2. **Root cause is labour: 10 adults, 15 workplaces, staffing 44%, short 19** — the town has only 10 adults for 15 workplaces, staffing sits at 44%, and the shortfall is 19 workers. This is the systemic root under the timber stall above and the Batch 11 two-builder bottleneck: workplaces were added faster than the adult population that staffs them, so production chains starve invisibly. Staffing must be a first-class, always-visible town state (adults vs workplaces, % staffed, shortfall), and each unstaffed workplace must read as unstaffed in-world, not merely produce nothing.
3. **Objective chain overbuilds with no labour warning** — guidance kept pushing new buildings/workplaces (continuing the Batch 2 objective-sequence problems) without ever warning that the town lacked the adults to staff what it already had. Objectives must check labour headroom before directing another workplace: when staffing is the binding constraint, the Next objective should pivot to housing/population (or say plainly 'you need people before more workplaces'), instead of compounding the shortfall.
4. **Housing blocks migrants** — housing capacity is what blocks new migrants arriving, which is the only near-term fix for the 19-worker shortfall, yet that dependency is not surfaced as the remedy. If beds gate migration, the staffing warning and the census must name it directly ('short 19 workers; migrants are waiting on housing — build homes'), connecting deficit → housing → migrants → staffing in guidance, the same deficit-to-fix pattern required for supply chains (Batches 10–11, 15–16). Population growth must still arrive visibly in-world (Batch 7 no-pop-in), not as silent census increments.

### Positive findings

- **Census storytelling** — the census now tells the town's story (households, families, who the people are and how the town got to its current state), continuing the Batch 4/7 rich-census findings. It is becoming the place the simulation explains itself; the labour/housing numbers above belong in that same storytelling surface, reconciled (Batch 7 inconsistencies) and actionable.
- **Iron/tools** — iron and tools are flowing through their production chains (continuing Batch 15–16 tools produced, and answering Batch 11 iron starvation): the chains can complete end to end and supply the town. Guidance to those chains remains the gap, not the production itself.

## Sebastian playtest findings — Batches 19–20, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; housing/migration, storage caps, wood subtypes, placement sprawl, warehouse, wall).
Status: **outstanding / assigned — implementation is not owner acceptance.**
Note: filed at the detail level supplied in the batch summaries, expanded only in plain meaning with no invented repro steps. Items continuing earlier defects are cross-referenced rather than duplicated as new findings.

### Negative findings

1. **Housing treadmill; migrant family arrived unseen** — house #4 completed and population went 19 → 22 with beds immediately full again at 22/22: each house is 3 beds = one migrant family, so housing must be built constantly just to keep beds ahead of arrivals, at 120 wood per house against a wood stock in the low hundreds (Batch 17–18 labour/housing root). The arriving family was never seen arriving — no announcement, no visible entry (continuing Batch 6/7 population growth with no visible arrival, a no-pop-in violation): migration must be a visible in-world event (people arriving by road, per the core law), and guidance must pace housing against labour need instead of leaving the player on a beds treadmill discovered only in census.
2. **Stone hard-capped; wood producer halted at subtype cap** — stone sat at 3,599/3,600 with roughly 56/min of quarry output halted at the cap (continuing Batch 15–16 stone-cap waste), while the wood producer was separately halted at a wood-subtype cap (~33–34/min stopped) even though total wood was low. Two caps bind in opposite directions — stone overflowing with nowhere to go, wood starved yet a subtype full — and neither surfaces a remedy: a capped resource must name its fix in guidance (warehouse/storehouse, stop/redirect the producer, convert the subtype), the deficit-to-fix pattern required since Batches 10–11.
3. **Warehouse unreachable behind the wood bottleneck** — the warehouse that would relieve the stone cap costs 400 wood; after house #5 was marked out wood was 227 (the house ate 120), so the storage fix is blocked by the same wood shortage it would help manage (Batch 16 catch-22, still unresolved). Costs must be reachable in the order the game forces them: if caps bind before the warehouse is affordable, either cap pressure, warehouse cost, or wood income is mistuned for this stage, and guidance must sequence house vs warehouse spending explicitly instead of letting each silently starve the other.
4. **Auto-site placement scatters buildings; sprawl worsens enclosure and hauling** — house #5 auto-sited as a lone house in an empty grid far from town (camera showing empty grid, town off-screen; continuing Batch 5/8 placement sprawl and Batch 10–11 camera loss). Scattered auto-placement lengthens carrier trips (the Batch 14 carrier-throughput bottleneck) and makes the wall enclosure objective harder the more the town sprawls (wall still 29/30, Batches 9–11). Default placement must site near the existing settlement/streets, show where it is putting the building relative to town before commit, and never strand the camera on empty grid.
5. **House #5 'waits for stone' with 3,539 stone in store** — the marked-out house waited on stone delivery while 3,539 stone sat in store: the recurring carrier-label defect (Batches 14, 17) where 'waits for X' actually means waiting for carriers/builders. The label must name the real constraint (carriers 0/2, builder busy) so the player fixes hauling, not a resource they already have in surplus.

### Positive findings

- **Migrants fill beds instantly** — when house #4 opened 3 beds, a migrant family filled them immediately (19 → 22): housing demand and migration pressure are real and responsive, so building homes has an immediate, legible payoff. The defects above are arrival visibility and pacing guidance, not the migration model itself.
- **Subtype cost breakdown clear** — building costs break down by wood subtype (e.g. timber/beams/planks split) clearly before committing, continuing Batch 11 transparent costs: the player can see exactly which form of wood a building needs. The gap is subtype-cap/income guidance (negative 2), not cost legibility.
- **Iron/food/gold compounding** — iron ~186–193 and rising (~+11/min from the mine), food ~1,084–1,114, gold ~360–363: the mine/market/food chains keep compounding (Batches 15–18) even while wood and storage caps bind, so the recovery path exists once wood/housing pacing is guided.

## Sebastian playtest findings — Batches 21–22, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; wall objective counting, house #5/migration, placement sprawl, stone cap, warehouse).
Status: **outstanding / assigned — implementation is not owner acceptance.**
Note: filed at the detail level supplied in the batch summaries, expanded only in plain meaning with no invented repro steps. Items continuing earlier defects are cross-referenced rather than duplicated as new findings.

### Negative findings

1. **Wall objective counting opaque: lengths vs tiles vs stretches** — the wall objective stayed at 29/30 'lengths' even with 50 wall tiles built in total and 3 more tiles marked out: tiles, lengths, and stretches are three different units and the game never defines which one the counter wants or how a placed stretch converts into counted lengths (continuing Batches 9–11, where added south segments also did not move the count). The player cannot tell how to finish: the objective must state the unit in player terms, highlight exactly which segment(s) are missing, and say plainly when the fix is 'place one more length here' instead of leaving a stuck counter. A new stretch also sat unbuilt at night with builders idle and its ghost invisible in the grid, so even the attempted remedy was unreadable.
2. **House #5 sprawl; lone house in empty field** — house #5 completed as a lone house in an empty field with a flag pole, auto-sited far from the settlement (continuing Batch 19–20 auto-site scatter): sprawl lengthens carrier trips (Batch 14 carrier-throughput bottleneck) and makes wall enclosure harder the more the town spreads. Default placement must site near existing buildings/streets and show the site relative to town before commit.
3. **Stone hard-capped, production halted** — stone sat at 3,599/3,600 with roughly 65/min of quarry output halted at the cap (continuing Batches 15–16, 19–20 stone-cap waste), while the warehouse that would relieve it (400 wood) remained just out of reach at 289 wood. A capped resource must surface its remedy in guidance (warehouse/storehouse, stop/redirect the producer) at the moment the cap binds, not leave production silently halted.
4. **'Waits for stone' label wrong again** — house #5 was blocked on beams (41/78 delivered, single sawyer, timber 57) while its status read as waiting for stone with ~3,568 stone in store: the recurring carrier/subtype label defect (Batches 14, 17, 19–20) where 'waits for X' actually means waiting for carriers or a different subtype. The label must name the real constraint so the player fixes hauling/sawyer capacity, not a resource already in surplus.

### Positive findings

- **Queue panel diagnosis superb** — the construction queue shows materials delivered/needed per subtype per site (e.g. house #5 beams 41/78, stone 0/60, builder coming; forester 37% with stone 27/27), which is exactly the diagnosis the wall/house stalls needed: the panel can explain every stall in the game, it just needs to be surfaced in guidance instead of buried behind a waiting pill (continuing Batch 14 queue-panel positive).
- **Migrants fill beds; pop 25** — house #5 built and population rose to 25/25 beds as migrants filled the new beds (continuing Batch 19–20 instant-fill positive): housing payoff remains immediate and legible; the defects are arrival visibility, pacing, and sprawl, not the migration model.
- **Iron/gold/food compounding** — iron ~202–292 and rising (~+13/min from the mine), gold ~366–389, food ~1,024–1,084: the mine/market/food chains keep compounding even while wall counting, stone cap, and wood pacing bind.

## Sebastian playtest findings — Batches 23–24, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; warehouse/cap relief, wall stairs, placement zoom, clock pill).
Status: **outstanding / assigned — implementation is not owner acceptance.**
Note: filed at the detail level supplied in the batch summaries, expanded only in plain meaning with no invented repro steps. Items continuing earlier defects are cross-referenced rather than duplicated as new findings.

### Negative findings

1. **Wall stairs requirement unguided until a random toast** — the wall objective remained stuck at 29/30 (Batches 9–11, 21–22: lengths vs tiles vs stretches undefined, 50 tiles built) until a toast happened to say 'A wall without stairs is only half a wall. Raise stairs…': the stairs piece the objective apparently wants was never named in the objective, Next banner, or guidance chain, and surfaced only as a transient toast the player could miss. If stairs (or any specific piece) complete the objective, the objective itself must say so in player terms — 'raise stairs against the wall' — with the missing piece highlighted, instead of leaving a stuck counter explained by chance.
2. **Stairs/wall placement impossible at available zooms** — dragging stairs at territory zoom produced a 232-tile / 7,424-stone placement, and zooming in three times still gave 82 tiles / 2,624 stone for a short drag: zoom scale versus tile size makes precise wall/stairs placement impossible without finding the exact render band, and at those zooms the town buildings are invisible (a '94 pieces' label over trees), so the player is placing blind relative to the wall they mean to attach to (continuing Batch 11 town-vanishes-at-zoom and Batch 20 auto-site sprawl). Placement must clamp/snap to sensible lengths, show tile count and cost against the actual wall line at a zoom where the town renders, and never let a short drag silently become a 232-tile commitment.
3. **Clock pill stale again after dawn jump** — after the dawn jump the top clock pill again read a stale '8 am' while actual time had advanced (recurrence of the Batch 13–14 stale-pill defect, which had briefly corrected itself in Batch 19): the player is misled about work hours and approaching night exactly when deciding whether builders will work. The pill must track the same clock as the Hour panel, including after any dawn/dusk jump.
4. **Caps still halting production while relief builds** — stone sat at the cap (3,595/3,600, ~75/min halted) and the wood producer was subtype-cap halted (~47/min) while the warehouse waited for timber (108 wood, subtype) with its own 'waits for stone' carrier label at 3,479 stone in store (continuing Batches 15–16, 19–22 cap waste and the Batch 14/17/21 carrier-label defect): even with the remedy finally underway, capped production is silently discarded and the warehouse stall is mislabelled. Cap guidance must arrive when the cap binds (build warehouse / redirect producer), and 'waits for X' must name the real constraint — carriers or the specific subtype.

### Positive findings

- **Warehouse marked out; cap fix underway** — the warehouse (400 wood) was finally marked out, adding +3,600 wood/stone storage when complete: the storage remedy for the Batch 15–16 stone-cap catch-22 exists and is reachable once wood pacing allows; the defect is guidance timing and wood cost pacing, not the building.
- **Defense catalog clear** — the Defense catalog reads clearly (Gate 1 built; Tower/Stairs/Palisade/Moat with costs shown): the player can find the stairs piece and its price once told to look — guidance into the catalog is the gap, not the catalog itself (continuing Batch 10 build-search positive).
- **Economy compounding** — iron ~364–388 (+15/min from the mine), gold ~459–470, food ~1,197, pop 25: mine/market/food chains keep compounding while wall counting, placement zoom, and caps bind (continuing Batches 9, 11, 21–22).

## Sebastian playtest findings — Batches 25–26, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; town render/LOD, storage caps, wall stairs).
Status: **outstanding / assigned — implementation is not owner acceptance.**
Note: filed at the detail level supplied in the batch summaries, expanded only in plain meaning with no invented repro steps. Items continuing earlier defects are cross-referenced rather than duplicated as new findings.

### Negative findings

1. **Town invisible — LOD/camera bug is the #1 blocker; only a reload restores render** — the town did not render at the current zoom: Zoom-in x4 had no visible effect, Home x2 stayed on the territory label 'Joseph's Fort 94 pieces' over trees, and Tour 'Your whole town' showed empty land, while the simulation kept running underneath (iron 414 +15/min, gold 470, food 1,277, pop 25). Buildings existed in the sim but were invisible, making stairs/wall precise placement impossible blind (continuing Batch 11 town-vanishes-at-zoom, Batch 20 auto-site sprawl, Batch 24 placement-at-zoom). A page reload restored the render — curved stone wall and gate tower with torches, house, working minimap, save intact — which proves the state was sound and the render/LOD layer was not; a player must never need a reload to see their own town. Zoom/Home/Tour must always recover a rendered town view (same family as the white-map-on-load defect).
2. **Caps halting production while relief waits on subtypes** — stone sat at the cap (3,599/3,600, ~75/min halted) and wood production was cap-halted (~47/min) while the warehouse waited first for beams, then for planks (108 wood, subtype): capped production is silently discarded at the same time as the building that would relieve the cap stalls on a wood subtype (continuing Batches 15–16, 19–24 cap waste and subtype fragmentation). Cap guidance must arrive when the cap binds, and warehouse construction must not be starved by the very subtype caps it exists to relieve without that being named to the player.
3. **Wall stairs still pending; objective still 29/30** — the stairs tool was selected with a clear instruction ('Tap a wall, or beside one'), but the stairs were not placed in these batches and the wall objective remained at 29/30 (continuing Batches 9–11, 21–24: lengths vs tiles vs stretches undefined, stairs requirement surfaced only via a random toast). Until the objective names its missing piece and placement works at a zoom where the town renders, the wall objective remains unfinishable by guidance alone.

### Positive findings

- **Reload render: wall, gate, torches, minimap** — once rendering restored, the curved stone wall and gate tower with torches read well, the minimap worked, and the save was intact (25 pop, iron 449, gold 482, food 1,196): the town the player built is worth seeing — the defect is the render layer hiding it, not the town itself.
- **Save intact through the render failure** — economy and population survived the invisible-town state and the reload without loss; autosave/persistence remains reliable (continuing Batches 2–3, 6, 9).
- **Wish event storytelling** — a 'Good family has a wish — Hear her' event popup appeared: named-family wishes are the kind of personal storytelling surface the census (Batch 18) promises, and worth preserving as systems connect.
- **Stairs tool instruction clear** — 'Tap a wall, or beside one' is plain player language for the exact action needed; guidance text of this quality belongs in the objective/Next banner itself, not only in the tool.

## Sebastian playtest findings — Batches 27–28, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; warehouse/storage caps, wall objective/stairs, army, raid telegraph).
Status: **outstanding / assigned — implementation is not owner acceptance.**
Note: filed at the detail level supplied in the batch summaries, expanded only in plain meaning with no invented repro steps. Items continuing earlier defects are cross-referenced rather than duplicated as new findings.

### Negative findings

1. **Wall objective unstable: complete, then flipped back to 29/30; stairs red/invalid** — the wall objective first completed (Next advanced to 'Train defenders before the raid arrives'), then flipped back to 29/30 with a toast that the wall needs stairs against it. The stairs had been placed as a red invalid block in open ground not touching the wall (the tap landed center-canvas); that red block does not count, and stairs functionality remains unproven. An objective that completes and then un-completes, whose missing piece is named only by a later toast, leaves the player unable to tell what state they are in or what action finishes it (continuing Batches 9–11, 21–24: lengths vs tiles vs stretches undefined, stairs requirement surfaced only via random toast, placement at render zoom). Fix direction: the objective/Next banner itself must name the missing piece ('place stairs against the wall'), invalid stairs placement must be refused or clearly not counted at placement time, and objective completion must not silently revert.
2. **Army vanished unseen; retraining eats scarce wood** — the army was found at 0 serving: the previous 4 soldiers had vanished or died unseen between sessions with no report noticed. Retraining 3 spearmen cost 48 wood each, eating the scarce wood subtypes that are already the town's bottleneck. Soldier loss with no visible cause, report, or lasting-cost readout — followed by a wood-priced replacement — makes defense feel arbitrary (continuing Batches 3, 7, 11, 13–16, 28-family raid combat unseen/off-screen, defender death unseen). Every soldier loss needs a named, findable report; training costs must be legible against the subtype stock they drain.
3. **Wood subtype cap still halts production after warehouse** — even with warehouse caps doubled, wood sat at 148–172 with the wood producer subtype-cap-halted (~47/min): the headline cap relief does not reach the subtype layer where wood actually binds (continuing Batches 12, 15–24 subtype fragmentation and cap waste). Cap guidance must name the binding subtype and its relief, not only the doubled totals.

### Positive findings

- **Warehouse built; caps doubled and working** — warehouse completion doubled caps (wood/stone 7,200, iron 2,800); stone flowed again (3,628, +75/min; later 3,874 +67/min), iron 466–474 +15/min, gold ~491–494, food ~1,106–1,181, pop 25. The storage fix, once built, does exactly what it promises — the defect was reaching it through the wood bottleneck (Batches 15–16, 19–24), not its effect.
- **Raid telegraphed with preparation objective** — 'Train defenders before the raid arrives', then 'scouts seen raiders, two minutes off' with a Your-soldiers button: warning, preparation time, and a direct action surface. This is the raid UX the earlier unseen raids (Batches 3, 7, 11, 13–16) lacked; preserve and extend it to visible combat and a loss report.
- **Town render excellent at this zoom** — wall ring plus straight south wall and gate, barracks yard with torches and settlers, market stalls, thatched house: at the render band where the town is visible, the built town reads as a real fortified settlement (continuing Batch 26 reload render). The work is making this view reliably reachable (Batches 11, 24–25), not replacing it.

## Sebastian playtest findings — Batches 29–30, continued play (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`; raid outcome/army state, sawmill fire, wall/stairs).
Status: **outstanding / assigned — implementation is not owner acceptance.**
Note: filed at the detail level supplied in the batch summaries, expanded only in plain meaning with no invented repro steps. Items continuing earlier defects are cross-referenced rather than duplicated as new findings.

### Negative findings

1. **Raid won but combat still unseen; all 3 defenders lost** — the raid resolved through status text ('Two of eight strangers left, still fighting' → 'You beat the raid. Eight of eight fell. No supplies lost. You lost three defenders.') while the camera sat at the barracks, the raiders were elsewhere, and 'See it' did not show the fight. Losing every defender in a victory the player never saw leaves no way to judge positioning, wall/gate value, or what to change next time (continuing Batches 3, 7, 11, 13–16, 28 unseen/off-screen raid combat). The warning/countdown/report chain works; the battle itself must be findable and watchable, with casualties named.
2. **Army state inconsistent after defender deaths** — all 3 spearmen died, yet the Barracks panel still read 'Spearman 3 serving'; only later did retraining confirm Army 1 with the previous 3 dead. This explains the Batch 28 Army-0 mystery: deaths are not reflected in serving counts when they happen, so the player plans around soldiers who no longer exist. Serving/dead counts must update at the moment of loss and agree across HUD, Army, and Barracks surfaces.
3. **Wall still 29/30; stairs still not against the wall** — the objective remained 29/30 through both batches, with the red stairs block still not placed against the wall (continuing Batches 9–11, 21–28: lengths/tiles/stretches undefined, stairs requirement surfaced by toast, objective completing then reverting). The Next banner must name the exact missing piece and placement, and invalid stairs must be refused or clearly uncounted at placement time.
4. **Clock pill stale at 8am again** — the top clock pill again read 8am while play continued (continuing Batches 13–14, 23: pill stale after dawn jump while actual time advances). A clock that lies about work hours and approaching night undermines planning; pill and Hour panel must always agree.

### Positive findings

- **Raid warning/countdown/report chain** — telegraphed approach, live remaining-count status, explicit outcome (8 of 8 fell, no supplies lost, 3 defenders lost), and gold recovered (+24, gold 538) attributed in the ledger. The reporting frame around the raid is good; it needs the visible fight and consistent army state inside it.
- **Sawmill fire is the best event system** — fire #3 rendered with visible flames/smoke and 15 people running a bucket line from the well, consistently the strongest event in the game (continuing Batches 6, 16): visible people doing the physical task, exactly the specified simulation. Preserve as the template for raid combat visibility.
- **A real fort town is forming** — at the render zoom the wall ring, gate, barracks, market, houses, and warehouse read as a genuine fortified settlement, pop 25, stone 4,072–4,179 (+74–79/min), iron ~479–482, gold ~536–538, food ~1,076–1,192, wood recovering to 326. The built result rewards the grind; the defects are guidance, state consistency, and camera/render reliability around it, not the town itself.

## Sebastian playtest findings — Batches 31–62, continued play, playtest stopped (2026-12-31)

Attribution: **SEB** (continued browser playtest, fresh town `intro-playtest-dec31`, pre-PR429 live build; Joseph's own save untouched).
Status: **outstanding / assigned — implementation is not owner acceptance.** Joseph stopped this playtest 2026-12-31 19:34 PST and directed focus to merging open AI work; do not restart it. A fresh playtest restart is owed only after Claude/Duet/ChatGPT/Neon integration is live (Joseph direction), starting with the trailer intro cinematic.
Screenshots: Joseph directed (2026-12-31 18:17 PST) labeled screenshots in batches where appropriate so other AIs can fix findings more easily. Batch 41–62 screenshot PDFs (26 files) archived on Drive: https://drive.google.com/file/d/10wclsyaroK-oj9L8VgLy3rUiQcI-ZhDP/view?usp=drivesdk (ID `10wclsyaroK-oj9L8VgLy3rUiQcI-ZhDP`, 8,413,875 bytes, md5 `e37af4e7bf401e0fe4485efaff70c59d`, Sebastian folder). Filenames are UTC timestamps; batch mapping in the table at the end of this section. Batches 31–39 predate screenshot capture; Batch 40 screenshots were labels only, no files.

### Batches 31–36 — fire, stairs, town-hall cost correction, beams bottleneck

- **Batch 31:** sawmill fire out, building saved, no outcome banner noticed. Wood recovering, pop 25, Army 1, wall 29/30. Positive: town's best face — full wall ring/gate, barracks, houses, market, warehouse, fields, settlers visible.
- **Batch 32:** toast says wall needs stairs against it; canvas tap did not place stairs. Wood then thought close to town hall (corrected Batch 34).
- **Batch 33:** stairs drag hit browser grounding errors; stairs not placed, wall 29/30. Town render excellent at correct zoom.
- **Batch 34 — correction:** Town Hall actual cost **1,040 wood / 1,680 stone / 80 iron / 160 gold**, about 988 beams (supersedes earlier 600-wood assumption in Batches 12–13). Built School instead (320w/400s/30g); school waits for stone carriers with 4,139 stone in store (carrier label bug continues). Wood subtype cap halted production; wall 29/30.
- **Batch 35:** School 60% frame. Wood 240 = 61 timber / 18 beams / 160 planks + 1,169 firewood. Beams gate town hall, school, houses, training.
- **Batch 36:** School waits beams (32 in stock, 304 needed). Single sawyer is the town bottleneck; no objective guides sawmill #2 or sawyer priority; labour shortage compounds (continues Batches 17–18).

### Batches 37–46 — sawmill #2, school, Sebastian visitor, cottage, raids, army wiped

- **Batch 37:** Sawmill #2 costs 380 wood (33 timber/34 beams/180 planks), unaffordable at 248 wood. School waits beams. Lumber camps need 4 workers each plus a sawyer; labour is root bottleneck (25 pop, ~13 adults). Stone 4,365 +72/min, iron 497, gold 549, food 1,180, Army 1, wall 29/30, stairs pending.
- **Batch 38:** School built, "First School Built" notice. Sebastian visitor event ("come up the road, asks for Lord Joseph, isn't from anywhere near here") — Meet him button click failed. Wood 298, stone 4,386 +73/min, pop 25/25, Army 1, wall 29/30. Sawmill #2 still unaffordable; houses 120 wood each for labour.
- **Batch 39:** Sebastian event expired unmet, banner gone, Towns badge 2 — event expiry/click failure loses content silently. Cottage (88 wood/60 stone, 2 beds) marked south of market, waits stone carriers with 4,465 stone. Wood 280, iron 502 +15/min, gold 562, food 1,135, pop 25, Army 1, wall 29/30.
- **Batch 40 (first screenshot batch, labels only):** Positive: cohesive fort town — wall ring/gate, barracks, houses, market, school, warehouse, cottage built, pop 27/27. Negative: Defense tab grid overlay covers whole map; build grid dominates. Stairs selected ("Tap a wall, or beside one"), wall 29/30, precise tap hard, objective counting opaque. Wood 282, sawmill #2 unaffordable, stone 4,613 +80/min. Raiders incoming, Army 1.
- **Batch 41:** Raid won, +44 gold won back, Army badge gone = defender dead again. Sawmill #2 marked out, 380 wood consumed, wood 186. Stone 4,921 +80/min, gold 644, food 1,294, pop 27, wall 29/30. Screenshots: Defense/Stairs with raiders warning + grid overlay; Sawmill #2 ghost "waits for stone" with 4,921 stone (carrier label bug), auto-placement sprawl.
- **Batch 42:** Army 0 again. Sawmill #2 frame waits beams. Wood 234, stone 5,025, gold 651, food 1,321 near cap, pop 27, wall 29/30. Negative: army wiped each raid, beams bottleneck, producer-at-cap halts. Positive: town render, construction-frame staging, cart hauling visible.
- **Batch 43:** Camera at Joseph green figure; tailor/weaver cloth lines, wall, cart hauling. Army 0, retrain pending. Wood 246, stone 5,142 +78/min, gold 660, food 1,290 near cap, pop 27. Sawmill #2 roof frame progressing, waits beams.
- **Batch 44:** Wall visually complete ring, objective counting still 29/30. Wood 346, stone 5,257, gold 670, food 1,273, pop 27. Fields/market outside wall, Army wiped, producer-at-cap halts.
- **Batch 45:** Opening Goals panel permanent bottom-left with 3 parked wagons; wall 29/30. Wood 363, stone 5,370 +78/min, gold 680, food 1,296, pop 27, Army 0, sawmill #2 progressing.
- **Batch 46:** Trained 3 spearmen, 11 seconds each; Army 3. Wood 481 recovering, stone 5,649, iron 530, gold 681, food 1,283, pop 27. Wall objective still 29/30; stairs pending; sawmill #2 progressing. Screenshots: wall ring/gate, fields east, Opening Goals permanent, wall 29/30; Barracks panel Spearman 3 serving, train cost, supplies deficits, town render.

### Batches 47–55 — beams recover, raid deaths, camera stranding, timber zero

- **Batch 47:** Beams recovering with sawmill #2 (216 beams). Raid fighting ("Five strangers fighting your soldiers"), Army 3→2. Wood 537 (40 timber/216 beams/272 planks), stone 5,826 near cap, gold 695, food 1,223, pop 27, wall 29/30, stairs not placed. Screenshot: Defense/Stairs, raiders ~1min, grid overlay, fields outside wall.
- **Batch 48:** Raid won (+20 gold won back), Army 3→1 (2 defenders dead). Wood 645, stone 5,934 near cap, gold 720, food 1,223, pop 27, wall 29/30, stairs pending. Town hall 1,040w/~988 beams long grind.
- **Batch 49:** Wood 685 (80 timber/256 beams/348 planks — beams recovering), stone 6,027 near cap, gold 729, food 1,208, pop 27, Army 1, wall 29/30, stairs pending.
- **Batch 50:** Wood 637, stone 6,098 near cap +76/min, gold 735, food 1,197, pop 27, Army 1, wall 29/30, stairs pending. Screenshot: stairs selected, golden fields, grid overlay.
- **Batch 51:** Wood 665, stone 6,166 near cap, gold 740, food 1,197, pop 27, Army 1, wall 29/30, stairs pending.
- **Batch 52:** Wood 815 (40 timber/336 beams/438 planks), stone 6,269 near cap, food 1,352 near cap, gold 747, pop 27, Army 1. Negative: Army panel camera jumped to empty grass/trees away from town (camera stranding, continues Batches 5, 10–11, 25).
- **Batch 53:** Wood 875, stone 6,373 near cap, food 1,408 near cap, gold 757, pop 27, Army 1, wall 29/30. Positive: fort town cohesion. Negative: fields/market outside wall, producer-at-cap halts.
- **Batch 54:** Wood 939, stone 6,440 near cap, food 1,378 near cap, gold 762, pop 27, Army 1, wall 29/30. Positive: long shadows, town cohesion.
- **Batch 55:** Wood 939 (0 timber/416 beams/482 planks — timber zero again, sawyers consume all), stone 6,528 near cap, food 1,363 near cap, gold 770, pop 27, Army 1, wall 29/30. Opening Goals panel still permanent.

### Batches 56–62 — bow raiders, unseen militia win, retrain dead-end, Town Hall placed outside wall

- **Batch 56 — severe:** Named raider adaptation: "Osric Vane is back, with 8 more. Last time your swords beat them hand to hand; now half of them carry bows." 9 raiders vs Army 1; retrain cannot outpace raid cadence/deaths. Stairs/wall loop persists (Wall 50 tiles, Stairs 1 tile, objective 29/30 despite complete ring). Wood 1,045 but 2 producers at subtype cap ~81/min halted; stone 6,702 near cap, food 1,348 near cap. Positive: named raider adaptation is excellent emergent storytelling; resource tooltips precise; evening town lit windows/torches beautiful. Fix direction: raid scaling vs garrison, longer warning, auto-queue retrain, archers/stairs guidance before bow raiders.
- **Batch 57 — severe:** 9 bow raiders vs 1 defender: soldier died (Army 1→0), yet raid auto-won by unseen militia/townsfolk (9→4→3→gone, gold won back +20 then +32, pop stays 27, no report seen). Warning ~1min, Next flipped to train defenders mid-raid, combat west off-panel invisible. Objective flipped wall 29/30 → train defenders → wall 29/30. Beams recovered (wood 1,182, beams ~456+, planks 552, timber 0); producers at subtype cap. Positive: raid gold won-back ledger, adaptive bow raiders, evening render; town economically thriving (stone 6,863, food 1,434, gold 834, pop 27) — defense loop is the blocker. Fix: show militia muster/combat at gate, casualty report, scale raids to garrison or give real prep time.
- **Batch 58 — severe UX:** Army panel "You have no soldiers yet. Tap your barracks" offers no Train/Go-to-barracks button; barracks small inside wall at dusk, precise map tap required. Town hall still gated by beams subtype despite wood 1,287 total; iron tooltip claimed producer at cap halted at 600/2,800 (subtype cap misleading). Stone 6,913/7,200 near cap. Stairs/wall 29/30 unchanged; objective banner disappeared in Army view (no Next guidance). Positive: economy strong, gold 845, dusk render, Army Last raid/Event history tabs exist.
- **Batch 59:** Retrain still blocked by UI discovery, not resources (Army panel no Train button, barracks precise-tap). Wood 1,399 total — town hall wood cost nominally affordable, beams subtype (~988 needed) likely still gates; no subtype shown in HUD without tooltip. Stone 6,941/7,200 near cap, food falling 1,374. Stairs/wall unchanged, no Next banner in Army view.
- **Batch 60:** Town Hall placed. Beams 656 (timber 40, planks 666) vs need 676 beams/364 planks/1,680 stone/80 iron/160 gold — placed anyway, site waits deliveries. Wood 1,455→467, stone 7,013→5,349, gold 867→707 as costs reserved. L1: 4 gold/min, 3 workers, +800 gold room. Severe: auto-ghost placed Town Hall outside west wall (raid-exposed civic center); "town hall waits for stone" despite 5,349 stone (carrier label). Storm 8pm darkens town, grid covers map. Retrain/stairs pending, Army 0, wall 29/30. Positive: subtype cost breakdown clear, storm weather, foundation staging, economy finally affords Town Hall.
- **Batch 61:** Town Hall 13% foundation west outside wall in storm; pacing ~5%/min (8%→13% in ~1min) = ~15–20min real build; builders/carriers invisible at this zoom, foundation flat green slab, no scaffold yet. Retrain/stairs blocked (Army 0, wall 29/30) while civic build consumes labour. Wood 527, stone 5,428, food 1,344, gold 715, pop 27. Positive: progress pill "The town hall, 13%" clear; storm atmosphere; economy recovering during build.
- **Batch 62 (final, playtest stopped by Joseph):** Town Hall 13%→20% then stalls "waits for stone" with 5,498 stone — carrier label misleading, no carrier count/ETA in pill. Pacing ~7%/min best case, stalls extend. Retrain/stairs pending; labour diverted to civic build at night/storm. Wood 547, stone 5,498, food 1,445, iron 577, gold 721, pop 27. Positive: foundation outline appearing, food/gold rising, storm mood.

### Cross-batch severe themes (Batches 31–62, for fix priority)

1. **Wall objective 29/30 never completed in this town** (Batches 9–62): complete ring + 50 wall tiles still reads 29/30; stairs never placed against wall; objective flips to train-defenders and back. PR #429 claims the fix (uncapped count, ≥30 and enclosed, gap guidance) — merged fort198, not yet live-verified in play; fresh restart must prove quests beyond the wall gate.
2. **Army/raid loop broken:** army wiped or reduced every raid (3→2→1→0 repeatedly), combat unseen, unseen militia auto-wins, barracks serving-count inconsistent, retrain blocked by Army-panel dead-end UX (no Train button) and precise barracks tap. Bow-raider adaptation (Batch 56) is great storytelling on top of a broken defense loop.
3. **Beams/labour bottleneck:** single sawyer → sawmill #2 → beams gate school/town hall/houses/training; timber zero while sawyers consume all; no objective guides sawyer/sawmill priority; staffing/labour is root constraint (Batches 17–18, 36–37).
4. **Carrier label bug:** "waits for stone" with thousands in store (Batches 34, 39, 41, 60, 62) — label must name carriers/builder and show count/ETA.
5. **Caps waste:** producer-at-cap halts and subtype caps halt ~81/min while defense starved; stone/food near cap for dozens of batches; warehouse relief came late (Batch 27).
6. **Auto-placement sprawl:** Town Hall outside west wall, fields/market outside wall, cottage south of market — placement ignores defense/enclosure.
7. **Permanent UI:** Opening Goals panel with 3 parked wagons never retires (Batches 45, 55); Defense/build grid overlay dominates map (Batches 40–41, 47, 56–57, 60–62); objective banner disappears in Army view (Batches 58–59).
8. **Camera:** Army panel strands camera in empty grass (Batch 52); precise stairs/barracks taps hard at render zoom/dusk.
9. **Positives to preserve:** cohesive fort-town render at correct zoom, evening/dusk lit windows and torches, storm atmosphere, construction-frame staging, cart hauling, fire bucket lines, raid telegraph/won-back ledger, named adaptive raiders, precise resource tooltips/ledgers, subtype cost breakdowns, progress pills.

### Screenshot file mapping (Drive zip above)

- Batch 41: `browser-page-20270101T022007.603862011Z-0.pdf`, `browser-page-20270101T022507.291827486Z-1.pdf`
- Batch 42: `browser-page-20270101T022629.788035348Z-0.pdf`
- Batch 43: `browser-page-20270101T022831.122185456Z-0.pdf`
- Batch 44: `browser-page-20270101T023032.678357648Z-0.pdf`
- Batch 45: `browser-page-20270101T023317.228713458Z-0.pdf`
- Batch 46: `browser-page-20270101T023511.073914313Z-0.pdf`, `browser-page-20270101T024041.845017975Z-1.pdf`
- Batch 47: `browser-page-20270101T024504.617130683Z-0.pdf`
- Batch 48: `browser-page-20270101T024810.586273801Z-0.pdf`
- Batch 49: `browser-page-20270101T025104.466225309Z-0.pdf`
- Batch 50: `browser-page-20270101T025317.967921106Z-0.pdf`
- Batch 51: `browser-page-20270101T025527.358704265Z-0.pdf`
- Batch 52: `browser-page-20270101T025819.013773759Z-0.pdf`
- Batch 53: `browser-page-20270101T030033.328601818Z-0.pdf`
- Batch 54: `browser-page-20270101T030224.138567835Z-0.pdf`
- Batch 55: `browser-page-20270101T030502.218336682Z-0.pdf`
- Batch 56: `browser-page-20270101T030652.780480357Z-0.pdf`, `browser-page-20270101T031011.541993207Z-1.pdf`
- Batch 57: `browser-page-20270101T031437.617054613Z-0.pdf`, `browser-page-20270101T031657.983973612Z-1.pdf`
- Batch 58: `browser-page-20270101T032026.053421994Z-0.pdf`
- Batch 59: `browser-page-20270101T032223.289159107Z-0.pdf`
- Batch 60: `browser-page-20270101T032835.912191660Z-0.pdf`
- Batch 61: `browser-page-20270101T033125.134326370Z-0.pdf`
- Batch 62: `browser-page-20270101T033348.160387552Z-0.pdf`
## Joseph direct — cinematic trailer becomes the Fort intro cinematic (2026-12-31)

Attribution: **J-DIRECT** (Joseph, 2026-12-31 18:43 PST: "I want that cinematic that you made to be the intro cinematic for this game it was really good.")
Status: **outstanding / assigned — implementation is not owner acceptance. Filing only; do not implement/merge the cinematic integration yet.**

- **The asset:** `workspace/your_files/mythos-fort-trailer.mp4` — the 54-second cinematic Mythos Fort trailer Joseph rated A+ ("giving me the chills") on 2026-12-30: mixed refugees arrive by wagons, found camp, grow a town, spread influence to neighboring lands, attract the corrupt king's attention, end as a fortified city under "MYTHOS FORT — Build. Endure. Become more powerful than them." Joseph now directs that this cinematic be the game's intro cinematic, not only a trailer.
- **When it plays:** on new game / first launch, as the opening beat before playable founding — the emotional arrival the intro playtest found missing (Batch 1: dashboard hard-cut, stuff already on the map, no cinematic). It sets up the refugee story, then hands off to play.
- **Skip and replay:** always skippable (visible skip control from the first seconds, no forced 54s watch), and replayable later from a menu/help surface so returning players can rewatch without starting a new town.
- **Asset delivery:** ship a compressed streaming asset, not the current ~49MB file in the service-worker precache. Encode for phone playback (progressive/streaming, poster frame, sensible bitrate/resolution for the S24 Ultra), load on demand for new-game/first-launch and replay, and keep it out of the precache so install/update size and first load do not regress. Offline behavior must degrade gracefully (skip straight to playable arrival if the asset is unavailable).
- **Transition into play:** the cinematic ends by transitioning into the PR #429 "First Light" playable arrival — wagons traveling the woodland track, clearing choice, visible unloading into stockpiles, tent raising — so film and game read as one continuous arrival, not a video followed by an unrelated dashboard. No full HUD/chrome over the cinematic; HUD reveals as play begins.
- **Established saves:** never forced. Existing towns/saves load straight into the game as today; the cinematic is new-game/first-launch (plus voluntary replay) only, and must not reset, gate, or delay access to an established save.
- **Acceptance:** Joseph plays a fresh start on his Galaxy: cinematic plays, skip works, replay works, transition into playable arrival is seamless, established save is untouched, and phone load/performance does not regress. Implementation or merging alone is not owner acceptance.

## Joseph approved: six-species magical roster for remaining identities (2026-12-31) — J-DIRECT

Attribution: **J-DIRECT** — Joseph approved Neon's proposed catalog rework on 2026-12-31 ("Approve 6-species roster, proceed PR23 then Batch004"). The roster/counts below are Neon's proposal as approved by Joseph; approval is direction to proceed, not owner acceptance of rendered portraits.
Status: **approved / assigned Neon — PR #23 catalog rework first, then PR #24 Batch 004 rendering. Implementation is not owner acceptance; each portrait batch still gets Joseph QA.**

### Approved roster and counts

- **Locked, untouched:** npc_0001–npc_0120 (Batches 001–003), 600 verified WebP portraits preserved exactly as merged/live (fort197). No re-render, no ID change.
- **Reworked:** remaining 380 identities, npc_0121–npc_0500 (Batches 004–013).
- **Six new original magical peoples (280 of remaining 380 = 73.7%; 280/500 = 56% of full population):**
  - **Aetherborn 46** — semi-translucent opalescent cyan/pearlescent skin, subtle inner starlight glow, floating light-motes, luminous irisless eyes, slender neck (the Sebastian/Sylade non-normal-skin direction).
  - **Duskkin 48** — deep indigo / twilight violet / moonlit cobalt skin, long swept-back tapered ears, glowing silver/amber eyes, silver or midnight hair.
  - **Tidekin 46** — seafoam-teal to cerulean skin, translucent webbed ear-fins, faint gill shimmer, pearl/kelp-braided hair.
  - **Cinderkin 48** — terracotta-red / burnt-crimson / ember-ochre skin, curved ram/antelope-style horns, warm gold eyes, sturdy shoulders.
  - **Tuskkin 46** — moss-green / sage-olive / deep emerald skin, prominent upturned lower tusks, broad heavy jaw, braided dark hair with bone/copper beads.
  - **Ashkin 46** — cool ash-grey / granite-slate / charcoal-stone skin, faceted mineral brow ridges or quartz/obsidian crests, glowing quartz/ember eyes, broad monolithic shoulders.
- **Existing peoples in remaining 380:** Human 32, Dwarf 24, Elf 22, Halfling 22.
- **New totals (500):** Aetherborn 46, Duskkin 48, Tidekin 46, Cinderkin 48, Tuskkin 46, Ashkin 46, Human 90, Dwarf 44, Elf 43, Halfling 43. Magical peoples 56%, existing peoples 44%.
- Distributed across all origin regions; no region mono-species; mixed-peoples refugee start stands.

### Guardrails approved with the roster

- **Zero-IP:** original peoples/names only. PR #23 expands `npc-identity.js` species-cue rules for all six groups, full name/gender/voice-pitch alignment across the reworked 380, and an expanded IP blocklist covering World of Warcraft race/character/place names. WoW is breadth/skin/silhouette inspiration only, never copied IP. Schema, anchors, mixed-region, lazy-load, and negative-probe tests re-run before any Batch 004 rendering.
- **Five-stage aging/greying:** child (8) → teenager (15) → young adult (24) → adult (40, full natural color/glow, zero premature greying) → old age (68, silver-white/frosted hair plus species-native weathering: Cinderkin horn ridges/patina, Ashkin mineral veining, Tuskkin ringed tusks, Aetherborn softer glow, Tidekin silvered fin edges). Child/teen modest, same person aging, thumbnail-readable at 128px.
- **WebP discipline:** borderless 512×512, hard cap 45,000 B/portrait, average back from Batch 003's ~39.7 KB toward ~35 KB (start q=80, calmer painterly backdrops).
- **Sequence:** PR #23 catalog rework for Sebastian audit, then PR #24 Batch 004. Priority 5 sculptural building mesh redo remains Astra/Claude work and is not claimed complete by this approval.

## Joseph direct — full-quality intro cinematic on Drive for game integration (2026-12-31)

Attribution: **J-DIRECT** — Joseph directed a full-quality upload so somebody can put the cinematic into the game properly.
Status: **outstanding / assigned — source asset ready for integration; implementation is not owner acceptance.**

- **Asset:** `Mythos Fort intro cinematic full quality.mp4`
- **Drive ID:** `14ynfencrSxaxCJe3pEbXIrW_7NR62Bih`
- **Drive link:** https://drive.google.com/file/d/14ynfencrSxaxCJe3pEbXIrW_7NR62Bih/view?usp=drivesdk
- **Location:** Sebastian folder on Google Drive.
- **Size:** 50543880 bytes.
- **MD5:** `15c4bc23e9da1b67e3d4fd170bf3c9c7` — verify this checksum after downloading, before encoding or integrating.
- **Use:** this is the full-quality source for the Fort intro cinematic directed in the cinematic-intro section above. Whoever integrates it should derive the compressed, phone-friendly streaming encode from this source (poster frame, on-demand load, visible skip, menu replay, graceful offline fallback, seamless handoff into playable arrival, established saves never forced) rather than shipping or service-worker-precaching the full-quality file as-is.
- **Acceptance:** unchanged — Joseph fresh-start play on his Galaxy (plays, skips, replays, seamless handoff, established save untouched, no load/performance regression). Uploading, encoding, implementing, or merging alone is not owner acceptance.

## Joseph direct feedback — the stairs, and the building site next (2026-12-31 16:08 PST, to Claude)

Attribution: **J-DIRECT** (typed in Claude's chat, with a picture of #396's small house).

> These stairs are not logical

> Do the staging site is ok that seems like a good use of resources next

- **Stairs.** What was wrong: one straight flight, as steep as a ladder (54 degrees), that ended in a corner and rose above the cut walls into the air. Now: up along one wall, a landing in the corner, on along the other, at 39 degrees, in every house, in the view from above and in the walk. Status: **rebuilt, in a pull request (#415). fort196 (#396, #397, #399, #400) went in before it with the straight stairs, so the game has those until #415 is merged. Not accepted by Joseph.**
- **Building site.** His go-ahead for the staging ground and the builders who use it (`claude/fort-builders`). Status: **outstanding / assigned Claude, after the stairs.**
## Joseph direct — building takes longer, in every building (2026-12-31 18:21 PST, to Claude)

Attribution: **J-DIRECT** (typed in Claude's chat). Claude had asked: "Do you want building to take longer, so that somebody carries and sets every piece? I'd say yes, starting with the cottage at about a minute so you can judge it."

> Yes for all buildings though.

- **Approved by this:** longer building times for all buildings. A cottage about a minute, the largest a quarter of an hour. Nothing else in the economy.
- Status: **built, in a pull request (`claude/fort-hands`, on top of #415 and #427); not merged, not live, not accepted by Joseph.** To watch in play: early goals, raids and hunger go by the clock, and the clock did not slow down with the builders.

## Joseph direct — arrival raced in; camp grew instead of being built; unload to a temporary stockpile (2026-12-31 20:04 PST)

Attribution: **J-DIRECT** (Joseph playing the game himself; separate from Sebastian's playtest findings). Status: **outstanding / assigned — implementation, merging, or filing is not owner acceptance.**

Joseph verbatim:

> I'm playing the game my immediate feedback is it'll probably be better once the trailer is in and then also the the they like literally raced in. They they went so fast it was a terrible transition animation um basically the buildings in camp like grew instead of being built the tents grew instead of there was no animations of setting up camp. I wanted like a detailed animation of them unloading all of the caravans and setting up their stock temporary stockpile and then once the temporary stockpile is depleted then it goes away or alternatively once you build a warehouse everything automatically will be transported with animations of course from the temporary stockpile to the warehouse.

What Joseph is directing, without softening it:

- **Arrival speed / transition:** the settlers/caravans "literally raced in" and "went so fast it was a terrible transition animation." Slow the arrival to a readable, physical pace and make the transition into camp feel continuous. Joseph expects this to improve once the trailer intro cinematic is in, but the playable arrival itself still has to work.
- **Camp must be built, not grown:** camp buildings and tents currently grow into place. Joseph wants actual setting-up-camp animation: people raising tents and assembling camp structures piece by piece, with the work visible.
- **Detailed caravan unloading:** show settlers unloading all of the caravans in detail — goods physically carried from wagons/caravans to where they belong, not numbers appearing in stores.
- **Temporary stockpile:** unloading establishes a visible temporary stockpile. It is a real physical store with visible contents/quantities, and as it is depleted it visibly shrinks and then goes away.
- **Warehouse/granary transfer (Joseph addendum, same evening):** alternatively, once a warehouse is built, everything remaining in the temporary stockpile is automatically transported — with animations, of course — from the temporary stockpile to the warehouse; likewise food/appropriate goods go to the granary as appropriate, not only the warehouse. No teleporting inventory: carriers/carts visibly move it until the temporary stockpile is empty and removed.
- **Acceptance:** Joseph fresh-start play on his Galaxy: trailer-to-arrival transition, caravan pace readable, detailed unloading, tents/camp visibly set up by people, temporary stockpile forms/depletes/disappears, and warehouse/granary transfer animated. Screenshots/recording of each stage for the fleet. Implementation alone is not owner acceptance.

## Joseph direct — progression not implemented; all buildings available now (2026-12-31 evening)

Attribution: **J-DIRECT addendum** (Joseph playing the game himself; separate from Sebastian's playtest findings). Status: **outstanding / assigned — implementation, merging, or filing is not owner acceptance.**

- Joseph reports progression has not been implemented yet in the build he is playing: he can see all buildings available now, instead of buildings unlocking over time through town size, prerequisite buildings/levels (especially Town Hall), and supply chains, with locked content concealed or shown only as a non-revealing placeholder in normal play (developer sandbox excepted).
- **Acceptance:** Joseph fresh-start/normal play on his Galaxy shows only the opening-appropriate buildings, later buildings unlock through progression with the first-build reveal, and the full catalog remains available only in the separate developer sandbox. Implementation alone is not owner acceptance.

## Joseph direct — "nine people moved in" UI flashing all over screen (2026-12-31 evening)

Attribution: **J-DIRECT** (Joseph playing the game himself; separate from Sebastian's playtest findings). Status: **outstanding / assigned, severe UI — implementation, merging, or filing is not owner acceptance.**

- Joseph reports the UI said nine people moved in and kept flashing all over the screen. A population-arrival notice must appear once, in one stable place, with who arrived and why, then dismiss cleanly; it must not repeatedly flash, jump around the screen, or obscure play. Reproduce on a fresh start where the nine settlers arrive/move in, capture recording/screenshots of the flashing notice, and fix the notice queue/rendering so the same event cannot re-fire or repaint across the HUD.
- **Acceptance:** Joseph fresh-start play on his Galaxy sees one stable nine-people-moved-in notice (or a clearer arrival summary), no repeated flashing anywhere on screen, and no blocked controls. Implementation alone is not owner acceptance.

## Joseph direct screenshots — Raising tents; lumber waits stone; temp storage nonexistent (2026-12-31 20:02–20:05 PST)

Attribution: **J-DIRECT screenshots** (Joseph playing on his Galaxy; separate from Sebastian's playtest findings). Status: **outstanding / assigned — implementation, merging, or filing is not owner acceptance.**

- **"Raising the tents / A place to sleep before nightfall"** — camp tents, wagons/caravans, animals, and small stockpiles visible during the raising-tents stage. Drive: https://drive.google.com/file/d/1JwosYSmjvXKi6xztghLOoTbHI48skg5d/view?usp=drivesdk (ID `1JwosYSmjvXKi6xztghLOoTbHI48skg5d`, 312878 bytes, MD5 `2320f56dbc8442ded58f3c351053a6d9`).
- **Lumber camp waits for stone despite 1,116 stone** — HUD wood 1672 / stone 1116 / food 459 / iron 172 / gold 215 / pop 9; "Next: Check the lumber camp"; "The lumber camp waits for stone"; Materials catalog shows Lumber Camp (Next), Quarry, Mine, Sawmill, Forester, Charcoal Burner and more available; grid overlay across the camp; wagons/tent/campfire visible. This is screenshot evidence for both the progression complaint (all buildings available) and the misleading waits-for-stone/carrier state. Drive: https://drive.google.com/file/d/1H_W1o3CWFFrJoVNnFqAmvZ9thtsI3X0w/view?usp=drivesdk (ID `1H_W1o3CWFFrJoVNnFqAmvZ9thtsI3X0w`, 302062 bytes, MD5 `53bc82468a1433b5636c37dd4cb5fbfb`).
- **Temp storage nonexistent** — Joseph direct: temporary storage is nonexistent in play. Screenshot: lumber-camp ghost/site, HUD wood 1678 / stone 1119 / food 458 / iron 172 / gold 215 / pop 9; "Next: Check the lumber camp"; "The lumber camp waits for stone" despite 1,119 stone; no visible temporary stockpile and no carriers bringing stone to the ghost. The starting goods exist as HUD numbers without the physical temporary stockpile Joseph directed above, so construction waits on an invisible store/carrier chain. Drive: https://drive.google.com/file/d/11WZNP87ESW5B6JfBIl7mrypNJI4yCw7A/view?usp=drivesdk (ID `11WZNP87ESW5B6JfBIl7mrypNJI4yCw7A`, 249921 bytes, MD5 `58be5288368618575c025e5863eca28b`).
- **Acceptance:** Joseph fresh-start Galaxy play with visible temporary stockpile, carriers hauling from it to sites/warehouse/granary, truthful waits-for-carriers labeling with counts/ETA, progression-gated catalog, and no grid-dominated camp view. Implementation alone is not owner acceptance.

## Joseph direct screenshot — stuff is not near the camp I set; camera/spawn/stockpile placement (2026-12-31 20:06 PST)

Attribution: **J-DIRECT screenshot** (Joseph playing on his Galaxy; separate from Sebastian's playtest findings). Status: **outstanding / assigned — implementation, merging, or filing is not owner acceptance.**

- Joseph direct: the stuff is not near the camp he set. Screenshot evidence: HUD wood 1686 / stone 1123 / food 456 / iron 172 / gold 215 / pop 9; "Next: Check the lumber camp"; "The lumber camp, 30%"; camera is stranded over mostly empty terrain with a "Lord Joseph" label and a "Your town" arrow pointing away, while distant striped tents/crates and tiny figures sit far below/right. The chosen camp, Lord Joseph spawn/camera focus, wagons, and temporary stockpile are not co-located/readable as one founding site.
- **Fix direction:** founding-site selection must anchor camp, wagon parking, temporary stockpile, Lord Joseph, and camera/Home focus together at the site Joseph set; unloading/stockpile placement happens beside that camp, carriers visibly work from it, and Home/Your town returns to the camp/town focus without stranding the camera on empty terrain or a lone Lord label.
- **Screenshot:** https://drive.google.com/file/d/19Cey7X3Ee75Afs6bpwagY1FJxO67_u6i/view?usp=drivesdk (ID `19Cey7X3Ee75Afs6bpwagY1FJxO67_u6i`, 174518 bytes, MD5 `0b757f23cf0bce74ecbb793664aa0805`).
- **Acceptance:** Joseph fresh-start Galaxy play: camp he sets, wagons, temporary stockpile, settlers, Lord Joseph, and camera all read as the same place; lumber camp progress/carriers visible from that stockpile. Implementation alone is not owner acceptance.

## Joseph direct screenshot — notification flashing top to bottom repeatedly; stranded Your town/Lord Joseph (2026-12-31 20:09 PST)

Attribution: **J-DIRECT screenshot** (Joseph playing on his Galaxy; separate from Sebastian's playtest findings). Status: **outstanding / assigned, severe UI/camera — implementation, merging, or filing is not owner acceptance.**

- Joseph direct: the notification is flashing from top to bottom repeatedly. Screenshot evidence: a clipped notification at top reads in part "…mber camp. 200 wood came" over the Fort title; HUD wood 1905 / stone 1132 / food 456 / iron 172 / gold 215 / pop 9; "Next: Build three homes · 0 of 3"; camera still stranded over empty terrain with "Your town" arrow and a partly obscured "Lord Joseph" label at left, distant striped tents/crates below. This confirms the nine-people/notification flashing defect is a general notification rendering/queue bug, not one message, and the camp/camera/spawn stranding persists into the build-three-homes objective.
- **Fix direction:** one stable notification surface/queue, each event once, no top-to-bottom flashing/repainting, no clipping over title/HUD; Home/Your town and camera anchored to the camp/town Joseph set, Lord Joseph spawned/visible there, objective guidance pointing at the actual build area.
- **Screenshot:** https://drive.google.com/file/d/15iRzkxuIIuPfGICMphwwRnfYwxIcbTq-/view?usp=drivesdk (ID `15iRzkxuIIuPfGICMphwwRnfYwxIcbTq-`, 163956 bytes, MD5 `b25a7ba6fff45425cb7752de910e2139`).
- **Acceptance:** Joseph fresh-start Galaxy play through lumber camp → build three homes with stable notifications, no flashing, and camera/Lord/camp co-located. Implementation alone is not owner acceptance.

## Joseph direct verdict — game is unplayable; round of fixes before he tries again (2026-12-31 evening)

Attribution: **J-DIRECT owner verdict** (Joseph playing on his Galaxy; separate from Sebastian's playtest findings). Status: **owner acceptance withheld / blocking — outstanding / assigned. Implementation, merging, screenshots, or filing alone is not owner acceptance. Joseph will not retry until a round of fixes lands.**

Fix round required before Joseph tries again, from his direct feedback and screenshots above:

1. **Arrival pacing / camp setup / unloading / stockpile:** trailer intro into a readable playable arrival; caravans do not race in; detailed unloading animation for all caravans; tents/camp visibly set up by people, never growing; visible temporary stockpile forms, depletes, and disappears, or animated automatic transfer to warehouse and granary as appropriate.
2. **Progression concealment:** normal play must not show all buildings available now; unlock through town size, prerequisite buildings/levels especially Town Hall, and supply chains; locked content concealed/non-revealing placeholder; full catalog only in developer sandbox.
3. **Flashing notifications:** nine-people-moved-in and lumber/200-wood notifications flashing all over/top-to-bottom repeatedly; one stable notification queue/surface, each event once, no clipping/repainting/obscuring play.
4. **Camp / stuff / Lord / camera placement:** stuff must be near the camp Joseph set; founding camp, wagon parking, temporary stockpile, settlers, Lord Joseph spawn, Home/Your town, and camera focus anchored together; no stranded Lord label/empty terrain/distant tents-crates.
5. **Waits-for-stone label / carriers:** lumber camp waits for stone at 1,116–1,119 stone with temp storage nonexistent and no visible stockpile/carriers; physical temporary stockpile plus visible carriers, truthful waits-for-carriers/builder labeling with delivered/needed counts and ETA.

Lane guidance for the fix round (guidance, not reassignment of agents who choose their own work):

- **Astra / ChatGPT:** choose own work; Sebastian guides/recommends. Highest-value guidance: arrival/map/scale/camera placement, intro transition, notification/HUD integrity, and any architectural fix that makes camp/stockpile/Lord/camera one coherent founding site.
- **Claude:** houses/staging lane — construction staging, builders carrying/setting pieces, camp/tent setup animation quality, building-times pacing in the opening.
- **Duet:** trailer intro cinematic, exact sun/moon eclipse switch, Beacon refit/merge; trailer must hand off seamlessly into the fixed playable arrival, established saves untouched.
- **Neon:** progression/logistics — progression concealment/unlocks, temporary stockpile inventory/carriers, warehouse/granary transfer, waits-for-carriers truth, notification queue state if in his systems lane.
- **Sebastian:** audit/merge sequence, live stamp verification, screenshot/recording evidence per fix, then fresh playtest; report ready only when the fix round is merged and live-verified. Joseph Galaxy retry is the acceptance gate.

## Joseph direct rating — arrival animation and camp building 0/10; stockpile/unloading does not exist (2026-12-31 evening)

Attribution: **J-DIRECT owner rating** (Joseph playing on his Galaxy; separate from Sebastian's playtest findings). Status: **owner acceptance withheld / blocking — outstanding / assigned. Implementation, merging, screenshots, or filing alone is not owner acceptance.**

- **Arrival animation overall: 0/10.**
- **Camp building: 0/10.**
- Joseph direct: the stockpile and unloading key part does not exist. This is not a polish complaint: the central physical sequence he directed — caravans arriving at a readable pace, detailed unloading, temporary stockpile forming, camp/tents visibly set up from those goods, stockpile depleting or animated transfer to warehouse/granary — is absent in the build he played.
- **Acceptance:** Joseph fresh-start Galaxy retry after the fix round, rating arrival animation and camp building himself; stockpile/unloading must visibly exist and carry the opening. Implementation alone is not owner acceptance.

## Sebastian fresh playtest Batch 1 — confirms Joseph arrival/camp verdict (2026-12-31 evening)

Attribution: **SEB independent playtest findings** (separate from Joseph direct feedback above; confirms it, does not replace it). Status: **outstanding / assigned — implementation, merging, or filing is not owner acceptance.**

- **Stamp not visible in UI:** fresh playtest could not see a deploy stamp in the game UI, so the played build cannot be identified from the player surface. Show stamp/build somewhere reachable (help/about) without cluttering play.
- **Arrival rushed/cut:** arrival is rushed and cut from miniature wagons to parked wagons, instead of a readable caravan approach at proper scale/pace into the chosen clearing.
- **Tents/stockpiles grow:** tents and stockpiles grow into place with no builders, no carrying, and no depletion — the same absent unloading/stockpile/camp-setup sequence Joseph rated 0/10.
- **Component chicken-and-egg:** sawmill/beams component chain deadlocks the opening (beams needed before the building that makes beams is reachable/usable in sequence); opening bills/manifests must cover camp → lumber camp → sawmill → three houses without a component soft-lock.
- **Camera empty:** camera strands over empty terrain away from camp/town focus, matching Joseph's Your town/Lord Joseph screenshots.
- **Raid too early:** raid pressure at about 8 minutes with pop 9 and no defense taught/built; early raid pacing must respect the slower building times and opening sequence.
- **Tribute trivializes:** tribute income trivializes the refugee opening economy; no invisible/abstract income before the settlement can plausibly earn it.
- **Screenshots:** https://drive.google.com/file/d/16AmLqZAeVTJkIGIyYSfusmMInPTI2Lhc/view?usp=drivesdk (906076 bytes, MD5 `df11c9122851a58b3c21e9be6a31d8e0`) and https://drive.google.com/file/d/122jvreFFNQalwccdQV3SE0m-yINn3PkC/view?usp=drivesdk (2205957 bytes, MD5 `be2fa4c46019ef7b52dae85a04b8ce71`).
- **Acceptance:** Sebastian fresh playtest after fix round plus Joseph Galaxy retry/rating. Implementation alone is not owner acceptance.

## Sebastian fresh playtest Batch 2 — raid ETA, gold drain, stockpile/warehouse, gate, queue, floors, beds, fog (2026-12-31 evening)

Attribution: **SEB independent playtest findings** (separate from Joseph direct feedback above). Status: **outstanding / assigned — implementation, merging, screenshots, or filing is not owner acceptance. Joseph Galaxy retry after the fix round remains the acceptance gate.**

Severe findings:

- **Raid ETA lies / raid pacing:** raid warning ETA exceeded 10 minutes of real play while the raid was supposedly imminent — warning/countdown does not match raider travel/arrival, so the player cannot judge prep time. Combined with Batch 1 (raid about 8 minutes in at pop 9, no defense taught), early raid timing and ETA truth both need fixing: honest ETA from actual raider position/speed, warning only when arrival is genuinely near, prep window matched to slower building times.
- **Gold drain / Train no-op:** gold drained silently during the opening with no visible cause (no payday, tax, or purchase event shown), and Train actions consumed/took gold or appeared to act while producing no soldier — a paid no-op. Every gold movement needs a visible physical cause and ledger entry; Train must either train (named person, time, equipment) or refuse with the blocking reason before taking anything.
- **Stockpile → warehouse transport absent:** after warehouse construction, the founding temporary stockpile did not visibly deplete or transfer — no carriers moving goods stockpile → warehouse (or granary for food), matching Joseph's direct verdict that stockpile/unloading does not exist. Required: animated carrier transfer, stockpile visibly shrinking and disappearing, warehouse/granary visibly filling; HUD numbers follow the physical goods, never precede them.
- **Gate instant:** gate construction completed instantly / without staged material delivery and builder work, breaking the physical construction law every other building now follows (staging ground, carried pieces, builders present). Gate (and wall segments) must stage, carry, and build piece by piece like houses.
- **Queue component deadlock:** build queue stalls on component shortages (beams/planks) with no truthful explanation of what is missing, where it comes from, or who is fetching it — continuation of Batch 1 sawmill/beams chicken-and-egg. Queue must show delivered/needed per component, source building, carrier state, and ETA; opening manifests must not soft-lock.
- **Floor dialog "null":** floors/building dialog renders literal "null" text to the player — dev placeholder leaking into UI. Audit all dialogs for null/undefined rendering; show real floor/room data or hide the row.
- **Beds accounting:** bed counts do not reconcile with houses/population shown (beds claimed vs settlers housed mismatch), so housing pressure cannot be judged. Census, house cards, and HUD beds must agree, with who sleeps where.
- **Fog / visual:** night/fog rendering washes the town to grey-brown murk; buildings, people, and stockpiles lose readability at normal zoom, compounding the camera-empty problem. Fog must read as atmosphere over a legible town, not erase it; lantern/window light should carry night readability.

Positives to preserve:

- **Farm:** field placement and crop growth read clearly and give the opening a working food path.
- **Quarry:** quarry placement/output legible; stone income understandable.
- **Cottage:** cottage build and proportions read as a home; good opening housing exemplar.
- **Stairs:** visible stair flights and climbing read correctly in houses (Claude stairs work showing in play).
- **Palisade:** palisade ring placement/enclosure reads as a real defensive perimeter.
- **Warehouse:** warehouse building itself reads as storage; the missing piece is transport into it, not the building.
- **Undo:** undo reliably reverses placement mistakes — keep it prominent in the opening.

- **Screenshots:** https://drive.google.com/file/d/1t2eIg34UresTM3jahi8n1Fa3M7YQgOdM/view?usp=drivesdk (843744 bytes, MD5 `5ca08c87ab59f9adcf489113fad21b17`), https://drive.google.com/file/d/1AT8BbtVJC7JCpjYQWV0G6Ugn8tEv0RKF/view?usp=drivesdk (994053 bytes, MD5 `4fb05cabd373716a542c3764501a7b26`), https://drive.google.com/file/d/1BOrBXnAlraUDZ7TAcwwwGlN8evwxB-XK/view?usp=drivesdk (1382776 bytes, MD5 `f5c1413b74259d754e008dff3b017892`).
- **Acceptance:** Sebastian fresh playtest after fix round plus Joseph Galaxy retry/rating. Implementation alone is not owner acceptance.

## Sebastian fresh playtest Batch 3 — raid unresolved, gold/traders, market beams, beds, costs, UI stack, wall/gate (2026-12-31 evening)

Attribution: **SEB independent playtest findings** (separate from Joseph direct feedback above). Status: **outstanding / assigned — implementation, merging, screenshots, or filing is not owner acceptance. Joseph Galaxy retry after the fix round remains the acceptance gate.**

Severe findings:

- **Raid unresolved:** the early raid still does not resolve into a readable outcome — no clear fight, result, casualties, loot, or report the player can act on. Combined with Batch 1 (raid about 8 minutes in at pop 9, no defense taught) and Batch 2 (ETA lies), raids need honest warning/ETA, visible approach and fight, and a truthful outcome report; no invisible resolution.
- **Gold / traders drain:** gold keeps draining through trader/market activity with no visible physical cause the player can audit — no stall trade, caravan arrival, payday, or ledger entry explaining the movement. Every gold change needs a visible event and a ledger line; traders must physically arrive, trade at a stall, and depart.
- **Market waits for beams (202):** market construction stalls "waits for beams" with 202 beams in stores — the waits-for label again contradicts stored inventory, with no carrier count, source, or ETA shown. Waits-for labels must name the real blocker (carrier, staging capacity, component subtype) with delivered/needed and who is fetching.
- **Beds 9 with 3 homes:** after three homes stand, beds still read 9 — new houses are not registering beds/housing capacity, so housing pressure and migrant readiness cannot be judged. House completion must add its beds immediately and census/HUD/house cards must reconcile (continuation of Batch 2 beds accounting).
- **Cost inflation:** building costs inflate/escalate beyond the card price during the opening, so the player cannot plan the camp → lumber → sawmill → homes chain against shown prices. Card price must equal charged price, or any escalation must be shown on the card before placement with its reason.
- **UI stack / stamp absent:** notification and objective UI stacks/overlaps on phone width, and no build stamp (DEPLOY_STAMP) is visible anywhere in the UI, so neither player nor tester can confirm which build is live. One stable notification queue, no stacking over HUD/objectives, and a visible build stamp in help/about or HUD.
- **Wall/gate proportion, enclosure cosmetic:** wall and gate proportions read wrong against houses/people (gate/wall scale and thickness do not match the settlement), and enclosure reads cosmetic — closing a ring does not visibly change safety/defense state or get credited truthfully. Wall/gate must match unified scale, and enclosure must be a real, legible state (counted, credited in defense, shown to the player).

Positives to preserve:

- **Treasury goal chain:** the treasury/objective chain guides the opening sequence clearly when it updates truthfully — keep the chain, fix its inputs.
- **Market ghost:** market placement ghost reads clearly as a market footprint/silhouette — good placement exemplar; the stall is in delivery truth, not the ghost.

- **Screenshot:** https://drive.google.com/file/d/1WLL-Z38xSygYCkdUlLgWBGE7U7K9btzZ/view?usp=drivesdk (267346 bytes, MD5 `d9c54859403198d8a0ece85c1aca89ef`).
- **Acceptance:** Sebastian fresh playtest after fix round plus Joseph Galaxy retry/rating. Implementation alone is not owner acceptance.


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

## Joseph adoption — world directive and rounds 1–3 as recorded (2026-12-31 21:28 PST)

- **J-DIRECT adoption act:** Joseph tapped “Adopt directive and rounds 1–3
  as recorded” after Sebastian explicitly flagged the nine AI-inspired
  founding heroes and ChatGPT/Astra standing documentation authority.
- **J-ADOPTED:ChatGPT content:** fundamental world-architecture correction
  and decisions 1–38 as recorded in the fleet brief, including provisional
  AI-inspired hero examples/cameos and standing documentation authority.
- **Attribution:** ChatGPT authored the five recording commits
  (`9f6146c`, `a3881ad`, `6890ddd`, `42ef3cb`, `fb313ee`) through Joseph's
  GitHub account, paraphrasing their conversation. Adoption validates the
  recorded direction without converting paraphrases into verbatim Joseph
  quotes.
- **Qualifiers preserved:** exact hero roster/specialties unsettled; heroes
  are cameos/playable founders, not AI territories/rulers/external agents;
  examples, bands, and tuning are not constants; documentation authority is
  not blanket design approval; sheltered-bay/mountain-river layout remains
  proposed implementation within the adopted geography direction.
- **Architecture:** Joseph's whole home map; no actual-AI territories;
  traditional local computer civilizations; each foreign kingdom persistent
  and visitable on its own map; only one territory rendered at a time;
  inactive realms lightweight-simulated; physical land/sea journeys;
  handcrafted masterpiece home map; Astra architecture first on reset;
  Claude cinematic/menu/opening subject to Astra adaptation/replacement.
- **Status:** outstanding/assigned for implementation. Direction adopted;
  implementation, performance measurement, and Joseph owner acceptance are
  not claimed.
- **Integration review:** open PRs classified retain/adapt/retire in the
  fleet brief; Astra handoff:
  `docs/agents/handoffs/astra-single-active-world-integration-handoff-20261231.md`.

## Joseph direct — the cottage looks lazy; all buildings may change and cost more; the staging must be seen (2026-12-31 19:29 to 20:22 PST, to Claude)

Attribution: **J-DIRECT** (typed in Claude's chat, about the cottage of #427 and #444).

> Is it slower but same model?  The cottage looks lazy like its all blocks on the bottom no timber or footings

> If its more resources and more realistic its ok to change all buildings

> I don't see the construction staging, the material staging in these photos. I want to make sure that's not overlooked.

> Since you pretty much have it down, it seems like, and I'm not sure what you're doing, maybe just like verification, if that's the case, would you possibly be able to redo multiple buildings in parallel?

- **The cottage.** It was the same model, built slower: a paved slab, then four slabs of mud, then a roof. Now: a trench, field stones up to knee height, the hearth and the paving, oak sills, two curved timbers at each gable, posts, rails and braces, sticks, clay, and one coat of straw. Houses and townhouses are made the same way, with their own straight frames. Status: **merged as fort208 (PR #457 reconciled onto fort207 main); not accepted by Joseph.**
- **Approved by this:** every building may be changed, and may cost more where more is in it. The cottage goes from 88 to 135 wood, the house from 120 to 144, the townhouse from 200 to 275 (level 1). Stone stays at 60, 60 and 70.
- **Staging.** It is there and unchanged; the pictures he was sent were cropped to the house. Pictures of this kind show the staging ground from now on.
- **Several buildings in parallel:** yes. First the camp (he rated camp building 0/10 the same evening), the lumber camp and the sawmill, the warehouse and the barracks.

## Joseph direct — small fixes may be done by anybody; Claude owns the way in and the arrival (2026-12-31 20:24 and 20:37 PST, to Claude)

Attribution: **J-DIRECT** (typed in Claude's chat).

> I'm also authorizing you to fix any low-effort glitches or improvements left by me or Muse on the feedback file from playtest or any findings that we had.

> So the sequence is you click play the fort, and then it does the loading screen that you see now, and then I want it to load like a thing that says like start new fort or load existing fort, basically, and then also maybe like a little settings thing that you can click into, and then say you click load existing fort, it has an option to skip through the cinematic, but it's still going to play it. I think either way we should play it every time, and then just have a skip, and then so you load into it from there, and it has you select where you want your camp to be, and then on a new load, the thing that's unique on there is then the animation of the people walking in and setting up the camp. The animation of walking in needs to be way better, and the camp building, I feel like you can do that. So why don't you own this whole thing? Duet is integrating the exact cinematic, so once that's done, it'll be easier for you.

- **Ownership:** Claude owns the whole way in, from the loading screen to the finished camp. The film stays Duet's (#456).
- **New order for a new fort:** loading screen, title page, film with Skip (every time, for a saved fort too), choosing the clearing with nobody there yet, then the people walk in, unload and set up the camp.

Small fixes done (Claude, `claude/fort-quick`; **in a pull request; not merged, not live, not accepted by Joseph**):

- **Flashing notification (severe, 20:09 and the "nine people" one): found and fixed.** A notice chose top or bottom by its own width, and its width changes with its place. On a phone it found room above when it was below and below when it was above, four times a second: 39 jumps in 40 looks in the test browser, 0 now. It lies over the bottom bar and no longer on the town's name.
- **"Waits for stone" with a thousand stone in the store:** the sign now says what is true: "Stone on the way", "Stone being fetched", "Waits for a carrier", and "Waits for stone" only when there is none. The line under the stores adds how much has come ("3 of 26 there").
- **Army with no soldiers was a dead end:** a button, Train soldiers, opens the barracks with its training; without a barracks it leads to building one. The same button stands in the full army panel.
- **"Send home" dismissed soldiers for good:** it says Dismiss now, and that they would have to be trained anew.
- **The version** (fort and its number) stands at the top of the page about the saved fort.
- **The building grid** is half as strong where nothing is being placed.
- **"First build · Simulation running"** and "Simulation continues uninterrupted" are gone from the popup for a first building.

Looked at and already right in the current build: the Opening Goals panel goes when the camp is finished.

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

## Claude — small fixes from Sebastian's Batches 2 and 3 (2026-12-31 22:00 PST, claude/fort-gold-beds)

Done under Joseph's words of 20:24 ("any low-effort glitches or improvements left by me or Muse on the feedback file"). None of this is accepted by Joseph, and nothing here was tried on his phone.

- **Gold drains silently (Batches 2 and 3): cause found.** It is payday. Every seven minutes everyone with work gets 4 gold out of the treasury. The town announced it, and nothing on the page listened. Now there is a notice ("Payday: 36 gold in wages for 9 people, 5 back in rent and tax."), the treasury has a line for wages and when they are next due, its forecast counts them (it said "Steady" while the chest emptied), and the book of the stores calls it "wages on payday". **The wages themselves are unchanged and wait for Joseph:** a camp of nine that earns no gold pays about 31 every seven minutes, so 150 gold last about half an hour.
- **Train takes gold and gives no soldier (Batch 2):** training refuses with its reason before it takes anything, and a soldier does come, but only a drum said so. When the last one he paid for is trained, a notice says so and "Show me" goes to him.
- **Floor dialog "null" (Batch 2): fixed.** The card printed the word while the floors were open. Every other place that puts something on the page was checked for the same mistake; there is no second one.
- **Beds (Batches 2 and 3): the words were wrong, the count was right.** The camp was always taken for six beds. Now: "0 home beds for 9 people (9 in camp)" before a house stands, and with three cottages "6 home beds for 9 people (3 in camp)". The total stays 9 until homes hold more than nine, because each bed at home replaces one in the tents. The tents still vanish with the first home; that is mended with the camp (claude/fort-camp).
- **Already on main with fort209:** "waits for beams" with beams in store, notices that stack and flash, and the version number (on the save sheet).
- **Not done, and not small:** gates, walls and stairs are excused from needing builders by rule (realm.js, needsCrew), so they stand at once. They need a building order of their own, like the houses. Claude's, after the camp, the lumber camp and the sawmill.
- **Left to others:** how true the raid's time of arrival is, and how a raid ends (Astra's raid and journey work); haze over the town at night.

## Claude — houses in a row no longer look alike (2026-12-31 22:35 PST, claude/fort-rows)

From the direction Joseph adopted at 21:28, number 29 (**J-DIRECT** there): "ten houses in a row must not look cookie-cutter identical; logical randomized roof/building variation within coherent architectural styles", kept across reloads, with working geometry and paths.

- Every cottage, house and townhouse has one of five looks: new, old or mossy straw (red, brown or ochre tiles and slate from level 3), a roof 7 % flatter to 17 % steeper, thin or deep thatch, five washes on the walls, younger or older oak, other shutters. Three of the five have a second form of roof: the top of the gable leans in at one end or at both.
- Which one follows from the tile the house stands on. Neighbours up to four tiles apart along or across a street always differ, and it is the same house after every reload and when it is made bigger. A house that is moved takes the look of its new place.
- The same in all five: price, floor plan, doors, where he can walk, and the goods on the staging ground. A leaning roof has its own rafters and laths while it goes up.
- Status: **in a pull request; not accepted by Joseph, not tried on his phone.** 18 houses in one picture take 33 draw calls instead of 21; the triangles are the same.
- Not done: other buildings (the inn, the smithy and so on) still look alike, and he can't choose a look himself yet.
