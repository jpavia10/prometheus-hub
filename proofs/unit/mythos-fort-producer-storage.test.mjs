import test from "node:test";
import assert from "node:assert/strict";
import { Realm, MAKES, producesGoods } from "../../pillars/mythos/fort/js/realm.js";
import { footFor, tilesOf } from "../../pillars/mythos/fort/js/pieces.js";
import { Haul } from "../../pillars/mythos/fort/js/haul.js";
import { Trades, RECIPE } from "../../pillars/mythos/fort/js/trades.js";
import { sum } from "../../pillars/mythos/fort/js/goods.js";
import { Fields } from "../../pillars/mythos/fort/js/fields.js";
import { Fellers } from "../../pillars/mythos/fort/js/fellers.js";
import { snapshotEconomy, verifyConservation } from "../../pillars/mythos/fort/js/inventory.js";
import { buildingInventoryData as card } from "../../pillars/mythos/fort/js/building-inventory.js";
import { outputYard, PILE, FULL } from "../../pillars/mythos/fort/js/production.js";

const now=1e12;
const block=(type,x=2500,y=2500)=>({id:type+x+"_"+y,type,x,y,rotation:0,level:1,foot:footFor(type,0)});
const base=[block("warehouse",2488),block("manor",2488,2488)];
function town(list,save){
  const at=(x,y)=>list.filter(b=>tilesOf(b).some(([a,c])=>a===Math.floor(x)&&c===Math.floor(y)));
  const w={plot:{x0:2125,y0:2125},camp:[2504,2502],town:()=>list,name:(x,y)=>at(x,y).at(-1)?.type,
    get:at,bigAt:()=>null,stack:()=>1,steps:()=>0,h:()=>0,top:()=>1,climb:()=>0,wet:()=>false,steep:()=>false};
  const R=new Realm(w,save,now);
  new Haul(R,save?.heaps);
  new Trades(R);
  new Fields(R,save?.fields||[]);
  R.census();
  return R;
}
function same(a,b) {
  const proof=verifyConservation(snapshotEconomy(a),snapshotEconomy(b),{},.011);
  assert.ok(proof.ok,JSON.stringify(proof.diffs));
}

test("All physical producers supply real limits including stopped businesses",()=>{
  const types=Object.keys(MAKES).filter(t=>RECIPE[t] || Object.keys(MAKES[t]).some(g=>g!=="hands"&&g!=="gold"));
  assert.ok(types.length>=40);
  for(const type of types){
    const b=block(type), R=town([...base,b]);
    assert.ok(producesGoods(type),type);
    for(const paused of [false,true]){
      R.stopped[b.id]=paused;R.census();
      const y=outputYard(R,b),data=card(R,b);
      assert.equal(data?.sourceKind,"astra-live",type);
      assert.equal(data.contractStub,false,type);
      assert.equal(data.capacity,RECIPE[type]?FULL:PILE,type);
      assert.equal(y.internalStore.goods,y.goods);
      assert.equal(y.internalStore.full,false);
      assert.equal(y.full,false);
    }
  }
  assert.equal(producesGoods("forester"),false);
  assert.equal(card(town(base),base[0]).sourceKind,"contract-storage");
});

test("A connected pit has one shared rack, cannot overshoot, and moves only at pickup",()=>{
  const a=block("quarry"),b=block("quarry",2501),R=town([...base,a,b]),y=outputYard(R,a);
  assert.equal(y,outputYard(R,b));
  y.goods.stone=PILE-.25;R.res.stone=0;
  R.gain(200);assert.equal(sum(y.goods),PILE);assert.ok(y.full && y.halted);
  assert.equal(card(R,b).used,PILE);
  R.gain(200);assert.equal(sum(y.goods),PILE);
  const inventory=snapshotEconomy(R);
  R.haul.staff();
  assert.ok(y.halted && R.haul.hands.some(h=>h.yard===y.k));
  const start=R.res.stone;
  for(let i=0;i<2000 && y.halted;i++)R.haul.step(.1);
  assert.ok(!y.halted && sum(y.goods)<PILE && R.res.stone===start);
  assert.ok(card(R,b).outbound.some(h=>h.state==="back"));
  assert.ok(verifyConservation(inventory,snapshotEconomy(R)).ok);
  const saved=town([...base,a,b],JSON.parse(JSON.stringify(R.save(now))));
  same(R,saved);
  assert.equal(card(saved,b).used,Math.floor(y.goods.stone));
  for(let i=0;i<2000 && R.res.stone===start;i++)R.haul.step(.1);
  assert.ok(R.res.stone>start);
  assert.ok(verifyConservation(inventory,snapshotEconomy(R)).ok);
});

