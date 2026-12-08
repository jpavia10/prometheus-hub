import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

function makeSandbox(scripts) {
  const store = new Map();
  const localStorage = {
    get length() { return store.size; },
    key(i) { return [...store.keys()][i] ?? null; },
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); },
    clear() { store.clear(); },
  };
  const ctx = { window: {}, globalThis: {}, localStorage, Date, JSON, Math, Object, Array, Number, String, Boolean, RegExp, Map, Set, Error, console };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  for (const s of scripts) {
    vm.runInNewContext(readFileSync(resolve(ROOT, s), "utf8"), ctx);
  }
  return { ctx, localStorage };
}

test("PB.dumpAll() attaches deterministic checksum and PB.verifyBackup() detects tampering & corrupt JSON", () => {
  const { ctx, localStorage } = makeSandbox(["kit/bus.js"]);
  localStorage.setItem("prometheus.hearth.note", JSON.stringify({ room: "office" }));
  localStorage.setItem("kin.story", "Arrived 1920");
  localStorage.setItem("prometheus.argus.idbMeta", JSON.stringify([{ id: "p1" }]));

  const dump = ctx.PB.dumpAll();
  assert.ok(typeof dump.checksum === "string" && dump.checksum.length >= 8);
  const checkOk = ctx.PB.verifyBackup(dump);
  assert.equal(checkOk.valid, true);
  assert.equal(checkOk.checksumMatch, true);
  assert.equal(checkOk.wouldRestore, 3);
  assert.equal(checkOk.argusBinaryWarning, true);

  // Tamper with a value -> checksum mismatch must be flagged
  const tampered = JSON.parse(JSON.stringify(dump));
  tampered.keys["kin.story"] = "TAMPERED";
  const checkBad = ctx.PB.verifyBackup(tampered);
  assert.equal(checkBad.valid, false);
  assert.equal(checkBad.checksumMatch, false);
});

test("PSearch builds cross-pillar index from real pillars.json and ranks exact/prefix matches first", () => {
  const { ctx } = makeSandbox(["kit/search-index.js"]);
  const reg = JSON.parse(readFileSync(resolve(ROOT, "pillars.json"), "utf8"));
  const idx = ctx.PSearch.buildIndex({
    pillars: reg.pillars,
    deadlines: [{ id: "d1", pillar: "hearth", title: "Deck Rev 7 snow-load inspection", due: "2026-12-15" }],
    events: [{ id: "e1", pillar: "kairos", type: "sync", title: "School calendar imported", at: "2026-12-02T10:00:00Z" }],
  });
  assert.ok(idx.length >= 34);
  const resHearth = ctx.PSearch.query(idx, "hearth");
  assert.equal(resHearth[0].pillar, "hearth");
  const resDeck = ctx.PSearch.query(idx, "snow-load");
  assert.equal(resDeck[0].kind, "deadline");
  assert.equal(resDeck[0].pillar, "hearth");
});

test("PBridge enforces zero-knowledge security guard and staleness detection", () => {
  const { ctx } = makeSandbox(["kit/bridge.js"]);
  // Reject sensitive keys
  assert.throws(() => ctx.PBridge.publish("midas", { midasKey: "secret", netWorth: 100 }), /zero-knowledge guard/i);
  assert.throws(() => ctx.PBridge.publish("midas", { nested: { password: "123" } }), /zero-knowledge guard/i);
  assert.throws(() => ctx.PBridge.publish("unknown_app", { x: 1 }), /unsupported source/i);

  // Accept clean aggregate summary
  const env = ctx.PBridge.publish("titan", { specimens: 356, meltUsd: 3198.52 });
  assert.equal(env.source, "titan");
  const fresh = ctx.PBridge.read("titan", Date.now());
  assert.equal(fresh.isStale, false);
  assert.equal(fresh.summary.specimens, 356);
  // 20 days later -> stale
  const stale = ctx.PBridge.read("titan", Date.now() + 20 * 86400000);
  assert.equal(stale.isStale, true);
});

test("PCockpitCore logs structured diagnostics instead of silently swallowing corrupt JSON", () => {
  const { ctx, localStorage } = makeSandbox(["kit/cockpit-core.js"]);
  localStorage.setItem("prometheus.test.corrupt", "{not-valid-json");
  const val = ctx.PCockpitCore.readJson("prometheus.test.corrupt", { ok: true }, "test-pillar");
  assert.deepEqual(val, { ok: true });
  const diags = ctx.PCockpitCore.getDiagnostics();
  assert.equal(diags.length, 1);
  assert.equal(diags[0].source, "test-pillar");
  assert.equal(diags[0].op, "readJson:prometheus.test.corrupt");
});

test("PBridge.read('midas') seamlessly reads Midas Ledger's native prometheus.midas.summary key", () => {
  const { ctx, localStorage } = makeSandbox(["kit/bridge.js"]);
  localStorage.setItem("prometheus.midas.summary", JSON.stringify({
    v: 1, at: new Date().toISOString(), spendable: 1200, owed: { plan: 2400 }, netWorth: { net: 5000, complete: false }
  }));
  const rec = ctx.PBridge.read("midas");
  assert.ok(rec && rec.source === "midas" && rec.isStale === false);
  assert.equal(rec.summary.spendable, 1200);
});

test("deck/core/intel.js loadTitanBridge & loadMidasBridge read live same-origin bridge payloads", async () => {
  const { loadTitanBridge, loadMidasBridge } = await import("../../deck/core/intel.js");
  const store = new Map();
  const mockStorage = {
    getItem: (k) => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  mockStorage.setItem("prometheus.bridge.titan", JSON.stringify({
    schema: "prometheus-bridge", v: 1, source: "titan", updatedAt: "2026-12-03T21:00:00Z",
    summary: { metrics: { specimens: 360 }, spot: { ag: 31.5, au: 2650 } }
  }));
  mockStorage.setItem("prometheus.midas.summary", JSON.stringify({
    v: 1, at: "2026-12-03T21:00:00Z", spendable: 1500, owed: { plan: 1800 }
  }));
  const titan = await loadTitanBridge(mockStorage);
  assert.equal(titan.live, true);
  assert.equal(titan.metrics.specimens, 360);
  const midas = loadMidasBridge(mockStorage);
  assert.equal(midas.live, true);
  assert.equal(midas.summary.spendable, 1500);
});

test("loadTitanBridge asks the sibling Titan site only where the hub is published, never on a local server (no console 404)", async () => {
  const { loadTitanBridge } = await import("../../deck/core/intel.js");
  const store = new Map();
  const st = { getItem: (k) => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const realFetch = globalThis.fetch, hadLoc = Object.getOwnPropertyDescriptor(globalThis, "location");
  const asked = [];
  globalThis.fetch = async (url) => { asked.push(url); return { ok: false }; };
  try {
    for (const host of ["127.0.0.1", "localhost", "prometheus.test", "pc.local"]) {
      asked.length = 0; Object.defineProperty(globalThis, "location", { value: { hostname: host }, configurable: true });
      await loadTitanBridge(st);
      assert.deepEqual(asked, ["./deck/data/titan-bridge.json"], host);
    }
    asked.length = 0; Object.defineProperty(globalThis, "location", { value: { hostname: "jpavia10.github.io" }, configurable: true });
    await loadTitanBridge(st);
    assert.deepEqual(asked, ["/titan-reliquary/data/titan-bridge.json", "./deck/data/titan-bridge.json"]);
  } finally {
    globalThis.fetch = realFetch;
    if (hadLoc) Object.defineProperty(globalThis, "location", hadLoc); else delete globalThis.location;
  }
});
