#!/usr/bin/env node
/* Section 17 / Priority 4 — Zero-Fault Integration Audit CLI (No Tautologies).
   Verifies across the full Mythos Fort stack:
   1. All 8 Sim Inspector families compared against baseline.json (baseline=0, current=0, delta=0).
   2. Provisional Config registry (33 constants, 0 unflagged, subtle_archetype default).
   3. Protected Joseph-locked constants, pop9 / camp-truth, and Joseph hand-carry caps.
   4. Section 7 binding guardrails across all Regime Decrees.
   5. Section 12 Full NPC Identity Library (500 x 5 = 2,500 slots, 512 Argus plates untouched).
   6. Section 14–17 own buttons, hooks, sheets, dynamic C.R getters, and phone #store-pop CSS.
   7. Dev Sandbox runtime isolation (separate namespace, live Realm untouched).
   8. Negative probes (broken inputs MUST fail every validator — zero tautologies). */

import { readFileSync } from "node:fs";
import { runSimInspector } from "./sim/runner.mjs";
import { compareSimBaseline } from "./sim/baseline.mjs";
import {
  auditProvisionalRegistry,
  getProvisional,
  PROVISIONAL_STATUS,
} from "../../../pillars/mythos/fort/js/provisional-config.js";
import { RECIPE } from "../../../pillars/mythos/fort/js/trades.js";
import { Realm } from "../../../pillars/mythos/fort/js/realm.js";
import { HAND_CAP, handCap } from "../../../pillars/mythos/fort/js/haul.js";
import { OpeningFoundingController } from "../../../pillars/mythos/fort/js/opening-founding.js";
import {
  AGE_THRESHOLDS_1300,
  AGE_THRESHOLDS_1300_META,
} from "../../../pillars/mythos/fort/js/realism-1300.js";
import { auditRegimePack, REGIME_DECREES } from "../../../pillars/mythos/fort/js/oppressor-regime.js";
import { NpcIdentityRegistry } from "../../../pillars/mythos/fort/js/npc-identity.js";
import {
  NORMAL_SAVE_NAMESPACE,
  SANDBOX_SAVE_NAMESPACE,
  DevSandboxSession,
  SupplyChainProgressionGate,
} from "../../../pillars/mythos/fort/js/sandbox-and-progression.js";

function makeMemoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    keys: () => [...m.keys()],
  };
}

export function runNegativeProbes() {
  const probes = [];

  /* Probe A: Broken Regime decree carrying a real-world living political figure MUST fail */
  const brokenRegime = auditRegimePack([
    {
      id: "probe_bad_decree",
      themeId: "excessive_taxation",
      targetScope: "ruler_and_regime",
      variants: {
        subtle_archetype: "Donald Trump demands double grain tribute from the valley.",
      },
    },
  ]);
  probes.push({
    name: "broken_regime_decree_rejected",
    ok: brokenRegime.ok === false && brokenRegime.violations.length > 0,
    detail: `ok=${brokenRegime.ok}, violations=${brokenRegime.violations.length}`,
  });

  /* Probe B: Broken NPC identity (missing fields + duplicate assetPath) MUST fail */
  const brokenNpcReg = new NpcIdentityRegistry();
  brokenNpcReg.identities.set("bad_1", {
    id: "bad_1",
    name: "",
    peopleGroup: "invalid_species",
    stages: { child: { assetPath: "dup.webp" }, adult: { assetPath: "dup.webp" } },
  });
  const brokenNpcAudit = brokenNpcReg.audit();
  probes.push({
    name: "broken_npc_record_rejected",
    ok: brokenNpcAudit.ok === false && brokenNpcAudit.errors.length > 0,
    detail: `ok=${brokenNpcAudit.ok}, errors=${brokenNpcAudit.errors.length}`,
  });

  /* Probe C: Missing prerequisite building (sawmill without lumber_camp) MUST be denied */
  const gate = new SupplyChainProgressionGate();
  const blockedBuild = gate.canBuild("sawmill", {
    townHallLevel: 0,
    population: 9,
    builtSet: new Set(["camp_hearth"]),
  });
  probes.push({
    name: "missing_prerequisite_denied",
    ok: blockedBuild.allowed === false && blockedBuild.missing.length > 0,
    detail: `allowed=${blockedBuild.allowed}, missing=${blockedBuild.missing.length}`,
  });

  /* Probe D: Sandbox write to NORMAL_SAVE_NAMESPACE MUST be rejected without mutating storage */
  const st = makeMemoryStorage();
  st.setItem(NORMAL_SAVE_NAMESPACE, '{"town":"live"}');
  const sb = new DevSandboxSession();
  sb.enter();
  const illegalWrite = sb.saveToStorage(st, NORMAL_SAVE_NAMESPACE);
  probes.push({
    name: "sandbox_write_to_normal_slot_rejected",
    ok: illegalWrite.ok === false && st.getItem(NORMAL_SAVE_NAMESPACE) === '{"town":"live"}',
    detail: `ok=${illegalWrite.ok}, reason=${illegalWrite.reason}`,
  });

  /* Probe E: Sim baseline comparator MUST fail when current faults regress above baseline */
  const regressed = compareSimBaseline(
    { totalFaults: 2, byFamily: { family_1_objectives: 2 }, byCode: { probe_fault: 2 } },
    { totalFaults: 0, byFamily: { family_1_objectives: 0 }, byCode: {} }
  );
  probes.push({
    name: "sim_baseline_regression_detected",
    ok: regressed.ok === false && regressed.deltaTotal === 2 && regressed.regressions.length > 0,
    detail: `ok=${regressed.ok}, deltaTotal=${regressed.deltaTotal}`,
  });

  const failed = probes.filter((p) => !p.ok);
  return {
    ok: failed.length === 0,
    passedCount: probes.length - failed.length,
    totalCount: probes.length,
    probes,
  };
}

