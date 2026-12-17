#!/usr/bin/env node
/* Read-only shared-world verification. No deployment, no personal data, no automatic fixes.
 * node tools/review/verify-shared-world.mjs
 * node tools/review/verify-shared-world.mjs --hearth [output-directory]
 */
import {readdirSync,mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {resolve,dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"../..");
const args=process.argv.slice(2);
if(args.length&&args[0]!=="--hearth"||args.length>2){console.error("Usage: node tools/review/verify-shared-world.mjs [--hearth [output-directory]]");process.exit(2);}
const selected=readdirSync(join(root,"proofs/unit")).filter(n=>/^v41-.*\.test\.mjs$|^shared-(city|experience).*\.test\.mjs$|^hearth-light\.test\.mjs$|^aether-world-adapter\.test\.mjs$|^grok-transition-review-fixtures\.test\.mjs$/.test(n)).sort();
if(!selected.length)throw Error("No shared-world proofs found");
const steps=[
 ["Shared-world unit proofs",process.execPath,["--test",...selected.map(n=>join("proofs/unit",n))]],
 ["Protected-data guard",process.execPath,["tools/guard/money.mjs"]],
 ["Static SW precache audit",process.execPath,["tools/audit/sw-precache-audit.mjs"]]
];
if(args[0]==="--hearth"){const output=args[1]?resolve(args[1]):mkdtempSync(join(tmpdir(),"prometheus-hearth-"));steps.push(["36-frame legacy Hearth-light browser gate",process.env.PYTHON||"python3",["tools/review/verify-hearth-light.py","--site",root,"--out",output]]);}
let failed=0;for(const [name,command,argv] of steps){console.log("\n=== "+name+" ===");const result=spawnSync(command,argv,{cwd:root,stdio:"inherit",shell:false});if(result.error||result.status!==0){failed++;console.error(name+" FAILED",result.error?.message||result.status);}}
console.log("\n"+(steps.length-failed)+"/"+steps.length+" verification groups passed. No production, full-app, visual-quality, or physical-device acceptance implied.");
process.exitCode=failed?1:0;
