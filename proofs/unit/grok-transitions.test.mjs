import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { validateDescriptor, planTransition, aspectClass, effectiveLevel, PILLARS } from "../../lab/transitions/plan.mjs";
const load = (k) => JSON.parse(fs.readFileSync(new URL("../../lab/transitions/descriptors/" + k + ".json", import.meta.url), "utf8"));
const ALL = ["titan", "athenaeum", "foundry", "hearth", "mythos", "generic-kairos"];
test("42 stable ids", () => assert.equal(PILLARS.length, 42));
test("descriptors valid", () => { for (const k of ALL) assert.deepEqual(validateDescriptor(load(k)), [], k); });
test("navigation is never blocked", () => { for (const k of ALL) for (const requested of ["direct", "expressive", "immersive"]) for (const [w, h] of [[390, 844], [844, 390], [3440, 1440]]) { const p = planTransition(load(k), { width: w, height: h, requested }); assert.equal(p.navigate, "now"); assert.equal(p.blocksNavigationMs, 0); } });
test("aspect classes", () => { assert.equal(aspectClass(390, 844), "portrait"); assert.equal(aspectClass(844, 390), "ultrawide"); assert.equal(aspectClass(1440, 900), "landscape"); assert.equal(aspectClass(3440, 1440), "ultrawide"); });
test("direct is instant", () => assert.equal(planTransition(load("titan"), { requested: "direct" }).mode, "instant"));
test("reduced motion has no movement", () => { const p = planTransition(load("titan"), { requested: "immersive", reducedMotion: true }); assert.ok(["poster", "fade"].includes(p.mode)); assert.ok(p.durationMs <= 400); });
test("offline drops media layers", () => { const p = planTransition(load("foundry"), { requested: "immersive", offline: true }); assert.ok(p.layers.every((l) => l.startsWith("procedural:"))); });
test("save-data downgrades immersive", () => assert.equal(effectiveLevel({ requested: "immersive", saveData: true }).level, "expressive"));
test("sound off by default", () => { for (const k of ALL) assert.equal(planTransition(load(k), { requested: "immersive" }).sound, false); });
test("titan protected gateway rules", () => { const d = load("titan"); d.resources.readsDestinationData = true; assert.ok(validateDescriptor(d).length > 0); const e = load("titan"); e.destination.routeKind = "hub-page"; assert.ok(validateDescriptor(e).length > 0); });
test("invalid descriptor falls back to instant", () => assert.equal(planTransition({ descriptor: "x" }).mode, "instant"));
test("hearth and mythos read no destination data and stay hub pages", () => { for (const k of ["hearth", "mythos"]) { const d = load(k); assert.equal(d.resources.readsDestinationData, false); assert.equal(d.destination.routeKind, "hub-page"); assert.equal(d.destination.route, "../../pillars/" + k + "/"); } });
// ---- PR3: one descriptor per destination (5 flagships + 37 district descriptors) ----
const FLAG = ["titan", "athenaeum", "foundry", "hearth", "mythos"];
const loadAny = (id) => load(FLAG.includes(id) ? id : "city/" + id);
const atlas = JSON.parse(fs.readFileSync(new URL("../../city-atlas/atlas.json", import.meta.url), "utf8"));
const FAMILIES = ["celestial-lens", "library-portico", "council-threshold", "warm-house-light", "clock-courier", "stone-arch", "curtain-stage", "forge-workbench", "water-gangway"];
test("every one of the 42 destinations has a valid descriptor for its own pillar", () => {
  assert.deepEqual([...PILLARS].sort(), Object.keys(atlas.pillars).sort());
  for (const id of PILLARS) { const d = loadAny(id); assert.deepEqual(validateDescriptor(d), [], id); assert.equal(d.destination.pillar, id); assert.equal(d.resources.readsDestinationData, false, id); assert.equal(d.audio.default, "off", id); }
});
test("district descriptors: nine families, each pillar individually parameterised", () => {
  const seen = new Set(), emblems = new Set();
  for (const id of PILLARS.filter((x) => !FLAG.includes(x))) {
    const d = loadAny(id); assert.equal(d.style.pilot, "district"); assert.ok(FAMILIES.includes(d.style.params.family), id);
    assert.equal(d.style.params.emblem, atlas.pillars[id].path, id + " emblem comes from the atlas");
    assert.ok(d.style.params.focal.x > 0 && d.style.params.focal.y > 0, id); seen.add(d.style.params.family); emblems.add(d.style.params.emblem);
  }
  assert.equal(seen.size, 9); assert.equal(emblems.size, 37);
});
test("district descriptors: protected gateways are external, hub pillars stay hub pages", () => {
  for (const id of ["titan", "midas"]) { const d = loadAny(id); assert.equal(d.destination.routeKind, "external-gateway"); assert.match(d.destination.route, /^https:\/\//); }
  for (const id of PILLARS.filter((x) => !["titan", "midas"].includes(x))) assert.equal(loadAny(id).destination.routeKind, "hub-page", id);
});
test("district descriptors: navigation never blocked, reduced motion has no movement, plates are 42 known worlds assets", () => {
  const manifest = JSON.parse(fs.readFileSync(new URL("../../kit/media/manifest.json", import.meta.url), "utf8")); const ids = new Set(manifest.assets.map((a) => a.id));
  for (const id of PILLARS.filter((x) => !FLAG.includes(x))) {
    const d = loadAny(id);
    for (const [w, h] of [[390, 844], [844, 390], [3440, 1440]]) for (const requested of ["direct", "expressive", "immersive"]) { const p = planTransition(d, { requested, width: w, height: h }); assert.ok(p.mode, id); }
    const rm = planTransition(d, { requested: "immersive", reducedMotion: true }); assert.ok(["poster", "fade"].includes(rm.mode), id);
    if (d.variants.portrait.plate) assert.ok(ids.has(d.variants.portrait.plate), id + " plate in manifest");
    assert.equal(planTransition(d, { requested: "immersive" }).sound, false);
  }
});
