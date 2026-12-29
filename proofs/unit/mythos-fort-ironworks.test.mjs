import test from "node:test";
import assert from "node:assert/strict";
import { Hearths } from "../../pillars/mythos/fort/js/winter.js";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { Haul } from "../../pillars/mythos/fort/js/haul.js";
import { Trades } from "../../pillars/mythos/fort/js/trades.js";
import { Kit } from "../../pillars/mythos/fort/js/kit.js";
import { footFor } from "../../pillars/mythos/fort/js/pieces.js";

const recipes=[
  ["charcoal",{logs:20},{charcoal:12}],
  ["forge",{ore:20,coal:5},{iron:23}],
  ["forge",{ore:20,charcoal:5},{iron:20}],
  ["forge",{ore:20,logs:10},{iron:16}],
  ["forge",{ore:20,firewood:10},{iron:16}],
  ["smithy",{iron:12},{tools:3}],
];
function workshop(type,stock){
  const b={type,owner:"joseph",id:"iron-test",level:1,x:2500,y:2500,foot:footFor(type)}, list=[b];
  const w={plot:{x0:2125,y0:2125,center:[2500,2500]},town:()=>list,camp:[2480,2500],
    name:()=>"",get:()=>0,stack:()=>0,loft:()=>0,steps:()=>0,h:()=>2,top:()=>2,foot:()=>null,
    climb:()=>2,wet:()=>false,steep:()=>false,grade:()=>1};
  const R=new Realm(w,null,Date.now());
  new Haul(R);
  const T=new Trades(R);
  new Kit(R);
  Object.assign(R.res,{iron:0,tools:0,logs:0,ore:0,coal:0,charcoal:0,firewood:0});
  R.census();
  T.look=1000; // Keep porters from bringing any more while accounting for one job.
  const y=R.yards.get(b.id);
  if(stock.firewood) new Hearths(R);
  Object.assign(y.tray,stock);
  T.step(.5);
  assert.ok(y.run,"the workshop did not start");
  return {R,T,y,b,list};
}

for(const [type,stock,out] of recipes){
  const title=type+" using "+Object.keys(stock).join(" and ");
  test(title+" holds the same paid batch through pause and fire, then delivers once",()=>{
    const {R,T,y,b}=workshop(type,stock);
    const run=y.run, start=run.t;
    assert.deepEqual(run.need,stock);
    assert.deepEqual(run.out,out);
    for(const reason of ["pause","fire"]){
      if(reason==="pause")R.pauseProduction(b.id,true);
      else {R.fires={shut:id=>id===b.id};R.census();}
      T.step(120);
      assert.equal(R.yards.get(b.id),y);
      assert.equal(y.run,run);
      assert.equal(run.t,start);
      assert.deepEqual(y.goods,{});
      assert.deepEqual(T.owed(),stock);
      R.fires=null; R.pauseProduction(b.id,false);
    }
    T.step(120);
    assert.equal(y.run,null);
    T.step(1);
    assert.deepEqual(y.goods,out);
    assert.equal(T.made,1);
    assert.deepEqual(T.owed(),{});
  });
  test(title+" returns reserved inputs and loose stock once on removal",()=>{
    const {R,T,y,b,list}=workshop(type,stock);
    R.pauseProduction(b.id,true);
    y.tray.iron=3;
    y.goods.charcoal=2;
    list.pop();R.census();R.census();
    assert.ok(!R.yards.has(b.id));
    assert.deepEqual(T.owed(),{});
    for(const g of new Set([...Object.keys(stock),"iron","charcoal"]))
      assert.equal(R.res[g],(stock[g]||0)+(g==="iron"?3:g==="charcoal"?2:0));
  });
}
