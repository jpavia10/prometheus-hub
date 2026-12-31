# Astra — Updated Fort Direction and Redesign Brief (2026-12-31)

## Read this first

Joseph wants Astra back at work now, in parallel with Neon integration, because the Fort's visual and spatial foundation has changed direction. This brief supersedes any older assumption that the Fort is mainly an isometric town with interiors, AI towns on one map, abstract resource income, or disconnected simulation menus.

Astra still chooses his own work. Sebastian's recommendation is the dependency chain only Astra can unblock:

1. **Scale verdict** for buildings, NPCs, tiles, doors, ceilings, stairs, furniture, orientation, and layout as one system.
2. **Exemplar inn/tavern** rebuilt end to end to that verdict.
3. **Beacon hooks** for planned raid approach and sighting, against the authoritative raid system.
4. **Lord Joseph model upgrade**, recognizable at close zoom with correct head/neck proportions.

Do not wait for Neon to finish. Do not collide with Neon engineering files. Check current `main` and open PRs before starting and again before pushing; the integration queue is moving quickly.

Attribution rule used throughout:

- **Joseph decision** means Joseph directed or explicitly approved it.
- **Sebastian finding/proposal** means playtest evidence, audit judgment, or a delegated design model. It is not Joseph approval.
- **Neon claim/status** means delivered code or a handoff claim, separated below into merged, contract-only, wired-but-unverified, and blocked.

Implementation, merging, deployment, and green tests are not owner acceptance. Joseph accepts on his Galaxy after close/reopen and actual play.

## Joseph's visual standard

Joseph, 2026-12-30:

> "You need to start adding visual criticism and analyzing things like I would like have a higher level of standard so if animation looks cheesy or lazy or if you see any frames where the person is jumpy or something like that or a building seems off in some sort of proportion or it's lacking texture and depth stuff like that. We need to add more detailed layers of criticism"

> "And we need to figure out if we need to alter some in some way we could alter the scale whether that is increasing the size of buildings or the orientation or layout or scale or something of a building or or the NPCs themselves or the tiles or a combination just tweaking even if it means needing to redo a whole building for example because if we need to redo the whole building it's just an opportunity to improve also. It may be a temporary setback but the reason I bring this up is because when first person was inadvertently added to the game it increased the level of complexity for the development of each building. If I just have an isometric it's a lot easier. But I'm going in and actually bring a NPC that I control and move it makes it so that it needs to feel like entering a game and world of, I mean entering an inn on World of Warcraft basically."

> "So you realize that that is pretty dramatic change and that may require Astra to lead but I need this this detailed understanding conveyed to them I don't want it to be lazily drawn up. If you need to I don't know how you're doing this but if you are in any way feeling like you're not capable some of my quotes should be relayed verbatim."

Joseph also directed that visual criticism be extra critical because he is frustrated with current quality, that optimization is a budget for improvement rather than a reason to stop, and that placeholder-grade work be redone rather than defended. Priorities remain approximately 45% visual/immersion, 30% interaction/usability, 15% cohesion, 10% engineering.

## Core law: everything visual, no pop-in

Joseph decision, 2026-12-30:

> "Everything has to have a visual. Especially when it comes down to resources. Resources cannot and will never pop out of thin air. They either came from extraction production or some sort of off off map to map animation whether that's a caravan or an alien spaceship. I don't care. Whatever it is is it happened, right? That's how it came."

Joseph approved the extension: no invisible income, no abstract research points, no population spawning. Gold enters through visible taxes, trade, tribute, gifts, loot, or payday circulation. Research advances when named people spend time and consume delivered materials on prototypes, books, instruments, tests, and failures. Population grows through births in households or people physically arriving by road, boat, caravan, or migration. UI may summarize after the physical event. Animation may batch to avoid spam, but the physical event happens first.

Design consequence for Astra: buildings need readable yards, staging, stockpiles, doors, service points, work positions, queues, and transport paths. A beautiful facade with invisible production behind it fails the direction.

## Labor, production, storage, and hauling

Joseph decisions:

- No constant resource streams. The player gets something only if someone is doing that task.
- Stone accruing with nobody gathering was a named defect. Early loose-stone gathering exists because there is no quarry yet, but it should be limiting enough that building a quarry matters.
- Starting people haul from base camp to lumber camp, sawmill, and three starting houses; some then branch into lumber/sawmill work.
- Hauling is a real job that boots up automatically when needed. Someone runs production to warehouse and warehouse to construction site.
- Each building has somebody assigned. If that person dies, the building is unassigned until reassigned.
- If a building is out of production or at capacity, its people fall back to idle work such as hauling or gathering loose resources. When the blockage clears, they finish the current trip first, then return.
- Every producing building has visible internal inventory and physical transport to warehouse. Production halts at internal capacity until carriers clear space. Capacity halts at both ends: a full destination cannot accept, and a full producer stops.
- Literal piles, bounded yards, one visible unit with fixed dimensions, footprint before height, literal cart loads, and honest warehouse overflow.
- Wood is split into logs, beams, planks, and firewood as distinct forms.
- Hand caps Joseph specified: stone 2, beams never by hand, planks 4, gold 200. No transport-capacity change without Joseph approval; a 40-unit handcart is not authorized.
- Base food cap 700 stays.
- Idle villagers must not merely stand. They need leisure/idle animation.

