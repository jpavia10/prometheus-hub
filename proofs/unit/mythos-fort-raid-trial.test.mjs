import test from "node:test";
import assert from "node:assert/strict";
import { Realm, SAVE } from "../../pillars/mythos/fort/js/realm.js";
import { footFor } from "../../pillars/mythos/fort/js/pieces.js";
import { computeDefenseRating as score } from "../../pillars/mythos/fort/js/defense-rating.js";
import { limits, drawRaid, trialStore, RECOVERY, MUSTER, castFire } from "../../pillars/mythos/fort/js/raid-trial.js";

const now=1e12;
function world(types){
  const list=types.map((type,i)=>({type,id:"b"+i,x:2500+i*4,y:2500,level:1,rotation:0,foot:footFor(type,0)}));
  return {plot:{x0:2125,y0:2125},town:()=>list,name:()=>null,stack:()=>0,bigAt:()=>null,get:()=>[],
    steps:()=>0,h:()=>0,top:()=>0,wet:()=>false,steep:()=>false,grade:()=>4,loft:()=>0,paved:()=>false};
}
function settlement(types,trial=true){
  const r=new Realm(world(types),null,now);
  r.raidTrial=trial;r.peace=false;
  return r;
}

test("Trial reads the local town once and writes to this tab only",()=>{
  const values=new Map([[SAVE,"home"],["fort-sync-key","not-a-save"]]);
  const tab=new Map(),storage=d=>({getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,v),removeItem:k=>d.delete(k)});
  const q=trialStore(storage(values),storage(tab));
  assert.equal(q.getItem(SAVE),"home");assert.equal(q.getItem("fort-sync-key"),null);
  q.setItem(SAVE,"test");assert.equal(trialStore(storage(values),storage(tab)).getItem(SAVE),"test");
  assert.equal(values.get(SAVE),"home");
  q.removeItem(SAVE);assert.equal(trialStore(storage(values),storage(tab)).getItem(SAVE),null);
  assert.equal(values.get(SAVE),"home");
});

test("Lord, barracks, archer post, walls and active troops raise readiness. Wealth is separate",()=>{
  const R=settlement(["barracks","archer","wall","townhall","keep","magetower"]);
  const empty=settlement([]);empty.man("lord",0,2500,2500);assert.equal(score(empty).defenseScore,1);
  const reading=score(R);
  for(const id of ["barracks","walls","towers","townhall","keep","magetower"])
    assert.ok(reading.components.find(c=>c.id===id)?.score>0,id);
  const soldier=R.man("sword",0,2500,2500);assert.ok(score(R).defenseScore>reading.defenseScore);
  soldier.inn="ward";assert.equal(score(R).defenseScore,reading.defenseScore);
  R.res.gold=10000;
  assert.equal(score(R).defenseScore,reading.defenseScore);
  assert.ok(score(R).wealthPull>reading.wealthPull);
  assert.ok(score(R).proposed.cadenceMin<reading.proposed.cadenceMin);
  R.works.b4={k:"up"};R.census();
  assert.equal(score(R).components.find(c=>c.id==="keep").count,0);
  assert.ok(!R.guns.some(g=>g.id==="b4"));
});

test("Defense drives ceiling and frequency, with occasional full raids and no wizard before the tower",()=>{
  assert.equal(limits(50,0).ceiling,6);assert.equal(limits(500,0).ceiling,49);
  assert.ok(limits(500,0).cadenceMin<limits(50,0).cadenceMin);
  const reading={proposed:limits(500,0),components:[]};
  let seed=944;const random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(const mage of [false,true]){
    if(mage)reading.components=[{id:"magetower",count:1}];
    const stories=new Set();let peak=0;
    for(let i=0;i<5000;i++){
      const q=drawRaid(reading,random);stories.add(q.story);
      assert.ok(q.size<=49 && q.size>=reading.proposed.minRaiders && q.delay>0);
      peak+=Number(q.size===49);
    }
    assert.ok(stories.has("bandits") && stories.has("revolt"));
    assert.equal(stories.has("wizard"),mage);
    assert.ok(peak>100 && peak<500);
  }
});

test("Ordinary game uses Astra numbers on elapsed time or early strength",()=>{
  /* fort220: first raid never before the provisional 25-minute floor,
     however fast the rating climbs; muster runs after the floor */
  const FIRST=1500+MUSTER;
  const normal=settlement(["keep"],false);
  normal.raids();assert.equal(normal.raid.at,FIRST);
  normal.t=FIRST;normal.raids();assert.ok(normal.siege?.story && normal.siege.n<=normal.siege.ceiling);
  const early=settlement(["keep"]);early.raids();assert.equal(early.raid.at,FIRST);
  early.t=MUSTER;early.raids();assert.ok(!early.siege,"no raid inside the floor");
  early.t=FIRST;early.raids();
  assert.ok(early.siege.n<=early.siege.ceiling);
  const weak=settlement(["house"]);weak.raids();assert.equal(weak.raid.at,FIRST);
  weak.t=FIRST;weak.raids();assert.ok(weak.siege && weak.siege.n<=weak.siege.ceiling);
  const home=settlement(Array(12).fill("house"),false);
  home.raids();home.t=home.raid.at;home.raids();assert.ok(home.siege?.story && home.siege.n>=2 && home.siege.n<=home.siege.ceiling);
  assert.ok(home.raid.at>home.t);
});

