import test from "node:test";
import assert from "node:assert/strict";

import {
  OtherLandsController,
  RULER_PERSONALITY_ARCHETYPES,
  DEFAULT_NEIGHBOR_LANDS,
  POPULATION_OUTLET_TYPES,
  INFLUENCE_CHANNELS,
} from "../../pillars/mythos/fort/js/other-lands-influence.js";
import {
  AGE_THRESHOLDS_1300,
  AGE_THRESHOLDS_ATTRIBUTION,
  getAgeEligibility,
  computeRealismSeverity,
  Realism1300Controller,
} from "../../pillars/mythos/fort/js/realism-1300.js";
import { OriginLedger } from "../../pillars/mythos/fort/js/origin-ledger.js";
import { AssignmentRegistry } from "../../pillars/mythos/fort/js/assignment-contract.js";

test("Section 10: Neighboring lands carry a lazy-spawn flag (no map), apply personality weights, and penalize coercion", () => {
  const ctrl = new OtherLandsController();
  assert.equal(Object.keys(RULER_PERSONALITY_ARCHETYPES).length, 6);
  assert.equal(DEFAULT_NEIGHBOR_LANDS.length, 4);

  /* Spawn flags start unset; no map exists behind the flag (contract-only) */
  for (const land of ctrl.lands.values()) {
    assert.equal(land.spawned, false);
  }
  const visit1 = ctrl.visitLand("land_astra_mark", { day: 5 });
  assert.equal(visit1.ok, true);
  assert.equal(visit1.firstSpawn, true);
  const visit2 = ctrl.visitLand("land_astra_mark", { day: 6 });
  assert.equal(visit2.firstSpawn, false);
  assert.equal(ctrl.lands.get("land_duet_vale").spawned, false);

  /* Trade-loving personality amplifies trade_dependence and climbs influence stages */
  const inf1 = ctrl.applyInfluenceAction("land_astra_mark", "trade_dependence", 50, { day: 10 });
  assert.equal(inf1.ok, true);
  assert.equal(inf1.influence, 75);
  assert.equal(inf1.stage, "alliance");
  assert.equal(ctrl.countAlliedOrHigher(), 1);

  /* Coercion grows influence fast on fearful/military rulers but adds resentment, rebellion risk, and king spillover */
  const coerce = ctrl.applyInfluenceAction("land_claude_ridge", "military_coercion", 30, { day: 12 });
  assert.ok(coerce.influence > 30);
  assert.ok(coerce.resentment > 0);
  assert.ok(coerce.rebellionRisk > 0);
  assert.ok(coerce.kingAttentionSpillover > 0);

  const restored = OtherLandsController.fromJSON(ctrl.toJSON());
  assert.equal(restored.countAlliedOrHigher(), 1);
  assert.equal(restored.lands.get("land_astra_mark").spawned, true);
});

test("Section 10: Ledger-backed transfer records and named population outlets log edge events (event-only, not rendered)", () => {
  const ctrl = new OtherLandsController();
  const ledger = new OriginLedger();
  ledger.recordCreation({ commodity: "wood", qty: 100, originType: "production", originRef: { buildingId: "lumber_1" }, location: { kind: "warehouse", id: "main" } });
  const store = { wood: 100, gold: 50 };

  const caravan = ctrl.dispatchResourceTransfer({
    landId: "land_astra_mark",
    kind: "trade_caravan",
    cargo: { wood: 40 },
    store,
    originLedger: ledger,
    day: 10,
  });
  assert.equal(caravan.ok, true);
  assert.equal(store.wood, 60);
  assert.equal(ledger.locationQty({ kind: "offmap_transit", id: "land_astra_mark" }, "wood"), 40);
  assert.equal(ledger.checkConservation().ok, true);

  /* Non-lethal population outlet: named identities depart at map edge, vacate jobs, and return when scheduled */
  const reg = new AssignmentRegistry();
  reg.assign("university_1", "npc_001");
  const exp = ctrl.dispatchPopulationOutlet({
    outletType: "research_expedition",
    landId: "land_glass_spire",
    people: [{ id: "npc_001", name: "Maren the Scribe" }],
    assignmentRegistry: reg,
    day: 10,
  });
  assert.equal(exp.ok, true);
  assert.equal(reg.byPerson.has("npc_001"), false, "Departing expedition member vacates local job");
  assert.equal(exp.transit.mayReturn, true);
  assert.equal(POPULATION_OUTLET_TYPES.emigration.mayReturn, false);

  /* Advance day to caravan arrival (day 13) and expedition return (day 31) */
  const day13 = ctrl.advanceDay(13);
  assert.equal(day13.length, 1);
  assert.equal(day13[0].status, "arrived");

  const day31 = ctrl.advanceDay(31);
  assert.equal(day31.length, 1);
  assert.equal(day31[0].status, "returned");
  assert.ok(ctrl.edgeEvents.some((e) => e.event === "map_edge_population_return"));
});