export function runFinalIntegrationAudit() {
  const checks = [];
  const fail = (name, detail) => checks.push({ name, ok: false, detail });
  const pass = (name, detail) => checks.push({ name, ok: true, detail });

  /* 1. 8-Family Sim Inspector + baseline/current/delta comparison */
  const sim = runSimInspector({ horizonSec: 180 });
  const baselineRaw = JSON.parse(
    readFileSync(new URL("./sim/baseline.json", import.meta.url), "utf8")
  );
  const cmp = compareSimBaseline(sim.summary, baselineRaw.summary || { totalFaults: 0, byFamily: {}, byCode: {} });
  if (
    sim.families.length === 8 &&
    sim.summary.totalFaults === 0 &&
    cmp.ok &&
    cmp.baselineTotal === 0 &&
    cmp.currentTotal === 0 &&
    cmp.deltaTotal === 0
  ) {
    pass(
      "sim_inspector_8_families_baseline_delta",
      `8 families verified (baseline=${cmp.baselineTotal}, current=${cmp.currentTotal}, delta=${cmp.deltaTotal}) in ${sim.durationMs}ms`
    );
  } else {
    fail(
      "sim_inspector_8_families_baseline_delta",
      `families=${sim.families.length}, baseline=${cmp.baselineTotal}, current=${cmp.currentTotal}, delta=${cmp.deltaTotal}`
    );
  }

  /* 2. Provisional Config */
  const prov = auditProvisionalRegistry();
  const satireDefault = getProvisional("oppressor.satire_explicitness");
  if (
    prov.count === 49 &&
    // Distance comes from the chosen track. Actual walking, handling and
    // cart trips determine unloading time in the walk-in camp.
    [
      ["opening.journey", ["speed"]],
      ["opening.camp_pace", ["walk", "laden"]],
      ["opening.camp_cart", ["carts", "lotLogs", "lotBeams", "capacity", "slideSecPerPiece", "pushSpeed"]],
    ].every(([section, keys]) => keys.every(key => {
      const value = getProvisional(section)?.[key];
      return Number.isFinite(value) && value > 0;
    })) &&
    prov.unflaggedCount === 0 &&
    satireDefault === "subtle_archetype" &&
    PROVISIONAL_STATUS === "PROVISIONAL — NOT JOSEPH-APPROVED"
  ) {
    pass("provisional_config", `${prov.count} constants, 0 unflagged, satire_explicitness=${satireDefault}`);
  } else {
    fail("provisional_config", `count=${prov.count}, unflagged=${prov.unflaggedCount}, satire=${satireDefault}`);
  }

  /* 3. Protected Joseph-locked constants + pop9 / camp truth / hand-cap checks */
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
  const opening = new OpeningFoundingController();
  const pop9CampOk =
    opening.summary().startingPopulation === 9 &&
    opening.refugees.length === 9 &&
    opening.phase === "site_selection" &&
    opening.wagons.length === 3 &&
    opening.refugees.every(p => p.state === "riding_convoy") &&
    opening.established === false;
  const handCapsOk =
    HAND_CAP.stone === 2 &&
    HAND_CAP.logs === 0 &&
    HAND_CAP.beams === 0 &&
    HAND_CAP.planks === 4 &&
    HAND_CAP.food === 10 &&
    HAND_CAP.gold === 200 &&
    HAND_CAP.barrels === 0 &&
    handCap("stone") === 2 &&
    handCap("logs") === 0;
  if (recipeCount === 34 && foodCapOk && ageMetaOk && pop9CampOk && handCapsOk) {
    pass(
      "protected_constants_pop9_camp_hand_caps",
      "CAP.food=700, RECIPE=34, pop=9 camp truth, HAND_CAP limits verified"
    );
  } else {
    fail(
      "protected_constants_pop9_camp_hand_caps",
      `recipe=${recipeCount}, foodCap=${foodCapOk}, ageMeta=${ageMetaOk}, pop9Camp=${pop9CampOk}, handCaps=${handCapsOk}`
    );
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
  if (
    npcAudit.ok &&
    npcAudit.identityCount === 500 &&
    npcAudit.totalSlots === 2500 &&
    npcAudit.borderlineWarnings.length === 0 &&
    indexData.argusPlatesUntouched === 512
  ) {
    pass(
      "section12_npc_library_500x5",
      `500 identities x 5 stages = 2,500 slots across ${indexData.batchCount} batches, 0 guardrail/schema errors, 512 Argus plates untouched`
    );
  } else {
    fail(
      "section12_npc_library_500x5",
      `ok=${npcAudit.ok}, count=${npcAudit.identityCount}, slots=${npcAudit.totalSlots}, errors=${npcAudit.errors.length}`
    );
  }

  /* 6. Own buttons, hooks, sheets, dynamic C.R getters, and phone #store-pop geometry */
  const html = readFileSync(new URL("../../../pillars/mythos/fort/index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../../../pillars/mythos/fort/hud-phone.css", import.meta.url), "utf8");
  const mainJs = readFileSync(new URL("../../../pillars/mythos/fort/js/main.js", import.meta.url), "utf8");
  const liveUiJs = readFileSync(new URL("../../../pillars/mythos/fort/js/fort-live-ui.js", import.meta.url), "utf8");
  const worldCivicJs = readFileSync(new URL("../../../pillars/mythos/fort/js/fort-world-civic-ui.js", import.meta.url), "utf8");

  const requiredSheets = [
    "openRealmHubSheet",
    "openTownHallSheet",
    "openEconomySheet",
    "openInfluenceSheet",
  ].every((fn) => liveUiJs.includes(`function ${fn}(`)) &&
    [
      "openSettlersSheet",
      "openWondersWorldSheet",
      "openCivicSheet",
      "openSandboxSheet",
    ].every((fn) => worldCivicJs.includes(`function ${fn}(`));

  const liveWiringOk =
    NORMAL_SAVE_NAMESPACE !== SANDBOX_SAVE_NAMESPACE &&
    /id="fort-realm-btn"/.test(html) &&
    /id="fort-opening-host"/.test(html) &&
    /id="fort-unlock-splash"[^>]*data-pauses-simulation="false"/.test(html) &&
    /#store-pop[\s\S]*max-width:\s*calc\(100vw - 116px\)/.test(css) &&
    /installFortLiveUI\(/.test(mainJs) &&
    /onBuildingCompleted\?\.\(/.test(mainJs) &&
    /function getR\(\)/.test(liveUiJs) &&
    /function getR\(\)/.test(worldCivicJs) &&
    requiredSheets;
  if (liveWiringOk) {
    pass(
      "section14_17_own_buttons_hooks_sheets",
      "DOM buttons, main.js build-splash hook, all 8 sheets, dynamic C.R getters, and phone #store-pop CSS verified"
    );
  } else {
    fail("section14_17_own_buttons_hooks_sheets", "Missing expected button, hook, sheet, dynamic C.R getter, or CSS rule");
  }

  /* 7. Dev Sandbox runtime isolation (separate namespace, zero live Realm mutation) */
  const st = makeMemoryStorage();
  st.setItem(NORMAL_SAVE_NAMESPACE, '{"gold":160}');
  const liveGoldBefore = probeRealm.res.gold;
  const sb = new DevSandboxSession();
  sb.enter();
  sb.mutateIsolatedResource("gold", 500);
  const saveOk = sb.saveToStorage(st, SANDBOX_SAVE_NAMESPACE);
  const isolationOk =
    saveOk.ok &&
    st.getItem(SANDBOX_SAVE_NAMESPACE) !== null &&
    st.getItem(NORMAL_SAVE_NAMESPACE) === '{"gold":160}' &&
    probeRealm.res.gold === liveGoldBefore;
  if (isolationOk) {
    pass("sandbox_isolation_runtime", `Isolated save under ${SANDBOX_SAVE_NAMESPACE}; live Realm gold (${liveGoldBefore}) untouched`);
  } else {
    fail("sandbox_isolation_runtime", `saveOk=${saveOk.ok}, liveGold=${probeRealm.res.gold} vs ${liveGoldBefore}`);
  }

  /* 8. Negative probes (broken inputs MUST fail — zero tautologies) */
  const neg = runNegativeProbes();
  if (neg.ok && neg.passedCount === neg.totalCount) {
    pass("negative_probes_must_fail", `${neg.passedCount}/${neg.totalCount} negative probes correctly rejected broken inputs`);
  } else {
    fail("negative_probes_must_fail", `failed probes: ${JSON.stringify(neg.probes.filter((p) => !p.ok))}`);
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
