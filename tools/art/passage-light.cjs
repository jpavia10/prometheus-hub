// Authoring only. Run with Node and @napi-rs/canvas. No painting is an input.
// Transparent plates are batched by depth. The player only moves their quads.
const {createCanvas} = require('@napi-rs/canvas');
const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(__dirname,'../../lab/transitions/astra/light');
fs.mkdirSync(dir,{recursive:true});
let seed=733, c;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const tau=2*Math.PI,between=(a,b)=>a+rand()*(b-a);
function make(name,w,h,draw){
  const image=createCanvas(w,h);
  c=image.getContext('2d');
  c.globalCompositeOperation='lighter';
  draw();
  fs.writeFileSync(path.join(dir,name+'.webp'), image.toBuffer('image/webp',94));
}
function gradient(g,stops){
  for(const [k,v] of stops)g.addColorStop(k,v);
  return g;
}
function halo(x,y,r,color,alpha,ratio=1){
  c.save();c.translate(x,y);c.scale(1,ratio);c.globalAlpha*=alpha;
  c.fillStyle=gradient(c.createRadialGradient(0,0,0,0,0,r),[
    [0,color],[.14,color+'b0'],[.4,color+'4a'],[.74,color+'10'],[1,color+'00']]);
  c.fillRect(-r,-r,2*r,2*r);c.restore();
}
function spark(x,y,size,alpha,angle=0,tail=0,ice=false,glint=false){
  const color=ice?'#4edcff':'#ff801d',hot=ice?'#e6ffff':'#fff0a0';
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=alpha;
  if(size>.85)halo(0,0,7*size,color,.87);
  if(tail){
    const len=tail*size;
    c.fillStyle=gradient(c.createLinearGradient(-len,0,0,0),[[0,color+'00'],[.67,color+'cd'],[1,hot]]);
    c.beginPath();c.moveTo(-len,0);c.lineTo(0,-size*.85);c.lineTo(0,size*.85);c.fill();
    halo(-len*.23,0,size*4,color,.5,.62);
  }
  c.fillStyle=hot;c.beginPath();c.ellipse(0,0,size,size*between(.54,1),0,0,tau);c.fill();
  if(glint){
    halo(0,0,size*16,color,.52);
    for(const axis of [1,.72]){
      const len=size*axis*13;
      c.fillStyle=gradient(c.createLinearGradient(-len,0,len,0),[[0,hot+'00'],[.5,hot],[1,hot+'00']]);
      c.beginPath();c.moveTo(-len,0);c.lineTo(0,-size*.68);c.lineTo(len,0);c.lineTo(0,size*.68);c.fill();
      c.rotate(Math.PI/2);
    }
  }
  c.restore();
}
make('pollen',736,736,()=>{
  for(let i=0;i<560;i++){
    const a=tau*rand(),r=345*Math.sqrt(rand()),s=.56+rand()**4*1.86;
    spark(368+r*Math.cos(a),368+r*Math.sin(a),s,between(.46,1)*Math.min(1,(350-r)/48),a,0,i%8===1,i%47===0);
  }
});
make('glass',600,600,()=>{
  for(let i=0;i<42;i++){
    const a=rand()*tau,r=between(76,253),s=between(2,17),col=i%6?'#ffb640':'#87efff';
    c.save();c.translate(300+r*Math.cos(a),300+r*Math.sin(a));c.rotate(a);
    halo(0,0,s*2.7,col,.32);
    c.globalAlpha=between(.36,.81);
    c.fillStyle=gradient(c.createRadialGradient(0,0,0,0,0,s),[
      [0,col+'99'],[.62,col+'ad'],[.81,col+'db'],[.88,col+'ab'],[1,col+'00']]);
    c.fillRect(-s,-s,s*2,s*2);c.restore();
  }
});
for(const ice of [false,true]){
  make(ice?'silver':'cinder',888,888,()=>{
    for(let i=0;i<192;i++){
      const a=between(0,tau),r=74+337*rand()**.8,t=r/410;
      const s=between(.95,3.3)*(.42+.76*t);
      spark(444+Math.cos(a)*r,444+Math.sin(a)*r,s,between(.59,1),a+between(-.06,.06),
        between(2,17)*t*t+1,ice&&i%3!==0,i%39===1);
    }
  });
  // A tapered wake. The dust is distributed about the same spline as the filaments.
  make(ice?'quill':'silk',504,812,()=>{
    const line=(t,spread,turn)=>[94+283*Math.sin(Math.PI*t)+48*t+spread*Math.sin(4*t+turn),749-680*t+spread*.33];
    for(let i=0;i<28;i++){
      const broad=i<4,turn=tau*rand(),s=between(4,48);
      const color=ice&&i%3?'#54dfff':'#ff9c25';
      c.strokeStyle=gradient(c.createLinearGradient(0,749,0,69),
        [[0,color+'00'],[.27,color+'5b'],[.55,i%4?'#fff4c3ec':color],[.87,color+'62'],[1,color+'00']]);
      c.globalAlpha=broad?.095:between(.34,.97);
      c.lineWidth=broad?between(7,19):between(.54,1.9);
      c.beginPath();
      for(let j=0;j<=92;j++)c.lineTo(...line(j/92,s,turn));
      c.stroke();
    }
    for(let i=0;i<312;i++){
      const t=rand(),[x,y]=line(t,(rand()+rand()-1)*106,tau*rand());
      spark(x,y,between(.64,2.68),Math.min(1,Math.sin(t*Math.PI)*1.4),
        Math.atan2(-680,283*Math.PI*Math.cos(t*Math.PI)+48),rand()**3*7,ice&&i%3!==1,i%31===0);
    }
  });
}
// A fan of soft and hard shafts. The optical centre is the right edge.
make('rays',768,420,()=>{
  for(let i=0;i<108;i++){
    const y=between(14,406),s=between(1,35);
    const k=Math.sin(y*Math.PI/420);
    c.globalAlpha=between(.028,.13)*k;
    c.fillStyle=gradient(c.createLinearGradient(0,0,768,0),[
      [0,'#ffbd4a00'],[.4,'#ffce77'],[.94,'#fff7c7'],[1,'#ffffff']]);
    c.beginPath();c.moveTo(768,210);c.lineTo(0,y-s);c.lineTo(0,y+s);c.fill();
  }
});
