import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {readSwitch,journeysOn} from '../../lab/transitions/adapter/boot.mjs';
import {classify,decideOnLoad} from '../../lab/transitions/adapter/adapter.mjs';
import '../../lab/transitions/astra/routes.js';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const count=(s,n)=>s.split(n).length-1;

test('the Hub, the city rooms, Dionysia (Cinema) and Athenaeum carry the journey include once',()=>{
  assert.equal(count(read('index.html'),'src="lab/transitions/adapter/boot.mjs"'),1);
  assert.equal(count(read('city-atlas/interiors/index.html'),'src="../../lab/transitions/adapter/boot.mjs"'),1);
  for(const p of ['pillars/dionysia/index.html','pillars/athenaeum/index.html'])
    assert.equal(count(read(p),'src="../../lab/transitions/adapter/boot.mjs"'),1,p);
});

test('Titan, Midas and money pages stay neutral',()=>{
  for(const p of ['pillars/money/index.html','pillars/titan/index.html','pillars/midas/index.html'])
    if(existsSync(new URL('../../'+p,import.meta.url)))assert.doesNotMatch(read(p),/transitions\/adapter\/boot/,p);
});

test('journeys are on unless this device opts out (19 Dec 2026)',()=>{
  assert.doesNotMatch(read('lab/transitions/adapter/boot.mjs'),/get\("", "0"\) === "1"/);
  const st=new Map(),store={setItem:(k,v)=>st.set(k,v),removeItem:k=>st.delete(k),getItem:k=>st.has(k)?st.get(k):null};
  assert.equal(journeysOn(store),true);                       // a new device: on
  assert.equal(readSwitch('https://h.example/prometheus-hub/',store),null);
  assert.equal(st.size,0);
  assert.equal(readSwitch('https://h.example/prometheus-hub/?transitions=off',store),'off');
  assert.equal(st.get('prometheus.ptx'),'0');
  assert.equal(journeysOn(store),false);                      // opted out stays out
  assert.equal(readSwitch('https://h.example/prometheus-hub/?transitions=maybe',store),null);
  assert.equal(journeysOn(store),false);
  assert.equal(readSwitch('https://h.example/prometheus-hub/?transitions=on',store),'on');
  assert.equal(st.get('prometheus.ptx'),'1');
  assert.equal(journeysOn(store),true);
  st.set('prometheus.ptx','stale');assert.equal(journeysOn(store),true);
  assert.equal(journeysOn({getItem(){throw Error('blocked')}}),true);
  assert.equal(readSwitch('not a url',{setItem(){throw Error('blocked')},removeItem(){throw Error('blocked')}}),null);
});

test('Step inside (city-atlas/interiors/?room=<id>) is an arrival at <id>; protected rooms stay neutral',()=>{
  const R='https://h.example/prometheus-hub/';
  assert.deepEqual(classify(R+'city-atlas/interiors/?room=dionysia',R),{kind:'pillar',id:'dionysia',room:true});
  assert.deepEqual(classify(R+'city-atlas/interiors/index.html?room=athenaeum&light=dusk',R),{kind:'pillar',id:'athenaeum',room:true});
  assert.deepEqual(classify('../../city-atlas/interiors/?room=calliope&object=1',R,R+'pillars/calliope/'),{kind:'pillar',id:'calliope',room:true});
  assert.deepEqual(classify(R+'city-atlas/interiors/?room=sylade',R),{kind:'pillar',id:'presence',room:true});
  for(const id of ['titan','midas','continuity','money'])assert.equal(classify(R+'city-atlas/interiors/?room='+id,R).kind,'protected',id);
  for(const q of ['','?room=','?room=nope','?room=../x','?room=DIONYSIA'])assert.equal(classify(R+'city-atlas/interiors/'+q,R).kind,'other',q);
  assert.equal(classify(R+'city-atlas/interiors/room.css',R).kind,'other');
  const page=classify(R+'city-atlas/interiors/?room=dionysia',R);
  assert.deepEqual(decideOnLoad({page,navType:'navigate',pending:{id:'dionysia',from:'city'},sinceNavStartMs:400}),{play:'arrival',id:'dionysia',from:'city'});
  assert.equal(decideOnLoad({page,navType:'navigate',pending:null}).play,null);       // typed or bookmarked room: direct
  assert.equal(decideOnLoad({page,navType:'reload',pending:{id:'dionysia'}}).play,null);
  assert.equal(decideOnLoad({page,navType:'back_forward',pending:{id:'dionysia'}}).play,null);
});

test('the journey core is precached for a cold offline open, and a failed start never throws',()=>{
  const sw=read('sw.js');
  for(const f of ['adapter/adapter.mjs','adapter/runtime.mjs','player.mjs','plan.mjs','pilots/kit.mjs','pilots/generic.mjs','pilots/district.mjs','pilots/scenes.mjs'])
    assert.ok(sw.includes('"./lab/transitions/'+f+'"'),f);
  const boot=read('lab/transitions/adapter/boot.mjs');
  assert.match(boot,/try \{ await install\(\); \} catch/);
  assert.match(boot,/!handle\.page\.room/);
});

test('a room with a journey due starts dark, never blocks a tap, and lifts itself',()=>{
  const html=read('city-atlas/interiors/index.html');
  assert.match(html,/html\.ptx-arriving body::before\{[^}]*pointer-events:none/);
  assert.match(html,/setTimeout\(function\(\)\{d\.classList\.remove\("ptx-arriving"\)\},1600\)/);
  assert.match(html,/localStorage\.getItem\("prometheus\.ptx"\)==="0"/);
  assert.ok(html.indexOf('ptx-arriving')<html.indexOf('room.mjs'),'decided before the room script runs');
  assert.match(read('lab/transitions/adapter/boot.mjs'),/Promise\.resolve\(handle\.start\(\)\)\.catch\(\(\) => null\)\.then\(lift\)/);
});

test('the withdrawn page-transition opt-in stays withdrawn',()=>{
  for(const p of ['index.html','city-atlas/interiors/index.html','city-atlas/interiors/room.css','pillars/dionysia/index.html','pillars/athenaeum/index.html'])
    assert.doesNotMatch(read(p),/@view-transition/,p);
});

test('a page marked for the review seam lets app-bootstrap start the adapter after its host exists',()=>{
  const boot=read('lab/transitions/adapter/boot.mjs'),seam=read('lab/integration/app-bootstrap.mjs');
  assert.match(boot,/hasAttribute\("data-ptx-app-preview"\) && !window\.PrometheusRuntime\)\) await startAdapter\(\)/);
  assert.match(seam,/await boot\.startAdapter\(\)/);
});

test('AstraRoutes keeps protected rooms empty and sw.js precaches the six Astra journey modules',()=>{
  const routes=globalThis.AstraRoutes;
  assert.ok(routes&&typeof routes.room==='function'&&typeof routes.district==='function');
  for(const id of ['titan','midas','continuity','money']){
    assert.equal(routes.room(id),undefined,id);
    assert.equal(routes.district(id),undefined,id);
  }
  const sw=read('sw.js');
  for(const f of ['routes.js','bridge.js','flight.mjs','optics.mjs','air.mjs','threshold.mjs'])
    assert.ok(sw.includes('"./lab/transitions/astra/'+f+'"'),f);
});
