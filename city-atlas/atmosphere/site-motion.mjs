import {EXTERIOR_LIGHTS} from './exterior-lights.mjs';
// Anchors in the original painting's coordinate system. Uncharted surfaces stay dry.
// Water is sampled from the current plate. All fire, spray and sparks are procedural.
const sites = {
  city: {
    fires:[[96,1123,110,100],[726,915,7,12],[788,902,6,11],[867,914,7,12]],
    lamps:[[256,1073,5],[640,1216,7],[2761,851,5],[1513,969,3],[1801,990,3],[1221,1001,4],[1714,940,3.5],[1607,310,5,'lamp']],
    water:[
      [1056,1302,1080,60,'M1056 1302H2136V1362H1056Z'],
      [1090,1387,1050,61,'M1100 1394H1390L1416 1432H1480L1495 1394H2130L2123 1448H1150Z'],
      [895,1070,408,220,'M895 1225L963 1182L980 1162L1034 1171L1044 1213L1089 1220L1117 1164L1151 1146L1249 1150L1292 1205L1282 1270L1121 1290L994 1264Z'],
      [2580,414,316,155,'M2580 416H2800L2784 453L2814 470H2896V548L2770 533L2750 485L2650 470Z'],
      [1840,957,760,328,'M1840 1160L1910 1140L1970 1210L1995 1270L1860 1278Z M2374 993L2447 985L2470 1070L2395 1118Z M2500 980L2590 965L2550 1015H2500Z']
    ],
    smoke:[[1381,785,126,-85],[1425,769,163,-100],[1470,763,190,-112]]
  },
  "civic-forum":{
    lamps:[[270,396,3],[376,394,2.5],[416,394,2],[789,339,3],[1153,422,3],[1202,412,3],[1231,423,3],[1444,680,4],[1380,725,4],[1220,849,6]],
    jets:[[699,549,687,592,2.6],[758,551,772,588,2.7],[670,552,659,584,1.8]],
    water:[
      [620,577,200,19,'M620 585Q632 580 666 580L666 590Q708 598 760 590L760 580Q804 575 816 584Q798 597 696 595Q628 594 620 585Z'],
      [1542,227,232,117,'M1544 230H1774V339L1732 337L1738 319L1750 304L1727 270L1699 301L1706 316L1710 337L1638 335L1600 307L1546 292L1542 261L1583 256L1568 243L1544 241Z',1634]
    ]
  },
  theatre:{fires:[[610,445,11,17],[648,426,15,23],[785,412,16,26],[881,464,14,20],[934,431,15,23]],lamps:[[1061,605,4],[1078,550,3],[1356,508,3]],
    water:[[1270,390,450,220,'M1272 526L1449 439L1497 466L1530 422L1585 394L1690 407L1620 479L1550 501L1470 550L1378 552L1350 595Z']]},
  "foundry-quarter":{fires:[[535,525,34,24],[631,535,6,8]],lamps:[[473,470,4],[580,429,3],[858,342,3.5],[941,351,3.5],[774,464,3.5],[1157,444,3.5],[1327,372,3.5],[71,506,4],[126,496,3,"lamp"]],
    smoke:[[458,94,95,-92],[512,85,146,-78],[605,89,135,-92]],
    water:[[700,717,1074,170,'M711 789L928 750L941 769L1050 784L1066 846L1129 834L1144 787L1200 790L1222 867L1265 862L1330 739L1530 763L1774 758V887H700Z']]},
  acropolis:{flows:[[1612,335,1627,411,12],[1623,412,1667,464,26],[1665,464,1744,505,15]],lamps:[[722,261,3],[792,266,3],[1111,265,3]]},
  "old-town":{lamps:[[428,555,4],[709,707,4]],jets:[[1731,598,1719,643,4]],water:[[1450,625,324,64,'M1450 654L1535 641L1540 655L1575 666L1593 637L1679 628L1774 648L1740 663L1654 679L1543 666Z']]},
  harbor:{lamps:[[1717,164,4,"lamp"],[1087,316,3],[310,572,4],[283,273,3],[142,640,4]],water:[[860,362,914,525,'M891 533L1050 513L1155 493L1212 522L1247 559L1523 542L1600 483L1583 412L1774 367V887H1260L1246 814L1099 760L1014 739L981 652L895 625Z',1657]]},
  agora:{lamps:[[1741,558,4]]},
  foundry:{lamps:[[188,214,7],[17,319,5],[73,424,4,"lamp"],[1258,274,5],[1336,375,4.5]]},
  "hearth-district":{fires:[[1161,684,21,16]],smoke:[[306,137,75,-126],[653,147,122,-110]]}
};
const {sin,cos,PI,min,max,floor}=Math;
const fract=x=>x-floor(x);
const random=i=>fract(sin(i*164.43+72.2)*8742.36);
// Lights are painted once into sprites; each one then costs a drawImage, not a fresh gradient.
function haloSprite(color){
  const tile=document.createElement('canvas');tile.width=tile.height=64;
  const x=tile.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,color);g.addColorStop(1,'rgba(255,111,16,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);return tile;
}
function glow(c,sprite,x,y,r,alpha){
  c.globalAlpha=min(1,max(0,alpha));c.drawImage(sprite,x-r,y-r,2*r,2*r);
}
// Each light keeps its own pace, seeded by where it hangs, so neighbours never pulse together.
// A lantern is a flame behind glass and flickers; a lamp breathes slowly; a tiny far light twinkles.
export function lightKind([,,r,kind]){return kind||(r<=2.5?'twinkle':'lantern');}
export function lightLevel(kind,t,x,y){
  const s=random(x*.37+y*1.91),p=s*40,k=.8+.45*s;
  if(kind==='lamp')return .82+.1*sin(p+1.3*k*t)+.05*sin(p*1.3+3.1*k*t);
  if(kind==='twinkle')return .62+.22*sin(p+2.1*k*t)+.13*sin(p*1.7+5.3*k*t);
  return .74+.14*sin(p+7.3*k*t)+.09*sin(p*1.7+17.1*k*t)+.05*sin(p*2.3+31.7*k*t);
}
// A small scalar field travels upward. Cooler eddies cut channels between hot plumes.
function flameTexture(){
  const tile=document.createElement("canvas"), w=tile.width=68,h=tile.height=80;
  const ctx=tile.getContext("2d"),pixels=ctx.createImageData(w,h);
  const grid=Float32Array.from({length:4096},(_,i)=>random(i)-0.5);
  const at=(x,y)=>grid[(x&63)+((y&63)<<6)];
  function noise(x,y){
    let i=floor(x),j=floor(y),a=x-i,b=y-j;
    a*=a*(3-2*a);b*=b*(3-2*b);
    return (1-b)*((1-a)*at(i,j)+a*at(i+1,j))+b*((1-a)*at(i,j+1)+a*at(i+1,j+1));
  }
  return t=>{
    const d=pixels.data;
    for(let y=0,k=0;y<h;y++){
      const z=1-y/h, v=y*.061+t*6.4, drift=z*(.19*sin(t*4-z*6)+.18);
      for(let x=0;x<w;x++,k+=4){
        const u=x*.114, warp=noise(u,v);
        const a=(x/w-.5)*2-drift+warp*.56;
        const heat=1.06-z*1.2-a*a*1.36+warp*.49+.52*noise(u*1.7+warp,v*1.5)+.21*noise(u*3,v*3.1);
        d[k]=255; d[k+1]=62+heat*298; d[k+2]=max(0,(heat-.38)*370);
        d[k+3]=min(230,max(0,(heat-.03)*665))*min(1,y/9,(h-y)/12,x/6,(w-x)/6);
      }
    }
    ctx.putImageData(pixels,0,0);return tile;
  };
}
function fire(c,t,texture,halo,[x,y,w,h]){
  const p=x+t*8,f=.78+.15*sin(p)+.09*sin(p*2.37)+.06*cos(p*3.45);
  glow(c,halo,x,y-h*.3,w*1.55,.41*f);
  c.globalAlpha=.9;c.drawImage(texture,x-w*.58,y-h*(1.18+.14*sin(p)),w*1.16,h*(1.28+.14*sin(p)));
  c.globalCompositeOperation='lighter';
  for(let i=0;i<(w>40?17:5);i++){
    const a=fract(t*(.55+random(i)) + random(x+i)),r=(.32+random(i+9))*min(1.45,w*.07);
    c.fillStyle=i%3?'#ff8419':'#ffdda1';c.globalAlpha=.88*sin(PI*a);
    c.fillRect(x+w*((random(i+2)-.5)*.88+a*(.19+.12*sin(7*a+i))),y-h*(.23+a*1.34),r,r*(1+a));
  }
  c.globalCompositeOperation='source-over';
}
function stream(c,t,[x,y,X,Y,w],cascade=false){
  const dx=X-x,dy=Y-y;
  for(let i=0;i<(cascade?22:9);i++){
    const r=random(i+x),offset=(r-.5)*w;
    c.beginPath();
    for(let j=0;j<=16;j++){
      const a=j/16;
      c.lineTo(x+offset+dx*a+sin(t*11-a*5+i)*a*w*.10,y+dy*(cascade?.42*a+.58*a*a:a*a));
    }
    c.strokeStyle=i%3?'#fff7dc':'#84b6d6';c.globalAlpha=.15+.15*r;c.lineWidth=cascade?1.45:.65;c.stroke();
    const q=fract(t*(1.5+r)+i*.64),u=q*q;
    c.fillStyle='#fff';c.globalAlpha=.65*sin(q*PI);
    c.fillRect(x+dx*q+offset,y+dy*(cascade?.42*q+.58*u:u),.9,1.7+3.3*q);
    const b=fract(t*2.4+r);
    c.globalAlpha=(1-b)*.76;c.fillRect(X+(r-.5)*w*(1+b*4),Y-4*b*(1-b)*(2+i%5),1.15,1.3);
  }
  for(let i=0;i<3;i++){
    const a=fract(t*.97+i/3);
    c.beginPath();c.ellipse(X,Y,1+12*a,1+1.7*a,0,0,2*PI);c.globalAlpha=.7*(1-a);c.strokeStyle='#fff5d7';c.lineWidth=.83;c.stroke();
  }
}
function surface(c,t,plate,sx,sy,[x,y,w,h,path,sun],rain,light){
  c.save();c.clip(path);
  // Cross waves move the reflected detail without dragging the shore or hulls.
  const step=h>200?3:1;
  c.globalAlpha=.83;
  for(let i=0;i<h;i+=step){
    const k=i+y, a=sin(.35*k+3*t)+.6*cos(.21*k-2*t);
    const dy=sin(.18*k+2.4*t)*min(1.75,h/24);
    c.drawImage(plate,(x+a*1.8)*sx,(y+i+dy)*sy,w*sx,step*sy,x,y+i,w,step+.25);
  }
  const n=min(680,Math.ceil(w*h/132));
  for(let i=0;i<n;i++){
    const a=random(i),b=random(900+i),phase=t*(1.3+a*2)+i*91;
    const px=x+w*b+sin(phase*.33)*4,py=y+h*a+sin(phase)*.8;
    const lit=sun&&Math.abs(px-sun)<10+36*a;
    c.fillStyle=lit?'#fff4b3':i%4?'#ffedc5':'#91daff';
    c.globalAlpha=light*(lit?.84:.43)*max(0,cos(phase))**4;
    c.fillRect(px,py,1+random(i+34)*(lit?16:8),.5+a*.8);
  }
  if(rain){
    c.strokeStyle='#d1e7ef';c.lineWidth=.85;
    for(let i=0;i<n/5;i++){
      const cycle=t*2.2+random(i+47),a=fract(cycle),key=i+floor(cycle)*127;
      c.globalAlpha=(1-a)*.7;
      c.beginPath();c.ellipse(x+w*random(key),y+h*random(key+399),.2+a*9,.2+a*2,0,0,2*PI);c.stroke();
    }
  }
  c.restore();
}
// One soft puff, drawn once per mount. Smoke and mist stamp it instead of
// building a fresh radial gradient for every puff on every frame (18 Dec lag).
function puffSprite(){
  const n=document.createElement('canvas');n.width=n.height=64;
  const x=n.getContext('2d');if(!x)return null;
  const g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'#dce2ea');g.addColorStop(1,'rgba(203,210,224,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);return n;
}
function smoke(c,t,[x,y,dx,dy],puff){
  if(!puff)return;
  for(let i=0;i<18;i++){
    const a=fract(t*.17+i/18), r=8+a*40;
    const u=x+dx*a**1.44+sin(8*a+t)*r*.29,v=y+dy*a;
    c.globalAlpha=.16*(1-a);c.drawImage(puff,u-r,v-r,r*2,r*2);
  }
}
// Depth changes fall speed, drift, size and opacity together. Wind bends
// rain streaks along their velocity. Snow tumbles independently of the camera.
function precipitation(c,t,w,h,snow,wind,storm){
  c.save();
  const count=min(1350,Math.ceil(w*h/(snow?1750:storm?940:1480)));
  const shear=.035+min(.35,wind/210);
  for(let i=0;i<count;i++){
    const depth=.24+.76*random(i+81)**2;
    const a=fract(t*(snow?.085:1.62)*depth+random(i+43));
    const y=a*(h+58)-29;
    const drift=snow?sin(i+t*1.1)*22*depth:0;
    const x=fract(random(i+5)-(y*shear+drift)/w)*w;
    c.globalAlpha=(snow?.86:.62)*depth;
    if(snow){
      c.fillStyle='#f2f9ff';c.beginPath();c.arc(x,y,.36+2.65*depth**2,0,2*PI);c.fill();
    }else{
      const len=depth*(storm?45:25);
      c.lineWidth=.3+depth;c.strokeStyle='#d4e9fa';
      c.beginPath();c.moveTo(x,y);c.lineTo(x-shear*len,y+len);c.stroke();
    }
  }
  c.restore();
}
function valleyMist(c,t,puff){
  if(!puff)return;
  c.save();
  for(const [x,y,w,h] of [[980,300,400,68],[2080,370,350,75],[2720,440,280,63],[972,644,111,30]]){
    for(let i=0;i<8;i++){
      const a=fract(i/8+t*.013);
      c.save();c.translate(x+w*(a-.5),y+sin(8*a+i)*h*.22);
      c.scale(w*.58,h*(.44+random(i)*.6));
      c.globalAlpha=.28*sin(PI*a);c.drawImage(puff,-1,-1,2,2);
      c.restore();
    }
  }
  c.restore();
}
function fallingLeaves(c,t){
  c.save();
  for(let i=0;i<14;i++){
    const a=fract(t*(.052+.024*random(i))+random(i+12));
    c.save();c.translate(132+random(i+2)*515+a*320+66*sin(a*11+i),a*1400);
    c.rotate(i+5*a+sin(t+i));c.globalAlpha=.88*sin(PI*a);
    c.fillStyle=['#ce7725','#a54616','#eab54c'][i%3];
    c.beginPath();c.ellipse(0,0,3+4*random(i+13),.6+Math.abs(cos(4*t+i))*3,0,0,PI*2);c.fill();
    c.restore();
  }
  c.restore();
}
// ---- The living world (19 Dec 2026, Joseph: "I still see no ... live world") ----
// The home city's sky and ridges move: wisps of cloud drift with the wind over the painted clouds,
// mist breathes along the mountain ridge, birds cross by day and a star falls at night. Each district
// also has one rare event. Everything is stamped from sprites painted once per mount, so a frame costs
// a few dozen drawImage calls, never per-pixel work.
const CITY_SKY={
  // [x0, y, w, h, speed, sprite] in the city painting's 2896x1448 coordinates; the sky band is y 0-190.
  clouds:[[300,40,420,110,1,0],[900,110,360,90,.8,1],[1350,30,480,120,1.15,2],[1700,140,300,80,.9,0],
    [2150,70,440,115,1.05,1],[2600,130,340,85,.85,2],[3000,50,400,105,1,0],[1150,165,260,60,.7,1],
    [1950,15,380,90,1.2,2],[2450,175,280,60,.75,0]],
  // The gold title is painted into the sky here; clouds thin as they cross it and stars stay below it.
  title:[1150,0,1755,174],
  // [x0, y, w, h] along the ridge where the painting already holds mist (y 260-345).
  ridge:[[380,300,420,60],[760,285,460,70],[1120,318,380,52],[1420,292,420,66],[1760,330,360,50],
    [2050,300,440,62],[2380,322,380,54],[2700,296,360,58],[980,338,300,40],[1600,344,320,40]]
};
const TINTS={day:['255,255,255','118,126,142'],dusk:['255,212,184','112,88,108'],night:['88,100,128','26,32,48'],overcast:['206,210,218','92,98,112']};
function cloudSprite(seed,[top,shade]){
  const n=document.createElement('canvas');n.width=320;n.height=140;
  const x=n.getContext('2d');if(!x)return null;
  for(let i=0;i<24;i++){
    const a=random(seed*31+i),b=random(seed*57+i*3),r=26+40*random(seed*13+i*7);
    const cx=40+240*a,cy=78+(b-.5)*44*(1-Math.abs(a-.5)*1.2)-(1-Math.abs(a-.5)*2)*10;
    const g=x.createRadialGradient(cx,cy,0,cx,cy,r);
    g.addColorStop(0,`rgba(${top},.5)`);g.addColorStop(1,`rgba(${top},0)`);
    x.fillStyle=g;x.fillRect(cx-r,cy-r,r*2,r*2);
  }
  x.globalCompositeOperation='source-atop';
  const s=x.createLinearGradient(0,30,0,130);s.addColorStop(0,`rgba(${shade},0)`);s.addColorStop(1,`rgba(${shade},.55)`);
  x.fillStyle=s;x.fillRect(0,0,320,140);return n;
}
export function tintFor(s){
  if(s.phase==='night')return 'night';
  if(s.phase==='dusk'||s.phase==='dawn')return 'dusk';
  return s.variant==='rain'||s.variant==='snow'||s.weather==='fog'||s.weather==='cloudy'?'overcast':'day';
}
// Weather never snaps: cloud and mist strength ease toward the reading over a few seconds.
export function easeToward(v,target,dt,seconds=4){return v+(target-v)*(1-Math.exp(-max(0,dt)/seconds));}
export function weatherTargets(s){
  const a=s.atmosphere||{},cover=Number.isFinite(a.cloudCover)?a.cloudCover:.2,fog=Number.isFinite(a.fogDensity)?a.fogDensity:.08;
  return {cloud:min(1.45,.55+.9*cover),mist:min(2.4,.7+2.2*fog),wind:min(2,max(.6,.6+(a.windSpeedKph||10)/25)),
    dir:Number.isFinite(a.windDirectionDeg)&&a.windDirectionDeg<180?-1:1};
}
export function titleOverlap(x,y,w,h){
  const [l,t,r,b]=CITY_SKY.title,ox=max(0,min(x+w,r)-max(x,l)),oy=max(0,min(y+h,b)-max(y,t));
  return w>0&&h>0?ox*oy/(w*h):0;
}
function wrap(x,lo,hi){const span=hi-lo;return lo+((x-lo)%span+span)%span;}
function livingSky(c,t,s,amb,sprites,puff,visible,W){
  const night=s.phase==='night',k=t*9*amb.wind*amb.dir;
  // clouds: the current tint and, while the light changes, the previous one fading out
  for(const [key,weight] of amb.tints){
    const set=sprites(key);if(!set)continue;
    for(const [x0,y,w,h,v,i] of CITY_SKY.clouds){
      const x=wrap(x0+k*v,-500,W+500),breathe=1+.04*sin(t*.21+x0);
      if(!visible(x,y,w))continue;
      const over=titleOverlap(x-w/2,y-h/2,w,h);
      c.globalAlpha=min(.66,(night?.42:.38)*amb.cloud*weight*(.85+.15*sin(t*.17+v*9)))*(1-.7*over);
      c.drawImage(set[i],x-w*breathe/2,y-h/2,w*breathe,h);
    }
  }
  // ridge mist: slow drift, breathing
  if(puff)for(const [x0,y,w,h] of CITY_SKY.ridge){
    const x=wrap(x0+t*3.2*amb.dir,200,W-100);if(!visible(x,y,w))continue;
    c.globalAlpha=min(.5,(night?.1:.16)*amb.mist*(.75+.25*sin(t*.31+x0*.01)));
    c.drawImage(puff,x-w/2,y-h/2+sin(t*.23+x0)*6,w,h);
  }
  if(night){shootingStar(c,t,visible);return;}
  if(s.variant!=='rain'&&s.variant!=='snow')birds(c,t,s.phase==='dusk',visible);
}
// A flock crosses the slice of sky a phone sees about every 43 s; each pass flies its own height.
function birds(c,t,dusk,visible){
  const cycle=floor(t/43),p=(t%43)/16;if(p>1)return;
  const lift=random(cycle+5)*70,x0=950+p*1150,y0=270-lift-60*p+12*sin(p*6);
  if(!visible(x0,y0,160))return;
  c.strokeStyle=dusk?'#2b2020':'#22262e';c.lineWidth=1.7;c.lineCap='round';
  c.globalAlpha=(dusk?.8:.72)*min(1,p*8,(1-p)*8);
  for(let i=0;i<7;i++){
    const side=i%2?1:-1,row=Math.ceil(i/2),bx=x0-row*20+random(i+cycle)*6,by=y0+side*row*10+sin(t*1.3+i)*3;
    const sz=6+random(i*3+cycle)*3,a=.55*sin(t*9+i*1.7);
    c.beginPath();c.moveTo(bx-sz,by-sz*a);c.quadraticCurveTo(bx-sz*.4,by-sz*.15,bx,by);
    c.quadraticCurveTo(bx+sz*.4,by-sz*.15,bx+sz,by-sz*a);c.stroke();
  }
}
function shootingStar(c,t,visible){
  const cycle=floor(t/23),p=(t%23)/.9;if(p>1)return;
  // in the strip of sky between the painted title and the snow peaks
  const x=1180+random(cycle+11)*560-p*110,y=176+random(cycle+3)*10+p*18;
  if(!visible(x,y,120))return;
  const g=c.createLinearGradient(x,y,x+90,y-14);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');
  c.globalAlpha=sin(PI*p);c.strokeStyle=g;c.lineWidth=1.6;c.beginPath();c.moveTo(x,y);c.lineTo(x+90,y-14);c.stroke();
}
// Rare district events, one per place, short and flash-safe (under one pulse a second).
const FIREFLIES={'hearth-district':[[600,380,110,60],[1280,300,220,70],[1640,700,110,90],[420,820,140,40],[1580,250,110,60]],
  'old-town':[[600,170,170,90],[110,640,100,220],[1560,470,170,80],[1180,470,110,60]]};
