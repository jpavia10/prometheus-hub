import test from 'node:test';
import assert from 'node:assert/strict';
import { Realm } from '../../pillars/mythos/fort/js/realm.js';
import { Haul } from '../../pillars/mythos/fort/js/haul.js';
import { connectedSites, pitLayout, PIT_DIRS, pitXY } from '../../pillars/mythos/fort/js/extraction.js';
import { quarryKey, pitStage, pitStock, pitCart } from '../../pillars/mythos/fort/js/stonework.js';
import { quarryWork } from '../../pillars/mythos/fort/js/quarrykit.js';
import { model } from '../../pillars/mythos/fort/js/draw.js';
import { Mesh } from '../../pillars/mythos/fort/js/build.js';
import { watchLabel } from '../../pillars/mythos/fort/js/woodwatch.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);
const pit=(x,y=2500,level=5)=>({type:'quarry',x,y,level,id:pitXY(x,y),rotation:0,owner:'joseph'});
const rect=(w,h,l=5)=>Array.from({length:w*h},(_,i)=>pit(2502+i%w,2500+Math.floor(i/w),l));
function town(L){
  const w={town:()=>L,plot:{x0:2125,y0:2125,center:[2500,2500]},camp:[2480,2500],
    name:()=>'',get:()=>0,stack:()=>0,h:()=>2,top:()=>2,loft:()=>0,steps:()=>0,
    climb:()=>2,foot:()=>null,wet:()=>false,steep:()=>false,grade:()=>1};
  const R=new Realm(w,null,1e12);
  new Haul(R);R.census();R.res.stone=0;
  return R;
}
function render(R){
  const parts={}, T={kit:name=>name,push:(k,a,v)=>(parts[k]??=[]).push({a,v})};
  const S={project:()=>[0,0],cam:{z:130}}, L={heightAt:()=>1};
  quarryWork({realm:R,S,L,part:()=>null},T,()=>{},()=>true);
  return parts;
}
test('Connected cut has one open approach, no rails across gaps and no interior retaining walls',()=>{
  for(const tiles of [rect(4,3),rect(2,2),rect(1,1),rect(1,11),
    rect(4,4).filter(({x,y})=>x===2502||x===2505||y===2503)]){
    const {grid,sites}=pitLayout(tiles,[2480,2500]);
    assert.equal(sites.length,1);
    const [s]=sites;
    assert.equal(s.heads.length,1);
    assert.equal(s.cells.filter(c=>c.landing).length,1);
    assert.equal(s.dock.mask&(1<<s.dock.exit),0);
    assert.equal(s.route.at(-1),s.dock);
    assert.equal(s.route.length,Math.max(...s.cells.map(t=>t.distance))+1);
    let links=0;
    for(const t of s.cells){
      assert.equal(t.rails&~t.mask,0);
      if(t!==s.dock)assert.equal(t.next.distance,t.distance-1);
      for(const [i,[dx,dy]] of PIT_DIRS.entries()){
        const adjacent=grid.get(pitXY(t.x+dx,t.y+dy));
        assert.equal(!!(t.mask&(1<<i)),!!adjacent);
        if(t.rails&(1<<i)){
          assert.ok(adjacent.rails&(1<<((i+2)%4)));
          links++;
        }
      }
    }
    assert.equal(links,2*(s.cells.length-1));
    const reversed=pitLayout([...tiles].reverse(),[2480,2500]).sites[0];
    assert.deepEqual(s.cells.map(t=>t.signature),reversed.cells.map(t=>t.signature));
    assert.deepEqual(s.route.map(t=>t.id),reversed.route.map(t=>t.id));
  }
});

test('Joining and removing a bridge across a collection cell keeps stock visible exactly once',()=>{
  const L=[pit(2500),pit(2502)], R=town(L), y=R.yards.get(quarryKey(L[0]));
  y.goods.stone=17.25;
  function check(n){
    assert.equal(R.pitPlan.sites.length,n);
    close(R.pitPlan.sites.reduce((a,s)=>a+pitStock(s),0),17.25);
    close(connectedSites(R,'quarry').reduce((a,s)=>a+s.staging.totalWaiting,0),17.25);
    assert.equal(render(R).p_stone.length,17);
    assert.equal(R.yards.size,1);
    assert.equal(y.goods.stone,17.25);
  }
  check(2);
  L.push(pit(2501)); R.census(); check(1);
  L.pop(); R.census(); check(2);
  const selected=L.find(b=>b.id!==y.b.id);
  assert.match(watchLabel(R,selected)[1],/0 awaiting pickup/);
});

