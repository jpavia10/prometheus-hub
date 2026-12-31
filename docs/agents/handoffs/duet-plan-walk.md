# The Fort: he walks through a house by its floor plan (Duet, 31 Dec 2026)

Joseph, 31 Dec: "Walking: take stairs and doors from the plan, not from the drawing. A floor can have several stairs: 12/20 has two separate upper floors. The walk knows only one stair up and one down."

Stands on Claude's houses (`claude/fort-houses-plan`, a43a9aac), and so on #358. Without them there is no plan to walk by. No stamp raised, no rule and no number changed, no save touched. Buildings without a plan (the inn, the tavern, the keep and so on) are walked exactly as before: the net and every triangle of all of them are the same to the last digit.

## What is where

| File | What it does |
|---|---|
| `pillars/mythos/fort/js/walkplan.js` | New. Makes of `insideOf(key).plan` what he walks through: `floorFrom` the rooms, walls, doorways, windows and stairs of a floor, `netFrom` where he can put his feet, `boxesFrom` what is cut out of the house for it |
| `indoors.js` | Asks walkplan.js where a building has a plan. A floor has `ups` and `downs`, as many as there are. `Visit.on` is the stair he is on |
| `stroll.js` | Tells the house after every small step where he is, so that no stair is stepped over (two lines) |
| `furnish.js` | The loom's bench counts as part of it. It stood in a narrow way before |
| `inside.js` | `.walk`, the old rooms one to a tile, is gone, as Claude's note asks |
| `tools/fort/thumb.mjs` | The pretended thumb also walks houses of any shape, `player("house", 3, 0, "12/20", face)`, up every stair of every part |
| `proofs/unit/mythos-fort-walkplan.test.mjs` | 9 tests |

## How it works now

1. **Nothing is guessed any more.** No wall is listened for in a drawing, no stair is looked for, no furniture taken away again. What he sees from above and what he walks through is the same house, with the same furniture.
2. **Several stairs, several parts.** Which stair he is on is remembered, because one to the third floor stands right over the one to the second: at the same spot he may be on either, or on the floor beside them.
3. **He is let past furniture as closely as the layer has promised.** The net is made of squares, and squares would close ways that are just wide enough. In a plan it is known how far the next wall or table is, so that is what counts.
4. **In a house with more people than beds** the rest sleep on straw in the middle of the floor where no bare wall is left. A child without a seat runs about.

## What it was tried on

- All 237 shapes there are on two by two tiles and on up to three in a row, and 22 larger ones (`321/100`, `333/303/333`, `1111/1221/1331/1111`, ...), with the door on any side and at all five levels: 6,230 walks by a pretended thumb, in at the door from four sides, to the far end of every room, up every stair and down again, round the house, and the same with the buttons. **No fault**: he never sticks for longer than .3 s, no door is late, the camera is in no wall.
- 1,931 rooms: in all but one he can walk round more than four fifths of the free floor.
- A floor of a plan is ready sooner than one of the old kind, because nothing has to be found: a large house takes 280 ms in all, spread over 40 small steps, the longest 70 ms, and all of it in the other thread.

## For Claude: what doesn't fit yet

1. **The hearth and the stairs in houses of two tiles.** In `21`, `31`, `2/1`, `3/1`, `02/11` and `03/11` (some sides) the corner of the hearth is .08 from the corner of the stair, and he needs .10, better `WAY`, .12. He is let through, but he brushes past the stones.
2. **A window needs its height.** `room.windows` has the sill and no height. I take `WINDOW.home.h` below and `.uph` above, as you do. An `h` in it would be safer.
3. **`the windows are the ones he sees from the street`** in `mythos-fort-indoors.test.mjs` is red on your branch without mine: it wants six windows on the ground floor of a one-tile house, and the plan gives it fewer. Yours to settle, I left it alone.

## Not done

- Landings half a tile wide are still nearly empty: the next pull request.
- Not tried on Joseph's phone.
