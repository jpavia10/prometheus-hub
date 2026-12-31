import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {enroll} from '../../tools/access/enroll.mjs';
import {randomUUID,subtle} from 'node:crypto';

const files=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
  if(['.git','node_modules'].includes(entry.name))return [];
  const name=join(dir,entry.name);
  return entry.isDirectory()?files(name):[name];
});
test('every published HTML entry checks the same gate before any app script',()=>{
  const html=files('.').filter(file=>file.endsWith('.html'));
  assert.ok(html.includes('index.html')&&html.includes('pillars/mythos/fort/index.html'));
  for(const file of html){
    const source=readFileSync(file,'utf8');
    const first=source.match(/<script\b[^>]*>/i)?.[0];
    const src=first?.match(/src="([^"]+)"/)?.[1];
    assert.ok(src && source.includes('id="hub-curtain"'),file);
    assert.equal(join(dirname(file),src),'deck/access.js',file);
  }
});

test('an enrollment wraps a different key each time and only opens with the right password',async()=>{
  const password=randomUUID(),record=await enroll(password);
  const again=await enroll(password);
  assert.notEqual(record.pub,again.pub);
  assert.notEqual(record.salt,again.salt);
  assert.ok(!JSON.stringify(record).includes(password));
  const bytes=k=>Buffer.from(record[k],'base64url');
  async function read(input){
    const secret=await subtle.importKey('raw',Buffer.from(input),'PBKDF2',false,['deriveKey']);
    const aes=await subtle.deriveKey({name:'PBKDF2',salt:bytes('salt'),iterations:600000,hash:'SHA-256'},
      secret,{name:'AES-GCM',length:256},false,['unwrapKey']);
    return subtle.unwrapKey('pkcs8',bytes('sealed'),aes,{name:'AES-GCM',iv:bytes('iv')},
      {name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  }
  await assert.rejects(read(randomUUID()));
  const key=await read(password);
  assert.equal(key.extractable,false);
});

test('the guest worker includes all game modules and required shared files',()=>{
  const sw=readFileSync('sw.js','utf8');
  for(const file of files('pillars/mythos/fort/js').filter(file=>file.endsWith('.js')).concat(
      'deck/access.js','deck/entrance.css','deck/entrance.js','pillars/mythos/fort/guest.webmanifest')){
    assert.ok(sw.includes('"./'+file+'"'),file);
  }
});
