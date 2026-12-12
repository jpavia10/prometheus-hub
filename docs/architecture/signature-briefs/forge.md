# Forge — signature-experience brief (FOR-MUS-03)

Forge already has its image: a crucible per AI, filled to its open homework. What it
does not have is a way to *work* the crucibles with one thumb. The signature turns the
row of crucibles from a picture you tap into an instrument you scrub.

## 1. The one interaction

**Scrub the crucibles, release to pour.** The crucible row pins to the top of the
phone screen, one vessel per AI with open work, each filled to its `todo` count on the
shared scale the stage already uses, floor line marked, late tasks as a darker slag
layer at the surface. Joseph drags his thumb horizontally across the row. The crucible
under his thumb swells, its neighbours recede, and a readout strip directly above his
thumb speaks in three numbers and one name, in this shape: `{AI} · {todo} to do ·
{late} late · {delivered} delivered awaiting check — next due {id}, {due}` (the
counts are that AI's `per` aggregates from the snapshot, never typed into the page). Releasing the thumb on a crucible
pours it: the Tasks list below filters to that AI in the **Delivered** state — the
work waiting on a check, which is the only queue that needs Joseph or Claude today —
and the crucible stays lit so he knows whose metal he is looking at. Dragging back to
the row's left edge and releasing clears to All. A plain tap on a crucible keeps
today's behaviour (the AI sheet: load, week, score trend, next task). The whole fleet's
state is one thumb-drag wide; the check queue is one release deep.

## 2. What it shows

Forge reads, never writes, the fleet's record: `docs/agents/forge.json` (built by
`tools/forge/build.py` from every pillar's `docs/agents/queues.json`, the Titan loop,
the workboard and the completions ledger) plus Joseph's own `assignment` records
(`prometheus.forge.assignments`, states out → back → reviewed). Task fields used, all
present today: `ai`, `id`, `title`, `status` (todo 277, delivered 36, queued 36, done
553, withdrawn 172 of 1,074), `due`, `late`, `where`/`pid`, `src`, `delivered`,
`reopened`. Per-AI aggregates from `per` (`todo`, `late`, `due7`, `delivered`,
`done7`, `floor`, `probation`, `scores {n, avg, last10, last}`) and `totals`
(`todo`, `late` 6, `due7` 248, `delivered`, `queued`, `withdrawn`). The ledger
(`completions.json`, 253 entries of `{key, by, what, ts}`) is what makes a task read
"delivered" before the queue flip — the readout must say **delivered, not accepted**,
in those words, because an entry means the file landed, not that it passed. Left out
of the scrub: `detail` (the full brief text riding in every task), `review` prose,
the 353 `hub_scores` rows, withdrawn tasks. Those stay in the sections below; the
crucibles carry counts and the next due name only.

## 3. The phone layout

390px portrait, one hand. Order on screen: freshness line (`As of … · checked … ·
ledger 253 entries` — it exists today and must stay first, because a stale Forge that
looks live is worse than no Forge), the pinned crucible row with its readout strip,
then Tasks. The readout strip sits immediately above the crucibles, inside the thumb
arc, never under the thumb. The bottom 88px thumb bar holds **Delivered (36)**,
**Late (6)**, **Hand out** — the three things Joseph actually does here — each a
one-tap filter or the existing hand-out form as a bottom sheet with the AI preselected
to the last scrubbed crucible. One tap away: Pillars matrix, Scores, the AI sheet
(tap a crucible), source/state segment filters and search (collapsed behind one
**Filters** button; today they are four control rows deep before the first task).
Back: filter state is not history; Android back leaves to the desk, and returning
restores the last filter from session state. The AI sheet closes by swipe-down or its
×, returning to the exact scroll position.

```
┌─────────────────────────────┐
│ Forge            Prometheus │
│ As of 15:26Z · ledger 253   │  freshness, always first
│ {AI} · {todo} to do · {late}│  readout strip (above thumb)
│ late · {delivered} delivered│
│  ⚱    ⚱▓   ⚱    ⚱    ⚱   │  crucibles, pinned; ▓ = under
│ Grok Gemini Muse GPT …     │  thumb, swollen; slag = late
│ ── Delivered, Muse ─────── │
│ HUB-MUS-11 … due Dec 17     │  poured list
│ ARG-MUS-07 … delivered      │
│ [Delivered 36][Late 6]      │  thumb bar, fixed, 88px
│ [Hand out]       [Filters]  │
└─────────────────────────────┘
```

