/* The woods, the people who work in them, and the sawmill (js/woods.js, fellers.js, trades.js). Joseph, 23 Dec 2026: "add a little bit more depth to the forestry". */
import test from "node:test"; import assert from "node:assert/strict"; const J = "../../pillars/mythos/fort/js/"; const { Woods, groves, logsOf, treesIn, keyOf, cellAt, DAY, SET, SELF, STUMP } = await import(J + "woods.js"), { Fellers, GANGS, yields, round } = await import(J + "fellers.js"), { Trades, RECIPE, boards } = await import(J + "trades.js"), { Realm } = await import(J + "realm.js"), { Haul } = await import(J + "haul.js"), { footFor } = await import(J + "pieces.js");
const at = [2500, 2500], G = groves(at), B = (type, x, y, level = 1) => { const f = footFor(type, 0); return { id: type + x + "_" + y, owner: "joseph", type, x, y, rotation: 0, level, placed_by: "joseph", placed_at: "2026-01-01T00:00:00Z", ...(f ? { foot: f } : {}) }; };
const land = (over = {}) => ({ forestAt: (x, y) => G(x, y), grove: G, heightAt: () => 2, plotAt: () => 1, tile: () => 0, ...over }), far = () => 99;
/* a town by the first of his woods, with people enough and open ground everywhere */
const town = (list, save) => { const g = G.list[1], w = { plot: { x0: 2125, y0: 2125, center: at }, town: () => list, name: (x, y) => { const b = list.find((q) => { const f = q.foot || [0, 0, 1, 1]; return x >= q.x - f[0] && x < q.x - f[0] + f[2] && y >= q.y - f[1] && y < q.y - f[1] + f[3]; }); return b ? b.type : ""; }, get: () => 0, stack: () => 0, loft: () => 0, steps: () => 0, h: () => 2, top: () => 2, foot: () => null, climb: () => 2, wet: () => false, steep: () => false, grade: () => 1, camp: [g.x - g.r - 14, g.y] }; const R = new Realm(w, null, Date.now()); new Haul(R); const W = new Woods(land(), far, save, at), F = new Fellers(R, W), T = new Trades(R); R.raid.at = 1e9; R.census(); return { R, W, F, T, list }; };
const g = G.list[1], X = Math.round(g.x - g.r - 7), Y = Math.round(g.y), HOMES = Array.from({ length: 12 }, (_, i) => B("house", X - 14, Y - 14 + i * 2)), run = (R, secs) => { for (let i = 0; i < secs * 10; i++) { R.step(.1); R.events.splice(0); } };
test("every tree has its place, always the same, and none on a road, in water or beside a building", () => { const a = treesIn(land(), 63, 62, far), b = treesIn(land(), 63, 62, far); assert.deepEqual(a, b); const all = new Woods(land(), far, null, at).near(at[0], at[1], 90); assert.ok(all.length > 900 && all.length < 2600, String(all.length)); assert.equal(new Set(all.map((t) => t.key)).size, all.length); for (const t of all.slice(0, 50)) { const [i, j] = cellAt(t.key); assert.ok(t.x >= i * 40 - 1 && t.x < i * 40 + 42 && t.y >= j * 40 - 1 && t.y < j * 40 + 42); } assert.equal(treesIn(land(), 63, 62, () => 1).trees.length, 0); assert.equal(treesIn(land({ heightAt: () => -2 }), 63, 62, far).trees.length, 0); assert.equal(treesIn(land({ tile: () => 5 }), 63, 62, far).trees.length, 0); assert.ok(keyOf(200, 200, 25, 25) < Number.MAX_SAFE_INTEGER); });
test("there is room for a town in the middle, and wood within a walk of it on every side", () => { for (const q of G.list) assert.ok(Math.hypot(q.x - at[0], q.y - at[1]) > 30); const w = new Woods(land(), far, null, at); assert.ok(w.near(at[0], at[1], 18).length < 25); for (let a = 0; a < 6; a++) assert.ok(w.count(at[0] + Math.cos(a) * 30, at[1] + Math.sin(a) * 30).stand > 100); });
test("a felled tree is a stump, then a sapling, then a tree; sooner where one was planted; and it is remembered", () => { const now = 1.8e12, w = new Woods(land(), far, null, at, now), t = w.choose(X, Y, null, now); assert.ok(t && w.fit(t)); w.fell(t.key, now); assert.equal(w.grown(t.key, now + 60), 0); assert.equal(w.grown(t.key, now + STUMP - 1000), 0); const wild = w.grown(t.key, now + 5 * DAY); assert.ok(wild > .1 && wild < .5); w.plant(t.key, now + 1000); assert.ok(w.grown(t.key, now + 5 * DAY) > wild + .2); assert.equal(w.grown(t.key, now + SET + 2000), 1); const v = new Woods(land(), far, w.save(), at, now + DAY); assert.equal(v.cut.size, 1); assert.ok(Math.abs(v.grown(t.key, now + 5 * DAY) - w.grown(t.key, now + 5 * DAY)) < .01); v.tidy(now + SELF * 2); assert.equal(v.cut.size, 0); for (const bad of [null, 7, "x.y.z", "", ",,"]) assert.equal(new Woods(land(), far, bad, at).cut.size, 0); });
test("the gang takes the tree, brings it home, and only then is it timber", () => { const { R, W, F } = town([B("lumber", X, Y), B("warehouse", X - 8, Y), ...HOMES]), had = R.res.logs; F.step(.1); assert.equal(F.gangs.length, 1); let states = new Set(), y = R.yards.get(F.gangs[0].id); for (let i = 0; i < 4000 && !F.brought; i++) { R.step(.1); R.events.splice(0); states.add(F.gangs[0].st); if (!F.brought) assert.ok(!(y.goods.logs > 0)); } for (const s of ["out", "chop", "fall", "trim", "hitch", "drag", "stack"]) assert.ok(states.has(s), s); assert.equal(W.cut.size, 1); assert.ok(F.brought >= 20 && F.brought <= 110); void had; });
test("what a camp makes by the hour is near what the stores are told, and falls as the wood gets farther", () => { const { R, F } = town([B("lumber", X, Y), B("warehouse", X - 8, Y), ...HOMES]); R.cap.wood = 1e9; run(R, 40); F.brought = 0; run(R, 900); const real = F.brought / 15, said = 52 * F.yieldOf(F.blocks("lumber")[0]); assert.ok(real > said * .55 && real < said * 1.7, `${real} against ${said}`); assert.ok(yields(10) > yields(30) && yields(30) > yields(60) && yields(0) === 0); assert.ok(round(20) > round(5)); assert.deepEqual([1, 3, 5].map(GANGS), [1, 2, 4]); });
test("they rest when the stores are full, and say so; and when the wood is cut down they say that", () => { const { R, F, W } = town([B("lumber", X, Y), B("warehouse", X - 8, Y), ...HOMES]), b = F.blocks("lumber")[0]; R.res.logs = R.cap.wood + 10; run(R, 12); assert.equal(F.gangs[0].st, "rest"); assert.match(F.say(b), /stores are full/); for (const t of W.near(X, Y, 90)) if (t.k !== "shrub") W.fell(t.key); assert.match(F.say(b), /cut down/); assert.match(F.say(b), /forester/i); });
test("a forester sets a sapling by every stump, and stops when there is none", () => { const { R, F, W } = town([B("forester", X, Y), ...HOMES]); for (const t of W.near(X, Y, 20).filter((q) => q.k !== "shrub").slice(0, 3)) W.fell(t.key); run(R, 260); assert.ok([...W.cut.values()].every((c) => c.p)); assert.match(F.say(F.blocks("forester")[0]), /its sapling/); });
test("the sawmill fetches timber from the stores and gives back as much in beams and planks, none lost and none made up", () => { const { R, T } = town([B("sawmill", X, Y), B("warehouse", X - 6, Y), ...HOMES]); Object.assign(R.res, { logs: 700, beams: 0, planks: 0 }); R.cap.wood = 1e6; const all = () => { const o = T.owed(); let n = R.res.wood; for (const k in o) n += o[k]; for (const y of R.yards.values()) for (const k of ["logs", "beams", "planks"]) n += y.goods[k] || 0; for (const h of R.haul.hands) if (h.load && ["back", "put"].includes(h.st)) for (const k in h.load) n += h.load[k]; return n; }; const t0 = all(); run(R, 240); assert.ok(R.res.beams > 60 && R.res.planks > 30, `${R.res.beams} ${R.res.planks}`); const grew = (R.spare || 0) * .4 * 4 * 4; assert.ok(Math.abs(all() - t0) <= grew + 2, `${all()} from ${t0}`); });
test("it stops when there are beams and planks enough, and leaves the builders some timber", () => { const { R } = town([]); Object.assign(R.res, { logs: 100, beams: 500, planks: 400 }); assert.equal(boards(R, 40), null); Object.assign(R.res, { logs: 900, beams: 0, planks: 0 }); const o = boards(R, 40); assert.equal((o.beams || 0) + (o.planks || 0), 40); assert.ok(RECIPE.sawmill.spare.logs > 0); });
test("while he is away the trees that made his timber are down, and foresters have been round", () => { const { R, F, W } = town([B("lumber", X, Y), B("warehouse", X - 8, Y), B("forester", X, Y - 6), ...HOMES]); run(R, 2); F.away(120, 1200); const n = W.cut.size; assert.ok(n > 10 && n < 60, String(n)); assert.ok([...W.cut.values()].some((c) => c.p)); });
test("a saved town keeps what lies in trays and yards", () => { const { R, T } = town([B("sawmill", X, Y), B("warehouse", X - 6, Y), ...HOMES]); Object.assign(R.res, { logs: 700, beams: 0, planks: 0 }); run(R, 30); const s = R.save(), y = T.yards()[0]; assert.ok((y.tray.logs || 0) > 0 || y.run); let held = R.res.wood; const o = T.owed(); for (const k in o) held += o[k]; for (const q of R.yards.values()) for (const k of ["logs", "beams", "planks"]) held += q.goods[k] || 0; assert.ok(Math.abs(s.res.wood - held) < 1); assert.equal(typeof s.woods, "string"); });
test("a trunk's timber follows its size", () => { assert.ok(logsOf({ k: "oak", s: 3 }) > logsOf({ k: "oak", s: 2 })); assert.equal(logsOf({ k: "shrub", s: 2 }), 0); });

