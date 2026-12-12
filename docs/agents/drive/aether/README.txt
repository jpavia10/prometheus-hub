README — Aether · Atmospheric & Field Lab

Weather, wildfire/AQI, solar & lunar ephemeris, and mountain pass readiness.

Live: https://jpavia10.github.io/prometheus-hub/pillars/aether/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-12 01:13 UTC · 2 open in this pillar.


- AET-GRK-08 · Aether: What changed in 'The air-quality stations nearest Frazier Park and their 2025-26 days over AQI 100 (EPA AirData)' against today's pages · due 2026-12-19
    make: aether_grok_r11-aqi-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.
- AET-GRK-09 · Aether: What changed in 'NOAA's January and February 2027 outlooks for the Kern mountains, once issued' against today's pages · due 2026-12-19
    make: aether_grok_r11-outlook-jan-feb-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.

## Gemini

Updated 2026-12-12 01:13 UTC · 3 open in this pillar.


- AET-GEM-22 · Aether: snow at Frazier Park by month (NOAA normals and records) · due 2026-12-13
    make: aether_gemini_snow-normals_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 months from one named station.
- AET-GEM-26 · Aether: NOAA climate normals (1991-2020) for the station nearest Frazier Park: temperature, snow, freeze dates · due 2026-12-18
    make: aether_gemini_normals_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it (fewer true rows beat filler).
- AET-GEM-27 · Aether: lightning and summer thunderstorms in the Kern mountains: NWS safety guidance and the monsoon season · due 2026-12-18
    make: aether_gemini_lightning_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from the page that publishes it (fewer true rows beat filler).

## Muse

Updated 2026-12-12 01:13 UTC · 3 open in this pillar.


- AET-MUS-05 · Aether: Audit 'Snow at the nearest stations, winter by winter' against today's pages · due 2026-12-14 · DELIVERED 2026-12-08, waiting for its check (do not redo)
    make: aether_muse_r7-snow-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- AET-MUS-08 · Aether: Audit 'Earthquakes near Frazier Park' against today's pages · due 2026-12-19
    make: aether_muse_r11-quakes-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- AET-MUS-09 · Aether: Audit 'Wind at Tejon Pass' against today's pages · due 2026-12-19
    make: aether_muse_r11-wind-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.

## ChatGPT

Updated 2026-12-12 01:13 UTC · 2 open in this pillar.


- AET-GPT-01 · Aether · Atmospheric & Field Lab: find real defects in its code, each one proven (6 confirmed) · due 2026-12-18
    make: aether_chatgpt_defects_{YYYYMMDD-HHMM}.json (+ aether_chatgpt_defects-tests_{YYYYMMDD-HHMM}.zip when you wrote tests) · how many: 6 · done when: 6 findings that Claude reproduces on the baseline you name.
- AET-GPT-02 · Aether · Atmospheric & Field Lab: phone walk-through, 10 findings with exact steps · due 2026-12-18
    make: aether_chatgpt_phone-walk_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 findings, 6 of them reproduced by Claude at 390 px.

## Carbon

Updated 2026-12-12 01:13 UTC · 0 open in this pillar.


No homework for Carbon in Aether · Atmospheric & Field Lab right now.

## Astra

Updated 2026-12-12 01:13 UTC · 0 open in this pillar.


No homework for Astra in Aether · Atmospheric & Field Lab right now.
