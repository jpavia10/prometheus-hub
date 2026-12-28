import test from 'node:test';
import assert from 'node:assert/strict';
import { Realm, MORE, MAKES } from '../../pillars/mythos/fort/js/realm.js';
import { Haul } from '../../pillars/mythos/fort/js/haul.js';
import { quarryPose, quarryKey, BED, BRIDLE, LOAD, FACE, TRACK, MAST, REACH } from '../../pillars/mythos/fort/js/stonework.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);
const pit=(x,l=1)=>({type:'quarry',x,y:2500,level:l,id:'q'+x,rotation:0,owner:'joseph'});
function town(L){
  const w={town:()=>L,plot:{x0:2125,y0:2125,center:[2500,2500]},camp:[2480,2500],
    name:()=>'',get:()=>0,stack:()=>0,h:()=>2,top:()=>2,loft:()=>0,steps:()=>0,
    climb:()=>2,foot:()=>null,wet:()=>false,steep:()=>false,grade:()=>1};
  const R=new Realm(w,null,1e12);
  new Haul(R);R.census();R.res.stone=0;
  return R;
}
test('Each tile follows only its own share of real stone receipts, even after pickup and census',()=>{
  const L=[pit(2500),pit(2501,3),pit(2504,5)], R=town(L);
  const [a,b,c]=L.map(q=>R.quarries.get(q.id)), y=R.yards.get(quarryKey(a.b));
  assert.equal(R.yards.size,2);
  const m=MAKES.quarry.stone*R.work*R.joy;
  close(a.rate,m);close(b.rate,m*MORE(3));close(c.rate,m*MORE(5));
  R.gain(.05);
  close(a.turn*2,a.rate*.05); close(b.turn*3,b.rate*.05);close(c.turn*4,c.rate*.05);
  close(y.goods.stone,2*a.turn+3*b.turn);
  const t=b.turn; y.goods.stone=0;
  R.pauseProduction(a.b.id,true);R.gain(.025);
  close(a.turn*2,m*.05);close(b.turn,t+b.rate*.025/3);
  close(y.goods.stone,b.rate*.025);close(a.rate,0);
  R.pauseProduction(a.b.id,false);R.gain(.1);
  close(a.turn*2,m*.05+a.rate*.1);
  L.splice(0,1);R.census();assert.ok(!R.quarries.has(a.b.id));
});
test('No new cut while stores or the landing are full, the game is instant, or the town is asleep',()=>{
  const b=pit(2500),R=town([b]),q=R.quarries.get(b.id),y=R.yards.get(quarryKey(b));
  R.res.stone=R.cap.stone;R.gain(.075);close(q.turn,0);
  R.res.stone=0;y.goods.stone=420;R.gain(.075);close(q.turn,0);
  y.goods.stone=0;R.instant=true;R.gain(.075);close(q.turn,0);
  R.instant=false;R.asleep=true;R.gain(.075);close(q.turn,0);
  R.asleep=false;R.gain(.075);assert.ok(q.turn>0);
});
test('The crane pivots, the gantry travels straight, the skids never fly and the block is set down before release',()=>{
  for(const grade of [1,2,3]){
    for(let i=0;i<=1000;i++){
      const t=i/1000,p=quarryPose(grade,t);
      if(grade===3)close(Math.hypot(p.x,p.z-MAST),REACH);else close(p.z,TRACK);
      if(grade===1)close(p.rise,0);
      if(t<.30||t>=.82)close(p.rise,0);
      if(t<.30)close(p.blockX,-FACE);
      if(t>=.82)close(p.blockX,FACE);
      if(p.loaded)close(p.hook-(BED+p.rise+LOAD),BRIDLE);
      close(p.line+p.hook,p.top);
      assert.ok(p.line>0);
      close(p.drum*.036,p.hook-(BED+LOAD+BRIDLE));
    }
  }
});

import { drawStone, STONE_PARTS } from '../../pillars/mythos/fort/js/quarrykit.js';
import { Mesh } from '../../pillars/mythos/fort/js/build.js';
import { model } from '../../pillars/mythos/fort/js/draw.js';
import { RIGS } from '../../pillars/mythos/fort/js/wardrobe.js';
import { quarryOrigin } from '../../pillars/mythos/fort/js/stonework.js';
test('The actual scene key builds inside one tile, and every arm, sling and wheel is registered in the worker',()=>{
  const looks=new Set();
  for(const l of [1,3,5])for(const lod of [0,1,2]){
    const m=new Mesh(lod);
    model(m,'quarryFace:'+l);
    assert.ok(m.p.length && m.p.every(Number.isFinite) && m.n.every(Number.isFinite));
    if(!lod)looks.add(m.idx.length);
    assert.ok(m.idx.length/3<=[1000,800,300][lod]);
    for(let i=0;i<m.p.length;i+=3)assert.ok(Math.abs(m.p[i])<=.5 && Math.abs(m.p[i+2])<=.5);
  }
  assert.equal(looks.size,3);
  for(const l of [1,3,5]){
    const m=new Mesh(0);
    model(m,'quarryPreview:'+l);
    assert.ok(m.p.length && m.p.every(Number.isFinite) && m.n.every(Number.isFinite));
    assert.ok(Math.max(...m.p.filter((_,i)=>i%3===1))>[.21,.74,.95][(l-1)/2]);
  }
  for(const key of Object.keys(STONE_PARTS)){
    const mesh=new Mesh(0);
    RIGS[key](mesh);
    assert.ok(mesh.p.length && mesh.p.every(Number.isFinite) && mesh.n.every(Number.isFinite),key);
  }
});
test('Cable, sling and block remain aligned in all four directions, including on raised land',()=>{
  for(let rotation=0;rotation<4;rotation++)for(const grade of [2,3]){
    const b={...pit(2500),rotation},o=quarryOrigin(b,{heightAt:()=>2.56});
    for(const t of [.2,.31,.55,.68,.731,.822,.881,.96]){
      const parts=new Map(),T={kit:key=>key,push:(k,a,v)=>parts.set(k,{a,v})};
      drawStone(T,o,grade,t,true);
      const line=parts.get('millSpinCable'), hook=parts.get('stoneHook'),block=parts.get('stoneLoad');
      close(line.a[1]+line.v[0]+.001,o.h+quarryPose(grade,t).top);
      for(const i of [0,2]){
        close(line.a[i],hook.a[i]);
        if(t<.84)close(block.a[i],hook.a[i]);
      }
      assert.equal(parts.has('stoneSling'),t<.84);
      assert.equal(parts.has('stoneJib'),grade===3);
    }
  }
});

test('Pausing the last face stops receipts now and leaves its rack for a porter',()=>{
  const b=pit(2500,5),L=[b],R=town(L),q=R.quarries.get(b.id),key=quarryKey(b);
  R.gain(.07);
  const y=R.yards.get(key), cut=q.turn, goods=y.goods.stone, before=R.res.stone;
  R.pauseProduction(b.id,true);
  close(R.res.stone,before);
  assert.equal(R.yards.get(key),y);
  assert.equal(R.quarryWait(q),'Work paused');
  close(q.rate,0);
  R.gain(.08);
  close(y.goods.stone,goods);close(q.turn,cut);
  R.pauseProduction(b.id,false);
  R.gain(.03);
  close(y.goods.stone,goods+q.rate*.03);close(q.turn,(cut+q.rate*.03/4)%1);
  R.pauseProduction(b.id,true);
  L.length=0;R.census();
  assert.equal(R.quarries.size,0);assert.equal(R.yards.size,0);
});
