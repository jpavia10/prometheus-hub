README — Kairos Meridian

Time: calendar, deadlines and the day.

Live: https://jpavia10.github.io/prometheus-hub/pillars/kairos/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-07 07:04 UTC · 2 open in this pillar.


- KAI-GRK-04 · Kairos Meridian: official 2027 dates that moved in the last 30 days (IRS, FTB, DMV, Kern County, El Tejon Unified) · due 2026-12-18
    make: kairos_grok_moved-dates_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).
- KAI-GRK-05 · Kairos Meridian: the 2027 clock changes for the places Joseph travels (US, Mexico, EU, UK, the Philippines) · due 2026-12-18
    make: kairos_grok_dst-2027_{YYYYMMDD-HHMM}.json · how many: 6 · done when: 6 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).

## Gemini

Updated 2026-12-07 07:04 UTC · 5 open in this pillar.


- KAI-GEM-18 · Kairos Meridian: the 2027 sky calendar for Frazier Park: equinoxes, solstices, full and new moons, eclipses and meteor-shower peaks · due 2026-12-14
    make: kairos_gemini_sky-2027_{YYYYMMDD-HHMM}.json · how many: 40 · done when: 40 rows, each from the page that publishes it.
- KAI-GEM-19 · Kairos Meridian: 2027 USPS, UPS and FedEx holiday closures and no-delivery days · due 2026-12-14
    make: kairos_gemini_carriers-2027_{YYYYMMDD-HHMM}.json · how many: 24 · done when: 24 rows, each from the page that publishes it.
- KAI-GEM-20 · Kairos Meridian: El Tejon Unified's 2026-27 board meetings and minimum days · due 2026-12-14
    make: kairos_gemini_etusd-board_{YYYYMMDD-HHMM}.json · how many: 20 · done when: 20 rows, each from the page that publishes it.
- KAI-GEM-14 · Kairos: California's final 2027 state holidays (CalHR), when published · due 2026-12-31
    make: kairos_gemini_calhr-2027_{YYYYMMDD-HHMM}.json · how many: 0 · done when: CalHR's 2027 list, or a dated 'not posted yet'.
- KAI-GEM-17 · Kairos: Kern County offices' 2027 holiday closures, once Kern posts them · due 2027-01-15
    make: kairos_gemini_kern-holidays-2027_{YYYYMMDD-HHMM}.json · how many: 0 · done when: Every 2027 closure from Kern's own 2027 schedule, or the pages that show it is still not posted.

## Muse

Updated 2026-12-07 07:04 UTC · 2 open in this pillar.


- KAI-MUS-04 · Kairos Meridian: second reader on Gemini's the 2027 sky calendar for Frazier Park: equinoxes, solstices, full and new moons, eclipses and meteor-shower peaks (KAI-GEM-18) · due 2026-12-18 · waits for its input file
    make: kairos_muse_sky-2027-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.
- KAI-MUS-05 · Kairos Meridian: second reader on Gemini's 2027 USPS, UPS and FedEx holiday closures and no-delivery days (KAI-GEM-19) · due 2026-12-18 · waits for its input file
    make: kairos_muse_carriers-2027-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.
