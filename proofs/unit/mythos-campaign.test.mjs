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
  const { log, w, closed, undone } = runCampaign();
  const r = at(log, "save, close, reopen");
  assert.equal(r.same, true);
  assert.deepEqual(r.history, []);
  /* the once-only runner doesn't come back, and the undo puts the party back on the quay */
  assert.ok(!at(log, "continue after reopening").story.some((x) => /runner/.test(x)));
  assert.equal(undone.rev, closed.rev + 2);
  assert.equal(undone.at, "p-quay");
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
  const { w, b, c } = runCampaign({ storage: dev.storage });
  assert.ok(dev.storage.writes.length > 10);
  assert.ok(dev.storage.writes.every((k) => k.startsWith("prometheus.mythos.sandbox.")), dev.storage.writes.join(","));
  assert.equal(dev.storage.getItem("prometheus.mythos.worlds"), dev.own);
  assert.equal(dev.storage.getItem("prometheus.mythos.activeWorld"), dev.active);
  const mine = M.createStore(dev.storage).list();
  assert.deepEqual(mine.worlds.map((x) => x.id), ["w-own"]);
  const sandbox = M.createStore(dev.storage, { ...M.SANDBOX }).list();
  assert.deepEqual(sandbox.worlds.map((x) => x.id).sort(), [w.id, b.id, c.id].sort());
});

test("the same campaign is the same every time", () => {
  const a = runCampaign(), c = runCampaign();
  assert.equal(M.digest(a.w), M.digest(c.w));
  assert.equal(M.digest(a.b), M.digest(c.b));
  assert.equal(M.digest(a.c), M.digest(c.c));
});

test("the widened world: a promise kept moves the market, the storyteller offers the engine's price, and the tide hides a theft", () => {
  const { log, w, offered } = runCampaign();
  assert.deepEqual(at(log, "the player widens the world").environment, ["Tide: Slack"], "the tide is the world's own, starting at its first state");
  assert.ok(at(log, "a promise").story.some((x) => /^Sefa promises Glass Market/.test(x)));
  const rest = at(log, "a rest by the brazier");
  assert.ok(rest.story.some((x) => /the rest took 2 turns/.test(x)) && rest.changes.includes("Low Quay standing: 0 → 1"));
  const kept = at(log, "a promise kept");
  assert.ok(kept.story.some((x) => /^Promise kept/.test(x)) && kept.changes.includes("Glass Market standing: 0 → 1"));
  /* offers come from the engine's own reading: the discounted price, and promises the world can check */
  const buy = offered.find((o) => o.kind === "buy");
  assert.equal(buy.intent, "buy Lamp oil at Glass Market");
  assert.match(buy.label, /1 Coin/);
  assert.ok(offered.some((o) => o.kind === "promise"));
  const bought = at(log, "a trade at the engine's price");
  assert.ok(bought.changes.includes("Coin: 7 → 6") && bought.story.some((x) => /1 less while Glass Market standing >= 1/.test(x)));
  /* at flood the watch can't see the archive: the key is taken unseen, and what it teaches is learned all the same */
  const theft = at(log, "a law, a theft and something learned");
  assert.ok(theft.story.some((x) => /^Unseen: the Lock key/.test(x)) && !theft.story.some((x) => /Archive Law is broken/.test(x)));
  assert.ok(theft.story.includes("Learned: The sluice hours. When the Tollkeepers open the lower locks."));
  assert.ok(M.promisesOf(w).some((v) => v.state === "kept"));
  assert.deepEqual(M.verifyHistory(w), []);
});

test("a branch from the widened world diverges in every system: a broken word, a law broken in sight, the full price", () => {
  const { log, w, c, widened } = runCampaign();
  assert.ok(at(log, "branch: a promise broken").changes.includes("Glass Market standing: 0 → -2"));
  const seen = at(log, "branch: a law broken in sight");
  assert.ok(seen.story.some((x) => /^Archive Law is broken/.test(x)) && seen.changes.includes("Tollkeepers Standing: 2 → 0"));
  assert.ok(at(log, "branch: the full price").changes.includes("Coin: 7 → 5"));
  /* the two worlds now disagree on each of these, and the original is untouched by the branch */
  const stand = (x, id) => x.standings.find((s) => s.id === id).value;
  assert.equal(stand(w, "sd-market"), 1);
  assert.equal(stand(c, "sd-market"), -2);
  assert.equal(stand(w, "sd-quay"), 1);
  assert.equal(stand(c, "sd-quay"), 0);
  assert.ok(M.promisesOf(c).some((v) => v.state === "broken") && !M.promisesOf(w).some((v) => v.state === "broken"));
  assert.ok(c.marks.broke && "lw-archive" in c.marks.broke && !(w.marks.broke && "lw-archive" in w.marks.broke));
  assert.equal(M.digest(M.stateAt(w, widened.rev).state), widened.digest);
  assert.deepEqual(M.verifyHistory(c), []);
});

