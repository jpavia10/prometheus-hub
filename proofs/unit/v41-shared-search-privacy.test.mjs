import test from 'node:test';import assert from 'node:assert/strict';import {loadManifests,searchRecords,commands} from '../../deck/core/reach.js';
const key='prometheus.sylade.approvedFixture';
const decl={key,collection:'public-fixture',kind:'example',title:'title',visibility:'public',publicFields:['title','text']};
const m={manifest:1,id:'sylade',name:'Synthetic public fixture',state:'live',route:'pillars/sylade/',visibility:'public',owns:[key],records:[decl],search:[{key,kind:'example',title:'title',text:['text'],open:'#rec={id}',visibility:'public'}],commands:[{id:'open',label:'Open presence',open:'',words:['presence']}]};
test('shared search reads only approved public fields and denies private/protected stores before reading',async()=>{
 const oldFetch=globalThis.fetch,oldStore=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),oldResolver=Object.getOwnPropertyDescriptor(globalThis,'PRec');const calls=[];
 const rows=[{id:'public',visibility:'public',title:'Canary public',text:'Approved'},{id:'private',visibility:'private-local',title:'Canary PRIVATE'},{id:'missing',title:'Canary missing'},{id:'encrypted',visibility:'public',encrypted:true,title:'Canary encrypted'},{id:'protected',visibility:'public',protected:true,title:'Canary protected'}];
 const other=(id,route,k)=>({...m,id,route,owns:[k],records:[{...decl,key:k}],search:[{...m.search[0],key:k}]});
 try{globalThis.fetch=async url=>({ok:true,json:async()=>url.includes('/sylade/')?m:url.includes('/hearth/')?other('hearth','pillars/hearth/','prometheus.hearth.assets'):url.includes('/aether/')?other('elysium','pillars/elysium/','prometheus.midas.summary'):null});
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem(k){calls.push(k);assert.equal(k,key);return JSON.stringify(rows);}}});
 delete globalThis.PRec;await loadManifests();const results=searchRecords('canary');assert.equal(results.length,1);assert.equal(results[0].href,'pillars/sylade/#rec=public');assert.equal(results[0].title,'Canary public');assert.deepEqual(calls,[key]);assert.ok(commands('presence').length);
 Object.defineProperty(globalThis,'PRec',{configurable:true,value:{ref:()=> 'synthetic',visibility:()=> 'private'}});assert.equal(searchRecords('canary').length,0);
 }finally{globalThis.fetch=oldFetch;if(oldStore)Object.defineProperty(globalThis,'localStorage',oldStore);else delete globalThis.localStorage;if(oldResolver)Object.defineProperty(globalThis,'PRec',oldResolver);else delete globalThis.PRec;}
});