test("A 40-piece cut cannot use 39 spaces or debit a tray before the load fits",()=>{
  const b=block("sawmill"),R=town([...base,b]),y=outputYard(R,b);
  Object.assign(R.res,{logs:800,beams:0,planks:0});
  y.goods.beams=FULL-39;y.tray.logs=40;
  R.trades.step(60);assert.equal(y.tray.logs,40);
  assert.equal(R.trades.hands.length,0);assert.ok(!y.run && y.halted && !y.full);
  assert.match(card(R,b).status,/40 spaces/);
  y.goods.beams--;
  R.trades.step(.1);assert.ok(y.run);assert.equal(y.tray.logs,0);
  R.trades.step(60);assert.equal(sum(y.goods),FULL);
  R.trades.step(60);assert.equal(R.trades.made,1);
  assert.equal(card(R,b).isFull,true);
});

test("Saved racks stay local through two reloads, while legacy totals still load once",()=>{
  const a=block("lumber"),b=block("sawmill",2511),f=block("farm",2519),list=[...base,a,b,f];
  let R=town(list);
  outputYard(R,a).goods.logs=PILE;
  Object.assign(outputYard(R,b).goods,{beams:180,planks:80});
  const field=outputYard(R,f);field.goods.food=51;field.kinds.wheat=51;
  R.larder={beans:R.res.food};
  const original={...R.res};
  for(let i=0;i<2;i++){
    const save=JSON.parse(JSON.stringify(R.save(now))),next=town(list,save);
    same(R,next); R=next;
    assert.equal(card(R,a).used,PILE);
    assert.equal(card(R,b).used,FULL);
    assert.equal(outputYard(R,f).kinds.wheat,51);
    for(const g of ["logs","beams","planks","food"])assert.equal(R.res[g],original[g],g);
    assert.equal(R.larder.wheat||0,0);
  }
  const legacy=R.save(now);delete legacy.outputs;
  const old=town(list,legacy);same(R,old);
  assert.equal(old.res.logs,original.logs+PILE);
  assert.equal(card(old,a).used,0);
});

test("Pausing a weaver preserves the rack, batch and tray, demolition refunds once",()=>{
  const b=block("weaver"),list=[...base,b],R=town(list),y=outputYard(R,b);
  y.goods.linen=5;y.tray.flax=28;y.run={need:{flax:14},out:{linen:8},T:25,t:10};
  const before=R.res.flax,finished=R.res.linen;
  R.stopped[b.id]=true;R.census();R.trades.step(100);
  assert.equal(y.run.t,10);assert.equal(y.goods.linen,5);
  assert.equal(R.res.flax,before);list.pop();R.census();R.census();
  assert.equal(R.res.flax,before+42);assert.equal(R.res.linen,finished+5);
});

test("Ripe grain and fibre stay on the stem until there is room for all outputs",()=>{
  for(const crop of ["wheat","hemp"]){
    const land=Array.from({length:8},(_,i)=>block("farm",2500+i)),R=town([...base,...land]);
    const y=outputYard(R,land[0]), f=R.fields.L[0];
    assert.equal(y,outputYard(R,land[7]));
    Object.assign(f,{ph:"reap",crop,want:crop,t:0,plan:null});
    y.goods.food=PILE-.5;R.fields.step(500);
    assert.ok(Math.abs(sum(y.goods)-PILE)<1e-6);
    const at=f.t;assert.ok(at>0 && f.ph==="reap");
    R.fields.step(200);assert.equal(f.t,at);
    R.haul.gather();R.fields.step(500);
    assert.notEqual(f.ph,"reap");
    assert.ok(sum(y.goods)>0 && sum(y.goods)<PILE);
  }
});

