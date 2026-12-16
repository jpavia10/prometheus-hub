import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { boundedResource } from '../../deck/core/boot-resources.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
function storage(seed={}, fail=()=>false) {
  const m=new Map(Object.entries(seed));
  return {get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem(k,v){if(fail(k,v))throw Error('quota');m.set(k,String(v))},removeItem:k=>m.delete(k)};
}
function load(file,names,localStorage,sessionStorage=storage()) {
  const src=fs.readFileSync(path.join(root,file),'utf8').replace(/\bexport\s+(?=(const|function|async function)\b)/g,'');
  // The VM exercises real storage logic; provide the exact new resource dependency.
  const moduleSrc = file === 'deck/core/reach.js' ? src.replace('import {boundedResource} from "./boot-resources.js";', '') : src;
  const ctx=vm.createContext({boundedResource, localStorage,sessionStorage,console});
  return vm.runInContext(moduleSrc+'\n;({'+names+'})',ctx,{filename:file});
}
const backup=keys=>({format:'prometheus-device',keys});
const cap=(data,schema=1)=>({app:'prometheus-deck',format:1,kind:'capability',capability:'a',schema,data});
test('rollback removes keys added by the restore',()=>{
 const l=storage({'prom.deck.a':'old'}), s=storage(), m=load('deck/core/reach.js','restoreAll,rollbackRestore',l,s);
 m.restoreAll(backup({'prom.deck.a':'new','prom.deck.b':'added'})); m.rollbackRestore();
 assert.equal(l.getItem('prom.deck.a'),'old'); assert.equal(l.getItem('prom.deck.b'),null);
});
test('rollbackSaved is false when session storage refuses the snapshot',()=>{
 const l=storage({'prom.deck.a':'old'}), s=storage({},()=>true),m=load('deck/core/reach.js','restoreAll,rollbackRestore',l,s);
 const result=m.restoreAll(backup({'prom.deck.a':'new'})); assert.equal(result.rollbackSaved,false);
});
test('a quota failure in a multi-key restore leaves the original keys intact',()=>{
 const l=storage({'prom.deck.a':'old','prom.deck.b':'old'},(k,v)=>k==='prom.deck.b'&&v==='new'),m=load('deck/core/reach.js','restoreAll',l);
 try {m.restoreAll(backup({'prom.deck.a':'new','prom.deck.b':'new'}));} catch(e){assert.match(String(e),/quota/);}
 assert.equal(l.getItem('prom.deck.a'),'old'); assert.equal(l.getItem('prom.deck.b'),'old');
});
test('an import with a failed persistent write does not report the slice as loaded',()=>{
 const l=storage({},k=>k==='prom.deck.a'),{store}=load('deck/core/store.js','store',l);store.define('a',{init:()=>({notes:[]})});
 let result;try{result=store.importFile(cap({notes:['x']}));}catch{return;}
 assert.equal(l.getItem('prom.deck.a'),null); assert.ok(!result.includes('a'));
});
test('an incompatible no-op import does not replace the last successful undo',()=>{
 const l=storage(),{store}=load('deck/core/store.js','store',l);store.define('a',{init:()=>({notes:[]})});store.update('a',d=>d.notes.push('old'));
 store.importFile(cap({notes:['first']}));try{store.importFile(cap({notes:['incompatible']},99));}catch{} store.undoImport();
 assert.equal(store.get('a').notes[0],'old');
});
test('a local-only deck event does not prevent deleting a mirrored Kairos event',()=>{
 const l=storage({'prometheus.kairos.events':JSON.stringify([{id:'x',title:'X',date:'2027-01-01'},{id:'y',title:'Y',date:'2027-01-02'}])});
 const {mirrorDeckToPillars}=load('deck/core/legacy.js','mirrorDeckToPillars',l);
 mirrorDeckToPillars({get:k=>k==='time'?{events:[{id:'local-only'},{kairosId:'y'}]}:null});
 assert.deepEqual(JSON.parse(l.getItem('prometheus.kairos.events')).map(x=>x.id),['y']);
});
