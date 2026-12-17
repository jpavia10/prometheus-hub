/* Mythos synthetic campaign: one invented world played through the whole loop, headless, through the engine and the
   offline storyteller only. It starts from a genuinely blank world, which the player then defines; it introduces people,
   explores, discovers, decides, spends, travels, and lives with what that decision sets off turns later (a pursuit, a
   foretold change, an opportunity that opens and is lost, a grudge and an apology); it saves, closes, reopens and plays
   on; and it branches from the decision to play the other choice. Then the player widens the world (R29): a tide that
   keeps the world's own time, a market whose price follows a standing, a kind of promise, a law the watch can only
   enforce at slack water, something to learn and somewhere to rest; the party promises, rests, keeps its word, buys what
   the storyteller offers at the engine's price and takes a key unseen. A second branch from that point breaks its word,
   is seen taking the key and pays the full price. Then people get minds and motives (R30, R31): Orrin wants to learn the
   sluice hours, Sefa works them out at the quay and tells him (a telling the engine checks), and his wish is fulfilled;
   the Tollkeepers fear their standing falling. In the hasty branch the same people diverge: the law is broken in sight,
   the Tollkeepers act on their fear as their author wrote, a telling by someone who doesn't know yet is refused, and
   Orrin is never told.
   Isolation: everything is saved under the sandbox keys (prometheus.mythos.sandbox.*), never the player's own worlds.
   runCampaign({ storage }) returns the transcript and the worlds; run directly, it prints the transcript as Markdown.
   Synthetic data only. */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T = require("../../pillars/mythos/table-teller.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const T0 = Date.parse("2026-12-15T09:00:00.000Z");

export function memoryStorage(seed = {}) {
  const mem = new Map(Object.entries(seed)), writes = [];
  return { writes, mem, getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { writes.push(k); mem.set(k, String(v)); }, removeItem: (k) => { writes.push(k); mem.delete(k); } };
}

export function runCampaign({ storage = memoryStorage(), seed = 11 } = {}) {
  let tick = 0;
  const now = () => new Date(T0 + ++tick * 60000).toISOString();
  const log = [], fail = (m) => { throw new Error(m); };
  const note = (stage, text, extra = {}) => log.push({ stage, text, ...extra });
  const store = M.createStore(storage, { ...M.SANDBOX });
  const saved = new Map();
  const save = (w) => { const s = store.save(w, saved.get(w.id) || 0); if (!s.ok) fail("save: " + s.error); saved.set(w.id, w.rev); return w; };
  const define = (w, c) => { const r = M.define(w, w.rev, c, { now: now() }); if (!r.ok) fail(`${c.op}: ${r.error}`); return r.world; };
  const play = (w, action, stage) => {
    const p = M.step(w, action);
    if (!p.ok) fail(`${action}: ${(p.errors || []).join(" | ")}`);
    const r = M.commit(w, w.rev, p, { now: now() });
    if (!r.ok) fail(`${action}: ${r.error}`);
    note(stage, action, { story: (r.entry.story || []).map((b) => b.text), kinds: (r.entry.story || []).map((b) => b.kind), changes: (r.entry.changes || []).map((c) => `${c.label}: ${c.from} → ${c.to}`), rev: r.world.rev });
    return save(r.world);
  };
  const tell = (w, intent, stage) => {
    const s = T.loom(w, intent);
    if (s.error) fail(s.error);
    const t = T.tell(w, REG, s);
    if (!t.ok) fail(`${intent}: ${(t.errors || []).join(" | ")}`);
    const r = M.commit(w, w.rev, t.proposal, { now: now() });
    if (!r.ok) fail(r.error);
    note(stage, `(told) ${intent}`, { story: (r.entry.story || []).map((b) => b.text), changes: (r.entry.changes || []).map((c) => `${c.label}: ${c.from} → ${c.to}`), why: s.why, rev: r.world.rev,
      outcome: ((t.proposal.rolls || []).find((x) => x.outcome) || {}).outcome || null });
    return save(r.world);
  };

  /* the minds and motives the player adds (R30, R31), the same in the main world and in the hasty branch; every id fixed */
  const mindsAndMotives = (x) => {
    x = define(x, { op: "addRule", item: { id: "ru-marks", name: "The sluice marks", when: "at Low Quay", then: "Sefa learns The sluice hours", once: true,
      text: "Sefa holds the key's tide table against the marks cut in the quay's sluice gate." } });
    x = define(x, { op: "addMotive", item: { id: "mo-orrin", who: "Orrin", motive: "wants to learn The sluice hours" } });
    x = define(x, { op: "addMotive", item: { id: "mo-toll", who: "Tollkeepers", motive: "fears Tollkeepers Standing <= -3", when: "Archive Law is broken",
      unless: "fact: The Tollkeepers bar the lower locks", does: "fact: The Tollkeepers bar the lower locks", text: "they bar the lower locks before more is lost" } });
    return save(x);
  };

  /* 1. a blank world: nothing but a name until the player defines it */
  let w = M.createWorld({ id: "w-hollowmere", name: "Hollowmere", seed, now: new Date(T0).toISOString() }).world;
  const blank = { fields: w.fields.length, characters: w.characters.length, places: (w.places || []).length, verbs: M.manifest(w, REG).verbs.map((v) => v.form) };
  note("blank world", "Created with a name only.", { blank });
  w = save(w);

  /* 2. the player defines it: what counts, who is in it, where it is, what it does on its own */
  w = define(w, { op: "addField", field: { label: "Lamp oil", type: "int", min: 0, max: 6, default: 4 } });
  w = define(w, { op: "addField", field: { label: "Coin", type: "int", min: 0, max: 20, default: 5 } });
  w = define(w, { op: "addField", field: { label: "Hour", type: "int", min: 0, max: 99, default: 0 } });
  w = define(w, { op: "addStat", stat: { label: "Nerve", type: "int", min: 0, max: 10, default: 4 } });
  w = define(w, { op: "addCharacter", id: "c-sefa", name: "Sefa", facts: ["A canal pilot who reads water like print."] });
  w = define(w, { op: "addCharacter", id: "c-orrin", name: "Orrin", facts: ["Keeps the archive's last key."] });
  w = define(w, { op: "addRelation", item: { id: "r-trust", a: "Sefa", b: "Orrin", label: "Trust", value: 1, min: -5, max: 5 } });
  w = define(w, { op: "addPlace", item: { id: "p-quay", name: "Low Quay", text: "Tarred posts and the smell of lamp smoke." } });
  w = define(w, { op: "addPlace", item: { id: "p-market", name: "Glass Market", text: "Stalls on rafts, lashed together under green panes.", links: ["Low Quay"] } });
  w = define(w, { op: "addPlace", item: { id: "p-archive", name: "Sunken Archive", text: "Shelves under a foot of still water.", links: ["Glass Market"] } });
  w = define(w, { op: "addRule", item: { id: "ru-road", name: "Poling the canals", when: "every journey", then: "Lamp oil -1; Hour +1", text: "The lamp burns lower as the punt moves." } });
  w = define(w, { op: "addRule", item: { id: "ru-ledgers", name: "The ledgers", when: "at Sunken Archive", then: "fact: The archive's ledgers name the Tollkeepers' debtors", once: true, text: "Water-swollen ledgers, and a name on every page." } });
  w = define(w, { op: "addItem", item: { id: "i-page", name: "Ledger page", holder: "Sunken Archive", text: "One page, torn clean, listing who owes the Tollkeepers." } });
  w = define(w, { op: "addKind", kind: { id: "k-faction", label: "Faction", text: "A group with its own aims." } });
  w = define(w, { op: "addTrait", kind: "k-faction", trait: { label: "Standing", type: "int", min: -5, max: 5, default: 0 } });
  w = define(w, { op: "addEntity", entity: { id: "e-toll", kind: "Faction", name: "Tollkeepers", place: "Glass Market", text: "They own the locks and the debts." } });
  w = define(w, { op: "addAgenda", item: { id: "ag-hunt", who: "Tollkeepers", goal: "Get the ledger page back", when: "while has Ledger page", then: "Tollkeepers Standing -1",
    until: "Tollkeepers Standing <= -3", text: "send runners through the canals asking after a torn page" } });
  w = define(w, { op: "addQuest", item: { id: "q-bargain", title: "Bargain with the Tollkeepers", goal: "Tollkeepers Standing >= 2", opens: "has Ledger page", closes: "Tollkeepers Standing <= -3",
    text: "The page is worth something to them, for now." } });
  w = define(w, { op: "addEvent", item: { id: "ev-runner", title: "The Tollkeepers' runner", chance: 100, once: true, when: "at Glass Market", text: "A runner in a lock-keeper's coat blocks the plank.",
    choices: [
      { label: "Hand over the page", then: "use Ledger page; Tollkeepers Standing +3; Coin +4; Sefa and Orrin Trust -2; Orrin remembers: Sefa deceived them about the page; in 3 turns: fact: The Tollkeepers seize the debtors named on the page" },
      { label: "Keep it hidden", check: "Nerve vs 5", then: "Sefa Nerve +1; in 2 turns: fact: Tollkeepers search the Low Quay", else: "Coin -2; in 2 turns: fact: Tollkeepers search the Low Quay" }] } });
  w = define(w, { op: "setPresentation", cues: [
    { when: "at Sunken Archive", cue: "weather", params: { kind: "mist", strength: 0.7 } },
    { when: "Lamp oil <= 1", cue: "light.mood", params: { tone: "ember" } },
    { when: "always", cue: "backdrop.scene", params: { palette: "night-sea", glow: 0.4 } }] });
  w = save(w);
  const m = M.manifest(w, REG);
  note("defined by the player", `${w.fields.length} values, ${w.characters.length} people, ${w.places.length} places, a faction with a pursuit, an opportunity and an event.`, { verbs: m.verbs.length });

  /* 3. play: the party starts at the market, with the punt moored */
  { const e = M.proposeEdit(w, "at", "Glass Market"); const r = M.commit(w, w.rev, e, { now: now() }); if (!r.ok) fail(r.error); w = save(r.world); }
  w = play(w, "go to Sunken Archive", "exploration and travel");
  w = play(w, "get the Ledger page", "discovery");
  w = play(w, "go to Glass Market", "travel into a decision");
  const decision = { rev: w.rev, digest: M.digest(w) };

  /* 4. the decision, and what it sets off */
  w = play(w, "choose 1", "a meaningful decision");
  w = play(w, "go to Low Quay", "travel and resources");
  w = tell(w, "Sefa apologizes to Orrin", "relationship repair or deterioration");
  w = play(w, "Coin -2; Tollkeepers Standing +1", "resources spent on an opportunity");

  /* 5. save, close, reopen, continue */
  const closed = { id: w.id, rev: w.rev, digest: M.digest(w) };
  w = null;
  const reopened = M.createStore(storage, { ...M.SANDBOX }).load(closed.id);
  if (!reopened.ok) fail(reopened.error);
  w = reopened.world;
  note("save, close, reopen", `Reopened at revision ${w.rev}.`, { same: M.digest(w) === closed.digest, history: M.verifyHistory(w) });
  w = play(w, "go to Glass Market", "continue after reopening");
  const before = M.digest(M.stateAt(w, w.rev - 1).state);
  { const u = M.undo(w, w.rev, { now: now() }); if (!u.ok) fail(u.error); w = save(u.world); note("undo as a new revision", `Undid the trip; now revision ${w.rev}.`, { rev: w.rev }); }

  const undone = { rev: w.rev, at: w.marks.at, digest: M.digest(w) };

  /* 7. the player widens the world: a tide that keeps its own time, a market that remembers promises, a law the
     Tollkeepers can only enforce at slack water, something to learn and somewhere to rest. Nothing here reads the real
     world: the tide is Hollowmere's own. */
  w = define(w, { op: "addTrack", item: { id: "tk-tide", name: "Tide", kind: "cycle", every: 2, rest: 2,
    states: "Slack, cue light.mood tone=cold — The canals lie still and every lantern shows.\nFlood, cue weather kind=mist strength=0.5 — The water climbs the quay steps and the mist comes with it." } });
  w = define(w, { op: "addStanding", item: { id: "sd-market", who: "Glass Market", min: -3, max: 3 } });
  w = define(w, { op: "addStanding", item: { id: "sd-quay", who: "Low Quay", min: -3, max: 3, deeds: [{ on: "resting at Low Quay", by: 1, text: "The quay folk make room by their brazier." }] } });
  w = define(w, { op: "addPromiseKind", item: { id: "pk-word", name: "Word", kept: "Glass Market standing +1", broken: "Glass Market standing -2", text: "A promise made in front of the stallholders." } });
  w = define(w, { op: "addMarket", item: { id: "mk-glass", who: "Glass Market", goods: [
    { id: "gd-oil", side: "sells", what: "Lamp oil", price: 2, in: "Coin", stock: 3 }, { id: "gd-page", side: "buys", what: "Ledger page", price: 6, in: "Coin" }], prices: "Lamp oil price -1 when Glass Market standing >= 1" } });
  w = define(w, { op: "addItem", item: { id: "i-key", name: "Lock key", holder: "Sunken Archive", text: "A brass key with a tide table scratched on its bow." } });
  w = define(w, { op: "addKnowledge", item: { id: "kn-sluice", name: "The sluice hours", text: "When the Tollkeepers open the lower locks." } });
  w = define(w, { op: "addRule", item: { id: "ru-key", name: "The key's bow", when: "has Lock key", then: "learn The sluice hours", once: true, text: "Sefa reads the tide table scratched on the key." } });
  w = define(w, { op: "addLaw", item: { id: "lw-archive", name: "Archive Law", who: "Tollkeepers", rule: "forbids", deeds: "taking from Sunken Archive", at: "Sunken Archive",
    witness: "Tide is Slack", broken: "Tollkeepers Standing -2", text: "Nothing leaves the archive. The watch only sees it at slack water." } });
  note("the player widens the world", "A tide with its own time, a market, a kind of promise, a law, something to learn and somewhere to rest.",
    { environment: M.environmentOf(w).map((e) => `${e.name}: ${e.now}`) });
  const widened = { rev: w.rev, digest: M.digest(w) };
  w = play(w, "Sefa promises Glass Market to come to Glass Market within 3 turns", "a promise");
  w = play(w, "rest", "a rest by the brazier");
  w = play(w, "go to Glass Market", "a promise kept");
  const offered = T.offers(w, "c-sefa").filter((o) => ["buy", "sell", "promise"].includes(o.kind));
  note("what the storyteller offers", offered.map((o) => o.label).join("; "), { offers: offered.map((o) => ({ kind: o.kind, label: o.label, intent: o.intent })) });
  const buy = offered.find((o) => o.kind === "buy");
  if (!buy) fail("no trade was offered at the market");
  w = tell(w, buy.intent, "a trade at the engine's price");
  w = play(w, "go to Sunken Archive", "travel with the tide");
  w = play(w, "get the Lock key", "a law, a theft and something learned");

  /* 9. minds and motives (R30, R31): the party's people come to know things of their own, and people want and fear
     things. Orrin wants to learn the sluice hours; Sefa works them out at the quay and tells him, a telling the engine
     checks; the Tollkeepers fear their standing falling and, the turn their law is broken in sight, act on that fear as
     their author wrote. The same definitions go into the hasty branch below, where the law is broken and the fear acts. */
  w = mindsAndMotives(w);
  note("people with minds and motives", "Sefa can work out the sluice hours at the quay; Orrin wants to learn them; the Tollkeepers fear their standing falling.",
    { minds: M.mindsOf(w).map((x) => `${x.who}: ${x.knows.join(", ") || "nothing yet"}`), motives: M.motivesOf(w).map((x) => `${x.who} ${x.motive} (${x.state})`) });
  const minded = { rev: w.rev, digest: M.digest(w) };
  w = play(w, "go to Glass Market", "minds: back through the market");
  w = play(w, "go to Low Quay", "minds: Sefa works it out");
  w = play(w, "Sefa tells Orrin about The sluice hours", "minds: a telling, and a wish fulfilled");

  /* 6. branch from the decision and play the other choice */
  let b = M.branch(w, decision.rev, { id: "w-hollowmere-kept", name: "Hollowmere · the page kept", now: now() });
  if (!b.ok) fail(b.error);
  b = save(b.world);
  note("branch from the decision", `Branched from revision ${decision.rev}.`, { matches: M.digest(b) === decision.digest || null });
  b = play(b, "choose 2", "branch: the other choice");
  b = play(b, "go to Low Quay", "branch: travel");
  b = play(b, "go to Glass Market", "branch: delayed repercussions");

  /* 8. branch from the widened world and keep no promise: no rest, a broken word, a key taken in sight of the watch at
     slack water, and the full price at a market that remembers the broken word */
  let c = M.branch(w, widened.rev, { id: "w-hollowmere-hasty", name: "Hollowmere · the hasty night", now: now() });
  if (!c.ok) fail(c.error);
  c = save(c.world);
  note("branch from the widened world", `Branched from revision ${widened.rev}.`, { matches: M.digest(c) === widened.digest || null });
  c = mindsAndMotives(c);
  c = play(c, "Sefa promises Glass Market to come to Glass Market within 1 turn", "branch: a promise made in haste");
  c = play(c, "fact: Sefa lingers on the quay", "branch: a promise broken");
  c = play(c, "go to Glass Market", "branch: a market that remembers");
  c = play(c, "go to Sunken Archive", "branch: travel at slack water");
  c = play(c, "get the Lock key", "branch: a law broken in sight");
  c = play(c, "go to Glass Market", "branch: back to the market");
  c = play(c, "buy Lamp oil at Glass Market", "branch: the full price");
  { const tried = "Sefa tells Orrin about The sluice hours", p = M.step(c, tried);
    if (p.ok) fail("a telling by someone who doesn't know was allowed");
    note("branch: a telling refused", tried, { refused: p.errors }); }
  c = play(c, "go to Low Quay", "branch: Sefa works it out, and no one stops to tell Orrin");
  return { log, w, b, c, store, blank, decision, closed, undone, widened, offered, minded, undoneTo: before };
}

/* run directly: print the transcript as Markdown for reviewers */
if (import.meta.url === `file://${process.argv[1]}`) {
  const { log } = runCampaign();
  const out = ["# Mythos synthetic campaign: Hollowmere", "", "Generated by `node tools/review/mythos_campaign.mjs`. Saved under the sandbox keys only.", ""];
  for (const e of log) {
    out.push(`## ${e.stage[0].toUpperCase()}${e.stage.slice(1)}`, "", `**${e.text}**`, "");
    for (const s of e.story || []) out.push(`- ${s}`);
    if ((e.changes || []).length) out.push("", "Changes: " + e.changes.join("; "));
    if (e.outcome) out.push("", `The dice: ${e.outcome}.`);
    const para = (t) => out.push(...(out[out.length - 1] === "" ? [] : [""]), t);
    if ((e.minds || []).length) para("Who knows what: " + e.minds.join("; "));
    if ((e.motives || []).length) para("Motives: " + e.motives.join("; "));
    if ((e.refused || []).length) para("Refused: " + e.refused.join(" "));
    out.push("");
  }
  process.stdout.write(out.join("\n"));
}
