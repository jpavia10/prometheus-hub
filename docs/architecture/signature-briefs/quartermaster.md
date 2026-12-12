# Quartermaster · Supply & Valley Runs — signature-experience brief (QMR-MUS-03)

Grounded in `pillars/quartermaster/` at hub head 4c3098c (2026-12-11):
`pillar.json` (collections `stop`, `stock`, `run`), `app.js`, `calc.js`,
`stage.js`.

## 1. The one interaction

**Pull the load down the mountain.** Quartermaster's stage already draws the
elevation profile from the 4,100 ft home base down to the valley, with a node
per supply corridor; today tapping a node only filters the stop list. The
signature puts a cargo sled on that profile and lets the owner's thumb drag it
down the grade. Queued stops ride the sled as stacked crates, grouped by
corridor; as the sled passes each corridor node — Local (9 mi round trip),
Valencia/Santa Clarita (74 mi), Bakersfield (84 mi), Greater LA (138 mi), or
the Ship node that never leaves the mountain — the break-even math recomputes
live under the thumb: trip cost at the Sorento's logged MPG, bundle savings
versus separate trips, per-stop drive cost, and the drive-vs-ship verdict.
Release the sled on a corridor and that corridor's run sheet rises: stops in
aisle order, ready to copy. Below the profile, par-level stock sits as a shelf
of crates against a par line; anything below par is visibly short, and tapping
a short crate queues its restock stop onto the sled. The whole pillar is one
question — *is this descent worth it, and what rides along* — answered by
pulling the load down the hill and feeling where it pays.

## 2. What it shows

Exact records and fields, nothing invented:

- **Stops** (collection `stop`, `prometheus.quartermaster.stops`): `item`,
  `corridor`, `store`, `qty`, `estSave`, `source` (hearth / bastion / par /
  garage / manual), `done`, `doneAt`. Seeded: 2 Bakersfield stops.
- **Stock** (collection `stock`, `prometheus.quartermaster.stock`): `name`,
  `category` (shipping / homestead / emergency / workshop), `location`,
  `onHand`, `par`, `corridor`. Seeded: 6 items, most below par today.
- **Runs** (collection `run`, `prometheus.quartermaster.runs`): published
  valley runs by `corridor` with run date — the existing Publish Valley Run
  flow to the deadline bus.
- **Corridors** (`CORRIDORS` in calc.js, 5): `id`, `name`, `roundTripMiles`,
  `elevDropFt` (Bakersfield 3,720 ft, Valencia 2,880, Local 220, LA 3,900,
  Ship 0), `hubs`.
- **Run math** (`evaluateRun`): inputs `mpg` (from Garage fuel fills via
  `loggedMpgFromFills`, fallback 36), `gasPrice` (default 4.85),
  `wearPerMile` (0.14), `shippingFee` (12.99), `stopCount`, `piggybackTrip`;
  outputs `tripCost`, `fuelCost`, `wearCost`, `bundleSavings`,
  `perStopDriveCost`, `breakEvenStops`, `recommendation` (drive/ship).
- **Cross-pillar intake** (read-only, existing): Bastion items low/expiring
  ≤45 days, Agora/Selling packaging check against shipping stock, Hearth
  cutlist, Odyssey upcoming trips (piggyback candidates), Garage service
  deadlines. Shown as intake badges on the sled, never silently auto-queued.

Left out of the profile surface: lumber-fit calculator inputs (Sorento cabin
check — sheet), cold-tire PSI and water/power autonomy calcs in calc.js
(sheets), intake detail lists (sheet), stock editing form (sheet). The
profile shows corridors, stops, verdict; the shelf shows par truth.

## 3. The phone layout

390 px, one hand — this pillar is used in a driveway and a Home Depot aisle.

```
┌──────────────────────────────┐
│ Quartermaster     Prometheus │
│ ⌂4,100ft╲                    │
│  [sled▦▦]╲___●Local 9mi      │  elevation profile, corridor
│            ╲___●Valencia 74  │  nodes at true mileage order
│                ╲__●Bakersf.84│
│  ●Ship (no descent)          │
├──────────────────────────────┤
│ Bakersfield · 3 stops        │  verdict strip: trip cost,
│ $23.10 drive vs $12.99 ship  │  bundle savings, DRIVE/SHIP
│ bundle saves $46.16          │
├──────────────────────────────┤
│ par shelf: ▦▦▨▨▨▨ (tap short)│  stock crates vs par line
├──────────────────────────────┤
│ [＋ Stop] [Run sheet]        │  thumb-zone actions, 56px
│ [Publish run] [Intake 4]     │
└──────────────────────────────┘
```

- Thumb zone: verdict strip, par shelf, ＋Stop, Run sheet (aisle-sorted copy,
  existing `formatAisleRunSheet`), Publish run, Intake. ≥48 px targets;
  sled drag is large-target, and corridor selection also works by tapping
  node labels or prev/next buttons.
- One tap away (sheets): stop queue by corridor with Done buttons, add-stop
  form, drive-vs-ship inputs, stock ledger + form, lumber-fit check,
  cross-pillar intake list.