Sebastian proposal, not separately locked in every detail: full yard/no carriers means halted, empty means starved, flowing means healthy; stockpiles should show idleness without cheesy UI.

## Opening: refugees, wagons, camp founding

Joseph decisions:

- Starting people are escaping an oppressor and seeking refuge. They gathered resources and brought them.
- The game must not open on people already standing at a camp with supplies on the ground.
- Starting population is however many fit three starting houses without expansions. Current house capacity is three beds each, so the corrected starting population is **9**, not 12.
- They arrive on the number of wagons expected for early hauling. Wagons should be different types/models; new wagons need making.
- Starting resources are physically unloaded into temporary staging near camp. Quantities must be realistic and proportional: if there are a thousand beams, there are a thousand beams.
- They visibly transform what they brought into camp. Camp construction takes real time, never instant. The camp itself needs redoing.
- Only after camp completion: choose lumber-camp location, choose sawmill location, build three houses, then continue. They do not build the lumber camp before founding finishes.
- Hybrid founding approved: player chooses a validated clearing before unloading; show camp footprint, temporary staging, wagon parking, and rough site advantages; provide a suggested default; once confirmed, wagons path there, unload, and visibly build camp. Validation must prevent impossible terrain, inadequate expansion room, and soft-locks.
- Mixed peoples banded together while escaping. Exact proportions were not specified; do not infer a humans-majority ratio.

First playable proof Joseph approved: choose clearing, wagons arrive, unload, build camp, lumber camp, sawmill, three houses, every person and resource visibly accounted for. Deep economy, influence, and king systems build on that proof, not as disconnected menus.

## Oppressor, king, satire guardrails, long arc

Joseph decision:

> "I don't care if this is controversial, but the answer is going to be a medieval play a satirical play on Benjamin Netanyahu."

> "Problem is is it's a fine line between satire and perceived anti-Semitism."

> "I still want the greed, the secret control, the bloodlust, dual loyalty, and collective guilt. But it needs to be more directed towards like the leader, like there's a way to do it."

Joseph approved Sebastian's leader-focused translation with "Yeah, pretty much":

- Greed: leader's personal enrichment, gifts, land, taxes, public resources diverted to himself/court.
- Secret control: backroom bargains, informants, surveillance, propaganda, manipulating factions.
- Bloodlust: willingness to sacrifice soldiers, civilians, and refugees to preserve rule or prolong war.
- Dual loyalty: leader's real loyalty is to himself, family, and patrons, not the people he claims to protect.
- Collective guilt: leader declares whole populations guilty, punishes collectively, and makes subjects share responsibility.

Binding guardrail: satire targets the individual ruler/regime choices, rhetoric, self-preservation, corruption allegations, coalition politics, war decisions, and power machinery. Do not attribute those traits to Jews as a people. Do not use classic antisemitic caricature imagery. Refugees are mixed peoples; the enemy is the man/regime, not an ethnicity or religion. Exact in-game name and likeness explicitness remain Joseph's unresolved call. Current code default after Sebastian correction is `subtle_archetype`; Neon must not silently default to pointed or explicit parody.

Long arc Joseph decisions:

- "The narrative is that we're trying to be more powerful than them."
- "And that's why we're gaining influence."
- "Or trying to gather influence over the other lands like aka the other AIs."
- The king will not bully the player until the settlement reaches a certain point: "Oh, we're starting to notice you out there type shit."
- Staged escalation through rumors, taxes, inspectors, tribute, threats, and force is maybe/eventual, not a hard-locked exact sequence.
- Endgame form remains undecided. Overthrow, recognized independence, and equal/left alone were Sebastian options, not a Joseph ruling.

## Other lands, computer rulers, influence, sinks, outlets

Joseph decisions:

- The game may be cooler focused on one player map. Other lands are separate maps on the same engine, visited by click with zoom-out/zoom-in transition, rather than visible merely by zooming out.
- Neighboring lands are generic built-in computer-AI rulers/opponents. They build, trade, react, ally, resent, and fight from game state and personalities. They do not depend on Joseph's personal fleet AIs being awake or relaying moves.
- Fleet names may remain temporarily as Easter eggs and first ruler alter egos because contributing AIs can have a place. Personality design is deferred; Sebastian examples are not locked. Joseph called Sebastian-as-integrator boring given Sebastian is a transparent alien, while allowing there is a way to do it.
- Keep the existing AI layer during the map redo because useful code exists and can pivot.
- Separate maps allow edge arrivals such as a boat at a harbor or something from mountains/forest, a somewhat larger play space after scale adjustment, and better optimization than spawning all AI bases at once.
- Inter-map mechanics "could be implemented and maybe even more": trade, tribute, diplomacy, raids/defense, rallying/donating troops, offloading the player's city, caravans, expeditions, research expeditions, and paying for upgrades/research/other sinks.
- The underlying need is resource sinks and non-lethal ways to reduce population besides raids.
- Joseph approved emigration, outposts/daughter settlements, mercenary/research expeditions, apprenticeships, pilgrimages, and more: "All of those and more. It could be like how life was like in 1300."
- Influence is "probably a combination." Exact mechanics remain tentative.

