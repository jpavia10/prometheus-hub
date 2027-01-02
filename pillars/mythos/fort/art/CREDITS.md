# The Fort's photographs: sources and licence

Every surface and tree here comes from [Poly Haven](https://polyhaven.com) and is **CC0 1.0** (public domain): free for any use, no credit required. The makers are named anyway.

`surfaces.webp` and `relief.webp` hold the surfaces in this order, eight to a row, made by `tools/mythos/photo/pack.py`: colour with its own shade, then slope and height. `trees-n.webp` and `trees-c.webp` hold sixteen cells, each a scanned tree photographed once at the game's own angle by `tools/mythos/photo/booth.py`.

| # | Surface | By |
|---|---|---|
| 0 | [Castle Brick 01](https://polyhaven.com/a/castle_brick_01) | Rob Tuytel |
| 1 | [Rustic Stone Wall](https://polyhaven.com/a/rustic_stone_wall) | Dimitrios Savva |
| 2 | [Old Stone Wall](https://polyhaven.com/a/old_stone_wall) | Charlotte Baglioni |
| 3 | [Medieval Red Brick](https://polyhaven.com/a/medieval_red_brick) | Rob Tuytel |
| 4 | [Worn Mossy Plasterwall](https://polyhaven.com/a/worn_mossy_plasterwall) | Amal Kumar |
| 5 | [Wall Bricks Plaster](https://polyhaven.com/a/wall_bricks_plaster) | Rob Tuytel |
| 6 | [Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks) | Dimitrios Savva, Rico Cilliers |
| 7 | [Weathered Planks](https://polyhaven.com/a/weathered_planks) | Dario Barresi, Dimitrios Savva |
| 8 | [Wood Trunk Wall](https://polyhaven.com/a/wood_trunk_wall) | Amal Kumar |
| 9 | [Reed Roof 04](https://polyhaven.com/a/reed_roof_04) | Rob Tuytel |
| 10 | [Clay Roof Tiles](https://polyhaven.com/a/clay_roof_tiles) | Amal Kumar |
| 11 | [Roof Tiles 14](https://polyhaven.com/a/roof_tiles_14) | Rob Tuytel |
| 12 | [Roof Slates 02](https://polyhaven.com/a/roof_slates_02) | Rob Tuytel |
| 13 | [Grey Roof Tiles](https://polyhaven.com/a/grey_roof_tiles) | Rob Tuytel |
| 14 | [Cobblestone Floor 04](https://polyhaven.com/a/cobblestone_floor_04) | Rob Tuytel |
| 15 | [Cobblestone Floor 08](https://polyhaven.com/a/cobblestone_floor_08) | Rob Tuytel |
| 16 | [Mossy Cobblestone](https://polyhaven.com/a/mossy_cobblestone) | Sơn Nguyễn |
| 17 | [Monastery Stone Floor](https://polyhaven.com/a/monastery_stone_floor) | Amal Kumar |
| 18 | [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni |
| 19 | [Forest Ground 01](https://polyhaven.com/a/forrest_ground_01) | Rob Tuytel |
| 20 | [Grass Path 2](https://polyhaven.com/a/grass_path_2) | Rob Tuytel |
| 21 | [Dry Mud Field 001](https://polyhaven.com/a/dry_mud_field_001) | Rob Tuytel, Rico Cilliers |
| 22 | [Stony Dirt Path](https://polyhaven.com/a/stony_dirt_path) | eye-candy.xyz |
| 23 | [Coast Sand 01](https://polyhaven.com/a/coast_sand_01) | Rob Tuytel |
| 24 | [Rock Face 03](https://polyhaven.com/a/rock_face_03) | Dario Barresi, Rico Cilliers |
| 25 | [Aerial Rocks 02](https://polyhaven.com/a/aerial_rocks_02) | Rob Tuytel |
| 26 | [Forest Leaves 02](https://polyhaven.com/a/forest_leaves_02) | Rob Tuytel |
| 27 | [Snow 02](https://polyhaven.com/a/snow_02) | Rob Tuytel |
| 28 | [Stone Wall 04](https://polyhaven.com/a/stone_wall_04) | Amal Kumar |
| 29 | [Medieval Wall 01](https://polyhaven.com/a/medieval_wall_01) | Rob Tuytel |
| 30 | [Castle Wall Variation](https://polyhaven.com/a/castle_wall_varriation) | Rob Tuytel |
| 31 | [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock) | Rob Tuytel |

| Tree | By |
|---|---|
| [Island Tree 01](https://polyhaven.com/a/island_tree_01) | Rob Tuytel, Rico Cilliers |
| [Island Tree 02](https://polyhaven.com/a/island_tree_02) | Rob Tuytel, Rico Cilliers |
| [Tree Small 02](https://polyhaven.com/a/tree_small_02) | Rico Cilliers |
| [Fir Sapling Medium](https://polyhaven.com/a/fir_sapling_medium) | Rob Tuytel, Rico Cilliers |
| [Searsia Lucida](https://polyhaven.com/a/searsia_lucida) | James Ray Cock, Jenelle van Heerden |

### Young woodland trees

The branch samples in [saplings.js](../js/saplings.js) were generated offline
with [SeedThree by SkyeShark](https://github.com/SkyeShark/SeedThree/tree/9724261220eea1030db78ad8dcce3031335a1015)
at revision `9724261220eea1030db78ad8dcce3031335a1015` under the
[MIT license](SeedThree-LICENSE.txt). The generator uses the skeleton, growth
and random functions plus the English oak, paper birch and pine parameters.
Fort supplies its own leaves, lighting and seasonal appearance.

To reproduce the branch samples from a local checkout containing that revision,
run `node tools/fort/grow-saplings.mjs /path/to/SeedThree` from the repository
root. No upstream app, textures, WebGPU runtime or network requests are needed
to play.
