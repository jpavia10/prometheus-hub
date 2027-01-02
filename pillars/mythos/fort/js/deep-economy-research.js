/* Section 9 — Research at Every Building, Armory (Stock + AoE-Style Upgrades),
   and Deep Economy with Visible Batched Payday & Arrears.
   - Every building type (plus University) can host intelligible research projects:
     gold pays the researchers; physical materials have a clear stated purpose
     (prototypes, instruments, books, failed tests) and are consumed via OriginLedger.
   - Armory has two functions:
       1) Store & issue physical weapons/armor to named units (ledger-tracked).
       2) Research Age-of-Empires-style unit attack/armor upgrades.
   - Deep economy ("Lock it in"): wages, taxes, rents, market purchases, household
     money circulating via conservation ledger, with visible batched payday once per
     economy.payday_interval_days and visible arrears consequences when treasury runs dry.
   - All numeric costs/rates are PROVISIONAL — NOT JOSEPH-APPROVED. */

import { getProvisional, PROVISIONAL_STATUS } from "./provisional-config.js";
import { OriginLedger } from "./origin-ledger.js";

/* PROVISIONAL — NOT JOSEPH-APPROVED: building-level research projects with intelligible physical material purposes.
   Sebastian audit: this catalog covers 5 building keys, NOT every building — the live
   pieces.js TYPES catalog has 138 types. "lumber" is the live id (Neon wrote the
   non-live "lumber_camp"); "university" does not exist live yet and is a proposed
   building. Expanding to every building type is owed work, not done here. */
export const BUILDING_RESEARCH_CATALOG = Object.freeze({
  lumber: Object.freeze([
    Object.freeze({
      id: "res_saw_tooth_temper",
      buildingType: "lumber",
      label: "Tempered Saw Teeth",
      goldCost: 35,
      materials: Object.freeze({ iron: 6, wood: 10 }),
      goldPurpose: "Pays two camp sawyers and a smith-apprentice for a season of blade trials.",
      materialPurpose: "Iron is forged into test blades; wood provides test logs for kerf trials.",
      effect: Object.freeze({ lumberYieldMultiplier: 1.15 }),
      status: PROVISIONAL_STATUS,
    }),
  ]),
  granary: Object.freeze([
    Object.freeze({
      id: "res_ventilated_bins",
      buildingType: "granary",
      label: "Ventilated Grain Bins",
      goldCost: 40,
      materials: Object.freeze({ wood: 16, stone: 8 }),
      goldPurpose: "Pays carpenters and a granary clerk to test airflow layouts.",
      materialPurpose: "Planks form raised slatted bins; stone blocks form dry floor piers.",
      effect: Object.freeze({ spoilageReduction: 0.25 }),
      status: PROVISIONAL_STATUS,
    }),
  ]),
  quarry: Object.freeze([
    Object.freeze({
      id: "res_iron_wedges",
      buildingType: "quarry",
      label: "Feather-and-Wedge Splitting",
      goldCost: 45,
      materials: Object.freeze({ iron: 10, stone: 6 }),
      goldPurpose: "Pays master quarrymen to train crews on precision cleavage.",
      materialPurpose: "Iron is shaped into wedges and shims; stone blocks are consumed in fracture tests.",
      effect: Object.freeze({ quarryYieldMultiplier: 1.2 }),
      status: PROVISIONAL_STATUS,
    }),
  ]),
  barracks: Object.freeze([
    Object.freeze({
      id: "res_shield_wall_drill",
      buildingType: "barracks",
      label: "Shield-Wall Formation Drill",
      goldCost: 50,
      materials: Object.freeze({ wood: 14, iron: 6 }),
      goldPurpose: "Pays drill sergeants and veterans overseeing daily sparring.",
      materialPurpose: "Wood and iron are spent on practice shields and blunted training spears.",
      effect: Object.freeze({ infantryDefenseBonus: 1 }),
      status: PROVISIONAL_STATUS,
    }),
  ]),
  university: Object.freeze([
    Object.freeze({
      id: "res_surveying_astrolabe",
      buildingType: "university",
      proposedBuilding: true, /* no live "university" type in pieces.js TYPES yet */
      label: "Brass Surveying & Masonry Tables",
      goldCost: 90,
      materials: Object.freeze({ iron: 8, wood: 12, stone: 10 }),
      goldPurpose: "Pays two scholars and a draftsman for a full season of treatises.",
      materialPurpose: "Metal becomes sighting instruments; wood and stone form scale arch prototypes.",
      effect: Object.freeze({ allBuildSpeedMultiplier: 1.15 }),
      status: PROVISIONAL_STATUS,
    }),
  ]),
});

