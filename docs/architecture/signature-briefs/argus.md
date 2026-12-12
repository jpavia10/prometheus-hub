# Argus Album — signature-experience brief (ARG-MUS-07)

Territory from the commission: **photographic navigation**. Argus is not a gallery with
tools bolted on; it is a contact sheet you read with a loupe. The signature makes the
thumb the loupe.

## 1. The one interaction

**The loupe sweep.** On the Album & Clusters tab the grid becomes a true contact sheet:
small, dense, edge-to-edge thumbnails with no captions. Joseph presses his thumb down
anywhere on the sheet and drags. The photograph under his thumb blooms to fill the width
of the screen directly above his thumb — never under it — while its neighbours dim to
40% and shrink a step, so the sheet stays visible as context. A caption strip rides the
bottom of the bloomed frame: `caption · pairId · QC grade%`, plus a red `DUP ×n` badge
when the photo sits in a dHash cluster and a role tag (`OBVERSE`, `REVERSE`, `BEFORE`,
`AFTER`) when `pairRole` is set. While holding, a short horizontal flick swaps the
bloomed frame for its mate — the other half of its `pairId`, or the next member of its
duplicate cluster — with the mate sliding in from the flick side, so obverse/reverse and
before/after are compared by gesture, not by two `<select>` elements on another tab.
Lifting the thumb settles the photo back into the sheet at its grid position; a firm tap
(not a drag) on a thumbnail still opens the existing full viewer dialog. Navigation is
the photograph itself: he finds a coin by sweeping across faces, not by typing its name
into the search box.

## 2. What it shows

Records: the `photo` collection (`idb:prometheus-argus/photos`, mirrored to
`prometheus.argus.idbMeta`) and nothing else. Fields used, all present today: `id`,
`pillar`, `caption`, `at`, `dhash`, `grade`, `pairId`, `pairRole`, `width`, `height`,
and the stored `blob` for the image. Cluster membership is computed exactly as
`app.js` computes it now — pairwise Hamming distance on the 64-bit `dhash`, threshold
≤ 6 — so the `DUP ×n` badge can never disagree with the existing "Filter duplicates
only" count. Pair mates are photos sharing a non-empty `pairId` with complementary
`pairRole`. The Titan ring pictures the stage fetches from
`titan-reliquary/data/index.json` (up to 48 thumbnails) are **left out** of the sheet:
they are not Argus records, they carry no `dhash`/`grade`/`pairId`, and mixing them in
would make the dup badge lie. The `batch` collection (`prometheus.argus.batches`) and
the Corpus Binder's queue snapshot (~970 pairs, as of 2026-10-15) stay in their tab;
the loupe is for photographs on this device. EXIF contents are never shown on the
sheet — scrubbing already stripped them, and the forensics tab owns that story.

## 3. The phone layout

390px, one hand, portrait. The contact sheet starts immediately under the tab bar —
the hero and stage scroll away, the sheet is the page. Thumbnails are 4 across
(~93px cells), so a thumb covers roughly one cell and the bloom has room to rise above
it. The bottom 96px is a fixed thumb bar holding only three controls, all ≥48px:
**Duplicates** (the existing `g-dup-toggle`, with its live count), **Ingest** (jumps to
the Ingest & Scrub form), and **Compare** (enabled only while a before/after pair is
bloomed; opens Hearth Compare pre-set to that pair). Search and the pillar/sub-group
chip rows collapse behind one **Filter** button in the bar — they are setup, not
navigation. One tap away: full viewer (tap a thumbnail), EXIF Forensics and Coin QC
(tabs), Corpus Binder (tab). Back: the Android back gesture and the viewer dialog's
Close both return to the sheet with scroll position and dup-filter state intact; the
bloom is transient and never enters history, so back can never land on a half-open
photo. The header "Prometheus" link remains the only way out to the desk.

```
┌─────────────────────────────┐
│ Argus Album      Prometheus │  header (scrolls away)
│ [Album][Corpus][Ingest]…    │  tab bar, sticky
│ ┌────┬────┬────┬────┐       │
│ │ ▓▓ │ ▓▓ │ ▓▓ │ ▓▓ │       │  contact sheet, 4 across
│ ├────┼────┴────┴────┤       │
│ │ ▓▓ │  BLOOMED     │       │  photo under thumb, full width,
│ │ ▓▓ │  1889 Morgan │       │  caption strip + DUP ×3 badge
│ ├────┤  OBVERSE·QC{grade}%│       │
│ │ ▓▓ ├────┬────┬────┤       │
│ └────┴────┴────┴────┘       │
│ [Duplicates (3)] [Ingest]   │  thumb bar, fixed, 96px
│ [Filter]         [Compare]  │
└─────────────────────────────┘
```

