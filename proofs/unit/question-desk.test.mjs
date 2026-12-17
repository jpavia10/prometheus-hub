import assert from "node:assert/strict";
import test from "node:test";
import {openKnowledge,openExampleKnowledge} from "../../pillars/athenaeum/js/knowledge-api.mjs";
import {pathsFor,reading,compare} from "../../pillars/athenaeum/js/question-desk.mjs";

test("native readings resolve the exact locator and do not borrow a neighboring idea's words",()=>{
  const vault=[{id:"a",title:"Tide",body:"As first written.",origin:"typed",created:"2020-01-01",chain:[
    {text:"A proposal.",by:"ai:example",date:"2020-01-01"},
    {text:"I changed my view.",by:"owner",kind:"position-change",supersedes:"origin",date:"2022-03-04"}
  ]},{id:"b",title:"Tide",body:"Separate record.",chain:[]}];
  const original=structuredClone(vault),K=openKnowledge({vault}),id="athenaeum/idea/a";
  const first=reading(K,id);
  assert.equal(first.moment.text,"As first written.");
  assert.equal(first.versions.length,3);
  assert.equal(reading(K,id,id+"#chain[1]").moment.type,"position-change");
  assert.equal(reading(K,id,id+"#chain[1]").moment.actor,"Owner");
  assert.equal(reading(K,id,id+"#chain[0]").moment.type,"refinement");
  assert.equal(reading(K,id,"athenaeum/idea/b#origin"),null);
  assert.equal(reading(K,id,id+"#chain[2]"),null);
  assert.equal(reading(K,"athenaeum/idea/absent"),null);
  assert.equal(compare(K,id,id).same,true);
  assert.deepEqual(vault,original);
});
test("the three editions retain their original route ordering, reference and evidence",async()=>{
  globalThis.window=globalThis;
  for(const file of ["ideas-seed","data/ideas-curated","data/ideas-realworld","data/world-history"])
    await import("../../pillars/athenaeum/"+file+".js");
  const K=openExampleKnowledge(),questions=K.questions(),ids=new Set();
  assert(questions.length>=3);
  for(const q of questions){
    const routes=pathsFor(K,q);
    assert.deepEqual(routes.map(r=>r.key),q.routes.filter(r=>r.status!=="rejected").map(r=>r.relation));
    for(const route of routes){
      const r=reading(K,route.id);
      ids.add(r.node.id);
      assert.deepEqual(K.moment(r.moment.locator),r.moment);
      assert(K.connections(q.id).some(c=>c.relation.id===route.key&&c.other===r.node.id));
    }
  }
  assert(ids.size>=6);
  const q=questions.find(q=>q.routes.length>=3);
  const rows=pathsFor(K,q);
  assert.equal(pathsFor(K,{routes:[{...rows[0],status:"rejected"}, {...rows[1],id:"missing"}]}).length,0);
  const graph=compare(K,rows[0].id,rows[1].id);
  assert(graph.paths.length>0 && graph.paths.length<=4);
  assert(compare(K,rows[0].id,rows[1].id,false).paths.every(p=>p.steps.every(s=>s.relation.status!=="proposed")));
});

import {appendIdea,captureIdea} from "../../pillars/athenaeum/js/editor.mjs";
function testStore(items,writable=true){
  let data=structuredClone(items);
  return {get:()=>structuredClone(data),add:(key,v)=>{
    const row={...v,id:"new-idea"};if(writable)data.push(row);return row;
  },set:(key,v)=>{if(writable)data=structuredClone(v);return writable;}};
}
test("quota denial leaves both originals and drafts untouched and never yields a receipt",()=>{
  const a={id:"a",title:"Solar orchard",body:"Initial observation.",chain:[]};
  const store=testStore([a],false),K=openKnowledge({vault:[a]});
  assert.throws(()=>appendIdea(store,K,a,"Another noon.",false,"2026-12-16"),/verify/);
  assert.throws(()=>captureIdea(store,K,{title:"Test",body:"New thought",tags:"sun",status:"live"},"2026-12-16"),/verify/);
  assert.deepEqual(store.get(),[a]);assert.deepEqual(a.chain,[]);
});
test("a stale editor never overwrites an incoming edit and preserves changes to unrelated ideas",()=>{
  const a={id:"x:y",title:"Solar orchard",body:"Initial observation.",chain:[]};
  const K=openKnowledge({vault:[a]}),another={id:"new-from-another-tab",title:"Other data",chain:[]};
  const store=testStore([a,another]);
  const next=appendIdea(store,K,a,"New position",true,"2026-12-16");
  assert.equal(next.chain[0].kind,"position-change");
  assert.equal(next.chain[0].by,"owner");assert.ok(next.chain[0].id);
  assert.equal(next.body,a.body);assert.deepEqual(a.chain,[]);
  assert.throws(()=>appendIdea(store,K,a,"Stale",false,"2026-12-16"),/changed elsewhere/);
  assert.deepEqual(store.get(),[next,another]);
  assert.throws(()=>appendIdea(testStore([a,a]),K,a,"Duplicate",false,"2026-12-16"),/changed elsewhere/);
});

