#!/usr/bin/env node
/* One-command CLI for Fort Inspectors Beyond Buildings (Section 2).
   Usage:
     node tools/fort/inspect/sim/index.mjs
     node tools/fort/inspect/sim/index.mjs --families=1,2,7 --check-baseline
     node tools/fort/inspect/sim/index.mjs --update-baseline --check-baseline
     node tools/fort/inspect/sim/index.mjs --json --out=/tmp/sim-report.json */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOADER_PATH = path.resolve(__dirname, "../esm-loader.mjs");
const BASELINE_PATH = path.resolve(__dirname, "baseline.json");

/* Auto-bootstrap ESM loader on Node 18+ so zero-flag CLI works cleanly */
if (!process.env.FORT_SIM_INSPECT_BOOTSTRAPPED) {
  const res = spawnSync(
    process.execPath,
    [`--experimental-loader=${LOADER_PATH}`, __filename, ...process.argv.slice(2)],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        FORT_SIM_INSPECT_BOOTSTRAPPED: "1",
        NODE_NO_WARNINGS: "1",
      },
    }
  );
  process.exit(res.status ?? 1);
}

const { runSimInspector } = await import("./runner.mjs");
const { compareSimBaseline } = await import("./baseline.mjs");

function parseArgs(argv) {
  const opts = {
    families: [1, 2, 3, 4, 5, 6, 7, 8],
    horizonSec: 180,
    updateBaseline: false,
    checkBaseline: false,
    json: false,
    out: null,
  };
  for (const arg of argv) {
    if (arg.startsWith("--families=")) {
      const val = arg.slice("--families=".length);
      if (val.includes("-")) {
        const [a, b] = val.split("-").map(Number);
        opts.families = [];
        for (let i = a; i <= b; i++) opts.families.push(i);
      } else {
        opts.families = val.split(",").map(Number);
      }
    } else if (arg.startsWith("--horizon=")) {
      opts.horizonSec = Number(arg.slice("--horizon=".length)) || 180;
    } else if (arg === "--update-baseline") {
      opts.updateBaseline = true;
    } else if (arg === "--check-baseline") {
      opts.checkBaseline = true;
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg.startsWith("--out=")) {
      opts.out = arg.slice("--out=".length);
    }
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const report = runSimInspector({ families: opts.families, horizonSec: opts.horizonSec });

if (opts.updateBaseline) {
  const baselinePayload = {
    schemaVersion: report.schemaVersion,
    generatedAt: report.generatedAt,
    horizonSec: report.horizonSec,
    summary: report.summary,
  };
  fs.writeFileSync(BASELINE_PATH, JSON.stringify(baselinePayload, null, 2) + "\n", "utf8");
}

let comparison = null;
if (opts.checkBaseline) {
  if (!fs.existsSync(BASELINE_PATH)) {
    console.error(`Missing baseline file at ${BASELINE_PATH}. Run with --update-baseline first.`);
    process.exit(2);
  }
  const base = JSON.parse(fs.readFileSync(BASELINE_PATH, "utf8"));
  comparison = compareSimBaseline(report.summary, base.summary);
}

const fullOutput = { ...report, ...(comparison ? { baselineComparison: comparison } : {}) };

if (opts.out) {
  fs.writeFileSync(opts.out, JSON.stringify(fullOutput, null, 2) + "\n", "utf8");
}

if (opts.json) {
  console.log(JSON.stringify(fullOutput, null, 2));
} else {
  console.log(`Fort Sim Inspector — ${report.families.length} families in ${report.durationMs}ms (horizon=${report.horizonSec}s)`);
  console.log(`Total faults: ${report.summary.totalFaults} (critical=${report.summary.bySeverity.critical}, high=${report.summary.bySeverity.high}, medium=${report.summary.bySeverity.medium}, low=${report.summary.bySeverity.low})`);
  for (const fam of report.families) {
    console.log(`  [Family ${fam.family}] ${fam.name}: ${fam.faults.length} fault(s) (${fam.durationMs}ms)`);
    for (const f of fam.faults.slice(0, 6)) {
      console.log(`    - (${f.severity}) ${f.code}: ${f.message}`);
    }
    if (fam.faults.length > 6) {
      console.log(`    ... +${fam.faults.length - 6} more`);
    }
  }
  console.log(`Provisional constants registered: ${report.provisional.count} (unflagged: ${report.provisional.unflaggedCount})`);
  for (const e of report.provisional.entries) {
    console.log(`  * [${e.section}] ${e.key} = ${JSON.stringify(e.value)} (${e.unit}) — ${e.status}`);
  }
  if (comparison) {
    console.log(`Baseline check: ${comparison.ok ? "PASS" : "FAIL"} (baseline=${comparison.baselineTotal}, current=${comparison.currentTotal}, delta=${comparison.deltaTotal})`);
    if (!comparison.ok) {
      for (const r of comparison.regressions) {
        console.error(`  REGRESSION [${r.kind}] ${r.key}: baseline=${r.baseline}, current=${r.current} (+${r.delta})`);
      }
    }
  }
}

if (comparison && !comparison.ok) {
  process.exit(1);
}
