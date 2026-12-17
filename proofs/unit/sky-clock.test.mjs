import {test} from "node:test";
import assert from "node:assert/strict";
import {skyAt,choosePlate,slots} from "../../city-atlas/atmosphere/sky-clock.mjs";
const at=(hour,hemi="north")=>skyAt(Date.UTC(2026,11,16,8,hour*60),"America/Los_Angeles",hemi,
  {day:"2026-12-16",rise:7,set:16.8},"fog");
test("eight solar slots in the town zone, including winter sunset before 5pm",()=>{
  assert.deepEqual([2,6,7,9,12,14,16.5,17].map(h=>at(h).slot),slots);
  assert.equal(at(11).season,"winter");
  assert.equal(at(11,"south").season,"summer");
  assert.equal(at(11,"south").condition,"fog");
});
test("clean plate selection preserves original for missing, unaligned or sub-8K masters",()=>{
  const sky=at(12),p={...sky,masterWidth:8192,masterHeight:4096,masterSha256:"a".repeat(64),aligned:true,url:"city-atlas/scenes/midday-fog.webp"};
  const common={...p,season:"any",condition:"any",url:"city-atlas/scenes/midday.webp"};
  assert.equal(choosePlate(sky,[common,p]),p.url);
  assert.equal(choosePlate(sky,[common]),common.url);
  assert.equal(choosePlate(sky,[{...p,aligned:false},{...p,masterWidth:2896},{...p,masterSha256:null},{...p,slot:"night"}]),null);
});
