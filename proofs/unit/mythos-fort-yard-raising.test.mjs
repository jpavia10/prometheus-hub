import test from 'node:test';
import assert from 'node:assert/strict';
import { plot, pack, unpack, dayOf, whereIs } from '../../pillars/mythos/fort/js/site.js';
import { yardFrame } from '../../pillars/mythos/fort/js/raising.js';
import { used, Haul } from '../../pillars/mythos/fort/js/haul.js';

const bills={
  lumber:{stone:26,logs:154,beams:33,planks:33},
  sawmill:{stone:40,logs:171,beams:95,planks:114},
  warehouse:{stone:120,logs:180,beams:120,planks:100}
};
const secs={sawmill:32,lumber:23,warehouse:37};
const spec=(name,level=1,face=0,bill=bills[name])=>({
  x0:2491,y0:2508,carried:1,bond:1,bill,face,level,
  plan:face%2?'11/11/11':'111/111',yard:{x:2491.5,y:2510.48,a:0,b:1},
  plain:{key:'big_'+name+'yard:'+level,k:1,yaw:face*Math.PI/2}
});
const reach=(need,got)=>Haul.prototype.reach({need,got,bond:1});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
const ordered=j=>{
  let edge=0;
  for(const f of j.phases){
    assert.ok(f.start>=edge-1e-8 && f.end>=f.start && f.end<=1,JSON.stringify(f));
    edge=f.end;
  }
  for(let i=0;i<j.T.length;i+=4){
    if(!(j.T[i]<=j.T[i+1] && j.T[i+2]<=j.T[i+3]))
      assert.fail('Invalid timing '+j.T.slice(i,i+4));
  }
};
for(const [name,need] of Object.entries(bills))test(name+' raises one real member on the paid clock in each direction',()=>{
  for(let face=0;face<4;face++){
    const q=spec(name,1,face), prior=JSON.stringify(q.bill);
    const raw=plot(q,null,secs[name]);
    const [data,transfer]=pack(raw);
    const j=unpack(structuredClone(data,{transfer})),[lift]=j.lifts;
    assert.equal(j.lifts.length,1);
    const at=stage=>j.phases.find(f=>f.name===stage).start;
    close(at('frame'),reach(need,{stone:need.stone}));
    assert.ok(at('frame')>reach(need,{stone:need.stone-1,logs:need.logs}));
    assert.ok(lift.a>=reach(need,{stone:need.stone,logs:need.logs})-1e-8);
    assert.ok(lift.b<=at('rafters') && at('rafters')<at('roof'));
    assert.ok(at('roof')>=reach(need,{...need,planks:0})-1e-8);
    assert.ok((lift.b-lift.a)*j.secs>1.5);
    close(lift.turn,q.plain.yaw);
    assert.ok(Math.abs(lift.len-{lumber:1.78,sawmill:2.68,warehouse:1.86}[name])<.001);
    assert.ok(lift.len>1.7 && lift.len<2.8);
    ordered(j);
    assert.ok(j.mesh.p.every(Number.isFinite)&&j.V.every(Number.isFinite)&&j.T.every(Number.isFinite));
    assert.equal(j.T.length,j.mesh.p.length/3*4);
    const kinds=new Set();
    for(let i=0;i<j.T.length;i+=4)if(Math.abs(j.T[i]-lift.a)<1e-6 && Math.abs(j.T[i+1]-lift.b)<1e-6)
      kinds.add(Math.floor(j.V[i+3]));
    assert.ok(kinds.has(12)&&kinds.has(13),'member or slings missing');
    for(let id=0;id<2;id++){
      const day=dayOf(j,id,2), t=(lift.a+lift.b)*.5*j.secs;
      const pos=whereIs(day,t);
      assert.equal(pos.act,30);
      assert.ok(!j.inside(pos.p[0],pos.p[2]));
      close(Math.hypot(pos.p[0]-lift.x,pos.p[2]-lift.z),Math.hypot(lift.span,.39));
      assert.deepEqual(pos,whereIs(day,t));
    }
    assert.equal(JSON.stringify(q.bill),prior);
  }
});

test('twenty of the 120 warehouse beams stop the bearer in midair',()=>{
  const need=bills.warehouse,got={stone:120,logs:180,beams:20};
  const j=plot(spec('warehouse'),null,37),[l]=j.lifts;
  const p=reach(need,got);
  assert.ok(l.a<p && p<l.b);
  close(used(need,p,{bond:1}).beams,20);
  assert.equal(used(need,p,{bond:1}).planks,0);
  assert.ok(reach(need,{...got,beams:120})>l.b);
});

test('the two-pit upgrade strips only changed work and hoists the higher rail',()=>{
  const q=spec('sawmill',3,0,{logs:72,beams:84,planks:84});
  const j=plot(q,spec('sawmill'),28);
  ordered(j);
  assert.ok(j.stays>0 && j.stays<1);
  assert.ok(j.phases.some(p=>p.removing));
  assert.equal(j.lifts.length,1);
  const [l]=j.lifts;
  assert.ok(l.y>1 && l.len>2.76 && j.phases.filter(f=>f.removing).every(f=>f.end<=l.a));
  assert.equal(plot(q,q,28).lifts.length,0);
  assert.equal(plot(null,q,28).lifts.length,0);
});

test('hewn stock, replacements and short or obstructed jobs respect the original limits',()=>{
  for(const bill of [{logs:380,stone:40},{beams:95,planks:285,ashlar:12,brick:10,lime:5},
      {logs:379,beams:1,stone:40},{planks:380,stone:40},{logs:65,beams:250,rooftile:65,stone:40}]){
    const q=spec('sawmill',1,0,bill);
    const j=plot(q,null,32);
    ordered(j);
    if(bill.logs===380)assert.equal(j.lifts.length,1);
    if(bill.ashlar)close(j.phases.find(p=>p.name==='frame').start,reach(bill,{ashlar:12,brick:10,lime:5}));
    if(bill.beams===1 || bill.planks===380)assert.equal(j.lifts.length,0);
  }
  assert.equal(plot(spec('warehouse',3),null,63,()=>false).lifts.length,0);
  assert.equal(plot(spec('lumber'),null,8).lifts.length,0);
  const q=spec('lumber');
  for(const override of [{bond:0},{carried:0},{bill:undefined},{plan:'ccc/ccc'},
    {plain:{key:'big_granaryyard:1'}},{plain:{key:'big_lumber:1'}}])
    assert.equal(yardFrame({...q,...override}),false);
  assert.equal(plot({...q,bond:0},null,32).lifts.length,0);
});
