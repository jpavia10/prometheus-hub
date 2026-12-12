# Kairos Meridian — signature-experience brief (KAI-MUS-06)

## 1. The one interaction

**Drag the year under your thumb.** Kairos opens on the Meridian ring that already exists in `stage.js` — today pinned at top, the next 365 days running clockwise, the 58 fixed dates, Joseph's own events and every pillar's published deadline as marks on it, today's 24 hours inside with the hand on now — but promoted from a decorative stage slot above a long page to the whole first screen and made directly manipulable: one thumb drag rotates the ring so any future week rolls into the thumb zone at the bottom, the marks in that week swell and label themselves as they pass the bottom "reading gate," and lifting the thumb settles the nearest deadline into a single large readout ("Tax deadline · in 23 days · Apr 15") with its collision warning if one exists. A tap on the readout opens that event; a long-press on empty ring at the gate starts a new event on that date. Time pressure becomes something he can feel in the hand: a crowded month is literally a dense, bright arc he has to push through, an empty stretch spins freely.

## 2. What it shows

Only what Kairos truly holds. From `pillar.json`: collection **event** (`prometheus.kairos.events`, title field `title`, searched on `date`, `kind`, `note`) and collection **focus** (`prometheus.kairos.focus`, titled by `date`), plus the owned keys `focus_len`/`focus_end` for the running focus clock. Read-only inputs it already consumes: `prometheus.bus.deadlines` (other pillars' published obligations), `prometheus.odyssey.trips`, `prometheus.kin.items`, and the 58 fixed dates in `fixed-dates.js` with their existing kind colors (federal holiday, tax deadline, clock change, state/court holiday, school). The inner dial shows today's events by hour and the focus hand. Left out, deliberately: the full "Every Deadline / Every Published Obligation" tables, the collision-radar table, ICS import/export, and the 20-method focus catalogue — all stay one tap below the ring, none of them render on the first screen. No weather, no location, no invented calendar sync: Kairos has none.

## 3. The phone layout

390px, one hand, thumb zone = bottom 40%.

```
┌─────────────────────────┐
│ Kairos Meridian  Prometheus│  ← back link stays top (existing .bar)
│      ╭───────────╮      │
│    ╱   24h dial    ╲    │  ring fills width, center ~38% height
│   │   hand on now   │   │
│    ╲               ╱    │
│      ╰─────▼─────╯      │  reading gate at 6 o'clock
│  Tax deadline · 23 days │  readout card (thumb zone)
│  ⚠ overlaps school break│
│ [＋ Add] [▶ Focus 25m]  │  two 56px thumb buttons
│  Today · 3 events    ⌄  │  sheet handle
└─────────────────────────┘
```

The readout card, Add and Focus buttons sit in the thumb zone; the ring's draggable arc passes through it. One tap away (bottom sheet, drag up or tap handle): Today's list, Week, Every Deadline, collision radar, quick-add text field, focus methods, ICS import/export. Back: the existing "Prometheus" link top-right, plus Android/browser back closes the sheet first, then an open event, then leaves the pillar — sheet state pushed to history so back never dumps him out mid-read. Nothing hover-only; every mark is tappable at ≥44px effective target via nearest-mark snapping at the gate.

## 4. Motion and depth

Rotation is 1:1 with the thumb with light inertia and a soft detent (4ms haptic-free scale pulse on the readout) as each deadline crosses the gate — motion exists to communicate density and distance, nothing else animates. The now-hand ticks once a minute, not per second. Depth is two planes only: ring, and readout card lifting 4px when settled. Reduced motion (`prefers-reduced-motion`): no inertia, no detent pulse, ring jumps in 7-day steps via two chevron buttons flanking the gate, readout cross-fades. No WebGL is required at all — this is SVG/canvas 2D like the current stage; if canvas fails, the readout card and Today list render alone and remain fully usable.

## 5. The two most common tasks

Tap counts from pillar open, typing excluded, scrolls noted (counted from current `index.html`/`app.js`: hero + stage, then stacked sections — Natural-Language Quick Add, Today, Focus Clock, collision radar).

- **Add an event:** now = scroll past hero/stage to Quick Add, tap field, type, tap "Add Event" → **2 taps + 1 scroll**. In the brief: tap ＋ Add (or long-press the gate date), type, tap Add → **2 taps, 0 scrolls**, and the date is pre-filled from the gate when long-pressed.
- **Start a focus block:** now = scroll to Focus Clock section, tap a method, tap "Start Method" → **2 taps + 1 long scroll**. In the brief: tap ▶ Focus (last-used method/length remembered in `focus_len`) → **1 tap, 0 scrolls**; changing method is the sheet, one more tap.

Checking "what's next" drops from scroll-and-scan to **0 taps**: the readout is the answer.

## 6. Budget

Largest image: none — zero raster assets, ring is vector. Script added: ≤18 KB minified over current `stage.js` (6.8 KB) + `app.js` (21 KB); `fixed-dates.js` (41 KB) stays lazy-loaded after first paint since only mark positions are needed initially (ship a ≤3 KB position index inline). Frame rate: 60 fps drag on a mid phone — precompute mark angles and labels once (the current stage already learned this: per-frame `toLocaleDateString` cost 9 ms/frame; that fix is mandatory here, no date formatting inside the render loop). Battery: `requestAnimationFrame` runs only during drag/inertia and the once-a-minute hand tick; nothing animates while `document.hidden`, and the starfield canvas pauses with it.

## 7. Three risks

1. **Mark density makes the ring unreadable** where fixed dates, school dates and bus deadlines cluster (e.g. mid-April, December). Test: seed the real 58 fixed dates + 40 synthetic bus deadlines in one month; at 390px every mark at the gate must resolve to exactly one readout, and labels must not overlap the readout card.
2. **Drag fights page scroll** — vertical thumb movement both rotates and scrolls. Test: on-device, 20 drags starting on the ring's lower arc; zero page-scrolls, and sheet drag-up starting on the handle still works.
3. **Date math off-by-one** at year wrap / DST (clock-change marks exist precisely here). Test: unit-test gate date for drags crossing Dec 31→Jan 1 and both clock-change weekends against `fixed-dates.js` entries.

## 8. How to know it worked

Three checks `proofs/run.py` can make at 390×844 with seeded localStorage:
1. First viewport contains the ring, a readout naming the nearest seeded future deadline with correct day count, and Add/Focus buttons — with no scroll (`scrollY === 0` and readout bounding box inside viewport).
2. A synthetic drag rotating the ring by a known angle changes the readout to the deadline seeded at that angle, and tapping ▶ Focus writes `prometheus.kairos.focus_end` ≈ now + `focus_len` minutes.
3. With `prefers-reduced-motion` emulated, chevron step buttons exist, inertia is absent (ring angle equals drag angle exactly on release), and no animation frame runs while the page is hidden.
