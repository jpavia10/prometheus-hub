/* DUR-01 (2026-12-10): the whole-device backup reads the Argus photo archive for real, says how many photos have no readable image, and
   tools/recovery/photos.mjs gets the photos back out of a backup file offline. Found by ChatGPT, first patch by Codex, ported by Claude. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { recover } from '../../tools/recovery/photos.mjs';
import { backupAll, readPhotoArchive, snapshotIndexedDB } from '../../deck/core/reach.js';

/* a stand-in IndexedDB holding `rows`, or failing to open */
function fakeIDB(rows, fail) {
  return { open() {
    const r = {};
    setTimeout(() => {
      if (fail) { r.error = new Error('blocked'); r.onerror(); return; }
      r.result = { objectStoreNames: { contains: () => true }, close() {},
        transaction: () => ({ objectStore: () => ({ getAll() { const q = {}; setTimeout(() => { q.result = rows; q.onsuccess(); }); return q; } }) }) };
      r.onsuccess();
    });
    return r;
  } };
}

test('offline recovery keeps exact bytes and pair metadata, and names the photos it could not read', async () => {
  const rows = [
    { id: '../escape', pairId: 'kitchen', pairRole: 'before', blobDataUrl: 'data:image/webp;base64,AQID' },
    { id: 'missing', caption: 'metadata only' },
    { id: 'bad', blobDataUrl: 'data:image/png;base64,AA=A' },
  ];
  const file = backupAll({ 'prometheus-argus/photos': rows });
  assert.equal(file.idbCount, 3);
  assert.equal(file.idbBytes, 1);
  const root = await mkdtemp(join(tmpdir(), 'photo-recovery-'));
  const destination = join(root, 'recovered');
  try {
    const report = await recover(file, destination);
    assert.equal(report.recovered, 1);
    assert.equal(report.incomplete, 2);
    assert.equal(report.photos[0].metadata.pairRole, 'before');
    assert.deepEqual([...await readFile(join(destination, '000001.webp'))], [1, 2, 3]);
    await assert.rejects(recover(file, destination), /EEXIST/);
    rows[0].id = 'changed';
    await assert.rejects(recover(file), /integrity/i);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('a metadata-only archive is reported as incomplete', async () => {
  const report = await recover({ format: 'prometheus-device', keys: { 'prometheus.argus.idbMeta': '[{"id":"old"}]' } });
  assert.equal(report.incomplete, 1);
  assert.equal(report.checksum, 'absent');
});

/* a stand-in localStorage for the saved copy */
function fakeLS() { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } }; }
async function withGlobals(idb, store, fn) {
  const had = { idb: globalThis.indexedDB, ls: globalThis.localStorage };
  try {
    if (idb === undefined) delete globalThis.indexedDB; else globalThis.indexedDB = idb;
    if (store === undefined) delete globalThis.localStorage; else globalThis.localStorage = store;
    return await fn();
  } finally {
    if (had.idb === undefined) delete globalThis.indexedDB; else globalThis.indexedDB = had.idb;
    if (had.ls === undefined) delete globalThis.localStorage; else globalThis.localStorage = had.ls;
  }
}
const GOOD = 'data:image/jpeg;base64,/9j/';
/* each case gets its own copy of reach.js, so the in-memory last read of one case does not leak into the next */
let n = 0; const fresh = () => import(`../../deck/core/reach.js?case=${++n}`);

test('no photos at all is "none": nothing missing, the backup goes ahead without asking', async () => {
  await withGlobals(fakeIDB([]), fakeLS(), async () => {
    const { readPhotoArchive, backupAll, snapshotIndexedDB } = await fresh();
    const a = await readPhotoArchive();
    assert.equal(a.status, 'none'); assert.deepEqual(a.missing, []);
    const file = backupAll({ 'prometheus-argus/photos': a.rows }, a.status);
    assert.equal(file.photoStatus, 'none'); assert.equal(file.idbCount, 0);
  });
});

test('every photo readable is "complete", and the saved copy of the same rows is not written into the file twice', async () => {
  await withGlobals(fakeIDB([{ id: 'deck', caption: 'deck', blobDataUrl: GOOD }]), fakeLS(), async () => {
    const { readPhotoArchive, backupAll, snapshotIndexedDB } = await fresh();
    const a = await readPhotoArchive();
    assert.equal(a.status, 'complete');
    const file = backupAll({ 'prometheus-argus/photos': a.rows }, a.status);
    assert.equal(file.idbBytes, 1); assert.equal(file.photoStatus, 'complete');
    assert.equal(file.keys['prometheus.argus.idbSnapshot'], undefined);
    assert.ok(file.keys['prometheus.argus.idbMeta']);
  });
});

test('one unreadable photo is "partial" and named, not a failure; the readable ones keep their bytes', async () => {
  await withGlobals(fakeIDB([{ id: 'good', caption: 'deck', blobDataUrl: GOOD }, { id: 'broken', caption: 'porch', blobDataUrl: 'data:image/jpeg;base64,' }]), fakeLS(), async () => {
    const { readPhotoArchive, backupAll, snapshotIndexedDB } = await fresh();
    const a = await readPhotoArchive();
    assert.equal(a.status, 'partial');
    assert.deepEqual(a.missing, [{ id: 'broken', caption: 'porch' }]);
    assert.deepEqual(a.rows.map((r) => [r.id, r.blobDataUrl ? 'bytes' : null]), [['good', 'bytes'], ['broken', null]]);
    const file = backupAll({ 'prometheus-argus/photos': a.rows }, a.status);
    assert.equal(file.idbCount, 2); assert.equal(file.idbBytes, 1); assert.equal(file.photoStatus, 'partial');
  });
});

test('an archive that will not open is "unavailable" (never "none"), with the reason and the last saved copy', async () => {
  const store = fakeLS();
  store.setItem('prometheus.argus.idbSnapshot', JSON.stringify([{ id: 'old', caption: 'kitchen', blobDataUrl: GOOD }]));
  await withGlobals(fakeIDB([], true), store, async () => {
    const { readPhotoArchive, backupAll, snapshotIndexedDB } = await fresh();
    const a = await readPhotoArchive();
    assert.equal(a.status, 'unavailable'); assert.match(a.error, /blocked/); assert.equal(a.rows.length, 1);
    assert.equal(await snapshotIndexedDB(), null);
  });
  await withGlobals(fakeIDB([], true), fakeLS(), async () => {
    const { readPhotoArchive, backupAll, snapshotIndexedDB } = await fresh();
    const a = await readPhotoArchive();
    assert.equal(a.status, 'unavailable'); assert.equal(a.rows.length, 0);
  });
});

test('a browser without IndexedDB uses the saved copy: none when empty, complete when it holds photos', async () => {
  await withGlobals(undefined, fakeLS(), async () => { const { readPhotoArchive } = await fresh(); assert.equal((await readPhotoArchive()).status, 'none'); });
  const store = fakeLS(); store.setItem('prometheus.argus.idbSnapshot', JSON.stringify([{ id: 'r', blobDataUrl: GOOD }]));
  await withGlobals(undefined, store, async () => { const { readPhotoArchive } = await fresh(); const a = await readPhotoArchive(); assert.equal(a.status, 'complete'); assert.equal(a.source, 'saved copy'); });
});
