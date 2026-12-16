import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
test('each unpromoted proposal has a clearly labelled storage-free landing page and city entrance',()=>{
 const live=new Set(json('pillars.json').pillars.map(p=>p.id)),atlas=json('city-atlas/atlas.json'),proposed=json('docs/pillars/proposed.json').pillars.filter(p=>!live.has(p.id));
 const expected=Object.values(atlas.pillars).filter(p=>!p.route).map(p=>p.id).sort();assert.deepEqual(proposed.map(p=>p.id).sort(),expected);
 for(const p of proposed){assert.equal(p.implementationStatus,'placeholder');assert.equal(p.placeholderRoute,p.route);assert.equal(atlas.pillars[p.id].placeholderRoute,p.route);const html=read(p.route+'index.html'),m=json(p.manifestPath);assert.match(html,/PLANNED · PLACEHOLDER/);assert.match(html,/Not built yet/);assert.doesNotMatch(html,/<script|localStorage|indexedDB|<form/i);assert.equal(m.state,'proposed');for(const k of ['owns','reads','publishes','search','commands','records','events'])assert.deepEqual(m[k],[]);assert.ok(read('sw.js').includes('./'+p.route+'index.html'));}
 assert.match(read('city-atlas/viewer.js'),/p\.placeholderRoute/);
});
