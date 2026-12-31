/* Section 7 — Oppressor & Satire Guardrails (Binding) & Data-Driven Content Dial.
   - Medieval satirical play targeting STRICTLY the individual ruler and regime
     (choices, rhetoric, self-preservation, corruption, coalition politics,
     war decisions, and power machinery).
   - HARD GUARDRAIL: Never attribute traits to Jews as a people; zero classic
     antisemitic caricature imagery; refugees are mixed peoples fleeing a regime;
     the enemy is the man/regime, never an ethnicity or religion.
   - Data-driven explicitness content dial:
       subtle_archetype | pointed_satire | explicit_parody
     so Joseph can tune explicitness without rewriting code.
   - Automated guardrail validator catches any prohibited ethnic/religious
     targeting or caricature tropes and flags borderline lines for review. */

import { getProvisional, PROVISIONAL_STATUS } from "./provisional-config.js";

export const EXPLICITNESS_LEVELS = Object.freeze([
  "subtle_archetype",
  "pointed_satire",
  "explicit_parody",
]);

/* The 5 binding approved thematic translations — strictly ruler & regime machinery */
export const APPROVED_REGIME_THEMES = Object.freeze({
  personal_enrichment: Object.freeze({
    id: "personal_enrichment",
    label: "Ruler's Personal Enrichment",
    scope: "Diverted public treasury, palace vanity projects, and crony contracts",
  }),
  backroom_control: Object.freeze({
    id: "backroom_control",
    label: "Backroom Coalition & Surveillance Machinery",
    scope: "Backroom bargains, informants, court censors, and regime propaganda heralds",
  }),
  prolonged_war: Object.freeze({
    id: "prolonged_war",
    label: "Prolonging War to Preserve Rule",
    scope: "Sacrificing soldiers, civilians, and refugees to keep emergency powers active",
  }),
  self_over_people: Object.freeze({
    id: "self_over_people",
    label: "Loyalty to Self & Patrons Over People",
    scope: "Placing the ruler's personal survival, household, and patrons above the realm",
  }),
  collective_punishment: Object.freeze({
    id: "collective_punishment",
    label: "Collective Punishment by Decree",
    scope: "Ruler declaring entire frontier populations collectively guilty to justify seizures",
  }),
});

export const REFUGEE_IDENTITY_POLICY = Object.freeze({
  mixedPeoples: true,
  enemyTarget: "individual_ruler_and_regime",
  neverTargetsEthnicityOrReligion: true,
  description: "Refugees arrive from many mixed peoples and provinces fleeing the same regime's levies, seizures, and endless campaigns.",
});

