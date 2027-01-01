import test from "node:test";
import assert from "node:assert/strict";

import {
  garrisonVillagers,
  deployOffDutySoldiers,
  evaluateDefenseComposition,
  CelestialJudgmentController,
  RaidEventHistory,
  RAIDER_GARRISON_BEHAVIOR,
  FORTIFICATION_DEFENSES,
} from "../../pillars/mythos/fort/js/raids-and-garrison.js";
import {
  ResearchManager,
  ArmorySystem,
  DeepEconomyLedger,
  BUILDING_RESEARCH_CATALOG,
} from "../../pillars/mythos/fort/js/deep-economy-research.js";
import { AssignmentRegistry } from "../../pillars/mythos/fort/js/assignment-contract.js";
import { OriginLedger } from "../../pillars/mythos/fort/js/origin-ledger.js";
import { PROVISIONAL_STATUS } from "../../pillars/mythos/fort/js/provisional-config.js";
import { inspectRaidsAndGarrison } from "../../tools/fort/inspect/sim/families/family5-raids.mjs";

test("Section 8: Villagers garrison into highest-scoring defensive buildings, off-duty soldiers arm first, and Family 5 passes with 0 faults", () => {
  const villagers = [
    { id: "v_1", x: 0, y: 0, isArmy: false },
    { id: "v_2", x: 1, y: 0, isArmy: false },
    { id: "s_1", x: 0, y: 0, isArmy: true },
  ];
  const shelters = [
    { id: "shed_1", x: 6, y: 0, defenseQuality: 1, capacity: 10 },
    { id: "keep_1", x: 9, y: 0, defenseQuality: 9, capacity: 10 },
  ];

  const garrison = garrisonVillagers(villagers, shelters);
  assert.equal(garrison.assignments.length, 2, "Only non-army villagers garrison");
  assert.equal(garrison.assignments[0].shelterId, "keep_1");
  assert.equal(garrison.assignments[1].shelterId, "keep_1");

  const offDuty = deployOffDutySoldiers(
    [{ id: "s_off_1", armed: false }, { id: "s_off_2", armed: true }],
    { armoryAvailable: true }
  );
  assert.equal(offDuty.offDutySoldiersDeployed, true);
  assert.equal(offDuty.offDutyArmedFirst, true);

  const reg = new AssignmentRegistry();
  reg.assign("barracks_1", "s_fallen_1");
  const history = new RaidEventHistory();
  const report = history.recordRaidOutcome({
    day: 22,
    archetypeId: "bandits",
    outcome: "repelled",
    armyCasualties: [{ id: "s_fallen_1", name: "Aldric the Spearman" }],
    villagerCombatDeaths: 0,
    lootLosses: { food: 12 },
    armyState: { surviving: 5, wounded: 1 },
    assignmentRegistry: reg,
    offDutySoldiersDeployed: offDuty.offDutySoldiersDeployed,
    offDutyArmedFirst: offDuty.offDutyArmedFirst,
  });

  assert.equal(report.villagerCombatDeaths, 0);
  assert.equal(report.deadAssignedWorkers.length, 0);
  assert.equal(reg.byPerson.has("s_fallen_1"), false, "Fallen soldier immediately vacates assignment");
  assert.equal(RAIDER_GARRISON_BEHAVIOR.status, PROVISIONAL_STATUS);
  assert.equal(FORTIFICATION_DEFENSES.magetower.antiMagic, true);

  /* Verify against Family 5 sim inspector */
  const fam5 = inspectRaidsAndGarrison({
    raidReport: report,
    garrisonCases: garrison.inspectorCases,
    assignmentCheck: { registry: reg, deadIds: ["s_fallen_1"] },
  });
  assert.equal(fam5.faults.length, 0, `Expected 0 Family 5 faults, got: ${JSON.stringify(fam5.faults)}`);

  /* Persistent event history + phone-safe player-acknowledged toasts survive save/reload */
  assert.equal(history.getUnacknowledgedToasts().length, 1);
  assert.equal(history.getUnacknowledgedToasts()[0].requiresPlayerAck, true);
  assert.equal(history.getUnacknowledgedToasts()[0].autoSettle, false);
  const restored = RaidEventHistory.fromJSON(history.toJSON());
  assert.equal(restored.reports.length, 1);
  assert.equal(restored.reports[0].casualtyNames[0], "Aldric the Spearman");
  restored.acknowledgeToast(report.id);
  assert.equal(restored.getUnacknowledgedToasts().length, 0);
});

