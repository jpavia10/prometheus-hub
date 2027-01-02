import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Woods,SELF,SET,cellAt } from "../../pillars/mythos/fort/js/woods.js";
import { wildWood,saplingCell,cellOf,bareOf } from "../../pillars/mythos/fort/js/flora.js";
import { saplings } from "../../pillars/mythos/fort/js/saplings.js";

const now=1800000000000,road=()=>10;
const land={heightAt:()=>1,forestAt:()=>0,tile:()=>0,plotAt:()=>null,campMeadow:()=>true};
function stand(){return new Woods(land,road,null,[2500,2500],now);}

test("locally baked forms stay small and each species gains branches with age",()=>{
  assert.equal(saplings.length,10);
  const len=saplings.map(data=>{
    const b=Buffer.from(data,"base64");
    let count=0,i=0;
    while(i<b.length){
      const n=b[i++];
      assert.ok(n>0&&n<=8);
      if(!count)assert.deepEqual([...b.slice(i,i+3)],[128,0,128]);
      i+=(n+1)*4;
      count++;
    }
    assert.equal(i,b.length);
    return count;
  });
  for(const i of [1,2,4,5,7,8,9])assert.ok(len[i]>len[i-1]);
  const path="pillars/mythos/fort/js/saplings.js";
  assert.ok(readFileSync(path).length<8192);
  assert.ok(readFileSync("sw.js","utf8").includes("./"+path));
});
test("normal and winter cells advance together, with no extra tree or harvestable logs",()=>{
  for(const kind of ["oak","pine","birch","cedar","beech","ash"]){
    const w=stand(),t=w.sprout(2500,2500,kind,2.4,now,true);
    const cells=new Set();
    for(const fraction of [0,.15,.31,.52,.81,1]){
      const time=now+fraction*SELF;
      const out=wildWood(land,...cellAt(t.key),road,w,true,time);
      assert.equal(out.n,1);
      assert.equal(out.stumps.length,0);
      const g=w.grown(t.key,time),cell=saplingCell(kind,g);
      assert.ok(Math.abs(out.A[3]-g*t.s)<1e-6);
      if(g<.76){
        cells.add(cell);
        assert.ok(cell>=0&&cell<16);
        assert.equal(out.B[0],cell+16);
        assert.equal(out.B[2],cell+16+(cell<6?6:0));
      }else{
        assert.equal(out.B[0],cellOf(kind,t.a));
        assert.equal(out.B[2],bareOf(kind,t.b));
      }
      assert.equal(w.fit({...t,g}),g*t.s>1.7);
    }
    assert.equal(cells.size,kind==="pine"||kind==="cedar"?4:3);
    const reload=new Woods(land,road,w.save(),[2500,2500],now);
    const draw=woods=>wildWood(land,...cellAt(t.key),road,woods,true,now+SELF*.33);
    assert.deepEqual(draw(w),draw(reload));
    const fallback=wildWood(land,...cellAt(t.key),road,w,false,now);
    assert.ok(fallback.B[0]<16&&fallback.B[2]<16);
  }
  assert.equal(saplingCell("willow",.35),-1);
});
test("a long session refreshes a growing cell only once per size change, including the last step",()=>{
  const w=stand();
  const a=w.sprout(2500,2500,"oak",2,now),b=w.sprout(2503,2500,"birch",2,now);
  w.news.length=0;
  w.refreshGrowth(now+1000);
  assert.deepEqual(w.news,[]);
  w.refreshGrowth(now+.25*SELF);
  assert.deepEqual(w.news.splice(0),[cellAt(a.key)]);
  const cut=now+.3*SELF;
  w.fell(a.key,cut);
  w.plant(a.key,cut);
  w.news.length=0;
  w.refreshGrowth(cut+SET);
  assert.equal(w.cut.has(a.key),false);
  assert.deepEqual(w.news.splice(0),[cellAt(b.key)]);
  assert.equal(w.grown(a.key,cut+SET),1);
  const copy=new Woods(land,road,w.save(),[2500,2500],cut+SET);
  assert.equal(copy.grown(a.key,cut+SET),1);
  w.refreshGrowth(now+SELF);
  assert.deepEqual(w.news.splice(0),[cellAt(b.key)]);
  w.refreshGrowth(now+2*SELF);
  assert.deepEqual(w.news,[]);
});