/* PROVISIONAL — NOT JOSEPH-APPROVED: Age-of-Empires-style Armory upgrades */
export const ARMORY_UPGRADES = Object.freeze([
  Object.freeze({
    id: "armory_melee_attack_1",
    track: "melee_attack",
    tier: 1,
    label: "Forged Edges (Melee Attack +1)",
    goldCost: 60,
    materials: Object.freeze({ iron: 12, wood: 6 }),
    materialPurpose: "Iron is quenched into test blades; wood fires the forge and fits hilts.",
    bonus: Object.freeze({ meleeAttack: 1 }),
    status: PROVISIONAL_STATUS,
  }),
  Object.freeze({
    id: "armory_melee_armor_1",
    track: "melee_armor",
    tier: 1,
    label: "Riveted Mail (Melee Armor +1)",
    goldCost: 65,
    materials: Object.freeze({ iron: 16 }),
    materialPurpose: "Iron wire is drawn and riveted into test hauberks.",
    bonus: Object.freeze({ meleeArmor: 1 }),
    status: PROVISIONAL_STATUS,
  }),
  Object.freeze({
    id: "armory_ranged_attack_1",
    track: "ranged_attack",
    tier: 1,
    label: "Bodkin Fletching (Ranged Attack +1)",
    goldCost: 55,
    materials: Object.freeze({ wood: 14, iron: 8 }),
    materialPurpose: "Ash wood forms seasoned shafts; iron forms bodkin tips for penetration trials.",
    bonus: Object.freeze({ rangedAttack: 1 }),
    status: PROVISIONAL_STATUS,
  }),
]);

/* Sebastian audit: Neon's ledger calls used string locations, invalid origin types
   ("starting_cargo"/"produced") and invalid sinks, so ZERO events recorded and only
   violations accumulated — silently, because the helper also skipped untracked
   balances. These helpers use the real OriginLedger shapes and never skip: if the
   caller did not seed the ledger, the underflow surfaces as a ledger violation. */
const LOC = {
  treasury: { kind: "treasury", id: "main" },
  warehouse: { kind: "warehouse", id: "main" },
  household: (id) => ({ kind: "household", id }),
  carrier: (id) => ({ kind: "carrier", id }),
};
function ledgerConsume(originLedger, commodity, qty, fromLocation, sink, sinkRef) {
  if (!originLedger || qty <= 0) return;
  originLedger.recordConsumption({ commodity, qty, fromLocation, sink, sinkRef });
}
function ledgerTransfer(originLedger, commodity, qty, fromLocation, toLocation, carrierId, tick = 0) {
  if (!originLedger || qty <= 0) return;
  originLedger.recordTransfer({ commodity, qty, fromLocation, toLocation, carrierId, tick });
}

export class ResearchManager {
  constructor({ catalog = BUILDING_RESEARCH_CATALOG } = {}) {
    this.catalog = catalog;
    this.completed = new Set();
    this.active = null;
  }

  listForBuilding(buildingType) {
    return (this.catalog[buildingType] || []).map((r) => ({
      ...r,
      completed: this.completed.has(r.id),
      active: this.active?.id === r.id,
    }));
  }

