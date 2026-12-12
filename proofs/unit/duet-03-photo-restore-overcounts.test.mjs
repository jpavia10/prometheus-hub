/* DUET-RT-03 (Claude Duet, 2026-12-12). deck/core/reach.js restoreIndexedDB(): it returns the number of photo rows in the file whatever
   happened. When IndexedDB refuses to open, the error is swallowed; rows with no readable image (a "partial" backup) are skipped by
   `if (record.blob)`. The System page awaits it and says "Restored", so photos can be missing from the Argus archive after a restore that
   reported none missing.
   Passes once restoreIndexedDB reports what reached the archive (rejects, or returns the number written) and the caller can tell. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { storage, load, fakeIndexedDB } from './duet-redteam-helpers.mjs';

const photo = (id, bytes = true) => ({ id, pillar: 'argus', caption: id, at: '2026-12-01', ...(bytes ? { blobDataUrl: 'data:image/png;base64,AAAA' } : {}) });
const file = (rows) => ({ format: 'prometheus-device', keys: {}, idb: { 'prometheus-argus/photos': rows } });
const globals = (indexedDB) => ({ localStorage: storage(), sessionStorage: storage(), indexedDB, Blob, atob, btoa });

test('a restore whose photo archive will not open does not report the photos as restored', async () => {
  const m = load('deck/core/reach.js', 'restoreIndexedDB', globals(fakeIndexedDB({ refuse: true })));
  let n; try { n = await m.restoreIndexedDB(file([photo('p1'), photo('p2')])); } catch (e) { n = 'rejected'; }
  assert.ok(n === 'rejected' || n === 0, `reported ${n} photos restored, none reached the archive`);
});

test('a restore counts only the photos it wrote', async () => {
  const puts = [], m = load('deck/core/reach.js', 'restoreIndexedDB', globals(fakeIndexedDB({ puts })));
  const n = await m.restoreIndexedDB(file([photo('p1'), photo('p2', false)]));
  assert.equal(n, puts.length, `reported ${n} photos restored, ${puts.length} written`);
});
