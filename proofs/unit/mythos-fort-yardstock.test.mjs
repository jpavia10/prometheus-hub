/* What waits at a workshop is there to be counted (Joseph, 26 and 30 Dec 2026): one piece for one, inside stakes, and a full yard is one where the work stops. js/yardstock.js */
import test from "node:test";
import assert from "node:assert/strict";
import { RIGS, rig } from "../../pillars/mythos/fort/js/traffic.js";
await import("../../pillars/mythos/fort/js/army.js");
import { setOut, planOf, slot, pack, reliefOf, placeOn, loose, lot } from "../../pillars/mythos/fort/js/yardstock.js";
import { WIDE, HIGH, DEEP, SOLE } from "../../pillars/mythos/fort/js/yardkit.js";
import { PILE, FULL } from "../../pillars/mythos/fort/js/production.js";
import { USE, WARES } from "../../pillars/mythos/fort/js/goods.js";
import { dockCount, dockHeap, DOCK } from "../../pillars/mythos/fort/js/quarrykit.js";

const LOOSE = ["logs", "beams", "planks", "firewood", "stone", "iron", "brick", "ashlar", "ore", "coal"], of = (S, g) => S.filter((q) => q[0] === g);
const inside = (S, room, over = 0) => { for (const [g, k, u, h, v] of S) { assert.ok(Math.abs(u) <= WIDE[room] / 2 + over, `${g} ${k} is ${u} across`); assert.ok(Math.abs(v) <= DEEP / 2 + 1e-6, `${g} ${k} is ${v} in`); assert.ok(h >= SOLE - 1e-9 && h < SOLE + HIGH, `${g} ${k} is ${h} up`); } };

