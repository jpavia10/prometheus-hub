# Aether · Atmospheric & Field Lab — signature-experience brief (AET-MUS-07)

Grounded in `pillars/aether/` at hub head 4c3098c (2026-12-11): `pillar.json`
(collections `outage`, `alert`), `app.js`, `sun.js`, `light.js`, `climate.js`,
`stations-data.js`, `climate-data.js`, `stage.js`. Territory per the commission:
astronomical and environmental views.

## 1. The one interaction

**Drag the sun across the mountain horizon.** Aether opens on a full-width horizon
ridge — the actual sky over the saved home point, computed offline by
`window.AETHER_SUN` (NOAA/Meeus equations, checked against USNO to the minute).
The owner's thumb grabs the sun and scrubs it along its arc from astronomical dawn
to astronomical dusk. As the sun moves, the sky band behind the ridge shifts through
the real twilight phases (astronomical → nautical → civil → day → civil → nautical →
astronomical), the panel-yield bell fills or empties against the active loads, and the
battery bank's state-of-charge line rises and falls through the 24 hours. Release the
sun and it settles back to *now*, with a detent haptic-style snap. Everything Aether
knows — when light arrives, whether the 2,048 Wh bank survives the night, whether the
passes are icing — is read off one gesture on one sky. The three corridor alerts sit
on the ridge itself at their true elevations (I-5 Tejon/Grapevine 4,144 ft, the
mountain road, Mil Potrero Hwy 5,550 ft); tapping a corridor marker drops a sheet
with its status, wind, AQI and note.

## 2. What it shows

Exact records and fields, nothing invented:

- **Solar config** (`prometheus.aether.solar`): `season`, `arrayW` (default 400),
  `bankWh` (default 2048), `derate` (default 0.78), per-load `loads[id] = {on, hours}`.
- **Appliance catalog** (`APPLIANCES` in app.js, 7 rows): `id`, `name`, `watts`,
  `defaultH`, `on`, `essential` — Starlink Standard 55 W, 12V fridge 45 W,
  CPAP 40 W, laptop+mesh 65 W, LED lighting 20 W, well pump 350 W, electric blanket 75 W.
- **Computed budget** (`computeBudget`): `yieldWh`, `loadWh`, `netWh`, `peakW`,
  `autonomyH`, `autonomyDays`, `season.peakSunH` (winter 4.2 / spring 6.4 /
  summer 7.8 / autumn 5.5), `snowLineFt` per season.
- **Sun times** (`AETHER_SUN`, sun.js): sunrise, sunset, civil/nautical/astronomical
  twilight bounds for the saved home point and date; USNO cross-check result when run.
- **Alerts** (collection `alert`, `prometheus.aether.alerts`): `corridor`, `status`
  (clear/advisory/…), `aqi`, `windMph`, `note`, `updated` — the 3 seeded corridors.
- **Outages** (collection `outage`, `prometheus.aether.outages`): `date`,
  `durationH`, `cause`, `note`; plus the SCE PSPS history table from
  `climate-data.js` (marked not-second-read in the source — the brief keeps that mark).
- **Climate normals** (`AETHER_NORMALS`, NOAA 1991–2020 Sandberg + Lebec snow) and
  **stations** (`AETHER_STATIONS`: id, name, lat/lon) — shown only in the sheet layer,
  not on the sky.
- **Black-ice check** inputs already in app.js: air temp °F, dew point °F, elevation
  ft, recent rain/snow — surfaced on the corridor sheet, prefilled from telemetry
  when fetched.

Left out of the signature surface: the 10-row data-feed table (`FEEDS`), station
list, normals month table, and the sizing form. They stay one tap down in sheets;
the sky never carries a table.

## 3. The phone layout

390 px wide, one hand, portrait. The sky occupies the top ~46% of the viewport;
everything the thumb must reach lives in the bottom 40%.

```
┌──────────────────────────────┐
│ Aether            Prometheus │  header (existing bar)
│  ·  astronomical dawn 5:41   │
│      .- - - sun arc - - -.   │  sky band: twilight phases,
│   _/‾‾‾\____/‾‾‾‾\___/‾‾\_  │  ridge silhouette, corridor
│  Tejon▲    home▲   MilPot▲   │  markers at true elevation
│  SoC ─────╱‾‾‾‾╲______       │  bank charge line under ridge
├──────────────────────────────┤
│ 32h autonomy · +300 Wh/day   │  readout strip (existing stage
│ Clear passes · 5.5h peak sun │  readouts, kept verbatim)
├──────────────────────────────┤
│ [Starlink][Fridge][CPAP]     │  load chips, 48px tall,
│ [Router][LEDs][Pump][Blanket]│  essential = filled dot
├──────────────────────────────┤
│ [⚡ Essentials only] [＋Outage]│  thumb-zone actions, 56px
│ [Fetch telemetry]            │
└──────────────────────────────┘
```

- Thumb zone (bottom 320 px): load chips, Essentials-only (today's PSPS Critical
  Holdover), Log outage, Fetch telemetry. All ≥48 px targets, nothing hover-only;
  chip state is text + fill, never color alone.
- One tap away (sheets over the sky, sky stays visible dimmed behind): corridor
  detail + black-ice check, outage log + PSPS history, sizing form
  (season/array/bank/derate), normals + stations + feeds.
- Back: sheet dismiss (swipe down, ✕, or Android back) returns to the sky with the
  sun where it was left; back again exits to the desk. Tab state is replaced by
  sheet state — there is no pane to lose your place in. Scrubbing the sun never
  writes storage; only chip toggles, sizing, corridor edits and outage saves do.