  /* Consumes gold + physical materials through OriginLedger so every spent resource is accounted for */
  startResearch(buildingType, researchId, { store, originLedger = null, day = 0 } = {}) {
    const project = (this.catalog[buildingType] || []).find((r) => r.id === researchId);
    if (!project) return { ok: false, reason: "unknown_research" };
    if (this.completed.has(researchId)) return { ok: false, reason: "already_completed" };
    if (this.active) return { ok: false, reason: "research_already_active" };

    if ((store.gold || 0) < project.goldCost) {
      return { ok: false, reason: "insufficient_gold", required: project.goldCost };
    }
    for (const [res, qty] of Object.entries(project.materials)) {
      if ((store[res] || 0) < qty) {
        return { ok: false, reason: "insufficient_material", resource: res, required: qty };
      }
    }

    store.gold -= project.goldCost;
    /* Gold pays researchers: a transfer to their households, not a sink. */
    ledgerTransfer(originLedger, "gold", project.goldCost, LOC.treasury, LOC.household(`researchers:${buildingType}`), `research_wages:${researchId}`, day);
    for (const [res, qty] of Object.entries(project.materials)) {
      store[res] -= qty;
      ledgerConsume(originLedger, res, qty, LOC.warehouse, "research_prototype", {
        researchId,
        buildingType,
        purpose: project.materialPurpose,
      });
    }

    this.active = {
      id: project.id,
      buildingType,
      label: project.label,
      progress: 0,
      requiredWork: 100,
      startedDay: day,
      goldPurpose: project.goldPurpose,
      materialPurpose: project.materialPurpose,
    };
    return { ok: true, active: { ...this.active } };
  }

  /* Advance research; arrears slow progress cleanly */
  advance(workPoints, { researchSpeedMultiplier = 1.0 } = {}) {
    if (!this.active) return { completed: false };
    const effective = Math.max(0, workPoints * researchSpeedMultiplier);
    this.active.progress += effective;
    if (this.active.progress >= this.active.requiredWork) {
      const doneId = this.active.id;
      this.completed.add(doneId);
      this.active = null;
      return { completed: true, researchId: doneId };
    }
    return { completed: false, progress: this.active.progress };
  }

  toJSON() {
    return {
      completed: [...this.completed],
      active: this.active ? { ...this.active } : null,
    };
  }

  static fromJSON(data, catalog = BUILDING_RESEARCH_CATALOG) {
    const m = new ResearchManager({ catalog });
    if (Array.isArray(data?.completed)) {
      for (const id of data.completed) m.completed.add(id);
    }
    if (data?.active) m.active = { ...data.active };
    return m;
  }
}

export class ArmorySystem {
  constructor() {
    /* Physical weapon/armor stock visible in the armory */
    this.stock = { swords: 0, spears: 0, bows: 0, shields: 0, mail_armor: 0 };
    /* Named unit equipment issuance */
    this.issuedToUnits = new Map();
    /* AoE-style unit stat upgrades unlocked */
    this.unlockedUpgrades = new Set();
  }

  depositEquipment(kind, qty, { originLedger = null, actorId = "smith" } = {}) {
    if (!(kind in this.stock)) throw new Error(`Unknown armory equipment: ${kind}`);
    if (qty <= 0) return false;
    this.stock[kind] += qty;
    if (originLedger) {
      /* Caller asserts a named smith produced these (Core Law 1); deposit itself
         creates nothing — wiring must only call this after real production. */
      originLedger.recordCreation({
        commodity: `equip_${kind}`,
        qty,
        originType: "production",
        originRef: { buildingId: "armory", personId: actorId },
        location: LOC.warehouse,
      });
    }
    return true;
  }