test("Section 8: Defense composition distinguishes physical walls from arcane fireballs and Celestial Judgment enforces cooldown", () => {
  const vsBandits = evaluateDefenseComposition("bandits", { wallLevel: 3, hasMageTower: false });
  assert.ok(vsBandits.wallMitigation > 0);
  assert.equal(vsBandits.enemyCastsBack, false);

  const vsWizardNoMage = evaluateDefenseComposition("mad_wizard", { wallLevel: 4, hasMageTower: false });
  assert.equal(vsWizardNoMage.wallMitigation, 0, "Walls do not stop fireballs");
  assert.equal(vsWizardNoMage.enemyCastsBack, false);

  const vsWizardWithMage = evaluateDefenseComposition("mad_wizard", { wallLevel: 4, hasMageTower: true });
  assert.equal(vsWizardWithMage.enemyCastsBack, true, "Enemy spellcasters cast back when player mage tower exists");
  assert.ok(vsWizardWithMage.magicMitigation > 0);

  const cj = new CelestialJudgmentController();
  const firstCast = cj.cast({ targetArea: { x: 10, y: 12 }, day: 25 });
  assert.equal(firstCast.cast, true);
  assert.equal(firstCast.elements.length, 7);
  assert.equal(firstCast.status, PROVISIONAL_STATUS);

  const blockedCast = cj.cast({ targetArea: { x: 10, y: 12 }, day: 25 });
  assert.equal(blockedCast.cast, false);
  assert.equal(blockedCast.reason, "on_cooldown");

  cj.tick(cj.cooldownDurationSec);
  assert.equal(cj.canCast(), true);

  const restoredCj = CelestialJudgmentController.fromJSON(cj.toJSON());
  assert.equal(restoredCj.castsTotal, 1);
});

test("Section 9: Catalog buildings host intelligible research consuming physical materials via OriginLedger", () => {
  assert.ok(Object.keys(BUILDING_RESEARCH_CATALOG).length >= 5);
  assert.ok(BUILDING_RESEARCH_CATALOG.university.length >= 1);

  const ledger = new OriginLedger();
  ledger.recordCreation({ commodity: "gold", qty: 100, originType: "starting_wagon", originRef: { eventId: "seed" }, location: { kind: "treasury", id: "main" } });
  ledger.recordCreation({ commodity: "iron", qty: 20, originType: "extraction", originRef: { buildingId: "mine_1" }, location: { kind: "warehouse", id: "main" } });
  ledger.recordCreation({ commodity: "wood", qty: 30, originType: "extraction", originRef: { buildingId: "lumber_1" }, location: { kind: "warehouse", id: "main" } });
  const store = { gold: 100, iron: 20, wood: 30, stone: 20 };
  const rm = new ResearchManager();

  const started = rm.startResearch("lumber", "res_saw_tooth_temper", { store, originLedger: ledger, day: 5 });
  assert.equal(started.ok, true);
  assert.equal(store.gold, 65);
  assert.equal(store.iron, 14);
  assert.equal(store.wood, 20);
  assert.ok(started.active.goldPurpose.includes("Pays"));
  assert.ok(started.active.materialPurpose.includes("Iron"));

  const half = rm.advance(60, { researchSpeedMultiplier: 1.0 });
  assert.equal(half.completed, false);
  const done = rm.advance(50, { researchSpeedMultiplier: 1.0 });
  assert.equal(done.completed, true);
  assert.equal(done.researchId, "res_saw_tooth_temper");

  assert.equal(ledger.violations.length, 0, `research ledger violations: ${JSON.stringify(ledger.violations)}`);
  assert.ok(ledger.events.length >= 3, "gold transfer + material consumption must record");
  const restored = ResearchManager.fromJSON(rm.toJSON());
  assert.equal(restored.completed.has("res_saw_tooth_temper"), true);
});

