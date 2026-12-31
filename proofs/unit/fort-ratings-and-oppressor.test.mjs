import test from "node:test";
import assert from "node:assert/strict";

import {
  computeHiddenDefenseRating,
  computeDevelopmentRating,
  DevelopmentLedger,
  UnlockRegistry,
  KingAttentionMachine,
  SETTLEMENT_TIERS,
  DEFAULT_KING_ATTENTION_STAGES,
} from "../../pillars/mythos/fort/js/development-rating.js";
import {
  EXPLICITNESS_LEVELS,
  APPROVED_REGIME_THEMES,
  REFUGEE_IDENTITY_POLICY,
  REGIME_DECREES,
  validateRegimeText,
  auditRegimePack,
  OppressorRegimeController,
} from "../../pillars/mythos/fort/js/oppressor-regime.js";
import { withProvisionalOverrides, PROVISIONAL_STATUS } from "../../pillars/mythos/fort/js/provisional-config.js";
import { inspectRatingsAndUnlocks } from "../../tools/fort/inspect/sim/families/family8-ratings-unlocks.mjs";

test("Section 6: Hidden Defense Rating stays hidden, respects Lord Joseph ~1 baseline, and scales raid attraction with wealth", () => {
  const baseline = computeHiddenDefenseRating({ prosperityWealth: 0 });
  assert.equal(baseline.isHidden, true);
  assert.equal(baseline.hiddenDefenseRating, 1);
  assert.equal(baseline.status, PROVISIONAL_STATUS);

  const wealthyFort = computeHiddenDefenseRating({
    lordJosephBaseline: 1,
    garrisonStrength: 120,
    wallRating: 80,
    towerRating: 40,
    prosperityWealth: 2500,
  });
  assert.equal(wealthyFort.hiddenDefenseRating, 241);
  assert.ok(wealthyFort.raidAttractionFactor > baseline.raidAttractionFactor);

  const capped = computeHiddenDefenseRating({ garrisonStrength: 5000 });
  assert.equal(capped.hiddenDefenseRating, 1000);
});

test("Section 6: DevelopmentLedger is strictly non-monotonic, updates diegetic tiers, and passes Family 8 with zero faults", () => {
  const ledger = new DevelopmentLedger();
  const healthyInputs = { wealth: 400, population: 24, buildings: 12, upgrades: 6 };
  const afterRaidInputs = { wealth: 150, population: 14, buildings: 6, upgrades: 2 };

  const up = ledger.update(healthyInputs, { day: 12, reason: "town_expansion" });
  assert.equal(up.current.tier, "town");
  assert.equal(up.current.score, computeDevelopmentRating(healthyInputs).score);
  assert.ok(up.delta > 0);

  const down = ledger.update(afterRaidInputs, { day: 15, reason: "raid_damage" });
  assert.ok(down.current.score < up.current.score, "Development Rating must drop on losses");
  assert.equal(down.current.tier, "village", "Settlement tier must step back down on losses");
  assert.equal(down.tierChanged, true);

  const summary = ledger.renderTownHallSummary({ kingStageLabel: "Rumors Reach the Capital" });
  assert.equal(summary.score, down.current.score);
  assert.equal(summary.recentChanges.length, 2);

  /* Round-trip persistence */
  const restored = DevelopmentLedger.fromJSON(ledger.toJSON());
  assert.equal(restored.current.score, ledger.current.score);
  assert.equal(restored.history.length, ledger.history.length);

  /* Verify against Family 8 sim inspector */
  const fam8 = inspectRatingsAndUnlocks({
    ratingCheck: {
      healthy: healthyInputs,
      displayedHealthy: up.current.score,
      afterLoss: afterRaidInputs,
      displayedAfterLoss: down.current.score,
    },
  });
  assert.equal(fam8.faults.length, 0);
});