test("Concurrent lumber crews account for the whole tree before setting out",()=>{
  const b=block("lumber"),R=town([...base,b]),y=outputYard(R,b),F=new Fellers(R,{});
  const t={k:"oak",s:1,g:1},a={id:b.id},other={id:b.id};
  F.gangs=[a,other];assert.ok(F.reserveTree(a,t,"timber"));
  a.tree=t;y.goods.logs=PILE-a.claim;
  assert.equal(F.reserveTree(other,t,"timber"),false);
  a.tree=null;
  assert.equal(F.reserveTree(other,t,"timber"),true);
});

test("A partly sawn batch and the next tray stay paid and local through a reload",()=>{
  const b=block("sawmill"),list=[...base,b],R=town(list),y=outputYard(R,b);
  Object.assign(R.res,{logs:640,beams:0,planks:0});
  y.tray.logs=80; R.trades.step(11);
  assert.ok(y.run?.t>0);assert.equal(y.tray.logs,40);
  const next=town(list,JSON.parse(JSON.stringify(R.save(now)))),after=outputYard(next,b);
  same(R,next);assert.equal(next.res.logs,640);
  assert.equal(after.run.t,y.run.t);assert.equal(after.tray.logs,40);
  next.trades.step(18);
  assert.equal(sum(after.goods),40);assert.equal(after.tray.logs,40);
});

test("Flour inputs keep their actual varieties through the save and refund",()=>{
  const b=block("windmill"),list=[...base,b],R=town(list),y=outputYard(R,b);
  R.larder={beans:R.res.food};y.tray.grain=20;y.inputKinds={wheat:8,rye:12};
  const next=town(list,JSON.parse(JSON.stringify(R.save(now))));
  assert.equal(next.res.food,R.res.food);
  assert.equal(outputYard(next,b).tray.grain,20);
  list.pop();next.census();
  assert.equal(next.res.food,R.res.food+20);
  assert.deepEqual([next.larder.wheat,next.larder.rye],[8,12]);
});

test("Without a bakery the mill allowance also waits at its door",()=>{
  const b=block("windmill"),f=block("farm",2510),R=town([...base,b,f]),y=outputYard(R,b);
  assert.ok(y.make.food>0);
  R.gain(.1);
  assert.ok(y.goods.food>0);
  const amount=y.goods.food;
  R.stopped[b.id]=true;R.census();R.gain(1);
  assert.equal(y.goods.food,amount);
});

test("A winter relief stack beside blocked logs cannot become spendable by reloading",()=>{
  const b=block("lumber"),list=[...base,b],R=town(list);
  R.res.wood=R.cap.wood;R.res.firewood=0;
  Object.assign(outputYard(R,b).goods,{logs:419,firewood:70});
  const next=town(list,JSON.parse(JSON.stringify(R.save(now))));
  same(R,next);
  assert.deepEqual(outputYard(next,b).goods,{logs:419,firewood:70});
  assert.equal(next.res.firewood,0);
});

test("Small pickups do not starve a blocked landing of the next available cart",()=>{
  const b=block("lumber"),R=town([...base,b]),H=R.haul,y=outputYard(R,b);
  R.res.logs=R.cap.wood;R.res.firewood=0;
  Object.assign(y.goods,{logs:360,firewood:126});y.old=32;
  H.crew();
  for(const h of H.hands)if(h.cart)h.st="carry";
  for(let i=0;i<6;i++)H.staff();
  assert.equal(H.hands.filter(h=>h.yard===y.k).length,3);
  assert.ok(y.old>=32);
  const cart=H.hands.find(h=>h.cart);cart.st="idle";H.staff(true);
  assert.equal(cart.yard,y.k);
  assert.deepEqual(cart.load,{firewood:40});
  assert.equal(y.goods.firewood,126);
  assert.equal(y.old,0);
});