test("Section 9: Armory tracks physical equipment stock, named unit issuance, and AoE-style stat upgrades", () => {
  const ledger = new OriginLedger();
  const armory = new ArmorySystem();
  armory.depositEquipment("swords", 3, { originLedger: ledger });
  armory.depositEquipment("shields", 2, { originLedger: ledger });

  const issued = armory.issueToUnit("soldier_maren", ["swords", "shields"], { originLedger: ledger });
  assert.equal(issued.ok, true);
  assert.equal(armory.stock.swords, 2);
  assert.equal(armory.stock.shields, 1);

  ledger.recordCreation({ commodity: "gold", qty: 200, originType: "starting_wagon", originRef: { eventId: "seed" }, location: { kind: "treasury", id: "main" } });
  ledger.recordCreation({ commodity: "iron", qty: 40, originType: "extraction", originRef: { buildingId: "mine_1" }, location: { kind: "warehouse", id: "main" } });
  ledger.recordCreation({ commodity: "wood", qty: 30, originType: "extraction", originRef: { buildingId: "lumber_1" }, location: { kind: "warehouse", id: "main" } });
  const store = { gold: 200, iron: 40, wood: 30 };
  const upg = armory.researchUpgrade("armory_melee_attack_1", { store, originLedger: ledger });
  assert.equal(upg.ok, true);
  assert.equal(armory.getUnitCombatBonuses().meleeAttack, 1);

  assert.equal(ledger.violations.length, 0, `armory ledger violations: ${JSON.stringify(ledger.violations)}`);
  assert.ok(ledger.events.length >= 5, "deposit/issue/upgrade must record ledger events");
  const restored = ArmorySystem.fromJSON(armory.toJSON());
  assert.equal(restored.stock.swords, 2);
  assert.equal(restored.getUnitCombatBonuses().meleeAttack, 1);
});

test("Section 9: DeepEconomyLedger runs batched payday with strict gold conservation and visible arrears consequences", () => {
  const eco = new DeepEconomyLedger({ treasuryGold: 50 });
  eco.registerHousehold("hh_1", { gold: 10, rentPerCycle: 2, taxRate: 0.1 });
  eco.registerHousehold("hh_2", { gold: 5, rentPerCycle: 2, taxRate: 0.1 });
  eco.registerWorker("w_1", { householdId: "hh_1", workplaceId: "sawmill_1", wagePerCycle: 15, isSpecialist: false });
  eco.registerWorker("w_2", { householdId: "hh_2", workplaceId: "university_1", wagePerCycle: 20, isSpecialist: true });

  const initialTotalGold = eco.totalCirculatingGold();
  assert.equal(initialTotalGold, 65);

  /* Before payday interval (day 3 < 7) -> no payday spam */
  const early = eco.runBatchedPayday(3);
  assert.equal(early.executed, false);

  /* On payday (day 7) -> full payroll paid, rents/taxes return, total gold conserved */
  const payday1 = eco.runBatchedPayday(7);
  assert.equal(payday1.executed, true);
  assert.equal(payday1.cyclePaid, 35);
  assert.equal(payday1.cycleUnpaid, 0);
  assert.equal(payday1.paymasterStops.length, 2);
  assert.equal(eco.totalCirculatingGold(), initialTotalGold, "Total circulating gold must be strictly conserved");

  /* Household market purchase also conserves total gold */
  const mkt = eco.householdMarketPurchase("hh_1", 5, "bread");
  assert.equal(mkt.ok, true);
  assert.equal(eco.totalCirculatingGold(), initialTotalGold);

  /* Next payday (day 14) with insufficient treasury -> visible arrears, morale drop, research slowdown, specialist risk */
  eco.treasuryGold = 5;
  const totalBeforeArrears = eco.totalCirculatingGold();
  const payday2 = eco.runBatchedPayday(14);
  assert.equal(payday2.executed, true);
  assert.ok(payday2.arrearsTotal > 0);
  assert.ok(eco.moralePenalty > 0);
  assert.ok(eco.researchSpeedMultiplier < 1.0);
  assert.equal(eco.specialistDepartureRisk, true);
  assert.equal(eco.totalCirculatingGold(), totalBeforeArrears, "Gold remains conserved even during arrears");

  const summary = eco.renderEconomyLegibilitySummary();
  assert.equal(summary.wagesArrears, payday2.arrearsTotal);
  assert.equal(summary.status, PROVISIONAL_STATUS);
  /* Economy sheet contract: counts the live UI renders must exist (were undefined) */
  assert.equal(summary.householdCount, 2);
  assert.equal(summary.workerCount, 2);
  assert.equal(summary.workersInArrears, payday2.unpaidWorkers.length);
  assert.ok(summary.workersInArrears > 0);

  const restored = DeepEconomyLedger.fromJSON(eco.toJSON());
  assert.equal(restored.totals.wagesArrears, eco.totals.wagesArrears);
  assert.equal(restored.totalCirculatingGold(), eco.totalCirculatingGold());
});

