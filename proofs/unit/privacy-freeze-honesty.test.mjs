import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* Privacy honesty: a bureau with no user-recorded state must never render
   as FROZEN. Static assertions over the shipped source (the tracker is a
   browser IIFE, so its defaults are pinned here rather than executed). */
const src = readFileSync(new URL('../../pillars/privacy/s24-ref.js', import.meta.url), 'utf8');

test('freeze tracker defaults to not-recorded, never to frozen', () => {
  // The storage key and recorded-state vocabulary are preserved.
  assert.match(src, /prometheus\.privacy\.freezesV1/);
  // No default object invents a freeze for any bureau.
  assert.doesNotMatch(src, /Equifax:\s*\{\s*state:\s*"frozen"\s*\}/);
  assert.doesNotMatch(src, /\|\|\s*\{\s*state:\s*"frozen"\s*\}/);
  assert.doesNotMatch(src, /\|\|\s*"frozen"/);
  assert.doesNotMatch(src, /state !== "thawed"/);
  // Absence reads as unknown / not recorded, in state and in copy.
  assert.match(src, /rd\(FRZ_KEY, \{\}\)/);
  assert.match(src, /"unknown"/);
  assert.match(src, /NOT RECORDED/);
  assert.match(src, /Freeze status not recorded/);
  // FROZEN is reachable only from an explicitly recorded frozen state.
  assert.match(src, /state === "frozen" \? '<span class="pill">FROZEN<\/span>'/);
  // The user can record not-frozen and can clear a record back to unknown
  // (e.g. a value the old default persisted on an unrelated click).
  assert.match(src, /data-frz-unfrozen/);
  assert.match(src, /data-frz-clear/);
});