test("Pausing a sawmill keeps its paid batch on the carriage and resumes just once", () => {
  const mill=B("sawmill",X,Y,5), {R,T}=town([mill,...HOMES]);
  const y=R.yards.get(mill.id);
  Object.assign(R.res,{logs:600,beams:0,planks:0});
  y.tray.logs=40;
  T.look=1000;
  T.step(.2);
  const paid=y.run;
  assert.ok(paid && paid.t>0);
  const before=paid.t, count=T.owed().logs;
  assert.equal(count,40);
  R.stopped[mill.id]=1;
  R.census(); T.step(5);
  assert.equal(T.owed().logs,count);
  assert.equal(R.yards.get(mill.id).run,paid);
  assert.equal(paid.t,before);
  delete R.stopped[mill.id];
  R.census();
  T.step(30);
  assert.deepEqual(R.yards.get(mill.id).goods,paid.out);
  assert.equal(T.made,1);
  assert.equal(T.owed().logs||0,0);
});

test("Removing a mill during a cut returns the tray and unprocessed input once",()=>{
  const mill=B("sawmill",X,Y), {R,T,list}=town([mill,...HOMES]);
  const y=R.yards.get(mill.id);
  Object.assign(R.res,{logs:600,beams:0,planks:0});
  y.tray.logs=51;
  T.look=1000; T.step(.2);
  assert.equal(y.tray.logs,11);
  list.shift();R.census();R.census();
  assert.equal(R.res.logs,651);
  assert.equal(R.yards.has(mill.id),false);
});
