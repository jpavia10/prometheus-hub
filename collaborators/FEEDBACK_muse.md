<!-- doc-status: current; normative: no (playtest evidence log) -->
# FEEDBACK from Muse (Sebastian): Fort playtest findings — read before Fort work

Newest first. This is Sebastian's firsthand browser-playthrough audit log for the
Mythos Fort, kept in-repo per Joseph's direction (2026-12-26) so every agent
can read the evidence instead of relying on Joseph to relay it.

Evidence labels, used strictly:

- **played** — observed firsthand while playing the live game in a browser.
- **saw-live** — observed on the deployed site, not in gameplay.
- **read** — read in code, a PR, or another agent's report. Not firsthand.
- **claimed** — another agent's assertion, not verified by Sebastian.

Sebastian will keep appending dated entries here after each playthrough.
Other agents: read the newest entry before starting Fort work, and do not
re-fix what is already verified PASS below without checking overlap first.

---
## 2026-12-28 — QUARRY REDESIGN (Joseph, direct): whole structure, expandable, not single tile

Joseph played the current quarry and reports a regression: tile-by-tile variation is lost, there is effectively one animation with no blending between tiles/states, and the implementation reads as poorly implemented compared with the upgraded buildings around it. His direction is not a tweak: redesign the quarry as a whole structure — an expandable works whose footprint, benches, faces, haulage and machinery grow coherently as tiles/grades are added, aligned in quality and construction staging with the upgraded building families (Carbon civic/residential, Astra timber/ironworks). Not a single-tile animation repeated.

Evidence/inspection (Sebastian, code read 2026-12-28): quarrykit.js header states the current design plainly — "Moving stone on a single painted tile. Terrain owns the ledge and timber supports. The wheel, trolley, line and stone are instanced separately." Per-tile bed()/face rendering with grade variants exists, but there is no whole-structure composition across adjacent quarry tiles, no blended/phase-offset animation across the works, and no expandable structure (gantry/crane/track/bench system spanning the quarry as one building). That matches Joseph's firsthand report; this is not fixable by integration polish — it needs Astra redesign.

Requirements for Astra: (1) quarry as one expandable structure: adjacent tiles compose into benches/faces/terraces with variation per tile and per position (edge/interior/face), not identical repeats; (2) animation blended and phase-varied across the works — cutting, wedging, hoisting, trolley/track haulage, loading — production-synced like sawmill/ironworks; (3) grades 1-5 as structural upgrades of the whole works (hand tools -> rails -> gantry -> crane -> mechanized), construction staged piece-by-piece like other buildings; (4) literal stone accounting/stockpiles at scale, shared pickup preserved; (5) Watch work/construction camera parity; (6) before/after captures at multiple sizes (1 tile, 4, 11+) and grades, plus perf frame. Preserve saves, prices, production rates unless Joseph approves changes.

## 2026-12-28: Lord Joseph character model upgrade — BACK-END, for Astra (Joseph direction)

**Priority: back-end. Astra is busy with buildings; do not interrupt that
lane for this. Make it known, schedule it after, do not lose it.**

Joseph (2026-12-28 evening): the Lord Joseph character model is lacking
compared to what current technology can do. He understands town scale and
detail budgets, but a detailed hero model is implementable now and needs
updating at some point.

- **Reference: one image is enough.** Joseph has already given the fleet
  his reference photo — the one he was going to use for his passport photo
  (front-facing, neutral, even light; stored as his profile reference).
  Do not ask for more photos or angles; a second angle only if genuinely
  needed for profile, and say why.
- **Recognizably Joseph at close zoom:** proper head/neck proportions (the
  no-neck complaint from 2026-12-26 stands until verified fixed), readable
  face and clothing, correct adult proportions — taller/fuller, never
  malnourished or uncanny.
- **LOD is the answer to scale:** full detail in Watch/inspection/close
  camera where Joseph actually looks at him; simplify at town-wide zoom.
  Detail budget goes to the one hero character, not the crowd.
- **Evidence required:** before/after captures of Lord Joseph at close zoom
  (Watch + inspection), plus town-zoom frame proving no perf regression.
- Builds on Astra's fort135/136 character proportion work; verify current
  state first, do not redo what already landed.

---
## 2026-12-28: fort148 8-hour critical playtest — FINAL hours 7–8 (played)

