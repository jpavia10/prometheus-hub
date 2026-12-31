/* Section 12 — NPC Identity Library Foundation & Portrait Resolver.
   - Durable schema for the 500-identity x 5-age-stage (2,500-portrait) library.
   - 5 canonical age stages: child, teenager, young_adult, adult, old_age.
   - Mixed-peoples refugees fleeing a regime; every bio & trait passes Section 7
     binding guardrails (zero ethnic/religious targeting or caricature tropes).
   - Provides building-panel portrait lookup & Argus-compatible slot resolution
     without modifying any of the 512 existing Argus plates. */

import { validateRegimeText } from "./oppressor-regime.js";

export const NPC_IDENTITY_SCHEMA_VERSION = 1;

export const NPC_AGE_STAGES = Object.freeze([
  Object.freeze({ id: "child", label: "Child", minAge: 0, maxAge: 12 }),
  Object.freeze({ id: "teenager", label: "Teenager", minAge: 13, maxAge: 17 }),
  Object.freeze({ id: "young_adult", label: "Young Adult", minAge: 18, maxAge: 30 }),
  Object.freeze({ id: "adult", label: "Adult", minAge: 31, maxAge: 54 }),
  Object.freeze({ id: "old_age", label: "Old Age", minAge: 55, maxAge: 120 }),
]);

export const NPC_STAGE_IDS = Object.freeze(NPC_AGE_STAGES.map((s) => s.id));

/* Map a villager's numeric age in years to one of the 5 canonical portrait stages */
export function resolveAgeStage(ageYears) {
  const age = Math.max(0, Number(ageYears) || 0);
  for (const stage of NPC_AGE_STAGES) {
    if (age >= stage.minAge && age <= stage.maxAge) return stage.id;
  }
  return "old_age";
}

/* Validate a single NPC identity record + all 5 age-stage portrait slots */
export function validateNpcIdentity(record) {
  const errors = [];
  if (!record || typeof record !== "object") {
    return { ok: false, errors: ["Record must be an object."] };
  }
  if (!/^npc_\d{4}$/.test(String(record.id || ""))) {
    errors.push(`Invalid NPC id "${record.id}" (expected npc_XXXX).`);
  }
  if (!record.name || typeof record.name !== "string") {
    errors.push(`NPC "${record.id}" missing name.`);
  }
  if (!record.peopleGroup || !record.originRegion || !record.tradeArchetype) {
    errors.push(`NPC "${record.id}" missing peopleGroup, originRegion, or tradeArchetype.`);
  }
  if (!record.stages || typeof record.stages !== "object") {
    errors.push(`NPC "${record.id}" missing stages map.`);
  } else {
    for (const stageId of NPC_STAGE_IDS) {
      const slot = record.stages[stageId];
      if (!slot) {
        errors.push(`NPC "${record.id}" missing age stage "${stageId}".`);
        continue;
      }
      if (!slot.assetPath || !slot.promptAnchor) {
        errors.push(`NPC "${record.id}" stage "${stageId}" missing assetPath or promptAnchor.`);
      }
    }
  }

  /* Section 7 binding guardrail check on bio + distinctive traits */
  const textToAudit = [record.name, record.shortBio, ...(record.distinctiveTraits || [])]
    .filter(Boolean)
    .join(" ");
  const guard = validateRegimeText(textToAudit, {
    id: record.id || "npc_unknown",
    targetScope: "ruler_and_regime",
  });
  if (!guard.ok) {
    for (const v of guard.violations) errors.push(v.message);
  }

  return {
    ok: errors.length === 0,
    errors,
    borderlineWarnings: guard.borderlineWarnings,
  };
}

export class NpcIdentityRegistry {
  constructor(manifest = null) {
    this.identities = new Map();
    this.batches = [];
    if (manifest) this.loadManifest(manifest);
  }

  loadManifest(manifest) {
    if (!manifest || !Array.isArray(manifest.identities)) {
      throw new Error("Invalid NPC manifest: missing identities array.");
    }
    this.batches.push({
      batchId: manifest.batchId || "unknown",
      styleBibleVersion: manifest.styleBibleVersion || "1.0",
      count: manifest.identities.length,
    });
    for (const rec of manifest.identities) {
      if (this.identities.has(rec.id)) {
        throw new Error(`Duplicate NPC identity id: ${rec.id}`);
      }
      this.identities.set(rec.id, rec);
    }
    return this.identities.size;
  }

