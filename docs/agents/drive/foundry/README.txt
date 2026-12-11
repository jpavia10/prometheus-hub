README — Foundry

Inventions: ideas turned into builds, stage by stage.

Live: https://jpavia10.github.io/prometheus-hub/pillars/foundry/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-11 19:06 UTC · 2 open in this pillar.


- FDY-GRK-06 · Foundry: patents and products from the last 12 months that overlap each of the 11 inventions (round 2: 8 to 18 Dec) · due 2026-12-18
    make: foundry_grok_new-patents_{YYYYMMDD-HHMM}.json · how many: 11 · done when: 11 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).
- FDY-GRK-07 · Foundry: What changed in 'What it takes to sell each invention' against today's pages (round 2: the rows you did not read on 7 Dec) · due 2026-12-18
    make: foundry_grok_r7-cert-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.

## Gemini

Updated 2026-12-11 19:06 UTC · 3 open in this pillar.


- FDY-GEM-09 · Foundry: price and stock today for every stage-1 part (Digi-Key, Mouser, Adafruit, SparkFun) · due 2026-12-14
    make: foundry_gemini_parts-stock_{YYYYMMDD-HHMM}.json · how many: 30 · done when: 30 rows, each from the page that publishes it.
- FDY-GEM-10 · Foundry: a US provisional patent application: USPTO fees (micro entity) and the steps · due 2026-12-14
    make: foundry_gemini_provisional_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.
- FDY-GEM-11 · Foundry: for each of the 11 inventions, the closest product on sale today, its price and what it lacks · due 2026-12-14
    make: foundry_gemini_closest-product_{YYYYMMDD-HHMM}.json · how many: 11 · done when: 11 rows, each from the page that publishes it.

## Muse

Updated 2026-12-11 19:06 UTC · 3 open in this pillar.


- FDY-MUS-03 · Foundry: Audit 'The power budget for each stage-1 build' against today's pages · due 2026-12-14 · DELIVERED 2026-12-08, waiting for its check (do not redo)
    make: foundry_muse_r6-power-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- FDY-MUS-05 · Foundry: the signature-experience brief Carbon will build from · due 2026-12-18
    make: foundry_muse_signature-brief_{YYYYMMDD-HHMM}.md · how many: 1 · done when: A brief Claude can hand to Carbon without a question.
- FDY-MUS-04 · Foundry: second reader on Gemini's price and stock today for every stage-1 part (Digi-Key, Mouser, Adafruit, SparkFun) (FDY-GEM-09) · due 2026-12-18 · waits for its input file
    make: foundry_muse_parts-stock-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.

## ChatGPT

Updated 2026-12-11 19:06 UTC · 2 open in this pillar.


- FDY-GPT-01 · Foundry: find real defects in its code, each one proven (6 confirmed) · due 2026-12-18
    make: foundry_chatgpt_defects_{YYYYMMDD-HHMM}.json (+ foundry_chatgpt_defects-tests_{YYYYMMDD-HHMM}.zip when you wrote tests) · how many: 6 · done when: 6 findings that Claude reproduces on the baseline you name.
- FDY-GPT-02 · Foundry: phone walk-through, 10 findings with exact steps · due 2026-12-18
    make: foundry_chatgpt_phone-walk_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 findings, 6 of them reproduced by Claude at 390 px.

## Carbon

Updated 2026-12-11 19:06 UTC · 1 open in this pillar.


- FDY-CAR-01 · Foundry: the experimental lab and its first original experiment (branch carbon/FDY-CAR-01) · due 2026-12-20
    make: branch carbon/FDY-CAR-01 · how many: 1 · done when: Claude checks every acceptance point in FOUNDRY-LAB-carbon.md and they hold.

## Astra

Updated 2026-12-11 19:06 UTC · 0 open in this pillar.


No homework for Astra in Foundry right now.
