import test from "node:test";
import assert from "node:assert/strict";
import {KEY,LOCK,createStockWriter} from "../../pillars/quartermaster/stock-writer.mjs";
function fixture(rows=[{id:"stock-1",onHand:8},{id:"stock-2",onHand:2}]){
 let raw=JSON.stringify(rows),writes=0,tail=Promise.resolve();
 const storage={getItem(k){assert.equal(k,KEY);return raw;},setItem(k,v){assert.equal(k,KEY);writes++;raw=v;}};
 const locks={request(name,opts,fn){assert.equal(name,LOCK);assert.equal(opts.mode,"exclusive");const p=tail.then(fn);tail=p.catch(()=>{});return p;}};
 const writer=createStockWriter({storage,locks});
 return {storage,locks,writer,get raw(){return raw;},get writes(){return writes;},replace(v){raw=v;}};
}
async function init(f,id="stock-1",count=8){return f.writer.transaction({kind:"initialize",stockId:id,expectedRaw:f.raw,reconciliation:{unit:"each",confirmedCount:count,expectedUnchanged:count}});}
const command=(id,kind,quantity)=>({id,kind,quantity,orderId:"order-1",unit:"each",at:"2026-12-14T17:00:00Z"});
function intent(f,cmd,rev,expectedRaw=f.raw,stockId="stock-1"){return {kind:"receipt",stockId,expectedRaw,expectedRev:rev,command:cmd};}
test("verified receipt and repeat apply once; other stock row untouched",async()=>{
 const f=fixture();assert.equal((await init(f)).ok,true);
 assert.equal((await f.writer.transaction(intent(f,command("p","plan",3),0))).ok,true);
 assert.equal((await f.writer.transaction(intent(f,command("b","purchase",3),1))).ok,true);
 const receive=intent(f,command("r","receive",3),2);
 assert.equal((await f.writer.transaction(receive)).ok,true);
 const count=f.writes;assert.equal((await f.writer.transaction(receive)).replayed,true);assert.equal(f.writes,count);
 assert.equal(JSON.parse(f.raw)[0].onHand,11);assert.deepEqual(JSON.parse(f.raw)[1],{id:"stock-2",onHand:2});
});
test("two cooperating tabs cannot both commit from an identical stale snapshot",async()=>{
 const f=fixture();await init(f);const a=intent(f,command("p","plan",3),0),b=intent(f,command("q","plan",4),0);
 const tab2=createStockWriter({storage:f.storage,locks:f.locks});
 const results=await Promise.all([f.writer.transaction(a),tab2.transaction(b)]);
 assert.deepEqual(results.map(r=>r.ok),[true,false]);assert.equal(results[1].code,"stale");assert.equal(f.writes,2);
});
test("absent lock, malformed data and duplicate identities refuse without writes",async()=>{
 const f=fixture();const noLock=createStockWriter({storage:f.storage});
 assert.equal((await noLock.transaction({})).code,"lock-unavailable");
 f.replace("{bad");assert.equal((await init(f)).code,"unreadable");
 f.replace(JSON.stringify([{id:"stock-1",onHand:8},{id:"stock-1",onHand:8}]));
 assert.equal((await init(f)).code,"damaged");assert.equal(f.writes,0);
});
test("corrupt other row and cross-row duplicate operation are rejected",async()=>{
 const f=fixture();await init(f);await init(f,"stock-2",2);
 assert.equal((await f.writer.transaction(intent(f,command("p","plan",3),0))).ok,true);
 const same=intent(f,command("p","plan",3),0,f.raw,"stock-2");
 assert.equal((await f.writer.transaction(same)).code,"conflict");
 const rows=JSON.parse(f.raw);rows[1].onHand=7;f.replace(JSON.stringify(rows));const before=f.writes;
 assert.equal((await f.writer.transaction(intent(f,command("b","purchase",3),1))).code,"damaged");
 assert.equal(f.writes,before);
});
test("readback mismatch never restores an old snapshot over another writer",async()=>{
 const f=fixture();await init(f);const competing=JSON.stringify([{id:"other",onHand:20}]);let calls=0;
 f.storage.setItem=(k,v)=>{calls++;f.replace(competing);};
 const r=await f.writer.transaction(intent(f,command("p","plan",3),0));
 assert.equal(r.code,"uncertain");assert.equal(calls,1);assert.equal(f.raw,competing);
});
test("changed raw bytes outside lock are rejected before write",async()=>{
 const f=fixture();await init(f);const op=intent(f,command("p","plan",3),0);let reads=0;const original=f.storage.getItem;
 f.storage.getItem=(k)=>{if(++reads===2)f.replace(JSON.stringify([{id:"new",onHand:0}]));return original(k);};
 const before=f.writes;assert.equal((await f.writer.transaction(op)).code,"stale");assert.equal(f.writes,before);
});
