import test from "node:test";
import assert from "node:assert/strict";
import {scenePolicy} from "../../lab/integration/city-scene.mjs";
test("only actual public scene profiles can mount",()=>{
 for(const id of ["city","hearth-district","hearth","observatory"])assert.equal(scenePolicy(id).mount,true);
 for(const id of ["titan","midas","continuity","interior:hearth","bogus"])assert.equal(scenePolicy(id).mount,false);
 assert.equal(scenePolicy("city",false).mount,false);
});
