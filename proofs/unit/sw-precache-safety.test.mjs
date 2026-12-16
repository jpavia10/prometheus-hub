/* D5 SW precache safety: a partial precache must never strand the PWA.
   Synthetic CacheStorage/fetch stubs; sw.js runs in a vm, nothing real. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../../sw.js', import.meta.url), 'utf8');

function makeCache(failUrls = new Set()) {
  const store = new Map();
  return {
    store,
    async add(url) { if (failUrls.has(url)) throw new Error('add failed ' + url); store.set(url, { url }); },
    async addAll(urls) {
      for (const u of urls) if (failUrls.has(u)) throw new Error('addAll failed ' + u);
      for (const u of urls) store.set(u, { url: u });
    },
    async match(req) { return store.get(typeof req === 'string' ? req : req.url); },
    async put(req, res) { store.set(typeof req === 'string' ? req : req.url, res); },
    async keys() { return [...store.keys()].map(url => ({ url })); },
    async delete(req) { return store.delete(typeof req === 'string' ? req : req.url); },
  };
}

function loadSw({ failUrls = new Set(), seed = {} } = {}) {
  const cachesByName = new Map(Object.entries(seed));
  const listeners = {};
  const state = { skipWaiting: false, claimed: false };
  const self = {
    addEventListener: (name, fn) => { listeners[name] = fn; },
    skipWaiting: async () => { state.skipWaiting = true; },
    clients: { claim: async () => { state.claimed = true; } },
    location: { origin: 'https://example.invalid' },
    registration: { scope: 'https://example.invalid/' },
  };
  const caches = {
    async open(name) { if (!cachesByName.has(name)) cachesByName.set(name, makeCache(failUrls)); return cachesByName.get(name); },
    async keys() { return [...cachesByName.keys()]; },
    async delete(name) { return cachesByName.delete(name); },
    async match(req) { for (const c of cachesByName.values()) { const hit = await c.match(req); if (hit) return hit; } },
  };
  const fetchStub = async () => ({ ok: true, type: 'basic', clone() { return this; } });
  const context = vm.createContext({
    self, caches, fetch: fetchStub, URL, console,
    Response: { error: () => ({ error: true }) },
    setTimeout,
  });
  vm.runInContext(source, context);
  const fire = async (name, event = {}) => {
    let waited;
    listeners[name]({ waitUntil: p => { waited = p; }, respondWith: p => { waited = p; }, ...event });
    return waited;
  };
  return { listeners, state, cachesByName, fire, context };
}

test('install: critical shell failure rejects install, old SW keeps serving', async () => {
  const { fire, state } = loadSw({ failUrls: new Set(['./city-atlas/viewer.js']) });
  await assert.rejects(fire('install'));
  assert.equal(state.skipWaiting, false, 'must not skipWaiting into a partial shell');
});

test('install: non-critical precache failure still installs', async () => {
  const { fire, state, cachesByName, context } = loadSw({ failUrls: new Set(['./pillars/kin/tree/poster.webp']) });
  await fire('install');
  assert.equal(state.skipWaiting, true);
  const shell = cachesByName.get(context.CACHE);
  assert.ok(shell.store.has('./index.html') && shell.store.has('./city-atlas/viewer.js'));
  assert.ok(!shell.store.has('./pillars/kin/tree/poster.webp'));
});

test('activate: old shell cache survives while new cache is incomplete', async () => {
  const incomplete = makeCache(); incomplete.store.set('./index.html', {});
  const old = makeCache(); old.store.set('./index.html', {});
  const media = makeCache();
  const probe = loadSw();
  const { fire, cachesByName, state } = loadSw({
    seed: { [probe.context.CACHE]: incomplete, 'prometheus-hub-deck-old': old, 'prometheus-media-v1': media },
  });
  await fire('activate');
  assert.ok(cachesByName.has('prometheus-hub-deck-old'), 'fallback shell must not be deleted');
  assert.ok(cachesByName.has('prometheus-media-v1'));
  assert.equal(state.claimed, true);
});

test('activate: complete new cache retires old shell caches only', async () => {
  const probe = loadSw();
  const complete = makeCache();
  for (const u of probe.context.CRITICAL) complete.store.set(u, {});
  const { fire, cachesByName } = loadSw({
    seed: { [probe.context.CACHE]: complete, 'prometheus-hub-deck-old': makeCache(), 'prometheus-media-v1': makeCache() },
  });
  await fire('activate');
  assert.ok(!cachesByName.has('prometheus-hub-deck-old'));
  assert.ok(cachesByName.has('prometheus-media-v1'), 'media cache outlives builds');
});

test('media cache is bounded: oldest entries trimmed after put', async () => {
  const probe = loadSw();
  const max = probe.context.MEDIA_MAX;
  assert.ok(Number.isInteger(max) && max > 0 && max <= 500, 'a finite media bound exists');
  const media = makeCache();
  for (let i = 0; i < max + 5; i++) media.store.set('https://example.invalid/art/' + i + '.webp', {});
  const { fire } = loadSw({ seed: { 'prometheus-media-v1': media } });
  const request = {
    method: 'GET', url: 'https://example.invalid/art/new.webp',
    headers: { has: () => false },
  };
  await fire('fetch', { request });
  for (let i = 0; i < 10; i++) await new Promise(r => setTimeout(r, 0));
  assert.ok(media.store.size <= max, `size ${media.store.size} <= ${max}`);
  assert.ok(media.store.has('https://example.invalid/art/new.webp'), 'newest kept');
  assert.ok(!media.store.has('https://example.invalid/art/0.webp'), 'oldest trimmed');
});
