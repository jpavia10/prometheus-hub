# What the buildings measure today, beside a person

By Claude, 30 December, for the scale brief (`fort-scale-brief-20261230.md`). Joseph has since asked Claude to have the first go at it, on the cottage. Measured from the models of Fort 180 with `node tools/fort/measure-buildings.mjs`. A person is 0.258 tiles high; taken as 1.75 m, a tile is 6.8 m.

## What it shows

1. **The buildings are squashed, not small.** On the ground most main rooms are a believable size: the inn's is 12 × 5 m, the town hall's 18 × 8 m. Up and down they are not: in 35 of 58 types a floor is 1.32 persons above the one below, about 2.3 m.
2. **The lowest storey is under 1.35 persons in 40 of 58 types.** The hunter's hut is lower than a person.
3. **Of 34 types whose door could be measured, 14 have a door lower than a person.** Doors drawn as arches or by hand were not found by the tool and are not counted.
4. **All homes and the bakery stand on one tile,** 7 × 7 m, and a street is as wide as a house.
5. **From far away people are drawn up to 40% larger** (`big()` in `army.js`), so there they are higher than a storey.
6. A person's size is typed in by hand in about 45 files (`.262`). Making people smaller is therefore not the cheap way.

## What Claude proposes to try, and nothing more yet

- **Height first.** Doors, storeys and stairs from one file, `pillars/mythos/fort/js/ruler.js`. Trial values; nothing reads it yet.
- **Ground second.** A home gets a lot one tile wide and two deep: the house at the street, a yard behind it. The street stays as dense as it is; the yard holds the stacks while it is being built, the woodpile and the plants afterwards, and gives a home room to grow into.
- **Half-tile rooms.** Homes are planned on a grid of half tiles (3.4 m), so that adding a room is a room and not a second house.
- People zoomed out: Joseph left this to Claude. Kept as it is until the taller houses can be seen beside them.

Joseph, the same evening: old saves and the AI towns are no constraint ("I hope we're not using that as constraint"), all assets will be made again to some extent, and "If something's broken, we need to rip the Band-Aid off, rebuild the system, and adapt."

## What Claude's animations assume about size

- Poses are part of the figure and scale with it (`K` in `army.js`). Where people stand is given in tiles by each building's own module.
- Piles and staging in the yards are measured from the goods and the building's ground, not from its height.
- Building sites take the storey height from the model (branch `claude/fort-builders`).
- To be completed from the handoffs of the walkers, building sites and lumber branches.

## All 58 types with rooms, smallest ground first

Levels 1, 3 and 5 were measured. "Floors" are at those levels. Storey and door are in persons.

