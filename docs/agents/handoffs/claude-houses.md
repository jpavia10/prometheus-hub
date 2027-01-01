# The Fort: houses from one floor plan (Claude, 31 Dec 2026)

Joseph, 31 Dec: "I want to be able to make second and third stories in any orientation. Imagine a 4x4 or an L-shaped house: one tile could have 3 stories, one could have 2, one could have 1, and then any combination of that in any order. Inside, it should not be one big open room with tall grand ceilings. It should be a second floor with bedrooms or something like that. So every floor needs its own outline in the plan, with its own rooms, doors and stairs. The walls, the roof and the inside should all follow it."

He agreed the same day that Claude builds the houses, and Astra does the map, the scale and the inn.

Later that day, with a picture of the first stairs, which were straight, as steep as a ladder and ended in a corner: "These stairs are not logical." They are gone. See "The stairs" below.

No stamp raised: Sebastian numbers it when he merges.

## What is where

| File | What it does |
|---|---|
| `pillars/mythos/fort/js/houseplan.js` | The plan. Nothing is drawn. `housePlan("321/100", { face })` |
| `homes.js` | The walls outside take their doors and windows from the plan, and the chimney stands where the fire is inside. `planOf(text, level, face, style)` gives the plan of a home as it is built |
| `stairs.js` | A stair, drawn: `stairUp`, `stairDown` (looked at from the floor above), `railRound` (the rail round its opening). The view from above and the walk both use it, so he climbs what one sees |
| `planrooms.js` | A floor seen from above, drawn from the plan. The walls turned away from the camera stand whole, those toward it are cut low |
| `inside.js` | `insideOf(key).plan` is the plan. `.draw` is the view from above. The walk reads the same plan (`walkplan.js`, Duet) |
| `peek.js`, `glsl.js`, `scene.js` | Only the tiles that reach the floor one looks at are opened. Lower roofs beside it stay on |
| `ruler.js` | Homes are built to it now: 0.56 from floor to floor, a door 0.40 high and 0.20 wide. A person is 0.258. `STAIR.home`: the measures of these stairs |
| `proofs/unit/mythos-fort-houseplan.test.mjs` | 9 tests. One walks through 3,216 houses, from the street into every room; one holds the stairs to what is written below |

## The form of a plan

```js
housePlan("321/100", { face: 0 })   // rows of tiles; a digit is how many storeys stand there; face: the side the door is on (0 +z, 1 +x, 2 -z, 3 -x)
{ floors: [{ f, y,
             rooms: [{ id, use, outline, doors, stairs, windows, outer, fixed, seed, hall }],   // as furnish() takes them; hall: the landing
             walls: [{ i, j, e, open: [{ c, w, y0, y1, door }] }],   // the outer walls: tile, side, and every hole in it, c from the middle of the tile along the wall
             inner: [{ x, z, e, w, k }] }],                          // the doors between rooms
  stairs: [{ f, i, j, e, g, x, z, a, L, w, dx, dz, hand, run, rest, lane, rise, steps, over }],   // from floor f up to f + 1, see below. over: right above the one below
  solid(f, s), fills(f, s),   // the floor a stair takes on floor f, and where it is walled up
  gate: { i, j, f }, fire: { i, j, e, x, z, nx, nz, w, high }, faults: [] }
```

0,0 is the middle of the plan's box, lengths are in tiles. A bay is half a tile each way, and a room is any bays that hang together.

## The stairs

A stair stands in the corner of two walls. Ten steps up along one side to a landing in the corner, ten back beside it, along the wall `e`. It is 0.25 wide, 0.47 long, and climbs at 39 degrees (the first ones: 54). Both its ends are open to the same side, next to each other.

In its own measure: `u` runs from the open end (-L / 2) to the wall behind the landing (L / 2), `v` across. The first flight is where `hand * v > 0`.

| Call | Gives |
|---|---|
| `laneOf(s, k)` | the middle of a flight, as v. k 0: the first, 1: the second |
| `endOf(s, k)` | where one starts (0) and where one comes out (1), in the plan, and which way one faces |
| `heightOn(s, u, v)` | how high a foot stands there |
| `wayUp(s, out)` | the way over it, from before the first step to after the last |

