README — Icarus Stake

High-risk trading journal. It never trades.

Live: https://jpavia10.github.io/prometheus-hub/pillars/icarus/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live · PRIVATE: made-up data or public research only

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-12 07:21 UTC · 2 open in this pillar.


- ICA-GRK-10 · Icarus Stake: What changed in 'The announced Q4 2026 report dates for the 20 largest US companies (their own IR pages)' against today's pages (a week later: 17 to 19 Dec) · due 2026-12-19
    make: icarus_grok_r11-earnings-q4-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.
- ICA-GRK-11 · Icarus Stake: What changed in '2027 capital gains brackets, the NIIT threshold and the wash-sale rule (IRS)' against today's pages (a week later: 17 to 19 Dec) · due 2026-12-19
    make: icarus_grok_r11-cap-gains-2027-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.

## Gemini

Updated 2026-12-12 07:21 UTC · 3 open in this pillar.


- ICA-GEM-17 · Icarus: the latest Treasury bill auction rates · due 2026-12-13
    make: icarus_gemini_tbills_{YYYYMMDD-HHMM}.json · how many: 6 · done when: 6 rows from TreasuryDirect.
- ICA-GEM-21 · Icarus Stake: the I bond rate from 1 Nov 2026 and TreasuryDirect's purchase limits · due 2026-12-18
    make: icarus_gemini_ibonds_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it (fewer true rows beat filler).
- ICA-GEM-22 · Icarus Stake: 2027 US market holidays and early closes (NYSE and Nasdaq) · due 2026-12-18
    make: icarus_gemini_market-holidays-2027_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it (fewer true rows beat filler).

## Muse

Updated 2026-12-12 07:21 UTC · 3 open in this pillar.


- ICA-MUS-06 · Icarus Stake: Audit '2027 options expiration days and index rebalance dates (OCC, Cboe, S&P)' against today's pages · due 2026-12-19 · DELIVERED 2026-12-12, waiting for its check (do not redo)
    make: icarus_muse_r11-expirations-2027-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- ICA-MUS-07 · Icarus Stake: Audit '2027: BEA releases and Treasury's refunding dates' against today's pages · due 2026-12-19 · DELIVERED 2026-12-12, waiting for its check (do not redo)
    make: icarus_muse_r6-bea-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- ICA-MUS-08 · Icarus Stake on a phone: a walk through every section, 8 findings · due 2026-12-19 · DELIVERED 2026-12-12, waiting for its check (do not redo)
    make: icarus_muse_phone-walk_{YYYYMMDD-HHMM}.json · how many: 8 · done when: 8 findings, 4 of them reproduced by Claude.

## ChatGPT

Updated 2026-12-12 07:21 UTC · 2 open in this pillar.


- ICA-GPT-01 · Icarus Stake: find real defects in its code, each one proven (6 confirmed) · due 2026-12-18
    make: icarus_chatgpt_defects_{YYYYMMDD-HHMM}.json (+ icarus_chatgpt_defects-tests_{YYYYMMDD-HHMM}.zip when you wrote tests) · how many: 6 · done when: 6 findings that Claude reproduces on the baseline you name.
- ICA-GPT-02 · Icarus Stake: phone walk-through, 10 findings with exact steps · due 2026-12-18
    make: icarus_chatgpt_phone-walk_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 findings, 6 of them reproduced by Claude at 390 px.

## Carbon

Updated 2026-12-12 07:21 UTC · 0 open in this pillar.


No homework for Carbon in Icarus Stake right now.

## Astra

Updated 2026-12-12 07:21 UTC · 0 open in this pillar.


No homework for Astra in Icarus Stake right now.
