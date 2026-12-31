/* Fort Sim Inspector runner (Section 2: Inspectors Beyond Buildings).
   Executes Families 1–8 headlessly against the live Fort simulation modules
   and enumerates every active provisional constant from provisional-config.js. */
import { inspectObjectives } from "./families/family1-objectives.mjs";
import { inspectProduction } from "./families/family2-production.mjs";
import { inspectHauling } from "./families/family3-hauling.mjs";
import { inspectConservation } from "./families/family4-conservation.mjs";
import { inspectRaidsAndGarrison } from "./families/family5-raids.mjs";
import { inspectSaveReload } from "./families/family6-save-reload.mjs";
import { inspectNoPopIn } from "./families/family7-no-popin.mjs";
import { inspectRatingsAndUnlocks } from "./families/family8-ratings-unlocks.mjs";
import { summarizeSimFaults } from "./baseline.mjs";
import { auditProvisionalRegistry } from "../../../../pillars/mythos/fort/js/provisional-config.js";

export const SIM_INSPECTOR_SCHEMA_VERSION = 1;

const FAMILY_RUNNERS = {
  1: () => inspectObjectives(),
  2: () => inspectProduction(),
  3: () => inspectHauling(),
  4: () => inspectConservation(),
  5: () => inspectRaidsAndGarrison(),
  6: () => inspectSaveReload(),
  7: (opts) => inspectNoPopIn({ horizonSec: opts.horizonSec }),
  8: () => inspectRatingsAndUnlocks(),
};

export function runSimInspector({ families = [1, 2, 3, 4, 5, 6, 7, 8], horizonSec = 180 } = {}) {
  const t0 = Date.now();
  const selected = families
    .map((n) => Number(n))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 8);

  const results = [];
  for (const id of selected) {
    const start = Date.now();
    const res = FAMILY_RUNNERS[id]({ horizonSec });
    results.push({
      ...res,
      durationMs: Date.now() - start,
    });
  }

  const summary = summarizeSimFaults(results);
  const provisional = auditProvisionalRegistry();

  return {
    schemaVersion: SIM_INSPECTOR_SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    durationMs: Date.now() - t0,
    horizonSec,
    families: results,
    summary,
    provisional: {
      count: provisional.count,
      unflaggedCount: provisional.unflaggedCount,
      entries: provisional.entries,
    },
  };
}
