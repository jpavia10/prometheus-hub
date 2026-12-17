import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fullRows} from '../../city-atlas/restoration.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
test('the city, every district, building and room has a pinned 8K asset',async()=>{
  const atlas=read('city-atlas/atlas.json'), manifest=read('kit/media/manifest.json');
  const rows=await fullRows(manifest);
  const keys=['city',...atlas.districts.map(d=>'outside-'+d.id),...Object.keys(atlas.pillars).flatMap(k=>['outside-'+k,'inside-'+k])];
  assert.equal(keys.length,94);
  for(const key of keys){
    const row=rows.get('worlds/full-'+key+'@1');
    assert.match(row.masterSha256,/^[0-9a-f]{64}$/);
    const [v]=row.variants;
    assert.deepEqual([v.width,v.height,v.quality],[8192,4096,'ultra']);
    assert.ok(v.bytes<=8*1024*1024);
    assert.equal(v.url,'https://jpavia10.github.io/prometheus-media-worlds/a/'+v.sha256+'.webp');
  }
  for(const r of read('city-atlas/interiors/provenance.json').plates)
    assert.equal(rows.get('worlds/full-inside-'+r.id+'@1').masterSha256,r.archivalEnlargement.sha256);
  rows.get('worlds/full-city@1').variants[0].width=2896;
  await assert.rejects(fullRows(manifest),/mismatch/);
});
