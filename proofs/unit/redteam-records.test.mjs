// HUB-GPT-12; baseline main 4c3098c1121adf6aea0c5d3ff6d70c4e31fb5385.
// Only failing regression tests. Synthetic collection fixtures; no owner data.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const records = fs.readFileSync(new URL('../../kit/records.js', import.meta.url), 'utf8');
const links = fs.readFileSync(new URL('../../kit/links.js', import.meta.url), 'utf8');
function fixture() {
  const mem = new Map();
  const box = {localStorage: {getItem: k => mem.get(k) ?? null, setItem: (k,v) => mem.set(k,String(v)), removeItem: k => mem.delete(k)}};
  box.window = box;
  vm.createContext(box);
  vm.runInContext(records,box,{filename:'kit/records.js'});
  vm.runInContext(links,box,{filename:'kit/links.js'});
  box.PK_RECORDS = {pillars:{test:{visibility:'standard',collections:{one:{key:'one',title:'title'},two:{key:'two',title:'title'},three:{key:'three',title:'title'},pref:{key:'pref',title:'title',idPrefix:'phase-'}}}}};
  for (const [key,rows] of Object.entries({one:[{id:'x',title:'first'},{id:' x ',title:'space'}],two:[{id:'x',title:'second'}],three:[{id:'y',title:'target'}],pref:[{id:'7',title:'alias'}]})) box.localStorage.setItem(key, JSON.stringify(rows));
  return {R:box.PRec,L:box.PLinks};
}

test('distinct collection-qualified links must not collapse when record IDs coincide', () => {
  const {L}=fixture();
  const a=L.linkRefs('test/one/x','test/three/y',{kind:'related'});
  const b=L.linkRefs('test/two/x','test/three/y',{kind:'related'});
  assert.equal(L.list().length,2);
  assert.notEqual(a.id,b.id);
  assert.equal(L.resolve(b).from.title,'second');
});

test('URI-encoded boundary spaces are part of a record ID, not link whitespace', () => {
  const {R,L}=fixture();
  const ref=R.ref('test','one',' x ');
  assert.equal(R.resolve(ref).title,'space');
  const link=L.linkRefs(ref,'test/three/y',{kind:'related'});
  assert.equal(link.fromId,' x ');
  assert.equal(L.resolve(link).from.title,'space');
});

test('prefix aliases resolving to the same record cannot create a self relationship', () => {
  const {R,L}=fixture();
  assert.equal(R.resolve('test/pref/7').title,'alias');
  assert.equal(R.resolve('test/pref/phase-7').title,'alias');
  try { L.linkRefs('test/pref/7','test/pref/phase-7',{kind:'related'}); } catch (_) { /* rejecting is valid */ }
  assert.equal(L.list().length,0);
});

test('a causal relationship cannot be accepted without a named source', () => {
  const {L}=fixture();
  try { L.linkRefs('test/one/x','test/three/y',{basis:'causal'}); } catch (_) { /* rejecting is valid */ }
  assert.equal(L.list().some(link => link.basis==='causal' && link.review==='accepted' && !link.source),false);
});

test('AI-proposed link cannot bypass owner review using an accepted field at creation', () => {
  const {L}=fixture();
  let link;
  try { link=L.linkRefs('test/one/x','test/three/y',{basis:'ai-proposed',review:'accepted'}); } catch (_) { /* rejecting is valid */ }
  assert.equal(L.list().some(row=>row.basis==='ai-proposed' && row.review==='accepted'),false);
  if(link) { assert.equal(link.review,'proposed'); assert.equal(L.review(link.id,'accepted').review,'accepted'); }
});
