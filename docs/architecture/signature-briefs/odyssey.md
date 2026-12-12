# Odyssey · Trips & Away Mode — signature-experience brief (ODY-MUS-06, Muse, 2026-12-11)

Grounded in `pillars/odyssey/pillar.json` (collection: `trip`; mission: "Trips, away-mode orbital switch, mountain pass readiness & packing lists synced with Kin and Bastion"), `index.html`, `app.js`, `trip.js`, `odyssey-data.js`, `odyssey-extra.js`, `basemap.js`, `globe.js`, `cities.js`, `photos.js`, `us-photo-places.js` at hub main, 2026-12-11. Current UI: one long page — Home base anchor, Trip files board, Regular routes, Atlas, Notes on the places, File a new trip, Mountain House Departure Lockup & Return Thaw; trip files carry legs/stops, budget, packing, "Play the trip."

## 1. The one interaction

**Scrub the route arc.** Odyssey's signature is the great-circle arc from home base to destination, drawn over the map of the trip's real stops — and the thumb rides it. Joseph drags along the arc from the mountain house outward; as his thumb travels, the trip unfolds in order: each leg/stop lights as he passes it, with its date, nights, and stay; the packing list and lockup checklist fill in beneath, item by item, in the order they must happen; at the far end of the arc sits the Away switch — arriving there and holding for a beat throws the house into Away Mode. Scrubbing back home runs the Return Thaw in reverse. One continuous gesture is the whole trip: leave, be away, come back. It is the only pillar where distance itself is the interface, and it uses the one dataset no other pillar has — where he is going, leg by leg.

## 2. What it shows

Exact records and fields, all already in the pillar:

- `trip` collection (`prometheus.odyssey.trips`), title `name`, search text `dest`, `stops`, `notes`; record fields today: `name`, `dest`, `start`, `end`, `nights`, `stops`, `legs`, `notes`, `booked`, `car`, `miles`, `stay`, budget fields (`perDay`, `sheetTotal`, `sheetWithContingency`, `contingency`), `packState`, `homeState`. New-trip context flags: `cold`, `rain`, `beach`, `work`, `car`, `kids`.
- Away state: `prometheus.odyssey.away`, publishes `odyssey.away` and `deadline:odyssey`; reads `prometheus.bastion.items` (gear cross-check) and `prometheus.garage.odometer`.
- Generated content already shipped: packing list derived from nights/weather flags/trip kind (`packingList` in `trip.js`, every line traces to a rule), departure lockup & return thaw checklists (furnace never below 55°F, drained hoses/sillcocks, cat fountains to MAX, chains for one drive axle, 35 psi cold tires — household-specific lines already in code), regular routes with distances from home, Atlas of places visited (`visits`, `lat`/`lon`, `year`), cities and photo places, globe/basemap rendering, "Play the trip."

Left out of the arc surface: the Atlas, photo places, city notes, and budget sheet detail. They stay one tap below. The arc shows one trip — the next departure — because leaving is a singular act. No booking, no live traffic, no location tracking is invented; the footer already promises "nothing books anything," and the brief keeps that.

## 3. The phone layout

390px, one hand — designed for the driveway moment the hero names ("Leave nothing to the driveway moment").

```
┌─────────────────────────────┐
│ Odyssey · Trips & Away      │
│ Leave nothing to the        │
│ driveway moment.            │
│  ⌂ home ─────╮              │  arc over basemap, stops as nodes
│        ●─────●───✈ dest     │  thumb scrubs along the arc
│ Leg 2 · Bakersfield · Fri   │  current leg readout
│ 2 nights · stay booked ✓    │
│ Pack: chains ✓ meds ○ …     │  packing fills as thumb advances
│ Lockup: furnace 55° ○ …     │
│ [Away: OFF — hold at dest]  │  thumb-zone switch
│ Trips · Atlas · Routes      │  one-tap shelves
└─────────────────────────────┘
```

