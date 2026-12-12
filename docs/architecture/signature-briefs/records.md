# Records · Paper Killer — signature-experience brief (REC-MUS-06)

## 1. The one interaction

**Walk the horizon.** Records already computes the right picture in `stage.js`: the next twelve months laid out ahead, every document with a renewal/due date standing as a beacon at its day — taller and hotter the closer it is, overdue burning at the edge, dateless documents resting along the ground. The signature makes that horizon walkable: a thumb drag scrubs time forward across the year, beacons sliding past a "today-plus" gate in the thumb zone, and whichever beacon stands at the gate reads out in large type — title, category, where the original lives, days remaining — with its one relevant action under the thumb ("Renew," "File the replacement," or, when retention has expired, "Shred-eligible"). Scrubbing to next spring shows him exactly which shields expire before school forms, tax season, or registration come due, in the order they'll bite. The vault stops being a searchable list he must remember to interrogate and becomes a landscape where approaching paper glows hotter — the expiry radar made physical.

## 2. What it shows

The single real collection: **doc** (`prometheus.records.docs`, title `title`, status `doc-due`, searched on `category`/`location`/`notes`). Fields the register form already captures: title, category (IRS, DMV, Kern County, TX→CA, TK school shields per the mission), issuer/brand, document date, renewal/due date, original location, notes — plus `calc.js` classification (`classify(doc, today)` → overdue/urgent/soon/ok/none with days), `daysUntil`, and `shredStatus` from the retention rules in `retention.js`. The horizon plots due date; beacon height/heat encode classify flag; the readout shows location because "where is the original" is the question at the DMV counter. Dateless docs rest on the ground line, tappable, honestly undated — never assigned a fake date. Left out of the first screen: the Action Docket table, 2026 tax-form templates, vault index search, register form, shield-summary export — one tap below in the sheet. Reads `prometheus.kin.items` as today; publishes `deadline:records` as today. No document images, no serial numbers on the first screen (the vault index search keeps those behind a tap) — a horizon screenshot should reveal dates and titles at most.

## 3. The phone layout

390px, one hand.

```
┌─────────────────────────┐
│ Records       Prometheus│
│ ⚠ 1 overdue · 3 in 30d  │  docket summary, one line
│        │  ╱│            │  beacons over 12-month ground
│   │    │ ╱ │   │        │  taller/hotter = sooner
│ ──┴────┴───┴───┴────    │  ground line, month ticks
│ Jan  Feb  Mar  Apr →    │  scrub = drag ground left/right
│ ┌─────────────────────┐ │
│ │ Vehicle registration│ │  readout at gate (thumb zone)
│ │ DMV · due in 12 days│ │
│ │ Original: fire safe │ │
│ └─────────────────────┘ │
│ [Renew] [Register doc]  │  contextual action + primary
│ Docket · Vault · Forms ⌄│  sheet handle
└─────────────────────────┘
```

Thumb zone: readout card, contextual action, Register doc, sheet handle; the ground line itself is the scrub surface and sits at the top of the thumb arc. One tap away (sheet): Action Docket (urgent shield + 30-day renewal radar), vault search, 2026 templates, register form, export shield summary. Tap a beacon to jump the gate to it; tap readout for full doc detail. Back: sheet first, then detail, then desk. Scrub is backed by a real range input (0–365 days) announcing "March 4: vehicle registration, due in 12 days" for non-visual use.

## 4. Motion and depth

Beacons translate with the thumb 1:1 along the ground; heat color shifts only when classify flag changes at the gate, not continuously — color means status, not decoration. Overdue beacons at the left edge hold a steady burn (no pulsing loop; one soft pulse on open to draw the eye, then still). Depth: ground plane with slight perspective, readout card above it, sheet over all. Reduced motion: month-stepper chevrons replace scrub inertia, beacons jump, no pulse. No WebGL — SVG/DOM; if rendering fails, the docket list in the sheet is the complete app.

## 5. The two most common tasks

Counted from pillar open in current `app.js` (hero, stage, Action Docket, templates/seed, Vault Index search, register form):

- **"What's expiring soon / am I covered?"** Now: scroll to Action Docket and read the radar table → **0 taps + 1 scroll**. In the brief: **0 taps, 0 scrolls** — overdue/30-day counts and the nearest beacon readout are the first screen; scrubbing answers "and after that?"
- **Register a new document** (the paper-killing moment: mail arrives, file it, shred the envelope). Now: scroll past docket/templates/vault to the register form, tap Title, type, category, dates, location, tap Register → **2+ taps + long scroll + typing**. In the brief: tap Register doc (thumb zone), form opens with category presets as chips (IRS/DMV/Kern/TK school), retention rule pre-fills shred date from category, tap Register → **2 taps, 0 scrolls**, and the new beacon lands on the horizon in view.

Finding where an original lives drops from vault-search scroll to readout-on-scrub or one search tap.

## 6. Budget

Largest image: none. Script added: ≤14 KB minified over `app.js` (21 KB) + `calc.js` (3.7 KB) + `stage.js` (3.6 KB); `retention.js` (23 KB) and `tax-forms-2026.js` (15 KB) lazy-load when the sheet opens — first paint needs only classify + daysUntil, which can ship in the added budget. Frame rate: 60 fps scrub, transform-only beacon movement, readout text swap on gate change. Battery: nothing animates at rest or while hidden; the overdue pulse is one 800 ms class on open.

## 7. Three risks

1. **A beacon misplaced by date parsing** (document date vs renewal date confusion) hides an expiry. Test: seeded docs across all five classify flags including dateless; beacon x-position and readout days must equal `classify`/`daysUntil` output, and dateless docs never acquire a position on the timeline.
2. **Shred-eligible shown for a doc still legally needed** — retention rules are jurisdiction-specific (IRS vs DMV vs school). Test: `shredStatus` per category against `retention.js` table; the Shred action appears only when shredStatus says eligible, and tapping it requires confirm naming the rule.
3. **Sensitive titles visible on first screen** in public (school shield, court, tax). Test: a privacy toggle (and auto-hide when the pillar is backgrounded >60 s) blurs titles/locations on horizon and readout while keeping counts and dates; proof asserts blurred state contains no seeded title text.

## 8. How to know it worked

`proofs/run.py` at 390×844 with seeded docs can check:
1. First viewport shows overdue/30-day counts matching `classify` on the seed, the nearest due doc in the readout with correct days and location, and Register button — no scroll; `retention.js` not yet requested.
2. Scrubbing the ground to a seeded future date moves the readout to the doc due nearest that date; an overdue seeded doc remains pinned at the edge with overdue styling.
3. Registering a doc via the thumb-zone form adds it to `prometheus.records.docs`, renders its beacon at the correct month, and publishes `deadline:records` if it carries a due date.