## 4. Motion and depth

The bloom is a 180ms scale-and-lift from the cell's exact rectangle to full width
(FLIP transform, no layout thrash); neighbours dim over the same 180ms. Mate flicks
slide 220ms with the outgoing frame parallaxing at half speed — depth comes from the
sheet staying put behind the frame, not from shadows. The `DUP ×n` badge pulses once
when a clustered photo first blooms, then holds still. Reduced motion: no bloom
animation at all — the frame appears at full width instantly, neighbours dim without
transition, mate flicks become cuts. Without WebGL nothing changes: the sheet is DOM
`<img>` elements and CSS transforms; the existing canvas stage (the turning ring) is
decoration above the fold and may be dropped entirely on low-end devices without
touching the loupe. If `backdrop-filter` is unavailable the caption strip falls back to
a solid `#05070e` at 92% opacity.

## 5. The two most common tasks

**Clean a photo and add it to the album.** Now: tap *Ingest & Scrub* tab (1), tap the
file field (2), pick in the system picker, tap *Clean EXIF & Add to Album* (3) — 3 taps
plus the picker, and the pillar/role/pairId/caption fields sit above the file field
inviting four more. In the brief: tap **Ingest** in the thumb bar (1) — it opens the
same form with the file field first and focused, metadata fields below the fold as
optional — tap file field (2), pick, tap *Clean* (3). Still 3 taps, but the first is
in the thumb zone instead of the sixth tab position, and zero fields block the path.

**Check whether a photo has duplicates and see them.** Now: tap *Filter duplicates
only* (1), tap a thumbnail (2) to open the viewer — which shows one photo, not its
cluster; comparing the copies means close (3), tap the next copy (4), remember the
first. In the brief: press-drag onto the photo (1 gesture) — the badge says `DUP ×3`
before he even lifts — flick sideways to walk the three copies in place (1 flick
each), lift to settle. One gesture to the answer, no viewer round-trips.

## 6. Budget

Largest image: thumbnails decoded at ≤186px wide (2× the 93px cell); the bloomed frame
reuses the stored blob but decodes at ≤780px wide — never the full-resolution original
on the sheet. At most 60 thumbnails decoded at once (virtualise beyond that; the
album is device-local and small, but the cap is the contract). Script added: ≤9KB
minified for the loupe (pointer handling + FLIP), no library. Frame rate: 60fps during
drag on a mid phone — transform/opacity only, `will-change` on the bloomed frame only,
removed on settle. Battery: no animation loops on this tab at all; the stage ring
already pauses off-screen and must also pause on `visibilitychange` hidden; the loupe
does zero work while the thumb is still.

## 7. Three risks

1. **The thumb hides the photo it is inspecting.** Mitigation is the bloom rising
   above the touch point, but on short screens the caption strip could collide with
   the tab bar. Test: 390×700 viewport, drag the top row; assert the caption strip's
   bounding box stays below the tab bar and above the touch Y.
2. **Drag vs. scroll fight.** A vertical drag must scroll the sheet; a press-and-hold
   then drag must loupe. Threshold: 350ms hold or 12px horizontal-first movement
   engages the loupe, `touch-action: pan-y` until engaged. Test with synthetic pointer
   sequences: fast vertical swipe scrolls and blooms nothing; hold-then-drag blooms
   and scrolls nothing.
3. **Cluster badge disagrees with the dup filter.** Both must call the one Hamming
   ≤6 computation over the same record list. Test: seed three records with known
   `dhash` values (two within distance 6, one far), assert badge reads `DUP ×2` on
   the pair, no badge on the third, and the Duplicates button count equals 2.

## 8. How to know it worked

Three checks `proofs/run.py` can make against the live page with seeded IndexedDB
records: (1) dispatch a press-hold-drag over a seeded thumbnail and assert exactly one
element carries the bloomed class, its caption contains the record's `caption` and
`QC {grade}%`, and no other thumbnail is enlarged; (2) seed an obverse/reverse pair
sharing a `pairId`, flick horizontally while bloomed, and assert the bloomed record id
changes to the mate's id and the role tag flips OBVERSE→REVERSE; (3) with
`prefers-reduced-motion` emulated, repeat check 1 and assert the bloomed frame has no
running CSS transition/animation (computed `transition-duration` is `0s`).
