/* Buildings that say themselves how they are put up, piece by piece, as the homes do (Joseph, 31 Dec 2026: "If its more resources and more realistic its ok to change all buildings").
   Any other building is taken apart by crafted.js, which can only guess from the finished model what was there first.
   A name here ("big_lumberyard": as in MODELS) gives
     draw(B, level, site)   the same function that MODELS calls for the finished building. On a site B.part is there, and every piece is told to it: B.part(stage, key, how, { w, lift, row, run, at, ang, until, spell }) before it and B.part(-1) after it (cruck.js, tools().part does both).
                            stage: its place in STAGES (homes.js); key: 10 for a storey, 100 for a wing; how: the way it moves (site.js, HOW); at: [x, z] of the wall it belongs to; until: the stage at which it is gone again (a trench)
     feet(level)            the edges along which people stand and the scaffold goes: [{ x, z, a, b, len }], (a, b) which way is out
     straw(level)           is its roof of straw
     late                   how much of the whole work is done from the roof on, if it is more than a fifth: a roof, and after it a porch, a fence, a yard
     craft                  what the card says while they are at a stage: { frame: "Rearing the frames", ... }. What is not there is called as in a home (foreman.js)
   All of it in the building's own frame, its front to +z, its middle at 0, 0. site.js turns it */
export const MADE = {
  /* a building with a file of its own puts itself in here: big_warehouse and big_warehouseyard (storehouse.js), big_barracks (muster.js) */
};
export const madeOf = (key) => { const [name, l] = (key || "").split(":"), m = MADE[name]; return m ? { ...m, level: +l || 1 } : null; };
