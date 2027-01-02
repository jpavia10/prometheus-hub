# The arrival and the camp (Duet, 2 January 2027)

Joseph, 2 January: "Opening arrival/camp is unplayable: build cinematic refugee wagon arrival, visible unloading paths, tents physically raised, temporary stockpile depleting through consumption/transport, wagons persist/dismantle visibly. No clipping/overlap, no pop-in resources."

**Not accepted by Joseph. He has to play it on his Galaxy.** It builds on Claude's walk-in and camp (fort213 to fort228) and replaces large parts of their insides; no second system stands beside it.

## What happens, in order

1. He picks the clearing. Nobody is there.
2. It goes dark for a moment. Three wagons, a handcart and nine people come out of the woods in one line, at a walk. The camera goes along with them.
3. They draw up round the clearing and unharness. Timber rolls off the long wagon over two poles. Everything else is carried, in lots one or two people can hold, on lanes that never cross a stack.
4. Two of them raise each tent: holes, poles, a frame lashed and stood up, the canvas unrolled, hauled over and pegged down.
5. The rest goes onto one stockpile, the sheet is tied over the food, the fire is lit, and they sit down.
6. The two smaller wagons can be taken apart, board by board, by two people. The timber is his as it is laid down. Or they stay. A tap on one brings the offer back.
7. The stockpile goes down with everything the town uses. When the first warehouse or granary stands, three people bring the rest there with the handcart.
8. When nothing lies there any more, the same three untie the sheet, pull its poles, knock out the boards between the stacks and bring all of it in as the last load.
9. As homes stand, people walk to their own doors, and the tents come down the way they went up. A house may stand right beside the camp; only one on top of it ends the camp at once.
10. When the last tent is down, three people give up the camp: earth on the fire, the torches, the seat, the burnt wood and the stones onto the long wagon, the banner set up beside it. The horses of wagons that were taken apart are led over to the others.
11. The long wagon stays, laden with the camp, with its horses, the banner and the handcart: for a caravan.

## Where things are (`pillars/mythos/fort/js/`)

| File | What it holds |
| --- | --- |
| `camp-raising.js` | The ground plan and everybody's day as one timetable: `raisingPlan`, `strikePlan`, `movingSteps`. Pure, no drawing. Positions come out of the timetable for any moment, so a save in the middle is exact |
| `camp-walkin.js` | The way in, each wagon and walker on its own piece of it |
| `camp-breaking.js` (new) | Taking a wagon apart, and the booking of its timber |
| `camp-home.js` (new) | Whose bed is where, and the way from the fire to that door |
| `camp-closing.js` (new) | Giving up the camp, what comes to lie on the long wagon, where the horses stand |
| `camp-moving.js` | The move into the first store; the plan is worked out a few milliseconds in every picture |
| `camp-life.js`, `camp-stock.js`, `camp-gl.js`, `camp-parts.js` | What stands there afterwards: which tiles are taken, what lies on the stacks, the drawing |
| `opening-founding.js` | The phases and the one ledger; `pace`: 1 while they walk in, 1.35 while they unload |
| `opening-shot.js` | The camera, place by place, and the wood round the clearing |
| `opening-arrival-gl.js` | Draws the arrival between two steps of the game, so nothing jerks |
| `fort-live-ui.js`, `hud-phone.css` | The words at the foot of the screen and the two buttons |

## How "no overlap" is measured

`proofs/unit/mythos-fort-camp-clear.test.mjs` goes through the whole timetable, twenty times for every second of it, and asks whether a person, a horse, a wagon, the handcart, a stack, a tent, or a canvas or pole that lies about is in the place of another. On fort232, people and carts alone were 414 times. The branch gives none: walking in, unloading, taking a wagon apart, moving into the first store, taking the tents down. The same holds for giving up the camp (24 ways it can come to that), for the move into the first store (18: three sides, three crews, two places for the handcart, with bricks and ashlar) and for a wagon taken apart after the camp is gone (12). Not in the test: what people carry on a shoulder. Measured apart, a plank brushes past somebody else three times while they unload, for a moment each time.

Boards on a shoulder are measured since 2 January too (`boardsUp`, `boardsAt` in `camp-raising.js`): every fiftieth of a second, against everybody else. On fort241 a board went through somebody five times in one unloading (each for a few hundredths of a second), mostly as its carrier turned round with it. Now he stands the boards on end before he turns and shoulders them on his way, and lifts them where somebody would be in their way. It is only how he holds them: the timetable, the book of the goods and every save stay as they are. The turned board is a kit of its own, `millSpinBoard`, whose third instance number is how far it is tipped.

## Changed on purpose, for Sebastian to know

- **The founders' second load is gone.** On main the nine who came with the wagons walk in a second time when the first building stands, and bring 192 logs, 64 stone, 160 food and 24 gold again (`villagers.js`). That was the pop-in he means. The start is tighter by that much. If he finds it too hard, the place for more is the wagons' own manifest.
- **A wagon's timber counts.** On main a dismantled wagon's timber never reached the stock.
- **The pace.** fort238 doubled it, and everybody ran. Now they walk in at a walk, and unload at 1.35. The whole takes about two minutes; it was 81 seconds at double pace and 162 before that. "Skip the way" and "Skip ahead" are there all the time.
- **The wood.** fort239 opened the ground, but its trees stood between him and the camp. The side he looks from stays open now (`approachWood`).
- **The ground of the camp is taken**: nothing is built on it and the town walks round it, until it is gone.

## Goes together with

- #477 (sun and moon switch): merges without a conflict.
- #476 (Hearthvale, a draft, not yet on fort232): conflicts in `main.js` and `opening-shot.js`. Both change the wood and the first picture; whoever comes second has to keep the open side.

## Open

- The caravan stands ready and does not travel yet.
- Once the town has carriers of its own, one of them can meet the camp's handcart on the lane.
- Never played on a phone.

## The saved wagon goes along (2 Jan 2027, branch duet/fort-saved-wagon)

The long wagon that stays when the camp is given up now travels. When Joseph visits another land by road, its horses are led back to the shafts, it rolls out of its place, takes the way the carriers would take to the road, and is right behind
his cart about half a minute after he left. On the way home it goes ahead of him, turns where there is room, backs into its place and is unhitched there. Everything that lay on it at the camp goes along; the banner stays.

- `camp-caravan.js` (new): where it is, worked out from the trip that is under way (`R.campaign.journey`) and nothing else. Nothing is saved, nothing is counted.
- `opening-arrival-gl.js`: `drawKeptWagon`; the camp doesn't draw the wagon while it is on a trip. `kingdom-trade.js`: one call in `drawTravellers`, and `position` also says which line it goes along and how far. No rule, price, cargo or time of a trip was touched.
- Only by road, and only when the camp had been given up before he left. By ship it stays at home.
- The goods he buys still ride on his own cart (trade is not this change's to alter; see Sebastian's note of the same day: check with Astra first).
- Known: the one who walks beside it is there when it leaves and gone when the trip is over, like the people of the party. In a steep pass wagon and cart both stand level, as the cart did before.
- Test: `proofs/unit/mythos-fort-saved-wagon.test.mjs` plays a whole trip, twenty pictures a second.
