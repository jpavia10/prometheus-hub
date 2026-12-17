// A town centre is the default. Device fixes live only in the open page.
// Do not mix travel observations with the owner's deck profile or saved caches.
import {qualifyWeather} from "../../pillars/aether/world-adapter.mjs";
import {resolveCivilClock,resolveSeason} from "../../kit/world-director.mjs";
import {describe} from "../../deck/core/weather.js";

const town=Object.freeze({lat:34.8228,lon:-118.9445});
const pacific="America/Los_Angeles";
const minute=60000;
export const slots=["night","first-light","sunrise","morning","midday","afternoon","sunset","twilight"];

export function skyAt(now,zone,hemisphere,sun,condition){
  const {seedDay,hourFloat:h}=resolveCivilClock(now,zone);
  const season=resolveSeason(seedDay,{hemisphere});
  const rise=sun?.day===seedDay?sun.rise:6, set=sun?.day===seedDay?sun.set:18;
  const daylight=set-rise;
  const slot=h<rise-1||h>=set+1?"night":h<rise-.25?"first-light":h<rise+.5?"sunrise":
    h<rise+daylight*.36?"morning":h<rise+daylight*.64?"midday":h<set-.75?"afternoon":
    h<set+.2?"sunset":"twilight";
  return {slot,season,condition};
}

// Only reviewed, geometry-matched clean plates belong here. Never substitute
// the labelled map, a generated study, or an enlargement of a small derivative.
export const cityPlates=Object.freeze([]);
export function choosePlate({slot,season,condition},catalog=cityPlates){
  const eligible=catalog.filter(p=>p.slot===slot&&p.masterWidth===8192&&p.masterHeight===4096&&
    /^[a-f0-9]{64}$/.test(p.masterSha256)&&p.aligned===true&&/^city-atlas\/scenes\/[a-z0-9-]+\.webp$/.test(p.url));
  for(const [s,c] of [[season,condition],["any",condition],[season,"any"],["any","any"]]){
    const plate=eligible.find(p=>p.season===s&&p.condition===c);
    if(plate)return plate.url;
  }
  return null;
}

function unpack(data,place,at){
  const c=data.current, zone=data.timezone;
  if(!Number.isSafeInteger(c?.time)||!Number.isFinite(c.temperature_2m)||c.temperature_2m < -150||
     c.temperature_2m>160||typeof zone!=="string"||!zone)throw Error("Incomplete observation");
  const cache={...place,at,sampleTime:new Date(c.time*1000).toISOString().slice(0,19),utcOffsetSeconds:0,
    now:{code:c.weather_code,wind:c.wind_speed_10m,cloud:c.cloud_cover}};
  const q=qualifyWeather(cache,place,at);
  if(q.source!=="actual")throw Error("Observation not current");
  const daily=data.daily;
  new Intl.DateTimeFormat("en-US",{timeZone:zone});
  let sun=null;
  if(daily?.sunrise?.[0]>0&&daily.sunset?.[0]>daily.sunrise[0]){
    const a=resolveCivilClock(daily.sunrise[0]*1000,zone),b=resolveCivilClock(daily.sunset[0]*1000,zone);
    if(a.seedDay===b.seedDay&&b.hourFloat>a.hourFloat+2)sun={day:a.seedDay,rise:a.hourFloat,set:b.hourFloat,start:daily.sunrise[0]*1000,end:daily.sunset[0]*1000};
  }
  return {cache,zone,sun,temp:Math.round(c.temperature_2m)};
}

