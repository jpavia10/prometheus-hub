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

import {storeFor, furnish} from '../../pillars/mythos/fort/js/stores.js';
import {rackPlan,placeLots} from '../../pillars/mythos/fort/js/granary.js';
import {paintStock,townStores} from '../../pillars/mythos/fort/js/stockyard.js';
import {model} from '../../pillars/mythos/fort/js/draw.js';
import {rig} from '../../pillars/mythos/fort/js/traffic.js';
import {insideOf} from '../../pillars/mythos/fort/js/inside.js';
import {Mesh} from '../../pillars/mythos/fort/js/build.js';

const mixed={wheat:209,rye:60,barley:81,beans:74,fruit:51,honey:39,bread:80,greens:34};
const attach=R=>{R.haul={kept:()=>({...R.res,flour:23,cheese:11,smoked:18,milk:12})};return R;};
test("each grade holds its full advertised stock in unique supported slots, including partial crates",()=>{
 for(let l=1;l<=5;l++){
   const b=site("g",l), cap=capacity(b,"food");
   const I=insideOf("big_granaryyard:"+l,"granary",model,6);
   assert.equal(I.floors,l>3?2:1);
   const rooms=Array.from({length:I.floors},(_,f)=>I.draw(new Mesh(0),f).anchors);
   for(const goods of [{},{beans:1},{honey:9},mixed,{...mixed,wheat:cap-sumStock(mixed)+mixed.wheat},{bread:cap}]){
     const R=attach(town([b],goods)), q=storeFor(R,b);
     const sums={},positions=new Set();
     assert.deepEqual(q.reserve,{});
     for(const [i,lots] of [q.yard,...q.rows].entries()){
       placeLots(lots,!i,(kit,x,y,z,g,n)=>{
         const key=[i,x,y,z].join();
         assert.ok(!positions.has(key)); positions.add(key);
         assert.ok(n<=PIECE&&n>0);
         sums[g]=(sums[g]||0)+n;
         assert.ok(Math.abs(x)>.18 && Math.abs(x)<(i?.66:.82));
         assert.ok(i?Math.abs(z)<.43:z>.59&&z<.89);
         assert.ok(y>=0&&y<.16);
       });
       if(!i||i>I.floors)continue;
       let count=0;
       furnish(R,{b,f:i-1,at:[3,0,3,0],k:1},rooms[i-1],{kit:k=>k,push:(k,t)=>{
         if(k!=="lot_slat")assert.equal(k,lots[count++].kit);
         assert.ok(t.every(Number.isFinite));
       }});
       assert.equal(count,lots.length);
     }
     assert.deepEqual(sums,goods);
   }
 }
});
test("a warehouse no longer swallows the granary. Rotated skids, stock list and shelves share the same parcels",()=>{
 const w=site("w",2,"warehouse");
 for(let r=0;r<4;r++){
   const b=site("g",5,"granary",r),R=attach(town([w,b],mixed));
   const q=storeFor(R,b),s=storeFor(R,w);
   assert.deepEqual(s.inside,{flour:23,cheese:11,smoked:18,milk:12});
   assert.deepEqual(q.stock,mixed);
   const L={heightAt:()=>0}, seen=[];
   const S={cam:{z:130},project:()=>[5,5],w:390,h:844,laid:{heap:(id,sig,draw)=>{if(id==="gg")draw((...args)=>seen.push(args))}}};
   paintStock({S,L,R,ground:()=>0},.34);
   assert.deepEqual(seen.map(a=>a[0]),q.yard.map(p=>p.kit));
   for(const [,x,h,z,yaw] of seen){
     assert.equal(yaw,r*Math.PI/2);
     assert.ok((x-13)*Math.sin(yaw)+(z-13)*Math.cos(yaw)>.60);
   }
   R.res.food=0;
   assert.equal(storeFor(R,b).count,0);
   R.res.food=sumStock(mixed);R.works.g={k:"up"};R.cap.food=700;
   assert.equal(townStores(R).granaries.length,0);
   assert.equal(storeFor(R,w).inside.wheat,209);
 }
});
test("all containers can be instanced. Unusual extensions retain their off-rack reserve",()=>{
 const stock={wheat:9,rye:8,barley:7,beans:5,fruit:4,honey:3,bread:2,greens:1,eggs:2,fish:5,ham:9,mutton:3,venison:1,cheese:4,smoked:6,food:7,flour:5};
 const p=rackPlan({stock,level:1});
 for(const {kit} of p.rows[0]){
   const B=rig(kit);
   assert.ok(B.idx.length&&B.p.every(Number.isFinite),kit);
 }
 const big=rackPlan({stock:{wheat:1e8},level:5});
 const shown=[...big.yard,...big.rows.flat()].reduce((n,p)=>n+p.n,0);
 assert.equal(shown+big.reserve.wheat,1e8);
});

