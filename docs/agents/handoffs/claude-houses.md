# The Fort: houses from one floor plan (Claude, 31 Dec 2026)

Joseph, 31 Dec: "I want to be able to make second and third stories in any orientation. Imagine a 4x4 or an L-shaped house: one tile could have 3 stories, one could have 2, one could have 1, and then any combination of that in any order. Inside, it should not be one big open room with tall grand ceilings. It should be a second floor with bedrooms or something like that. So every floor needs its own outline in the plan, with its own rooms, doors and stairs. The walls, the roof and the inside should all follow it."

He agreed the same day that Claude builds the houses, and Astra does the map, the scale and the inn.

Stands on Duet's #358 (and so on #351 and #343). No stamp raised: Sebastian numbers it when he merges.

## What is where

| File | What it does |
|---|---|
| `pillars/mythos/fort/js/houseplan.js` | The plan. Nothing is drawn. `housePlan("321/100", { face })` |
| `homes.js` | The walls outside take their doors and windows from the plan, and the chimney stands where the fire is inside. `planOf(text, level, face, style)` gives the plan of a home as it is built |
| `planrooms.js` | A floor seen from above, drawn from the plan |
| `inside.js` | `insideOf(key).plan` is the plan. `.draw` is the view from above, `.walk` the old rooms, one to a tile, for the walk |
| `peek.js`, `glsl.js`, `scene.js` | Only the tiles that reach the floor one looks at are opened. Lower roofs beside it stay on |
| `ruler.js` | Homes are built to it now: 0.56 from floor to floor, a door 0.40 high and 0.20 wide. A person is 0.258 |
| `proofs/unit/mythos-fort-houseplan.test.mjs` | 9 tests. One walks through 3,216 houses, from the street into every room |

## The form of a plan

```js
housePlan("321/100", { face: 0 })   // rows of tiles; a digit is how many storeys stand there; face: the side the door is on (0 +z, 1 +x, 2 -z, 3 -x)
{ floors: [{ f, y,
             rooms: [{ id, use, outline, doors, stairs, windows, outer, fixed, seed, hall }],   // as furnish() takes them; hall: the landing
             walls: [{ i, j, e, open: [{ c, w, y0, y1, door }] }],   // the outer walls: tile, side, and every hole in it, c from the middle of the tile along the wall
             inner: [{ x, z, e, w, k }] }],                          // the doors between rooms
  stairs: [{ f, i, j, e, x, z, a, L, w, rise, steps, side, hole, over, mid }],   // from floor f up to f + 1. over: right above the one below. mid: it stands free
  gate: { i, j, f }, fire: { i, j, e, x, z, nx, nz, w, high }, faults: [] }
```

0,0 is the middle of the plan's box, lengths are in tiles. A bay is half a tile each way, and a room is any bays that hang together.

## The rules it keeps

1. A part of an upper floor that stands alone gets a stair of its own.
2. A stair to the third floor stands over the one to the second. No door is behind a stair.
3. Upstairs every room opens off one landing or passage. Nobody goes through a bedroom to get to another.
4. The fire is in the living room, on an outer wall with no door, stair or window where its chimney goes up.
5. No window where a lower roof leans against the wall.

## For Duet: the walk

The walk still goes through the old rooms, so what he sees from above and what he walks through differ until it reads `insideOf(key).plan`. When it does, take out `.walk` in `inside.js` and the one place that asks for it (`hear()` in `indoors.js`). On a floor there can be more than one stair up.

Two small things changed in `furnish.js`: the pantry comes before the table in a living room, because it shows the food the family really has, and a table can be smaller. Every living room now has its fire and its table, and 136 of 138 one-tile ones their pantry. Landings half a tile wide are still almost empty.

## Not done

- The walk, see above.
- Thatch still looks like stacked boards.
- Yards, plants and landscaping: later, as he said.
- Buildings other than homes keep their old rooms. Wings he adds to them take the new storey height and windows.
- One home on two tiles or fewer sleeps fewer people in view upstairs than it has beds in the rules, because the bedroom is a real room now and not the whole floor. No rule and no number was changed.
