/* Unit tests for the runtime-contract adapter (Grok, 14 Dec 2026): WorldSnapshotV1 + audio focus, provisional. */
import test from "node:test";
import assert from "node:assert/strict";
import { atmosphereOf, createShimReader, createShimAudioFocus, connectRuntime, CONTRACT } from "../../lab/transitions/adapter/runtime.mjs";
const ROOT = "https://example.test/prometheus-hub/";
test("runtime contract: atmosphere from a WorldSnapshotV1, shim shape, pass-through lease", async () => {
  assert.equal(atmosphereOf(null), null); assert.equal(atmosphereOf({ version: 2 }), null);
  const a = atmosphereOf({ version: 1, phase: "night", variant: "rain", weather: "rain", mode: "work", tier: "low", intensity: 0.5, source: "actual" });
  assert.equal(a.variant, "rain"); assert.equal(a.pace, 0.75); assert.match(a.tint, /^rgba\(60,82,112,0\.080\)$/);
  const s = createShimReader({ win: null, now: () => Date.UTC(2026, 11, 14, 20) }).snapshot();
  for (const k of ["version", "phase", "season", "weather", "source", "variant", "mode", "motionAllowed", "tier", "ambience", "intensity", "muted", "effectIds", "seedDay", "atmosphere"]) assert.ok(k in s, k);
  assert.equal(s.version, 1); assert.equal(s.source, "fallback"); assert.ok(Object.isFrozen(s));
  const af = createShimAudioFocus(); let dir = null; const lease = af.acquire({ ownerId: "t", focusClass: "cinematic", onUpdate: (d) => (dir = d) });
  assert.equal(dir.status, "muted"); lease.release();
  const win = { matchMedia: () => ({ matches: false }), navigator: {} };
  const rt = await connectRuntime({ root: ROOT, win, importer: () => Promise.reject(new Error("404")) });
  assert.deepEqual(rt.source, { world: "shim", audio: "shim" }); assert.equal(rt.hooks.world.snapshot().version, 1);
  const host = await connectRuntime({ root: ROOT, win: { ...win, PrometheusRuntime: { world: { snapshot: () => ({ version: 1, variant: "dusk", phase: "dusk", mode: "explore", tier: "high", muted: true, intensity: 1 }), subscribe: () => () => {} }, audioFocus: af } }, importer: () => { throw new Error("must not import"); } });
  assert.deepEqual(host.source, { world: "host", audio: "host" }); assert.equal(host.atmosphere().variant, "dusk");
  assert.equal(CONTRACT.audioClass, "cinematic");
});


test("partial host and isolated candidate do not construct fallback directors",async()=>{
 let imports=0;
 const importer=async()=>{imports++;throw new Error("must not import");};
 const world=createShimReader({win:null});
 const partial=await connectRuntime({root:ROOT,win:{PrometheusRuntime:{world}},importer});
 assert.deepEqual(partial.source,{world:"host",audio:"shim"});assert.equal(partial.hooks.audioFocus.isMuted(),true);
 const isolated=await connectRuntime({root:ROOT,win:{},importer,allowModules:false});
 assert.deepEqual(isolated.source,{world:"shim",audio:"shim"});assert.equal(imports,0);
});

test("standalone fallback is storage-free and a late host wins before director creation",async()=>{
 const world=createShimReader({win:null}),audioFocus=createShimAudioFocus();
 let creates=0,options;
 const wd={createWorldDirector(o){creates++;options=o;return{createSceneReader:()=>world,dispose(){}};}};
 const af={getSharedAudioFocus:()=>audioFocus};
 const win={};
 const importer=async url=>url.includes("world-director")?wd:af;
 const standalone=await connectRuntime({root:ROOT,win,importer});
 assert.deepEqual(standalone.source,{world:"carbon",audio:"carbon"});assert.equal(options.storage,null);standalone.dispose();
 const late=await connectRuntime({root:ROOT,win,importer:async url=>{win.PrometheusRuntime={world,audioFocus};return importer(url);}});
 assert.deepEqual(late.source,{world:"host",audio:"host"});assert.equal(creates,1);late.dispose();
});


test("room atmosphere follows host notifications; release and runtime disposal stop delivery",async()=>{
 const listeners=new Set();let snapshot={version:1,phase:"day",variant:"day",weather:"clear",mode:"explore",tier:"high",muted:true,motionAllowed:true};
 const world={snapshot:()=>snapshot,subscribe(fn){listeners.add(fn);fn(snapshot);return()=>listeners.delete(fn);}};
 const rt=await connectRuntime({root:ROOT,win:{PrometheusRuntime:{world}},allowModules:false});
 const seen=[];const stop=rt.subscribeAtmosphere(s=>seen.push(s));
 assert.equal(listeners.size,1);assert.equal(seen.at(-1).variant,"day");
 snapshot={...snapshot,variant:"rain",weather:"rain",tier:"still",motionAllowed:false};for(const f of listeners)f(snapshot);
 assert.equal(seen.at(-1).weather,"rain");assert.equal(seen.at(-1).motionAllowed,false);
 stop();stop();assert.equal(listeners.size,0);
 const again=rt.subscribeAtmosphere(s=>seen.push(s));assert.equal(listeners.size,1);rt.dispose();assert.equal(listeners.size,0);again();
 const count=seen.length;rt.subscribeAtmosphere(s=>seen.push(s));assert.equal(seen.length,count);
});
