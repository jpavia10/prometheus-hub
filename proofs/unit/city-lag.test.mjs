/* 18 Dec 2026, Joseph: the home view lagged. Moving water surfaces are
   suspended behind a flag (not deleted) and phone overlays use a lighter
   backing store. Real frame costs are measured in a browser, not here. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { waterSurfacesEnabled, overlayRatio, registeredMotion } from '../../city-atlas/atmosphere/site-motion.mjs';

const store = v => ({ getItem: k => (k === 'prometheus.atlas.water' ? v : null) });

test('water surfaces are off by default and come back with ?water=on or the stored switch', () => {
  assert.equal(waterSurfacesEnabled('', store(null)), false);
  assert.equal(waterSurfacesEnabled('?water=on', store(null)), true);
  assert.equal(waterSurfacesEnabled('', store('on')), true);
  assert.equal(waterSurfacesEnabled('?water=off', store('on')), false);
  assert.equal(waterSurfacesEnabled('', { getItem() { throw Error('blocked'); } }), false);
});

test('the water zones are kept, only suspended', () => {
  assert.equal(registeredMotion('city').water.length, 5);
  assert.ok(registeredMotion('harbor').water.length >= 1);
});

test('phone overlays stop at 1.5x; desktop keeps the 2.3 MP budget', () => {
  assert.equal(overlayRatio(390, 844, 3), 1.5);
  assert.ok(overlayRatio(390, 844, 3) * 390 * overlayRatio(390, 844, 3) * 844 < 800000);
  assert.ok(Math.abs(overlayRatio(1440, 900, 2) - Math.sqrt(2300000 / (1440 * 900))) < 1e-9);
  assert.equal(overlayRatio(800, 600, 1), 1);
});

test('smoke and mist stamp one sprite instead of a gradient per puff per frame', () => {
  const src = readFileSync('city-atlas/atmosphere/site-motion.mjs', 'utf8');
  const smoke = src.slice(src.indexOf('function smoke('), src.indexOf('function precipitation('));
  assert.ok(!smoke.includes('createRadialGradient'));
  const mist = src.slice(src.indexOf('function valleyMist('), src.indexOf('function fallingLeaves('));
  assert.ok(!mist.includes('createRadialGradient'));
});
