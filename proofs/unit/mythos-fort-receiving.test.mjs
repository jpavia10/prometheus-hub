import test from 'node:test';
import assert from 'node:assert/strict';
import {yardShares,placeRack,paintStock} from '../../pillars/mythos/fort/js/stockyard.js';
import {roomFor,fillBays,fillHome,furnish,stockList} from '../../pillars/mythos/fort/js/stores.js';
import {footFor} from '../../pillars/mythos/fort/js/pieces.js';
import {insideOf} from '../../pillars/mythos/fort/js/inside.js';
import {rig} from '../../pillars/mythos/fort/js/traffic.js';
import {Mesh} from '../../pillars/mythos/fort/js/build.js';
import {model} from '../../pillars/mythos/fort/js/draw.js';
const house=(level=1)=>({type:"warehouse",level,id:"store"+level,x:10,y:12,foot:footFor("warehouse",0)});
const stock={ore:56,coal:71,brick:128,ashlar:43,stone:877,logs:15,beams:70,planks:46,iron:29,food:159,tools:18,cloth:3,furniture:4,gold:102};
test('the open yard, drying shed and indoor share partition every unit exactly once',()=>{
 const sites=yardShares(stock,[house(),house(2),house(4)]);
 for(const [g,n] of Object.entries(stock)) {
   assert.equal(sites.reduce((s,y)=>s+(y.inside[g]||0)+(y.bays.find(b=>b.g===g)?.count||0),0),n,g);
 }
 for (const {bays,inside} of sites){
   for(const g of ['food','iron','gold','cloth','tools'])assert.ok(!bays.some(b=>b.g===g));
   for(const g of ['stone','ashlar','brick','ore','coal','logs']) assert.equal(inside[g],undefined);
   for(const bay of bays)placeRack(bay,true,null,(name,x,h,z)=>{
     assert.ok([-.92,0,.92].every(d=>Math.abs(x-d)>.14));
     assert.ok(z<.99&&z>.47&&Math.abs(x)<1.5);
   });
 }
});
test('a roof-off store can be emptied, restocked, rotated and revisited without false sacks',()=>{
 const anchors=[0,1,2].map(bay=>({x:0,y:.1,z:0,a:0,bay})), p=[];
 fillBays({},anchors,0,()=>assert.fail('empty'));
 fillBays({food:21,cloth:10,tools:4,iron:27,gold:160},anchors,0,(a,name)=>p.push([a.bay,name]));
 assert.equal(p.filter(x=>x[1]==="p_iron").length,27);
 assert.equal(p.filter(x=>x[1]==="bin_sack"&&x[0]===0).length,3);
 assert.equal(p.filter(x=>x[1]==="bin_lock"&&x[0]===1).length,2);
 for(const name of new Set(p.map(x=>x[1])))assert.ok(rig(name).idx.length);
 assert.equal(roomFor('furniture'),2);
 const b=house(), R={works:{},w:{town:()=>[b]},haul:{kept:()=>({iron:1})}};
 let seen;
 furnish(R,{b,at:[1,2,3,Math.PI/2],k:1,f:0},anchors,{kit:n=>n,push:(n,v)=>{seen=v;}});
 assert.ok(Math.abs(seen[0]-.978)<1e-6&&seen[2]>3);
});
test('shelves on every storey, a working pantry on the ground floor, no invented home deliveries',()=>{
 for(let l=1;l<=5;l++){
   const I=insideOf('big_warehouseyard:'+l,'warehouse',model,3);
   for(let f=0;f<I.floors;f++){
     const seats=I.draw(new Mesh(0),f);
     assert.deepEqual([...new Set(seats.anchors.map(a=>a.bay))],[0,1,2]);
   }
 }
 const d=insideOf('home_21/10_0_0.0_house:2','house',model,7),U=d.draw(new Mesh(0),0);
 assert.ok(U.anchors.length);
 const seen=[];
 fillHome({},U.anchors[0],()=>assert.fail("empty cupboard"));
 fillHome({food:2,water:1,firewood:4},U.anchors[0],(_,name)=>seen.push(name));
 assert.equal(seen.length,7);assert.equal(seen.filter(n=>n==="bin_loaf").length,2);
});
test('a granary never duplicates the camp food and building on the rack corner relocates it',()=>{
 const have={food:28,beams:70}, G={type:"granary",id:"g",foot:[0,0,2,2]}, seen=[];
 const R={w:{town:()=>[G],camp:[10.5,10.5]},works:{},haul:{kept:()=>have}};
 const L={name:(x,z)=>x===9&&z===10?"house":null,heightAt:()=>1};
 const S={cam:{z:50},project:()=>[0,0],w:320,h:600,laid:{heap:(id,s,f)=>f((...p)=>seen.push(p))}};
 paintStock({S,L,R},1);
 assert.equal(seen.length,70);assert.ok(seen.every(p=>p[3]>11));assert.equal(have.food,28);
});