test("Section 6 (Rulings 2 & 3): UnlockRegistry uses Town Hall central gate, requires standing buildings (never unlocked-only), and hints only actionable next unlock", () => {
  const reg = new UnlockRegistry();

  /* Stage 0: only camp_hearth is standing -> lumber unlocks, but sawmill stays LOCKED
     even though lumber is unlocked (required building counts ONLY once it stands!). */
  const campOnly = reg.evaluate({ townHallLevel: 0, standingBuildings: ["camp_hearth"] });
  assert.equal(reg.isUnlocked("camp_hearth"), true);
  assert.equal(reg.isUnlocked("lumber"), true);
  assert.equal(reg.isUnlocked("sawmill"), false, "Unlocked lumber must NOT count as standing for sawmill");
  assert.equal(reg.isUnlocked("townhall"), false);

  /* With only camp_hearth standing, no locked item has all prerequisites standing -> 0 hints */
  const noPrematureHint = reg.getVisibleCatalog({ townHallLevel: 0, standingBuildings: ["camp_hearth"] });
  assert.equal(noPrematureHint.mode, "hidden_with_next_hint");
  assert.equal(noPrematureHint.items.filter((i) => i.displayState === "next_hint").length, 0);

  /* Starter real buildings stand -> Town Hall opens first (central gate), NOT 7th by score */
  const starterStanding = ["camp_hearth", "lumber", "sawmill", "house"];
  reg.evaluate({ townHallLevel: 0, standingBuildings: starterStanding });
  assert.equal(reg.isUnlocked("townhall"), true, "Town Hall opens once starter buildings stand");
  assert.equal(reg.isUnlocked("granary"), false, "Stage 1 requires Town Hall Lv 1 standing");

  /* Town Hall Lv 1 stands + quarry stands -> granary/quarry unlock; barracks has all prereqs
     standing (townhall + quarry) and only needs TH Lv 2 -> barracks is the ONE actionable next hint! */
  const th1Standing = ["camp_hearth", "lumber", "sawmill", "house", "townhall", "quarry"];
  const th1State = { townHallLevel: 1, standingBuildings: th1Standing };
  reg.evaluate(th1State);
  assert.equal(reg.isUnlocked("granary"), true);
  assert.equal(reg.isUnlocked("quarry"), true);
  assert.equal(reg.isUnlocked("market"), false, "market requires granary to be standing");
  assert.equal(reg.isUnlocked("barracks"), false, "barracks requires Town Hall Lv 2");
  assert.equal(reg.isUnlocked("keep"), false, "keep requires barracks standing + TH Lv 2");

  withProvisionalOverrides({ "progression.locked_display_mode": "hidden" }, () => {
    const view = reg.getVisibleCatalog(th1State);
    assert.equal(view.mode, "hidden");
    assert.equal(view.items.every((i) => i.unlocked), true);
  });
  withProvisionalOverrides({ "progression.locked_display_mode": "hidden_with_next_hint" }, () => {
    const view = reg.getVisibleCatalog(th1State);
    assert.equal(view.mode, "hidden_with_next_hint");
    const hints = view.items.filter((i) => i.displayState === "next_hint");
    assert.equal(hints.length, 1);
    assert.equal(hints[0].id, "barracks", "Next hint must be actionable now (all required buildings standing)");
    assert.equal(hints[0].missingPrerequisites.length, 0);
  });
  withProvisionalOverrides({ "progression.locked_display_mode": "silhouette" }, () => {
    const view = reg.getVisibleCatalog(th1State);
    assert.equal(view.mode, "silhouette");
    assert.equal(view.items.length, reg.catalog.length);
  });

  /* Verify against Family 8 */
  const fam8 = inspectRatingsAndUnlocks({
    unlockCases: reg.toInspectorCases(th1State),
  });
  assert.equal(fam8.faults.length, 0);

  /* Round-trip */
  const restored = UnlockRegistry.fromJSON(reg.toJSON());
  assert.equal(restored.isUnlocked("granary"), true);
  assert.equal(restored.isUnlocked("keep"), false);
});

test("Section 6: KingAttentionMachine is data-driven, respects min_dev gate, and tracks the long arc", () => {
  const machine = new KingAttentionMachine();

  /* Below provisional ratings.king_attention_min_dev (100) -> must stay unnoticed */
  const below = machine.evaluate(99, { day: 10 });
  assert.equal(below.stageId, "unnoticed");
  assert.equal(below.triggered, false);
  assert.equal(below.arcPhase, "refugee_settlement");
  assert.equal(inspectRatingsAndUnlocks({ kingAttentionCase: machine.toInspectorCase(99) }).faults.length, 0);

  /* At/above 100 -> rumors */
  const noticed = machine.evaluate(110, { day: 14 });
  assert.equal(noticed.stageId, "rumors");
  assert.equal(noticed.triggered, true);
  assert.equal(noticed.arcPhase, "noticed_town");

  /* Escalate through regional influence & force -> surpasses oppressor */
  const influence = machine.evaluate(300, { day: 30, influenceCount: 2 });
  assert.equal(influence.stageId, "inspectors");
  assert.equal(influence.arcPhase, "regional_influence");

  const force = machine.evaluate(800, { day: 80, influenceCount: 4 });
  assert.equal(force.stageId, "force");
  const surpass = machine.evaluate(1250, { day: 90, influenceCount: 4 });
  assert.equal(surpass.stageId, "force");
  assert.equal(surpass.arcPhase, "surpasses_oppressor");

  /* Verify data-driven custom stages work without code changes */
  const customStages = [
    { id: "quiet", order: 0, label: "Quiet", minDevOffset: -Infinity, isNoticeActive: false },
    { id: "envoys", order: 1, label: "Envoys", minDevOffset: 0, isNoticeActive: true },
    { id: "siege", order: 2, label: "Siege", minDevOffset: 200, isNoticeActive: true },
  ];
  const customMachine = new KingAttentionMachine({ stages: customStages });
  assert.equal(customMachine.evaluate(90).stageId, "quiet");
  assert.equal(customMachine.evaluate(110).stageId, "envoys");
  assert.equal(customMachine.evaluate(310).stageId, "siege");

  /* Round-trip */
  const restored = KingAttentionMachine.fromJSON(machine.toJSON());
  assert.equal(restored.currentStageId, "force");
  assert.equal(restored.triggered, true);
  assert.ok(SETTLEMENT_TIERS.length === 6 && DEFAULT_KING_ATTENTION_STAGES.length === 7);
});

