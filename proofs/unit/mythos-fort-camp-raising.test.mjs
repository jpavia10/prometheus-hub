/* The refugees' camp (Joseph, 31 Dec 2026): chosen with nobody there, walked in to, unloaded piece by piece and set up by hand. What must stay true of it, whatever it comes to look like */
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
const J = "../../pillars/mythos/fort/js/", { OpeningFoundingController } = await import(J + "opening-founding.js"), P = await import(J + "camp-raising.js"), W = await import(J + "camp-walkin.js"), Parts = await import(J + "camp-parts.js"), { Mesh } = await import(J + "build.js");
const hyp = Math.hypot, LOADS = [{ logs: 164, planks: 49, beams: 39 }, { food: 120, firewood: 20 }, { stone: 74, iron: 12, gold: 25 }], sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), GOODS = [...new Set(LOADS.flatMap(Object.keys))], ALL = Object.fromEntries(GOODS.map((g) => [g, LOADS.reduce((n, l) => n + (l[g] || 0), 0)]));
const world = () => ({ refugeeStart: true, entryPoint: [2473, 2483], wet: () => false, steep: () => false, name: () => 0 }), town = () => { const c = new OpeningFoundingController({ world: world() }); c.step(.1); assert.ok(c.confirmCampSite(c.previewSite.x, c.previewSite.y).ok); return c; };
const plain = (o) => JSON.parse(JSON.stringify(o)), plan = P.raisingPlan(LOADS), K = W.trek(W.findTrack({ entryPoint: [2473, 2483] }, [2485.5, 2483.5]), [2485.5, 2483.5]);

