# Prometheus V4.2 • work still owed

16 December 2026 Pacific • Start here after a context reset. [Production map](RENAISSANCE.md) · [Atlas](../../city-atlas/atlas.json) · [Proposal records](../pillars/proposed.json) · [Forge](../agents/exchange/tasks/)

## Claude • start with a release

Take the implementation offer **FX-20261216-CLAUDE-JOURNEYS**. Read current main, open PRs and claims for the files you will touch. Use the owner's V4.2 authority for reversible public changes. Start with the first unfinished journey below. Implement, test, publish, then take the next. Do not wait for a scene audit. A narrow PR with working code is useful if your environment cannot publish. Leave exact head, checks, changed routes, what you actually exercised and the next failing step. No scheduled runs or paid services.

At Hub f140c202 and Worlds e6bf462, all 40 local index responses matched the checkout. **13 explicitly show a placeholder**, 27 serve local applications and two more are external gateways. The 42 room paintings and 65 registered room-to-app actions establish neither working workflows nor visual quality. The owner has not accepted any pillar by implication. The original 15 Hub PRs have been integrated or reconciled. Aether's distinct optional study in Worlds #1 stays separate from the 8K release. Check current heads and outstanding CI before changing either.

1. **Mythos first.** Keep Duet #117 and #127. Exercise the shipped [Living Table](https://jpavia10.github.io/prometheus-hub/pillars/mythos/#table) and current archive picker. Complete the shortest missing steps from finding a private prompt or transcript to using it as a draft, committing an event, branching, reloading either branch and undoing without losing the original. Give the player an inspectable change history and a clear path back to the source. Never publish imports. Verify unknown fields, duplicate identifiers, conflicting edits, malformed saves, failed writes, recovery and rollback with synthetic fixtures. Preserve original bytes, IDs, provenance and older readable content. Never infer device contents from Git. Separate arbitrary fictional facts from supported presentation cues in capabilities.json. Test unsupported cues with no mutation. Keep inference optional.
2. **Calliope next** as the first actual placeholder removal. Build the reading and return journey below. Reuse Athenaeum's knowledge API where appropriate. Keep private text local and usable without a network account. Reading and research must be individually useful.
3. **Athenaeum and Kin.** Extend the shipped Question Desk to compare two cited passages, open each source in context, and resume the same investigation. In Kin start from a branch, follow an evidenced person through time and place, inspect citations and conflicts, return to the same family focus. Preserve household vs lineage semantics. No invented people, dates or evidence. Reuse existing stores. Avoid schema changes just for presentation.
4. **Continue down the gaps below** one complete workflow at a time. Keep the direct route and make the room object open the relevant action. Verify return to the same object, keyboard, portrait touch, desktop, reload, reduced motion and cold/warm offline behavior. Real UI actions with results matter. Preserve the owner's ability to skip spatial navigation. No generic card reskins or relabelled placeholders.

### Thirteen reserved destinations

> **21 Dec 2026: none of these is a placeholder any more.** All thirteen workflows below shipped on 17 December ([what each does](../review/CLAUDE-JOURNEYS-2026-12-17.md)). They still opened as one template with empty shelves, so Claude is rebuilding them as [places](PLACE.md): the painted object works, and there is something to do before any record exists. Calliope is live; the other twelve are in progress with Claude. The table is kept as the record of the first release.

These are proposed first releases in order, not feature claims. Keep a page marked planned until it actually works. Follow docs/pillars/C1-DECISIONS.md and reconcile the atlas, deck, registry, local manifest, room objects, service worker and count-dependent tests together. Preserve routes and update the expected identities in city-finder and placeholder-foundations proofs without weakening the checks.

| District / ID | First usable workflow |
|---|---|
| Theatre / calliope | Open a local text, adjust type, bookmark a passage, close and resume at the same location. |
| Foundry / iris | Compare two local asset versions at matched zoom with a wipe, record provenance and export a decision. |
| Acropolis / academia | Turn a cited passage into a practice exercise, attempt it and resume missed items. |
| Acropolis / archimedes | Adjust a physical model, measure its response, compare two trials and reset. |
| Sanctum / elysium | Choose a quiet view, control sound and motion, hide UI and restore it without a score. |
| Theatre / dionysia | Curate a program, play an owner-selected local clip and recover the playhead. |
| Theatre / orpheus | Arrange a listening queue, play local audio and return to the selected track. |
| Acropolis / aesthetica | Sequence a local exhibition, walk it full-screen and reopen the saved order. |
| Foundry / daedalus | Inspect a device, associate a service event and recover its history without credentials. |
| Hearth / ambrosia | Keep original recipe quantities, scale a copy and follow the steps in cooking mode. |
| Hearth / demeter | Open a bed, record a planting and view its dated care history. |
| Hearth / artemis | Choose a companion, record a care event and revisit its private timeline. |
| Old Town / chronicle | Draft a private dated memory, attach an existing source and find it by period. |

### Existing applications still need task-level proof

For each group, exercise the actual action and return, record the first failure, then fix a demonstrated gap. A rendered page earns no quality verdict. Use synthetic data and respect current agent ownership.

