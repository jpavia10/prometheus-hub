README — Agora

The marketplace: items for sale, from listing to shipped.

Live: https://jpavia10.github.io/prometheus-hub/pillars/selling/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-07 07:04 UTC · 2 open in this pillar.


- SEL-GRK-04 · Agora: What changed in '2026 shipping and seller fees' against today's pages · due 2026-12-18
    make: selling_grok_r4-fees-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.
- SEL-GRK-05 · Agora: eBay, USPS and PayPal seller changes announced in the last 30 days that take effect in 2027 · due 2026-12-18
    make: selling_grok_fee-changes_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).

## Gemini

Updated 2026-12-07 07:04 UTC · 5 open in this pillar.


- SEL-GEM-11 · Agora: the Form 1099-K thresholds for 2026 and 2027 · due 2026-12-13
    make: selling_gemini_1099k_{YYYYMMDD-HHMM}.json · how many: 8 · done when: 8 rows from the IRS and the platforms.
- SEL-GEM-12 · Agora: PCGS and NGC coin grading fees and service tiers for 2027 · due 2026-12-14
    make: selling_gemini_grading-fees_{YYYYMMDD-HHMM}.json · how many: 20 · done when: 20 rows, each from the page that publishes it.
- SEL-GEM-13 · Agora: mailing coins and bullion: USPS rules for Registered Mail, insurance limits and declared value · due 2026-12-14
    make: selling_gemini_usps-coins_{YYYYMMDD-HHMM}.json · how many: 15 · done when: 15 rows, each from the page that publishes it.
- SEL-GEM-14 · Agora: how the big online bullion dealers price their buybacks (APMEX, JM Bullion, SD Bullion) · due 2026-12-14
    make: selling_gemini_buyback_{YYYYMMDD-HHMM}.json · how many: 15 · done when: 15 rows, each from the page that publishes it.
- SEL-GEM-07 · Selling: USPS retail prices after the holiday price ends (from 2027-01-18) · due 2027-01-20
    make: selling_gemini_usps-2027_{YYYYMMDD-HHMM}.json · how many: 0 · done when: The same weights and zones as run 4, from the January 2027 notice.

## Muse

Updated 2026-12-07 07:04 UTC · 2 open in this pillar.


- SEL-MUS-04 · Agora: Audit 'California sales tax for a seller' against today's pages · due 2026-12-14
    make: selling_muse_r9-salestax-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- SEL-MUS-05 · Agora: second reader on Gemini's PCGS and NGC coin grading fees and service tiers for 2027 (SEL-GEM-12) · due 2026-12-18 · waits for its input file
    make: selling_muse_grading-fees-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.
