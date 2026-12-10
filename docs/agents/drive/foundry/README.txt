README — Foundry

Inventions: ideas turned into builds, stage by stage.

Live: https://jpavia10.github.io/prometheus-hub/pillars/foundry/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-10 15:59 UTC · 2 open in this pillar.


- FDY-GRK-06 · Foundry: patents and products from the last 12 months that overlap each of the 11 inventions (round 2: 8 to 18 Dec) · due 2026-12-18
    make: foundry_grok_new-patents_{YYYYMMDD-HHMM}.json · how many: 11 · done when: 11 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).
- FDY-GRK-07 · Foundry: What changed in 'What it takes to sell each invention' against today's pages (round 2: the rows you did not read on 7 Dec) · due 2026-12-18
    make: foundry_grok_r7-cert-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.

## Gemini

Updated 2026-12-10 15:59 UTC · 3 open in this pillar.


- FDY-GEM-09 · Foundry: price and stock today for every stage-1 part (Digi-Key, Mouser, Adafruit, SparkFun) · due 2026-12-14
    make: foundry_gemini_parts-stock_{YYYYMMDD-HHMM}.json · how many: 30 · done when: 30 rows, each from the page that publishes it.
- FDY-GEM-10 · Foundry: a US provisional patent application: USPTO fees (micro entity) and the steps · due 2026-12-14
    make: foundry_gemini_provisional_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.
- FDY-GEM-11 · Foundry: for each of the 11 inventions, the closest product on sale today, its price and what it lacks · due 2026-12-14
    make: foundry_gemini_closest-product_{YYYYMMDD-HHMM}.json · how many: 11 · done when: 11 rows, each from the page that publishes it.

## Muse

Updated 2026-12-10 15:59 UTC · 2 open in this pillar.


- FDY-MUS-03 · Foundry: Audit 'The power budget for each stage-1 build' against today's pages · due 2026-12-14 · DELIVERED 2026-12-08, waiting for its check (do not redo)
    make: foundry_muse_r6-power-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- FDY-MUS-04 · Foundry: second reader on Gemini's price and stock today for every stage-1 part (Digi-Key, Mouser, Adafruit, SparkFun) (FDY-GEM-09) · due 2026-12-18 · waits for its input file
    make: foundry_muse_parts-stock-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.
