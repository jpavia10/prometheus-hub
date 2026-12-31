/* Section 17 — Education (Knowledge Lives in People), Crime/Justice,
   Religion/Belief (Section 7 Guardrail-Compliant), Families/Guilds, and
   Bounded Zero-Cost Magic (No Reagents, No Mana Economy). */

import { validateRegimeText } from "./oppressor-regime.js";
import { PROVISIONAL_STATUS } from "./provisional-config.js";

/* Knowledge lives in real named people — losing specialists without successors loses capability */
export class EducationRegistry {
  constructor() {
    this.specialists = new Map(); // personId -> { name, skills: Set, apprentices: Set }
    this.literatePeople = new Set();
  }

  registerSpecialist(personId, name, skills = []) {
    this.specialists.set(personId, {
      id: personId,
      name,
      skills: new Set(skills),
      apprentices: new Set(),
    });
  }

  completeApprenticeship(masterId, apprenticeId, apprenticeName, skill) {
    const master = this.specialists.get(masterId);
    if (!master || !master.skills.has(skill)) return { ok: false, reason: "master_lacks_skill" };
    if (!this.specialists.has(apprenticeId)) {
      this.registerSpecialist(apprenticeId, apprenticeName, [skill]);
    } else {
      this.specialists.get(apprenticeId).skills.add(skill);
    }
    master.apprentices.add(apprenticeId);
    return { ok: true, masterId, apprenticeId, skill };
  }

  onPersonLost(personId) {
    this.specialists.delete(personId);
    this.literatePeople.delete(personId);
  }

  hasTownCapability(skill) {
    for (const s of this.specialists.values()) {
      if (s.skills.has(skill)) return true;
    }
    return false;
  }
}

/* Crime & Justice — named people, investigation, hearing, visible sentence */
export class JusticeSystem {
  constructor({ policy = "restitution_and_fines" } = {}) {
    this.policy = policy;
    this.cases = [];
  }

  openCase({ accusedId, accusedName, offense, evidenceCount = 0, investigatorName = "Town Watch", day = 0 } = {}) {
    if (!accusedId || !accusedName) return { ok: false, reason: "requires_named_person" };
    const c = {
      id: `case_${day}_${this.cases.length + 1}`,
      day,
      accusedId,
      accusedName,
      offense,
      evidenceCount,
      investigatorName,
      verdict: null,
      sentence: null,
    };
    this.cases.push(c);
    return { ok: true, caseRecord: c };
  }

  holdHearing(caseId, { guilty = true, sentence = "restitution" } = {}) {
    const c = this.cases.find((x) => x.id === caseId);
    if (!c) return { ok: false, reason: "unknown_case" };
    c.verdict = guilty ? "guilty" : "acquitted";
    c.sentence = guilty ? sentence : "released";
    return { ok: true, caseRecord: c };
  }
}

/* Religion & Belief — real clergy, tolerance vs persecution obeying Section 7 guardrails */
export class ReligionSystem {
  constructor({ tolerancePolicy = "tolerant" } = {}) {
    this.tolerancePolicy = tolerancePolicy; // tolerant | restrictive
    this.clergy = new Map();
    this.rites = [];
  }

  appointClergy(personId, name, chapelId) {
    this.clergy.set(personId, { id: personId, name, chapelId });
  }

  performRite({ type, clergyId, subjectNames = [], day = 0 } = {}) {
    if (!this.clergy.has(clergyId)) return { ok: false, reason: "requires_real_clergy" };
    const rite = { id: `rite_${day}_${this.rites.length + 1}`, day, type, clergyId, subjectNames };
    this.rites.push(rite);
    return { ok: true, rite };
  }

  issueReligiousPolicyDecree(text) {
    const check = validateRegimeText(text, { id: "religion_decree", themeId: "collective_punishment", targetScope: "ruler_and_regime" });
    return { ok: check.ok, violations: check.violations };
  }
}

/* Bounded Magic (Joseph-clarified: NO reagents, NO mana/casting costs) */
export class BoundedMagicSystem {
  constructor() {
    this.giftedMages = new Map();
    this.reagentsRequired = false; // Explicitly zero reagents
    this.castingCostGoldOrMana = 0; // Magic costs nothing
    this.castLog = [];
    this.status = PROVISIONAL_STATUS;
  }

  registerGiftedMage(personId, name, { trainedAtSchool = false } = {}) {
    this.giftedMages.set(personId, { id: personId, name, trainedAtSchool });
  }

  castSpell({ casterId, spellName, target = "enemy_raiders", day = 0 } = {}) {
    const hasMage = this.giftedMages.has(casterId) || casterId === "mage_tower";
    if (!hasMage) return { ok: false, reason: "requires_gifted_mage_or_mage_tower" };
    const entry = {
      id: `spell_${day}_${this.castLog.length + 1}`,
      day,
      casterId,
      spellName,
      target,
      reagentsConsumed: 0,
      manaConsumed: 0,
    };
    this.castLog.push(entry);
    return { ok: true, cast: entry };
  }
}
