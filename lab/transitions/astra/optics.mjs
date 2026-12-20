// Painted passages • optical planes, shared by the city and the threshold.
// Each transparent texture is authored in tools/art/passage-light.cjs. Missing
// textures are transparent. Neither readiness nor a failed asset gates a link.
const src=name=>new URL('./light/'+name+'.webp',import.meta.url).href;
const warm=new Map();
export function prime(cool){
  const c=navigator.connection;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||c?.saveData||
    c?.metered||/2g|3g/.test(c?.effectiveType)||navigator.onLine===false)return;
  for(const name of ['pollen','glass','rays',cool?'quill':'silk',cool?'silver':'cinder']){
    if(warm.has(name))continue;
    // One same-origin source per plate per document. A blob URL
    // also prevents a revalidation for every foreground instance.
    const request=fetch(src(name),{mode:'same-origin',priority:'low',redirect:'error'})
      .then(response=>{
        if(!response.ok||response.headers.get('content-type')?.split(';')[0]!=='image/webp')throw Error('Unavailable');
        return response.blob();
      }).then(async bytes=>{
        const img=new Image();
        img.src=URL.createObjectURL(bytes);
        await img.decode();
        return img.src;
      }).catch(()=>{warm.delete(name);return null});
    warm.set(name,request);
  }
}
function plane(host,x,y,w,h,style,item=document.createElement('div')){
  item.style.cssText='position:absolute;pointer-events:none;transform-origin:50% 50%;'+
    'left:'+(x-w/2)+'px;top:'+(y-h/2)+'px;width:'+w+'px;height:'+h+'px;'+style;
  host.append(item);return item;
}
export function veil(host,name,x,y,w,h=w){
  // Reuse the predecoded source as a single composited image. A background
  // would rasterize tiles up to the largest transformed size on some GPUs.
  const img=new Image();
  img.alt='';img.decoding='async';img.onerror=()=>img.remove();
  warm.get(name)?.then(url=>{if(url&&img.isConnected)img.src=url});
  return plane(host,x,y,w,h,'max-width:none;display:block',img);
}
const pose=(x,y,a,s)=>'translate3d('+x+'px,'+y+'px,0) rotate('+a+'deg) scale('+s+')';
export function bloom(host,x,y,w,h,hue){
  return plane(host,x,y,w,h,'background:radial-gradient(ellipse closest-side,#fffcdf,'+hue+'b8 13%,'+hue+'49 39%,'+hue+'00)');
}
export function star(host,animate,x,y,size,t,span,cool){
  const col=cool?'#57d9ff':'#ff9a2c';
  const spot=bloom(host,x,y,size,size,col);
  const spike='linear-gradient(90deg,transparent,'+col+'ad 35%,#fffde4 50%,'+col+'ad 65%,transparent)';
  plane(spot,size*.5,size*.5,size*1.35,size*.045,'background:'+spike);
  plane(spot,size*.5,size*.5,size*.63,size*.041,'background:'+spike+';transform:rotate(90deg)');
  animate(spot,[[t-span,0,'rotate(-52deg) scale(.05)'],[t,1,'rotate(-22deg) scale(1)'],
    [t+span*.34,.62,'rotate(-11deg) scale(.48)'],[t+span,0,'rotate(9deg) scale(.08)']]);
}
// A glancing shaft. Pivot at the actual light source, with a soft falloff.
export function shaft(host,animate,x,y,length,width,angle,start,peak,end,strength){
  const light=veil(host,'rays',x-length/2,y,length,width);
  light.style.transformOrigin='100% 50%';
  const fan=(a,w)=>'rotate('+(angle+a)+'deg) scale(1,'+w+')';
  animate(light,[[start,0,fan(7,.28)],[peak,strength,fan(0,.9)],
    [(peak+end)/2,strength*.71,fan(-2,1)],[end,0,fan(-4,1.18)]]);
}
// Two twisting filaments peel away from the vanishing point. Their centres
// travel separately so the openings never close into a circle over the art.
function ribbons(host,animate,x,y,r,cool,district){
  for(const side of [-1,1]){
    const trail=veil(host,cool?'quill':'silk',x,y,r*.63,r*1.11);
    trail.style.transformOrigin='50% 50%';
    // The facade has a distinct upward sweep, with a crossing behind
    // the lintel. The district flight has the wider, banking orbit.
    if(!district){
      const turn=(u,v,a,k)=>pose(side*u*r,v*r,side*a,k)+' scaleX('+(-side)+')';
      const t=side===1?.044:0;
      animate(trail,[[.14+t,0,turn(.24,.44,-47,.24)],[.28+t,.77,turn(.19,.24,-32,.57)],
        [.42+t,1,turn(.25,.08,-8,.82)],[.53+t,.93,turn(.42,-.05,18,1.19)],
        [.67+t,.68,turn(.62,-.24,49,1.47)],[.79+t,0,turn(.92,-.55,79,1.61)]]);
      continue;
    }
    const d=side>0?.039:0, tilt=cool?1:-1;
    const turn=(u,v,a,k)=>pose(side*u*r,v*r,tilt*a,k)+' scaleX('+side+')';
    animate(trail,[
      [.13+d,0,turn(-.04,.08,-72,.1)],
      [.27+d,.82,turn(.07,.05,-54,.34)],
      [.425+d,1,turn(.16,-.01,-26,.67)],
      [.54+d,.94,turn(.255,-.065,1,1.07)],
      [.645+d,.62,turn(.41,-.1,18,1.36)],
      [.78+d,0,turn(.7,-.18,42,1.94)]]);
  }
}
// Leaf-shaped gold foil in the loggia, luminous flakes of carbon in the theatre.
// Only the nearest pieces need independent tumbling and depth of field.
function fragments(host,animate,x,y,r,cool,door){
  for(let i=0;i<10;i++){
    const side=i%2?1:-1, start=.09+(i*7%11)*.03;
    const a=i*2.39996+.67, w=(cool?8:4)+i*11%7;
    const flake=plane(host,x,y,w,w*(cool?.57:.32),
      'border-radius:100% 0 100% 0;background:linear-gradient(160deg,'+
      (cool?'#bf610c,#ffbf37 42%,#fff9ad 48%,#b46715 54%,#ffcb56':'#e23209,#ff8608,#fff6bb')+
      ');box-shadow:0 0 8px '+(cool?'#ffe0769a':'#ff611b'));
    const arrive=door?side*r*(.2+.19*Math.abs(Math.sin(i))):Math.cos(a)*r*.79;
    const lift=door?-r*(.32+.68*Math.abs(Math.cos(i))):Math.sin(a)*r*.85;
    const drift=t=>pose(arrive*t+side*.08*r*Math.sin(4*t),lift*t-r*.12*Math.sin(3*t),
      a*50+t*side*240,.28+1.6*t)+' scaleY('+Math.cos(a+t*8)+')';
    animate(flake,[[start,0,drift(.07)],[start+.12,.91,drift(.14)],[start+.31,1,drift(.36)],
      [start+.47,.96,drift(.74)],[start+.61,0,drift(1.23)]]);
  }
}
export function wake(host,animate,x,y,cool,phase){
  const W=innerWidth,H=innerHeight;
  const door=phase==='door',inside=phase==='inside',district=phase==='district';
  const r=Math.min(980,Math.max(W*.68,Math.min(W*1.54,H*.8)));
  const spin=cool?1:-1,hue=cool?'#48d6ff':'#ff6a15';
  const iris=plane(host,W/2,H/2,W,H,'background:radial-gradient(ellipse at '+x+'px '+y+
    'px,transparent 12%,#160f2019 52%,#08061897 100%)');
  animate(iris,[[0,0],[.28,.56],[.49,.94],[.76,.4],[1,0]]);
  // Keep a slow far field visible when the faster layers pass the lens.
  const far=veil(host,'pollen',x,y,r*1.32);
  animate(far,[[0,0,pose(0,r*.08,0,.71)],[.22,.65,pose(0,r*.06,spin*2,.81)],
    [.56,.94,pose(0,0,spin*9,1)],[.81,.66,pose(0,-r*.06,spin*14,1.12)],
    [.99,0,pose(0,-r*.09,spin*16,1.19)]]);
  if(!door&&!inside)ribbons(host,animate,x,y,r,cool,district);
  const flare=bloom(host,x,y,r*(door?.19:.82),r*(door?.76:.86),hue);
  animate(flare,[[.17,0,'scale(.12)'],[.35,.42,'scale(.57)'],[.47,door?.59:.81,'scale(.82)'],
    [.53,.31,'scale(1.18)'],[.69,0,'scale(1.48)']]);
  // Two accelerating planes with different launch times and vanishing depth.
  // Use a vertical plume close to the seam, instead of another radial flash.
  for(const i of [0,1]){
    const layer=veil(host,door?'pollen':cool?'silver':'cinder',x,y,r*(door?.56:1),r);
    const t=i*.128, angle=spin*(i*127+9);
    const fly=(k,h,twist)=>pose(0,r*(door?h:0),door?spin*twist:angle+spin*twist,k);
    animate(layer,[[.12+t,0,fly(.14,.23,-6)],[.28+t,.88,fly(.39,.12,-4)],
      [.433+t,1,fly(.76,-.03,0)],[.54+t,.98,fly(1.16,-.15,3)],
      [.646+t,.76,fly(1.77,-.28,6)],[.765+t,0,fly(2.6,-.43,9)]]);
  }
  const near=veil(host,'glass',x,y,r*1.13);
  animate(near,[[.31,0,pose(0,25,19,.6)],[.54,.63,pose(0,-16,27,1.12)],
    [.72,.43,pose(0,-58,37,1.53)],[.89,0,pose(0,-96,44,1.99)]]);
  fragments(host,animate,x,y,r,cool,door);
}
