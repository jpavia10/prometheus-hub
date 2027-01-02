/* Winter and firewood (js/winter.js, fellers.js, firewood.js). Joseph, 24 Dec 2026: "Firewood byproduct from cutting timber or also explicitly selected for faster gains". */
import test from "node:test"; import assert from "node:assert/strict"; const J = "../../pillars/mythos/fort/js/"; const { Hearths, seasonAt, nextTurn, untilWinter, chillOf, CHILL, BRANCHES, SPLIT, BURN, CUTS, FRAIL, span, SAID } = await import(J + "winter.js"), { Woods, groves, logsOf } = await import(J + "woods.js"), { Fellers } = await import(J + "fellers.js"), { Trades, waysOf } = await import(J + "trades.js"), { Realm } = await import(J + "realm.js"), { Haul } = await import(J + "haul.js"), { Comforts } = await import(J + "comforts.js"), { Villagers, YEAR, DAWN, yearAt } = await import(J + "villagers.js"), { footFor } = await import(J + "pieces.js"), { counsel } = await import(J + "companions.js"), { FUEL, FUELGEAR } = await import(J + "firewood.js"), { Mesh } = await import(J + "build.js");
const at = [2500, 2500], G = groves(at), B = (type, x, y, level = 1) => { const f = footFor(type, 0); return { id: type + x + "_" + y, owner: "joseph", type, x, y, rotation: 0, level, placed_by: "joseph", placed_at: "2026-01-01T00:00:00Z", ...(f ? { foot: f } : {}) }; };
const land = { forestAt: (x, y) => G(x, y), grove: G, heightAt: () => 2, plotAt: () => 1, tile: () => 0 }, g = G.list[1], X = Math.round(g.x - g.r - 7), Y = Math.round(g.y), HOMES = Array.from({ length: 12 }, (_, i) => B("house", X - 14, Y - 14 + i * 2)), CAMP = B("lumber", X, Y), STORE = B("warehouse", X - 8, Y);
const town = (list, save) => { const w = { plot: { x0: 2125, y0: 2125, center: at }, town: () => list, name: (x, y) => { const b = list.find((q) => { const f = q.foot || [0, 0, 1, 1]; return x >= q.x - f[0] && x < q.x - f[0] + f[2] && y >= q.y - f[1] && y < q.y - f[1] + f[3]; }); return b ? b.type : ""; }, get: () => 0, stack: () => 0, loft: () => 0, steps: () => 0, h: () => 2, top: () => 2, foot: () => null, climb: () => 2, wet: () => false, steep: () => false, grade: () => 1, camp: [g.x - g.r - 14, g.y] }; const R = new Realm(w, null, Date.now()); new Haul(R); const W = new Woods(land, () => 99, null, at), F = new Fellers(R, W), T = new Trades(R), K = new Comforts(R), H = new Hearths(R, save); R.people = new Villagers(R, null, Date.now(), 7); R.raid.at = 1e9; R.chill = 0; R.census(); return { R, W, F, T, K, H }; };
const run = (R, secs, till) => { for (let i = 0; i < secs * 10 && !(till && till()); i++) { R.step(.1); R.events.splice(0); } }, day = 864e5;
test("the seasons go round with the town's year, which is a week, and the year begins in the snow", () => { const seen = []; for (let h = 0; h < 7 * 24; h++) { const s = seasonAt(DAWN + h * 36e5); if (seen[seen.length - 1] !== s) seen.push(s); } assert.deepEqual(seen, ["winter", "spring", "summer", "autumn", "winter"]); assert.equal(seasonAt(DAWN + 5 * YEAR + 6e4), "winter"); assert.equal(seasonAt(DAWN + 3.6 * day), "summer"); for (const d of [0, .5, 2, 4, 5.5, 6.7]) { const t = DAWN + 9 * YEAR + d * day, n = nextTurn(t); assert.ok(n.at > t && n.at - t < 2 * day); assert.equal(seasonAt(n.at - 6e4), seasonAt(t)); assert.equal(seasonAt(n.at + 6e4), n.s); } assert.equal(untilWinter(DAWN + 1000), 0); const u = untilWinter(DAWN + 5 * day); assert.equal(seasonAt(DAWN + 5 * day + (u + 1) * 6e4), "winter"); assert.equal(seasonAt(DAWN + 5 * day + (u - 1) * 6e4), "autumn"); assert.ok(yearAt(DAWN) === 1300); for (const s in CHILL) { assert.ok(SAID[s]); assert.equal(chillOf(["spring", "summer", "autumn", "winter"].map((n) => +(n === s))), CHILL[s]); } });
test("a tree felled for timber brings its branches home as firewood", () => { const { R, F, H } = town([CAMP, STORE, ...HOMES]), had = R.res.firewood || 0; let tree = null, bundle = 0; run(R, 400, () => { const q = F.gangs[0]; if (q && q.st === "hitch" && !tree) { tree = logsOf(q.tree); assert.equal(q.load, tree); assert.equal(q.fire, Math.round(tree * BRANCHES)); bundle = q.fire; } return F.burnt > 0; }); assert.ok(bundle > 0); assert.equal(F.burnt, bundle); assert.equal(F.brought, tree); assert.ok(H.known); run(R, 60); assert.ok(R.res.firewood > had, "nobody carried it in"); });
test("on firewood only they split the whole tree: much more of it, sooner, and no timber", () => { const many = (m) => { const { R, F, H } = town([CAMP, STORE, ...HOMES]); R.cap.wood = R.cap.firewood = 1e9; R.census = () => {}; H.cut.set(CAMP.id, m); const seen = new Set(); F.brought = F.burnt = 0; run(R, 900, () => { F.gangs[0] && seen.add(F.gangs[0].st); return false; }); return { wood: F.brought, fire: F.burnt, seen }; }, a = many(0), h = many(1), c = many(2); assert.equal(c.wood, 0); assert.ok(c.seen.has("split") && !a.seen.has("split")); assert.ok(c.fire > a.fire * 3.5, `${c.fire} against ${a.fire}`); assert.ok(h.wood > a.wood * .3 && h.wood < a.wood * .75, `${h.wood} of ${a.wood}`); assert.ok(h.fire > a.fire && h.fire < c.fire); assert.equal(CUTS.length, 3); });
test("what the camp is told to cut is remembered, shown on its card, and counted in what it makes", () => { const { R, F, H } = town([CAMP, STORE, ...HOMES]), y = () => R.yards.get(CAMP.id), w = y().make.wood, f = H.gives(y()); assert.ok(w > 0 && Math.abs(f - w * BRANCHES) < 1e-6); H.set(CAMP, 2); assert.equal(y().make.wood, 0); assert.ok(Math.abs(H.gives(y()) - w * SPLIT) < 1e-6); assert.match(H.tells(CAMP), /Every tree is split.*firewood a minute/); H.set(CAMP, 1); assert.ok(Math.abs(y().make.wood - w / 2) < 1e-6); const again = town([CAMP, STORE, ...HOMES], JSON.parse(JSON.stringify(H.save()))); assert.equal(again.H.mode(CAMP), 1); for (const bad of [null, 7, "x", { w: "no", c: [1, 2] }, { c: { a: 9, b: "2" } }]) { const q = new Hearths({ res: {} }, bad); assert.equal(q.cut.size, 0); assert.equal(q.warm, 1); } void F; });
test("a timber camp goes over to firewood by itself when the stores can hold no more timber, and rests when there is enough of both", () => { const { R, H } = town([CAMP, STORE, ...HOMES]); H.known = true; assert.equal(H.next(CAMP), "timber"); R.res.logs = R.cap.wood + 5; assert.equal(H.next(CAMP), "split"); assert.match(H.tells(CAMP), /no more timber/); assert.ok(Math.abs(H.gives(R.yards.get(CAMP.id)) / R.yards.get(CAMP.id).fells - SPLIT) < 1e-6); R.res.firewood = R.cap.firewood; assert.equal(H.next(CAMP), null); R.res.logs = 0; assert.equal(H.next(CAMP), "timber"); H.set(CAMP, 2); assert.equal(H.next(CAMP), null); R.res.firewood = 0; assert.equal(H.next(CAMP), "split"); H.set(CAMP, 1); assert.deepEqual([0, 1, 2, 3].map((t) => H.next(CAMP, t)), ["timber", "split", "timber", "split"]); });
test("every hearth burns in winter, a little in spring and autumn, and nothing in summer", () => { const { R, H, K } = town([CAMP, STORE, ...HOMES]); R.spare = 0; const burnt = (c) => { R.res.firewood = 500; H.pass(1, c); return 500 - R.res.firewood; }; assert.ok(Math.abs(burnt(1) - K.tables() * BURN) < 1e-6); assert.ok(burnt(.3) > 0 && burnt(.3) < burnt(1) / 3 + 1e-6); assert.equal(burnt(0), 0); });
test("without firewood the houses go cold: people say so, get less done and are worn down, but nobody dies of it; a fire puts it right", () => { const { R, H } = town([STORE, ...HOMES]), P = R.people, p = P.L.find((q) => P.age(q) > 20 && P.age(q) < 40); R.spare = 0; R.chill = 1; R.res.firewood = 0; for (let i = 0; i < 12; i++) H.pass(1); assert.ok(H.warm < .1 && H.cold()); const n = P.needs(p).find((q) => q.k === "Warmth"); assert.ok(n && n.v === 0); assert.match(n.t, /cold/); assert.ok(H.joy() < -4); for (let i = 0; i < 90 * 60; i++) P.tick(1, Date.now()); assert.ok(p.hp >= FRAIL - 1 && p.hp <= FRAIL + 1, String(p.hp)); R.res.firewood = 2000; for (let i = 0; i < 12; i++) H.pass(1); assert.ok(H.warm > .9 && !H.cold()); assert.ok(H.joy() > 0); assert.equal(P.needs(p).find((q) => q.k === "Warmth").v, 1); R.chill = 0; assert.equal(P.needs(p).find((q) => q.k === "Warmth"), undefined); assert.equal(H.joy(), 0); assert.ok(H.smoke() === 1); R.chill = 1; assert.ok(H.smoke() > 1.2); H.warm = 0; assert.ok(H.smoke() < .5); });
test("while he is away the wood comes in and burns at one pace, whatever the season does meanwhile", () => { const { R, H, K } = town([CAMP, STORE, ...HOMES]), need = K.tables() * BURN; R.spare = 0; H.turns = true; const now = DAWN + 9 * YEAR + 10 * 36e5; /* ten hours into the snow */ assert.equal(seasonAt(now), "winter"); const come = H.income(); assert.ok(come > 0); R.res.firewood = 300; H.away(60, now); const left = 300 + (come - need) * 60 * .5; assert.ok(Math.abs(R.res.firewood - Math.max(0, Math.min(R.cap.firewood, left))) < 2, `${R.res.firewood} against ${left}`); /* and across the turn from summer nothing burns before it */ const sum = DAWN + 9 * YEAR + 4 * day; assert.equal(seasonAt(sum), "summer"); R.yards.get(CAMP.id).fells = 0; R.res.firewood = 300; H.away(480, sum); assert.equal(R.res.firewood, 300); R.free = true; R.res.firewood = 5; H.away(400, now); assert.equal(R.res.firewood, 5); assert.ok(!H.cold()); });
test("Sebastian says so in good time, and only when there is reason", () => { const { R, H } = town([STORE, ...HOMES]); R.spare = 0; R.rate.food = 1; H.turns = true; const real = Date.now, set = (t) => { Date.now = () => t; }; try { set(DAWN + 9 * YEAR + 5.6 * day); R.res.firewood = 0; assert.ok(counsel(R, 9).some((o) => /Winter comes in .*Tell a lumber camp/.test(o.t))); R.res.firewood = 1e6; assert.ok(!counsel(R, 9).some((o) => /Winter comes/.test(o.t))); set(DAWN + 9 * YEAR + 3.5 * day); R.res.firewood = 0; assert.ok(!counsel(R, 9).some((o) => /Winter comes/.test(o.t))); } finally { Date.now = real; } assert.equal(span(30), "30 minutes"); assert.equal(span(60), "an hour"); assert.equal(span(1500), "a day"); assert.equal(span(4400), "3 days"); });
test("kilns and vats burn it before good timber, but never the last of it", () => { const { R, T } = town([STORE, ...HOMES]), w = waysOf(R, "limekiln"); assert.deepEqual(w.map((q) => Object.keys(q.need).sort().join()), ["coal,stone", "firewood,stone", "logs,stone"]); assert.ok(waysOf(R, "charcoal")[0].need.firewood && waysOf(R, "tannery").every((q) => !q.need.firewood)); void T; });
test("the firewood, the sledge and the bundle are modeled, and nothing in them is bare", () => { for (const k in FUEL) for (const lod of [0, 1, 2]) { const m = new Mesh(lod); FUEL[k](m); assert.ok(m.idx.length > 90, k); if (!lod) for (let i = 0; i < m.m.length; i += 4) assert.notEqual(m.m[i], 0, k); } const b = FUELGEAR.carryfirewood(); assert.ok(b.i.length > 300); });
test("glass from sand and fire: sand is dug once there is a glassworks, and there is as much glass as there are windows", () => { const R = town([STORE, B("glassworks", X, Y), ...HOMES]).R, w = waysOf(R, "glassworks"); assert.deepEqual(w.map((q) => Object.keys(q.need).sort().join()), ["coal,sand", "firewood,sand", "logs,sand"]); assert.ok(w[0].make(R).glass > w[1].make(R).glass); R.comforts.glazed = R.comforts.tables(); R.res.glass = 40; assert.equal(w[1].make(R), null); const pit = B("quarry", X + 9, Y), dug = (list) => [...town(list).R.yards.values()].some((y) => y.make.sand > 0); assert.ok(!dug([STORE, pit, ...HOMES])); assert.ok(dug([STORE, pit, B("glassworks", X, Y), ...HOMES])); });
test("glass goes into the windows, keeps the wind out, and breaks in time", () => { const { R, K, H } = town([STORE, ...HOMES]), n = K.tables(), p = R.people.L[0]; R.spare = 0; assert.equal(K.panes(), 0); assert.ok(!R.people.needs(p).some((q) => q.k === "Windows")); const bare = H.burns(1), joy = K.joy(); R.res.glass = n + 3; K.pass(.1); assert.equal(K.glazed, n); assert.ok(R.res.glass >= 2 && R.res.glass <= 3); assert.equal(K.panes(), 1); assert.ok(Math.abs(H.burns(1) / bare - .7) < 1e-6); assert.ok(K.joy() > joy + 1); assert.equal(R.people.needs(p).find((q) => q.k === "Windows").v, 1); R.res.glass = 0; for (let i = 0; i < 48; i++) K.pass(60); assert.ok(K.glazed < n && K.glazed > n * .3, String(K.glazed)); const save = JSON.parse(JSON.stringify(K.save())), again = new Comforts(R, save); assert.equal(again.glazed, K.glazed); });

