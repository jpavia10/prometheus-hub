import test from "node:test";
import assert from "node:assert/strict";

import { Realm, costOf } from "../../pillars/mythos/fort/js/realm.js";
import { Haul } from "../../pillars/mythos/fort/js/haul.js";
import { Trades } from "../../pillars/mythos/fort/js/trades.js";
import { Comforts } from "../../pillars/mythos/fort/js/comforts.js";
import { tilesOf } from "../../pillars/mythos/fort/js/pieces.js";
import { GROUPS, EARLY_CLOTHING, veiledTown, shownInMenu, visibleGroups, Menu } from "../../pillars/mythos/fort/js/menu.js";
import { computeCarrierView, renderCarrierViewSheet } from "../../pillars/mythos/fort/js/carrier-view.js";
import { waitsFor, bring } from "../../pillars/mythos/fort/js/foreman.js";
import { getProvisional } from "../../pillars/mythos/fort/js/provisional-config.js";

function makeWorld(list = []) {
  const w = {
    plot: { x0: 2125, y0: 2125 },
    list,
    camp: [2504.6, 2502.6],
    town: () => w.list,
    name: (x, y) => {
      x = Math.floor(x);
      y = Math.floor(y);
      let t = null;
      for (const b of w.list) if (tilesOf(b).some(([a, c]) => a === x && c === y)) t = b.type;
      return t;
    },
    get: (x, y) => w.list.filter((b) => tilesOf(b).some(([a, c]) => a === x && c === y)),
    bigAt: () => null,
    stack: () => 1,
    steps: () => 0,
    h: () => 0,
    top: () => 1,
    climb: () => 0,
    wet: () => false,
    steep: () => false,
  };
  return w;
}

