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
  assert.deepEqual(r.opening.wagons[0].pos, [2495,2500]);
  assert.ok(r.opening.confirmCampSite(2499,2494).ok);
  until(r, 'unloading_and_building');
  r.advance(1.5); r.advance(1.5);
  const yard = {kind:'yard', id:'temp_staging'};
  const staged = r.opening.ledger.locationQty(yard,'logs');
  assert.ok(staged > 0 && staged < 164);
  assert.equal(r.opening.campBuildProgressSec,0);
  r = resume(r);
  assert.equal(r.opening.ledger.locationQty(yard,'logs'), staged);
  for(let i=0;i<160;i++)r.step(.1);
  assert.ok(r.opening.campBuildProgressSec > 0);
  assert.ok(r.opening.wagons.every(w=>w.state==='parked_empty'));
  assert.ok(Object.values(r.res).every(n=>n===0));
  until(r,'camp_complete');
  assert.equal(r.folk,9);
  assert.deepEqual(r.w.camp,[2502,2494]);
  assert.equal(r.goal().id,'wood');
  assert.equal(r.res.food,120);
  assert.equal(r.res.firewood,20);
  assert.equal(r.res.stone,66);
  assert.equal(r.res.gold,25);
  assert.equal(r.res.iron,12);
  assert.equal(r.res.wood,220);
  assert.deepEqual(r.opening.summary().stagingTotals,{});
  const bill = costOf('lumber',1);
  for(const [key,qty] of Object.entries(goodsOf(bill,'lumber'))) assert.ok(r.res[key]>=qty,key);
  assert.equal(inspectConservation({ledger:r.opening.ledger}).faults.length,0);
  r = resume(r);
  assert.equal(r.res.wood,220);
  assert.deepEqual(r.opening.transferStagingToStores(r,()=>assert.fail()),{});
  assert.ok(r.pay(bill,1,'lumber'));
  assert.equal(r.res.stone,costOf('sawmill',1).stone);
});
test('The chosen clearing protects the yard, boundary and wagon route',()=>{
  const world=land(),r=new Realm(world);
  until(r,'site_selection');
  for(const [x,y] of [[2503,2500],[2496,2501]]) {
    world.wet=(a,b)=>a===x&&b===y;
    assert.equal(r.opening.confirmCampSite(2500,2500).ok,false);
  }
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
