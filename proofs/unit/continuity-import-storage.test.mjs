import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const source=fs.readFileSync(new URL("../../pillars/continuity/vault-storage.js",import.meta.url),"utf8");
const fixture=(seed={},mutate=null)=>{
 const p="prometheus.continuity.",m=new Map(Object.entries(seed).map(([k,v])=>[p+k,v]));
 const storage={getItem:k=>m.get(k)??null,setItem(k,v){if(mutate)return mutate(k,v,m);m.set(k,v);},removeItem:k=>m.delete(k)};
 const ctx=vm.createContext({});vm.runInContext(source,ctx);
 return {t:ctx.ContinuityImportStorage.create(storage),m,p};
};
test("quota on later metadata write restores exact earlier bytes and absence",()=>{
 const f=fixture({sections:"[  ]"},(k,v,m)=>{if(k.endsWith(".legacySetup"))throw Error("quota");m.set(k,v);});
 const before=f.t.capture(),out=f.t.commit(before,{sections:[{name:"synthetic"}],legacySetup:{a:"fixture"}});
 assert.equal(out.ok,false);assert.equal(out.rollbackComplete,true);assert.equal(f.m.get(f.p+"sections"),"[  ]");assert.equal(f.m.has(f.p+"legacySetup"),false);
});
test("stale raw snapshot refuses before any write, including semantically equivalent formatting",()=>{
 const f=fixture({sections:"[]"}),before=f.t.capture();f.m.set(f.p+"sections","[ ]");
 const out=f.t.commit(before,{sections:[1]});assert.equal(out.ok,false);assert.equal(out.reason,"stale");assert.equal(f.m.get(f.p+"sections"),"[ ]");
});
test("unknown import key refuses before any mutation",()=>{
 const f=fixture(),out=f.t.commit(f.t.capture(),{sections:[],other:"fixture"});assert.equal(out.ok,false);assert.equal(f.m.size,0);
});
test("authenticated caller commit records metadata, previous copy, then vault",()=>{
 const order=[],f=fixture({vault:'{"ct":"old"}'},(k,v,m)=>{order.push(k);m.set(k,v)});
 const out=f.t.commit(f.t.capture(),{vault:{ct:"new"},vaultPrev:{vault:{ct:"old"}},sections:[]});
 assert.equal(out.ok,true);assert.deepEqual(order.map(k=>k.slice(f.p.length)),["sections","vaultPrev","vault"]);
});
test("ambiguous vault write retains recovery copy and does not overwrite a newer value",()=>{
 const f=fixture({vault:'{"ct":"old"}'},(k,v,m)=>{if(k.endsWith(".vault")){m.set(k,'{"ct":"other-writer"}');return;}m.set(k,v);});
 const out=f.t.commit(f.t.capture(),{vault:{ct:"new"},vaultPrev:{vault:{ct:"old"}},sections:[]});
 assert.equal(out.ok,false);assert.equal(out.rollbackComplete,false);
 assert.equal(f.m.get(f.p+"vault"),'{"ct":"other-writer"}');
 assert.equal(f.m.get(f.p+"vaultPrev"),'{"vault":{"ct":"old"}}');assert.equal(f.m.has(f.p+"sections"),false);
});
