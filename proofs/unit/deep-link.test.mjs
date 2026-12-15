/* D3 deep-link / return continuity: URL carries only safe route IDs.
   Synthetic atlas fixture; no protected data, no arbitrary URLs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  parseSearch, serializeSearch, validateRoute, fromState, fromStored, toStored, STORAGE_KEY,
} from '../../city-atlas/deep-link.mjs';

const atlas = {
  districts: [{ id: 'hearth-district' }, { id: 'sanctum' }],
  pillars: {
    hearth: { id: 'hearth', district: 'hearth-district' },
    observatory: { id: 'observatory', district: 'sanctum' },
  },
};
const CITY = { place: 'city', pillar: null, entry: false };

test('parse: district, pillar and entry reconstruct from the URL', () => {
  assert.deepEqual(parseSearch('?place=hearth-district', atlas),
    { place: 'hearth-district', pillar: null, entry: false });
  assert.deepEqual(parseSearch('?place=hearth-district&pillar=hearth&entry=1', atlas),
    { place: 'hearth-district', pillar: 'hearth', entry: true });
  assert.deepEqual(parseSearch('?place=city', atlas), CITY);
  assert.equal(parseSearch('?arrival=skip', atlas), null, 'absent place is not a route');
  assert.equal(parseSearch('', atlas), null);
});

test('parse: unsafe or unknown IDs never become a route', () => {
  for (const q of ['?place=../pillars/hearth', '?place=HEARTH-DISTRICT', '?place=hearth_district',
    '?place=https://example.invalid', '?place=', '?place=nope', '?place=hearth-district%2f..']) {
    assert.deepEqual(parseSearch(q, atlas), CITY, q);
  }
  // Pillar from another district is dropped, district survives.
  assert.deepEqual(parseSearch('?place=sanctum&pillar=hearth&entry=1', atlas),
    { place: 'sanctum', pillar: null, entry: false });
  // Entry without a pillar is dropped; only entry=1 counts.
  assert.deepEqual(parseSearch('?place=sanctum&entry=1', atlas),
    { place: 'sanctum', pillar: null, entry: false });
  assert.deepEqual(parseSearch('?place=hearth-district&pillar=hearth&entry=yes', atlas),
    { place: 'hearth-district', pillar: 'hearth', entry: false });
});

test('serialize: canonical params, unrelated params preserved, city strips route', () => {
  assert.equal(
    serializeSearch({ place: 'hearth-district', pillar: 'hearth', entry: true }, '?arrival=skip&worlds=preview'),
    '?arrival=skip&worlds=preview&place=hearth-district&pillar=hearth&entry=1');
  assert.equal(serializeSearch(CITY, '?arrival=skip&place=sanctum&pillar=observatory&entry=1'),
    '?arrival=skip');
  assert.equal(serializeSearch(CITY, ''), '');
  assert.equal(serializeSearch({ place: 'sanctum', pillar: null, entry: false }, ''),
    '?place=sanctum');
  // Round trip.
  const route = { place: 'hearth-district', pillar: 'hearth', entry: true };
  assert.deepEqual(parseSearch(serializeSearch(route, '?finder=preview'), atlas), route);
});

test('state and session mirror validate the same way', () => {
  assert.deepEqual(fromState({ prometheusAtlas: 2, place: 'sanctum', pillar: 'observatory', entry: true }, atlas),
    { place: 'sanctum', pillar: 'observatory', entry: true });
  assert.equal(fromState({ place: 'sanctum' }, atlas), null, 'foreign state is not ours');
  assert.equal(fromState(null, atlas), null);
  assert.deepEqual(validateRoute({ place: 'city', pillar: 'hearth', entry: true }, atlas), CITY);

  const route = { place: 'hearth-district', pillar: 'hearth', entry: false };
  assert.deepEqual(fromStored(toStored(route), atlas), route);
  assert.equal(toStored(CITY), null, 'city clears the mirror');
  assert.equal(fromStored('not json', atlas), null);
  assert.equal(fromStored('{"place":"../etc"}', atlas), null);
  assert.equal(fromStored(null, atlas), null);
  assert.match(STORAGE_KEY, /^prometheus\./);
});

test('real atlas: every district and pillar ID is deep-linkable', async () => {
  const real = JSON.parse(await readFile(new URL('../../city-atlas/atlas.json', import.meta.url), 'utf8'));
  for (const d of real.districts) {
    assert.equal(parseSearch('?place=' + d.id, real).place, d.id, d.id);
  }
  for (const p of Object.values(real.pillars)) {
    const r = parseSearch(`?place=${p.district}&pillar=${p.id}&entry=1`, real);
    assert.deepEqual(r, { place: p.district, pillar: p.id, entry: true }, p.id);
  }
});

test('viewer wiring: URL is written on navigation and read before first paint restore', async () => {
  const viewer = await readFile(new URL('../../city-atlas/viewer.js', import.meta.url), 'utf8');
  assert.match(viewer, /import\('\.\/deep-link\.mjs'\)/);
  assert.match(viewer, /pushState\(n,'',historyUrl\(url\)\)/);
  assert.match(viewer, /replaceState\(historyState\(\),'',historyUrl\(\)\)/);
  assert.match(viewer, /parseSearch\(location\.search,atlas\)/);
  const sw = await readFile(new URL('../../sw.js', import.meta.url), 'utf8');
  assert.ok(sw.includes('"./city-atlas/deep-link.mjs"'), 'deep-link module is precached for offline refresh');
});

import {historyUrl} from "../../city-atlas/deep-link.mjs";
test("history retains the actual lab or production document despite base href",()=>{
 const base="https://example.test/prometheus-hub/";
 for(const path of ["/prometheus-hub/","/prometheus-hub/index.html","/prometheus-hub/lab/integration/"]){
  const query="?arrival=skip&place=acropolis&pillar=athenaeum&entry=1";
  assert.equal(new URL(historyUrl(path,query),base).pathname,path);
  assert.equal(new URL(historyUrl(path,""),base).pathname,path);
 }
 assert.throws(()=>historyUrl("//elsewhere.example/",""));
 assert.throws(()=>historyUrl("/safe/","https://elsewhere.example"));
});
