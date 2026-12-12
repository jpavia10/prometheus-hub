import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {traceFrom,negativeEvidence,resultLink} from '../../kit/work-trace.mjs';
const i='athenaeum/idea/i', p='foundry/project/p', a='forge/assignment/a', r='records/doc/r';
const p2='foundry/project/p2', a2='forge/assignment/a2', r2='records/doc/r2';
const decode=x=>x.split('/').map(decodeURIComponent);
function edge(x,y,kind,extra={}) {const [fromPillar,fromCollection,fromId]=decode(x),[toPillar,toCollection,toId]=decode(y);return {fromPillar,fromCollection,fromId,toPillar,toCollection,toId,kind,basis:'structural',review:'accepted',at:'2026-01-01T00:00:00Z',...extra};}
const approved=(x,y,extra={})=>edge(x,y,'resulted-in',{...resultLink(x,y,{accepted:true,review:'review A',reason:'Passed'}),...extra});
const rejected=(x,y,extra={})=>edge(x,y,'resulted-in',{...resultLink(x,y,{accepted:false,review:'review B',reason:'Regression'}),...extra});
const chain=[edge(i,p,'builds-from'),edge(p,a,'handoff-to'),approved(a,r)];
const resolve=x=>({found:true,title:decode(x)[2]});
const opt=links=>({links,resolve});
const node=x=>({ref:x,title:decode(x)[2],found:true});
const expected={idea:node(i),projects:[node(p)],assignments:[node(a)],results:[{...node(r),accepted:true,review:'review A',reason:'Passed'}]};
for(const start of [i,p,a,r])test('complete chain from '+start,()=>assert.deepEqual(traceFrom(start,opt(chain)),expected));
test('two projects and their assignments from the same idea',()=>{const links=[...chain,edge(i,p2,'builds-from'),edge(p2,a2,'handoff-to'),approved(a2,r2)];const x=traceFrom(r2,opt(links));assert.deepEqual(x.projects.map(n=>n.ref),[p,p2]);assert.deepEqual(x.assignments.map(n=>n.ref),[a,a2]);assert.deepEqual(x.results.map(n=>n.ref),[r,r2]);});
test('negative evidence remains traceable, separately from rejected relationship',()=>{const links=[...chain,rejected(a,r2)];const x=traceFrom(i,opt(links));assert.equal(x.results.length,2);assert.deepEqual(negativeEvidence(i,opt(links)),[{...node(r2),accepted:false,review:'review B',reason:'Regression'}]);assert.equal(resultLink(a,r2,{accepted:false,review:'review B',reason:'Regression'}).review,'accepted');});
test('negative evidence newest link first',()=>{const links=[...chain,rejected(a,r,{at:'2026-02-01T00:00:00Z'}),rejected(a,r2,{at:'2026-03-01T00:00:00Z'})];assert.deepEqual(negativeEvidence(i,opt(links)).map(n=>n.ref),[r2,r]);});
test('actual legacy Foundry edge shape',()=>{const links=chain.map((l,n)=>{if(n===2)return l;const {fromCollection,toCollection,...rest}=l;return rest;});assert.deepEqual(traceFrom(r,opt(links)),expected);});
test('missing record remains visible; no invented title',()=>{const x=traceFrom(i,{links:chain,resolve:q=>q===p?{found:false,title:'not a real title'}:resolve(q)});assert.deepEqual(x.projects,[{ref:p,title:null,found:false}]);assert.equal(x.results.length,1);});
test('rejected relation is skipped',()=>{const links=[chain[0],{...chain[1],review:'rejected'},chain[2]];assert.deepEqual(traceFrom(i,opt(links)),{idea:node(i),projects:[node(p)],assignments:[],results:[]});});
test('cycle terminates and unrelated link kinds do not create work',()=>{const links=[...chain,edge(r,i,'related'),edge(a,i,'resulted-in'),edge(a,a2,'resulted-in'),edge(a2,a,'resulted-in')];const x=traceFrom(i,opt(links));assert.equal(x.idea.ref,i);assert.equal(x.projects.length,1);assert.equal(x.assignments.length,1);assert.equal(x.results.length,3);});
test('unreviewed or malformed verdict is not negative evidence',()=>{const links=[...chain,edge(a,r2,'resulted-in',{label:'Work result v1: broken'})];assert.equal(traceFrom(i,opt(links)).results.find(x=>x.ref===r2).accepted,null);assert.deepEqual(negativeEvidence(i,opt(links)),[]);});
test('known collection-qualified IDs do not match a different collection',()=>{const links=[...chain,edge('athenaeum/shelf/i',p2,'builds-from')];assert.deepEqual(traceFrom(i,opt(links)),expected);});
test('encoded IDs are preserved; revisions identify same base record',()=>{const q='athenaeum/idea/a%2Fb%20%40';const links=[edge(q,p,'builds-from'),...chain.slice(1)];assert.equal(traceFrom(q+'@2',opt(links)).idea.ref,q);});
test('duplicate result link resolves latest row, not duplicated output',()=>{const links=[...chain,rejected(a,r,{at:'2026-04-01T00:00:00Z'})];assert.equal(traceFrom(i,opt(links)).results.length,1);assert.equal(negativeEvidence(i,opt(links))[0].accepted,false);});
test('multiple roots never invent a singular idea',()=>{const links=[...chain,edge('athenaeum/idea/other',p,'builds-from')];assert.equal(traceFrom(a,opt(links)).idea,null);assert.equal(traceFrom(i,opt(links)).idea.ref,i);});
test('no side effects; input and returned objects independent',()=>{const links=structuredClone(chain);const before=JSON.stringify(links);traceFrom(i,opt(links));assert.equal(JSON.stringify(links),before);});
test('invalid inputs handled without false identity',()=>{assert.deepEqual(traceFrom('bad',{links:chain,resolve}),{idea:null,projects:[],assignments:[],results:[]});assert.throws(()=>resultLink(p,r,{accepted:true}));assert.throws(()=>resultLink(a,r,{accepted:'yes'}));});
// Integration with the actual baseline APIs. The isolated checkout is not a
// substitute for this: fixture-only runs must explicitly opt out and say so.
const records=new URL('../../kit/records.js',import.meta.url), registry=new URL('../../kit/links.js',import.meta.url);
test('baseline PRec + PLinks: legacy chain and rejected result round-trip', {skip:process.env.PROMETHEUS_FIXTURE_ONLY==='1'},()=>{
  const mem=new Map(); const ctx=vm.createContext({localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)}});
  vm.runInContext(fs.readFileSync(records,'utf8'),ctx);vm.runInContext(fs.readFileSync(registry,'utf8'),ctx);
  const {PRec,PLinks}=ctx; for(const [pillar,col,id] of [decode(i),decode(p),decode(a),decode(r)]){const d=PRec.collection(pillar,col);assert.ok(d,`${pillar}/${col} must be a declared collection`);mem.set(d.key,JSON.stringify([{id,title:'Synthetic '+id,name:'Synthetic '+id}]));}
  PLinks.link({fromPillar:'athenaeum',fromId:'i',toPillar:'foundry',toId:'p',kind:'builds-from'});
  PLinks.link({fromPillar:'foundry',fromId:'p',toPillar:'forge',toId:'a',kind:'handoff-to'});
  PLinks.linkRefs(a,r,resultLink(a,r,{accepted:false,review:'review B',reason:'Regression'}));
  const opts={links:PLinks.list(),resolve:PRec.resolve}; const x=traceFrom(r,opts);assert.equal(x.idea.ref,i);assert.equal(x.idea.found,true);assert.equal(x.results[0].found,true);assert.equal(negativeEvidence(i,opts)[0].reason,'Regression');assert.equal(PLinks.list()[2].review,'accepted');
  PLinks.linkRefs(a,r,resultLink(a,r,{accepted:true,review:'review C',reason:'Fixed'}));assert.equal(negativeEvidence(i,{...opts,links:PLinks.list()}).length,0);
});
