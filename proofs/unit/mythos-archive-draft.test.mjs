/* Mythos V4.2 (FX-20261216-CLAUDE-JOURNEYS, CHECK-1): from a private prompt or transcript to a turn, a branch, a reload
   and an undo, without losing the original. The archive record becomes a draft (draft.js) without importing anything;
   the turn names its source (origin, id, title, file, SHA-256); the history keeps it; the store keeps it across a
   reload; undo and branch leave the original exactly as it was. Damaged drafts, bad sources, duplicate ids, stale
   revisions and failed writes are refused with nothing changed. Every fixture is synthetic. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const D = require("../../pillars/mythos/draft.js");
const A = require("../../pillars/mythos/archive.js");
const T0 = "2026-12-17T06:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();
const sha = (t) => createHash("sha256").update(t, "utf8").digest("hex");

function memStorage(init = {}) {
  const map = new Map(Object.entries(init));
  return { map, writes: [], failWrite: null, failRead: false,
    getItem(k) { if (this.failRead) throw Error("read blocked"); return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { if (this.failWrite && this.failWrite(k)) throw Error("quota"); this.writes.push(k); map.set(k, String(v)); },
    removeItem(k) { this.writes.push(k); map.delete(k); }, get length() { return map.size; }, key: (i) => [...map.keys()][i] ?? null };
}

/* a synthetic private archive: a transcript (unknown collection, read only), a prompt, a duplicated id, an entry with unknown fields */
const ARCHIVE = {
  schema: "mythos-private-archive/1",
  transcripts: [{ id: "tx-1", title: "Night ferry session", messages: [{ role: "player", content: "We cut the ferry loose at midnight." }, { role: "teller", content: "The river takes it gently." }], extra: { mood: 3 } }],
  prompts: [{ id: "pr-1", name: "The lantern question", prompt: "Mara lights the lantern and asks the river a question." },
    { id: "pr-2", name: "Twin A", prompt: "one" }, { id: "pr-2", name: "Twin B", prompt: "two" }],
  entries: [{ id: "en-1", title: "The Drowned Bell", body: "canon words", kind: "Lore", future: { v: 9 } }],
};

function world() {
  tick = 0;
  let w = M.createWorld({ id: "w-ferry", name: "The Night Ferry", seed: 777, now: T0, premise: "A ferry crosses a river that listens.",
    fields: [{ label: "Lamp oil", type: "int", min: 0, max: 10, default: 5 }],
    characters: [{ id: "c-mara", name: "Mara", facts: "Keeps the lantern" }] }).world;
  return w;
}
function turn(w, action, opts = {}) {
  const p = M.step(w, action);
  assert.ok(p.ok, p.errors.join(" | "));
  const r = M.commit(w, w.rev, p, { now: now(), ...opts });
  assert.ok(r.ok, r.error);
  return r;
}

test("an archive record becomes a draft without importing it, and a transcript reads as its lines", async () => {
  const data = A.inspect(ARCHIVE);
  const picks = A.draftable(data, D);
  assert.deepEqual(picks.map((p) => `${p.type}:${p.row.id}:${p.dup}`), ["transcripts:tx-1:false", "prompts:pr-1:false", "prompts:pr-2:true", "prompts:pr-2:true", "entries:en-1:false"]);
  const tx = await D.make(data.transcripts[0], { origin: "archive", file: "private-archive.json", collection: "transcripts" });
  assert.equal(tx.draft.text, "player: We cut the ferry loose at midnight.\nteller: The river takes it gently.");
  assert.equal(tx.draft.sha, sha(tx.draft.text));
  assert.equal(tx.draft.title, "Night ferry session");
  /* the record itself, unknown fields included, is untouched */
  assert.deepEqual(data.transcripts[0].extra, { mood: 3 });
  const s = memStorage({ "prometheus.mythos.entries": "[]" });
  assert.ok(D.write(s, tx.draft, null).ok);
  assert.deepEqual(s.writes, [D.KEY]);   /* nothing but the draft */
  assert.equal(s.getItem("prometheus.mythos.entries"), "[]");
  /* a record with no id or no words can't be a draft */
  assert.match((await D.make({ title: "x", body: "y" }, { origin: "archive" })).error, /no id/);
  assert.match((await D.make({ id: "z", title: "x" }, { origin: "archive" })).error, /no words/);
  assert.match((await D.make({ id: "z", body: "y" }, { origin: "elsewhere" })).error, /Lore wall or a private archive/);
});

test("a long record is clipped to whole words for the composer, and its fingerprint covers the whole text", async () => {
  const long = Array.from({ length: 400 }, (_, i) => "word" + i).join(" ");
  const m = await D.make({ id: "long", title: "Long", body: long }, { origin: "lore" });
  assert.ok(m.draft.text.length <= D.MAX && long.startsWith(m.draft.text) && !m.draft.text.endsWith(" "));
  assert.equal(m.draft.full, long.length);
  assert.equal(m.draft.sha, sha(long));
});