  loadAllBatches(manifests = []) {
    for (const m of manifests) this.loadManifest(m);
    return this.identities.size;
  }

  get(id) {
    return this.identities.get(id) || null;
  }

  list({ peopleGroup = null, tradeArchetype = null } = {}) {
    return [...this.identities.values()].filter(
      (r) =>
        (!peopleGroup || r.peopleGroup === peopleGroup) &&
        (!tradeArchetype || r.tradeArchetype === tradeArchetype)
    );
  }

  /* Deterministic lookup for a villager / building-panel slot */
  resolvePortrait(npcOrId, ageYears = 25) {
    const id = typeof npcOrId === "string" ? npcOrId : npcOrId?.identityId || npcOrId?.id;
    const rec = this.identities.get(id);
    const stageId = resolveAgeStage(ageYears);
    if (!rec) {
      return {
        found: false,
        identityId: id || null,
        stageId,
        assetPath: null,
        renderStatus: "unassigned",
        fallbackLabel: typeof npcOrId === "object" && npcOrId?.name ? npcOrId.name : "Settler",
      };
    }
    const slot = rec.stages[stageId] || rec.stages.adult;
    return {
      found: true,
      identityId: rec.id,
      name: rec.name,
      peopleGroup: rec.peopleGroup,
      tradeArchetype: rec.tradeArchetype,
      stageId,
      assetPath: slot.assetPath,
      renderStatus: slot.renderStatus || "queued",
      promptAnchor: slot.promptAnchor,
      fallbackLabel: rec.name,
    };
  }

  /* Audit full registry for schema completeness, unique paths, mixed peoples, and Section 7 compliance */
  audit() {
    const errors = [];
    const borderlineWarnings = [];
    const seenPaths = new Set();
    const seenNames = new Set();
    const peopleCounts = {};
    let totalSlots = 0;

    for (const rec of this.identities.values()) {
      const check = validateNpcIdentity(rec);
      errors.push(...check.errors);
      borderlineWarnings.push(...check.borderlineWarnings);

      if (seenNames.has(rec.name)) {
        errors.push(`Duplicate NPC name: "${rec.name}".`);
      }
      seenNames.add(rec.name);

      peopleCounts[rec.peopleGroup] = (peopleCounts[rec.peopleGroup] || 0) + 1;

      for (const stageId of NPC_STAGE_IDS) {
        const slot = rec.stages?.[stageId];
        if (!slot) continue;
        totalSlots++;
        if (seenPaths.has(slot.assetPath)) {
          errors.push(`Duplicate portrait assetPath: "${slot.assetPath}".`);
        }
        seenPaths.add(slot.assetPath);
      }
    }

    return {
      ok: errors.length === 0,
      identityCount: this.identities.size,
      totalSlots,
      expectedSlots: this.identities.size * NPC_STAGE_IDS.length,
      peopleCounts,
      errors,
      borderlineWarnings,
    };
  }
}

/* Safe HTML snippet for building/villager cards replacing 3-color placeholders */
export function renderNpcPortraitSlotHTML(resolved) {
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  if (!resolved || !resolved.found) {
    return `<div class="npc-portrait-slot npc-portrait-fallback" data-stage="${esc(resolved?.stageId || "adult")}"><span>${esc(resolved?.fallbackLabel || "Settler")}</span></div>`;
  }
  const ready = resolved.renderStatus === "approved" || resolved.renderStatus === "rendered";
  return (
    `<figure class="npc-portrait-slot" data-npc-id="${esc(resolved.identityId)}" data-stage="${esc(resolved.stageId)}" data-status="${esc(resolved.renderStatus)}">` +
    (ready
      ? `<img src="${esc(resolved.assetPath)}" alt="${esc(resolved.name)} (${esc(resolved.stageId)})" loading="lazy" />`
      : `<div class="npc-portrait-pending" aria-label="${esc(resolved.name)} portrait pending"><span>${esc(resolved.name.slice(0, 2).toUpperCase())}</span></div>`) +
    `<figcaption>${esc(resolved.name)}</figcaption>` +
    `</figure>`
  );
}
