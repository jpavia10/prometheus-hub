#!/usr/bin/env node
/**
 * Prometheus Service Worker Precache Completeness Auditor (v2 — Static HTML + Dynamic fetch())
 * Verifies that every local code/manifest asset referenced by index.html and pillars/star/index.html
 * AND every static-string same-origin fetch() target in deck/, kit/, and pillars/ JS files
 * is included in sw.js SHELL, and that every SHELL entry exists on disk.
 * Usage:
 *   node tools/audit/sw-precache-audit.mjs          # audit only (exit 1 if missing)
 *   node tools/audit/sw-precache-audit.mjs --json   # JSON output
 *   node tools/audit/sw-precache-audit.mjs --fix    # append missing entries to sw.js SHELL
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { resolve, relative, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const MEDIA_RE = /\.(webp|png|jpe?g|gif|svg|woff2?|mp3|m4a|webm|glb|ico)$/i;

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

export function parseSwShell(swPath = resolve(ROOT, "sw.js")) {
  const txt = readFileSync(swPath, "utf8");
  const literals = new Set([...txt.matchAll(/["'](\.\/[^"']+)["']/g)].map((m) => m[1]));
  const idsBlock = txt.split("var PILLAR_IDS = [")[1]?.split("];")[0] || "";
  const pillarIds = [...idsBlock.matchAll(/"([a-z0-9_-]+)"/g)].map((m) => m[1]);
  for (const id of pillarIds) {
    literals.add(`./pillars/${id}/`);
    literals.add(`./pillars/${id}/index.html`);
    literals.add(`./pillars/${id}/pillar.json`);
    literals.add(`./pillars/${id}/app.css`);
    if (id !== "athenaeum") {
      literals.add(`./pillars/${id}/app.js`);
      literals.add(`./pillars/${id}/stage.js`);
    }
  }
  return { shell: literals, pillarIds, raw: txt };
}

export function auditSwPrecache() {
  const swPath = resolve(ROOT, "sw.js");
  const { shell, raw } = parseSwShell(swPath);
  const htmlFiles = [resolve(ROOT, "index.html")];
  const pillarsDir = resolve(ROOT, "pillars");
  for (const entry of readdirSync(pillarsDir).sort()) {
    const idx = resolve(pillarsDir, entry, "index.html");
    if (existsSync(idx)) htmlFiles.push(idx);
  }

  const missingFromSw = new Map();
  const brokenHtmlRefs = [];

  function checkRef(abs, owner, rawRef) {
    if (!abs.startsWith(ROOT)) return;
    const rel = "./" + relative(ROOT, abs).replace(/\\/g, "/");
    if (!existsSync(abs)) {
      brokenHtmlRefs.push({ owner, ref: rawRef, resolved: rel });
      return;
    }
    if (!statSync(abs).isFile()) return;
    if (MEDIA_RE.test(rel)) return;
    if (!shell.has(rel)) {
      if (!missingFromSw.has(rel)) missingFromSw.set(rel, []);
      missingFromSw.get(rel).push(owner);
    }
  }

  // 1. Static HTML <script>/<link> scan
  for (const htmlFile of htmlFiles) {
    const html = readFileSync(htmlFile, "utf8");
    const baseDir = dirname(htmlFile);
    const owner = relative(ROOT, htmlFile).replace(/\\/g, "/");
    for (const m of html.matchAll(/(?:src|href)=["']([^"'#?]+)["']/g)) {
      const ref = m[1];
      if (/^(https?:|mailto:|data:|javascript:|blob:)/i.test(ref)) continue;
      checkRef(resolve(baseDir, ref), owner, ref);
    }
  }

  // 2. Dynamic fetch("...") scan in deck/, kit/, pillars/ JS files
  const jsFiles = [
    ...walkJs(resolve(ROOT, "deck")),
    ...walkJs(resolve(ROOT, "kit")),
    ...walkJs(resolve(ROOT, "pillars")),
  ];
  let dynamicFetchCount = 0;
  for (const jf of jsFiles) {
    const txt = readFileSync(jf, "utf8");
    const relJs = relative(ROOT, jf).replace(/\\/g, "/");
    const parts = relJs.split("/");
    const pageDir = parts[0] === "pillars" ? resolve(ROOT, "pillars", parts[1]) : ROOT;
    for (const m of txt.matchAll(/fetch\s*\(\s*["']([^"'${}]+)["']/g)) {
      const rawRef = m[1].split("?")[0];
      if (/^(https?:|data:|blob:)/i.test(rawRef)) continue;
      dynamicFetchCount++;
      checkRef(resolve(pageDir, rawRef), `${relJs} (fetch)`, rawRef);
    }
  }

  const missingOnDisk = [];
  for (const entry of shell) {
    if (entry === "./" || entry.endsWith("/")) continue;
    const abs = resolve(ROOT, entry.slice(2));
    if (!existsSync(abs)) missingOnDisk.push(entry);
  }

  return {
    shellCount: shell.size,
    htmlScanned: htmlFiles.length,
    dynamicFetchCount,
    missingFromSw: [...missingFromSw.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([asset, referencedBy]) => ({ asset, referencedBy })),
    missingOnDisk: missingOnDisk.sort(),
    brokenHtmlRefs,
    raw,
  };
}

function applyFix(res) {
  if (res.missingFromSw.length === 0) return false;
  const swPath = resolve(ROOT, "sw.js");
  const additions = res.missingFromSw.map((x) => `  "${x.asset}"`).join(",\n");
  const marker = "]);\n\nself.addEventListener(\"install\"";
  if (!res.raw.includes(marker)) {
    throw new Error("Could not locate SHELL closing anchor in sw.js");
  }
  const patched = res.raw.replace(
    marker,
    `]).concat([\n  /* Auto-synced by tools/audit/sw-precache-audit.mjs */\n${additions}\n]);\n\nself.addEventListener("install"`
  );
  writeFileSync(swPath, patched, "utf8");
  return true;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = new Set(process.argv.slice(2));
  const res = auditSwPrecache();
  if (args.has("--fix")) {
    const changed = applyFix(res);
    const after = auditSwPrecache();
    console.log(JSON.stringify({ fixed: changed, beforeMissing: res.missingFromSw.length, afterMissing: after.missingFromSw.length, shellCount: after.shellCount, dynamicFetchCount: after.dynamicFetchCount }, null, 2));
    process.exit(after.missingFromSw.length === 0 && after.missingOnDisk.length === 0 ? 0 : 1);
  }
  if (args.has("--json")) {
    console.log(JSON.stringify({ shellCount: res.shellCount, htmlScanned: res.htmlScanned, dynamicFetchCount: res.dynamicFetchCount, missingFromSwCount: res.missingFromSw.length, missingFromSw: res.missingFromSw, missingOnDisk: res.missingOnDisk, brokenHtmlRefs: res.brokenHtmlRefs }, null, 2));
  } else {
    console.log(`SW_PRECACHE_AUDIT shell=${res.shellCount} html=${res.htmlScanned} dynFetch=${res.dynamicFetchCount} missingFromSw=${res.missingFromSw.length} missingOnDisk=${res.missingOnDisk.length} brokenRefs=${res.brokenHtmlRefs.length}`);
    for (const m of res.missingFromSw.slice(0, 20)) console.log(`  MISSING_IN_SW: ${m.asset} (used by ${m.referencedBy.join(", ")})`);
  }
  process.exit(res.missingFromSw.length === 0 && res.missingOnDisk.length === 0 && res.brokenHtmlRefs.length === 0 ? 0 : 1);
}
