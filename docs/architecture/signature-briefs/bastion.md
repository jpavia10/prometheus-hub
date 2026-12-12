# Bastion · Mountain Prep — signature-experience brief (BAS-MUS-07, Muse, 2026-12-11)

Grounded in `pillars/bastion/pillar.json` (collection: `item`; mission: "the mountain community mountain readiness: PSPS, snowbound, evacuation and off-grid go-bag cross-checks"), `index.html`, `app.js`, `calc.js`, `alerts.js`, `routes.js`, `evac-ref.js` at hub main, 2026-12-11. Current UI: one long page — Storm watch, Local Risk Profile (CAZ336/CAZ597), Inventory & 25 lb Go-Bag Weight Cap, Add an item, Paste-import, Readiness Checklists auto-cross-checked with gear, NWS alert types, Storm check. Footer honesty to preserve: weather only after a saved location, not background monitoring, not an emergency alert system.

## 1. The one interaction

**Throw the scenario switch and watch the bag answer.** Bastion's signature is a heavy, physical switch in the thumb zone with the mountain's four named scenarios — PSPS, Snowbound, Evacuation, Off-grid — plus the seasonal mode the pillar already carries (Winter Chains/Freeze vs Summer Wildfire/PSPS). Joseph throws the switch to tonight's threat; the readiness shield above it fills or cracks to the scenario's score, the go-bag silhouette fills to its true weight against the 25 lb cap, and the missing/expired items for *that* scenario surface as a short, ordered list — heaviest gap first. One gesture answers the only question Bastion exists for: "If it happens tonight, are we ready, and what exactly is missing?" The switch is deliberately weighty — a drag with detents, not a tab — because preparedness is a physical commitment, and because a switch can be thrown one-handed, in the dark, with gloves half on.

## 2. What it shows

Exact records and fields, all already in the pillar:

- `item` collection (`prometheus.bastion.items`), title `name`, search text `category` and `kit`; record fields today: `name`, `category`, `location`, `qty`, `weightOz`, `expiry`. Weight math in `calc.js`: `totalWeight` (per-location ounces, default location "bag"), `fmtWeight`, `parseImport` (paste-import lines like "2x Name"), `readiness`.
- Checks state (`prometheus.bastion.checks`): readiness checklist entries auto-cross-checked against packed items (`itemMatchesEntry`), scenario auto-matching, seasonal mode toggle; publishes `bastion.readiness`; reads `prometheus.aether.alerts`.
- Place facts already in the pillar: 4,632 ft, forecast zones CAZ336/CAZ597, San Andreas, PG&E PSPS; go-bag caps 25 lb / 30 lb; NWS alert types and storm watch (`alerts.js`); evacuation routes (`routes.js`); household + pet water gallon-days and power-station runtime (`evac-ref.js`); expiry deadlines published to the shared calendar before they lapse.

Left out of the signature surface: the full inventory table, paste-import, alert-type reference, and route detail. They stay one tap below. The switch surface shows score, weight, and gaps only — in an emergency-adjacent moment, inventory browsing is the enemy. No live location tracking is added; storm data remains request-on-open after a saved location, exactly as the footer promises.

## 3. The phone layout

390px, one hand, usable in a dark hallway.

```
┌─────────────────────────────┐
│ Bastion · Mountain Prep     │
│ Packed, weighed, in date.   │  hero, one line
│      ╭─────────╮            │
│      │ shield  │  78%       │  readiness for selected scenario
│      │  ▓▓▓░   │  bag 21.4lb│  weight vs 25 lb cap
│      ╰─────────╯            │
│ Missing tonight:            │
│  · Water filter — expired   │  gaps, ordered, tap = fix
│  · Headlamp batteries ×4    │
│ ┌───────────────────────┐   │
│ │ PSPS│Snow│Evac│Off-grid│  │  scenario switch, thumb zone
│ └───────────────────────┘   │
│ [Add item] [Storm check]    │
│ Inventory · Checklists      │  one-tap shelves
└─────────────────────────────┘
```

