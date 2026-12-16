# Athenaeum flagship: reading room layer (Grok, 15 Dec 2026)

Builds on #86's four-part Athenaeum journey (threshold, passage, interior preview, open); nothing there is replaced.

Sequence: **city** (viewer, unchanged) -> **exterior approach** and **threshold** (portico and constellation, existing) -> **interior preview** (gallery of shelves, dome and oculus, existing) -> **reading room** (NEW, optional, this layer) -> **the app** (already loaded and usable underneath the whole time).

## Rules this layer keeps
- Never a mandatory step. After the arrival ends *or is skipped*, a 44 px pill "Reading room" is offered for 25 s. Nothing opens by itself. Skip stays the player's immediate skip; the app is usable the moment the overlay goes.
- First frame is synchronous and procedural: one 2D canvas, no media, no shader, no network. The module (about 20 KB) is warmed at idle on the Athenaeum page; if it cannot load, no pill appears and nothing else changes.
- Plain links are the fallback and the primary UI: five rooms are real `<a href>` anchors to the app's own routes (`#`, `#chronicle`, `#index`, `#library`, `#shelf`), plus "Go to the app". Esc, "Back to the app" or any link closes the room and removes `inert` from the app.
- Discoverable object: a loose page on the floor. Linger the lantern (pointer or finger) near it, or tab to it, and it reveals a hidden room (the writing desk, links to `#new`).
- Optional guided look: a "Next room" button steps the lantern and a caption through the rooms. No automatic advance.
- Persistent preference: "Offer this room after arriving" (localStorage `prometheus.ptx.athenaeum.hall` = `off`; absent = on). Nothing else is stored.
- World: reads only the adapter's `runtime.atmosphere()` (a WorldSnapshotV1 view): the hour's phase colours the light shaft, `tint` washes the room, weather rain/snow/fog draws a few drops/flakes or haze, `tier` still/low or reduced motion means a single static frame (redrawn only on input). No atmosphere, time, weather, audio or camera logic of its own; no audio at all.
- Tab hidden pauses the loop. Rotation and resize re-measure and redraw.
- **Interior status: planned placeholder.** The room says so on screen. The art is procedural, not the real interior.

## Files
- `lab/transitions/athenaeum/hall.mjs` the layer. `adapter/adapter.mjs` gets one optional `afterJourney` callback (default null). `adapter/boot.mjs` wires it for the Athenaeum arrival only.
- Tests: `proofs/unit/grok-athenaeum-hall.test.mjs`, `lab/transitions/test/athenaeum-hall.mjs` (emulated browser), evidence in `evidence/athenaeum-hall-20261215/`.
