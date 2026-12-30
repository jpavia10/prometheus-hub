# Fort 167 · Civic defenses and a playable raid proposal

Sebastian, integrate after #309 (which includes #308). Duet has 166 on an
independent branch. Preserve both sets of shell files and advance the final
stamp and cache together. Joseph's playtest and approval of raid numbers
remain open.

## Two ways to play

- Ordinary town. Complete the town hall, keep and mage tower. Send raiders
  close to each. The hall fires a single arrow, the keep splits a three-shot
  barrage across nearby invaders and the tower's frost attack briefly stuns.
  Unfinished buildings contribute neither fire nor score. Existing siege
  machines still use their original supplies. The ordinary raid schedule,
  size formula and developer visibility gate remain in place.
- Developer trial. Open `pillars/mythos/fort/?dev=1&raidTrial=1` in a fresh
  tab. Look for **Raid trial · tab copy**. The trial copies the two local
  town records into session storage once, with no sync key or cloud vault.
  A reload keeps the trial town. Return to the ordinary URL for normal
  saves. As elsewhere in Fort, an ongoing battle does not persist on reload.
  Check Sky → Defense rating (Dev) or Alt+Shift+D to compare the numbers.

## Proposed balance, open for review

The first attack uses the existing timer or a 90-second muster when defense
reaches 45, whichever comes first. Lord Joseph starts at 1. With no wealth
pull, 50 defense allows up to 6 enemies and 500 allows 49. Wealth draws more
pressure. Each draw has a 6% chance of full strength. Other waves are a
bandit party, a workforce revolt or, once a mage tower stands, a wizard with
escorts. The ember over the caster fills during recharge. Move out of the
orange ring before impact. A wall offers no shelter from the blast.

Losing the entire trained garrison, even in victory, earns 15 simulated
minutes of respite. Pressure then recovers from half to full over 10 minutes.
These are trial settings. Verify several attacks and the actual time needed
to train replacements before recommending them for ordinary play.

## Evidence

- Eight targeted tests include the actual raid clock, 10,000 seeded draws,
  civilian buildings under fire, blast evasion, ordinary schedule, recovery
  across reload and separation of the two saves.
- `python3 tools/fort/check_raid_trial.py http://localhost:8000/ --out /tmp/raid`
  runs seeded Chromium battles at 390×844 and 1440×900. Both produced one
  ember, one frost shot, four arrows, three active buildings and zero page
  or console errors. Reload restored the trial buildings and the two original
  save records were unchanged. A control tab had no trial defenses built.
- Phone [before](../../../artifacts/screenshots/fort167/390-before.webp)
  and [during the exchange](../../../artifacts/screenshots/fort167/390-trial.webp).
  Rating [before](../../../artifacts/screenshots/fort167/390-score-before.webp)
  and [trial](../../../artifacts/screenshots/fort167/390-score.webp).
  [Desktop battle](../../../artifacts/screenshots/fort167/1440-trial.webp)
  and [readout](../../../artifacts/screenshots/fort167/1440-score.webp).
- Phone-size software rendering under concurrent checks, 40 frames after
  four warmups. Median submission was 8.9 ms, p95 58.0 ms, worst 5% mean
  222.4 ms. Forced pixel readback put the worst 5% at 3652.7 ms on
  SwiftShader. This run shows long stalls. Recheck frame pacing on Joseph's
  S24 Ultra, including first use. No handset performance claim.