- Observatory, Aether, Kairos, Hermes, Polis and Records — reach the selected chart, forecast interval, day, draft, event or source, preserve selection and handle missing data honestly.
- Hearth, Garage, Bastion, Apollo and Argus — follow a room object through house inspection, service entry, reserve scenario, meal entry or photo inspection. Test cancellation and reload. Keep photos private.
- Sylade, Marketplace, Games, Piano, Foundry and Forge — verify profile-only scope, order flow, title detail, practice, design and assignment retrieval. Maintain direct access.
- Atlas, Icarus, Odyssey and Quartermaster — check dated entries, journal, itinerary and stock history. No trades. Quartermaster receipt workshop remains a simulation. Prove cancellation, replay and multi-item atomicity before any live receipt writes.
- Privacy, Aegis and Continuity — synthetic negative tests only for protected operations. Never log secrets. Preserve vault authentication, encrypted exports, corruption handling and stale-write guards.
- Titan and Midas are gateway-only. Fleet stays paused. Keep original art, owner archives and records private. Existing browser storage and prior history cannot be certified or erased by a deployment. No history rewrites. Maintain one cleanup ledger with callers, recovery revision and bytes removed. Defer uncertain deletions.

## Independent visual commission • every scene

**FX-20261216-WORLD-INVENTORY** is a separate inspection assignment. Pause mass effects changes. The creative goal is a world whose individual objects behave believably while its painted geometry stays fixed. A plain still is preferable to an obvious overlay. Do not use the V4.1 workbench as evidence for production.

Run `node tools/review/world-inventory.mjs ../prometheus-media-worlds > /tmp/world.json` with a local Worlds checkout, or omit the path to fetch only the checksum-pinned cue map. The generator joins the actual 94 full-size assets to production URLs, logical coordinates, room actions and the current source registrations. It marks every scene uninspected. It never reads a personal store. Keep one separate observations file, resume by asset ID and checksum, and review changed revisions again.

1. Inspect the still independently first. Sweep overview and overlapping close crops including borders, distance, windows and reflections. Cover city, all nine districts, 42 exteriors and 42 interiors. Inventory every visible source and receiver before reading registered cues. Mark absences, uncertain cases and intentional stillness explicitly. Sample each district and scene type early. Never extrapolate from a single district.
2. Compare the normal route in motion to that inventory at the same camera. Log missing, displaced, leaking, late, implausible or already convincing elements. Include cold first paint, zoom/pan, phone crop, reduced motion, idle, threshold and return. Check actual weather and preview separately. The exterior renderer has registrations for city and seven districts only. Agora, Sanctum and all pillar exteriors lack individual registrations at baseline. Rooms use a different compositor. Keep all six protected threshold views neutral.
3. Return one versioned JSON file keyed by asset ID with art SHA, tested Hub revision, route, viewport, camera, condition, inspection state and evidence. Each element needs a stable ID, type, logical source point or polygon, depth, foreground exclusions, affected surfaces, timing, dependencies, observed defect, priority, proposed technique and stationary control region. Include public proof references. Avoid private content. Record partial coverage honestly. Existing masks are hints.
4. Group fixes by physical behavior across districts. Prove representative near and distant examples on unrelated scenes before scaling. Avoid generic gradients, repaint jumps, full-frame filters, global image warping, decorative hotspots and arbitrary effect counts. Use one scene clock, camera transform and shared lifecycle. Keep art fully visible if effects fail. Pause hidden scenes. No mass generation.

| Family | What convincing motion requires |
|---|---|
| Flame, lamp, oven | A stable fuel source, varying tongues, localized reflected light and separate glass panes. The city ledge lantern currently lights its black divider. Protect bars, rims, logs and grates. The Hearth district oven, tower brazier, room fireplace and exterior lamps are examples, not the scope. |
| Lighthouse, light and shadow | Lens and housing occlusion, falloff, atmospheric scattering only where warranted, interrupted illumination and a corresponding water response. Never swing a flat wedge. |
| Water | Confine reflections to water. Keep boats, banks, stone and stems stationary. Trace every spout into a gravity-driven stream, impact, spray, expanding rings and fading disturbance. Include Civic Forum, wells, cascades and coastal water. |
| Smoke, weather and sky | Anchor smoke at real vents. Share wind across smoke, foliage, cloth, mist and precipitation. Layer clouds and fog by depth. Keep stars behind cloud and architecture. Keep rain and snow outside roofs and walls, with contact effects on appropriate surfaces. |

Use the [art and weather decisions](RENAISSANCE.md#city-artwork-decisions). Frazier Park default, travel opt-in, minimal clock and weather, automatic refresh. Eight registered time paintings remain a target. Seven alternate main city paintings are outstanding. Preserve 8192 × 4096 on all devices, original framing, seasonal continuity, weather intensity separate from ground cover, and private Drive backups. No fabricated native detail. No multiplying all combinations without evidence of need.

Separate implemented, committed, merged, deployed, exercised and owner accepted in every handoff. Report the exact visit link, revision, defects left and meaningful visible change. Do not use PR count, frame differencing or workflow success as artistic approval.
