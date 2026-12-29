import test from 'node:test';
import assert from 'node:assert/strict';
import { Fields,CROPS } from '../../pillars/mythos/fort/js/fields.js';
import { Realm } from '../../pillars/mythos/fort/js/realm.js';
import { Haul } from '../../pillars/mythos/fort/js/haul.js';
import { fieldLane, fieldView, fieldLabel, harvestLots, harvestStack, layHarvest, rowsUsed, HARVEST_PARTS } from '../../pillars/mythos/fort/js/harvest.js';
import { RIGS } from '../../pillars/mythos/fort/js/wardrobe.js';
import { rig } from '../../pillars/mythos/fort/js/traffic.js';

function field(transpose=false,irregular=false) {
  const town=[];
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)if(!irregular || i!==2 || j===0)
    town.push({id:i+"-"+j,type:"farm",x:2500+(transpose?j:i),y:2500+(transpose?i:j),level:1,owner:"joseph",rotation:0});
  const none=()=>0, world={town:()=>town,plot:{x0:2125,y0:2125,center:[2500,2500]},
    camp:[2495,2496],name:(x,y)=>town.some(q=>q.x===x&&q.y===y)?"farm":0,
    get:()=>[],stack:()=>[],loft:none,steps:none,h:none,top:none,foot:none,climb:none,wet:none,steep:none};
  const R=new Realm(world,null),H=new Haul(R),F=new Fields(R,[]),f=F.L[0];
  R.census();R.places();R.res.food=100;R.larder={bread:100};
  const y=R.yards.get("field|"+f.id);
  return {R,H,F,f,y,town,world};
}

test("the camera follows the same lane in both directions across gaps and headlands",()=>{
  for(const turn of [true,false])for(const odd of [true,false]){
    const {F,f}=field(turn,odd);
    for(const ph of ['plough','sow','reap']){
      f.ph=ph;
      const p=F.plan(f);
      for(const s of p.S){
        f.t=s.at+s.w*.48;
        const N=F.now(f), before=F.save(), a=fieldView(F,f,1,0);
        const lanes=Array.from({length:p.n},(_,r)=>fieldLane(f,N,r)).filter(Boolean);
        if(!s.turn)assert.equal(lanes.length,s.T.length);
        assert.ok(lanes.length);
        const first=lanes[0];
        assert.ok(Math.hypot(a.x-first.x,a.z-first.z)<.15);
        for(const i of [0,1,2])for(let side=0;side<4;side++){
          const view=fieldView(F,f,i,side);
          assert.ok(Object.values(view).every(Number.isFinite));
        }
        assert.deepEqual(F.save(),before);
      }
    }
  }
});

test("all eight harvests produce only their own physical output, with partial and overflow counts",()=>{
  for(const crop of Object.keys(CROPS)){
    const {F,f,y}=field();
    F.choose(f,crop,true);
    if(crop!=="rest"){
      for(let i=0;i<2400&&f.ph!=="reap";i++)F.step(1);
      assert.equal(f.ph,"reap");
      F.step(4);
    }
    const lots=harvestLots(y),before=JSON.stringify(y.goods);
    const {pieces,reserve}=harvestStack(lots);
    assert.deepEqual(lots.map(([kind])=>kind),crop==="rest"?[]:Object.keys(CROPS[crop].ware||{[crop]:1}));
    for(const [kind,total] of lots){
      const kg=pieces.filter(p=>p.kind===kind);
      assert.equal(kg.reduce((s,p)=>s+p.n,0)+(reserve[kind]||0),total);
      for(const p of kg)assert.ok(RIGS[p.kit],p.kit);
    }
    const seen=[];
    layHarvest({heap:(id,sig,cb)=>cb((...a)=>seen.push(a))},{heightAt:()=>0},y.k,y);
    assert.equal(seen.length,pieces.length+rowsUsed(lots));
    assert.equal(JSON.stringify(y.goods),before);
  }
  for(const n of [0,1,5,10,11,79,80,81,360,959,960,961,1e6]){
    const {pieces,reserve}=harvestStack([['wheat',n]]);
    assert.ok(pieces.length<=96);
    assert.equal(new Set(pieces.map(p=>[p.u,p.h,p.v].join())).size,pieces.length);
    assert.equal(pieces.reduce((s,p)=>s+p.n,0)+(reserve.wheat||0),n);
  }
  for(const k in HARVEST_PARTS)for(const lod of [0,1,2]){
    const m=rig(k,lod);
    assert.ok(m.p.every(Number.isFinite)&&m.idx.length>0&&m.idx.length<6000,k);
  }
});