/* V4.2 (FX-20261216-CLAUDE-JOURNEYS, DELIVERY item 3): an investigation resumes, two clipped passages compare, each opens in context. */
import {snapshot,restore,inContext,DESK_KEY} from "../../pillars/athenaeum/js/question-desk.mjs";
test("an investigation is saved and resumed: question, reading, pin and clippings with notes; nothing else is kept",()=>{
  const vault=[{id:"a",title:"Tide",body:"The tide answers those who wait at the harbour wall.",chain:[{text:"A later thought about tides.",by:"owner",date:"2021-01-01"}]},
    {id:"b",title:"Lantern",body:"A lantern is a promise kept in the dark.",chain:[]}];
  const K=openKnowledge({vault}),a="athenaeum/idea/a",b="athenaeum/idea/b";
  const state={question:"q1",term:"",route:a,locator:a+"#origin",pin:{ref:b,locator:b+"#origin"},proposals:false,screen:"reading",pair:["s1","s2"],secret:"never saved"};
  const slips=[{id:"s1",ref:a,title:"Tide",meta:"Owner",locator:a+"#origin",quote:"answers those who wait",note:"why it matters",at:"2026-12-17T06:00:00Z",state:"ok"},
    {id:"s2",ref:b,title:"Lantern",meta:"Owner",locator:b+"#origin",quote:"a promise kept",note:"",at:"2026-12-17T06:01:00Z",state:"ok"}];
  const snap=snapshot(state,slips);
  assert.equal(DESK_KEY,"prometheus.athenaeum.desk");
  assert.equal(snap.secret,undefined);
  assert.deepEqual(snap.pair,["s1","s2"]);
  const r=restore(JSON.stringify(snap),K);
  assert.equal(r.state.locator,a+"#origin");
  assert.deepEqual(r.state.pin,{ref:b,locator:b+"#origin"});
  assert.equal(r.state.proposals,false);
  assert.deepEqual(r.state.pair,["s1","s2"]);
  assert.deepEqual(r.slips.map(s=>[s.id,s.state,s.note]),[["s1","ok","why it matters"],["s2","ok",""]]);
  assert.deepEqual(inContext(K,r.slips[0]),["The tide ","answers those who wait"," at the harbour wall."]);
});
test("a clipping whose source changed or went away is kept and labelled, never rewritten; damaged saves are ignored",()=>{
  const K1=openKnowledge({vault:[{id:"a",title:"Tide",body:"The tide answers those who wait.",chain:[]}]});
  const a="athenaeum/idea/a";
  const saved=JSON.stringify(snapshot({locator:a+"#origin",pair:["x","y"]},[
    {id:"x",ref:a,title:"Tide",meta:"",locator:a+"#origin",quote:"answers those who wait",note:"n"},
    {id:"y",ref:"athenaeum/idea/gone",title:"Gone",meta:"",locator:"athenaeum/idea/gone#origin",quote:"vanished words",note:""},
    {id:"x",ref:a,title:"Duplicate id",meta:"",locator:a+"#origin",quote:"The tide",note:""}]));
  const K2=openKnowledge({vault:[{id:"a",title:"Tide",body:"The tide comes back at dawn.",chain:[]}]});
  const r=restore(saved,K2);
  assert.deepEqual(r.slips.map(s=>[s.id,s.state,s.quote]),[["x","changed","answers those who wait"],["y","gone","vanished words"]]);
  assert.equal(inContext(K2,r.slips[0]),null);
  assert.deepEqual(r.state.pair,["x","y"]);
  assert.ok(restore(saved,K1).slips[0].state==="ok");
  for(const bad of ["{not json","null","[]",JSON.stringify({v:2}),JSON.stringify({v:1,slips:"x"})]){
    const out=restore(bad,K1);
    assert.ok(out===null||(Array.isArray(out.slips)&&out.slips.length===0),bad);
  }
  assert.equal(restore(JSON.stringify({v:1,locator:"athenaeum/idea/a#chain[9]",pin:{ref:a,locator:a+"#nope"}}),K1).state.locator,undefined);
});
