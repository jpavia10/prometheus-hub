README — Icarus Stake

High-risk trading journal. It never trades.

Live: https://jpavia10.github.io/prometheus-hub/pillars/icarus/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live · PRIVATE: made-up data or public research only

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-11 15:26 UTC · 2 open in this pillar.


- ICA-GRK-06 · Icarus Stake: What changed in 'Series I savings bonds from 1 Nov 2026' against today's pages (round 2: the rows you did not read on 7 Dec) · due 2026-12-18
    make: icarus_grok_r9-ibonds-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.
- ICA-GRK-07 · Icarus Stake: the last 10 official releases (BLS, BEA, Fed, Treasury): did each come out on the date Icarus lists? (round 2: the rows you did not read on 7 Dec) · due 2026-12-18
    make: icarus_grok_release-check_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).

## Gemini

Updated 2026-12-11 15:26 UTC · 4 open in this pillar.


- ICA-GEM-17 · Icarus: the latest Treasury bill auction rates · due 2026-12-13
    make: icarus_gemini_tbills_{YYYYMMDD-HHMM}.json · how many: 6 · done when: 6 rows from TreasuryDirect.
- ICA-GEM-18 · Icarus Stake: 2027 options expiration days and index rebalance dates (OCC, Cboe, S&P) · due 2026-12-14
    make: icarus_gemini_expirations-2027_{YYYYMMDD-HHMM}.json · how many: 30 · done when: 30 rows, each from the page that publishes it.
- ICA-GEM-19 · Icarus Stake: the announced Q4 2026 report dates for the 20 largest US companies (their own IR pages) · due 2026-12-14
    make: icarus_gemini_earnings-q4_{YYYYMMDD-HHMM}.json · how many: 20 · done when: 20 rows, each from the page that publishes it.
- ICA-GEM-20 · Icarus Stake: 2027 capital gains brackets, the NIIT threshold and the wash-sale rule (IRS) · due 2026-12-14
    make: icarus_gemini_cap-gains-2027_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.

## Muse

Updated 2026-12-11 15:26 UTC · 3 open in this pillar.


- ICA-MUS-03 · Icarus Stake: Audit '2027 release dates from the BLS' against today's pages · due 2026-12-14 · DELIVERED 2026-12-08, waiting for its check (do not redo)
    make: icarus_muse_r7-bls-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- ICA-MUS-05 · Icarus Stake: the signature-experience brief Carbon will build from · due 2026-12-18
    make: icarus_muse_signature-brief_{YYYYMMDD-HHMM}.md · how many: 1 · done when: A brief Claude can hand to Carbon without a question.
- ICA-MUS-04 · Icarus Stake: second reader on Gemini's 2027 options expiration days and index rebalance dates (OCC, Cboe, S&P) (ICA-GEM-18) · due 2026-12-18 · waits for its input file
    make: icarus_muse_expirations-2027-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.

## ChatGPT

Updated 2026-12-11 15:26 UTC · 2 open in this pillar.


- ICA-GPT-01 · Icarus Stake: find real defects in its code, each one proven (6 confirmed) · due 2026-12-18
    make: icarus_chatgpt_defects_{YYYYMMDD-HHMM}.json (+ icarus_chatgpt_defects-tests_{YYYYMMDD-HHMM}.zip when you wrote tests) · how many: 6 · done when: 6 findings that Claude reproduces on the baseline you name.
- ICA-GPT-02 · Icarus Stake: phone walk-through, 10 findings with exact steps · due 2026-12-18
    make: icarus_chatgpt_phone-walk_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 findings, 6 of them reproduced by Claude at 390 px.

## Carbon

Updated 2026-12-11 15:26 UTC · 0 open in this pillar.


No homework for Carbon in Icarus Stake right now.

## Astra

Updated 2026-12-11 15:26 UTC · 0 open in this pillar.


No homework for Astra in Icarus Stake right now.
