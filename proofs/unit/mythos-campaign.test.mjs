/* Mythos synthetic campaign proof: one invented world through the whole loop (tools/review/mythos_campaign.mjs), and
   proof that it never touches the player's own saved worlds. Synthetic data only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { runCampaign, memoryStorage } from "../../tools/review/mythos_campaign.mjs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const at = (log, stage) => log.find((e) => e.stage === stage);

/* a stand-in for the player's own worlds, already saved on this device */
function playersDevice() {
  const own = M.createWorld({ id: "w-own", name: "A world of the player's", seed: 1, now: "2026-12-01T00:00:00.000Z" }).world;
  const storage = memoryStorage();
  assert.ok(M.createStore(storage).save(own, 0).ok);
  storage.writes.length = 0;
  return { storage, own: storage.getItem("prometheus.mythos.worlds"), active: storage.getItem("prometheus.mythos.activeWorld") };
}

test("the loop: blank world, defined by the player, explored, decided, spent, travelled, remembered, repaired or worsened", () => {
  const { log, w } = runCampaign();
  /* blank until defined: no setting, no stats, no places, and only facts, omens and dice to offer */
  assert.deepEqual(at(log, "blank world").blank, { fields: 0, characters: 0, places: 0, verbs: ["fact: <new fact>", "in <N> turns: <one change> (it happens then, not now)", "roll NdS[+M] [vs T then … else …]"] });
  /* exploration, travel and discovery come from the world's own rules */
  const explore = at(log, "exploration and travel");
  assert.ok(explore.story.some((x) => /ledgers/.test(x)) && explore.changes.includes("Lamp oil: 4 → 3") && explore.changes.includes("Hour: 0 → 1"));
  const found = at(log, "discovery");
  assert.ok(found.story.some((x) => /^Meanwhile, Tollkeepers/.test(x)) && found.story.some((x) => /^A new chance: Bargain/.test(x)));
  assert.ok(at(log, "travel into a decision").story.some((x) => /runner/.test(x)));
  /* the decision has interpersonal and delayed consequences */
  const chose = at(log, "a meaningful decision");
  assert.ok(chose.changes.includes("Sefa & Orrin Trust: 1 → -1") && chose.story.some((x) => /^Foretold, in 3 turns/.test(x)));
  assert.ok(M.memoriesOf(w, "Orrin").some((m) => /deceived them/.test(m)));
  /* the apology's outcome is the dice's; either way the world says what it meant */
  const sorry = at(log, "relationship repair or deterioration");
  assert.ok(["success", "failure"].includes(sorry.outcome));
  if (sorry.outcome === "success") assert.equal(M.memoriesOf(w, "Orrin").slice(-1)[0], "Sefa made amends at Low Quay");
  else assert.ok(/deceived them/.test(M.memoriesOf(w, "Orrin").slice(-1)[0]));
  /* the foretold change arrives turns later, and spending resources completes the opportunity */
  const spent = at(log, "resources spent on an opportunity");
  assert.ok(spent.story.some((x) => /^As foretold: fact: The Tollkeepers seize/.test(x)) && spent.story.includes("Quest complete: Bargain with the Tollkeepers."));
  assert.ok(w.facts.includes("The Tollkeepers seize the debtors named on the page"));
});

test("save, close, reopen and play on; undo is a new revision; history verifies", () => {
  const { log, w, closed } = runCampaign();
  const r = at(log, "save, close, reopen");
  assert.equal(r.same, true);
  assert.deepEqual(r.history, []);
  /* the once-only runner doesn't come back, and the undo puts the party back on the quay */
  assert.ok(!at(log, "continue after reopening").story.some((x) => /runner/.test(x)));
  assert.equal(w.rev, closed.rev + 2);
  assert.equal(w.marks.at, "p-quay");
  assert.deepEqual(M.verifyHistory(w), []);
});

test("a branch from the decision plays the other choice, and the original is untouched", () => {
  const { w, b, decision } = runCampaign();
  assert.notEqual(b.id, w.id);
  assert.ok(b.facts.includes("Tollkeepers search the Low Quay"), "the branch's own foretold search arrived");
  assert.ok(!w.facts.includes("Tollkeepers search the Low Quay"));
  assert.ok((b.marks.lost || []).includes("q-bargain") && (w.marks.done || []).includes("q-bargain"));
  assert.ok((b.marks.over || []).includes("ag-hunt"));
  assert.equal(M.stateAt(w, decision.rev).ok, true);
  assert.equal(M.digest(M.stateAt(w, decision.rev).state), decision.digest);
});

test("the campaign never writes the player's worlds: it lives under the sandbox keys only", () => {
  const dev = playersDevice();
  const { w, b } = runCampaign({ storage: dev.storage });
  assert.ok(dev.storage.writes.length > 10);
  assert.ok(dev.storage.writes.every((k) => k.startsWith("prometheus.mythos.sandbox.")), dev.storage.writes.join(","));
  assert.equal(dev.storage.getItem("prometheus.mythos.worlds"), dev.own);
  assert.equal(dev.storage.getItem("prometheus.mythos.activeWorld"), dev.active);
  const mine = M.createStore(dev.storage).list();
  assert.deepEqual(mine.worlds.map((x) => x.id), ["w-own"]);
  const sandbox = M.createStore(dev.storage, { ...M.SANDBOX }).list();
  assert.deepEqual(sandbox.worlds.map((x) => x.id).sort(), [w.id, b.id].sort());
});

test("the same campaign is the same every time", () => {
  const a = runCampaign(), c = runCampaign();
  assert.equal(M.digest(a.w), M.digest(c.w));
  assert.equal(M.digest(a.b), M.digest(c.b));
});
