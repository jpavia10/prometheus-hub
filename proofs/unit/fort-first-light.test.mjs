import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Realm, costOf } from '../../pillars/mythos/fort/js/realm.js';
import { goodsOf } from '../../pillars/mythos/fort/js/goods.js';
import { inspectConservation } from '../../tools/fort/inspect/sim/families/family4-conservation.mjs';

const empty = () => 0;
function land() {
  return { refugeeStart: true, plot: { x0: 2125, y0: 2125 }, town: () => [],
    name: empty, bigAt: empty, stack: empty, steps: empty, h: empty, top: empty,
    wet: empty, steep: empty };
}
function until(r, phase) {
  for (let n = 0; n < 1200 && r.opening.phase !== phase; n++) r.step(.1);
  assert.equal(r.opening.phase, phase);
}
const resume = r => new Realm(land(), JSON.parse(JSON.stringify(r.save())));
test('A new town owns only what came off its wagons, including after a reload', () => {
  let r = new Realm(land());
  assert.equal(r.goal(), null);
  assert.equal(r.res.wood + r.res.gold + r.res.food, 0);
  until(r, 'site_selection');
  /* he chooses first, and only then do they come (Joseph, 31 Dec 2026, 20:37) */
  assert.ok(r.opening.refugees.every(p => p.state === 'riding_convoy'));
  assert.ok(r.opening.confirmCampSite(2499,2494).ok);
  until(r, 'unloading_and_building');
  for(let i=0;i<5;i++)r.advance(1);
  const yard = {kind:'yard', id:'temp_staging'};
  // A log has to roll down the skids and onto the pile before it counts as staged; the boards that hold the pile are knocked in first.
  assert.equal(r.opening.ledger.locationQty(yard,'logs'),0);
  assert.equal(r.opening.campBuildProgressSec,0);
  for(let i=0;i<300&&!r.opening.ledger.locationQty(yard,'logs');i++)r.step(.1);
  const staged = r.opening.ledger.locationQty(yard,'logs');
  assert.ok(staged > 0 && staged < 164);
  const progress=r.opening.campBuildProgressSec;
  r = resume(r);
  assert.equal(r.opening.campBuildProgressSec,progress);
  assert.equal(r.opening.ledger.locationQty(yard,'logs'), staged);
  /* as many trips as hands need: the tents go up while they still unload */
  for(let i=0;i<160;i++)r.step(.1);
  assert.ok(r.opening.campBuildProgressSec > progress);
  for(let i=0;i<1700&&!r.opening.wagons.every(w=>w.state==='parked_empty');i++)r.step(.1);
  assert.equal(r.opening.phase,'unloading_and_building');
  assert.ok(r.opening.wagons.every(w=>w.state==='parked_empty'));
  assert.ok(Object.values(r.res).every(n=>n===0));
  until(r,'camp_complete');
  assert.equal(r.folk,9);
  /* the carriers' depot is the lane before the stockpile, and that lies in the camp: nobody walks into the stacks to fetch from them */
  assert.deepEqual(r.w.camp,r.opening.depot());
  assert.ok(Math.hypot(r.w.camp[0]-2499.5,r.w.camp[1]-2494.5)<2); assert.ok(r.w.camp[1]-2494.5>1.56, 'before the stacks, not in them');
  assert.equal(r.goal().id,'wood');
  assert.equal(r.res.food,130) /* Joseph 1 Jan 2027: a varied table — bread45 + eggs15 + cooked beans15 + apples20 + honey15 + fish/meat20, no unrefined grain */;
  assert.equal(r.res.cheese,18); assert.equal(r.res.smoked,18);
  assert.equal(r.res.clothes,18); assert.equal(r.res.cloth,18) /* spare clothes + blanket cloth for 12+ people */;
  r.pantry(); assert.deepEqual(Object.fromEntries(Object.entries(r.larder).map(([k,v])=>[k,Math.round(v)])),{bread:45,eggs:15,beans:15,fruit:20,honey:15,fish:20});
  assert.ok(r.kinds()>=5,'food variety kinds');
  assert.equal(r.res.firewood,20);
  assert.equal(r.res.leaf,180) /* Joseph 1 Jan 2027: founders bring a generous smokeleaf supply, unloaded by hand like the food */;
  assert.equal(r.res.stone,66);
  assert.equal(r.res.gold,25);
  assert.equal(r.res.iron,12);
  assert.equal(r.res.wood,429) /* fort217 manifest: ready-sawn wood for camp+lumber+sawmill */;
  assert.deepEqual(r.opening.summary().stagingTotals,{});
  const bill = costOf('lumber',1);
  for(const [key,qty] of Object.entries(goodsOf(bill,'lumber'))) assert.ok(r.res[key]>=qty,key);
  assert.equal(inspectConservation({ledger:r.opening.ledger}).faults.length,0);
  r = resume(r);
  assert.equal(r.res.wood,429) /* fort217 manifest: ready-sawn wood for camp+lumber+sawmill */;
  assert.deepEqual(r.opening.transferStagingToStores(r,()=>assert.fail()),{});
  assert.ok(r.pay(bill,1,'lumber'));
  assert.equal(r.res.stone,costOf('sawmill',1).stone);
});
test('The chosen clearing protects the yard, boundary and wagon route',()=>{
  const world=land(),r=new Realm(world);
  until(r,'site_selection');
  /* where the wagons stand, and where the stacks lie */
  for(const [x,y] of [[2501,2503],[2499,2501]]) {
    world.wet=(a,b)=>a===x&&b===y;
    assert.equal(r.opening.confirmCampSite(2500,2500).ok,false);
  }
  /* a puddle on the way is gone round; water on every side is not */
  world.wet=(a,b)=>a===2496&&b===2501;
  const round=r.opening.previewCampSite(2500,2500);
  assert.equal(round.valid,true);
  assert.ok(round.track.P.every(([x,y])=>!(Math.floor(x)===2496&&Math.floor(y)===2501)));
  world.wet=(a,b)=>Math.max(Math.abs(a-2500),Math.abs(b-2500))===6;
  assert.equal(r.opening.confirmCampSite(2500,2500).ok,false);
  world.wet=empty;
  assert.equal(r.opening.confirmCampSite(2100,2490).ok,false);
  assert.equal(r.opening.phase,'site_selection');
});
test('An established save keeps its actual inventory and skips the refugees',()=>{
  const r = new Realm(land(), {v:1,fine:4,t:200,res:{wood:413,stone:258,food:42,iron:20,gold:3}});
  assert.equal(r.opening.established,true);
  assert.equal(r.res.wood,413);
  assert.equal(r.res.gold,3);
});