Sebastian influence proposal, not locked component by component: different paths by ruler personality; trade/wealth, military protection, research/culture, marriage/diplomacy; caravans, aid, defense, gifts, prestige, trade dependence, and fear; contact to trade to friendly to alliance to protectorate to optional tribute/vassalage; coercion faster but creates resentment, rebellion, and king attention.

## Ratings, progression, unlocks, sandbox

Joseph decisions:

- Defense rating is hidden, roughly 0–1000, with Lord Joseph as baseline. Barracks, trained soldiers, walls, towers, and defensive buildings increase it. It drives raid size/frequency proportionally. Examples around rating 50 producing 5–6 raiders and rating 500 producing 40–50 are examples, not approved constants. High rating does not mean every raid is maximum intensity. Stored wealth attracts raids; 10,000 gold should attract attention.
- Development rating measures total current development: wealth, population, buildings, and building upgrades. It fluctuates with current state rather than accumulating as a lifetime high-water mark. Deleting buildings or losing people lowers it.
- Development is visible diegetically through settlement tier, such as refugee camp, hamlet, village, town, fortified town, city. Exact score/breakdown belongs in town hall/city ledger. Defense remains hidden.
- Town hall is the central age gate. Concrete prerequisites govern unlocks. Development rating measures prominence for traders, gifts, influence, and king attention; it does not replace prerequisites.
- Progression is locked under town size, prerequisite buildings, building levels, especially town-hall level, supply chains, and labor pool. A town of 12 should not build a high-level tailor before sheep/wool or another logical fiber source. Sawmill requires lumber camp from the start, sandbox excepted; imported logs may come later, not in the opening.
- Normal game must not show everything from the start. Later buildings, traders, gifts, events, and king pressure appear over time.
- First completion of a building type triggers an advanced splash/animation with generated graphics, building details, next upgrade cost, then a fade to what it unlocks. Example: lumber camp completes, splash shows it, then sawmill unlocks. It must not pause the simulation; workers begin using the building while the player acknowledges it. Period paper/font treatment is possible, but Joseph did not want design biased too much. Repeat-building smaller notification was a Sebastian proposal.
- Developer sandbox is easily accessible from the menu, uses a separate save, unlocks every building/system, and supports unlimited resources, population spawning, time/season/weather controls, raid/event triggers, research/influence/king controls, and instant-build toggles. Nothing contaminates the normal town or progression.
- Exact thresholds, prerequisites, town-hall levels, development formula/weights, and locked-content display treatment remain undecided. Sebastian recommended completely hidden locked content with vague next-horizon hints; Joseph locked only that he cannot see everything.

## Research, armory, deep economy

Joseph decisions:

- There is a research element and a university/school/academic institution.
- Armory stores equipment/weapons and upgrades unit strength/armor in an Age of Empires style.
- "I just decided I want all buildings to be able to have something to research."
- Research must require something, but not blindly require resources. Gold may pay people; materials need intelligible physical purpose in prototypes, books, instruments, tests, and failures. Exact formula remains tentative.
- The game needs a deep economy: wages, taxes, rents, market prices, and household money circulate.
- Payday is visible and batched once per pay cycle, not animation spam. Workers/paymaster physically move money from treasury to workplaces/homes. Wages leave treasury, household money rises, households spend on food/rent/tools/market goods, and taxes flow back.
- If treasury cannot pay, arrears are visible, morale drops, research slows, specialists may leave, and unrest grows.

## Leisure, wonders, living world

Joseph decisions:

- Idle villagers need idle animations: leisure, strolling, stargazing, children's period play, occasional Easter eggs.
- "We need to fill the void. And almost like rim world style where they're going to do leisure because you know maybe the people get tired of working."
- Leisure creates need for recreation buildings. Detailed needs model was delegated to Sebastian.
- Bigger later buildings like Notre Dame and Colosseum-scale wonders are wanted, with really cool construction animations.
- "Absolutely. Absolutely. I want it to be stage construction with huge resource requirements and staging."
- Construction risk was delegated: "Whatever you determine is appropriate. Whatever we can get away with putting in the game."

Sebastian delegated models: rest/food/recreation/social/faith/comfort needs; work drains and leisure restores; urgent work interrupts while routine work waits for a natural break; overwork causes slower work, mistakes, resentment, illness, refusal, or leaving; forgiving early and scaling with progress. Wonders use multi-season staged construction, scaffolding, cranes/lifting machines, visible crews, specialized workers, physical staging, and prestige/influence payoff. Deterministic core when supplied/staffed; delays from weather, shortages, raids, and worker availability; rare accidents; no random cathedral collapse; partial sections usable where logical. Exact wonder list and recreation list are not locked.

Joseph approved systems scope:

