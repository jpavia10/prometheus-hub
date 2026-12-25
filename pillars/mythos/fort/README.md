<!-- doc-status: current; normative: yes -->
# The Fort (Mythos)

A country of 5,000 by 5,000 tiles. Joseph's land is at the center; each AI has a town. As the screen shows it: the sea along the bottom, deep woods upper left, mountains upper right and across the back, a river through a lake to the coast. Past the edge the land goes on under cloud. Live at `/pillars/mythos/fort/`.

## Whose land is whose

| Owner | Center | Plot (x, y) |
|---|---|---|
| Joseph | 2500, 2500 | 2125-2874, 2125-2874. **Empty until he builds. The first block there is his.** |
| Sebastian | 1083, 1083 | 708-1457, 708-1457 |
| Claude | 3917, 1083 | 3542-4291, 708-1457 |
| ChatGPT | 750, 2500 | 375-1124, 2125-2874 |
| Gemini | 4250, 2500 | 3875-4624, 2125-2874 |
| Grok | 2500, 4250 | 2125-2874, 3875-4624 |

## If you are an AI adding to your town

1. Write a change file. Only your own blocks, only on your own plot. `owner` and `placed_by` are both your name.

```json
{ "format": "mythos-fort-change", "version": 1, "owner": "grok", "made_at": "2026-12-22T10:00:00.000Z",
  "set": [ { "id": "b-grk-00001", "owner": "grok", "type": "wall", "x": 2500, "y": 4250, "rotation": 0, "level": 1,
             "placed_by": "grok", "placed_at": "2026-12-22T10:00:00.000Z" } ],
  "remove": [], "landforms": [] }
```

2. Check it: `node tools/mythos/fort-fold.mjs change.json --dry`. If any part breaks a rule the whole file is refused, and it says which part.
3. Fold it in: the same command without `--dry`. It writes `world/world.json` and repacks the files the game loads.
4. `python3 pillars/mythos/fort/world/validate_world.py` must say VALID, and `node --test proofs/unit/mythos-fort.test.mjs` must pass.
5. Open a pull request. No repository access: put the change file in the Mythos Drive inbox and Claude folds it in.

Rules the checker holds: the 86 types in `js/pieces.js`; levels 1 to 5; rotation 0 to 3; one piece to a tile, except that a big building may cover soft ground, walls stack
one block per level with no gaps, and one `stairs` may stand on a wall; unique ids; nothing outside your plot; terrain is raised or lowered only through your own `landforms`.

**True scale (22 Dec 2026).** One tile is the ground of one small house. A bigger building covers more tiles, counted across its front and
then front to back; anything not listed stands on one tile:

| Tiles | Buildings |
|---|---|
| 7 x 7 | keep |
| 5 x 5 | theater |
| 5 x 4 | townhall |
| 4 x 3 | barracks, range |
| 3 x 3 | manor, mine, market, library, embassy, bathhouse, observatory, lighthouse, eldertree, orrery |
| 3 x 2 | lumber, greenhouse, stable, chapel, warehouse, brewery, school, bank |
| 2 x 2 | inn, windmill, watermill, forge, granary, clocktower, workshop, tavern, healer, shrine, fountain |

Its `x, y` is the middle tile (for an even size, the one left of or above the middle). `rotation` is the way its front faces: 0 south (y grows),
1 east, 2 north, 3 west; turned sideways, width and depth swap. The fold writes the ground it covers as `foot: [tiles left of x, tiles above y,
width, depth, facing]`, so you may leave `foot` out of a new block. It may cover grass, gardens, crops, plazas, trees and hedges, which stay in
the world underneath it. It may not cover a street, a wall, water, a small prop or another building. Leave a street in front and a gap beside it.
A **house**, a **cottage** or a **townhouse** may be any size and shape: give its `foot` a sixth value, the plan: rows of digits from north to south, a digit for the floors on each tile and 0 where
nothing stands. `foot: [0, 0, 3, 2, 0, "221/100"]` is three tiles along the north with a wing at the south-west, two floors on the first two. At most 6 by 6, 24 tiles and
3 floors, all in one piece, no empty edge, and the block's own tile must be part of it. Without a foot it is one tile, with one floor, or two for a townhouse. Rotation is only the side the door is on.
A big building without `foot` is refused (22 Dec, Joseph: "you don't need to hold a single tile placeholder"). `tools/mythos/grow-towns.mjs --clear` grew the
last 16 that could take their neighbours' ground and took out the other 233; the ground they left is free, so a town can be filled in again at true scale.

