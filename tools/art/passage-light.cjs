// Offline VFX plates only. No source paintings, runtime pixel loops or filters.
// node tools/art/passage-light.cjs with @napi-rs/canvas 0.1.100.
const {createCanvas}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,'../../lab/transitions/astra/light');
fs.mkdirSync(dir,{recursive:true});
let seed=15893;
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const field=Float32Array.from({length:256*256},random);
const f=(x,y)=>field[((y&255)<<8)+(x&255)];
const sat=a=>Math.min(1,Math.max(0,a)),s=a=>a*a*(3-2*a);
const smooth=(l,r,a)=>s(sat((a-l)/(r-l)));
const mix=(x,y,t)=>x+(y-x)*t;
function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=s(x-i),v=s(y-j);
  return mix(mix(f(i,j),f(i+1,j),u),mix(f(i,j+1),f(i+1,j+1),u),v);
}
function fbm(x,y){
  let h=0,w=.52;
  for(let i=0;i<7;i++){
    h+=w*noise(x,y);
    const a=x*1.73-y*1.1;
    y=x*1.1+y*1.73;x=a;w*=.48;
  }
  return h;
}
const sq=a=>a*a;
function make(name,w,h,shader){
  const im=createCanvas(w,h),ctx=im.getContext('2d'),pixels=ctx.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const rgba=shader((x+.5)/w,(y+.5)/h);
    if(rgba) pixels.data.set(rgba,(w*y+x)*4);
  }
  ctx.putImageData(pixels,0,0);
  fs.writeFileSync(path.join(dir,name+'.webp'),im.toBuffer('image/webp',94));
}
// A tapered fan from the lens on the right. Broad aperture, fine angular
// structure, local variations in the medium rather than hard light bars.
make('shutter',950,476,(x,y)=>{
  const d=1.025-x,u=(y-.5)/d+.5;
  if(u<=0||u>=1)return;
  const gate=smooth(0,.075,u)*smooth(1,.935,u)*smooth(0,.18,x)*smooth(1,.991,x);
  const m=fbm(x*7,y*4),radial=fbm(53*u+.02*m,5);
  const fog=.29+.76*m+.67*sq(radial)+.55*sq(noise(u*18,1));
  return [255,229+radial*28,176+radial*62,gate*fog*(64+130*sq(x))];
});
// Diagonal window light. Trace four irregular openings through a canopy.
// Their shadows converge above the upper right corner of the plate.
make('clerestory',972,840,(x,y)=>{
  const u=(x+y*.69-.49)/(1+y*.59);
  if(u<0||u>.57)return;
  const edge=.003+.023*y;
  let lit=0;
  for(const [a,b,k] of [[.04,.059,.49],[.084,.195,.81],[.207,.23,.67],[.268,.433,1],[.462,.49,.62]]){
    lit+=smooth(a-edge,a+edge,u)*smooth(b+edge,b-edge,u)*k;
  }
  const rays=fbm(89*u,2.94),dust=fbm(3*x+9,5*y+2);
  const gate=smooth(.57,.395,u)*smooth(0,.075,u)*smooth(1,.78,y)*smooth(0,.18,x)*smooth(1,.925,x)*smooth(0,.07,y);
  const alpha=gate*(.23+lit)*(.15+1.25*rays*rays+.8*sq(dust))*(216-106*y);
  return [255,222+rays*27,146+rays*80,alpha];
});
// A transparent plume of fine, backlit turbulent smoke. Each plate can
// shear and lift independently without dragging a duplicate of the fire.
make('smoulder',414,652,(x,y)=>{
  const a=x-.5,t=1-y;
  const edge=smooth(0,.47,x)*smooth(1,.62,x)*smooth(0,.33,y)*smooth(1,.91,y);
  const u=a/(.05+.38*t),v=y*5;
  const dx=fbm(x*5,y*4),dy=fbm(x*4+175,v+12);
  const curl=fbm(2*x+dx*3+21,4*y+dy*2);
  const mist=fbm(3*x+3*curl,4*y+2*dx);
  const band=Math.exp(-sq((u+1.7*(curl-.49)+.3*Math.sin(10*y))*1.44));
  const opacity=edge*band*(.07+sq(.43+mist)*.59+.34*Math.exp(-sq((.45-mist)*33)));
  return [255,222-79*y,191-151*y,opacity*(57+218*y*y)];
});
make('drift',736,450,(x,y)=>{
  const edge=sq(Math.max(0,1-sq(2*x-1)-sq(2*y-1)));
  if(!edge)return;
  const m=fbm(x*4+5,y*4),n=fbm(x*4+3*m,y*5+1.5*m);
  return [255,216+35*n,177+42*n,215*edge*sq(n)];
});
// A close focal plane that still works without WebGL. Each soft disc is
// rendered by integrating a defocused aperture with chromatic falloff.
{
  const im=createCanvas(924,660),ctx=im.getContext('2d');
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<520;i++){
    const x=924*random(),y=660*random(),d=random()**8;
    const r=1.65+15*d+random()*1.4;
    const a=(.18+random()*.82)*(1-.73*d)*smooth(.59,.27,Math.hypot(x/924-.5,y/660-.5));
    const g=ctx.createRadialGradient(0,0,0,0,0,r);
    for(const [v,c] of [[0,'#fffee5ff'],[.15+d*.26,'#ffedabc8'],[.24+d*.34,'#ffd48770'],[.59+d*.2,'#ffb55025'],[1,'#ffaf4300']])g.addColorStop(v,c);
    ctx.save();ctx.translate(x,y);ctx.rotate(random()*Math.PI);
    ctx.scale(1,.36+.51*random()+.12*d);ctx.globalAlpha=a;ctx.fillStyle=g;
    ctx.fillRect(-r,-r,2*r,2*r);ctx.restore();
  }
  fs.writeFileSync(path.join(dir,'defocus.webp'),im.toBuffer('image/webp',96));
}
