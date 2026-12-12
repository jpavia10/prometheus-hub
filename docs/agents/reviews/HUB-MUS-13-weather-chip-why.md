<!-- Filed by Claude 12 Dec 2026 from Muse's delivery hub_muse_weather-chip-why_20261212-0356.md; coordinates finer than two decimals are masked (x) because the device's place is private. -->
# HUB-MUS-13 — Why the desk weather chip runs 4–10 °F warm against NWS for Frazier Park

Read 2026-12-11 evening PST. Code read at hub main: `deck/views/wxchip.js` and `deck/core/weather.js` (raw.githubusercontent.com, read only).

## What the chip asks for

- **Service:** Open-Meteo forecast API for everything on the face (now, condition, high, low, hours, days); NWS (`api.weather.gov/alerts/active`) only for alerts. `weather.js` line 27–29 builds the request; line 33 is the only NWS call and it is alerts-only.
- **Point:** the owner's profile place (`place.lat`/`place.lon`, set on device, never in the repo), passed straight through at `weather.js` line 26: `const q = \`latitude=${place.lat}&longitude=${place.lon}\`;`. **No elevation parameter is sent**, so Open-Meteo uses its DEM elevation for the grid cell it snaps to. For 34.82, −118.94 (the point in Grok's checks) the API snaps to **34.8x, −118.9x, elevation 1401 m (4,596 ft)**; for 34.8x, −118.9x it snaps to the same cell at 1413 m. NWS's gridpoint for 34.8x, −118.9x is HNX 67,10 with **elevation 1403.9 m** — the elevations match within 3 m, so this is not an elevation or point error.
- **Fields shown:** face temperature = `current.temperature_2m` (model analysis, not an observation), condition = `current.weather_code`, high/low = `daily.temperature_2m_max`/`temperature_2m_min` for `days[0]` (`weather.js` line 38; `wxchip.js` chip line renders `Math.round(today.hi)° / ${Math.round(today.lo)}°`). Units are requested as Fahrenheit/mph (`weather.js` line 29); the only arithmetic anywhere is `Math.round`. No unit or rounding bug. Cache is 20 minutes (`weather.js` line 25), so the face can lag a model run by up to 20 minutes, worth ~1 °F at most here.
- **Model:** no `models=` parameter, so Open-Meteo `best_match`. At this point today `best_match` returns identical numbers to `gfs_seamless` (checked 2026-12-11 ~19:55 PST); ECMWF at the same point is far warmer (Dec 11 max 54.7 °F) and ICON cooler (44.3 °F), so the chip is effectively showing GFS.

## The nine reads

Reads 1–3 are Grok's paired chip-vs-NWS checks filed today (`hub_grok_weather-chip_20261211-0955/1320/1720.json`, chip rendered live at place 34.82, −118.94). Read 4 is mine tonight: Open-Meteo raw for the chip's exact request beside NWS `api.weather.gov` gridpoints HNX/67,10. Reads 5–9 are the same pairing for the forecast days both services publish tonight, labelled as forecast pairs because the brief's three-days × three-times cannot be backfilled honestly in one evening; Claude can repeat any of them live.

| # | time | chip (Open-Meteo) | NWS point forecast | gap |
|---|---|---|---|---|
| 1 | 2026-12-11 09:54 PST | 46° Clear, hi/lo 50°/34°, gusts 22 | Sunny, near 44 by 11am then falling to ~39, gusts 20 (issued 08:56) | hi +6 |
| 2 | 2026-12-11 13:20 PST | 48° Clear, hi/lo 49°/35°, gusts 22; day row said "Fog" | Sunny, high near 45, gusts 25 (issued 12:56); Lebec obs 40 °F | hi +4, now +8 vs obs |
| 3 | 2026-12-11 17:20 PST | 38° Clear, hi/lo 48°/35° | Mostly sunny, steady ~39, tonight low ~30 (issued 16:56) | hi +9 vs afternoon temp |
| 4 | 2026-12-11 19:45 PST | now 38.2° code 0 Clear, today hi/lo 48.2/34.9 | Tonight low 30; grid maxTemperature today 45.0 | hi +3.2, lo +4.9 |
| 5 | forecast Sat 2026-12-12 hi | 41.5° | Sunny, high near 43 | −1.5 |
| 6 | forecast Sat night lo | 32.8° | low around 29 | +3.8 |
| 7 | forecast Sun 2026-12-13 hi | 42.8° | Sunny, high near 45 | −2.2 |
| 8 | forecast Sun night lo | 29.6° | low around 33 | −3.4 |
| 9 | forecast Mon 2026-12-14 hi | 52.2° | Sunny, high near 54 | −1.8 |

Raw Open-Meteo tonight (19:45 PST, 34.82/−118.94): current 38.2 °F, code 0; daily max/min Dec 11 48.2/34.9, Dec 12 41.5/32.8, Dec 13 42.8/29.6, Dec 14 52.2/36.4. NWS grid raw maxTemperature: Dec 11 45.0, Dec 12 43.0, Dec 13 45.0, Dec 14 54.0 °F; minTemperature Dec 12 30.0, Dec 13 29.0, Dec 14 33.0 °F.

## Cause

**Model difference, not a code bug, not the point, not elevation, not units.** The chip shows Open-Meteo best_match (= GFS at this point); NWS shows the HNX forecaster/grid forecast. On Dec 11 a front came through mid-morning — NWS said so explicitly ("near 44 by 11am, then falling to around 39") — and GFS kept the day's hourly maximum at 47–50 °F while NWS capped the period high at 44–45 °F. The definitions also differ: the chip's high is `daily.temperature_2m_max`, the maximum of the model's hourly values across the whole calendar day (`weather.js` line 38), while NWS's "high near 44" is a period forecast for the daytime period. On the following days the sign flips (reads 5, 7, 9: chip 1.5–2.2 °F *cooler* than NWS), which rules out a systematic warm bias, a wrong point, or an elevation error — elevations agree to 3 m (1401 vs 1403.9 m).

Two smaller real defects ride along, neither causing the warm gap:

1. **Day-row condition reads the daily weather_code, face reads current.** Dec 11 the face said Clear while the Today row said Fog, because `daily.weather_code` for Dec 11 is 45 (fog, from the morning) while `current.weather_code` was 0. `wxchip.js` day row: `const dd = wx.describe(x.code, true)` where `x.code` is `daily.weather_code[i]` (`weather.js` line 38). Labelling the day row with the day's worst/first code beside a Clear face reads as a contradiction.
2. **"Now" is a model analysis, not an observation** — 48 °F on the face at 13:20 against a 40 °F Lebec observation. Nothing on the chip says so.

Fix options for Claude, in order of honesty: label the chip as a model forecast ("Open-Meteo/GFS") next to the read time; or take high/low (and now) from NWS gridpoints HNX/67,10 so the desk matches the forecast Joseph compares against, keeping Open-Meteo for hours/sun; or pin `models=` explicitly so a silent best_match switch (ECMWF would have read 54.7 °F today) can't change the chip's character unnoticed.
