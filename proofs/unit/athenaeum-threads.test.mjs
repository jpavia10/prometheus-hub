import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { threadYears, verifiedCount } from "../../pillars/athenaeum/js/threads.mjs";

const read = (path) => JSON.parse(readFileSync(new URL("../../" + path, import.meta.url), "utf8"));
const doc = read("pillars/athenaeum/data/threads.json");
const threads = doc.threads;

test("threads data: twelve whole threads, unique slug ids, every field the view reads", () => {
  assert.equal(doc.schema, "prometheus.athenaeum.threads/1");
  assert.equal(threads.length, 12);
  assert.equal(new Set(threads.map((t) => t.id)).size, threads.length);
  for (const t of threads) {
    assert.match(t.id, /^[a-z0-9-]+$/, t.id);
    assert.ok(t.title && t.title.length > 8, t.id);
    assert.match(t.spark.date, /^\d{4}-\d{2}-\d{2}$/, t.id);
    assert.ok(t.spark.quote && t.spark.source, t.id);
    assert.equal(typeof t.spark.verified, "boolean", t.id);
    assert.ok(Array.isArray(t.refinements) && t.refinements.length >= 2, t.id);
    const dates = t.refinements.map((r) => r.date);
    assert.deepEqual(dates, [...dates].sort(), t.id + " refinements stay in date order");
    for (const r of t.refinements) {
      assert.match(r.date, /^\d{4}-\d{2}-\d{2}$/, t.id);
      assert.ok(r.quote_or_paraphrase, t.id);
      assert.equal(typeof r.verified, "boolean", t.id);
      assert.ok(r.source, t.id + " refinement source locator");
      if (r.excerpt) assert.equal(r.verified, true, t.id + " excerpt is verified words");
    }
    assert.ok(t.now && t.now.summary && t.now.summary.length > 40, t.id);
    assert.ok(t.tension && t.tension.length > 40, t.id);
  }
});

test("threads honesty: verified words and paraphrase are counted, never blurred", () => {
  /* Pinned on purpose: flipping a verified flag is a content decision, and
     this count is where that decision shows up in review. */
  assert.deepEqual(verifiedCount(threads), { verified: 27, paraphrase: 16 });
  for (const t of threads) {
    const [first, last] = threadYears(t);
    assert.ok(first <= last, t.id);
    assert.match(first, /^\d{4}-\d{2}-\d{2}$/, t.id);
  }
});

test("threads connections resolve, never point at themselves, never repeat", () => {
  const ids = new Set(threads.map((t) => t.id));
  for (const t of threads) {
    assert.ok(Array.isArray(t.connections) && t.connections.length >= 1, t.id);
    assert.equal(new Set(t.connections).size, t.connections.length, t.id);
    for (const id of t.connections) {
      assert.ok(ids.has(id), t.id + " -> " + id);
      assert.notEqual(id, t.id);
    }
    for (const [id, note] of Object.entries(t.connection_notes || {})) {
      assert.ok(t.connections.includes(id), t.id + " note for unconnected " + id);
      assert.ok(note && note.length > 40, t.id + " -> " + id + " note carries its evidence");
    }
  }
});

test("threads privacy: no money figures, contact details or family details in the static data", () => {
  const txt = JSON.stringify(doc);
  assert.doesNotMatch(txt, /violet|custody/i);
  assert.doesNotMatch(txt, /\$\d/);
  assert.doesNotMatch(txt, /[\w.+-]+@[\w-]+\.[\w.]+/);
  assert.doesNotMatch(txt, /\b\d{3}[- ]\d{3}[- ]\d{4}\b/);
});

test("athenaeum entrance wiring names only media assets that already exist", () => {
  const manifest = read("kit/media/manifest.json");
  const assets = new Map(manifest.assets.map((a) => [a.id, a]));
  const toAthenaeum = (manifest.transitions || []).filter((t) => t.to === "athenaeum");
  assert.ok(toAthenaeum.length >= 1);
  for (const t of toAthenaeum) {
    assert.ok(assets.has(t.asset), t.asset);
    assert.ok(t.durationMs > 0 && t.durationMs <= 15000, t.asset);
    const poster = assets.get(t.asset).poster;
    assert.ok(poster && assets.has(poster), t.asset + " needs its poster for reduced motion");
  }
  const entrances = (manifest.segments || []).filter((s) => s.id.startsWith("PX.ENT.athenaeum."));
  assert.ok(entrances.length >= 1);
  for (const s of entrances) {
    assert.ok(assets.has(s.asset), s.id);
    assert.match(s.id, /\.IRIS-WORLD\./, s.id + " an entrance ends on WORLD");
    assert.ok(s.durationMs > 0 && s.durationMs <= 15000, s.id);
  }
});
