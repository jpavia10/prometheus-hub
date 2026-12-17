/* Unit tests for the transition integration adapter and runtime-contract adapter (Grok, 14 Dec 2026). Pure functions only. */
import test from "node:test";
import assert from "node:assert/strict";
import { classify, descriptorPath, takeNote, putNote, noteReferenceTime, decorate, decideOnLoad, genericDescriptor, LATE_MS, KEYS } from "../../lab/transitions/adapter/adapter.mjs";
import { validateDescriptor, planTransition } from "../../lab/transitions/plan.mjs";
import fs from "node:fs";

const ROOT = "https://example.test/prometheus-hub/";
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const load = (p) => JSON.parse(fs.readFileSync(new URL("../../lab/transitions/" + p, import.meta.url), "utf8"));

test("classify: app pages, hub pages, aliases, protected and foreign URLs", () => {
  assert.deepEqual(classify(ROOT + "pillars/kairos/", ROOT), { kind: "pillar", id: "kairos" });
  assert.deepEqual(classify(ROOT + "pillars/kairos/index.html", ROOT), { kind: "pillar", id: "kairos" });
  assert.deepEqual(classify(ROOT + "pillars/sylade/", ROOT), { kind: "pillar", id: "presence" });
  assert.deepEqual(classify(ROOT, ROOT), { kind: "hub" });
  assert.deepEqual(classify(ROOT + "index.html", ROOT), { kind: "hub" });
  assert.deepEqual(classify(ROOT + "lab/integration/", ROOT), { kind: "hub" });
  assert.deepEqual(classify("../../", ROOT, ROOT + "pillars/kairos/"), { kind: "hub" });
  assert.equal(classify("https://jpavia10.github.io/titan-reliquary/", ROOT).kind, "protected");
  assert.equal(classify("https://jpavia10.github.io/midas-ledger/", ROOT).id, "midas");
  assert.equal(classify(ROOT + "pillars/money/", ROOT).kind, "protected");
  assert.equal(classify(ROOT + "pillars/titan/", ROOT).kind, "protected");
  assert.equal(classify("https://elsewhere.test/pillars/kairos/", ROOT).kind, "other");
  assert.equal(classify(ROOT + "legacy.html", ROOT).kind, "other");
  assert.equal(classify("not a url ::", "nope").kind, "other");
});
test("descriptor paths: flagships own a file, the rest live under city/, and every one on disk is valid", () => {
  assert.equal(descriptorPath("hearth"), "descriptors/hearth.json");
  assert.equal(descriptorPath("kairos"), "descriptors/city/kairos.json");
  for (const id of ["athenaeum", "foundry", "hearth", "mythos", "kairos", "presence", "odyssey"]) assert.deepEqual(validateDescriptor(load(descriptorPath(id))), [], id);
});
test("notes: fresh, stale, mismatched and malformed", () => {
  const s = mem(); putNote(s, KEYS.pending, { id: "kairos" }, 1000);
  assert.equal(takeNote(s, KEYS.pending, 2000, "kairos").id, "kairos");
  assert.equal(takeNote(s, KEYS.pending, 2000, "kairos"), null, "consumed once");
  putNote(s, KEYS.pending, { id: "kairos" }, 1000); assert.equal(takeNote(s, KEYS.pending, 20000, "kairos"), null, "stale");
  putNote(s, KEYS.pending, { id: "polis" }, 1000); assert.equal(takeNote(s, KEYS.pending, 1500, "kairos"), null, "other destination");
  s.setItem(KEYS.pending, "{oops"); assert.equal(takeNote(s, KEYS.pending, 1500), null);
});
test("decideOnLoad: arrival, return, direct, history, reload, late, lock and First Fire", () => {
  const app = { kind: "pillar", id: "kairos" }, hub = { kind: "hub" };
  assert.equal(decideOnLoad({ page: app, navType: "navigate", pending: { id: "kairos" } }).play, "arrival");
  assert.equal(decideOnLoad({ page: app, navType: "navigate", pending: null }).play, null);
  assert.equal(decideOnLoad({ page: app, navType: "back_forward", pending: { id: "kairos" } }).play, null);
  assert.equal(decideOnLoad({ page: app, navType: "reload", pending: { id: "kairos" } }).play, null);
  assert.match(decideOnLoad({ page: app, navType: "navigate", pending: { id: "kairos" }, sinceNavStartMs: LATE_MS + 1 }).why, /^late/);
  assert.equal(decideOnLoad({ page: app, navType: "navigate", pending: { id: "kairos" }, locked: true }).play, null);
  assert.deepEqual(decideOnLoad({ page: hub, navType: "navigate", ret: { from: "kairos" } }).play, "return");
  assert.equal(decideOnLoad({ page: hub, navType: "back_forward", last: { id: "kairos" } }).via, "history");
  assert.equal(decideOnLoad({ page: hub, navType: "navigate", last: { id: "kairos" } }).play, null, "a typed Hub URL is direct");
  assert.equal(decideOnLoad({ page: hub, navType: "navigate", ret: { from: "kairos" }, firstFire: true }).play, null);
});
test("decorate: forward keeps the descriptor valid and paced; return is procedural, valid and capped", () => {
  for (const id of ["athenaeum", "foundry", "hearth", "mythos", "kairos", "forge"]) {
    const d = load(descriptorPath(id));
    const f = decorate(d, { direction: "forward", atmosphere: { pace: 0.75, variant: "night" } });
    assert.deepEqual(validateDescriptor(f), [], id + " forward");
    assert.equal(f.style.direction, "forward"); assert.equal(f.style.atmosphere.variant, "night");
    assert.ok(f.levels.expressive.durationMs <= d.levels.expressive.durationMs);
    const r = decorate(d, { direction: "return", rootRoute: "../../" });
    assert.deepEqual(validateDescriptor(r), [], id + " return");
    assert.equal(r.destination.scene, "city"); assert.equal(r.style.direction, "return");
    assert.ok(r.levels.expressive.durationMs <= 650 && r.levels.immersive.durationMs <= 900);
    for (const l of ["expressive", "immersive"]) for (const x of r.levels[l].layers) assert.ok(/^(procedural|css):/.test(x), id + " return has no media layer");
    const p = planTransition(r, { width: 1440, height: 900, requested: "immersive" });
    assert.equal(p.navigate, "now"); assert.equal(p.blocksNavigationMs, 0); assert.ok(!p.layers.includes("video"));
    assert.deepEqual(d, load(descriptorPath(id)), "never mutates");
  }
  assert.deepEqual(validateDescriptor(genericDescriptor("kairos", "Kairos | Prometheus")), []);
});


test("return note freshness uses new navigation start, but BFCache uses current wall time", () => {
  const s = mem(), departure = 10000, navStart = 10100, slowLoad = 20100;
  putNote(s, KEYS.last, { id: "hearth" }, departure);
  const last = takeNote(s, KEYS.last, noteReferenceTime(slowLoad, navStart));
  assert.equal(last.id, "hearth");
  assert.equal(decideOnLoad({ page: { kind: "hub" }, navType: "back_forward", last }).play, "return");
  putNote(s, KEYS.last, { id: "hearth" }, departure);
  assert.equal(takeNote(s, KEYS.last, noteReferenceTime(slowLoad, navStart, true)), null, "restored document rejects stale note");
  putNote(s, KEYS.ret, { from: "hearth" }, departure);
  assert.equal(takeNote(s, KEYS.ret, noteReferenceTime(26000, 19000)), null, "stale at navigation start is still rejected");
  assert.equal(noteReferenceTime(slowLoad, NaN), slowLoad);
  assert.equal(noteReferenceTime(slowLoad, slowLoad + 3000), slowLoad);
});
