import test from 'node:test';
import assert from 'node:assert/strict';
import { loadManifests } from '../../deck/core/reach.js';
import { knowledgeGraph } from '../../deck/core/graph.js';
import { SYNAPSE_SOURCES } from '../../kit/record-graph.mjs';
const [ideas,projects,assignments] = SYNAPSE_SOURCES;
// Synthetic rows with the actual manifest contract; never read owner data.
test('Reach exposes explicit, read-only access to the existing link store', async () => {
  const oldFetch = globalThis.fetch;
  const oldStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const db = new Map([[ideas,JSON.stringify([{id:'i1',title:'Synthetic idea'}])],[projects,JSON.stringify([{id:'p1',title:'Synthetic build'}])],[assignments,JSON.stringify([{id:'a1',title:'Synthetic task'}])],['prometheus.bus.links',JSON.stringify([{kind:'builds-from',fromPillar:'athenaeum',fromId:'i1',toPillar:'foundry',toId:'p1'},{kind:'handoff-to',fromPillar:'foundry',fromId:'p1',toPillar:'forge',toId:'a1'}])]]);
  const declarations = [[ideas,'athenaeum','idea','#idea/{id}'],[projects,'foundry','build',''],[assignments,'forge','assignment','']].map(([key,id,kind,open])=>({manifest:1,id,state:'live',route:`pillars/${id}/`,owns:[key],records:[{key,kind,title:'title'}],search:[{key,kind,title:'title',open}]}));
  const calls = [];
  try {
    globalThis.fetch = async url => {const m=declarations.find(m=>url===`${m.route}pillar.json`);return {ok:!!m,json:async()=>m};};
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem(key){calls.push(key);return db.get(key)??null;}}});
    await loadManifests();
    const root={pillar:'athenaeum',store:ideas,id:'i1'};
    assert.equal(knowledgeGraph().resolve(root).status,'blocked'); assert.deepEqual(calls,[]);
    const graph=knowledgeGraph(SYNAPSE_SOURCES);
    assert.equal(graph.trace(root).nodes.length,3);
    db.set(projects,JSON.stringify([{id:'p1',title:'Changed by owner'}]));
    assert.equal(graph.trace(root).nodes[1].title,'Changed by owner');
    assert.ok(calls.every(key=>[...SYNAPSE_SOURCES,'prometheus.bus.links'].includes(key)));
  } finally {
    globalThis.fetch=oldFetch;
    if(oldStorage)Object.defineProperty(globalThis,'localStorage',oldStorage);else delete globalThis.localStorage;
  }
});
