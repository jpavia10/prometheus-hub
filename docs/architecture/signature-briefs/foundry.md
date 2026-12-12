# Foundry — signature-experience brief (FDY-MUS-05)

Territory from the commission: **cinematic experiments**. Foundry holds eleven
inventions, every one honestly at "concept", none built. A dashboard would apologise
for that. A film doesn't: it shows each invention being drawn into existence, one
sheet at a time, and lets Joseph run the projector with his thumb.

## 1. The one interaction

**Scrub the drawing.** The drafting table fills the phone screen letterboxed, black
bars top and bottom like a film frame. On it, the focused invention's concept sketch
(`blueprints.js` — line, poly, ellipse and leader-line primitives built only from
parts Joseph himself named) draws itself under a pen of light, exactly as the stage
does today — except the timeline belongs to his thumb. Dragging horizontally across
the table scrubs the draw-on: lines appear and un-appear under the pen, part labels
land as their leader lines complete, the dimension-in-words ("concept sketch, not to
scale") arrives last, as it should. Release and the film plays out to the finished
sheet at projection speed; a flick at the frame's edge cuts — hard cut, no dissolve —
to the next sheet, DWG-01 through DWG-11, conveyor trailers to the 10,000-year street
sweeper. The title block under the drawing is the credit sequence: sheet number,
state stamp (CONCEPT, until a build earns a better word), and the one line of
evidence for that state. He is not browsing a list of unbuilt things; he is watching
each one get drawn, and deciding which sheet leaves the wall.

## 2. What it shows

The `project` collection (`prometheus.foundry.projects`) and the board it is drawn
from: Athenaeum ideas tagged invention, read-only (`prometheus.athenaeum.ideas`),
each carrying its build state and evidence from `build-states.js` — 11 records, all
`state: "concept"`, each with the `evidence` sentence naming what was checked
(2026-11-14, against the hub's pillars and shipped history). Sketch geometry and part
labels come from `blueprints.js` (`FOUNDRY_DWG.forTitle`), whose rule the brief keeps
absolute: labels name parts he named, never a measurement nobody made. For a started
build, the sheet's title block swaps to the project record: `title`, `stage` (six
stages — Drawing board, Research, Design, Prototype, Test, Built), `next`, `parts[]`
(`name`, `cost`, `have`), `started`, `log[]` (`date`, `text`), `ideaId`. The build
line along the bottom of the frame shows every invention on its stage, as today.
Left out: costs and parts on concept sheets (a concept has no parts list and must not
borrow one), the stage-gate criteria and bench failure log (they live below the
frame, unchanged), and any rendering that makes a concept look manufactured — no
shading, no materials, line work only. The honest count stays honest: 11 concept,
0 shipped, until a sheet actually leaves the wall.

## 3. The phone layout

390px portrait. The letterboxed table is the first screenful: top bar carries sheet
number and state stamp; the drawing occupies the middle 55%; the title block and
build line sit in the bottom bar. The bottom 96px is the thumb zone and holds the
only two verbs, context-switched by the sheet in frame: on a concept sheet,
**Start the build** (full-width, ≥52px) and **Evidence** (opens the build-state
sentence as a caption card over the frame); on a bench sheet, **Advance stage**
(▶ with the next stage named: "→ Prototype") and **Next step** (opens the existing
next-step field as a sheet). Sheet position dots (11) sit just above the thumb bar —
tap a dot, cut to that sheet. One tap away: The wall (the grouped index below),
On the bench cards with parts/cost/log, Start from scratch. Back: the frame is not a
page; Android back leaves to the desk. Scrub position and focused sheet persist in
session state so returning lands on the same frame. Nothing is hover-only: labels
that appear during draw-on are also listed in the Evidence card for anyone who
scrubbed past them.

```
┌─────────────────────────────┐
│ Foundry          Prometheus │
│▓▓ DWG-04 · CONCEPT ▓▓▓▓▓▓▓▓│  top letterbox bar
│▓   ╱‾‾‾╲    pen of light ▓│
│▓  │ ◯   ◯ │── leader:     ▓│  drawing scrubs under thumb
│▓   ╲___╱     "kill switch"▓│
│▓▓ concept sketch, not to ▓▓│
│▓▓ scale · build line ▓▓▓▓▓▓│  bottom letterbox bar
│  ● ○ ○ ○ ○ ○ ○ ○ ○ ○ ○    │  11 sheet dots
│ [ Start the build        ]  │  thumb zone, 96px
│ [ Evidence ]                │
└─────────────────────────────┘
```

## 4. Motion and depth

One continuous stroke: the pen draws primitives in blueprint order at constant
arc-length speed, so a long hull line takes longer than a bolt circle — the drawing
has tempo, not a progress bar. Scrubbing maps thumb X to arc length directly, with
the pen tip glowing at the exact draw point; labels fade in over 120ms as their
leader line lands. Sheet changes are hard cuts (cinema, not slideshow); the only
dissolve in the pillar is the state stamp changing when a build advances a stage.
Depth is flat by conviction — blueprint line on dark ground, letterbox bars pure
`#05070e` — because a concept sketch that pretends to be a render would lie about
what exists. Reduced motion: the sheet appears fully drawn, scrubbing still moves a
highlight along the primitives in order (so part labels can be read in sequence)
without drawing animation, cuts stay cuts. Without WebGL: no loss — the table is
canvas 2D today; if canvas fails, the sheet falls back to its wall row (number,
title, state, tags) with Start/Evidence intact.

## 5. The two most common tasks

**Put an invention on the table and judge it.** Now: scroll to The wall, find the
row, tap it (1) — the page smooth-scrolls back up to the stage and the sketch
auto-plays at its own pace; judging the part labels means waiting for the draw or
re-tapping. In the brief: flick or tap a dot (1 gesture) and scrub the draw-on at
reading speed, backwards as freely as forwards. Same 1 tap to reach it; the judging
itself goes from passive waiting to thumb-controlled.

**Start a build from a concept.** Now: tap the wall row (1), wait for the scroll,
find *Start the build* in the sheet footer (2). In the brief: the sheet in frame
already carries **Start the build** in the thumb zone — 1 tap from wherever he is
looking, and the sheet's stamp cuts from CONCEPT to RESEARCH in the same frame.
2 taps + scroll → 1 tap. (Advancing a bench build's stage is already 1 tap on its
card's ▶; the brief keeps it 1 tap but moves it into the thumb zone with the next
stage named, so he never advances blind.)

## 6. Budget

Largest image: none — sketches are vector primitives; `blueprints.js` is 14KB for
all eleven sheets and stays shipped, not fetched. Script added: ≤6KB minified
(scrub mapping + letterbox chrome). Frame rate: 60fps while scrubbing (one canvas,
≤200 primitives per sheet, redraw only the stroke layer); auto-play draw-on capped
at 30fps — it is a pen, not a game. Battery: the pen stops when the sheet completes,
when the frame scrolls off-screen, and on `visibilitychange` hidden; no idle loop,
no ambient animation in the letterbox bars. Memory: one sheet's geometry in memory
at a time; the other ten stay as data.

## 7. Three risks

1. **Scrub vs. page scroll.** Horizontal drag scrubs; vertical drag must scroll to
   The wall. Engage scrub only when horizontal movement dominates the first 12px
   (`touch-action: pan-y` on the frame). Test: vertical swipe scrolls and the draw
   position is unchanged; horizontal drag scrubs and the page does not move.
2. **A concept sheet that looks built.** Any shading, material or dimension number
   would overclaim against the evidence record. Test: assert every concept sheet
   renders the words "concept sketch, not to scale", its state stamp equals the
   `build-states.js` state, and no numeric dimension text appears in the frame.
3. **Starting a build loses the idea link.** Start must create the project with
   `ideaId` set, stage Research, and the log's first entry naming the idea's kept
   date, exactly as `startBuild` does today — and the wall count drops by one.
   Test: start DWG-01, assert the project record's fields, the honest count reads
   10 concept, and Athenaeum's idea record is byte-unchanged.

## 8. How to know it worked

Three checks `proofs/run.py` can make: (1) load Foundry, assert the frame shows
DWG-01 with stamp CONCEPT and the sheet dots number 11, matching `build-states.js`;
(2) dispatch a horizontal drag across the table and assert the drawn arc-length
fraction changes monotonically with thumb X and at least one part label becomes
visible only after its leader line's fraction is passed; (3) tap **Start the build**,
assert `prometheus.foundry.projects` gains one record with `stage` 1 (Research) and
a non-empty `ideaId`, the frame stamp reads RESEARCH, and the honest count's concept
number decrements by exactly one.