test("the valley is empty until he has chosen, and waits for him as long as he likes", () => {
  const c = new OpeningFoundingController({ world: world() }); assert.equal(c.phase, "site_selection"); for (let i = 0; i < 100; i++) c.step(3); assert.equal(c.phase, "site_selection"); assert.ok(c.previewSite.valid); assert.equal(c.ledger.locationQty({ kind: "yard", id: "temp_staging" }, "logs"), 0); assert.equal(c.canPlaceBuilding("lumber").allowed, false);
});
test("they walk: nobody and nothing on wheels is faster than people walk, and nobody jumps", () => {
  for (let i = 0; i < 9; i++) { let a = W.walkerAt(K, i, 0); for (let t = .05; t <= K.total; t += .05) { const b = W.walkerAt(K, i, t), v = hyp(b.x - a.x, b.y - a.y) / .05; assert.ok(v < 1.35, `${i} at ${t.toFixed(2)}: ${v}`); a = b; } }
  for (let i = 0; i < 3; i++) { let a = W.wagonAt(K, i, 0); for (let t = .05; t <= K.total; t += .05) { const b = W.wagonAt(K, i, t), v = hyp(b.x - a.x, b.y - a.y) / .05; assert.ok(v < 1.0, `wagon ${i}: ${v}`); a = b; } const v0 = hyp(a.x - W.wagonAt(K, i, K.T[i] - .2).x, a.y - W.wagonAt(K, i, K.T[i] - .2).y) / .2; assert.ok(v0 < .15, "it comes to rest, it does not stop dead"); }
  for (let i = 0; i < 9; i++) { let a = P.personAt(plan, i, 0); for (let t = .05; t <= plan.T; t += .05) { const b = P.personAt(plan, i, t), v = hyp(b.p[0] - a.p[0], b.p[1] - a.p[1]) / .05; assert.ok(v < P.WALK + .5 /* the outside hand on a turning cart walks the longer way round */, `${i} at ${t.toFixed(2)}: ${v}`); a = b; } }
});
test("the walk ends where the unloading begins, for every one of them", () => {
  for (let i = 0; i < 9; i++) { if (P.MARCH[i].ride) continue; /* she climbs down first */ const a = W.walkerAt(K, i, K.total), b = P.personAt(plan, i, 0); assert.ok(hyp(a.x - 2485.5 - b.p[0], a.y - 2483.5 - b.p[1]) < .01, String(i)); }
  P.PARK.forEach((p, i) => { const q = W.wagonAt(K, i, K.total); assert.ok(hyp(q.x - 2485.5 - p.x, q.y - 2483.5 - p.y) < .03 && Math.abs(q.yaw - p.yaw) < .01); });
});
test("what is on the wagons, in hands, on the stacks and built in is at every moment what they brought; and nothing is ever less than none", () => {
  for (let t = 0; t <= plan.T; t += .1) { const o = P.goodsAt(plan, t); for (const g of GOODS) { const n = [...o.wagons.map((w) => w[g] || 0), o.yard[g] || 0, o.hands[g] || 0, o.used[g] || 0]; assert.ok(n.every((v) => v >= 0), g + " " + t); assert.equal(n.reduce((a, b) => a + b, 0), ALL[g]); } }
  const end = P.goodsAt(plan, 1e9); assert.deepEqual(end.used, { planks: 16, stone: 8, logs: 10, beams: 6 }, "what the camp costs, and every piece of it has a place in it"); assert.ok(end.wagons.every((w) => !sum(w)) && !sum(end.hands));
});
test("the ledger says the same as the plan, event for event, and keeps its account", () => {
  const c = town(); let seen = 0; while (c.phase !== "camp_complete") { c.step(.1); if (c.phase !== "unloading_and_building") continue; const o = P.goodsAt(c.plan, c.journey.unloadTime); for (const g of GOODS) { assert.equal(c.ledger.locationQty({ kind: "yard", id: "temp_staging" }, g), o.yard[g] || 0); c.wagons.forEach((w, i) => assert.equal(w.manifest[g] || 0, o.wagons[i][g] || 0)); assert.equal(c.refugees.reduce((n, r) => n + c.ledger.locationQty({ kind: "carrier", id: r.id }, g), 0), o.hands[g] || 0); } seen++; }
  assert.ok(seen > 600); assert.equal(c.ledger.checkConservation().ok, true); assert.equal(c.ledger.violations.length, 0); assert.equal(c.campMaterialsConsumed, true);
});
test("a long step and many short ones come to the same, and so does a town that is closed in the middle", () => {
  const a = town(), b = town(), c = town(); let d = c; for (let i = 0; i < 520; i++) a.step(.1); b.step(52); for (let i = 0; i < 52; i++) { d.step(1); d = OpeningFoundingController.fromJSON(JSON.parse(JSON.stringify(d.toJSON())), { world: world() }); }
  for (const q of [b, d]) { assert.equal(q.phase, a.phase); assert.ok(Math.abs(q.journey.unloadTime - a.journey.unloadTime) < 1e-6); assert.equal(q.journey.booked, a.journey.booked); assert.deepEqual(plain(q.ledger.locations), plain(a.ledger.locations)); assert.deepEqual(q.wagons.map((w) => w.manifest), a.wagons.map((w) => w.manifest)); }
  const e = town(); e.step(1000); assert.equal(e.phase, "camp_complete"); assert.equal(e.ledger.checkConservation().ok, true);
});
test("it takes as long as it needs and no longer: the walk a third of a minute, and for the rest as many trips as nine pairs of hands need", () => { assert.ok(K.total > 15 && K.total < 26, String(K.total)); assert.ok(plan.T > 60 && plan.T < 126, String(plan.T)); assert.ok(plan.unloaded > 45 && plan.unloaded < 118, String(plan.unloaded)); });
test("hands hold what hands can hold: Joseph's caps, and logs and beams only ever on a cart", async () => {
  const { HAND_CAP } = await import(J + "carry-caps.js"); let trips = 0;
  const check = (carried) => { for (const c of carried) { if (!c.g) continue; trips++; if (HAND_CAP[c.g] === 0) { /* by cart; or off the long wagon, over its side and down two poles: nobody has it in his hands */ assert.ok(["cart", "skid"].includes(c.how), `${c.n} ${c.g} by ${c.how}`); assert.equal(c.a.length, 0, `${c.n} ${c.g}: nobody holds it`); } else assert.ok(c.n <= HAND_CAP[c.g] * c.a.length, `${c.n} ${c.g}`); } };
  check(plan.carried); for (const k of [0, 1, 2]) check(P.strikePlan(plan, k).carried);
  check(P.movingPlan({ logs: 50, beams: 20, stone: 10, food: 30 }, [[0, 0], [2, 2], [4, 4]], [4, 4]).carried);
  assert.ok(trips > 80, String(trips));
  for (const [id, k] of [["tent0", 0], ["tent1", 1], ["tent2", 2]]) assert.ok(plan.parts[id].beams && P.TENTS[k].h);
  /* one handcart: to the wagon, round the three tents with their poles, and back where it stands */ const segs = plan.cartSegs.slice().sort((a, b) => a.t0 - b.t0); assert.ok(segs.length >= 5, String(segs.length)); for (let i = 1; i < segs.length; i++) assert.ok(segs[i].t0 >= segs[i - 1].t1 - 1e-6, "it is in one place at a time");
});
test("one scale: a tent is one and a half times as high as a person at most, the founder's a little more, and nobody has to stoop under the sheet over the stores", async () => {
  const { PERSON } = await import(J + "ruler.js"); for (const t of P.TENTS) { const k = t.h / PERSON; assert.ok(t.own ? k > 1.6 && k < 1.75 && t.w > .7 : k >= 1.35 && k <= 1.5, String(k)); assert.ok(t.w / 3 > .16 && t.l > PERSON * 2, "room for three to lie"); } assert.equal(P.TENTS.filter((t) => t.own).length, 1); assert.ok(P.SHED.back > PERSON && P.SHED.front < PERSON * 1.35); assert.ok(Parts.BANNER_H < PERSON * 2.6);
});
test("whatever moves has somebody at it", () => {
  /* the middle of each part that is being worked at, and who is within reach of it */
  const where = { tent0: P.TENTS[0], tent1: P.TENTS[1], tent2: P.TENTS[2], fire: { x: 0, y: 0 }, banner: { x: P.BANNER[0], y: P.BANNER[1] }, shed: { x: (P.SHED.x0 + P.SHED.x1) / 2, y: (P.SHED.y0 + P.SHED.y1) / 2 }, hood: P.PARK[1] };
  for (const id in where) for (const [k, [t0, t1]] of Object.entries(plan.parts[id])) { if (t1 - t0 < .05) continue; for (const t of [t0 + .02, (t0 + t1) / 2, t1 - .02]) { const q = where[id], near = Math.min(...plan.people.map((_, i) => { const p = P.personAt(plan, i, t).p; return hyp(p[0] - q.x, p[1] - q.y); })); assert.ok(near < 1.05, `${id} ${k} at ${t.toFixed(1)}: nobody nearer than ${near.toFixed(2)}`); } }
  /* and what is carried is in somebody's hands from the moment it is taken until it is set down */
  for (const c of plan.carried) assert.ok(c.a.every((i) => i >= 0 && i < 9) && c.t0 < c.t1 && c.t1 <= c.t2 + 1e-9 && c.t2 <= c.t3 && c.t3 < plan.T, JSON.stringify(c).slice(0, 120));
  for (let i = 0; i < 9; i++) { const L = plan.carried.filter((c) => c.a.includes(i)).sort((a, b) => a.t0 - b.t0); for (let k = 1; k < L.length; k++) assert.ok(L[k].t0 >= L[k - 1].t3 - 1e-6, `${i} has two things in his hands at ${L[k].t0.toFixed(1)}`); }
});
test("a tent is set up in its order: the sheet is brought, the frame lashed and stood up, the sheet rolled out, drawn over, pegged, and its door tied back", () => { for (const k of [0, 1, 2]) { const q = plan.parts["tent" + k], order = ["roll", "lash", "raise", "unroll", "pull", "peg0", "door1"]; for (let i = 1; i < order.length; i++) assert.ok(q[order[i]][0] >= q[order[i - 1]][1] - 1e-6, `tent ${k}: ${order[i]} before ${order[i - 1]}`); assert.ok(q.beams[0] < q.lash[0] && q.logs[0] < q.lash[0]); } });
test("nothing grows: a pole, a sheet and a board are as long at the first moment as at the last", () => {
  const size = (S) => { const B = new Mesh(1); Parts.drawTent(B, () => 0, S, 1); let a = 0; for (let i = 0; i < B.idx.length; i += 3) { const [x, y, z] = [0, 1, 2].map((k) => B.p.slice(B.idx[i + k] * 3, B.idx[i + k] * 3 + 3)), u = y.map((v, k) => v - x[k]), w = z.map((v, k) => v - x[k]); a += hyp(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; } return a; };
  const frame = (r) => size((k) => (k === "beams" || k === "logs" ? 1 : k === "raise" ? r : 0)), sheet = (p) => size((k) => (k === "roll" || k === "unroll" ? 1 : k === "pull" ? p : 0)); assert.ok(Math.abs(frame(0) / frame(1) - 1) < .06, "the frame"); const flat = sheet(0); assert.ok(sheet(.3) > flat * .97 && sheet(.3) < flat * 1.25 && sheet(1) < flat * 1.35, `the sheet: ${flat} ${sheet(.3)} ${sheet(1)}`);
  for (const f of ["camp.js", "camp-gl.js", "camp-parts.js", "scene.js"]) assert.doesNotMatch(fs.readFileSync(new URL(J + f, import.meta.url), "utf8"), /CAMP\.raised|function raised/, f);
});
test("a way in is found in any land: a meadow, a wood, a clearing shut in by forest, beside water; never through a trunk; and where there is none he is told so", () => {
  const h = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); }, camp = [900.5, 300.5], forest = (space, r) => { const T = []; for (let y = -30; y <= 30; y++) for (let x = -30; x <= 30; x++) { const X = 900 + x * space + (h(x, y, 1) - .5) * .9 * space, Y = 300 + y * space + (h(x, y, 2) - .5) * .9 * space; if (hyp(X - camp[0], Y - camp[1] - .4) >= r) T.push({ x: X, y: Y, k: "oak" }); } return (x, y, R) => T.filter((t) => hyp(t.x - x, t.y - y) < R); };
  for (const [name, w] of [["meadow", {}], ["wood", { trees: forest(1.6, 4.6) }], ["thick wood", { trees: forest(1.25, 4.6) }], ["shut in", { trees: forest(1.3, 4) }], ["water to the west", { wet: (x) => x < 893, trees: forest(1.6, 4.6) }]]) {
    const q = W.findTrack(w, camp); assert.ok(q, name); const k = W.trek(q, camp); assert.ok(k.total > 12 && k.total < 34, `${name}: ${k.total}`); for (let i = 0; i < 3; i++) for (let t = 0; t <= k.total; t += .2) { const a = W.wagonAt(k, i, t); assert.ok(!w.wet?.(a.x, a.y), name); for (const e of w.trees?.(a.x, a.y, 1) || []) assert.ok(hyp(e.x - a.x, e.y - a.y) > .14, `${name}: wagon ${i} at ${t.toFixed(1)}`); }
  }
  assert.equal(W.findTrack({ wet: (x, y) => hyp(x - camp[0], y - camp[1]) > 3.9 }, camp), null);
});
test("no stack is in another's place, and no piece lies outside its own", () => { const B = P.BAYS, mid = (g) => B[g].y ?? P.ROW.y, box = (g) => [B[g].x - B[g].c * B[g].u / 2, B[g].x + B[g].c * B[g].u / 2], deep = (g) => [mid(g) - B[g].r * B[g].v / 2, mid(g) + B[g].r * B[g].v / 2]; /* side by side, or one behind the other */ const L = Object.keys(B); for (const a of L) for (const b of L) if (a < b) { const w = Math.min(box(a)[1], box(b)[1]) - Math.max(box(a)[0], box(b)[0]), d = Math.min(deep(a)[1], deep(b)[1]) - Math.max(deep(a)[0], deep(b)[0]); assert.ok(w < .012 || d < .012, `${a} and ${b}: ${w.toFixed(3)} ${d.toFixed(3)}`); } for (const g of GOODS) { const at = new Set(); for (let k = 0; k < Math.ceil(ALL[g] / (B[g].one || 1)); k++) { const q = P.onStack(g, k); at.add(q.map((v) => v.toFixed(4)).join()); assert.ok(q[0] > box(g)[0] - .001 && q[0] < box(g)[1] + .06 && q[1] > deep(g)[0] - .001 && q[1] < deep(g)[1] + .001); } assert.equal(at.size, Math.ceil(ALL[g] / (B[g].one || 1))); } });
test("a town from before this evening goes on: waiting, on its way, half unloaded or founded", () => {
  const old = (phase, more = {}) => { const c = new OpeningFoundingController({ world: world() }), s = JSON.parse(JSON.stringify(c.toJSON())); s.journey = { approach: 9, distance: 7, speed: 1.55, unload: 13.5, unloadTime: more.unloadTime || 0 }; s.phase = phase; s.selectedSite = phase === "site_selection" || phase === "convoy_arriving" ? null : { x: 2485, y: 2483, valid: true, stagingArea: { id: "temp_staging", x0: 2487, y0: 2482, w: 2, h: 2 }, wagonBays: [{ x: 2487, y: 2485 }, { x: 2485, y: 2485 }, { x: 2483, y: 2485 }] }; s.pathStart = 12; s.elapsedSec = 14; return s; };
  for (const ph of ["convoy_arriving", "site_selection"]) { const c = OpeningFoundingController.fromJSON(old(ph), { world: world() }); assert.equal(c.phase, "site_selection"); c.step(.1); assert.ok(c.confirmCampSite(c.previewSite.x, c.previewSite.y).ok); c.step(200); assert.equal(c.phase, "camp_complete"); assert.equal(c.ledger.checkConservation().ok, true); }
  const way = OpeningFoundingController.fromJSON(old("wagons_pathing"), { world: world() }); way.step(200); assert.equal(way.phase, "camp_complete"); assert.equal(way.ledger.checkConservation().ok, true);
  const s = old("unloading_and_building", { unloadTime: 6 }); s.ledger.locations["cart:wagon_1"].logs -= 60; (s.ledger.locations["yard:temp_staging"] ||= {}).logs = 60; s.wagons[0].manifest.logs -= 60; const half = OpeningFoundingController.fromJSON(s, { world: world() }); assert.equal(half.wagons[0].manifest.logs, 164); half.step(200); assert.equal(half.phase, "camp_complete"); assert.equal(half.ledger.checkConservation().ok, true); assert.equal(half.ledger.locationQty({ kind: "yard", id: "temp_staging" }, "logs"), 154);
});
test("a legacy half-built camp keeps every remaining wagon unit in the stockpile, cost not taken twice", () => {
  const c = new OpeningFoundingController({ world: world() }), s = JSON.parse(JSON.stringify(c.toJSON()));
  s.journey = { approach: 9, distance: 7, speed: 1.55, unload: 13.5, unloadTime: 6 }; s.phase = "unloading_and_building"; s.campMaterialsConsumed = true;
  s.selectedSite = { x: 2485, y: 2483, valid: true, stagingArea: { id: "temp_staging", x0: 2487, y0: 2482, w: 2, h: 2 }, wagonBays: [{ x: 2487, y: 2485 }, { x: 2485, y: 2485 }, { x: 2483, y: 2485 }] }; s.pathStart = 12; s.elapsedSec = 14;
  const yard = s.ledger.locations["yard:temp_staging"] ||= {};
  for (const [cart, g, n] of [["cart:wagon_1", "logs", 60], ["cart:wagon_1", "planks", 30], ["cart:wagon_1", "beams", 20], ["cart:wagon_3", "stone", 30]]) { s.ledger.locations[cart][g] -= n; yard[g] = (yard[g] || 0) + n; }
  s.wagons[0].manifest.logs -= 60; s.wagons[0].manifest.planks -= 30; s.wagons[0].manifest.beams -= 20; s.wagons[2].manifest.stone -= 30;
  for (const [g, n] of Object.entries({ logs: 10, planks: 16, beams: 6, stone: 8 })) { yard[g] -= n; s.ledger.consumed[g] = (s.ledger.consumed[g] || 0) + n; }
  const half = OpeningFoundingController.fromJSON(s, { world: world() });
  assert.equal(half.phase, "camp_complete"); assert.ok(half.wagons.every((w) => !Object.values(w.manifest).some((q) => q > 0)));
  assert.deepEqual(half.summary().remainingOnWagons, {});
  for (const [g, n] of Object.entries({ logs: 154, planks: 147, beams: 128, stone: 66, food: 45, eggs: 15, beans: 15, fruit: 20, honey: 15, meat: 20, cheese: 18, smoked: 18, clothes: 18, cloth: 18, firewood: 20, leaf: 180, iron: 12, gold: 25 }))
    assert.equal(half.ledger.locationQty({ kind: "yard", id: "temp_staging" }, g), n, g);
  assert.equal(half.ledger.checkConservation().ok, true); assert.equal(half.ledger.violations.length, 0);
});
const { camped, tentsFor } = await import(J + "camp.js"), { campLife, LEAVE } = await import(J + "camp-life.js"), { emptying, movingNow } = await import(J + "camp-moving.js");
const founded = () => { const c = town(); c.step(1000); return c; }, realm = (op, beds = 9) => ({ opening: op, campBeds: beds, t: 10, acc: 0, works: {}, L: [], w: { town() { return this.list; }, list: [] } });
test("the camp stands for as long as somebody sleeps in it, a tent for every three, and whatever is built on its ground clears it", () => {
  assert.deepEqual([9, 7, 6, 4, 3, 1, 0].map(tentsFor), [3, 3, 2, 2, 1, 1, 0]); const op = founded(), at = op.campCenter(), home = { type: "cottage", x: Math.floor(at[0]) + 9, y: Math.floor(at[1]) }, near = { type: "garden", x: Math.floor(at[0]) + 2, y: Math.floor(at[1]) };
  assert.equal(camped([home], op, 7), true, "seven still sleep there"); assert.equal(camped([home], op, 0), false); assert.equal(camped([near], op, 9), false); assert.equal(camped([home], op), false, "asked the old way it answers the old way"); assert.equal(camped([], op), true); assert.equal(camped([], town(), 9), false, "not before it is set up");
});
test("as homes are finished they go home and a tent is struck by those who set it up, the founder's last; and a town that is closed in the middle goes on", () => {
  const op = founded(), R = realm(op); R.w.list = [{ id: "h", type: "house", x: 2476, y: 2480 }]; let L = campLife(R); assert.deepEqual([L.down.length, L.gone.length, L.packed], [0, 0, 0]);
  R.campBeds = 7; L = campLife(R); assert.deepEqual([L.down.length, L.gone.length], [0, 2]); R.campBeds = 6; L = campLife(R); assert.deepEqual(L.down.map((d) => d.k), [2]); assert.ok(L.down[0].t > R.t); R.campBeds = 0; L = campLife(R); assert.deepEqual(L.down.map((d) => d.k), [2, 0, 1]); assert.ok(P.TENTS[L.down[2].k].own); assert.deepEqual(L.gone.map((g) => g.i), LEAVE);
  for (let i = 1; i < 3; i++) assert.ok(L.down[i].t >= L.down[i - 1].t + P.strikePlan(op.plan, L.down[i - 1].k).T, "one after the other"); for (const g of L.gone) for (const d of L.down) if (P.CREW[d.k].includes(g.i)) assert.ok(g.t >= d.t + P.strikePlan(op.plan, d.k).T - 1e-9, "nobody leaves a tent half down");
  const again = OpeningFoundingController.fromJSON(JSON.parse(JSON.stringify(op.toJSON())), { world: world() }); assert.deepEqual(campLife(realm(again, 0)), L); assert.equal(camped([], again, 0), true, "not before the last tent is down"); again.journey.life.packed = 1; assert.equal(camped([], again, 0), false);
  for (const k of [0, 1, 2]) { const S = P.strikePlan(op.plan, k); for (const i of S.crew) { let a = null; for (let t = 0; t < S.T; t += .05) { const b = P.personAt({ people: S.people }, i, t); if (a) assert.ok(hyp(b.p[0] - a.p[0], b.p[1] - a.p[1]) / .05 < 1.6, `${k} ${i} ${t}`); a = b; } } assert.equal(S.S(0)("pull"), 1); assert.equal(S.S(S.T)("pull"), 0); assert.equal(S.S(S.T)("beams"), 0); }
  const old = founded(); delete old.journey.life; const Q = campLife(realm(old, 0)); assert.equal(Q.packed, 1, "a town that had its homes before this opens without a camp to strike");
});
test("the first store is filled from the stockpile by hand: what is at the camp, on the cart, in hands and in the store is always all of it, and the books are never touched", () => {
  const op = founded(), R = realm(op), held = { logs: 40, stone: 12, food: 30, beams: 5 }; R.haul = { kept: () => ({ ...held }), way: () => ({ P: [[2480, 2484], [2470, 2484]] }) }; let house = null; const depot = op.depot();
  const books = (delta = {}) => { const o = {}; for (const g in held) o[g] = Math.max(0, held[g] + (delta[g] || 0)); const bays = Object.entries(o).filter((e) => e[1] > 0).map(([g, count]) => ({ g, count })); return { granaries: [], yards: [{ b: house, x: depot[0], z: depot[1], bays }] }; }, all = (q) => Object.fromEntries((q?.bays || []).map((b) => [b.g, b.count]));
  let v = emptying(R, books(), {}, books); assert.deepEqual(all(v.camp), held); house = { id: "w", type: "warehouse", x: 2468, y: 2483, foot: [1, 1, 3, 3] }; v = emptying(R, books(), {}, books); assert.deepEqual(all(v.camp), held, "nothing has been fetched yet"); assert.equal(v.plan.yards[0].bays.length, 0, "and so nothing is seen in the store");
  R.t += 1; assert.equal(movingNow(R), null, "they get up from the fire first"); let moved = 0; for (let t = 0; t < 400; t += 1) { R.t += 1; v = emptying(R, books(), {}, books); const q = movingNow(R); if (!q) break; moved++; const camp = all(v.camp), store = all(v.plan.yards.find((y) => y.b)), cart = q.P.onCart(q.u); for (const g in held) { const hands = held[g] - (camp[g] || 0) - (store[g] || 0) - (cart[g] || 0); assert.ok(hands >= 0 && hands <= P.LOTS[g] * (P.BAYS[g].one || 1) * 3, `${g} at ${t}: ${hands}`); } }
  assert.ok(moved > 20); v = emptying(R, books(), {}, books); assert.equal(v.camp, undefined); assert.deepEqual(all(v.plan.yards[0]), held);
});
test("its files are in the shell, so that it opens without a connection", () => { const sw = fs.readFileSync(new URL("../../sw.js", import.meta.url), "utf8"); for (const f of ["carry-caps.js", "camp-raising.js", "camp-walkin.js", "camp-parts.js", "camp-gl.js", "camp-stock.js", "camp-life.js", "camp-moving.js"]) assert.ok(sw.includes(`"./pillars/mythos/fort/js/${f}"`), f); });

