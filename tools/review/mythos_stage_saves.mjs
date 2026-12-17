/* Builds proofs/unit/fixtures/mythos-stage-saves.json: one saved Living Table document from each engine version that
   ever shipped on a duet/mythos-* branch (R1 engine through R13), so the migration test can prove that whatever a
   player saved on an earlier build still opens, verifies and plays on the integration candidate.

   Run from a full clone (it reads old engines with git show):  node tools/review/mythos_stage_saves.mjs
   Synthetic worlds only. It writes nothing but the fixture file. CI does not run it; the fixture is committed. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
// [stage, commit]: the first commit of each distinct table-engine.js, in dependency order
const STAGES = [
  ["r1-engine", "3a619ce1"], ["r2-engine", "24ad22db"], ["r5-items", "ba79fa36"], ["r6-registry", "4db75f2b"],
  ["r7-memory", "7af38d2f"], ["r8-omens", "fc4f40b6"], ["r10-recap", "f35ea5a1"], ["r12-journeys", "3455fb3a"],
];
const T0 = "2026-12-01T18:00:00.000Z";

function memStorage() {
  const map = new Map();
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k),
    get length() { return map.size; }, key: (i) => [...map.keys()][i] ?? null, dump: () => Object.fromEntries(map) };
}

// Every action is tried; an engine that doesn't know one refuses it, and the save keeps whatever that build could do.
const ACTIONS = [
  "I cross the causeway at low water; Torches -1",
  "go to Glass Reef",
  "fact: The tide answers lies",
  "roll d20 vs 12 then Torches +2 else Weather = Storm",
  "Ilo unties the boat; Torches -1",
  "toggle Bell rung",
  "Weather becomes Fog",
  "Mara takes the Lamp oil",
  "Ilo remembers: Mara let them down at Gull Dock",
  "in 2 turns: fact: The gulls went quiet over the reef",
  "go to Gull Dock",
  "Mara apologises to Ilo",
  "spend 1 Torches; the dark comes back",
];
const DEFS = [
  { op: "addStat", stat: { label: "Heart", type: "int", min: 0, max: 10, default: 3 } },
  { op: "addPlace", item: { id: "p-dock", name: "Gull Dock", text: "Gulls and rope." } },
  { op: "addPlace", item: { id: "p-reef", name: "Glass Reef", text: "Green water.", links: ["Gull Dock"] } },
  { op: "addItem", item: { id: "i-oil", name: "Lamp oil", qty: 2 } },
  { op: "addRelation", item: { id: "r-trust", a: "Mara", b: "Ilo", label: "Trust", value: 1, min: -5, max: 5 } },
  { op: "addRule", item: { id: "ru-dark", name: "The dark", when: "Torches <= 1", then: "fact: The dark presses close", once: true } },
  { op: "addCharacter", name: "Vale", facts: "A pilot\nAfraid of bells" },
];

const dir = mkdtempSync(join(tmpdir(), "mythos-stages-"));
const out = { format: "mythos.stage-saves", note: "Synthetic saves, one per historic engine; built by tools/review/mythos_stage_saves.mjs.", stages: [] };
for (const [stage, sha] of STAGES) {
  const file = join(dir, `${stage}.js`);
  writeFileSync(file, execFileSync("git", ["show", `${sha}:pillars/mythos/table-engine.js`]));
  const M = require(file);
  let tick = 0;
  const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();
  let w = M.createWorld({ id: `w-${stage}`, name: `Salt Stair (${stage})`, seed: 1214, now: T0,
    fields: [{ label: "Torches", type: "int", default: "3", min: "0", max: "9" }, { label: "Weather", type: "enum", options: "Clear, Fog, Storm" },
      { label: "Bell rung", type: "boolean" }, { label: "Food", type: "int", min: 0, max: 9, default: 4 }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-ilo", name: "Ilo" }] }).world;
  const did = [];
  for (const c of DEFS) { const r = M.define(w, w.rev, c, { now: now() }); if (r.ok) { w = r.world; did.push(c.op); } }
  if (M.proposeEdit) { const e = M.proposeEdit(w, "at", "Gull Dock"); if (e && e.ok !== false) { const r = M.commit(w, w.rev, e, { now: now() }); if (r.ok) w = r.world; } }
  const played = [];
  for (const a of ACTIONS) {
    const p = M.step(w, a);
    if (!p.ok) continue;
    const r = M.commit(w, w.rev, p, { now: now() });
    if (r.ok) { w = r.world; played.push(a); }
  }
  if (M.undo) { const u = M.undo(w, w.rev, { now: now() }); if (u && u.ok) { w = u.world; played.push("(undo)"); } }
  const ls = memStorage(), store = M.createStore(ls);
  const s = store.save(w, 0);
  if (!s.ok) throw new Error(`${stage}: save refused: ${s.error || s.code}`);
  out.stages.push({ stage, commit: sha, defined: did, played, rev: w.rev, turns: w.turns, digest: M.digest(w), storage: ls.dump() });
  console.log(`${stage}: rev ${w.rev}, ${w.turns} turns, ${played.length} actions, defs ${did.join(",")}`);
}
writeFileSync("proofs/unit/fixtures/mythos-stage-saves.json", JSON.stringify(out, null, 1) + "\n");
