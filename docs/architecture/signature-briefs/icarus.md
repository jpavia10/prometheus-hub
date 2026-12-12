# Icarus Stake — signature-experience brief (ICA-MUS-05, Muse, 2026-12-11)

Grounded in `pillars/icarus/pillar.json` (collections: `trade`, `rule`; mission: "High-risk trading journal and disciplined rule auditor. Never trades, holds no broker keys"), `index.html`, `app.js`, `rules.js`, `metrics.js`, `eval.js`, `market.js`, `analytics.js` at hub main, 2026-12-11. Current UI: five tabs — Summary, Log Trade, Rules & Cost, Risk of Ruin, Ledger & NYSE — under the hero "Fly by the rules."

## 1. The one interaction

**Scrub the ruin contour with your thumb.** The Risk-of-Ruin contour matrix (135 cells, payoff ratio × drawdown threshold) becomes the pillar's home surface, full-bleed under the hero. Joseph drags one thumb across the contour field; the cell under his thumb lights, and three readouts answer in lockstep above it: ruin probability at that payoff/drawdown pair, his actual win rate and expectancy from the `trade` ledger plotted as a fixed marker he is dragging *away from or toward*, and the discipline delta — what his broken rules have cost, from the violation-cost ledger. The gesture is the lesson: ruin is a landscape, his own record is a point in it, and the thumb feels how close the cliff edge is. Releasing the thumb leaves the marker; tapping the marker opens the trades that put it there. Nothing else in the hub behaves like a contour you can feel, and no other pillar's data can draw one.

## 2. What it shows

Exact records and fields, all already in the pillar:

