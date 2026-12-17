import test from 'node:test';import assert from 'node:assert/strict';import {initializeStock,inspectStock,applyReceipt} from '../../pillars/quartermaster/receipt-contract.mjs';
const stock=()=>({id:'s1',name:'Synthetic stock',onHand:8});
const c=(id,kind,quantity,orderId='o1',unit='each')=>({id,kind,quantity,orderId,unit,at:'2026-12-14T17:00:00Z'});
const start=()=>initializeStock(stock(),{unit:'each',confirmedCount:8,expectedUnchanged:8}).row;
function add(row,cmd){const r=applyReceipt(row,cmd,row.procurement.rev);assert.equal(r.ok,true,r.error);return r.row;}
test('V4.1 receipt fixture: 8 + 3 once = 11; partial/final delivery, return and immutable history',()=>{let r=start();const original=JSON.stringify(r);const p=add(r,c('p1','plan',5));assert.equal(JSON.stringify(r),original);assert.equal(p.onHand,8);r=add(p,c('b1','purchase',5));assert.equal(r.onHand,8);const receipt=c('r1','receive',3);r=add(r,receipt);assert.equal(r.onHand,11);assert.equal(inspectStock(r).orders[0].stage,'partial delivery');const again=applyReceipt(r,receipt,0);assert.equal(again.ok,true);assert.equal(again.replayed,true);assert.equal(again.row,r);assert.equal(r.procurement.events.length,3);r=add(r,c('r2','receive',2));assert.equal(r.onHand,13);assert.equal(inspectStock(r).orders[0].stage,'received');r=add(r,c('t1','return',1));assert.equal(r.onHand,12);assert.equal(inspectStock(r).orders[0].returned,1);});
test('unit mismatch, stale revision, reused ID, excessive receipt/return and outside write fail without mutation',()=>{let r=add(add(start(),c('p1','plan',5)),c('b1','purchase',5));r=add(r,c('r1','receive',3));const raw=JSON.stringify(r);for(const [cmd,rev] of [[c('x','receive',3),3],[c('x','receive',1,'o1','box'),3],[c('x','receive',1),2],[c('r1','receive',2),3],[c('x','return',4),3],[c('x','receive',-1),3],[c('x','receive',1.5),3]])assert.equal(applyReceipt(r,cmd,rev).ok,false);assert.equal(JSON.stringify(r),raw);assert.equal(applyReceipt({...r,onHand:20},c('x','receive',1),3).ok,false);});
test('cancelled remainder retains actual quantity and permits bounded return',()=>{let r=add(add(start(),c('p1','plan',5)),c('b1','purchase',5));r=add(r,c('r1','receive',3));r=add(r,c('cancel1','cancel',0));assert.equal(r.onHand,11);assert.equal(inspectStock(r).orders[0].stage,'cancelled remainder');assert.equal(applyReceipt(r,c('r2','receive',1),4).ok,false);r=add(r,c('t1','return',1));assert.equal(r.onHand,10);});
test('legacy unknown, mismatched observed count, conflicting unit or damaged ledger are not silently reset',()=>{assert.equal(initializeStock({...stock(),onHand:null},{unit:'each',confirmedCount:null,expectedUnchanged:null}).ok,false);assert.equal(initializeStock(stock(),{unit:'each',confirmedCount:9,expectedUnchanged:8}).ok,false);assert.equal(initializeStock({...stock(),unit:'box'},{unit:'each',confirmedCount:8,expectedUnchanged:8}).ok,false);assert.equal(initializeStock({...stock(),procurement:null},{unit:'each',confirmedCount:8,expectedUnchanged:8}).ok,false);let r=add(start(),c('p1','plan',5));const bad={...r,procurement:{...r.procurement,rev:99}};assert.equal(applyReceipt(bad,c('b1','purchase',5),99).ok,false);});

test('42-QUARTERMASTER-05: reserve four of ten, consume two available, available four; replay once',()=>{
 let r=initializeStock({id:'s1',onHand:10},{unit:'each',confirmedCount:10,expectedUnchanged:10}).row;
 r=add(r,c('reserve1','reserve',4,'req1'));assert.deepEqual([inspectStock(r).onHand,inspectStock(r).reserved,inspectStock(r).available],[10,4,6]);
 const use=c('use1','consume',2,'use-ref');r=add(r,use);assert.deepEqual([inspectStock(r).onHand,inspectStock(r).reserved,inspectStock(r).available],[8,4,4]);
 const replay=applyReceipt(r,use,1);assert.equal(replay.replayed,true);assert.equal(replay.row,r);
 const raw=JSON.stringify(r);for(const cmd of [c('bad1','consume',5,'use2'),c('bad2','reserve',5,'req2'),c('bad3','release',5,'req1'),c('bad4','consume-reserved',1,'absent'),c('bad5','reserve',1,'req1','box')])assert.equal(applyReceipt(r,cmd,r.procurement.rev).ok,false);assert.equal(JSON.stringify(r),raw);
 r=add(r,c('use2','consume-reserved',2,'req1'));assert.deepEqual([inspectStock(r).onHand,inspectStock(r).reserved,inspectStock(r).available],[6,2,4]);
 r=add(r,c('rel1','release',2,'req1'));assert.deepEqual([inspectStock(r).onHand,inspectStock(r).reserved,inspectStock(r).available],[6,0,6]);
});
test('returns cannot take stock committed to another reservation',()=>{
 let r=add(add(start(),c('p1','plan',3)),c('b1','purchase',3));r=add(r,c('r1','receive',3));r=add(r,c('hold','reserve',10,'req1'));assert.equal(inspectStock(r).available,1);
 assert.equal(applyReceipt(r,c('ret','return',2),r.procurement.rev).ok,false);
 r=add(r,c('ret','return',1));assert.equal(inspectStock(r).available,0);
});
