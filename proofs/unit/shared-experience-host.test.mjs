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

test("locked preview does not read location or weather; unlocking qualifies and relocking clears",()=>{
 const now=Date.parse("2026-12-14T20:00:00Z"),target=new EventTarget(),reads=[];
 let unlocked=false;
 const storage={getItem(k){reads.push(k);if(k==="prom.deck.profile")return JSON.stringify({data:{place:{lat:12,lon:34}}});if(k==="prom.deck.wx")return JSON.stringify({lat:12,lon:34,at:now,sampleTime:"2026-12-14T19:50",utcOffsetSeconds:0,now:{code:0}});return null;}};
 const audioFocus={setMuted(){},acquire(){}};
 const host=createIntegrationHost({target,storage,now:()=>now,mayRead:()=>unlocked,audioFocus});
 try{
  assert.deepEqual(reads,[]);assert.equal(host.runtime.world.snapshot().mode,"scene-free");assert.equal(host.runtime.world.snapshot().source,"fallback");
  unlocked=true;host.refresh();assert.equal(host.runtime.world.snapshot().source,"actual");
  unlocked=false;reads.length=0;host.refresh();assert.deepEqual(reads,[]);assert.equal(host.runtime.world.snapshot().source,"fallback");assert.equal(host.runtime.world.snapshot().mode,"scene-free");
 }finally{host.dispose();}
});


test("host relocks on cross-tab storage and local lock events without private reads or override",()=>{
 const now=Date.parse("2026-12-14T20:00:00Z"),target=new EventTarget(),reads=[],mutes=[];
 let unlocked=true;
 const storage={getItem(k){reads.push(k);if(k==="prom.deck.profile")return JSON.stringify({data:{place:{lat:12,lon:34}}});if(k==="prom.deck.wx")return JSON.stringify({lat:12,lon:34,at:now,sampleTime:"2026-12-14T19:50",utcOffsetSeconds:0,now:{code:0}});return null;}};
 const host=createIntegrationHost({target,storage,now:()=>now,mayRead:()=>unlocked,audioFocus:{setMuted(v){mutes.push(v);},acquire(){}}});
 try{
  assert.equal(host.runtime.world.snapshot().source,"actual");
  unlocked=false;reads.length=0;mutes.length=0;
  const change=new Event("storage");Object.defineProperty(change,"key",{value:"prometheus.lock.hash"});target.dispatchEvent(change);
  assert.deepEqual(reads,[]);assert.equal(mutes.at(-1),true);
  assert.equal(host.runtime.world.snapshot().mode,"scene-free");assert.equal(host.runtime.world.snapshot().source,"fallback");
  host.setAccessibility({locked:false,reducedMotion:false});assert.equal(host.runtime.world.snapshot().mode,"scene-free");
  unlocked=true;target.dispatchEvent(new Event("pk:lock"));assert.equal(host.runtime.world.snapshot().source,"actual");
  unlocked=false;reads.length=0;target.dispatchEvent(new Event("pk:lock"));assert.deepEqual(reads,[]);
  assert.equal(host.runtime.world.snapshot().source,"fallback");
 }finally{host.dispose();}
 assert.equal(mutes.at(-1),true);reads.length=0;target.dispatchEvent(new Event("pk:lock"));assert.deepEqual(reads,[]);
});