test("minds and motives: Sefa works out the sluice hours, tells Orrin and fulfils his wish; the hasty branch diverges on both", () => {
  const { log, w, c, minded } = runCampaign();
  const people = at(log, "people with minds and motives");
  assert.deepEqual(people.minds, ["Sefa: nothing yet", "Orrin: nothing yet"]);
  assert.deepEqual(people.motives, ["Orrin wants to learn The sluice hours (open)", "Tollkeepers fears Tollkeepers Standing <= -3 (open)"]);
  /* the world teaches Sefa, by its own rule at the quay */
  const learn = at(log, "minds: Sefa works it out");
  assert.ok(learn.story.includes("Sefa learns The sluice hours.") && learn.changes.includes("Sefa knows The sluice hours: false → true"));
  /* Sefa tells Orrin as the turn's own action, a "told" beat; Orrin's wish ends the same turn with a "resolved" beat */
  const told = at(log, "minds: a telling, and a wish fulfilled");
  assert.equal(told.text, "Sefa tells Orrin about The sluice hours");
  assert.equal(told.story[told.kinds.indexOf("told")], "Sefa tells Orrin about The sluice hours.");
  assert.equal(told.story[told.kinds.indexOf("resolved")], "Orrin no longer wants to learn The sluice hours: Orrin now knows The sluice hours.");
  assert.ok(told.changes.includes("Orrin knows The sluice hours: false → true") && told.changes.includes("Orrin wants to learn The sluice hours (ended): false → true"));
  /* in the main world the law was never broken in sight, so the Tollkeepers' fear is open and has never acted */
  const state = (x, id) => M.motivesOf(x).find((m) => m.id === id).state;
  assert.equal(state(w, "mo-orrin"), "ended");
  assert.equal(state(w, "mo-toll"), "open");
  assert.ok(!log.filter((e) => !/^branch/.test(e.stage)).some((e) => (e.kinds || []).includes("motive")));
  assert.ok(!w.facts.includes("The Tollkeepers bar the lower locks"));
  assert.deepEqual(M.mindsOf(w).map((x) => [x.who, x.knows]), [["Sefa", ["The sluice hours"]], ["Orrin", ["The sluice hours"]]]);
  /* the hasty branch: the law broken in sight sets off the Tollkeepers' fear, which does what its author wrote, once */
  const seen = at(log, "branch: a law broken in sight");
  assert.equal(seen.story[seen.kinds.indexOf("motive")], "Tollkeepers, fearing Tollkeepers Standing <= -3: they bar the lower locks before more is lost.");
  assert.ok(seen.story.includes("Tollkeepers: fearing Tollkeepers Standing <= -3 is set aside for now, because The Tollkeepers bar the lower locks."));
  assert.equal(log.filter((e) => (e.kinds || []).includes("motive")).length, 1);
  assert.ok(c.facts.includes("The Tollkeepers bar the lower locks"));
  assert.equal(state(c, "mo-toll"), "quiet");
  /* a telling by someone who doesn't know yet is refused; Sefa learns at the quay, but no one tells Orrin */
  assert.match(at(log, "branch: a telling refused").refused.join(" "), /^Sefa doesn't know The sluice hours, so there's nothing to tell/);
  assert.ok(at(log, "branch: Sefa works it out, and no one stops to tell Orrin").story.includes("Sefa learns The sluice hours."));
  assert.deepEqual(M.mindsOf(c).map((x) => [x.who, x.knows]), [["Sefa", ["The sluice hours"]], ["Orrin", []]]);
  assert.equal(state(c, "mo-orrin"), "open");
  /* both worlds verify, and the main world's own history still holds the moment the minds were defined */
  assert.equal(M.digest(M.stateAt(w, minded.rev).state), minded.digest);
  assert.deepEqual(M.verifyHistory(w), []);
  assert.deepEqual(M.verifyHistory(c), []);
});
