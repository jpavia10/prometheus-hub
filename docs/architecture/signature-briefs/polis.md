# Polis · Civic & Legal Watch — signature-experience brief (POL-MUS-06)

Grounded in `pillars/polis/` at hub head 4c3098c (2026-12-11): `pillar.json`
(collections `watch`, `note`), `app.js`, `kern-rules.js`, `stage.js`.

## 1. The one interaction

**Turn the deadline ring.** Polis already draws concentric jurisdiction rings
(Local / County / State) on its stage, but today a watch's angle is its list
index — decoration. The signature makes the angle mean the one thing civic life
runs on: time. Each watch is a marker on its jurisdiction ring at the angle of
its `due` date on a 12-month clock, today at twelve o'clock, deadlines sweeping
clockwise. The owner's thumb drags the ring around; as a marker crosses the top
detent it names itself in the thumb zone — title, jurisdiction, days left — and
the ring settles with that watch selected. `action-needed` markers burn amber
and sit slightly proud of their ring; `resolved` markers fade to ticks. One
glance answers the pillar's whole question — *what is the county/state/locality
about to require of me, and when* — and one drag walks the year. Tapping the
selected marker (or its name strip) opens the watch sheet: rule text, due date,
status control, and the directory agency that owns it.

## 2. What it shows

Exact records and fields, nothing invented:

- **Watches** (collection `watch`, `prometheus.polis.watches`): `jurisdiction`
  (Local / County / State / Federal), `title`, `rule`, `due` (ISO date, may be
  empty), `status` (`watching` / `action-needed` / `resolved`). Seeded today
  with 3: PRC 4291 defensible-space window (Local, due 2027-05-15), Kern
  property-tax installment check (County, due 2026-12-10, action-needed),
  CSLB license & bond check (State, no due date).
- **Notes** (collection `note`, `prometheus.polis.notes`): `topic` plus the
  ballot-notebook fields from the form (measure/topic, classification, note
  text, due/hearing date).
- **Directory** (`DIRECTORY` in app.js, 7 agencies): `level`, `agency`, `scope`,
  `contact` — Kern Building & Safety, Assessor-Recorder, Fire Station 57,
  the local utility district, Elections, CSLB, CA Privacy Protection Agency DROP.
- **Kern rules** (`POLIS_KERN_RULES`, ~24 rows): `n`, `topic`, `rule`,
  `code_section`, `url`, `quote` — every quote the source's own words.
- **WUI self-audit** (`prometheus.polis.wuiV1`): PRC §4291 defensible-space
  checklist state, tied to the June 1 clearance deadline in kern-rules row 1
  (Kern County Ordinance Code 8.46).

Left out of the ring surface: kern-rules full text and quotes, directory contact
strings, note bodies. They live in sheets under the ring; the ring itself shows
only jurisdiction, due angle, and status. Watches with no `due` date (the CSLB
check today) park in a labeled "no date" notch at six o'clock on their ring —
visible, never silently dropped or given an invented date.

## 3. The phone layout

390 px, one hand. Ring in the top half where the eye lands; everything tappable
in the bottom 40%.

```
┌──────────────────────────────┐
│ Polis             Prometheus │
│        ╭─ State ─╮           │
│      ╭─ County ─╮  ●tax      │  ring: angle = due date,
│     │  ╭ Local ╮ │           │  today at top, 12-month sweep
│     │  │  TODAY │◉4291       │  ● action-needed  ◉ selected
│      ╰──────────╯            │
│   no-date notch ▽ CSLB       │
├──────────────────────────────┤
│ PRC 4291 window · Local      │  selected-watch strip,
│ due 2027-05-15 · 155 days    │  tap = open sheet
├──────────────────────────────┤
│ [＋ Watch] [⌕ Kern rules]    │  thumb-zone actions, 56px
│ [Directory] [WUI audit]      │
└──────────────────────────────┘
```

- Thumb zone: selected-watch strip, ＋Watch, Kern-rules search, Directory,
  WUI audit. ≥48 px targets; ring drag is a large-target gesture, and every
  marker is also reachable by tapping its row in the sheet list (no
  precision-tap-only path).
- One tap away (sheets): watch detail + status control, add-watch form,
  kern-rules search with quote + code section + source link, directory list,
  ballot notes, WUI audit checklist.
- Back: sheet dismiss returns to the ring at the same rotation and selection;
  back again exits to the desk. Rotating the ring writes nothing; only status
  changes, new watches/notes and audit checks persist.

## 4. Motion and depth

