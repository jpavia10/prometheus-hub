import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync as read,existsSync} from "node:fs";
import {ROOM_IDS,roomFor,describeRoom} from "../../city-atlas/interiors/registry.mjs";
import {entrance,actionHref,roomCamera} from "../../city-atlas/interiors/navigation.mjs";
import {getSceneProfile} from "../../city-atlas/atmosphere/catalog.mjs";
import {getSceneMask} from "../../city-atlas/atmosphere/pilot-masks.mjs";
import {clipWater,paintWick} from "../../city-atlas/atmosphere/compositor.mjs";
import {lightOf} from "../../lab/integration/presentation.mjs";
import {interiorRows,tiers} from "../../city-atlas/interiors/media.mjs";
import {validateManifest} from "../../kit/media/media.mjs";
const manifest=JSON.parse(read("kit/media/manifest.json"));
const fixture={openings:"",lamps:[],foliage:[],glints:[],pools:[],flows:[]};
const atlas=JSON.parse(read("city-atlas/atlas.json"));
test("each room has a known atlas location, labels, bounded assets and safe destinations",()=>{
  assert.equal(Object.keys(atlas.pillars).length,42);
  assert.equal(roomFor("__proto__"),null);
  assert.equal(roomFor("constructor"),null);
  assert.equal(roomFor("../../"),null);
  for(const id of ROOM_IDS){
    const p=atlas.pillars[id],room=roomFor(id),base=getSceneProfile("interior:"+id);
    assert.equal(p.id,id);
    assert.equal(base.districtId,p.district);
    assert.equal(base.status,"planned");
    assert.ok(Object.isFrozen(room.objects));
    assert.ok(room.objects.length>=2);
    assert.equal(describeRoom(id,base),null);
    assert.equal(room.openings,undefined);
    const render=describeRoom(id,base,fixture);
    if(["continuity","titan","midas"].includes(id))assert.equal(render,null);
    else if(!room.neutral)assert.equal(render.profile.id,base.id);
    assert.equal(describeRoom(id,getSceneProfile("city"),fixture),null);
    assert.equal(describeRoom(id,{...base,privacy:"neutral-private-threshold"},fixture),null);
    const params=new URL(entrance(p,"dawn"),"https://localhost/").searchParams;
    assert.equal(params.get("pillar"),id);assert.equal(params.get("place"),p.district);
    for(const [x,y,name,help,fragment] of room.objects){
      assert.ok(x>=0&&x<=1774&&y>=0&&y<=887&&name&&help,id);
      if(!p.route||fragment===undefined)assert.equal(actionHref(p,fragment),null);
      else assert.ok(actionHref(p,fragment)?.startsWith("../../pillars/"),id);
    }
  }
});
test("preview parameters and action fragments never supply a URL, selector or private query",()=>{
  const place=atlas.pillars.athenaeum;
  assert.equal(actionHref(place,"#new"),"../../pillars/athenaeum/#new");
  for(const input of ["//elsewhere","javascript:x","#x?record=42","#idea/42","#<b>"," #new",null])assert.equal(actionHref(place,input),null);
  for(const route of ["//external","pillars/other/","pillars/../",null])assert.equal(actionHref({...place,route},""),null);
  assert.equal(lightOf("?light=rain"),"rain");assert.equal(lightOf("?light=fictional"),null);
  assert.equal(actionHref(atlas.pillars.titan,""),null);
});
test("one invertible camera registration at both edges and all four viewports",()=>{
  for(const [w,h] of [[390,844],[844,390],[1440,900],[3440,1440]])for(const z of [.1,1,1.5,2.8,9]){
    for(const id of ROOM_IDS)for(const [x,y] of roomFor(id).objects){
      const {tx,ty,s}=roomCamera(w,h,[x,y],z);
      assert.ok(tx<=1e-6&&ty<=1e-6&&tx+s*1774>=w-1e-6&&ty+s*887>=h-1e-6);
      assert.ok(Math.abs((tx+x*s-tx)/s-x)<1e-6&&Math.abs((ty+y*s-ty)/s-y)<1e-6);
      assert.ok(tx+x*s>=0&&tx+x*s<=w&&ty+y*s>=0&&ty+y*s<=h);
    }
  }
});
test("clip reflection to water, include wet-only paths during rain, fail closed without paths",()=>{
  const saved=globalThis.Path2D;
  try{
    globalThis.Path2D=class {constructor(path){this.path=path;}};
    let clipped;const ctx={clip:path=>clipped=path.path};
    const mask={waterZones:[{path:"M0 0h8v1z"},{path:"M5 5h2v3z",wetOnly:true}]};
    assert.equal(clipWater(ctx,mask,false),true);assert.equal(clipped,"M0 0h8v1z");
    assert.equal(clipWater(ctx,mask,true),true);assert.equal(clipped,"M0 0h8v1z M5 5h2v3z");
    assert.equal(clipWater(ctx,{},true),false);
  }finally{if(saved)globalThis.Path2D=saved;else delete globalThis.Path2D;}
});
test("flame base is invariant during camera-independent wind and phase changes",()=>{
  const wick=getSceneMask("city").signsOfLife.find(a=>a.wick).wick;
  let at,roots=[],tips=[];
  const c={save(){},restore(){},translate(x,y){at=[x,y];},createLinearGradient(){return {addColorStop(){}};},beginPath(){},closePath(){},fill(){},moveTo(x,y){roots.push([x,y]);},quadraticCurveTo(a,b,x,y){tips.push([x,y]);}};
  paintWick(c,wick,0,1,.6);const initial=roots,top=tips;
  roots=[];tips=[];paintWick(c,wick,1,-1,.6);
  assert.deepEqual(at,wick.slice(0,2));assert.deepEqual(roots,initial);assert.notDeepEqual(tips,top);
});
test("table preview uses fictional weather and clears it on exit, even under an atlas preview",async()=>{
  const {createIntegrationHost}=await import("../../lab/integration/host.mjs");
  const host=createIntegrationHost({target:{},audioFocus:{setMuted(){}},storage:null,now:()=>Date.UTC(2026,6,1,12)});
  try{
    const profile=describeRoom("mythos",getSceneProfile("interior:mythos"),fixture).profile;
    host.preview("rain");
    host.setPresentation({zone:"UTC"});
    for(const [value,expected] of [[null,"clear"],["rain","rain"],["snow","snow"],["unknown","clear"]]){
      const s=host.setSceneProfile(profile,value);
      assert.equal(s.timeMode,"fictional");assert.equal(s.source,"fictional");
      assert.equal(s.weather,expected);
    }
    const out=host.setSceneProfile(getSceneProfile("city"));
    assert.equal(out.source,"artistic");assert.equal(out.variant,"rain");
  }finally{host.dispose();}
});
test("canonical room roster matches the pinned Worlds catalog and only the catalog",async()=>{
  const pack=await interiorRows(manifest);
  const {plates:rows,cues}=JSON.parse(read("city-atlas/interiors/provenance.json"));
  assert.deepEqual([...ROOM_IDS].sort(),Object.keys(atlas.pillars).sort());
  assert.deepEqual(rows.map(r=>r.id),[...ROOM_IDS].sort());
  assert(!existsSync("city-atlas/interiors/plates"));
  assert.equal(pack.size,44);
  assert.deepEqual(cues,pack.get("worlds/interior-cues@2").variants[0]);
  assert(cues.bytes<=32768);
  for(const row of rows){
    assert.equal(row.district,atlas.pillars[row.id].district);
    assert.equal(row.title,roomFor(row.id).title);
    assert.equal(row.asset,"worlds/interior-"+row.id+"@1");
    assert.deepEqual(row.runtime.map(r=>r.quality),["low","standard","high"]);
    for(const [i,file] of row.runtime.entries()){
      assert.equal(file.name,file.sha256+".webp");
      assert(file.size<[180000,420000,780000][i]);
      assert.equal(file.width,[896,1280,1774][i]);
      assert.equal(file.height*2,file.width);
      const url="https://jpavia10.github.io/prometheus-media-worlds/a/"+file.name;
      assert.deepEqual(pack.get(row.asset).variants[i],{quality:file.quality,sha256:file.sha256,
        width:file.width,height:file.height,bytes:file.size,url});
      assert(!read("sw.js","utf8").includes(file.name));
    }
  }
});
test("JSON exception is bounded to the two pinned cue revisions, mutations fail closed",async()=>{
  for(const change of [
    row=>row.id="worlds/other@1",row=>row.variants[0].bytes=32769,
    row=>row.variants[0].url+="?q=1",row=>row.variants.push(row.variants[0])
  ]){
    const copy=structuredClone(manifest);
    change(copy.assets.find(a=>a.id==="worlds/interior-cues@2"));
    assert(validateManifest(copy).length>0);
  }
  const copy=structuredClone(manifest);
  copy.assets.find(a=>a.id==="worlds/interior-cues@2").variants[0].bytes++;
  assert.deepEqual(validateManifest(copy),[]);
  await assert.rejects(interiorRows(copy),/Unknown interior revision/);
});
test("direct selection accounts for phone rotation and constrained data",()=>{
  assert.deepEqual(tiers({width:1440,height:900}),["high","low"]);
  assert.deepEqual(tiers({width:390,height:844}),["standard","low"]);
  assert.deepEqual(tiers({width:1100,height:520,touch:true}),["standard","low"]);
  for(const connection of [{metered:true},{saveData:true},{effectiveType:"3g"}]){
    assert.deepEqual(tiers({width:3440,connection}),["low"]);
  }
});