A stair keeps its place on every floor it passes. Where the wall of one floor stands farther off from it than that of the next, the slot between is walled up (`fills`), so nothing stands free and the upper wall has something under it. Room is kept before both ends on both floors, no door is beside or behind it, and the fire is at least a person's way (0.12) from it.

A room's own entry for a stair (`room.stairs`) has its open end at -L / 2 where one goes up and at L / 2 where one comes out, so that furniture keeps away from the right side.

## The rules it keeps

1. A part of an upper floor that stands alone gets a stair of its own, and has a bedroom.
2. A stair to the third floor stands over the one to the second. No door is behind a stair.
3. Upstairs every room opens off one landing or passage. Nobody goes through a bedroom to get to another.
4. The fire is in the living room, on an outer wall with no door, stair or window where its chimney goes up.
5. No window where a lower roof leans against the wall.

## For Duet

Your #397, #399 and #400 are in here, and the walk climbs the new stairs. What I changed in your files, so that you find it: `flightOf`, `onIt`, `laneAt` and the stairs in `netFrom` (`walkplan.js`); `climb`, `port` (the place before an end of a stair), `turning()`, `opens`, `tread`, `lane()` and `offer` (`indoors.js`); the stairs in your thumb, your inspector and your phone page. Your four points on #396: the fire now keeps 0.12 from the stairs in every house; windows have an `h`; the ruler has a line for stairs in a home; the old manor's doors are as wide as the ruler says.

## Not done

- Thatch still looks like stacked boards.
- Yards, plants and landscaping: later, as he said.
- Buildings other than homes keep their old rooms. Wings he adds to them take the new storey height and windows.
- One home on two tiles or fewer sleeps fewer people in view upstairs than it has beds in the rules, because the bedroom is a real room now and not the whole floor. No rule and no number was changed.

## What a home stands on, and what holds it up (31 December, evening)

Joseph, 19:29: "The cottage looks lazy like its all blocks on the bottom no timber or footings." He was right. 19:49: "If its more resources and more realistic its ok to change all buildings."

**`js/cruck.js`**, for every home that `homes.js` draws:

- `trench()` digs along the lines of the walls and throws the earth up beside it, inside the home's own tile. It is filled in again before the sills lie (`until: "sill"` on a part: site.js takes it away).
- `footing()` lays field stones in three courses, 0.066 of a tile above the floor, with a gap and a doorstone at the door. Cut stone where the level has it.
- `hearth()` and the paving come next, while there is stone.
- `wall()` puts the oak on the stones: sill, posts at every opening, rails, braces that grew crooked, and the plate. Sticks and clay follow.
- `gable()` is the cottage's alone: two curved timbers from the stones to the ridge, reared as one frame, before the posts. Where a window or the door is in their way they start at the tie.

**`js/thatch.js`**: straw as one thick coat, rounded at the eaves and at both ends, for every straw roof of a home. It was six boards, each on the edge of the next.

**A new material** in `glsl.js`: `STONE`, one stone by itself, in the color it is painted. Plaster is cleaner everywhere: the photographed wall had stood wet for a hundred years.

**Prices** are counted from the models, as before (`tools/fort/bills.mjs --only house,cottage,townhouse`). The hearth counts. A cottage stays cheaper than a house at every level.

| Level 1 | Wood before | Wood now | Stone before | Stone now |
| --- | ---: | ---: | ---: | ---: |
| Cottage | 88 | 135 | 60 | 60 |
| House | 120 | 144 | 60 | 60 |
| Townhouse | 200 | 275 | 65 | 70 |

**Tests changed.** The end of a job is the house less its trench. Earth walls are now only in the white wings, so that test looks there. An upgrade keeps the footing and the paving, so up to a quarter of the pieces stay (it was 1 in 20). A house that grows to the west keeps more than half (it was 60 percent): its door and windows move along. A wall is judged by its whole storey. House prices are 144 instead of 120.

**Not good enough yet.** The chimney is a plain square stack. Under the clay the woven sticks are too regular. Nobody has timed it on a phone: a finished home close up has up to twice as many triangles as before (a level 1 cottage 5,900, it was 2,400), from farther away the same as before.
