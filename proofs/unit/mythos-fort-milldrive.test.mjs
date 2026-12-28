import test from 'node:test';
import assert from 'node:assert/strict';
import { cutting, DRIVE as D, localRig, timberOrigin } from '../../pillars/mythos/fort/js/milldrive.js';
import { driveMill, MILL_PARTS, millStock } from '../../pillars/mythos/fort/js/milliron.js';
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
  const stock=y=>{const v=[];millStock(name=>v.push(name),y);return v};
  assert.deepEqual(stock({goods:{},tray:{}}),[]);
  assert.deepEqual(stock({goods:{planks:5,beams:4},tray:{logs:1}}),['millRaw','millBeam','millBoard','millBoard']);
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
