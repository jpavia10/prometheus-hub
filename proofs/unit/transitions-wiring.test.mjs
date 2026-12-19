import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {readSwitch} from '../../lab/transitions/adapter/boot.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const count=(s,n)=>s.split(n).length-1;

test('the Hub, Dionysia (Cinema) and Athenaeum carry the journey include once',()=>{
  assert.equal(count(read('index.html'),'src="lab/transitions/adapter/boot.mjs"'),1);
  for(const p of ['pillars/dionysia/index.html','pillars/athenaeum/index.html'])
    assert.equal(count(read(p),'src="../../lab/transitions/adapter/boot.mjs"'),1,p);
});

test('Titan, Midas and money pages stay neutral',()=>{
  for(const p of ['pillars/money/index.html','pillars/titan/index.html','pillars/midas/index.html'])
    if(existsSync(new URL('../../'+p,import.meta.url)))assert.doesNotMatch(read(p),/transitions\/adapter\/boot/,p);
});

test('journeys are off unless this device opts in',()=>{
  assert.match(read('lab/transitions/adapter/boot.mjs'),/get\("", "0"\) === "1"/);
  const st=new Map(),store={setItem:(k,v)=>st.set(k,v),removeItem:k=>st.delete(k)};
  assert.equal(readSwitch('https://h.example/prometheus-hub/',store),null);
  assert.equal(st.size,0);
  assert.equal(readSwitch('https://h.example/prometheus-hub/?transitions=on',store),'on');
  assert.equal(st.get('prometheus.ptx'),'1');
  assert.equal(readSwitch('https://h.example/prometheus-hub/?transitions=maybe',store),null);
  assert.equal(st.get('prometheus.ptx'),'1');
  assert.equal(readSwitch('https://h.example/prometheus-hub/?transitions=off',store),'off');
  assert.equal(st.has('prometheus.ptx'),false);
  assert.equal(readSwitch('not a url',{setItem(){throw Error('blocked')},removeItem(){throw Error('blocked')}}),null);
});

test('the withdrawn page-transition opt-in stays withdrawn',()=>{
  for(const p of ['index.html','pillars/dionysia/index.html','pillars/athenaeum/index.html'])
    assert.doesNotMatch(read(p),/@view-transition/,p);
});

test('a page marked for the review seam lets app-bootstrap start the adapter after its host exists',()=>{
  const boot=read('lab/transitions/adapter/boot.mjs'),seam=read('lab/integration/app-bootstrap.mjs');
  assert.match(boot,/hasAttribute\("data-ptx-app-preview"\) && !window\.PrometheusRuntime\)\) await startAdapter\(\)/);
  assert.match(seam,/await boot\.startAdapter\(\)/);
});
