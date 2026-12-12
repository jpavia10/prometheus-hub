# Garage — signature-experience brief (GAR-MUS-08)

## 1. The one interaction

**Scrub the odometer.** Garage's whole truth is dual-trigger: every service on both vehicles — the 2025 Sorento Hybrid on Kia's severe schedule, the 2021 MT-07 on Yamaha's factory chart — is due "by date or miles, whichever first," and today that truth is buried in tables under a 3D showroom. The signature is a precision instrument, per the commission's territory for Garage: a machined odometer drum for the active vehicle in the thumb zone, which Joseph drags left/right to roll the mileage forward. As the drum rolls, a horizon line of upcoming services above it lights up item by item in the order they will actually come due — each service a tick on a miles-and-months ruler, whichever trigger fires first — so scrubbing 5,000 miles into the future shows him the exact stack of work and cost waiting there ("Oil + rotation at +1,200 mi · brake fluid by date in March · tires at +4,800"). Release and the drum springs back to the real odometer reading; tap a lit tick and that service opens. It answers the only question he brings to Garage — *what's coming, and when do I have to care* — with one thumb.

## 2. What it shows

The eight real collections from `pillar.json`, per vehicle: **schedule / mt07-schedule** (service intervals, title `name`/`item`, status `interval`), **service / mt07-service** (history, title `service`), **fill / mt07-fill** (fuel fills by `date`, with gallons/price feeding MPG and cost-per-mile), **paperwork / mt07-paperwork** (title `title` — registration, insurance, warranty, DMV). Owned keys it reads: `odometer` and `mt07.odometer`, `activeVehicle`, `factoryV2`, the history/fuel/paperwork stores. The horizon uses each interval's dual trigger (miles and months) against the scrubbed odometer and today's date, costed from history where a prior service has a cost, otherwise shown uncosted — never an invented price. Paperwork due dates appear on the same ruler as a different tick shape (they're date-only), since registration expiring and oil due are the same kind of "care by then." Left out of the first screen: the 3D showroom models, trip-cost modeler, recalls list, reference data, resale dossier, fee tables — all remain below/one tap away. Fuel economy shows as one readout (logged-span MPG, cost/mile) because fills already compute it.

## 3. The phone layout

390px, one hand, in the driveway with gloves-off thumb.

```
┌─────────────────────────┐
│ Garage        Prometheus│
│ [ Sorento | MT-07 ]     │  vehicle switch, segmented
│  NEXT: Oil + rotation   │
│  in 1,200 mi or Mar 4   │  whichever-first, big type
│ ──●─────◆─────●────●──  │  horizon ruler (miles→, date ticks ◆)
│   now   Mar   +4.8k     │
│ ┌─────────────────────┐ │
│ │ 0 4 8 2 1 3  mi     │ │  odometer drum, drag to scrub
│ └─────────────────────┘ │
│ MPG •• · $/mi •• · fills│  one-line economy readout
│ [Log service][Add fill] │  56px thumb buttons
│ History · Paperwork  ⌄  │  sheet handle
└─────────────────────────┘
```

Thumb zone: drum, Log service, Add fill. The ruler sits just above the drum so lit ticks are visible while scrubbing. One tap away (sheet): full schedule table with Edit interval, history, paperwork, trip cost, recalls, showroom. Vehicle switch is one tap and re-aims drum+ruler at that vehicle's collections — the MT-07 drum rolls in its own mileage, never mixed with the Sorento's. Back: sheet closes first, then service detail, then desk. Drum is also a real range input under the visual (step 100 mi) for accessibility; scrubbing never writes the stored odometer — only an explicit "Set odometer" in the sheet does.

## 4. Motion and depth

The drum digits roll mechanically (each digit wheel rotates, carry propagates) — motion that says *instrument*, not decoration. Ruler ticks ignite in due order as the scrub passes their trigger, with the NEXT readout swapping text at each ignition. On release the drum springs back with a damped settle; no idle animation. Depth: drum inset like a gauge cluster, ruler flat above it, sheet over both. Reduced motion: digits swap without rolling, ticks highlight instantly, spring-back is a jump; chevron steppers (±500 mi) flank the drum. Without WebGL: nothing lost — the signature is DOM/SVG; the existing Three.js showroom stays a lazy, optional room below and must not block first paint of the drum.

## 5. The two most common tasks

Counted from pillar open in current `app.js` (hero, stage, then Vehicles/showroom, Odometer & economy, Trip cost, schedule/history/fuel/paperwork sections):

- **"What's due next, and when?"** Now: scroll past hero/stage/showroom to the schedule and scan dual triggers yourself → **0 taps + 2–3 scrolls + mental math**. In the brief: **0 taps, 0 scrolls** — NEXT readout is the answer; scrubbing previews further out.
- **Log a fill (or service) at the pump.** Now: scroll to fuel section, tap "Add fill," fill date/gallons/price/odometer, tap Add → **2 taps + long scroll** (service: "Log a service" → form → "Log it," same shape). In the brief: tap Add fill in the thumb zone (date = today, odometer = drum value pre-filled), enter gallons/price, tap Add → **2 taps, 0 scrolls**, and the MPG readout updates in place.

## 6. Budget

Largest image: none for the signature (showroom models already exist; cap any single model/texture fetch at current sizes and lazy-load below the fold — first screen must not wait on `showroom.js`/Three.js). Script added: ≤15 KB minified over `app.js` (42 KB) + `calc.js`/`schedule.js`/`mt07.js`; reference-data (48 KB) and recalls (12 KB) lazy after first paint. Frame rate: 60 fps scrub on a mid phone — due-order precomputed per vehicle on load and on interval edit, scrub only toggles classes and one text node. Battery: no rAF at rest or while hidden; drum spring is ≤400 ms and interruptible.

## 7. Three risks

1. **Scrub mistaken for setting the odometer**, corrupting every due calculation. Test: scrub + release leaves `prometheus.garage.odometer` byte-identical; only the sheet's explicit Set writes it, with confirm showing old→new.
2. **Whichever-first logic wrong** for an item whose date trigger precedes its miles trigger (brake fluid, paperwork). Test: seeded intervals where date wins, miles wins, and both tie — ruler order and NEXT readout must match `calc.js` dueStatus for each, for both vehicles' collections.
3. **Two-vehicle bleed**: MT-07 intervals or fills leaking into the Sorento horizon after switching. Test: switch back and forth with distinct seeded data; drum value, tick count and MPG always belong to the active vehicle.

## 8. How to know it worked

`proofs/run.py` at 390×844 with seeded stores can check:
1. First viewport (no scroll) shows active vehicle, NEXT service with both triggers, drum at seeded odometer, and Log/Add buttons.
2. Scrubbing the drum +5,000 mi lights exactly the seeded services due within that span, in due order, and release restores the stored odometer display without changing localStorage.
3. Logging a fill via the thumb-zone button updates the MPG/cost-per-mile readout to the value `calc.js` computes from the seeded fills plus the new one.