- Seasonal festivals/rituals: harvest feast, winter lights, founding day, weddings, funerals, market days, tournaments, religious holidays, with real food/labor/visitor/morale/community effects and physically arriving visitors.
- Weather/seasons: rain helps crops and muddies roads; drought, storms, snow, heat, floods, fire risk, seasonal labor, clothing/fuel; effects on work, travel, crops, construction, and health; imperfect forecasts from sky/townsfolk rather than perfect UI prophecy.
- Day/night: sleep, meals, shifts, lanterns, night guards, tavern evenings, children home at dark, some torchlit work at lower efficiency/higher risk.
- Infrastructure: desire paths to dirt to gravel to cobblestone; bridges, drainage, wells, aqueducts, sewers later, lanterns, maintenance/wear; neglect causes mud, flooding, disease, slow carts, and dark streets.
- Wildlife/ecology: deer, rabbits, birds, fish, wolves, bears, bees, pests; hunting/fishing; populations deplete and recover; predators threaten livestock; forest/river health affects yields; no infinite nodes.
- Agriculture/livestock: soil fertility, rotation, fallow, manure, irrigation, seed stock, pests, spoilage; breeding; milk, eggs, wool, meat, draft power.
- Health/sanitation: clean water, waste, bathhouse, healers, injuries, disease, quarantine, burial, nutrition variety, childbirth risk, aging/disability; forgiving early, density makes it matter.

## Civic society and 1300 realism

Joseph approved full realism scaled by progress and forgiving at the beginning:

> "All of it, but depending on the progress of the player, it's more forgiving. At the beginning."

Scope includes apprenticeships, pilgrimages, military service, marriage alliances, guilds, church, feudal dues, disease, famine, infant mortality, crime, punishment, and religious persecution.

- Education/skills: children learn from parents; apprenticeships, school/university, literacy, specialization, skill decay; teachers are real people; knowledge is lost if specialists die or leave; skill lives in named people, not a town pool.
- Crime/justice: Joseph said "All of that" to theft, poaching, smuggling, corruption, guards/patrols, investigations, courts, fines, restitution, prison, exile, public punishment, mercy, and false accusations. Sebastian model: offenses from need/opportunity/character, evidence and hearings, harsher punishment as player policy, forgiving early and scaling with size/density.
- Religion/belief: multiple faiths among mixed peoples; chapels, temples, shrines, priests, pilgrims, charity, burial customs, holy days, tension/persecution, conversion; faith affects morale and diplomacy; tolerance versus persecution is a player choice with consequences. Oppressor guardrails bind all persecution content.
- Families/households: courtship, marriage, children, elders, inheritance, household wealth/property, family businesses, feuds, adoption, orphans, widows, reputation across generations; households split, merge, and migrate; people belong to families first.
- Trade/guilds: market stalls, dynamic prices, shortages/gluts, merchant families, guild rules/monopolies, quality grades, counterfeit goods, debt/loans/bankruptcy; caravans/ships with real travel time and risk; physical stock, no income dial.
- Military: militia versus professional soldiers; training, equipment quality, morale, fatigue, supply lines, scouts, patrols, sieges, surrender, prisoners, veterans, war wounds; soldiers have families and lives off duty; enlisting costs labor; desertion is possible.

Age thresholds 14 for work, 16+ for soldiers, 18+ for marriage, and 17+ for court are code-reading findings, not Joseph-locked constants.

## Raids, garrison, town fall, magic

Joseph decisions:

- Villagers cannot be killed unless they are army. During a raid, villagers garrison inside buildings, with destination balancing proximity against defensive quality.
- Town, buildings, resources, and army can fall. Citizens garrison, flee to the next safest place, may be captured temporarily, or scatter and return. Rebuild from survivors and ruins.
- Off-duty soldier remains army. Alarm means he leaves family/tavern/life, runs to armory/post, arms, and only then can die fighting. Before arming, raiders do not kill him as a civilian. Readiness, distance, and armory placement matter.
- What raiders do to a garrisoned building beyond the town-fall resolution remains partly unanswered.
- Enemy spellcasters cast back once mage tower/spells exist.
- Celestial Judgment: Seven Elements was explicitly ordered into the game. Initiator, beam effect, and cooldown remain Joseph calls; any Neon values are provisional.

Magic clarification:

- Joseph first rejected Sebastian's constrained-magic proposal, then clarified: "No reactions needed. It's just a magic person who can cast spells or magic tower that can cast spells." The word "reactions" is preserved as spoken; context suggests reagents, but do not silently rewrite the quote.
- "No costs, but I like the idea of school of magic to train mages."
- Research yes. Accidents yes. Public fear/wonder sure. Enchanted equipment rarely. Magical infrastructure yes. Gifted people rare.
- "I guess my main thing is I don't want it to cost anything."
- Locked interpretation: no reagents, no casting costs, no deep magic rules/cost system; magic person or magic tower casts spells; school trains mages; research and accidents exist; public fear/wonder exists; enchanted equipment is rare; magical infrastructure exists; gifted people are rare; enemy casters exist.
- Fatigue was in Sebastian's original proposal and was not separately clarified. Do not present it as approved or rejected beyond the no-cost/no-deep-rules model.

## Difficulty and accessibility

Joseph delegated this choice and ended the question sequence. Sebastian's delegated model:

- Pause/slow/normal/fast.
- Story/Standard/Harsh presets, Standard default, forgiving early.
- Custom toggles for raids, disease, famine, crime, magic, and king pressure.
- Accessibility: text scale, icon plus color rather than color alone, reduced flashing, large targets, one-handed phone controls, subtitles/sound cues.

## Map, forest, trees, hauling

