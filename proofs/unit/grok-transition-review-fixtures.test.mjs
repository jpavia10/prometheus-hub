/* Regression fixtures for ChatGPT's review of PR #83 (Grok, 14 Dec 2026): stale async requests, destination validation,
   protected neutrality, malformed state and silent audio. Pure / fake-DOM only; the browser half is lab/transitions/test/review-fixtures.mjs. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { installAdapter, isJourneyId, sanitizeAtlasState, classify, decideOnLoad, descriptorPath, KEYS } from "../../lab/transitions/adapter/adapter.mjs";
import { connectRuntime, createShimAudioFocus, isSnapshotV1, atmosphereOf } from "../../lab/transitions/adapter/runtime.mjs";

const ROOT = "https://example.test/prometheus-hub/";
const HERE = ROOT + "lab/transitions/";
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), keys: () => [...m.keys()] }; };
const desc = (id) => JSON.parse(fs.readFileSync(new URL("../../lab/transitions/" + descriptorPath(id), import.meta.url), "utf8"));
const tick = () => new Promise((r) => setTimeout(r, 5));

function fixture({ href = ROOT + "lab/integration/", state = null, ss = mem() } = {}) {
  const L = new Map();
  const win = { location: { href }, sessionStorage: ss, localStorage: mem(), history: { state }, navigator: {},
    performance: { now: () => 10, timeOrigin: Date.now(), getEntriesByType: () => [{ type: "navigate" }] },
    addEventListener: (t, f) => { if (!L.has(t)) L.set(t, new Set()); L.get(t).add(f); }, removeEventListener: (t, f) => { L.get(t) && L.get(t).delete(f); },
    setTimeout, clearTimeout, requestAnimationFrame: (f) => setTimeout(f, 0), fire(t, e = {}) { for (const f of [...(L.get(t) || [])]) f(e); }, count: (t) => (L.get(t) ? L.get(t).size : 0) };
  win.localStorage.setItem("prometheus.atlas.firstFire.v2", "1");
  const doc = { title: "Test", addEventListener() {}, removeEventListener() {}, createElement: () => ({ style: {}, dataset: {}, setAttribute() {}, remove() {} }), body: { append() {} } };
  const gone = [], fetched = [], waits = new Map();
  const fetchImpl = (url) => { fetched.push(url); const id = url.split("/").pop().replace(".json", ""); return new Promise((res) => waits.set(id, () => res({ ok: true, json: () => desc(id) }))); };
  const player = { go: (d) => { gone.push(d.destination.pillar); return Promise.resolve({ ended: "complete", plan: { mode: "layered" } }); }, skip() {}, prefetch() {} };
  const h = installAdapter({ player, root: ROOT, hereHref: HERE, win, doc, fetchImpl });
  return { h, win, gone, fetched, waits, ss };
}

test("isJourneyId: only canonical, well-formed, unprotected atlas ids", () => {
  for (const ok of ["athenaeum", "kairos", "presence", "foundry"]) assert.ok(isJourneyId(ok), ok);
  for (const bad of ["titan", "midas", "money", "continuity", "../../etc", "kairos/../titan", "KAIROS", "sylade", "unknown", "", " kairos", "a".repeat(40), 42, null, undefined, {}, ["kairos"]]) assert.equal(isJourneyId(bad), false, String(bad));
  assert.throws(() => descriptorPath("../../secrets"));
  assert.equal(classify(ROOT + "pillars/not-a-place/", ROOT).kind, "other");
  assert.equal(classify(ROOT + "pillars/..%2Ftitan/", ROOT).kind, "other");
});
test("delayed descriptors resolving out of order: only the newest request mounts", async () => {
  const f = fixture();
  const a = f.h.debugPlay("athenaeum"), k = f.h.debugPlay("kairos");
  await tick(); f.waits.get("kairos")(); await tick(); f.waits.get("athenaeum")();
  assert.equal(await a, null, "superseded request returns null"); assert.ok(await k);
  assert.deepEqual(f.gone, ["kairos"]);
  assert.ok(f.h.events.some((e) => e.type === "superseded" && e.id === "athenaeum"));
});
for (const [name, act] of [["pagehide", (f) => f.win.fire("pagehide")], ["dispose", (f) => f.h.dispose()], ["skip", (f) => f.h.skip()], ["key during load", (f) => f.win.fire("keydown")], ["tap during load", (f) => f.win.fire("pointerdown")]]) {
  test("cancelled while loading (" + name + "): never mounts", async () => {
    const f = fixture(); const p = f.h.debugPlay("foundry"); await tick(); act(f); f.waits.get("foundry")();
    assert.equal(await p, null); assert.deepEqual(f.gone, []);
  });
}
test("cancel listeners are removed once loading settles (no listener growth)", async () => {
  const f = fixture(); const k0 = f.win.count("keydown");
  for (let i = 0; i < 5; i++) { const p = f.h.debugPlay("kairos"); await tick(); if (f.waits.has("kairos")) f.waits.get("kairos")(); await p; }
  assert.equal(f.win.count("keydown"), k0);
});
test("malformed and protected ids on the debug entry point: rejected, nothing fetched", async () => {
  const f = fixture();
  for (const id of ["../../etc/passwd", "titan", "midas", "money", "continuity", "TITAN", "unknown", 7, null]) assert.equal(await f.h.debugPlay(id), null);
  assert.equal(await f.h.debugPlay("kairos", "evil-kind"), null);
  assert.deepEqual(f.fetched, []); assert.deepEqual(f.gone, []);
});
test("return notes: protected, traversal, unknown and corrupt storage never load a descriptor", async () => {
  for (const raw of [{ from: "titan" }, { from: "midas" }, { from: "../../x" }, { from: "nope" }, { from: 5 }, "{corrupt", "null", "[]"]) {
    const ss = mem(); ss.setItem(KEYS.ret, typeof raw === "string" ? raw : JSON.stringify({ ...raw, t: Date.now() }));
    const f = fixture({ ss }); assert.equal(f.h.start(), null, JSON.stringify(raw)); await tick();
    assert.deepEqual(f.fetched, []); assert.deepEqual(f.gone, []);
  }
  assert.equal(decideOnLoad({ page: { kind: "hub" }, navType: "back_forward", last: { id: "midas" } }).play, null);
  assert.equal(decideOnLoad({ page: { kind: "pillar", id: "titan" }, navType: "navigate", pending: { id: "titan" } }).play, null);
});
test("a valid return note still plays (positive control)", async () => {
  const ss = mem(); ss.setItem(KEYS.ret, JSON.stringify({ from: "kairos", t: Date.now() }));
  const f = fixture({ ss }); const p = f.h.start(); await tick(); f.waits.get("kairos")(); await p;
  assert.deepEqual(f.gone, ["kairos"]);
});
test("corrupt history.state is never copied into a note", () => {
  assert.deepEqual(sanitizeAtlasState({ prometheusAtlas: 2, place: "agora", pillar: "kairos", entry: true }), { place: "agora", pillar: "kairos", entry: true });
  for (const s of [null, "x", 2, [], { prometheusAtlas: 1, place: "agora" }, { prometheusAtlas: 2, place: { x: 1 } }, { prometheusAtlas: 2, place: "agora", pillar: "../titan" }, { prometheusAtlas: 2, place: "<img>" }])
    assert.equal(sanitizeAtlasState(s), null, JSON.stringify(s));
  const evil = { prometheusAtlas: 2, get place() { throw new Error("boom"); } };
  assert.equal(sanitizeAtlasState(evil), null);
});
test("bad WorldSnapshot from the host: ignored, no throw", async () => {
  const win = { matchMedia: () => ({ matches: false }), navigator: {} };
  for (const snapshot of [() => ({ version: 9 }), () => "night", () => { throw new Error("x"); }, () => null, () => ({ version: 1, phase: 3 })]) {
    const rt = await connectRuntime({ root: ROOT, win: { ...win, PrometheusRuntime: { world: { snapshot, subscribe: () => () => {} } } }, importer: () => Promise.reject(new Error("404")) });
    assert.equal(rt.hooks.world.snapshot(), null); assert.equal(rt.atmosphere(), null);
  }
  assert.equal(isSnapshotV1({ version: 1, phase: "day", mode: "explore", tier: "high", muted: true }), true);
  assert.equal(atmosphereOf("x"), null);
});
test("missing shared audio coordination fails silent: shim lease is born muted", () => {
  const af = createShimAudioFocus(); let dir = null;
  const lease = af.acquire({ onUpdate: (d) => (dir = d) });
  assert.equal(af.isMuted(), true); assert.equal(dir.status, "muted"); assert.equal(lease.getDirective().gainMultiplier, 0);
});

test("Continuity route, pending/return/debug paths are neutral", async () => {
  assert.deepEqual(classify(ROOT+"pillars/continuity/",ROOT),{kind:"protected",id:"continuity"});
  assert.throws(()=>descriptorPath("continuity"));
  const ss=mem(); ss.setItem(KEYS.pending,JSON.stringify({id:"continuity",t:Date.now()}));
  ss.setItem(KEYS.ret,JSON.stringify({from:"kairos",t:Date.now()}));
  const f=fixture({href:ROOT+"pillars/continuity/",ss});
  assert.equal(f.h.start(),null); assert.equal(await f.h.debugPlay("kairos"),null);
  assert.deepEqual(f.fetched,[]);assert.deepEqual(f.gone,[]);assert.deepEqual(ss.keys(),[]);
  f.h.dispose();
});
test("a lock appearing during descriptor load cancels it; locked or unreadable storage cannot fetch",async()=>{
  const f=fixture();const p=f.h.debugPlay("foundry");await tick();
  f.win.localStorage.setItem("prometheus.lock.hash","SYNTHETIC");
  f.win.fire("storage");f.waits.get("foundry")();assert.equal(await p,null);
  const fetched=f.fetched.length;assert.equal(await f.h.debugPlay("kairos"),null);
  assert.equal(f.fetched.length,fetched);assert.deepEqual(f.gone,[]);
  f.win.localStorage.getItem=()=>{throw Error("storage unavailable");};
  assert.equal(await f.h.debugPlay("hearth"),null);assert.equal(f.fetched.length,fetched);
  f.h.dispose();
});
