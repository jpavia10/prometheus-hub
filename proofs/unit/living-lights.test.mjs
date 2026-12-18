import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registeredMotion,lightKind,lightLevel} from '../../city-atlas/atmosphere/site-motion.mjs';
import {ALL_RECONCILED_MASKS} from '../../city-atlas/atmosphere/pilot-masks.mjs';
import {buildManifest,CHECKED_BY_EYE} from '../../tools/review/living-lights-manifest.mjs';

const source=readFileSync(new URL('../../city-atlas/atmosphere/site-motion.mjs',import.meta.url),'utf8');

test('the committed manifest matches the lights that actually animate',()=>{
  const committed=JSON.parse(readFileSync(new URL('../../docs/review/living-lights/manifest.json',import.meta.url),'utf8'));
  assert.deepEqual(committed,JSON.parse(JSON.stringify(buildManifest())));
});

test('every scene checked by eye animates what was found there',()=>{
  const man=buildManifest(),byId=Object.fromEntries(man.scenes.map(s=>[s.id,s]));
  for(const id of CHECKED_BY_EYE)assert.ok(byId[id],id);
  assert.equal(byId['foundry-quarter'].animated,11,'nine lanterns plus the forge and the anvil');
  assert.equal(byId.foundry.animated,5);
  assert.equal(byId.sanctum.animated,0,'sanctum shows lit windows, no flame');
  for(const s of man.scenes)if(s.status!=='checked')assert.equal(s.animated,0,`${s.id} is not checked yet`);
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
