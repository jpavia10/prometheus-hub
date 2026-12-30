# Astra inspiration brief · Notre-Dame construction reel · 2026-12-29

Status: outstanding — assigned: Astra. Implementation is NOT owner acceptance.
Joseph does no relay work on this: Sebastian filed it, Astra reads it here.

## Joseph — Direct feedback (2026-12-29 21:44 PST, verbatim substance)

> "figure out how to use this to give Astra inspiration so I don't have to do
> any work this is a very good example of the construction that almost is the
> same animation style."

Source Joseph sent: Built3D reel, "There's a forest hiding inside the roof
of Notre-Dame — here's how you build it, from the mud to the spire"
(2026-12-29): https://www.facebook.com/reel/2401687407286552/

Use it as inspiration for construction staging and animation grammar only.
Do not copy its assets, narration, or shot list. The point Joseph is making:
this is almost the same animation style the Fort should already feel like —
a building assembled in legible physical stages, where every phase exists
because the previous phase created a problem, and weight visibly goes
somewhere real.

## What the reel does that the Fort should steal (the grammar, not the content)

1. **Staged construction, never pop-in.** Foundations → columns → arches →
   walls → buttresses → roof → vault → towers → windows → spire. At every
   moment the structure on screen is exactly as built as the work done so
   far. Fort equivalent: every building grade rises piece by piece —
   footings, frame, walls, roof, fittings — synced to actual delivered
   materials and worker tasks, not a progress bar over a finished model
   fading in. This is Joseph's standing physical-truth rule; the reel is
   the reference for how it should *read* at a glance.

2. **Each phase solves the previous phase's problem.** Pointed arches
   because round arches shove sideways. Flying buttresses because the
   vault pushes thin, window-filled walls outward. Roof before ceiling
   because rain would destroy the work. Spire standing on the four main
   pillars because it must not touch the thin vault. Fort equivalent:
   construction stages should show cause and effect — bracing before
   height, scaffolding before upper walls, roofing before interior
   fittings, drainage (gutters, spouts) as a visible finishing stage.
   A player watching should be able to say *why* each piece appeared.

3. **Materials are staged, transported, and prepared before the lift.**
   Stone arrives by boat, is cut to size on the ground ("you can't fix it
   up there"), oak frames are fitted together on the ground, every joint
   marked, taken apart, and raised again on top. Fort equivalent — and
   this is Joseph's direct feedback from earlier tonight (2026-12-29
   21:03 PST), filed in the feedback ledger: a lumber camp / sawmill (and
   by extension every producing building) must show its internal
   inventory, goods must be physically transported to the warehouse, and
   production must stop when internal storage reaches capacity until
   enough is transported out. Prefabrication yards, staging piles at
   proper scale, and cut-to-size preparation areas are the visual form
   of that rule. A building site should accumulate visible material
   before it consumes it.

4. **Lifting is a machine with people in it.** When ladders run out, a
   treadwheel crane appears — two men walking inside a wooden wheel, rope
   winding, block rising. Fort equivalent: hoists, cranes, and scaffolds
   that appear when the work outgrows ladders, operated by visible
   workers with their own animations (standing rule: humans complete
   tasks with their own animations). The warehouse hoist and quarry
   machinery from fort158–fort160 are the start; construction sites
   generally need the same treatment, scaled by grade.

5. **Load paths are visible.** Ribs run down into columns, thrust runs
   out through buttress arms, lead roof weight presses walls down so
   they cannot tip, iron staples lock blocks together inside the stone.
   Fort equivalent: thicker bases, buttressing on tall/heavy buildings
   (keep, town hall, mage tower when it exists), visible tie-beams and
   bracing, and upgrade grades that add structural members — not just
   decoration. Whole-site upgrades (fort160 quarry) already move this
   way; civic and military buildings should read the same.

6. **Water and weather are construction problems.** Gutters carved down
   the buttresses, gargoyles spitting rainwater clear of the walls, roof
   sequenced before the vault. Fort equivalent: eaves, gutters, spouts,
   and drainage details as finishing geometry on larger buildings, and
   winter/snow behavior that respects roofs and covered storage.
   (Winter production landed in #302/fort161; the visual side is the
   open half.)

7. **The camera teaches.** The reel cuts between whole-structure views
   and close detail (a staple, a joint mark, a keystone dropping in) so
   scale and mechanism both land. Fort equivalent: Watch/close views
   should frame the active construction mechanism — the hoist, the
   staging pile, the frame being raised — the way the cart camera
   (fort160) follows a loaded cart. Detail is information, not garnish.

## Concrete asks for Astra's next construction-facing round

- Pick one flagship building (keep or town hall preferred — Joseph
  directed tonight that both get defensive features: town hall light
  arrow fire, keep cannon/barrage; mage tower as a spellcasting
  defensive tower) and rebuild its construction sequence to this
  grammar end to end: footings → frame → bracing/scaffold → walls →
  roof → fittings → drainage, materials staged visibly on site,
  hoist/crane operated by workers, no stage appearing before its
  materials arrive.
- Apply the same staging template to producing buildings together with
  Joseph's internal-inventory rule: visible internal storage, physical
  transport out, production halts at internal capacity. The reel's
  cut-to-size yard is the model for the preparation/staging area.
- Structural readability pass on tall/heavy buildings: buttressing,
  tie-beams, thicker bases, grade upgrades that add members.
- Keep phone performance honest: Joseph's 2026-12-29 speed test showed
  60 fps headlines but 100–233 ms worst-5% frames at Claude close/Home
  views, plus occasional black flashes early in the experience
  (suspected shader/texture warm-up on first sight). New construction
  animation must not worsen worst-frame time; warm up shaders/textures
  during loading where feasible. Report worst-5% frame times, not just
  average fps, in the handoff.
- Evidence required: before/after captures of the full construction
  sequence at phone size (start, mid-frame, roof-on, finished), Watch
  close view of the lifting mechanism, and a staging yard filling and
  draining. Green CI is never acceptance; Joseph's tap path is.

## Binding constraints (unchanged)

- Physical truth first; economy numbers are backend tuning, second. No
  economy constants, transport capacity, or carrying changes without
  Joseph's approval. Base food cap 700 stays. AI towns never charged.
- Saves and all 512 detail plates preserved. No test weakened.
- Priorities 45% visual/immersion, 30% interaction/usability, 15%
  cohesion, 10% engineering.
- Related ledger items: `fort-feedback-ledger-20261229.md` (raid
  defense-rating design, quarry implemented-not-accepted, Lord Joseph
  model, warehouse animation). This brief adds the construction-staging
  reference Joseph asked Astra to absorb without Joseph doing relay work.

## Status tracking

- [outstanding — assigned: Astra] Construction staging grammar above,
  flagship building first.
- [outstanding — assigned: Astra] Producing-building internal inventory
  + transport + halt-at-capacity (Joseph direct, 2026-12-29 21:03 PST).
- [outstanding] Owner acceptance: Joseph plays it on his phone and says
  so. Nothing here is accepted by being merged.
