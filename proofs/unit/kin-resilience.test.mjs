import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..", "..");

function makeStorage() {
  const m = new Map();
  return {
    get length() { return m.size; },
    key(i) { return [...m.keys()][i] ?? null; },
    getItem(k) { return m.has(k) ? m.get(k) : null; },
    setItem(k, v) { m.set(String(k), String(v)); },
    removeItem(k) { m.delete(k); },
    clear() { m.clear(); },
  };
}

test("PK.store.list survives corrupt JSON and non-array JSON while quarantining raw bytes", () => {
  const ls = makeStorage();
  const sandbox = {
    localStorage: ls,
    location: { protocol: "https:", hostname: "localhost", pathname: "/", search: "" },
    URL,
    URLSearchParams,
    navigator: {},
    matchMedia: () => ({ matches: false }),
    CustomEvent: class CustomEvent { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
    document: {
      currentScript: null,
      documentElement: { classList: { add() {}, contains: () => false } },
      body: { dataset: {}, append() {}, prepend() {}, classList: { add() {} } },
      querySelector: () => null,
      querySelectorAll: () => [],
      createElement: () => ({ className: "", style: {}, setAttribute() {}, addEventListener() {}, append() {}, remove() {} }),
      createTextNode: (s) => ({ nodeType: 3, textContent: s }),
      getElementById: () => null,
      addEventListener() {},
    },
    window: { dispatchEvent() {}, addEventListener() {}, matchMedia: () => ({ matches: false }) },
    Intl,
    Date,
    Math,
    Number,
    String,
    Array,
    Object,
    JSON,
    setTimeout: () => 0,
  };
  sandbox.window.window = sandbox.window;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "kit/kit.js"), "utf8"), sandbox);
  const S = sandbox.window.PK.store("athenaeum");

  ls.setItem("prometheus.athenaeum.notes", '{"not":"an array"}');
  const listFromObj = S.list("notes");
  assert.equal(JSON.stringify(listFromObj), "[]");

  ls.setItem("prometheus.athenaeum.quotes", "{corrupt-json");
  const listFromBad = S.list("quotes");
  assert.equal(JSON.stringify(listFromBad), "[]");

  const q = JSON.parse(ls.getItem("prometheus.health.quarantine") || "[]");
  assert.equal(q.length, 2);
  assert.equal(q[0].key, "prometheus.athenaeum.notes");
  assert.equal(q[0].reason, "expected_array");
  assert.equal(q[0].raw, '{"not":"an array"}');
  assert.equal(q[1].key, "prometheus.athenaeum.quotes");
  assert.equal(q[1].reason, "corrupt_json");
});

test("KIN_LINEAGE maintains GPS proof invariants including family confidence tier", () => {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "pillars/kin/lineage/data.js"), "utf8"), sandbox);
  const L = sandbox.window.KIN_LINEAGE;
  assert.ok(L && Array.isArray(L.people) && Array.isArray(L.events));

  const peopleIds = new Set(L.people.map((p) => p.id));
  const placeIds = new Set(L.places.map((p) => p.id));
  const sourceIds = new Set(L.sources.map((s) => s.id));
  const validConf = new Set(["proven", "probable", "possible", "family", "disputed"]);

  for (const e of L.events) {
    assert.ok(validConf.has(e.confidence), `invalid confidence ${e.confidence} on ${e.id}`);
    for (const w of e.who || []) assert.ok(peopleIds.has(w), `missing person ${w} on ${e.id}`);
    if (e.place) assert.ok(placeIds.has(e.place), `missing place ${e.place} on ${e.id}`);
    for (const a of e.assert || []) assert.ok(sourceIds.has(a.src), `orphan source ${a.src} on ${e.id}`);
  }
  for (const c of L.conflicts || []) {
    if (c.status === "settled") assert.ok(c.argument && c.argument.length > 20, `settled conflict ${c.id} lacks argument`);
  }
});

test("sw.js SHELL precache manifest points exclusively to files that exist on disk", () => {
  const swSrc = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const sandbox = {
    self: { addEventListener() {}, skipWaiting() {}, clients: { claim() {} } },
    caches: { open: async () => ({}), keys: async () => [], match: async () => null },
    fetch: async () => ({}),
    URL,
  };
  let captured = null;
  const instrumented = swSrc + "\n;globalThis.__SHELL = SHELL;";
  vm.runInNewContext(instrumented, sandbox);
  captured = sandbox.__SHELL;
  assert.ok(Array.isArray(captured) && captured.length > 40);

  for (const entry of captured) {
    const clean = entry.replace(/^\.\//, "");
    const target = clean === "" ? path.join(ROOT, "index.html") : clean.endsWith("/") ? path.join(ROOT, clean, "index.html") : path.join(ROOT, clean);
    assert.ok(fs.existsSync(target), `sw.js SHELL entry missing on disk: ${entry} -> ${target}`);
  }
});

test("Aether feeds contain zero hardcoded home coordinates and Kin 3D guards WebGL failures", () => {
  const aether = fs.readFileSync(path.join(ROOT, "pillars/aether/app.js"), "utf8");
  for (const banned of ["34.8228", "-118.9448", "93225", "Frazier Park", "HNX/67,10"]) {
    assert.ok(!aether.includes(banned), `hardcoded location string '${banned}' still in pillars/aether/app.js`);
  }
  assert.ok(aether.includes("PK.devicePlace"), "pillars/aether/app.js must resolve coordinates via PK.devicePlace()");

  const kin3d = fs.readFileSync(path.join(ROOT, "pillars/kin/tree/main.js"), "utf8");
  assert.ok(kin3d.includes("renderNoWebGLFallback"), "pillars/kin/tree/main.js must provide renderNoWebGLFallback()");
  assert.ok(kin3d.includes("no-webgl"), "pillars/kin/tree/main.js must mark body.no-webgl when WebGL fails");
});
