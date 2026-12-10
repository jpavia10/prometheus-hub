README — Apollo Temple

Health, fitness and nutrition.

Live: https://jpavia10.github.io/prometheus-hub/pillars/apollo/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-10 15:48 UTC · 2 open in this pillar.


- APO-GRK-03 · Apollo Temple: What changed in 'Daily targets and upper limits for a man' against today's pages · due 2026-12-18
    make: apollo_grok_r5-nutrients-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.
- APO-GRK-04 · Apollo Temple: FDA and USDA food recalls in the last 30 days that touch foods Apollo lists · due 2026-12-18
    make: apollo_grok_recalls_{YYYYMMDD-HHMM}.json · how many: 15 · done when: 15 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).

## Gemini

Updated 2026-12-10 15:48 UTC · 3 open in this pillar.


- APO-GEM-17 · Apollo Temple: fridge and freezer times for 30 common foods (USDA FoodKeeper) · due 2026-12-14
    make: apollo_gemini_foodkeeper_{YYYYMMDD-HHMM}.json · how many: 30 · done when: 30 rows, each from the page that publishes it.
- APO-GEM-18 · Apollo Temple: caffeine, alcohol, added sugar and sodium: the official daily limits and the amount in 30 common drinks and foods · due 2026-12-14
    make: apollo_gemini_limits_{YYYYMMDD-HHMM}.json · how many: 30 · done when: 30 rows, each from the page that publishes it.
- APO-GEM-19 · Apollo Temple: sleep: the AASM and CDC hours by age and 15 sleep-hygiene rules · due 2026-12-14
    make: apollo_gemini_sleep_{YYYYMMDD-HHMM}.json · how many: 20 · done when: 20 rows, each from the page that publishes it.

## Muse

Updated 2026-12-10 15:48 UTC · 2 open in this pillar.


- APO-MUS-04 · Apollo Temple: Audit 'The five richest common foods for each nutrient' against today's pages · due 2026-12-14 · DELIVERED 2026-12-08, waiting for its check (do not redo)
    make: apollo_muse_r6-foods-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- APO-MUS-05 · Apollo Temple: second reader on Gemini's fridge and freezer times for 30 common foods (USDA FoodKeeper) (APO-GEM-17) · due 2026-12-18 · waits for its input file
    make: apollo_muse_foodkeeper-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.