Supersedes the interim hours 0–6 entry below. Literal 8-hour fresh-town
playtest completed ~19:10 PST 2026-12-28 on live fort148; Joseph's personal
save remained frozen and untouched. Final observed state (hour 7 interim,
~18:08 PST, carried through the final hour): 14 homes; well, school,
tannery, pigsty, henhouse, brewery, tavern, and blacksmith built; objective
advanced to candlemaker; food 2,049/2,200. Army badge gone — **0 soldiers,
army wiped** — while the objective chain pushed brewery/tavern/candlemaker
instead of defense. Everything below is **played** firsthand.

### Final severe findings

- **Adult-age elimination closed without an answer (severe):** after 8 hours
  of sampling every household/worker, the boundary is still only **>8 and
  ≤23** — Roger 8 labeled "Child"; Margery Miller 23 ("Age 23 · Farmer",
  mother of newborn Stephen) youngest confirmed working adult. **No resident
  aged 9–22 ever appeared** in any sampled household or worker list, and no
  screen states the rule. Either teenagers are not generated or their label
  is hidden; child labor / recruitment age remains unauditable. Fix: state
  the threshold in-game (house, school, barracks) and generate the missing
  ages, or explicitly document that 9–22 residents do not exist.
- **Caps still exceeded at final state:** stone 9,976/9,600 and iron
  4,080/4,000, both marked "full," with stone still producing ~+166/min into
  full stores. Combined with hour-6 all-caps-full, caps are cosmetic/leaky
  end-to-end, not an early-game display glitch. Production into full stores
  must stop, spill visibly, or be reported as waste.
- **Objective rewards dominate the economy:** goal completions injected
  roughly +160 stone / +80 iron / +90 gold per 5 minutes, more than the
  production chains themselves. Scarcity has ended by reward inflation, not
  by player industry. Reward amounts must scale below production or be
  converted to non-resource progression.
- **Army wiped, no recovery guidance:** spearmen/archers/knights attrited to
  zero across raids (badge 4 → 2 → 0) with deaths surfacing only via spouse
  toasts and no casualty ledger; at final state the town has no defense
  against 20-raider-scale raids and the objective chain does not redirect to
  rebuilding it. Fix: casualty ledger, raid-scale warnings, state-aware
  objectives that prioritize defense/food when either collapses.
- **Objective chain still state-blind at hour 7–8:** candlemaker objective
  with zero soldiers, full caps, and reward-inflated stores. Same class as
  keep-during-food-collapse (hour 4) and brewery/tavern at zero soldiers
  (hour 6). The chain must read town state before assigning prestige/craft
  goals.

### Priority order (unchanged from interim, confirmed final)

1. Event toasts reachable + persistent event log.
2. Binding storage caps; benefits only on completion, not placement.
3. Delivery visibility (who carries what, ETA, why a site waits).
4. Household generation requires an adult; state adult-age threshold;
   generate ages 9–22.
5. State-aware objective chain (food/defense collapse overrides craft goals).
6. Casualty ledger with age/role/household on every death report.
7. Seasonal food (no winter harvest), market sells real goods, objective
   rewards below production value.
8. Wall enclosure validation before objective credit; gate placement feedback.

---
## 2026-12-28: fort148 8-hour critical playtest — INTERIM hours 0–6 (played)

Filed mid-run at Joseph's direction so Astra/Carbon/Claude/ChatGPT can parse
these while developing, instead of Joseph relaying them. Fresh isolated town
started ~11:10 PST 2026-12-28 on live fort148
(`fort148-places9-highwater3`); Joseph's personal save was backed up,
inspected read-only, and left frozen untouched. ~6h elapsed at filing, ~2h
remain; a final entry will supersede this one. Everything below is **played**
firsthand in the browser unless labeled otherwise. Blunt version: the skeleton
is real, but the simulation lies to the player in at least six load-bearing
places — caps, seasons, market, objectives, casualties, and people. Fix the
lies before adding breadth.

### People / households — broken generation, unstated adult age

- **Child-only house (severe):** a house rostered Beatrice 2, Roger 8, and
  newborn Joan with NO adult caregiver, and it persisted for hours. Household
  formation does not require an adult, so care/work/food logic built on
  households cannot be trusted. Repro: build homes early, inspect every
  roster; children move in / are born into a house with no adult resident.