- Thumb zone: the scenario switch (56px tall, four detents, drag or tap), Add item, Storm check. Gap rows are ≥48px tap targets that open the item for fixing (qty/expiry/location) in place.
- One tap away: full inventory, readiness checklists, NWS alert types, evacuation routes, water/power calculators.
- Back: browser/PWA back from an item fix returns to the switch with the same scenario selected (hash state, e.g. `#snowbound`); the selected scenario persists across visits so the pillar opens on the threat he last checked. Nothing hover-only; every detent is also a button for assistive tech.

## 4. Motion and depth

- The switch drags with resistance and snaps into detents; on throw, the shield fill animates to the new score and the bag silhouette's fill line rises/falls to true weight — motion encodes "how much" and nothing else. Gap rows stagger in by severity, once, 40ms apart.
- Depth is material: the shield is a solid form with a visible crack line when score < 60% or any critical item is expired; the bag fill is a level line, like water in a vessel, because weight is a level.
- Reduced motion: switch snaps without travel animation, shield and fill set instantly, gaps appear without stagger. Detent haptics (where available) remain — they are information, not decoration.
- Without WebGL: no dependency; shield and bag are SVG paths with clip fills. If SVG is unavailable, score and weight render as large numerals with the same gap list — the answer survives the ornament.

## 5. The two most common tasks

1. **"Are we ready for tonight's PSPS/snow?"** Now: open pillar → scroll to Readiness Checklists → find the scenario checklist → read auto-cross-checked entries and score (scroll + reading, no single answer surface). In the brief: throw the switch (1 drag/tap) → shield %, bag weight, and ordered gaps on one screen. Taps: scroll + hunt → 1.
2. **Add/fix a gear item (bought batteries, replaced expired filter).** Now: scroll to Add an item → fill Name/Category/Location/Qty/Weight each (oz)/Expires → tap Add (1 tap + 6 fields + scroll). In the brief: tap the gap row itself (1) → item opens pre-filled → adjust qty/expiry → save (1); Add item remains thumb-zone for new gear with the same form. Taps: scroll + 1 + 6 fields → 2 taps + 1–2 field edits for the common fix-it case.

## 6. Budget

- Largest image: none added. Shield/bag are inline SVG ≤ 6 KB total; no photography.
- Script added: ≤ 12 KB uncompressed for switch + shield/bag rendering, reusing `totalWeight`, `fmtWeight`, `readiness`, and checklist cross-checks in `calc.js`/`app.js` (18,530 B today).
- Frame rate: fill animations are transform/clip only, ≤300ms; 60 fps target, and the switch drag does no layout reads per move.
- Battery: zero ambient animation; storm/weather fetch only on open or explicit Storm check tap, never background — matching the footer's promise. Nothing animates while hidden.

## 7. Three risks

1. **A green shield that lies.** If cross-check matching (`itemMatchesEntry`) credits the wrong item, the score overstates readiness — the worst failure this pillar can have. Test: seed items that nearly match checklist entries (wrong category, expired, qty 0, location "garage" vs "bag"); shield must not credit them, and each gap row must say why (missing / expired / wrong place).
2. **Weight math drift.** Bag fill, inventory total, and `calc.js` must agree to the ounce, including qty multiplication and per-location splits. Test: seed items across locations with fractional ounces; switch-surface weight, inventory header, and `totalWeight` output identical; cap line at exactly 25 lb (400 oz).
3. **Scenario state confusion.** Opening on last-checked scenario could mislead if tonight's threat differs. Test: set scenario to Evacuation, reload, assert switch and shield agree and the scenario name is in the readout text (never color/position alone); storm-watch active alert, if any, is named beside the switch.

## 8. How to know it worked

Three checks `proofs/run.py` can make at 384×832, seeded localStorage:

1. Seed a known inventory (some expired, some missing); throw the switch to Snowbound; assert shield % equals `readiness` output for that scenario, bag weight equals `totalWeight` for location "bag", and the first gap row is the highest-severity gap.
2. Tap a gap row, fix the item's expiry, save; assert the gap clears, shield % rises, and `bastion.readiness` republishes — all without leaving the switch surface's scenario.
3. Assert the switch is operable by tap alone (each detent a button ≥48px), sits in the bottom 40% of the viewport, and with `prefers-reduced-motion` the score still updates with no running animations.
