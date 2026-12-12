#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { validateProposals } from "./proposals.mjs";

const DEFAULT_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..", "..");

function parseDeckPillars(src) {
  const out = [];
  const re = /P\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*(\d+)\s*,\s*"([^"]+)"(?:\s*,\s*\{([^}]*)\})?\s*\)/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    out.push({
      id: m[1],
      name: m[2],
      short: m[3],
      what: m[4],
      route: m[5],
      hue: Number(m[6]),
      icon: m[7],
      ext: /\bext\s*:\s*true\b/.test(m[8] || ""),
    });
  }
  return out;
}

function parseReachManifests(src) {
  const m = src.match(/export\s+const\s+MANIFESTS\s*=\s*\[([\s\S]*?)\];/);
  if (!m) return [];
  return Array.from(m[1].matchAll(/"([^"]+)"/g), (x) => x[1]);
}

function parseKitIcons(src) {
  const m = src.match(/var\s+ICON\s*=\s*\{([\s\S]*?)\};/);
  if (!m) return new Set();
  const keys = new Set();
  for (const km of m[1].matchAll(/([a-zA-Z0-9_]+)\s*:\s*"[^"]+"/g)) keys.add(km[1]);
  return keys;
}

const BASELINE_REL = "tools/registry/baseline.json";
const STATES = new Set(["live", "paused"]);
const HOSTING = new Set(["desk", "local", "external"]);

export function validateRegistry({ rootDir = DEFAULT_ROOT } = {}) {
  const errors = [];
  const readText = (rel) => fs.readFileSync(path.join(rootDir, rel), "utf8");
  const exists = (rel) => fs.existsSync(path.join(rootDir, rel));

  let reg;
  try {
    reg = JSON.parse(readText("pillars.json"));
  } catch (e) {
    return { ok: false, errors: [`pillars.json invalid JSON: ${e.message}`], stats: null };
  }

  if (!Array.isArray(reg.pillars)) errors.push("pillars.json: missing top-level pillars array");
  if (!Array.isArray(reg.capabilities)) errors.push("pillars.json: missing capabilities array");
  if (!Array.isArray(reg.external)) errors.push("pillars.json: missing external array");
  if (!Array.isArray(reg.ais)) errors.push("pillars.json: missing ais array");
  if ((reg.schemaVersion || 0) < 4) errors.push(`pillars.json: expected schemaVersion >= 4, got ${reg.schemaVersion}`);

  const aiIds = new Set((reg.ais || []).map((a) => a.id));
  for (const reqAi of ["grok", "gemini", "muse", "chatgpt", "argon", "hydrogen"]) {
    if (!aiIds.has(reqAi)) errors.push(`pillars.json: ais missing '${reqAi}'`);
  }

  const seenIds = new Set();
  const seenRoutes = new Set();
  const byId = new Map();
  const seenManifests = new Map();

  for (const p of reg.pillars || []) {
    if (!p.id) { errors.push("pillars.json: entry missing id"); continue; }
    if (seenIds.has(p.id)) errors.push(`pillars.json: duplicate pillar id '${p.id}'`);
    seenIds.add(p.id);
    byId.set(p.id, p);

    for (const req of ["name", "shortName", "what", "state", "hostingType", "dataOwner", "protectionLevel"]) {
      if (p[req] == null || p[req] === "") errors.push(`pillars.json[${p.id}]: missing field '${req}'`);
    }
    if (!STATES.has(p.state)) errors.push(`pillars.json[${p.id}]: unknown state '${p.state}' (expected ${[...STATES].join(", ")})`);
    if (!HOSTING.has(p.hostingType)) errors.push(`pillars.json[${p.id}]: unknown hostingType '${p.hostingType}' (expected ${[...HOSTING].join(", ")})`);
    if (!/^[a-z][a-z0-9-]*$/.test(p.id)) errors.push(`pillars.json[${p.id}]: id must be lower case letters, digits and hyphens`);
    if (p.manifestPath) {
      if (seenManifests.has(p.manifestPath)) errors.push(`pillars.json[${p.id}]: manifestPath '${p.manifestPath}' is shared with '${seenManifests.get(p.manifestPath)}'`);
      else seenManifests.set(p.manifestPath, p.id);
    }
    if (p.state === "live" && p.hostingType !== "desk") {
      if (!p.route) errors.push(`pillars.json[${p.id}]: live destination missing route`);
      if (p.route && seenRoutes.has(p.route)) errors.push(`pillars.json[${p.id}]: duplicate route '${p.route}'`);
      if (p.route) seenRoutes.add(p.route);
    }
  }

  const fleet = byId.get("fleet");
  if (!fleet || fleet.state !== "paused" || fleet.protectionLevel !== "paused") {
    errors.push("pillars.json[fleet]: must have state='paused' and protectionLevel='paused'");
  }

  const active = (reg.pillars || []).filter((p) => p.state === "live" && p.hostingType !== "desk");
  const localActive = active.filter((p) => p.hostingType === "local");
  const extActive = active.filter((p) => p.hostingType === "external");

  // No fixed destination count (12 Dec 2026: the Hub grows past 29). What is pinned instead is the reviewed baseline in
  // tools/registry/baseline.json: every reviewed destination stays live with the same hosting and protection level, and a
  // retirement or a protection change is the owner's decision, recorded there with who approved it and when.
  let baseline = null;
  if (exists(BASELINE_REL)) {
    try { baseline = JSON.parse(readText(BASELINE_REL)); } catch (e) { errors.push(`${BASELINE_REL}: invalid JSON (${e.message})`); }
  } else errors.push(`${BASELINE_REL}: missing (the reviewed destination baseline)`);
  const retired = new Map();
  if (baseline) {
    for (const r of baseline.retired || []) {
      if (!r || !r.id || !r.approvedBy || !/^\d{4}-\d{2}-\d{2}$/.test(String(r.date || ""))) errors.push(`${BASELINE_REL}: every retired entry needs id, approvedBy and date (YYYY-MM-DD)`);
      else retired.set(r.id, r);
    }
    for (const [id, want] of Object.entries(baseline.destinations || {})) {
      if (retired.has(id)) continue;
      const e = byId.get(id);
      if (!e) { errors.push(`Reviewed destination '${id}' is missing from pillars.json (retiring a pillar is the owner's decision: record it in ${BASELINE_REL} retired with approvedBy and date)`); continue; }
      if (e.state !== "live") errors.push(`Reviewed destination '${id}' is '${e.state}', expected 'live' (pausing a pillar is the owner's decision: record it in ${BASELINE_REL})`);
      if (e.hostingType !== want.hostingType) errors.push(`Reviewed destination '${id}' hostingType '${e.hostingType}' != baseline '${want.hostingType}'`);
      if (e.protectionLevel !== want.protectionLevel) errors.push(`Reviewed destination '${id}' protectionLevel '${e.protectionLevel}' != baseline '${want.protectionLevel}' (protection changes need the owner's approval, recorded in ${BASELINE_REL})`);
    }
    for (const [id, want] of Object.entries(baseline.paused || {})) {
      const e = byId.get(id);
      if (!e) continue;
      if (e.state !== "paused" && !(baseline.destinations || {})[id]) errors.push(`Paused entry '${id}' is '${e.state}': un-pausing is the owner's decision, record it in ${BASELINE_REL}`);
      if (e.protectionLevel !== want.protectionLevel && !(baseline.destinations || {})[id]) errors.push(`Paused entry '${id}' protectionLevel '${e.protectionLevel}' != baseline '${want.protectionLevel}'`);
    }
    for (const r of retired.values()) {
      const e = byId.get(r.id);
      if (e && e.state === "live") errors.push(`Retired destination '${r.id}' is still live in pillars.json`);
    }
  }
  if (active.length < 1) errors.push("pillars.json: no active Hub destinations");

  for (const extId of ["titan", "midas"]) {
    const e = byId.get(extId);
    if (!e || e.hostingType !== "external") errors.push(`Protected external pillar '${extId}' must have hostingType='external'`);
  }

  const deckPillars = parseDeckPillars(readText("deck/pillars.js"));
  const deckById = new Map(deckPillars.map((d) => [d.id, d]));
  if (deckPillars.length !== active.length) errors.push(`deck/pillars.js: ${deckPillars.length} PILLARS but pillars.json has ${active.length} active destinations`);
  if (deckById.size !== deckPillars.length) errors.push("deck/pillars.js: duplicate pillar id in PILLARS");
  for (const d of deckPillars) { const r = byId.get(d.id); if (r && r.hostingType === "desk") errors.push(`deck/pillars.js: the desk '${d.id}' must not appear in PILLARS`); }
  if (deckById.has("fleet")) errors.push("deck/pillars.js: paused pillar 'fleet' must NOT appear in PILLARS");

  for (const d of deckPillars) {
    const r = byId.get(d.id);
    if (!r) { errors.push(`deck/pillars.js['${d.id}']: missing from pillars.json`); continue; }
    if (r.state !== "live") errors.push(`deck/pillars.js['${d.id}']: pillar state in pillars.json is '${r.state}', expected 'live'`);
    if (d.route !== r.route) errors.push(`Route drift on '${d.id}': deck='${d.route}' vs registry='${r.route}'`);
    if (d.ext !== (r.hostingType === "external")) errors.push(`Hosting drift on '${d.id}': deck ext=${d.ext} vs registry hostingType='${r.hostingType}'`);
  }
  for (const r of active) {
    if (!deckById.has(r.id)) errors.push(`pillars.json['${r.id}']: active destination missing from deck/pillars.js`);
  }

  const manifests = parseReachManifests(readText("deck/core/reach.js"));
  const manifestSet = new Set(manifests);
  if (manifests.length !== manifestSet.size) errors.push("deck/core/reach.js: duplicate entries in MANIFESTS");

  const kitIcons = parseKitIcons(readText("kit/kit.js"));
  let completeManifests = 0;

  for (const r of extActive) {
    if (r.manifestPath && manifestSet.has(r.manifestPath)) errors.push(`External pillar '${r.id}' must not be in deck/core/reach.js MANIFESTS`);
  }

  for (const r of localActive) {
    const dirRel = r.route.replace(/\/$/, "");
    const htmlRel = `${dirRel}/index.html`;
    if (!exists(htmlRel)) errors.push(`Local pillar '${r.id}': missing HTML '${htmlRel}'`);
    else {
      const html = readText(htmlRel);
      const dm = html.match(/data-pillar="([^"]+)"/);
      if (!dm) errors.push(`Local pillar '${r.id}': '${htmlRel}' missing data-pillar attribute`);
      else if (!kitIcons.has(dm[1])) errors.push(`Local pillar '${r.id}': data-pillar='${dm[1]}' missing from kit/kit.js ICON map`);
    }

    if (!r.manifestPath || !exists(r.manifestPath)) {
      errors.push(`Local pillar '${r.id}': missing manifest file '${r.manifestPath}'`);
    } else {
      if (!manifestSet.has(r.manifestPath)) errors.push(`Local pillar '${r.id}': '${r.manifestPath}' missing from deck/core/reach.js MANIFESTS`);
      try {
        const man = JSON.parse(readText(r.manifestPath));
        const gap = [];
        const note = (msg) => { errors.push(msg); gap.push(msg); };
        if (man.manifest !== 1) note(`${r.manifestPath}: manifest version must be 1`);
        const folder = dirRel.split("/").pop();   // presence lives in pillars/sylade/ and its manifest says 'sylade'
        if (man.id && man.id !== r.id && man.id !== folder) note(`${r.manifestPath}: manifest id '${man.id}' matches neither pillar id '${r.id}' nor its folder '${folder}'`);
        if (!man.id || !man.name || !man.mission || !man.signature) note(`${r.manifestPath}: missing core metadata fields`);
        if (man.route !== r.route) note(`${r.manifestPath}: route '${man.route}' != '${r.route}'`);
        if (!Array.isArray(man.owns) || !Array.isArray(man.publishes) || !Array.isArray(man.search) || !Array.isArray(man.commands)) {
          note(`${r.manifestPath}: owns/publishes/search/commands must be arrays`);
        }
        if (!Array.isArray(man.records)) note(`${r.manifestPath}: records must be an array`);
        else {
          for (const rec of man.records) {
            if (!rec || typeof rec.key !== "string" || !rec.key || typeof rec.kind !== "string" || !rec.kind || typeof rec.title !== "string" || !rec.title) {
              note(`${r.manifestPath}: record needs key, kind, and title`);
            }
          }
          // docs/architecture/RECORDS.md: each record list has a collection name that is unique in its pillar and stored under a key the pillar owns
          const seenCollections = new Set();
          for (const rec of man.records) {
            if (!rec) continue;
            if (typeof rec.collection !== "string" || !/^[a-z0-9-]+$/.test(rec.collection)) note(`${r.manifestPath}: record '${rec.key}' needs a collection name (lower case, digits, hyphens)`);
            else if (seenCollections.has(rec.collection)) note(`${r.manifestPath}: collection '${rec.collection}' is declared twice`);
            else seenCollections.add(rec.collection);
            if (typeof rec.key === "string" && rec.storage !== "static" && !(man.owns || []).includes(rec.key)) note(`${r.manifestPath}: record key '${rec.key}' is not in owns`);
          }
          const recordKeys = new Set(man.records.map((rec) => rec && rec.key));
          for (const s of man.search || []) {
            if (s && s.key && !recordKeys.has(s.key)) note(`${r.manifestPath}: search key '${s.key}' is not declared in records`);
          }
          if ((man.owns || []).length && man.records.length === 0) note(`${r.manifestPath}: owns storage keys but declares no records`);
        }
        if (!Array.isArray(man.commands) || man.commands.length < 1) note(`${r.manifestPath}: commands must declare at least one action`);
        for (const c of man.commands || []) {
          if (!c.id || !c.label || c.open == null) note(`${r.manifestPath}: command entry missing id/label/open`);
        }
        if (!Array.isArray(man.events)) note(`${r.manifestPath}: events must be an array`);
        else {
          for (const ev of man.events) {
            if (!ev || typeof ev.type !== "string" || !ev.type || ev.pillar !== man.id) note(`${r.manifestPath}: event needs type and pillar '${man.id}'`);
          }
          const eventTypes = new Set(man.events.map((ev) => ev && ev.type));
          for (const p of man.publishes || []) {
            if (!eventTypes.has(p)) note(`${r.manifestPath}: publishes '${p}' is not declared in events`);
          }
          const collectJs = (dir) => {
            const out = [];
            if (!fs.existsSync(dir)) return out;
            for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
              const fp = path.join(dir, ent.name);
              if (ent.isDirectory()) out.push(...collectJs(fp));
              else if (ent.name.endsWith(".js") && ent.name !== "stage.js") out.push(fs.readFileSync(fp, "utf8"));
            }
            return out;
          };
          const appJsList = collectJs(path.join(rootDir, dirRel));
          if (appJsList.length > 0 && exists(`${dirRel}/app.js`)) {
            const joinedJs = appJsList.join("\n");
            for (const p of man.publishes || []) {
              if (p.startsWith("deadline:") || p.startsWith("money:")) continue;
              if (!joinedJs.includes(p)) note(`${r.manifestPath}: custom event '${p}' is never published in '${dirRel}/*.js'`);
            }
          }
        }
        for (const s of man.search || []) {
          if (!s.key || !s.title || s.open == null) note(`${r.manifestPath}: search entry missing key/title/open`);
        }
        if (gap.length === 0) completeManifests += 1;
      } catch (e) {
        errors.push(`${r.manifestPath}: invalid JSON (${e.message})`);
      }
    }

    const sigPath = r.signatureComponent;
    if (!sigPath || !exists(sigPath)) errors.push(`Local pillar '${r.id}': missing signature visual '${sigPath}'`);
  }

  for (const mPath of manifests) {
    if (!localActive.some((r) => r.manifestPath === mPath)) errors.push(`deck/core/reach.js MANIFESTS has unregistered path '${mPath}'`);
  }

  const capIds = new Set((reg.capabilities || []).map((c) => c.id));
  if (!capIds.has("arrival")) errors.push("pillars.json capabilities missing 'arrival'");
  for (const r of localActive) {
    if (!capIds.has(r.id)) errors.push(`pillars.json capabilities missing active local pillar '${r.id}'`);
  }
  if ((reg.capabilities || []).length !== capIds.size) errors.push("pillars.json capabilities contains duplicate IDs");

  // the painted town (deck/views/realm.js) puts a pillar it has no spot for on the spire itself: every live destination needs a place
  const townRel = "art/realm/places.json";
  if (exists(townRel)) {
    let town = null;
    try { town = JSON.parse(fs.readFileSync(path.join(rootDir, townRel), "utf8")); } catch (e) { errors.push(`${townRel}: invalid JSON (${e.message})`); }
    if (town) {
      const spots = town.places || {};
      for (const r of active) if (!Array.isArray(spots[r.id])) errors.push(`${townRel}: live destination '${r.id}' has no place in the town painting (give it a spot, or a reserved plot until the town is repainted)`);
      for (const [id, xy] of Object.entries(spots)) if (!Array.isArray(xy) || xy.length !== 2 || xy.some((v) => typeof v !== "number" || v < 0 || v > 1)) errors.push(`${townRel}: '${id}' must be [x, y] fractions of the painting`);
    }
  }

  // the Ctrl+K finder inside every pillar (kit/kit.js PAL_ROUTES) is hand-written: it once still offered the paused Money
  // pillar and left out Midas and Titan. Every live destination must be findable there, and nothing paused may be.
  const kitRel = "kit/kit.js";
  if (exists(kitRel)) {
    const src = fs.readFileSync(path.join(rootDir, kitRel), "utf8");
    const block = (src.match(/var PAL_ROUTES = \[([\s\S]*?)\n  \];/) || [])[1] || "";
    const hrefs = [...block.matchAll(/href: "([^"]+)"/g)].map((m) => m[1]);
    const target = (p) => p.hostingType === "external" ? p.route : "../" + String(p.route || "").replace(/^pillars\//, "");
    if (!block) errors.push(`${kitRel}: the finder list PAL_ROUTES was not found`);
    else {
      for (const p of active) if (!hrefs.includes(target(p))) errors.push(`${kitRel}: live destination '${p.id}' is missing from the finder (href ${target(p)})`);
      for (const p of (reg.pillars || []).filter((x) => x.state !== "live" && x.route)) if (hrefs.includes(target(p))) errors.push(`${kitRel}: the finder still offers '${p.id}', which is ${p.state}`);
    }
  }

  errors.push(...validateProposals({ rootDir, registry: reg }));

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      totalRegistryEntries: (reg.pillars || []).length,
      activeDestinations: active.length,
      localPillars: localActive.length,
      externalPillars: extActive.length,
      manifests: manifests.length,
      completeManifests,
      capabilities: (reg.capabilities || []).length,
    },
  };
}

const isCli = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isCli) {
  const res = validateRegistry({ rootDir: process.cwd() });
  const fraction = res.stats ? `${res.stats.completeManifests}/${res.stats.localPillars} complete` : "0/0 complete";
  if (res.ok) {
    console.log("REGISTRY_OK", JSON.stringify(res.stats));
    console.log(fraction);
    process.exit(0);
  } else {
    console.error("REGISTRY_FAILED", res.errors.join("\n"));
    console.error(fraction);
    process.exit(1);
  }
}
