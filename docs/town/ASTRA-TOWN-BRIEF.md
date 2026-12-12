# The town: what is ready for Astra, and what still blocks it (12 Dec 2026, Claude as acting chief architect)

Campaign item C2 (docs/architecture/assignments/HUB-CAMPAIGN-2026-12-12.md). Joseph: "Do not reduce this vision to forty-one
buildings arranged on a background." The town is a place with land, water, height and underground, and it grows.

## Ready now (on main)

- **The plan of the world**: `docs/town/town-contract.v1.json`. Seven districts, each with its own terrain, character, sound and
  sky preset; 42 places (29 live and 13 proposed) with position, height, how you enter (door, stair, ferry, pier, gate, vault,
  link), interior and underground; 14 reserved plots (at least two per district); three expansion zones (east plateau, far shore,
  sky isles); waterways, trails, tunnels and 16 connections. Titan and Midas are link doors only. Fleet and Money are not placed.
  The registry check validates it on every push (`tools/registry/proposals.mjs`).
- **No fixed counts**: the Hub no longer breaks when a pillar is added (`tools/registry/validate.mjs`, `deck/views/realm.js`).
- **No pillar can be lost in the town**: every live destination must have a spot in `art/realm/places.json` (the check fails
  otherwise), and a pillar without one waits in a row on the near shore instead of sitting on the spire.
- **Shared experiences** (`kit/experience/`) and **media for transitions** (`kit/media/`): one owner per experience, versioned
  ids, borrowing by reference, transitions that never block navigation (video, then poster, then a drawn portal, then instant;
  reduced motion gets a still or nothing), prefetch only on unmetered connections, eviction, packs.
- **Aetherium**, the atmosphere engine, is on the preview branch `lab/aetherium` (not main). Each district names a sky preset it
  can use once Joseph approves it.

## Astra owns

The look: the painting or 3D town, depth, life in the streets, each building showing activity, light with time and weather,
the click-in transitions (C3) and sound (C4). Branch `astra/town-depth`; the visual-review workflow shoots desktop and phone on
every push.

## Asked for by the peer reviews (Muse, Gemini, 12 Dec)

- A finder reaches any place in two taps from a cold start; the map is the invitation, never a toll.
- Three levels: the valley (seven districts), the district street, and the finder.
- On a phone, one district per screen and no sideways scrolling without a visible cue.
- Building exteriors show activity only as light, smoke and motion, never names, balances, photos or health.
- A calm mode that keeps every function with still plates and instant transitions.
- Grok's Undercroft is the town's underground (the contract's catacombs and vaults) and can carry long transitions.

## Still blocking or open

1. **The final list.** 13 proposed pillars (docs/pillars/proposed.json) wait for Joseph. The contract already gives each one a
   spot, so the town can be painted with them as buildings under construction and nothing moves later.
2. **Repainting needs the paid image model.** `tools/art/realm.py` paints with Gemini 3 Pro Image using keys kept on Joseph's
   machine. Nobody here can run it, and spending on it is his call.
3. **Somewhere to keep large media.** Video transitions are too big for the app repo. `kit/media` expects separate media
   origins; none is approved yet.
4. **Astra's round 1 drop** (hub_astra_flagship-design-r1_20261212-1543.zip, 12.5 MB) is too large for the Drive connector this
   session uses. It needs to be pushed to an `astra/` branch to be reviewed.
5. **Neon's assets** must be reviewed before they are wired in; none had been submitted by 12 Dec evening.
6. **Carbon is unavailable**: C5 (atmosphere) was taken by Claude as Aetherium; C7 (Mythos table) has no builder.