/* Data-driven regime decrees mapped to King Attention stages × approved themes × explicitness dial */
export const REGIME_DECREES = Object.freeze([
  Object.freeze({
    id: "decree_rumors_informants",
    stageId: "rumors",
    themeId: "backroom_control",
    targetScope: "ruler_and_regime",
    variants: Object.freeze({
      subtle_archetype: "Court informants report a new frontier camp thriving outside the capital's charter.",
      pointed_satire: "The Sovereign's Whisper-Clerks file a memo: an unchartered town is prospering without paying his coalition brokers.",
      explicit_parody: "The Forever-Chancellor's Spin-Heralds brief the inner circle: a refugee town is making the palace look incompetent — send auditors to write a crisis.",
    }),
  }),
  Object.freeze({
    id: "decree_tax_palace_enrichment",
    stageId: "tax_demands",
    themeId: "personal_enrichment",
    targetScope: "ruler_and_regime",
    variants: Object.freeze({
      subtle_archetype: "Royal tax writs demand grain and coin to cover the capital's mounting palace debts.",
      pointed_satire: "The ruler's Treasury Keeper levies an emergency surcharge — half for the garrison, the rest for his summer villa and favored contractors.",
      explicit_parody: "By Decree of the Indispensable Minister: every frontier hearth owes a 'State Security Contribution' payable directly to the Palace Renovation & Cigar-Cellar Fund.",
    }),
  }),
  Object.freeze({
    id: "decree_inspectors_self_over_people",
    stageId: "inspectors",
    themeId: "self_over_people",
    targetScope: "ruler_and_regime",
    variants: Object.freeze({
      subtle_archetype: "Crown inspectors audit your granaries, asking why your elders serve their neighbors before the throne.",
      pointed_satire: "The ruler's auditors warn that your town hall answers to its own people rather than the Sovereign's household and patrons.",
      explicit_parody: "Palace Inspectors deliver the Loyalty Oath: 'The Realm is the Ruler, the Ruler is the Household, and anyone feeding refugees before the coalition donors is disloyal.'",
    }),
  }),
  Object.freeze({
    id: "decree_tribute_prolonged_war",
    stageId: "tribute",
    themeId: "prolonged_war",
    targetScope: "ruler_and_regime",
    variants: Object.freeze({
      subtle_archetype: "A royal writ demands timber, iron, and levies for another season of border campaigns.",
      pointed_satire: "The ruler extends the frontier war another year — while the banners stay raised, no council can summon him to answer for the treasury.",
      explicit_parody: "Emergency War Decree #47: peace talks are postponed indefinitely because peacetime courts have an inconvenient habit of reading the ruler's ledgers.",
    }),
  }),
  Object.freeze({
    id: "decree_threats_collective_punishment",
    stageId: "threats",
    themeId: "collective_punishment",
    targetScope: "ruler_and_regime",
    variants: Object.freeze({
      subtle_archetype: "Heralds proclaim the entire valley complicit for harboring tax-resisters and threaten blockade.",
      pointed_satire: "The ruler's proclamation declares every farmer, baker, and refugee in your valley collectively guilty to justify seizing the granaries.",
      explicit_parody: "The Sovereign's Grand Proclamation: because one cart missed a palace toll, every cottage in the valley is hereby declared a hostile fortress subject to confiscation.",
    }),
  }),
  Object.freeze({
    id: "decree_force_prolonged_war",
    stageId: "force",
    themeId: "prolonged_war",
    targetScope: "ruler_and_regime",
    variants: Object.freeze({
      subtle_archetype: "Regime regulars march toward the ridge under orders to bring the settlement to heel.",
      pointed_satire: "The Sovereign commits his regulars to crush a peaceful frontier town rather than let a thriving refuge expose his regime's decay.",
      explicit_parody: "Operation Total Victory: the Forever-Chancellor dispatches a column of regulars to burn a town of mixed refugees so the capital's criers have a fresh triumph to shout.",
    }),
  }),
]);

/* Prohibited patterns that would violate Section 7's hard ethnic/religious/caricature guardrail */
const PROHIBITED_PATTERNS = Object.freeze([
  { code: "ethnic_or_religious_targeting", regex: /\b(jews|jewish|hebrew|israelite|zionist|synagogue|rabbi|talmud|kosher|semitic)\b/i },
  { code: "caricature_trope", regex: /\b(hooked\s+nose|blood\s+libel|cabal\s+of\s+bankers|puppet\s+master\s+race|greedy\s+people|chosen\s+people)\b/i },
  { code: "collective_people_attribution", regex: /\b(all\s+of\s+their\s+kind|their\s+bloodline\s+is\s+greedy|inherently\s+corrupt\s+people)\b/i },
]);

/* Borderline patterns flagged as warnings for Joseph's review (not hard blocks, but surfaced explicitly) */
const BORDERLINE_PATTERNS = Object.freeze([
  { code: "borderline_real_world_name", regex: /\b(netanyahu|bibi|likud|knesset|jerusalem|tel\s+aviv)\b/i },
  { code: "borderline_trope_adjacent_word", regex: /\b(usurer|moneylender|cabal|bloodthirsty)\b/i },
]);

