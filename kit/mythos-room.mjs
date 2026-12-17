// Presentation-only port for the illustrated table. Never takes a save,
// proposal, player text or location. The owning engine selects accepted cues.
const hours=Object.freeze({dawn:6,day:12,dusk:18,night:22});
const names=Object.freeze({
  dawn:"First light",day:"High sun",dusk:"Last light",night:"Night",
  rain:"Rain at dusk",storm:"Night rain",snow:"Snow by day"
});
const empty=Object.freeze([]);
const unavailable=Object.freeze({version:1,available:false,providers:empty});
const providers=Object.freeze(["carbon"]);
const presets=Object.freeze(Object.keys(names));
const capabilities=Object.freeze({
  version:1,available:true,providers,owner:"mythos",
  environment:"interior:mythos",renderMode:"panoramic-2d",
  widgets:Object.freeze(["story-sky"]),controls:Object.freeze(["setScene","release"]),
  cue:"atmosphere.scene",presets,labels:names,
  effects:Object.freeze(["light-grade","cloud-bank","masked-rain","masked-snow","lamp","water-reflection"]),
  soundLayers:empty,stateMutations:empty,
  intensity:Object.freeze({min:0,max:0.55,policy:"limited by room and accessibility"})
});

export function createTableProjection({permitted,project}){
  let base=null, local="clear", adapter=null;
  const active=()=>!!base && permitted();
  function render(scene){
    if(!active())return;
    const cue=scene?.active ? scene : null;
    const profile=cue ? {...base,maxIntensity:Math.min(base.maxIntensity??0.84,cue.intensity)} : base;
    return project({
      pillarId:base.id,profile,
      fictionalInstantMs:Date.UTC(2000,0,1,hours[cue?.phase]??22),
      fictionalWeather:cue?.weather??local
    });
  }
  function bind(port){
    adapter=port;
    // R33 tests for the presence of methods. Do not advertise a story
    // soundtrack just because the room has a separate manual sound switch.
    return Object.freeze({
      version:port.version,provider:port.provider,
      getCapabilities:()=>active()?capabilities:unavailable,
      getState:()=>active()?port.getState():null,
      setScene(input){
        if(!active() || !input || typeof input!=="object" || Array.isArray(input) ||
          input.owner!=="mythos" || input.fictional!==true ||
          (input.intensity!==undefined&&!Number.isFinite(input.intensity)))return null;
        if(input.preset===""||input.intensity===0)return port.release({owner:"mythos"});
        if(!presets.includes(input.preset)||input.intensity<0||input.intensity>1)return null;
        return port.setScene(input);
      },
      release(input){
        return active()&&input?.owner==="mythos"?port.release({owner:"mythos"}):null;
      }
    });
  }
  function leave(){
    base=null;
    adapter?.release({owner:"mythos"});
  }
  function enter(profile,weather){
    leave();
    if(profile?.id!=="interior:mythos"||profile.fictional!==true||!permitted())return null;
    base=profile;
    local=["rain","snow"].includes(weather)?weather:"clear";
    return render();
  }
  return Object.freeze({bind,render,enter,leave});
}
