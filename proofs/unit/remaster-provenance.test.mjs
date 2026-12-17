import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = path => JSON.parse(fs.readFileSync(new URL('../../'+path, import.meta.url),'utf8'));
const batches = [
  {
    "file": "plates-1.json",
    "ref": "cbd7cdbb8fd65d18dcba3121c342b535315e3f94",
    "count": 4
  },
  {
    "file": "plates-23.json",
    "ref": "e51c16c584e36282f26ccd2295acc81c99a59763",
    "count": 11
  },
  {
    "file": "plates-456.json",
    "ref": "107e28d221006b820061cf2686598c45bc9e24aa",
    "count": 17
  },
  {
    "file": "plates-789.json",
    "ref": "91cbcdb5a95ca733aa7e4dc1d7a4aa018cf970d8",
    "count": 19
  }
];
const expectedArchives = {'sanctum':4,'acropolis':5,'civic-forum':6,'hearth-district':7,'agora':5,'old-town':5,'theatre':7,'foundry-quarter':6,'harbor':6};
test('51 original remaster provenance rows reconcile with the canonical media manifest',()=>{
  const assets=read('kit/media/manifest.json').assets.filter(a=>a.atlas&&a.id.startsWith('worlds/remaster-'));
  assert.equal(assets.length,51);
  const seen=new Set(),archives={};
  for(const batch of batches){
    const source=read('city-atlas/remasters/'+batch.file);
    assert.equal(source.records.length,batch.count);
    for(const row of source.records){
      assert.ok(!seen.has(row.id),row.id+' duplicate');seen.add(row.id);
      const hits=assets.filter(a=>a.atlas.id===row.id);assert.equal(hits.length,1,row.id);
      const a=hits[0],m=a.atlas,high=a.variants.find(v=>v.quality==='high'),standard=a.variants.find(v=>v.quality==='standard');
      assert.equal(a.variants.length,2,row.id);assert.equal(m.desktopRef,batch.ref,row.id);
      assert.equal(m.desktopPath,row.path,row.id);assert.equal(m.masterFile,row.id+'.png',row.id);
      assert.equal(m.sourceSha256,row.sourceSha256,row.id);assert.equal(m.masterSha256,row.masterSha256,row.id);
      assert.deepEqual(m.masterDimensions,row.masterDimensions,row.id);assert.deepEqual(m.masterDimensions,[8192,4096],row.id);
      assert.deepEqual(m.anchor,row.anchor,row.id);assert.deepEqual(m.registration,row.registration,row.id);
      assert.equal(high.sha256,row.webSha256,row.id);assert.equal(high.bytes,row.bytes,row.id);
      assert.deepEqual([high.width,high.height],row.webDimensions,row.id);assert.deepEqual([high.width,high.height],[4096,2048],row.id);
      assert.deepEqual([standard.width,standard.height],[2048,1024],row.id);
      for(const v of a.variants){assert.match(v.sha256,/^[a-f0-9]{64}$/);assert.ok(v.url.includes('/a/'+v.sha256+'.'),row.id)}
      const district=m.masterArchive.match(/^Prometheus-8K-(.+)\.zip$/)?.[1];assert.ok(district,row.id);
      archives[district]=(archives[district]||0)+1;
    }
  }
  assert.equal(seen.size,51);assert.deepEqual(archives,expectedArchives);
});