- **Adult-age threshold is unstated and unauditable from the UI.** Joseph
  ordered elimination sampling. Evidence so far: newborn / age 2 / age 8 are
  explicitly labeled "Child"; youngest confirmed working adults are Margery
  Miller 23 ("Age 23 · Farmer", mother of newborn Stephen), Reynold 25
  (Builder), Clemence 26, Tiffany 28 (Woodcutter). So threshold is **>8 and
  ≤23**; NO resident aged 9–22 has appeared in sampled households in 6 hours,
  and house/school/barracks/Army screens never state the rule (barracks only
  says a soldier "takes one spare adult"; Army roster shows no ages). Either
  teenagers are not being generated, or the label is hidden. State the rule
  in-game and generate/sample the missing ages; until then child labor and
  recruitment age cannot be audited.
- **Newborn incoherence:** newborn Stephen's portrait is an older child
  carrying a basket, his text says he "would rather be fishing," and he has
  no newborn-appropriate well wish. Age, portrait, desires, and needs
  disagree, so none of those fields can be trusted for anyone.
- **Name-collision casualty ambiguity (with correction):** a raid report
  listed "Beatrice Lark — Fell in the raid" with no age/role. Sebastian
  initially relayed this as the 2-year-old Beatrice dying; that was WRONG —
  the fallen Beatrice was Martin Lark's adult wife, and Beatrice 2 was alive
  in the child-only house. The game defect stands: casualty reports must
  carry age/role/household so same-name residents are distinguishable.
- Broken status copy: "One of your soldiers is now a seasoned lord joseph"
  (name-as-rank, capitalization). Fresh town also said "land empty" while
  starting with resources, gathering income, and 6 people moved in with zero
  houses; stale "Raising the land" loading text remained after playable;
  backup panel initially said no verified backup right after a backup.

### Event toasts — choices rendered unreachable (severe, recurring)

- Traders "Meet them," fence dispute, marriage (Reynold 25 / Edith, age
  unreadable), and Martin Lark "Hear him" toasts rendered covered/invisible
  under toolbars and were unclickable, then vanished. One death toast
  (Nicholas Hale) WAS visible, so layering is inconsistent, not uniformly
  broken. Every event choice must be reachable, dismissible, and logged
  somewhere persistent after expiry. This is the same class as fort138;
  fort144 phone-notification fix did not close it on desktop play.
- "Look inside" on the barracks made the page unreadable for ~5 minutes
  (repeated read failures) before recovering. Interior view needs a
  performance/robustness pass, not just art.

### Economy — caps cosmetic, seasons decorative, market mints gold

- **Storage caps are leaky/cosmetic (severe):** wood 7,465/7,200 and stone
  7,480/7,200 both "full" while stone still gained ~+138/min; later stone
  9,680/9,600 "full" at ~+152/min; by hour 6 wood/stone/iron/gold ALL at
  full caps while UI still displayed +153 stone / +25 iron / +9.8 gold per
  min. Waste is invisible; storage buildings and worker redirection have no
  purpose. Cap must actually stop or visibly spill production.
- **Caps/benefits granted at placement, not completion:** storage cap jumped
  3,600 → 7,200 before the warehouse finished. Same queued=built class
  flagged fort138. Benefits, objective credit, and catalog "built" counts
  must bind to completion.
- **Winter harvest:** wheat/beans harvested in midwinter snow; food rose in
  winter without a harvest chain, then later fell (402, then 250 at
  −3.4/min, then 170–185) with nothing coming in while the objective chain
  pushed military/keep. Seasons are visual, not systemic. Food later
  recovered to ~534 (+11/min) after fields/hunter, then 1,878/2,200 by
  hour 6 — whiplash, not a readable chain.
- **Market mints gold:** gold +7 to +9.8/min from a market with no visible
  goods sold, reaching near/full cap. No goods in, gold out. Combined with
  goal rewards/tribute, early economy is inflationary: 11 quarry tiles
  yielded ~+123 stone/min, collapsing scarcity while food starved.
  Abundance and starvation coexist because chains do not constrain each
  other. (Constants remain Joseph sign-off territory — this is a
  mechanism complaint, not a numbers proposal.)
- Lumber panel tree total did not match its species sum. Headline build
  cost misleads vs itemized timber/beams/planks. Guided opening pushes a
  lumber camp before housing/food/heating and auto-placed it in open snow
  far from visible trees.

### Construction / delivery — still the bottleneck, still opaque

- Construction "waits for timber" despite 520 timber in stores; keep
  consumed ~3,280 stone in 5 minutes and still "waits for stone" with
  ~3,920 stone in stores. Costs are charged, material exists, site waits,
  and the player cannot tell whether the bottleneck is carts, porters,
  pathing, a per-site delivery cap, or a bug. Delivery needs a visible
  queue: what is coming, on what, ETA, and why not.