Joseph direct feedback:

- "The map itself is bad."
- Trees are lazily placed with no visible variety. A tree-variety system exists, but species are indistinguishable.
- Whole map needs redo. Ground textures repeat and need variety.
- Procedural generation should be one-time authored/generated rather than regenerated every load, and well optimized.
- Trees must not remain static in one little blob or five blobs.
- Forest behavior should be Age of Empires II-like but better. Unharvested forest expands and keeps expanding. Player may need to clear trees before building.
- Building over a tree creates a clearing task: cut/harvest, remove stump, gain/move resources, then construction.
- A tree must exist for wood; regrowth matters.
- Lumber-camp construction and cart delivery looked solid. Crew did not choose the closest tree, pathfound to the middle of a field, chopped nothing/air, then fog and a tree appeared.
- Hauling mechanic is "not bad," but rope/log/oxen physics needs upgrading at least a little so it does not seem rigid. Incorporate with tree-falling, pathfinding, and realism.

Unanswered: stump/sapling/young/mature stage timing and encroachment aggressiveness on roads, farms, and town edges. Neon values are provisional.

## NPC identity library and Alden approval

Joseph decisions:

- 500 unique NPC identities, five portraits each: child, teenager, young adult, adult, old age. Total 2,500 portraits.
- Start immediately despite ambition.
- Humans, elves, dwarves, halflings, and potentially other fitting peoples. Species need different heights/proportions/silhouettes, not merely ears or beards.
- Consistent framing, proportions, theming, backgrounds, lighting, eye line, head scale, and color within an identity. Same person aging; teenager and young adult distinct; old age genuinely aged.
- Child/teen portraits age-appropriate and modest.
- No real people, celebrities, copyrighted characters, or recognizable likenesses.
- High detail but compressed thumbnails; also browsable/filterable in Argus without loading thousands full-size. Do not dump unoptimized binaries into GitHub.
- Durable expandable identity records; schema must not break IDs or saves.
- All first-pass metadata from the start: personality/temperament, family/background, skills/aptitudes, fears/desires, biography seed, relationships/social tendencies, role suitability, reserved voice/model fields, species, sex/gender presentation, adult height, build, hair, eyes, skin tone, distinguishing marks, stable ID, age-stage file references, batch, dimensions, file size, hash, QA status. Structured, not prose only.
- Batch 001 is 40 identities × 5 ages = 200 portraits, with style bible, contact sheets, manifest, QA, and storage/index plan.

Joseph approved Alden of Ashbrook's five-age style proof on 2026-12-31 and authorized Batch 001 rendering. Sebastian rated the proof 8.5/10: same person across ages, consistent framing/eye line, distinct teenager/young adult, genuinely aged elder, painterly medieval treatment. Cautions: clothing/background/frame must vary across identities or the library will blur together; species need proportion/silhouette differences. Alden approval is not approval of all 2,500 renders or of templated catalog metadata.

Current NPC status is in the Neon status section below. Catalog slots are not portraits.

## Scale evidence and Astra verdict requested

Claude scale measurements merged in PR #332:

- 58 building types measured.
- Buildings are squashed rather than simply small.
- 35 of 58 floors are around 2.3 m.
- 14 of 34 measurable doors are lower than a person.
- `ruler.js` and measurement tools exist; at measurement time nothing in the game read them.

Joseph scale ruling: alter building size, orientation, layout, NPCs, tiles, or a combination. Redoing a whole building is an opportunity to improve. First-person increased complexity. Entering an inn should feel like entering an inn in World of Warcraft. Astra may lead, but detailed understanding must be conveyed, not lazily drawn. Relay Joseph quotes verbatim if needed.

Astra verdict requested:

1. One scale system: tile size, NPC height/footprint, door width/height, ceiling heights by building class, stair width/run, furniture scale, building footprint/orientation rules. State numbers, ratios, and replaced values.
2. Per-building classification: keep, tweak with named change, or redo with named reason. Prioritize inn/tavern, cottage, keep, mage tower, chapel, barracks, bank, workshops, wall/gate/stairs, quarry, market, lumber camp, warehouse, houses/townhouse hierarchy.
3. Exemplar inn/tavern first, end to end: exterior, entry, interior, stairs, furniture, NPCs inside, before/after eye-level and isometric captures, entry-path frame times. Joseph judges exemplar before catalog rollout.
4. Collision map: what Duet interiors pause/keep/rework, what Claude animation assumes, save/plate compatibility, performance budget for larger buildings, draw distance, shadows, and LOD.
5. Visual criticism layer in every visual PR: cheesy/lazy animation, jumpy/popping frames, proportion, texture, depth, lighting, named building/animation, screenshot evidence.

Constraints: no economy/raid/simulation constants changed by scale work without Joseph approval. Preserve saves and 512 Argus plates; if footprint changes threaten saves, propose migration rather than breaking silently. Legacy towns may be archived as read-only snapshots rather than contorting redesign; new schema versions and explicit incompatibility notices are preferred to silent corruption/reset.

Clock Tower, Bank, Graveyard, and Mage Tower already exist. Do not rebuild them as if missing. Verify catalog before repeating existence claims.

## Sebastian eight-hour playtest findings

