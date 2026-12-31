/* Millwright's layout in local tile units. +z is the working face.
   Only Trades advances a cut. No wall time, randomness or writes to the save. */
import { coreOf } from "./plan.js";
import { FLOOR } from "./homes.js";
import { FOOT } from "./pieces.js";

const TAU = 2 * Math.PI;
const unit = x => Math.min(1, Math.max(0, x));
const smooth = x => unit(x) ** 2 * (3 - 2 * unit(x));
export const DRIVE = {
  wheel: -.94, idler: -.24, crank: .40, axle: .71,
  teeth: [15, 20, 12], pitch: .02,
  throw: .074, rod: .24, strokes: 10, bed: .29, travel: .86,
  line: .495, // the line of the carriage and the saw, across the plot
};

// Where the pits are, by grade, and how high the trestles stand over them.
export const PITS = l => l < 3 ? [[.02, .52]] : [[-.40, .52], [.74, .52]], DECK = .30;
// Where the logs wait for each saw (their middle), and where its boards go.
export const deckX = l => l > 4 ? [DRIVE.crank + .57] : PITS(l).map(p => p[0]);
export const stageX = l => l > 4 ? [DRIVE.crank - .63] : PITS(l).map(p => p[0]);

// The yard of a sawmill. The model (millhouse.js) and its crew (sawcrew.js)
// both go by this table, and it goes by the plot, the pit and the trestles.
// If the building is ever drawn to another scale, it is changed here only.
export const LOT = {w:FOOT.sawmill[0], d:FOOT.sawmill[1]};
// The log over the pit: middle, height, thickness, half its length, how far the
// saw goes to either side, and how far the planks of the pit reach out.
export const PIT = {v:PITS(1)[0][1], h:DECK+.024, r:.056, half:.46, run:.335, edge:.14};
// The two skids of the log deck, from under the eaves to the trestles: [v, h].
export const SKID = {back:[.012,DECK-.024], front:[PIT.v-.105,DECK-.050], apart:.27, thick:.042};
// Two bearers near the front edge, where the boards are set down.
export const STAGE = {v:LOT.d/2-.20, h:.052, apart:.27};

// The 15-tooth wheel makes eight revolutions to the pinion's ten.
// The even idler starts half a tooth ahead. Pins on the short crank turn
// in the plane of the front guide. The rod between its two pins stays rigid.
export function cutting(run) {
  const d = DRIVE;
  const progress = run && run.T > 0 ? unit(run.t / run.T) : 0;
  const phase = TAU * d.strokes * progress;
  // Pawl only advances the dogs on the return stroke, never under load.
  const turn = progress * d.strokes;
  const feed = (Math.floor(turn) + smooth((turn % 1 - .5) * 2)) / d.strokes;
  return {
    ...train(phase), carriage: d.crank + (.5 - feed) * d.travel,
    feed, biting: !!run && Math.sin(phase) > .12,
  };
}
// Where every wheel, the crank, the rod and the sash are when the pinion has
// turned so far. sawcrew.js lets it run down when the water is shut off.
export function train(phase) {
  const d = DRIVE, [a,b,c] = d.teeth;
  const dx = -d.throw * Math.sin(phase), dy = d.throw * Math.cos(phase);
  const reach = Math.sqrt(d.rod ** 2 - dx ** 2);
  return {
    wheel: phase * c / a, idler: -phase * c / b + Math.PI / b, pinion: phase,
    x: d.crank + dx, y: d.axle + dy, head: d.axle + dy - reach,
    angle: -Math.asin(dx / d.rod), phase,
  };
}

// Use precisely the ground samples, elevation and core of Scene.stand.
// The exit tile of an enlarged workshop can be a long way from its saw.
export function timberOrigin(b, land, allowSmall=false) {
  const f = b.foot;
  if (!f) return null;
  const [i,j,w,d,side,plan] = f;
  const core = plan && coreOf(plan);
  if (plan && (!core || (core.n === 1 && !allowSmall))) return null;
  const x = b.x - i, z = b.y - j;
  let h = -9;
  for (const [u,v] of [[0,0],[1,0],[0,1],[1,1],[.5,.5]])
    h = Math.max(h, land.heightAt(x+.2+u*(w-.4),z+.2+v*(d-.4)));
  return {x:x+(core ? core.i+core.w/2 : w/2), z:z+(core ? core.j+core.d/2 : d/2),
    h:h+(core ? core.up*FLOOR : 0), yaw:(side || 0)*Math.PI/2};
}

export function localRig(T, origin) {
  const {x,z,h,yaw}=origin, c=Math.cos(yaw), s=Math.sin(yaw);
  return (name, u, y, v, angle=0, scale=1, turn=0) => {
    T.push(T.kit(name), [x+c*u+s*v,h+y,z+c*v-s*u,yaw+turn], [0,.44,angle,scale]);
  };
}
