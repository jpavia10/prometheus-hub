/* Baseline summary and regression comparison for Fort Inspector.
   The regression check fails ONLY when a fault count gets worse (or a new
   fault appears), so existing baseline faults never block anyone and fixes
   always pass cleanly. */

export const BASELINE_SCHEMA_VERSION = 1;

function sortObj(obj) {
  const out = {};
  for (const k of Object.keys(obj).sort()) out[k] = obj[k];
  return out;
}

/* Build a deterministic baseline summary from an inspector report. */
export function summarizeReport(report) {
  const byCheck = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const byCode = {};
  const byBuilding = {};

  for (const b of report.buildings || []) {
    const bCodes = {};
    for (const f of b.faults || []) {
      byCheck[f.check] = (byCheck[f.check] || 0) + 1;
      byCode[f.code] = (byCode[f.code] || 0) + 1;
      bCodes[f.code] = (bCodes[f.code] || 0) + 1;
    }
    byBuilding[b.id] = {
      total: (b.faults || []).length,
      byCode: sortObj(bCodes),
    };
  }

  return {
    schemaVersion: BASELINE_SCHEMA_VERSION,
    checksRun: [...(report.checksRun || [1, 2, 3, 4])].sort((a, b) => a - b),
    totals: {
      buildingsInspected: (report.buildings || []).length,
      totalFaults: Object.values(byCheck).reduce((s, v) => s + v, 0),
      byCheck,
      byCode: sortObj(byCode),
    },
    byBuilding: sortObj(byBuilding),
  };
}

/* Compare a current summary against a committed baseline.
   Fails ONLY when a number gets worse (any building/code count increases,
   any check total increases, or any newly added building introduces faults). */
export function compareBaseline(current, baseline) {
  const regressions = [];
  const improvements = [];

  const baseByCheck = baseline?.totals?.byCheck || {};
  const currByCheck = current?.totals?.byCheck || {};
  for (const chk of Object.keys(currByCheck)) {
    const cur = currByCheck[chk] || 0;
    const base = baseByCheck[chk] || 0;
    if (cur > base) {
      regressions.push({
        scope: "check",
        check: Number(chk),
        baseline: base,
        current: cur,
        delta: cur - base,
        message: `Check ${chk} faults increased from ${base} to ${cur} (+${cur - base}).`,
      });
    } else if (cur < base) {
      improvements.push({
        scope: "check",
        check: Number(chk),
        baseline: base,
        current: cur,
        delta: cur - base,
      });
    }
  }

  const baseBuildings = baseline?.byBuilding || {};
  const currBuildings = current?.byBuilding || {};

  for (const [id, currB] of Object.entries(currBuildings)) {
    const baseB = baseBuildings[id];
    const baseCodes = baseB?.byCode || {};
    const currCodes = currB?.byCode || {};
    const allCodes = new Set([...Object.keys(baseCodes), ...Object.keys(currCodes)]);

    for (const code of allCodes) {
      const cur = currCodes[code] || 0;
      const base = baseCodes[code] || 0;
      if (cur > base) {
        regressions.push({
          scope: "building",
          building: id,
          code,
          baseline: base,
          current: cur,
          delta: cur - base,
          message: `${id} fault "${code}" increased from ${base} to ${cur} (+${cur - base}).`,
        });
      } else if (cur < base) {
        improvements.push({
          scope: "building",
          building: id,
          code,
          baseline: base,
          current: cur,
          delta: cur - base,
        });
      }
    }
  }

  return {
    ok: regressions.length === 0,
    regressions,
    improvements,
    baselineTotal: baseline?.totals?.totalFaults ?? 0,
    currentTotal: current?.totals?.totalFaults ?? 0,
    deltaTotal: (current?.totals?.totalFaults ?? 0) - (baseline?.totals?.totalFaults ?? 0),
  };
}
