# The sun and moon switch (Duet, 31 December 2026)

Joseph, 31 Dec 2026: "Sun/moon eclipse switch. One tap day↔night with eclipse transition, real Fort UI, lanterns/guards/night behavior, no dev-cheat look. Respect clock/speed/pause, phone screenshots." And: "pretty much exact to Joseph's reference, not a cheesy generic toggle and not designed from scratch".

**Not accepted by Joseph. He has to try it on his Galaxy.**

**Moved on 2 January 2027.** Joseph: "Move the sun and moon thing into the settings ao it doesnt take up so much space". It lies first on the page that opens with a tap on the hour (`skySheet()` in `main.js`), and the map's corner has its room back. On a tap the sky comes up over the open page; while it is dark the page closes, and the small switch goes off into the plate with the hour. Who lets the Moon roll back before the middle is on the page again. The eclipse itself is as it was.

## What he sees

- At the top of "Hour and season" (until 2 January: under the hour on the map), in the same brass as everything else, lies a small switch: a Moon on the left, the Sun on the right. By night the Moon covers the Sun and a bright ring stands round it.
- A tap: the switch comes up large, the Moon rolls over the Sun, the light goes from white through violet to brown, and the moment the Sun is covered gold sparks fly out in three curved tongues. They turn into a vortex of red, blue and white streaks and come to rest as stars. Then the stars fade, and below lies his town by night.
- A second tap is the same backwards: a red sliver of Sun, the streaks run back, turn red and brown as it gets light, and fall into the Sun. It is morning.
- He can also take the Moon with his finger. Everything follows the finger; past the middle it goes on by itself, before that it rolls back.

## Files

| File | What it does |
| --- | --- |
| `js/eclipse.js` | The picture alone: page, track, Sun, Moon, ring, sparks, stars, and the two moves as times. It imports nothing and knows nothing of the game |
| `js/daynight.js` | The switch in the game: the little one, the large one, tap, pull, the turning of the hour, the sound |
| `js/nightwatch.js` | After dark the soldiers on a beat, and every third who stands about, carry a lit lantern. Only what is seen |
| `art/moon.webp`, `tools/fort/moon.mjs` | The Moon's ground (29 kB), made by rule. No photograph and no frame of the reel is in the game |
| `js/main.js` | One line makes the switch, `whenIs()` tells it the hour |
| `js/scene.js` | While the sky covers the screen, one town picture in four is drawn |
| `js/sky.js` | Between dusk and dawn less than half the mist, and darker (see below) |
| `js/glow.js`, `fort.css`, `sw.js` | One call, one block, four files in the shell list |

## Clock, speed, pause

- The switch takes the same way as the slider in "Hour and season" (`hours.js`, `after()`): a standing clock stays standing at the new hour, a passing one passes on from there, real time becomes passing time.
- 1×, 2×, 3× aren't touched. Nothing but the hour changes: no goods, no work, no raid, no day is skipped.
- Evening is 9:24 pm: lamps and windows lit, taverns full, he and his household not in bed yet. Morning is 8:48 am.
- Goes the sun down by itself, the small Moon slides over by itself. Nothing opens.
- "Less movement" on the phone: the sun goes there smoothly and only the small Moon moves.

## A night one can see in

Playtest of 31 December: "Fog must read as atmosphere over a legible town, not erase it; lantern/window light should carry night readability." The mist between dusk and dawn was .30 to .46 in `sky.js`; it is .12 to .24 now, and its color a little darker. By day nothing changed. Picture: `4-a-clearer-night.webp`.

## Measured against the reel

Joseph has a sheet with eight moments of the reel beside the same eight here; it isn't in this repository, because the reel is somebody else's. The sizes (track, Moon, Sun, where they stand), the colors at six hours between day and night and the times are taken from its frames. The pictures here, in `artifacts/screenshots/duet-sun-moon/`, show the whole move over the town.

What differs: the reel is a page of its own, this lies over a town, so the switch comes up from its place and goes back to it, and the sky fades away at the end.

## Checked

- `proofs/unit/mythos-fort-daynight.test.mjs`, 14 tests.
- The pictures come from the game's own page run outside a browser (real scripts, real shaders on a software graphics card). The panels are its own html and style sheets, laid out by another program, so their letters can sit a pixel or two off.
- **Not checked:** how smoothly it runs on his Galaxy, and how the sound is.

## For whoever goes on

- Another look for a moment: `atNight(t)` and `atDay(t)` in `eclipse.js` give everything as numbers for a time t.
- Another hour for evening or morning: `EVENING`, `MORNING` in `daynight.js`.
- Based on main at fort206 (Beacon and film are in). #462 and #463 (Claude) also touch `main.js`, `sw.js` and the log; see the pull request for how they fit.
