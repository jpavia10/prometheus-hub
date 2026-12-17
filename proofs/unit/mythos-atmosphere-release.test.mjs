import test from "node:test";
import assert from "node:assert/strict";
import {createMythosAtmosphereAdapter} from "../../kit/prometheus-runtime.mjs";
const snapshot = Object.freeze({mode:"explore",ambience:"immersive",motionAllowed:true,tier:"high",muted:false,weather:"rain",phase:"day"});
function fixture(){
 const audio=[],scenes=[];
 const a=createMythosAtmosphereAdapter({reader:{snapshot:()=>snapshot,subscribe:()=>()=>{}},
   ambience:{setFictionalAmbience:b=>audio.push(b)},onSceneChange:s=>scenes.push(s)});
 return {a,audio,scenes};
}
test("Mythos release removes visual scene without stopping independently retained ambience",()=>{
 const {a,audio}=fixture();
 a.setScene({preset:"night-sea",intensity:.8,owner:"mythos",fictional:true});
 a.setAmbience({bed:"sea",level:.5,owner:"mythos"});
 assert.equal(a.getState().scene.active,true);
 a.release({owner:"mythos"});
 assert.equal(a.getState().scene.active,false);
 assert.equal(a.getState().scene.intensity,0);
 assert.equal(a.getState().ambience.active,true);
 assert.equal(audio.length,1);
});
test("foreign release is a no-op, repeated valid release is idempotent",()=>{
 const {a,scenes}=fixture();
 a.setScene({preset:"night",intensity:.8});
 const scene=a.getState().scene;
 assert.equal(a.release({owner:"other"}),scene);
 assert.equal(a.getState().scene,scene);
 a.release({owner:"mythos"});const n=scenes.length;
 a.release({owner:"mythos"});assert.equal(scenes.length,n);
});
test("full table exit silence then release; resume reapplies; explicit clear stays compatible",()=>{
 const {a,audio}=fixture();
 const play=()=>{a.setScene({preset:"night-sea",intensity:.8});a.setAmbience({bed:"sea",level:.5,owner:"mythos"});};
 play();a.setAmbience({bed:"silence",level:0,owner:"mythos"});a.release({owner:"mythos"});
 assert.equal(a.getState().scene.active,false);assert.equal(a.getState().ambience.active,false);
 assert.equal(audio.at(-1).bed,"silence");
 play();assert.equal(a.getState().scene.active,true);assert.equal(a.getState().ambience.active,true);
 a.clearFictional();assert.equal(a.getState().scene.active,false);assert.equal(a.getState().ambience.active,false);
 assert.equal(snapshot.phase,"day");assert.equal(snapshot.weather,"rain");
});
