/* Mythos capability manifest: the storyteller is told, from the world itself, exactly what it can change and show.
   Every verb the manifest offers is one the engine reads for that world; a verb a world can't use is withheld and
   refused; the brief's grammar is the manifest's; the environment is the world's own. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T = require("../../pillars/mythos/table-teller.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const T0 = "2026-12-15T09:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

const blank = () => { tick = 0; return M.createWorld({ id: "w-blank", name: "Nothing Yet", seed: 3, now: T0 }).world; };
function full() {
  tick = 0;
  let w = M.createWorld({ id: "w-man", name: "Lantern Coast", seed: 5, now: T0,
    fields: [{ label: "Oil", type: "int", min: 0, max: 9, default: 4 }, { label: "Tide in", type: "boolean" }, { label: "Mood", type: "enum", options: ["calm", "uneasy"] }],
    characters: [{ id: "c-ona", name: "Ona" }, { id: "c-rell", name: "Rell" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  d({ op: "addStat", stat: { label: "Nerve", type: "int", min: 0, max: 10, default: 3 } });
  d({ op: "addPlace", item: { id: "p-pier", name: "Long Pier", text: "Salt." } });
  d({ op: "addPlace", item: { id: "p-lamp", name: "Lamp House", text: "Glass.", links: ["Long Pier"] } });
  d({ op: "addRelation", item: { id: "r-trust", a: "Ona", b: "Rell", label: "Trust", value: 0, min: -5, max: 5 } });
  d({ op: "addItem", item: { id: "i-wick", name: "Wick", qty: 2, holder: "Long Pier" } });
  d({ op: "addKind", kind: { id: "k-guild", label: "Guild" } });
  d({ op: "addTrait", kind: "k-guild", trait: { label: "Standing", type: "int", min: -5, max: 5, default: 0 } });
  d({ op: "addEntity", entity: { kind: "Guild", name: "Wardens" } });
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Long Pier"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}
/* one plain example per verb, written only with names from the manifest */
function example(form, man) {
  const n = man.names;
  const table = {
    "<Field> +N / -N / = value": "Oil +1", "<Field> = value": "Mood = uneasy", "set <Field> to <value>": "set Mood to uneasy", "toggle <Field>": "toggle Tide in",
    "gain/lose N <Field>": "lose 1 Oil", "<Name> <Stat> +N": `${n.people[0]} Nerve +1`, "<A> and <B> <Relation> +N": `${n.people[0]} and ${n.people[1]} Trust +1`,
    "<Codex entry> <Trait> +N / : value": `${n.codex[0]} Standing +1`, "go to <Place>": `go to ${n.places[1]}`, "get/use/drop <Item>": `get the ${n.items[0]}`,
    "give <Item> to <Name>": `give ${n.items[0]} to ${n.people[0]}`, "<Place or Name> remembers: <what>": `${n.people[0]} remembers: the lamp went dark`,
    "fact: <new fact>": "fact: Gulls circle the pier", "in <N> turns: <one change> (it happens then, not now)": "in 2 turns: fact: A boat comes in",
    "roll NdS[+M] [vs T then … else …]": "roll 1d6", "check <Stat> vs T [with <Name>]": "check Nerve vs 2 with Ona",
  };
  return table[form];
}

test("a blank world offers only what needs nothing invented, and refuses the rest", () => {
  const w = blank(), man = M.manifest(w, REG);
  assert.equal(man.format, "prometheus.mythos.manifest");
  assert.deepEqual(man.values, []);
  assert.deepEqual(man.verbs.map((v) => v.form), ["fact: <new fact>", "in <N> turns: <one change> (it happens then, not now)", "roll NdS[+M] [vs T then … else …]"]);
  for (const v of man.verbs) assert.ok(M.step(w, v.form.startsWith("fact") ? "fact: The dark is quiet" : v.form.startsWith("in") ? "in 2 turns: fact: Dawn" : "roll 1d6").ok, v.form);
  /* nothing else is in the world, so nothing else is offered, and the engine agrees: typed, these change nothing
     (prose at most); proposed by a storyteller as effects, they are refused */
  for (const a of ["go to The Harbor", "Gold +1", "get the sword", "Strength +1"]) {
    const p = M.step(w, a);
    assert.ok(!p.ok || !(p.changes || []).length, a);
    assert.equal(M.fromSuggestion(w, { narration: "Wind.", effects: [a] }, REG).ok, false, a);
  }
  assert.ok(man.cannot.some((c) => /Invent/.test(c)) && man.cannot.some((c) => /real-world/.test(c)));
  /* no medieval defaults, no universal stats */
  assert.deepEqual(man.names, { places: [], people: [], items: [], codex: [] });
});