function mixed(){
  const a=field(),{y,H}=a;
  y.goods={food:45};y.kinds={rye:18,oats:15,beans:12};
  H.look=100;
  const h={x:y.x,y:y.y,id:10,st:"lift",yard:y.k,cart:true,t:0,load:{food:25}};
  H.hands=[h];return {...a,h};
}
test("a mixed pickup retains each crop through collection and unloading",()=>{
  const {H,R,f,y,h}=mixed();
  assert.doesNotMatch(fieldLabel(R,f,2)[1],/in transit/);
  H.step(.1);
  assert.equal(h.st,"back");
  assert.equal(y.goods.food,20);
  assert.match(fieldLabel(R,f,2)[1],/25 in transit/);
  h.st="put";h.t=0;H.step(.1);
  assert.equal(R.res.food,125);
  H.settle();H.settle();
  assert.equal(R.res.food,145);
  assert.deepEqual(R.larder,{bread:100,rye:18,oats:15,beans:12});
});
test("a save with field stock and a mixed cart restores it exactly once without turning it into bread",()=>{
  const {R,H,world}=mixed();
  H.step(.1);
  const snap=JSON.parse(JSON.stringify(R.save(1e12)));
  assert.equal(snap.res.food,120);assert.equal(snap.heaps[0][2].food,25);
  const copy=new Realm(world,snap,1e12);
  const transport=new Haul(copy,snap.heaps);
  transport.settle();copy.pantry();
  assert.equal(copy.res.food,145);
  assert.deepEqual(copy.larder,{bread:100,rye:18,oats:15,beans:12});
  assert.deepEqual(R.larder,{bread:100});
});

import { fieldCarrier, cropCart } from '../../pillars/mythos/fort/js/harvest.js';
import { cropShares } from '../../pillars/mythos/fort/js/fields.js';
test("only a collected load can be followed and its partial sheaves stay distinct",()=>{
  const {H,R,F,h,f}=mixed();
  assert.equal(fieldCarrier(R,f),undefined);
  assert.equal(cropCart(h),null);
  H.step(.1);
  assert.equal(fieldCarrier(R,f),h);
  const cart=cropCart(h);
  assert.deepEqual(cart.map(a=>a[4]),["cut_rye_10","cut_rye_8","cut_oats_7"]);
  assert.ok(Object.values(fieldView(F,f,3,0,h)).every(Number.isFinite));
  assert.equal(fieldLabel(R,f,3,h)[1],"18 rye · 7 oats");
  H.gather();assert.equal(fieldCarrier(R,f,h),undefined);
  assert.deepEqual(R.larder,{bread:100,rye:18,oats:15,beans:12});
});
test("legacy heap saves keep their format and a damaged fourth element cannot create food",()=>{
  const {world}=mixed();
  const R=new Realm(world,null);R.res.food=30;R.larder={bread:30};
  const old=[[2500,2500,{food:21}]];
  assert.deepEqual(new Haul(R,old).save(),old);
  const H=new Haul(R,[[2500,2500,{food:21},{wheat:400,rye:-6,flax:1,constructor:3}]]);
  assert.deepEqual(H.save()[0][3],{wheat:21});
  H.gather();assert.equal(R.res.food,51);assert.equal(R.larder.wheat,21);
  assert.deepEqual(cropShares({wheat:12,rye:4},undefined),{});
});

test("without a granary a field load travels to the camp instead of unloading on its own tile",()=>{
  const {H,R,h,world}=mixed();
  H.step(.1);
  assert.equal(h.store,"");
  assert.deepEqual(h.path.P.at(-1),world.camp);
  assert.ok(h.path.L>1);
  assert.equal(R.res.food,100);
});
