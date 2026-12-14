import test from "node:test";import assert from "node:assert/strict";import "../../pillars/hermes/reply-desk.js";
const R=globalThis.HermesReplyCore;
const rows=[{id:"a",from:"Proof sender",about:"Same subject",threadId:"t1",relatedIds:["missing"]},{id:"b",from:"Proof sender",about:"Same subject",threadId:"t2"},{id:"c",from:"Other sender",about:"Previous",threadId:"t1"}];
test("only supplied relationships are included; equal sender and subject do not imply same thread",()=>{
 const s=R.snapshot(rows,"a");assert.deepEqual(s.related,["missing","c"]);assert.equal(R.relationRows(rows,s)[0].record,null);
 assert.equal(R.addRelated(rows,s,"b"),true);assert.equal(R.addRelated(rows,s,"b"),false);assert.equal(R.addRelated(rows,s,"a"),false);
 assert.deepEqual(R.relationRows(rows,s).map(r=>r.id),["missing","c","b"]);
});
test("manual draft and notes are separate; source unchanged, stale/deleted source refused",()=>{
 const before=JSON.stringify(rows),s=R.snapshot(rows,"a");assert.equal(R.dirty(s),false);s.draft=R.TEMPLATES.clarify;s.notes="Review facts";s.checks[0]=true;assert.equal(R.dirty(s),true);
 assert.equal(JSON.stringify(rows),before);assert.equal(R.stillCurrent(rows,s),true);
 assert.equal(R.stillCurrent([{...rows[0],about:"Changed"},...rows.slice(1)],s),false);assert.equal(R.stillCurrent(rows.slice(1),s),false);
});
test("damaged and duplicate source data fail without storage writes",()=>{
 let writes=0;const storage={getItem:()=>"{bad",setItem:()=>writes++};assert.throws(()=>R.readRows(storage));assert.equal(writes,0);assert.throws(()=>R.snapshot([rows[0],rows[0]],"a"));assert.throws(()=>R.snapshot(rows,"absent"));
});
