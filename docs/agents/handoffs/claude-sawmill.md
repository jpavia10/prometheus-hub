# Claude · the sawmill at work (30 Dec 2026)

Branch `claude/fort-sawmill`. It contains `claude/fort-walkers` (people walk from place to place) and must land after it or with it. The lumber camp and the woodcutters are NOT in it; they follow on `claude/fort-lumber`.

## What is different
- **Logs are fed.** One log lies on a deck beside each saw for every forty timber in the mill's tray (one batch). Two people roll the next one onto the trestles with peaveys and knock the dog in.
- **Grades 1 to 4:** one person on the log, one under it, both hands on the saw's handles, pulling by turns. The log is bark in front of the saw and boards behind it, and the saw is as far along as the batch is. (With two pits each log takes two batches, so both saws go.)
- **Grade 5:** the carriage runs through the saw, the boards are drawn off with a hook, the carriage runs back, the next log is rolled on. Before, nobody was there at all.
- **The boards are carried** from the saw to the yard on shoulders. Until then they are missing from the yard and drawn where they are, so every board is drawn once.
- **Halted:** the pit saw runs out its stroke; the wheel takes about three seconds to come to rest. Yard full: they finish carrying, then sit on the half-sawn log or stand by. No timber: one sweeps, the others wait at the empty deck. No workers: they go home.

## Numbers
- Probe, 60 s of town, five mills at zoom 24: no leaps, nobody cut off, no frozen poses (38.6 worker-minutes). On main, 80 s of the same town, camps and mills together: 40 leaps, 96 people cut off, 45 logs vanished at once.
- Cost over ten yards on screen: about +0.15 ms a frame of page work and +2 to +3 draw calls. The yard's pile is laid out about as often as before (one or two armfuls a batch).
- Tests: `mythos-fort-sawcrew.test.mjs` (8 new). No other test was changed.

## Files
New: `js/sawcrew.js`, `js/crewkit.js`, `js/woodkit.js` (**all three belong in the shell list of `sw.js`**).
Changed: `army-gl.js` (poses 60 to 64, one block), `trades.js` (`sawing` hands the mills to `sawcrew.js`), `milldrive.js`, `milliron.js`, `millhouse.js` (log deck, bearers), `works.js`, `yardstock.js` (four lines: what is still at the saw is not in the yard).
Overlap: `army-gl.js` and `trades.js` with claude/fort-walkers (merged here). Nothing in scene, still, main, storage, hauling or anyone's panels. No constants, no saves.

## If the buildings change scale
Model and crew read one table in `milldrive.js` (PITS, DECK, PIT, SKID, STAGE, LOT, DRIVE), the plot comes from `FOOT`, the door from the town, the yard from where it stands. Still fixed to today's size:
- the log's thickness and length (`PIT.r`, `PIT.half`) and the saw and trestle models in `trades.js` and `works.js`;
- the deck's height follows the trestles, but a person reaches 1.0 of his own height: with trestles higher than now they could not lift the boards down;
- how far a person stands from what he handles (.08 to .23 tile; body size, so right as long as people keep theirs);
- `DECK` in `milliron.js` (loose timber under the eaves) and the wheel's place in `DRIVE`.

## Criticism, by the standard of 30 December
- *Sawmill grades 1 to 4, lifting the boards down* (`strip-one-log.webp`, picture 7): the trestle is as high as a person, so they hold forty boards over their heads. Out of proportion, for the scale verdict.
- *Same, same moment:* the long boards become two short stacks in one picture. A small jump if one looks for it.
- *All grades:* anyone who is employed there works there, in whatever they wear, so a sawyer may be in a long white dress. No work clothes yet.
- *Carriers of timber* come to the gate, set the load down and are gone in a quarter of a second; the log then rolls out from under the eaves. They do not walk it to the deck.
- *Grade 5:* the person at the gate lever hardly moves while the mill runs.
- Not tried on his Galaxy.
