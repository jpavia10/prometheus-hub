# The film before a new town (Duet, 31 December 2026)

Joseph's trailer plays before a new town begins, and fades into First Light: the wagons set out when it has gone. Built on Fort 204. No rule, number, save or stamp changed.

**Who sees it.** Only land that nobody has begun on: no piece stands there and no town is saved. It comes once; starting a new town (the page about his town, or Realm) brings it back. A saved town never loads it, not even the code. Not with `?keep`, a link to a place, a town's link, the raid trial or a fort sent from the other device. `?keep=1&film=1` shows it in a test.

**How it goes.** While the land is made, the film comes in behind the loading screen. When the land is ready it waits at most four seconds more for the film. Skip and the sound stay in the two lower corners. It starts with sound; where the browser wants a tap first it starts without, and the button says "Tap for sound". The town's own time stands still until the film fades. If there is no signal, if the browser can't play it or if the line stalls for seven seconds, the town simply begins. Who has asked for less motion or to save data sees a picture and two buttons, "Watch the film" and "Begin".

**Watch it again.** "Watch the film" is on the page about his town (tap its name) and in Realm. The town stands still meanwhile.

**The files**
- `js/overture.js`: all of it, with its own styles. Loaded only when it is wanted.
- `art/intro/fort-tall.mp4` (upright, 9.9 MB) and `fort-wide.mp4` (11.9 MB): streamed. `sw.js` lets everything in an `art/intro/` folder through and never keeps it, as it does for the Hub's film.
- `tools/fort/film.mjs`: makes both from the master (1280 x 720, 50.5 MB, on Drive, not in the repository). The upright one follows the people with a window of 4:5 (`SHOTS`, by the film's seconds) and runs out into its own colors above and below.
- `main.js`: `first` begins to load it, `f.run` shows it just before the town's loop starts, `watchFilm` shows it again. One word in `hud-phone.css`, so that the arrival doesn't hide it. One button in `fort-live-ui.js`.

**Checks:** `proofs/unit/mythos-fort-overture.test.mjs`, 12 of them. **Not tried on a phone:** the sound's first moment and how the fade feels on Joseph's Galaxy are his to judge.