test("Section 11: 1300 Realism scales forgivingly early, applies 14/16/18 age thresholds (Sebastian code-reading, not Joseph-locked), and obeys Core Laws + Section 7", () => {
  /* Age thresholds are Sebastian code-reading findings, NOT Joseph-locked. */
  assert.match(AGE_THRESHOLDS_ATTRIBUTION, /NOT Joseph-locked/);
  assert.deepEqual(AGE_THRESHOLDS_1300, { work: 14, soldier: 16, marriage: 18 });
  assert.deepEqual(getAgeEligibility(13), { ageYears: 13, canWork: false, canEnlistSoldier: false, canMarry: false });
  assert.deepEqual(getAgeEligibility(14), { ageYears: 14, canWork: true, canEnlistSoldier: false, canMarry: false });
  assert.deepEqual(getAgeEligibility(16), { ageYears: 16, canWork: true, canEnlistSoldier: true, canMarry: false });
  assert.deepEqual(getAgeEligibility(18), { ageYears: 18, canWork: true, canEnlistSoldier: true, canMarry: true });

  /* Early grace scaling */
  const early = computeRealismSeverity(50);
  const late = computeRealismSeverity(700);
  assert.equal(early.inEarlyGrace, true);
  assert.equal(late.inEarlyGrace, false);
  assert.ok(early.severityMultiplier < late.severityMultiplier);

  const r = new Realism1300Controller();

  /* Marriage age gate */
  assert.equal(r.recordMarriage({ personA: { id: "a", name: "Tom", age: 17 }, personB: { id: "b", name: "Ada", age: 19 } }).ok, false);
  assert.equal(r.recordMarriage({ personA: { id: "a", name: "Tom", age: 19 }, personB: { id: "b", name: "Ada", age: 19 }, chapelBuilt: true, day: 12 }).ok, true);

  /* Disease MUST arrive with physical carrier/caravan — no invisible stat weather */
  assert.equal(r.introduceDiseaseFromArrival({ diseaseName: "fever", devScore: 100 }).ok, false);
  assert.equal(r.introduceDiseaseFromArrival({ diseaseName: "fever", carrierName: "Peddler Ivo", originSource: "east_caravan", devScore: 100, day: 15 }).ok, true);

  /* Famine ONLY when food is physically absent */
  assert.equal(r.checkFamineCondition({ foodStock: 10, population: 12, devScore: 100 }).famineActive, false);
  assert.equal(r.checkFamineCondition({ foodStock: 0, population: 12, devScore: 100 }).famineActive, true);

  /* Crime names a real person */
  assert.equal(r.recordCrimeEvent({ crimeType: "theft" }).ok, false);
  assert.equal(r.recordCrimeEvent({ perpetratorId: "p_9", perpetratorName: "Giles", crimeType: "granary_pilfering", day: 18 }).ok, true);

  /* Persecution obeys Section 7 binding guardrail */
  const blockedPers = r.recordPersecutionEvent({ text: "The ruler targets Jewish villagers.", day: 20 });
  assert.equal(blockedPers.ok, false);
  assert.equal(blockedPers.reason, "section7_guardrail_violation");

  const validPers = r.recordPersecutionEvent({ text: "The Sovereign's court fines frontier chapels that shelter unregistered refugees.", day: 20 });
  assert.equal(validPers.ok, true);

  /* Named burial + round-trip */
  assert.equal(r.recordBurial({ personId: "p_old", personName: "Elder Rowan", cause: "old_age", day: 22 }).ok, true);
  const restored = Realism1300Controller.fromJSON(r.toJSON());
  assert.equal(restored.marriages.length, 1);
  assert.equal(restored.graveyard.length, 1);
  assert.equal(restored.diseaseOutbreaks.length, 1);
});

