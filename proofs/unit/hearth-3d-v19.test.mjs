import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('Hearth 3D modules (v19 look on the config-only model) parse cleanly and preserve required API & DOM contracts', () => {
  const files = [
    'pillars/hearth/js/config.js',
    'pillars/hearth/js/materials.js',
    'pillars/hearth/js/geometry-exterior.js',
    'pillars/hearth/js/geometry-interior.js',
    'pillars/hearth/js/overlays.js',
    'pillars/hearth/js/camera.js',
    'pillars/hearth/js/viewer3d.js'
  ];
  const sandbox = { window: null, Math, console, performance: { now: () => 0 }, location: { search: '' } };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const rel of files) {
    const src = fs.readFileSync(rel, 'utf8');
    assert.doesNotThrow(() => vm.runInContext(src, sandbox, { filename: rel }), `${rel} must execute cleanly`);
  }
  assert.equal(typeof sandbox.HearthConfig?.validateConfig, 'function');
  assert.equal(typeof sandbox.HearthMaterials?.createMaterials, 'function');
  assert.equal(typeof sandbox.HearthGeomExterior?.buildParcel, 'function');
  assert.equal(typeof sandbox.HearthGeomExterior?.buildExteriorShell, 'function');
  assert.equal(typeof sandbox.HearthGeomExterior?.buildDecksAndBalcony, 'function');
  assert.equal(typeof sandbox.HearthGeomExterior?.buildRoof, 'function');
  assert.equal(typeof sandbox.HearthGeomInterior?.buildRoomsAndPartitions, 'function');
  assert.equal(typeof sandbox.HearthGeomInterior?.buildInteriorStairs, 'function');
  assert.equal(typeof sandbox.HearthGeomInterior?.buildFurnitureAndFixtures, 'function');
  assert.equal(typeof sandbox.HearthOverlays?.buildOverlays, 'function');
  assert.equal(typeof sandbox.HearthCamera?.createCameraController, 'function');
  assert.equal(typeof sandbox.HearthViewer3D?.mount, 'function');

  const viewerSrc = fs.readFileSync('pillars/hearth/js/viewer3d.js', 'utf8');
  for (const id of ['v3-stage', 'v3-gl', 'v3-labels', 'v3-mep', 'v3-xray', 'v3-deck', 'v3-clay', 'v3-sun', 'v3-roof', 'v3-furn', 'v3-yard', 'v3-reset']) {
    assert.ok(viewerSrc.includes(`id="${id}"`), `viewer3d.js must include #${id}`);
  }
  assert.ok(viewerSrc.includes('PMREMGenerator'), 'viewer3d.js should include procedural PMREM reflections');
  assert.ok(viewerSrc.includes('evening'), 'viewer3d.js should include Evening lighting preset');
});

test('Hearth 3D keeps step 2 of HEARTH_PLAN: rebuild(config), and every fixture kind in the config has a builder', () => {
  const viewerSrc = fs.readFileSync('pillars/hearth/js/viewer3d.js', 'utf8');
  assert.ok(/rebuild: \(nextCfg\) =>/.test(viewerSrc), 'viewer3d.js must keep rebuild(config)');
  assert.ok(viewerSrc.includes('shadow.mapSize.set(1024, 1024)'), 'shadows stay at 1024 px (step 2)');
  const interior = fs.readFileSync('pillars/hearth/js/geometry-interior.js', 'utf8');
  const cfg = JSON.parse(fs.readFileSync('pillars/hearth/data/house-config.json', 'utf8'));
  const kinds = new Set(cfg.fixtures.map((f) => f.kind));
  for (const k of kinds) assert.ok(interior.includes(`fx.kind === "${k}"`), `geometry-interior.js has no builder for fixture kind ${k}`);
  assert.ok(cfg.fixtures.length >= 100, 'the v19 furniture lives in the config');
  assert.equal(cfg.lot.widthFt, 50); assert.equal(cfg.lot.depthFt, 70);
  for (const t of cfg.lot.trees) assert.ok(Math.abs(t.x - cfg.lot.cx) <= cfg.lot.widthFt / 2 && Math.abs(t.z - cfg.lot.cz) <= cfg.lot.depthFt / 2, 'every tree stands on the lot');
  // the furniture builder places nothing by itself: no absolute floor heights left from the hard-coded version
  assert.ok(!/\by2 = 17\.95|\by1 = 8\.95/.test(interior), 'no hard-coded floor heights in geometry-interior.js');
});
