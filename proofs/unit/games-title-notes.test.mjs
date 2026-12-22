import test from "node:test";
import assert from "node:assert/strict";
import "../../pillars/games/title-notes.js";
const N=globalThis.LudusNotes;
const at="2026-12-14T18:00:00Z";
const rows=[{id:"n1",title:"Old title",note:"Original one",gameRef:"wow"},{id:"n2",title:"Legacy title",note:"Original two",gameRef:"anno117"}];
function fixture(initial=rows){let raw=JSON.stringify(initial),writes=0,tail=Promise.resolve();const storage={getItem:()=>raw,setItem(k,v){raw=v;writes++;}};const locks={request(name,opt,fn){const p=tail.then(fn);tail=p.catch(()=>{});return p;}};return {w:N.writer(storage,locks),storage,locks,get raw(){return raw;},get writes(){return writes;}};}
test("30-GAMES-03: progress on N2 preserves exact reference and N1, and reload yields two notes",async()=>{
 const f=fixture();const n1=JSON.stringify(rows[0]);
 assert.equal((await f.w.apply(f.raw,{kind:"progress",id:"n2",gameRef:"anno117",expectedRow:JSON.stringify(rows[1]),progress:"Build next harbor",at})).ok,true);
 const reload=N.writer(f.storage,f.locks).read().rows;
 assert.equal(reload.length,2);assert.equal(JSON.stringify(reload[0]),n1);assert.equal(reload[1].gameRef,"anno117");assert.equal(reload[1].note,"Original two");assert.equal(reload[1].progress,"Build next harbor");
});
test("legacy note only attaches by explicit identity; catalogue IDs are stable and no launcher inferred",async()=>{
 const f=fixture([{id:"legacy",title:"World of Warcraft",note:"Legacy text"}]);const old=f.w.read().rows[0];
 assert.equal(old.gameRef,undefined);assert.equal(N.refFor("World of Warcraft"),"wow");
 assert.equal((await f.w.apply(f.raw,{kind:"attach",id:old.id,gameRef:"wow",expectedRow:JSON.stringify(old)})).ok,true);
 assert.deepEqual(f.w.read().rows[0],{...old,gameRef:"wow"});
 assert.equal(N.refFor("not recorded"),null);
});
test("same raw snapshot across two tabs permits only one writer and wrong title is refused",async()=>{
 const f=fixture();const raw=f.raw;
 const change=(progress,ref="anno117")=>({kind:"progress",id:"n2",gameRef:ref,expectedRow:JSON.stringify(rows[1]),progress,at});
 assert.equal((await f.w.apply(raw,change("wrong","wow"))).ok,false);
 const other=N.writer(f.storage,f.locks);
 const r=await Promise.all([f.w.apply(raw,change("first")),other.apply(raw,change("second"))]);
 assert.deepEqual(r.map(x=>x.ok),[true,false]);assert.equal(r[1].code,"stale");assert.equal(f.writes,1);
});
test("import adds new IDs only; conflict preserves all prior bytes; archive reversible",async()=>{
 const f=fixture();const raw=f.raw;
 assert.equal((await f.w.apply(raw,{kind:"import",rows:[{...rows[0],note:"changed"}]})).code,"conflict");assert.equal(f.raw,raw);
 const extra={id:"n3",title:"Unlinked note",note:"Keep original"};
 assert.equal((await f.w.apply(raw,{kind:"import",rows:[rows[0],extra]})).ok,true);
 assert.equal(f.w.read().rows.length,3);
 const row=f.w.read().rows[2];assert.equal((await f.w.apply(f.raw,{kind:"archive",id:row.id,expectedRow:JSON.stringify(row)})).ok,true);
 const archived=f.w.read().rows[2];assert.equal(archived.archived,true);
 assert.equal((await f.w.apply(f.raw,{kind:"restore",id:row.id,expectedRow:JSON.stringify(archived)})).ok,true);
 assert.equal(f.w.read().rows[2].note,extra.note);
});
test("damaged duplicate identities and missing lock refuse without writing",async()=>{
 const f=fixture([rows[0],rows[0]]);assert.equal(f.w.read().ok,false);
 assert.equal((await f.w.apply(f.raw,{kind:"import",rows:[]})).ok,false);assert.equal(f.writes,0);
 assert.equal((await N.writer(f.storage,null).apply(f.raw,{})).code,"lock-unavailable");
});

test("malformed imported optional fields cannot enter or modify the existing backlog",async()=>{
 const f=fixture(),raw=f.raw;
 for(const patch of [{progressAt:42},{progressAt:"not a date"},{gameRef:"unknown"},{progress:{}},{archived:"yes"},{note:[]}]) {
  const r=await f.w.apply(raw,{kind:"import",rows:[{id:"bad",title:"Imported",...patch}]});
  assert.equal(r.ok,false);assert.equal(f.raw,raw);assert.equal(f.writes,0);
 }
});
test("uncertain write holds the same writer, including already queued operations",async()=>{
 const raw=JSON.stringify(rows);let writes=0,tail=Promise.resolve();
 const storage={getItem:()=>raw,setItem(){writes++;}};
 const locks={request(name,opt,fn){const p=tail.then(fn);tail=p.catch(()=>{});return p;}};
 const w=N.writer(storage,locks);
 const cmd={kind:"progress",id:"n2",gameRef:"anno117",expectedRow:JSON.stringify(rows[1]),progress:"Changed",at};
 const rs=await Promise.all([w.apply(raw,cmd),w.apply(raw,cmd)]);
 assert.deepEqual(rs.map(r=>r.code),["uncertain","uncertain"]);assert.equal(writes,1);
 assert.equal((await w.apply(raw,cmd)).code,"uncertain");assert.equal(writes,1);
});

test("undo: remove takes back only the exact row just added; revert puts back the exact row a change replaced (22 Dec 2026)",async()=>{
 const f=fixture();const before=f.raw;
 assert.equal((await f.w.apply(f.raw,{kind:"add",id:"n9",title:"Anno 117: Pax Romana",note:"Harbour next",at,gameRef:"anno117"})).ok,true);
 const added=f.w.read().rows.find(r=>r.id==="n9");
 assert.equal((await f.w.apply(f.raw,{kind:"remove",id:"n9",expectedRow:JSON.stringify({...added,note:"other"})})).ok,false);
 assert.equal((await f.w.apply(f.raw,{kind:"remove",id:"n9",expectedRow:JSON.stringify(added)})).ok,true);
 assert.equal(f.raw,before);
 const old=rows[1];
 assert.equal((await f.w.apply(f.raw,{kind:"progress",id:"n2",gameRef:"anno117",expectedRow:JSON.stringify(old),progress:"Copper",at})).ok,true);
 const changed=f.w.read().rows[1];
 assert.equal((await f.w.apply(f.raw,{kind:"revert",id:"n2",expectedRow:JSON.stringify(changed),row:{...old,id:"other"}})).ok,false);
 assert.equal((await f.w.apply(f.raw,{kind:"revert",id:"n2",expectedRow:JSON.stringify(changed),row:old})).ok,true);
 assert.equal(f.raw,before);
});
