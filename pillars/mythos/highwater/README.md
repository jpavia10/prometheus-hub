<!-- doc-status: current; normative: yes -->
# Highwater (Mythos)

A valley under a waterfall, 350 meters across: sea and beach in the south, forest in the northwest, mountains and falls in the north, a
river through the middle. You land with eight people and what the boat carried. Everything else is gathered, built, trained and held.
Live at `/pillars/mythos/highwater/`. Joseph's brief: 21 December 2026.

The Fort is a separate place and is untouched: nobody's town was moved or wiped.

## How it plays

- **Five things to gather**: wood, stone, food, iron, gold. People fell real trees, dig at real rocks and carry it home; what can't be
  stored is lost. Nobody can be locked out: people at the hall always find branches and berries.
- **The river** cuts the valley in two. A bridge, drawn from bank to bank, opens the far side: iron, stone, berries, and a raider camp that
  can then come across too.
- **Settlers come by ship.** When there's a bed and enough to eat, a trader sails in from the open sea, runs its bow onto the sand, and they
  walk up to the hall. It brings three to five at a time and is gone again in a minute.
- **Buildings can be moved.** Tap one, then Move. It's free, and whoever works there follows. Walls, bridges and stairs are taken down instead.
- **Seasons** turn every three days (a day is ten minutes at normal speed). Fields rest in winter.
- **Soldiers** train at the barracks, range, stable and mage's tower. Each one is chosen with a tap, or together with a box, and sent
  anywhere, alike or mixed. Five colored groups. Mages have fire from the sky and a light that heals.
- **Walls can be manned.** A flight of stairs goes against any plain length of stone wall. Choose soldiers and tap the wall: they climb,
  walk along the top through towers and over gates, and take a place each. Archers and mages reach further from up there, everyone else
  throws stones, and the parapet stops almost half of what's shot at them. Raiders can't reach them, so they break the wall, and people
  fall with it. Horses stay below.
- **Raiders** hold three camps and come every few days. They can be turned off under More. Once a camp is
  cleared some raids come by sea, and once all three are, every one does: dark sails on the horizon first, then up to twenty-two ashore
  on the west beach. Their ships wait for them.
- **Sixteen goals** teach it in order and pay a little. They can be ignored.
- **The view turns.** Twist two fingers, or tap the compass for a quarter turn. Pinch, twist and tilt don't get in each other's way.
- **Scale**: a tile is two meters. A person is 1.8 m, a house 6 m, a stable 12 by 8.

It's saved on the device (`prometheus.mythos.highwater.v1`), the Hub's backup includes it, and "Save a copy" gives a file. While the page
is closed people keep working more slowly and nobody attacks.

## Where things are

| File | What it holds |
|---|---|
| `js/rules.js` | Every cost, building, soldier, goal and camp. Change the game here. |
| `js/sim.js` | What happens ten times a second. No drawing, so it runs in tests. |
| `js/land.js`, `world/` | The valley: heights, water, woods, where you can walk. Made by `tools/mythos/highwater/bake.sh`. |
| `js/models.js`, `js/mesh.js`, `js/people.js`, `js/flora.js` | Buildings, people, animals and trees, all built in code. |
| `js/draw.js`, `js/gl.js`, `js/sky.js`, `js/fx.js` | The picture: sun shadows, water, falls, grass, smoke, fire, weather. |
| `js/walls.js` | How a drawn wall bends and joins (the same rules as the Fort's). |
| `js/heights.js` | Stairs, the walk along the top of a wall, and who can stand there. |
| `js/main.js` | The screen and the finger. |

Checks: `proofs/unit/mythos-highwater.test.mjs` plays the rules without a screen; `HIGHWATER-1` in `proofs/run.py` plays by touch from
Mythos's own door.

`?perf` shows how long a frame takes. The page lowers its own resolution when a phone can't keep up.