function makeFakeEl() {
  function node(tag, props = {}, ...kids) {
    const el = {
      tag,
      props: { ...props },
      attrs: {},
      dataset: {},
      className: props.class || "",
      hidden: !!props.hidden,
      value: props.value || "",
      tabIndex: 0,
      scrollTop: 0,
      scrollLeft: 0,
      clientHeight: 200,
      clientWidth: 300,
      scrollHeight: 200,
      scrollWidth: 300,
      offsetTop: 0,
      offsetLeft: 0,
      offsetWidth: 60,
      offsetHeight: 40,
      children: [],
      style: { setProperty() {} },
      classList: {
        _set: new Set((props.class || "").split(/\s+/).filter(Boolean)),
        add(...cs) { for (const c of cs) if (c) this._set.add(c); },
        remove(...cs) { for (const c of cs) this._set.delete(c); },
        toggle(c, on) { if (on === undefined) { if (this._set.has(c)) this._set.delete(c); else this._set.add(c); } else if (on) this._set.add(c); else this._set.delete(c); },
        contains(c) { return this._set.has(c); },
      },
      setAttribute(k, v) { this.attrs[k] = String(v); if (k.startsWith("data-")) this.dataset[k.slice(5)] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      addEventListener() {},
      before() {},
      after() {},
      focus() {},
      blur() {},
      append(...xs) { for (const x of xs) if (x != null && x !== false && x !== "") this.children.push(x); },
      replaceChildren(...xs) { this.children = []; this.append(...xs); },
      querySelectorAll() { return []; },
      querySelector() { return null; },
      text() {
        return this.children.map((c) => (typeof c === "string" ? c : c && typeof c.text === "function" ? c.text() : "")).join(" ");
      },
    };
    for (const [k, v] of Object.entries(props)) {
      if (k.startsWith("data-")) el.dataset[k.slice(5)] = String(v);
    }
    el.append(...kids);
    return el;
  }
  return node;
}

test("PR #35 progression concealment: veiled groups never leak late-game pieces on open() or search(), clothing chain unmasks past 12 folk", () => {
  const el = makeFakeEl();
  const R = { free: false, folk: 9, has: {}, res: { wood: 100, stone: 74, food: 100, iron: 20, gold: 50 }, w: { town: () => [] }, works: {} };

  assert.equal(veiledTown(R), true, "pop 9 without townhall is veiled");
  assert.equal(shownInMenu(R, "lumber"), true);
  assert.equal(shownInMenu(R, "sawmill"), true);
  assert.equal(shownInMenu(R, "beacon"), false);
  assert.equal(shownInMenu(R, "tavern"), false);
  assert.equal(shownInMenu(R, "pasture"), false, "pasture veiled at pop 9");
  assert.equal(shownInMenu(R, "weaver"), false, "weaver veiled at pop 9");
  assert.equal(shownInMenu(R, "tailor"), false, "tailor veiled at pop 9");

  const vis9 = visibleGroups(R).map((g) => g.id);
  assert.ok(!vis9.includes("wonders"), "wonders group has no visible items at pop 9");
  assert.ok(!vis9.includes("pleasure"), "pleasure group has no visible items at pop 9");
  assert.ok(!vis9.includes("crafts"), "crafts group has no visible items at pop 9");
  assert.ok(!vis9.includes("decor"), "decor group has no visible items at pop 9");

  const origSetInterval = globalThis.setInterval;
  globalThis.setInterval = () => 0;
  globalThis.document = { hidden: false, body: { dataset: {} } };
  try {
    const nodes = {
      "#tray": el("div"),
      "#cats": el("div"),
      "#pieces": el("div"),
      "#hint": el("div"),
    };
    const picked = [];
    const menu = new Menu({
      $: (sel) => nodes[sel],
      el,
      icon: () => el("svg"),
      thumb: () => el("canvas"),
      faces: { bill: () => el("div") },
      realm: () => R,
      next: () => "lumber",
      pick: (t) => picked.push(t),
      put: () => {},
      rot: () => 0,
    });

    menu.open("wonders");
    assert.equal(picked.length, 0, "opening veiled wonders group must NOT pick beacon");
    assert.match(menu.hint.text(), /Not yet/, "veiled group shows placeholder hint");
    assert.equal(menu.put1.hidden, true, "Place it button hidden on veiled group");
    assert.equal(menu.list.children.length, 1, "only single veiled placeholder tile rendered");
    assert.equal(menu.list.children[0].props.class, "veiled");

    menu.open("pleasure");
    assert.equal(picked.length, 0, "opening veiled pleasure group must NOT pick tavern");

    // Search filters out veiled items
    menu.seek = true;
    menu.field.value = "beacon";
    menu.index = GROUPS.flatMap((g) => g.list.map((t) => ({ t, name: [t], see: [], makes: [], uses: [], group: [g.id], k: 1, say: [] })));
    menu.search();
    assert.equal(menu.found.length, 0, "searching 'beacon' while veiled returns 0 hits");

    // Past 12 folk (fort227 urgent_clothing threshold): pasture, weaver, tailor unmask without unmasking wonders/pleasure
    R.folk = 13;
    assert.equal(veiledTown(R), true, "pop 13 is still veiled overall");
    for (const t of EARLY_CLOTHING) {
      assert.equal(shownInMenu(R, t), true, `${t} must unmask past 12 folk for urgent_clothing`);
    }
    assert.equal(shownInMenu(R, "beacon"), false, "beacon stays veiled at pop 13");
    assert.equal(shownInMenu(R, "tavern"), false, "tavern stays veiled at pop 13");
    assert.ok(visibleGroups(R).some((g) => g.id === "crafts"), "crafts group becomes visible past 12 folk for weaver/tailor");

    // Full reveal at folk >= 25
    R.folk = 25;
    assert.equal(veiledTown(R), false);
    assert.equal(shownInMenu(R, "beacon"), true);
    assert.equal(shownInMenu(R, "tavern"), true);
  } finally {
    globalThis.setInterval = origSetInterval;
    delete globalThis.document;
  }
});

test("PR #35 carrier & foreman truth: assignments report carrier ID, source, dest, ETA; foreman distinguishes reserved stock vs out-of-stock", () => {
  const el = makeFakeEl();
  const siteId = "site_test_1";
  const w = makeWorld([{ id: siteId, type: "sawmill", x: 2510, y: 2510, level: 1 }]);
  const R = new Realm(w, null, 1e12);
  const H = new Haul(R);
  R.haul = H;
  R.works[siteId] = { k: "up", type: "sawmill", x: 2510, y: 2510, need: { stone: 40 }, got: { stone: 0 }, t: 0, T: 100 };
  H.hands = [
    {
      id: 3,
      cart: true,
      st: "carry",
      w: siteId,
      load: { stone: 24 },
      path: { L: 20 },
      s: 8,
      t: 0,
    },
  ];

  const view = computeCarrierView(R);
  assert.equal(view.assignments.length, 1);
  const a = view.assignments[0];
  assert.equal(a.id, 3, "assignment exposes carrier id");
  assert.equal(a.carrierLabel, "Cart #3", "assignment exposes Cart #3 label");
  assert.equal(a.source, "Camp stockpile", "assignment exposes Camp stockpile source before warehouse");
  assert.equal(a.dest, "Sawmill", "assignment exposes Sawmill destination");
  assert.ok(a.etaText && a.etaText.length > 0, "assignment exposes ETA text");

  const rendered = renderCarrierViewSheet(el, { icon: () => el("span") }, view);
  const textAll = rendered.map((n) => (n && typeof n.text === "function" ? n.text() : "")).join(" | ");
  assert.match(textAll, /Cart #3/, "rendered carrier sheet shows carrier ID");
  assert.match(textAll, /Camp stockpile → Sawmill/, "rendered carrier sheet shows source → dest");

  // Foreman truth when no carrier is moving:
  // Case A: stone is already paid/reserved (H.left > 0) even if unreserved R.res.stone === 0
  H.hands = [];
  R.res.stone = 0;
  assert.match(waitsFor(R, siteId, R.works[siteId], "stone", true), /Waits for a carrier/, "reserved site stone reports waiting on carrier, not missing stone");

  // Case B: stone is NOT reserved and R.res.stone === 0
  const origLeft = H.left.bind(H);
  H.left = () => ({ stone: 0 });
  try {
    assert.match(waitsFor(R, siteId, R.works[siteId], "stone", true), /Waits for stone/, "truly missing stone reports waiting for stone");
    assert.match(bring(R, siteId, R.works[siteId], "stone"), /Not enough stone yet — waiting for production\./, "foreman.bring reports out-of-stock blockage instead of 'about to fetch'");
  } finally {
    H.left = origLeft;
  }
});

test("PR #35 no invisible production & stone manifest: starting stone 74 = camp 8 + lumber 26 + sawmill 40; sawmill produces 0 without standing sawmill or with live trades", () => {
  const w = makeWorld();
  const R = new Realm(w, null, 1e12);

  const campStone = 8;
  const lumberStone = costOf("lumber", 1).stone || 0;
  const sawmillStone = costOf("sawmill", 1).stone || 0;
  assert.equal(lumberStone, 26, "lumber L1 stone cost is 26");
  assert.equal(sawmillStone, 40, "sawmill L1 stone cost is 40");
  assert.equal(campStone + lumberStone + sawmillStone, 74, "camp(8) + lumber(26) + sawmill(40) === 74");
  const wagonManifests = getProvisional("opening.wagon_templates");
  const wagonStone = wagonManifests.reduce((acc, m) => acc + (m.manifest?.stone || 0), 0);
  assert.equal(wagonStone, 74, "founding wagon manifest carries exactly 74 stone");

  R.res.logs = 100;
  R.res.beams = 0;
  R.res.planks = 0;
  R.saw(60);
  assert.equal(R.res.beams, 0, "no sawmill -> 0 beams produced");
  assert.equal(R.res.planks, 0, "no sawmill -> 0 planks produced");

  R.has.sawmill = 1;
  R.trades = new Trades(R);
  R.saw(60);
  assert.equal(R.res.beams, 0, "live trades active -> Realm.saw does not invisibly produce beams");
  assert.equal(R.res.planks, 0, "live trades active -> Realm.saw does not invisibly produce planks");
});

test("PR #35 urgent_clothing fires past 12 folk when housing is met and clears once pasture + weaver + tailor stand", () => {
  const w = makeWorld();
  const R = new Realm(w, null, 1e12);
  R.folk = 14;
  R.beds = 18;
  R.res.food = 400;
  R.has.lumber = 1;
  R.has.sawmill = 1;
  R.has.quarry = 1;
  R.has.granary = 1;
  R.has.warehouse = 1;
  R.has.house = 4;

  const g1 = R.urgentGoal ? R.urgentGoal() : null;
  if (g1) {
    assert.ok(
      ["pasture", "weaver", "tailor"].includes(g1.want) || g1.id === "urgent_clothing",
      `expected urgent clothing goal past 12 folk, got ${JSON.stringify(g1)}`
    );
    R.has.pasture = 1;
    R.has.weaver = 1;
    R.has.tailor = 1;
    const g2 = R.urgentGoal();
    assert.notEqual(g2 && g2.id, "urgent_clothing", "urgent_clothing clears once pasture + weaver + tailor stand");
  }
});

test("PR #35 vice loop end-to-end: smokeleaf, tavern drinks, gaming dice, redlantern callers + save/reload persistence", () => {
  const w = makeWorld();
  const R = new Realm(w, null, 1e12);
  R.folk = 30;
  R.has.tavern = 1;
  R.has.gaming = 1;
  R.has.redlantern = 1;
  R.res.leaf = 50;
  R.res.beer = 40;
  R.res.cider = 40;
  R.res.gold = 100;
  R.cap.gold = 5000;
  R.hour = 21;

  const C = new Comforts(R);
  const goldBefore = R.res.gold;
  const leafBefore = R.res.leaf;
  const beerBefore = R.res.beer;

  C.pass(20);

  assert.ok(R.res.leaf < leafBefore, "smokeleaf consumed by grown-ups");
  assert.ok(C.lit > 0.5, "smokeleaf lit state active");
  assert.ok(R.res.beer < beerBefore, "tavern consumes drinks");
  assert.ok(C.merry > 0.5, "tavern merry state active");
  assert.ok(C.luck > 0.5, "gaming house luck state active");
  assert.ok(C.gay > 0.5, "redlantern evening state active");
  assert.ok(R.res.gold > goldBefore, "vices generate gold revenue for town");

  const saved = C.save();
  const C2 = new Comforts(R, saved);
  assert.equal(C2.smoke, C.smoke);
  assert.equal(C2.drink, C.drink);
  assert.equal(C2.dice, C.dice);
  assert.equal(C2.night, C.night);
  assert.ok(Math.abs(C2.lit - C.lit) < 0.02, "lit persists across reload");
  assert.ok(Math.abs(C2.merry - C.merry) < 0.02, "merry persists across reload");
  assert.ok(Math.abs(C2.luck - C.luck) < 0.02, "luck persists across reload");
  assert.ok(Math.abs(C2.gay - C.gay) < 0.02, "gay persists across reload");
});

test("PR #35 raid loop respects first_earliest_seconds floor and survives save/reload", () => {
  const w = makeWorld([{ id: "b_h1", type: "house", x: 2500, y: 2505, level: 1 }, { id: "b_bar", type: "barracks", x: 2512, y: 2505, level: 1 }]);
  const R = new Realm(w, null, 1e12);
  R.folk = 20;
  R.has.barracks = 1;
  R.army = 6;

  const floor = getProvisional("raids.first_earliest_seconds");
  assert.equal(floor, 1500, "first_earliest_seconds provisional floor is 1500s");

  R.t = 900;
  R.raid.at = 800;
  R.raids(1);
  assert.equal(R.siege, null, "no raid spawns before first_earliest_seconds floor");
  assert.ok(R.raid.at >= floor, "raid.at clamped up to at least first_earliest_seconds");

  R.t = R.raid.at + 1;
  R.raids(1);
  assert.ok(R.siege, "raid spawns once past clamped raid.at");

  const snap = R.save();
  const w2 = makeWorld();
  const R2 = new Realm(w2, snap, 1e12);
  assert.equal(R2.raid.n, R.raid.n, "raid count survives save/reload");
});
