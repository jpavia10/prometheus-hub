# Fort feedback ledger · 2026-12-29 (fort161 integration)

Standing rule (Joseph, 2026-12-29): ALL substantive Joseph gameplay criticism,
requested features, visual complaints and design preferences are forwarded to
development agents through shared repository feedback files, in dated categories
separate from Muse's independent playtest findings. Substance and specificity
are preserved — not sanitized into vague suggestions, nothing silently omitted.
Status per item: outstanding / assigned / implemented / verified / owner-accepted.
Implementation alone is NOT owner acceptance.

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
  Bank/Graveyard not yet delivered. Neon: no new Drive deliveries since
  fort157 packages. Gravity: gravity/fort-produce-crate branch (produce
  components, unwired, no PR/handoff) — not validated, not integrated.
  Gemini Drive cycles 57–66 atmosphere patches await Joseph visual judgment.
- Genuine blockers: physical handset/installed-app click-through and
  existing-save verification owed; browser-proofs (fort) CI failure
  pre-existing since before #299, cause not isolated (logs need admin).
