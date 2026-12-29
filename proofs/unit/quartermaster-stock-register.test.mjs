import test from "node:test";
import assert from "node:assert/strict";
import {KEY,createStockWriter} from "../../pillars/quartermaster/stock-writer.mjs";
const at="2026-12-14T18:00:00Z";
function fixture(raw=null){
 let writes=0,tail=Promise.resolve();
 const storage={getItem:k=>{assert.equal(k,KEY);return raw;},setItem(k,v){assert.equal(k,KEY);raw=v;writes++;}};
 const locks={request(k,o,fn){const p=tail.then(fn);tail=p.catch(()=>{});return p;}};
 return {writer:createStockWriter({storage,locks}),storage,locks,get raw(){return raw;},get writes(){return writes;}};
}
const input=(id,more={})=>({id,at,name:"Same item",category:"shipping",location:"Shelf",corridor:"ship",onHand:null,par:10,unit:null,...more});
async function add(f,id,more={}){return f.writer.transaction({kind:"register",stockId:id,expectedRaw:f.raw,input:input(id,more)});}
test("fresh empty ledger remains empty until explicit registration; identical names, distinct units, unknown count",async()=>{
 const f=fixture();assert.equal(f.writer.read().code,"absent");assert.equal(f.writes,0);
 assert.equal((await add(f,"a")).ok,true);assert.equal((await add(f,"b",{onHand:0,unit:"box"})).ok,true);
 const rows=f.writer.read().rows;assert.equal(rows.length,2);assert.equal(rows[0].onHand,null);assert.equal(rows[1].onHand,0);assert.equal(rows[1].unit,"box");assert.equal(rows[0].observedAt,null);
});
test("explicit observation records reason and date, exact retry no write, stale adjustment refuses",async()=>{
 const f=fixture();await add(f,"a");const base=f.raw;
 const op={kind:"adjust",stockId:"a",expectedRaw:base,input:{id:"ob1",at,reason:"Counted on shelf",count:8,unit:"each"}};
 assert.equal((await f.writer.transaction(op)).ok,true);const row=f.writer.read().rows[0];assert.equal(row.onHand,8);assert.deepEqual(row.stockAudit,[{id:"ob1",at,reason:"Counted on shelf",before:null,after:8,unit:"each"}]);
 const writes=f.writes;assert.equal((await f.writer.transaction(op)).replayed,true);assert.equal(f.writes,writes);
 assert.equal((await f.writer.transaction({...op,input:{...op.input,id:"ob2",count:9}})).code,"stale");
 assert.equal(f.writer.read().rows[0].onHand,8);
});
test("archive/restore is reversible; damaged import and stale import leave original bytes",async()=>{
 const f=fixture();await add(f,"a",{onHand:8,unit:"each"});
 assert.equal((await f.writer.transaction({kind:"archive",stockId:"a",expectedRaw:f.raw,input:{at}})).ok,true);
 assert.equal(f.writer.read().rows[0].archived,true);
 assert.equal((await f.writer.transaction({kind:"restore",stockId:"a",expectedRaw:f.raw,input:{at}})).ok,true);
 const before=f.raw;assert.equal(f.writer.read().rows[0].archived,false);
 assert.equal((await f.writer.replaceLegacy(before,[{id:"same"},{id:"same"}])).ok,false);
 assert.equal((await f.writer.replaceLegacy("[]",[])).code,"stale");assert.equal(f.raw,before);
 assert.equal((await f.writer.replaceLegacy(before,[{id:"legacy",onHand:null}])).ok,true);assert.equal(f.writer.read().rows[0].onHand,null);
});
test("an initialized procurement row refuses legacy adjustment and legacy import",async()=>{
 const f=fixture();await add(f,"a",{onHand:8,unit:"each"});
 assert.equal((await f.writer.transaction({kind:"initialize",stockId:"a",expectedRaw:f.raw,reconciliation:{unit:"each",confirmedCount:8,expectedUnchanged:8}})).ok,true);
 const before=f.raw;
 assert.equal((await f.writer.transaction({kind:"adjust",stockId:"a",expectedRaw:before,input:{id:"o",at,reason:"count",count:1,unit:"each"}})).ok,false);
 assert.equal((await f.writer.replaceLegacy(before,[])).ok,false);assert.equal(f.raw,before);
});
test("editStock trims unit consistently with registerStock and accepts trimmed replay",async()=>{
 const f=fixture();await add(f,"a",{onHand:4,unit:" each "});
 assert.equal(f.writer.read().rows[0].unit,"each");
 const base=f.raw;
 const op={kind:"adjust",stockId:"a",expectedRaw:base,input:{id:"ob-trim",at,reason:"Recounted",count:6,unit:" box "}};
 assert.equal((await f.writer.transaction(op)).ok,true);
 const row=f.writer.read().rows[0];
 assert.equal(row.unit,"box");
 assert.equal(row.stockAudit[0].unit,"box");
 assert.equal((await f.writer.transaction({...op,input:{...op.input,unit:"box"}})).replayed,true);
});
