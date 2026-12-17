import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {getSceneProfile} from "../../city-atlas/atmosphere/catalog.mjs";
import {getSceneMask} from "../../city-atlas/atmosphere/pilot-masks.mjs";
import {REMASTER_PROVENANCE,REMASTER_MANIFEST_PIN} from "../../city-atlas/atmosphere/scene-masks-51.mjs";
test("all 52 atlas plates have reconciled public masks or explicitly neutral protected profiles",()=>{
 const atlas=JSON.parse(readFileSync(new URL("../../city-atlas/atlas.json",import.meta.url),"utf8"));
 const ids=["city",...atlas.districts.map(d=>d.id),...Object.keys(atlas.pillars)];
 assert.equal(new Set(ids).size,52);
 let n=0;for(const id of ids){const profile=getSceneProfile(id);assert.ok(profile,id);const mask=getSceneMask(profile);if(["titan","midas","continuity"].includes(id)){assert.equal(mask,null,id);assert.equal(profile.privacy,"neutral-private-threshold",id);}else{assert.ok(mask,id);assert.notEqual(mask.derivedBaseline,true,id);n++;}}
 assert.equal(n,49);assert.equal(Object.keys(REMASTER_PROVENANCE).length,51);
});

test("remaster provenance binds to exact manifest and all measured anchors stay within their scene",()=>{
 const manifest=JSON.parse(readFileSync(new URL("../../kit/media/manifest.json",import.meta.url),"utf8"));
 const rows=manifest.assets.filter(a=>a.id.startsWith("worlds/remaster-"));
 assert.equal(rows.length,51);
 assert.equal(createHash("sha256").update(JSON.stringify(rows),"utf8").digest("hex"),REMASTER_MANIFEST_PIN);
 for(const row of rows){const id=row.atlas.id,p=getSceneProfile(id),prov=REMASTER_PROVENANCE[id];assert.ok(p,id);assert.equal(prov.remasterId,row.id,id);assert.equal(prov.atlasKind,p.kind,id);
  const mask=getSceneMask(p);if(p.privacy==="neutral-private-threshold"){assert.equal(mask,null,id);continue;}
  const [w,h]=p.logicalSize;
  const point=(x,y)=>assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=w&&y>=0&&y<=h,id+" anchor outside logical bounds");
  point(...mask.audioAnchor);for(const [x,y] of mask.candles||[])point(x,y);for(const [x,y] of mask.foliageZones||[])point(x,y);for(const [x,y] of mask.smokeVents||[])point(x,y);for(const a of mask.signsOfLife||[])point(a.x,a.y);
  assert.ok(mask.depthPlanes.horizonY>0&&mask.depthPlanes.midgroundY>mask.depthPlanes.horizonY&&mask.depthPlanes.midgroundY<h,id+" invalid depth");
 }
});