/* --- Sebastian audit regression tests (PR #7 integration) --- */

test("audit: unknown influence channel / invalid amount rejected; per-channel contributions tracked", () => {
  const ctrl = new OtherLandsController();
  assert.equal(INFLUENCE_CHANNELS.length, 6);
  assert.equal(ctrl.applyInfluenceAction("land_astra_mark", "bribe_everyone", 1000).ok, false);
  assert.equal(ctrl.applyInfluenceAction("land_astra_mark", "prestige", 0).ok, false);
  assert.equal(ctrl.applyInfluenceAction("land_astra_mark", "prestige", -5).ok, false);
  assert.equal(ctrl.applyInfluenceAction("land_astra_mark", "prestige", NaN).ok, false);
  assert.equal(ctrl.lands.get("land_astra_mark").influence, 0, "rejected actions change nothing");
  const ok = ctrl.applyInfluenceAction("land_astra_mark", "prestige", 10, { day: 1 });
  assert.equal(ok.influenceByChannel.prestige, ok.delta);
  /* Provisional tables are flagged, not silently Joseph-approved. */
  for (const a of Object.values(RULER_PERSONALITY_ARCHETYPES)) {
    assert.match(a.status, /PROVISIONAL/);
  }
  for (const o of Object.values(POPULATION_OUTLET_TYPES)) {
    assert.match(o.status, /PROVISIONAL/);
  }
});

test("audit: transfer validation is atomic — empty/negative cargo, missing store, ledger mismatch move nothing", () => {
  const ctrl = new OtherLandsController();
  assert.equal(ctrl.dispatchResourceTransfer({ landId: "land_astra_mark", cargo: {}, store: {} }).reason, "empty_cargo");
  assert.equal(
    ctrl.dispatchResourceTransfer({ landId: "land_astra_mark", cargo: { wood: -50 }, store: { wood: 10 } }).ok,
    false,
  );
  assert.equal(ctrl.dispatchResourceTransfer({ landId: "land_astra_mark", cargo: { wood: 5 } }).reason, "missing_store");
  const ledger = new OriginLedger();
  const store = { wood: 100 };
  const res = ctrl.dispatchResourceTransfer({
    landId: "land_astra_mark", cargo: { wood: 40 }, store, originLedger: ledger, day: 1,
  });
  assert.equal(res.ok, false);
  assert.equal(res.reason, "ledger_insufficient_resource");
  assert.equal(store.wood, 100, "store not debited when ledger cannot back the transfer");
  assert.equal(ctrl.inTransit.length, 0);
  assert.equal(ctrl.edgeEvents.length, 0);
});

