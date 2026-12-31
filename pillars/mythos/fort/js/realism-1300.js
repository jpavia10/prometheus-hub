/* Section 11 — 1300 Realism, Scaled by Progress.
   CONTRACT-ONLY (Sebastian audit, PR #7): not imported by Realm, fort boot,
   rendering, UI, or save code. Nothing here is visible or playable, and no
   severity value is applied to any live system.
   - Scope named by Joseph (all of it, forgiving early): social obligations
     (apprenticeships, pilgrimages, military service, marriage alliances,
     guilds, church, feudal dues) and harsher realities (disease, famine,
     infant mortality, crime, punishment, religious persecution). This
     contract covers only: severity scaling, marriage age gate, disease
     carrier requirement, famine food-absence check, named crime, Section 7
     persecution text guardrail, named burial, and a generic obligation log.
     Infant mortality, punishment mechanics, guild/church/feudal systems,
     and any actual disease/famine/crime effect are NOT implemented.
   - Forgiving early (below realism.early_grace_dev_threshold, provisional),
     harder as the town becomes prominent. The curve shape is a provisional
     in-module proposal, not Joseph-approved.
   - Disease requires a named carrier/origin, famine requires physically
     absent food, crime names a perpetrator, persecution text must pass the
     Section 7 regime-only guardrail. That validator is pattern-based: it
     blocks known ethnic/religious targeting patterns, it is not semantic
     proof that arbitrary text targets only a ruler/regime.
   - Age thresholds 14/16/18 are Sebastian's code-reading findings from the
     existing fort code. They are NOT Joseph-locked constants and must not
     be cited as his decision. */

import { getProvisional, PROVISIONAL_STATUS } from "./provisional-config.js";
import { validateRegimeText } from "./oppressor-regime.js";

/* Age thresholds: Sebastian code-reading findings (work 14, soldiers 16+,
   marriage 18+), NOT Joseph-locked constants. */
export const AGE_THRESHOLDS_ATTRIBUTION =
  "Sebastian code-reading finding — NOT Joseph-locked, NOT Joseph-approved";
export const AGE_THRESHOLDS_1300 = Object.freeze({
  work: 14,
  soldier: 16,
  marriage: 18,
});

export const AGE_THRESHOLDS_1300_META = Object.freeze({ source: "code_reading_finding_not_joseph_locked", josephLocked: false, note: "Ages 14 (work), 16 (soldier), 18 (marriage) are code-reading findings, not Joseph-locked." });

export function getAgeEligibility(ageYears) {
  const age = Math.max(0, Number(ageYears) || 0);
  return {
    ageYears: age,
    canWork: age >= AGE_THRESHOLDS_1300.work,
    canEnlistSoldier: age >= AGE_THRESHOLDS_1300.soldier,
    canMarry: age >= AGE_THRESHOLDS_1300.marriage,
  };
}

/* Free-text fields in realism records must not carry ethnic/religious
   attribution: run them through the Section 7 regime-only validator.
   Returns null when clean, or the validator result when blocked. */
function guardrailBlock(fields, id) {
  /* Normalize snake_case/kebab identifiers first: the validator's word
     boundaries would otherwise miss "jewish_plague" / "expel_all_jews". */
  const text = fields
    .filter((f) => typeof f === "string")
    .join(" ")
    .replace(/[_-]+/g, " ");
  const check = validateRegimeText(text, { id, targetScope: "ruler_and_regime" });
  return check.ok ? null : check;
}

const nonEmpty = (v) => typeof v === "string" && v.trim().length > 0;

/* PROVISIONAL in-module severity curve (NOT JOSEPH-APPROVED): 0.15 at dev 0,
   0.40 at the grace threshold, 1.00 at grace + 600 dev. Only the grace
   threshold itself lives in the provisional registry. */
