#!/usr/bin/env node
/**
 * Prometheus Ecosystem Integrity & Data-Quality Scanner
 * Checks 6 architectural & data-integrity invariants across the entire monorepo:
 *   1. Registry vs local directory parity (detects ID/folder drift like presence <-> sylade)
 *   2. Backup coverage audit (every localStorage key vs kit/bus.js PB.dumpAll() regex)
 *   3. Service Worker precache completeness (delegates to sw-precache-audit.mjs)
 *   4. JSON syntax & schema sanity across pillars/, data/, deck/data/
 *   5. Hearth canonical house-config.json geometry (room overlaps, photo paths, MEP room refs)
 *   6. Cross-pillar bus & PLinks adoption telemetry
 */
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { resolve, relative, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { auditSwPrecache } from "./sw-precache-audit.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

function walk(dir, filterFn, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === ".git" || name === "node_modules" || name === "vendor" || name === "expedition") continue;
    const full = resolve(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, filterFn, acc);
    else if (filterFn(full)) acc.push(full);
  }
  return acc;
}

export function runEcosystemIntegrity() {
  const reg = JSON.parse(readFileSync(resolve(ROOT, "pillars.json"), "utf8"));
  const pillarsDir = resolve(ROOT, "pillars");
  const localDirs = readdirSync(pillarsDir).filter((n) => statSync(resolve(pillarsDir, n)).isDirectory()).sort();

  // 1. Registry vs local directory parity
  const idToHome = new Map(reg.pillars.map((p) => [p.id, (p.home || "").replace(/\/$/, "")]));
  const homeToEntry = new Map(reg.pillars.filter((p) => p.home).map((p) => [p.home.replace(/\/$/, ""), p]));
  const idFolderMismatches = [];
  for (const dir of localDirs) {
    const expectedHome = `pillars/${dir}`;
    const entry = homeToEntry.get(expectedHome);
    if (!entry) idFolderMismatches.push({ dir, issue: "unregistered_local_dir" });
    else if (entry.id !== dir && entry.dir !== dir) idFolderMismatches.push({ dir, regId: entry.id, issue: "id_folder_name_mismatch" });
  }

  // 2. Backup boundary coverage vs all localStorage keys. The boundary is the shared
  // isBackupKey/isProtectedKey predicate in kit/bus.js (V4.1 Continuity boundary), evaluated
  // from source so this audit checks the real predicate, not a regex approximation of it.
  const busSrc = readFileSync(resolve(ROOT, "kit/bus.js"), "utf8");
  const predMatch = busSrc.match(/const PROTECTED_TOKENS[\s\S]*?function isBackupKey\(k\) \{[\s\S]*?\n  \}/);
  let isBackupKey = null, isProtectedKey = null;
  if (predMatch) {
    try { ({ isBackupKey, isProtectedKey } = new Function(predMatch[0] + "\nreturn { isBackupKey, isProtectedKey };")()); } catch (_) { /* fall through */ }
  }
  const regexMatch = busSrc.match(/(?:const BACKUP_RE = |const mine = \(k\) => Boolean\(k && )\/(.+?)\/(?:;|\.test\(k\)\);)/);
  const backupRegex = regexMatch ? new RegExp(regexMatch[1]) : /^(prometheus\.|prometheus-hub\.|prom\.deck\.|hearth\.|kin\.)/;
  const backupTest = isBackupKey || ((k) => backupRegex.test(k));
  const jsFiles = [
    ...walk(resolve(ROOT, "deck"), (f) => extname(f) === ".js"),
    ...walk(resolve(ROOT, "kit"), (f) => extname(f) === ".js"),
    ...walk(resolve(ROOT, "pillars"), (f) => extname(f) === ".js"),
  ];
  const lsKeys = new Map();
  const LS_RE = /(?:localStorage\.(?:getItem|setItem|removeItem)|(?:KEY|STORE|STORAGE_KEY)\s*[:=])\s*\(?\s*["'`]([a-zA-Z0-9_.:-]+)["'`]/g;
  for (const f of jsFiles) {
    const txt = readFileSync(f, "utf8");
    const rel = relative(ROOT, f).replace(/\\/g, "/");
    for (const m of txt.matchAll(LS_RE)) {
      const k = m[1];
      if (!/[.:-]/.test(k) || k.length < 4) continue;
      if (!lsKeys.has(k)) lsKeys.set(k, new Set());
      lsKeys.get(k).add(rel);
    }
  }
  const protectedExcludedKeys = [];
  const protectedRe = /^(?:(?:[^._:-]*[._:-]+)*(?:[Tt][Ii][Tt][Aa][Nn]|[Mm][Ii][Dd][Aa][Ss]|[Vv][Aa][Uu][Ll][Tt]|[Dd][Ee][Cc][Rr][Yy][Pp][Tt][Ee][Dd])(?:[._:-]|$)|[Tt][Rr](?:[._:-]|$)|(?:prometheus(?:-hub)?\.|prom\.deck\.)[Tt][Rr](?:[._:-]|$))/;
  const protectedTest = isProtectedKey || ((k) => protectedRe.test(k));
  const unbackedKeys = [];
  for (const [k, files] of [...lsKeys.entries()].sort()) {
    if (protectedTest(k)) {
      if(backupTest(k)) unbackedKeys.push({key:k,issue:"protected_key_in_backup",files:[...files].sort()});
      else protectedExcludedKeys.push({key:k,files:[...files].sort()});
      continue;
    }
    if (!backupTest(k) && !k.startsWith("pk:")) {
      unbackedKeys.push({ key: k, files: [...files].sort() });
    }
  }

  // 3. SW precache audit
  const sw = auditSwPrecache();

  // 4. JSON parse validation across repo
  const jsonFiles = walk(ROOT, (f) => f.endsWith(".json") || f.endsWith(".webmanifest"));
  const jsonErrors = [];
  for (const jf of jsonFiles) {
    try { JSON.parse(readFileSync(jf, "utf8")); }
    catch (e) { jsonErrors.push({ file: relative(ROOT, jf), error: e.message }); }
  }

  // 5. Hearth canonical house-config.json check
  const hcPath = resolve(ROOT, "pillars/hearth/data/house-config.json");
  const hc = JSON.parse(readFileSync(hcPath, "utf8"));
  const roomIds = new Set((hc.rooms || []).map((r) => r.id));
  const overlaps = [];
  const byFloor = {};
  for (const r of hc.rooms || []) (byFloor[r.floor] = byFloor[r.floor] || []).push(r);
  for (const [fl, list] of Object.entries(byFloor)) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const oz = Math.min(a.z + a.l, b.z + b.l) - Math.max(a.z, b.z);
        if (ox > 0.05 && oz > 0.05) overlaps.push({ floor: Number(fl), a: a.id, b: b.id, ox: +ox.toFixed(2), oz: +oz.toFixed(2) });
      }
    }
  }
  const hearthPhotoIssues = [];
  for (const ph of hc.photos || []) {
    if (ph.roomId && !roomIds.has(ph.roomId)) hearthPhotoIssues.push({ id: ph.id, issue: "unknown_room", roomId: ph.roomId });
    if (ph.src && !/^https?:/.test(ph.src)) {
      const abs = resolve(ROOT, "pillars/hearth", ph.src);
      if (!existsSync(abs)) hearthPhotoIssues.push({ id: ph.id, issue: "missing_photo_file", src: ph.src });
    }
  }
  const hearthMissingPhotoIssues = (hc.missingPhotos || []).filter((mp) => mp.roomId && !roomIds.has(mp.roomId));
  const hearthMepIssues = (hc.mep || []).filter((m) => m.roomId && !roomIds.has(m.roomId));

  // 6. PLinks adoption
  const plinksUsers = [];
  for (const dir of localDirs) {
    const dirFiles = walk(resolve(pillarsDir, dir), (f) => extname(f) === ".js");
    if (dirFiles.some((f) => /\bPLinks\./.test(readFileSync(f, "utf8")))) plinksUsers.push(dir);
  }

  return {
    checkedAt: new Date().toISOString(),
    registryParity: { localDirs: localDirs.length, mismatches: idFolderMismatches },
    backupAudit: { backupPattern: isBackupKey ? "isBackupKey (kit/bus.js shared predicate)" : backupRegex.source, totalKeysScanned: lsKeys.size, protectedExcludedKeys, unbackedKeys },
    serviceWorker: { shellCount: sw.shellCount, missingFromSwCount: sw.missingFromSw.length, missingOnDiskCount: sw.missingOnDisk.length, brokenHtmlRefsCount: sw.brokenHtmlRefs.length },
    jsonValidation: { scanned: jsonFiles.length, errorCount: jsonErrors.length, errors: jsonErrors },
    hearthCanonical: {
      schemaVersion: hc.schemaVersion,
      rooms: roomIds.size,
      overlaps,
      photoCount: (hc.photos || []).length,
      photoIssues: hearthPhotoIssues,
      missingPhotoIssues: hearthMissingPhotoIssues,
      mepIssues: hearthMepIssues,
    },
    crossPillarIntegration: { plinksActivePillars: plinksUsers, plinksAdoptionPct: +((plinksUsers.length / localDirs.length) * 100).toFixed(1) },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = runEcosystemIntegrity();
  console.log(JSON.stringify(res, null, 2));
  const critical =
    res.backupAudit.unbackedKeys.length +
    res.serviceWorker.missingFromSwCount +
    res.serviceWorker.missingOnDiskCount +
    res.jsonValidation.errorCount +
    res.hearthCanonical.overlaps.length +
    res.hearthCanonical.photoIssues.length;
  process.exit(critical === 0 ? 0 : 1);
}