export function validateRegimeText(text, { id = "inline", themeId = null, targetScope = "ruler_and_regime" } = {}) {
  const violations = [];
  const borderlineWarnings = [];
  const str = String(text || "");

  if (targetScope !== "ruler_and_regime") {
    violations.push({
      id,
      code: "invalid_target_scope",
      severity: "critical",
      message: `Content "${id}" must target "ruler_and_regime", found "${targetScope}".`,
    });
  }
  if (themeId && !(themeId in APPROVED_REGIME_THEMES)) {
    violations.push({
      id,
      code: "unapproved_regime_theme",
      severity: "high",
      message: `Content "${id}" uses unapproved theme "${themeId}".`,
    });
  }

  for (const rule of PROHIBITED_PATTERNS) {
    const match = str.match(rule.regex);
    if (match) {
      violations.push({
        id,
        code: rule.code,
        severity: "critical",
        matched: match[0],
        message: `Section 7 guardrail violation (${rule.code}) in "${id}": matched "${match[0]}".`,
      });
    }
  }

  for (const rule of BORDERLINE_PATTERNS) {
    const match = str.match(rule.regex);
    if (match) {
      borderlineWarnings.push({
        id,
        code: rule.code,
        matched: match[0],
        message: `Borderline satire review flag (${rule.code}) in "${id}": matched "${match[0]}".`,
      });
    }
  }

  return {
    ok: violations.length === 0,
    violations,
    borderlineWarnings,
  };
}

export function auditRegimePack(decrees = REGIME_DECREES) {
  const violations = [];
  const borderlineWarnings = [];
  let checkedVariants = 0;

  for (const d of decrees) {
    for (const level of EXPLICITNESS_LEVELS) {
      const text = d.variants?.[level];
      if (!text) {
        violations.push({
          id: `${d.id}:${level}`,
          code: "missing_explicitness_variant",
          severity: "high",
          message: `Decree "${d.id}" is missing explicitness variant "${level}".`,
        });
        continue;
      }
      checkedVariants++;
      const res = validateRegimeText(text, {
        id: `${d.id}:${level}`,
        themeId: d.themeId,
        targetScope: d.targetScope,
      });
      violations.push(...res.violations);
      borderlineWarnings.push(...res.borderlineWarnings);
    }
  }

  return {
    ok: violations.length === 0,
    decreeCount: decrees.length,
    checkedVariants,
    violations,
    borderlineWarnings,
    refugeePolicy: REFUGEE_IDENTITY_POLICY,
  };
}

export class OppressorRegimeController {
  constructor({ decrees = REGIME_DECREES, explicitness = null } = {}) {
    this.decrees = decrees;
    this.explicitness = explicitness || getProvisional("oppressor.satire_explicitness");
    if (!EXPLICITNESS_LEVELS.includes(this.explicitness)) {
      throw new Error(`Invalid satire explicitness level: ${this.explicitness}`);
    }
  }

  setExplicitness(level) {
    if (!EXPLICITNESS_LEVELS.includes(level)) {
      throw new Error(`Invalid satire explicitness level: ${level}`);
    }
    this.explicitness = level;
    return this.explicitness;
  }

  getDecreesForStage(stageId) {
    return this.decrees
      .filter((d) => d.stageId === stageId)
      .map((d) => ({
        id: d.id,
        stageId: d.stageId,
        themeId: d.themeId,
        themeLabel: APPROVED_REGIME_THEMES[d.themeId]?.label || d.themeId,
        explicitness: this.explicitness,
        text: d.variants[this.explicitness],
        targetScope: d.targetScope,
        status: PROVISIONAL_STATUS,
      }));
  }

  audit() {
    return auditRegimePack(this.decrees);
  }

  toJSON() {
    return {
      explicitness: this.explicitness,
    };
  }

  static fromJSON(data, decrees = REGIME_DECREES) {
    return new OppressorRegimeController({
      decrees,
      explicitness: data?.explicitness || getProvisional("oppressor.satire_explicitness"),
    });
  }
}
