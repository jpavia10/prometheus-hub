import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {getSceneProfile} from "../../city-atlas/atmosphere/catalog.mjs";
import {getSceneMask} from "../../city-atlas/atmosphere/pilot-masks.mjs";
import {REMASTER_PROVENANCE} from "../../city-atlas/atmosphere/scene-masks-51.mjs";
test("all 52 atlas plates have reconciled public masks or explicitly neutral protected profiles",()=>{
 const atlas=JSON.parse(readFileSync(new URL("../../city-atlas/atlas.json",import.meta.url),"utf8"));
 const ids=["city",...atlas.districts.map(d=>d.id),...Object.keys(atlas.pillars)];
 assert.equal(new Set(ids).size,52);
 let n=0;for(const id of ids){const profile=getSceneProfile(id);assert.ok(profile,id);const mask=getSceneMask(profile);if(["titan","midas","continuity"].includes(id)){assert.equal(mask,null,id);assert.equal(profile.privacy,"neutral-private-threshold",id);}else{assert.ok(mask,id);assert.notEqual(mask.derivedBaseline,true,id);n++;}}
 assert.equal(n,49);assert.equal(Object.keys(REMASTER_PROVENANCE).length,51);
});
