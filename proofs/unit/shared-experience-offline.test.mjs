import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { posix } from 'node:path';
import { runInNewContext } from 'node:vm';

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const roots = ['city-atlas/lantern/preview.mjs', 'city-atlas/lantern/masks.mjs', 'city-atlas/restoration.mjs'];

function moduleClosure(entries) {
  const seen = new Set(), queue = [...entries];
  while (queue.length) {
    const path = queue.shift();
    if (seen.has(path)) continue;
    assert.ok(existsSync(new URL(path, root)), 'Missing module ' + path);
    seen.add(path);
    const source = read(path);
    const imports = [
      ...source.matchAll(/\bfrom\s*["'](\.[^"'\r\n]+)["']/g),
      ...source.matchAll(/^\s*import\s*["'](\.[^"'\r\n]+)["']/gm),
      ...source.matchAll(/\bimport\(\s*(?:\/\*[\s\S]*?\*\/\s*)?["'](\.[^"'\r\n]+)["']/g),
    ];
    for (const [, specifier] of imports) {
      const next = posix.normalize(posix.join(posix.dirname(path), specifier));
      assert.ok(!next.startsWith('../'), 'Module escaped repository: ' + next);
      queue.push(next);
    }
  }
  return seen;
}

test('the real worker precaches the transitive opt-in lighting/restoration module graph', () => {
  const context = { self: { addEventListener() {} } };
  runInNewContext(read('sw.js'), context, { filename: 'sw.js' });
  assert.ok(Array.isArray(context.SHELL), 'worker shell must be available');
  const shell = new Set(context.SHELL);
  const missing = [...moduleClosure(roots)].filter(path => !shell.has('./' + path));
  assert.deepEqual(missing, [], 'Offline module gap: ' + missing.join(', '));
  const stamp = read('DEPLOY_STAMP.txt').split(/\s+/)[0];
  assert.equal(context.CACHE, 'prometheus-hub-' + stamp, 'worker and deploy stamp diverged');
});

test('root legacy compatibility redirects without stealing city preview routes', () => {
  const source = read('city-atlas/route.js');
  for (const [search, hash, legacy] of [
    ['?home=orbit', '#/', true], ['?now=2026-11-20T09:00', '#/system', true],
    ['?demo=1', '', true], ['', '#/time', true], ['', '', false],
    ['?arrival=skip', '', false], ['?worlds=preview&hearth-light=dusk', '', false],
    ['?finder=preview&place=hearth-district&pillar=hearth', '', false],
  ]) {
    const calls = [], window = {}, location = { search, hash, replace: url => calls.push(url) };
    runInNewContext(source, { window, location, URLSearchParams }, { filename: 'city-atlas/route.js' });
    assert.equal(window.__prometheusLegacyRoute, legacy, search + hash);
    assert.deepEqual(calls, legacy ? ['legacy.html' + search + hash] : []);
  }
});

test('the worker includes Fort’s border crossing modules and excludes the retired six-town map', () => {
  const context = { self: { addEventListener() {} } };
  runInNewContext(read('sw.js'), context, { filename: 'sw.js' });
  const shell = new Set(context.SHELL);
  const base = 'pillars/mythos/fort/';
  const graph = moduleClosure([base + 'js/main.js']);
  assert.ok(graph.has(base + 'js/kingdom-visit.js'));
  assert.ok(graph.has(base + 'js/inactive-home.js'));
  const missing = [...graph].filter(path => !shell.has('./' + path));
  assert.deepEqual(missing, [], 'Offline Fort module gap: ' + missing.join(', '));
  assert.deepEqual([...shell].filter(path => path.startsWith('./' + base + 'world/')), []);
});
