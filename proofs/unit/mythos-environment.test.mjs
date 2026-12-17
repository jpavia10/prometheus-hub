/* Mythos fictional environment: the table hands Carbon only the invented world's own scene, marked as Mythos's, and
   gives the shared atmosphere back when the scene ends or the player leaves the table, so Prometheus returns to its
   real-world context. Real weather never reaches the world. Runs table-stage.js against a stand-in page and a
   stand-in Carbon that records every call. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const STAGE = readFileSync(new URL("../../pillars/mythos/table-stage.js", import.meta.url), "utf8");
const APP = readFileSync(new URL("../../pillars/mythos/app.js", import.meta.url), "utf8");
const T0 = "2026-12-15T09:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

function page({ carbon = true, release = true } = {}) {
  const calls = [], listeners = {};
  const on = (t, f) => { (listeners[t] = listeners[t] || []).push(f); };
  const props = {};
  const root = { dataset: {}, style: { setProperty: (k, v) => { props[k] = v; }, removeProperty: (k) => { delete props[k]; } },
    classList: { toggle() {}, add() {}, remove() {} }, querySelector: () => null, querySelectorAll: () => [], isConnected: true, offsetParent: {} };
  const win = { matchMedia: () => ({ matches: true }), addEventListener: on, innerHeight: 800, devicePixelRatio: 1 };
  if (carbon) {
    win.PK_ATMOSPHERE = { setScene: (a) => calls.push(["setScene", a]), setAmbience: (a) => calls.push(["setAmbience", a]) };
    if (release) win.PK_ATMOSPHERE.release = (a) => calls.push(["release", a]);
  }
  /* any attempt to read real weather, place or the network would throw here */
  const trap = new Proxy({}, { get: (_, k) => { throw new Error(`the stage read navigator.${String(k)}`); } });
  const doc = { addEventListener: on, hidden: false };
  new Function("window", "document", "navigator", "fetch", "performance", "requestAnimationFrame", STAGE)(win, doc, trap, () => { throw new Error("fetch"); }, { now: () => 0 }, () => 0);
  win.MYTHOS_STAGE.attach(root);
  return { stage: win.MYTHOS_STAGE, calls, fire: (t) => (listeners[t] || []).forEach((f) => f()), root };
}
function world() {
  tick = 0;
  let w = M.createWorld({ id: "w-env", name: "Ash Reach", seed: 4, now: T0, fields: [{ label: "Ember", type: "int", min: 0, max: 5, default: 2 }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  d({ op: "addPlace", item: { id: "p-vent", name: "Vent Field", text: "Hot ground." } });
  d({ op: "addPlace", item: { id: "p-cool", name: "Cool Hollow", text: "Still air.", links: ["Vent Field"] } });
  d({ op: "setPresentation", cues: [
    { when: "at Vent Field", cue: "atmosphere.scene", params: { preset: "ashfall", intensity: 0.8 } },
    { when: "at Vent Field", cue: "weather", params: { kind: "ash", strength: 0.7 } },
    { when: "always", cue: "sound.ambience", params: { bed: "wind", level: 0.4 } }] });
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Vent Field"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}
const cuesFor = (w) => M.present(w, null, REG, { providers: ["carbon", "carbon-audio"] }).cues;

test("Carbon gets only the world's own scene, marked fictional and Mythos's", () => {
  const p = page(), w = world();
  p.stage.play(cuesFor(w));
  assert.deepEqual(p.calls.find((c) => c[0] === "setScene")[1], { preset: "ashfall", intensity: 0.8, owner: "mythos", fictional: true });
  assert.deepEqual(p.calls.find((c) => c[0] === "setAmbience")[1], { bed: "wind", level: 0.4, owner: "mythos" });
  assert.equal(p.root.dataset.weather, "ash", "the table's own weather is the world's");
  assert.equal(p.stage.weather.kind, "ash");
});

test("when the world's scene ends, the shared atmosphere is handed back", () => {
  const p = page();
  let w = world();
  p.stage.play(cuesFor(w));
  const r = M.commit(w, w.rev, M.step(w, "go to Cool Hollow"), { now: now() });
  assert.ok(r.ok, r.error); w = r.world;
  p.calls.length = 0;
  p.stage.play(cuesFor(w));
  assert.deepEqual(p.calls, [["release", { owner: "mythos" }]]);
  assert.equal(p.stage.weather.kind, "none");
});

test("leaving the table gives Prometheus its own context back; returning restores the world's", () => {
  const p = page(), w = world();
  p.stage.play(cuesFor(w));
  p.calls.length = 0;
  p.stage.release();
  assert.deepEqual(p.calls, [["setAmbience", { bed: "silence", level: 0, owner: "mythos" }], ["release", { owner: "mythos" }]]);
  assert.equal(p.stage.away, true);
  assert.equal(p.stage.weather.kind, "none");
  /* while away, nothing more is sent, even if the table redraws */
  p.calls.length = 0;
  p.stage.play(cuesFor(w));
  assert.deepEqual(p.calls, []);
  p.stage.resume();
  assert.deepEqual(p.calls.map((c) => c[0]).sort(), ["setAmbience", "setScene"]);
  assert.equal(p.stage.weather.kind, "ash");
  /* the browser tab going away hands it back too */
  p.calls.length = 0;
  p.fire("pagehide");
  assert.ok(p.calls.some((c) => c[0] === "release"));
  /* the pillar's tab switch calls release on leaving the table and resume on returning */
  assert.ok(/was === "table" && next !== "table"\) window\.MYTHOS_STAGE\.release\(\)/.test(APP) && /window\.MYTHOS_STAGE\.resume\(\)/.test(APP));
});

test("without a release call or without Carbon at all, the stage still runs and sends nothing it doesn't own", () => {
  const a = page({ release: false }), w = world();
  a.stage.play(cuesFor(w));
  a.stage.release();
  assert.ok(a.calls.every((c) => c[1].owner === "mythos"));
  const b = page({ carbon: false });
  const own = M.present(w, null, REG).cues, wx = own.find((c) => c.id === "weather");
  b.stage.play(own);
  b.stage.release(); b.stage.resume();
  assert.equal(b.stage.weather.kind, wx.params.kind, "the table's own weather stands in for Carbon's scene");
});

test("the world's environment never comes from outside it", () => {
  const w = world(), before = M.digest(w);
  /* present() reads only the world: the same world gives the same scene whatever the real sky is doing */
  const a = JSON.stringify(cuesFor(w));
  globalThis.REAL_WEATHER = { kind: "rain" };
  assert.equal(JSON.stringify(cuesFor(w)), a);
  delete globalThis.REAL_WEATHER;
  assert.equal(M.digest(w), before);
  assert.ok(!/geolocation|open-meteo|api\.weather|fetch\(/.test(STAGE + readFileSync(new URL("../../pillars/mythos/table-engine.js", import.meta.url), "utf8")));
  assert.equal(M.manifest(w, REG).environment.fictional, true);
});
