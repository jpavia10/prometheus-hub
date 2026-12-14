import test from 'node:test';
import assert from 'node:assert/strict';
import {storage,load} from './duet-redteam-helpers.mjs';
const key='prom.deck.a';
const raw=(schema,notes)=>JSON.stringify({schema,saved:'2026-12-13T00:00:00Z',data:{notes}});
function open(l){const {store}=load('deck/core/store.js','store',{localStorage:l});store.define('a',{schema:1,init:()=>({notes:[]})});return store}
test('direct replace before get preserves a damaged or newer slice',()=>{for(const old of ['broken',raw(2,['newer'])]){const l=storage({[key]:old}),s=open(l);assert.equal(s.replace('a',{notes:['overwrite']}),false);assert.equal(l.getItem(key),old);assert.ok(s.lastError)}});
test('replace fails closed when the initial read throws',()=>{const old=raw(1,['keep']),l=storage({[key]:old}),get=l.getItem;l.getItem=k=>{if(k===key)throw Error('read');return get(k)};const s=open(l);assert.equal(s.replace('a',{notes:['overwrite']}),false);assert.equal(l._map.get(key),old)});
test('a cached slice cannot overwrite a later external write, deletion or corruption',()=>{for(const external of [raw(2,['newer']),raw(1,['other tab']),'broken',null]){const l=storage({[key]:raw(1,['old'])}),s=open(l);s.get('a');if(external===null)l.removeItem(key);else l.setItem(key,external);assert.equal(s.replace('a',{notes:['stale']}),false);assert.equal(l.getItem(key),external);assert.match(s.lastError,/reload/i)}});
test('read failure during saving cannot overwrite an existing record',()=>{const old=raw(1,['old']),l=storage({[key]:old}),get=l.getItem,s=open(l);s.get('a');l.getItem=k=>{if(k===key)throw Error('read');return get(k)};s.update('a',d=>d.notes.push('not saved'));assert.equal(l._map.get(key),old);assert.match(s.lastError,/read/i)});
test('a valid initial replace and successive edits persist',()=>{const l=storage(),s=open(l);assert.equal(s.replace('a',{notes:['first']}),true);s.update('a',d=>d.notes.push('second'));assert.deepEqual(JSON.parse(l.getItem(key)).data.notes,['first','second'])});
test('explicit import still replaces a kept readable record and undo restores exact bytes',()=>{const old=raw(2,['newer']),l=storage({[key]:old}),s=open(l);s.get('a');assert.equal(s.importFile({app:'prometheus-deck',format:1,kind:'capability',capability:'a',schema:1,data:{notes:['imported']}}).length,1);assert.equal(s.undoImport(),true);assert.equal(l.getItem(key),old)});
