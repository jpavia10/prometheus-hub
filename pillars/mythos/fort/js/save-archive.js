/* Save Schema Versioning & Legacy Archive Contract (Section 1, Core Law 9).
   Joseph-locked rule:
   - Version new schemas explicitly.
   - Do NOT hold the game hostage to outdated saves that predate scale/economy changes.
   - Archive incompatible legacy towns read-only (viewable/exportable, never silently
     deleted, never silently corrupted, never silently reset, never resurrected).
   - Best-effort migration only where genuinely sensible; explicit incompatibility
     notice otherwise. */

export const FORT_SAVE_SCHEMA_VERSION = 2;
export const FORT_MIN_COMPATIBLE_VERSION = 2;

export function classifySave(raw, { currentVersion = FORT_SAVE_SCHEMA_VERSION, minCompatible = FORT_MIN_COMPATIBLE_VERSION } = {}) {
  if (!raw || typeof raw !== "object") {
    return { status: "invalid", reason: "Save payload is missing or not an object." };
  }
  const v = Number.isFinite(raw.schemaVersion) ? raw.schemaVersion : (Number.isFinite(raw.v) ? raw.v : 0);
  if (v === currentVersion) {
    return { status: "compatible", schemaVersion: v };
  }
  if (v >= minCompatible && v < currentVersion) {
    return { status: "migrate_best_effort", fromVersion: v, toVersion: currentVersion };
  }
  if (v > currentVersion) {
    return {
      status: "incompatible_future",
      schemaVersion: v,
      reason: `Save schema v${v} is newer than this build (v${currentVersion}).`,
    };
  }
  return {
    status: "incompatible_archive",
    schemaVersion: v,
    reason: `This town predates schema v${minCompatible} (saved as v${v}) and cannot safely migrate forward without overlapping buildings or broken state.`,
  };
}

/* Create an immutable read-only legacy archive snapshot (never mutates original save) */
export function archiveLegacyTown(raw, { reason = "", archivedAt = new Date().toISOString(), townName = null } = {}) {
  const snapshot = structuredClone(raw);
  const v = Number.isFinite(snapshot?.schemaVersion)
    ? snapshot.schemaVersion
    : (Number.isFinite(snapshot?.v) ? snapshot.v : 0);

  return Object.freeze({
    archiveId: `legacy_v${v}_${archivedAt.replace(/[^0-9]/g, "").slice(0, 14)}`,
    readOnly: true,
    archivedAt,
    originalSchemaVersion: v,
    townName: townName || snapshot?.name || snapshot?.townName || "Archived Town",
    reason: reason || `Predates Fort schema v${FORT_MIN_COMPATIBLE_VERSION}.`,
    canExport: true,
    canResumeInPlace: false,
    snapshot,
  });
}

/* User-facing incompatibility notice per Core Law 9 */
export function buildIncompatibilityNotice(archive) {
  return {
    title: `${archive.townName} archived (read-only)`,
    body: `${archive.reason} Your old town has been archived read-only so nothing was deleted. You can view or export the archive, or start a fresh town.`,
    actions: ["start_fresh", "view_archive", "export_archive"],
    archiveId: archive.archiveId,
  };
}
