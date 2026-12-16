import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
test('public Kin household bootstrap contains no personal seed and writes no browser data',()=>{
 const source=readFileSync('pillars/kin/people-seed.js','utf8'),window={};
 let writes=0;const storage={setItem(){writes++},removeItem(){writes++},clear(){writes++}};
 runInNewContext(source,{window,localStorage:storage,sessionStorage:storage});
 assert.equal(window.KIN_PEOPLE,undefined);assert.equal(window.KIN_ITEMS,undefined);assert.equal(writes,0);
});
