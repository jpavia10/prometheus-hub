README — Foundry

Inventions: ideas turned into builds, stage by stage.

Live: https://jpavia10.github.io/prometheus-hub/pillars/foundry/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-12 07:21 UTC · 2 open in this pillar.


- FDY-GRK-10 · Foundry: What changed in 'Price and stock today for every stage-1 part (Digi-Key, Mouser, Adafruit, SparkFun)' against today's pages (a week later: 17 to 19 Dec) · due 2026-12-19
    make: foundry_grok_r11-parts-stock-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.
- FDY-GRK-11 · Foundry: What changed in 'For each of the 11 inventions, the closest product on sale today, its price and what it lacks' against today's pages (a week later: 17 to 19 Dec) · due 2026-12-19
    make: foundry_grok_r11-closest-product-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.

## Gemini

Updated 2026-12-12 07:21 UTC · 3 open in this pillar.


- FDY-GEM-12 · Foundry: USPTO patent fees for 2027 (Federal Register final rule), for a micro entity · due 2026-12-18
    make: foundry_gemini_uspto-fees-2027_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it (fewer true rows beat filler).
- FDY-GEM-13 · Foundry: a 2-layer PCB from JLCPCB and PCBWay: minimum specs, price for 5 boards, lead time · due 2026-12-18
    make: foundry_gemini_pcb-fab_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it (fewer true rows beat filler).
- FDY-GEM-14 · Foundry: searching prior art: USPTO Patent Public Search and Google Patents, how each searches (official help) · due 2026-12-18
    make: foundry_gemini_patent-search_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from the page that publishes it (fewer true rows beat filler).

## Muse

Updated 2026-12-12 07:21 UTC · 3 open in this pillar.


- FDY-MUS-06 · Foundry: Audit 'A US provisional patent application' against today's pages · due 2026-12-19 · DELIVERED 2026-12-12, waiting for its check (do not redo)
    make: foundry_muse_r11-provisional-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- FDY-MUS-07 · Foundry on a phone: a walk through every section, 8 findings · due 2026-12-19 · DELIVERED 2026-12-12, waiting for its check (do not redo)
    make: foundry_muse_phone-walk_{YYYYMMDD-HHMM}.json · how many: 8 · done when: 8 findings, 4 of them reproduced by Claude.
- FDY-MUS-08 · Foundry on a phone: a walk through every section, 8 findings · due 2026-12-19 · DELIVERED 2026-12-12, waiting for its check (do not redo)
    make: foundry_muse_phone-walk_{YYYYMMDD-HHMM}.json · how many: 8 · done when: 8 findings, 4 of them reproduced by Claude.

## ChatGPT

Updated 2026-12-12 07:21 UTC · 2 open in this pillar.


- FDY-GPT-01 · Foundry: find real defects in its code, each one proven (6 confirmed) · due 2026-12-18
    make: foundry_chatgpt_defects_{YYYYMMDD-HHMM}.json (+ foundry_chatgpt_defects-tests_{YYYYMMDD-HHMM}.zip when you wrote tests) · how many: 6 · done when: 6 findings that Claude reproduces on the baseline you name.
- FDY-GPT-02 · Foundry: phone walk-through, 10 findings with exact steps · due 2026-12-18
    make: foundry_chatgpt_phone-walk_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 findings, 6 of them reproduced by Claude at 390 px.

## Carbon

Updated 2026-12-12 07:21 UTC · 1 open in this pillar.


- FDY-CAR-01 · Foundry: the experimental lab and its first original experiment (branch carbon/FDY-CAR-01) · due 2026-12-20
    make: branch carbon/FDY-CAR-01 · how many: 1 · done when: Claude checks every acceptance point in FOUNDRY-LAB-carbon.md and they hold.

## Astra

Updated 2026-12-12 07:21 UTC · 0 open in this pillar.


No homework for Astra in Foundry right now.