/* Progress-scaled severity multiplier: forgiving early, ramps smoothly up to 1.0 */
export function computeRealismSeverity(devScore) {
  const grace = getProvisional("realism.early_grace_dev_threshold");
  const score = Math.max(0, Number(devScore) || 0);
  if (score < grace) {
    const ratio = grace > 0 ? score / grace : 0;
    return {
      inEarlyGrace: true,
      graceThreshold: grace,
      severityMultiplier: Math.round((0.15 + ratio * 0.25) * 100) / 100, // 0.15 .. 0.40
      status: PROVISIONAL_STATUS,
    };
  }
  const over = Math.min(1, (score - grace) / 600);
  return {
    inEarlyGrace: false,
    graceThreshold: grace,
    severityMultiplier: Math.round((0.40 + over * 0.60) * 100) / 100, // 0.40 .. 1.00
    status: PROVISIONAL_STATUS,
  };
}

export class Realism1300Controller {
  constructor() {
    this.marriages = [];
    this.graveyard = [];
    this.diseaseOutbreaks = [];
    this.crimeLedger = [];
    this.persecutionEvents = [];
    this.socialObligations = [];
  }

  /* Marriage requires two distinct named people, both >= 18 (Sebastian
     code-reading threshold, not Joseph-locked). */
  recordMarriage({ personA, personB, chapelBuilt = false, day = 0 } = {}) {
    if (!personA?.id || !personA?.name || !personB?.id || !personB?.name) {
      return { ok: false, reason: "missing_named_people" };
    }
    if (personA.id === personB.id) return { ok: false, reason: "same_person" };
    if (!getAgeEligibility(personA.age).canMarry || !getAgeEligibility(personB.age).canMarry) {
      return { ok: false, reason: "below_marriage_age_18" };
    }
    const entry = {
      id: `mar_${day}_${this.marriages.length + 1}`,
      day,
      partnerA: { id: personA.id, name: personA.name },
      partnerB: { id: personB.id, name: personB.name },
      blessedAtChapel: Boolean(chapelBuilt),
    };
    this.marriages.push(entry);
    return { ok: true, marriage: entry };
  }

  /* Disease MUST arrive with a physical person or caravan — never invisible stat weather */
  introduceDiseaseFromArrival({
    diseaseName = "winter_fever",
    carrierName,
    originSource,
    devScore = 0,
    day = 0,
  } = {}) {
    if (!nonEmpty(carrierName) || !nonEmpty(originSource) || !nonEmpty(diseaseName)) {
      return { ok: false, reason: "missing_physical_carrier_or_origin" };
    }
    const blocked = guardrailBlock([diseaseName, carrierName, originSource], `disease_${day}`);
    if (blocked) {
      return { ok: false, reason: "section7_guardrail_violation", violations: blocked.violations };
    }
    const scaling = computeRealismSeverity(devScore);
    const entry = {
      id: `dis_${day}_${this.diseaseOutbreaks.length + 1}`,
      day,
      diseaseName,
      carrierName,
      originSource,
      severityMultiplier: scaling.severityMultiplier,
      inEarlyGrace: scaling.inEarlyGrace,
    };
    this.diseaseOutbreaks.push(entry);
    return { ok: true, outbreak: entry };
  }

  /* Famine ONLY triggers when food is physically absent */
  checkFamineCondition({ foodStock = 0, population = 0, devScore = 0 } = {}) {
    if (!Number.isFinite(foodStock) || !Number.isFinite(population) || foodStock < 0 || population < 0) {
      return {
        famineActive: false,
        reason: "invalid_inputs",
        severityMultiplier: 0,
        inEarlyGrace: computeRealismSeverity(devScore).inEarlyGrace,
      };
    }
    const physicallyAbsent = foodStock <= 0 && population > 0;
    const scaling = computeRealismSeverity(devScore);
    return {
      famineActive: physicallyAbsent,
      reason: physicallyAbsent ? "physical_food_absent" : "food_present",
      severityMultiplier: physicallyAbsent ? scaling.severityMultiplier : 0,
      inEarlyGrace: scaling.inEarlyGrace,
    };
  }

