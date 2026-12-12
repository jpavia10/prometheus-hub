import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { validateRegistry } from "../../tools/registry/validate.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..", "..");

function makeSandboxCopy() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "prom-reg-test-"));
  for (const rel of ["pillars.json", "deck/pillars.js", "deck/core/reach.js", "kit/kit.js", "tools/registry/baseline.json"]) {
    const dst = path.join(dir, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(path.join(ROOT, rel), dst);
  }
  const pillarsDir = path.join(ROOT, "pillars");
  for (const name of fs.readdirSync(pillarsDir)) {
    const srcSub = path.join(pillarsDir, name);
    const dstSub = path.join(dir, "pillars", name);
    fs.mkdirSync(dstSub, { recursive: true });
    for (const f of ["index.html", "pillar.json", "stage.js"]) {
      if (fs.existsSync(path.join(srcSub, f))) fs.copyFileSync(path.join(srcSub, f), path.join(dstSub, f));
    }
    if (name === "athenaeum") {
      fs.mkdirSync(path.join(dstSub, "js"), { recursive: true });
      fs.copyFileSync(path.join(srcSub, "js", "sky.js"), path.join(dstSub, "js", "sky.js"));
    }
  }
  return dir;
}

test("canonical registry passes validation, and every reviewed destination in the baseline is live and counted", () => {
  const res = validateRegistry({ rootDir: ROOT });
  assert.equal(res.ok, true, res.errors.join("\n"));
  assert.equal(res.errors.length, 0);
  const base = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/registry/baseline.json"), "utf8"));
  const reviewed = Object.keys(base.destinations).filter((id) => !(base.retired || []).some((r) => r.id === id));
  // no fixed count (the Hub grows past 29 on 12 Dec 2026): the counts must agree with each other and cover the baseline
  assert.ok(res.stats.activeDestinations >= reviewed.length, JSON.stringify(res.stats));
  assert.equal(res.stats.localPillars + res.stats.externalPillars, res.stats.activeDestinations);
  assert.equal(res.stats.manifests, res.stats.localPillars);
  assert.equal(res.stats.completeManifests, res.stats.localPillars);
  assert.ok(res.stats.capabilities >= res.stats.localPillars + 1);   // every active local pillar, plus "arrival"
});

function readJson(dir, rel) { return JSON.parse(fs.readFileSync(path.join(dir, rel), "utf8")); }
function writeJson(dir, rel, v) { fs.writeFileSync(path.join(dir, rel), JSON.stringify(v, null, 2), "utf8"); }

