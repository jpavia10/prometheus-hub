import {test} from 'node:test';
import assert from 'node:assert/strict';
import {variants,profiles,locate,treatment} from '../../city-atlas/lantern/light.mjs';
import {fixture} from '../../city-atlas/lantern/preview.mjs';

test('exactly six artistic variants and three normalized, stable optical anchors',()=>{
  assert.deepEqual(variants,['dawn','day','dusk','night','rain','snow']);
  for(const [id,[x,y]] of Object.entries({city:[387,588],'hearth-district':[770,282],hearth:[897,176]})){
    const p=profiles[id];
    assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.homeUV));
    for(const [w,h] of [[390,844],[844,390],[1440,900],[3440,1440]]){
      for(const s of [.55,1,1.4,3]){
        const [u,v]=locate(p,{s,x:x+41,y:y-32},w,h);
        assert.ok(Math.abs(u-(w/2-41*s))<1e-6&&Math.abs(v-(h/2+32*s))<1e-6);
      }
    }
  }
});
test('a deterministic public fixture with no record dependency respects higher caps',()=>{
  for(const type of variants){
    const s=fixture(type,2);
    assert.ok(Object.isFrozen(s)&&Object.isFrozen(s.effectIds)&&s.muted);
    assert.equal(s.source,'artistic');
    assert.equal(treatment(s,true).motion,false);
    assert.equal(treatment({...s,mode:'work',ambience:'immersive'}).motion,false);
    assert.equal(treatment({...s,tier:'still'}).motion,false);
    assert.equal(treatment({...s,mode:'scene-free'}),null);
    assert.equal(treatment({...s,variant:'unknown'}),null);
    assert.deepEqual(treatment({...s,debug:'PRIVATE_SENTINEL'}),treatment(s));
  }
});