- Thumb zone: the arc scrub itself (the arc's hit band is ≥56px tall), the Away switch, and pack/lockup checkboxes as they surface. Scrubbing is an accelerator: tapping a stop node jumps the readout there, and the full lists remain scrollable below.
- One tap away: trip files board (all trips, by year), File a new trip, Atlas, regular routes, budget sheet.
- Back: browser/PWA back from a trip file or shelf returns to the arc at the same scrub position (hash state per trip); Away state is never toggled by navigation — only by the deliberate hold. Header link exits to the desk. Nothing hover-only; nodes are buttons with names/dates as text, not just dots.

## 4. Motion and depth

- The arc draws itself home→destination on load (600ms), then is still. While scrubbing, a marker rides the arc under the thumb, passed legs solidify, upcoming legs stay dashed, and the readout cross-fades leg to leg. Motion means progress along distance — the one metaphor the data owns.
- Depth is cartographic: basemap dimmed under the arc, home anchor raised, destination node largest; the globe view (`globe.js`) remains the Atlas's ornament, not the departure surface's.
- Reduced motion: arc appears fully drawn, scrubbing steps leg-to-leg without marker travel or cross-fade; Away hold still requires the hold (it is a safety gesture, not an animation) with a static progress ring replaced by a filling bar.
- Without WebGL: the arc is SVG over the existing basemap; if the basemap fails, the arc renders over a plain midnight field with stop names — legs, dates, packing, and lockup are the content and none of them need a map tile.

## 5. The two most common tasks

1. **Departure check: packed? house locked? Away on?** Now: open pillar → find the trip file on the board (scroll) → open it (1 tap) → work packing list and lockup checklist in separate sections → set Away (more taps, sections apart). In the brief: next trip is the home surface; scrub the arc once and packing + lockup surface in order; hold at destination to throw Away. Taps: scroll + open + section-hunting → 1 scrub + 1 hold, checkboxes as needed.
2. **File a new trip.** Now: scroll to File a new trip → Trip name/Destination/Depart/Return + context flags (cold/rain/beach/work/car/kids) → Create trip file (1 tap + fields + scroll). In the brief: "File a trip" is a thumb-zone button beside the Away switch (1 tap to the same form); on create, the new trip becomes the arc. Taps: scroll + 1 + fields → 1 + fields, and the result is immediately the home surface instead of a board entry to go find.

## 6. Budget

- Largest image: existing basemap/photo assets only; the arc surface adds no raster. Trip cover photos, where already present, capped at 120 KB and lazy-loaded below the arc.
- Script added: ≤ 16 KB uncompressed for arc scrub + readout sequencing, reusing `arcSVG`, `legsHTML`, `packingList`, `setAway`, and checklist state in `app.js` (59,845 B today) / `trip.js`. No mapping library — hub rules already forbid CDN map tiles; basemap stays in-repo.
- Frame rate: scrub updates marker transform + readout text only; 60 fps target on a mid phone, leg changes throttled to node crossings.
- Battery: no ambient animation after the one-time arc draw; nothing runs while hidden; Away Mode publishes state, it does not poll. Globe rotation, where used in Atlas, pauses off-screen.

## 7. Three risks

1. **Away thrown accidentally — or not at all.** The hold gesture must be deliberate yet discoverable; a house left un-Away'd or Away'd while occupied both matter. Test: tap (no hold) never toggles; 800ms hold toggles exactly once and publishes `odyssey.away`; state survives reload and is readable as text ("Away: ON since Fri"), never color alone.
2. **Scrub order vs checklist truth.** Packing/lockup items surfacing "in order" must not hide unchecked items behind scrub position. Test: seed a trip with unchecked critical lockup items, scrub to destination without checking; Away hold must warn listing the unchecked criticals (furnace, water, cats) before confirming.
3. **Legs/stops data gaps.** Trips without legs on record must not draw a fake route. Test: seed a trip with `dest` only, no `stops`/`legs`; arc renders home→dest as a single dashed leg labeled with the destination and dates, no invented intermediate stops.

## 8. How to know it worked

Three checks `proofs/run.py` can make at 384×832, seeded localStorage:

1. Seed a next trip with 3 legs; assert the arc SVG exists with 3 stop nodes, the readout names leg 1 with its date/nights, and scrubbing (simulated drag) advances the readout to leg 2 then 3 in order.
2. Hold the Away switch 800ms with all critical lockup items checked; assert `prometheus.odyssey.away` is set, the switch reads ON as text, and a plain tap beforehand did not toggle it.
3. Assert pack/lockup checkboxes surfaced during scrub write the same `packState`/`homeState` the trip file shows (open the file, states match), and with `prefers-reduced-motion` the arc is fully drawn with no running animation while scrub still steps legs.
