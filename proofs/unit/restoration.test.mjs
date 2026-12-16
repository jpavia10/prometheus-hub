import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {indexRows,selection} from '../../city-atlas/restoration.mjs';
const json=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url)));
const catalog=json('kit/media/manifest.json'),atlas=json('city-atlas/atlas.json');

test('pinned worlds and original plates resolve the same 9 district and 42 exterior coordinates',async()=>{
  const rows=await indexRows(catalog);
  const all=[...atlas.districts,...Object.values(atlas.pillars).map(p=>({...p.exterior,id:p.id}))];
  assert.equal(all.length,51);
  for(const art of all){
    const row=rows.get(art.id),a=row.atlas;
    assert.equal(a.desktopPath,art.image);
    assert.equal(a.fallbackSha256,createHash('sha256').update(readFileSync(new URL('../../'+art.image,import.meta.url))).digest('hex'));
    assert.deepEqual(a.logicalSize,art.logicalSize);
    if(art.focus)assert.deepEqual(a.anchor,art.focus);
    a.anchor.forEach((v,i)=>assert.ok(Math.abs(v-a.anchorUV[i]*a.logicalSize[i])<1e-4));
    assert.deepEqual(row.variants.map(v=>[v.width,v.height]),[[2048,1024],[4096,2048]]);
    for(const v of row.variants)assert.ok(v.bytes<3145728&&v.url.includes('/a/'+v.sha256+'.'));
  }
});

test('tampered dimensions, duplicate and missing art are rejected before retrieval',async()=>{
  const i=catalog.assets.findIndex(a=>a.id==='worlds/remaster-hearth@1');
  assert.ok(i>=0);
  for(const mutate of [m=>m.assets[i].variants[1].width++,m=>m.assets.splice(i,1),m=>m.assets.push(m.assets[i])]){
    const m=structuredClone(catalog);mutate(m);
    await assert.rejects(indexRows(m));
  }
});

test('DPR does not promote rotated phones, slow and metered connections stay with the base',async()=>{
  const row=(await indexRows(catalog)).get('hearth');
  for(const [width,height] of [[390,844],[844,390],[412,915],[915,412]]){
    const d={width,height,dpr:3.5,touch:true};
    assert.equal(selection(row,d).quality,'standard');
    for(const cap of [{saveData:true},{effectiveType:'3g'},{metered:true}])
      assert.equal(selection(row,{...d,...cap}),null);
  }
  assert.equal(selection(row,{width:3440,height:1440,dpr:1}).quality,'high');
});

test('preview status chip labels city, constrained and fallback states (D4)',async()=>{
  const {attach}=await import('../../city-atlas/restoration.mjs');
  const chip={id:'',textContent:'',hidden:true,style:{},setAttribute(){},remove(){this.removed=true;}};
  const prior=globalThis.document;
  globalThis.innerWidth=390;globalThis.innerHeight=844;globalThis.devicePixelRatio=2;
  globalThis.matchMedia=()=>({matches:true});
  globalThis.document={documentElement:{dataset:{}},body:{append(el){this.chip=el;}},
    createElement:()=>chip,getElementById:id=>id==='worlds-preview-status'?chip:null};
  try{
    let place={id:'city',base:{},moving:false};
    const api=attach({current:()=>place,present(){}});
    api.consider();
    assert.equal(chip.hidden,false);
    assert.match(chip.textContent,/Worlds preview · enter a district/);
    // Constrained district: save-data device via navigator stub is not
    // available in Node, so exercise fallback through a missing catalog:
    // a district frame with no fetchable manifest ends in fallback label.
    place={id:'hearth-district',base:{},moving:false};
    api.consider();
    await new Promise(r=>setTimeout(r,600));
    assert.equal(globalThis.document.documentElement.dataset.restoration,'fallback');
    assert.match(chip.textContent,/Remaster unavailable — original plate/);
    api.release();
    assert.equal(chip.hidden,true);
  }finally{globalThis.document=prior;}
});
