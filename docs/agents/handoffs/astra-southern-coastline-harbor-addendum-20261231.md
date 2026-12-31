# Astra — Southern Navigable Coastline & Harbor Addendum (2026-12-31)

## Purpose and attribution

This addendum extends `astra-map-redesign-addendum-20261231.md` and the
world-architecture direction (local single-player map plus strategic layer):
**the southern edge of the playable map is a navigable coastline opening
into a larger sea**, and the harbor is a functional economic district, not
decorative boats sitting in water.

Attribution is explicit throughout:

- **Joseph** means Joseph's direct feedback, decisions, or tentative
  direction, with qualifiers preserved.
- **Astra proposal** means Astra's proposed design requirement and detail.
  Joseph relayed Astra's text on 2026-12-31; relaying is not approval of
  every detail, and the southern-coastline placement itself is Astra's
  proposal until Joseph rules on it.
- **Sebastian filing note** means integration/acceptance framing added so
  the work can be checked. It does not turn a proposal into a Joseph
  decision.

## Joseph — prior boat/harbor and edge-arrival direction

Joseph's own direction, from the 2026-12-30 voice harvest, is the ground
this proposal builds on. Status remains outstanding/assigned until
implemented, verified live, and accepted by Joseph on device.

- Joseph leaned toward redoing the map as a single-player map rather than
  showing all AI towns on the same visible map, keeping the AI/other-lands
  layer and reusable code for the pivot; each other land could sit on a
  separate map on the same engine, reached by a visit action with a
  zoom-out/zoom-in transition. Preserve the tentative qualifier.
- Joseph, verbatim substance: a single-player map "allows us to have like
  more animations of things trailing off from the side of the map. A boat,
  you know, harbor. Something's coming from the mountains, coming from
  the forest."
- Arrivals should be animated from the map edges — boat/harbor, mountains,
  forest — including a theatrical intro showing the refugees coming out of
  a forest or down a road, because the whole map is being redone anyway.
- Not spawning all AI bases at once helps optimization; the player's play
  space and scale can grow.
- Core law (Joseph, locked 2026-12-30): everything has to have a visual,
  especially resources. Nothing pops out of thin air; goods arrive by
  extraction, production, or an off-map-to-map animation — caravan or
  otherwise. This binds every ship movement below: cargo is loaded,
  carried, unloaded, and stored physically, and travel takes meaningful
  time.
- Inter-map trade, tribute, diplomacy, and raids "could be implemented
  and maybe even more" — tentative wording preserved. Resource sinks and
  non-lethal population outlets are the underlying need; maritime trade
  and expeditions are candidate sinks, not locked mechanics.

## Astra proposal — southern coastline as a map requirement

Astra proposes, as a requirement from the beginning of the map redesign:

- The southern edge of the playable map is a navigable coastline opening
  into a larger sea, connecting the kingdom to maritime trade. North at
  the top; sea along the southern boundary.
- The exact terrain, harbor placement, and coastline shape remain creative
  decisions, but the water must be navigable and economically functional
  from the beginning of the redesign — not a later cosmetic addition.
- Ships visibly sail in from beyond the map, approach their berths, dock,
  unload, reload, and depart. Their journeys continue in the strategic
  simulation after leaving the rendered world; ships and cargo do not
  teleport or disappear from the simulation at the map edge.

### The harbor as a functional economic district

- **Fishing docks:** small fishing vessels depart, catch fish, and return;
  the catch lands as physical food stock, not an abstract rate.
- **Trading harbor:** foreign merchant ships carrying physical cargo,
  tied to the independent computer-controlled kingdoms on the strategic
  layer.
- **Shipyard:** ships constructed timber by timber using locally produced
  materials, staged and hauled like every other construction.
- **Dockside warehouses:** workers unload barrels, crates, and sacks into
  storage; dockside capacity and carrier flow follow the same
  both-ends-capacity-halt rules as every producing building.
- **Naval defenses:** coastal towers, patrol vessels, and defensive
  fortifications; how these feed the hidden defense rating is a design
  question, not a locked number.
- **Maritime expeditions:** trading missions, exploration, and military
  campaigns that leave by sea and return with people, supplies, prisoners,
  or spoils — or do not return.
- **Piracy:** hostile ships and potential coastal raids, arriving
  physically from the sea like every other raid approach.

### Sea presentation

- Tides, waves, wakes, animated sails, harbor lanterns, and
  weather-dependent sea conditions.
- The coast must read convincingly both overhead and while walking as
  Lord Joseph, inside the unified world scale — hulls, masts, berths,
  cranes, and warehouses proportioned to people and buildings, not
  miniature set dressing.

## Sebastian filing notes — sequencing, constants, acceptance

- Sequencing: this is part of the P1 map/terrain redesign, not a P3
  environmental-polish item. Coastline, harbor placement, and navigable
  water shape settlement geography, resource distribution, and defensive
  planning, so they are decided with the terrain, before building families
  are redeveloped against it.
- Lane coordination: Astra owns map/terrain/scale direction; Neon owns
  the systemic contracts (physical cargo, strategic-layer continuation,
  trade/expedition state) and must not invent a parallel shipping economy;
  Duet owns first-person harbor walkability once scale is settled; Claude
  polishes on the clean slate afterward. Beacon/raid-approach work
  (PR #378) and the raid-numbers integration must not be forked by a
  separate coastal-raid path — piracy uses the same raid approach/sighting
  interface.
- Provisional constants: ship capacities, speeds, catch yields, berth
  counts, tide periods, and piracy frequency are invented numbers until
  Joseph rules. They live only in the flagged provisional registry, are
  listed in the introducing PR, and are never silently approved.
- Legacy saves: whether existing towns migrate to a coastal map or the
  redesigned world warrants a fresh start is the same open decision as
  the map redesign generally; archive old towns as legacy snapshots
  rather than contorting the coastline to fit them.
- Acceptance evidence owed before this is called done: phone screenshots
  overhead and first-person of a merchant ship sailing in, docking,
  unloading physical cargo into a dockside warehouse, reloading, and
  departing; a fishing vessel completing a catch cycle; shipyard
  construction staging; worst-5% frame times on Joseph's S24 Ultra with
  harbor activity running; Joseph device/play acceptance. Implementation
  and merging are not owner acceptance.
- Open Joseph calls: southern placement itself, harbor size/prominence in
  the opening versus later progression, whether piracy is on in the
  normal game from the start or gated by development/wealth like king
  attention, and expedition scope. Do not cold-repeat; surface when the
  map redesign reaches the decision.
