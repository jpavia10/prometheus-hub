#!/usr/bin/env node
/* Section 17 — Final Zero-Fault Integration Audit CLI.
   Verifies across the full Mythos Fort stack:
   1. All 8 Sim Inspector families (baseline=0, current=0, delta=0).
   2. Provisional Config registry (22 constants, 0 unflagged, subtle_archetype default).
   3. Protected Joseph-locked constants & audit corrections (base food cap 700,
      RECIPE count 34, AGE_THRESHOLDS_1300 marked code-reading finding not Joseph-locked).
   4. Section 7 binding guardrails across all Regime Decrees AND all Batch 001 NPCs.
   5. Section 12 Batch 001 NPC manifest integrity (40 x 5 = 200 slots, 512 Argus plates untouched).
   6. Section 14–17 live DOM & CSS wiring integrity. */

import { readFileSync } from "node:fs";
import { runSimInspector } from "./sim/runner.mjs";
import {
  auditProvisionalRegistry,
  getProvisional,
  PROVISIONAL_STATUS,
} from "../../../pillars/mythos/fort/js/provisional-config.js";
import { RECIPE } from "../../../pillars/mythos/fort/js/trades.js";
import { Realm } from "../../../pillars/mythos/fort/js/realm.js";
import {
  AGE_THRESHOLDS_1300,
  AGE_THRESHOLDS_1300_META,
} from "../../../pillars/mythos/fort/js/realism-1300.js";
import { auditRegimePack, REGIME_DECREES } from "../../../pillars/mythos/fort/js/oppressor-regime.js";
import { NpcIdentityRegistry } from "../../../pillars/mythos/fort/js/npc-identity.js";
import {
  NORMAL_SAVE_NAMESPACE,
  SANDBOX_SAVE_NAMESPACE,
} from "../../../pillars/mythos/fort/js/sandbox-and-progression.js";