- Ring rotation is direct-manipulation with inertia capped at one detent of
  overshoot; markers ease to the top detent, never free-spin. The current
  stage's decorative radar sweep and index-angle drift are removed — motion
  that carries no data is exactly what this brief cuts.
- Depth: three rings at slight scale/opacity steps (Local innermost, brightest),
  selected marker lifts with a halo. Canvas 2D via kit stage, DPR ≤2. No WebGL.
- Reduced motion: no inertia, no halo pulse; drag still rotates (input, not
  animation), and prev/next-deadline buttons appear in the thumb zone as a
  non-gesture path through the year.
- Without canvas: the selected-watch strip, sheets and a plain
  deadline-ordered list (the current watchlist rendering) remain; the ring
  degrades to a static SVG with the same angles and text labels.

## 5. The two most common tasks, in taps

Tap counts from the current UI code (tabs: Ordinances & Protections /
Kern County Rules / Ballot & Policy Notes / Civic Directory; watches pane is
the default):

1. **"What's due next, and what needs action?"**
   Now: stage readouts give counts only (0 taps); the answer requires reading
   the watchlist below the jurisdiction matrix — action-needed sorts first,
   but due dates must be compared by eye across rows. **0 taps + scroll +
   mental sort.**
   In the brief: the nearest deadline is named in the thumb-zone strip on load
   (**0 taps, 0 scrolls**); one drag or one tap on the strip opens its sheet
   (**1 tap** to full rule text).
2. **Add a watch** (a hearing date, a permit rule).
   Now: the add form is on the default pane — title / jurisdiction / rule /
   due fields, tap Track Rule. **1 tap + 4 fields**, after scrolling past the
   matrix to the form.
   In the brief: tap ＋Watch (1); jurisdiction is pre-set from the ring the
   thumb last touched and due date from the ring's current angle, so the
   common case is title + confirm. **2 taps, 1 required field** (title);
   rule text optional, editable later in the sheet.

(Also: kern-rule lookup drops from tab tap + search-field tap + type to
1 thumb-zone tap + type; directory from tab tap + scroll to 1 tap.)

## 6. Budget

- Largest image: **none added** — rings and markers are canvas paths; 0 KB new
  imagery.
- Script added: **≤14 KB uncompressed** (ring geometry, drag/detent, sheets)
  over today's polis payload (app.js 18 KB, kern-rules.js 16 KB, stage.js 2 KB).
  No new dependency.
- Frame rate: ≤30 markers worst case, ≤60 path ops per frame on a ≤390×390
  canvas at DPR ≤2; **60 fps** target on a mid phone during drag, zero frames
  at idle (no sweep, no drift — kit stage already halts off-screen/hidden).
- Battery: no timers, no polling, no network. Angle math is per-record
  arithmetic on load and on drag.

## 7. Three risks and how to test each

1. **Angle/date mapping lies** — a marker at the wrong angle is a wrong
   deadline, worse than a list. Test: unit proof with fixed "today" and due
   dates at +0/+30/+182/+364 days and one past-due; assert angles within 1°
   of the 12-month mapping, past-due pinned at top with overdue styling,
   empty `due` in the no-date notch.
2. **Marker collision** — several watches due the same week on one ring
   overlap into one blob. Test: seed 12 watches, 6 due within 7 days on
   County; assert markers fan radially with ≥24 px separation and each remains
   individually selectable via drag detents and via the sheet list.
3. **Status semantics drift** — `action-needed` must stay the only amber state;
   if rotation/selection styling borrows amber, urgency stops meaning anything.
   Test: DOM/canvas-state proof asserting amber is applied iff
   `status === "action-needed"`, and selected state is conveyed by halo + text
   strip, never color alone (also covers color-blind use).

## 8. How to know it worked (proofs/run.py checks)

1. Seed `prometheus.polis.watches` with the 3 shipped seeds and a fixed date;
   load `pillars/polis/` at 390×844; assert the thumb-zone strip names the
   earliest-due open watch with correct days-left, and the no-date watch is
   present in the notch (not missing, not dated).
2. Drag the ring one detent; assert selection changes to the next deadline in
   due order and `localStorage` is unchanged; open the sheet, set status to
   `resolved`, assert the record updates and the marker leaves the active set
   on reload.
3. Add a watch via ＋Watch with title only; assert exactly one new record with
   jurisdiction/due prefilled from ring state; repeat load with `?still=1`
   and assert prev/next-deadline buttons exist and move selection without any
   running animation.