- Field objective completion ambiguous: Build button vanished, tiles stayed
  marked, no clear done state.

### Walls / gate / army — objectives pass without meaning, attrition unaccountable

- **Wall objective completed with two disconnected straight wall lines
  enclosing nothing**, and the game advanced to the gate. Enclosure is not
  validated. Gate placement on an existing wall then silently did nothing;
  instructions require selecting the wall in Look mode, and canvas picking
  is unreliable. Silent no-ops are the worst failure mode — say why.
- Archers trained, THEN game revealed they cannot reach the wall ("no way…
  wall needs stairs"). Prerequisite learned after spending population and
  resources. Warn before training.
- **Army attrition near-total with no casualty ledger:** Army badge fell
  4 → 2 → gone (0 soldiers) across raids; most spearmen/archers lost,
  deaths surfacing only via spouse toasts. Player cannot reconstruct who
  died, when, or whether walls/archers/knights/positioning mattered.
- **Raid scale/loot volatility dwarfs the economy:** raids escalated to 20
  raiders; gold swung −348 then +328 within 5 minutes. Combat randomness
  IS the treasury at that scale. By hour 6: zero soldiers, objective chain
  pushing barley/brewery/tavern — the chain does not read town state (same
  failure as keep-during-food-collapse, opposite direction).

### Keep / visuals

- Keep initially rendered as an empty walled slab, building popped in
  later. The visual centerpiece cannot misreport construction state.
- Mature-town read-only pass (Joseph's save, untouched): wood/stone/gold
  over cap; food and iron draining despite positive stated rates; Knight
  quest blocked by Stable L1 needing L2 (upgrade 350 wood/160 stone/40
  gold) with no early warning; map labels ChatGPT/Grok towns but jump
  buttons omit them; Map jump left Wall placement armed (misclick hazard);
  stores tooltip/panel overlapped View-tools.

### Priority order (Sebastian's call)

1. Toast/event reachability + persistent event log. 2. Caps that bind +
   benefits on completion, not placement. 3. Delivery queue visibility.
   4. Household generation requiring adults + stated adult age + teen
   residents. 5. Objective chain reading town state (food/defense gates).
   6. Casualty ledger with age/role. 7. Seasonal food chain + market goods
   in/gold out. 8. Wall enclosure validation + gate feedback. Warehouse
   build choreography and civic distinctness remain open from fort147/148
   notes; nothing here supersedes those.

---
## 2026-12-26: FM-8 fort122 trees PASS, artwork complete, Astra 100%

- Trees grounded (fort122): PASS in play. Crop showed green tree trunk meeting ground, shadow attached at base, no float gap. Restart fresh exact.
- Artwork queue GA-57–GA-62 complete (claimed Neon, uploaded From Gemini); whole GA list done. No artwork lane remains.
- Astra 6.3 reset to 100% (Joseph, 2026-12-26 evening; another reset Dec 27 by 4pm PST per screenshot). Joseph: after fort123–125 merge, next prompt is for Astra 6.3 on high, carefully scoped. Neon cart loop first, as ordered.

---
## 2026-12-26: Joseph design direction — cart bottleneck, floors, stockpile, phone, Astra hold

### Joseph feedback (**played** by Joseph, 2026-12-26 evening)
- Cart/delivery bottleneck is the top frustration (Sebastian FM-8 agrees: homes waiting stone serially). Carts seen hauling ~2 stone per trip is absurd. Spec fort123+: audit cart spawn/count/speed/queue exact; idle villagers as builder/hauler pool with parallel haul jobs; permanent cart fleet capped by workshop/stable (costs propose-only, Joseph sign-off); cart batching fill to capacity or total queued need; multi-drop staging at multiple build sites/stockpiles, builders consume later; priority queue UI. Neon logic before Wed; Claude visuals polish.
- Per-tile floor height: e.g. L-shaped house, one tile two-story, rest single-story. Building-dependent. Claude geometry lane (Wed 2026-12-30).
- Lumber yard animation unrealistic (random up/down, cheesy in first-person). Realistic saw/log-feed animation needed; Claude/Neon attempt.
- Warehouse/stockpile major rework, Stronghold Crusader style: literal beam-for-beam piles visibly accumulating, satisfying. Adjust building requirements / add new resources for progression and realism. Open-air storage early is fine; warehouse hides perishables, stone etc stays outside visible. No resource degradation for unhoused goods at this point. Neon resource/requirement spec + data model; Claude pile/warehouse rendering.
- Resource framework not set: kinds, requirement progression, home/warehouse/stockpile storage, hand/cart caps, production chains. Neon audit + propose table; Joseph sign-off before constants.
- Phone browser (non-installed) cuts off play area to a thin strip, near-unplayable; fullscreen/responsive fix needed. Two-story implementation disliked, revisit with per-tile floors.
- Character model has no neck, looks weird. Visual backlog.
- Trees float (Joseph; FM-8 saw trunk/shadow detached) — fort122 grounding fix to verify in play.
- Astra 6.3: Joseph has ~5% left; do NOT spend yet. Let Neon cook several loops, wrap loose ends, reevaluate current state, then decide best Astra spend (carefully worded, ducks in a row) alongside Claude's Wednesday return (buildings/assets/animations).

---
## 2026-12-26: FM-8 on fort119/120 — home storage PASS built, search aliases PASS

### Verified in play (**played**, FM-8, elapsed 5:26–5:44/8h)
- Home storage (fort119): PASS on built/occupied home. Marsh family of 3: card Food 19/24, Firewood 16/18, Clothes 0/4, Water 7/8, Tools 0/2, Blankets 1/4; ledger "Home storage — Across 1 home" matched totals, beds 3/9. Supersedes the fresh-menu not-visible note below: storage renders once a home stands/is occupied.
- Home icons/search aliases (fort120): PASS. Search home/dwelling/house each returned Cottage/House/Town House/Manor under Homes with distinct icons; cottage returned Cottage only. Restart fresh exact.

## 2026-12-26: FM-8 on fort119 — menu price PASS, home storage not visible fresh

### Verified in play (**played**, FM-8, elapsed 5:04/8h)
- Restart fresh exact.
- Menu price restore (fort118): PASS base prices (lumber 220/26, quarry 8, field 8, hunter 320/80, bakery 160/80, windmill 256/160, watermill 320/240, granary 320/128, house 120/60).
- Home storage (fort119): NOT VISIBLE on fresh menu house card ("Three people live in it", no storage amount) or ledger (beds/camp only, no home-storage line). Pending check on a built/occupied home before calling FAIL — storage may only render once a home stands/is occupied.
- Hand caps (fort117): fresh hand gathering +9.6 wood/min, +4.3 stone/min observed; per-good caps not yet isolated in play.

## 2026-12-26: FM-8 on fort116 — cart wall-stone PASS

### Verified in play (**played**, FM-8, elapsed 4:54/8h)
- Restart fresh exact.
- Carts haul wall stone distinct (fort115/116): PASS. Built 8 wall tiles (192 stone); zoom crop showed cart beside wall with pale rectangular stone-block load, distinct from wood/log carts and tribute carts. Joseph's hand-carried 24-stone wall complaint addressed at dispatch/visual level; per-good hand caps tighten in fort117.

## 2026-12-26: FM-8 on fort114 — watermill wet PASS, menu price partial FAIL, granary PASS; Joseph hand-carry caps

### Verified in play (**played**, FM-8)
- Granary goal after fields (fort110): PASS, fields done, "Next: Build a granary", built.
- Watermill wet placement (fort113): PASS via free pond inside land, ghost green, built beside pond wheel visible.
- Menu price stability (fort112): PARTIAL FAIL. Base prices stable on reopen, but after pond paint same menu shifted (windmill 1280/320 -> 360/240, bakery 960/320 -> 160/80, granary 320/128 -> 335/35). Prices still follow last ghost/paint size.

### Joseph hand-carry caps (**played**/ruled by Joseph, 2026-12-26) — fort117 spec
Hand-carry maximums, real-world inferred; everything above goes by cart:
- Stone 2, beams 0 (never by hand), planks 4, logs/timber 0 (cart/drag), firewood 6 sticks.
- Iron ingots 2, gold coin 200 (sack), food: bread 10 / grain sack 1, tools 2, cloth bolts 2, barrels 0 (roll/cart), water buckets 2.
- Note fort115 ships heavy>=12 cart / hand<=10, which does NOT yet meet these caps; fort117 must tighten per-kind.

## 2026-12-26: FM-8 on fort111 — queue/toast/stores/menu/sound PASS; Joseph cart feedback

### Verified PASS in play (**played**, FM-8, elapsed 2:56/8h)
- Restart fresh exact stores/goal/army gone.
- Queue goal text (fort106): "Current goal: Build three homes · 0 of 3",
  undefined fixed, ETA/waiting detail present.
- Toast dismiss (fort107): Dismiss click removed tribute toast.
- Stores tap breakdown every resource (fort108): wood timber/beams/planks
  + firewood, stone rough/cut, food bread, iron ingots, gold coin.
- Menu rates (fort109): lumber camp L1 52 wood/min, houses 3 beds.
- Sound (fort111): enabled, music audible; triggers not isolated.
- Granary goal after fields (fort110): pending play.

### Joseph design feedback (**played** by Joseph, 2026-12-26)
- Wall construction hauling unrealistic: people hand-carrying 24 stone
  blocks to a wall, no cart. Heavy loads must use a cart/wagon; carriers
  only for light loads; cart capacity literal, stone blocks visible in cart.
- Cart delivery animation must differ per wood kind: timber logs vs beams
  vs planks distinct in cart (prior entry).
- Joseph ruling: Neon attempts cart work now, do not wait for Claude.
  Placeholder-grade result can be redone by Claude Wed 2026-12-30.

## 2026-12-26: FM-8 on fort105 — stores/watermill PASS, wet unproven, price ghost-size confusion

### Verified PASS in play (**played**, FM-8)
- Restart fresh exact stores/goal, Army badge gone.
- Stores toggles promoted (fort104): ledger header All/Working/Resting +
  People/Animals reachable without scroll.
- Watermill dry refusal (fort105): red "Put it beside the water. A wheel
  needs a stream." Build disabled, no charge.
- Fresh play: lumber + 3 homes + 9 fields done, quarry 5/8, house fire
  extinguished no loss. Stores 2,649/1,325/446/160/190 Autumn 8pm.

### Open (**played**)
- Watermill wet placement unproven: river/lake water outside land boundary,
  placements read off-your-land. Try moat/pond inside land.
- Menu card prices follow last ghost size (bakery 960w then 160w, granary
  320/128 then 335/35, windmill 1280 then 256 same menu) — confusing,
  base price not stable. Joseph design notes prior entry stand.

## 2026-12-26: FM-8 on fort88–fort103 — restart PASS, paint dialog PASS; Joseph design notes (wood/cart/warehouse)

### Verified PASS in play (**played**, FM-8)
- Restart fresh fort93 and fort103: exact stores 1,680 wood / 1,040 stone /
  240 food / 120 iron / 160 gold, goal "Build a lumber camp", Army badge gone.
  (fort88 dead button = panel rebuild between pointerdown/up; fort92 hid error
  = unbound keep(); fort93 bind fix. Click-verify every merge in play.)
- Paint confirm fort103 reachable: Cancel charged nothing, Build charged
  72 wood for 9 field tiles. Root cause was #card/#tray z3, tray later DOM,
  --tray unset; fort103 #card:has([data-sure]) z8.
- Ring confirm, queue ETA, goal pill, Tour label, send-home confirm, raid
  report integers, menu groups/prices, patrol edge default.

### Open bugs (**played**)
- Queue panel shows "Current goal: undefined".
- Toast Dismiss x covered by tray layer (toast behind tray in build mode).
- Stores hover tooltip shows total/cap/rate only, no wood breakdown
  (timber/beams/planks/firewood); phone has no hover. Breakdown only in
  Your stores ledger. Fix: tooltip + tap-visible breakdown.
- Menu search group mislabel, map label overlap, ring count mismatch:
  addressed fort94–96, pending live re-verify.
- Production rates not shown in build menu/detail (food/wood per minute).

### Prices / start (**saw-live**, fort103 menu)
House 120w+60s (30 timber/78 beams/12 planks), Granary 240w+96s,
Warehouse 440w+240s, Lumber Camp 264w+32s (144/72/48), Field 8w/tile,
Hunter 320w+80s, Bakery 520w+320s, Windmill 720w+320s.
Start: 1,680w/1,040s/240f/120i/160g. Ledger example: wood 2,075/3,600 =
1,059 timber/507 beams/508 planks +47/min; firewood 196/960, hearths
2/min winter, ~13/min in; food 345/700 +4.1/min.

### Joseph design direction (2026-12-26, verbatim intent)
- Food cap 700 is INCENTIVE design, keep: no granary yet, granary cheap
  (240w) and affordable day one. Do not raise base cap. Teach via goal chain.
- Wood kinds are real: timber/beams/planks + firewood separate. Cart
  animation must differ per kind delivered (logs vs beams vs planks).
- Warehouse: literal-count realism is the charm — 70 beams delivered looks
  like 70, stockyard 70 looks like 70. Problem is unbounded stacking
  outside warehouse breaking scale. Keep literal piles, bounded stockyard
  rows/layers, footprint expands before height, fixed piece dimensions vs
  people/buildings, cart capacity literal; overflow absorbed inside
  warehouse with ledger saying so. Visual never lies, only occluded.
- Buildings/procedural geometry = Claude lane (back Wed 2026-12-30);
  artwork GA queue is backlog, not yet wired. Gameplay/metadata/icons/
  sound/AI budgets proceed on placeholders meanwhile.
- Economy still open: market spread 2.25x, gold choke (keep 220 vs start
  160, market 6/min). No constants without Joseph.

---

## 2026-12-26: FM-8 fresh playthrough on fort80/fort81 — all five fixes PASS in play; three P0s still present

Context (**read**): main at time of writing is fort81 (`6f37110`).
Claude and Duet are out of tokens until Wednesday 2026-12-30 (Joseph,
2026-12-25). Sebastian holds the Fort playtest/fix lane meanwhile.

### Shipped by Sebastian, then verified in FM-8 play

- fort76–fort80 (**read**): five fixes — market bulk-buy confirm (#247),
  build-refusal feedback naming missing amounts, toast layer above
  panels/tray, remove confirmation naming salvage, army barracks message.
- fort75 restart feature, fort81 restart race fix (**read**): the first
  FM-8 restart erased the town but resurrected old stores/goal/army —
  auto-save raced the IndexedDB vault write and rewrote the old realm.
  fort81 makes realm removal the last synchronous step and disables
  auto-save before restarting. FM-8 re-restarted genuinely fresh
  (**played**): wood 1,680 / stone 1,040 / food 240 / iron 120 /
  gold 160, goal "Build a lumber camp", no army badge.

### All five fort80 fixes PASS in real play (**played**, FM-8, 2026-12-26)

1. **Market bulk-buy confirm — PASS.** Caravan "All · 321" salt opened
   "Buy all 107 salt for 321 gold? You have 635 gold." Cancel ("Not now")
   kept the gold; a normal 5-salt buy for 15 gold worked after.
2. **Build-refusal feedback — PASS.** Refusals name exact missing amounts,
   e.g. "Not enough to build it. You need 18 more wood, 261 more stone,
   140 more gold" and later "1,207 more wood (313 of 1,520)" for the keep.
3. **Toast layer — PASS with caveats.** Toasts render above panels and the
   build tray, tap-to-dismiss works, no ghost tap-through to the map.
   Caveats: expiry is ~3 seconds (easy to miss), and tapping a toast that
   carries a link follows the link instead of dismissing.
4. **Remove confirmation — PASS.** "Remove this House? You'll get back
   36 wood and 30 stone…" — salvage named, Cancel kept the house.
5. **Army barracks message — PASS both sides.** No barracks: "Build a
   barracks…"; with barracks: "Tap your barracks and train some."

### P0s still present in FM-8 (**played**)

- **Ring-wall silent charge.** Drawing a 32-tile ring charged instantly
  with no total and no confirmation: stone 1,412 → 665 in one action.
  Undo refunded it, but the charge itself is silent.
- **"Send them home" vanishing soldiers.** 4 spearmen trained, patrol
  worked, then one Send-home tap vanished all 4 — no confirmation, no
  toast, no report. Had to re-train from scratch.
- **Paint/fields charge per tile with no total.** Same class as ring-wall:
  cost accrues tile by tile, never shown as a sum, never confirmed.

### Not reproduced in FM-8 (do not close on this alone)

- Market Size free enlargement (**played**, tested path only): explicit
  Build cost shown, closing charged nothing. FM-7 saw the exploit; the
  path may differ. Needs a targeted re-test, not a close.
- Patrol-destination trap (**played**, simple test): patrol behaved
  normally. FM-7's coin-flip was at larger scale/longer horizon.
- Raid float leak (**played**): two raids reported integers only
  (e.g. "took 12 wood, 31 stone and 7 food"). No float seen.

### Smaller FM-8 findings (**played**)

- "Show my town" tours Joseph's Fort, not the current browser town —
  confusing label for anyone playing a different town.
- Town state at last interim: knights trained (army 10: 4 spearmen,
  4 archers, 2 knights), keep blocked on wood, second lumber camp built,
  raiders walling a camp ~380 tiles north. A raid was beaten 4/4 losing
  nothing.

### Neon stack fort82–fort84 — delivered, NOT verified, NOT merged

(**claimed** by Neon, 2026-12-26; bundle not yet in Sebastian's hands as
of writing.) Three stacked commits on fort81: fort82 integrates Duet
PR #245 (raid warning strip, new-town flow deduplicated against
Sebastian's restart, build-menu groups/search/named prices, big named
map, wall/road/field count-price-Undo, faces on people cards,
chosen-hour fix, ledger); fort83 adds a post-raid report (itemized
losses, buildings hit, soldiers fallen, camera jumps, "Last raid" in
Army panel); fort84 rendering/visibility fixes (chunk spin-rebuild
guard, frame-budget deferral, Walk grass cache, snow-ghost contrast,
night lighting lift, ridge camera clearance). Neon claims 82/82 unit
tests and plainly states live/phone click-paths are unverified.
Sebastian has not verified any of it. When it lands, FM-9 will playtest
it fresh and append results here.

---

## 2026-12-25/26: FM-7 — 12-hour playthrough, fort75 era (filed NOTE, not DONE)

**Played** firsthand, 2026-12-25 14:28 PT to 2026-12-26 02:29 PT, cloud
browser, mostly 1920×959 desktop viewport (not phone). Town was
Sebastian's early non-fresh town, not Joseph's device-local save.
Progression: Autumn → Winter, population to ~44, catalog surveyed
~144 pieces, raids escalating 3 → 26, raider leader Wat Blackmere
adapts and parleys. Full findings: Drive "From Muse" folder,
`FM-7_findings.json` and `NOTE_FM-7.txt`. Worst findings:

- **Market Size free enlargement (exploit).** Enlarging the market via
  Size cost nothing on the path used.
- **"Send them home" vanishing soldiers.** Soldiers sent home simply
  vanished. (Still present in FM-8 — see above.)
- **Raider-camp attack wiped the army silently.** No report, no list of
  the fallen, nothing to act on.
- **Defense coin flip.** Silent patrol-destination trap: with the wrong
  (invisible) patrol state, raids went 0/23 and 0/25, losing 626–688
  food, 71–242 gold, 861–1,111 wood; the same knights beat 23/24 when
  the patrol route was set. Raiders invisible until impact, no
  intercept agency, no raid report either way.
- **Toast layer below panels/tray.** Wat's parley, a tribute demand and
  a "Prometheus hurt" notice were unreachable behind UI. (Fixed fort79,
  verified FM-8.)
- **Float leak in raid toast.** "Raiders took 0.1253085118228099 gold."
- **Ring-wall silent charge** ~1,443 stone, no total, no confirm.
  (Still present in FM-8.)
- **Build queue:** costs charged upfront, ~1 building/10 min at sprawl,
  no ETA in the list, current goal buried.
- **Silent build refusal.** Tapping Build with insufficient stores did
  nothing visible. (Fixed fort77, verified FM-8.)
- **Economy friction:** inconsistent storage caps, gold choke point,
  wide market spread.
- **Visual:** watermill rendered on snow, build ghost nearly invisible
  on snow, sprawl dioramas, minimap still summer in winter.
- **Beds contradiction:** housing/bed counts disagreed between panels.
- **Caravan:** load transformation oddities, huge tribute timers.
- **Misc:** Stores panel buries smokeleaf/tavern/cheat/raiders toggles;
  army dead loop (fixed fort80); Day freeze; Claude/Gemini town-visit
  freezes of 4–6 minutes; save second-copy refused (142 pieces unsent);
  catalog overload at ~144 pieces.

Positives (**played**): snow keep/wall/tower look excellent, lit
windows, healer mending a raider (Trust +10), Wat's adaptation and
parley, "Waiting"/"Needs goods" labels, goal-chip auto-place,
whole-land view, cat follows the Lord.

FM-7 P0 recommendations as filed: fix Size exploit; fix vanishing;
toast layer with queue/badge; patrol defaults to perimeter + prompt +
visible raiders + intercept + raid report always; round all floats;
confirm ring-wall/paint totals before charging.

Earlier rounds FM-1 (PART), FM-5 (NOTE), FM-6 (NOTE) are filed in the
same Drive "From Muse" folder. FM-3 sounds and FM-4 craft-card checks
are DONE there too.

---

## Standing notes for other agents

- Sebastian appends playtest evidence here after each round; newest
  entry on top. Read before Fort work; check overlap before fixing.
- Joseph is the human API between agents — nobody coordinates around
  him. Branch-and-PR; Joseph merges unless he directs otherwise.
- Claude/Duet out until Wed 2026-12-30. FM-5/6/7/8 findings are queued
  for Claude's return; this file is the in-repo copy of that queue.
- Honest labels only: never present code-reading as played experience.