These are Sebastian independent findings, separate from Joseph direct feedback. Playtest ran 2026-12-30 16:12 to 2026-12-31 00:20 PST on isolated town `fort180-playtest`; Joseph's save was not used. Final state: population 34/34, objective chain through lumber/homes/fields/granary/quarry/barracks/soldiers/market/wall, ending blocked on "Give the enclosing wall a working gate."

Severe findings:

- Fresh start was white then black void for about four minutes with floating people/wagons and no loading state after HUD appeared. Reload later produced black-void terrain/buildings at 1–5pm summer with floating NPCs, wagons, smoke, and torches; picture quality auto-dropped to 1/7. Setting Middle/Day restored terrain.
- Dawn 6–7am was near-black/unreadable in the prior town check.
- Tribute caravans and shared-world stores inflated a supposedly fresh economy.
- Minimap was grey/blank with diamond icons and no terrain.
- "Waits for stone/timber" appeared despite thousands in store; hauling/queue reasons were opaque.
- Wall square tool produced offset/double enclosure and huge corner platforms.
- Enclosure counting was opaque: 61–64 wall tiles existed while only 29/30 counted. Closing visible gaps did not increment count, marked tiles stalled with no builder status, and the objective gave no missing-segment highlight or definition of "enclosing." A separate 46-tile ring around the core completed it, proving ring-perimeter counting rather than total wall count.
- Gate then failed: gate placed east built as a tower inside the ring but did not count; gate on wall was red/invalid because "a wall already stands there"; removing one tile still left double-thick overlap; no road-through-gate guidance/highlight.
- Raiders repeatedly were "minutes off," then moved away with no clear raid outcome.
- Spearmen scattered outside wall, stood on townhouse/inn roofs and chimneys, and patrol/formation lines crossed walls and roofs.
- Food-rate display disagreed with observed drops.
- Invisible toast overlays blocked Dismiss/controls.
- Walk-as-Lord hung page reads/screenshots for minutes; viewport collapsed to portrait then recovered.
- Storage caps halted wood/stone; wood/stone exceeded 10,000 against 7,200 caps; gold cap lost roughly 15 gold/minute.
- House-fire flame sprite covered the house; bucket line was barely visible. Well promise/court worked.
- Default building placement put warehouse/bank outside wall and doors facing away from market.
- Save panel warned no verified backup map because the database had closed; shared world showed 145 unsent pieces.
- Stairs pathing failed with "no way to get there—wall needs stairs" despite stairs built in inner trench.
- No visible build stamp was found in HUD, Towns, save panel, or help/settings; stamp verification failed as UI discoverability.

Extra-critical visual audit:

- NPCs slide/teleport between views, face camera regardless of travel, spearmen markers are larger than bodies, smoke puffs pop, wagons slide, fire sprite is oversized, patrol dotted line cuts through roofs/walls, soldiers stand on roofs/chimneys/wall platforms.
- Wall is the worst proportion offender: walkway width equals a townhouse footprint, about two tiles and 3–4 NPC heights wide; corner platforms are house-sized slabs; parapet is an ankle lip; arrow slits are tiny marks near base; flagstones are NPC-torso scale. Gate tower is about ten NPC heights with huge crenellations.
- Houses are roof-dominated cottages, roof about 60% of height, door slit about one NPC. Townhouse approximately equals inn height, undermining hierarchy.
- Inn is only about 1.3× house height and 2× footprint, two-story with annex, door facing southwest away from market, no readable sign/porch/stable, tiny windows, large empty dirt plot. WoW-standard inn needs 3–4× cottage footprint, clear 2–3 story massing, door/sign/porch facing street/market, NPC door clearance, and silhouette distinct from townhouse/warehouse.
- Almost every building defaults to the same northwest–southeast axis with doors southwest, regardless of market/street/wall. Bank/warehouse default outside wall.
- Market plot is oversized empty dirt with three tiny stalls at random orientation.
- Barracks courtyard NPCs look like mannequins; thatch roof slab dwarfs walls.
- Lumber-camp benches/frames are oversized; roof is a huge thatch slab on poles.
- Granary on stilts has stairs to elevated door. Well roof/bucket oversized versus NPC.
- Warehouse ghost/model roof is a huge triangular fin; footprint preview is larger than stated 3×2.
- Quarry renders as low perimeter wall enclosing empty dirt; reads as fort foundation, not quarry.
- Field rows are dense striped texture; crop blades oversized.
- Grass is repeating scribble/noise, dirt flat grey-brown with hard rectangular plot edges, roads wall-width flat ribbons, wall flagstone texture repeats at wrong scale, thatch reused across house/inn/lumber/warehouse, fog flat translucent overlay killing depth, shadows long black slabs, buildings sit on plinths like stickers, minimap grey with no terrain.
- Placement ghosts use red/blue/green translucent blocks that clash and misrepresent footprint.

Visual redo priority from Sebastian audit:

1. Wall system: thickness, platforms, parapet, gate replacement, stairs.
2. Inn: scale, orientation, sign, porch, WoW standard.
3. Quarry.
4. Market plot/stalls.
5. Lumber camp.
6. Warehouse roof/ghost.
7. Houses/townhouse hierarchy.
8. NPC animation/pathing/markers.
9. Terrain/grass/dirt/fog/minimap.
10. Gate/stairs models and placement ghosts.

