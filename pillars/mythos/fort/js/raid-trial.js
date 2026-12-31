// Astra raid balance, live in the ordinary game by Joseph ruling 2026-12-31.
// PROVISIONAL TUNING — Joseph may change these numbers after play.
// Seconds are simulated town time. trialStore remains only as a tab-copy save guard.
export const FIRST_RATING=45, MUSTER=90, RECOVERY=900, EASE=600;
export function trialStore(source,tab) {
  const prefix="fort-raid-trial.v1.";
  const keys=["prometheus.mythos.fort.v1","prometheus.mythos.fort.realm.v1"];
  if(!tab.getItem(prefix+"ready")){
    for(const k of keys){
      const data=source.getItem(k);
      if(data!==null)tab.setItem(prefix+k,data);
    }
    tab.setItem(prefix+"ready","1");
  }
  return {
    getItem:k=>keys.includes(k) ? tab.getItem(prefix+k) : null,
    setItem(k,v){if(keys.includes(k))tab.setItem(prefix+k,v)},
    removeItem(k){if(keys.includes(k))tab.removeItem(prefix+k)}
  };
}
export function limits(defense,wealth,now=0,until=0) {
  const pressure=until>0 ? Math.max(0,Math.min(1,(now-until)/EASE)) : 1;
  const value=Math.min(1000,Math.max(0,defense+wealth)*(.5+.5*pressure));
  const ceiling=Math.max(2,Math.round(1+value*.095));
  const minRaiders=Math.max(2,Math.floor(ceiling*.27));
  const cadenceMin=Math.round(Math.max(8,21-10*value/(value+240)-wealth/20)*10)/10;
  return {ceiling,minRaiders,cadenceMin,chiefLikely:value>=120,
    recoverySec:Math.max(0,Math.ceil(until-now)),pressure};
}
export function drawRaid(reading,random) {
  const {ceiling,minRaiders,cadenceMin}=reading.proposed;
  const roll=random(), arcane=reading.components.some(c=>c.id==="magetower"&&c.count>0);
  const story=arcane && roll<.2 ? "wizard" : roll<.45 ? "revolt" : "bandits";
  const full=random()<.06;
  const fraction=story==="wizard" ? .36 : story==="revolt" ? .88 : .66;
  const size=full ? ceiling : Math.min(Math.max(minRaiders,ceiling-1),minRaiders+Math.floor((ceiling-minRaiders)*fraction*random()));
  return {story,size,full,ceiling,delay:Math.round(cadenceMin*60*(.9+.2*random()))};
}
export function headline(story,n) {
  if(story==="wizard")return "A fire mage approaches with "+(n-1)+(n===2?" escort.":" escorts.")+" Spread out. Fireballs cross walls.";
  if(story==="revolt")return n+" workers have broken out of a distant camp. They are marching on the stores.";
  return "A band of "+n+" robbers is coming for the town's wealth.";
}
export function castFire(R,m,dt) {
  if(!m.sorcerer || m.leave || !R.has.magetower)return false;
  m.spellWait=Math.max(0,(m.spellWait||0)-dt);
  if(m.spellWait>0)return false;
  const enemy=R.foeOf(m,7.5);
  if(!enemy){m.spellWait=.4;return false}
  m.spellWait=7;m.cd=Math.max(m.cd,1.2);
  m.yaw=Math.atan2(enemy.x-m.x,enemy.y-m.y);
  R.shots.push({x0:m.x,y0:m.y,h0:R.high(m)+.32,x:enemy.x,y:enemy.y,
    to:enemy.id,by:m.id,t:0,T:1.35,dmg:16,side:1,boom:1.4,spell:"ember"});
  return true;
}
// Ballistic arcs share the combat projection, including the actual impact
// point. The pulsing ring gives the player time to move before the hit.
export function traceSpell(g,S,s,a,z) {
  const fire=s.spell==="ember", color=fire?"#ff7c35":"#8eeaff";
  const r=Math.max(2.8,Math.min(11,z*.055)), point=S.project(s.x,S.land.heightAt(s.x,s.y)+.04,s.y);
  g.save();g.strokeStyle=color;g.fillStyle=color;
  if(s.boom && point){
    g.globalAlpha=.45+.4*s.t;g.lineWidth=1.6;
    g.beginPath();
    for(let i=0;i<=24;i++){
      const phase=i*Math.PI/12,x=s.x+Math.cos(phase)*s.boom,y=s.y+Math.sin(phase)*s.boom;
      const p=S.project(x,S.land.heightAt(x,y)+.03,y);
      if(i)g.lineTo(p[0],p[1]);else g.moveTo(p[0],p[1]);
    }
    g.stroke();
  }
  for(const [scale,alpha] of [[2.6,.17],[1.5,.5],[1,1]]){
    g.globalAlpha=alpha;g.beginPath();g.arc(a[0],a[1],r*scale,0,Math.PI*2);g.fill();
  }
  g.fillStyle=fire?"#fff0ab":"#f2ffff";g.beginPath();g.arc(a[0],a[1],r*.62,0,Math.PI*2);g.fill();g.restore();
}

// An ember above the caster identifies the source even between fireballs.
// The ring fills with the caster's actual recharge, not a separate timer.
export function casterMark(g,x,y,m) {
  const fill=Math.min(1,Math.max(0,1-(m.spellWait||0)/7));
  g.save();
  g.translate(x,y);
  g.fillStyle="#371413";
  g.beginPath();g.arc(0,0,7,0,2*Math.PI);g.fill();
  g.strokeStyle="#ffb45e";g.lineWidth=1.5;
  g.beginPath();g.arc(0,0,6.5,-Math.PI/2,2*Math.PI*fill-Math.PI/2);g.stroke();
  g.fillStyle="#ff7840";
  g.beginPath();g.moveTo(-1,-5);g.bezierCurveTo(0,0,-6,1,-2,4);
  g.bezierCurveTo(2,6,5,2,3,-2);g.lineTo(1,0);g.fill();
  g.fillStyle="#fff6ac";g.beginPath();g.ellipse(0,2,1.4,2.1,0,0,Math.PI*2);g.fill();
  g.restore();
}
