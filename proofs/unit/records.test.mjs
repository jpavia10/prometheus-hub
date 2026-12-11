// Record references (kit/records.js, docs/architecture/RECORDS.md): the contract, the resolver and the drift guard.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..", "..");
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), clear: () => mem.clear() };
await import("../../kit/records.js");
await import("../../kit/bus.js");
await import("../../kit/links.js");
const R = globalThis.PRec, L = globalThis.PLinks;
const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const reg = JSON.parse(fs.readFileSync(path.join(ROOT, "pillars.json"), "utf8"));
const manifests = reg.pillars.filter((p) => p.manifestPath && p.state === "live").map((p) => [p, JSON.parse(fs.readFileSync(path.join(ROOT, p.manifestPath), "utf8"))]);

test("a reference names pillar, collection and id, survives any characters in the id, and rejects anything else", () => {
  const r = R.ref("garage", "service", "a/b c@d");
  assert.equal(r, "garage/service/a%2Fb%20c%40d");
  assert.deepEqual(R.parse(r), { pillar: "garage", collection: "service", id: "a/b c@d", rev: null });
  assert.deepEqual(R.parse(R.ref("odyssey", "trip", "seed-eurotrip-2015", 3)), { pillar: "odyssey", collection: "trip", id: "seed-eurotrip-2015", rev: "3" });
  for (const bad of ["garage", "garage/service", "garage/service/", "Garage/service/x", "garage/service/x@", "a b/c/d", 42, null]) assert.equal(R.parse(bad), null, String(bad));
  assert.throws(() => R.ref("garage", "", "x"));
  assert.throws(() => R.ref("garage", "service", ""));
});

test("the generated map is current and matches every manifest exactly", () => {
  const out = execFileSync("python3", [path.join(ROOT, "tools/registry/records_map.py"), "--check"], { encoding: "utf8" });
  assert.match(out, /up to date/);
  for (const [, m] of manifests) {
    const declared = (m.records || []).map((r) => r.collection);
    assert.deepEqual(Object.keys((globalThis.PK_RECORDS.pillars[m.id] || { collections: {} }).collections), declared, m.id);
    for (const s of m.search || []) assert.ok((m.records || []).some((r) => r.key === s.key), `${m.id}: search key ${s.key} is a declared collection`);
  }
});

test("every list a pillar writes through the kit store is declared as a record collection (no silent drift)", () => {
  const gaps = [];
  for (const [p, m] of manifests) {
    const dir = path.join(ROOT, path.dirname(p.manifestPath));
    const keys = new Set((m.records || []).map((r) => r.key));
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith(".js") ? [path.join(d, e.name)] : []));
    for (const f of walk(dir)) {
      const src = fs.readFileSync(f, "utf8");
      for (const mm of src.matchAll(/S\.add\(\s*(K\()?"([A-Za-z0-9_.]+)"/g)) {
        const want = [`prometheus.${m.id}.${mm[2]}`];
        if (mm[1]) want.push(`prometheus.${m.id}.mt07.${mm[2]}`);           // Garage keeps one set of lists per vehicle
        for (const k of want) if (!keys.has(k)) gaps.push(`${m.id}: ${path.relative(ROOT, f)} adds rows to ${k}, which pillar.json does not declare`);
      }
    }
  }
  assert.deepEqual([...new Set(gaps)], []);
});

test("resolve reads the owner's store live: arrays, maps, the Argus saved copy, seeds and phase aliases", () => {
  mem.clear();
  set("prometheus.garage.history", [{ id: "s1", service: "Engine oil + filter", date: "2026-11-30", odometer: 41200 }]);
  set("prometheus.apollo.days", { "2026-12-01": { weight: 180 } });
  set("prometheus.argus.idbMeta", [{ id: "ph-9", caption: "North window after install" }]);
  set("prometheus.hearth.phases", [{ id: 1, title: "Phase 1 · 2nd-Floor Deck Refurbish", status: "in-progress" }]);
  globalThis.ATHENAEUM_IDEAS = [{ id: "seed-1", title: "Seeded idea" }];

  const s = R.resolve("garage/service/s1");
  assert.equal(s.found, true); assert.equal(s.title, "Engine oil + filter"); assert.equal(s.sourceKey, "prometheus.garage.history"); assert.equal(s.route, "pillars/garage/");
  assert.equal(R.resolve("apollo/day/2026-12-01").found, true);
  assert.equal(R.resolve("apollo/day/2026-12-01").visibility, "private");
  const ph = R.resolve("argus/photo/ph-9"); assert.equal(ph.title, "North window after install"); assert.equal(ph.copy, "the backup's saved copy");
  assert.equal(R.resolve("hearth/phase/phase-1").title, "Phase 1 · 2nd-Floor Deck Refurbish");
  assert.equal(R.resolve("hearth/phase/1").status, "in-progress");
  assert.equal(R.resolve("athenaeum/idea/seed-1").title, "Seeded idea");
  set("prometheus.athenaeum.ideas", [{ id: "seed-1", title: "Seeded idea, refined", archived: true }]);
  assert.equal(R.resolve("athenaeum/idea/seed-1").title, "Seeded idea, refined");
  assert.equal(R.resolve("athenaeum/idea/seed-1").status, "archived");

  const gone = R.resolve("garage/service/nope"); assert.equal(gone.found, false); assert.equal(gone.status, "missing"); assert.equal(gone.title, null);
  assert.equal(R.resolve("garage/nonsense/x").status, "unknown collection");
  assert.equal(R.resolve("not a ref").status, "not a record reference");
  delete globalThis.ATHENAEUM_IDEAS;
});

