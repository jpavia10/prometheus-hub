import test from "node:test";
import assert from "node:assert/strict";
import {createIntegrationHost} from "../../lab/integration/host.mjs";
import {getSceneProfile} from "../../city-atlas/atmosphere/catalog.mjs";
import {paintCloudBank,paintPrecipitationSheet} from "../../city-atlas/atmosphere/compositor.mjs";
import {createWorldDirector} from "../../kit/world-director.mjs";

const profile={...getSceneProfile("interior:mythos"),maxIntensity:.55,allowedEffects:["window","precipitation"]};
const cue={owner:"mythos",fictional:true,preset:"storm",intensity:.31};
const event=()=>new EventTarget();
const audioFocus={setMuted(){},acquire(){throw Error("Unexpected sound");}};

test("a partial fictional clock ignores city preview, zone and solar bands",()=>{
 const d=createWorldDirector({storage:null,solarBands:{sunriseHour:11,sunsetHour:22}});
 try{
  const c=d.controller;
  c.setPreferences({zone:"Pacific/Honolulu"},c.getPreferences().rev);
  c.setPreview({variant:"rain"});
  const s=c.setSceneContext({profile,fictionalInstantMs:Date.UTC(2000,0,1,6)});
  assert.deepEqual([s.source,s.zone,s.weather,s.phase,s.observedAtMs],["fictional","UTC","clear","dawn",null]);
  const next=c.setSceneContext({profile:null,fictionalInstantMs:null});
  assert.deepEqual([next.source,next.zone,next.weather],["artistic","Pacific/Honolulu","rain"]);
 }finally{d.dispose();}
});

test("registered story sky has no audio or save authority and only acts in its room",()=>{
 const target=event(),host=createIntegrationHost({target,storyRoom:true,audioFocus,reducedMotion:true});
 const port=target.PK_ATMOSPHERE;
 try{
  assert.equal(port.getCapabilities().available,false);
  assert.equal(port.setScene(cue),null);
  host.preview("dusk");
  host.setSceneProfile(profile,"snow");
  const caps=port.getCapabilities();
  assert.ok(caps.available&&Object.isFrozen(caps.presets));
  assert.deepEqual(caps.soundLayers,[]);assert.deepEqual(caps.stateMutations,[]);
  assert.equal(port.setAmbience,undefined);
  for(const [preset,phase,wx] of [
    ["dawn","dawn","clear"],["day","day","clear"],["dusk","dusk","clear"],
    ["night","night","clear"],["rain","dusk","rain"],["storm","night","rain"],["snow","day","snow"]
  ]){
    assert.ok(caps.presets.includes(preset));
    assert.ok(port.setScene({...cue,preset}).active);
    const s=host.runtime.world.snapshot();
    assert.deepEqual([s.phase,s.weather,s.motionAllowed,s.source],[phase,wx,false,"fictional"]);
    assert.ok(s.intensity<=cue.intensity);
  }
  port.setScene(cue);
  const before=host.runtime.world.snapshot();
  for(const value of [null,[],{}, {owner:"city"},{preset:"constructor"},{preset:"__proto__"},
      {preset:"unregistered"},{fictional:false},{intensity:NaN},{intensity:-1},{intensity:2}]){
    assert.equal(port.setScene(value&&Object.keys(value).length?{...cue,...value}:value),null);
  }
  port.release({owner:"city"});
  assert.deepEqual(host.runtime.world.snapshot(),before);
  port.release({owner:"mythos"});
  assert.equal(host.runtime.world.snapshot().weather,"snow");
  port.setScene(cue);
  const out=host.setSceneProfile(getSceneProfile("city"));
  assert.equal(out.variant,"dusk");
  assert.equal(port.setScene(cue),null);
  host.setSceneProfile(profile);
  assert.equal(port.getState().scene.active,false);
 }finally{host.dispose();}
 assert.equal(port.getCapabilities().available,false);
 assert.equal(port.setScene(cue),null);
 assert.equal(target.PK_ATMOSPHERE,undefined);
});

test("lock invalidates a retained story adapter until a fresh room entry",()=>{
 let allowed=true;
 const target=event(),host=createIntegrationHost({target,storyRoom:true,audioFocus,mayRead:()=>allowed});
 const port=target.PK_ATMOSPHERE;
 try{
  host.setSceneProfile(profile);port.setScene(cue);
  allowed=false;target.dispatchEvent(new Event("pk:lock"));
  assert.equal(port.getState(),null);assert.equal(port.setScene(cue),null);
  assert.equal(host.runtime.world.snapshot().intensity,0);
  allowed=true;host.refresh();
  assert.equal(port.getCapabilities().available,false);
  host.setSceneProfile(profile,"clear");
  assert.equal(host.runtime.world.snapshot().weather,"clear");
 }finally{host.dispose();}
});

test("story cloud texture is bounded, seeded and tiled once with an identical second half",()=>{
 function paint(limited,phase){
  const copies=[],c={canvas:{},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},
   putImageData(i,x,y){copies.push([i,x,y]);}};
  paintCloudBank(c,{seed:71,phase,variant:"rain",limited});
  assert.equal(copies.length,2);
  assert.equal(copies[0][0],copies[1][0]);
  assert.equal(copies[1][1],c.canvas.width/2);
  assert.equal(c.canvas.height,limited?72:144);
  assert.equal(c.canvas.width,limited?288:576);
  const rgba=copies[0][0].data;
  assert.ok(rgba[3]>0);assert.equal(rgba.at(-1),0);
  return rgba;
 }
 assert.deepEqual(paint(true,"night"),paint(true,"night"));
 assert.notDeepEqual(paint(false,"night"),paint(false,"dusk"));
});

test("the existing rain budget is distributed across the authored columns",()=>{
 const starts=[];
 const c={save(){},restore(){},translate(){},beginPath(){},moveTo(x){starts.push(x);},lineTo(){},stroke(){}};
 paintPrecipitationSheet(c,1774,887,{rainColumns:[[10,17],[470,555]],limited:true,seed:34});
 assert.equal(starts.length,150);
 assert.ok(starts.every(x=>x>=10&&x<=17||x>=470&&x<=555));
 assert.ok(starts.some(x=>x<=17)&&starts.some(x=>x>=470));
});
