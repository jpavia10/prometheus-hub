import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { auditSwPrecache } from "../../tools/audit/sw-precache-audit.mjs";
import { runEcosystemIntegrity } from "../../tools/audit/ecosystem-integrity.mjs";
import { runDataQualityAudit } from "../../tools/audit/data-quality-audit.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

function loadBusInSandbox() {
  const store = new Map();
  const localStorage = {
    get length() { return store.size; },
    key(i) { return [...store.keys()][i] ?? null; },
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); },
    clear() { store.clear(); },
  };
  const ctx = { window: {}, globalThis: {}, localStorage, Date, JSON, Object, Array, RegExp, Map, Set, String, Number, Boolean, Error, Math };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(readFileSync(resolve(ROOT, "kit/bus.js"), "utf8"), ctx);
  return { PB: ctx.PB, localStorage };
}

test("PB.dumpAll() and PB.loadAll() preserve kin.* user-data keys across backup/restore", () => {
  const { PB, localStorage } = loadBusInSandbox();
  localStorage.setItem("kin.asked", JSON.stringify(["q1"]));
  localStorage.setItem("kin.lineage.view", "tree");
  localStorage.setItem("kin.relate", JSON.stringify({ a: "b" }));
  localStorage.setItem("kin.story", "Grandpa arrived 1920");
  localStorage.setItem("unrelated.noise", "ignore-me");

  const dump = PB.dumpAll();
  assert.equal(dump.keys["kin.asked"], JSON.stringify(["q1"]));
  assert.equal(dump.keys["kin.lineage.view"], "tree");
  assert.equal(dump.keys["kin.relate"], JSON.stringify({ a: "b" }));
  assert.equal(dump.keys["kin.story"], "Grandpa arrived 1920");
  assert.equal("unrelated.noise" in dump.keys, false);

  localStorage.clear();
  const restoredCount = PB.loadAll(dump);
  assert.ok(restoredCount >= 4);
  assert.equal(localStorage.getItem("kin.story"), "Grandpa arrived 1920");
  assert.equal(localStorage.getItem("kin.lineage.view"), "tree");
});

test("sw.js SHELL precaches 100% of static HTML assets AND dynamic same-origin fetch() targets", () => {
  const res = auditSwPrecache();
  assert.ok(res.dynamicFetchCount >= 8, `Expected >=8 dynamic fetches scanned, got ${res.dynamicFetchCount}`);   // 8 since Money (2 fetches) retired into Midas, 2026-12-07
  assert.equal(res.brokenHtmlRefs.length, 0, `Broken HTML/fetch refs: ${JSON.stringify(res.brokenHtmlRefs)}`);
  assert.equal(res.missingOnDisk.length, 0, `Missing on disk: ${JSON.stringify(res.missingOnDisk)}`);
  assert.equal(res.missingFromSw.length, 0, `Missing from sw.js SHELL: ${res.missingFromSw.map((x) => x.asset).join(", ")}`);
});

test("Hearth canonical house-config.json has zero room overlaps, valid photo paths, and valid MEP room references", () => {
  const res = runEcosystemIntegrity();
  assert.equal(res.hearthCanonical.overlaps.length, 0, `Overlaps: ${JSON.stringify(res.hearthCanonical.overlaps)}`);
  assert.equal(res.hearthCanonical.photoIssues.length, 0, `Photo issues: ${JSON.stringify(res.hearthCanonical.photoIssues)}`);
  assert.equal(res.hearthCanonical.missingPhotoIssues.length, 0);
  assert.equal(res.hearthCanonical.mepIssues.length, 0);
});

test("Ecosystem integrity scanner reports zero unbacked storage keys and zero invalid JSON files", () => {
  const res = runEcosystemIntegrity();
  assert.equal(res.backupAudit.unbackedKeys.length, 0, `Unbacked keys: ${JSON.stringify(res.backupAudit.unbackedKeys)}`);
  assert.equal(res.jsonValidation.errorCount, 0, `JSON errors: ${JSON.stringify(res.jsonValidation.errors)}`);
});

test("Data-Quality auditor evaluates core datasets cleanly with zero duplicate IDs", () => {
  const dq = runDataQualityAudit("2026-12-02");
  assert.ok(dq.datasetCount >= 10);
  assert.ok(dq.meanDatasetDqScore >= 90, `Mean DQ score too low: ${dq.meanDatasetDqScore}`);
  for (const d of dq.datasets) {
    assert.equal(d.dupes, 0, `Duplicate IDs in ${d.file}`);
  }
});