test("A timber backlog cannot block orders for firewood at winter camp",()=>{
  const {R,H,F}=town([CAMP,STORE,...HOMES]);
  R.res.logs=R.cap.wood-R.res.beams-R.res.planks;
  R.res.firewood=0;
  H.set(CAMP,2);
  const y=R.yards.get(CAMP.id);
  y.goods.logs=425;
  let split=false,carried=false;
  // Isolate the camp and delivery crews so trade and passive income
  // cannot clear space in the full timber store during the check.
  for(let i=0;i<4200;i++){
    F.step(.1);R.haul.step(.1);
    if(F.gangs.some(g=>g.st==="split"))split=true;
    if(R.haul.hands.some(h=>h.of===CAMP.id&&h.st==="back"&&h.load.firewood>0))carried=true;
    if(carried && R.res.firewood>10)break;
  }
  assert.ok(split && carried,"firewood from a whole tree actually left the yard");
  assert.ok(R.res.firewood>10);
  assert.equal(y.goods.logs,425);
  assert.equal(F.brought,0);
});

test("With one product blocked, four gangs can stage only one load of the other before pickup",()=>{
  for(const fire of [true,false]){
    const camp={...CAMP,level:5};
    const {R,H,F,W}=town([camp,STORE,...HOMES]);
    H.set(camp,fire?2:0);
    R.res.logs=fire?R.cap.wood-R.res.beams-R.res.planks:0;
    R.res.firewood=fire?0:R.cap.firewood;
    const y=R.yards.get(camp.id),blocked=fire?"logs":"firewood",wanted=fire?"firewood":"logs";
    y.goods[blocked]=425;
    // Keep hauling stopped deliberately while four gangs compete for the landing.
    const advance=()=>{for(let i=0;i<4500;i++)F.step(.1);};
    advance();
    assert.equal(F.gangs.length,4);
    assert.equal(W.cut.size,1);
    assert.equal(y.goods[blocked],425);
    assert.ok(y.goods[wanted]>0);
    assert.equal(F.gangs.filter(g=>g.st!=="rest").length,0);
    assert.match(F.say(camp),/pickup/i);
    y.goods[wanted]=0;
    advance();
    assert.equal(W.cut.size,2);
    assert.ok(y.goods[wanted]>0);
    y.goods[wanted]=0;
    R.res.firewood=R.cap.firewood;
    R.res.logs=R.cap.wood;
    advance();
    assert.equal(W.cut.size,2,"no new tree with both stores full");
  }
});

