/* New opt-in context contract. PKHistory remains unchanged; canonical events supplied by caller.
 * No person/coin identity or inferred participation. Year ranges overlap at year granularity. */
function year(s){const m=/^(-?\d{1,4})(?:$|-)/.exec(String(s??''));return m?Number(m[1]):null}
const broad=new Set(['united-states','american-colonies']);
export function historyContext(entries,{regions=[],from,to,includeWorld=true,limit=500}={}){
 if(!Array.isArray(entries)||!Array.isArray(regions)||regions.some(r=>typeof r!=='string'||!r.trim())||!Number.isInteger(from)||!Number.isInteger(to)||from>to||from< -9999||to>9999||!Number.isInteger(limit)||limit<1||limit>5000)throw new TypeError('Invalid context query');
 const set=new Set(regions),out=[],ids=new Set();for(const e of entries){if(!e||typeof e.id!=='string'||ids.has(e.id))throw new TypeError('Invalid or duplicate history identity');ids.add(e.id);const start=year(e.date),end=year(e.end)??(start!==null&&e.precision==='decade'?start+9:start);if(start===null||end===null||end<start||start>to||end<from)continue;
 const rs=Array.isArray(e.regions)?e.regions:[],matched=rs.filter(r=>set.has(r)&&r!=='world'),local=matched.filter(r=>!broad.has(r));const weight=local.length?2:matched.length?1:includeWorld&&rs.includes('world')?0:-1;if(weight<0)continue;
 out.push({id:e.id,ref:'athenaeum/history/'+encodeURIComponent(e.id),title:e.title,date:e.date,end:e.end??null,precision:e.precision,weight,matchedRegions:matched,reason:weight===2?'Named region and year range overlap':weight===1?'Broad region and year range overlap':'World context and year range overlap',relation:'context-only',participation:'not-established',sourceStatus:e.check??null,sources:structuredClone(e.sources??[]),by:e.by??null,overlap:{from:Math.max(from,start),to:Math.min(to,end)}})}
 return out.sort((a,b)=>b.weight-a.weight||a.overlap.from-b.overlap.from||a.id.localeCompare(b.id)).slice(0,limit);
}
