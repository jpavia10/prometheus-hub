import test from 'node:test';
import assert from 'node:assert/strict';
import { cutting, DRIVE as D, localRig, timberOrigin } from '../../pillars/mythos/fort/js/milldrive.js';
import { driveMill, MILL_PARTS, millDeck } from '../../pillars/mythos/fort/js/milliron.js';
import { MODELS } from '../../pillars/mythos/fort/js/models.js';
import { Mesh } from '../../pillars/mythos/fort/js/build.js';
import { coreKey } from '../../pillars/mythos/fort/js/estate.js';
import { footFor } from '../../pillars/mythos/fort/js/pieces.js';
import { RIGS } from '../../pillars/mythos/fort/js/wardrobe.js';

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8, x+' != '+y);
test('Mill teeth mesh, rod reaches both pins, return pawl only feeds between cuts',()=>{
  const [a,b,c]=D.teeth;
  near(D.idler-D.wheel,(a+b)*D.pitch);
  near(D.crank-D.idler,(b+c)*D.pitch);
  let last=0, strokes=0;
  for(let t=0;t<=1000;t++) {
    const p=cutting({t,T:1000});
    near(p.wheel*a+p.idler*b,Math.PI);
    near(p.idler*b+p.pinion*c,Math.PI);
    near(Math.hypot(p.x-D.crank,p.y-p.head),D.rod);
    near(p.head+D.rod*Math.cos(p.angle),p.y);
    near(D.crank-D.rod*Math.sin(p.angle),p.x);
    assert.ok(p.head-.365>.025 && p.head-.015>D.bed+.045);
    assert.ok(p.feed>=last-1e-9);
    if(p.biting){near(p.feed,last);strokes++}
    last=p.feed;
  }
  near(last,1);assert.ok(strokes>400);
});
test('Batch time drives the saw. Stalled, idle and waiting have no false cutting or extra inventory',()=>{
  const call=run=>{ const parts=[];driveMill((...a)=>parts.push(a),run);return parts; };
  const paused=Object.freeze({t:10.21,T:24});
  assert.deepEqual(call(paused),call(paused));
  assert.notDeepEqual(call(paused),call({t:10.78,T:24}));
  const parked=call(null).map(p=>p[0]);
  assert.ok(parked.includes('millSpinWheel') && !parked.includes('millDog') && !parked.includes('sawChip'));
  // The deck holds the raw timber log for log. What has been sawn is in the
  // yard outside, piece for piece (mythos-fort-yardstock.test.mjs).
  const deck=y=>{const v=[];millDeck((name,...at)=>v.push([name,...at]),y);return v};
  assert.deepEqual(deck({goods:{},tray:{}}),[]);
  for(const n of [1,17,40,100]){
    const v=deck({goods:{planks:5,beams:4},tray:{logs:n}});
    assert.equal(v.length,n);
    assert.ok(v.every(q=>q[0]==='ys_pole'));
    assert.equal(new Set(v.map(q=>q.slice(1,4).join())).size,n,'no two in one place');
  }
});
test('Every view of a player sawmill uses three distinct structures with no clock-driven wheel',()=>{
  for (const lod of [0,1,2]) {
    const counts=[];
    for(const l of [1,3,5]) {
      const m=new Mesh(lod); MODELS[coreKey('sawmill',true)](m,l);
      assert.ok(m.p.length>0 && m.p.every(Number.isFinite)); assert.ok(!m.wheel);
      counts.push(m.idx.length);
    }
    assert.equal(new Set(counts).size,3);
    for(const key of Object.keys(MILL_PARTS)){
      const m=new Mesh(lod); RIGS[key](m);
      assert.ok(m.p.length && m.p.every(Number.isFinite),key);
    }
  }
  const town=new Mesh(0);MODELS.big_sawmill(town,5);assert.ok(town.wheel);
});
test('Shaft and bearings turn with the plot, on the same high ground as the building',()=>{
  for(const side of [0,1,2,3]){
    const foot=footFor('sawmill',side);
    const o=timberOrigin({x:8,y:10,foot},{heightAt:(x,y)=>x+y});
    near(o.h,18-foot[0]-foot[1]+foot[2]+foot[3]-.4);
    let v;const rig=localRig({kit:k=>k,push:(...a)=>v=a},o);
    rig('millSpinDrive', D.wheel,D.axle,.075,1.23);
    near(v[1][0]-o.x,Math.cos(o.yaw)*D.wheel+Math.sin(o.yaw)*.075);
    near(v[1][1],o.h+D.axle);
    near(v[1][2]-o.z,Math.cos(o.yaw)*.075-Math.sin(o.yaw)*D.wheel);
    near(v[2][2],1.23);
  }
});

import { campYard, CAMP } from '../../pillars/mythos/fort/js/yardstock.js';
import { unloading, LANDING_PARTS, campStock, campWork, landLoad } from '../../pillars/mythos/fort/js/woodlanding.js';

