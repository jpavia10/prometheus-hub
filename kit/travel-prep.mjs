/* Workflow E — a local, read-only projection. No new store and no guessed record identities. */
const ROOT = 'prometheus.';
const ref = (p,c,id) => id == null || String(id)==='' ? null : `${p}/${c}/${encodeURIComponent(String(id))}`;
const isDay = s => { if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false; const d=new Date(s+'T00:00:00Z'); return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s; };
const parse = s => { if(typeof s!=='string')return null;const m=/^([a-z0-9-]+)\/([a-z0-9-]+)\/([^/@]+)(?:@([^/@]+))?$/.exec(s);if(!m)return null;try{return {pillar:m[1],collection:m[2],id:decodeURIComponent(m[3]),rev:m[4]===undefined?null:decodeURIComponent(m[4])};}catch{return null;} };
const list = x => Array.isArray(x)?x.filter(r=>r&&typeof r==='object'):[];
const key = (p,c) => ROOT+p+'.'+c;
// The existing Bastion category vocabulary; flags select conservative readiness categories, not inferred equipment needs.
const gearFlags={cold:['warmth','shelter','power'],rain:['warmth','shelter','light'],beach:['water','medical','shelter'],work:['power','comms','documents'],kids:['water','food','medical']};
export function travelPrep(tripRef,{read,resolve,today}={}) {
 if(typeof read!=='function'||typeof resolve!=='function'||!isDay(today))throw new TypeError('read, resolve and a civil today (YYYY-MM-DD) are required');
 const get=k=>read(k), rows=(p,c)=>list(get(key(p,c))), canonical=s=>{const q=parse(s);if(!q)return null;const resolved=resolve(s);return resolved?.found?{ref:resolved.ref||s,title:resolved.title||'',status:resolved.status||'active'}:null;};
 const q=parse(tripRef), found=q?.pillar==='odyssey'&&q.collection==='trip'?rows('odyssey','trips').find(t=>String(t.id)===q.id):null;
 const t=found&&canonical(tripRef);const empty={trip:null,window:{from:null,to:null},items:[]};
 if(!t||!isDay(found.start)||!isDay(found.end)||found.end<found.start||q.rev!==null&&String(found.rev??1)!==q.rev)return empty;
 const trip={ref:t.ref,title:t.title,found:true},window={from:found.start,to:found.end},items=[],seen=new Set();
 if(window.to<today)return {trip,window,items};
 const inside=d=>isDay(d)&&d>=window.from&&d<=window.to;
 function add(kind,s,why,due,status) {const r=canonical(s);if(!r||seen.has(kind+'|'+r.ref+'|'+(due??'')))return;seen.add(kind+'|'+r.ref+'|'+(due??''));items.push({kind,ref:r.ref,title:r.title,why,due:due??null,status:status??r.status});}
 // Legacy bus IDs only map when their source and collection are unambiguous. Unknown references never become fabricated links.
 const legacy={kairos:['event'],bastion:['item'],odyssey:['trip'],garage:['schedule','mt07-schedule']};
 function busRef(b){if(parse(b.ref))return b.ref;const cs=legacy[b.source]||[];const candidates=cs.map(c=>ref(b.source,c,b.ref)).filter(Boolean).filter(c=>canonical(c));return candidates.length===1?candidates[0]:null;}
 const bus=list(get(ROOT+'bus.deadlines'));
 const busByRef=new Map();for(const b of bus){const br=busRef(b);if(br&&isDay(b.date))busByRef.set(br+'|'+b.date,b);}
 for(const e of rows('kairos','events')){if(!inside(e.date))continue;const er=ref('kairos','event',e.id),b=busByRef.get(er+'|'+e.date);add('obligation',er,'Calendar event during trip',e.date,b?.done||e.done?'done':'scheduled');}
 for(const b of bus){const br=busRef(b),p=parse(br);if(!p||!isDay(b.date)||br===t.ref)continue;
   if(b.source==='garage'&&b.kind==='service'){if(found.car&&p.pillar==='garage'&&p.collection==='schedule'&&!b.done&&b.date<=window.to)add('vehicle',br,'Car service due by return',b.date,b.date<today?'overdue':'due');continue;}
   if(inside(b.date))add('obligation',br,'Published obligation during trip',b.date,b.done?'done':'scheduled');
 }
 const categories=new Set(Object.entries(gearFlags).filter(([flag])=>found[flag]===true).flatMap(([,cats])=>cats));
 for(const g of rows('bastion','items')){if(!isDay(g.expiry)||g.expiry>window.to)continue;const relevant=(found.car&&g.location==='car')||((g.location==='bag'||g.location==='car'&&found.car)&&categories.has(g.category));if(relevant)add('gear',ref('bastion','item',g.id),'Trip-relevant gear expires by return',g.expiry,g.expiry<today?'expired':'expiring');}
 for(const s of rows('quartermaster','stock')){if(s.onHand==null||s.par==null||s.onHand===''||s.par==='')continue;const on=Number(s.onHand),par=Number(s.par);if(Number.isFinite(on)&&Number.isFinite(par)&&on>=0&&par>=0&&on<par)add('supply',ref('quartermaster','stock',s.id),'Stock below recorded par',null,'below-par');}
 // Away is a setting, not a declared record. Anchor to its authoritative trip; never synthesize hearth/away/<id>.
 const away=get(ROOT+'odyssey.away');const active=away?.active===true&&String(away.tripId)===String(found.id)&&isDay(away.until)&&away.until>=today&&away.until>=window.from;
 add('home',t.ref,active?'Away mode armed for this trip':'Away mode not armed for this trip',window.from,active?'armed':'not-armed');
 const order={obligation:0,vehicle:1,gear:2,supply:3,home:4};items.sort((a,b)=>order[a.kind]-order[b.kind]||(a.due||'').localeCompare(b.due||'')||a.ref.localeCompare(b.ref));return {trip,window,items};
}
