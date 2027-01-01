# Astra handoff — ready on fort225 (2027-01-01)

Joseph: "Is there anything else you could fix before it gets handed back to
Astra? I don't want it wasting time on bullshit." Sebastian audited the easy
blockers and fixed the safe bundle as fort222. Astra's lane is unchanged and
not pre-empted: masterpiece handcrafted terrain/map, unified scale, inn,
Lord Joseph. Terrain quality is NOT approved; world redevelopment is NOT
complete. Nothing here is owner-accepted; Joseph Galaxy close/reopen decides.

## URGENT fort225 update — builders build again (PR #475)
Duet PR #475 merged (1dd0e973) on fort224: fort222 stored workforce count
as `this.hands`, shadowing Realm.hands(), so ordered buildings stayed 0%,
cards would not open and redraw stopped. Count renamed `this.workers`; no
rule, price or count changes. PR evidence: cottage stands within 150 seconds
vs 0% after ten minutes; regression test added. Fort set 26 red reported;
one new fort222 villagers red (`they stay who they are`) remains follow-up.
Not phone-tried and NOT owner-accepted — Joseph Galaxy close/reopen, HUD
fort225, and a completed build order decide. Stamp/cache fort225.
Astra is ready to work from this foundation; do not redo fort222-225 cleanup.

## Fixed in fort222 (Sebastian)
- Workforce/eaters from actual people: realm census hands = residents age>=14
  not in army (fallback beds-derived folk only before people exist); work
  ratio, spare gatherers and food eaten follow arrivals, not beds. Children
  no longer work. Beds still cap population and trigger arrivals.
- Visible loose-stone gathering: spare gatherers get errand trips out to open
  ground and back carrying stone (errands.js gather trips, crowd passes
  R.looseStone.people, exempt from haul filter). Rate was already exposed
  fort218; now bodies match it.
- Settlers on the road visible: pop button aria/title shows pending count.
  Arrival toast/chronicle already existed (fort219).
- Camp carts keep lanes: the two handcarts offset opposite sides mid-route
  (faded at ends, continuity/speed tests green). Measured before: cart-cart
  min distance 0.000, people min 0.000, 261 close pair-samples. After: carts
  separate mid-route; shared-destination crossing and standing-pair proximity
  remain — Claude camp lane owns the full non-overlap fix.
- First wagon persists: after camp packs, wagon 0 stays parked at its bay
  (no horses) as the saved caravan cart instead of vanishing with the camp.
  Dismantling the other two into camp / caravan use remains Claude camp lane.
- CI reds from stale expectations fixed: GOALS count 39->40 (quarry4),
  PR23 provenance pattern (per-batch), active-world raid test past fort220
  first-raid floor, first-light wood 220->429 (fort217 manifest),
  integration-audit provisional count 43->46. Fort unit suites green locally
  (121 pass in fort-* + camp-raising; inspector suites 57 pass after fetching
  sparse modules, remaining 2 stale fixed above).

## Audited, already done, left alone
- Carrier truth: foreman waits-for carrier/source/ETA (fort209).
- Progression concealment basics: veiled late buildings (fort220).
- Save/sync isolation, SW comma repair, shell completeness (fort216).
- SW cache/stamp consistent at fort221, bumped fort222 with this bundle.
- Open PRs: #462/#463 already closed. #310 (old Beacon, superseded by
  fort205) and #279 (stale Gemini Cycles 35-44) closed superseded.
  #378 Beacon raid hooks: adapt, do not merge stale — Astra.
  #137 Astra doors draft: Joseph phone acceptance.

## Still owed (not Astra bullshit, named owners)
- Claude camp: full non-overlapping unload paths, wagon dismantle/reuse split.
- Visible settler walk-in landed fort223; Joseph acceptance owed.
- Joseph Galaxy acceptance: fort217-225 (incl. builder fix), Beacon, film,
  sun/moon, cottage, title, flashing, Batch007, Atlas travel/trade/raid.
- Neon Batch008 npc_0281-0320 relayed; cumulative 1,400/2,500.
- Gemini Cycle90 integrated fort224; Cycle91 feedback left.
- Governing document Joseph approval; 100%-caught-up + ChatGPT check prompt.

## Astra lane, clean foundation
Single-active-world default (fort212), campaign continuity (fort216),
opening economy sane (fort217-220), settlers off-map/walk-in (fort219/222/223), builders fixed (fort225).
Start: handcrafted masterpiece map — southwest coastline/sunset/harbor,
river, forests, scale, inn. Do not spend the lane on the items above.
