# Apollo Temple — signature-experience brief (APO-MUS-06)

## 1. The one interaction

**Close today's rings with your thumb.** Apollo already computes the right picture in `stage.js` — five rings (steps, sleep, training, water, protein) filling against Joseph's own goals, a 30-day crown of lights around them, the streak in the middle — but it sits as a stage ornament above a long logging form. The signature makes the rings themselves the log: each ring is a thumb-draggable arc in the lower half of the screen; dragging around the protein ring sweeps it fuller in 10 g detents, the number counting in the center, and releasing commits that value to today's day-log. Sleep drags in 15-minute steps, water in glasses, steps in 500s, training toggles with a tap-and-hold that fills as the hold lengthens. The crown brightens today's light the moment the fifth ring gets any value — the day visibly "counts" — and the streak number in the middle ticks up if yesterday was logged. Logging the day becomes closing a circle, five times, one-handed, in under ten seconds, standing in the kitchen.

## 2. What it shows

Exactly the two private collections in `pillar.json`: **day** (`prometheus.apollo.days`, a map keyed by `date`, searched on `notes`/`weight`) and **meal** (`prometheus.apollo.meals`, by `date`), plus owned `prometheus.apollo.goals`. Ring fields are the goal fields the code already uses — `steps`, `sleep`, `train`, `water`, `protein` against goals `g.steps/g.sleep/g.train/g.water/g.protein` — with `calories`, `weight`, `mood`, and the training/food note as secondary readouts under the rings, because the day-log carries them but they have no goal ring today. The crown is the last 30 days from the same day map, brightness = fraction of the five fields logged, as `stage.js` already computes. Left out of the first screen: the 7-axis biometric radar, This Week vs Targets table, weekly clinical review, food/exercise lookup (`foods.js` 101 KB, `exercises.js` 47 KB), Health Connect/Apple Health import, target editing — all one tap below. No bloodwork values are invented for the rings; mission text mentions ranges, but the collections don't hold them, so the brief doesn't show them. Everything stays private on-device, as the collections' `visibility: private` requires — no bus publish beyond the existing `apollo.day.logged`.

## 3. The phone layout

390px, one hand, rings centered in the thumb arc.

```
┌─────────────────────────┐
│ Apollo Temple Prometheus│
│      · ✦ · ✦ ·          │  30-day crown (top, glanceable)
│    ╭───────────╮        │
│   ╱  streak 12   ╲      │  rings Ø≈300px, center readout
│  │   PROTEIN 84g  │     │  = ring being dragged / last touched
│   ╲  of 140g     ╱      │
│    ╰───────────╯        │
│ [Steps][Sleep][Train]   │  ring selector chips, 48px
│ [Water][Protein]        │  (or drag ring directly)
│ wt •• · cal •• · mood • │  secondary line, tap to edit
│ Carry fwd · Week · More⌄│  sheet handle
└─────────────────────────┘
```

Thumb zone: rings' lower arcs, selector chips, secondary line. Direct ring drag and chip-then-drag both work; chips exist because five concentric arcs are hard to hit precisely — selecting a ring expands its arc stroke and dims the others. One tap away (sheet): full Log-a-Day form (1-tap quick-fill, Carry Forward Yesterday, Save day), targets, week view, radar, lookup, import. Back: sheet first, then desk. Each ring is backed by a real range input (visually hidden, focusable) announcing "Protein, 84 of 140 grams" — no hover, no gesture-only path.

## 4. Motion and depth

Ring fill follows the thumb 1:1 with detent pulses (scale tick on the center number, no haptics dependency); on release the arc settles with a 150 ms ease and, if the goal is met, a single soft flare at the ring's top — earned, once, not looping. Crown light for today brightens as fields land. Depth is flat concentricity: outer ring steps → inner protein, center streak. Reduced motion: values swap in detent steps without sweep or flare, crown updates instantly. No WebGL needed or wanted — SVG arcs; if SVG fails, the sheet form is the whole app and still logs the day.

## 5. The two most common tasks

Counted from pillar open in current `app.js` (hero, stage, radar, week-vs-targets, then Log a Day form):

- **Log today's protein/water after a meal.** Now: scroll past stage/radar/week to the form, tap the field, type, scroll to Save day, tap → **2 taps + long scroll + typing**, per field batch. In the brief: drag protein ring, drag water ring → **0 taps, 0 scrolls, no typing**, committed on release (Save day remains in the sheet for notes/weight).
- **"How am I doing this week / what's my streak?"** Now: streak is in the stage (0 taps if visible), week-vs-targets is a scroll → **0 taps + 1 scroll**. In the brief: streak and crown are first-screen, week summary is one tap on the sheet handle → **0–1 taps, 0 scrolls**, and today's ring state is the answer at a glance.

## 6. Budget

Largest image: none. Script added: ≤14 KB minified over `app.js` (19.5 KB) + `stage.js` (3.3 KB); `foods.js`/`exercises.js`/`lookup.js` (≈163 KB combined) must lazy-load on sheet open — they currently load with the page and are the pillar's biggest phone cost. Frame rate: 60 fps drag; only the active arc's `stroke-dashoffset` and center text update per frame. Battery: no animation at rest or hidden; flare ≤300 ms once per goal met.

## 7. Three risks

1. **Imprecise drag writes wrong values** (84 g vs 140 g matters to him). Test: seeded goals; drag to known angles, committed values must equal detent-rounded targets exactly, and a drag that ends where it started writes nothing.
2. **Partial-day overwrite**: ring commit clobbering weight/notes/calories logged earlier via form or import. Test: seed a full day, drag one ring, assert all other fields byte-identical in `prometheus.apollo.days`.
3. **Streak/crown miscount at day boundary** (log at 00:30, yesterday empty). Test: fake clock across midnight with seeded gaps; streak and today's crown light match `stage.js` logic.

## 8. How to know it worked

`proofs/run.py` at 390×844 with seeded days/goals can check:
1. First viewport shows five rings at seeded fractions, correct streak, and selector chips, with no scroll; `foods.js` not yet requested (lazy-load proof).
2. A synthetic arc drag on the protein ring to 60% writes `days[today].protein` = 60% of goal (detent-rounded) and leaves other fields untouched.
3. Filling the last empty ring brightens today's crown light (class/opacity change) and increments the streak when yesterday is seeded.
