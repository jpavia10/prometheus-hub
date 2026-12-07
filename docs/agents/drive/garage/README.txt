README — Garage

The car: service, fuel and paperwork.

Live: https://jpavia10.github.io/prometheus-hub/pillars/garage/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-07 07:04 UTC · 2 open in this pillar.


- GAR-GRK-05 · Garage: NHTSA recalls, TSBs and investigations opened since 1 Nov 2026 for the 2025 Sorento Hybrid and the MT-07 · due 2026-12-18
    make: garage_grok_nhtsa_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).
- GAR-GRK-06 · Garage: I-5 Grapevine closures and chain controls in the last 30 days (Caltrans and CHP) · due 2026-12-18
    make: garage_grok_grapevine_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).

## Gemini

Updated 2026-12-07 07:04 UTC · 5 open in this pillar.


- GAR-GEM-20 · Garage: the MT-07's cold weather and winter storage, from Yamaha's owner's manual · due 2026-12-13
    make: garage_gemini_mt07-winter_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 MT-07 rows from Yamaha's manual.
- GAR-GEM-21 · Garage: the Sorento Hybrid's 12-volt battery and hybrid battery warranty and care, from Kia · due 2026-12-13
    make: garage_gemini_sorento-batteries_{YYYYMMDD-HHMM}.json · how many: 8 · done when: 8 rows from Kia.
- GAR-GEM-22 · Garage: California's child car-seat rules and the 2025 Sorento Hybrid's LATCH and tether positions · due 2026-12-14
    make: garage_gemini_car-seats_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.
- GAR-GEM-23 · Garage: California motorcycle rules for the MT-07: helmets, lane splitting, the M1 licence and passengers · due 2026-12-14
    make: garage_gemini_moto-rules_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.
- GAR-GEM-24 · Garage: the Sorento Hybrid's own procedures: 12-volt jump, ready mode, towing it, and the hybrid warning signs · due 2026-12-14
    make: garage_gemini_hybrid-howto_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.

## Muse

Updated 2026-12-07 07:04 UTC · 2 open in this pillar.


- GAR-MUS-06 · Garage: Audit 'Cold weather and winter: the Sorento Hybrid' against today's pages · due 2026-12-14
    make: garage_muse_r9-winter-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- GAR-MUS-07 · Garage: second reader on Gemini's California's child car-seat rules and the 2025 Sorento Hybrid's LATCH and tether positions (GAR-GEM-22) · due 2026-12-18 · waits for its input file
    make: garage_muse_car-seats-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.
