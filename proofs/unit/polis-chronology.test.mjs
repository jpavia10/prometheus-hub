import test from "node:test";
import assert from "node:assert/strict";
import {KEY,WATCH_KEY,activeWatches,dossier,writer,read,sourceUrl} from "../../pillars/polis/chronology-core.mjs";
const watches=[{id:"w1",title:"Synthetic proposal",status:"watching"},{id:"w2",title:"Synthetic enacted law",status:"action-needed"},{id:"w3",title:"Inactive",status:"resolved"}];
function fixture(){
 const m=new Map([[WATCH_KEY,JSON.stringify(watches)]]),writes=[];let tail=Promise.resolve();
 const locks={request(k,o,f){const p=tail.then(f);tail=p.catch(()=>{});return p;}};
 const storage={getItem:k=>m.get(k)??null,setItem(k,v){writes.push(k);m.set(k,v);}};
 return {m,writes,storage,locks,w:writer(storage,locks)};
}
const observation=(id,patch={})=>({id,watchId:"w1",jurisdiction:"Synthetic state A",measure:"AB-1 (fixture)",event:"status",value:"proposed",precision:null,sourceType:"official",url:"https://example.invalid/synthetic",sourceTitle:"Synthetic source",evidence:"Fixture observation only",checkedAt:"2026-12-14T12:00:00Z",prior:null,reason:"Record source",...patch});
const put=(f,o)=>f.w.apply(f.w.read(),o);
test("R1 two active watches, proposal and enacted law, effective date remains explicit or unknown",async()=>{
 const f=fixture(),raw=f.m.get(WATCH_KEY);
 assert.equal(activeWatches(f.w.read().watches).length,2);
 assert.equal((await put(f,observation("p"))).ok,true);
 assert.equal((await put(f,observation("e",{watchId:"w2",value:"enacted"}))).ok,true);
 assert.equal((await put(f,observation("date",{watchId:"w2",event:"enacted",value:"2026-11-02",precision:"day"}))).ok,true);
 let p=dossier(f.w.read().observations,"w1")[0],e=dossier(f.w.read().observations,"w2")[0];
 assert.equal(p.status,"proposed");assert.equal(e.status,"enacted");assert.equal(e.dates.find(x=>x.event==="effective").state,"unknown");
 assert.equal((await put(f,observation("eff",{watchId:"w2",event:"effective",value:"2027-01",precision:"month"}))).ok,true);
 e=dossier(f.w.read().observations,"w2")[0];assert.deepEqual(e.dates.find(x=>x.event==="effective").values,[["2027-01","month"]]);
 assert.equal(f.m.get(WATCH_KEY),raw);assert.deepEqual(f.writes,[KEY,KEY,KEY,KEY]);
});
test("Conflicting dates remain unresolved; explicit same-scope correction preserves old evidence",async()=>{
 const f=fixture();await put(f,observation("a",{event:"effective",value:"2027-01-01",precision:"day"}));
 await put(f,observation("b",{event:"effective",value:"2027-02-01",precision:"day"}));
 assert.equal(dossier(f.w.read().observations,"w1")[0].dates.find(x=>x.event==="effective").state,"conflict");
 const old=JSON.stringify(f.w.read().observations[1]);
 const result=await put(f,observation("c",{event:"effective",value:"2027-01-01",precision:"day",prior:"b",reason:"Source correction",checkedAt:"2026-12-14T13:00:00Z"}));
 assert.equal(result.ok,true);const g=dossier(f.w.read().observations,"w1")[0];
 assert.equal(g.dates.find(x=>x.event==="effective").state,"recorded");assert.equal(g.history.length,3);assert.equal(JSON.stringify(g.history[1]),old);
 assert.equal((await put(f,observation("d",{event:"effective",value:"2027-03-01",precision:"day",prior:"b"}))).ok,false);
});
test("Different jurisdictions and measure identifiers stay separate; conflicting statuses are not silently resolved",async()=>{
 const f=fixture();await put(f,observation("p"));await put(f,observation("e",{value:"enacted"}));await put(f,observation("b",{jurisdiction:"Synthetic state B",value:"blocked"}));
 const groups=dossier(f.w.read().observations,"w1");assert.equal(groups.length,2);assert.equal(groups[0].status,"conflict");assert.equal(groups[1].status,"blocked");
 assert.equal((await put(f,observation("bad",{prior:"p",jurisdiction:"Synthetic state B",value:"blocked"}))).ok,false);
});
test("Date precision, unsafe URL, malformed source and exact replay guards",async()=>{
 const f=fixture();
 for(const patch of [{event:"effective",precision:"day",value:"2026-02-30"},{event:"effective",precision:"unknown",value:"2027"},{url:"javascript:alert(1)"},{url:"https://u:p@example.invalid/"},{sourceType:"made-up"},{evidence:""}]){
  assert.equal((await put(f,observation("bad",patch))).ok,false);
 }
 assert.equal(sourceUrl("https://example.invalid/source"),true);assert.equal(f.writes.length,0);
 const o=observation("p");assert.equal((await put(f,o)).ok,true);assert.equal((await put(f,o)).replayed,true);assert.equal(f.writes.length,1);
 assert.equal((await put(f,{...o,value:"enacted"})).ok,false);
});
test("Stale watch or concurrent write, missing lock, corrupted chronology fail closed",async()=>{
 const f=fixture(),s=f.w.read(),other=writer(f.storage,f.locks);
 const a=await Promise.all([f.w.apply(s,observation("a")),other.apply(s,observation("b"))]);assert.deepEqual(a.map(x=>x.ok),[true,false]);assert.equal(a[1].code,"stale");
 const snap=f.w.read();f.m.set(WATCH_KEY,JSON.stringify(watches.slice(1)));assert.equal((await f.w.apply(snap,observation("c"))).code,"stale");
 assert.equal((await put(f,observation("d"))).ok,false);
 assert.equal((await writer(f.storage,null).apply(f.w.read(),observation("x"))).code,"lock-unavailable");
 f.m.set(KEY,"bad JSON");assert.equal(read(f.storage).ok,false);assert.equal(f.writes.length,1);
});
