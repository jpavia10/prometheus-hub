README — Garage

The car: service, fuel and paperwork.

Live: https://jpavia10.github.io/prometheus-hub/pillars/garage/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-11 22:08 UTC · 2 open in this pillar.


- GAR-GRK-07 · Garage: I-5 Grapevine closures and chain controls in the last 30 days (Caltrans and CHP) (round 2: 8 to 18 Dec) · due 2026-12-18
    make: garage_grok_grapevine_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).
- GAR-GRK-08 · Garage: NHTSA recalls, TSBs and investigations opened since 1 Nov 2026 for the 2025 Sorento Hybrid and the MT-07 (round 2: 8 to 18 Dec) · due 2026-12-18
    make: garage_grok_nhtsa_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).

## Gemini

Updated 2026-12-11 22:08 UTC · 3 open in this pillar.


- GAR-GEM-20 · Garage: the MT-07's cold weather and winter storage, from Yamaha's owner's manual · due 2026-12-13
    make: garage_gemini_mt07-winter_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 MT-07 rows from Yamaha's manual.
- GAR-GEM-21 · Garage: the Sorento Hybrid's 12-volt battery and hybrid battery warranty and care, from Kia · due 2026-12-13
    make: garage_gemini_sorento-batteries_{YYYYMMDD-HHMM}.json · how many: 8 · done when: 8 rows from Kia.
- GAR-GEM-26 · Garage: winter on I-5 over Tejon Pass: Caltrans closures, chain controls and where to check before driving · due 2026-12-18
    make: garage_gemini_grapevine-winter_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it (fewer true rows beat filler).

## Muse

Updated 2026-12-11 22:08 UTC · 3 open in this pillar.


- GAR-MUS-06 · Garage: Audit 'Cold weather and winter: the Sorento Hybrid' against today's pages · due 2026-12-14 · DELIVERED 2026-12-08, waiting for its check (do not redo)
    make: garage_muse_r9-winter-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- GAR-MUS-08 · Garage: the signature-experience brief Carbon will build from · due 2026-12-18 · DELIVERED 2026-12-11, waiting for its check (do not redo)
    make: garage_muse_signature-brief_{YYYYMMDD-HHMM}.md · how many: 1 · done when: A brief Claude can hand to Carbon without a question.
- GAR-MUS-07 · Garage: second reader on Gemini's California's child car-seat rules and the 2025 Sorento Hybrid's LATCH and tether positions (GAR-GEM-22) · due 2026-12-18 · DELIVERED 2026-12-11, waiting for its check (do not redo)
    make: garage_muse_car-seats-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.

## ChatGPT

Updated 2026-12-11 22:08 UTC · 2 open in this pillar.


- GAR-GPT-01 · Garage: phone walk-through, 10 findings with exact steps · due 2026-12-18
    make: garage_chatgpt_phone-walk_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 findings, 6 of them reproduced by Claude at 390 px.
- GAR-GPT-02 · Garage: find real defects in its code, each one proven (6 confirmed) · due 2026-12-18
    make: garage_chatgpt_defects_{YYYYMMDD-HHMM}.json (+ garage_chatgpt_defects-tests_{YYYYMMDD-HHMM}.zip when you wrote tests) · how many: 6 · done when: 6 findings that Claude reproduces on the baseline you name.

## Carbon

Updated 2026-12-11 22:08 UTC · 1 open in this pillar.


- GAR-CAR-01 · Garage as precision instruments: a signature view behind ?view=instruments (branch carbon/GAR-CAR-01) · due 2026-12-22
    make: branch carbon/GAR-CAR-01 · how many: 1 · done when: Claude checks every acceptance point in GARAGE-INSTRUMENTS-carbon.md and they hold.

## Astra

Updated 2026-12-11 22:08 UTC · 0 open in this pillar.


No homework for Astra in Garage right now.