  issueToUnit(unitId, equipmentList, { originLedger = null } = {}) {
    const wanted = {};
    for (const kind of equipmentList) wanted[kind] = (wanted[kind] || 0) + 1;
    for (const [kind, qty] of Object.entries(wanted)) {
      if ((this.stock[kind] || 0) < qty) {
        return { ok: false, reason: "out_of_stock", missing: kind };
      }
    }
    const current = this.issuedToUnits.get(unitId) || [];
    for (const kind of equipmentList) {
      this.stock[kind] -= 1;
      current.push(kind);
      ledgerTransfer(originLedger, `equip_${kind}`, 1, LOC.warehouse, LOC.carrier(unitId), unitId);
    }
    this.issuedToUnits.set(unitId, current);
    return { ok: true, unitId, gear: [...current] };
  }

  researchUpgrade(upgradeId, { store, originLedger = null } = {}) {
    const upg = ARMORY_UPGRADES.find((u) => u.id === upgradeId);
    if (!upg) return { ok: false, reason: "unknown_upgrade" };
    if (this.unlockedUpgrades.has(upgradeId)) return { ok: false, reason: "already_unlocked" };
    if ((store.gold || 0) < upg.goldCost) return { ok: false, reason: "insufficient_gold" };
    for (const [res, qty] of Object.entries(upg.materials)) {
      if ((store[res] || 0) < qty) return { ok: false, reason: "insufficient_material", resource: res };
    }
    store.gold -= upg.goldCost;
    ledgerTransfer(originLedger, "gold", upg.goldCost, LOC.treasury, LOC.household("armory_smiths"), `armory_upgrade_wages:${upgradeId}`);
    for (const [res, qty] of Object.entries(upg.materials)) {
      store[res] -= qty;
      ledgerConsume(originLedger, res, qty, LOC.warehouse, "research_prototype", { upgradeId, purpose: upg.materialPurpose });
    }
    this.unlockedUpgrades.add(upgradeId);
    return { ok: true, upgrade: upg };
  }

  getUnitCombatBonuses() {
    const totals = { meleeAttack: 0, meleeArmor: 0, rangedAttack: 0, rangedArmor: 0 };
    for (const id of this.unlockedUpgrades) {
      const upg = ARMORY_UPGRADES.find((u) => u.id === id);
      if (!upg) continue;
      for (const [k, v] of Object.entries(upg.bonus)) {
        totals[k] = (totals[k] || 0) + v;
      }
    }
    return totals;
  }

  toJSON() {
    return {
      stock: { ...this.stock },
      issuedToUnits: [...this.issuedToUnits.entries()],
      unlockedUpgrades: [...this.unlockedUpgrades],
    };
  }

  static fromJSON(data) {
    const a = new ArmorySystem();
    if (data?.stock) a.stock = { ...a.stock, ...data.stock };
    if (Array.isArray(data?.issuedToUnits)) {
      for (const [k, v] of data.issuedToUnits) a.issuedToUnits.set(k, [...v]);
    }
    if (Array.isArray(data?.unlockedUpgrades)) {
      for (const id of data.unlockedUpgrades) a.unlockedUpgrades.add(id);
    }
    return a;
  }
}

/* PROVISIONAL — NOT JOSEPH-APPROVED: arrears consequence proposal constants
   (morale penalty + payday interval live in the provisional registry) */
export const ECONOMY_ARREARS_PROVISIONAL = Object.freeze({
  researchSpeedMultiplierInArrears: 0.5,
  unrestCapPerPayday: 25,
  unrestPerArrearsGold: 0.1,
  unrestDecayPerCleanPayday: 5,
  status: PROVISIONAL_STATUS,
});

