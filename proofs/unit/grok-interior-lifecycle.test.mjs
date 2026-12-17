import test from "node:test";
import assert from "node:assert/strict";
import {createInteriorCoordinator,interiorUnlocked,previewAppId} from "../../lab/transitions/adapter/interior-lifecycle.mjs";
import {HEARTH} from "../../lab/transitions/hearth/home.mjs";
import {FOUNDRY} from "../../lab/transitions/foundry/workshop.mjs";
import {ATHENAEUM} from "../../lab/transitions/athenaeum/hall.mjs";
import fs from "node:fs";
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
test("lock policy denies visible lock, unavailable storage and unapproved session",()=>{
 let lock=false,hash=null,session=null;const doc={getElementById:()=>lock?{}:null};
 const win={localStorage:{getItem:()=>hash},sessionStorage:{getItem:()=>session}};
 assert.equal(interiorUnlocked(win,doc),true);hash="synthetic";assert.equal(interiorUnlocked(win,doc),false);
 session="1";assert.equal(interiorUnlocked(win,doc),true);lock=true;assert.equal(interiorUnlocked(win,doc),false);
 lock=false;win.localStorage.getItem=()=>{throw Error("denied")};assert.equal(interiorUnlocked(win,doc),false);
});
test("only approved current arrival can offer; protected and return paths do not import",async()=>{
 let loads=0;const c=createInteriorCoordinator({allowed:()=>true,loadRoom:async()=>{loads++;return ()=>({dispose(){}});}});
 for(const [kind,id] of [["arrival","continuity"],["return","hearth"],["arrival","titan"],["arrival","midas"]])
   assert.equal(await c.offer({kind,id,isCurrent:()=>true}),null);
 assert.equal(await c.offer({kind:"arrival",id:"hearth",isCurrent:()=>false}),null);assert.equal(loads,0);
 assert.ok(await c.offer({kind:"arrival",id:"hearth",isCurrent:()=>true}));assert.equal(loads,1);c.dispose();
});
test("lock then unlock cannot resurrect a pending interior import",async()=>{
 const d=deferred();let unlocked=true,mounts=0;const c=createInteriorCoordinator({allowed:()=>unlocked,loadRoom:()=>d.promise});
 const p=c.offer({kind:"arrival",id:"hearth",isCurrent:()=>true});unlocked=false;c.cancel();unlocked=true;
 d.resolve(()=>{mounts++;return {dispose(){}}});assert.equal(await p,null);assert.equal(mounts,0);c.dispose();
});
test("superseding arrivals, disposal and open guard invalidate stale room handles",async()=>{
 let dead=0,mayOpen;const a=deferred();const c=createInteriorCoordinator({allowed:()=>true,loadRoom:id=>id==="hearth"?a.promise:Promise.resolve(o=>{mayOpen=o.mayOpen;return {dispose(){dead++}}})});
 const old=c.offer({kind:"arrival",id:"hearth",isCurrent:()=>true});
 assert.ok(await c.offer({kind:"arrival",id:"foundry",isCurrent:()=>true}));assert.equal(mayOpen(),true);
 a.resolve(()=>{throw Error("stale factory invoked")});assert.equal(await old,null);
 c.dispose();assert.equal(dead,1);assert.equal(mayOpen(),false);assert.equal(c.room,null);
});
test("secret destinations keep their configured identity and real tab mapping",()=>{
 const calls=[];const doc={getElementById:id=>({click(){calls.push(id)}})};
 assert.equal(HEARTH.secret.id,"key");assert.equal(HEARTH.onRoom(HEARTH.secret.id,doc),true);
 assert.deepEqual(calls,["t-house"]);assert.equal(FOUNDRY.secret.id,"chest");assert.equal(ATHENAEUM.secret.id,"desk");
 const source=fs.readFileSync(new URL("../../lab/transitions/athenaeum/hall.mjs",import.meta.url),"utf8");
 assert.match(source,/"data-room": SECRET.id/);assert.match(source,/"aria-modal": "true"/);
});

test("actual-app preview allowlist excludes protected, arbitrary and malformed paths",()=>{
 for(const id of ["athenaeum","foundry","hearth"]){
   assert.equal(previewAppId("/prometheus-hub/pillars/"+id+"/","/prometheus-hub/"),id);
   assert.equal(previewAppId("/pillars/"+id+"/index.html","/"),id);
 }
 for(const path of ["/pillars/titan/","/pillars/midas/","/pillars/continuity/","/pillars/kin/","/pillars/hearth/other.html","/pillars/%68earth/","/else/pillars/hearth/","/pillars/hearth/../midas/"])
   assert.equal(previewAppId(path,"/"),null);
 assert.equal(previewAppId("/prometheus-hub2/pillars/hearth/","/prometheus-hub/"),null);
});


test("future offer preference does not revoke the current room, but blocks new offers and pending loads",async()=>{
 let pref=true,mayOpen;const c=createInteriorCoordinator({allowed:()=>true,preference:()=>pref,loadRoom:async()=>o=>{mayOpen=o.mayOpen;return{dispose(){}};}});
 assert.ok(await c.offer({kind:"arrival",id:"hearth",isCurrent:()=>true}));pref=false;assert.equal(mayOpen(),true);
 c.cancel();assert.equal(mayOpen(),false);assert.equal(await c.offer({kind:"arrival",id:"hearth",isCurrent:()=>true}),null);
 const d=deferred();pref=true;let mounts=0;const pending=createInteriorCoordinator({allowed:()=>true,preference:()=>pref,loadRoom:()=>d.promise});
 const p=pending.offer({kind:"arrival",id:"hearth",isCurrent:()=>true});pref=false;d.resolve(()=>{mounts++;return{dispose(){}}});assert.equal(await p,null);assert.equal(mounts,0);
 c.dispose();pending.dispose();
});
