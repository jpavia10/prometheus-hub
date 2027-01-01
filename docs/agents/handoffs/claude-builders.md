# Claude · Building sites: a staging ground, and builders who use it

For Sebastian to integrate. Joseph, 30 December, 11:24: "Construction staging and use needs improvements." On 31 December, 16:08, he gave his go-ahead to finish it: "Do the staging site is ok that seems like a good use of resources next". Stands on the new houses (#415). Not accepted by Joseph yet.

## What he sees

- **A staging ground beside where the cart stops.** Every material of the bill has a staked place of its own. An empty place shows what is missing. It keeps off roads, off the cart's way, and clear of the scaffold and the houses next door. Before, the horse stood in the stacks, and with a street at the door they lay on the street.
- **Builders who fetch.** A builder walks to the pile the work is drawing on, stoops, takes a piece, carries it over, sets it and works on it. The pile is what has come less what is used, piece for piece. Mortar is mixed at the trough and carried in pails. One timber in three goes over the trestles first. Heavy pieces go up on a rope where the scaffold is high enough, and with three or more builders one of them looks after it.
- **Waiting.** When something is missing they stop, walk to the empty place, and stand or sit there. When it comes they walk back.
- **The end.** The scaffold comes down and they walk off to the store with planks and a ladder.

No delivery rule, cost, time or `haul.js` line is changed. A test builds the same house with and without anybody looking, and it takes the same number of steps.

- **Timber looks like timber.** The stacks were dark blocks. Beams and planks are pale now, piece beside piece, with the ends the saw has left. They look the same in the store, on the cart and at the site.
- **Trodden ground.** The earth under the stacks is bare, and no grass grows up through them or round the building while it goes up.

## Files

New: `js/sitekit.js` (in the shell list of `sw.js`), `proofs/unit/mythos-fort-staging.test.mjs` (15 tests).
Changed: `site.js`, `sites.js`, `site-worker.js`, `raising.js` (which wall plate is hoisted: not one behind the stacks), `army-gl.js` (poses 55 to 59, one block), `stockyard.js` and `traffic.js` (how a plank and a beam are drawn), `scene.js` (one condition: no tufts where a site says the ground is bare).

## Overlap

- **Astra** has the staged construction brief (#304). This does not touch the order of the building stages, only who carries what from where. If he re-stages a building, the crew follows its parts by itself. `platesFor` in `raising.js` has one extra argument.
- **Claude, walkers** edits how carriers and carts are drawn in `carry()` in `sites.js`. That block is unchanged here. `carry()` does change just above it: the stacks and the landing place come from `place()`.

## Numbers (test browser, not a phone)

| One minute, eight sites | Fort 180 | This |
| --- | ---: | ---: |
| Builder jumps (more than 0.09 of a tile in one frame) | 451 | 0 |
| Builders gone while on screen | 2 | 0 |
| Drawing sites and carriers, each frame | 0.41 ms | 0.37 ms |
| The same, worst 5 percent | 2.3 ms | 1.8 ms |
| Draw calls at zoom 24, 30, 44 | 77, 75, 73 | 75, 73, 72 |

Most of the 451 are one fault: builders moved ten times a second while the picture runs at sixty. Timings vary by about 0.1 ms between runs. A phone speed test is owed.

Without a browser, 24 to 26 builder minutes: walking on the spot 40 times before, once now; working while the site waits 29 seconds before, 0 now.

## Tests

The whole Fort set: 1,205 tests. `mythos-fort-indoors.test.mjs` is killed on this machine because it needs more than 4.8 GB. Plain main does the same. With `--max-old-space-size=2600` its 31 tests pass. Everything else passes. After the last code change (walking pace) only the 126 tests that load these files were run again.

## Criticism

Pictures are in `artifacts/screenshots/builders/`.

- **Cart unloading, every site:** the load still glides from the cart to the stack by itself in two seconds. The distance is short now, but no hands are on it (`before-after-cart-unloading.webp`).
- **Upgrade from a one-tile house to an L:** the old house is gone by an eighth of the way through the job.
- **Finished cottage:** the thatch changes when the site hands over to the finished model, and dark gaps show between its courses.
- **At the store** they are gone at the door, all at once. Nobody opens it.
- **Night:** they work without a lantern and are hard to see.
- **A street at the door:** the stacks lie across the street, so the crew crosses it.

## Rebuilt: whose hands put it there (31 December, evening)

I asked Joseph whether building should take longer, so that somebody carries and sets every piece. His answer: "Yes for all buildings though."

**The times.** `unhurried()` in `js/gangs.js`. A small building takes three and a half times as long as before. Of what was over a minute, the rest takes not quite twice as long. The largest take a quarter of an hour. Benches, lamps, walls, roads and fields are as quick as they were. No cost, no income and no other number is changed. In seconds, at level 1, 3 and 5, with the crew it asks for and its materials there:

| Building | Before | Now |
|---|---|---|
| Cottage | 18, 36, 65 | 62, 125, 220 |
| House | 19, 42, 83 | 68, 145, 254 |
| Lumber camp | 23, 73, 115 | 80, 234, 315 |
| Sawmill | 32, 91, 172 | 112, 269, 424 |
| Warehouse | 37, 127, 280 | 131, 338, 627 |
| Barracks | 69, 212, 420 | 226, 500, 894 |
| Keep | 317, 420, 420 | 698, 894, 894 |

Mortar still saves a fifth of it.

**The clock turned round.** Before, every part had its moment first and people were fitted in afterwards. Now the work is cut into turns (`gangs.js`): one stretch of wall, one man, with the time to walk to the stack and back. `crewDays()` in `site.js` hands the turns out in order. The parts of a turn move only once he is there (`follow()`). When the crew is larger or smaller than planned for, the site is planned again and goes on from where it is (`again()` in `sites.js`, `takeOver()` in `site.js`).

| 17 buildings, 40,575 pieces | Before | Now |
|---|---:|---:|
| Go up with a man at work within a step | 32% | 91% |
| Turns that begin with a piece he has brought | 63% | 91% |

Practically every piece goes up while somebody is at work on that stretch. The 9% are in the middle of the largest buildings, where he stands at the wall and reaches farther than a step.

Two things moved with it. Walls of stone and cob share the masons' time with the footing, or they would shoot up (`matchBill` in `raising.js`). The rope lifts faster, 0.45 of a tile a second and not 0.32.

## Numbers still fixed to today's size

Storey height comes from `FLOOR` (platforms, when the rope is used), and footprints and wall lines from the plan or the model. These are typed in, in tiles:

- `site.js`: walls of a plain house 0.4 from the middle of a tile; first platform 0.23 up; work above 0.385 needs a scaffold; platform 0.13 below the work; poles 0.19 out; ladder foot 0.34; jib 0.30 high; builders stand 0.10 to 0.27 from the wall.
- `sitekit.js`: staging ground one tile across (from the pads in `freight.js`), 0.37 from the building, 0.15 from the cart; benches 0.86 to 1.34 to the side.

They are measured to a person, not to a building. If buildings grow and people stay the same, they still hold. If people change size, they must change with `K` in `army.js`.
