import test from "node:test";
import assert from "node:assert/strict";
import {PLAN_KEY,ITEM_KEY,STOCK_KEY,writer,readState,project,propose} from "../../pillars/bastion/reserve-core.mjs";
const now=Date.parse("2026-12-14T20:00:00Z"),at="2026-12-14T12:00:00Z";
const items=[{id:"i1",name:"Water supply",qty:100,category:"water"},{id:"i2",name:"Car water",qty:1}];
const stock=[{id:"s1",name:"Water",unit:"gallon",onHand:8,source:"owner-observation",observedAt:at}];
const plan={id:"p1",itemId:"i1",stockId:"s1",target:3,unit:"gallon",reviewedAt:at,maxAgeDays:30,archived:false};
function fixture(plans=[plan],it=items,st=stock){
 const map=new Map([[PLAN_KEY,JSON.stringify(plans)],[ITEM_KEY,JSON.stringify(it)],[STOCK_KEY,JSON.stringify(st)]]);const writes=[];
 const storage={getItem:k=>map.get(k)??null,setItem(k,v){writes.push(k);map.set(k,v);}};
 let tail=Promise.resolve();const locks={request(k,o,f){const p=tail.then(f);tail=p.catch(()=>{});return p;}};
 return {storage,map,writes,locks,w:writer(storage,locks)};
}
test("15-BASTION-02: eight physical, target three, projected five; legacy item qty not added",()=>{
 const f=fixture(),v=project(f.w.read(),now);assert.equal(v.groups.length,1);assert.equal(v.groups[0].physical,8);assert.equal(v.groups[0].target,3);assert.equal(v.groups[0].remaining,5);assert.equal(v.groups[0].shortfall,0);assert.equal(f.writes.length,0);
 f.map.set(STOCK_KEY,JSON.stringify([{...stock[0],onHand:6}]));assert.equal(project(f.w.read(),now).groups[0].remaining,3);
});
test("two requirements share one stock balance and cannot overstate available quantity",()=>{
 const f=fixture([plan,{...plan,id:"p2",itemId:"i2",target:7}]);const g=project(f.w.read(),now).groups[0];assert.equal(g.physical,8);assert.equal(g.target,10);assert.equal(g.remaining,0);assert.equal(g.shortfall,2);
});
test("unknown count, stale or future observation, wrong unit, archived, missing and journaled stock never certify a balance",()=>{
 for(const x of [{onHand:null},{observedAt:"2025-12-14T12:00:00Z"},{observedAt:"2027-12-14T12:00:00Z"},{unit:"liter"},{archived:true},{procurement:{}},{source:"legacy"}]){
  const f=fixture([plan],items,[{...stock[0],...x}]);const v=project(f.w.read(),now);assert.equal(v.unresolved.length,1);assert.equal(v.groups.some(g=>g.known),false);
 }
 const f=fixture([plan],items,[]);assert.equal(project(f.w.read(),now).unresolved.length,1);
 const g=fixture([plan],[],stock);assert.equal(project(g.w.read(),now).groups[0].known,false);
});
test("owner mapping, archive and restore only write requirement records, never stock or legacy item data",async()=>{
 const f=fixture([]);const raw=f.map.get(STOCK_KEY),original=f.map.get(ITEM_KEY);
 assert.equal((await f.w.apply(f.w.read(),{...plan,kind:"save"})).ok,true);
 assert.equal((await f.w.apply(f.w.read(),{...plan,id:"p2",kind:"save"})).ok,false);
 const row=f.w.read().plans[0];assert.equal((await f.w.apply(f.w.read(),{kind:"archive",id:row.id,expectedRow:JSON.stringify(row)})).ok,true);
 const archived=f.w.read().plans[0];assert.equal(archived.archived,true);
 assert.equal((await f.w.apply(f.w.read(),{kind:"restore",id:row.id,expectedRow:JSON.stringify(archived)})).ok,true);
 assert.deepEqual(f.writes,[PLAN_KEY,PLAN_KEY,PLAN_KEY]);assert.equal(f.map.get(STOCK_KEY),raw);assert.equal(f.map.get(ITEM_KEY),original);
});
test("stale sources and competing plan writers refuse without data loss",async()=>{
 const f=fixture([]);const snapshot=f.w.read();f.map.set(STOCK_KEY,JSON.stringify([{...stock[0],onHand:4}]));assert.equal((await f.w.apply(snapshot,{...plan,kind:"save"})).code,"stale");assert.equal(f.writes.length,0);
 const s=f.w.read(),other=writer(f.storage,f.locks);const r=await Promise.all([f.w.apply(s,{...plan,kind:"save"}),other.apply(s,{...plan,id:"p2",itemId:"i2",kind:"save"})]);assert.deepEqual(r.map(x=>x.ok),[true,false]);assert.equal(r[1].code,"stale");
});
test("damaged lists, conflicting active mappings and unavailable lock refuse",async()=>{
 const f=fixture([plan,{...plan,id:"p2"}]);assert.equal(f.w.read().ok,false);assert.equal((await f.w.apply(f.w.read(),{...plan,kind:"save"})).ok,false);
 const g=fixture([]);assert.equal((await writer(g.storage,null).apply(g.w.read(),{...plan,kind:"save"})).code,"lock-unavailable");
 assert.equal(propose(g.w.read(),{...plan,kind:"save",unit:"litre"}).ok,false);
 g.map.set(ITEM_KEY,"broken");assert.equal(readState(g.storage).ok,false);
});

test("a removed plan cannot be resurrected by an editor carrying its old identity",async()=>{
 const f=fixture([]),before=f.map.get(PLAN_KEY);
 assert.equal((await f.w.apply(f.w.read(),{...plan,kind:"save",expectedRow:JSON.stringify(plan)})).ok,false);
 assert.equal(f.map.get(PLAN_KEY),before);assert.deepEqual(f.writes,[]);
 assert.equal((await f.w.apply(f.w.read(),{...plan,id:"p-new",kind:"save"})).ok,true);
});