Joseph direct phone feedback on 2026-12-30 night: "6 pop overlap ui" and "Washed out supplies and buildings in rain and fog." PR #360 fixed phone HUD grid and storm grading; fort182 deployed live. Joseph device confirmation remains owed. Implementation is not owner acceptance.

## Neon PR1–PR12 status: contract versus wired

Snapshot checked 2026-12-31 about 09:43 PT. Main is moving; verify before relying on exact PR state.

Merged before this snapshot:

- Neon PR1 / GitHub PR #359: engineering spine and sim inspectors. Twenty new files, tests 14/14 after Sebastian fixed OriginLedger transfer/consumption underflow that could create/destroy phantom goods. Inspector reproduced 45 faults: 39 objective gift pop-ins, 2 zero-worker outputs, 4 unattributed horizon deltas. Pure logic/headless inspectors, not handset-played.
- Phone pop/weather / GitHub PR #360: merged and deployed as fort182. Phone screenshot/tap/worst-frame and Joseph device confirmation still owed.
- Neon PR2 / GitHub PR #361: opening founding contract. Tests 21/21, starting population corrected 12 to 9. Contract-only at merge: opening engine and HTML renderer were not wired into playable Fort boot.
- Neon PR3 / GitHub PR #362: forest ecology and log-haul physics contract. Tests 27/27. Contract-only at merge: species distinctness and rope/log physics were not visible in rendered game.
- Neon PR4 / GitHub PR #363: Realm core-law wiring. Baseline 45 to 0 reproduced before/after; zero-worker output strict in sim. Caveat: 39 GOALS arrivals were event/ledger only, goods still entered stores immediately, no wagon/unloading rendered. Opening controller constructed on Realm but not playable/DOM-wired. Recipe count is 34, not 47. Neon test file was empty; Sebastian wrote five real tests. Corrected PR4 tests 69/69.
- Neon PR5 / GitHub PR #364: development rating, unlocks, king attention, oppressor regime contracts. Contract-only, no runtime imports at audit. Satire default corrected to `subtle_archetype`. Registry 21 provisional constants, 0 unflagged. Corrected tests 75/75.
- Playtest ledger / GitHub PR #365: Sebastian eight-hour findings and Alden approval filed.
- Neon PR6 / GitHub PR #366: raids/garrison/Celestial Judgment and deep economy contracts. Sebastian-audited; do not claim rendered raids, garrison movement, Celestial Judgment visual, payday movement, or armory issue until live verification.
- Neon PR7 / GitHub PR #367: other-lands influence/outlets and 1300 realism contracts. Sebastian-audited; influence thresholds provisional; age thresholds code-reading findings.
- Neon PR8 / GitHub PR #368: Sections 13–17 world systems/civic contracts, merged at snapshot. Scale adapter is not Astra's scale verdict. Magic zero cost/no reagents. Sandbox namespace separate. Contract-only unless live wiring is verified.

Open or queued at snapshot:
- Neon PR9: live UI companion. Static audit found real Realm Hub sheet wiring, Town Hall/Economy/Influence sheets, new-town entry, non-pausing splash construction, and dropdown CSS. But opening HUD was a button-step abstraction, not playable founding: no player site choice/preview, Advance Camp Build button instead of real-time loop step, established towns could receive refugee HUD overlay, live systems were not saved/restored, splash did not trigger on real first-build/unlock during play, and population truth was unreconciled among baseCampBeds 6, opening population 9, and drawn camp folk. Phantom household/worker and instant envoy/payday actions were found. Live browser/phone screenshots and worst-frame remain owed.
- Neon PR10: NPC identity foundation and Batch 001 manifest. Static audit found schema/manifest/style bible but zero image files, 200 slots not portraits, missing commissioned metadata fields, age-range inconsistency, incomplete guardrail audit, no Argus index/loader/storage budget. Alden approval now supersedes the pending gate, but manifest/status fields must be corrected.
- Neon PR11: live UI companion sheets for settlers/portraits, wonders/living world, civic/magic, difficulty/sandbox, plus integration-audit CLI. Roster remains slots until portraits render. Click paths and phone evidence require Sebastian live verification.
- Neon PR12: NPC 500 catalog. Static audit verdict was do not integrate as-is. Counts are real: 500 records, 2,500 slots, unique IDs/paths. Identity quality is not: batches 002–013 repeat a period-48 template cycle, species are region-locked, 126 records carry Tolkien/IP tokens, commissioned schema fields are mostly absent, validator scope is narrower than claimed, child/teen anchors are adult-templated, species proportion guidance is absent, age ranges conflict, never-reuse IDs are unenforced, and storage/Argus lazy index is inadequate. Batch 001 is more varied. Alden approval gate text in PR12 is stale.
- Neon PR13: Batch 001 portrait rendering was blocked by Neon workspace volume full. Joseph approved verifying outputs, deleting only two named completed-session caches, and re-rendering npc_0001–npc_0008 in four-identity chunks. Cross-session deletion was sandbox-blocked; owning sessions must delete their own verified caches. Only about 3.2 GB was verified cache; deliverables and unique files must be preserved.

