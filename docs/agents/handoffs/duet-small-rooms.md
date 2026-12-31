# The Fort: smaller pieces for small rooms (Duet, 31 Dec 2026)

Joseph, 31 Dec: "Small rooms: a one-room house has no room for a table, nor do 22 of 138 one-tile living rooms. Landings half a tile wide stay almost empty. Add smaller pieces."

Stands on #397 (walking by the plan), and so on #396 and #358. The tables were settled by Claude in #396 with two smaller ones: every hut and every living room has one now. This is the rest.

## Seven pieces

| Piece | What it is | Floor it takes (tiles) |
|---|---|---|
| `pegs` | a board with cloaks, a straw hat, boots under it | .13 to .25 by .034, on the wall |
| `ledge` | a shelf on the wall with jugs and bowls, pans and herbs under it | .13 to .25 by .042, hangs over a chest or a bench |
| `hanging` | a woven hanging, green, blue or plum with gold | .14 or .19 by .024, on the wall |
| `basket` | with apples and pears | .072 round |
| `broom` | and a bucket | .092 by .046, in a corner |
| `washstand` | a stool with a bowl, a jug and a towel | .08 by .066 |
| `coffer` | a little chest, where a chest has no room | .086 by .05 |

They are drawn in `inside.js` (F), and `furnish.js` says where they go. Two new words there: `hung`, on a wall and needing no free floor before it, and `over`, how high the thing under it may be. A list may say `or:`, only where there was no room for that.

## What it comes to

All 210 shapes of one and two tiles and on two by two, at levels 1, 3 and 5:

| Room | Before | Now |
|---|---|---|
| Landing half a tile wide | 1.0 things, 86 of 288 empty | 3.1 things, none empty |
| Landing one tile wide | 1.0 things, 133 of 602 empty | 4.4 things, none empty |
| House of one room | 6 | 9 |
| Bedroom half a tile wide | 3.0 | 5.8 |
| Living room of one tile | 5.2 | 8.0 |

## Also in here

- **The posts of a wall move aside** for a cloak or a hanging. In the first pictures one stood right before a hanging (`indoors.js`, `walkplan.js`).
- **The rail beside the stairs counts.** Upstairs it stands outside the width the plan gives a stair, and a basket could narrow the way round it.
- **Ways are laid round the hearth**, which the plan has settled before the furniture comes. In 5 of 190 shapes there is no way .12 wide past it and the stairs (that is the hearth and stairs in houses of two tiles, which Claude knows of): there it is laid close by, not through it.
- The Fort Inspector measures corners by their true distance in a planned house.

## Not done

- Not tried on Joseph's phone.
- In 2 of 365 landings there is room for the pegs only: one stair stands over the other there, on half a tile.
