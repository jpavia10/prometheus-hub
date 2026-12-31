import test from "node:test";
import assert from "node:assert/strict";

import {
  createScaleContract,
  SupplyChainProgressionGate,
  DevSandboxSession,
  NORMAL_SAVE_NAMESPACE,
  SANDBOX_SAVE_NAMESPACE,
  createTownSettings,
} from "../../pillars/mythos/fort/js/sandbox-and-progression.js";
import {
  WonderProjectManager,
  evaluateDayNightSchedule,
  generateImperfect1300Forecast,
  runSeasonalFestival,
  LivingWorldEcology,
} from "../../pillars/mythos/fort/js/world-living-systems.js";
import {
  EducationRegistry,
  JusticeSystem,
  ReligionSystem,
  BoundedMagicSystem,
} from "../../pillars/mythos/fort/js/civic-society-and-magic.js";

test("Sections 13-15: Scale contract, Town-Hall & supply-chain gates, non-pausing splash, isolated sandbox & accessibility", () => {
  const scale = createScaleContract();
  assert.equal(scale.isScaleAgnostic, true);

  const gates = new SupplyChainProgressionGate();
  /* Sawmill requires lumber_camp from the get-go; tailor requires sheep_pasture + wool + Town Hall 1 + 16 people */
  const noLumber = gates.canBuild("sawmill", { townHallLevel: 0, population: 8, builtSet: new Set(["camp_hearth"]) });
  assert.equal(noLumber.allowed, false);

  const withLumber = gates.canBuild("sawmill", { townHallLevel: 0, population: 8, builtSet: new Set(["camp_hearth", "lumber_camp"]) });
  assert.equal(withLumber.allowed, true);

  const tailorTooEarly = gates.canBuild("tailor", { townHallLevel: 0, population: 12, builtSet: new Set(["lumber_camp"]) });
  assert.equal(tailorTooEarly.allowed, false);
  assert.ok(tailorTooEarly.missing.length >= 3);

  /* First-of-a-building unlock splash never pauses the live simulation */
  const splash1 = gates.onBuildingCompleted("lumber_camp", { unlockedBuildings: ["sawmill"] });
  assert.equal(splash1.triggeredSplash, true);
  assert.equal(splash1.splash.pausesSimulation, false);
  const splash2 = gates.onBuildingCompleted("lumber_camp", { unlockedBuildings: ["sawmill"] });
  assert.equal(splash2.triggeredSplash, false);

  /* Developer sandbox is strictly isolated from normal town saves */
  const sb = new DevSandboxSession();
  sb.enter();
  assert.equal(sb.canWriteToSlot(SANDBOX_SAVE_NAMESPACE), true);
  assert.equal(sb.canWriteToSlot(NORMAL_SAVE_NAMESPACE), false);
  assert.equal(gates.canBuild("tailor", { sandboxBypass: true }).allowed, true);

  /* Difficulty & accessibility */
  const settings = createTownSettings({ preset: "standard", toggles: { famine: false }, accessibility: { textScale: 1.25 } });
  assert.equal(settings.toggles.famine, false);
  assert.equal(settings.accessibility.iconAndColorAlways, true);
  assert.ok(settings.accessibility.minTapTargetPx >= 44);
});