test('The lifted load starts in place behind the oxen and settles between the skids at all rotations',()=>{
  for(const level of [1,3,5]) for(const side of [0,1,2,3]){
    const b={x:8,y:8,foot:footFor('lumber',side),level};
    const land={heightAt:()=>.5}, origin=timberOrigin(b,land);
    const g={b,x:8,y:9,bx:8,by:10,sd:.3};
    const first=unloading(g,origin,1,.5,0),last=unloading(g,origin,1,.5,1),mid=unloading(g,origin,1,.5,.5);
    near(first.x,8);near(first.z,10+.38);near(first.h,.56);
    near(last.h,.666);near(last.length,.88);
    near(Math.cos(last.a-origin.yaw),0);
    if(level>1)assert.ok(mid.h>last.h+.16);
    const calls=[];
    landLoad({push:(...a)=>calls.push(a),kit:k=>k},land,g,'trunk_oak',1,.5);
    assert.equal(calls.length,level===1?1:3);
    for(const [key,a,params] of calls){
      assert.ok(RIGS[key]);assert.ok([...a,...params].every(Number.isFinite));
    }
  }
});
test('Camp stock belongs to this yard, including species, with no free log on an empty bench',()=>{
  const stock=(logs,woods)=>{const result=[];campStock(k=>result.push(k),{goods:{logs},woods});return result};
  assert.deepEqual(stock(0),[]);
  assert.deepEqual(stock(1),['yardBench']);
  assert.deepEqual(stock(420),['yardBench']);
  // Everything but the length on the bench lies in the camp's own racks.
  const racks=(logs,firewood,woods)=>{const v=[];campYard({goods:{logs,firewood},woods},(...a)=>v.push(a));return v};
  const only=(v,k)=>v.filter(q=>q[0].startsWith(k));
  for(const n of [0,1,2,96,359,420]){
    const v=only(racks(n,0),'ys_pole');
    assert.equal(v.length,Math.max(0,n-1));
    assert.equal(new Set(v.map(q=>q.slice(1,4).join())).size,v.length);
  }
  for(const n of [0,1,60,420])assert.equal(only(racks(0,n),'ys_billet').length,n);
  const pile=racks(96,0,{pine:42,ash:54}).map(q=>q[0]);
  assert.ok(pile.includes('ys_pole_pine')&&pile.includes('ys_pole_ash'));
  // Four hundred and twenty fill the rack to its stakes and no higher.
  const top=Math.max(...only(racks(420,0),'ys_pole').map(q=>q[2]))+CAMP.logs.rise;
  assert.ok(top>.45&&top<=.5,'full is full: '+top);
  for(const l of [1,3,5])for(const lod of [0,1,2]){
    const m=new Mesh(lod);MODELS[coreKey("lumber",true)](m,l);
    assert.ok(m.p.length>0 && m.p.every(Number.isFinite));
  }
  for(const k in LANDING_PARTS){
    const m=new Mesh(0);RIGS[k](m);assert.ok(m.p.length&&m.p.every(Number.isFinite),k);
  }
});
test('Two crew members work one camp bench only while it has timber and staff',()=>{
  const b={id:'a',type:'lumber',foot:footFor('lumber',0),level:1,x:3,y:8};
  const y={b,goods:{logs:40},sawTime:.3}, R={yards:new Map([['a',y]]),work:1};
  const c={S:{cam:{z:30},project:()=>[0,0]},L:{heightAt:()=>1},realm:R,part:()=>({})};
  const actors=()=>{let n=0;campWork(c,{kit:k=>k,push:()=>{}},()=>n++,()=>true,2.6);return n};
  assert.equal(actors(),2); R.work=0;assert.equal(actors(),0);R.work=1;
  y.goods.logs=0;assert.equal(actors(),0); y.goods.logs=40;c.part=()=>null;assert.equal(actors(),0);
});

import { Crowd } from '../../pillars/mythos/fort/js/crowd.js';

test('the same villagers can take the handles after leaving the logging gang', () => {
  const town=new Crowd(), people=[{w:'camp',m:0},{w:'camp',m:0},{w:'farm',m:0}];
  const V={stamp:1,L:people,age:()=>30};
  town.realm={people:V};
  const hire=(key,work)=>town.part(key,p=>p.w===work);
  const farmer=hire('farm-field','farm');
  const a=hire('camp:0/0','camp'), b=hire('camp:0/1','camp');
  assert.ok(a && b && a!==b);
  a.w=b.w='mill';
  V.stamp++;
  assert.equal(hire('mill/saw00','mill'),a);
  assert.equal(hire('mill/saw01','mill'),b);
  assert.equal(hire('camp:0/0','camp'),null);
  assert.equal(hire('farm-field','farm'),farmer);
  assert.equal(hire('mill/saw10','mill'),null);
  assert.equal(new Set(town.cast.values()).size,town.cast.size);
});

test('Both player timber yards respect their plot and common triangle limits, including legacy grades',()=>{
  for(const type of ['lumber','sawmill']){
    const [,,width,depth]=footFor(type);
    for(const level of [1,2,3,4,5])for(const lod of [0,1,2]){
      const m=new Mesh(lod), label=type+' grade '+level+' detail '+lod;
      MODELS[coreKey(type,true)](m,level);
      assert.ok(m.n.every(Number.isFinite) && m.p.length && m.p.every(Number.isFinite),label);
      assert.ok(m.idx.length/3<=[14000,6500,900][lod],label+' triangles '+m.idx.length/3);
      for(let i=0;i<m.p.length;i+=3){
        assert.ok(Math.abs(m.p[i])<width/2+.3 && Math.abs(m.p[i+2])<depth/2+.3,label);
      }
    }
  }
});