- Back: sheet dismiss returns to the profile with sled where it was left;
  back again exits to the desk. Dragging the sled writes nothing — it is a
  what-if. Only Queue Stop, Done, stock saves and Publish persist.

## 4. Motion and depth

- Sled follows the thumb along the profile path with crates stacking/unstacking
  as corridors pass; verdict numbers count between values (kit tween) so the
  owner sees cost change *because* the sled moved. Release snaps to the
  nearest corridor node.
- Depth: two ridge layers behind the profile (Grapevine silhouette), ≤4 px
  parallax. Canvas 2D via kit stage (existing stage height 190–240 px grows
  to ~300 px for the sled), DPR ≤2. No WebGL.
- Reduced motion: no snap animation, no number tweening, no parallax; sled
  jumps node to node by tap or prev/next buttons; verdict updates instantly.
- Without canvas: verdict strip, par shelf and sheets carry the pillar;
  profile degrades to a static SVG with labeled corridor nodes in mileage
  order and the same tap targets.

## 5. The two most common tasks, in taps

Tap counts from the current UI code (tabs: Valley Run Bundler / Drive vs.
Ship Math / Par-Level Stock / Cross-Pillar Intake; bundler pane default):

1. **"Is it worth driving, or ship it?"** for the currently queued stops.
   Now: tap Drive vs. Ship Math tab (1), check/adjust corridor, MPG, gas,
   wear, surcharge inputs, read verdict — and the queued stop count must be
   carried over by eye from the bundler pane. **1 tap + scroll + mental
   carry.**
   In the brief: the verdict strip is on the opening surface, computed from
   the actual open stops on the sled (**0 taps**); dragging the sled compares
   corridors live; tap strip for the full math sheet (**1 tap**).
2. **Queue a stop** (remembered in the driveway: "we need joist hangers").
   Now: bundler pane is default; item / corridor / store / qty fields, tap
   Queue Stop. **1 tap + 4 fields.**
   In the brief: tap ＋Stop (1) — corridor pre-set from sled position, store
   suggested from that corridor's hubs, qty defaults 1; item is the only
   required field; tap Queue (1). **2 taps, 1 required field.** Below-par
   restock is faster still: tap the short crate on the par shelf (1) and its
   restock stop queues with qty = par − onHand, as the current par flow
   already computes.

(Also: aisle-sorted run sheet stays 1 tap; marking a stop Done in-store drops
from tab/scroll/find to opening the run sheet from the sled's corridor.)

## 6. Budget

- Largest image: **none added** — profile, sled and crates are canvas paths;
  0 KB new imagery.
- Script added: **≤16 KB uncompressed** (sled drag, crate stacking, shelf,
  sheets) over today's quartermaster payload (app.js 31 KB, calc.js 11 KB,
  stage.js 5 KB). `evaluateRun` and friends are reused verbatim — no second
  math implementation.
- Frame rate: ≤40 crates/nodes, ≤80 path ops/frame on a ≤390×300 canvas at
  DPR ≤2; **60 fps** during drag on a mid phone, zero frames idle (kit stage
  halts off-screen/hidden; no timers added).
- Battery: no polling, no network, no geolocation. Cross-pillar reads are
  localStorage reads on load and on save, as today.

## 7. Three risks and how to test each

1. **Sled math diverges from calc.js** — a second, prettier implementation of
   break-even would eventually contradict the Drive vs. Ship sheet. Test:
   unit proof sweeping all 5 corridors × stop counts 1–8 × piggyback on/off,
   asserting strip values equal `evaluateRun` outputs to the cent; the brief
   forbids reimplementing the formula in the view layer.
2. **MPG basis silently stale** — verdict quality depends on Garage fuel
   fills; with none logged it falls back to 36 MPG and must say so. Test:
   proof with empty `prometheus.garage.fuel` asserts the strip labels the
   basis as default; with fixture fills asserts logged MPG is used and named.
3. **Aisle sheet order breaks in-store** — the run sheet's aisle sort
   (Lumber → Fasteners → Paint → Power → Shipping → Bulk) is the artifact
   actually used with a cart. Test: seed stops across categories, copy sheet,
   assert group order and that done stops are excluded; assert sheet contains
   only the released corridor's open stops.

## 8. How to know it worked (proofs/run.py checks)

1. Seed stops/stock with the shipped defaults (2 stops, 6 stock); load
   `pillars/quartermaster/` at 390×844; assert readouts show 2 queued stops
   and the correct below-par count, and the verdict strip's trip cost equals
   `evaluateRun` for Bakersfield at the seeded basis.
2. Drag the sled from Bakersfield to Ship; assert verdict flips to the ship
   recommendation with shipping fee shown, and `localStorage` is unchanged;
   release on Valencia and assert the run sheet lists only Valencia open
   stops (empty state honest if none).
3. Tap a below-par crate; assert one new stop with `source:"par"` and
   qty = par − onHand; queue a manual stop via ＋Stop with item only and
   assert corridor equals sled position; repeat with `?still=1` and assert
   prev/next corridor buttons move the sled with no running animation.
