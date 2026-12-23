# The Fort: the plan and where it stands (22 Dec 2026)

A living world that runs alongside Joseph's own life. About the year 1300: he is Lord Joseph, over a league of towns built by his AIs; a distant emperor is over him. He plays on a PC and a phone, as much or as little as he likes. His words are on the State Board (`t-fort-roadmap`, `t-fort-food`, `t-fort-tribute`, `t-fort-sync`); where this page and his words differ, his words win.

## Rules he has set
- Dead is dead, for soldiers and heroes. No hospital, no revival. Lord Joseph alone is invincible.
- The AIs never fight each other. They work together, pay him tribute, and build within a budget that grows.
- An ambitious resource network, shown simply: totals on top, the breakdown on hover or tap, variety shown by the look of the icon.
- No chores and no waiting timers. The world goes on while he is away; only small troubles happen then, never battles or deaths.
- One game year is one real week. Mostly real, with rare legends.
- Nothing ever removes a piece he placed. No key in the page, the repo or a backup. Tell him if the browser becomes the limit.

## Progress (Claude's estimates)
| Part | Done | There now | Still to do |
|---|---|---|---|
| Foundation: land, building, true scale, first economy, raids | 100% | live | |
| 1a Sync between devices | 20% | send a fort by link; private repo `fort-saves` | a key per device, save and load, ask when both changed |
| 1b Army controls | 65% | groups, formations, drawn lines, patrol, health | guard and attack orders, stats card, upgrade tree |
| 2 Farms, food, animals | 5% | one-tile fields, mills, docks | plots, crops, 5 stages, fallow soil, granary by kind, hunting, fishing hut, animals |
| 3 Journeys: tribute, tax, escorts, trader; crafting | 10% | wagons and ships as scenery, a market | everything below |
| 4 Merging, decorations | 5% | adaptive walls, roads, rivers | two, L, 2x2 up to 3x3; braziers, plants, props, wall decor |
| 5 Heroes and town budgets | 0% | designs agreed for Sebastian | all |
| 6 Shared Wonder, research, expeditions, the great battle | 0% | | all |
| 7 Weather, puddles, better light | 10% | hours, seasons, cloud shadow | rain, wet ground, reflections |

Whole vision: about 30%.

## Order for the morning
1. **Sync.** `js/carry.js` already packs, checks and swaps a whole fort: reuse `pack`, `unpack`, `take`. Add `js/cloud.js`: GitHub contents API on `jpavia10/fort-saves`, one file `fort.txt`, the file's `sha` as the stale-write guard. Key: fine-grained, that repo only, contents read and write, pasted into the Save sheet, kept under its own storage name that `backupAll` and every export must leave out (test it). Load on open, save 20 s after the last change and on hide. If both sides changed, show both and ask; keep the other with `BEFORE`.
2. **Army.** Orders on `m`: `hold` (don't chase), `guard` (stay by a building or a person), `charge` (already `foe`). A stats card. Upgrades at the barracks, range and stable: a tree in `realm.js`, `U` read through one function so a level changes hp, dmg and arm.
3. **Farms.** A plot is one block with a `foot` and a `crop`; growth comes from the clock, not a saved counter. Stages 0 to 4 drawn in `L.growFields`. Old one-tile fields keep working. `res.food` becomes a total over `res.larder` by kind.
4. **Journeys.** One record for tribute, tax, escort, trader and expedition: `{ id, kind, from, to, by: road|ship|beyond, cargo, carts, folk, guards, left, back, danger, reward }`. Where it is comes from the clock (as in `routes.js`), so it goes on while he is away. His picture of it: the goods are loaded onto carts, driven to the quay, unloaded onto a ship; or the road leads off the map into fog. Needs a harbour on the south coast and a fog edge where roads leave the land.
5. Then merging, decorations, heroes, the Wonder, weather.

Each round ships on its own, is played, and only then the next.
