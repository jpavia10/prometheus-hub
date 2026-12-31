# The Fort: smaller pieces for small rooms (Duet, 31 Dec 2026)

Joseph, 31 Dec: "Small rooms: a one-room house has no room for a table, nor do 22 of 138 one-tile living rooms. Landings half a tile wide stay almost empty. Add smaller pieces."

Stands on #397 (walking by the plan), and so on #396 and #358. The tables were settled by Claude in #396 with two smaller ones: every hut and every living room has one now. This is the rest.

## Seven pieces

| Piece | What it is | Floor it takes (tiles) |
|---|---|---|
| `pegs` | a board with hooded cloaks, a straw hat, boots under it | .13 to .25 by .034, on the wall |
| `ledge` | a shelf on the wall with jugs, bowls and bread, pans and herbs under it | .13 to .25 by .042, hangs over a chest or a bench |
| `hanging` | a woven hanging, green, blue or plum with gold | .14 or .19 by .024, on the wall |
| `basket` | of wicker, with apples, wool or washing | .072 round |
| `broom` | and a bucket | .092 by .046, in a corner |
| `washstand` | a stool with a bowl, a jug and a towel | .08 by .066 |
| `coffer` | a little chest, where a chest has no room | .086 by .05 |

They are drawn in `smallware.js`, and `furnish.js` says where they go. Two new words there: `hung`, on a wall and needing no free floor before it, and `over`, how high the thing under it may be. A list may say `or:`, only where there was no room for that.

The first set was made of boxes, and at arm's length the boots were wedges and the cloaks flat boards. So all seven are drawn again as smooth skins: cloth in folds, leather round, wicker woven (`skin`, `tube`, `turned` in `smallware.js`; the light runs smoothly over them). Each is made once in six kinds and set down from then on. All seven close up, with the game's own materials: `artifacts/screenshots/duet-small-rooms/5-the-pieces.webp`.

What it costs: up to 2,750 triangles for the largest, and 6,000 to 35,000 for a whole floor (it was 1,100 to 8,000 without small pieces), beside the 192,000 of the street. A house is ready a little later, in the background, in steps no longer than before: 244 ms instead of 182 for 321/100, all floors, on this machine.

## Tables

Counted again: every shape of one, two and three storeys on a tile, two tiles and two by two, levels 1, 3 and 5, all four faces. All 12 houses of one room have a table, all 1,308 living rooms of one tile, and all 984 larger ones. None is without. That came with Claude's smaller tables in #396; the small pieces take none away. 34 of the 1,308 have no room for a pantry, the same as in #396.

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
