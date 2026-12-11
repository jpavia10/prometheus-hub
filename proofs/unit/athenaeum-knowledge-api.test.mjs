// Athenaeum's knowledge API (pillars/athenaeum/js/knowledge-api.mjs; contract docs/architecture/ATHENAEUM-KNOWLEDGE.md), on the shipped data.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { openKnowledge } from "../../pillars/athenaeum/js/knowledge-api.mjs";

const base = new URL("../../pillars/athenaeum/", import.meta.url);
const load = (rel) => { const w = {}; vm.runInNewContext(fs.readFileSync(new URL(rel, base), "utf8"), { window: w }); return JSON.parse(JSON.stringify(Object.values(w)[0])); };
const vault = load("ideas-seed.js"), curated = load("data/ideas-curated.js"), research = load("data/ideas-realworld.js");
const history = JSON.parse(fs.readFileSync(new URL("data/world-history.json", base))).entries;
const data = { vault, curated, history, research };
const IDEA = "athenaeum/idea/imp20261113-63";                       // double-dip farmland: pivot circles plus wind turbines in the corners

test("every identity is a hub record reference, and the catalog's routes all reach real records", () => {
  const K = openKnowledge(data), s = K.stats();
  assert.equal(s.canonicalIdeas, vault.length + curated.length);
  assert.equal(s.routeIssues, 0, "no question route points at a record that is gone or renamed");
  assert.ok(s.questions >= 30 && s.routes >= 140, `${s.questions} questions, ${s.routes} routes`);
  assert.equal(s.issues, 0);
  for (const q of K.questions()) {
    assert.match(q.id, /^athenaeum\/inquiry\//);
    for (const r of q.routes) { assert.match(r.id, /^athenaeum\/(idea|curated)\//); assert.match(r.relation, /./); assert.equal(r.provenance.actor, "ChatGPT"); assert.equal(r.status, "proposed"); }
  }
  assert.equal(K.get(IDEA).collection, "idea");
  assert.match(K.get(IDEA).title, /pivot circles/);
});

test("an idea is reachable by several questions, and search finds it by what it is about, not by its date", () => {
  const K = openKnowledge(data);
  const qs = K.connections(IDEA).filter((c) => c.relation.from.startsWith("athenaeum/inquiry/")).map((c) => K.get(c.other).title);
  assert.ok(qs.some((t) => /existing infrastructure/i.test(t)) && qs.some((t) => /energy, water and land/i.test(t)), qs.join(" | "));
  assert.ok(K.search("unused space").some((r) => r.id === IDEA));
});

test("the owner's decision applies; a later edit of the record keeps it as history instead of carrying it over", () => {
  let K = openKnowledge(data);
  const rel = K.connections(IDEA).find((c) => c.relation.type === "asks").relation;
  const row = { id: "r1", at: "2026-12-10T10:00:00Z", ...K.review(rel.id, "confirmed", "the core of it") };
  assert.equal(row.titleThen, K.get(IDEA).title); assert.equal(row.expected, "proposed");
  K = openKnowledge({ ...data, reviews: [row] });
  assert.equal(K.connections(IDEA).find((c) => c.relation.id === rel.id).relation.status, "confirmed");
  assert.equal(K.reviews()[0].applied, true);
  assert.throws(() => K.review(rel.id, "confirmed"), /already confirmed/);
  const renamed = vault.map((v) => (v.id === "imp20261113-63" ? { ...v, title: v.title + " (revised)" } : v));
  const K2 = openKnowledge({ ...data, vault: renamed, reviews: [row] });
  assert.equal(K2.reviews()[0].applied, false); assert.match(K2.reviews()[0].why, /changed since/);
  assert.equal(K2.connections(IDEA).find((c) => c.relation.id === rel.id).relation.status, "proposed");
});

test("a rejected route leaves discovery but is never deleted; reconsidering it brings it back", () => {
  let K = openKnowledge(data);
  const rel = K.connections(IDEA).find((c) => c.relation.type === "asks").relation;
  const no = { id: "r1", at: "2026-12-10T10:00:00Z", ...K.review(rel.id, "rejected", "not what I meant") };
  K = openKnowledge({ ...data, reviews: [no] });
  assert.ok(!K.connections(IDEA).some((c) => c.relation.id === rel.id), "rejected routes are not followed");
  assert.equal(K.connections(IDEA, { includeRejected: true }).find((c) => c.relation.id === rel.id).relation.status, "rejected");
  const back = { id: "r2", at: "2026-12-11T10:00:00Z", ...K.review(rel.id, "proposed", "reconsider") };
  K = openKnowledge({ ...data, reviews: [no, back] });
  assert.equal(K.connections(IDEA).find((c) => c.relation.id === rel.id).relation.status, "proposed");
  assert.equal(K.reviews().length, 2);
});

test("bad decisions never apply: unknown routes, invalid statuses and no-op repeats are kept as history with the reason", () => {
  const K0 = openKnowledge(data);
  const rel = K0.connections(IDEA).find((c) => c.relation.type === "asks").relation;
  const K = openKnowledge({ ...data, reviews: [
    { id: "a", at: "2026-12-10T01:00:00Z", relation: "editorial:nope:athenaeum/idea/x", status: "confirmed" },
    { id: "b", at: "2026-12-10T02:00:00Z", relation: rel.id, status: "maybe" },
    { id: "c", at: "2026-12-10T03:00:00Z", relation: rel.id, status: "proposed" }] });
  assert.deepEqual(K.reviews().map((r) => r.applied), [false, false, false]);
  assert.match(K.reviews()[0].why, /no longer in the catalog/);
  assert.throws(() => K0.review("editorial:nope", "confirmed"), /unknown route/);
  assert.throws(() => K0.review(rel.id, "maybe"), /status/);
});

test("versions are origin then refinements, never an inferred change of mind; related ideas are suggestions, not links", () => {
  const K = openKnowledge(data), v = K.versions(IDEA);
  assert.equal(v[0].type, "origin"); assert.ok(v.slice(1).every((m) => m.type === "refinement"));
  assert.ok(!v.some((m) => /changed|position/i.test(m.type)));
  const rel = K.related(IDEA, { limit: 5 });
  const linked = new Set(K.connections(IDEA, { includeRejected: true }).map((c) => c.other));
  assert.ok(rel.length && rel.every((x) => !linked.has(x.id)));
});

test("history context comes from Athenaeum's canonical entries, by place and years, named by reference", () => {
  const K = openKnowledge(data), h = K.historyFor({ regions: ["california"], from: 1900, to: 1950, limit: 20 });
  assert.ok(h.length > 0); assert.ok(h.every((e) => /^athenaeum\/history\//.test(e.ref)));
  assert.ok(h.every((e) => { const y = Number(String(e.date).slice(0, 4)); return y >= 1900 && y <= 1950 || e.end; }));
});

test("Astra's writes: capture and refine name who wrote them, an AI's idea is never the owner's, only the owner changes position", async () => {
  const { provenance, refinementBy } = await import("../../pillars/athenaeum/js/model.js");
  const K = openKnowledge(data);
  const mine = K.capture({ title: "Proof: a typed idea", body: "In my words.", tags: "one, Two words" }, { by: "owner", today: "2026-12-11" });
  assert.deepEqual([mine.origin, mine.by, mine.tags, mine.created, mine.chain.length], ["typed", "owner", ["one", "two-words"], "2026-12-11", 0]);
  assert.equal(provenance({ id: "x1", ...mine }).kind, "typed");
  const theirs = K.capture({ title: "Proof: a proposed idea", body: "An AI's words." }, { by: "ai:astra:example-model" });
  assert.deepEqual([theirs.origin, theirs.by], ["ai", "ai:astra:example-model"]);
  const pv = provenance({ id: "x2", ...theirs });                       // no source and a plain id: before 11 Dec this read "Typed by you"
  assert.equal(pv.kind, "ai"); assert.match(pv.label, /^Proposed by Astra \(example-model\), not by you$/);
  for (const bad of [{}, { by: "" }, { by: "Joseph" }, { by: "ai:" }]) assert.throws(() => K.capture({ title: "t", body: "b" }, bad), /by must be/);
  assert.throws(() => K.capture({ title: "", body: "b" }, { by: "owner" }));

  const r = K.refine(IDEA, "It became a cooperative.", { by: "ai:muse", today: "2026-12-11" });
  assert.equal(r.idea, "imp20261113-63"); const { id: mid, ...rest } = r.entry; assert.match(mid, /^m-/); assert.deepEqual(rest, { date: "2026-12-11", text: "It became a cooperative.", by: "ai:muse" });
  assert.equal(refinementBy({ origin: "typed" }, r.entry), "ai", "an AI's refinement on a typed idea is not shown as yours");
  assert.equal(refinementBy({ origin: "typed" }, { by: "you" }), "you");
  assert.throws(() => K.refine(IDEA, "x", { by: "ai:muse", kind: "position-change" }), /only the owner/);
  assert.throws(() => K.refine("athenaeum/curated/" + curated[0].id, "x", { by: "owner" }), /only an idea in the vault/);
  assert.throws(() => K.refine(IDEA, "x", { by: "owner", supersedes: "chain[99]" }), /supersedes/);
  const turn = K.refine(IDEA, "I now think otherwise: corners are for shade.", { by: "owner", kind: "position-change", supersedes: "origin", today: "2026-12-11" });
  assert.deepEqual([turn.entry.kind, turn.entry.supersedes, turn.entry.by], ["position-change", "origin", "owner"]);

  // versions(): the change of position is its own kind, by the owner; the same mark from anyone else reads as a refinement
  const seed = vault.find((v) => "athenaeum/idea/" + v.id === IDEA);
  const vault2 = vault.map((v) => v === seed ? { ...v, chain: [...(v.chain || []), r.entry, turn.entry, { date: "2026-12-11", text: "forged", by: "ai:muse", kind: "position-change" }] } : v);
  const vs = openKnowledge({ ...data, vault: vault2 }).versions(IDEA).slice(-3);
  assert.deepEqual(vs.map((v) => [v.type, v.actor]), [["refinement", "ai:muse"], ["position-change", "Owner"], ["refinement", "ai:muse"]]);
  assert.equal(vs[1].supersedes, "origin");
  assert.equal(vault.find((v) => v === seed).chain.length, (seed.chain || []).length, "the API never changes what it was given");
});

test("Astra's asks (ATH-AST-02): search a page at a time, tell 'that is all' from 'there is more', and keep the order", () => {
  const K = openKnowledge(data), whole = K.search("energy", { limit: 5000, include: ["vault", "curated", "research", "history"] });
  let page = K.searchPage("energy", { limit: 7, include: ["vault", "curated", "research", "history"] }), seen = [];
  assert.equal(page.total, whole.length);
  while (true) { seen.push(...page.hits.map((h) => h.id)); if (!page.nextCursor) break; page = K.searchPage("energy", { limit: 7, include: ["vault", "curated", "research", "history"], cursor: page.nextCursor }); }
  assert.deepEqual(seen, whole.map((h) => h.id), "the pages join into the whole ranking");
  const none = K.searchPage("zzqqxx");
  assert.deepEqual([none.total, none.hits.length, none.nextCursor], [0, 0, null]);
  assert.throws(() => K.searchPage("energy", { cursor: "o:99999" }), /cursor/);
  assert.throws(() => K.searchPage("energy", { cursor: "next" }), /cursor/);
});

test("every moment has a locator that finds it again, and a refinement written through the API carries its own id", () => {
  const K = openKnowledge(data), v = K.versions(IDEA);
  assert.equal(v[0].locator, IDEA + "#origin");
  for (const m of v) assert.deepEqual(K.moment(m.locator), m);
  assert.equal(K.moment(IDEA + "#chain[999]"), null); assert.equal(K.moment("nothing"), null);
  const { idea, entry } = K.refine(IDEA, "A later thought.", { by: "ai:astra", today: "2026-12-11" });
  assert.match(entry.id, /^m-[0-9a-z]+$/);
  const vault2 = vault.map((r) => (r.id === idea ? { ...r, chain: [...(r.chain || []), entry] } : r));
  const K2 = openKnowledge({ ...data, vault: vault2 }), last = K2.versions(IDEA).at(-1);
  assert.equal(last.id, entry.id); assert.match(String(last.actor), /astra/i);
  assert.deepEqual(K2.moment(IDEA + "#" + entry.id), last);
  assert.equal(last.type, "refinement", "an AI's refinement is never a change of position");
});

test("openExampleKnowledge opens only the shipped example data, and says what is missing", async () => {
  const { openExampleKnowledge } = await import("../../pillars/athenaeum/js/knowledge-api.mjs");
  const g = {}; for (const rel of ["ideas-seed.js", "data/ideas-curated.js", "data/world-history.js", "data/ideas-realworld.js"]) vm.runInNewContext(fs.readFileSync(new URL(rel, base), "utf8"), { window: g });
  const same = JSON.parse(JSON.stringify(g)), K = openExampleKnowledge(same);
  assert.equal(K.stats().canonicalIdeas, vault.length + curated.length);
  assert.throws(() => openExampleKnowledge({ ...same, ATHENAEUM_IDEAS: undefined }), /example vault is not loaded/);
});
