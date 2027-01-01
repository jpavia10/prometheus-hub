import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { runFinalIntegrationAudit, runNegativeProbes } from "../../tools/fort/inspect/integration-audit.mjs";
import { ensureWorldCivicSystems } from "../../pillars/mythos/fort/js/fort-world-civic-ui.js";

const batch001 = JSON.parse(
  readFileSync(new URL("../../pillars/mythos/fort/data/npc-batch-001-manifest.json", import.meta.url), "utf8")
);

test("PR #17 Final Integration Audit: all 8 cross-stack invariants and negative probes pass with zero faults", () => {
  const report = runFinalIntegrationAudit();
  assert.equal(report.ok, true, `Integration audit failures: ${JSON.stringify(report.checks.filter((c) => !c.ok))}`);
  assert.equal(report.passedCount, 8);
  assert.equal(report.totalCount, 8);
});

test("PR #17 Integration Audit Negative Probes: all 5 broken-input probes fail their target validators", () => {
  const neg = runNegativeProbes();
  assert.equal(neg.ok, true, `Negative probe failures: ${JSON.stringify(neg.probes.filter((p) => !p.ok))}`);
  assert.equal(neg.passedCount, 5);
  assert.equal(neg.totalCount, 5);
});

test("PR #11 World/Civic Live UI: ensureWorldCivicSystems attaches Sections 12/15/16/17 controllers and loads Batch 001", () => {
  const R = { res: { gold: 100 }, folk: 9, t: 0 };
  const sys = ensureWorldCivicSystems(R, { batch001Manifest: batch001 });
  assert.equal(sys.npcRegistry.identities.size, 40);
  assert.ok(sys.progressionGate);
  assert.equal(sys.townSettings.preset, "standard");
  assert.ok(sys.sandboxSession);
  assert.ok(sys.wonders);
  assert.ok(sys.ecology);
  assert.ok(sys.education);
  assert.ok(sys.justice);
  assert.ok(sys.religion);
  assert.ok(sys.magic);
});
