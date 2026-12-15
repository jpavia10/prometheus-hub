import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');

test('DEPLOY_STAMP token matches the SW cache suffix (D1)',()=>{
  const cache=read('sw.js').match(/var CACHE = "prometheus-hub-([^"]+)"/)?.[1];
  assert.ok(cache,'SW CACHE name not found');
  const stamp=read('DEPLOY_STAMP.txt');
  assert.ok(stamp.replace(/\s+/g,'-').includes(cache),`stamp "${stamp.trim()}" must contain cache token "${cache}"`);
});

test('every literal SW precache path exists on disk',()=>{
  const sw=read('sw.js');
  const literals=[...sw.matchAll(/"(\.\/[^"]+)"/g)].map(m=>m[1]);
  assert.ok(literals.length>300);
  const missing=literals.filter(p=>!existsSync(new URL('../../'+p.slice(2),import.meta.url)));
  assert.deepEqual(missing,[]);
});