/* Deep Economy & Visible Batched Payday (conservation-verified) */
export class DeepEconomyLedger {
  constructor({ treasuryGold = 0, originLedger = null } = {}) {
    this.treasuryGold = Math.max(0, Number(treasuryGold) || 0);
    this.households = new Map(); // householdId -> { gold, rentPerCycle, taxRate }
    this.workers = new Map(); // workerId -> { householdId, workplaceId, wagePerCycle, isSpecialist, arrears }
    this.originLedger = originLedger || new OriginLedger();
    if (this.treasuryGold > 0 && this.originLedger.locationQty(LOC.treasury, "gold") === 0) {
      this.originLedger.recordCreation({
        commodity: "gold",
        qty: this.treasuryGold,
        originType: "starting_wagon",
        originRef: { eventId: "treasury_init" },
        location: LOC.treasury,
      });
    }
    this.lastPaydayDay = 0;
    this.paydayHistory = [];
    this.totals = {
      wagesPaid: 0,
      wagesArrears: 0,
      taxesCollected: 0,
      rentsCollected: 0,
      marketSpent: 0,
    };
    this.moralePenalty = 0;
    this.researchSpeedMultiplier = 1.0;
    this.unrestScore = 0;
    this.specialistDepartureRisk = false;
  }

  registerHousehold(householdId, { gold = 0, rentPerCycle = 2, taxRate = 0.1 } = {}) {
    const startGold = Math.max(0, Number(gold) || 0);
    this.households.set(householdId, {
      id: householdId,
      gold: startGold,
      rentPerCycle: Math.max(0, Number(rentPerCycle) || 0),
      taxRate: Math.max(0, Math.min(0.5, Number(taxRate) || 0.1)),
    });
    if (startGold > 0) {
      this.originLedger.recordCreation({
        commodity: "gold",
        qty: startGold,
        originType: "starting_wagon",
        originRef: { eventId: `household_init:${householdId}` },
        location: LOC.household(householdId),
      });
    }
  }

  registerWorker(workerId, { householdId, workplaceId, wagePerCycle = 10, isSpecialist = false } = {}) {
    if (!this.households.has(householdId)) {
      throw new Error(`registerWorker: unknown household ${householdId} (wages would vanish, breaking gold conservation)`);
    }
    this.workers.set(workerId, {
      id: workerId,
      householdId,
      workplaceId,
      wagePerCycle: Math.max(0, Number(wagePerCycle) || 0),
      isSpecialist: Boolean(isSpecialist),
      arrears: 0,
    });
  }

  isPaydayDue(currentDay) {
    const interval = getProvisional("economy.payday_interval_days");
    return currentDay - this.lastPaydayDay >= interval;
  }

