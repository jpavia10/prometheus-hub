import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {surveyRoad} from "../../pillars/mythos/fort/js/roadwork.js";
import {boxOf} from "../../pillars/mythos/fort/js/haul.js";
import {plot,pack,unpack} from "../../pillars/mythos/fort/js/site.js";
import {Sites} from "../../pillars/mythos/fort/js/sites.js";
const land={heightAt:(x,z)=>.028*x+.019*z,name:()=>null};
const elbow=[[1,1],[1,2],[1,3],[1,4],[2,4],[3,4]];
const tiles=(points,type="street")=>points.map(([x,y])=>({x,y,type,level:1}));
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
function plan(points=elbow,kind="street"){
  const T=tiles(points,kind);
  const w={tiles:T.map(t=>({x:t.x,y:t.y,was:[],up:[t]})),k:"lay"};
  const fake={L:land,R:{works:{a:w},w:{get:()=>[]}},S:{standing:()=>[]},ground:Sites.prototype.ground};
  const q=Sites.prototype.stretch.call(fake,w).now;
  assert.equal(q.plan,boxOf(w).plan);
  return q;
}
test("all eight turns follow terrain, share joins and stay on paid tiles",()=>{
  const dirs=[[0,1],[1,0],[0,-1],[-1,0]];
  for(const [i,[x,z]] of dirs.entries())for(const turn of [1,3]){
    const [dx,dz]=dirs[(i+turn)%4];
    const T=tiles([[3-x,3-z],[3,3],[3+dx,3+dz]]);
    const rows=surveyRoad(T,land,1,2,.3);
    assert.equal(rows.length,15);
    for(const [k,row] of rows.entries()){
      const tile=T[Math.floor(k/5)];
      if(k)for(let j=0;j<=2;j++)row.start[j].forEach((v,n)=>eq(v,rows[k-1].end[j][n]));
      for(const [a,b,c] of [...row.start,...row.end]){
        assert.ok(Math.abs(a+1-tile.x-.5)<=.500001);
        assert.ok(Math.abs(c+2-tile.y-.5)<=.500001);
        eq(b+.3,land.heightAt(a+1,c+2));
      }
    }
  }
});
test("crews grade in draw order then lay individual stones on a bend",()=>{
  const q=plan(),job=plot(q,null,18,()=>true,{crew:2,audit:true});
  assert.deepEqual(job.phases.map(t=>t.name),["ground","footing"]);
  assert.equal(job.phases[0].count,30);
  assert.equal(job.phases[1].count,135);
  assert.ok(job.cues.some(q=>q.gear==="hoe"));
  assert.ok(job.cues.some(q=>q.gear==="hammer"&&q.load==="carrystone"));
  const strip=job.pieces.filter(t=>t[6]==="ground");
  assert.ok(strip[0][2]<strip[1][2]&&strip.at(-1)[0]>strip.at(-2)[0]);
  for(const t of job.pieces)assert.ok(t[3]>=0&&t[3]<t[4]&&t[4]<=1);
  const [packet]=pack(job);
  const copy=unpack(structuredClone(packet));
  assert.ok(copy.mesh.p.every(Number.isFinite));
  assert.equal(copy.mesh.idx.length%3,0);
  assert.ok(readFileSync("sw.js","utf8").includes("./pillars/mythos/fort/js/roadwork.js"));
});
test("dirt uses earthwork, dismantling reverses and other surfaces keep the original builder",()=>{
  const q=plan([[1,1],[2,1],[3,1]],"road");
  const job=plot(q,null,12,()=>true,{audit:true});
  assert.deepEqual(job.phases.map(p=>p.name),["ground"]);
  assert.ok(job.cues.every(c=>c.load==null));
  const pull=plot(null,q,12,()=>true,{audit:true});
  assert.ok(pull.phases.every(t=>t.removing));
  assert.ok(pull.pieces[0][0]>pull.pieces.at(-1)[0]);
  for(const kind of ["plaza","farm","quarry","bridge"])
    assert.equal(surveyRoad(tiles(elbow,kind),land,1,1,0),null);
});
test("a single tile or diagonal drag never paves a neighbour",()=>{
  for(const points of [[[3,3]],[[2,2],[3,3]],[[3,3],[3,4],[4,4],[4,3]]]){
    const job=plot(plan(points),null,9,()=>true,{audit:true});
    for(const [x,,z] of job.pieces)assert.ok(points.some(([a,b])=>x>=a&&x<=a+1&&z>=b&&z<=b+1));
  }
});
test("grass clears only inside the order and returns when the job leaves",()=>{
  const box=plan();
  const jobs=new Map([["bend",{tiles:elbow,job:{box},roadRows:box.plan.split("/")}]]);
  const bare=(x,y)=>Sites.prototype.bare.call({jobs},x,y);
  for(const [x,y] of elbow)assert.equal(bare(x+.3,y+.6),true);
  for(const [x,y] of [[2.5,2.5],[3.4,1.9],[.99,3.1],[2.5,5.01]])assert.equal(bare(x,y),false);
  jobs.clear();
  assert.equal(bare(1.1,1.5),false);
});