test("audit: outlet identity checks — unnamed, duplicate, already-away rejected before unassigning", () => {
  const ctrl = new OtherLandsController();
  const reg = new AssignmentRegistry();
  reg.assign("university_1", "npc_001");
  assert.equal(ctrl.dispatchPopulationOutlet({
    outletType: "emigration", landId: "land_astra_mark", people: [{}], assignmentRegistry: reg, day: 1,
  }).reason, "unnamed_person");
  assert.equal(ctrl.dispatchPopulationOutlet({
    outletType: "emigration", landId: "land_astra_mark",
    people: [{ id: "npc_001", name: "Maren" }, { id: "npc_001", name: "Maren" }],
    assignmentRegistry: reg, day: 1,
  }).reason, "duplicate_person");
  assert.equal(reg.byPerson.has("npc_001"), true, "rejected dispatch vacates nothing");
  assert.equal(ctrl.dispatchPopulationOutlet({
    outletType: "emigration", landId: "land_astra_mark",
    people: [{ id: "npc_001", name: "Maren" }], assignmentRegistry: reg, day: 1,
  }).ok, true);
  assert.equal(ctrl.dispatchPopulationOutlet({
    outletType: "pilgrimage", landId: "land_astra_mark",
    people: [{ id: "npc_001", name: "Maren" }], day: 2,
  }).reason, "person_already_away");
  /* Non-returnable emigrants arrive at the destination (travelDays=3). */
  const arrived = ctrl.advanceDay(4);
  assert.equal(arrived.length, 1);
  assert.equal(arrived[0].status, "arrived");
  assert.ok(ctrl.edgeEvents.some((e) => e.event === "map_edge_population_arrival"));
});

test("audit: restore recomputes stage from influence and deep-copies state", () => {
  const ctrl = new OtherLandsController();
  ctrl.applyInfluenceAction("land_astra_mark", "trade_dependence", 50, { day: 1 });
  const snap = ctrl.toJSON();
  snap.lands[0][1].stage = "contact"; // corrupt stored stage
  snap.lands[0][1].influenceByChannel.trade_dependence = 999;
  const restored = OtherLandsController.fromJSON(snap);
  assert.equal(restored.lands.get("land_astra_mark").stage, "alliance");
  assert.equal(ctrl.lands.get("land_astra_mark").influenceByChannel.trade_dependence, 75);
});

test("audit: realism guardrails — ethnic/religious attribution blocked in disease/crime/burial/obligation text", () => {
  const r = new Realism1300Controller();
  assert.equal(r.introduceDiseaseFromArrival({
    diseaseName: "jewish_plague", carrierName: "Ivo", originSource: "east_caravan",
  }).reason, "section7_guardrail_violation");
  assert.equal(r.recordCrimeEvent({
    perpetratorId: "p", perpetratorName: "Giles",
    crimeType: "jewish_theft_ring", consequence: "expel_all_jews",
  }).reason, "section7_guardrail_violation");
  assert.equal(r.recordPersecutionEvent({ text: "" }).reason, "missing_persecution_text");
  assert.equal(r.recordPersecutionEvent({ text: "   " }).ok, false);
  assert.equal(r.diseaseOutbreaks.length, 0);
  assert.equal(r.crimeLedger.length, 0);
  assert.equal(r.persecutionEvents.length, 0);
});

test("audit: realism identity checks — marriage distinct/named, burial named/once, famine invalid inputs", () => {
  const r = new Realism1300Controller();
  assert.equal(r.recordMarriage({ personA: { age: 30 }, personB: { age: 30 } }).ok, false);
  assert.equal(r.recordMarriage({
    personA: { id: "a", name: "Tom", age: 30 }, personB: { id: "a", name: "Tom", age: 30 },
  }).reason, "same_person");
  assert.equal(r.recordBurial({}).ok, false);
  assert.equal(r.recordBurial({ personId: "p1", personName: "Elder Rowan" }).ok, true);
  assert.equal(r.recordBurial({ personId: "p1", personName: "Elder Rowan" }).reason, "duplicate_burial");
  assert.equal(r.recordSocialObligation({}).ok, false);
  assert.equal(r.checkFamineCondition({ foodStock: NaN, population: 10 }).reason, "invalid_inputs");
  assert.equal(r.checkFamineCondition({ foodStock: -5, population: 10 }).reason, "invalid_inputs");
  /* Severity curve: monotonic, continuous at grace, capped at 1. */
  const vals = [0, 90, 179, 180, 250, 780, 10000].map((d) => computeRealismSeverity(d).severityMultiplier);
  for (let i = 1; i < vals.length; i++) assert.ok(vals[i] >= vals[i - 1], `monotonic at ${i}`);
  assert.equal(vals[0], 0.15);
  assert.equal(vals[3], 0.4);
  assert.equal(vals[6], 1);
});