- `trade` collection (`prometheus.icarus.trades`), title field `sym`, text field `notes`; record fields used today: `date`, `sym`, `side`, `qty`, `entry`, `stop`, `exit` (blank = open), `fees`, `kept`, `why`, plus derived `pnl`/`netPL`, `rMultiple`, `risk`, `brokenRule`, `ruleFollowed`, `cost`. The contour marker uses win rate, expectancy, and average `rMultiple` computed from closed trades; open trades (`exit` blank) count in the "Open trades" strip only.
- `rule` collection (`prometheus.icarus.rules`), title field `text` — the five seeded personal rules ("Risk at most 1% of the bankroll on one trade", "Every trade has a stop before it is entered", "No more than 3 trades a day", "No revenge trade after a loss", "Write the reason before the entry") plus user-added rules, and the 30 automated checks in `rules.js`/`eval.js` (e.g. Elder 2% max risk, Elder 6% monthly drawdown stop, O'Neil 8% maximum stock stop).
- Bankroll (`prometheus.icarus.bankroll`) and the 1% risk cap; journal (`prometheus.icarus.journal`); published event `icarus.rule.cost`.
- Metrics already computed in `metrics.js`: Sharpe per trade, Sortino per trade, Kelly fraction, Martin ratio, expectancy.

Left out of the signature surface: the NYSE market calendar (`market.js`, 2026–2028 closures/early closes), the analytics reference library, and the 20-trade benchmark loader. They stay one tap away in Ledger & NYSE; they are reference, not identity. No live prices, no broker data — the pillar holds none and the brief invents none.

## 3. The phone layout

390px, one hand, thumb zone = bottom 40% of the screen.

```
┌─────────────────────────────┐
│ Icarus Stake      Prometheus│  header (existing .bar)
│ Fly by the rules.           │  hero, compressed to one line
│ ruin 4.2% · payoff 2.0      │  readout strip (updates while scrubbing)
│ expectancy +0.31R · Δ −$212 │  discipline delta, always visible
│ ┌─────────────────────────┐ │
│ │   contour field         │ │  135 cells, canvas/SVG, ~300px tall
│ │        ◆ you            │ │  marker = actual win rate / payoff
│ │      ░▒▓ cliff          │ │
│ └─────────────────────────┘ │
│ [Log trade] [Rules & cost]  │  thumb-zone actions, 56px targets
│ Summary · Ruin · Ledger     │  existing five tabs, bottom-anchored
└─────────────────────────────┘
```

- Thumb zone: the contour itself (scrub), Log trade, Rules & cost. The readout strip sits just above the contour so the thumb never covers the numbers it is changing.
- One tap away: the five existing tabs; tapping the ◆ marker opens the closed-trade list filtered to the trades behind the marker; tapping the discipline delta opens Violation Cost Ledger.
- Back: browser/PWA back returns from any tab or trade list to the contour with the scrub position preserved (state in the URL hash, e.g. `#ruin/b=2.0/dd=0.5`); the header "Prometheus" link remains the exit to the desk. No hover-only affordance anywhere; cells respond to touch-drag and to tap identically.

## 4. Motion and depth

- The contour is a heightfield in spirit, flat in fact: as the thumb moves, iso-lines brighten near the touch point and the readout counts interpolate — motion exists to show gradient, i.e. how fast ruin worsens toward the cliff. The ◆ marker pulses once on load, then is still.
- Depth is tonal, not 3D: cells shade from deep midnight (safe) to ember (ruin ≥ 50%); the cliff edge is a hard contour line, not a blur, because the pillar's whole point is a line you do not cross.
- Reduced motion (`prefers-reduced-motion`): no pulse, no interpolation — readouts step discretely cell to cell, iso-line brightening becomes a static outline of the touched cell.
- Without WebGL: nothing is lost; the field is 2D canvas or SVG rects (135 cells is trivial). If canvas is unavailable, fall back to the existing matrix table with the same readouts — the numbers, not the shading, are the content.

## 5. The two most common tasks

1. **Log a trade and see it checked against the 30 rules.** Now: open pillar (Summary tab) → tap Log Trade (1) → fill Day/Symbol/Side/Quantity/Entry/Stop/Exit/Fees/Rules kept?/Why (form fields) → tap "Save to unified ledger" (2nd tap, plus field entry). In the brief: Log trade is a thumb-zone button on the home surface (1 tap to the same form, fields unchanged), save returns to the contour with the ◆ marker visibly moved by the new trade. Taps: 2 → 2, but the payoff — seeing your point in the landscape move — is immediate instead of buried in Summary.
2. **Check "am I about to blow up?" — ruin probability at current payoff.** Now: tap Risk of Ruin tab (1) → read/set Payoff ratio and Drawdown ruin threshold inputs (2 field edits) → read matrix. In the brief: 0 taps — the contour is the home surface, marker and ruin % already showing; one scrub answers "what if my payoff slips to 1.5?" Taps: 1 + 2 edits → 0.

## 6. Budget

- Largest image: none. The contour is generated (canvas/SVG); no raster assets added. Existing hero/stage only.
- Script added: ≤ 12 KB uncompressed for the scrub surface, reusing `calcRiskOfRuin`/`paintRuinMatrix` already in `app.js` (29,964 B today) — no new dependency, no chart library.
- Frame rate: scrub redraw is 135 rects + 3 text nodes; target 60 fps on a mid phone, hard floor 30 fps with cell-shading updates throttled to animation frames.
- Battery: zero animation when idle or hidden — no rAF loop except during an active scrub; `visibilitychange` cancels any in-flight interpolation. The existing particle canvas (`#field`) is unchanged and remains the only ambient motion.

## 7. Three risks

1. **The marker lies when the ledger is thin.** With 3 closed trades, win rate/expectancy are noise and the ◆ looks authoritative. Test: seed 0, 3, and 20 trades (the benchmark loader already provides 20); below 10 closed trades the marker must render hollow with "n=3 — not yet a record" and the contour still scrubs.
2. **Scrub fights page scroll.** A vertical drag starting on the contour must scrub, not scroll the page away. Test: touch-drag diagonally across the field on a 390×832 viewport; page scroll position unchanged, readout follows the thumb; a drag starting outside the field scrolls normally.
3. **Ruin math drift.** The contour, the existing matrix, and `metrics.js` must agree — a signature surface that contradicts the Rules & Cost tab destroys trust in the auditor. Test: for payoff 2.0 / drawdown 0.5, contour readout, matrix cell, and `calcRiskOfRuin` output identical to 0.1%.

## 8. How to know it worked

Three checks `proofs/run.py` can make at 384×832, seeded localStorage:

1. Seed the 20-trade benchmark; assert the contour canvas/SVG exists, the ◆ marker is present, and the ruin readout text matches `calcRiskOfRuin` for the seeded win rate/payoff within 0.1%.
2. Simulate a touch-drag across the contour; assert the readout value changes, `window.scrollY` does not, and the URL hash updates to the scrubbed payoff/drawdown.
3. Emulate `prefers-reduced-motion`; assert no CSS animation is running on the marker and the readout still updates on tap — plus assert the Log trade button is reachable within the bottom 40% of the viewport without scrolling.
