# Claude · The way into the Fort

Joseph, 31 December, 20:37 (the whole message is in the ledger): "you click play the fort, and then it does the loading screen that you see now, and then I want it to load like a thing that says like start new fort or load existing fort, basically, and then also maybe like a little settings thing that you can click into, and then say you click load existing fort, it has an option to skip through the cinematic, but it's still going to play it. I think either way we should play it every time, and then just have a skip [...] So why don't you own this whole thing?"

## How it goes

1. The loading screen, as it was.
2. The title page on the same picture (`js/front-door.js`): **Load existing fort** with its name, size, people and day; **Start new fort**; **Forts you set aside**, if there are any; **Settings**.
3. The film (Duet, `js/overture.js`), every time, with Skip from its first picture.
4. A saved fort opens as always. A new one opens on the valley, where he chooses the place for the camp.

A new fort over an old one goes by way of the warning and the backup that were there already (`anew.js`). The page opens again after that and goes straight to the film.

No title page and no film for: a page that was fetched anew by itself and returns him to where he was, a link with a place or a fort in it, tests (`?keep`), and the kingdoms. For a test that wants them: `?keep=1&door=1&film=1`.

The land is ready behind the page, and its clock starts when the film fades. News waits. If the film can't be had, the game begins without it. If the title page itself fails, the game begins too.

## Files

New: `js/front-door.js`, `proofs/unit/mythos-fort-front-door.test.mjs` (8 tests). Changed: `js/main.js` (the start of `open()`, one line before the loop, `doorSettings()`), `hud-phone.css` (his settings open during an arrival), `sw.js`, and one test of `mythos-fort-overture.test.mjs`: it held that a saved town never sees the film.

## Costs

The film is 10 MB on an upright phone and 12 MB on a wide screen, each time the browser hasn't kept it. Who asked his browser to save data gets a still picture with "Watch the film" and "Begin".

## Still to come

The walk-in after he has chosen the clearing, the unloading and the camp built by hand: `claude/fort-camp`.
