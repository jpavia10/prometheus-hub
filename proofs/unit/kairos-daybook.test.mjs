import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const source=fs.readFileSync('pillars/kairos/app.js','utf8').split('/* DAYBOOK_CONTRACT_START */')[1].split('/* DAYBOOK_CONTRACT_END */')[0];const C=vm.runInNewContext(source+'\n;({civilDate,civilAdd,projectDay,validateDraft,parseCapture,ownerHref})');
test('civil dates validate and cross leap year without timezone arithmetic',()=>{assert.equal(C.civilDate('2026-02-30'),false);assert.equal(C.civilDate('2028-02-29'),true);assert.equal(C.civilAdd('2028-02-28',1),'2028-02-29');assert.equal(C.civilAdd('2026-12-31',1),'2027-01-01');});
test('day projection owns title; dedup only same source/ref; date buckets independent',()=>{const e=[{id:'a',title:'Owner title',date:'2026-12-14',time:'23:59'},{id:'b',title:'Second',date:'2026-12-15',time:'00:01'}];const d=[{id:'bus',source:'kairos',ref:'a',title:'Calendar event',date:'2026-12-14'},{id:'g',source:'garage',ref:'g1',title:'Service',date:'2026-12-15'},{id:'g2',source:'garage',ref:'g1',title:'Service',date:'2026-12-15'}];assert.equal(C.projectDay(e,d,'2026-12-14').length,1);assert.equal(C.projectDay(e,d,'2026-12-14')[0].title,'Owner title');assert.equal(C.projectDay(e,d,'2026-12-15').length,2);assert.equal(C.projectDay(e,d,'2026-12-15')[1].id,'b');});
test('natural language is a draft; ambiguous weekday/multiple date and invalid time visible',()=>{const p=C.parseCapture('dentist tomorrow 2pm','2026-12-14');assert.equal(p.date,'2026-12-15');assert.equal(p.time,'14:00');assert.equal(p.title,'dentist');assert.equal(C.validateDraft(p),'');assert.ok(C.parseCapture('meet fri','2026-12-14').problem);assert.ok(C.parseCapture('meet today tomorrow','2026-12-14').problem);assert.ok(C.parseCapture('meet tomorrow 99pm','2026-12-14').problem);assert.ok(C.validateDraft({title:'Test',date:'2026-02-30',time:'09:00'}));});
test('exact owner reference and neutral fallback; no foreign write contract',()=>{const r={parse:x=>x==='garage/schedule/g1'?{pillar:'garage',collection:'schedule'}:null,collection:()=>({}),visibility:()=> 'private'};assert.equal(C.ownerHref({source:'garage',ref:'garage/schedule/g1'},r),'../garage/#rec=garage%2Fschedule%2Fg1');assert.equal(C.ownerHref({source:'garage',ref:'legacy'},r),'../garage/');assert.equal(C.ownerHref({source:'kairos',ref:'x'},r),'');assert.equal(C.ownerHref({source:'midas',ref:'x'},r),'');});
test('NL silent misparses are flagged as problems requiring correction (19-KAIROS-02)',()=>{
 const bad=C.parseCapture('meet 2026-02-30 2pm','2026-12-14');assert.ok(bad.problem,'invalid ISO date must flag');assert.equal(bad.date,'');
 const bare=C.parseCapture('dentist tomorrow 2','2026-12-14');assert.ok(bare.problem,'bare trailing hour must flag');
 const empty=C.parseCapture('tomorrow 2pm','2026-12-14');assert.ok(empty.problem,'empty title must flag');assert.equal(empty.title,'');
 const ok=C.parseCapture('dentist tomorrow 2pm','2026-12-14');assert.equal(ok.problem,'');assert.equal(ok.title,'dentist');
});
test('Kin/Odyssey titles never surface in daybook projection (neutral refs only)',()=>{
 const rows=C.projectDay([],[
  {id:'k1',source:'kin',ref:'k1',title:'KIN-TITLE-CANARY',date:'2026-12-14'},
  {id:'o1',source:'odyssey',ref:'o1',title:'Trip: ODYSSEY-CANARY',date:'2026-12-14'},
  {id:'g1',source:'garage',ref:'g1',title:'Service due',date:'2026-12-14'}],'2026-12-14');
 assert.ok(!JSON.stringify(rows).includes('CANARY'));
 assert.equal(rows.find(r=>r.source==='kin').title,'Family date · open in Kin');
 assert.equal(rows.find(r=>r.source==='odyssey').title,'Trip · open in Odyssey');
 assert.equal(rows.find(r=>r.source==='garage').title,'Service due');
 const app=fs.readFileSync('pillars/kairos/app.js','utf8');
 assert.ok(!app.includes('Kin: ${'),'allDeadlines must not interpolate Kin titles');
 assert.ok(!app.includes('Trip: ${'),'allDeadlines must not interpolate Odyssey names');
});
