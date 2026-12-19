import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registeredMotion,lightKind,lightLevel} from '../../city-atlas/atmosphere/site-motion.mjs';
import {ALL_RECONCILED_MASKS} from '../../city-atlas/atmosphere/pilot-masks.mjs';
import {buildManifest,PROTECTED} from '../../tools/review/living-lights-manifest.mjs';
import {EXTERIOR_LIGHTS} from '../../city-atlas/atmosphere/exterior-lights.mjs';
import {ROOM_LIGHTS} from '../../city-atlas/interiors/lights.mjs';
import {describeRoom} from '../../city-atlas/interiors/registry.mjs';

const source=readFileSync(new URL('../../city-atlas/atmosphere/site-motion.mjs',import.meta.url),'utf8');

test('the committed manifest matches the lights that actually animate',()=>{
  const committed=JSON.parse(readFileSync(new URL('../../docs/review/living-lights/manifest.json',import.meta.url),'utf8'));
  assert.deepEqual(committed,JSON.parse(JSON.stringify(buildManifest())));
});

test('every scene was checked by eye; protected thresholds animate nothing',()=>{
  const man=buildManifest(),byId=Object.fromEntries(man.scenes.map(s=>[s.id,s]));
  assert.equal(man.scenes.length,94,'city, 9 districts, 42 exteriors, 42 rooms');
  for(const s of man.scenes)assert.equal(s.status,PROTECTED.includes(s.id.replace('interior:',''))?'protected':'checked',s.id);
  for(const id of PROTECTED){assert.equal(byId[id].animated,0,id);assert.equal(byId['interior:'+id].animated,0,id);}
  assert.equal(byId['foundry-quarter'].animated,11,'nine lanterns plus the forge and the anvil');
  assert.equal(byId.foundry.animated,5);
  assert.equal(byId.sanctum.animated,0,'sanctum shows lit windows, no flame');
  assert.equal(byId.records.animated,7,'six hanging oil lamps and a lamp on the far shelf');
  assert.equal(byId.quartermaster.animated,8,'six lanterns in the hall, a far wall lantern and the lighthouse');
  assert.equal(byId['interior:dionysia'].animated,6,'six hanging lamps beside the stage');
});

test('exterior lights sit inside their paintings and never on top of each other',()=>{
  for(const [id,site] of Object.entries(EXTERIOR_LIGHTS)){
    assert.ok(!PROTECTED.includes(id),id);
    const pts=[...(site.lamps||[]),...(site.fires||[])];
    for(const [x,y,a,b] of pts){
      assert.ok(x>=0&&x<1774&&y>=0&&y<887,`${id} ${x},${y}`);
      if(typeof b==='string')assert.ok(['lantern','lamp','twinkle'].includes(b)&&a>0&&a<=8,`${id} ${b} ${a}`);
    }
    for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++)
      assert.ok(Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1])>=6,`${id} duplicate at ${pts[i][0]},${pts[i][1]}`);
  }
});

test('room additions become flickering lights with their own kind',()=>{
  const cues={lamps:[[244,516,111,147]],pools:[],foliage:[],glints:[],flows:[]};
  const d=describeRoom('hearth',{id:'interior:hearth',privacy:'decor-public',districtId:'hearth-district'},cues);
  assert.equal(d.mask.signsOfLife.length,1+ROOM_LIGHTS.hearth.length);
  assert.deepEqual(d.mask.signsOfLife.slice(1).map(a=>a.light),ROOM_LIGHTS.hearth.map(l=>l[3]));
  assert.ok(d.profile.allowedEffects.includes('signs-of-life'));
  const plain=describeRoom('calliope',{id:'interior:calliope',privacy:'decor-public',districtId:'theatre'},{lamps:[],pools:[],foliage:[],glints:[],flows:[]});
  assert.ok(plain.profile.allowedEffects.includes('signs-of-life'),'a room with only hub lights still animates them');
});

test('room flames keep their own pace and draw from a cached sprite',()=>{
  const comp=readFileSync(new URL('../../city-atlas/atmosphere/compositor.mjs',import.meta.url),'utf8');
  const wick=comp.slice(comp.indexOf('export function paintWick'),comp.indexOf('function compileMaskPaths'));
  assert.match(wick,/seed/,'each wick is phased by where it sits');
  const branch=comp.slice(comp.indexOf('if (actor.kind === "fire-flicker")'),comp.indexOf('} else if (actor.kind === "ember-drift")'));
  assert.match(branch,/flickerSprite\(tint\)/);
  assert.doesNotMatch(branch,/t \* 5\.1 \+ idx/,'no longer phased only by list order');
});

test('each light keeps its own pace and stays in range',()=>{
  for(const kind of ['lantern','lamp','twinkle']){
    let lo=9,hi=-9;
    for(let t=0;t<20;t+=.031){const v=lightLevel(kind,t,473,470);lo=Math.min(lo,v);hi=Math.max(hi,v);}
    assert.ok(lo>.2&&hi<1.15&&hi-lo>.1,`${kind} ${lo}..${hi}`);
  }
  const a=lightLevel('lantern',3,858,342),b=lightLevel('lantern',3,941,351);
  assert.notEqual(a.toFixed(3),b.toFixed(3),'neighbouring lanterns do not pulse together');
  assert.equal(lightKind([1,1,2]),'twinkle');
  assert.equal(lightKind([1,1,4]),'lantern');
  assert.equal(lightKind([1,1,4,'lamp']),'lamp');
});

test('lights are drawn from sprites, not a new gradient per light per frame',()=>{
  const glow=source.slice(source.indexOf('function glow('),source.indexOf('export function lightKind'));
  assert.doesNotMatch(glow,/createRadialGradient/);
  assert.match(source,/t-flameAt>=1\/15/,'the flame field refreshes at most fifteen times a second');
});

test('the foundry wall lantern glow sits inside its glass',()=>{
  const [x,y,r]=ALL_RECONCILED_MASKS.foundry.candles[0];
  assert.ok(Math.hypot(x-188,y-214)<4&&r<=8,`${x},${y},${r}`);
  assert.ok(!ALL_RECONCILED_MASKS.foundry.candles.some(([cx,cy])=>cx===1366&&cy===435));
  assert.equal(registeredMotion('foundry').lamps[0][0],188);
});
