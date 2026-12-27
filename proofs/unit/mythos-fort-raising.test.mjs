import test from 'node:test';
import assert from 'node:assert/strict';
import { plot, pack, unpack } from '../../pillars/mythos/fort/js/site.js';
import { Haul, used } from '../../pillars/mythos/fort/js/haul.js';
import { sequence } from '../../pillars/mythos/fort/js/raising.js';
import { lacks } from '../../pillars/mythos/fort/js/foreman.js';
import { USE } from '../../pillars/mythos/fort/js/goods.js';

const bill={beams:588,planks:160,stone:533,logs:317};
const home={x0:0,y0:0,plan:'21/10',style:'house',level:2,face:0,carried:1,
  yard:{x:.5,y:2.48,a:0,b:1},bill,bond:1};
const job=plot(home,null,105);
test('the L-house sill waits for all 533 stones and no more',()=>{
  const w={need:bill,got:{stone:533},bond:1,T:105};
  const base=Haul.prototype.reach(w);
  assert.equal(job.phases.find(p=>p.name==='sill').start,base);
  assert.equal(used(bill,.18,w).logs,0);
  assert.equal(used(bill,.18,w).beams,0);
  w.got.stone--;
  assert.ok(Haul.prototype.reach(w)<base);
  assert.equal(lacks(w),'stone');
  w.got={stone:533,logs:60}; w.t=base*w.T;
  assert.deepEqual(Haul.prototype.lies(w),{logs:60});
});
test('new bills, waiting notices, limits and staging share a sequence, saved old bills retain theirs',()=>{
  const need={stone:30,beams:40,brick:20,ashlar:10},got={stone:30};
  const w={need,got,bond:1}, old={need,got};
  assert.deepEqual([...sequence(w)].sort(),[...USE].sort());
  assert.equal(lacks(w),'ashlar');
  assert.equal(lacks(old),'beams');
  assert.equal(used(need,.52,w).beams,0);
  assert.ok(Math.abs(used(need,.52,old).beams-20)<1e-8);
  assert.deepEqual(used(need,.52,old),used(need,.52));
  got.ashlar=10;got.brick=20;
  assert.ok(Haul.prototype.reach(w)>Haul.prototype.reach(old));
});
test('both plates stay paired with their moving slings through a worker round trip',()=>{
  const j=unpack(structuredClone(pack(job)[0]));
  assert.equal(j.lifts.length,2);
  assert.ok(j.lifts[0].b<j.lifts[1].a);
  assert.equal(j.V.length,j.T.length);
  assert.equal(j.V.length/4,j.mesh.p.length/3);
  assert.ok(j.V.every(Number.isFinite)&&j.T.every(Number.isFinite));
  for(const l of j.lifts){
    assert.ok((l.b-l.a)*j.secs>1.4);
    const x=Math.floor(l.x+Math.sin(l.turn)*.28),z=Math.floor(l.z+Math.cos(l.turn)*.28);
    assert.ok(!j.inside(x+.5,z+.5),'feet must stand outside even the low wing');
    const kinds=new Set();
    for(let v=0;v<j.V.length;v+=4){
      if(Math.abs(j.T[v]-l.a)>1e-6 || Math.abs(j.T[v+1]-l.b)>1e-6)continue;
      kinds.add(Math.floor(j.V[v+3]));
    }
    assert.ok(kinds.has(12)&&kinds.has(13));
  }
});
test('an existing house keeps its members and has no new lifting frame',()=>{
  const j=plot(home,home,105);
  assert.equal(j.stays,1); assert.equal(j.lifts.length,0);
});

import { dayOf, whereIs } from '../../pillars/mythos/fort/js/site.js';
test('a solo builder and paired hands reach both tackles in time and keep to the clock',()=>{
  for(let crew=1;crew<=4;crew++)for(let i=0;i<crew;i++){
    const day=dayOf(job,i,crew);
    assert.equal(whereIs(day,job.secs).p[1],0);
    let end=0;
    for(const s of day.L){
      assert.ok(s.t0>=end-1e-9&&s.t1>=s.t0);
      assert.ok(s.t1<=job.secs);
      if(s.w)assert.ok(s.w.len/(s.t1-s.t0)<=1.101);
      else assert.ok(s.t1<=s.c.b*job.secs+1e-6);
      assert.notEqual(s.load,'carrylog');
      end=s.t1;
    }
    if(i<2)for(const l of job.lifts){
      const p=whereIs(day,(l.a+l.b)/2*job.secs);
      assert.equal(p.act,30);assert.equal(p.gear,null);
      assert.equal(p.p[1],0);assert.ok(!job.inside(p.p[0],p.p[2]));
      assert.deepEqual(p,whereIs(day,(l.a+l.b)/2*job.secs));
    }
  }
});