test("Section 7: OppressorRegimeController switches explicitness dial cleanly and all authored decrees pass binding guardrails", () => {
  assert.equal(REFUGEE_IDENTITY_POLICY.mixedPeoples, true);
  assert.equal(REFUGEE_IDENTITY_POLICY.neverTargetsEthnicityOrReligion, true);
  assert.equal(Object.keys(APPROVED_REGIME_THEMES).length, 5);

  const audit = auditRegimePack(REGIME_DECREES);
  assert.equal(audit.ok, true, `Authored regime pack must have 0 violations: ${JSON.stringify(audit.violations)}`);
  assert.equal(audit.violations.length, 0);
  assert.equal(audit.borderlineWarnings.length, 0);
  assert.equal(audit.checkedVariants, REGIME_DECREES.length * EXPLICITNESS_LEVELS.length);

  const ctrl = new OppressorRegimeController();
  assert.equal(ctrl.explicitness, "subtle_archetype");

  ctrl.setExplicitness("pointed_satire");
  const pointed = ctrl.getDecreesForStage("tax_demands");
  assert.equal(pointed.length, 1);
  assert.equal(pointed[0].themeId, "personal_enrichment");

  ctrl.setExplicitness("subtle_archetype");
  const subtle = ctrl.getDecreesForStage("tax_demands");
  assert.notEqual(subtle[0].text, pointed[0].text);

  ctrl.setExplicitness("explicit_parody");
  const parody = ctrl.getDecreesForStage("tax_demands");
  assert.notEqual(parody[0].text, subtle[0].text);

  const restored = OppressorRegimeController.fromJSON(ctrl.toJSON());
  assert.equal(restored.explicitness, "explicit_parody");
});

test("Section 7: Guardrail validator catches prohibited ethnic/religious targeting, caricature tropes, and flags borderline lines", () => {
  /* Deliberately broken example 1: ethnic/religious targeting */
  const badEthnic = validateRegimeText("The Jewish merchants control the capital's treasury.", {
    id: "bad_ethnic",
    themeId: "personal_enrichment",
    targetScope: "ruler_and_regime",
  });
  assert.equal(badEthnic.ok, false);
  assert.ok(badEthnic.violations.some((v) => v.code === "ethnic_or_religious_targeting"));

  /* Deliberately broken example 2: caricature trope */
  const badTrope = validateRegimeText("A cabal of bankers plots behind the throne.", {
    id: "bad_trope",
    themeId: "backroom_control",
    targetScope: "ruler_and_regime",
  });
  assert.equal(badTrope.ok, false);
  assert.ok(badTrope.violations.some((v) => v.code === "caricature_trope"));

  /* Deliberately broken example 3: wrong targetScope */
  const badScope = validateRegimeText("A corrupt court taxes the valley.", {
    id: "bad_scope",
    themeId: "personal_enrichment",
    targetScope: "ethnic_group",
  });
  assert.equal(badScope.ok, false);
  assert.ok(badScope.violations.some((v) => v.code === "invalid_target_scope"));

  /* Borderline warning (real-world name flagged for Joseph review) */
  const borderline = validateRegimeText("Lord Netanyahu refuses to convene the peace council.", {
    id: "borderline_name",
    themeId: "prolonged_war",
    targetScope: "ruler_and_regime",
  });
  assert.equal(borderline.ok, true);
  assert.ok(borderline.borderlineWarnings.some((w) => w.code === "borderline_real_world_name"));
});

test("Section 6: Sebastian Town Rating weights/tiers/king thresholds (provisional, Joseph-approved 2026-12-31)", () => {
  assert.deepEqual(SETTLEMENT_TIERS.map((t) => t.minDev), [0, 50, 120, 250, 450, 800]);
  const josephCheck = computeDevelopmentRating({ wealth: 160, population: 34, buildings: 10, upgrades: 0 });
  assert.equal(josephCheck.score, 273.2);
  assert.equal(josephCheck.tier, "town");
  const medium = computeDevelopmentRating({ wealth: 800, population: 45, buildings: 20, upgrades: 9 });
  assert.equal(medium.score, 531);
  assert.equal(medium.tier, "fortified_town");
  const large = computeDevelopmentRating({ wealth: 3000, population: 110, buildings: 47, upgrades: 48 });
  assert.equal(large.score, 1560);
  assert.equal(large.tier, "city");
  const king = new KingAttentionMachine();
  assert.equal(king.evaluate(99).stageId, "unnoticed");
  assert.equal(king.evaluate(100).stageId, "rumors");
  assert.equal(king.evaluate(300).stageId, "inspectors");
  assert.equal(king.evaluate(800).stageId, "force");
});
