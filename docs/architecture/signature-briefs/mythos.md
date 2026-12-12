# Mythos · Creative & Lore Studio — signature-experience brief (MYT-MUS-03)

Grounded in `pillars/mythos/` at hub head 4c3098c (2026-12-11): `pillar.json`
(collections `entry`, `beat`, `motif`), `app.js`, `canon-data.js`, `stage.js`.

## 1. The one interaction

**Trace the thread through the canon.** Mythos holds Joseph's real creative
canon — 8 seeded entries from his own words since 2023 (the interactive story
engine's founding prompt, Sylade the night elf druid, the Zephyr, Shattermind),
2 story beats, and an empty motif notebook waiting for guitar/lyric fragments.
The signature is a star chart of that canon: each entry a star colored by its
kind, each beat a larger node on the five-act spine (Spark → Threshold →
Ordeal → Revelation → Return) that runs along the bottom, motifs as small
amber points. Threads connect records that share tags or `[[wiki]]` backlinks —
the links the app already computes for its constellation pane. The owner's
thumb drags across the chart; the nearest star brightens, its threads light,
and its title, kind and date name themselves in the thumb zone. Lift the thumb
on a star and the entry opens — verbatim body, quoted runs styled but never
altered (the app's existing `rich()` rule). Dragging a beat node along the
spine moves it between acts. It feels like what it is: a hand moving through
three years of his own imagination, following the threads he actually left.

## 2. What it shows

Exact records and fields, nothing invented:

- **Entries** (collection `entry`, `prometheus.mythos.entries`): `kind` (one of
  World / Setting, Character / Archetype, Faction / Order, Sylade Lore,
  Guitar / Lyric Notebook, Essay / Draft — with the shipped `KIND_HEX` colors),
  `title`, `tag`, `updated`, `body`. Seeded canon today: 8 entries
  (3 Essay / Draft, 3 World / Setting, 1 Sylade Lore, 1 Character / Archetype),
  dated 2023-01-02 onward, each traced to a dated message in its tag/body.
- **Beats** (collection `beat`, `prometheus.mythos.beats`): `arc` (0–4 into
  ARCS), `seq`, `title`, `summary`. Seeded: 2 Shattermind beats (arc 2 and 4).
- **Motifs** (collection `motif`, `prometheus.mythos.motifs`): `key` (symbol /
  chord / key, free text), `note`. Seeded: none — the pane's empty state
  ("No guitar tunings, lyrics or motifs captured yet") is the honest current
  state and the chart must show that emptiness, not filler stars.
- **Links**: shared-tag/keyword resonance (current constellation logic) and
  `[[Name]]` backlinks computed from entry bodies and motif notes.
- **Athenaeum ideas** (`prometheus.athenaeum.ideas`, read-only, archived
  filtered out) — shown only as faint outer points, visually distinct from
  canon, never merged into it.

Left out of the chart surface: entry bodies (sheet only), the fretboard
audition tool and backlink index (motif sheet), the write form (capture sheet).
Star size encodes body length only — no invented "importance" score.

## 3. The phone layout

390 px, one hand. Chart top ~58%, thumb zone bottom 40%.

```
┌──────────────────────────────┐
│ Mythos            Prometheus │
│   ✦engine        ✦zephyr     │
│        ╲   ✦sylade           │  canon chart: stars = entries,
│   ✦shattermind───╱           │  threads = tags / [[links]]
│              · motif points  │
│  Spark─Threshold─Ordeal─...  │  five-act spine, beat nodes
├──────────────────────────────┤
│ Sylade, night elf druid      │  named-star strip: title ·
│ Sylade Lore · 2023-05-13     │  kind · updated (tap = open)
├──────────────────────────────┤
│ [＋ Capture] [Beats] [Motifs] │  thumb-zone actions, 56px
└──────────────────────────────┘
```

- Thumb zone: named-star strip, ＋Capture, Beats, Motifs. ≥48 px targets.
  Chart drag is large-target; every star is also a row in the canon-wall list
  sheet, so nothing requires precision tapping.
- One tap away (sheets): entry reader (verbatim body, tag, backlinks),
  capture form, beat board by act, motif notebook + fretboard + backlink
  index, canon wall list.
- Back: sheet dismiss returns to the chart with the same star named; back
  again exits to the desk. Dragging the chart writes nothing; only capture,
  beat moves and motif saves persist. A beat drag that ends between acts
  snaps back — no half-state writes.

## 4. Motion and depth

- Threads draw in with a short stroke animation when a star is named
  (~250 ms), then rest. Idle chart is still — the current stage's slow orbital
  drift of entry dots is removed; canon does not orbit.
- Depth: two star layers (canon bright, Athenaeum ideas faint and smaller)
  with ≤4 px parallax against drag. Canvas 2D via kit stage, DPR ≤2. No WebGL.
- Reduced motion: threads appear instantly, no parallax, star naming by tap
  or by prev/next buttons in the thumb zone. Beat moves become tap-act-to-move.
- Without canvas: named-star strip, sheets and the canon wall list carry the
  whole pillar; chart degrades to a static SVG with the same nodes, threads
  and text labels.

## 5. The two most common tasks, in taps

Tap counts from the current UI code (tabs: Lore & Drafts / Story Arc Board /
Guitar, Lyrics & Motifs; lore pane default, canon wall above the write form):

1. **Capture a fragment** (a lyric line, a lore scrap, before it evaporates).
   Now: scroll past the canon wall to the write form; title / category / tag /
   body fields; tap Commit Entry. **1 tap + 4 fields + scroll.**
   In the brief: tap ＋Capture (1) — sheet with body first (the fragment),
   kind as a chip row defaulting to Essay / Draft, title optional (first line
   used if blank, editable later); tap Commit (1). **2 taps, 1 required field,
   0 scrolls.** Motif capture is the same sheet's second mode (key + note).
2. **Move a beat to the next act.**
   Now: tap Story Arc Board tab (1), scroll to the beat, tap "Next Act →" (1)
   — forward only, one act per tap, no way back except editing data.
   **2 taps + scroll, forward-only.**
   In the brief: drag the beat node along the spine to any act, or tap node
   then tap target act. **1 gesture (or 2 taps), any direction, 0 scrolls** —
   and the chart's act coverage (today 2 of 5 acts charted) updates in place.

(Also: opening an entry drops from scroll-and-find on the canon wall to
drag-and-lift, or 1 tap on its list row.)

## 6. Budget

- Largest image: **none added** — stars and threads are canvas paths; 0 KB new
  imagery. (No generated "lore art"; the canon is text and stays text.)
- Script added: **≤15 KB uncompressed** (chart layout, drag naming, spine,
  sheets) over today's mythos payload (app.js 21 KB, canon-data.js 5 KB,
  stage.js 3 KB). Layout is deterministic (seeded by record id) — no physics
  engine, no dependency.
- Frame rate: ≤60 nodes and ≤120 threads at realistic canon size; **60 fps**
  during drag on a mid phone, zero frames idle. Kit stage already halts
  off-screen/hidden; this brief adds no timer.
- Battery: no polling, no network. Link computation runs on load and on save,
  over tens of records — sub-millisecond territory.

## 7. Three risks and how to test each

1. **Layout instability** — if stars move between visits, muscle memory and
   the "where Sylade lives in the chart" feeling die. Test: deterministic
   layout proof — same seed data, two loads, assert identical node coordinates;
   adding one entry must not move existing stars by more than a few px.
2. **Verbatim corruption** — entry bodies are Joseph's own words; any
   rendering path that alters a character (smart quotes, trimming, link
   rewriting inside quotes) breaks the pillar's founding rule. Test: proof
   opens each seeded entry and asserts sheet textContent contains the body
   byte-for-byte, `[[links]]` included.
3. **Motif key parsing overreach** — `key` is free text ("DADGAD · Em9" per the
   placeholder); pretending to parse chords/tunings reliably would invent
   structure. Test: seed motifs with adversarial keys (prose, symbols, empty
   note); assert they render as labeled points with no crash and no fabricated
   fretboard voicing — fretboard stays manual-audition only, as today.

## 8. How to know it worked (proofs/run.py checks)

1. Seed entries/beats from `canon-data.js` shape (8 entries, 2 beats, 0
   motifs); load `pillars/mythos/` at 390×844; assert readout counts match
   (8 lore, 2 beats, 0 motifs, 2/5 acts) and the empty-motif state is shown
   honestly rather than padded.
2. Drag across the chart; assert the named-star strip changes title and
   `localStorage` is unchanged; lift on a star, assert the sheet body equals
   the seeded body verbatim; dismiss and assert the same star stays named.
3. Capture a fragment via ＋Capture with body only; assert one new entry with
   default kind; drag a beat from arc 2 to arc 3 (or tap-move under
   `?still=1`); assert `prometheus.mythos.beats` updates once, and a cancelled
   mid-spine drag writes nothing.
