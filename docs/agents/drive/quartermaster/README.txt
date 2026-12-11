README — Quartermaster · Supply & Valley Runs

Mountain supply logistics, par-level stock, shipping supplies, and valley-run vs delivery math.

Live: https://jpavia10.github.io/prometheus-hub/pillars/quartermaster/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live · PRIVATE: made-up data or public research only

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-11 15:26 UTC · 2 open in this pillar.


- QMR-GRK-03 · Quartermaster: which grocery and warehouse services deliver to Frazier Park (93225) today, with fees and minimums (round 2: 8 to 18 Dec) · due 2026-12-18
    make: quartermaster_grok_delivery-93225_{YYYYMMDD-HHMM}.json · how many: 8 · done when: 8 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).
- QMR-GRK-04 · Quartermaster: today's regular gas price in Frazier Park, Lebec, Bakersfield, Valencia and Tehachapi (round 2: 8 to 18 Dec) · due 2026-12-18
    make: quartermaster_grok_gas-prices_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).

## Gemini

Updated 2026-12-11 15:26 UTC · 3 open in this pillar.


- QMR-GEM-01 · Quartermaster: how long 30 pantry staples keep, and FEMA's and USDA's household storage guidance · due 2026-12-14
    make: quartermaster_gemini_staples_{YYYYMMDD-HHMM}.json · how many: 30 · done when: 30 rows, each from the page that publishes it.
- QMR-GEM-02 · Quartermaster: the cost of a valley run: the IRS 2027 mileage rate and AAA's 2026 per-mile driving costs · due 2026-12-14
    make: quartermaster_gemini_run-cost_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.
- QMR-GEM-03 · Quartermaster: free USPS shipping supplies and the Priority Mail box sizes and weights · due 2026-12-14
    make: quartermaster_gemini_ship-supplies_{YYYYMMDD-HHMM}.json · how many: 15 · done when: 15 rows, each from the page that publishes it.

## Muse

Updated 2026-12-11 15:26 UTC · 3 open in this pillar.


- QMR-MUS-03 · Quartermaster · Supply & Valley Runs: the signature-experience brief Carbon will build from · due 2026-12-18
    make: quartermaster_muse_signature-brief_{YYYYMMDD-HHMM}.md · how many: 1 · done when: A brief Claude can hand to Carbon without a question.
- QMR-MUS-01 · Quartermaster: second reader on Gemini's how long 30 pantry staples keep, and FEMA's and USDA's household storage guidance (QMR-GEM-01) · due 2026-12-18 · waits for its input file
    make: quartermaster_muse_staples-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.
- QMR-MUS-02 · Quartermaster: second reader on Gemini's the cost of a valley run: the IRS 2027 mileage rate and AAA's 2026 per-mile driving costs (QMR-GEM-02) · due 2026-12-18 · waits for its input file
    make: quartermaster_muse_run-cost-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.

## ChatGPT

Updated 2026-12-11 15:26 UTC · 2 open in this pillar.


- QMR-GPT-01 · Quartermaster · Supply & Valley Runs: find real defects in its code, each one proven (6 confirmed) · due 2026-12-18
    make: quartermaster_chatgpt_defects_{YYYYMMDD-HHMM}.json (+ quartermaster_chatgpt_defects-tests_{YYYYMMDD-HHMM}.zip when you wrote tests) · how many: 6 · done when: 6 findings that Claude reproduces on the baseline you name.
- QMR-GPT-02 · Quartermaster · Supply & Valley Runs: phone walk-through, 10 findings with exact steps · due 2026-12-18
    make: quartermaster_chatgpt_phone-walk_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 findings, 6 of them reproduced by Claude at 390 px.

## Carbon

Updated 2026-12-11 15:26 UTC · 0 open in this pillar.


No homework for Carbon in Quartermaster · Supply & Valley Runs right now.

## Astra

Updated 2026-12-11 15:26 UTC · 0 open in this pillar.


No homework for Astra in Quartermaster · Supply & Valley Runs right now.
