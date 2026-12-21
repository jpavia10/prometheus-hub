import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { ROOM_IDS, roomFor } from '../../city-atlas/interiors/registry.mjs';
import '../../lab/transitions/astra/routes.js';

const source = path => readFileSync(new URL('../../'+path, import.meta.url), 'utf8');
const atlas = JSON.parse(source('city-atlas/atlas.json'));
const routes = globalThis.AstraRoutes;
const bridge = source('lab/transitions/astra/bridge.js');
const neutral = ['midas', 'titan', 'continuity'];
const original = ['athenaeum', 'dionysia'];
function load(pathname='/', search='', storage=new Map(), level='') {
  const window={AstraRoutes:routes};
  const dom={
    window, location:{pathname,search}, URLSearchParams,
    document:{documentElement:{hasAttribute:()=>false},getElementById:()=>null},
    localStorage:{getItem:k=>k.endsWith('.level')?level:null},
    sessionStorage:{
      get length(){return storage.size},
      key:i=>[...storage.keys()][i],
      setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k),removeItem:k=>storage.delete(k)
    },
    performance:{getEntriesByType:()=>[]}
  };
  runInNewContext(bridge,dom);
  return window.__ptxPaint;
}
test('the real parser exposes all public rooms and all districts in both directions',()=>{
  const paint=load();
  const ids=ROOM_IDS.filter(id=>!roomFor(id).neutral);
  assert.equal(ids.length,39);
  assert.equal(atlas.districts.length,9);
  for(const d of atlas.districts){
    assert.ok(paint.district(d.id),d.id);
    for(const id of d.pillars){
      assert.equal(paint.supports(id),ids.includes(id),id);
      assert.equal(!!load('/city-atlas/interiors/','?room='+id),ids.includes(id),id);
    }
  }
  assert.deepEqual(ROOM_IDS.filter(id=>roomFor(id).neutral).sort(),neutral.slice().sort());
  for(const id of [...neutral,'constructor','__proto__','tostring','unknown','city']){
    assert.ok(!routes.room(id)&&!routes.district(id)&&!paint.supports(id),id);
  }
  assert.equal(load('/','?transitions=off'),undefined);
  assert.equal(load('/','',new Map(),'direct'),undefined);
});
test('camera positions follow the atlas, each silhouette stays inside its own painting',()=>{
  const masks=new Set(), beats=new Set();
  for(const k of ROOM_IDS){
    if(original.includes(k)||neutral.includes(k))continue;
    const shot=routes.room(k),p=atlas.pillars[k];
    assert.equal(shot.district,p.district,k);
    const scale=(coords,width)=>coords.map(n=>Math.round(n*width/1774));
    assert.deepEqual(shot.aim,scale(p.focus,900),k);
    assert.deepEqual(shot.land,scale(p.exterior.focus,900),k);
    assert.deepEqual(shot.focus,scale(roomFor(k).entry,1100),k);
    const [l,t,r,b,form]=shot.gate;
    assert.ok(l>=0&&l<r&&r<=450&&t>=0&&t<b&&b<=225,k);
    assert.ok(['vault','pair','arch','open','round','oval','half','left','right','drape','ajar'].includes(form),k);
    for(const field of [shot.outer,shot.inner]){
      const [kind,x,y,w]=field;
      assert.ok(['stars','brass','glass','sun','rain','paper','fire','petal','leaf','sea'].includes(kind),k);
      assert.ok(x>=0&&x<=450&&y>=0&&y<=225&&w>0&&w<=225,k);
    }
    for(const point of shot.mask.split(',')){
      const [x,y]=point.split(' ').map(Number);
      assert.ok(x>=0&&x<=450&&y>=0&&y<=225,k);
    }
    masks.add(shot.mask);beats.add(shot.beat);
  }
  assert.equal(masks.size,37);
  assert.equal(beats.size,37);
});
test('visiting every door keeps one tab-local pair and preserves unrelated storage',()=>{
  const prefix='prometheus.ptx.astra.';
  const storage=new Map([['other','intact'],[prefix+'settings','intact']]);
  const paint=load('/','',storage);
  for(const id of ROOM_IDS.filter(door=>paint.supports(door))){
    paint.hasRoom(id);
    for(const field of ['in','out','door'])storage.set(prefix+field+'.'+id,'plate');
    assert.equal(storage.size,6);
    assert.equal(storage.get(prefix+'active'),id);
    assert.equal(storage.get('other'),'intact');
    assert.equal(storage.get(prefix+'settings'),'intact');
  }
  const before=[...storage];
  for(const k of neutral)assert.equal(paint.hasRoom(k),false);
  assert.deepEqual([...storage],before);
});