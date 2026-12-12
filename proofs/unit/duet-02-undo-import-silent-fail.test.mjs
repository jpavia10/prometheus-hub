/* DUET-RT-02 (Claude Duet, 2026-12-12). deck/core/store.js undoImport(): it writes the saved copies back with rawSet, ignores a refused
   write, clears the undo and returns true. The System page and the load toast then say "Put back the way it was" while the imported
   data is still what the deck holds (the cache is dropped, so the next read loads the imported copy again), and the undo is gone.
   Passes once undoImport reports failure (false, or store.lastError) and keeps the undo when a put-back write is refused. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { storage, load } from './duet-redteam-helpers.mjs';

test('undo of an import says it worked only when the old data is back', () => {
  let full = false;
  const l = storage({}, () => full), { store } = load('deck/core/store.js', 'store', { localStorage: l });
  store.define('a', { schema: 1, init: () => ({ notes: [] }) });
  store.update('a', (d) => d.notes.push('mine'));
  store.importFile({ app: 'prometheus-deck', format: 1, kind: 'capability', capability: 'a', schema: 1, data: { notes: ['from the file'] } });
  full = true;                                   // storage fills up (photos, another pillar) before the owner presses Undo
  const said = store.undoImport();
  const now = store.get('a').notes[0];
  assert.ok(!said || now === 'mine', `undoImport() returned ${said} but the deck holds "${now}"`);
});