| Building | Tiles | Ground | Floors | Storey | Door | Main room |
| --- | --- | --- | --- | --- | --- | --- |
| bakery | 1×1 | 7×7 m | 1/1/1 | 1.32 | 0.78 | 3.7×3.7 m |
| cottage | 1×1 | 7×7 m | 1/1/1 | 1.28 | not found |  |
| dock | 1×1 | 7×7 m | 1 | 1.32 | not found | 2.0×1.9 m |
| house | 1×1 | 7×7 m | 1/1/1 | 1.28 | not found |  |
| hunter | 1×1 | 7×7 m | 1/1/1 | 0.97 | 0.74 | 3.4×2.8 m |
| roundhouse | 1×1 | 7×7 m | 1/1/2 | 1.09 | 0.65 | 3.1×3.1 m |
| townhouse | 1×1 | 7×7 m | 2/2/2 | 1.28 | not found |  |
| bowyer | 2×2 | 14×14 m | 1/2/2 | 1.32 | 0.97 | 8.4×5.4 m |
| chandler | 2×2 | 14×14 m | 1/2/2 | 1.32 | 0.97 | 6.8×5.4 m |
| clocktower | 2×2 | 14×14 m | 3/3/3 | 1.94 | 1.32 | 6.2×6.2 m |
| forester | 2×2 | 14×14 m | 1/1/2 | 1.32 | 0.97 | 6.4×4.7 m |
| forge | 2×2 | 14×14 m | 1/2/2 | 1.32 | 0.97 | 7.8×5.4 m |
| granary | 2×2 | 14×14 m | 1/1/2 | 1.74 | not found | 10.2×7.1 m |
| healer | 2×2 | 14×14 m | 1/2/2 | 1.32 | not found | 10.6×3.9 m |
| inn | 2×2 | 14×14 m | 2/3/3 | 1.32 | 1.05 | 12.1×4.9 m |
| tailor | 2×2 | 14×14 m | 1/2/2 | 1.32 | 0.97 | 7.9×5.6 m |
| tavern | 2×2 | 14×14 m | 2/2/3 | 1.32 | 1.01 | 10.9×6.0 m |
| watermill | 2×2 | 14×14 m | 2/3/3 | 1.32 | 0.97 | 8.8×6.1 m |
| windmill | 2×2 | 14×14 m | 3/3/3 | 1.82 | not found | 6.8×6.8 m |
| workshop | 2×2 | 14×14 m | 1/2/2 | 1.32 | not found | 9.5×5.6 m |
| bank | 3×2 | 20×14 m | 1/2/2 | 1.32–2.39 | not found | 15.6×6.0 m |
| brewery | 3×2 | 20×14 m | 2/3/3 | 1.32 | not found | 12.9×6.1 m |
| chapel | 3×2 | 20×14 m | 1/1/1 | 1.32 | not found | 12.9×5.3 m |
| lumber | 3×2 | 20×14 m | 1/1 | 1.32 | 0.97 | 4.1×4.7 m |
| redlantern | 3×2 | 20×14 m | 1/1/1 | 1.32 | 1.05 | 11.0×6.2 m |
| school | 3×2 | 20×14 m | 1/2/2 | 1.32 | not found | 12.8×5.2 m |
| stable | 3×2 | 20×14 m | 1/1/1 | 1.32 | not found | 18.3×4.9 m |
| tannery | 3×2 | 20×14 m | 1/1/2 | 1.32 | 1.05 | 9.9×5.4 m |
| warehouse | 3×2 | 20×14 m | 1/2/3 | 1.32 | not found | 5.8×8.7 m |
| weaver | 3×2 | 20×14 m | 1/1/2 | 1.32 | 0.97 | 11.0×5.8 m |
| winery | 3×2 | 20×14 m | 1/2/2 | 1.32 | 0.97 | 6.6×6.1 m |
| apothecary | 3×3 | 20×20 m | 1/1/2 | 1.32 | 1.03 | 6.6×5.0 m |
| bathhouse | 3×3 | 20×20 m | 1/1/2 | 1.67 | 1.45 | 6.2×10.2 m |
| cooper | 3×3 | 20×20 m | 1/2/2 | 1.67 | not found | 9.1×5.2 m |
| dyehouse | 3×3 | 20×20 m | 2 | 1.32 | 1.09 | 5.0×6.2 m |
| embassy | 3×3 | 20×20 m | 2/3/3 | 1.32 | 1.16 | 16.3×8.5 m |
| falconry | 3×3 | 20×20 m | 1/2/2 | 1.67 | 1.38 | 5.7×10.6 m |
| firehouse | 3×3 | 20×20 m | 1/2/2 | 1.67 | not found | 8.4×5.4 m |
| gaming | 3×3 | 20×20 m | 1/2/2 | 1.32 | 1.05 | 7.3×9.8 m |
| goldsmith | 3×3 | 20×20 m | 1/2/2 | 1.67 | not found | 9.2×8.8 m |
| joiner | 3×3 | 20×20 m | 1/2/2 | 1.67 | not found | 8.0×5.2 m |
| kennels | 3×3 | 20×20 m | 1/1/2 | 1.67 | 1.34 | 5.0×10.2 m |
| library | 3×3 | 20×20 m | 1/2/2 | 1.47 | not found | 15.6×8.1 m |
| lighthouse | 3×3 | 20×20 m | 4/4/4 | 2.17 | not found | 6.0×6.0 m |
| manor | 3×3 | 20×20 m | 2/3/3 | 1.32 | 1.05 | 13.0×5.6 m |
| market | 3×3 | 20×20 m | 2 | 1.86 | not found | 11.7×5.7 m |
| masonry | 3×3 | 20×20 m | 1 | 1.32 | 1.05 | 10.3×4.9 m |
| mine | 3×3 | 20×20 m | 1/1 | 1.32 | not found | 5.8×4.1 m |
| observatory | 3×3 | 20×20 m | 1/1/1 | 1.94 | 1.24 | 10.0×10.0 m |
| scriptorium | 3×3 | 20×20 m | 1/1/2 | 1.67 | not found | 8.8×9.5 m |
| smithy | 3×3 | 20×20 m | 1/2/2 | 1.32 | 0.97 | 5.2×7.5 m |
| barracks | 4×3 | 27×20 m | 1/2/2 | 1.32 | 1.03 | 24.4×6.2 m |
| range | 4×3 | 27×20 m | 1/1/2 | 1.32 | 1.16 | 24.4×5.2 m |
| magetower | 4×4 | 27×27 m | 2/5/7 | 1.32–2.64 | 1.09 | 15.3×9.8 m |
| serai | 4×4 | 27×27 m | 1/1/2 | 1.94 | not found | 25.2×4.2 m |
| townhall | 5×4 | 34×27 m | 2/3/3 | 1.32 | 1.16 | 18.4×7.6 m |
| theater | 5×5 | 34×34 m | 1/2/2 | 1.63 | 1.94 | 16.0×6.1 m |
| keep | 7×7 | 47×47 m | 4/6/7 | 1.63 | 1.05 | 16.3×16.3 m |