export function runFinalIntegrationAudit() {
  const checks = [];
  const fail = (name, detail) => checks.push({ name, ok: false, detail });
  const pass = (name, detail) => checks.push({ name, ok: true, detail });

  /* 1. 8-Family Sim Inspector */
  const sim = runSimInspector({ horizonSec: 180 });
  if (sim.summary.totalFaults === 0) {
    pass("sim_inspector_8_families", `0 faults across ${sim.families.length} families in ${sim.durationMs}ms`);
  } else {
    fail("sim_inspector_8_families", `${sim.summary.totalFaults} faults found`);
  }

  /* 2. Provisional Config */
  const prov = auditProvisionalRegistry();
  const satireDefault = getProvisional("oppressor.satire_explicitness");
  if (prov.count === 22 && prov.unflaggedCount === 0 && satireDefault === "subtle_archetype" && PROVISIONAL_STATUS === "PROVISIONAL — NOT JOSEPH-APPROVED") {
    pass("provisional_config", `22 constants, 0 unflagged, satire_explicitness=${satireDefault}`);
  } else {
    fail("provisional_config", `count=${prov.count}, unflagged=${prov.unflaggedCount}, satire=${satireDefault}`);
  }

  /* 3. Protected Joseph-locked constants & audit corrections */
  const recipeCount = Object.keys(RECIPE).length;
  const probeRealm = new Realm({
    plot: { x0: 2450, y0: 2450 },
    town: () => [],
    name: () => 0,
    bigAt: () => null,
    stack: () => 0,
    steps: () => 0,
    h: () => 0,
    top: () => 0,
    wet: () => false,
    steep: () => false,
  });
  const foodCapOk = probeRealm.cap?.food === 700;
  const ageMetaOk =
    AGE_THRESHOLDS_1300.work === 14 &&
    AGE_THRESHOLDS_1300.soldier === 16 &&
    AGE_THRESHOLDS_1300.marriage === 18 &&
    AGE_THRESHOLDS_1300_META.josephLocked === false &&
    AGE_THRESHOLDS_1300_META.source === "code_reading_finding_not_joseph_locked";
  if (recipeCount === 34 && foodCapOk && ageMetaOk) {
    pass("protected_constants_and_audit", `CAP.food=700, RECIPE=34, AGE_THRESHOLDS_1300=code_reading_finding_not_joseph_locked`);
  } else {
    fail("protected_constants_and_audit", `recipeCount=${recipeCount}, cap.food=${probeRealm.cap?.food}, ageMetaOk=${ageMetaOk}`);
  }

  /* 4. Section 7 binding guardrails (Regime Decrees) */
  const regimeAudit = auditRegimePack(REGIME_DECREES);
  if (regimeAudit.ok && regimeAudit.violations.length === 0 && regimeAudit.borderlineWarnings.length === 0) {
    pass("section7_regime_guardrails", `${regimeAudit.checkedVariants} decree variants audited, 0 violations, 0 warnings`);
  } else {
    fail("section7_regime_guardrails", `violations=${regimeAudit.violations.length}, warnings=${regimeAudit.borderlineWarnings.length}`);
  }

  /* 5. Section 12 Full NPC Identity Library (Batches 001–013: 500 x 5 = 2,500 slots) */
  const indexUrl = new URL("../../../pillars/mythos/fort/data/npc-library-index.json", import.meta.url);
  const indexData = JSON.parse(readFileSync(indexUrl, "utf8"));
  const npcReg = new NpcIdentityRegistry();
  for (const b of indexData.batches) {
    const bUrl = new URL(`../../../pillars/mythos/fort/data/${b.manifestFile}`, import.meta.url);
    npcReg.loadManifest(JSON.parse(readFileSync(bUrl, "utf8")));
  }
  const npcAudit = npcReg.audit();
  if (npcAudit.ok && npcAudit.identityCount === 500 && npcAudit.totalSlots === 2500 && npcAudit.borderlineWarnings.length === 0 && indexData.argusPlatesUntouched === 512) {
    pass("section12_npc_library_500x5", `500 identities x 5 stages = 2,500 slots across ${indexData.batchCount} batches, 0 guardrail/schema errors, 512 Argus plates untouched`);
  } else {
    fail("section12_npc_library_500x5", `ok=${npcAudit.ok}, count=${npcAudit.identityCount}, slots=${npcAudit.totalSlots}, errors=${npcAudit.errors.length}, warnings=${npcAudit.borderlineWarnings.length}`);
  }

  /* 6. Sandbox namespace isolation + live DOM/CSS wiring */
  const html = readFileSync(new URL("../../../pillars/mythos/fort/index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../../../pillars/mythos/fort/hud-phone.css", import.meta.url), "utf8");
  const mainJs = readFileSync(new URL("../../../pillars/mythos/fort/js/main.js", import.meta.url), "utf8");
  const liveWiringOk =
    NORMAL_SAVE_NAMESPACE !== SANDBOX_SAVE_NAMESPACE &&
    /id="fort-realm-btn"/.test(html) &&
    /id="fort-opening-host"/.test(html) &&
    /id="fort-unlock-splash"[^>]*data-pauses-simulation="false"/.test(html) &&
    /#store-pop[\s\S]*max-width:\s*calc\(100vw - 116px\)/.test(css) &&
    /installFortLiveUI\(/.test(mainJs);
  if (liveWiringOk) {
    pass("section14_17_live_wiring_and_isolation", "DOM hosts, phone #store-pop fix, main.js boot wiring, and sandbox namespace isolation verified");
  } else {
    fail("section14_17_live_wiring_and_isolation", "Missing expected DOM, CSS, main.js, or namespace isolation hook");
  }

  const failures = checks.filter((c) => !c.ok);
  return {
    ok: failures.length === 0,
    passedCount: checks.length - failures.length,
    totalCount: checks.length,
    checks,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const report = runFinalIntegrationAudit();
  console.log(`Mythos Fort Final Integration Audit — ${report.passedCount}/${report.totalCount} checks passed`);
  for (const c of report.checks) {
    console.log(`  [${c.ok ? "PASS" : "FAIL"}] ${c.name}: ${c.detail}`);
  }
  process.exit(report.ok ? 0 : 1);
}