  /* Crime always names a real perpetrator and visible consequence */
  recordCrimeEvent({
    perpetratorId,
    perpetratorName,
    crimeType = "granary_pilfering",
    consequence = "public_restitution",
    devScore = 0,
    day = 0,
  } = {}) {
    if (!perpetratorId || !nonEmpty(perpetratorName) || !nonEmpty(crimeType) || !nonEmpty(consequence)) {
      return { ok: false, reason: "crime_requires_named_person" };
    }
    const blocked = guardrailBlock([perpetratorName, crimeType, consequence], `crime_${day}`);
    if (blocked) {
      return { ok: false, reason: "section7_guardrail_violation", violations: blocked.violations };
    }
    const scaling = computeRealismSeverity(devScore);
    const entry = {
      id: `crime_${day}_${this.crimeLedger.length + 1}`,
      day,
      perpetratorId,
      perpetratorName,
      crimeType,
      consequence,
      severityMultiplier: scaling.severityMultiplier,
    };
    this.crimeLedger.push(entry);
    return { ok: true, crime: entry };
  }

  /* Religious/political persecution MUST pass Section 7 binding regime-only guardrail */
  recordPersecutionEvent({ text, themeId = "collective_punishment", devScore = 0, day = 0 } = {}) {
    if (!nonEmpty(text)) return { ok: false, reason: "missing_persecution_text" };
    const check = validateRegimeText(text, {
      id: `persecution_${day}`,
      themeId,
      targetScope: "ruler_and_regime",
    });
    if (!check.ok) {
      return { ok: false, reason: "section7_guardrail_violation", violations: check.violations };
    }
    const scaling = computeRealismSeverity(devScore);
    const entry = {
      id: `pers_${day}_${this.persecutionEvents.length + 1}`,
      day,
      themeId,
      text,
      severityMultiplier: scaling.severityMultiplier,
      borderlineWarnings: check.borderlineWarnings,
    };
    this.persecutionEvents.push(entry);
    return { ok: true, event: entry };
  }

  /* Named burial in graveyard — casualties never vanish anonymously.
     One burial per person; anonymous or duplicate burials are rejected. */
  recordBurial({ personId, personName, cause, day = 0 } = {}) {
    if (!personId || !nonEmpty(personName)) {
      return { ok: false, reason: "burial_requires_named_person" };
    }
    if (this.graveyard.some((g) => g.personId === personId)) {
      return { ok: false, reason: "duplicate_burial", personId };
    }
    const blocked = guardrailBlock([personName, cause || ""], `burial_${day}`);
    if (blocked) {
      return { ok: false, reason: "section7_guardrail_violation", violations: blocked.violations };
    }
    const entry = {
      id: `grave_${day}_${this.graveyard.length + 1}`,
      day,
      personId,
      personName,
      cause: cause || "natural",
    };
    this.graveyard.push(entry);
    return { ok: true, burial: entry };
  }

  /* Generic obligation log only — no guild/church/feudal mechanics behind it. */
  recordSocialObligation({ kind, personName, detail, day = 0 } = {}) {
    if (!nonEmpty(kind) || !nonEmpty(personName)) {
      return { ok: false, reason: "obligation_requires_kind_and_named_person" };
    }
    const blocked = guardrailBlock([kind, personName, detail || ""], `obligation_${day}`);
    if (blocked) {
      return { ok: false, reason: "section7_guardrail_violation", violations: blocked.violations };
    }
    const entry = { id: `obl_${day}_${this.socialObligations.length + 1}`, day, kind, personName, detail };
    this.socialObligations.push(entry);
    return { ok: true, obligation: entry };
  }

  toJSON() {
    return structuredClone({
      marriages: this.marriages,
      graveyard: this.graveyard,
      diseaseOutbreaks: this.diseaseOutbreaks,
      crimeLedger: this.crimeLedger,
      persecutionEvents: this.persecutionEvents,
      socialObligations: this.socialObligations,
    });
  }

  static fromJSON(data) {
    const r = new Realism1300Controller();
    if (Array.isArray(data?.marriages)) r.marriages = structuredClone(data.marriages);
    if (Array.isArray(data?.graveyard)) r.graveyard = structuredClone(data.graveyard);
    if (Array.isArray(data?.diseaseOutbreaks)) r.diseaseOutbreaks = structuredClone(data.diseaseOutbreaks);
    if (Array.isArray(data?.crimeLedger)) r.crimeLedger = structuredClone(data.crimeLedger);
    if (Array.isArray(data?.persecutionEvents)) r.persecutionEvents = structuredClone(data.persecutionEvents);
    if (Array.isArray(data?.socialObligations)) r.socialObligations = structuredClone(data.socialObligations);
    return r;
  }
}