test("A blocked rack one log short of capacity still has a single winter relief pickup",()=>{
  const camp={...CAMP,level:5}, {R,H,F,W}=town([camp,STORE,...HOMES]);
  R.res.logs=R.cap.wood-R.res.beams-R.res.planks;
  R.res.firewood=0;
  H.set(camp,2);
  const y=R.yards.get(camp.id);
  y.goods.logs=419;
  // A split tree needs more room than the last slot. The rest of the rack
  // cannot move because the timber store is full. Run with no carriers first.
  for(let i=0;i<4500;i++)F.step(.1);
  assert.equal(W.cut.size,1);
  assert.ok(y.goods.firewood>20);
  assert.equal(y.goods.logs,419);
  for(let i=0;i<4200 && !R.res.firewood;i++)R.haul.step(.1);
  assert.ok(R.res.firewood>0);
  assert.equal(y.goods.logs,419);
});

test("every new town starts in early spring, whenever it is founded; towns already standing keep their clock", async () => {
  const { EARLY_SPRING } = await import(J + "winter.js");
  assert.ok(EARLY_SPRING > .17 && EARLY_SPRING < .25, "just inside spring");
  const anchor = DAWN + 9 * YEAR + 10 * 36e5; /* ten hours into the shared clock's snow */
  assert.equal(seasonAt(anchor), "winter");
  assert.equal(seasonAt(anchor, anchor), "spring");
  assert.equal(seasonAt(anchor + 1.6 * day, anchor), "spring");
  assert.equal(seasonAt(anchor + 1.8 * day, anchor), "summer");
  assert.equal(seasonAt(anchor + 5.1 * day, anchor), "autumn");
  assert.equal(seasonAt(anchor + 5.3 * day, anchor), "winter");
  assert.equal(seasonAt(anchor + YEAR, anchor), "spring", "and again the next year");
  const u = untilWinter(anchor, anchor);
  assert.ok(Math.abs(u - 5.18 * 24 * 60) < 1, `first winter ${u} minutes out`);
  assert.equal(seasonAt(anchor + (u + 1) * 6e4, anchor), "winter");
  const n = nextTurn(anchor, anchor);
  assert.equal(n.s, "summer"); assert.ok(Math.abs(n.at - anchor - 1.68 * day) < 6e4);
  /* no anchor: the old shared clock, exactly */
  for (const d of [0, .5, 2, 4, 5.5, 6.7]) { const t = DAWN + 9 * YEAR + d * day; assert.equal(seasonAt(t, null), seasonAt(t)); assert.equal(seasonAt(t, undefined), seasonAt(t)); assert.equal(untilWinter(t, null), untilWinter(t)); assert.equal(nextTurn(t, null).at, nextTurn(t).at); }
  /* a brand-new town stamps its anchor and keeps it through a save; an old save has none and gains none */
  const fresh = new Hearths({ res: {} }, null);
  assert.ok(Number.isFinite(fresh.springAt) && Math.abs(fresh.springAt - Date.now()) < 6e4);
  assert.equal(seasonAt(fresh.springAt, fresh.springAt), "spring");
  const again = new Hearths({ res: {} }, JSON.parse(JSON.stringify(fresh.save())));
  assert.equal(again.springAt, fresh.springAt);
  const old = new Hearths({ res: {} }, { w: 1, k: 0, c: {} });
  assert.equal(old.springAt, null); assert.equal(old.save().s, undefined);
  assert.equal(new Hearths({ res: {} }).springAt, null);
  fresh.turns = true;
  assert.equal(fresh.chill(fresh.springAt), CHILL.spring);
  assert.equal(fresh.chill(fresh.springAt + 5.3 * day), CHILL.winter);
});