  /* Executes a single visible batched payday (treasury -> workplace -> homes -> taxes/rents back) */
  runBatchedPayday(currentDay) {
    const interval = getProvisional("economy.payday_interval_days");
    if (currentDay - this.lastPaydayDay < interval) {
      return { executed: false, nextPaydayDay: this.lastPaydayDay + interval };
    }

    let cyclePaid = 0;
    let cycleUnpaid = 0;
    let arrearsCleared = 0;
    const paymasterStops = [];
    const unpaidWorkers = [];

    /* fort242+ PR45 (#13): when treasuryGold < totalOwed, distribute pro-rata across all
       workers instead of letting worker 0 drain 100% and starving the rest. Strict conservation. */
    const payroll = [...this.workers.values()].map((w) => {
      const prevArrears = Math.max(0, Number(w.arrears) || 0);
      return { w, prevArrears, owed: w.wagePerCycle + prevArrears };
    });
    const totalOwed = payroll.reduce((sum, item) => sum + item.owed, 0);
    const partialPool = this.treasuryGold < totalOwed ? Math.max(0, Math.floor(this.treasuryGold)) : null;
    const shares = new Map();
    if (partialPool !== null && totalOwed > 0 && partialPool > 0) {
      let distributed = 0;
      for (const item of payroll) {
        const share = Math.min(item.owed, Math.floor((partialPool * item.owed) / totalOwed));
        shares.set(item.w.id, share);
        distributed += share;
      }
      let rem = partialPool - distributed;
      for (const item of payroll) {
        if (rem <= 0) break;
        const cur = shares.get(item.w.id) || 0;
        if (cur < item.owed) {
          shares.set(item.w.id, cur + 1);
          rem--;
        }
      }
    }

    for (const { w, prevArrears, owed } of payroll) {
      const household = this.households.get(w.householdId);
      const payAmt = partialPool === null ? owed : (shares.get(w.id) || 0);
      if (payAmt >= owed) {
        this.treasuryGold -= owed;
        if (household) household.gold += owed;
        w.arrears = 0;
        arrearsCleared += prevArrears;
        cyclePaid += owed;
        paymasterStops.push({
          workerId: w.id,
          route: ["treasury", w.workplaceId, w.householdId],
          paid: owed,
        });
        ledgerTransfer(this.originLedger, "gold", owed, LOC.treasury, LOC.household(w.householdId), "paymaster", currentDay);
      } else {
        const partial = Math.min(this.treasuryGold, payAmt);
        if (partial > 0) {
          this.treasuryGold -= partial;
          if (household) household.gold += partial;
          cyclePaid += partial;
          paymasterStops.push({
            workerId: w.id,
            route: ["treasury", w.workplaceId, w.householdId],
            paid: partial,
          });
          ledgerTransfer(this.originLedger, "gold", partial, LOC.treasury, LOC.household(w.householdId), "paymaster", currentDay);
        }
        const shortfall = owed - partial;
        w.arrears = Math.min(shortfall, w.wagePerCycle); /* fort236: arrears capped at one cycle; excess is unrest, not unbounded debt */
        cycleUnpaid += shortfall;
        unpaidWorkers.push({ workerId: w.id, shortfall, isSpecialist: w.isSpecialist });
      }
    }

    /* Household rents & taxes flow back to treasury (strict conservation) */
    let cycleTaxes = 0;
    let cycleRents = 0;
    for (const h of this.households.values()) {
      const rent = Math.min(h.gold, h.rentPerCycle);
      h.gold -= rent;
      this.treasuryGold += rent;
      cycleRents += rent;

      const tax = Math.min(h.gold, Math.floor(h.gold * h.taxRate));
      h.gold -= tax;
      this.treasuryGold += tax;
      cycleTaxes += tax;

      ledgerTransfer(this.originLedger, "gold", rent + tax, LOC.household(h.id), LOC.treasury, h.id, currentDay);
    }

    this.totals.wagesPaid += cyclePaid;
    this.totals.wagesArrears = [...this.workers.values()].reduce((s, w) => s + w.arrears, 0);
    this.totals.taxesCollected += cycleTaxes;
    this.totals.rentsCollected += cycleRents;
    this.lastPaydayDay = currentDay;

    /* Visible arrears consequences when treasury cannot pay */
    if (this.totals.wagesArrears > 0) {
      this.moralePenalty = getProvisional("economy.arrears_morale_penalty");
      this.researchSpeedMultiplier = ECONOMY_ARREARS_PROVISIONAL.researchSpeedMultiplierInArrears;
      this.unrestScore += Math.min(ECONOMY_ARREARS_PROVISIONAL.unrestCapPerPayday, Math.ceil(this.totals.wagesArrears * ECONOMY_ARREARS_PROVISIONAL.unrestPerArrearsGold));
      this.specialistDepartureRisk = unpaidWorkers.some((u) => u.isSpecialist);
    } else {
      this.moralePenalty = 0;
      this.researchSpeedMultiplier = 1.0;
      this.unrestScore = Math.max(0, this.unrestScore - ECONOMY_ARREARS_PROVISIONAL.unrestDecayPerCleanPayday);
      this.specialistDepartureRisk = false;
    }

    const record = {
      day: currentDay,
      cyclePaid,
      cycleUnpaid,
      cycleTaxes,
      cycleRents,
      paymasterStops,
      unpaidWorkers,
      arrearsCleared,
      arrearsTotal: this.totals.wagesArrears,
      moralePenalty: this.moralePenalty,
      researchSpeedMultiplier: this.researchSpeedMultiplier,
      specialistDepartureRisk: this.specialistDepartureRisk,
    };
    this.paydayHistory.push(record);

    return { executed: true, ...record };
  }

