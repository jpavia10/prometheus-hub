// Compare four paid houses in five layouts, with and without a warehouse.
// Times are simulated seconds. One tick is a tenth of a second.
const root = new URL("../../pillars/mythos/fort/js/", import.meta.url).href;
const { Realm } = await import(root + "realm.js"),
  { Haul } = await import(root + "haul.js"),
  { footFor, tilesOf } = await import(root + "pieces.js");

function benchmark(ware, dx, dy, spacing, level) {
  let serial = 0;
  function piece(type, x, y, lv = 1) {
    const foot = footFor(type, 0);
    return { id: "b" + ++serial, type, x, y, rotation: 0, level: lv, ...(foot ? { foot } : {}) };
  }
  let list = ware ? [piece("warehouse", 2500, 2500)] : [];
  const w = {
    plot: { x0: 2125, y0: 2125 },
    town: () => list,
    camp: [2504.6, 2502.6],
    name: (x, y) =>
      list.find((b) => tilesOf(b).some(([a, c]) => a === Math.floor(x) && c === Math.floor(y)))?.type || null,
    get: (x, y) => list.filter((b) => tilesOf(b).some(([a, c]) => a === x && c === y)),
    bigAt: () => null,
    stack: () => 1,
    steps: () => 0,
    h: () => 0,
    top: () => 1,
    climb: () => 0,
    wet: () => false,
    steep: () => false,
  };
  const r = new Realm(w, null, 1e12),
    h = new Haul(r);
  r.peace = true;
  Object.assign(r.res, { logs: 3000, beams: 3000, planks: 3000, stone: 3000 });
  const homes = [],
    first = [],
    done = [];
  let travel = 0;
  for (let i = 0; i < 4; i++) {
    const b = piece("house", 2500 + dx + i * spacing, 2500 + dy, level);
    if (!r.pay(r.worth(b), 1, b.type)) throw Error("pay");
    homes.push(b);
    list.push(b);
    r.changed([b]);
    r.job(b, "up");
  }
  let seconds = 0;
  for (let i = 0; i < 12000 && done.filter(Boolean).length < 4; i++) {
    r.step(0.1);
    r.events.splice(0);
    seconds = (i + 1) / 10;
    for (const hnd of h.hands) if (hnd.cart && hnd.st === "carry") travel++;
    for (const [j, b] of homes.entries()) {
      const site = r.works[b.id];
      if (!site) done[j] ??= seconds;
      else if (Object.values(site.got).some(Boolean)) first[j] ??= seconds;
    }
  }
  if (first.filter(Boolean).length !== 4 || done.filter(Boolean).length !== 4)
    throw Error("incomplete deliveries");
  return { ware, dx, dy, spacing, level, first, done, end: seconds, travel };
}
for (const wh of [false, true])
  for (const d of [
    [-6, 8, 3, 1],
    [5, 5, 2, 1],
    [-10, 15, 4, 1],
    [-4, 5, 3, 2],
    [5, 8, 3, 2],
  ])
    console.log(JSON.stringify(benchmark(wh, ...d)));
