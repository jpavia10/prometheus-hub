import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { travelPrep } from '../../kit/travel-prep.mjs';
const R='prometheus.', trip='odyssey/trip/t';
const storeKeys={'odyssey/trip':'odyssey.trips','kairos/event':'kairos.events','garage/schedule':'garage.services','garage/mt07-schedule':'garage.mt07.services','bastion/item':'bastion.items','quartermaster/stock':'quartermaster.stock'};
const actualRecords=new URL('../../kit/records.js',import.meta.url);
function fixture(overrides={}, today='2027-01-01') {
 const data={ [R+'odyssey.trips']:[{id:'t',name:'Coast',start:'2027-01-05',end:'2027-01-08',car:true,cold:true}], [R+'kairos.events']:[{id:'e',title:'Appointment',date:'2027-01-05'}], [R+'garage.services']:[{id:'g',name:'Oil'},{id:'late',name:'Later'},{id:'early',name:'Early'}], [R+'garage.mt07.services']:[{id:'bike',name:'Bike chain'}], [R+'bastion.items']:[{id:'b',name:'Cold kit',location:'bag',category:'warmth',expiry:'2027-01-03'},{id:'h',name:'House supply',location:'house',category:'warmth',expiry:'2027-01-03'}], [R+'quartermaster.stock']:[{id:'s',name:'Batteries',onHand:1,par:2},{id:'ok',name:'Tape',onHand:2,par:2}], [R+'bus.deadlines']:[{source:'kairos',ref:'e',date:'2027-01-05'},{source:'garage',kind:'service',ref:'garage/schedule/g',date:'2027-01-08'},{source:'garage',kind:'service',ref:'garage/schedule/late',date:'2027-01-09'},{source:'garage',kind:'service',ref:'garage/schedule/early',date:'2027-01-04'},{source:'garage',kind:'service',ref:'garage/mt07-schedule/bike',date:'2027-01-05'}], [R+'odyssey.away']:{active:true,tripId:'t',until:'2027-01-08'},...overrides};
 let resolve;
 if(fs.existsSync(actualRecords)){
  const ctx=vm.createContext({localStorage:{getItem:k=>data[k]===undefined?null:JSON.stringify(data[k])}});vm.runInContext(fs.readFileSync(actualRecords,'utf8'),ctx);resolve=ctx.PRec.resolve;
 }else if(process.env.PROMETHEUS_FIXTURE_ONLY==='1'){
  // Explicit isolated execution only, not accepted as actual PRec integration proof.
  resolve=s=>{const [p,c,id]=s.split('/');const r=(data[R+storeKeys[p+'/'+c]]||[]).find(x=>String(x.id)===decodeURIComponent(id.split('@')[0]));return {ref:s,found:!!r,title:r?.name||r?.title||null,status:'active'};};
 }else throw Error('Missing kit/records.js; use the real repository checkout for acceptance');
 const before=JSON.stringify(data);const result=travelPrep(trip,{read:k=>data[k],resolve,today});assert.equal(JSON.stringify(data),before);for(const item of result.items)assert.equal(resolve(item.ref).found,true,item.ref);return result;
}
const kind=(r,k)=>r.items.filter(x=>x.kind===k);
test('full trip returns five kinds, no duplicate Kairos obligation',()=>{const r=fixture();assert.deepEqual([...new Set(r.items.map(x=>x.kind))],['obligation','vehicle','gear','supply','home']);assert.equal(kind(r,'obligation').length,1);});
test('trip identity and date window',()=>{const r=fixture();assert.equal(r.trip.ref,trip);assert.deepEqual(r.window,{from:'2027-01-05',to:'2027-01-08'});});
test('service due on return included',()=>assert.ok(kind(fixture(),'vehicle').some(x=>x.ref.endsWith('/g'))));
test('service day after return excluded',()=>assert.ok(!kind(fixture(),'vehicle').some(x=>x.ref.endsWith('/late'))));
test('service day before departure included',()=>assert.ok(kind(fixture(),'vehicle').some(x=>x.ref.endsWith('/early'))));
test('motorcycle service not assumed relevant to car trip',()=>assert.ok(!kind(fixture(),'vehicle').some(x=>x.ref.includes('mt07'))));
test('no car excludes vehicle preparation',()=>assert.equal(kind(fixture({[R+'odyssey.trips']:[{id:'t',name:'Train',start:'2027-01-05',end:'2027-01-08',car:false}]}),'vehicle').length,0));
test('past trip yields no prep items',()=>assert.equal(fixture({},'2027-01-09').items.length,0));
test('empty store gives empty result',()=>assert.deepEqual(fixture({[R+'odyssey.trips']:[]}),{trip:null,window:{from:null,to:null},items:[]}));
test('relevant expired bag gear included; house gear excluded',()=>assert.deepEqual(kind(fixture({},'2027-01-04'),'gear').map(x=>[x.ref,x.status]),[['bastion/item/b','expired']]));
test('stock below par only',()=>assert.deepEqual(kind(fixture(),'supply').map(x=>x.ref),['quartermaster/stock/s']));
test('home status anchored to authoritative trip, not invented home record',()=>assert.deepEqual(kind(fixture(),'home').map(x=>[x.ref,x.status]),[[trip,'armed']]));
test('another trip away state does not arm current trip',()=>assert.equal(kind(fixture({[R+'odyssey.away']:{active:true,tripId:'other',until:'2027-01-08'}}),'home')[0].status,'not-armed'));
test('midnight civil date remains on stated calendar day across time zones',()=>{const r=fixture({[R+'kairos.events']:[{id:'e',title:'Midnight',date:'2027-01-05',time:'00:00'}]});assert.equal(kind(r,'obligation')[0].due,'2027-01-05');});
test('missing and ambiguous bus references are omitted, never fabricated',()=>{const r=fixture({[R+'bus.deadlines']:[{source:'garage',kind:'service',ref:'missing',date:'2027-01-05'},{source:'unknown',ref:'e',date:'2027-01-05'}]});assert.equal(kind(r,'vehicle').length,0);assert.equal(kind(r,'obligation').length,1);});
test('malformed or reversed trip date rejected',()=>assert.equal(fixture({[R+'odyssey.trips']:[{id:'t',name:'Bad',start:'2027-02-30',end:'2027-03-01'}]}).trip,null));
test('a completed bus service does not show as due',()=>assert.equal(kind(fixture({[R+'bus.deadlines']:[{source:'garage',kind:'service',ref:'garage/schedule/g',date:'2027-01-05',done:true}]}),'vehicle').length,0));
