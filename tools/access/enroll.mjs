/* Rotate the Hub password and both invitation links. Use a private terminal,
   never an argument, environment variable, issue, workflow or website. */
import { webcrypto } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

const {subtle}=webcrypto, signing={name:'ECDSA',namedCurve:'P-256'};
const encode=bytes=>Buffer.from(bytes).toString('base64url');

export async function enroll(password) {
  const salt=webcrypto.getRandomValues(new Uint8Array(16));
  const iv=webcrypto.getRandomValues(new Uint8Array(12));
  const source=await subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
  const aes=await subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},source,
    {name:'AES-GCM',length:256},false,['wrapKey']);
  const pair=await subtle.generateKey(signing,true,['sign','verify']);
  const sealed=await subtle.wrapKey('pkcs8',pair.privateKey,aes,{name:'AES-GCM',iv});
  return {salt:encode(salt),iv:encode(iv),pub:encode(await subtle.exportKey('raw',pair.publicKey)),sealed:encode(sealed)};
}

if(import.meta.main){
  if(!process.stdin.isTTY)throw Error('Use an interactive terminal.');
  const input=createInterface({input:process.stdin,output:new Writable({write(chunk,encoding,done){done();}}),terminal:true});
  const ask=async prompt=>{process.stderr.write(prompt);const value=await input.question('');process.stderr.write('\n');return value;};
  try{
    const password=await ask('New unique Hub password (hidden) ');
    if(!password || password!==await ask('Repeat password (hidden) '))throw Error('Passwords must match and have a value.');
    const path=new URL('../../deck/access.js',import.meta.url);
    const src=await readFile(path,'utf8');
    if(!/^  const identity = .*;$/m.test(src))throw Error('Missing enrollment point.');
    const record=await enroll(password);
    await writeFile(path,src.replace(/^  const identity = .*;$/m,'  const identity = '+JSON.stringify(record)+';'));
    console.log('Updated access.js. Advance the service worker cache version when publishing.');
  }finally{input.close();}
}
