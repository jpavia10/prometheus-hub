/* Non-regression baseline comparator for Fort Sim Inspectors (Section 2).
   Compares current live simulation inspector fault counts against a saved
   baseline.json, failing only when faults worsen (new codes or higher counts)
   while allowing improvements (faults fixed down toward zero). */

export function summarizeSimFaults(familyResults) {
  const byFamily = {};
  const byCode = {};
  const bySeverity = { critical: 0, high: 0, medium: 0, low: 0 };
  let totalFaults = 0;

  for (const res of familyResults) {
    const fKey = `family_${res.family}_${res.name}`;
    const faults = Array.isArray(res.faults) ? res.faults : [];
    byFamily[fKey] = faults.length;
    totalFaults += faults.length;
    for (const f of faults) {
      const code = f.code || "unknown";
      byCode[code] = (byCode[code] || 0) + 1;
      const sev = f.severity || "medium";
      bySeverity[sev] = (bySeverity[sev] || 0) + 1;
    }
  }

  return {
    totalFaults,
    byFamily,
    byCode,
    bySeverity,
  };
}

export function compareSimBaseline(currentSummary, baselineSummary) {
  const regressions = [];
  const improvements = [];

  const allFamilies = new Set([
    ...Object.keys(currentSummary.byFamily || {}),
    ...Object.keys(baselineSummary.byFamily || {}),
  ]);
  for (const fk of allFamilies) {
    const cur = currentSummary.byFamily?.[fk] || 0;
    const base = baselineSummary.byFamily?.[fk] || 0;
    if (cur > base) {
      regressions.push({ kind: "family", key: fk, baseline: base, current: cur, delta: cur - base });
    } else if (cur < base) {
      improvements.push({ kind: "family", key: fk, baseline: base, current: cur, delta: cur - base });
    }
  }

  const allCodes = new Set([
    ...Object.keys(currentSummary.byCode || {}),
    ...Object.keys(baselineSummary.byCode || {}),
  ]);
  for (const ck of allCodes) {
    const cur = currentSummary.byCode?.[ck] || 0;
    const base = baselineSummary.byCode?.[ck] || 0;
    if (cur > base) {
      regressions.push({ kind: "code", key: ck, baseline: base, current: cur, delta: cur - base });
    } else if (cur < base) {
      improvements.push({ kind: "code", key: ck, baseline: base, current: cur, delta: cur - base });
    }
  }

  return {
    ok: regressions.length === 0,
    regressions,
    improvements,
    baselineTotal: baselineSummary.totalFaults || 0,
    currentTotal: currentSummary.totalFaults || 0,
    deltaTotal: (currentSummary.totalFaults || 0) - (baselineSummary.totalFaults || 0),
  };
}
