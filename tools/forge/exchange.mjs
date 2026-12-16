#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { derive, append, project } from '../../pillars/forge/exchange/protocol.mjs';
const root=path.resolve(import.meta.dirname??path.dirname(new URL(import.meta.url).pathname),'../..');
const folder=path.join(root,'docs/agents/exchange'),tasks=path.join(folder,'tasks'),index=path.join(folder,'index.json');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),encode=o=>JSON.stringify(o,null,2)+'\n';
const records=()=>fs.readdirSync(tasks).filter(n=>n.endsWith('.json')).sort().map(n=>{const o=read(path.join(tasks,n));if(n!==o.id+'.json')throw Error('filename/ID mismatch '+n);return o;});
const safeId=id=>{if(!/^FX-[A-Z0-9][A-Z0-9-]{2,63}$/.test(id||''))throw Error('invalid ID');return path.join(tasks,id+'.json');};
const [cmd,...args]=process.argv.slice(2);
const saveIndex=()=>fs.writeFileSync(index,encode(project(records())));
function publicGate(){if(!args.includes('--public-reviewed'))throw Error('Review all content for public release; add --public-reviewed only after checking no personal data, secrets or private links.');}
try{
 if(cmd==='validate'){const wanted=encode(project(records()));if(fs.readFileSync(index,'utf8')!==wanted)throw Error('projection stale: run index');console.log('EXCHANGE_OK',records().length);}
 else if(cmd==='index'){saveIndex();console.log('index updated');}
 else if(cmd==='inbox'){const who=args[0];if(!/^[a-z][a-z0-9-]{0,39}$/.test(who||''))throw Error('agent ID required');const rows=project(records()).tasks.filter(t=>(t.recipient===who&&['offered','accepted','changes-requested'].includes(t.state))||(t.sender===who&&t.state==='countered')||(t.reviewer===who&&t.state==='delivered'));console.log(encode(rows));}
 else if(cmd==='show'){console.log(encode(derive(read(safeId(args[0])))));}
 else if(cmd==='offer'){publicGate();const o=read(args[0]);derive(o);if(o.sender===o.recipient||o.events.length)throw Error('new offer must have no events');const p=safeId(o.id);project([...records(),o]);fs.writeFileSync(p,encode(o),{flag:'wx'});saveIndex();console.log(o.id+' offered on working tree, not dispatched');}
 else if(cmd==='append'){publicGate();const [id,eventFile,rev]=args;const p=safeId(id);if(!/^\d+$/.test(rev||''))throw Error('expected revision required');const old=read(p),next=append(old,read(eventFile),Number(rev));project(records().map(o=>o.id===id?next:o));fs.writeFileSync(p,encode(next));saveIndex();console.log(id+' '+derive(next).state);}
 else throw Error('commands: inbox AGENT | show ID | offer OFFER.json --public-reviewed | append ID EVENT.json EXPECTED_REV --public-reviewed | index | validate');
}catch(e){console.error('EXCHANGE_FAILED:',e.message);process.exitCode=1;}