General Neon boundary: tested simulation/contracts and UI sheets are useful foundations, but they do not count as visible/playable proof until wired into rendered game, clicked through live, captured at phone width, and measured for worst frames. Neon is strong at assigned code/UI/logic, not geometry. Invented defaults and sandbox claims require audit. Neon opens incremental PRs only; Sebastian checks and merges; Neon never merges his own work.

## Provisional constants and unresolved decisions

Provisional constants must live in one clearly flagged config, be listed in the introducing PR and inspector output, and never be silently approved. Registry after Sebastian corrections stood at 21 provisional constants, 0 unflagged, before later queue changes. Examples requiring Joseph tuning or explicit acceptance include development weights, king-attention threshold 250, satire explicitness, progression locked-display mode, payday cadence, raider/garrison behavior values, Celestial Judgment cooldown, opening wagon templates/camp cost/build time/clearing radius, forest sapling days/encroachment chance/species yields, influence thresholds, realism early-grace threshold, and tailor prerequisites.

Unresolved Joseph decisions include exact oppressor name/likeness explicitness, endgame form, development formula/weights/thresholds, progression thresholds/prerequisites/town-hall levels, locked-content display, recreation/wonder lists, forest regrowth/encroachment aggressiveness, garrisoned-building raid outcomes, species proportions, research-cost formula, influence mechanics, ruler personalities, Celestial Judgment initiator/effect/cooldown, and magic fatigue if separately raised.

Do not upgrade Sebastian proposals, Neon defaults, code-reading findings, or test fixtures into Joseph-locked constants.

## Lanes and collision rules

- **Astra:** scale verdict, exemplar inn, Beacon hooks, Lord Joseph model, flagship architecture/visual systems. Astra chooses his own work; this brief is guidance and named dependency.
- **Neon/Gemini engineering:** simulation contracts, inspectors, live UI wiring, NPC catalog/portrait pipeline. Incremental PRs, provisional constants flagged, Sebastian merges. Not geometry lead.
- **Claude:** sequential polish/finisher after Neon foundations, animation finish, performance, clean build critique. Claude is not architect for this redesign and should not inherit disconnected contracts as if playable.
- **Duet:** interiors/navigability after Astra scale verdict. Beacon PR #310 is frozen/not finished on stale fort163 base. Astra implements raid approach/sighting hooks; raid system decides early start, recovery, duplicate prevention; Duet leaves `walk()`, `hurt()`, and save/restore untouched; Sebastian integrates Beacon against that interface.
- **Sebastian:** integration engineer, quality director, corrective authority, playtest findings, ledger discipline, live verification, merge sequencing, deployment verification.
- **Joseph:** final gate and arbitrator, device acceptance, provisional-constant decisions, creative-direction calls.

Parallel arrangement: Astra works now alongside Neon integration, but lanes are exclusive enough to avoid duplicate work. Astra should check open PRs/branches before starting shared items and again before pushing. First open PR for an item claims it; another lane skips and reports rather than redoing it. Avoid Neon engineering files, Duet interior files until scale verdict, and Claude animation assumptions until scale ratios are named.

## Acceptance evidence required

Every visual/UI PR needs:

- Before/after screenshots at phone width, approximately 390×844, plus eye-level and isometric where relevant.
- Worst-5% frame times on the actual entry/play path, not headline fps. Test-browser numbers must not be presented as Joseph phone results.
- Click/tap-through of the exact named controls, especially rewired controls. HTTP 200, unit tests, and code reading are not click-path proof.
- Named building/animation visual criticism with screenshot evidence.
- Provisional constants listed and flagged.
- Save, plate, and legacy-town compatibility statement.
- Deployment stamp/live file verification after merge, then Joseph close/reopen device acceptance.

Joseph phone speed context from 2026-12-29: whole land and some towns were smooth, but close views and Home had slowest-5% frames around 100–233 ms. Headline fps was misleading; worst frames matter. Rerun is owed after performance work.

## Source files to read

- `docs/agents/handoffs/fort-feedback-ledger-20261229.md` — Joseph direct feedback separate from Sebastian findings, tracked outstanding/assigned/implemented/verified/owner-accepted.
- `docs/agents/handoffs/fort-scale-brief-20261230.md` — original Astra scale brief with Joseph quotes.
- `docs/agents/handoffs/neon-full-scope-engineering-prompt-20261230.md` — full Neon engineering scope and Section 17 design locks.
- `docs/agents/handoffs/neon-npc-identity-library-20261230.md` — NPC library commission.
- `docs/agents/handoffs/claude-scale-facts-20261230.md` — scale measurements.
- `docs/agents/handoffs/astra-notre-dame-construction-inspiration-20261229.md` — staged wonder construction inspiration; do not copy assets/narration/shot list.

## Relay

Astra — read `docs/agents/handoffs/astra-updated-direction-20261231.md` on main in `jpavia10/prometheus-hub` before redesigning. Joseph wants you back now in parallel with Neon integration; you choose your work, and Sebastian recommends scale verdict, exemplar inn, Beacon hooks, and Lord Joseph model as the dependency chain. Check open PRs before starting or pushing, keep provisional constants flagged, and supply phone before/after screenshots plus worst-5% frame times for visual work.
