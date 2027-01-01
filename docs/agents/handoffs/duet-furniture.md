# The Fort: furniture as its own layer (Duet, 31 Dec 2026)

Joseph, 30 Dec: the rooms and how we fill them "can be two different systems". Furniture is data: what it is, the room it goes in, the space it takes, the free space it needs in front. "It gets placed by rule in any room of any size, and never in a door, on a stair, or in the path between them."

Nothing changes in the live game with this pull request. The layer is switched on only for a page opened with `?furniture=1`, until Claude's floor plan is there.

## What is where

| File | What it does |
|---|---|
| `pillars/mythos/fort/js/furnish.js` | The layer. No house is known here and nothing is drawn. `THINGS`: what there is. `ROOMS`: what a room of each use gets, the most needed first. `furnish(room)`: one room. `roomsOf(plan)`: **the one place where a plan comes in**. |
| `pillars/mythos/fort/js/inside.js` | `drawSet(B, set, y, k, seatsOf)` draws what the layer set down with the pieces the game already has. `roomOf()` hands over today's rooms while the switch is on. |
| `tools/fort/furniture.html` | A page for the phone: tap tiles to 0, 1, 2 or 3 storeys in any order, choose house, cottage or townhouse, its level and the side of its front door, and see every floor as the game has it: rooms, doors, windows and stairs of `houseplan.js`, furnished by this layer. Until 31 Dec it drew the trial plan. An address opens a certain house: `furniture.html?tiles=321/100&kind=A cottage&level=4&face=2`. |
| `tools/fort/trial-plan.mjs`, `trial-draw.mjs` | Rooms to try it on: shapes and sizes a home never has. **Not** a floor plan for the game; only the tests use it now. |
| `proofs/unit/mythos-fort-furnish.test.mjs` | 14 tests. |

## For Claude: what a room must say

```js
{ use: "bedroom",                       // a key of ROOMS
  outline: [[0, 0], [2, 0], [2, .9], [.9, .9], [.9, 2], [0, 2]],   // the inner face of its walls, any shape, in tiles
  doors:   [{ x, z, nx, nz, w }],       // the middle of the opening on the outline, the way into the room, how wide
  stairs:  [{ x, z, a, L, w, down }],   // its middle, its turn (it climbs toward (cos a, -sin a)), length, width; down: the ones that come up here
  windows: [{ x, z, w, sill }],         // nothing higher than the sill is put before one
  outer:   [true, false],               // optional, wall by wall: is it a wall of the house itself? A fireplace goes only there
  fixed:   [{ what: "hearth", x, z, a }], // optional: what the plan has settled already, a chimney for one
  seed: 7 }                             // the same number, the same room
```

`roomsOf(plan)` wants `plan.floors[f].rooms`. If your plan has another form, change that one line and nothing else. An L-shape, a tile with three storeys beside one with one, a round tower: each floor simply has its own rooms with their own outlines.

What comes back: `set` (what, x, z, a, w, d, seats), `ways` (the paths it kept free), `apart` (doors or stairs nobody can get to: a fault in the plan, the rest is furnished all the same) and `left` (what there was no room for).

`furnish.js` and `ruler.js` are in the list in `sw.js` already. To switch it on: call `drawSet(B, furnish(room).set, y, seed, seatsOf)` for each room where you draw your floors, and take out `FIT`, `Room.wall` and the rest of today's rule when no building uses them any more. In the game use `furnishing(room)`, the same work in small steps, so that a large house never holds up a picture.

## The rules it keeps

1. Nothing stands in a door, on a stair or on the floor before its first and after its last step.
2. The ways between all doors and stairs are laid first, as people walk them, `WAY` (.12) wide, and stay free.
3. A person .10 wide can still walk up to every single piece after each new one is set down: to a bed from one side, to a chest from the front, behind a counter, round a table.
4. Nothing high before a window. Fireplaces and ovens only on walls of the house itself.
5. The room is filled as far as these allow. More floor, more pieces: a longer list, not larger gaps.

## What it was tried on

- Every arrangement of 0 to 3 storeys on two by two tiles that hangs together, L-shapes and longer rows with 1, 2 and 3 storeys in any order, and houses of four by four tiles, with tiles from .8 to 1.5 of today's size.
- 18 uses in 13 shapes of room (square, long, hut, hall, L, T, U, Z, with a nook, round, slanted and so on), with one, two and three doors.
- Rooms that grow and shrink.

The tests look at the result from outside, with sums of their own.

## Today's buildings, judged by the same eyes

1,119 rooms: homes in 12 plans at four levels, and 29 kinds of building at levels 1, 3 and 5.

| | today's rule | the layer |
|---|---|---|
| something stands in a door | 151 rooms | 0 |
| something stands on or before a stair | 53 | 0 |
| a piece nobody can get to | 288 pieces | 0 |
| rooms with any of these faults, or cut in two | 445 | 145 |
| pieces in all | 5,520 | 9,146 |

**The 145 that are left are not furniture.** They are cut off with the rooms empty: today's stairs stand before a door or against another stair. The floor plan has to solve that; the layer reports each of them in `apart`.

## What it costs

Measured on this computer while it was busy, so a quiet one is faster and a phone slower:

| | all of it | steps | slowest 5 percent | longest |
|---|---|---|---|---|
| a one-room house | 22 ms | 36 | 2.9 ms | 6.5 ms |
| the L-shape with 3, 2 and 1 storeys | 97 ms | 297 | 1.4 ms | 7.7 ms |
| four by four tiles, three storeys everywhere | 459 ms | 1,843 | 1.1 ms | 7.6 ms |

The rooms of a walk are made in another thread already (`Far` in `indoors.js`), which is told whether the layer is on. Looking in from the map makes them in the page: there use `furnishing(room)`, the same work in small steps. The switch of today does it in one go and keeps the result; that is for looking only.

Fuller rooms are more to draw, for the one floor that is open: 4,000 triangles on average instead of 2,200, over 181 floors of today's buildings. In the street nothing changes, since no room is drawn from there.

## Not done here

No new furniture, no new rooms, no decoration. `homes.js`, `site.js`, `sites.js`, `crowd.js`, `scene.js`, `still.js` and `ruler.js` are not touched; the measures come from `ruler.js`. Mills, the clock tower, the observatory, the lighthouse, the mage's tower, the granary and the warehouse have works of their own in their rooms and keep their own rule until a plan says where those stand (`fixed`).