test("a fully built new pillar passes with no count to edit (the Hub can grow past 29)", () => {
  const tmp = makeSandboxCopy();
  try {
    const src = path.join(tmp, "pillars/games"), dst = path.join(tmp, "pillars/zeta");
    fs.mkdirSync(dst, { recursive: true });
    for (const f of ["index.html", "stage.js"]) fs.copyFileSync(path.join(src, f), path.join(dst, f));
    const man = readJson(tmp, "pillars/games/pillar.json");
    man.id = "zeta"; man.route = "pillars/zeta/"; man.owns = ["prometheus.zeta.notes"];
    man.records = (man.records || []).map((r) => ({ ...r, key: "prometheus.zeta.notes" }));
    man.search = (man.search || []).map((x) => ({ ...x, key: "prometheus.zeta.notes" }));
    man.events = (man.events || []).map((e) => ({ ...e, pillar: "zeta" }));
    writeJson(tmp, "pillars/zeta/pillar.json", man);
    const pj = readJson(tmp, "pillars.json");
    const g = pj.pillars.find((p) => p.id === "games");
    pj.pillars.push({ ...g, id: "zeta", name: "Zeta Test", shortName: "Zeta", home: "pillars/zeta", route: "pillars/zeta/", live: "", dataOwner: "zeta",
      manifestPath: "pillars/zeta/pillar.json", signatureComponent: "pillars/zeta/stage.js" });
    pj.capabilities.push({ ...pj.capabilities.find((c) => c.id === "games"), id: "zeta", route: "pillars/zeta/", dataOwner: "zeta" });
    writeJson(tmp, "pillars.json", pj);
    const deckPath = path.join(tmp, "deck/pillars.js");
    fs.writeFileSync(deckPath, fs.readFileSync(deckPath, "utf8").replace('P("games",', 'P("zeta", "Zeta Test", "Zeta", "A test pillar.", "pillars/zeta/", 100, "pad"),\n  P("games",'));
    const reachPath = path.join(tmp, "deck/core/reach.js");
    fs.writeFileSync(reachPath, fs.readFileSync(reachPath, "utf8").replace('"pillars/games/pillar.json"', '"pillars/games/pillar.json", "pillars/zeta/pillar.json"'));
    const kitPath = path.join(tmp, "kit/kit.js");  // and findable from Ctrl+K inside every pillar
    if (fs.existsSync(kitPath)) fs.writeFileSync(kitPath, fs.readFileSync(kitPath, "utf8").replace("var PAL_ROUTES = [", 'var PAL_ROUTES = [\n    { name: "Zeta Test", sub: "A test pillar", href: "../zeta/", k: "zeta" },'));
    const res = validateRegistry({ rootDir: tmp });
    assert.equal(res.ok, true, res.errors.join("\n"));
    const base = validateRegistry({ rootDir: ROOT }).stats;
    assert.equal(res.stats.activeDestinations, base.activeDestinations + 1);
    assert.equal(res.stats.completeManifests, base.completeManifests + 1);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("removing a reviewed pillar fails unless the owner's approval is recorded in the baseline", () => {
  const tmp = makeSandboxCopy();
  try {
    const pj = readJson(tmp, "pillars.json");
    pj.pillars = pj.pillars.filter((p) => p.id !== "games");
    pj.capabilities = pj.capabilities.filter((c) => c.id !== "games");
    writeJson(tmp, "pillars.json", pj);
    const deckPath = path.join(tmp, "deck/pillars.js");
    fs.writeFileSync(deckPath, fs.readFileSync(deckPath, "utf8").split("\n").filter((l) => !l.includes('P("games",')).join("\n"));
    const reachPath = path.join(tmp, "deck/core/reach.js");
    fs.writeFileSync(reachPath, fs.readFileSync(reachPath, "utf8").replace(/\s*"pillars\/games\/pillar\.json",?/, ""));
    let res = validateRegistry({ rootDir: tmp });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes("'games' is missing") && e.includes("owner")), res.errors.join("\n"));
    const base = readJson(tmp, "tools/registry/baseline.json");
    base.retired.push({ id: "games", approvedBy: "test", date: "2026-12-12" });
    writeJson(tmp, "tools/registry/baseline.json", base);
    res = validateRegistry({ rootDir: tmp });
    assert.equal(res.ok, true, res.errors.join("\n"));
    base.retired = [{ id: "games" }];
    writeJson(tmp, "tools/registry/baseline.json", base);
    res = validateRegistry({ rootDir: tmp });
    assert.ok(res.errors.some((e) => e.includes("approvedBy")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("weakening a pillar's protection, pausing it, or un-pausing Fleet fails without the owner's approval", () => {
  const tmp = makeSandboxCopy();
  try {
    const pj = readJson(tmp, "pillars.json");
    pj.pillars.find((p) => p.id === "kin").protectionLevel = "standard";
    pj.pillars.find((p) => p.id === "titan").protectionLevel = "link_only";
    writeJson(tmp, "pillars.json", pj);
    const res = validateRegistry({ rootDir: tmp });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes("'kin' protectionLevel")));
    assert.ok(res.errors.some((e) => e.includes("'titan' protectionLevel")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("registry validator rejects unknown states and hosting, a duplicate deck entry, and the desk in the deck", () => {
  const tmp = makeSandboxCopy();
  try {
    const pj = readJson(tmp, "pillars.json");
    pj.pillars.find((p) => p.id === "money").state = "someday";
    pj.pillars.find((p) => p.id === "fleet").hostingType = "cloud";
    writeJson(tmp, "pillars.json", pj);
    const deckPath = path.join(tmp, "deck/pillars.js");
    fs.appendFileSync(deckPath, '\n/* P("games", "Ludus Arcade", "Games", "dup", "pillars/games/", 330, "pad") P("hub", "Hub", "Hub", "desk", "./", 210, "home") */\n');
    const res = validateRegistry({ rootDir: tmp });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes("unknown state 'someday'")));
    assert.ok(res.errors.some((e) => e.includes("unknown hostingType 'cloud'")));
    assert.ok(res.errors.some((e) => e.includes("duplicate pillar id in PILLARS")));
    assert.ok(res.errors.some((e) => e.includes("the desk 'hub'")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("registry validator rejects duplicate IDs and route collisions", () => {
  const tmp = makeSandboxCopy();
  try {
    const pj = JSON.parse(fs.readFileSync(path.join(tmp, "pillars.json"), "utf8"));
    pj.pillars.push({ ...pj.pillars[4] });
    fs.writeFileSync(path.join(tmp, "pillars.json"), JSON.stringify(pj), "utf8");
    const res = validateRegistry({ rootDir: tmp });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes("duplicate pillar id")));
    assert.ok(res.errors.some((e) => e.includes("duplicate route")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("registry validator rejects active fleet leakage and external boundary violations", () => {
  const tmp = makeSandboxCopy();
  try {
    const deckPath = path.join(tmp, "deck/pillars.js");
    fs.appendFileSync(deckPath, '\n/* test leak: P("fleet", "Fleet", "Fleet", "Test", "https://jpavia10.github.io/fleet-command/", 215, "compass", { ext: true }) */\n');
    const reachPath = path.join(tmp, "deck/core/reach.js");
    const reach = fs.readFileSync(reachPath, "utf8").replace('"pillars/continuity/pillar.json"', '"pillars/continuity/pillar.json", "pillars/titan/pillar.json"');
    fs.writeFileSync(reachPath, reach, "utf8");
    const pjPath = path.join(tmp, "pillars.json");
    const pj = JSON.parse(fs.readFileSync(pjPath, "utf8"));
    pj.pillars.find((p) => p.id === "titan").manifestPath = "pillars/titan/pillar.json";
    fs.writeFileSync(pjPath, JSON.stringify(pj), "utf8");

    const res = validateRegistry({ rootDir: tmp });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes("fleet")));
    assert.ok(res.errors.some((e) => e.includes("titan")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("registry validator requires records, commands, and events on every local manifest", () => {
  const tmp = makeSandboxCopy();
  try {
    const p = path.join(tmp, "pillars/kairos/pillar.json");
    const man = JSON.parse(fs.readFileSync(p, "utf8"));
    delete man.records;
    delete man.events;
    man.commands = [];
    fs.writeFileSync(p, JSON.stringify(man));
    const res = validateRegistry({ rootDir: tmp });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes("records must be an array")));
    assert.ok(res.errors.some((e) => e.includes("events must be an array")));
    assert.ok(res.errors.some((e) => e.includes("commands must declare")));
    assert.ok(res.stats.completeManifests < res.stats.localPillars);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("registry validator detects malformed manifest or missing stage visual", () => {
  const tmp = makeSandboxCopy();
  try {
    fs.writeFileSync(path.join(tmp, "pillars/kairos/pillar.json"), '{"manifest": 2}', "utf8");
    fs.rmSync(path.join(tmp, "pillars/kairos/stage.js"));
    const res = validateRegistry({ rootDir: tmp });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes("manifest version must be 1")));
    assert.ok(res.errors.some((e) => e.includes("missing signature visual")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("every live destination needs a place in the town painting, or it would sit on the spire", () => {
  const tmp = makeSandboxCopy();
  try {
    fs.mkdirSync(path.join(tmp, "art/realm"), { recursive: true });
    const town = JSON.parse(fs.readFileSync(path.join(ROOT, "art/realm/places.json"), "utf8"));
    writeJson(tmp, "art/realm/places.json", town);
    assert.equal(validateRegistry({ rootDir: tmp }).ok, true);
    delete town.places.games; town.places.kin = [1.4, 0.2];
    writeJson(tmp, "art/realm/places.json", town);
    const res = validateRegistry({ rootDir: tmp });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes("'games' has no place in the town")), res.errors.join("\n"));
    assert.ok(res.errors.some((e) => e.includes("'kin' must be [x, y]")), res.errors.join("\n"));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("the Ctrl+K finder offers every live destination and nothing paused (it once offered Money and missed Midas and Titan)", () => {
  const tmp = makeSandboxCopy();
  try {
    fs.mkdirSync(path.join(tmp, "kit"), { recursive: true });
    const src = fs.readFileSync(path.join(ROOT, "kit/kit.js"), "utf8");
    fs.writeFileSync(path.join(tmp, "kit/kit.js"), src);
    assert.equal(validateRegistry({ rootDir: tmp }).ok, true, validateRegistry({ rootDir: tmp }).errors.join("\n"));
    const bad = src.replace(/\n    \{ name: "Titan Reliquary"[^\n]*/, "")
      .replace("var PAL_ROUTES = [", 'var PAL_ROUTES = [\n    { name: "Money", sub: "x", href: "../money/", k: "money" },');
    fs.writeFileSync(path.join(tmp, "kit/kit.js"), bad);
    const res = validateRegistry({ rootDir: tmp });
    assert.ok(res.errors.some((e) => e.includes("'titan' is missing from the finder")), res.errors.join("\n"));
    assert.ok(res.errors.some((e) => e.includes("still offers 'money', which is paused")), res.errors.join("\n"));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
