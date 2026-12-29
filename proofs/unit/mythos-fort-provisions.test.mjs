import test from 'node:test';
import assert from 'node:assert/strict';
import {provisionPlan, parcelFor, sumStock, capacity} from '../../pillars/mythos/fort/js/provisions.js';
import {PIECE} from '../../pillars/mythos/fort/js/goods.js';
import {Haul} from '../../pillars/mythos/fort/js/haul.js';
import {footFor} from '../../pillars/mythos/fort/js/pieces.js';
import {ROOM} from '../../pillars/mythos/fort/js/realm.js';

const site=(id,level=1,type='granary',r=0)=>({id,level,type,foot:footFor(type,r),x:12,y:12});
const town=(list,larder={},food=sumStock(larder))=>({
  w:{town:()=>list,camp:[1,2]},works:{},res:{food},larder,pantry(){assert.fail("draw mutated stock");},
  cap:{food:700+list.reduce((n,b)=>n+capacity(b,"food"),0)}
});
test("food is a read-only division of stock on hand, excluding mills, salvage, carts and paid deliveries in transit",()=>{
  const R=town([site("g")],{wheat:27,greens:2});
  const H=new Haul(R);
  R.works.a={need:{food:30},got:{food:4}};
  H.hands=[{st:"carry",w:"a",load:{food:12}},{st:"load",w:"a",load:{food:6}},
    {st:"put",load:{food:41}}];
  H.heaps=[{goods:{food:65}}];
  R.yards=new Map([["mill",{goods:{food:50},tray:{grain:20}}]]);
  const kept=H.kept();
  assert.equal(kept.food,29+30-4-12);
  const plan=provisionPlan(R,kept);
  assert.deepEqual(plan.granaries[0].stock,{wheat:27,greens:2,reserved:14});
  assert.deepEqual(R.larder,{wheat:27,greens:2});
  assert.equal(R.res.food,29);
  H.hands[1].st="carry";
  assert.equal(provisionPlan(R,H.kept()).reserved,8);
});
test("mixed last units conserve every variety across capacities, camp, keep and overflow",()=>{
  const K=site("k",1,"keep"), sites=[site("g1"),site("g2",3),site("g3",4),K];
  for(let food=0;food<12000;food+=29){
    const kinds={wheat:Math.floor(food*.23),honey:Math.floor(food*.11),eggs:Math.floor(food*.26)};
    kinds.rye=food-sumStock(kinds);
    const R=town(sites,kinds), p=provisionPlan(R,{food}), sums={};
    for(const q of [...p.granaries,p.base,p.keep,p.excess]){
      assert.equal(sumStock(q.stock),q.count);
      assert.ok(q.count>=0 && q.count<=(q.cap??Infinity));
      for(const [g,n] of Object.entries(q.stock))sums[g]=(sums[g]||0)+n;
    }
    for(const [g,n] of Object.entries(kinds))assert.equal(sums[g]||0,n);
    assert.ok(p.base.count<=700 && p.keep.count<=600);
    assert.equal(p.excess.count,Math.max(0,food-R.cap.food));
  }
});
test("old grade during upgrade, no benefit from foundations or moving, partial untagged stock and stale saves",()=>{
  const b=site("g",5), R=town([b],{wheat:40,rye:40},23.25);
  for(const k of ["up","move","down"]){
    R.works.g={k};
    assert.equal(provisionPlan(R,R.res).granaries.length,0);
  }
  R.works.g={k:"grow",was:site("g",2)};
  const p=provisionPlan(R,R.res);
  assert.equal(p.granaries[0].cap,Math.round(900*ROOM(2)));
  assert.deepEqual(p.granaries[0].stock,{wheat:11,rye:11,food:1});
  assert.equal(p.loose,.25);
  delete R.works.g;
  assert.equal(provisionPlan(R,R.res).granaries[0].cap,4950);
  R.larder={};R.res.food=100;
  assert.deepEqual(provisionPlan(R,R.res).granaries[0].stock,{food:100});
  for(const g of ["honey","fruit","wheat","rye","beans","flour","cheese","smoked","bread"])
    assert.equal(parcelFor(g).units,PIECE);
  assert.equal(parcelFor("gold").units,100);
});
