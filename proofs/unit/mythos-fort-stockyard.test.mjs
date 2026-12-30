import test from 'node:test';
import assert from 'node:assert/strict';
import {yardShares,placeRack,yardLine,paintStock} from '../../pillars/mythos/fort/js/stockyard.js';
import {footFor} from '../../pillars/mythos/fort/js/pieces.js';
import {rig} from '../../pillars/mythos/fort/js/traffic.js';
const house=(r=0,level=1)=>({x:40,y:40,type:"warehouse",id:"w"+r,foot:footFor("warehouse",r),level});
const stock={logs:10,beams:70.85,planks:3,food:244,iron:28,stone:361,gold:14,brick:1,firewood:2,ashlar:1};
test('camp holds literal goods and the warehouse shelters provisions',()=>{
 for(const covered of [true,false]){
  const [{bays}]=yardShares(stock,covered?[house()]:[],[0,0]);
  const drawn={};
  for(const bay of bays)placeRack(bay,covered,null,(name,x,h,z,k)=>{
   if(!drawn[name])rig(name);
   drawn[name]=(drawn[name]||0)+1;
   assert.ok(Math.abs(x)<1.5&&Math.abs(z)<(covered?1:.51)&&h<.38&&k>0);
  });
  assert.equal(drawn.p_beams,70);
  assert.equal(drawn.p_stone,361);
  assert.equal(drawn.p_food,covered?undefined:244);
  assert.equal(drawn.yard_planks,3);
 }
});
test('integer partition never doubles or loses the last item and an overfull rack stops',()=>{
 const sites=yardShares({beams:71,stone:1e7},[house(),house(1,3),house(2,2)]);
 assert.equal(sites.reduce((n,s)=>n+s.bays[0].shown,0),71);
 assert.ok(sites.every(s=>s.bays[1].shown===2240));
 const R={w:{town:()=>[house()]},works:{},haul:{kept:()=>({beams:700})}};
 assert.match(yardLine(R),/640 beams \(\+60 in reserve\)/);
});
test('a quarter turn rotates the piles with the loading apron',()=>{
 for(let i=0;i<4;i++){
  const b=house(i), heavy=[], R={w:{town:()=>[b]},works:{},haul:{kept:()=>stock}};
  const L={heightAt:()=>1},S={cam:{z:33},project:()=>[10,10],w:440,h:820,laid:{heap(id,s,cb){cb((...p)=>heavy.push(p))}}};
  assert.equal(paintStock({R,S,L,ground:()=>1},1),1);
  const [{x,z,yaw}]=yardShares(stock,[b]);
  for(const [,X,h,Z] of heavy){
   const d=(X-x)*Math.sin(yaw)+(Z-z)*Math.cos(yaw);
   assert.ok(d>=.47&&d<.98&&h>1);
  }
 }
});
test("a partial load grows upwards and the last stone keeps its own supported slot",()=>{
 const [{bays}]=yardShares({beams:70,stone:8000},[house()]);
 for(const bay of bays){
  const slots=new Set();let top=0;
  placeRack(bay,true,null,(_,x,h,z)=>{
   const layer=Math.round(h/bay.rack[4]);top=Math.max(layer,top);
   if(layer)assert.ok(slots.has([x,layer-1,z].join()));
   slots.add([x,layer,z].join());
  });
  assert.equal(slots.size,bay.shown);assert.ok(top>=6);
 }
});
