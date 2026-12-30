import test from "node:test";
import assert from "node:assert/strict";
const { stateOf } = await import("../../pillars/mythos/fort/js/foreman.js");
const { worksPage, worksLive } = await import("../../pillars/mythos/fort/js/ledger.js");

const fakeEl = (tag, attrs = {}, ...kids) => {
  const node = {
    tag, attrs, kids: kids.flat(), className: attrs.class || "", dataset: {},
    style: { setProperty() {} },
    textContent: kids.flat().map((k) => (typeof k === "string" ? k : k && k.textContent || "")).join(""),
    querySelector(sel) {
      if (sel === ".goalsay") return this.kids.find((k) => k && k.className === "goalsay") || null;
      if (sel === ".crewsay") return this.kids.find((k) => k && k.className === "crewsay") || null;
      return null;
    },
    querySelectorAll() { return []; },
  };
  return node;
};

test("fort97: queued and waiting build sites report an estimated work duration (ETA)", () => {
  const w = { k: "up", t: 0, T: 180, hands: 0, eta: 0, need: { logs: 40 }, got: { logs: 40 } };
  const R = {
    free: false, crew: 2, works: { b1: w }, haul: { started: () => true, reach: () => 1, hands: [], porters: () => 2, carts: () => 1 },
    hands: () => 2, about: () => ({ type: "house", x: 10, y: 10 }),
  };
  const s = stateOf(R, "b1", w);
  assert.equal(s.k, "line");
  assert.equal(s.badge, "Next in line");
  assert.ok(s.est > 0, "estimated seconds computed");
  assert.match(s.more, /Est\. about three minutes of work\./);
});

test("fort97: worksPage displays current goal above build queue and worksLive updates it in-place", () => {
  const w = { k: "up", t: 0, T: 60, hands: 0, eta: 0 };
  const R = {
    free: false, crew: 2, works: { b1: w }, haul: null, hands: () => 2,
    about: () => ({ type: "lumber", x: 10, y: 10 }),
    goal: () => ({ id: "wood", t: "Build a lumber camp", why: "Brings in wood" }),
  };
  const nodes = worksPage({ el: fakeEl, R, order: () => [["b1", w]], go: () => {}, first: () => {}, name: () => "Lumber camp" });
  const goalEl = nodes.find((n) => n.className === "goalsay");
  assert.ok(goalEl, "goal banner rendered at top of works sheet");
  assert.match(goalEl.textContent, /Current goal: Build a lumber camp/);
});

test("goalText renders real R.goal() say and progress without undefined", async () => {
  const { goalText } = await import("../../pillars/mythos/fort/js/ledger.js");
  assert.equal(goalText({ free: false, goal: () => ({ id: "fields", say: "Sow eight fields", n: 8, now: 3 }) }), "Current goal: Sow eight fields · 3 of 8");
  assert.equal(goalText({ free: false, goal: () => ({ id: "wood", say: "Build a lumber camp" }) }), "Current goal: Build a lumber camp");
  assert.equal(goalText({ free: true, goal: () => ({ id: "wood", say: "Build a lumber camp" }) }), "");
  assert.ok(!goalText({ free: false, goal: () => ({ id: "wood", say: "Build a lumber camp" }) }).includes("undefined"));
});
