/* DUET-RT-01 (Claude Duet, 2026-12-12). deck/core/store.js load(): a slice saved by a newer deck (a higher schema, no migrate here) or one
   whose stored text does not parse is read as empty (def.init()), and the next update() saves that empty slice over it. The owner's data
   is gone with no message. Two tabs on two builds (one updated by the service worker, one still open) or a whole-device restore from a
   newer device both reach it.
   Passes once a slice that could not be read is never saved over (kept, or refused with store.lastError set). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { storage, load } from './duet-redteam-helpers.mjs';

test('a slice written by a newer deck survives an update from an older tab', () => {
  const newer = JSON.stringify({ schema: 2, saved: '2026-12-12T00:00:00Z', data: { notes: ['written by the newer deck'] } });
  const l = storage({ 'prom.deck.a': newer }), { store } = load('deck/core/store.js', 'store', { localStorage: l });
  store.define('a', { schema: 1, init: () => ({ notes: [] }) });
  store.update('a', (d) => d.notes.push('a note added in the older tab'));
  assert.ok([...l._map.values()].some((v) => v.includes('written by the newer deck')), 'the newer slice was overwritten by an empty one');
});

test('a slice whose stored text does not parse is not saved over', () => {
  const broken = '{"schema":1,"saved":"2026-12-12T00:00:00Z","data":{"notes":["the only copy of a note"]';   // cut short
  const l = storage({ 'prom.deck.a': broken }), { store } = load('deck/core/store.js', 'store', { localStorage: l });
  store.define('a', { schema: 1, init: () => ({ notes: [] }) });
  store.update('a', (d) => d.notes.push('new'));
  assert.ok([...l._map.values()].some((v) => v.includes('the only copy of a note')), 'the unreadable copy was destroyed by the next save');
});