test("visibility follows the registry's protection level, and health records are private in any pillar", () => {
  for (const [p, m] of manifests) {
    const priv = ["private_local", "journal_only", "ram_crypto_only"].includes(p.protectionLevel);
    if ((m.records || []).length) assert.equal(R.visibility(m.id), priv ? "private" : "standard", m.id);
  }
  assert.equal(R.visibility("apollo/meal/x"), "private");
  assert.equal(R.visibility("garage/service/x"), "standard");
  assert.equal(R.visibility("kin/person/x"), "private");
});

test("a link says what it claims: basis checked, AI proposals stay proposed until reviewed, collections resolve exactly", () => {
  mem.clear();
  set("prometheus.hearth.materials", [{ id: "x1", name: "Cedar 2x6", status: "planned" }]);
  set("prometheus.hearth.assets", [{ id: "x1", name: "Window, north bedroom" }]);
  set("prometheus.records.docs", [{ id: "d1", title: "Window warranty", category: "warranty" }]);
  assert.throws(() => L.link({ fromPillar: "hearth", fromId: "x1", toPillar: "records", toId: "d1", kind: "documented-by", basis: "vibes" }), /basis/);
  const old = L.link({ fromPillar: "hearth", fromId: "x1", toPillar: "records", toId: "d1", kind: "documented-by" });
  assert.equal(old.basis, "user"); assert.equal(old.review, "accepted");
  assert.equal(L.resolve(old).from.title, "Cedar 2x6");                           // no collection: the first that holds the id
  const exact = L.link({ fromPillar: "hearth", fromCollection: "asset", fromId: "x1", toPillar: "records", toCollection: "doc", toId: "d1", kind: "warranty-in", source: "receipt photo, 3 Dec" });
  const res = L.resolve(exact);
  assert.equal(res.from.title, "Window, north bedroom"); assert.equal(res.from.ref, "hearth/asset/x1"); assert.equal(res.to.ref, "records/doc/d1");
  assert.equal(exact.source, "receipt photo, 3 Dec");
  const ai = L.link({ fromPillar: "hearth", fromCollection: "asset", fromId: "x1", toPillar: "records", toCollection: "doc", toId: "d1", kind: "related", basis: "ai-proposed" });
  assert.equal(ai.review, "proposed");
  assert.equal(L.review(ai.id, "rejected", "different window").review, "rejected");
  assert.throws(() => L.review(ai.id, "maybe"));
  const stored = JSON.parse(localStorage.getItem("prometheus.bus.links"));
  for (const row of stored) { assert.equal(row.title, undefined); assert.equal(row.status, undefined); }  // nothing of the record is copied
});

test("Workflow D: family testimony and searches are private Kin records, linked to the research questions they bear on (data.js read as shipped)", async () => {
  const vm = await import("node:vm");
  const box = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, "pillars/kin/lineage/data.js"), "utf8"), box);
  globalThis.KIN_LINEAGE = JSON.parse(JSON.stringify(box.window.KIN_LINEAGE));
  try {
    const q = globalThis.KIN_LINEAGE.questions[0], hyp = globalThis.KIN_LINEAGE.hypotheses[0];
    const rq = R.resolve(R.ref("kin", "question", q.id));
    assert.ok(rq.found, "a shipped research question resolves"); assert.equal(rq.title, q.q); assert.equal(rq.visibility, "private");
    assert.ok(R.resolve(R.ref("kin", "hypothesis", hyp.id)).found);
    set("prometheus.kin.testimony", [{ id: "t1", who: "Aunt", how: "phone call", date: "2026-12-10", words: "She was born in Detroit.", ask: q.q, ref: q.id }]);
    const rt = R.resolve(R.ref("kin", "testimony", "t1"));
    assert.ok(rt.found); assert.equal(rt.title, "She was born in Detroit."); assert.equal(rt.visibility, "private", "what relatives say stays out of shared search and AI context");
    L.linkRefs(R.ref("kin", "testimony", "t1"), R.ref("kin", "question", q.id), { kind: "answers", basis: "source", source: "Aunt, phone call, 2026-12-10" });
    const a = L.about(R.ref("kin", "question", q.id), "answers");
    assert.equal(a.length, 1); assert.equal(a[0].basis, "source"); assert.equal(a[0].peer.title, "She was born in Detroit.");
    const lineage = fs.readFileSync(path.join(ROOT, "pillars/kin/lineage/lineage.js"), "utf8");
    assert.match(lineage, /to weigh against the records/, "testimony is shown as reported, never as a finding");
    assert.doesNotMatch(lineage, /localStorage\.setItem\("kin\.asked"/, "the ask ticks live inside the backed-up store");
  } finally { delete globalThis.KIN_LINEAGE; localStorage.removeItem("prometheus.kin.testimony"); localStorage.removeItem("prometheus.bus.links"); }
});