## 4. Motion and depth

Scrubbing is direct manipulation: crucible scale and readout follow the thumb with no
easing lag; the melt surface inside each vessel tilts a few degrees against drag
direction and settles on release (one spring, 240ms). Pouring animates the task list
in as a 160ms rise with 24px travel — metal settling, not cards flying. Embers (one
per open task, as the stage draws today) rise only while the row is on screen.
Reduced motion: no tilt, no spring, no embers, list changes are cuts; the scrub and
readout still work identically. Without WebGL nothing changes — crucibles are canvas
2D today and stay so; if canvas is unavailable the row degrades to labelled bars with
the same scrub targets and the same readout, because the interaction is the scrub,
not the rendering.

## 5. The two most common tasks

**See what one AI has delivered and is waiting on a check.** Now: scroll past
Workload to Tasks, tap the AI segment (1), tap the State segment *Delivered* (2) —
2 taps plus a scroll, through four rows of filter controls. (Tapping the crucible
opens the sheet, whose button filters to *To do*, not Delivered.) In the brief:
scrub to the crucible and release (1 gesture) — the poured list is that AI's
delivered queue. 2 taps + scroll → 1 gesture, no scroll.

**Hand out an assignment.** Now: scroll to the bottom form, open the AI select (1),
choose (2), type the task, tap *Hand it out* (3) — 3 taps plus typing, at the page's
far end. In the brief: tap **Hand out** in the thumb bar (1) — sheet opens with the
AI already set from the last scrub — type, tap *Hand it out* (2). 3 taps + scroll →
2 taps, no scroll.

## 6. Budget

The honest number first: `forge.json` is **1.81MB** today, most of it `detail` and
`review` prose for 1,074 tasks. First paint must not wait for it. Budget: a slim
snapshot (totals, per-AI aggregates, and open+delivered tasks without `detail` —
349 tasks) ≤180KB gzipped for the crucibles and poured list; the full file loads
after, for search and history. Largest image: none; crucibles are canvas. Script
added: ≤8KB minified for scrub/pour. Frame rate: 60fps scrub (transform + one canvas
redraw of ≤10 vessels); ember animation capped at 30fps and paused off-screen and on
`visibilitychange` hidden. Battery: no polling — the snapshot is fetched once per
open with `cache: no-cache` as today, and the freshness line says how old it is
instead of pretending otherwise.

## 7. Three risks

1. **Stale snapshot read as live.** `forge.json` rebuilds on push and ledger sync; a
   phone opening Forge between builds sees old counts. The freshness line is the
   mitigation and must never scroll away. Test: serve a snapshot with `built` two
   hours old, assert the line shows the age in words and the crucibles still render.
2. **"Delivered" read as "accepted".** The ledger means delivered; acceptance is the
   integrator's check and the queue flip. Every poured row and the readout must carry
   "delivered — awaiting check". Test: a task present only via ledger entry renders
   with that exact label and never with a done/checkmark treatment.
3. **Floor lines that disagree with policy.** The stage comment says Gemini has had
   no floor since 7 Dec 2026, while `forge.json`'s `minimum` still lists Gemini 3 —
   the brief must render the floor from one named source and show none where policy
   says none. Test: assert each crucible's floor line equals `per[ai].floor` from the
   snapshot, and an AI with floor 0/absent renders no line and no "below minimum"
   state in the matrix.

## 8. How to know it worked

Three checks `proofs/run.py` can make: (1) load Forge, read `window.FORGE.data()`,
and assert the readout for the default crucible equals that AI's `per` counts
(todo/late/delivered) from the same snapshot — picture and data cannot drift;
(2) dispatch a scrub-release on the Muse crucible and assert every rendered task row
has `ai` Muse and `status` delivered, and the row count equals `per.Claude.delivered`;
(3) assert first paint of the crucible row happens with the slim snapshot only —
block the full `forge.json` request and confirm crucibles, readout and freshness line
still render, with search/history showing an honest "loading full record" state.