test("PR #34: unloading handcarts and carriers stay separated at shared tails and stockpile bays (no zero-distance cart/roll/ring collisions)", () => {
  /* there is one handcart now, the one they pushed along on the way (two came out of nowhere before), so it can only be in the way of people, wagons and stacks: nothing of it is ever nearer than that to anybody who isn't pushing it */
  let least = 99;
  for (let t = 0; t <= plan.T; t += .1) {
    const c = plan.cartAt(t);
    plan.people.forEach((_, i) => { const q = P.personAt(plan, i, t); if (q.act === 19 || P.MARCH[i].ride && t < .8) return; const x = q.p[0] - c.x, y = q.p[1] - c.y, u = Math.abs(x * Math.cos(c.yaw) - y * Math.sin(c.yaw)), v = Math.abs(x * Math.sin(c.yaw) + y * Math.cos(c.yaw)); least = Math.min(least, Math.max(u - .09, v - .25)); });
  }
  assert.ok(least > .01, `somebody stands in the handcart: ${least.toFixed(3)}`);
  /* and those who fetch the rolled tents from the store wagon stand apart at its tail */
  const rolls = plan.carried.filter((c) => c.how === "roll" && c.roll !== "hood"); assert.equal(rolls.length, 3);
  for (const a of rolls) for (const b of rolls) if (a !== b && b.t0 < a.t3 && a.t0 < b.t3) { const p = P.personAt(plan, a.a[0], a.t0).p, q = P.personAt(plan, b.a[0], a.t0).p; assert.ok(hyp(p[0] - q[0], p[1] - q[1]) >= .16, "tent-roll carriers overlapped at wagon tail"); }
});