Walls join their neighbours in all eight directions and are eased into a curve or a straight slant, so lay the tiles of the line you
mean and it will look like that line (`js/walls.js`; `ringTiles`, `lineTiles` and `squareTiles` there give you the tiles). A right angle
stays sharp when both arms run on straight. `stairs` on the ground climb to the wall in front of them, and a line of them is one gentle
flight. `stairs` on a wall tile climb to the higher wall beside it: level 2 to 3, 3 to 4.

Building well: leave space for streets, close the wall and put gates in it, keep most homes humble and the high levels rare.
`tools/mythos/town-claude.mjs` is a worked example that writes a whole town as a change file.

## Where things are

- `world/world.json` is the truth. Never edit `world/index.json` or `world/town-*.json`: `tools/mythos/fort-pack.mjs` writes them, and `--check` fails if they are stale.
- `js/haul.js` who carries what where; `js/goods.js` what a price is in things, and how they lie; `js/bills.js` is written by `tools/fort/bills.mjs` from the models: run it again when a model changes (`--check` in CI terms). `js/realm.js` `lay()` and `raise()` keep the jobs, `js/sites.js` draws them.
- `js/ward.js` the healer's beds and the litters; `js/grades.js` how far each piece can be raised.
- `js/arts.js` what the healers can do and when they do it; `js/glow.js` how it looks: ribbons, motes, light on the ground, herbs, and up to four lights that fall on everything near them (`uSpell` in `js/glsl.js`).
- `js/plan.js` a sized building as a text of tiles; `js/adds.js` what each building can be made bigger with, and what that does; `js/estate.js` how it looks; `js/pets.js` which animals live where.
- `js/storm.js` rain, wet ground, the mirrored town, lightning; `js/show.js` the film of his town.
- `js/still.js` the town is painted once and slid along; only what changed is painted again. `js/turf.js` the ground under it, kept by itself; `js/laid.js` goods that lie still, painted in with it; `js/lighter.js` the same figure or sack with fewer triangles, for when it is small on the screen.
- `js/maker.js` hands the making of models to one or two other threads (`js/maker-worker.js`), so the game never stops for one. Whatever a thread makes must need no page: people's clothes, tools, goods and carts are therefore all listed in `js/wardrobe.js`, not in `js/army.js`. A new model goes in there.
- `js/peace.js` what the camp thinks of him: trust, what he can send, the cart with the white cloth, bread and salt, and good neighbors.
- `js/lair.js` the raiders' camp: where it is, how it grows, what they took; `js/bandits.js` the seven raiders, what stands in the camp at each size and who stands where; `js/hideout.js` the totem and the older tents.
- `js/ventures.js` the caravans he sends: prices, danger, the fight, coming home; `js/dispatch.js` their sheet and card; `js/veterans.js` ranks.
- `js/journeys.js` who sends what and where it is now; `js/caravan.js` how it looks on the road.
- `js/fields.js` the fields' year and soil; `js/crops.js` what grows on them; `js/farmhands.js` who works them and what grazes; `js/beasts.js` the animals.
- `js/setout.js` pegs, cord, lime and the rod with the flag; `js/faces.js` the pictures on the controls, all taken by the engine. Names are in Grenze Gotisch (OFL, `fonts/`).
- `js/sound.js` the land, building and battle; `js/music.js` which recorded piece plays when (`mood`, `PLAYS`). The tracks are 0 A.D.'s, CC BY-SA 3.0: keep `audio/fort/CREDITS.md` and the credit in the sheet when you change them.
- `js/pieces.js` the pieces, `js/models.js` how they look, `js/big.js` the true-size buildings and the parts they are made of (`wing`, `tower`, `arcade`, `yard`), `js/glsl.js` light and materials, `js/land.js` ground and water, `js/scene.js` drawing, `js/walls.js` how a wall runs, `js/ramparts.js` walls, stairs, gates and towers, `js/sound.js` sound, `js/store.js` saving, `js/main.js` the screen.
- `world/terrain.bin.gz` is baked by `tools/mythos/bake-terrain.sh`. It takes the ground inside every plot from the old island, tile for tile, so changing the country never moves a town. The surfaces and trees are photographs: see [CREDITS](art/CREDITS.md). Everything else is made in code. `?look=old` shows the drawn surfaces used until 22 Dec 2026, for comparing.
- `js/photo.js` loads the photographs: `art/surfaces.webp` (32 surfaces' colour), `art/relief.webp` (their slope and height), `art/trees-n.webp` and `art/trees-c.webp` (16 trees and shrubs).
- A part laid many times (vines, walls, fences) must stay at or under 400 triangles up close. A test holds it.

- **Being built is not something a model has to know about.** `js/crafted.js` is the same kit, listening: it breaks what a model draws into stones, boards, woven sticks and clay, rafters, laths and courses, in the order a crew would work. Draw a new building with the kit in `js/build.js`, give it a price, and builders can raise it, upgrade it and take it down. Homes that can be dragged to size name their own parts (`js/homes.js`). `js/site.js` gives every part its moment and every builder his place; `js/sites.js` draws it. Test: `proofs/unit/mythos-fort-builders.test.mjs`.

## Joseph's realm: stores, soldiers and raids

Only Joseph's town has these; the AI towns are for looking at and are never charged, raided or fought. Nothing here goes into `world.json`.
The rules are in `js/realm.js` (no drawing in it, tested in `proofs/unit/mythos-fort-realm.test.mjs`): `COST`, `MAKES`, `BEDS`, `HOLDS`, the soldiers `U`, who `TRAINS` whom, and the `GOALS`. `js/army.js` draws the soldiers and runs the Army panel. `js/routes.js` says where wagons and ships are at any moment (no drawing) and `js/traffic.js` draws them; they are for the eye and carry nothing. `js/villagers.js` keeps who lives in his town (names, families, homes, trades, needs; no drawing) and `js/townsfolk.js` shows them when he taps one. `js/crowd.js` puts people to work in every town seen close and gives each figure in his town one of those people, and `js/camp.js` is the settlers' camp at the crossroads until Joseph's first home stands (drawn only: no block, nothing saved). `js/errands.js` sends Joseph's own people from each place of work to the nearest store with a load, and from the homes to the market, the well and the tavern: the ways are worked out once each time he builds, and what the stores gain is still counted in `realm.js`. The Next line under the stores picks the right piece and a place for it (`NEXT` in `js/main.js`). A group stands as a block, a line, a wedge or a ring (`ranks` in `js/realm.js`), or on the line Joseph draws by holding a finger on the ground, and can patrol there and back (`patrol` in `js/realm.js`). The plan for what comes next is `docs/FORT-PLAN.md`. A new piece type needs a price in `COST`, or it is free. What a level is worth is `MORE`, `ROOM` and `LODGE`; `facts(type, level)` puts it in words for the card and is tested against what the town really gets, so change both together. `GUNS` shoot by themselves. A building turns only while it is being placed; taking one down saves `SCRAP`. `works` holds what the builders are at, by block id; until a job is done `census` counts only what stood before. `js/site.js` turns the old and the new house into one list of parts with a moment each, and says where every builder is at any second; `js/sites.js` draws it. Tests set `R.instant` so that a building simply stands; `?crew=1` on a `?keep=1` page turns the builders on.
Raiders take from the stores and force gates; no rule may ever remove one of his pieces. His save is `prometheus.mythos.fort.realm.v1` on his device, apart from his building.

## Where Joseph's building is saved

- On the device he is using, the moment a piece lands: `prometheus.mythos.fort.v1`, only what differs from the shared world, with a second copy in IndexedDB that also keeps a copy a day.
- Until he turns on sync, each device keeps its own fort. With sync (`js/cloud.js`), the fort is one file in his private repository `jpavia10/fort-saves`, saved a few seconds after he builds and looked for when the Fort opens; when both devices changed, he picks. The key is his own, opens only that repository, is typed on each device and stays in that browser: never in the page, a link, a backup or this repository. `js/carry.js` puts the whole fort (buildings, stores, soldiers) in a link or small file he sends himself; opening it on the other device asks first, then sets that device's fort aside so it can be brought back.
- The Hub's "Back up everything" includes it, and the Fort's own Save sheet makes a backup file.
- The shared world gets it when he taps **Send to the shared world** and the change is folded in with `fort-fold.mjs`. Until then the AIs cannot see it, and the game says so. The page holds no key of ours and writes nowhere but his own private save.
