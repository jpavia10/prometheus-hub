# Agora — signature-experience brief (SEL-MUS-06)

## 1. The one interaction

**Push the item down the conduit.** Agora is a shipping-only pipeline — staged → listed → sold → shipped → closed — and `stage.js` already draws it as five stations on one lit conduit with every item a light at its station. The signature makes that conduit the control: it runs vertically down the phone's thumb side, each item a labelled chip sitting at its station, and Joseph drags a chip one station forward with his thumb — staged to listed when the Marketplace post goes up, sold to shipped when the label prints. The drag is the bookkeeping: crossing into *sold* asks only for the actual sale price (one numeric pad, pre-filled with ask), crossing into *shipped* asks for actual shipping cost and tracking, crossing into *closed* posts the realized net to the money bus exactly as recording a payout does today. Under the conduit, two numbers breathe as he drags: money expected (predicted net of everything in flight) and money banked (realized net), with the payoff-target progress — "still to go after this batch" — as a single bar. The pipeline stops being a report he reads and becomes the thing he shoves inventory through.

## 2. What it shows

The two real collections: **listing** (`prometheus.selling.items`, title `title`, status `stage`, searched on `batch`/`stage`/`tracking`) and **supply** (`prometheus.selling.supplies`, title `name`). Listing fields the code already carries: `price` (ask), `feeRule`/`feePct`/`feeFixed`/`feeActual`, `shipEst`/`shipActual`, `batch`, `tracking`, `staged` date, predicted vs realized `net` via `calc.js` (`STAGES`, `summarize`, fee rules). The conduit shows title, ask, and predicted net per chip; station headers show count + predicted net per stage; the footer bar shows batch net summary and payoff progress the app already computes ("The $20,000 Payoff" draft pipeline, Batch Net Summary, Still to go after this batch). Supplies appear only as a low-stock warning chip when on-hand ≤ reorder min (the existing Shipping Supplies Low-Stock Watch), because running out of boxes mid-shipment is a pipeline stop. Left out of the first screen: predicted-vs-actual drift table, 7-day stale relist radar, copy-listing-text, fee-rule editing, supply CRUD — one tap below. Nothing is published to Marketplace from here; Agora is the ledger, per its own lede, and the brief keeps it that way. Reads `prometheus.argus.photos` as today; publishes `money:sale` only on close, as today.

## 3. The phone layout

390px, one hand, conduit on the right thumb edge (left-handed mirror in settings is out of scope; drag works from either side of a chip).

```
┌─────────────────────────┐
│ Agora         Prometheus│
│ Expected $••• Banked $••│  two numbers, tabular
│ ▓▓▓▓▓▓░░░░ payoff bar   │
│ STAGED (3)        ●     │  stations down the right edge,
│  [laptop stand $••]│    │  chips are 56px drag targets
│ LISTED (5)        ●     │
│  [MT-07 jacket $••]│    │
│ SOLD (1)          ●     │
│ SHIPPED (2)       ●     │
│ CLOSED (14)       ●     │
│ ⚠ boxes low (2 left)    │  only when supplies demand it
│ [Stage an item]    ⌄    │  thumb-zone primary + sheet
└─────────────────────────┘
```

Thumb zone: Stage-an-item button, lower stations, sheet handle. Chips drag vertically between adjacent stations only — no skipping sold→closed without the shipped data, matching the real-world order; dragging backward is allowed (a sale falls through) and asks nothing. One tap away (sheet): item detail/edit, copy listing text, drift table, stale radar, supplies, fee rules. Tap a chip (no drag) opens its detail. Back: numeric-pad prompt cancels first, then sheet, then desk. Each chip is also a button with "Move to listed" menu actions for non-drag access — gesture is the fast path, never the only path.

## 4. Motion and depth

The chip follows the thumb; the conduit segment behind it lights as it crosses a station boundary, and expected/banked numbers count to their new values on drop — motion reports money changing state. A chip that has sat listed ≥7 days pulses its stale badge once on open (the relist radar's data), never loops. Depth: conduit recessed, chips raised, sheet over all. Reduced motion: chips jump station to station via tap-menu, numbers swap, no counting. No WebGL — DOM/SVG; without JS drag, tap-menu moves still work, and without JS at all the sheet tables remain the record.

## 5. The two most common tasks

Counted from pillar open in current `app.js` (hero, stage, payoff draft, pipeline totals, drift, stale radar, stage-an-item form, supplies):

- **Advance an item (it sold / it shipped).** Now: scroll to the item in the pipeline list, open/edit it, change stage, enter actuals, save → **3–4 taps + scroll**. In the brief: drag chip one station, enter one number on the pad, tap Done → **1 drag + 1 tap, 0 scrolls**.
- **Stage a new item from the staging pile.** Now: scroll to "Stage an Item," tap Title field, type, ask price, fee/ship estimates, tap "Stage it" → **2+ taps + long scroll + typing**. In the brief: tap Stage an item (thumb zone), type title + ask (fee rule and ship estimate default from last item in batch), tap Stage it → **2 taps, 0 scrolls**, chip lands on the conduit visibly.

"How much is in flight vs banked?" goes from scroll-to-totals to **0 taps**.

## 6. Budget

Largest image: none (item photos stay in Argus/Drive; chips are text — a thumbnail would slow the drag and leak nothing useful at chip size). Script added: ≤16 KB minified over `app.js` (23.5 KB) + `calc.js` (4.2 KB) + `stage.js` (2.8 KB); research scripts lazy after first paint. Frame rate: 60 fps drag with transform-only chip movement; summarize recompute on drop only, ≤5 ms for hundreds of items. Battery: no idle animation, nothing while hidden; stale pulse is a single 600 ms class.

## 7. Three risks

1. **Accidental station change** in a pocket/scroll — an item marked shipped that isn't. Test: drag must cross the station boundary and dwell 120 ms before arming; scroll gestures starting on chips scroll the list, only deliberate vertical drags with horizontal lock move chips; every move offers Undo (10 s) restoring prior stage and actuals.
2. **Money-bus double-post** if closed is dragged, undone, re-closed. Test: `money:sale` published exactly once per listing id reaching closed with a payout; undo of close retracts or nets to zero per bus semantics — assert bus total equals sum of closed realized nets after any sequence.
3. **Predicted net drift hidden by the pretty conduit** — fee/ship actuals diverging from estimates (the drift table exists because this happens). Test: seeded items with actuals ≠ estimates; chip and station totals must show realized figures post-sale, and drift remains one tap away with the same numbers as today.

## 8. How to know it worked

`proofs/run.py` at 390×844 with seeded listings/supplies can check:
1. First viewport shows expected/banked totals equal to `SELLING.summarize` on the seed, five stations with correct counts, and Stage button — no scroll.
2. Dragging a seeded listed chip to sold and entering an actual price updates expected/banked to summarize's new values and writes `stage:"sold"` with the actuals; dragging to closed publishes exactly one `money:sale` with realized net.
3. A supply seeded at/below reorder min renders the low-stock chip; raising on-hand in the sheet removes it.
