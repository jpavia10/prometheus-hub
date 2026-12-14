/* The First Fire · one clock for the in-app sequence and the film export.
   All measurements in the vestibule use the coordinates of gate.webp. */
((root) => {
  'use strict';
  const { min, max, sin, cos, pow, PI, exp } = Math;
  const offset = 7.2, duration = 18;
  const clamp = v => max(0, min(1, v));
  function ease(a, b, t) {
    const u = clamp((t - a) / (b - a));
    return u * u * (3 - 2 * u);
  }
  const curve = t => t*t*t*(t*(6*t-15)+10);
  const flare = (x, w) => exp(-x*x / (w*w));
  const sweep = (a, b, t) => curve(clamp((t - a) / (b - a)));
  const flicker = t => .72 + .10*sin(5.23*t) + .08*sin(16.8*t) + .06*cos(32.7*t) + .04*sin(45.3*t);

  function field(n) {
    let seed = 511;
    const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    return Array.from({length:n}, () => [rnd(), rnd(), rnd(), rnd(), rnd(), rnd()]);
  }
  function create(canvas, images, make = (w,h) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }) {
    const { gate, bronze, glints, title, city } = images;
    let ctx = canvas.getContext('2d',{alpha:false});
    if (!ctx) throw Error('No 2D context');
    const metal = make(1,1), leaf = metal.getContext('2d', {alpha:false});
    const light = make(1,1), lit = light.getContext('2d');
    const motes = field(195);
    const X = 879, Y = 442, hinge = 314, top = 148;
    const sprite = (points) => {
      const c=make(256,256), d=c.getContext('2d'), g=d.createRadialGradient(128,128,0,128,128,128);
      for (const [s, color] of points) g.addColorStop(s, color);
      d.fillStyle = g; d.fillRect(0,0,256,256);
      return c;
    };
    const gold = sprite([[0,'#fffbd4'],[.028,'#ffe491c9'],[.095,'#ff9f428c'],[.32,'#ff6a152e'],[1,'#ff470000']]);
    const beam = sprite([[0,'#ffdaa6bb'],[.22,'#ffbc7a73'],[.62,'#ffb06c25'],[1,'#ff875000']]);
    const grain = sprite([[0,'#fffde7'],[.18,'#ffe1a5e2'],[.54,'#ffb45680'],[1,'#f96c2400']]);
    const shade = sprite([[0,'#03040700'],[.35,'#03040700'],[.72,'#03040740'],[1,'#030407de']]);

    function glow(d, stamp, x, y, rx, ry, opacity) {
      if (opacity <= .002 || rx <= 0 || ry <= 0) return;
      d.globalAlpha = clamp(opacity);
      d.drawImage(stamp, x-rx,y-ry,2*rx,2*ry);
      d.globalAlpha = 1;
    }
    function wash(d,x,y,w,h,c,a) {
      if (a <= .001) return;
      d.fillStyle = c; d.globalAlpha = clamp(a); d.fillRect(x,y,w,h); d.globalAlpha = 1;
    }
    // Illuminate the original relief with two travelling sources. Only the
    // extracted reflective metal reacts to this pass. No outlines over the seal.
    let reliefScale=1;
    // Keep the expensive offscreen embossing close to projected resolution
    // when the host has already lowered its pixel budget. Leave the live
    // city rectangle, all door vertices and the final projection untouched.
    function metalStrip(x,y,w,h,...dest){
      ctx.drawImage(metal,x*reliefScale,y*reliefScale,w*reliefScale,h*reliefScale,...dest);
    }
    function forge(t) {
      reliefScale=min(canvas.width,canvas.height)<960?.5:1;
      const reliefWidth=1254*reliefScale;
      if(metal.width!==reliefWidth){
        metal.width=reliefWidth;metal.height=1540*reliefScale;
        light.width=light.height=768*reliefScale;
      }
      leaf.setTransform(reliefScale,0,0,reliefScale,0,0);
      const rising = ease(.16,2.52,t), wake = ease(.1,1.3,t);
      const ring = ease(1.17,3.85,t), flash = flare(t-3.80,.35);
      const f = flicker(t);
      leaf.globalCompositeOperation = 'source-over';
      leaf.drawImage(bronze,0,0);
      const ambient = .018 + .68*ease(.26,3.8,t) + .07*f - .31*ease(5.58,7.8,t);
      wash(leaf,0,0,1254,1254,'#060809',1-ambient);
      const x = 600+50*rising-45*sin(2*PI*rising)+52*sin(4*PI*rising);
      const y = 851 - 631*rising;
      const left = PI * ring;
      const r = 499, cx = 627, cy = 587;
      lit.setTransform(light.width/1254,0,0,light.height/1254,0,0);
      lit.clearRect(0,0,1254,1254);
      lit.globalCompositeOperation='source-over';
      glow(lit,beam,x,y,305+450*rising,316+468*rising,wake);
      glow(lit,beam,625,560,535,660,wake*.82);
      glow(lit,beam,760+425*sin(t*1.56),565,350,1250,.69*wake);
      for (const side of [-1,1]) {
        for (let j=0;j<8;j++) {
          const a = max(0,left-j*.094);
          const fade = ease(.95,1.5,t)*(1-ease(3.66,4.33,t));
          glow(lit,beam,cx+side*sin(a)*r,cy+cos(a)*r,202,218,fade*(1-j/9));
        }
      }
      lit.globalCompositeOperation = 'source-in';
      lit.drawImage(glints,0,0,1254,1254);
      leaf.globalCompositeOperation='lighter';
      glow(leaf,light,627,627,627,627,wake*(1-.68*ease(4.15,6.9,t)));
      const hot = ease(.01,.38,t)*(1-ease(1.75,2.78,t));
      glow(leaf,gold,x,y,91+154*rising,100+188*rising,hot*(.45+.54*f));
      glow(leaf,grain,x,y,8+6*rising,11+7*rising,hot);
      glow(leaf,beam,627,600,460,576,.16*wake*(1-ease(3.9,5.8,t)));
      for (const side of [-1,1]) {
        const xx=cx+side*sin(left)*r, yy=cy+cos(left)*r;
        const s=ease(1.19,1.52,t)*(1-ease(3.37,3.84,t));
        glow(leaf,gold,xx,yy,87,87,.8*s);
        glow(leaf,grain,xx,yy,8,8,s);
        glow(leaf,gold,cx+side*432,585,145,111,.72*flare(t-2.51,.22));
        glow(leaf,gold,cx+side*432,585,256,5,.65*flare(t-2.51,.13));
      }
      glow(leaf,gold,627,131,218,218,.85*flash);
      glow(leaf,gold,627,131,460,8,.85*flash);
      leaf.globalCompositeOperation='source-over';
      glow(leaf,shade,627,627,835,838,.74);
      // Recessed bronze above the header, sampled from the two flat stiles.
      for (let j=0;j<6;j++) {
        leaf.drawImage(bronze,j<3?63:1072,740,119,262,209*j,1254,209,286);
      }
      wash(leaf,0,1254,1254,286,'#080708',1-ambient*.38);
      wash(leaf,622,1254,10,286,'#090609',.85);
    }

    // A pinhole camera faces two equal leaves. Parameter u measures distance
    // along the metal away from each pivot. Positive z goes into the city.
    function doors(t,zoom,scale) {
      const angle = 1.94*sweep(4.94,8.92,t);
      const open = ease(5.08,6.94,t);
      if (angle<1.68) forge(t);

      const focal = 1130/zoom;
      const bottom = top+628;
      // Ground the moving leaves on the stone floor beyond the threshold.
      const rear = Y + 329*focal/(focal+hinge);
      ctx.drawImage(gate,555,791,660,94,-322,rear,644,781-rear);
      wash(ctx,-322,rear,644,781-rear,'#070707',.49);
      const edgeLight=ctx.createLinearGradient(0,rear,0,776);
      edgeLight.addColorStop(0,'#f2d7aa1a');edgeLight.addColorStop(1,'#baa17600');
      ctx.fillStyle=edgeLight;ctx.fillRect(-322,rear,644,781-rear);
      if (angle>=1.68) return;
      const c = cos(angle), s = sin(angle);
      const noseK = focal/(focal+hinge*s), nose = hinge*(1-c)*noseK;
      if (angle < .0008) {
        metalStrip(0,1254,1254,286,-hinge,82,628,top-80);
        metalStrip(0,0,1254,1254,-hinge,top,628,628);
      } else {
        const n = min(192*reliefScale,max(48,Math.ceil(scale*75*reliefScale)));
        for (const side of [-1,1]) {
          ctx.save();ctx.scale(side,1);
          let x0=hinge;
          for (let j=1;j<=n;j++) {
            const u=j/n, k=focal/(focal+u*hinge*s);
            const x=hinge*(1-u*c)*k, y=Y+(top-Y)*k;
            // Sample adjacent strips with a subpixel overlap to prevent cracks.
            const px=1254-627*u;
            const w=x0>=x ? x0-x+.57/scale : 0;
            if (w>0) {
              if (side===-1) {
                ctx.save();ctx.translate(x+x0,0);ctx.scale(-1,1);
                metalStrip(627*u-627/n,0,627/n,1254,x,y,w,628*k);
                metalStrip(627*u-627/n,1254,627/n,286,x,80,w,y-79);
                ctx.restore();
              } else {
                metalStrip(px,0,627/n,1254,x,y,w,628*k);
                metalStrip(px,1254,627/n,286,x,80,w,y-79);
              }
            }
            x0=x;
          }
          const depth = min(nose,18*s*noseK), edge = nose-depth;
          if (depth>.03) {
            const g=ctx.createLinearGradient(edge,0,nose,0);
            g.addColorStop(0,'#eac78d'); g.addColorStop(.08,'#553a20'); g.addColorStop(.27,'#160f0b');
            g.addColorStop(.79,'#382719');g.addColorStop(1,'#aa733f');
            ctx.fillStyle=g;
            ctx.fillRect(edge,81,depth+1,Y+(bottom-Y)*noseK-81);
            for (let y=119;y<737;y+=76) wash(ctx,edge+depth*.28,Y+(y-Y)*noseK,depth*.39,2*noseK,'#c69258',.46);
          }
          wash(ctx,max(0,edge-.5),75,hinge-edge+3,701,'#0b0908',.53*open);
          ctx.restore();
        }
      }
      // The heated line widens into reflected sunset on the leading edges.
      ctx.globalCompositeOperation='lighter';
      const l=ease(4.25,5.63,t)*(1-ease(5.48,6.88,t));
      const len=345*ease(4.06,5.16,t);
      for (const side of [-1,1]) {
        const xx=side*nose;
        wash(ctx,xx-1.25,Y-len,2.5,2*len,'#ffda92',l*(1-.87*open));
        glow(ctx,gold,xx,Y,18+143*l,820,l*.79);
        glow(ctx,beam,xx,Y,77+146*l,574,l*.42);
      }
      glow(ctx,gold,0,Y,432,9,.38*flare(t-5.39,.3));
      ctx.globalCompositeOperation='source-over';
    }

    // The wider displays see the shadowed side returns. In portrait the
    // vaulted stone and the wet foreground continue above and below the arch.
    function surround(width,height) {
      const l=-X,r=1774-X, a=Y-height/2, b=Y+height/2;
      if(width>2*X) {
        const ext=width/2-X+15;
        ctx.drawImage(gate,300,1,206,885,l-ext,0,ext+2,887);
        ctx.drawImage(gate,1270,1,206,885,r-2,0,ext+4,887);
        for (const side of [-1,1]) {
          ctx.save();ctx.scale(side,1);
          const grad=ctx.createLinearGradient(754,0,910,0);
          grad.addColorStop(0,'#05060800');grad.addColorStop(.76,'#060708eb');grad.addColorStop(1,'#060708c7');
          ctx.fillStyle=grad;ctx.fillRect(754,0,width/2,887);ctx.restore();
        }
      }
      if(a<0 || b>887) {
        const w=max(1774,width+30);
        ctx.save();ctx.translate(0,1);ctx.scale(1,-1);
        ctx.drawImage(gate,0,0,1774,87,-w/2+8,0,w,max(1,2-a));
        ctx.restore();
        ctx.drawImage(gate,0,821,1774,66,-w/2+8,885,w,max(3,b-884));
        for (const [y0,y1] of [[127,a-1],[773,b+1]]) {
          const g=ctx.createLinearGradient(0,y0,0,y1);
          const p=clamp(110/Math.abs(y1-y0));
          g.addColorStop(0,'#05070a00');g.addColorStop(p,'#050609bb');g.addColorStop(1,'#040507fa');
          ctx.fillStyle=g;ctx.fillRect(-w/2-12,y0,w+24,y1-y0);
        }
      }
    }
    function fire(t, amount) {
      ctx.globalCompositeOperation='lighter';
      for(const [x,phase] of [[-725,1.31],[747,.14]]){
        const f=flicker(t+phase), k=amount*(f-.32);
        glow(ctx,gold,x,623,191,213,.59*k);
        glow(ctx,beam,x,573,324,377,.64*k);
        glow(ctx,beam,x,865,135,31,.56*k);
        for(let i=0;i<24;i++){
          const [a,b,c,d] = motes[i];
          const age=(a+t*(.4+c*.8)+phase)%1;
          const h=35+79*c;
          const u=x+(b-.5)*56+8*sin(9*age+12*d)+age*age*18;
          const y=637-h*age;
          glow(ctx,grain,u,y,1.12+1.6*c,2.8+2.5*c,sin(age*PI)*amount);
        }
      }
      ctx.globalCompositeOperation='source-over';
    }

    function air(t,w,h,z) {
      const intensity=ease(.10,1.21,t)*(1-ease(7.47,10.22,t));
      if (intensity<=0) return;
      ctx.globalCompositeOperation='lighter';
      const m=min(w,h);
      for(let i=0;i<motes.length;i++){
        const [a,b,c,d,e,f]=motes[i];
        const depth=.36+pow(d,4)*1.8;
        const size=.48*m/820+pow(depth,2)*m/440;
        const travel=1+(z-1)*(.33+depth*.68);
        const u=(b+t*(.053+.061*e)+.018*cos(t+11*d))%1;
        const x=w/2+((a-.5)*w*1.28+.035*m*sin(t*.88+f*9)+m*.009*t)*travel;
        const y=h/2+(.56-u*1.11)*h*travel;
        const k=pow(sin(u*PI),2)*(.5+.33*sin(t*3+e*70));
        const strength=intensity*k*(.22+c*.83)*min(1,1.1/depth);
        if(x<-15||x>w+15||y<-15||y>h+15)continue;
        if(c>.85)glow(ctx,gold,x,y,6*size,6*size,.38*strength);
        glow(ctx,grain,x,y,size*travel,size*travel*(1+e*.52),strength);
      }
      ctx.globalCompositeOperation='source-over';
    }

    function gatePaint(t, target) {
      const w=canvas.width,h=canvas.height, aspect=w/h;
      const portrait=aspect<1;
      const fit=portrait ? max(w/1774,h/887) : (aspect>=1.47 ? min(w/1660,h/877) : min(h/880,w/795));
      const pull=sweep(.0,4.77,t);
      const through=sweep(5.85,10.64,t);
      const start=portrait ? 1.32 : 2.62;
      const zoom=1/((1/start)+(1-1/start)*pull-.916*through);
      const scale=zoom*fit;
      const frameY=h*(.5-.058*clamp((1.11-aspect)/.71)*pull*(1-through));
      const cx=w/2,cy=frameY+scale*(-127+127*pull);
      const threshold=ease(8.35,10.37,t);
      ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
      ctx.globalCompositeOperation='source-over';
      ctx.fillStyle='#06070a';ctx.fillRect(0,0,w,h);
      if(t>4.83) {
        // Use the live atlas image. Ease to its real, current CSS camera, even on replay.
        const srcW=city.naturalWidth||city.width, srcH=city.naturalHeight||city.height;
        const cssW=target?.cssW||canvas.clientWidth||w,cssH=target?.cssH||canvas.clientHeight||h;
        const cam=root.AtlasCamera;
        const floor=cam.cover(2896,1448,cssW,cssH);
        const startS=floor*1.24;
        // Finish the camera motion before the final transparent handoff begins.
        const k=sweep(7.09,9.67,t);
        const end=target||{s:floor,x:1448,y:724};
        const s=startS*pow(max(floor,end.s)/startS,k);
        const pan=sweep(6.44,9.10+.45*clamp(1.46-aspect),t);
        const approach=2896*.15*(1-pan);
        const p=cam.constrain({s,x:1448+(end.x-1448)*k+approach,y:750.064+(end.y-750.064)*k},2896,1448,cssW,cssH);
        const r=cam.canvasCity(p,srcW,srcH,w,h,cssW,cssH);
        ctx.drawImage(city,r.x,r.y,r.w,r.h);
        wash(ctx,0,0,w,h,'#f7dba9',.052*(1-k));
      }
      if (threshold<1) {
        ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);ctx.translate(0,-Y);
        doors(t,zoom,scale);
        ctx.drawImage(gate,-X,0,1774,887);
        surround(w/scale,(h+2*Math.abs(h/2-cy))/scale);
        // First the room is dark, then the torches and sky provide grazing light.
        const dusk=1-ease(.46,3.92,t), k=flicker(t);
        const veil=.23+.77*dusk-.23*ease(4.71,6.56,t);
        if (t<6.57) {
          ctx.save();ctx.beginPath();ctx.rect(-3200,-2600,6400,6000);
          ctx.moveTo(-301,770);ctx.lineTo(-301,410);ctx.arc(0,410,301,PI,2*PI);
          ctx.lineTo(301,770);ctx.closePath();ctx.clip('evenodd');
          wash(ctx,-3200,-2600,6400,6000,'#040609',veil);ctx.restore();
        }
        fire(t,ease(1.06,3.15,t));
        ctx.globalCompositeOperation='lighter';
        // Reflected shafts of light stretch along the wet sill and foreground.
        const leak=ease(4.84,6.54,t)*(1-ease(7.3,9.16,t));
        glow(ctx,beam,0,779,38+395*leak,38,.72*leak);
        glow(ctx,beam,0,860,24+416*leak,177,.29*leak);
        glow(ctx,beam,0,416,570,610,.3*leak);
        ctx.globalCompositeOperation='source-over';
        ctx.restore();
        glow(ctx,shade,cx,h/2,w*.66,h*.75,(.93-.49*pull+.12*k)*(1-threshold));
      }
      air(t,w,h,zoom);
      wash(ctx,0,0,w,h,'#020204',.73*(1-ease(.0,.75,t)));
      const credit=ease(3.69,4.33,t)*(1-ease(5.35,6.54,t));
      if (credit>.001) {
        const tw=min(w*.82,h*.645)*(1+.048*ease(2.62,6.65,t));
        const ty=portrait ? min(h*.817,frameY+fit*422+h*.073) : h*.917;
        const shadow=ctx.createLinearGradient(0,ty-tw*.23,0,ty+tw*.12);
        shadow.addColorStop(0,'#03050700');shadow.addColorStop(.64,'#020407aa');shadow.addColorStop(1,'#020307f0');
        ctx.globalAlpha=credit;ctx.fillStyle=shadow;ctx.fillRect(0,ty-tw*.23,w,h);
        ctx.drawImage(title,cx-tw/2,ty-tw*.0875,tw,tw*.175);ctx.globalAlpha=1;
      }
      return 1-ease(9.71,10.8,t);
    }
    // The gift, the witness and the city inside his eye. The timeline is
    // seekable. No per-frame integration, device inputs or random clock.
    const tau=PI*2, dust=field(620);
    const ice=sprite([[0,'#fffaff'],[.04,'#8dfaffdf'],[.20,'#1b93ff77'],[.6,'#3126ee28'],[1,'#2800d800']]);
    const rose=sprite([[0,'#fff4fd'],[.08,'#ff9acaac'],[.3,'#ff0b6c49'],[1,'#fd008000']]);
    const sky=sprite([[0,'#edffff'],[.29,'#9df5ffe7'],[1,'#148eff00']]);
    const core=sprite([[0,'#ffffff'],[.31,'#fffcd9'],[.62,'#ffc473f5'],[.75,'#ff691579'],[1,'#ff551500']]);
    const {origin,titan,world}=images;
    const plates=[grain,sky,grain,grain,sky];
    const pulse=(stamp,x,y,size,a,sy=size)=>glow(ctx,stamp,x,y,size,sy,a);
    const litPath=(color,width,alpha)=>{
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.globalAlpha=clamp(alpha);ctx.stroke();ctx.globalAlpha=1;
    };
    let upper;
    function firmament(){
      if(upper)return upper;
      upper=make(1100,640);const n=upper.getContext('2d');
      n.drawImage(origin,88,55,721,369,0,0,1100,640);
      n.globalCompositeOperation='destination-in';
      const g=n.createLinearGradient(0,0,0,640);
      g.addColorStop(0,'#fff');g.addColorStop(.55,'#fff');g.addColorStop(.77,'#ffffff70');g.addColorStop(1,'#ffffff00');
      n.fillStyle=g;n.fillRect(0,0,1100,640);
      return upper;
    }
    // Place a camera on the source focal point, even when the screen rotates.
    function plate(im,w,h,u,v,s,x,y,angle) {
      const c=cos(angle),q=sin(angle);
      const ax=(w*.5-x)*c+(h*.5-y)*q,ay=(h*.5-y)*c-(w*.5-x)*q;
      const mx=.5*(w*Math.abs(c)+h*Math.abs(q)),my=.5*(w*Math.abs(q)+h*Math.abs(c));
      const vertical=max((my-ay)/v,(my+ay)/(887-v));
      const scale=max(s,(mx-ax)/u,(mx+ax)/(1774-u),.59*vertical);
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
      if(scale<vertical) {
        // Tall screens see the sky above and below the stone relief.
        ctx.fillStyle='#060319';ctx.fillRect(-u,-v-900,1774,2700);
      }
      ctx.drawImage(im,-u,-v,1774,887);
      const skyMix=1-ease(1,1.32,scale/vertical);
      if(skyMix>0){
        ctx.globalAlpha=skyMix;
        for(const [a,b] of [[121-v,-v],[760-v,887-v]]){
          const fade=ctx.createLinearGradient(0,a,0,b);
          fade.addColorStop(0,'#09011e00');fade.addColorStop(.51,'#0a051d82');fade.addColorStop(1,'#060319');
          ctx.fillStyle=fade;ctx.fillRect(-u,a,1774,(b-a)*8);
        }
      }
      if(skyMix>0){ctx.globalCompositeOperation='lighter';
        for(let j=0;j<2;j++){
          ctx.save();ctx.translate(0,j?887-v:-v);ctx.scale(1,j?-1:1);
          ctx.globalAlpha=.83*skyMix;ctx.drawImage(firmament(),-u,-635,1774,820);
          ctx.restore();
        }
        ctx.globalCompositeOperation='source-over';}
      ctx.restore();
      return scale;
    }
    // Expanding bow shocks share an origin with the particles. Distribute
    // directions over a sphere and sort by depth with a bright near pass.
    function burst(t,x,y,r,count=295,heat=1) {
      if(t<=0||t>=1.55) return;
      ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';
      const d=ease(0,.14,t)*(1-ease(.17,1.54,t)),wave=1-exp(-t*3.9);
      for(let i=0;i<count;i++){
        const [a,b,c,f,e,g]=dust[i], z=b*1.98-.99;
        const radius=r*wave*(.16+f*f)*Math.sqrt(1-z*z)/(1-.86*z*wave);
        const angle=a*tau+.14*(g-.5)*t;
        const len=radius*(.025+.27*pow(1-wave,2));
        const bx=cos(angle)*radius,by=sin(angle)*radius;
        const sz=r*(.0007+pow(e,6)*.005)*(1+.72*z);
        if(i%3!==0){
          ctx.beginPath();ctx.moveTo(bx,by);
          ctx.lineTo(bx-cos(angle)*len,by-sin(angle)*len);
          litPath(c<.28?'#8dedff':c<.55?'#ff6994':'#ffcd7a',.38*sz,d*(.35+g*.64));
        }
        pulse(plates[i%5],bx,by,sz*1.5,d);
        if(e>.82)pulse(c<.38?ice:gold,bx,by,sz*10,d*.77);
      }
      ctx.scale(r*wave,r*wave);
      for(let j=0;j<3;j++){
        ctx.beginPath();ctx.arc(0,0,.86+j*.03,0,tau);
        litPath(j===0?'#ff619b':'#ffdb91',.002*(j+1),d*(1-wave)*.9);
      }
      pulse(gold,0,0,1.27,(1-wave)*heat);
      ctx.restore();
    }

    let catchLight;
    function palm(){
      if(catchLight)return catchLight;
      catchLight=make(887,212);
      const d=catchLight.getContext('2d');
      d.drawImage(origin,0,463,1774,424,0,0,887,212);
      d.globalCompositeOperation='multiply';
      const l=d.createLinearGradient(0,0,0,212);
      l.addColorStop(0,'#da816b');l.addColorStop(.53,'#ff9336');l.addColorStop(1,'#140202');
      d.fillStyle=l;d.fillRect(0,0,887,212);
      d.globalCompositeOperation='destination-in';
      const g=d.createRadialGradient(451,45,2,451,45,369);
      g.addColorStop(0,'white');g.addColorStop(.87,'#ffffff3e');g.addColorStop(1,'#ffffff00');
      d.fillStyle=g;d.fillRect(0,0,887,212);
      return catchLight;
    }
    function creation(t,w,h,m) {
      const rise=sweep(0,2.55,t),collapse=sweep(2.43,3.17,t),nova=ease(3.12,3.67,t);
      const x=w*.5,y=h*(.49-.062*rise);
      const s=max(w/1774,h/887*max(.64,ease(.48,1.1,w/h)))*(1.52-.52*rise+.11*collapse);
      const handScale=plate(origin,w,h,888,402,s,x,y,-.105*(1-rise));
      wash(ctx,0,0,w,h,'#02030a',.98-.97*ease(.02,1.73,t));
      const r=m*(.009+.157*rise)*(1-.951*collapse)+m*1.45*nova;
      const power=ease(0,.51,t), k=power*(1-nova);
      ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';
      ctx.save();ctx.rotate(-.105*(1-rise));ctx.scale(handScale,handScale);
      ctx.globalAlpha=clamp((rise*(1-collapse)+nova)*(.8+.19*flicker(t)));
      ctx.drawImage(palm(),-888,61,1774,424);
      pulse(gold,8,276,435,.62*rise*(1-collapse)+.32*nova,67);
      pulse(rose,-265,226,239,.37*rise*(1-collapse),82);
      ctx.restore();
      pulse(rose,0,0,m*.54,k*(.53+.29*rise));
      pulse(gold,0,0,r*4.55,k*.9);
      // Emissive, precessing stream lines. Two different rotations in 3D
      // give each band a near and a far side as the sun collapses.
      const size=r*(1.93+.27*cos(2*t)), spin=1.18*t+4*collapse;
      for(let side=0;side<2;side++){
        if(side===1){
          // A broken photosphere turns through its own lens. Its dark
          // interior is the same eye through which the traveller will pass.
          ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=k;
          ctx.rotate(t*1.04);ctx.beginPath();ctx.arc(0,0,r*.83,0,tau);ctx.clip();
          ctx.drawImage(world,660,231,426,426,-r,-r,2*r,2*r);
          ctx.rotate(-t*2.83);ctx.globalAlpha=.52*k;ctx.drawImage(origin,0,168,385,385,-r,-r,2*r,2*r);
          ctx.restore();
          ctx.beginPath();ctx.arc(0,0,r*.84,0,tau);litPath('#ffcb62',.027*r,k*.85);
          pulse(core,0,0,r*.61,k*.69);
          pulse(gold,0,0,r*2.13,k*.52);
          pulse(gold,0,0,r*7.5,k*.63,r*.14);
        }
        for(let j=0;j<(m<720?20:32);j++){
          const group=j%4, base=j*.265;
          const tilt=group*1.55+sin(t*.97+group)*.6-1.02;
          const rot=spin*.53+group*1.3+.1*sin(base);
          const cs=cos(rot),sn=sin(rot),ct=cos(tilt),st=sin(tilt);
          ctx.beginPath();let down=false;
          for(let n=0;n<=68;n++){
            const u=n*tau/68+base+spin*(1+.09*group);
            const rad=.81+.032*(j%8)+.12*sin(3*u+base+t*2.7)+.03*sin(8*u-3*t);
            const a=rad*cos(u),b=rad*sin(u),f=.092*cos(2*u+spin+base);
            const z=b*st+f*ct, v=b*ct-f*st, proj=size/(1-z*.26);
            const xx=(a*cs-v*sn)*proj,yy=(v*cs+a*sn)*proj;
            if((z>=0?1:0)!==side){ down=false;continue; }
            if(down)ctx.lineTo(xx,yy);else ctx.moveTo(xx,yy);
            down=true;
            if(n===9||n===37) {
              pulse(group===3?ice:gold,xx,yy,r*.24,k*.85);
              pulse(group===3?sky:grain,xx,yy,r*.028,k);
            }
          }
          litPath(['#ff883f','#ee427a','#ffda87','#4cceff'][group],m*(.0006+j%3*.00045),k*(.32+.15*sin(j+t)));
        }
      }
      for(let i=0;i<(m<720?342:dust.length);i++) {
        const [a,b,c,f,e,g]=dust[i], frac=(b+.28*t+.09*t*e)%1;
        const dist=(.6+pow(frac,2)*5)*size;
        const angle=a*tau-.76*t+frac*3.83-collapse*4.5;
        const px=dist*cos(angle),py=dist*sin(angle)*(.45+.44*c);
        const sz=(.0007+.005*f*f)*m*(.5+frac),amp=k*sin(PI*frac);
        pulse(plates[i%5],px,py,sz,amp);
        if(g>.925)pulse(a>.45?ice:gold,px,py,sz*8,amp*.74);
      }
      const spark=ease(.01,.28,t);
      pulse(gold,0,0,m*(.07+.33*flicker(t)),spark*(1-.75*rise+.75*collapse));
      pulse(grain,0,0,m*.011,spark);
      pulse(gold,0,0,m*(.45+.78*collapse),spark*(.48+.51*collapse),m*.014);
      pulse(ice,0,0,m*.016,spark*.68,m*.29);
      pulse(core,0,0,m*nova*1.85,.84);
      ctx.restore();
    }

    // Volumetric debris drifts across the sculpted stone at a slower rate
    // than the shock front. Each chip has a gold bevel and a cold reverse.
    function marble(t,w,h,m) {
      const clock=t-3.3;
      ctx.save();ctx.translate(w/2,h/2);
      for(let i=0;i<96;i++){
        const [a,b,c,f,e,g]=dust[i],z=(clock*(.09+.17*f)+e)%1;
        const angle=a*tau+.12*clock*(c-.5),k=1/(1.12-z);
        const r=(.23+.68*b)*m*k;
        const x=cos(angle)*r,y=sin(angle)*r-.03*m;
        if(Math.abs(x)>.65*w||Math.abs(y)>.65*h)continue;
        const sz=(.0014+.006*g*g)*m*k;
        ctx.save();ctx.translate(x,y);ctx.rotate(2*a+clock*(c-.5)*3.8);
        ctx.scale(sz,sz*(.32+.8*Math.abs(cos(f+clock*3.1))));
        ctx.globalAlpha=ease(0,.27,z)*(1-ease(.84,1,z))*(1-ease(5.72,6.39,t));
        ctx.beginPath();ctx.moveTo(-1,-.45);ctx.lineTo(.22,-1.1);ctx.lineTo(.93,.07);
        ctx.lineTo(.76,.75);ctx.lineTo(-.67,.27);ctx.closePath();
        ctx.fillStyle=i%2?'#2b1728':'#1c1533';ctx.fill();
        ctx.strokeStyle=x<0?'#5ec3ef':'#e88543';ctx.lineWidth=.046;ctx.stroke();
        ctx.beginPath();ctx.moveTo(-1,-.45);ctx.lineTo(.22,-1.1);ctx.lineTo(.17,-.47);
        ctx.lineTo(-.67,.27);ctx.closePath();ctx.fillStyle=x<0?'#937fac':'#ad6038';ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    // District emblems in canonical atlas order, from city-atlas/atlas.json.
    const badges=images.arcade ? [
      [new Path2D('M2 21h20M4 18h16M5 17v-5h14v5M3 11h18M5 10a7 7 0 0 1 14 0M12 3V1M12 4c-2 2-2 4-2 6M9 13v4M15 13v4'),'#b7efff'], // sanctum
      [new Path2D('M2 9h20L12 3 2 9ZM3 18h18M1 21h22M5 10v7m5-7v7m4-7v7m5-7v7'),'#ffe8a0'], // acropolis
      [new Path2D('M12 2v18M7 21h10M3 7q3 0 9-2 6 2 9 2M5 7l-4 8h8L5 7ZM1 15q4 6 8 0M19 7l-4 8h8l-4-8Zm-4 8q4 6 8 0'),'#fff3cd'], // civic-forum
      [new Path2D('M2 11 12 3l10 8M5 9v12h14V9M17 6V3h2v5M12 18c-5-1 0-5 0-8 1 3 6 7 0 8Z'),'#ffb68b'], // hearth-district
      [new Path2D('M5 4h14l3 6H2ZM2 10a3 3 0 0 0 5 2 4 4 0 0 0 5 0 4 4 0 0 0 5 0 3 3 0 0 0 5-2M4 14v6h16v-6M8 20v-4h4v4M9 4l-2 6m8-6 2 6'),'#72ffe3'], // agora
      [new Path2D('M2 21h20M4 21V4l4-2 4 2 4-2 4 2v17M4 8h16M9 21v-7a3 3 0 0 1 6 0v7M8 5h.1m8 0h.1'),'#ffbfff'], // old-town
      [new Path2D('M6 2C2 3 3 7 5 10S3 18 12 19Q21 18 19 10C20 7 22 3 18 2M5 7h14M9 7v9m3-9v12m3-12v9M7 22h10'),'#ff667c'], // theatre
      [new Path2D('M1 7h9V5h12v5h-4c-4 2-4 5 0 7l2 2v1H6v-1l3-2q3-3 0-5C6 12 2 10 1 7ZM10 10h8'),'#ffa958'], // foundry-quarter
      [new Path2D('M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM12 8v14M7 10h10M2 14c1 4 5 6 10 8 5-2 9-4 10-8M2 18v-4l4 1m12 0 4-1v4'),'#80cbff'], // harbor
    ] : [];
    // A small beaten-brass insert in the spandrel, painted once per district.
    // Its two screen axes follow the stone. At grazing angles we see an edge,
    // never an upright badge hovering in the middle of an open arch.
    const dies=[];
    function die(id){
      if(dies[id])return dies[id];
      const [mark,tint]=badges[id],stamp=make(128,128),d=stamp.getContext('2d');
      d.translate(64,64);
      const rim=d.createLinearGradient(-48,-56,20,57);
      for(const [t,c] of [[0,'#ffe0a8'],[.16,'#452331'],[.36,'#ffda92'],[.68,'#80422e'],[.95,'#2d1521'],[1,'#ffdc83']])rim.addColorStop(t,c);
      d.beginPath();d.arc(0,0,61,0,tau);d.fillStyle=rim;d.fill();
      const face=d.createRadialGradient(-18,29,5,0,0,56);
      face.addColorStop(0,'#a26038');face.addColorStop(.71,'#492129');face.addColorStop(.93,'#211520');face.addColorStop(1,'#f1b66c');
      d.beginPath();d.arc(0,0,53,0,tau);d.fillStyle=face;d.fill();
      d.scale(3.45,3.45);d.translate(-12,-12);
      d.lineCap=d.lineJoin='round';d.lineWidth=2.45;d.strokeStyle='#291321';d.stroke(mark);
      d.translate(-.22,-.55);d.strokeStyle='#e8b074';d.lineWidth=1.82;d.stroke(mark);
      d.translate(-.04,-.21);d.strokeStyle=tint;d.lineWidth=.73;d.stroke(mark);
      return dies[id]=stamp;
    }
    function inlay(id,a,b,c,d,heat,sunlight,alpha){
      const ux=b.x-a.x,uy=b.y-a.y,vx=(c.x+d.x-a.x-b.x)*.5,vy=(c.y+d.y-a.y-b.y)*.5;
      const area=Math.abs(ux*vy-uy*vx);
      if(area<520)return;
      const x=(a.x+b.x)*.5+vx*.141,y=(a.y+b.y)*.5+vy*.141;
      ctx.save();
      ctx.transform(ux*.073,uy*.073,vx*.099,vy*.099,x,y);
      ctx.globalAlpha=alpha*(.42+.49*sunlight);
      ctx.drawImage(die(id),-1,-1,2,2);
      ctx.globalCompositeOperation='lighter';
      pulse(gold,0,-.27,3.25,alpha*(.06+.58*heat),1.7);
      ctx.restore();
    }
    // The aperture in the stone is a registered, feathered second exposure.
    // 903,402 is the pupil centre in the 1774x887 source, not the eye centre.
    let eye,cut,night,glimpse,mirror,crop,disposed=false;
    // Give the decoder the independent harbour crop during the opening.
    // Release either result even when Skip precedes bitmap completion.
    const focus=city?.naturalWidth/2896;
    let cropWork;
    if(origin&&focus&&typeof root.createImageBitmap==='function'&&root.requestIdleCallback){
      cropWork=root.requestIdleCallback(()=>{
        if(disposed||glimpse)return;
        root.createImageBitmap(city,Math.round(897*focus),Math.round(173*focus),
          Math.round(1200*focus),Math.round(1200*focus),
          {resizeWidth:768,resizeHeight:768,resizeQuality:'medium'}).then(result=>{
            if(disposed||glimpse)result.close();else crop=result;
          }).catch(()=>{ /* Synchronous crop remains available. */ });
      },{timeout:2200});
    }
    // Feather the surface reflection independently from the opening pupil.
    // The smaller real harbour appears again inside the last rotating ring.
    function reflection(source,landfall) {
      const plate=make(landfall?768:320,landfall?768:160);
      const c=plate.getContext('2d'),w=plate.width,h=plate.height;
      if(landfall&&crop){
        c.drawImage(crop,0,0,w,h);crop.close();crop=null;
      }else if(landfall) {
        const k=source.naturalWidth/2896;
        c.drawImage(source,897*k,173*k,1200*k,1200*k,0,0,w,h);
      }
      else c.drawImage(source,0,0,w,h);
      c.globalCompositeOperation='destination-in';
      c.scale(w/2,h/2);
      const edge=c.createRadialGradient(1,1,.03,1,1,1);
      edge.addColorStop(0,'#fff');edge.addColorStop(landfall?.69:.25,'#fffe');
      edge.addColorStop(landfall?.89:.72,'#fff7');edge.addColorStop(1,'#fff0');
      c.fillStyle=edge;c.fillRect(0,0,2,2);
      return plate;
    }
    function socket() {
      if(eye)return eye;
      eye=make(1410,705);
      const d=eye.getContext('2d');
      d.drawImage(images.opal,0,0,1410,705);
      d.globalCompositeOperation='destination-in';
      d.translate(714,355);d.scale(670,338);
      const g=d.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'white');g.addColorStop(.59,'white');
      g.addColorStop(.8,'#ffffff80');g.addColorStop(1,'#ffffff00');
      d.fillStyle=g;d.fillRect(-2,-2,4,4);
      return eye;
    }
    function witness(t,w,h,m) {
      const wake=sweep(3.21,4.46,t),steer=sweep(4.78,5.62,t);
      const rush=clamp((t-4.87)/1.43);
      const x=w*.5,y=h*(.5-.056*(1-steer));
      // Keep both temples in the portrait frame until the directed eye move.
      const fit=max(w/1774,h/887*min(1,max(.54,w/h*1.29)));
      // Accelerating dolly. Reach the iris while it is still sharply resolved.
      const k=fit*(1.07+.45*(1-wake))*exp(3.97*rush*rush);
      const u=887+172*steer,v=408-127*steer;
      const turn=-.115*(1-wake)+.055*sin(PI*steer)-.04*steer;
      const sc=plate(titan,w,h,u,v,k,x,y,turn);
      wash(ctx,0,0,w,h,'#130622',.05+.37*(1-wake));
      for(const side of [-1,1]){
        const open=ease(4.16+side*.07,4.94+side*.07,t);
        if(!open)continue;
        const dx=(side<0?718:1059)-u,dy=281-v;
        const px=x+sc*(dx*cos(turn)-dy*sin(turn)),py=y+sc*(dy*cos(turn)+dx*sin(turn));
        if(px<-184*sc||px>w+184*sc)continue;
        ctx.save();ctx.translate(px,py);ctx.rotate(turn);ctx.scale(side*sc,sc);
        // The upper lid rises away from a fixed lower rim.
        ctx.save();ctx.globalAlpha=ease(.0,.38,open);
        ctx.translate(0,20*(1-open));ctx.scale(1,.18+.82*open);
        ctx.drawImage(socket(),-135.45,-60.3,266.1,133.05);
        ctx.restore();
        ctx.globalCompositeOperation='lighter';
        pulse(side<0?ice:gold,-5,19,96,open*(.23+.52*flare(t-4.93,.21)),40);
        pulse(gold,6,24,51,open*.36,5);
        // Cornea catches the approaching architecture as a glancing reflection.
        if(open>.55) {
          mirror??=reflection(world,false);
          ctx.globalAlpha=.32*ease(.55,1,open);
          ctx.drawImage(mirror,-57+(t-5)*9,-13,109,33);
          pulse(sky,-19+4*sin(t*4.5),-3,2.1,.76,2.9);
          pulse(gold,-2,9,19,.56*flare(t-4.95,.3),1.7);
        }
        ctx.restore();
      }
      marble(t,w,h,m);
      if(t<=5.52)return;
      // The pupil fills with an actual view down the aqueduct, then the
      // coronal fibres streak OUT of the socket across the lens.
      const inside=sweep(5.52,6.3,t), r=7.8*sc*ease(5.52,5.7,t)+Math.hypot(w,h)*.60*pow(inside,4);
      ctx.save();
      ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.clip();
      ctx.translate(x,y);ctx.scale(.42+.58*inside,.42+.58*inside);
      ctx.translate(-w/2,-h/2);
      well(t,w,h,m);wash(ctx,0,0,w,h,'#100418',.89*(1-inside));
      ctx.restore();
      ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';
      for(let i=0;i<136;i++){
        const [a,b,c,d]=dust[i],ang=tau*a+.21*inside;
        const len=(.5+b*1.3)*sin(inside*PI);
        ctx.beginPath();
        for(let j=0;j<10;j++){
          const v=j/9,rr=r*(.97+len*v),theta=ang+.05*sin(v*6+d*44)*v+.16*v*inside;
          ctx.lineTo(cos(theta)*rr,sin(theta)*rr);
        }
        litPath(i%4?'#ff8932':'#7df9ff',max(.65,m*.002*c),.78*pow(sin(PI*inside),2)*d);
      }
      pulse(gold,0,0,r*2.8,sin(PI*inside)*.69);
      ctx.restore();
    }
    // A pre-cut front and shadowed reverse for a single open architectural bay.
    // Preserve the hanging lamps and the negative spaces above the water.
    function relief(){
      if(cut)return;
      cut=make(780,780);night=make(780,780);
      const d=cut.getContext('2d'),e=night.getContext('2d');
      d.save();d.scale(780/1254,780/1254);
      d.beginPath();d.moveTo(3,0);d.lineTo(1251,0);d.lineTo(1230,1254);
      d.lineTo(1115,1254);d.lineTo(1115,712);d.bezierCurveTo(1065,274,210,222,137,721);
      d.lineTo(136,1254);d.lineTo(14,1254);d.closePath();
      for(let i=0;i<10;i++){
        const x=105+i*116.4;
        d.moveTo(x-40,94);d.bezierCurveTo(x-40,24,x+40,24,x+40,94);d.closePath();
      }
      d.clip('evenodd');d.drawImage(images.arcade,0,0,1254,1254);d.restore();
      e.drawImage(cut,0,0);e.globalCompositeOperation='source-atop';
      const shade=e.createLinearGradient(0,0,0,780);
      shade.addColorStop(0,'#30123f4a');shade.addColorStop(.42,'#210b3fb8');shade.addColorStop(1,'#040424c9');
      e.fillStyle=shade;e.fillRect(0,0,780,780);
    }
    // Every bay is hinged about its cornice. Cornice vertices are shared in
    // world space. Per-bay rotation turns the piers through the ring plane.
    // The two triangles have separate texture gradients on foreshortened faces.
    function facet(im,a,b,c,flip,channel=false) {
      const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-a.x,vy=c.y-a.y;
      if(Math.abs(ux*vy-uy*vx)<1)return;
      ctx.save();ctx.transform(ux,uy,vx,vy,a.x,a.y);
      ctx.beginPath();ctx.moveTo(-.002,-.002);ctx.lineTo(1.004,-.002);ctx.lineTo(-.002,1.004);ctx.closePath();ctx.clip();
      if(flip){ctx.translate(1,1);ctx.scale(-1,-1);}
      if(channel)ctx.drawImage(im,47,62,684,16,-.002,0,1.004,1);
      else ctx.drawImage(im,-.002,0,1.004,1);
      ctx.restore();
    }
    function arcades(t,w,h,m) {
      relief();
      const clock=t-6.3, flip=sweep(6.72,9.06,t), gather=sweep(8.51,9.7,t);
      const approach=ease(6.05,7.38,t), turn=.12*clock+.29*flip;
      const banks=[], portrait=w<h, radius=m*(portrait?.483:.418);
      const lens=3.85, cx=w*.5+.075*m*sin(1.9*clock)*(1-gather);
      const cy=h*.5+.064*m*cos(2.3*clock)*(1-gather);
      // Same nine attacks as Tide of Brass. Heat travels around the
      // channels, starting on the note and cooling across the next bay.
      const bell=i=>flare(t-(6.24+.48*i-.017*i*i)-.045,.146);
      for(let ring=0;ring<3;ring++){
        const n=[18,14,10][ring],radius3=[1.49,1.05,.69][ring];
        const spin=[.21,-.34,.36][ring]*clock-.48*ring;
        const tilt=[.36+flip*2.46,.66-flip*2.33,-.42+flip*1.35][ring]*(1-.96*gather);
        const bank=turn+ring*1.29+(portrait?.51:0);
        const depth=[.66,-.21,-.71][ring]+.31*sin(clock*1.56+ring)*(1-gather);
        const full=radius3*(1+.54*(1-approach)+.12*gather);
        const width=2*full*sin(PI/n);
        function project(u,r,d){
          const X=r*cos(u),Y=r*sin(u)*cos(tilt)-d*sin(tilt);
          const z=r*sin(u)*sin(tilt)+d*cos(tilt)+depth;
          const k=radius*lens/max(.26,lens-z);
          return {x:cx+k*(X*cos(bank)-Y*sin(bank)),y:cy+k*(Y*cos(bank)+X*sin(bank)),z,k};
        }
        for(let i=0;i<n;i++) {
          const u=spin+tau*i/n,v=u+tau/n;
          // Adjacent bays must share BOTH endpoints of each pier. A separate
          // angle per face used to pull the feet of the columns apart.
          const fold=angle=>PI*(.38-.32*cos(tau*flip+angle*2))*(1-gather)*(.26+.74*approach);
          const reach=width*(.73+.055*ring);
          const foot=angle=>project(angle,full+reach*cos(fold(angle)),reach*sin(fold(angle)));
          const a=project(u,full,0),b=project(v,full,0),c=foot(u),d=foot(v);
          const hinge=fold((u+v)/2);
          const e=project(u,full,-width*.096),f=project(v,full,-width*.096);
          const box=[a,b,c,d];
          if(box.every(p=>p.x<-10)||box.every(p=>p.x>w+10)||box.every(p=>p.y<-10)||box.every(p=>p.y>h+10))continue;
          banks.push({a,b,c,d,e,f,z:(a.z+b.z+c.z+d.z)*.25,
            oblique:cos(tilt)*cos(hinge)+sin(tilt)*sin(hinge)*sin(u),
            heat:bell(Math.floor(9*i/n)),id:ring===0&&i%2===0?i/2:-1});
        }
      }
      banks.sort((a,b)=>a.z-b.z);
      for(const {a,b,c,d,e,f,z,oblique,heat,id} of banks){
        const alpha=clamp(.92+.18*z)*ease(5.8,6.38,t);
        if(alpha<.01)continue;
        ctx.globalAlpha=alpha;
        const sunlight=ease(-.21,.56,oblique+.26*heat);
        ctx.fillStyle=z>0?'#134555':'#311343';
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(f.x,f.y);ctx.lineTo(e.x,e.y);ctx.closePath();ctx.fill();
        if(Math.hypot(a.x-e.x,a.y-e.y)>3){
          facet(night,a,b,e,false,true);facet(night,f,e,b,true,true);
        }
        // Keep detail in the reverse and roll the light over the face.
        if(sunlight<.98){
          facet(night,a,b,c,false);facet(night,d,c,b,true);
        }
        if(sunlight>.02){
          ctx.globalAlpha=alpha*sunlight;
          facet(cut,a,b,c,false);facet(cut,d,c,b,true);
        }
        // The springing line is stone edged with copper, seen in the
        // plane of the pier feet. Narrow the highlight on a receding face.
        const dx=d.x-c.x,dy=d.y-c.y;
        const vx=(a.x+b.x-c.x-d.x)*.5,vy=(a.y+b.y-c.y-d.y)*.5;
        const thickness=Math.abs(dx*vy-dy*vx)/max(1,Math.hypot(dx,dy));
        if(thickness>24){
          ctx.save();ctx.transform(dx,dy,.046*vx,.046*vy,c.x,c.y);
          ctx.globalAlpha=alpha;
          ctx.drawImage(sunlight>.49?cut:night,47,62,684,16,0,-.23,1,.99);ctx.restore();
        }
        ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(d.x,d.y);
        litPath('#321e2c',max(.68,.012*thickness),alpha);
        litPath(z>0?'#ffcc83':'#a78896',max(.42,.004*thickness),alpha*(.29+.41*sunlight+.25*heat));
        if(heat>.025){
          ctx.globalCompositeOperation='lighter';
          const w=Math.hypot(a.x-b.x,a.y-b.y);
          pulse(gold,(a.x+b.x)*.5,(a.y+b.y)*.5,w*.81,heat*alpha*.89);
          ctx.globalCompositeOperation='source-over';
        }
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
        litPath(z>0?'#c0ffff':'#ffa184',max(.75,.003*a.k),alpha*.86);
        if(id>=0)inlay(id,a,b,c,d,heat,sunlight,alpha);
      }
      ctx.globalAlpha=1;
    }
    function well(t,w,h,m) {
      const flight=sweep(6.01,9.66,t),fall=sin(PI*flight);
      const far=max(w/1774,h/887*(w<h?.68:1));
      plate(world,w,h,865,446,far*(1.46-.42*flight),
         w/2-.17*m*fall,h/2+.13*m*fall,-.17+.29*flight);
      // The plane of the city falls away. Arches continue moving in
      // silhouette against the nebula, then rejoin the central sun.
      const voiding=sweep(6.66,7.67,t)*(1-sweep(7.87,9.37,t));
      ctx.save();ctx.globalAlpha=.88*voiding;

      const z=max(w/1510,h/446);
      ctx.drawImage(origin,0,0,1774,457,w/2-z*887,h/2-z*227,1774*z,457*z);
      ctx.restore();
      wash(ctx,0,0,w,h,'#14042c',.025+.13*fall);
      ctx.globalCompositeOperation='lighter';
      pulse(rose,w*.5,h*.46,m*1.28,voiding*.54);
      pulse(ice,w*.5,h*.49,m*1.09,voiding*.79,m*.47);
      ctx.globalCompositeOperation='source-over';
      const horizon=sweep(6.93,7.74,t)*(1-sweep(8.32,9.23,t));
      if(horizon>.001){
        glimpse??=reflection(city,true);
        const width=m*(.32+.39*sweep(6.92,9.2,t));
        ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-.18*(1-flight));
        ctx.globalAlpha=horizon;
        ctx.drawImage(glimpse,-width*.5,-width*.5,width,width);
        ctx.globalCompositeOperation='lighter';
        // A film of hot glass around the harbour echoes the earlier photosphere.
        const size=width*.435;
        pulse(gold,0,-size*.64,width*.56,horizon*.58,size*.18);
        pulse(ice,-size*.5,size*.52,size*1.08,horizon*.36);
        const a=-1.8+1.15*(t-7.1);
        for(const side of [0,PI]){
          ctx.beginPath();ctx.arc(0,0,size,a+side-1.91,a+side);
          litPath(side?'#82dafa':'#ffd296',max(.8,.006*size),.77*horizon);
          const x=cos(a+side)*size,y=sin(a+side)*size;
          pulse(side?ice:gold,x,y,size*.72,horizon*.98);
          pulse(grain,x,y,size*.035,horizon);
        }
        ctx.restore();
      }
      arcades(t,w,h,m);
      ctx.save();ctx.globalCompositeOperation='lighter';
      const cx=w*.5,cy=h*.5;
      pulse(gold,cx,cy,m*1.19,voiding*(.87-.79*horizon),m*.054);
      pulse(grain,cx,cy,m*.051,voiding*.78*(1-horizon));
      for(let i=0;i<115;i++){
        const [a,b,c,f,e]=dust[i],z=(b+t*(.19+f*.26)+.25*flight)%1;
        const k=1/(1.04-z),r=m*k*(.10+.17*c),theta=a*tau-.43*t;
        const x=cx+cos(theta)*r,y=cy+sin(theta)*r;
        const d=m*.0016*k*(.35+e*1.5);
        pulse(plates[i%5],x,y,d,sin(PI*z));
        if(e>.72)pulse(a>.5?rose:ice,x,y,d*10,.74*sin(PI*z));
      }
      pulse(ice,cx-.43*m*fall,cy-.34*m,m*.56,fall*.74);
      pulse(rose,cx+.37*m*fall,cy+.32*m,m*.48,fall*.79);
      const crush=flare(t-9.55,.21);
      pulse(gold,cx,cy,m*.74,crush,m*.12);
      pulse(core,cx,cy,m*.084,crush*.86);
      ctx.restore();
    }
    // 14 radial cleavages, three depths. Freeze a single exposure on impact
    // and send its 42 independently pitching shards past the camera.
    let glass;
    function fracture(t,w,h,m) {
      const r=Math.hypot(w,h)*.63;
      const u=t-9.70;
      if(!glass||glass.width!==w||glass.height!==h) {
        // Paint the exposure directly onto the shard texture. Reading back
        // the entire display canvas here forced a stall on the impact beat.
        const frame=make(w,h),live=ctx;
        try{
          ctx=frame.getContext('2d',{alpha:false});
          ctx.fillStyle='#07020d';ctx.fillRect(0,0,w,h);
          well(9.70,w,h,m);glass=frame;
        }finally{ctx=live;}
      }
      // Before the first gap opens one full exposure suffices. The bronze
      // drawing underneath and the 42 separate crops would all be invisible.
      const bonded=u<=.12;
      if(bonded)ctx.drawImage(glass,0,0);else gatePaint(t-offset);
      ctx.save();ctx.translate(w/2,h/2);
      const point=(i,j)=>{
        if(!j)return [0,0];
        const [a,b]=dust[(i%14)+j*14],ang=i*tau/14+.052*(a-.5)+.088*(j%2);
        const rr=j===3?r:m*(j===1?.124+b*.089:.324+b*.135);
        return [cos(ang)*rr,sin(ang)*rr];
      };
      for(let j=3;j>=1;j--)for(let i=0;i<14;i++){
        const [a,b,c,d,e,f]=dust[i+14*j];
        // An initial hold makes the cracks readable. The centre releases
        // before the perimeter, leaving the gate visible between the shards.
        const p=clamp((u-.12-((j-1)*.085+.16*c))/(1.38+.39*d));
        if(p===1)continue;
        const pts=[point(i,j-1),point(i,j),point(i+1,j),point(i+1,j-1)];
        const xx=pts.map(q=>q[0]),yy=pts.map(q=>q[1]);
        const l=min(...xx),top=min(...yy),rw=max(...xx)-l,rh=max(...yy)-top;
        const x=l+rw*.5,y=top+rh*.5,z=p*p*(.7+b*.28);
        const edge=ease(.01,.22,u)*(1-ease(.62,.96,p));
        const flareAngle=flare(p-.21-.27*e,.083);
        const k=1/(1-z),jump=p*.22+p*p*(.66+c),phi=p**1.24*(a-.47)*3.95;
        ctx.save();
        ctx.translate((x*(1+jump)+(e-.5)*m*.54*z)*k,(y*(1+jump)+(f-.5)*m*.58*z)*k);
        ctx.rotate(phi);ctx.scale(k*cos(p*(1.2+5*f)),k*cos(p*e*3.5));ctx.translate(-x,-y);
        ctx.beginPath();ctx.moveTo(...pts[0]);for(let v=1;v<4;v++)ctx.lineTo(...pts[v]);ctx.closePath();
        litPath('#130726',m*(.002+.014*p),edge);
        litPath(i%2?'#269bbb':'#e8732c',m*(.001+.007*p),edge);
        if(bonded){ctx.restore();continue;}
        ctx.save();ctx.clip();ctx.globalAlpha=1-ease(.64,.98,p);
        ctx.drawImage(glass,l+w/2-1,top+h/2-1,rw+2,rh+2,l-1,top-1,rw+2,rh+2);
        wash(ctx,l,top,rw,rh,i%3?'#140b32':'#06427c',.35*flare(p-.39,.16));
        if(flareAngle>.02){
          const g=ctx.createLinearGradient(l,top,l+rw,top+rh);
          g.addColorStop(0,'#06032800');g.addColorStop(.38,'#56cbdd4d');
          g.addColorStop(.49,'#fff8ecdc');g.addColorStop(.7,'#ff73844d');g.addColorStop(1,'#2c006200');
          wash(ctx,l,top,rw,rh,g,flareAngle*.88);
        }
        ctx.restore();litPath(i%4?'#ffcb74':'#39ddff',m*(.0008+.001*k),ease(0,.12,u)*(1-p));ctx.restore();
      }
      ctx.restore();
      burst((t-9.70)*.80,w/2,h/2,max(w,h)*.72,215);
      ctx.save();ctx.globalCompositeOperation='lighter';
      pulse(gold,w/2,h/2,m*1.1,flare(u-.11,.23),m*.074);
      pulse(gold,w/2,h/2,m*.64,flare(u-.14,.28));ctx.restore();
    }

    function paint(t,target) {
      // Static replay intentionally loads no cosmic assets. Bypass all cuts.
      if(!origin)return gatePaint(4.31,target);
      if(t>=11.96) {
        if(glass){glass.width=1;glass=null;}
        return gatePaint(t-offset,target);
      }
      const w=canvas.width,h=canvas.height,m=min(w,h);
      ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      ctx.fillStyle='#07020d';ctx.fillRect(0,0,w,h);
      if(t<3.63)creation(t,w,h,m);
      if(t>3.21&&t<6.30){
        ctx.save();
        if(t<3.63){
          const rad=Math.hypot(w,h)*.64*ease(3.21,3.63,t);
          ctx.beginPath();ctx.arc(w/2,h*.428,rad,0,tau);ctx.clip();
        }
        witness(t,w,h,m);ctx.restore();
        burst(t-3.21,w/2,h*.428,max(w,h)*.88,500,1.9);
      }
      if(t>=6.30&&t<9.70)well(t,w,h,m);
      if(t>=9.70)fracture(t,w,h,m);
      if(t<9.70){
        ctx.save();ctx.globalCompositeOperation='lighter';
        pulse(gold,w/2,h*.428,m*1.85,flare(t-3.35,.145),m*.082);
        pulse(rose,w/2,h*.428,m*1.26,.74*flare(t-3.38,.23));
        ctx.restore();
        pulse(shade,w/2,h/2,w*.71,.55,h*.76);
      }
      return 1;
    }

    return {paint, dispose(){disposed=true;if(cropWork)root.cancelIdleCallback(cropWork);crop?.close();crop=null;for(const buffer of [...dies,metal,light,glass,eye,cut,night,upper,catchLight,mirror,glimpse])if(buffer)buffer.width=buffer.height=1;}};
  }
  root.FirstFireScene = {create,duration,still:12.08};
})(typeof window==='undefined' ? globalThis : window);
