import test from "node:test";import assert from "node:assert/strict";
import {KEY,PROJECT_KEY,latest,read,propose,writer} from "../../pillars/foundry/design-core.mjs";
const at="2026-12-14T20:00:00Z",p="p1";
const projects=[{id:p,title:"Synthetic build",stage:2},{id:"p2",title:"Other",stage:1}];
function fixture(){const m=new Map([[PROJECT_KEY,JSON.stringify(projects)]]),writes=[];let tail=Promise.resolve();const locks={request(k,o,f){const x=tail.then(f);tail=x.catch(()=>{});return x;}};const storage={getItem:k=>m.get(k)??null,setItem(k,v){writes.push(k);m.set(k,v);}};return {m,writes,locks,storage,w:writer(storage,locks)};}
const req=(rid,rev,patch={})=>({projectId:p,opId:"op-"+rid+"-"+rev,recordId:rid,kind:"requirement",prior:null,expectedRev:rev,at,changeReason:"Initial requirement",title:rid,requirement:"Meet the design objective",acceptance:"Check recorded evidence",type:"requirement",status:"active",dependsOn:[],...patch});
const dec=(rev,patch={})=>({projectId:p,opId:"decision-"+rev,recordId:"d1",kind:"decision",prior:null,expectedRev:rev,at,changeReason:"Review trade-off",refs:["r1","r2"],issue:"Conflicting constraints",choice:"Option A",alternative:"Option B",reason:"Compare evidence",status:"open",...patch});
async function put(f,c){return f.w.apply(f.w.read(),c);}
test("33-FOUNDRY-02: two requirements, conflict and explicit design revision preserve original history and project",async()=>{
 const f=fixture(),raw=f.m.get(PROJECT_KEY);
 assert.equal((await put(f,req("r1",0))).ok,true);assert.equal((await put(f,req("r2",1,{dependsOn:["r1"]}))).ok,true);
 assert.equal((await put(f,dec(2))).ok,true);
 const d=f.w.read().designs[0],old=JSON.stringify(d.events[2]);assert.equal(d.rev,3);
 assert.equal((await put(f,dec(3,{prior:"decision-2",choice:"Revised A",status:"resolved",reason:"Documented trade-off"}))).ok,true);
 const updated=f.w.read().designs[0],v=latest(updated.events);
 assert.equal(updated.rev,4);assert.equal(v.requirements.length,2);assert.equal(v.decisions[0].status,"resolved");assert.equal(JSON.stringify(updated.events[2]),old);assert.equal(v.decisions[0].alternative,"Option B");
 assert.equal(f.m.get(PROJECT_KEY),raw);assert.deepEqual(f.writes,[KEY,KEY,KEY,KEY]);
});
test("dependency cycles and dangling links are refused without erasing prior revisions",async()=>{
 const f=fixture();await put(f,req("r1",0));await put(f,req("r2",1,{dependsOn:["r1"]}));const raw=f.m.get(KEY);
 assert.equal((await put(f,req("r1",2,{prior:"op-r1-0",dependsOn:["r2"]}))).ok,false);
 assert.equal((await put(f,req("r1",2,{prior:"op-r1-0",status:"retired"}))).ok,false);
 assert.equal((await put(f,req("r3",2,{dependsOn:["missing"]}))).ok,false);assert.equal(f.m.get(KEY),raw);
});
test("replay identical event is a no-op; reuse or stale lineage refused",async()=>{
 const f=fixture(),cmd=req("r1",0);await put(f,cmd);
 assert.equal((await put(f,cmd)).replayed,true);assert.equal(f.writes.length,1);
 assert.equal((await put(f,{...cmd,title:"Changed"})).ok,false);assert.equal((await put(f,req("r1",1))).ok,false);
});
test("same snapshot competing writes, changed project and wrong revision fail closed",async()=>{
 const f=fixture(),s=f.w.read(),other=writer(f.storage,f.locks);
 const a=await Promise.all([f.w.apply(s,req("r1",0)),other.apply(s,req("r2",0))]);assert.deepEqual(a.map(x=>x.ok),[true,false]);assert.equal(a[1].code,"stale");
 const current=f.w.read();f.m.set(PROJECT_KEY,JSON.stringify([{...projects[0],stage:3},projects[1]]));assert.equal((await f.w.apply(current,req("r2",1))).code,"stale");
 assert.equal((await put(f,{...req("r2",1),projectId:"missing"})).ok,false);
});
test("damaged history held, wrong references refused, missing lock cannot write",async()=>{
 const f=fixture();assert.equal((await put(f,dec(0))).ok,false);await put(f,req("r1",0));const d=JSON.parse(f.m.get(KEY));d[0].events[0].prior="fabricated";f.m.set(KEY,JSON.stringify(d));assert.equal(read(f.storage).ok,false);
 assert.equal((await put(f,req("r2",1))).ok,false);assert.equal((await writer(f.storage,null).apply(f.w.read(),req("r2",1))).code,"lock-unavailable");assert.equal(f.writes.length,1);
});
