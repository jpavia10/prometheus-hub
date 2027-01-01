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
// The camp and the mill say themselves how they go up (made.js): there the plate
// at the edge of the plot goes up on the tackle, whichever side that is, and it is
// a round timber, so it is not kept waiting for beams. One pit has no such plate.
const own={lumber:[1,1.51],sawmill:[3,1.66]};
for(const [name,need] of Object.entries(bills))test(name+' raises one real member on the paid clock in each direction',()=>{
  for(let face=0;face<4;face++){
    const [level,span]=own[name]||[1,1.86];
    const q=spec(name,level,face), prior=JSON.stringify(q.bill);
    const raw=plot(q,null,secs[name]);
    const [data,transfer]=pack(raw);
    const j=unpack(structuredClone(data,{transfer})),[lift]=j.lifts;
    assert.equal(j.lifts.length,1);
    const at=stage=>j.phases.find(f=>f.name===stage).start;
    close(at('frame'),reach(need,{stone:need.stone}));
    assert.ok(at('frame')>reach(need,{stone:need.stone-1,logs:need.logs}));
    if(!own[name])assert.ok(lift.a>=reach(need,{stone:need.stone,logs:need.logs})-1e-8);
    assert.ok(lift.b<=at('rafters') && at('rafters')<at('roof'));
    if(!own[name])assert.ok(at('roof')>=reach(need,{...need,planks:0})-1e-8);
    assert.ok((lift.b-lift.a)*j.secs>1.5);
    if(!own[name])close(lift.turn,q.plain.yaw);
    else {
      // they pull from outside, over clear ground
      const x=lift.x+.39*Math.sin(lift.turn),z=lift.z+.39*Math.cos(lift.turn),[w,d]=face%2?[2,3]:[3,2];
      assert.ok(x<2491||x>2491+w||z<2508||z>2508+d);
    }
    assert.ok(Math.abs(lift.len-span)<.001,String(lift.len));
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

test('the second pit is built beside the first, which stays; only what changes is taken down, and before anything new stands on it',()=>{
  const q=spec('sawmill',3,0,{logs:72,beams:84,planks:84});
  const j=plot(q,spec('sawmill',2),28);
  ordered(j);
  assert.ok(j.stays>0 && j.stays<1);
  const gone=j.phases.filter(p=>p.removing),roof=j.phases.find(p=>!p.removing && p.name==='roof');
  assert.ok(gone.length && gone.every(f=>f.end<=roof.start));
  assert.equal(plot(q,q,28).lifts.length,0);
  assert.equal(plot(null,q,28).lifts.length,0);
});

test('hewn stock, replacements and short or obstructed jobs respect the original limits',()=>{
  for(const bill of [{logs:380,stone:40},{beams:95,planks:285,ashlar:12,brick:10,lime:5},
      {logs:379,beams:1,stone:40},{planks:380,stone:40},{logs:65,beams:250,rooftile:65,stone:40}]){
    const q=spec('warehouse',1,0,bill);
    const j=plot(q,null,32);
    ordered(j);
    if(bill.logs===380)assert.equal(j.lifts.length,1);
    if(bill.ashlar)close(j.phases.find(p=>p.name==='frame').start,reach(bill,{ashlar:12,brick:10,lime:5}));
    if(bill.beams===1 || bill.planks===380)assert.equal(j.lifts.length,0);
  }
  assert.equal(plot(spec('warehouse',3),null,63,()=>false).lifts.length,0);
  assert.equal(plot(spec('lumber'),null,8).lifts.length,0);
  const q=spec('warehouse');
  for(const name of ['lumber','sawmill'])assert.equal(yardFrame(spec(name)),false,name+' goes through made.js');
  assert.equal(yardFrame(q),true);
  for(const override of [{bond:0},{carried:0},{bill:undefined},{plan:'ccc/ccc'},
    {plain:{key:'big_granaryyard:1'}},{plain:{key:'big_lumber:1'}}])
    assert.equal(yardFrame({...q,...override}),false);
  assert.equal(plot({...q,bond:0},null,32).lifts.length,0);
});

import { Realm } from '../../pillars/mythos/fort/js/realm.js';
import { footFor, tilesOf } from '../../pillars/mythos/fort/js/pieces.js';
import { buildReadout, craftAt, incomingLoad } from '../../pillars/mythos/fort/js/foreman.js';
import { goodsOf } from '../../pillars/mythos/fort/js/goods.js';

// Disposable camp with real payment, hands, stock reservations and hauling.
function camp(list=[],save=null){
  const world={
    plot:{x0:2125,y0:2125,center:[2500,2500]},camp:[2504.6,2502.6],town:()=>list,
    name:(x,y)=>world.get(Math.floor(x),Math.floor(y))[0]?.type||null,
    get:(x,y)=>list.filter(b=>tilesOf(b).some(([i,j])=>i===x&&j===y)),
    bigAt:()=>null,stack:()=>1,steps:()=>0,h:()=>0,top:()=>1,climb:()=>0,
    wet:()=>false,steep:()=>false
  };
  const r=new Realm(world,save,1e12);
  new Haul(r,save?.heaps);
  r.raid.at=1e9;
  if(!save)Object.assign(r.res,{logs:850,beams:650,planks:650,stone:850});
  return r;
}
function pay(r,type,x){
  const b={id:type,type,x,y:2501,foot:footFor(type),rotation:0,level:1,owner:'joseph'};
  const cost=r.toward(b), goods=goodsOf(cost,type,1), before={...r.res};
  assert.equal(r.pay(cost,1,null,goods),true);
  r.w.town().push(b);
  r.changed([b]);
  const w=r.job(b,'up');
  for(const [g,n] of Object.entries(w.need))close(before[g]-r.res[g],n);
  assert.equal(w.bond,1);
  return w;
}

test('the readout and rig survive a real set-aside, save, reload and second site',()=>{
  const r=camp(), w=pay(r,'warehouse',2494),other=pay(r,'sawmill',2499);
  const j=plot(spec('warehouse',1,0,w.need),null,w.T);
  const [l]=j.lifts;
  assert.ok(l);
  for(let i=0;i<3000 && w.t/w.T<(l.a+l.b)*.5;i++){
    r.step(.1);
    for(const site of [w,other]){
      const worked=used(site.need,site.t/site.T,site);
      for(const k in worked)assert.ok(worked[k]<=(site.got[k]||0)+.01);
    }
  }
  assert.ok(l.a<w.t/w.T && w.t/w.T<l.b);
  assert.match(craftAt(w,j),/loading bay/);
  const stopped=w.t;
  w.held=1;
  for(let i=0;i<50;i++)r.step(.1);
  close(w.t,stopped);
  assert.equal(w.hands,0);
  assert.equal(buildReadout(r,'warehouse',j)[0],'Set aside');
  const save=JSON.parse(JSON.stringify(r.save(1e12)));
  const restored=camp(r.w.town(),save), fresh=restored.works.warehouse;
  assert.ok(Math.abs(fresh.t-stopped)<.012);
  assert.deepEqual(fresh.need,w.need);
  const next=plot(spec('warehouse',1,0,fresh.need),null,fresh.T);
  assert.deepEqual(next.lifts,j.lifts);
  fresh.held=0;
  for(let i=0;i<4000 && Object.keys(restored.works).length;i++)restored.step(.1);
  assert.deepEqual(restored.works,{});
  assert.deepEqual(buildReadout(restored,'warehouse'),['Construction complete','100%']);
});

test('a suspended load reports the shortage and a call-off returns its paid materials',()=>{
  // Start with sawn wood above the automatic hand-hewing thresholds.
  const r=camp();
  Object.assign(r.res,{logs:500,beams:900,planks:650});
  // An empty control camp earns the same passive resources over these ticks.
  const control=camp();
  Object.assign(control.res,r.res);
  const tick=dt=>{r.step(dt);control.step(dt);};
  const w=pay(r,'warehouse',2494);
  const j=plot(spec('warehouse',1,0,w.need),null,w.T);
  const at=j.lifts[0];
  for(let i=0;i<3000 && w.t/w.T<at.a+.005;i++)tick(.05);
  assert.ok(w.t/w.T<at.b && w.t/w.T>at.a);
  const stock=JSON.stringify([r.res,w]);
  buildReadout(r,'warehouse',j);
  assert.equal(JSON.stringify([r.res,w]),stock);
  r.cancel('warehouse');
  const b=r.w.town().pop();r.changed([b]);
  for(let i=0;i<1600;i++)tick(.1);
  assert.equal(r.works.warehouse,undefined);
  assert.equal(r.haul.heaps.length,0);
  for(const k in w.need)close(control.res[k],r.res[k]);
});

test('the camera follows only the active delivery and never books its cargo twice',()=>{
  const need=bills.warehouse, got={stone:120,logs:180,beams:20};
  const w={k:'up',t:37*reach(need,got),T:37,wait:true,hands:2,need,got,bond:1,eta:0};
  const cart={cart:true,st:'carry',w:'site',load:{beams:100,planks:60}};
  const haul={started:()=>true,hands:[{w:'other',st:'drop',drops:[{id:'site'}]},cart]};
  const R={works:{site:w},haul,about:()=>({type:'warehouse'})};
  const j=plot(spec('warehouse'),null,w.T),snap=JSON.stringify(R);
  assert.match(craftAt(w,j),/Holding/);
  assert.deepEqual(buildReadout(R,'site',j),['Waits for beams','63% · 20 of 120 beams delivered']);
  assert.equal(incomingLoad(haul,'site'),cart);
  assert.deepEqual(buildReadout(R,'site',j,cart),['Cart on the way','63% · 20 of 120 beams delivered']);
  assert.equal(JSON.stringify(R),snap);
  cart.st='idle';
  assert.equal(incomingLoad(haul,'site'),undefined);
});