import { supplyAdvice, storeBreakdown } from '../../pillars/mythos/fort/js/ledger.js';
test('Supply guidance follows stocked goods, construction and working buildings',()=>{
  const blocks=[], r={has:{},works:{},res:{iron:0},cap:{iron:200},rate:{iron:0},w:{town:()=>blocks}};
  const short=storeBreakdown(r,'iron');
  assert.match(short.advice,/Build a mine/);
  blocks.push({id:'m',type:'mine'});r.works.m={k:'up'};
  const active=storeBreakdown(r,'iron');
  assert.match(active.advice,/under construction/);
  assert.notEqual(short.sig,active.sig);
  delete r.works.m;r.has.mine=1;
  assert.match(supplyAdvice(r,'iron'),/forge/);
  r.has.forge=1;
  assert.match(supplyAdvice(r,'iron'),/ore and fuel/);
  assert.match(supplyAdvice(r,'tools'),/blacksmith/);
  r.has.smithy=1;
  assert.match(supplyAdvice(r,'tools'),/ore and fuel/);
  assert.match(supplyAdvice(r,'clothes'),/wool or hemp/);
  r.res.cloth=6;
  assert.match(supplyAdvice(r,'clothes'),/tailor/);
  r.rate.iron=4;
  assert.equal(storeBreakdown(r,'iron').advice,'');
  r.free=true;
  assert.equal(supplyAdvice(r,'stone'),'');
});
