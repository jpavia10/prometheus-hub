#!/usr/bin/env node
/**
 * Prometheus Data-Quality Auditor (WP2)
 * Evaluates core JSON datasets, pillar.json schema parity, silent-catch ratios,
 * and stale metadata timestamps with a deterministic 0-100 scoring rubric.
 */
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { resolve, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const DATE_RE = /^\d{4}-\d{2}-\d{2}/;

function walkJs(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const name of readdirSync(dir)) {
    if (name === ".git" || name === "node_modules" || name === "vendor" || name === "expedition") continue;
    const full = resolve(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walkJs(full, acc);
    else if (extname(full) === ".js") acc.push(full);
  }
  return acc;
}

export function runDataQualityAudit(today = "2026-12-02") {
  const datasets = [
    { file: "pillars.json", listKey: "pillars", dateKey: "updated" },
    { file: "data/deadlines.json", listKey: "tasks", dateKey: "updated" },
    { file: "data/board.json", listKey: "pillars", dateKey: "updated" },
    { file: "deck/data/fixed-dates.json", listKey: null, dateKey: null },
    { file: "deck/data/issuers.json", listKey: null, dateKey: null },
    { file: "deck/data/offers.json", listKey: "promos", dateKey: "as_of" },
    { file: "deck/data/payoff-cases.json", listKey: "cases", dateKey: null },
    { file: "deck/data/titan-bridge.json", listKey: "topActions", dateKey: "generatedAt" },
    { file: "pillars/hearth/data/house-config.json", listKey: "rooms", dateKey: null },
    { file: "pillars/bastion/data/readiness.json", listKey: "risk_profile", dateKey: "asOf" },
    { file: "pillars/selling/data/fees-nov2026.json", listKey: null, dateKey: "asOf" },
    { file: "pillars/athenaeum/data/cause-event-consequence.json", listKey: null, dateKey: null },
  ];

  const datasetResults = [];
  for (const ds of datasets) {
    const abs = resolve(ROOT, ds.file);
    if (!existsSync(abs)) continue;
    const raw = JSON.parse(readFileSync(abs, "utf8"));
    const rows = Array.isArray(raw) ? raw : (ds.listKey && Array.isArray(raw[ds.listKey]) ? raw[ds.listKey] : []);
    let score = 100;
    const findings = [];

    // Check duplicate IDs
    const idCounts = new Map();
    for (const r of rows) {
      if (r && typeof r === "object" && r.id != null) idCounts.set(r.id, (idCounts.get(r.id) || 0) + 1);
    }
    const dupes = [...idCounts.entries()].filter(([, c]) => c > 1).map(([k]) => k);
    if (dupes.length) {
      findings.push(`Duplicate IDs (${dupes.length})`);
      score -= Math.min(25, dupes.length * 5);
    }

    // Check overdue deadlines
    let overdue = 0;
    for (const r of rows) {
      if (r && typeof r === "object" && typeof r.due === "string" && DATE_RE.test(r.due) && r.due.slice(0, 10) < today) {
        overdue++;
      }
    }
    if (overdue > 0) {
      findings.push(`Past-due rows (<${today}): ${overdue}`);
      score -= Math.min(20, overdue * 2);
    }

    // Check metadata freshness (>14 days old)
    const metaDate = ds.dateKey && typeof raw[ds.dateKey] === "string" ? raw[ds.dateKey].slice(0, 10) : null;
    if (metaDate && DATE_RE.test(metaDate)) {
      const ageDays = Math.round((new Date(today) - new Date(metaDate)) / 86400000);
      if (ageDays > 14) {
        findings.push(`Metadata ${ds.dateKey}=${metaDate} (${ageDays}d old)`);
        score -= Math.min(15, Math.floor(ageDays / 7) * 3);
      }
    }

    datasetResults.push({ file: ds.file, rows: rows.length, metaDate, overdue, dupes: dupes.length, dqScore: Math.max(0, score), findings });
  }

  // Pillar.json schema parity
  const pillarsDir = resolve(ROOT, "pillars");
  const pjsonMissingReads = [];
  for (const dir of readdirSync(pillarsDir).sort()) {
    const pj = resolve(pillarsDir, dir, "pillar.json");
    if (!existsSync(pj)) continue;
    const obj = JSON.parse(readFileSync(pj, "utf8"));
    if (!("reads" in obj)) pjsonMissingReads.push(dir);
  }

  // Silent catch ratio across hub/deck + kit + pillars
  let totalTry = 0, totalSilent = 0;
  for (const jf of [...walkJs(resolve(ROOT, "deck")), ...walkJs(resolve(ROOT, "kit")), ...walkJs(resolve(ROOT, "pillars"))]) {
    const t = readFileSync(jf, "utf8");
    totalTry += (t.match(/\btry\s*\{/g) || []).length;
    totalSilent += (t.match(/catch\s*(?:\([^)]*\))?\s*\{\s*(?:\/\*[\s\S]*?\*\/\s*)?\}/g) || []).length;
  }

  const meanDq = +(datasetResults.reduce((a, d) => a + d.dqScore, 0) / datasetResults.length).toFixed(1);
  return {
    checkedAt: new Date().toISOString(),
    today,
    datasetCount: datasetResults.length,
    meanDatasetDqScore: meanDq,
    datasets: datasetResults,
    pillarJsonMissingReads: pjsonMissingReads,
    errorHandling: {
      totalTryBlocks: totalTry,
      totalSilentCatches: totalSilent,
      silentCatchRatioPct: +(totalSilent / Math.max(1, totalTry) * 100).toFixed(1),
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = runDataQualityAudit();
  console.log(JSON.stringify(res, null, 2));
}