export function createSkyClock({mayRead,notify,displayPlate}){
  const by=id=>document.getElementById(id),button=by("city-clock"),dialog=by("sky-settings");
  if(!button||!dialog)return null;
  let traveling=false,place=town,reading=null,notice="",timer,next=0,request=null,disposed=false;
  const solarBands={};
  const allowed=()=>!disposed&&mayRead()&&!document.hidden;
  const qualified=now=>qualifyWeather(reading?.cache,place,now);
  const reset=()=>{request?.abort();request=null;next=0;reading=null;place=town;};
  const cancel=()=>{request?.abort();request=null;next=0;};
  function render(){
    if(!allowed())return;
    const now=Date.now(),q=qualified(now),actual=q.source==="actual",code=reading?.cache.now.code;
    const zone=reading?.zone||(traveling?Intl.DateTimeFormat().resolvedOptions().timeZone:pacific);
    const hemisphere=place.lat<0?"south":"north";
    const condition=actual?(code>=95?"storm":q.weather):"unknown";
    const sky=skyAt(now,zone,hemisphere,reading?.sun,condition);
    const sun=reading?.sun;
    const hasSun=sun?.day===resolveCivilClock(now,zone).seedDay;
    solarBands.sunriseHour=hasSun?sun.rise:null;
    solarBands.sunsetHour=hasSun?sun.set:null;
    const fmt=new Intl.DateTimeFormat("en-US",{timeZone:zone,hour:"numeric",minute:"2-digit"});
    const label=traveling?"Near me":"Frazier Park";
    const weather=actual?reading.temp+"°F · "+({clear:"Clear",cloudy:code===3?"Overcast":"Cloudy",rain:"Rain",snow:"Snow",storm:"Storm",fog:"Fog"})[condition]:
      q.source==="stale"?"Outdated":request?"Updating…":"Offline";
    const summary=fmt.format(now)+"  ·  "+weather;
    button.hidden=false;
    if(button.textContent!==summary)button.textContent=summary;
    button.title=label+" · Weather and location";
    button.setAttribute("aria-label",button.title+" · "+summary);
    Object.assign(button.dataset,sky);
    by("sky-place").textContent=label;
    by("sky-now").textContent=actual?reading.temp+"°F · "+describe(code).text+" · "+fmt.format(q.observedAtMs):
      q.source==="stale"?"Last reading expired":request?"Checking conditions…":"Weather unavailable";
    by("sky-note").textContent=notice;
    by("sky-travel").textContent=traveling?"Use Frazier Park":"Use my location";
    by("sky-here").textContent=sky.season+" · "+sky.slot.replace("-"," ")+(hasSun?" · Sun "+fmt.format(sun.start)+" – "+fmt.format(sun.end):"");

    notify({zone,hemisphere});
    displayPlate?.(choosePlate(sky));
  }
  function locate(){
    return new Promise((resolve,reject)=>{
      navigator.geolocation.getCurrentPosition(({coords})=>resolve({
        lat:Math.round(coords.latitude*100)/100,lon:Math.round(coords.longitude*100)/100
      }),reject,{enableHighAccuracy:false,maximumAge:60000,timeout:9000});
    });
  }
  async function refresh(){
    if(!allowed()||request)return;
    const controller=request=new AbortController();
    const current=()=>controller===request&&allowed();
    render();
    let timeout;
    try{
      if(traveling){
        let fix;
        try{fix=await locate();}
        catch{
          if(!current())return;
          traveling=false;place=town;reading=null;
          notice="Location unavailable. Using Frazier Park.";
        }
        if(!current())return;
        if(fix){
          if(fix.lat!==place.lat||fix.lon!==place.lon)reading=null;
          place=fix;notice="";
        }
        render();
      }
      const params=new URLSearchParams({latitude:place.lat,longitude:place.lon,
        current:"temperature_2m,weather_code,wind_speed_10m,cloud_cover",daily:"sunrise,sunset",
        timezone:"auto",temperature_unit:"fahrenheit",wind_speed_unit:"mph",timeformat:"unixtime",forecast_days:1});
      timeout=setTimeout(()=>controller.abort(),12000);
      const res=await fetch("https://api.open-meteo.com/v1/forecast?"+params.toString().replaceAll("%2C",","),
        {signal:controller.signal,referrerPolicy:"no-referrer",credentials:"omit",cache:"no-store",redirect:"error"});
      if(!res.ok)throw Error("Weather unavailable");
      const data=await res.json();
      if(!current())return;
      reading=unpack(data,place,Date.now());
      next=Date.now()+15*minute;
    }catch{
      if(current())next=Date.now()+3*minute;
    }finally{
      clearTimeout(timeout);
      if(controller===request){request=null;render();}
    }
  }
  function tick(){
    clearTimeout(timer);
    if(!allowed()){
      cancel();
      if(!mayRead()){
        reset();traveling=false;notice="";button.hidden=true;button.textContent="";button.title="";button.removeAttribute("aria-label");
        for(const key of ["condition","slot","season"])delete button.dataset[key];
        dialog.close();
        for(const id of ["sky-place","sky-now","sky-note","sky-here"])by(id).textContent="";
      }
      return;
    }
    if(Date.now()>=next&&!request)refresh();else render();
    timer=setTimeout(tick,minute-Date.now()%minute+20);
  }
  const reconnect=()=>{next=0;tick();};
  function hide(){reset();traveling=false;notice="";clearTimeout(timer);}
  function start(){
    button.onclick=()=>{render();dialog.showModal();};
    by("sky-close").onclick=()=>dialog.close();
    by("sky-travel").onclick=()=>{reset();traveling=!traveling;notice="";tick();};
    by("sky-retry").onclick=reconnect;
    document.addEventListener("visibilitychange",tick);
    window.addEventListener("online",reconnect);
    window.addEventListener("pageshow",tick);
    window.addEventListener("pagehide",hide);
    tick();
  }
  function dispose(){
    disposed=true;reset();clearTimeout(timer);
    document.removeEventListener("visibilitychange",tick);
    window.removeEventListener("online",reconnect);
    window.removeEventListener("pageshow",tick);
    window.removeEventListener("pagehide",hide);
  }
  return {start,qualified,solarBands,dispose,tick};
}