test("Sebastian audit PR6: core-law guards, capacity-aware garrison, ledger honesty, conservation edges", () => {
  /* Villager combat deaths exactly 0, enforced not just reported */
  assert.throws(() => new RaidEventHistory().recordRaidOutcome({ villagerCombatDeaths: 3 }), RangeError);

  /* Full best shelter: chosen shed must not fault Family 5 (cases = shelters with room) */
  const g = garrisonVillagers(
    [{ id: "v1", x: 0, y: 0 }],
    [
      { id: "keep_1", x: 9, y: 0, defenseQuality: 9, capacity: 1, occupied: 1 },
      { id: "shed_1", x: 6, y: 0, defenseQuality: 1, capacity: 10 },
    ]
  );
  assert.equal(g.assignments[0].shelterId, "shed_1");
  assert.equal(inspectRaidsAndGarrison({ garrisonCases: g.inspectorCases }).faults.length, 0);
  /* Zero-quality shelters: nearest wins, not first-listed */
  const z = garrisonVillagers(
    [{ id: "v", x: 0, y: 0 }],
    [
      { id: "far", x: 100, y: 0, defenseQuality: 0, capacity: 5 },
      { id: "near", x: 1, y: 0, defenseQuality: 0, capacity: 5 },
    ]
  );
  assert.equal(z.assignments[0].shelterId, "near");
  /* No capacity supplied = no invented shelter room */
  const nc = garrisonVillagers([{ id: "v", x: 0, y: 0 }], [{ id: "keep_1", x: 1, y: 0, defenseQuality: 9 }]);
  assert.equal(nc.assignments[0].shelterId, null);

  /* Unarmed off-duty soldier never enters combat (cannot die fighting unarmed) */
  const unarmed = deployOffDutySoldiers([{ id: "s", armed: false }], { armoryAvailable: false });
  assert.equal(unarmed.deployed[0].inCombat, false);
  assert.equal(unarmed.offDutyArmedFirst, true);
  assert.equal(unarmed.awaitingArms, 1);

  /* Celestial Judgment: proposal initiator labeled, zero gold/reagent cost */
  const cast = new CelestialJudgmentController().cast({});
  assert.equal(cast.costGold, 0);
  assert.deepEqual(cast.reagents, []);
  assert.equal(cast.initiatorStatus, PROVISIONAL_STATUS);
  assert.ok(cast.awaitsDecision.includes("Joseph"));

  /* Duplicate equipment issue cannot drive stock negative */
  const armory = new ArmorySystem();
  armory.depositEquipment("swords", 1, {});
  assert.equal(armory.issueToUnit("u", ["swords", "swords"]).ok, false);
  assert.equal(armory.stock.swords, 1);

  /* Worker with unknown household would vanish wages: rejected */
  const eco = new DeepEconomyLedger({ treasuryGold: 100 });
  assert.throws(() => eco.registerWorker("w", { householdId: "ghost", workplaceId: "x", wagePerCycle: 40 }), /unknown household/);
  assert.equal(eco.totalCirculatingGold(), 100);
  assert.equal(eco.originLedger.violations.length, 0);
  assert.ok(eco.originLedger.events.length >= 1, "treasury seed must record a valid ledger event");

  /* Research catalog is 5 keys, not every live building type (138) */
  assert.equal(Object.keys(BUILDING_RESEARCH_CATALOG).length, 5);
  assert.ok(BUILDING_RESEARCH_CATALOG.lumber);
  assert.equal(BUILDING_RESEARCH_CATALOG.university[0].proposedBuilding, true);
});