test("PR #34: original wagons never silently disappear — wagon 1 persists for caravan and secondary wagons stay parked or dismantle into OriginLedger", () => {
  const c = founded();
  const s0 = c.summary();
  assert.equal(s0.wagons[0].role, "caravan_cart");
  assert.equal(s0.wagons[0].dismantlable, false);
  assert.equal(s0.wagons[1].dismantlable, true);
  assert.equal(s0.wagons[2].dismantlable, true);
  /* Wagon 1 cannot be dismantled */
  assert.equal(c.dismantleWagon("wagon_1").ok, false);
  /* Dismantling wagon 3 records timber/iron into temp_staging with wagon_dismantle provenance */
  const logsBefore = c.ledger.locationQty({ kind: "yard", id: "temp_staging" }, "logs");
  const ironBefore = c.ledger.locationQty({ kind: "yard", id: "temp_staging" }, "iron");
  const res = c.dismantleWagon("wagon_3");
  assert.equal(res.ok, true);
  assert.equal(c.wagons[2].state, "dismantled");
  assert.ok(c.ledger.locationQty({ kind: "yard", id: "temp_staging" }, "logs") > logsBefore);
  assert.ok(c.ledger.locationQty({ kind: "yard", id: "temp_staging" }, "iron") > ironBefore);
  assert.equal(c.ledger.checkConservation().ok, true);
  assert.equal(c.ledger.violations.length, 0);
  /* Survives save/reload without losing wagon roles or dismantled state */
  const reloaded = OpeningFoundingController.fromJSON(JSON.parse(JSON.stringify(c.toJSON())), { world: world() });
  assert.equal(reloaded.wagons[0].role, "caravan_cart");
  assert.equal(reloaded.wagons[1].state, "parked_empty");
  assert.equal(reloaded.wagons[2].state, "dismantled");
  assert.equal(reloaded.ledger.checkConservation().ok, true);
});
