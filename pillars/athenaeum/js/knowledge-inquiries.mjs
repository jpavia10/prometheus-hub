/* Read-only inquiry compilation; recorded facets remain separate from proposals. */
import {ref,knowledgeSchema} from './knowledge.mjs';
import definitions from '../data/inquiries-v2.mjs';
const norm=s=>String(s??'').normalize('NFKC').toLocaleLowerCase('en-US').trim();
const clone=x=>JSON.parse(JSON.stringify(x));
export function expandInquiries({vault=[],curated=[],base={schema:knowledgeSchema,entities:[],relations:[]},catalog=definitions,edition="v2"}={}){
 const records=new Map([...vault.map(r=>[ref('vault',r.id),r]),...curated.map(r=>[ref('curated',r.id),r])]);
 const out=clone(base), issues=[], qualified=new Set();
 for(const [id,title,aliases,routes] of catalog){const qid='question:'+id;const q=ref('inquiry',qid);const relations=[];
  for(const [ns,rid,anchor,reason] of routes){const target=ref(ns,rid),r=records.get(target);if(!r||!norm(r.title).includes(norm(anchor))){issues.push({inquiry:qid,target,reason:r?'title evidence drift':'record absent'});continue}
   const key=`${q}:${target}`;if(qualified.has(key))throw new TypeError('duplicate inquiry route');qualified.add(key);
   relations.push({id:`editorial:${id}:${target}`,from:q,to:target,type:'asks',status:'proposed',reason,provenance:{source:`${ns}:${rid}`,actor:'ChatGPT',basis:`Recorded title contains ${JSON.stringify(anchor)}; editorial interpretation, not owner-confirmed or independently verified.`}});
  }
  if(relations.length){out.entities.push({namespace:'inquiry',id:qid,title,kind:'question',aliases,provenance:{source:`Athenaeum inquiry enrichment ${edition}`,actor:'ChatGPT',basis:'Editorial cross-domain inquiry; candidate for review.'}});out.relations.push(...relations)}
 }
 return {overlay:out,issues,addedInquiries:out.entities.length-base.entities.length,addedRelations:out.relations.length-base.relations.length};
}
/* Browse exact recorded facets and proposed inquiry routes without depending on dates.
   A facet membership is recorded metadata; the editorial interpretation is separate. */
export function inquiryDirectory(model){
 const inquiries=model.all('inquiry').map(n=>({id:n.id,title:n.title,aliases:n.record.aliases??[],status:'editorial',routes:model.connections(n.id).filter(x=>['vault','curated'].includes(model.get(x.other)?.namespace)).map(x=>({id:x.other,status:x.relation.status,reason:x.relation.reason,provenance:x.relation.provenance}))}));
 return {inquiries,facets:model.facets().map(f=>({...f,status:'recorded-metadata'}))};
}