test("Section 16: Wonders enforce staged materials & visible-cause delays, day/night rhythm, festivals, and living ecology", () => {
  const wm = new WonderProjectManager();
  const { project } = wm.startProject("cathedral", { day: 10 });

  /* Delay without staged materials */
  const blockedMat = wm.advanceBuild(project.id, { craneCrew: 8, weather: "clear" });
  assert.equal(blockedMat.advanced, 0);
  assert.ok(blockedMat.delayReason.startsWith("awaiting_staged_"));

  /* Stage full materials and advance through stages */
  wm.stageMaterials(project.id, { stone: 600, wood: 300, iron: 80, gold: 400 });
  const blockedStorm = wm.advanceBuild(project.id, { craneCrew: 8, weather: "storm" });
  assert.equal(blockedStorm.advanced, 0);
  assert.equal(blockedStorm.delayReason, "severe_weather:storm");

  for (let i = 0; i < 8; i++) wm.advanceBuild(project.id, { craneCrew: 10, weather: "clear", workUnits: 50 });
  assert.equal(project.partialUseActive, true, "Half-built roofed nave provides partial shelter");

  /* Day/night & imperfect 1300s forecast */
  const night = evaluateDayNightSchedule(23, { hasStreetLanterns: false });
  assert.equal(night.phase, "night");
  assert.equal(night.childrenIndoors, true);
  assert.ok(night.workSpeedMultiplier < 0.5);
  assert.equal(generateImperfect1300Forecast("rain").exactFutureGuaranteed, false);

  /* Seasonal festival consumes real food & gold */
  const store = { food: 100, gold: 50 };
  const fest = runSeasonalFestival({ season: "autumn", store });
  assert.equal(fest.ok, true);
  assert.equal(store.food, 70);
  assert.equal(store.gold, 30);

  /* Living ecology: depletable wildlife, crop rotation, sanitation */
  const eco = new LivingWorldEcology();
  const hunt = eco.huntOrFish("deer", 100);
  assert.equal(hunt.taken, 40);
  assert.equal(hunt.depleted, true);
  const h1 = eco.harvestField("f1", { crop: "wheat" });
  const h2 = eco.harvestField("f1", { crop: "wheat" });
  assert.equal(h2.repeatedCropPenalty, true);
  assert.ok(h2.soilQuality < h1.soilQuality);
  eco.restFieldFallow("f1");
  assert.ok(eco.computeSanitationRisk({ population: 60 }).risk > 0);
});

test("Section 17: Education loses capability when specialists die without successors, justice/religion/zero-cost magic work cleanly", () => {
  const edu = new EducationRegistry();
  edu.registerSpecialist("m_1", "Master Hugh", ["stone_vaulting"]);
  assert.equal(edu.hasTownCapability("stone_vaulting"), true);

  /* Losing the sole specialist without an apprentice genuinely loses the town's capability */
  edu.onPersonLost("m_1");
  assert.equal(edu.hasTownCapability("stone_vaulting"), false);

  /* Training an apprentice preserves capability */
  edu.registerSpecialist("m_2", "Master Clara", ["masonry"]);
  edu.completeApprenticeship("m_2", "a_1", "Young Leo", "masonry");
  edu.onPersonLost("m_2");
  assert.equal(edu.hasTownCapability("masonry"), true);

  /* Justice names real people */
  const justice = new JusticeSystem();
  const opened = justice.openCase({ accusedId: "p_4", accusedName: "Bram", offense: "tool_theft", evidenceCount: 2, day: 14 });
  assert.equal(opened.ok, true);
  const heard = justice.holdHearing(opened.caseRecord.id, { guilty: true, sentence: "restitution" });
  assert.equal(heard.caseRecord.verdict, "guilty");

  /* Religion requires real clergy & obeys Section 7 guardrails */
  const rel = new ReligionSystem();
  assert.equal(rel.performRite({ type: "marriage", clergyId: "none" }).ok, false);
  rel.appointClergy("c_1", "Brother Tomas", "chapel_1");
  assert.equal(rel.performRite({ type: "marriage", clergyId: "c_1", subjectNames: ["Tom", "Ada"], day: 16 }).ok, true);
  assert.equal(rel.issueReligiousPolicyDecree("The ruler taxes all frontier chapels equally.").ok, true);
  assert.equal(rel.issueReligiousPolicyDecree("Banish all Jewish families.").ok, false);

  /* Bounded magic: zero reagents, zero mana/casting costs */
  const magic = new BoundedMagicSystem();
  assert.equal(magic.reagentsRequired, false);
  assert.equal(magic.castingCostGoldOrMana, 0);
  magic.registerGiftedMage("mage_1", "Sera of the Ridge", { trainedAtSchool: true });
  const cast = magic.castSpell({ casterId: "mage_1", spellName: "ward_of_embers", day: 20 });
  assert.equal(cast.ok, true);
  assert.equal(cast.cast.reagentsConsumed, 0);
  assert.equal(cast.cast.manaConsumed, 0);
});
