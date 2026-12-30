# Fort 164 · What still needs an answer

For Sebastian to integrate over Fort 163. A pending hearing could disappear on reload. The court now saves the kind, participants and remaining time, reconstructs valid choices with the game rules, and remembers who decided the case. Earlier saves still load. They cannot recover a hearing the old version never wrote.

## Try it

1. Dismiss a hearing, reload, then open Towns → Town news. The numbered badge counts current requests. Open the same hearing and give a ruling.
2. Reload again. The decision should be in the record once. A departed trader, superseded offer or completed case should never be payable again.
3. Try the same route from the event history. Keep the barracks open during a warning on a narrow phone. The red direction control should be clear of the panel, the map and the visible toolbar buttons.

[Phone requests](../../../artifacts/screenshots/fort164/390-waiting.webp) · [Hearing](../../../artifacts/screenshots/fort164/390-hearing.webp) · [Result](../../../artifacts/screenshots/fort164/390-outcome.webp) · [Desktop](../../../artifacts/screenshots/fort164/1440-waiting.webp) · [Warning before](../../../artifacts/screenshots/fort164/384-beforewarning.webp) · [Warning after](../../../artifacts/screenshots/fort164/384-afterwarning.webp)

## Checks

Run `python3 tools/fort/check_town_news.py http://127.0.0.1:8000/` against a local server. The test creates a town and drives the real controls at 390×844 and 1440×900. Both passed through two reloads. The isolated FORT-1 warning sequence passed all 11 checks at 384×832 and 390×844. The desktop trader button passed with the panel open on a fresh page. These are local Chromium captures with software rendering. Joseph's playtest is pending.

Fort 163 moved the casualty rows out of main.js. The older regression test now checks the rendered report for name, age and role. Keep the Fort token and service worker in sync when integrating.
