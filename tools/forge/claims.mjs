#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {audit,preflight,checkHistory,validateClaim} from "./claims-contract.mjs";
const folder="docs/agents/claims/entries";
const git=(args)=>execFileSync("git",args,{encoding:"utf8",maxBuffer:8*1024*1024});
function readClaims(ref){
 if(ref){return git(["ls-tree","-r","--name-only",ref,"--",folder]).trim().split("\n").filter(p=>p.endsWith(".json")).map(p=>{const c=JSON.parse(git(["show",ref+":"+p]));if(path.basename(p)!==c.id+".json")throw Error("filename mismatch "+p);return validateClaim(c);});}
 return fs.readdirSync(folder).filter(p=>p.endsWith(".json")).sort().map(p=>{const c=JSON.parse(fs.readFileSync(path.join(folder,p),"utf8"));if(p!==c.id+".json")throw Error("filename mismatch "+p);return validateClaim(c);});
}
const now=()=>new Date().toISOString().replace(/\.\d{3}Z$/,"Z");
try{
 const [cmd,arg,base]=process.argv.slice(2),claims=readClaims(),at=now();
 if(cmd==="status"){const r=audit(claims,at);console.log(JSON.stringify({report:r,claims},null,2));if(r.conflicts.length)process.exitCode=1;}
 else if(cmd==="validate"){const r=audit(claims,at);if(arg)checkHistory(readClaims(arg),claims);console.log(JSON.stringify(r,null,2));if(r.conflicts.length)process.exitCode=1;}
 else if(cmd==="preflight"){if(!arg||!base||!(/^[a-f0-9]{40}$/.test(base)))throw Error("preflight CLAIM-ID EXACT-BASE-SHA");const files=git(["diff","--name-only","--no-renames",base,"--"]).split("\n").filter(Boolean);const untracked=git(["ls-files","--others","--exclude-standard"]).split("\n").filter(Boolean);const changed=[...new Set([...files,...untracked])].filter(p=>!p.startsWith("docs/agents/claims/entries/"));const r=preflight(claims,arg,changed,at);console.log(JSON.stringify(r,null,2));if(!r.ok)process.exitCode=1;}
 else throw Error("commands: status | validate [BASE-REF] | preflight CLAIM-ID EXACT-BASE-SHA");
}catch(e){console.error("CLAIMS_FAILED:",e.message);process.exitCode=1;}
