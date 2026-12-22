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
