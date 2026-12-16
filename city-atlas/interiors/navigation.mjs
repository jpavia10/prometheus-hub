const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function roomCamera(width,height,target,zoom=1){
  const s=Math.max(width/1774,height/887)*clamp(zoom,1,2.8);
  const x=clamp(target[0],width/(2*s),1774-width/(2*s));
  const y=clamp(target[1],height/(2*s),887-height/(2*s));
  return {s,x,y,tx:width/2-x*s,ty:height/2-y*s};
}
export function actionHref(place, fragment){
  if(!place || typeof fragment!=="string"||!/^($|#[a-z-]+)$/.test(fragment))return null;
  // External gateways continue to use the established exterior link only.
  const slug=place.id==="presence"?"sylade":place.id;
  if(!/^[a-z0-9-]+$/.test(slug)||place.route!=="pillars/"+slug+"/")return null;
  return "../../"+place.route+fragment;
}
export function entrance(place, light){
  const q=new URLSearchParams({living:"preview",place:place.district,pillar:place.id,entry:"1"});
  if(light)q.set("light",light);
  return "../../?"+q;
}
