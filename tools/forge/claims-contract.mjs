// A small, deterministic coordination contract. No network, worker wakeup or private records.
const ID=/^[a-z][a-z0-9-]{0,63}$/;
const SHA=/^[a-f0-9]{40}$/;
const PACKAGE=/^\d{2}-[A-Z][A-Z0-9-]*-\d{2}$/;
const PATH=/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*\/?$/;
const bad=(m)=>{throw Error(m)};
const validPath=p=>typeof p==="string"&&p.length<=240&&PATH.test(p)&&!p.split("/").some(x=>x==="."||x===".."||x===".git")&&!p.startsWith("docs/agents/claims/");
const unique=a=>new Set(a).size===a.length;
function validTime(s){return typeof s==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().replace(".000","")===s;}
function shape(o,keys){return !!o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));}
export function validateClaim(c){
 if(!shape(c,["version","id","worker","branch","base","packageIds","paths","createdAt","reviewBy","status","release"]))bad("claim shape");
 if(c.version!==1||!ID.test(c.id)||!ID.test(c.worker)||!SHA.test(c.base)||typeof c.branch!=="string"||!/^([a-zA-Z0-9_.-]+\/)+[a-zA-Z0-9_.-]+$/.test(c.branch)||c.branch.includes("..")||c.branch.endsWith(".lock"))bad("identity/branch/base");
 if(!Array.isArray(c.packageIds)||c.packageIds.length>50||!c.packageIds.every(p=>typeof p==="string"&&PACKAGE.test(p))||!unique(c.packageIds))bad("package IDs");
 if(!Array.isArray(c.paths)||c.paths.length<1||c.paths.length>100||!c.paths.every(validPath)||!unique(c.paths))bad("paths");
 if(!validTime(c.createdAt)||!validTime(c.reviewBy)||Date.parse(c.reviewBy)<=Date.parse(c.createdAt)||Date.parse(c.reviewBy)-Date.parse(c.createdAt)>7*86400000)bad("review window");
 if(c.status==="active"){if(c.release!==null)bad("active release");}
 else if(c.status==="released"){if(!shape(c.release,["at","reason","evidence"])||!validTime(c.release.at)||c.release.at<c.createdAt||!["merged","withdrawn","handed-off"].includes(c.release.reason)||typeof c.release.evidence!=="string"||!/^(?:PR #[1-9]\d*|commit [a-f0-9]{40}|issue #[1-9]\d*)$/.test(c.release.evidence))bad("release evidence");}
 else bad("status");
 return c;
}
export function covers(scope,file){return scope.endsWith("/")?file.startsWith(scope):scope===file;}
export function overlaps(a,b){return covers(a,b)||covers(b,a);}
export function audit(claims,now){
 if(!validTime(now))bad("explicit UTC audit time required");
 const ids=new Set(),active=[],overdue=[],conflicts=[];
 for(const c of claims){validateClaim(c);if(ids.has(c.id))bad("duplicate claim "+c.id);ids.add(c.id);if(c.status==="active"){active.push(c);if(c.reviewBy<=now)overdue.push(c.id);}}
 for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
  const a=active[i],b=active[j],packages=a.packageIds.filter(p=>b.packageIds.includes(p)),paths=a.paths.flatMap(p=>b.paths.filter(q=>overlaps(p,q)).map(q=>[p,q]));
  if(packages.length||paths.length||a.branch===b.branch)conflicts.push({a:a.id,b:b.id,packages,paths,sameBranch:a.branch===b.branch});
 }
 return {active:active.length,released:claims.length-active.length,overdue,conflicts};
}
export function preflight(claims,claimId,changed,now){
 const report=audit(claims,now),c=claims.find(x=>x.id===claimId);
 if(!c||c.status!=="active")bad("active claim not found");
 if(!Array.isArray(changed)||!changed.every(p=>validPath(p)&&!p.endsWith("/")))bad("changed file paths required");
 const unclaimed=changed.filter(p=>!c.paths.some(s=>covers(s,p)));
 const collisions=report.conflicts.filter(x=>x.a===claimId||x.b===claimId);
 return {ok:!unclaimed.length&&!collisions.length&&!report.overdue.includes(claimId),unclaimed,collisions,reviewOverdue:report.overdue.includes(claimId)};
}
export function checkHistory(before,after){
 const next=new Map(after.map(c=>[c.id,validateClaim(c)]));
 for(const old of before){validateClaim(old);const n=next.get(old.id);if(!n)bad("claim deleted: "+old.id);
 for(const k of ["version","id","worker","branch","base","packageIds","paths","createdAt","reviewBy"])if(JSON.stringify(old[k])!==JSON.stringify(n[k]))bad("immutable field changed: "+old.id+"/"+k);
 if(old.status==="released"&&JSON.stringify(old)!==JSON.stringify(n))bad("released claim changed: "+old.id);}
 return true;
}
