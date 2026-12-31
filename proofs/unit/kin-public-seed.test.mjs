import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
test('public Kin household bootstrap contains no personal seed and writes no browser data',()=>{
 const source=readFileSync('pillars/kin/people-seed.js','utf8'),window={};
 let writes=0;const storage={setItem(){writes++},removeItem(){writes++},clear(){writes++}};
 runInNewContext(source,{window,localStorage:storage,sessionStorage:storage});
 assert.equal(window.KIN_PEOPLE,undefined);assert.equal(window.KIN_ITEMS,undefined);assert.equal(writes,0);
});

test('Kin nextBirthday handles Feb 29 leap-day birthdays in non-leap years and rejects malformed dates',()=>{
 const appSrc=readFileSync('pillars/kin/app.js','utf8');
 const el=()=>({innerHTML:'',value:'',style:{},children:[],replaceChildren(){},appendChild(){},addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},reset(){},who:{replaceChildren(){}},pattern:{value:''},start:{value:''},title:{value:''},name:{value:''},role:{value:''},born:{value:''},kind:{value:''},date:{value:''},time:{value:''}});
 const map=new Map();
 const $=s=>{if(!map.has(s))map.set(s,el());return map.get(s);};
 const storeObj={get:(_,d)=>d,set(){},list:()=>[],add:(_,r)=>({id:'1',...r}),remove(){},dump:()=>'{}',load(){}};
 const sandbox={
  window:{},
  document:{querySelectorAll:()=>[]},
  location:{search:''},
  URLSearchParams,
  localStorage:{getItem:()=>null,setItem(){}},
  sessionStorage:{getItem:()=>null,removeItem(){}},
  Date,Math,Number,String,Array,Object,JSON,RegExp,
  PK:{$,h:()=>el(),day:()=>'2026-01-15',toast(){},store:()=>storeObj,download(){},pickFile:async()=>null}
 };
 sandbox.window=sandbox;
 runInNewContext(appSrc,sandbox);
 const nb=sandbox.KIN.nextBirthday;
 const nonLeap=nb('2020-02-29','2026-01-15');
 assert.equal(nonLeap.date,'2026-02-28');
 assert.equal(nonLeap.age,6);
 assert.equal(nonLeap.days,44);
 const leap=nb('2020-02-29','2028-01-15');
 assert.equal(leap.date,'2028-02-29');
 assert.equal(leap.age,8);
 assert.equal(nb('bad-date','2026-01-15'),null);
 assert.equal(nb('','2026-01-15'),null);
});
