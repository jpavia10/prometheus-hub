/* The settlers who came with Joseph: until the first home stands they wait in tents beside the crossroads. Drawn only: no block, nothing saved,
   nothing in the world file, and gone from the moment a home stands or anything is built on their ground. */
export const AT = [2504.6, 2502.6], ROOM = 4;
const PI = Math.PI, HOMES = new Set(["house", "cottage", "townhouse", "roundhouse", "manor", "keep", "inn"]);
export const camped = (blocks) => !blocks.some((b) => HOMES.has(b.type) || Math.abs(b.x + .5 - AT[0]) < ROOM && Math.abs(b.y + .5 - AT[1]) < ROOM);
/* what stands there: piece, x and y from the fire, the way it faces, size */
export const THINGS = [["campfire:3", 0, 0, .3, 1.15], ["tent:2", -1.35, -1.15, .85, 1.15], ["tent:3", .35, -1.75, .1, 1.1], ["tent:1", 1.85, -.8, -.15, 1.1], ["tent:1", -2.35, .35, 1.5, 1], ["cart:3", 1.9, .65, .9, 1], ["cart:2", -1.35, 1.75, 2.3, 1], ["haystack:1", 2.55, 2.0, 0, .62], ["banner:2", -.55, -.95, .5, 1], ["torch:1", 1.1, -1.25, 0, .8], ["torch:1", -1.8, -.2, 0, .8]];
export const WAGONS = [[-.35, 2.45, 1.25], [2.75, -1.75, -.35]];
export const HORSES = [[2.15, 1.75, .7], [2.35, 2.45, 1.9], [3.05, 2.35, -1.6], [-2.35, 1.55, .4]];
/* who is there: x, y, facing, what they do (as in crowd.js), who, with what, size */
const sit = (a, who, act = 10) => [Math.sin(a) * .47, Math.cos(a) * .47, a + PI, act, who];
export const FOLK = [sit(.5, "man"), sit(1.35, "bearded"), sit(2.5, "woman"), sit(-1.9, "farmer"), sit(-.6, "woman", 0), sit(3.6, "man", 11), [-1.55, 1.2, 1.1, 3, "man", ["axe"]], [1.5, .25, 1.9, 5, "bearded"], [1.85, 1.95, 1.3, 0, "farmer", ["staff"]], [-.75, -.65, .2, 0, "spear", ["spearg"]], [.75, -1.15, -.9, 0, "woman"], [.6, -1.3, 2.2, 11, "mage"], [-.75, .75, .6, 0, "woman"], [-.62, .92, 2.9, 11, "man", null, .64], [-.42, .84, -2.0, 11, "woman", null, .6]];
/* and four who go to the trees and back, with a log on the way home */
export const WALKS = [[1.1, .9, 4.6, 4.9, .11], [-.7, 1.1, -3.9, 5.2, .43], [-2.2, -.6, -6.1, -2.2, .72], [.3, 1.2, 1.4, 6.4, .9]];
