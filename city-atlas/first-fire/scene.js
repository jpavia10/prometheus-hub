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
    const ctx = canvas.getContext('2d');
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
      const credit=ease(2.57,3.95,t)*(1-ease(5.10,6.39,t));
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
    const {origin,titan,harbor}=images;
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
      if(scale<vertical){
        for(const [a,b] of [[121-v,-v],[760-v,887-v]]){
          const fade=ctx.createLinearGradient(0,a,0,b);
          fade.addColorStop(0,'#09011e00');fade.addColorStop(.51,'#0a051d82');fade.addColorStop(1,'#060319');
          ctx.fillStyle=fade;ctx.fillRect(-u,a,1774,(b-a)*8);
        }
      }
      if(scale<vertical){ctx.globalCompositeOperation='lighter';
        for(let j=0;j<2;j++){
          ctx.save();ctx.translate(0,j?887-v:-v);ctx.scale(1,j?-1:1);
          ctx.globalAlpha=.83;ctx.drawImage(firmament(),-u,-635,1774,820);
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
          ctx.drawImage(origin,1350,80,398,398,-r,-r,2*r,2*r);
          ctx.rotate(-t*2.83);ctx.globalAlpha=.52*k;ctx.drawImage(origin,0,168,385,385,-r,-r,2*r,2*r);
          ctx.restore();
          ctx.beginPath();ctx.arc(0,0,r*.84,0,tau);litPath('#ffcb62',.027*r,k*.85);
          pulse(core,0,0,r*.61,k*.69);
          pulse(gold,0,0,r*2.13,k*.52);
          pulse(gold,0,0,r*7.5,k*.63,r*.14);
        }
        for(let j=0;j<32;j++){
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
      for(let i=0;i<dust.length;i++) {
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

    // The aperture in the stone is a registered, feathered second exposure.
    // 903,402 is the pupil centre in the 1774x887 source, not the eye centre.
    let eye;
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
      const wake=sweep(3.21,4.46,t),steer=sweep(4.45,5.68,t);
      const rush=clamp((t-4.73)/1.57);
      const x=w*.5,y=h*(.5-.056*(1-steer));
      const fit=max(w/1774,h/887*min(1,max(.66,w/h*1.61)));
      // Accelerating dolly. Reach the iris while it is still sharply resolved.
      const k=fit*(1.08+.45*(1-wake))*exp(3.97*rush*rush);
      const u=887+172*steer,v=398-117*steer;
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
          ctx.save();ctx.translate(0,4);ctx.scale(1,.35);
          ctx.beginPath();ctx.arc(0,0,48,0,tau);ctx.clip();
          ctx.globalAlpha=.23*ease(.55,1,open);
          ctx.drawImage(harbor,-135+(t-5)*21,-40,170,90);ctx.restore();
          pulse(sky,-23+4*sin(t*4.5),-1,2,.86,4);
        }
        ctx.restore();
      }
      if(t<=5.34)return;
      // The pupil fills with the harbor at sundown, then the
      // coronal fibres streak OUT of the socket across the lens.
      const inside=sweep(5.42,6.3,t), r=7.8*sc+Math.hypot(w,h)*.60*pow(inside,4);
      ctx.save();
      ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.clip();
      ctx.translate(x,y);ctx.scale(.42+.58*inside,.42+.58*inside);
      ctx.translate(-w/2,-h/2);
      crossing(t,w,h,m);wash(ctx,0,0,w,h,'#100418',.89*(1-inside));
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
    // The flame on the sail meets its twin on the doors. Everything in this
    // shot, including the reflected light, lives in harbor.jpg coordinates.
    function crossing(t,w,h,m){
      const glide=clamp((t-5.4)/4.3), approach=sweep(6.9,10.06,t);
      const sailX=1423,sailY=297;
      const cover=max(w/1774,h/887);
      const scale=cover*(1.08+.40*(1-glide)**2+1.76*approach**2);
      const x=clampX(w/2-(sailX-225*(1-approach)**2)*scale,w-1774*scale);
      const y=clampX(h/2-(sailY+158*(1-approach))*scale,h-887*scale);
      function clampX(value,lo){return max(lo,min(0,value));}
      const sun=flare(t-6.48,.70),wake=sweep(5.68,6.69,t);
      ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
      ctx.drawImage(harbor,0,0,1774,887);
      // Cool foreground and sky give way to amber light low over the water.
      const air=ctx.createLinearGradient(0,0,0,887);
      air.addColorStop(0,'#0b143a66');air.addColorStop(.28,'#31113d17');
      air.addColorStop(.73,'#08183455');air.addColorStop(1,'#08091dbd');
      ctx.fillStyle=air;ctx.fillRect(0,0,1774,887);
      wash(ctx,0,0,1774,887,'#080823',.32*(1-wake)+.21*approach);
      ctx.globalCompositeOperation='lighter';
      pulse(gold,1658,181,375,.53+.39*sun);
      pulse(grain,1658,181,14,.7+.3*sun,8);
      pulse(gold,1658,181,732,.66+.27*sun,24);
      pulse(ice,1186,446,406,.23*(1-approach),85);
      // Wave crests become wider and slower in perspective. Two broken
      // reflections stay on water, clear of the hull and stone quay.
      for(let i=0;i<300;i++){
        const [a,b,c,d,e,f]=dust[i],v=b*b;
        const u=i<190?1659:1104;
        const yy=508+363*v+1.65*sin(t*1.9+c*31);
        const xx=u+(a-.5)*(72+232*v)+sin(t*1.2+8*d)*8;
        if((u<1400&&(yy>665||xx<984))||(u>1400&&xx>1760))continue;
        const k=pow(max(0,sin(t*(2.6+d*1.3)+b*48+e*5)),4);
        pulse(u>1400?grain:sky,xx,yy,(2+13*f)*(.4+v),k*(.20+.71*c),.38+1.5*v);
      }
      for(const [lx,ly] of [[1726,175],[330,254],[283,409],[147,417],[1070,392],[1551,385]]){
        pulse(gold,lx,ly,37,.50*flicker(t+lx));pulse(grain,lx,ly,3,.89);
      }
      // A wind-borne ember lifts from its reflection and skims the prow.
      // Project the trail at its own depth, ahead of the painted vessel.
      const spark=u=>{
        const a=clamp((u-6.03)/3.34),b=ease(0,1,a);
        const z=1+1.8*(1-b)**2;
        return [sailX-310*(1-b)+81*sin(a*PI*2.24)*sin(a*PI),
          sailY+318*(1-b)+64*sin(PI*3.5*a)*sin(a*PI),z];
      };
      const [fx,fy,fz]=spark(t),light=ease(5.97,6.53,t);
      for(let i=0;i<170;i++){
        const [a,b,c,d,e]=dust[i],age=a*a;
        const [xx,yy,z]=spark(t-age*.82);
        const spread=z*(1+age*33);
        const px=xx+spread*(b-.5),py=yy+spread*(c-.62)-age*age*26;
        pulse(d>.86?rose:grain,px,py,z*(.35+1.35*e),light*(1-age)*(.5+.5*d));
      }
      pulse(gold,fx,fy,108*fz,light*.74);
      pulse(grain,fx,fy,6*fz,light);
      pulse(gold,fx,fy,183*fz,light*.72,5*fz);
      pulse(gold,fx,fy+10,42*fz,light*.41,80*fz);
      for(let i=0;i<96;i++){
        const [a,b,c,d,e]=dust[i+295],z=(b+.29*glide+e*.35*glide)%1;
        const k=1/(1.08-z);
        const px=(a-.5)*w*k*.84,py=(c-.5-glide*.10)*h*k*.7;
        const r=m*(.001+.0028*d*d)*k/scale;
        pulse(e>.7?ice:grain,(w/2+px-x)/scale,(h/2+py-y)/scale,r,
          (.28+.48*d)*sin(PI*z)**2);
      }
      ctx.restore();
    }
    function passage(t,w,h,m,target){
      if(t<9.68)crossing(t,w,h,m);
      else gatePaint(t-offset,target);
      // Match the camera on the two flame emblems in a single sweep of
      // sunlight. No tessellation, mirrored architecture or frozen frames.
      const peak=flare(t-9.68,.21), tail=flare(t-9.68,.46);
      if(tail<.001)return;
      ctx.save();ctx.globalCompositeOperation='lighter';
      const x=w*.5,y=h*.5;
      pulse(gold,x,y,m*(.4+2.1*tail),tail);
      pulse(core,x,y,Math.hypot(w,h)*.63*peak,peak*.72);
      pulse(grain,x,y,w*1.26,tail*.88,h*.023);
      pulse(rose,x,y,m*1.26,tail*.52,m*.22);
      ctx.restore();
    }

    function paint(t,target) {
      // Static replay intentionally loads no cosmic assets. Bypass all cuts.
      if(!origin)return gatePaint(4.31,target);
      if(t>=11.96) {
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
      if(t>=6.30)passage(t,w,h,m,target);
      if(t<9.4){
        ctx.save();ctx.globalCompositeOperation='lighter';
        pulse(gold,w/2,h*.428,m*1.85,flare(t-3.35,.145),m*.082);
        pulse(rose,w/2,h*.428,m*1.26,.74*flare(t-3.38,.23));
        ctx.restore();
        pulse(shade,w/2,h/2,w*.71,.55*(1-ease(9.04,9.4,t)),h*.76);
      }
      return 1;
    }

    return {paint, dispose(){for(const buffer of [metal,light,eye,upper,catchLight])if(buffer)buffer.width=buffer.height=1;}};
  }
  root.FirstFireScene = {create,duration,still:12.08};
})(typeof window==='undefined' ? globalThis : window);
