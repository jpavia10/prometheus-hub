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
| 1a Sync between devices | 90% | `js/cloud.js`: a key per device, saves by itself, asks when both changed | the first real save with Joseph's own key |
| 1b Army controls | 92% | the raiders' camp to find and take, with what they stole in it (`js/lair.js`, `js/hideout.js`); an attack order, all at one pace, that fights whoever it meets; ranks for soldiers who live through fights; groups, formations, drawn lines, patrol; twelve kinds of soldier, one more at each barracks level; numbers on the card; towers that shoot; the wounded go or are carried to a healer's house and mend there (`js/ward.js`); two healers who go with the army, four arts (`js/arts.js`, `js/glow.js`) | guarding a place, upgrade tree |
| 2 Farms, food, animals | 78% | fields with seven crops, five stages, soil that tires, rotation (`js/fields.js`, `js/crops.js`, `js/farmhands.js`); food by kind; new animals (`js/beasts.js`); horses, hens, dogs, cats and one raccoon about town (`js/pets.js`); a granary that shows its food | hunting, a fishing hut |
| 3 Journeys: tribute, tax, escorts, trader; crafting | 60% | his own caravans to sell, buy, or help a town grow (`js/ventures.js`, `js/dispatch.js`), with danger and optional guards who learn from it (`js/veterans.js`); tribute: caravans from every town that has built something, on the real roads, by the clock, unloaded and carried in (`js/journeys.js`, `js/caravan.js`); wagons and ships as scenery; a market | tax up to the emperor, by ship; the trader who comes to him; envoys and expeditions; crafting |
| 1d People by name | 50% | everyone in his town is somebody: name, age, family, home, trade, health, needs; tap, follow, list, chronicle (`js/villagers.js`, `js/townsfolk.js`); a soldier is the villager who trained | dying of hunger or age, with warning and never while away; children who grow into work; arriving by road where he can see it |
| 1c Sizing buildings, builders | 97% | every building takes wings, open ground and floors under it (`js/adds.js`, `js/estate.js`); houses, cottages and townhouses drag to any size, with shapes by name (L, T, U, Z, cross, court), one to three floors (`js/plan.js`, `js/homes.js`, `js/sizing.js`); every building is raised, changed, moved and taken down by builders (`js/site.js`, `js/sites.js`, jobs in `js/realm.js`), stone by stone and board by board whatever it is (`js/crafted.js`) | the manor and the inn dragged to size; joints where a building meets its neighbour. **Now.** |
| 1e Everything is carried | 95% | what is built, changed or taken down, and what is made, goes piece by piece on people and carts and counts on arrival; stores show what is in them; first in line, set aside, how many builders (`js/haul.js`, `js/goods.js`) | a sawmill |
| 1f Levels, music, sound | 95% | every piece has as many levels as it needs, walls and palisades too (`js/grades.js`); 17 recorded tunes, recorded sounds | what Joseph says doesn't fit |
| 1g The controls | 85% | set out with pegs, cord and lime; pictures of the real models; prices as stacks (`js/setout.js`, `js/faces.js`) | the villagers' faces and the towns' sheets |
| 4 Decorations | 5% | adaptive walls, roads, rivers | two, L, 2x2 up to 3x3; braziers, plants, props, wall decor |
| 5 Heroes and town budgets | 40% | Sebastian, Sylade and Prometheus in his town | a hero for each AI town, their budgets |
| 6 Shared Wonder, research, expeditions, the great battle | 0% | | all |
| 7 Weather, puddles, better light | 75% | hours, seasons, cloud shadow; rain, storms, wet ground with the town mirrored in it, lightning, thunder (`js/storm.js`); Show my town (`js/show.js`) | what weather does to people, fields and roads |

Whole vision: about 60%.