import {Realm} from '../../pillars/mythos/fort/js/realm.js';
import {Trades} from '../../pillars/mythos/fort/js/trades.js';
import {Fields} from '../../pillars/mythos/fort/js/fields.js';

test("live town steps move grain through the mill, the warehouse and the bakery, then back into the granary",()=>{
 const X=2500,Y=2500;
 const block=(type,dx,dy)=>({...site(type+dx+"_"+dy,1,type),x:X+dx,y:Y+dy,owner:"joseph",rotation:0});
 const g=block("granary",-6,5), w=block("warehouse",-6,0);
 const mill=block("windmill",0,0), baker=block("bakery",4,0);
 const buildings=[w,g,mill,baker,...[0,1,2].map(j=>block("house",-14,2*j-18)),
   ...Array.from({length:12},(_,j)=>block("farm",6+j%4,3+Math.floor(j/4)))];
 const blank=()=>0, world={
   plot:{x0:2125,y0:2125,center:[X,Y]},town:()=>buildings,get:()=>[],stack:()=>[],
   name:(x,y)=>buildings.find(b=>{
     const [i,j,a,d]=b.foot||[0,0,1,1];
     return x>=b.x-i&&x<b.x-i+a&&y>=b.y-j&&y<b.y-j+d;
   })?.type||0,
   loft:blank,steps:blank,h:blank,top:blank,foot:blank,climb:blank,wet:blank,steep:blank
 };
 const R=new Realm(world,null);
 new Haul(R);new Trades(R);new Fields(R,null);
 R.peace=true;R.census();R.res.food=365;R.larder={wheat:240,bread:125};
 const seen=new Set();
 for(let t=0;t<2500;t++){
   R.step(.1); R.events.length=0;
   if(!(t%5)){
     const p=townStores(R), stock=p.granaries[0].stock;
     assert.equal(sumStock(stock),Math.floor(R.haul.kept().food));
     if(stock.wheat<210)seen.add("withdrawal");
     if(R.yards.get(mill.id)?.run?.out.flour===20)seen.add("grinding");
     if(p.yards[0].inside.flour>0)seen.add("flour");
     if(R.yards.get(baker.id)?.run?.out.food===17)seen.add("baking");
     if(stock.bread>140)seen.add("bread");
     if(stock.beans>0)seen.add("harvest");
   }
 }
 assert.deepEqual([...seen].sort(),["baking","bread","flour","grinding","harvest","withdrawal"]);
 // Pausing a view and reopening a save never create a second inventory.
 const saved=R.save(1234), count=storeFor(R,g).count;
 for(let i=0;i<6;i++)assert.equal(storeFor(R,g).count,count);
 assert.deepEqual(R.save(1234),saved);
 const copy=new Realm(world,JSON.parse(JSON.stringify(saved)));
 new Haul(copy);copy.census();
 const after=townStores(copy);
 assert.equal(after.count,Math.floor(copy.haul.kept().food));
 assert.equal(after.count,after.granaries[0].count+after.base.count+after.excess.count);
});

import {warehouseShelves} from '../../pillars/mythos/fort/js/stores.js';
test("the warehouse stock list shares the same finite shelves and reserve as the draw",()=>{
 const inside={iron:4800,flour:827,cheese:40,smoked:12,tools:14,cloth:1};
 const rows=warehouseShelves(inside,2);
 assert.deepEqual(rows.map(r=>r.length),[56,56,1]);
 const seen={};
 for(const [g,n] of rows.flat())seen[g]=(seen[g]||0)+n;
 assert.deepEqual(seen,{cheese:40,smoked:12,flour:500,iron:1620,tools:14,cloth:1});
 const grand=rackPlan({level:5,stock:{bread:4950}});
 assert.equal(grand.rows[0].length,288);
 assert.equal(grand.rows[1].length,207);
});