test("A wiped garrison gets relief even after victory, including across reload",()=>{
  const R=settlement(["barracks","keep"],false);R.man("lord",0,2500,2500);
  R.raid.at=0;R.siege={n:5,down:5,story:"bandits",startedWith:4};
  R.settle();assert.equal(R.lastRaid.won,true);assert.equal(R.raid.recoveryUntil,RECOVERY);
  assert.ok(R.raid.at>=RECOVERY+MUSTER);
  const restored=new Realm(R.w,JSON.parse(JSON.stringify(R.save(now))),now);
  restored.t=RECOVERY-1;restored.raid.at=0;restored.raids();
  assert.ok(!restored.siege);assert.equal(score(restored).proposed.recoverySec,1);
  assert.equal(score(restored).proposed.pressure,0);
  restored.t+=601;assert.equal(score(restored).proposed.pressure,1);
});

test("Civic defenses fire distinct volleys only at enemies, without siege-machine rope costs",()=>{
  for(const [type,count] of [["townhall",1],["keep",3],["magetower",1]]){
    const R=settlement([type],false),g=R.guns[0];R.res.rope=10;
    const ally=R.man("sword",0,g.x+2,g.y);R.battery(1);assert.equal(R.shots.length,0);
    const m=R.man("raider",1,g.x+2,g.y);m.raid=1;
    R.battery(1);assert.equal(R.shots.length,count);
    assert.equal(R.shots[0].spell,type==="magetower"?"frost":undefined);
    R.flights(2);assert.ok(m.hp<m.max);assert.equal(ally.hp,ally.max);
    assert.equal(R.res.rope,10);if(type==="magetower")assert.ok(m.stun>0);
  }
});

test("Fireballs cross wall cover, telegraph the target and allow a defender to move clear",()=>{
  const R=settlement(["magetower"]),m=R.man("hunter",1,2506,2500);
  const a=R.man("sword",0,2501,2500),b=R.man("bow",0,2501,2500);
  a.up=1;m.sorcerer=true;assert.ok(castFire(R,m,.1));assert.equal(R.shots[0].spell,"ember");
  assert.ok(!castFire(R,m,.1));b.y+=3;
  R.flights(.5);assert.equal(a.hp,a.max);R.flights(1);
  assert.ok(a.hp<a.max-8);assert.equal(b.hp,b.max);assert.equal(m.hp,m.max);
  R.w.town().pop();R.census();assert.ok(!castFire(R,m,9));
});

test("The raid clock sends the rolled company, with one caster only for a wizard story",()=>{
  for(const [roll,story] of [[.1,"wizard"],[.31,"revolt"],[.7,"bandits"]]){
    const R=settlement(["keep","townhall","magetower"]);
    R.raids(); /* settle the fort220 first-raid floor before the clock test */
    R.t=R.raid.at;
    const next=R.rnd.bind(R);let first=true;
    R.rnd=()=>{if(!first)return next();first=false;return roll};
    R.raids();
    const foes=R.men.filter(m=>m.raid===R.raid.n && m.side);
    assert.equal(R.siege.story,story);
    assert.equal(foes.length,R.siege.n);
    assert.ok(foes.length>=2 && foes.length<=R.siege.ceiling);
    assert.equal(foes.filter(m=>m.sorcerer).length,story==="wizard"?1:0);
    if(story==="revolt")assert.ok(foes.every(m=>m.far && m.u==="raider"));
  }
});

test("Barracks plus 110 walls: wall level, enclosure and wealth determine the ceiling",()=>{
  const town=(level,enclosed=false,gold=0)=>{
    const R=settlement(["barracks",...Array(110).fill("wall")],false);
    R.w.town().forEach((b,i)=>{if(i)b.level=level});
    R.man("lord",0,2500,2500);for(const k in R.res)R.res[k]=0;R.res.gold=gold;R.wallDefense=()=>({enclosed,breachedGates:[]});
    return score(R);
  };
  assert.equal(town(1).defenseScore,178);assert.equal(town(1).proposed.ceiling,18);
  assert.equal(town(1,false,500).wealthPull,11);assert.equal(town(1,false,500).proposed.ceiling,19);
  assert.equal(town(1,true).defenseScore,203);assert.equal(town(1,true).proposed.ceiling,20);
  assert.equal(town(2).defenseScore,235.8);assert.equal(town(2).proposed.ceiling,23);
  assert.equal(town(2,true).defenseScore,260.8);assert.equal(town(2,true).proposed.ceiling,26);
});
