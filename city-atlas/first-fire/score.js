/* The First Fire · Tide of Brass. An original, offline, two-stem score.
   Synthesise off the UI thread, only after the speaker is pressed. Both
   stems and the stereo master use the same sample clock as review exports. */
'use strict';
function score(stems=false) {
  const rate=32000,n=18*rate,turn=2*Math.PI,F=Float32Array;
  const pair=()=>[new F(n),new F(n)],music=pair(),fx=pair();
  const sine=new F(32768);
  for(let i=0;i<sine.length;i++)sine[i]=Math.sin(turn*i/sine.length);
  const wave=x=>sine[(x*32768|0)&32767];
  let seed=0xC05A05;
  function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;}
  const pitch=note=>440*2**((note-69)/12);
  // Directional partials. Drift is in cycles, slope in Hz per second.
  function tone(bus,at,len,hz,level,pan,attack,decay,slope=0,drift=0) {
    const start=Math.round(rate*at),end=Math.min(n,start+Math.round(rate*len));
    const l=level*Math.sqrt(.5-pan*.5),r=level*Math.sqrt(.5+pan*.5);
    let e=1; const loss=Math.exp(-decay/rate);
    for(let j=start;j<end;j++){
      const t=(j-start)/rate, a=Math.min(1,t/attack,(len-t)/Math.min(.55,len*.37));
      const v=wave(t*(hz+.5*slope*t)+drift*wave(.44*t+pan))*e*a;
      bus[0][j]+=l*v;bus[1][j]+=r*v;e*=loss;
    }
  }
  function breath(at,len,peak,power,low,high,swing){
    let fast=0,slow=0;
    for(let i=0;i<rate*len;i++){
      const u=i/(rate*len), v=u<peak?u/peak:(1-u)/(1-peak);
      const value=v*v, b=low+(high-low)*value;
      fast+=b*(noise()-fast);slow+=.033*(fast-slow);
      const y=power*(fast-slow)*value,pan=swing*(u-.5),j=Math.round(at*rate)+i;
      fx[0][j]+=y*(.6+pan);fx[1][j]+=y*(.6-pan);
    }
  }
  function strike(at,note,level,pan,tail=3.1) {
    [1,2.006,2.977,4.18,5.44,8.3].forEach((r,i)=>{
      tone(music,at,tail,pitch(note)*r,level*[1,.39,.21,.14,.07,.025][i],
        pan,.005,1.65+i*.47);
    });
  }
  function swell(at,len,notes,level){
    notes.forEach((key,i)=>{
      const hz=pitch(key),pan=wave(.337*i+.09);
      tone(music,at,len,hz,level,pan*.35,.72,.1,0,.28);
      tone(music,at+.02,len,hz*1.003,level*.55,-pan*.91,.91,.15,0,.33);
      tone(music,at,len,hz*2.001,level*.21,pan*.78,1.04,.18,0,.23);
      tone(music,at,len,hz*3.003,level*.12,pan*.76,.97,.21,0,.22);
    });
  }
  function thunder(at,level){
    tone(fx,at,.31,126,level*.6,0,.005,12,-271);
    tone(fx,at,1.95,59,level,0,.018,2.65,-12);
    tone(fx,at,1.9,105,level*.36,-.24,.01,3.85,-18);
    breath(at,1.28,.016,level*.72,.031,.69,.77);
  }
  swell(0,3.15,[26,38,57,64,65],.115);
  strike(.21,74,.15,-.42);strike(1.22,81,.086,.54);
  breath(.12,3.34,.81,.21,.014,.16,.83);
  tone(fx,.73,2.29,89,.125,.21,1.77,.12,91,.41);
  thunder(3.21,.76);
  swell(3.19,3.42,[22,34,41,53,60,69],.089);
  strike(4.38,62,.15,-.89);strike(4.59,69,.15,.83);
  breath(4.82,1.86,.68,.39,.012,.41,-.91);
  tone(fx,5.04,1.52,83,.21,-.28,1.27,.15,184,.72);
  // Nine notes travel through the arch sequence. The broken chord
  // accelerates into a brief intake of silence before the glass.
  swell(5.98,3.61,[29,41,48,55,60,69],.108);
  thunder(6.22,.55);
  [50,57,62,64,69,74,76,81,86].forEach((note,i)=>{
    strike(6.24+.48*i-.017*i*i,note,.2-.009*i,wave(.16*i-.22)*.93,1.64);
  });
  breath(6.83,1.77,.52,.17,.012,.22,.96);
  breath(8.03,1.58,.89,.28,.023,.34,-.88);
  thunder(9.7,.69);
  for(let i=0;i<42;i++) {
    const at=9.7+.94*noise()**2;
    tone(fx,at,.47,990+2850*(1+noise())*.5,.037,noise(),.002,10.7,-320);
  }
  swell(10.11,3.96,[26,38,45,53,57],.088);
  strike(10.78,38,.41,0,4.7);strike(11.38,62,.145,.32);
  breath(11.97,2.93,.43,.23,.021,.18,.42);
  thunder(12.85,.43);
  swell(12.9,5.07,[26,38,45,54,61,64,69],.108);
  strike(13.73,69,.14,-.58);strike(14.27,76,.088,.6);strike(15.33,74,.104,.04);
  // Cross-fed stone reflections. Keep each stem separately exportable.
  const mix=pair();
  for(const bus of [music,fx]){
    const [l,r]=bus;
    for(let j=0;j<n;j++){
      if(j>=2441)l[j]+=.31*r[j-2441]+.17*l[j-1687];
      if(j>=3061)r[j]+=.32*l[j-3061]+.19*r[j-2161];
      const fade=.78*Math.min(1,(n-j)/(rate*1.23));
      mix[0][j]+=l[j]*=fade;mix[1][j]+=r[j]*=fade;
    }
  }
  for(const side of mix) for(let j=0;j<n;j++)side[j]=.84*Math.tanh(1.436*side[j]);
  return {rate,mix,...(stems?{music,fx}:{})};
}
if(typeof module!=='undefined') module.exports=score;
else self.onmessage=()=>{
  const result=score();
  self.postMessage(result,result.mix.map(channel=>channel.buffer));
  self.close();
};
