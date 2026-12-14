function requireOk(condition,msg){if(!condition)throw Error(msg)}

function plain(o){return !!o&&typeof o==="object"&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype}

function fields(o,required,optional=[]){requireOk(plain(o),"object required");for(const k of required)requireOk(Object.hasOwn(o,k),"missing "+k);for(const k of Object.keys(o))requireOk(required.includes(k)||optional.includes(k),"unknown field "+k)}

function str(s,max=1000){return typeof s==="string"&&s.trim().length>0&&s.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s)}

function actor(s){return typeof s==="string"&&/^[a-z][a-z0-9-]{0,39}$/.test(s)}

function iso(s){return typeof s==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().replace(".000","")===s}

function strings(a,max=20){return Array.isArray(a)&&a.length>0&&a.length<=max&&a.every(s=>str(s,500))}

function publicCheck(x){const s=JSON.stringify(x);requireOk(s.length<=100000,"document too large");requireOk(!/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AIza[A-Za-z0-9_-]{30,}|sk-[A-Za-z0-9_-]{24,}/.test(s),"possible secret; do not publish");}

function brief(b){fields(b,["title","why","scope","deliverables","acceptance"]);requireOk(str(b.title,160)&&str(b.why,2000),"title/benefit required");requireOk(strings(b.scope)&&strings(b.deliverables),"scope and deliverables required");requireOk(Array.isArray(b.acceptance)&&b.acceptance.length>0&&b.acceptance.length<=20,"acceptance criteria required");const ids=new Set();for(const c of b.acceptance){fields(c,["id","check"]);requireOk(typeof c.id==="string"&&/^[A-Z][A-Z0-9-]{0,19}$/.test(c.id)&&!ids.has(c.id)&&str(c.check,800),"criterion ID/check");ids.add(c.id);}return b}

function offer(o){fields(o,["version","id","sender","recipient","reviewer","pillar","packageIds","class","authority","qualityFloor","createdAt","publicOnly","brief","events"],["supersedes"]);requireOk(o.version===1&&/^FX-[A-Z0-9][A-Z0-9-]{2,63}$/.test(o.id),"invalid identity");requireOk([o.sender,o.recipient,o.reviewer].every(actor)&&o.sender!==o.recipient&&o.reviewer!==o.recipient,"recipient and reviewer must differ; no self-assignment");requireOk(actor(o.pillar)&&Array.isArray(o.packageIds)&&o.packageIds.length<=30&&o.packageIds.every(p=>/^\d{2}-[A-Z]+-\d{2}$/.test(p))&&new Set(o.packageIds).size===o.packageIds.length,"pillar/package IDs");requireOk(["X","F","E"].includes(o.class)&&str(o.authority,500)&&Number.isInteger(o.qualityFloor)&&o.qualityFloor>=80&&o.qualityFloor<=100&&iso(o.createdAt)&&o.publicOnly===true,"authorized public commission / floor 80–100 required");if(Object.hasOwn(o,"supersedes"))requireOk(typeof o.supersedes==="string"&&/^FX-[A-Z0-9][A-Z0-9-]{2,63}$/.test(o.supersedes)&&o.supersedes!==o.id,"invalid supersedes");brief(o.brief);requireOk(Array.isArray(o.events)&&o.events.length<=100,"events");publicCheck(o);return o}

function evidence(e){requireOk(Array.isArray(e)&&e.length>0&&e.length<=20,"evidence required");for(const x of e){fields(x,["ref","observation"]);requireOk(str(x.ref,500)&&str(x.observation,1000),"evidence ref/observation");}}

export function derive(o){
 offer(o);let state="offered",current=o.brief,pending=null,prior=null,delivery=null,review=null,stamp=o.createdAt;
 for(let i=0;i<o.events.length;i++){
  const e=o.events[i];fields(e,["seq","actor","type","at","reason"],["brief","evidence","score","criteria","blockers"]);
  requireOk(e.seq===i+1&&actor(e.actor)&&iso(e.at)&&e.at>=stamp&&str(e.reason,2000),"invalid or stale event "+(i+1));stamp=e.at;
  const fromRecipient=e.actor===o.recipient,fromSender=e.actor===o.sender,fromReviewer=e.actor===o.reviewer;
  const expect=(allowed,who,extras=[])=>{requireOk(allowed.includes(state)&&who,"illegal "+e.type+" from "+state+" by "+e.actor);for(const k of ["brief","evidence","score","criteria","blockers"])requireOk(Object.hasOwn(e,k)===extras.includes(k),"unexpected/missing "+k+" on "+e.type);};
  switch(e.type){
   case "accept":expect(["offered"],fromRecipient);state="accepted";break;
   case "decline":expect(["offered","accepted","changes-requested"],fromRecipient);state="declined";break;
   case "counter":expect(["offered","accepted","changes-requested"],fromRecipient,["brief"]);pending=brief(e.brief);prior=state;state="countered";break;
   case "approve-counter":expect(["countered"],fromSender);current=pending;pending=null;prior=null;delivery=null;review=null;state="accepted";break;
   case "reject-counter":expect(["countered"],fromSender);pending=null;state=prior;prior=null;break;
   case "deliver":expect(["accepted","changes-requested"],fromRecipient,["evidence"]);evidence(e.evidence);delivery=e;review=null;state="delivered";break;
   case "review-accept":case "review-revise":case "review-reject":{
    expect(["delivered"],fromReviewer,["evidence","score","criteria","blockers"]);evidence(e.evidence);
    requireOk(Number.isInteger(e.score)&&e.score>=0&&e.score<=100&&Array.isArray(e.blockers)&&e.blockers.length<=20&&e.blockers.every(x=>str(x,800)),"review score/blockers");
    requireOk(Array.isArray(e.criteria)&&e.criteria.length===current.acceptance.length,"one outcome per criterion");const seen=new Set();
    for(const c of e.criteria){fields(c,["id","pass","evidence"]);requireOk(current.acceptance.some(a=>a.id===c.id)&&!seen.has(c.id)&&typeof c.pass==="boolean"&&str(c.evidence,800),"invalid criterion evidence");seen.add(c.id);}
    if(e.type==="review-accept")requireOk(e.score>=o.qualityFloor&&e.blockers.length===0&&e.criteria.every(c=>c.pass),"quality gate not met");
    review=e;state=e.type==="review-accept"?"accepted-final":e.type==="review-revise"?"changes-requested":"rejected";break;
   }
   case "withdraw":expect(["offered","countered","accepted","delivered","changes-requested"],fromSender||e.actor==="owner");state="withdrawn";break;
   default:throw Error("unknown event type");
  }
 }
 return {id:o.id,sender:o.sender,recipient:o.recipient,reviewer:o.reviewer,pillar:o.pillar,packageIds:o.packageIds,class:o.class,authority:o.authority,qualityFloor:o.qualityFloor,createdAt:o.createdAt,updatedAt:stamp,revision:o.events.length,state,brief:current,pending,delivery,review,events:o.events};
}

export function append(o,event,expectedRevision){requireOk(Number.isInteger(expectedRevision)&&expectedRevision===o.events.length,"stale revision: reread assignment");derive(o);requireOk(!Object.hasOwn(event,"seq"),"seq allocated by append");const next={...o,events:[...o.events,{seq:expectedRevision+1,...event}]};derive(next);return next}

export function project(list){const ids=new Set();const tasks=list.map(o=>{requireOk(!ids.has(o.id),"duplicate ID "+o.id);ids.add(o.id);return derive(o)}).sort((a,b)=>a.id.localeCompare(b.id));return {version:1,source:"docs/agents/exchange/tasks",tasks};}
