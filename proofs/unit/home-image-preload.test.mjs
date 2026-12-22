import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

test('index.html has no static preload tag for city-atlas/scenes/city.jpg', () => {
  assert.doesNotMatch(
    html,
    /<link\b[^>]*rel=["']?preload["']?[^>]*city-atlas\/scenes\/city\.jpg/i,
    'city.jpg must not be statically preloaded when painted plates may be disabled'
  );
});

test('index.html gates city.jpg preload behind window.__ptxPaint immediately after bridge.js', () => {
  const m = html.match(/<script\s+src="lab\/transitions\/astra\/bridge\.js"><\/script><script>([\s\S]*?)<\/script>/);
  assert.ok(m, 'inline preload gate <script> must immediately follow bridge.js');
  const inlineCode = m[1];
  assert.match(inlineCode, /window\.__ptxPaint/, 'inline gate must check window.__ptxPaint');
  assert.match(inlineCode, /city-atlas\/scenes\/city\.jpg/, 'inline gate must reference city-atlas/scenes/city.jpg');
  assert.match(inlineCode, /fetchPriority\s*=\s*["']high["']|fetchpriority["']\s*,\s*["']high["']/i, 'inline gate must set high fetchpriority');

  // Execute with window.__ptxPaint truthy (normal painted-plate arrival)
  const appendedOn = [];
  runInNewContext(inlineCode, {
    window: { __ptxPaint: {} },
    document: {
      createElement(tag) { return { tagName: tag.toUpperCase() }; },
      head: { appendChild(el) { appendedOn.push(el); } },
    },
  });
  assert.equal(appendedOn.length, 1, 'should append preload link when window.__ptxPaint is present');
  assert.equal(appendedOn[0].rel, 'preload');
  assert.equal(appendedOn[0].as, 'image');
  assert.equal(appendedOn[0].fetchPriority, 'high');
  assert.equal(appendedOn[0].href, 'city-atlas/scenes/city.jpg');

  // Execute with window.__ptxPaint absent (?transitions=off, prometheus.ptx='0', or level='direct')
  const appendedOff = [];
  runInNewContext(inlineCode, {
    window: {},
    document: {
      createElement(tag) { return { tagName: tag.toUpperCase() }; },
      head: { appendChild(el) { appendedOff.push(el); } },
    },
  });
  assert.equal(appendedOff.length, 0, 'should not preload city.jpg when window.__ptxPaint is absent');
});