## 4. Motion and depth

- The sun scrub is direct-manipulation: sky gradient, yield bell and SoC line are
  functions of scrub position, drawn on the existing kit stage canvas (2D, DPR
  capped at 2). On release the sun eases back to now in ~450 ms — the only
  autonomous motion, and it teaches where "now" is.
- Depth is parallax in three ridge layers (far snow line at the season's
  `snowLineFt`, mid ridge, near ridge) shifting ≤6 px against the scrub; corridor
  markers ride the mid ridge. No WebGL anywhere in this brief.
- Reduced motion (`prefers-reduced-motion`, kit `STILL`): no ease-back, no
  parallax, sun jumps between tapped hour detents; twilight bands become labeled
  segments. The scrub still works — it is input, not animation.
- Without canvas at all: the readout strip, load chips and sheets are DOM and
  remain fully usable; the sky degrades to a static SVG arc with the four twilight
  times as text. Autonomy math is `computeBudget`, untouched.

## 5. The two most common tasks, in taps

Tap counts from the current UI code (tabs: Solar & Autonomy / Pass & Telemetry /
PSPS Outage Log; stage canvas tap cycles season):

1. **"Will the bank last, and shed to essentials" (PSPS evening).**
   Now: autonomy is on the stage readouts (0 taps), but Essentials-only
   (`#ae-holdover`) sits below the 240 px curve canvas in the solar pane —
   1 tap after a scroll past the sizing form and summary; verifying the new
   autonomy means scrolling back up. **1 tap + 2 scrolls.**
   In the brief: autonomy readout and Essentials-only are both in the thumb zone;
   tapping it sheds non-essential chips in place and the SoC line redraws.
   **1 tap, 0 scrolls.**
2. **Log an outage.**
   Now: tap PSPS Outage Log tab (1), fill date / duration / cause / note
   (4 fields), tap Log Outage (1). **2 taps + 4 fields.**
   In the brief: tap ＋Outage (1) — sheet opens with date = today and a duration
   stepper; cause is a chip row (PSPS / storm / equipment / unknown, free text
   optional); tap Save (1). **2 taps, 0 required typing** for the common case;
   note field stays for the battery-% lesson the current placeholder asks for.

(Also: Fetch telemetry drops from tab+button, 2 taps, to 1 thumb-zone tap;
corridor detail from tab+scroll to 1 marker tap.)

## 6. Budget

- Largest image: **none added** — sky, ridge and markers are canvas paths;
  0 KB of new imagery. Existing icons/fonts unchanged.
- Script added: **≤16 KB uncompressed** (scrub handling, sky/SoC drawing, sheets)
  on top of today's aether payload (app.js 28 KB, sun.js 6 KB, light.js 9 KB,
  climate.js 5 KB, data files 22 KB). No new dependency; kit stage reused.
- Frame rate: scrub redraw is ≤40 path ops on a ≤390×380 CSS-px canvas at DPR ≤2;
  target **60 fps on a mid phone**, hard floor 30 fps with parallax layers dropped
  first. Idle: zero animation — the sun does not drift on its own; kit stage
  already stops off-screen and in background tabs, and this brief adds no timer.
- Battery: no polling. Telemetry fetch stays manual (existing rule: only on
  Fetch tap, only with a saved place). Scrubbing is pure local math.

## 7. Three risks and how to test each

1. **Scrub math drifts from the budget math** — the SoC line is a new hourly
   integration; if it disagrees with `computeBudget`'s daily totals, the pillar
   contradicts itself. Test: unit proof feeding the 7 default loads and each
   season through both paths; hourly integral must equal `yieldWh`/`loadWh`
   within rounding (±1 Wh), autonomy readout unchanged.
2. **Sun position wrong at twilight edges** — phase bands must use sun.js zenith
   angles (90.833°/96°/102°/108°), not eyeballed times. Test: fixed date +
   saved-point fixture; assert band boundaries equal `AETHER_SUN` outputs to the
   minute for solstice and equinox dates (the module's existing USNO-checked
   cases).
3. **Gesture collision** — horizontal sun scrub vs vertical page scroll vs sheet
   swipe-down on a 390 px screen. Test: proof-driven touch drags (Playwright
   touchscreen) — horizontal drag on sky must not scroll the page; vertical drag
   starting on sky must scroll; sheet swipe-down must not move the sun. Fail =
   ship detent-tap-only mode.

## 8. How to know it worked (proofs/run.py checks)

1. Seed `prometheus.aether.solar` with defaults and `prometheus.aether.alerts`
   with the 3 seeded corridors; load `pillars/aether/` at 390×844; assert the
   readout strip shows the same autonomy/yield/net strings `computeBudget`
   returns for that seed, and all 7 load chips are ≥48 px tall and inside the
   bottom 40% of the viewport.
2. Simulate a horizontal touch scrub across the sky canvas; assert the displayed
   scrub time changes, the SoC readout updates, and `localStorage` is byte-identical
   before/after (scrubbing writes nothing); then tap Essentials-only and assert
   exactly the non-essential loads (`router`, `blanket`) flip `on:false` in
   `prometheus.aether.solar`.
3. Open the outage sheet, save with defaults + PSPS chip; assert one new record in
   `prometheus.aether.outages` with today's date and cause set, in ≤2 taps from
   load; repeat the whole flow with `?still=1` and assert no element carries a
   running animation and the sun responds to detent taps.