test("every verb a full world offers is one the engine reads, with names from the manifest", () => {
  const w = full(), man = M.manifest(w, REG);
  const forms = man.verbs.map((v) => v.form);
  for (const f of ["<Field> +N / -N / = value", "toggle <Field>", "<Name> <Stat> +N", "<A> and <B> <Relation> +N", "<Codex entry> <Trait> +N / : value", "go to <Place>", "get/use/drop <Item>", "give <Item> to <Name>", "check <Stat> vs T [with <Name>]"]) assert.ok(forms.includes(f), f);
  for (const v of man.verbs) {
    const a = example(v.form, man);
    assert.ok(a, `an example for ${v.form}`);
    const p = M.step(w, a);
    assert.ok(p.ok, `${v.form} -> ${a}: ${(p.errors || []).join(" | ")}`);
  }
  /* values carry their bounds, so a storyteller can respect them */
  const oil = man.values.find((x) => x.name === "Oil");
  assert.deepEqual([oil.type, oil.min, oil.max], ["int", 0, 9]);
  assert.ok(man.values.some((x) => x.name === "Wardens Standing" && x.min === -5));
  assert.ok(man.values.some((x) => x.name === "Mood" && x.options.includes("uneasy")));
});

test("a waiting event narrows the manifest to its choice", () => {
  let w = full();
  const r = M.define(w, w.rev, { op: "addEvent", item: { id: "e-storm", title: "Squall", chance: 100, when: "Oil <= 3", text: "The wind turns.",
    choices: [{ label: "Shutter the lamp", then: "Oil -1" }, { label: "Let it burn", then: "Oil +0" }] } }, { now: now() });
  assert.ok(r.ok, r.error); w = r.world;
  const c = M.commit(w, w.rev, M.step(w, "Oil -1"), { now: now() });
  assert.ok(c.ok, c.error); w = c.world;
  assert.ok(w.marks.pending, "the event is waiting");
  const man = M.manifest(w, REG);
  assert.deepEqual(man.verbs.map((v) => v.form), ["choose N"]);
  assert.ok(man.cannot.some((x) => /waiting/.test(x)));
});

test("the brief's grammar is the manifest's, and the storyteller can't use a withheld verb", () => {
  const w = blank(), brief = M.modelBrief(w, REG);
  assert.deepEqual(brief.grammar, M.manifest(w, REG).verbs.map((v) => v.form));
  assert.ok(brief.cannot.length >= 4 && brief.can.environment.fictional === true);
  assert.equal(brief.can.authority, M.manifest(w, REG).authority);
  const bad = M.fromSuggestion(w, { narration: "A harbor appears.", effects: ["go to The Harbor"] }, REG);
  assert.equal(bad.ok, false);
  const good = M.fromSuggestion(w, { narration: "Somewhere, a bell.", facts: ["A bell rang once"] }, REG);
  assert.ok(good.ok, (good.errors || []).join(" | "));
  const text = T.prompt(w, REG, "listen");
  assert.ok(/"cannot"/.test(text) && /never the real world's/.test(text));
  assert.ok(!/https?:/.test(text), "the prompt carries no address");
});

test("render splits what plays now from what only stands in, and providers change it", () => {
  const w = full();
  const a = M.manifest(w, REG);
  assert.ok(a.render.now.includes("weather") && !a.render.now.includes("atmosphere.scene"));
  assert.deepEqual(a.render.later.find((x) => x.id === "atmosphere.scene"), { id: "atmosphere.scene", standsIn: "weather" });
  const b = M.manifest(w, REG, { providers: ["carbon", "grok"] });
  assert.ok(b.render.now.includes("atmosphere.scene") && b.render.now.includes("transition.travel"));
  assert.ok(b.environment.cues.includes("atmosphere.scene") && b.environment.fictional);
  /* the manifest reads the world and changes nothing */
  const before = M.digest(w);
  M.manifest(w, REG); M.modelBrief(w, REG);
  assert.equal(M.digest(w), before);
});
