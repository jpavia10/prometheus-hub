/* The lumber camp and its woodcutters as they are seen (js/campcrew.js, woodsmen.js). A tree is notched, sawn, limbed, drawn home, rolled to the bench, cut into lengths and carried to the rack, and all the timber that is drawn is all there is */
import test from "node:test";
import assert from "node:assert/strict";
import { RIGS } from "../../pillars/mythos/fort/js/wardrobe.js";
import { Camp, LAND, WAITS, SEATS, high } from "../../pillars/mythos/fort/js/campcrew.js";
import { pursue, team, trail, along, limbed, bared, chopTime, MOUTH, SAWN } from "../../pillars/mythos/fort/js/woodsmen.js";
import { hold, ARM } from "../../pillars/mythos/fort/js/crewkit.js";
import { BENCH, SITE, CAMP } from "../../pillars/mythos/fort/js/bench.js";
import { T_CHOP } from "../../pillars/mythos/fort/js/fellers.js";
import { TREE_VERT, TREE_FRAG, TREE_DEPTH } from "../../pillars/mythos/fort/js/glsl.js";
import { Mesh } from "../../pillars/mythos/fort/js/build.js";

const HZ = 30;
/* a camp with its gangs coming and going; phase(t): "run", "full" or "still" */
function camp(l, secs, every, phase, each) {
  const m = new Camp(l), n = [0, 1, 1, 2, 2, 4][l], gangs = Array.from({ length: n }, (_, i) => ({ k: "c:" + i, st: "drag", t: i * every / n, load: 60, why: "", tree: { k: ["oak", "pine", "ash", "yew"][i] } })); let logs = 90; const came = [];
  for (let i = 0; i < secs * HZ; i++) { const t = i / HZ, now = phase(t); for (const g of gangs) { g.t += 1 / HZ; if (g.st === "drag" && g.t > every && now === "run") Object.assign(g, { st: "stack", t: 0, load: 60 }); else if (g.st === "stack" && g.t > 2.6) { logs += g.load; came.push(t); Object.assign(g, { st: "rest", t: 0, load: 0 }); } else if (g.st === "rest" && g.t > 1.6) { if (now === "run") Object.assign(g, { st: "drag", t: 0, why: "" }); else g.why = "full"; } else if (g.st === "drag" && now !== "run") Object.assign(g, { st: "rest", t: 2, why: "full" }); }
    if (now === "run") logs = Math.max(0, logs - 1.4 * n / HZ); m.dt = i ? 1 / HZ : 0; m.tell({ logs, gangs, pace: now === "still" ? 0 : 1, on: now !== "still" }); m.go(m.dt, 1); each(m, logs, t, now, gangs); } return came.length;
}
test("nobody at the bench leaps, and whatever they hold is within reach", () => {
  for (const l of [1, 2, 3, 4, 5]) { const was = new Map(); camp(l, 220, 34, (t) => (t < 120 ? "run" : t < 170 ? "full" : t < 185 ? "still" : "run"), (m, logs, t) => { for (const w of m.men) { const p = was.get(w); if (p && p.on && w.on) assert.ok(Math.hypot(w.u - p.u, w.v - p.v, w.h - p.h) < .075, `grade ${l}, ${w.role} at ${t.toFixed(1)} s`); was.set(w, { u: w.u, v: w.v, h: w.h, on: w.on }); if ([60, 61, 63].includes(w.act)) { const z = w.ph % 1, y = w.act === 63 ? Math.floor(w.ph / 100) / 200 : Math.floor(w.ph) / 1000; assert.ok(hold(y, z, .262, w.act === 61).arm < ARM + .02, `${w.role} at ${t.toFixed(1)} s`); } } }); }
});
test("the log on the bench grows shorter by every length, and the timber adds up", () => {
  for (const l of [1, 3, 5]) { let last = null, cuts = 0, seen = 0; const n = camp(l, 330, 30, (t) => (t < 130 ? "run" : "full"), (m, logs, t) => { const a = m.aside().logs; assert.ok(a >= -1e-9 && a <= logs + 1e-6, `${a} about, of ${logs}`); seen = Math.max(seen, a); const g = m.log; if (g && last && g === last.g && g.b - g.a < last.d - .05) { cuts++; assert.ok(m.lengths.length, "and the length lies there"); } last = g ? { g, d: g.b - g.a } : null; if (g) assert.ok(g.b <= BENCH.x + .46 && g.a > -SITE.w / 2); if (t > 325) assert.ok(a < 1e-6, "when all is quiet it is all in the rack"); }); assert.ok(n > 2 && cuts > 4 && seen >= 60, `${n} trunks, ${cuts} cuts`); }
});
test("a trunk is rolled from where it was let down to the first free place, and more than three are not kept waiting", () => {
  const m = new Camp(1); for (let i = 0; i < 5; i++) m.arrive(60, "oak", "c:" + i); assert.equal(m.trunks.length, 3); assert.equal(m.trunks.reduce((a, t) => a + t.worth, 0), 300); assert.deepEqual(m.trunks.map((t) => t.to), WAITS); assert.equal(m.trunks[0].v, LAND.v); assert.ok(high(WAITS[0]) > high(LAND.v), "the skids rise toward the bench");
});
test("full, they sit; with nothing to saw they grind their axes; without work they go home", () => {
  let sat = 0, ground = 0, home = 0; camp(1, 120, 20, (t) => (t < 30 ? "run" : "full"), (m, l, t) => { if (t > 110 && m.men.every((w) => w.act === 10)) sat++; }); camp(1, 190, 170, () => "run", (m) => { if (m.men.every((w) => Math.hypot(w.u - SITE.stone[0], w.v - SITE.stone[1]) < .25 && w.act === 60)) ground++; }); camp(3, 80, 20, (t) => (t < 30 ? "run" : "still"), (m, l, t) => { if (t > 75 && m.men.every((w) => !w.on)) home++; }); assert.ok(sat && ground && home, [sat, ground, home].join()); assert.equal(SEATS.length, 3);
});
test("the rack stands in front, clear of the shed, the tackle and the fence", () => {
  const { x, z, c, pitch } = CAMP.logs, half = c * pitch / 2; assert.ok(z - .31 > 0, "in front of the shed"); assert.ok(z + .31 < SITE.d / 2 && x - half > -SITE.w / 2); assert.ok(x + half + .03 < SITE.posts[0] - .04, "beside the post, not behind the beam"); const f = CAMP.firewood; assert.ok(f.z + f.c * f.pitch / 2 < z - .31, "and the split wood is behind it"); assert.ok(f.z - f.c * f.pitch / 2 > -SITE.d / 2);
});
test("a man walks to his place, oxen come round, and a trunk follows its foot", () => {
  const w = { x: 0, y: 0, a: 0, walked: 0 }; let n = 0, was = 0; while (!pursue(w, 2, 1, 1, 1 / HZ)) { assert.ok(Math.hypot(w.x, w.y) - was < 1.6 / HZ); was = Math.hypot(w.x, w.y); assert.ok(++n < 200); } assert.deepEqual([w.x, w.y, w.a], [2, 1, 1]); assert.ok(n > HZ);
  const o = { x: 0, y: 0, a: 0, walked: 0 }; let a = 0; for (let i = 0; i < 6 * HZ; i++) { const x = o.x, y = o.y; team(o, 0, -2, 0, 1 / HZ); assert.ok(Math.hypot(o.x - x, o.y - y) < 1.6 / HZ && Math.abs(o.a - a) < 2.7 / HZ); a = o.a; } assert.ok(Math.hypot(o.x, o.y + 2) < .08);
  const r = { x: 0, y: 0, a: 0 }; for (let i = 0; i < 4 * HZ; i++) { const g = i / HZ * .7, tip = [r.x - Math.sin(r.a), r.y - Math.cos(r.a)]; trail(r, g, 0, 1, 1 / HZ); const t2 = [r.x - Math.sin(r.a), r.y - Math.cos(r.a)]; assert.ok(Math.hypot(t2[0] - tip[0], t2[1] - tip[1]) < .06, "its top is dragged, not thrown"); assert.ok(Math.hypot(g - r.x, r.y) < .56); } assert.ok(Math.abs(r.a - Math.PI / 2) < .25);
});
test("the time at a tree is the time the rules give it: axe, saw, wedge; and the crown goes from the foot upward", () => {
  assert.ok(0 < MOUTH && MOUTH < SAWN && SAWN < 1); assert.equal(chopTime(2.5), T_CHOP); let l = -1; for (let k = 0; k <= 1; k += .01) { const [d] = along(k); assert.ok(d >= l - 1e-9); l = d; } assert.ok(l > .9);
  for (const k of [0, .3, .7, 1]) { const [a, b] = limbed(k), v = bared(k); assert.ok(Math.abs(Math.floor(v) / 100 - a) < .011 && Math.abs(v % 1 - Math.min(b, .995)) < 1e-9); } for (const s of [TREE_VERT, TREE_FRAG, TREE_DEPTH]) assert.ok(s.includes("vBare"));
  for (const k of ["fellSaw", "stumpcut", "treefoot", "treemouth", "brush"]) for (const lod of [0, 1, 2]) { const B = new Mesh(lod); RIGS[k](B); assert.ok(B.idx.length && B.p.every(Number.isFinite) && B.n.every(Number.isFinite), k); }
});
