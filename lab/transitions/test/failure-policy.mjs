export function failedNavigationRecovered(s204,s503,hubPath="/prometheus-hub/"){
 const base=hubPath.endsWith("/")?hubPath:hubPath+"/";
 const allowed=new Set([base,base+"lab/integration/"]);
 return allowed.has(s204.url)&&s204.veils===0&&s204.overlays===0&&s204.usable===true&&s503.url===base+"pillars/polis/"&&s503.title==="503";
}
