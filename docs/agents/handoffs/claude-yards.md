# Fort 176 · (renumbered from Claude fort174 on integration) Yards that show whether a building is full, starved or flowing

For Sebastian to integrate. Joseph's design from the ledger (30 December): capacity stops the work at both ends, and the stockpile itself shows it, with no icons.

## What he sees

- **Full.** The yard is stacked to its stakes. That is the same moment Astra's storage rule stops the work.
- **Halted with a little room.** A sawmill at 230 of 260 stops because the next cut needs 40 spaces. The gap at the top of the stacks is that missing room.
- **Starved.** Bare timbers between the stakes.
- **Flowing.** Part full. A load is gone from the stack as soon as a carrier lifts it.

One log, beam, plank, billet, block, brick, ingot or lump is drawn for each one in store. Sacks, casks, pots and baskets stand for ten. Small flat goods, such as tools, lie in crates of ten, because loose they left a full yard looking half empty.

| Yard | Holds | Laid out as |
| --- | ---: | --- |
| Lumber camp, timber | 420 | 20 across, 21 high |
| Lumber camp, split wood | 420 (shared) | A low rick along the edge of the yard |
| Sawmill, beams and planks | 260 | Beams from the left, planks from the right |
| Quarry dock | 420 for each yard | Up to its top rail, double width when a pit has several yards |
| Other raw producers | 420 | 28 sticks across and 15 high, or the same space in blocks |
| Other workshops | 260 | The same height, narrower |

Before, a full camp drew 20 thick logs for 420, the mill's stock stood in the shade under its roof, and most workshops had a few pieces lying loose on the grass.

## Where a yard goes

The game reads the building's own model, finds open ground on its lot, and prefers an edge, the front, and a spot the camera can see. If there is no room, the yard goes in front of the building, beside the door. Buildings with a floor plan he drew himself always use the place in front. All 37 building types with an output rack were looked at in levels 3 and 5, and at level 3 turned a quarter.

## Left as it was

- Bakery, windmill, watermill, winery and brewery keep Astra's own landings.
- Fields, orchards and pastures keep their ricks and piles.
- Kennels and the bathhouse store nothing, and nobody stacks coins outside a bank, so those three have no yard.

## Boundaries

Presentation only. It reads `y.goods`, `y.capacity`, `y.tray` and `y.woods` and writes none of them. No constant, price, rate or save field changed. `haul.js`, `production.js`, `realm.js`, raids and court are untouched.

## Checks

- Full unit suite: 2,571 of 2,571 before merging Fort 173, and the Fort tests again after.
- 8 new tests in `proofs/unit/mythos-fort-yardstock.test.mjs`: a piece for each unit with no two in one place, nothing hanging in the air, nothing outside the stakes, full reaches the top, two kinds never overlap, and a new piece never moves the others.
- Two tests in `mythos-fort-milldrive.test.mjs` counted the old bundles, one for every 8 or 12 logs. They now require exact counts. The quarry tests keep their numbers and also read the dock, which is now drawn with the goods.
- `tools/fort/check_producer_storage.py` passes.
- Speed, in a test town of 1,066 pieces, a computer at a third of its processor speed with drawing skipped. Page work, median and slowest 5%, one run each: 18 and 38 ms before, 14 and 32 after at zoom 14; 15 and 29 before, 11 and 22 after at zoom 26. One run is not proof of a gain, only that it did not get slower. Not measured on Joseph's phone.

## Pictures

384×832 in `artifacts/screenshots/fort174/`: a full lumber camp, a halted sawmill and a flowing quarry, before and after, and every producer at level 3. The stock was seeded. The stops are the game's own. In the picture of all producers, buildings without a set good hold filler pots, casks or sacks.

## Still rough

- The camp's timber rack is at the back of its shed, so part of it is behind the gantry.
- A yard in front of a building can stand on part of a road.
- What a workshop is waiting for (its input tray) is only shown at the sawmill.
