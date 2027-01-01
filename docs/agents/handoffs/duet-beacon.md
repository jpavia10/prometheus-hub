# The Beacon on today's Fort (Duet, 31 December 2026)

Joseph, 31 December, 4:09 PM: "Start the Beacon", to the question whether to start it now without its raid warning. So this holds the ten stages and the light that goes round, and nothing about raids.

## What is where

| File | What it does |
| --- | --- |
| `js/beacon.js` | the building, stage by stage, near, in the middle and far; `WORKS` the cranes, boards and ladders of a stage that is half done; `STAND` and `CLIMB` where a mason stands and how he gets there |
| `js/rising.js` | how a stage goes up: course by course, on the stones that stand already |
| `js/wonder.js` | the rules and every word: ten stages, what each takes, what the town keeps for itself, the fire |
| `js/lantern.js` | the light: which way it points, and what stands in its way |

Small parts are in `realm.js`, `haul.js`, `trades.js`, `army.js`, `main.js`, `site.js`, `scene.js`, `still.js` and `glsl.js`. Each asks `R.wonder` or `S.lantern` and does what it did before when there is no Beacon.

## What stays as it was

- No price, no store, no carrying number and no raid number is changed. What the Beacon takes is its own.
- A raid is drawn up, comes and is fought exactly as without it. `proofs/unit/mythos-fort-beacon-rules.test.mjs` and the Beacon's step in FORT-1 check that.
- The town's own record (`R.save()`) is untouched. The Beacon's few words (how full its bowl is, what has been set aside) are kept beside it by `army.js`, like the envoys.

## Where Astra's hooks from #378 go

`wonder.js` has `hits(x, y)`: how much of the light falls on a place now, 0 to 1. Once a second by night, when `R.raidApproach()` gives a road and `hits` is more than about .3 anywhere on it, `R.sightRaid(approach)` is to be called, and the warning shown when that says yes. I add it when #378 is merged.

## How long it takes, and how fast it is

`node tools/fort/beacon.mjs` plays a grown and a small town day after day, 45 minutes a day at the screen. The grown town (214 people) had all ten stages after 24 days, 2.2 to 2.5 days each. The small one (40 people) took 40 days, about 4 each. Nobody went hungry for it.

At night, the town of 177 pieces at 384 x 832 on a machine without a graphics chip, milliseconds for a picture (the quickest of two rounds):

| | without a Beacon | the light in view | the light out of view |
| --- | --- | --- | --- |
| near, standing | 95 | 102 | 97 |
| near, moving | 72 | 75 | 70 |
| closer, standing | 70 | 91 | 75 |
| closer, moving | 71 | 93 | 79 |

Before this change it was 88, 67, 70 and 69. So a town without a Beacon pays next to nothing, and one with it up to a third more while the light is on the screen.

## Before a release

Once a town has a Beacon, a version without these files doesn't know the building. So a release that has it shouldn't be rolled back to one that hasn't.