## Next: sizing buildings, with builders (Joseph, 23 Dec, moved to the front: "that's what I want to play with")
- **Drag to size** in place of merging: length, depth and height, and pulling out part of a wall makes a wing (L, T, U). "It can't just be dragged out and stretched. It needs to add detail and feel like leveling up when you're spending more and more to make it bigger." Homes first. (The House, the Cottage and the Townhouse: arrows on its sides and its roof, a tap on one part of it to pull only that part.)
- **Turning:** only while placing. Once it stands, take it down to turn it. (Live.)
- **Builders do the work.** (Live: two builders, two more for each workshop level; jobs queue; they go on while he is away but the last step waits for him.) A new building is an outline until a builder walks over and raises it. It takes time, and he can watch it.
- **Moving:** (live) an outline appears at the new spot at once. The old building stays and keeps working until a builder reaches it, takes it down piece by piece, walks to the outline and builds it there. One tile over, both are seen through each other. It can be called off until the builder starts. Materials and level are kept (Claude's reading; Joseph has not objected).
- **Taking down** (live) is dismantled the same way, and only part of the material is saved: stone half, iron two fifths, wood three tenths.
- "The construction and deconstruction animations have to be legit ... I want that to be extraordinary." So no effect is ever laid over a finished building: new kinds of building join by being made of parts in `homes.js` style.

## Then: people (Joseph, 23 Dec: "how do I know anything about these people?")
Tap any villager: name, age, home, work, family, health, happiness, needs. Live since 23 Dec 2026; the number still comes from beds. Claude's proposals, put to him and not yet answered: people arrive by road or are born instead of filling a house at once; a soldier is a villager who was trained; hunger and sickness can kill, with warning and never while he is away; raiders damage buildings, never destroy them, and have a camp he can burn; each life goes in the town's chronicle.

## After that
1. **Sync** (done 23 Dec; kept for reference). `js/carry.js` already packs, checks and swaps a whole fort: reuse `pack`, `unpack`, `take`. Add `js/cloud.js`: GitHub contents API on `jpavia10/fort-saves`, one file `fort.txt`, the file's `sha` as the stale-write guard. Key: fine-grained, that repo only, contents read and write, pasted into the Save sheet, kept under its own storage name that `backupAll` and every export must leave out (test it). Load on open, save 20 s after the last change and on hide. If both sides changed, show both and ask; keep the other with `BEFORE`.
2. **Army.** Orders on `m`: `hold` (don't chase), `guard` (stay by a building or a person), `charge` (already `foe`). A stats card. Upgrades at the barracks, range and stable: a tree in `realm.js`, `U` read through one function so a level changes hp, dmg and arm.
3. **Farms.** A plot is one block with a `foot` and a `crop`; growth comes from the clock, not a saved counter. Stages 0 to 4 drawn in `L.growFields`. Old one-tile fields keep working. `res.food` becomes a total over `res.larder` by kind.
4. **Escorts** (Joseph, 23 Dec): "[they] aren't mandatory, but if you're sending out 10,000 gold, maybe you'll want to add them, because something could happen. But generally speaking, I'm sending 100 wood, low risk, so probably I'm not going to send one with that. But there needs to be some sort of incentive." So: danger grows with what a load is worth and falls with who guards it; small loads travel alone. **Built 23 Dec** (`js/ventures.js`): the chance follows the worth in gold (100 wood under 1 in 200, 700 gold about 6 in 10, 10,000 about 9 in 10), each guard makes them think better of it, and a road where they were beaten is quiet for two days. Unguarded, a third is taken, never all. The incentive: guards who win bring back the bandits' iron and gold, gain ranks (Seasoned, Veteran, Champion: harder to bring down, harder hitting; raids count too), and that town's tribute is a tenth bigger while its road is quiet. Nobody dies on the road; the hurt come home to the healer.
4. **Journeys.** One record for tribute, tax, escort, trader and expedition: `{ id, kind, from, to, by: road|ship|beyond, cargo, carts, folk, guards, left, back, danger, reward }`. Where it is comes from the clock (as in `routes.js`), so it goes on while he is away. His picture of it: the goods are loaded onto carts, driven to the quay, unloaded onto a ship; or the road leads off the map into fog. Needs a harbour on the south coast and a fog edge where roads leave the land.
5. Then decorations, heroes, the Wonder, weather.

Each round ships on its own, is played, and only then the next.