test('A receipt drives the shared cart. A pause, vanishing load or camera change cannot mint stone',()=>{
  const L=rect(4,3), R=town(L), plan=R.pitPlan, [s]=plan.sites;
  assert.equal(s.yards.length,2);
  assert.equal(new Set(s.yards.map(y=>pitXY(y.x,y.y))).size,1);
  assert.ok(s.yards.every(y=>Math.floor(y.x)===s.dock.x && Math.floor(y.y)===s.dock.y));
  assert.ok(new Set(s.cells.map(t=>pitStage(t.face))).size>8);
  const rate=s.cells.reduce((n,t)=>n+t.face.rate,0);
  const first=render(R);
  assert.equal(first.stoneJib.length,1);
  assert.equal(first.pitTruck.length,1);
  assert.equal(first.p_stone,undefined);
  R.gain(12.5/rate);
  close(pitStock(s),12.5);
  assert.ok(s.transport>0);
  const moving=render(R);
  assert.notDeepEqual(first.pitTruck,moving.pitTruck);
  assert.equal(moving.p_stone.length,12);
  const pos=s.transport;
  R.census(); assert.equal(R.pitPlan,plan);
  R.res.stone=R.cap.stone;R.gain(1);
  close(s.transport,pos);
  assert.deepEqual(render(R).pitTruck,moving.pitTruck);
  for(const y of s.yards)y.goods.stone=0;
  assert.equal(render(R).p_stone,undefined);
  close(s.transport,pos);
  assert.doesNotMatch(JSON.stringify(R.save(1e12)),/pitPlan|dockYaw|pitTruck|phaseOffset/);
});

test('Gantry, crane and loading bay are site decisions across all five saved grades',()=>{
  for(let grade=1;grade<=5;grade++){
    const R=town(rect(2,2,grade)), [s]=R.pitPlan.sites, p=render(R);
    assert.equal(s.grade,grade);
    assert.equal(p.stoneJib?.length||0,Number(grade>=4));
    assert.equal(p.stoneTrolley?.length||0,Number(grade===3));
    assert.equal(p.pitTruck?.length||0,Number(grade>1));
    assert.equal(p.millSpinStoneWheel?.length||0,grade<4?0:grade===4?1:2);
    assert.ok(s.cells.every(t=>t.site===s));
    assert.equal(new Set(s.cells.map(t=>watchLabel(R,t.face.b)[1])).size,1);
    R.gain(.01); const at=s.transport;
    for(const b of R.w.town())R.pauseProduction(b.id,true);
    R.gain(.8); close(s.transport,at);
  }
});

test('Terrain, deck and equipment stay inside their tile at every level of detail',()=>{
  for(const [name,count] of Object.entries({pitFloor:2,pitLedge:4,pitRail:5,pitCut:2,pitHead:5,pitDock:5})){
    for(let n=1;n<=count;n++)for(const lod of [0,1,2]){
      const m=new Mesh(lod);model(m,name+':'+n);
      assert.ok(m.idx.length>0&&m.p.every(Number.isFinite)&&m.n.every(Number.isFinite),name);
      assert.ok(m.p.every((v,i)=>i%3===1?v>-.21&&v<1.1:Math.abs(v)<.515),name+':'+n);
    }
  }
});

test('The follow view shares the real shuttle pose, turns continuously and unloads into the same pile',()=>{
  const R=town(rect(4,3)), [s]=R.pitPlan.sites,L={heightAt:()=>1};
  s.yards[0].goods.stone=9.75;
  let last=null;
  for(let i=0;i<501;i++){
    s.transport=i/500;
    const p=pitCart(s,L);
    assert.equal(p.load,i<250?6:0);
    assert.ok(R.pitPlan.grid.get(pitXY(Math.floor(p.x),Math.floor(p.z))));
    if(last)assert.ok(Math.hypot(last.x-p.x,last.z-p.z)<.06);
    if(i%25===0){
      const parts=render(R);
      const [x,h,z,yaw]=parts.pitTruck[0].a;
      assert.deepEqual([x,h,z,yaw],[p.x,p.h,p.z,p.yaw]);
      assert.equal(parts.p_stone.length,9);
    }
    last=p;
  }
  close(pitStock(s),9.75);
});