test("a beam is a beam: as many are drawn as there are, and no two in one place", () => {
  for (const room of [PILE, FULL]) for (const g of LOOSE) for (const n of [0, 1, 7, 70, 133, room - 1, room]) {
    const S = setOut({ [g]: n }, room); assert.equal(S.length, n, `${g} ${n}`); assert.equal(new Set(S.map((q) => q.slice(2, 5).map((x) => x.toFixed(4)).join())).size, n, `${g} ${n}`); inside(S, room);
  }
  assert.equal(setOut({ beams: 12.8 }, FULL).length, 12, "a beam that is not finished is not there yet");
});
test("full to the stakes is full, half is half, and nothing is nothing", () => {
  for (const room of [PILE, FULL]) for (const g of LOOSE) {
    const p = planOf(g, room), all = setOut({ [g]: room }, room), top = Math.max(...all.map((q) => q[3])) + p.rise - SOLE, across = Math.max(...all.map((q) => q[2])) - Math.min(...all.map((q) => q[2])) + p.pitch;
    assert.ok(top > HIGH * .80 && top <= HIGH + 1e-6, `${g}: ${top} of ${HIGH}`); assert.ok(across > (WIDE[room] - .03) * .80, `${g}: ${across}`);
    const half = setOut({ [g]: room / 2 }, room), wide = Math.max(...half.map((q) => q[2])) + WIDE[room] / 2; assert.ok(wide > WIDE[room] * .35 && wide < WIDE[room] * .80, `${g} half full reaches ${wide}`);
  }
  assert.deepEqual(setOut({}, FULL), []);
});
test("what is brought in never moves what lies there already", () => {
  for (const g of ["logs", "stone", "brick"]) { const p = planOf(g, PILE), at = (k) => slot(p, k).join(); const once = Array.from({ length: PILE }, (_, k) => at(k)); for (const n of [30, 200, 419]) assert.deepEqual(setOut({ [g]: n }, PILE).map((q) => q.slice(1, 5)), setOut({ [g]: PILE }, PILE).slice(0, n).map((q) => q.slice(1, 5))); assert.equal(new Set(once).size, PILE); }
  /* and nothing hangs in the air: under every piece there is another, or the ground */
  for (const g of LOOSE) for (const n of [55, 131, 260]) { const p = planOf(g, FULL), has = new Set(Array.from({ length: n }, (_, k) => slot(p, k).join())); for (const q of has) { const [c, h, r] = q.split(",").map(Number); assert.ok(!h || has.has([c, h - 1, r].join()), `${g} ${q}`); } }
});
test("two kinds share a yard from its two ends and never run into each other", () => {
  for (const a of [1, 13, 95, 130, 150, 247, 259]) { const S = setOut({ beams: a, planks: FULL - a }, FULL), B = of(S, "beams"), P = of(S, "planks"); assert.equal(B.length, a); assert.equal(P.length, FULL - a); inside(S, FULL); assert.ok(Math.min(...P.map((q) => q[2] - .0151)) - Math.max(...B.map((q) => q[2] + .0099)) > -.004, `${a} beams`); }
});
test("sacks and casks lie in tens, stand on one another, and flat things go in crates", () => {
  const box = (g) => (g === "tools" ? [.10, .02, .12] : [.08, .09, .08]);
  const S = setOut({ food: 95, tools: 41 }, FULL, box); assert.equal(of(S, "food").length, 10); assert.equal(of(S, "tools").length, 5, "one of them is not full"); assert.equal(of(S, "crate").length, 5); inside(S, FULL);
  const full = setOut({ food: FULL }, FULL, box); assert.equal(full.length, FULL / lot("food")); assert.ok(Math.max(...full.map((q) => q[3])) > SOLE + HIGH * .55);
  for (const g of LOOSE) assert.ok(loose(g)); assert.ok(!loose("tools"));
});
test("everything a workshop can make has a model to lie there with", () => {
  for (const g of LOOSE) assert.ok(RIGS[planOf(g, FULL).kit], g); for (const s of ["_oak", "_pine", "_ash", "_yew", "_birch"]) { assert.ok(RIGS["ys_log" + s]); assert.ok(RIGS["ys_pole" + s]); }
  for (const g of USE) if (!loose(g)) assert.ok(RIGS["p_" + g], `p_${g}`); void WARES; for (const k of ["ys_crate", "ys_cord", "ys_yard" + PILE, "ys_yard" + FULL]) assert.ok(rig(k).idx.length > 0);
  /* four hundred of them have to be cheap */ for (const k of ["ys_log", "ys_pole", "ys_beam", "ys_plank", "ys_billet", "ys_brick", "p_stone"]) assert.ok(rig(k).idx.length / 3 <= 28, `${k}: ${rig(k).idx.length / 3}`);
});
test("a yard finds open ground on its own lot, where it can be seen, or says there is none", () => {
  /* a lot of 3 by 2 with a tall house along its back */ const box = (x0, x1, z0, z1, h) => { const P = [], I = []; for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) for (const y of [0, h]) P.push(x, y, z); for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0]]) I.push(a * 2, b * 2, a * 2 + 1, b * 2, b * 2 + 1, a * 2 + 1); I.push(1, 3, 5, 1, 5, 7); return [P, I]; };
  const [P, I] = box(-1.4, 1.4, -.95, -.10, .6), R = reliefOf(P, I, 3, 2), at = placeOn(R, .62, .62); assert.ok(at); assert.ok(at[1] - .31 >= -.10 - .05, "not in the house"); assert.ok(at[1] > .3, "in front of it");
  const [p2, i2] = box(-1.45, 1.45, -.95, .95, .6); assert.equal(placeOn(reliefOf(p2, i2, 3, 2), .62, .62), null);
  /* paving is not in the way */ const [p3, i3] = box(-1.45, 1.45, -.95, .95, .02); assert.ok(placeOn(reliefOf(p3, i3, 3, 2), .62, .62));
  assert.deepEqual(pack([.1, .1, .1], 8, .2, .2, .2, 1), { c: 2, l: 2, r: 2, k: 1 });
});
test("the quarry's dock holds every block, and is full when the yard is, also where a pit has several yards", () => {
  const site = (n, stone) => ({ cells: [1, 2], grade: 1, route: [], transport: 1, dock: { x: 10, y: 10, dockYaw: 0 }, yards: Array.from({ length: n }, (_, i) => ({ capacity: PILE, goods: { stone: i ? 0 : stone } })) });
  const lay = (s) => { const out = []; dockHeap({ heap: (id, sig, f) => f((...a) => a[0] === "p_stone" && out.push(a)) }, { heightAt: () => 0 }, s, () => true); return out; }, top = (L) => Math.max(...L.map((q) => q[2])) + DOCK.rise;
  for (const n of [0, 1, 17, 190, 420]) assert.equal(dockCount(site(1, n)), n);
  for (const n of [1, 17, 190]) assert.equal(lay(site(1, n)).length, n); for (const n of [1, 420, 840]) assert.equal(lay(site(2, n)).length, n); assert.equal(lay(site(3, 1260)).length, 1260);
  for (const s of [site(1, 420), site(2, 840)]) { const L = lay(s); assert.ok(top(L) > .24 && top(L) < .30, `it reaches the rail: ${top(L)}`); assert.equal(new Set(L.map((q) => q.slice(1, 4).map((x) => x.toFixed(4)).join())).size, L.length); assert.ok(L.every((q) => Math.abs(q[1] - 10.5) < .5 && Math.abs(q[3] - 10.5) < .5), "on its own tile"); }
  assert.ok(top(lay(site(2, 420))) > .24, "half of a wide one is one full side");
});
