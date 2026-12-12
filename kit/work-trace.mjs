/* Workflow A: a read-only projection of typed links. Nothing is stored here.
 * Outcome and relationship verdicts are independent. PLinks currently preserves
 * label and updates it on repeated linkRefs calls; arbitrary extra fields are
 * dropped and source is not updated. A versioned label envelope is therefore
 * used until the integrator introduces a native outcome field. */
const PREFIX = 'Work result v1: ';
const roles = { athenaeum: 'idea', foundry: 'project', forge: 'assignment' };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const ref = (p, c, id) => [p, c, id].map(encodeURIComponent).join('/');
function parts(value) {
  if (typeof value !== 'string') return null;
  const m = /^([a-z0-9-]+)\/([A-Za-z0-9%._-]+)\/([^@/]+)(?:@([^@/]+))?$/.exec(value.trim());
  if (!m) return null;
  try { const collection = decodeURIComponent(m[2]), id = decodeURIComponent(m[3]);
    if (!collection || !id) return null;
    if (m[4]) decodeURIComponent(m[4]);
    return { pillar: m[1], collection, id, ref: ref(m[1], collection, id) };
  } catch { return null; }
}
function lookup(r, resolve) {
  try { const n = resolve(r); return { ref:r, title:n?.found ? (n.title ?? null) : null, found:!!n?.found }; }
  catch { return { ref:r, title:null, found:false }; }
}
function outcome(l) {
  if (typeof l.label === 'string' && l.label.startsWith(PREFIX)) {
    try { const v = JSON.parse(l.label.slice(PREFIX.length));
      if (v && (typeof v.accepted === 'boolean' || v.accepted === null) && own(v,'review') && typeof v.reason === 'string') {
        return {accepted:v.accepted, review:v.review, reason:v.reason};
      }
    } catch { /* unreadable outcome must not become a rejection */ }
  }
  return {accepted:null, review:null, reason:''};
}
export function resultLink(assignmentRef, resultRef, {accepted = null, review = null, reason = ''} = {}) {
  const a = parts(assignmentRef), b = parts(resultRef);
  if (!a || a.pillar !== 'forge' || a.collection !== 'assignment' || !b || a.ref === b.ref) throw new TypeError('Expected a Forge assignment and a distinct canonical result reference');
  if (accepted !== null && typeof accepted !== 'boolean') throw new TypeError('accepted must be boolean or null');
  if (typeof reason !== 'string') throw new TypeError('reason must be text');
  // Accept the relationship, not the implementation. Review is the independent verdict metadata.
  return {kind:'resulted-in', basis:'structural', review:'accepted', label:PREFIX + JSON.stringify({accepted,review,reason})};
}
function graph(links) {
  const rows = (Array.isArray(links) ? links : []).filter(l => l && l.review !== 'rejected');
  const known = new Map();
  for (const l of rows) for (const side of ['from','to']) {
    const p=l[side+'Pillar'], c=l[side+'Collection'], id=l[side+'Id'];
    if (!p || !c || id == null || String(id)==='') continue;
    const key=JSON.stringify([p,String(id)]); if (!known.has(key)) known.set(key,new Set());
    known.get(key).add(c);
  }
  function endpoint(l,side,expected) {
    const p=l[side+'Pillar'], id=l[side+'Id']; let c=l[side+'Collection'];
    if (typeof p !== 'string' || !/^[a-z0-9-]+$/.test(p) || id==null || String(id)==='') return null;
    if (expected && p!==expected[0]) return null;
    if (!c && expected) c=expected[1];
    if (!c) { const choices=known.get(JSON.stringify([p,String(id)])); if (choices?.size===1) c=[...choices][0]; }
    if (!c) return null; // a legacy arbitrary result has no declared identity; never invent one
    if (expected && !expected[1].split('|').includes(c)) return null;
    return ref(p,c,String(id));
  }
  const all = new Map();
  for (const l of rows) {
    let a,b;
    if(l.kind==='builds-from') { a=endpoint(l,'from',['athenaeum',l.fromCollection==='curated'?'curated':'idea']); b=endpoint(l,'to',['foundry','project']); }
    else if(l.kind==='handoff-to') { a=endpoint(l,'from',['foundry','project']); b=endpoint(l,'to',['forge','assignment']); }
    else if(l.kind==='resulted-in') { a=endpoint(l,'from',['forge','assignment']); b=endpoint(l,'to'); }
    else continue;
    if (!a || !b || a===b) continue;
    const key=JSON.stringify([l.kind,a,b]); const old=all.get(key);
    const time=String(l.reviewedAt||l.at||'');
    if (!old || time>=old.time) all.set(key,{a,b,kind:l.kind,time,outcome:outcome(l)});
  }
  const edges=[...all.values()];
  const incoming=new Map(), outgoing=new Map();
  for(const e of edges){ if(!incoming.has(e.b))incoming.set(e.b,[]);incoming.get(e.b).push(e); if(!outgoing.has(e.a))outgoing.set(e.a,[]);outgoing.get(e.a).push(e); }
  return {incoming,outgoing};
}
function walk(start,index,kind,next) {
  const out=new Set(); for(const r of start) for(const e of index.get(r)||[]) if(e.kind===kind)out.add(e[next]); return out;
}
function role(r) { const p=parts(r); return p && ((p.pillar==='athenaeum' && ['idea','curated'].includes(p.collection))?'idea':(roles[p.pillar]===p.collection?p.collection:null)); }
export function traceFrom(input,{links=[],resolve=()=>null}={}) {
  const q=parts(input), blank={idea:null,projects:[],assignments:[],results:[]}; if(!q)return blank;
  const r=q.ref, {incoming,outgoing}=graph(links); const kind=role(r);
  let ideas=new Set(),projects=new Set(),assignments=new Set();
  // Walk only legal stages, not arbitrary connected components. Shared records
  // cannot cause a recursive walk or accidental traversal of unrelated links.
  if(kind==='idea')ideas.add(r);
  if(kind==='project')projects.add(r);
  if(kind==='assignment')assignments.add(r);
  for(const a of walk([r],incoming,'resulted-in','a'))assignments.add(a);
  for(const p of walk(assignments,incoming,'handoff-to','a'))projects.add(p);
  for(const i of walk(projects,incoming,'builds-from','a'))ideas.add(i);
  // A selected idea is authoritative; when multiple origins exist, do not
  // pretend there is one. Expose the reachable work but report idea:null.
  if(kind==='idea')ideas=new Set([r]);
  for(const p of walk(ideas,outgoing,'builds-from','b'))projects.add(p);
  for(const a of walk(projects,outgoing,'handoff-to','b'))assignments.add(a);
  const node=x=>lookup(x,resolve);
  const resultEdges=[]; for(const a of assignments)for(const e of outgoing.get(a)||[])if(e.kind==='resulted-in')resultEdges.push(e);
  resultEdges.sort((a,b)=>b.time.localeCompare(a.time)||a.b.localeCompare(b.b)||a.a.localeCompare(b.a));
  return {idea:ideas.size===1?node([...ideas][0]):null,projects:[...projects].sort().map(node),assignments:[...assignments].sort().map(node),results:resultEdges.map(e=>({...node(e.b),...e.outcome}))};
}
export function negativeEvidence(ideaRef, options) {
  if(role(ideaRef)!=='idea')return [];
  return traceFrom(ideaRef,options).results.filter(x=>x.accepted===false && x.review!=null && x.review!=='');
}