test("draft → turn → reload → branch → undo: the source is kept and the original never changes", async () => {
  const s = memStorage();
  const store = M.createStore(s);
  let w = world();
  assert.ok(store.save(w, 0).ok);
  const m = await D.make(ARCHIVE.prompts[0], { origin: "archive", file: "private-archive.json", collection: "prompts" });
  assert.ok(D.write(s, m.draft, null).ok);
  const read = D.read(s);
  assert.equal(read.draft.id, "pr-1");
  /* the draft, edited into a turn, is committed with its source */
  const action = "fact: " + read.draft.text.slice(0, 60);
  const r = turn(w, action, { source: D.source(read.draft) });
  assert.deepEqual(r.entry.source, { origin: "archive", id: "pr-1", title: "The lantern question", file: "private-archive.json", sha: sha(ARCHIVE.prompts[0].prompt) });
  assert.ok(M.validateWorld(r.world).ok);
  assert.ok(store.save(r.world, w.rev).ok);
  /* the draft is removed only now, and only because it is still the same one */
  assert.ok(D.clear(s, read.raw).ok);
  assert.equal(s.getItem(D.KEY), null);
  /* reload: the saved world still verifies and its history still names the source */
  const back = store.load("w-ferry");
  assert.ok(back.ok, back.error);
  const t1 = back.world.log.find((e) => e.kind === "turn");
  assert.equal(t1.source.id, "pr-1");
  assert.equal(M.timeline(back.world).find((x) => x.kind === "turn").source.title, "The lantern question");
  /* a second, plain turn; then branch from the sourced turn */
  w = back.world;
  const r2 = turn(w, "Lamp oil -1");
  assert.ok(store.save(r2.world, w.rev).ok);
  const originalBytes = JSON.stringify(store.load("w-ferry").world);
  const b = M.branch(r2.world, t1.rev, { now: now(), id: "w-ferry-b" });
  assert.ok(b.ok, b.error);
  assert.equal(b.world.origin.worldId, "w-ferry");
  assert.equal(b.world.origin.rev, t1.rev);
  assert.ok(store.save(b.world, 0).ok);
  /* reload either branch */
  const ob = store.load("w-ferry"), bb = store.load("w-ferry-b");
  assert.ok(ob.ok && bb.ok);
  assert.equal(JSON.stringify(ob.world), originalBytes);
  assert.equal(bb.world.values[Object.keys(bb.world.values)[0]], 5);   /* the branch starts before the oil was spent */
  /* play the branch, undo it: the original is still byte-identical */
  const rb = turn(bb.world, "Lamp oil -2");
  assert.ok(store.save(rb.world, bb.world.rev).ok);
  const u = M.undo(rb.world, rb.world.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.ok(store.save(u.world, rb.world.rev).ok);
  assert.equal(store.load("w-ferry-b").world.log.at(-1).kind, "undo");
  assert.equal(JSON.stringify(store.load("w-ferry").world), originalBytes);
  /* undo on the original takes back the plain turn, and the sourced turn stays in the history */
  const uo = M.undo(ob.world, ob.world.rev, { now: now() });
  assert.ok(uo.ok);
  assert.equal(uo.world.log.find((e) => e.kind === "turn").source.id, "pr-1");
  /* export and import keep the source */
  const im = M.importWorld(JSON.stringify(M.exportWorld(uo.world)), { now: now() });
  assert.ok(im.ok, im.error);
  assert.equal(im.world.log.find((e) => e.kind === "turn" && e.source).source.sha, sha(ARCHIVE.prompts[0].prompt));
});

test("a bad source refuses the turn and changes nothing", () => {
  const w = world();
  const p = M.step(w, "fact: The river listens");
  const before = JSON.stringify(w);
  for (const [src, why] of [
    [{ origin: "web", id: "a", title: "b" }, /Lore wall or a private archive/],
    [{ origin: "archive", id: "", title: "b" }, /record id/],
    [{ origin: "archive", id: "a", title: "" }, /title/],
    [{ origin: "archive", id: "a", title: "b", sha: "xyz" }, /SHA-256/],
    [{ origin: "archive", id: "a", title: "b", url: "https://example.com" }, /can't carry url/],
    ["pr-1", /record/],
  ]) {
    const r = M.commit(w, w.rev, p, { now: now(), source: src });
    assert.equal(r.ok, false);
    assert.equal(r.code, "source");
    assert.match(r.error, why);
  }
  /* a hand edit can't claim a source */
  const e = M.proposeEdit(w, w.fields[0].id, 4);
  assert.ok(e.ok, (e.errors || []).join());
  assert.equal(M.commit(w, w.rev, e, { now: now(), source: { origin: "lore", id: "a", title: "b" } }).code, "source");
  assert.equal(JSON.stringify(w), before);
});

test("a damaged source in a saved history is caught, and an edited one breaks the record hash", () => {
  const r = turn(world(), "fact: The bell rings", { source: { origin: "lore", id: "en-1", title: "The Drowned Bell" } });
  const bad = JSON.parse(JSON.stringify(r.world));
  bad.log.find((e) => e.kind === "turn").source.title = "A different bell";
  const v = M.validateWorld(bad);
  assert.equal(v.ok, false);
  assert.match(v.errors.join(" "), /changed or damaged/);
  const worse = JSON.parse(JSON.stringify(r.world));
  worse.log.find((e) => e.kind === "turn").source = { origin: "lore", id: "en-1", title: "x", secret: 1 };
  assert.equal(M.validateWorld(worse).ok, false);
});

test("conflicts: a stale or repeated turn is refused before any source is written", () => {
  const w = world();
  const p = M.step(w, "fact: One");
  const src = { origin: "archive", id: "pr-1", title: "The lantern question" };
  const r = M.commit(w, w.rev, p, { now: now(), source: src });
  assert.ok(r.ok);
  /* the same proposal again is a duplicate; a new one previewed on the old revision is stale */
  assert.equal(M.commit(r.world, r.world.rev, p, { now: now(), source: src }).code, "duplicate");
  const old = M.step(w, "fact: Two");
  assert.equal(M.commit(r.world, w.rev, old, { now: now(), source: src }).code, "stale");
  assert.equal(M.commit(r.world, r.world.rev, old, { now: now(), source: src }).code, "stale");
  assert.equal(r.world.log.filter((e) => e.source).length, 1);
});

test("damaged, stale and failed draft writes leave every byte as it was", async () => {
  const m = await D.make(ARCHIVE.entries[0], { origin: "lore" });
  /* a damaged draft is reported, kept and not written over */
  const s = memStorage({ [D.KEY]: "{not json" });
  const r = D.read(s);
  assert.equal(r.damaged, true);
  assert.equal(D.write(s, m.draft).ok, false);
  assert.equal(s.getItem(D.KEY), "{not json");
  assert.equal(D.clear(s, null).ok, false);              /* not without asking */
  assert.ok(D.clear(s, null, true).ok);                  /* the player's explicit discard */
  /* a newer draft from another tab is never replaced or cleared by an older view */
  const s2 = memStorage();
  assert.ok(D.write(s2, m.draft, null).ok);
  const shown = D.read(s2).raw;
  const other = (await D.make(ARCHIVE.prompts[0], { origin: "archive" })).draft;
  assert.ok(D.write(s2, other, shown).ok);
  assert.equal(D.write(s2, m.draft, shown).code, "stale");
  assert.equal(D.clear(s2, shown).code, "stale");
  assert.equal(D.read(s2).draft.id, "pr-1");
  /* a failed write reports and leaves nothing half-written */
  const s3 = memStorage({ [D.KEY]: JSON.stringify(other) });
  s3.failWrite = () => true;
  const before = s3.getItem(D.KEY);
  const w = D.write(s3, m.draft, before);
  assert.equal(w.ok, false);
  assert.equal(w.code, "write");
  assert.equal(s3.getItem(D.KEY), before);
  /* storage that can't be read at all */
  const s4 = memStorage(); s4.failRead = true;
  assert.equal(D.read(s4).unreadable, true);
  /* a structurally wrong draft is refused */
  assert.equal(D.write(memStorage(), { ...m.draft, origin: "web" }).ok, false);
  assert.equal(D.write(memStorage(), { ...m.draft, text: "x".repeat(D.MAX + 1) }).ok, false);
});

test("worlds saved before V4.2 (no source anywhere) still verify and take a sourced turn", () => {
  const F = require("./fixtures/mythos-stage-saves.json");
  let n = 0;
  for (const st of F.stages) {
    const w = JSON.parse(st.storage["prometheus.mythos.worlds"]).worlds[0];
    n += 1;
    assert.ok(M.validateWorld(w).ok, st.stage);
    const p = M.step(w, "fact: A traveller arrives with a letter");
    if (!p.ok) continue;
    const r = M.commit(w, w.rev, p, { now: now(), source: { origin: "lore", id: "en-1", title: "The Drowned Bell" } });
    assert.ok(r.ok, `${st.stage}: ${r.error}`);
    assert.ok(M.validateWorld(r.world).ok, st.stage);
  }
  assert.equal(n, 8);
});
