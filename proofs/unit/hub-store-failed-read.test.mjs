/* Claude Duet, 13 Dec 2026, from ChatGPT's independent review: a failed or empty read must never let a later save write freshly
   initialised data over a record that is really there. Fake Web Storage whose reads can throw; the store runs in a fresh vm context. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const KEY = 'prom.deck.notes';
const ORIGINAL = JSON.stringify({ schema: 1, saved: '2026-12-01T00:00:00.000Z', data: { items: ['keep me', 'é ✓ 🜂'] } });
// reads(k) returns true when this getItem should throw; writes always work
function storage(seed = {}, readFails = () => false) {
  const m = new Map(Object.entries(seed));
  return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null,
    getItem(k) { if (readFails(k)) throw Error('SecurityError: read refused'); return m.has(k) ? m.get(k) : null; },
    setItem(k, v) { m.set(k, String(v)); }, removeItem: (k) => m.delete(k), _map: m };
}
function fresh(localStorage) {
  const src = fs.readFileSync(path.join(root, 'deck/core/store.js'), 'utf8').replace(/\bexport\s+(?=(const|function|async function)\b)/g, '');
  const { store } = vm.runInContext(src + '\n;({store})', vm.createContext({ localStorage, console }), { filename: 'store.js' });
  store.define('notes', { schema: 1, init: () => ({ items: [] }) });
  return store;
}
const notesOf = (raw) => JSON.parse(raw).data.items;

test('a read that throws while writes still work never saves over the stored record', () => {
  const l = storage({ [KEY]: ORIGINAL }, (k) => k === KEY);
  const store = fresh(l);
  assert.equal(store.get('notes').items.length, 0);          // the view gets an empty copy to show
  store.update('notes', (d) => d.items.push('new'));
  assert.equal(l._map.get(KEY), ORIGINAL);                  // original bytes untouched
});

test('a failed read is reported to the person, not reported as saved', () => {
  const l = storage({ [KEY]: ORIGINAL }, (k) => k === KEY);
  const store = fresh(l);
  store.get('notes');
  assert.ok(store.lastError, 'an error is shown');
  assert.match(store.lastError, /read/i);
  assert.match(store.lastError, /not saved|nothing was saved/i);
});

test('a transient read failure followed by recovery keeps the record and then loads it', () => {
  let failing = true;
  const l = storage({ [KEY]: ORIGINAL }, (k) => failing && k === KEY);
  const store = fresh(l);
  store.get('notes');
  failing = false;                                          // storage recovers
  store.update('notes', (d) => d.items.push('typed after recovery'));
  assert.equal(l._map.get(KEY), ORIGINAL, 'the later successful write must not replace the real record with initialised data');
  assert.match(store.lastError, /reload/i);
  assert.deepEqual(notesOf(l._map.get(KEY)), ['keep me', 'é ✓ 🜂']);
  assert.equal(JSON.stringify(fresh(l).get('notes').items), JSON.stringify(['keep me', 'é ✓ 🜂']), 'a reload loads the original');
});

test('a transient read failure on a slice that was never saved lets saving resume once absence is confirmed', () => {
  let failing = true;
  const l = storage({}, (k) => failing && k === KEY);
  const store = fresh(l);
  store.get('notes');
  failing = false;
  store.update('notes', (d) => d.items.push('first note'));
  assert.deepEqual(notesOf(l._map.get(KEY)), ['first note']);
});

test('an empty-string record counts as damaged, not as absent', () => {
  const l = storage({ [KEY]: '' });
  const store = fresh(l);
  store.update('notes', (d) => d.items.push('new'));
  assert.equal(l._map.get(KEY), '', 'the damaged record is kept byte for byte');
  assert.ok(store.lastError);
});

test('a record that is confirmed absent saves normally and reports no error', () => {
  const l = storage({});
  const store = fresh(l);
  store.update('notes', (d) => d.items.push('new'));
  assert.deepEqual(notesOf(l._map.get(KEY)), ['new']);
  assert.equal(store.lastError, null);
});

test('import and pristine survive a read that throws without losing the record', () => {
  const l = storage({ [KEY]: ORIGINAL }, (k) => k === KEY);
  const store = fresh(l);
  assert.doesNotThrow(() => store.pristine());
  assert.equal(store.pristine(), false, 'unreadable storage is not proof of a first run');
  let done;
  assert.doesNotThrow(() => { done = store.importFile({ app: 'prometheus-deck', format: 1, kind: 'capability', capability: 'notes', schema: 1, data: { items: ['from file'] } }); });
  assert.equal(done.length, 0, 'nothing loads when the earlier record cannot be read for undo');
  assert.equal(l._map.get(KEY), ORIGINAL);
  assert.match(store.lastError, /read/i);
});
