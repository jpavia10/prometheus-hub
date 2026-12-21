import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const viewer = readFileSync(new URL('../../city-atlas/viewer.js', import.meta.url), 'utf8');

test('cold-open defers sw.js registration until welcome() so 714-file precache does not compete with First Fire', () => {
  const swIdx = viewer.indexOf("navigator.serviceWorker.register('sw.js')");
  const welcomeIdx = viewer.indexOf('const welcome=');
  const playIdx = viewer.indexOf('window.FirstFire?.play(');
  assert.ok(swIdx !== -1, 'sw.js registration must remain present in city-atlas/viewer.js');
  assert.ok(welcomeIdx !== -1 && playIdx !== -1, 'welcome() and FirstFire.play() must exist');
  assert.ok(swIdx > welcomeIdx, 'sw.js registration must live inside welcome(), not before FirstFire.play()');
  const beforeWelcome = viewer.slice(0, welcomeIdx);
  assert.doesNotMatch(beforeWelcome, /serviceWorker\.register/, 'no serviceWorker.register before welcome()');
});
