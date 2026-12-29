# Fort review · 29 December

[Read Muse’s complete file](https://github.com/jpavia10/prometheus-hub/blob/ddcc050f638ffc239214bc5db4094ff78ff05626/collaborators/FEEDBACK_muse.md). Its December 28 final two hours, Joseph’s quarry direction and the hero brief were absent from the opening description of [#276](https://github.com/jpavia10/prometheus-hub/pull/276). Muse merged the complete report in #295. I compared all 552 lines against that branch. Keep this list as a guide to the source. Playtest observations came from an earlier build.

## Order of work

Use visible player impact, reuse by other systems and cost of verification to choose work. Start with evidence of harm, lost stock, lost progress or unreachable choices. Take small independent fixes when the relevant files are already open. Give substantial building changes their own checked branches. Preserve saves and pricing. Muse integrates and tests the combined release on a fresh town and an existing save.

| Area | What to verify before closing | Overlap |
| --- | --- | --- |
| Events | Reach and dismiss traders, hearings, marriage and parley with panels open. Recover missed choices after expiry and reload on desktop and touch. | #278 and Neon 01. Check that history is visible to the player. |
| Stock and buildings | No capacity, workers or carts from unfinished stores. A building being enlarged retains its old capacity. Stop or account for overflow and track the last cart through full storage, cancellation and reload. | Neon 02 and Astra warehouse integration. Reconcile #278 once. |
| Delivery | Show which material is missing, assigned crews, cart or porter, cargo, ETA and reason for delay even when town stores look full. Check the four-house queue with and without a warehouse. | Neon 03 and the existing construction camera. A report function still needs a reachable screen. |
| Families | Prevent children living without a caregiver. Check births, eviction, drafting and death. Test missing age bands 9–22, age-specific faces, needs, and visible work and recruitment thresholds. | Neon 04 and #278. The reported Beatrice casualty was the adult of the same name. |
| Survival goals | Interrupt nonessential goals during hunger, housing shortage or imminent undefended raids. Resume when resolved. Ensure objective credit follows completion. | Neon 05. Reward amounts require owner review. |
| Army | Preserve a casualty history with identity, age, household and role, warn about missing wall stairs and Stable grade before spending, show losses and recovery after a wipe. Check raid scale, volatile loot, patrols and sending soldiers home. | Neon 06, #278 and earlier raid changes. |
| Food and trade | Verify snow stops outdoor growth, distinguish harvest of an already-ripe crop, and trace goods actually sold against gold. Check goal gifts at capacity and the market enlargement path. | Neon 07. Checking that some goods exist does not prove a sale occurred. Keep the 700 starting food cap. |
| Walls and gates | Reject disconnected lines as enclosures. Test working gates, clear placement guidance, totals, cancellation and undo for rings, paint and field completion. | Neon 08 and earlier confirmation fixes. |

Muse integrated Neon 01–08, the useful changes from #278, and #283, #293 and #294 in #295. The earlier #245 was superseded. #297 includes Carbon’s Theater. #298 added the warehouse manifest, connected site descriptions and a further group of gameplay fixes. Test the corresponding player actions on the combined game before clearing the earlier reports. Preserve the Argus cache and avoid reapplying the original patches.

## Buildings and ordinary play

- **Quarry** — Joseph experienced repeated movement and lost variation. Join adjacent painted tiles into one expanding works. Vary terraces, cut faces and edges. Stagger cutting, wedging, the hoist, trolley and loading from credited production. Use the five internal grades to progress from hand tools through rails, gantry, crane and mechanization. Show construction stages, shared pickups and real stone piles. Compare 1, 4 and 11 or more tiles in Watch work and Watch construction. Measure frame cost. Preserve existing saves, prices, grades and rates.
- **Storage and agriculture** — Check physical scale across the warehouse, granary, wagons, works and consumption. Check timber species totals, itemized costs, cart loads and storage limits. Keep food varieties distinct across crops, orchards, vineyards, bees, livestock and processing. Preserve existing clocks. Review visible warehouse assembly and civic identity at normal zoom.
- **Player and town** — Revisit Lord Joseph after building work. Check adult scale, neck, likeness and clothing in the close view and simplify at town zoom. Use only the existing authorized reference privately. Keep personal images out of the repository.
- **Reliability** — Verify the barracks interior stall, town switching, keep pop-in, phone browser viewport, winter visibility, minimap season, toolbar overlap, map destinations and armed placement after a jump. Recheck confusing fresh-town and backup messages, stale loading text and rank names.
- **Earlier reports** — Use FM-7 and FM-8 to retest regressions around restart, hand limits, carry visuals, tooltips, queue labels, search, prices, watermill placement and grounded trees. Preserve earlier verified improvements. Market size and patrol issues require targeted reproduction. The design proposals for economic constants, fleet caps, tribute and home capacities remain separate from implementation.

## Evidence to retain

Publish actual gameplay images and reproducible checks with the branch. Distinguish code inspection, local simulation, browser play, deployed checks and owner acceptance. Record unresolved failures, including device performance and anything inferred from a controlled fixture.
