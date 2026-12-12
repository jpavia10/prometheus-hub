# Hermes Post — signature-experience brief (HER-MUS-05, Muse, 2026-12-11)

Grounded in `pillars/hermes/pillar.json` (collection: `mail`; mission: "Local-first triage desk: action classification, bill-jump radar, operator builder & phishing lures"), `index.html`, `app.js`, `operators.js`, `billers.js`, `phishing-lures.js`, `lanes.js`, `builder.js`, `lures-panel.js` at hub main, 2026-12-11. Current UI: five tabs — Board, Add & Classifier, Search & Lanes, Phishing Lures, Done & Sylade — under "Nothing lost in the post."

## 1. The one interaction

**Sort the post by hand: a swipe deck of dispatch cards.** Hermes is a triage desk, so its signature is the physical act of triage. Each open `mail` record is one card, dealt one at a time into the thumb zone: sender, subject, kind, due date, amount if it is a bill. Joseph flicks the card where it belongs — right for Done, left for Waiting on them, up for Needs an answer, down for Read later (the pillar's four kinds: `reply`, `pay`, `wait`, `read`). The card flies to a labeled pile at the screen edge, the pile count ticks up, and the next card deals in. A bill that jumped ≥15% over its sender average arrives with an ember edge and cannot be flicked away without a deliberate second touch — the radar made tactile. When the deck empties, the board is sorted and Hermes says so in one line: "Nothing lost. 3 need answers, 1 bill jumped." No other pillar deals cards; no other pillar's data sorts this way.

## 2. What it shows

Exact records and fields, all already in the pillar:

- `mail` collection (`prometheus.hermes.mail`), title `about`, titleAlt `from`; search text fields `about`, `box`, `kind`. Record fields used today: `from`, `about`, `kind` (`reply`/`pay`/`wait`/`read`), `due`, `amount` (bills), `box`, `done`, `at`, `id`.
- Derived today and reused on the card face: days-to-due (`daysTo(m.due)`), bill averages per sender (`billAverages`, needs ≥2 bills from a sender), the 15% jump flag (`amount >= avg * 1.15`) with jump percent vs average.
- Reference data already shipped: 67 Gmail search operators (`operators.js`/`builder.js`), known billers directory (`billers.js`, `lanes.js` "Find a bill"), current phishing lures (`phishing-lures.js`, `lures-panel.js`), the local classifier (`classifyMessage`, sender + subject snippet in, verdict out — raw bodies never stored), the 80-message self-test.
- Publishes `deadline:hermes` and `privacy.unsubscribe`; reads `prometheus.records.docs`; intake events `privacy.intake` / `privacy.unsubscribe` connect to Privacy.

Left out of the deck: the operator builder, biller directory, lure catalogue, Sylade public addresses, and the done archive. They are reference shelves one tap away in their existing tabs. The deck shows only open mail — the decision queue — because triage is the pillar's verb. No message bodies exist in this pillar and none are invented for the card face.

## 3. The phone layout

390px, one hand. The deck lives where the thumb already is.

```
┌─────────────────────────────┐
│ Hermes Post       Prometheus│
│ Nothing lost in the post.   │  hero, one line
│ 3 need answers · 1 jumped   │  dispatch strip (existing counts)
│        ┌───────────────┐    │
│        │ ⚡ bill jumped │    │  card: from / about / due / $
│        │ City Utility  │    │  ember edge if ≥15% jump
│        │ $212 · due Fri│    │
│        └───────────────┘    │
│  ◀ Waiting      Done ▶      │  pile labels at flick targets
│  ▲ Needs answer  Read later▼│
│ [Add] [Screen a message]    │  thumb-zone actions
│ Board·Add·Search·Lures·Done │  existing five tabs
└─────────────────────────────┘
```

- Thumb zone: the card (flick), Add, Screen a message. Every flick has a tap equivalent — four labeled pile buttons under the card — so the gesture is an accelerator, never a requirement, and nothing is hover-only.
- One tap away: existing tabs; tapping a pile count opens that lane's list (the current Board grouping); tapping the ember edge opens the bill-jump detail (this amount vs sender average).
- Back: browser/PWA back from a lane list returns to the deck at the same card; a flick is undoable for 5 seconds via a thumb-zone Undo chip (mis-flicks are the deck's main failure mode), after which the record's `kind`/`done` state is simply what the Board already shows. Header link exits to the desk.

## 4. Motion and depth

- The card follows the thumb with slight rotation; past a 72px threshold the target pile label lights and the card edge takes that pile's color — commitment is visible before release. On release it flies to the pile (180ms) and the next card scales up from 96%.
- Depth is a stack: two card edges peek behind the top card, their count honest (edges shown = min(2, remaining−1)). No fake infinite deck.
- Reduced motion: no fly, no rotation — the card cross-fades to the pile, counts update, next card appears. Flick still works; it just doesn't travel.
- Without WebGL: irrelevant — this is DOM/CSS transforms only. If transforms are unavailable the pile buttons alone complete every sort.

## 5. The two most common tasks

1. **Clear the board: decide every open item.** Now: Board tab lists open items grouped by kind; changing an item's kind or marking done means finding it in the list and using its per-item controls — for 8 open items, roughly 8–16 taps plus scrolling between groups. In the brief: 8 flicks (or 8 pile-button taps), zero scrolling, deck order = due-next first (the existing "Dispatch — due next" ordering). Taps: ~2 per item → 1 per item.
2. **Screen a suspicious message.** Now: tap Add & Classifier (1) → type/paste sender and subject snippet → tap "Screen message" (2) → read verdict. In the brief: "Screen a message" is a thumb-zone button on the home surface (1) → same two fields → verdict, with a one-tap "queue opt-out" when the verdict is a lure (existing `queuePrivacyOptOut` → `privacy.unsubscribe`). Taps: 2 + typing → 1 + typing, and the handoff to Privacy stops requiring a tab change.

## 6. Budget

- Largest image: none added. Cards are type and color; pile icons are text/SVG glyphs ≤ 2 KB total.
- Script added: ≤ 10 KB uncompressed for deck gesture + pile logic, reusing `itemEl`, `billAverages`, `classifyMessage`, and the existing kind/done mutations in `app.js` (22,054 B today).
- Frame rate: transform-only animation, one card at a time; 60 fps on a mid phone, and the gesture handler does no layout reads per move (cached card rect).
- Battery: no ambient animation; nothing runs while hidden; the deck is inert until touched. Existing particle canvas unchanged.

## 7. Three risks

1. **Mis-flick destroys trust.** Sorting mail wrong silently is worse than a list. Test: flick each direction, assert Undo restores the exact prior `kind`/`done`/`at`; assert a sub-threshold drag (<72px) snaps back with no state change.
2. **The jump flag cries wolf or stays silent.** It needs ≥2 prior bills from the same sender; with 0–1 priors the card must show no ember edge and no implied "normal." Test: seed sender histories of 1, 2, and 5 bills at +14%, +15%, +40%; edge appears exactly at ≥15% with ≥2 priors, percent text matches `billAverages`.
3. **Deck order buries the urgent.** Due-next ordering must hold even after adds mid-sort. Test: seed 10 items with mixed `due`/`kind`, add an overdue `pay` item mid-deck, assert it deals next and the dispatch strip counts match the Board tab's.

## 8. How to know it worked

Three checks `proofs/run.py` can make at 384×832, seeded localStorage:

1. Seed 6 open `mail` records across all four kinds; assert the deck shows the earliest-due card first, pile counts sum to 6, and the dispatch strip matches the seeded reply/jump counts.
2. Simulate a rightward flick past threshold; assert the record's `done` state changed in `prometheus.hermes.mail`, the next card dealt, and Undo restores the original record byte-for-byte.
3. Seed a bill 20% over a 3-bill sender average; assert the card carries the jump treatment and percent text, and that a plain tap (no flick) does not sort it — the deliberate-second-touch rule holds.