export function districtEvent(id,s,t){
  if(id==='harbor'&&s.variant==='rain'&&(s.phase==='night'||s.phase==='dusk')){const l=(t+7.4)%19;return l<.38?{kind:'lightning',k:sin(l/.38*PI)}:null;}
  if(id==='foundry-quarter'){const l=(t+4.1)%16;return l<2.4?{kind:'surge',k:sin(l/2.4*PI)}:null;}
  if(id==='acropolis'&&(s.phase==='day'||s.phase==='dawn')&&s.variant!=='rain'){const l=(t+12)%50;return l<14?{kind:'rainbow',k:sin(l/14*PI)}:null;}
  if(FIREFLIES[id]&&(s.phase==='dusk'||s.phase==='night')&&(s.season==='spring'||s.season==='summer'))return {kind:'fireflies',k:1};
  return null;
}
function paintEvent(c,e,t,id,[W,H],sprite){
  if(!e)return;
  c.globalCompositeOperation='lighter';
  if(e.kind==='lightning'){c.globalAlpha=.18*e.k;c.drawImage(sprite.flash,W*.72-W*.45,H*.24-H*.22,W*.9,H*.44);}
  else if(e.kind==='surge'){c.globalAlpha=.46*e.k;c.drawImage(sprite.warm,900-420,800-90,840,180);}
  else if(e.kind==='rainbow'){
    c.globalCompositeOperation='screen';c.lineWidth=3.2;
    for(const [dr,col] of [[0,'#ffd2a6'],[5,'#c8f0d8'],[10,'#b8d4ff']]){c.globalAlpha=.11*e.k;c.strokeStyle=col;c.beginPath();c.arc(1690,488,46+dr,PI*1.15,PI*1.85);c.stroke();}
  }else if(e.kind==='fireflies'){
    let n=0;for(const [x,y,rx,ry] of FIREFLIES[id])for(let i=0;i<2&&n<10;i++,n++){
      const g=max(0,sin(t*(1.35+i*.45+n*.1)+n*2.4));if(g<.15)continue;
      c.globalAlpha=.7*g;c.drawImage(sprite.fly,x+sin(t*.6+n*3.1)*rx*.55-8,y+cos(t*.5+n*1.9)*ry*.45-8,16,16);
    }
  }
  c.globalCompositeOperation='source-over';
}
// Moving water surfaces are suspended (Joseph, 18 Dec 2026: the home view
// lagged; the surface pass re-slices the 8K plate every frame). Nothing is
// deleted: ?water=on, or localStorage "prometheus.atlas.water" = "on",
// brings them back for review. Fountain jets and the cascade stay on.
export function waterSurfacesEnabled(search=globalThis.location?.search||'',store=globalThis.localStorage){
  try{
    const asked=new URLSearchParams(search).get('water');
    if(asked==='on')return true;
    if(asked==='off')return false;
    return store?.getItem('prometheus.atlas.water')==='on';
  }catch{return false;}
}
// Overlay effects are soft; a phone does not need a 2x backing store for them.
export function overlayRatio(w,h,dpr=1){
  const cap=w<760?1.5:2;
  return min(dpr||1,cap,Math.sqrt(2300000/(w*h)));
}
export function mountScene(container,{profile,world,signal,assets}){
  const c=assets.layer.getContext('2d'),canvas=assets.layer;
  if(!c)throw Error('Canvas unavailable');
  const site=siteFor(profile.id)||{}, [W,H]=profile.logicalSize;
  const water=(waterSurfacesEnabled()?site.water||[]:[]).map(([x,y,w,h,path,sun])=>[x,y,w,h,new Path2D(path),sun]);
  const makeFire=site.fires?.length?flameTexture():null;
  const halo=site.fires?.length||site.lamps?.length?haloSprite('#ff9c33'):null;
  const core=site.lamps?.length?haloSprite('#fffbd7'):null;
  const puff=site.smoke?.length||profile.id==='city'?puffSprite():null;
  const isCity=profile.id==='city',cloudSets={};
  const skySprites=key=>{if(!(key in cloudSets)){const set=[1,2,3].map(i=>cloudSprite(i,TINTS[key]));cloudSets[key]=set.every(Boolean)?set:null;}return cloudSets[key];};
  const hasEvents=['harbor','foundry-quarter','acropolis'].includes(profile.id)||Object.hasOwn(FIREFLIES,profile.id);
  const eventSprites=hasEvents?{flash:haloSprite('#cfe2ff'),warm:haloSprite('#ffaa48'),fly:haloSprite('#fff4b8')}:null;
  let amb=null,ambAt=0;
  // The flame field is the costliest step; fifteen fresh frames a second still read as live fire.
  let flameTile=null,flameAt=-1;
  let raf=0,paused=false,dead=false,last=-100,epoch=null;
  const stop=()=>{cancelAnimationFrame(raf);raf=0;};
  function draw(now){
    raf=0;
    if(dead||paused||document.hidden)return;
    const info=assets.readView(),s=world.snapshot();
    if(!info||!info.show||!s)return;
    const {view:v,w,h,plate,reduced}=info;
    const ratio=overlayRatio(w,h,devicePixelRatio);
    const cw=Math.round(w*ratio),ch=Math.round(h*ratio);
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    c.resetTransform();c.clearRect(0,0,cw,ch);
    const moving=!reduced&&s.motionAllowed&&s.mode!=='work'&&s.ambience!=='off'&&!navigator.connection?.saveData;
    container.dataset.motion=moving?'on':'off';container.dataset.variant=s.variant;
    if(!moving||!plate?.naturalWidth){epoch=null;return;}
    if(epoch===null)epoch=now;
    const t=now/1000;
    const observed=s.source==='actual'||s.timeMode==='preview';
    const snow=observed&&s.variant==='snow',rain=observed&&s.variant==='rain';
    const city=profile.id==='city',mist=city&&observed&&s.weather==='fog';
    const leaves=city&&s.season==='autumn'&&!snow;
    const night=s.phase==='night';
    const light=night?.43:rain||snow||mist?.58:1;
    c.save();c.scale(cw/w,ch/h);c.translate(w/2-v.x*v.s,h/2-v.y*v.s);c.scale(v.s,v.s);
    const visible=(x,y,r)=>Math.abs(x-v.x)<w/(2*v.s)+r&&Math.abs(y-v.y)<h/(2*v.s)+r;
    if(isCity){
      const goal=weatherTargets(s),key=tintFor(s);
      if(!amb)amb={...goal,tint:key,prev:null,since:t,tints:[[key,1]]};
      else{
        const dt=t-ambAt;for(const f of ['cloud','mist','wind'])amb[f]=easeToward(amb[f],goal[f],dt);amb.dir=goal.dir;
        if(key!==amb.tint){amb.prev=amb.tint;amb.tint=key;amb.since=t;}
        const m=min(1,(t-amb.since)/4);amb.tints=amb.prev&&m<1?[[amb.prev,1-m],[amb.tint,m]]:[[amb.tint,1]];
      }
      ambAt=t;livingSky(c,t,s,amb,skySprites,puff,visible,W);c.globalAlpha=1;
    }
    for(const zone of water)if(visible(zone[0]+zone[2]/2,zone[1]+zone[3]/2,max(zone[2],zone[3])/2))
      surface(c,t,plate,plate.naturalWidth/W,plate.naturalHeight/H,zone,rain,light);
    for(const jet of site.jets||[])stream(c,t,jet);
    for(const flow of site.flows||[])stream(c,t,flow,true);
    for(const plume of site.smoke||[])smoke(c,t,plume,puff);
    for(const lamp of site.lamps||[]){
      const [x,y,r]=lamp;if(!visible(x,y,r*6))continue;
      // Squared level and added light: the flame brightens and dims visibly instead of a faint wash.
      const f=lightLevel(lightKind(lamp),t,x,y),g=f*f;
      c.globalCompositeOperation='lighter';
      glow(c,halo,x,y,r*5.6,g*(night?.5:.42));
      glow(c,core,x,y,r*1.5,.22+.55*g);
      c.globalCompositeOperation='source-over';
    }
    if(makeFire){
      const flames=site.fires.filter(([x,y,w,h])=>visible(x,y,max(w,h)*2));
      if(flames.length){
        if(!flameTile||t-flameAt>=1/15||t<flameAt){flameTile=makeFire(t);flameAt=t;}
        for(const f of flames)fire(c,t,flameTile,halo,f);
      }
    }
    if(eventSprites)paintEvent(c,districtEvent(profile.id,s,t),t,profile.id,profile.logicalSize,eventSprites);
    if(mist)valleyMist(c,t,puff);
    if(leaves)fallingLeaves(c,t);
    c.restore();
    if(snow||rain)precipitation(c,t,cw,ch,snow,s.atmosphere?.windSpeedKph||0,
      s.timeMode!=='preview'&&document.getElementById('city-clock')?.dataset.condition==='storm');
    canvas.style.opacity=String(min(1,(now-epoch)/450));
    if(isCity||eventSprites||water.length||site.fires||site.jets||site.flows||site.lamps||site.smoke||rain||snow)raf=requestAnimationFrame(tick);
  }
  function tick(now){if(now-last>=32){last=now;draw(now);}else raf=requestAnimationFrame(tick);}
  function project(){stop();draw(performance.now());}
  const off=world.subscribe(project);
  function dispose(){if(dead)return;dead=true;stop();off();canvas.width=canvas.height=1;}
  signal.addEventListener('abort',dispose,{once:true});
  project();
  return {project,dispose,pause(){paused=true;stop();},resume(){if(paused){paused=false;project();}}};
}

// Review tooling reads a copy. Registration alone says nothing about visible quality.
export function registeredMotion(id) {
  const site=siteFor(id);
  return site ? structuredClone(site) : null;
}
// District motion first; an exterior with only lights takes them from exterior-lights.mjs.
function siteFor(id){
  if(Object.hasOwn(sites,id))return sites[id];
  return Object.hasOwn(EXTERIOR_LIGHTS,id)?EXTERIOR_LIGHTS[id]:null;
}