  /* Household buys food/tools/goods at market (money circulates from household to treasury/market) */
  householdMarketPurchase(householdId, amount, itemLabel = "food") {
    const h = this.households.get(householdId);
    if (!h || amount <= 0 || h.gold < amount) return { ok: false, reason: "insufficient_household_gold" };
    h.gold -= amount;
    this.treasuryGold += amount;
    this.totals.marketSpent += amount;
    ledgerTransfer(this.originLedger, "gold", amount, LOC.household(householdId), LOC.treasury, `${householdId}:${itemLabel}`);
    return { ok: true, householdGold: h.gold, treasuryGold: this.treasuryGold };
  }

  totalCirculatingGold() {
    let householdSum = 0;
    for (const h of this.households.values()) householdSum += h.gold;
    return this.treasuryGold + householdSum;
  }

  /* Phone-width legible economy summary */
  renderEconomyLegibilitySummary() {
    return {
      treasuryGold: this.treasuryGold,
      householdGoldTotal: this.totalCirculatingGold() - this.treasuryGold,
      totalCirculatingGold: this.totalCirculatingGold(),
      wagesPaid: this.totals.wagesPaid,
      wagesArrears: this.totals.wagesArrears,
      taxesCollected: this.totals.taxesCollected,
      rentsCollected: this.totals.rentsCollected,
      marketSpent: this.totals.marketSpent,
      householdCount: this.households.size,
      workerCount: this.workers.size,
      workersInArrears: [...this.workers.values()].filter((w) => w.arrears > 0).length,
      moralePenalty: this.moralePenalty,
      researchSpeedMultiplier: this.researchSpeedMultiplier,
      unrestScore: this.unrestScore,
      specialistDepartureRisk: this.specialistDepartureRisk,
      paydayIntervalDays: getProvisional("economy.payday_interval_days"),
      status: PROVISIONAL_STATUS,
    };
  }

  toJSON() {
    return {
      treasuryGold: this.treasuryGold,
      households: [...this.households.entries()],
      workers: [...this.workers.entries()],
      lastPaydayDay: this.lastPaydayDay,
      paydayHistory: this.paydayHistory.slice(),
      totals: { ...this.totals },
      moralePenalty: this.moralePenalty,
      researchSpeedMultiplier: this.researchSpeedMultiplier,
      unrestScore: this.unrestScore,
      specialistDepartureRisk: this.specialistDepartureRisk,
    };
  }

  static fromJSON(data) {
    const e = new DeepEconomyLedger({ treasuryGold: data?.treasuryGold || 0 });
    if (Array.isArray(data?.households)) {
      for (const [k, v] of data.households) e.households.set(k, { ...v });
    }
    if (Array.isArray(data?.workers)) {
      for (const [k, v] of data.workers) e.workers.set(k, { ...v, arrears: Math.min(v.arrears || 0, v.wagePerCycle || 0) }); /* fort236: trapped saves escape */
    }
    e.lastPaydayDay = data?.lastPaydayDay || 0;
    if (Array.isArray(data?.paydayHistory)) e.paydayHistory = data.paydayHistory.slice();
    if (data?.totals) e.totals = { ...e.totals, ...data.totals };
    /* PR #42: reconcile totals.wagesArrears with capped per-worker arrears on reload */
    e.totals.wagesArrears = [...e.workers.values()].reduce((s, w) => s + (Number(w.arrears) || 0), 0);
    if (e.totals.wagesArrears <= 0) {
      e.moralePenalty = 0;
      e.researchSpeedMultiplier = 1.0;
      e.specialistDepartureRisk = false;
    } else {
      e.moralePenalty = data?.moralePenalty || 0;
      e.researchSpeedMultiplier = data?.researchSpeedMultiplier ?? 1.0;
      e.specialistDepartureRisk = Boolean(data?.specialistDepartureRisk);
    }
    e.unrestScore = data?.unrestScore || 0;
    return e;
  }
}
