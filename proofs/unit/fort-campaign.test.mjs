import test from "node:test";
import assert from "node:assert/strict";
import { Campaign } from "../../pillars/mythos/fort/js/campaign.js";
import { campaignStore, migrateCampaign, HOME } from "../../pillars/mythos/fort/js/campaign-store.js";
import { OtherLandsController } from "../../pillars/mythos/fort/js/other-lands-influence.js";
import { SAVE } from "../../pillars/mythos/fort/js/realm.js";
import { KEY } from "../../pillars/mythos/fort/js/store.js";
import { bare } from "../../pillars/mythos/fort/js/anew.js";
import { take, here } from "../../pillars/mythos/fort/js/carry.js";

function memory(){
  const m=new Map();
  return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),m};
}
function play(storage){
  const s=here(storage).realm;
  const R={t:s?.t||0,opening:{established:true},w:{town:()=>[]},res:{food:10},
    hero:{m:{id:7}},campaign:s?.campaign,
    otherLands:s?OtherLandsController.fromJSON(s.liveSystems.otherLands):new OtherLandsController()};
  const game=new Campaign(R,storage);
  const keep=()=>{storage.setItem(SAVE,JSON.stringify({v:1,t:R.t,res:R.res,men:[],campaign:game.state,
    liveSystems:{otherLands:R.otherLands.toJSON()}}));return true;};
  return {game,R,keep};
}

test("four fictional neighbours govern persistent, disjoint households and capital works",()=>{
  const {game,R}=play(campaignStore(memory()));
  assert.equal(game.territories.size,5);
  const ids=new Set();
  for(const [id,r] of game.foreign){
    assert.doesNotMatch(id+r.land.rulerName,/astra|claude|gemini|grok|sebastian|chatgpt|duet/i);
    assert.equal(r.land.spawned,false);
    assert.equal(r.c.people.length,r.c.population);
    assert.equal(r.c.households.flatMap(h=>h.members).length,r.c.population);
    for(const p of r.c.people){assert.ok(!ids.has(p.id));ids.add(p.id);}
    assert.ok(r.c.settlement.buildings.every(b=>b.owner===id));
  }
  R.t=600;game.advance();
  assert.ok([...game.foreign.values()].some(({c})=>c.settlement.buildings.some(b=>b.level>1)));
});
test("land and sea have two timed legs, failed saves keep the source, reload on either bank is idempotent",()=>{
  for(const id of ["rivergate","ironwood","lantern_vale","glass_reach"]){
    const disk=memory();
    let ctx=play(campaignStore(disk));
    const initial=ctx.game.foreign.get(id).c.population;
    ctx.R.opening.established=false;
    assert.equal(ctx.game.start(id,{}),false);
    ctx.R.opening.established=true;
    for(const [from,to] of [[HOME,id],[id,HOME]]){
      const {game,R,keep}=ctx;
      assert.equal(game.active,from);
      assert.ok(game.start(id,{x:2500,y:2501,z:20}));
      assert.equal(game.start(id,{}),false);
      assert.deepEqual(game.passage.people,[7]);
      const half=game.passage.duration/2;
      R.t+=half-1;game.advance(keep);assert.equal(game.active,from);
      R.t++;
      assert.throws(()=>game.advance(()=>false),/saved/);
      assert.equal(game.active,from);
      assert.equal(game.advance(keep),"cross");
      ctx=play(campaignStore(disk));
      assert.equal(ctx.game.active,to);
      assert.equal(ctx.game.remaining,half);
      ctx.R.t+=half;
      assert.equal(ctx.game.advance(ctx.keep),"arrived");
      assert.equal(ctx.game.advance(ctx.keep),undefined);
      ctx.keep();ctx=play(campaignStore(disk));
    }
    assert.equal(ctx.game.state.visits[id].count,1);
    assert.equal(ctx.game.state.chronicle.length,4);
    assert.equal(ctx.game.state.home.camera.z,20);
    assert.equal(ctx.R.hero.m.abroad,false);
    assert.ok(ctx.game.foreign.get(id).c.population>=initial);
  }
});
test("legacy source, guest, sandbox and other slots survive transfer, stale tabs and failed writes",async()=>{
  const disk=memory();disk.setItem(KEY,"historic");
  const a=campaignStore(disk), b=campaignStore(disk), {keep}=play(a);
  keep();const original=here(a);
  assert.throws(()=>play(b).keep(),/another tab/);
  for(const s of [campaignStore(disk,true),campaignStore(disk,false,"sandbox"),campaignStore(disk,false,"second")])
    assert.equal(here(s).realm,null);
  assert.throws(()=>migrateCampaign(original,"sandbox"),/mode/);
  const o=migrateCampaign(original,"third");
  await take(o,campaignStore(disk,false,"third"),null);
  assert.deepEqual(here(campaignStore(disk,false,"third")).realm,original.realm);
  assert.equal(disk.getItem(KEY),"historic");
  disk.setItem=()=>{throw Error("quota");};
  await assert.rejects(take(bare([]),a,null,false),/quota/);
  assert.deepEqual(here(a),original);
  const future=structuredClone(original);future.realm.campaign.version=99;
  assert.throws(()=>migrateCampaign(future,"home"),/version/);
  assert.deepEqual(here(a),original);
});
test("legacy migration changes only the working copy and refuses to lose a party on an obsolete road",()=>{
  const x=campaignStore(memory());play(x).keep();
  const s=here(x);delete s.realm.campaign;
  const old=s.realm.liveSystems.otherLands.lands[0];
  old[0]=old[1].id="land_astra_mark";old[1].rulerName="Margrave Astra";
  const copy=migrateCampaign(s,"home");
  assert.equal(old[0],"land_astra_mark");
  assert.equal(copy.realm.liveSystems.otherLands.lands[0][0],"rivergate");
  assert.equal(copy.realm.campaign.active,HOME);
  s.realm.ventures={runs:{old:{cargo:100}}};
  assert.throws(()=>migrateCampaign(s,"home"),/old road/);
});

test("guest and side campaigns cannot read, connect to, or clear the owner sync file", async()=>{
  const {Cloud,SECRET,MEMO}=await import("../../pillars/mythos/fort/js/cloud.js");
  const disk=memory(),owner=campaignStore(disk);
  owner.setItem(SECRET,"owner fixture");owner.setItem(MEMO,"private memo");
  disk.setItem(KEY,"legacy fixture");
  for(const store of [campaignStore(disk,true),...["second","third","sandbox"].map(k=>campaignStore(disk,false,k))]){
    let requests=0;
    const cloud=new Cloud({storage:store,fetch:()=>{requests++;}});
    assert.equal(store.hasLegacy,false);
    assert.throws(()=>store.legacy());
    assert.equal(store.getItem(SECRET),null);
    assert.equal(store.getItem(MEMO),null);
    await assert.rejects(cloud.connect("test"),/home campaign/);
    await cloud.round();cloud.forget();
    assert.equal(requests,0);
    assert.equal(owner.getItem(SECRET),"owner fixture");
    assert.equal(owner.getItem(MEMO),"private memo");
  }
});
