import test from "node:test";
import assert from "node:assert/strict";
import {createIntegrationHost,readScopedPlace} from "../../lab/integration/host.mjs";
import {connectRuntime} from "../../lab/transitions/adapter/runtime.mjs";
test("one host is authoritative, canonical weather only, no writes, lifecycle cleanup",async()=>{
 const now=Date.parse("2026-12-14T20:00:00Z");
 const map=new Map([["prom.deck.profile",JSON.stringify({data:{place:{lat:12,lon:34,label:"SYNTHETIC"}}})],["prom.deck.wx",JSON.stringify({lat:12,lon:34,at:now-1000,sampleTime:"2026-12-14T19:50",utcOffsetSeconds:0,now:{code:0},alerts:[{headline:"SYNTHETIC"}]})]]);
 const storage={getItem:k=>map.get(k)??null,setItem(){throw Error("unexpected write");}};
 const target=new EventTarget(),doc=new EventTarget(),audioFocus={muted:null,setMuted(v){this.muted=v;},acquire(){throw Error("unexpected audio");}};
 assert.deepEqual(readScopedPlace(storage),{lat:12,lon:34});
 const host=createIntegrationHost({target,doc,storage,now:()=>now,audioFocus,reducedMotion:true});
 try{
  assert.equal(host.runtime.world.snapshot().source,"actual");
  assert.equal(audioFocus.muted,true);
  assert.equal(host.runtime.world.snapshot().motionAllowed,false);
  host.setAccessibility({reducedMotion:false});
  assert.equal(host.runtime.world.snapshot().motionAllowed,true);
  host.setAccessibility({reducedMotion:true});
  assert.equal(host.runtime.world.snapshot().motionAllowed,false);
  const engine=host.runtime.interactions.engine;
  assert.equal(engine.saveScenePreference("hearth").persisted,false);
  assert.equal(JSON.stringify(host.runtime.world.snapshot()).includes("SYNTHETIC"),false);
  assert.throws(()=>createIntegrationHost({target,storage}),/already exists/);
  const grok=await connectRuntime({root:new URL("https://example.invalid/"),win:target,importer:()=>{throw Error("must not create second director");}});
  assert.deepEqual(grok.source,{world:"host",audio:"host"});
  assert.equal(grok.hooks.world.snapshot().source,"actual");
  assert.equal("controller" in target.PrometheusRuntime,false);
  map.set("prom.deck.wx",JSON.stringify({lat:12,lon:34,at:now-1000,observedAtMs:now-10000,now:{code:0}}));
  assert.equal(host.refresh().source,"fallback");assert.equal(grok.hooks.world.snapshot().source,"fallback");
  target.PK_ATMOSPHERE.setScene({preset:"night",intensity:0.5});
  assert.equal(grok.hooks.world.snapshot().source,"fallback");grok.dispose();
 }finally{host.dispose();}
 assert.equal(host.runtime.interactions.engine.isDisposed(),true);
 assert.equal(target.PrometheusRuntime,undefined);assert.equal(target.PK_ATMOSPHERE,undefined);
});
