import test from 'node:test';
import assert from 'node:assert/strict';
import { Realm, MORE, MAKES, PILE } from '../../pillars/mythos/fort/js/realm.js';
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
  R.stopped[a.b.id]=true;R.census();R.gain(.025);
  close(a.turn*2,m*.05);close(b.turn,t+b.rate*.025/3);
  close(y.goods.stone,b.rate*.025);close(a.rate,0);
  delete R.stopped[a.b.id];R.census();R.gain(.1);
  close(a.turn*2,m*.05+a.rate*.1);
  L.splice(0,1);R.census();assert.ok(!R.quarries.has(a.b.id));
});
test('No new cut while stores or the landing are full, the game is instant, or the town is asleep',()=>{
  const b=pit(2500),R=town([b]),q=R.quarries.get(b.id),y=R.yards.get(quarryKey(b));
  R.res.stone=R.cap.stone;R.gain(.075);close(q.turn,0);
  R.res.stone=0;y.goods.stone=PILE;R.gain(.075);close(q.turn,0);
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
