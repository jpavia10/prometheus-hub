<!-- doc-status: proposal for review; companion to V4.1; not an approved specification -->
# Environmental interaction vocabulary (P4)

Author: Grok, 14 Dec 2026. Status: **proposal for independent review.** Nothing here is integrated, approved or nominated.
It complements Prometheus Renaissance V4.1 (sections 3 "input", 8.2 "navigation, typography, density and feedback" and P3 "interior scene contract", where an interior hotspot is already `{id, label, actionId, anchor, focus, fallback}`). It does not add an engine; every primitive is a small, domain-local pattern that a scene adapter can host.

## What this is for

Make exploring a place rewarding **without** a reward system. The reward is perceptual: a light that reveals, a door that opens onto depth, a story you chose to read. Interactions are optional. A user who wants the application should never have to find, solve or trigger anything (V4.1 section 3: "never trap focus or force slow transitions").

## Excluded on purpose

No currencies, login or daily rewards, scores, points, streaks, achievements, leaderboards, collectibles, completion percentages, timers with consequence, or counters of "found items". A thing that was found may stay changed (a thread stays drawn, a shelf stays open) but is never tallied. The catalogue validator rejects these words in creative text, and the demos contain none.

## The nine primitives

Every primitive needs five things: a **trigger**, immediate **feedback** (under 100 ms, V4.1 section 11.4), a **reveal**, a **text equivalent**, and a **reduced-motion form**.

| # | Primitive (catalogue id) | What it is | Required equivalents | Demo |
|---|---|---|---|---|
| 1 | Inspectable object (`inspect-object`) | A single object you can turn, tilt or magnify. | Sliders for each continuous parameter; keys for light, turn and zoom; a named caption. | Examine |
| 2 | Point of interest (`poi`) | A place in the scene with a one-line meaning that is always enough. | A list of all POIs, focusable POI elements with 44 px targets, aria-label with the line. | Points of interest |
| 3 | Interactive door (`door`) | A threshold that responds to a deliberate gesture. | A labelled button that does the same thing; no timing dependence. | Mechanism |
| 4 | Artifact examination (`examine`) | Close looking that reveals more than the first glance (raking light, a wipe, a before/after sweep). | A one-step control to reach the revealed state. | Examine |
| 5 | Environmental discovery (`discovery`) | Something noticed because the place behaves a certain way, never because it glows. | Stepped hints (what to watch, what agrees, where it points), plus the text list. | Noticing |
| 6 | Optional narrative (`narrative`) | A short story behind a thing; closed by default; labelled as invented or sourced. | A disclosure button with aria-expanded; the story is never needed to proceed. | Points of interest |
| 7 | Secret passage (`secret-passage`) | A route that is hidden, never required: the app is always reachable another way. | A text-list entry that performs it; a hint ladder. | Noticing |
| 8 | Mechanism (`mechanism`) | A physically plausible device (rings, levers, sluices) that you operate to open or change something. | Keyboard steps with fine and coarse increments, a "do it for me" button, no puzzle timing. | Mechanism |
| 9 | Visual discovery reward (`reward-visual`) | A change in the picture caused by looking: a thread drawn, a mark revealed, a light raised. It persists quietly and is never counted. | The same information stated in text. | Examine, Points of interest |

## Rules that keep pillars from feeling identical

1. **Axes, not templates.** Every catalogue entry declares three interaction axes: *trigger* (how you act: crank, hold, pluck, wipe, tilt), *medium* (what it is made of: brass, water, fabric, light, paper) and *reveal* (what changes: iris, swing, slide, fold, unveil, spill). The catalogue validator enforces that **no two destinations share the full trigger/medium/reveal triple** and that no single axis value appears more than 7 times in 42. A new pillar must find an unused triple.
2. **One signature primitive, at most two.** A destination leans on its own primitive (Observatory: crank and star discovery; Piano: key and hammer). It does not collect the whole vocabulary.
3. **One discovery per place, optional.** A destination may hide at most one discovery or passage, and nothing about the application may depend on it.
4. **Same affordance language, different physics.** Everywhere: nothing important is hover-only; focus is always a visible 2 px pearl ring; a successful action answers within 100 ms; the first response may be a small sound or light change before the larger reveal. Across pillars the feel (weight, speed, material, sound) differs; the grammar (focus, text equivalent, skip) does not.
5. **Text equivalent first.** Every scene hotspot has a semantic element, an accessible name and a list entry before any art exists (V4.1 section 3: canvas interaction must have a semantic DOM mirror; section P3: keyboard/list equivalent, text alternative, 44 px target).
6. **Content honesty.** All narrative in the labs is labelled invented. Any future real-world fact in a scene must be sourced (a caption with the source) or labelled fictional. Nothing is derived from the owner's records: a scene never reveals, hints at or is shaped by private data (V4.1 section 8.2).
7. **Budgets.** Feedback p95 at or under 250 ms as a release floor, and the V4.1 target of 100 ms at the input handler; reduced motion becomes an instant state with a short crossfade (about 150 ms) and the same information; no flash above 3 Hz; audio default off and always muted by the global mute.
8. **Reversible.** Any state a visitor changes can be reset in one control. Presentation state may persist only as an opt-in, resettable, content-free presentation value (see MASTER_PLAN_EXPANSION.md, item 2).
9. **Protected places stay neutral.** At Titan and Midas (gateway-only), Kin (no genealogy records), Continuity (vault) and every locked or private threshold, interactions are decorative and generic. They never read, preview or probe anything, and never show a number.

## Demos (independent, self-contained; open locally, see below)

- `labs/interaction/artifact.html` Examine. A fictional medallion rendered per pixel from a procedural height map under a movable low light. Drag, pinch, keys or sliders. A shallow maker's mark appears only under a low light: a discovery reward with no counter.
- `labs/interaction/door.html` Mechanism. Three rings to align (drag or keys). A pearl sweep, leaves that part, a room with parallax depth. "Open without the puzzle" always available.
- `labs/interaction/passage.html` Noticing. A night study. The flame leans, the dust drifts, a hairline of light shows at a shelf base, and one book sits proud. Tap to step up to a shelf; the book is the latch. The same path exists as text and keys.
- `labs/interaction/poi.html` Points of interest. A panoramic invented quay; seven glints; short line always, story optional; opening a story draws a thread to what it mentions.

All four run from a plain file server: `python3 -m http.server 8765` from the repo root, then open `http://localhost:8765/docs/agents/grok/labs/interaction/`. After a merge the same path would also be served by GitHub Pages; nothing is linked from the Hub.

## What the demos are and are not

- They are **real interactive behaviour**: the medallion is lit in the browser from a height map; the rings, doors, shelf and panorama are live SVG geometry driven by pointer and key events.
- They are **layered illustration, not rendered 3D**: the door chamber and passage use stacked 2D layers with parallax; the quay uses four parallax layers. No WebGL. No prerecorded footage.
- Art is **procedural and invented** in the demo files themselves; no external image, font download beyond the repo's local Outfit, audio or network call.
- Measured responsiveness is **emulated** (see `labs/interaction/evidence/RESULTS.md`); no physical Galaxy S24 Ultra or OLED ultrawide was used.

## Integration notes (not done)

A reusable layer would be an adapter that turns the interior contract's hotspot (`{id, label, actionId, anchor, focus, fallback}`) into one of the nine primitive types plus its text equivalent and reduced-motion form. No such adapter exists yet; this document is its requirements. Do not wire any of it through `city-atlas/viewer.js`, `index.html` or `sw.js` without ChatGPT's coordination.
