README — Bastion · Mountain Prep

Supplies and readiness on the mountain.

Live: https://jpavia10.github.io/prometheus-hub/pillars/bastion/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-07 15:10 UTC · 2 open in this pillar.


- BAS-GRK-05 · Bastion: What changed in 'Evacuation zones for the towns around you' against today's pages · due 2026-12-18
    make: bastion_grok_r7-zones-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.
- BAS-GRK-06 · Bastion: official posts in the last 30 days about the mountain communities (Kern Fire, Kern OES, NWS, Caltrans, SCE) · due 2026-12-18
    make: bastion_grok_official-posts_{YYYYMMDD-HHMM}.json · how many: 15 · done when: 15 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).

## Gemini

Updated 2026-12-07 15:10 UTC · 4 open in this pillar.


- BAS-GEM-20 · Bastion: re-source every dated closure on the ten ways out (one row per closure, from the notice that announced it) · due 2026-12-12
    make: bastion_gemini_closures_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each a closure its own notice states, with the dates in the quote.
- BAS-GEM-17 · Bastion: storing and treating water: amounts, containers, bleach ratios and rotation (FEMA, Red Cross, CDC, EPA) · due 2026-12-14
    make: bastion_gemini_water_{YYYYMMDD-HHMM}.json · how many: 15 · done when: 15 rows, each from the page that publishes it.
- BAS-GEM-18 · Bastion: generator safety: carbon monoxide, backfeed, transfer switches and SCE's rules · due 2026-12-14
    make: bastion_gemini_generator_{YYYYMMDD-HHMM}.json · how many: 15 · done when: 15 rows, each from the page that publishes it.
- BAS-GEM-19 · Bastion: pets in an evacuation: Kern County Animal Services and the ASPCA's plan and kit · due 2026-12-14
    make: bastion_gemini_pets_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.

## Muse

Updated 2026-12-07 15:10 UTC · 2 open in this pillar.


- BAS-MUS-05 · Bastion: Audit 'Every official alert channel, and how to sign up' against today's pages · due 2026-12-14
    make: bastion_muse_r6-alerts-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- BAS-MUS-06 · Bastion: second reader on Gemini's storing and treating water: amounts, containers, bleach ratios and rotation (FEMA, Red Cross, CDC, EPA) (BAS-GEM-17) · due 2026-12-18 · waits for its input file
    make: bastion_muse_water-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.
