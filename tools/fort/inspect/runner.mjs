/* Fort Inspector — Part 1 (Checks 1–4) library runner.
   Separated from index.mjs so index.mjs can auto-bootstrap the Node 18 ESM
   loader before importing pillars/mythos/fort/js/*.js modules. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { enumerateBuildings, DETAIL_LEVELS } from "./catalog.mjs";
import { probeExterior, probeInterior } from "./geometry-probe.mjs";
import { checkDoors } from "./checks/check1-doors.mjs";
import { checkHeadroom } from "./checks/check2-headroom.mjs";
import { checkStairs } from "./checks/check3-stairs.mjs";
import { checkWalkability } from "./checks/check4-walkability.mjs";
import { summarizeReport, compareBaseline } from "./baseline.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_BASELINE_PATH = path.join(__dirname, "baseline.json");

/* Inspect a single building spec across all detail levels (0, 1, 2). */
export function inspectBuilding(spec, { checks = [1, 2, 3, 4], details = DETAIL_LEVELS } = {}) {
  const checkSet = new Set(checks);
  const faults = [];
  const exteriors = [];

  for (const detail of details) {
    exteriors.push(probeExterior(spec, detail));
  }
  const interior = probeInterior(spec);

  if (checkSet.has(1)) {
    for (const ext of exteriors) {
      faults.push(...checkDoors({ spec, exterior: ext, hasInterior: interior.hasInterior }));
    }
  }
  if (checkSet.has(2)) {
    faults.push(...checkHeadroom({ spec, exterior: exteriors[0], interior }));
  }
  if (checkSet.has(3)) {
    faults.push(...checkStairs({ spec, interior }));
  }
  if (checkSet.has(4)) {
    faults.push(...checkWalkability({ spec, interior }));
  }

  return {
    id: spec.id,
    type: spec.type,
    level: spec.level,
    variant: spec.variant,
    cls: spec.cls,
    key: spec.key,
    hasInterior: interior.hasInterior,
    floors: interior.hasInterior ? interior.floorsCount : 0,
    doorsDetail0: exteriors[0]?.doors || [],
    triCounts: exteriors.map((e) => e.triCount),
    faults,
  };
}

/* Run the Fort Inspector across the requested building catalog. */
export function runInspector({
  checks = [1, 2, 3, 4],
  types = null,
  levels = null,
  details = DETAIL_LEVELS,
} = {}) {
  const started = Date.now();
  const specs = enumerateBuildings({ types, levels });
  const buildings = specs.map((spec) => inspectBuilding(spec, { checks, details }));
  const durationMs = Date.now() - started;

  const report = {
    tool: "fort-inspector",
    part: 1,
    checksRun: checks,
    durationMs,
    buildingsCount: buildings.length,
    buildings,
  };
  report.summary = summarizeReport(report);
  return report;
}

export function parseChecksArg(val) {
  if (!val) return [1, 2, 3, 4];
  const out = new Set();
  for (const part of String(val).split(",")) {
    const m = /^(\d+)-(\d+)$/.exec(part.trim());
    if (m) {
      for (let i = Number(m[1]); i <= Number(m[2]); i++) out.add(i);
    } else if (/^\d+$/.test(part.trim())) {
      out.add(Number(part.trim()));
    }
  }
  return [...out].filter((n) => n >= 1 && n <= 4).sort((a, b) => a - b);
}

export function parseArgs(argv) {
  const opts = {
    checks: [1, 2, 3, 4],
    types: null,
    levels: null,
    out: null,
    updateBaseline: false,
    checkBaseline: false,
    baselinePath: DEFAULT_BASELINE_PATH,
    quiet: false,
  };
  for (const arg of argv) {
    if (arg.startsWith("--checks=")) opts.checks = parseChecksArg(arg.slice(9));
    else if (arg.startsWith("--types=")) opts.types = arg.slice(8).split(",").filter(Boolean);
    else if (arg.startsWith("--levels=")) opts.levels = arg.slice(9).split(",").map(Number).filter(Number.isFinite);
    else if (arg.startsWith("--out=")) opts.out = arg.slice(6);
    else if (arg.startsWith("--baseline=")) opts.baselinePath = arg.slice(11);
    else if (arg === "--update-baseline") opts.updateBaseline = true;
    else if (arg === "--check-baseline") opts.checkBaseline = true;
    else if (arg === "--quiet") opts.quiet = true;
  }
  return opts;
}

export function runCli(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  const report = runInspector({
    checks: opts.checks,
    types: opts.types,
    levels: opts.levels,
  });

  if (opts.out) {
    fs.mkdirSync(path.dirname(path.resolve(opts.out)), { recursive: true });
    fs.writeFileSync(opts.out, JSON.stringify(report, null, 2) + "\n", "utf8");
  }

  if (opts.updateBaseline) {
    fs.writeFileSync(opts.baselinePath, JSON.stringify(report.summary, null, 2) + "\n", "utf8");
  }

  if (!opts.quiet) {
    const t = report.summary.totals;
    console.log(
      `Fort Inspector (Checks ${opts.checks.join(",")}) — ${t.buildingsInspected} building specs inspected across 3 detail levels in ${(report.durationMs / 1000).toFixed(2)}s`
    );
    console.log(
      `Total faults: ${t.totalFaults} (Check 1 Doors: ${t.byCheck[1] || 0}, Check 2 Headroom: ${t.byCheck[2] || 0}, Check 3 Stairs: ${t.byCheck[3] || 0}, Check 4 Walkability: ${t.byCheck[4] || 0})`
    );
    console.log("By fault code:");
    for (const [code, count] of Object.entries(t.byCode)) {
      console.log(`  ${code.padEnd(28)} ${count}`);
    }
    if (opts.updateBaseline) {
      console.log(`Baseline written to ${opts.baselinePath}`);
    }
  }

  if (opts.checkBaseline) {
    if (!fs.existsSync(opts.baselinePath)) {
      console.error(`Baseline not found at ${opts.baselinePath}. Run with --update-baseline first.`);
      return 2;
    }
    const baseline = JSON.parse(fs.readFileSync(opts.baselinePath, "utf8"));
    const cmp = compareBaseline(report.summary, baseline);
    if (!cmp.ok) {
      console.error(`BASELINE REGRESSION: ${cmp.regressions.length} count(s) got worse:`);
      for (const r of cmp.regressions.slice(0, 25)) {
        console.error(`  - ${r.message}`);
      }
      return 1;
    }
    if (!opts.quiet) {
      console.log(
        `Baseline check PASSED (${cmp.improvements.length} improvement(s), delta ${cmp.deltaTotal}).`
      );
    }
  }
  return 0;
}
