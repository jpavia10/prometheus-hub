import test from "node:test";import assert from "node:assert/strict";import "../../pillars/quartermaster/request-inbox.js";
const Q=globalThis.QM_INBOX,at="2026-12-14T18:00:00Z";
const req=(id,patch={})=>({source:"hearth",sourceRef:"hearth/material/"+id,item:"Same material",qty:2,unit:"each",store:"Hardware",corridor:"local",...patch});
test("42-QUARTERMASTER-02: same display item and distinct sources survive; exact replay creates no stop",()=>{
 const a=Q.proposal([],req("a"),"stop-a",at);assert.equal(a.ok,true);
 const b=Q.proposal(a.rows,req("b"),"stop-b",at);assert.equal(b.ok,true);assert.equal(b.rows.length,2);
 const c=Q.proposal(b.rows,req("a"),"retry",at);assert.equal(c.replayed,true);assert.equal(c.rows,b.rows);
 assert.equal(c.rows[0].sourceRef,"hearth/material/a");assert.equal(c.rows[1].sourceRef,"hearth/material/b");
 assert.equal(a.rows.length,1);
});
test("unknown quantity stays null; changed requirement is a review conflict",()=>{
 const a=Q.proposal([],req("a",{qty:null,unit:null}),"stop-a",at);assert.equal(a.row.qty,null);
 const before=JSON.stringify(a.rows);const b=Q.proposal(a.rows,req("a"),"b",at);assert.equal(b.ok,false);assert.equal(b.conflict,true);assert.equal(JSON.stringify(a.rows),before);
});
test("Garage due occurrences distinct; invalid ref, zero/negative quantity, corrupt and duplicate rows refuse",()=>{
 const g={...req("x"),source:"garage",sourceRef:"garage/schedule/oil",occurrence:"2026-12-14"};
 const a=Q.proposal([],g,"a",at);assert.equal(a.ok,true);
 const b=Q.proposal(a.rows,{...g,occurrence:"2027-06-14"},"b",at);assert.equal(b.rows.length,2);
 for(const x of [req("x",{qty:0}),req("x",{qty:-2}),req("x",{sourceRef:"titan/coin/x"}),req("x",{sourceRef:"garage/schedule/x"})])assert.equal(Q.proposal([],x,"a",at).ok,false);
 assert.equal(Q.proposal([a.row,a.row],g,"b",at).ok,false);
});
test("missing or non-string sourceRef returns clean validation error instead of TypeError",()=>{
 for(const bad of [undefined,null,123,"   "]){
  const r=Q.proposal([],req("x",{sourceRef:bad}),"a",at);
  assert.equal(r.ok,false);
  assert.equal(r.error,"Missing supported source record reference.");
 }
});
