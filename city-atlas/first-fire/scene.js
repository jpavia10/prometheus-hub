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
    const metal = make(1254,1540), leaf = metal.getContext('2d', {alpha:false});
    const light = make(768,768), lit = light.getContext('2d');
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
    function forge(t) {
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
      lit.setTransform(768/1254,0,0,768/1254,0,0);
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
        ctx.drawImage(metal,0,1254,1254,286,-hinge,82,628,top-80);
        ctx.drawImage(metal,0,0,1254,1254,-hinge,top,628,628);
      } else {
        const n = min(192,max(60,Math.ceil(scale*75)));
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
                ctx.drawImage(metal,627*u-627/n,0,627/n,1254,x,y,w,628*k);
                ctx.drawImage(metal,627*u-627/n,1254,627/n,286,x,80,w,y-79);
                ctx.restore();
              } else {
                ctx.drawImage(metal,px,0,627/n,1254,x,y,w,628*k);
                ctx.drawImage(metal,px,1254,627/n,286,x,80,w,y-79);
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

    function creation(t,w,h,m) {
      const rise=sweep(0,2.55,t),collapse=sweep(2.43,3.17,t),nova=ease(3.12,3.67,t);
      const x=w*.5,y=h*(.49-.062*rise);
      const s=max(w/1774,h/887*max(.64,ease(.48,1.1,w/h)))*(1.52-.52*rise+.11*collapse);
      plate(origin,w,h,888,402,s,x,y,-.105*(1-rise));
      wash(ctx,0,0,w,h,'#02030a',.98-.97*ease(.02,1.73,t));
      const r=m*(.009+.157*rise)*(1-.951*collapse)+m*1.45*nova;
      const power=ease(0,.51,t), k=power*(1-nova);
      ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';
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
        const sz=(.004+.013*g*g)*m*k;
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
    // Trace the two sculpted lid creases in native coordinates. The view
    // through the aperture and the subsequent flight use the same world.
    function witness(t,w,h,m) {
      const wake=sweep(3.23,4.68,t), steer=sweep(4.96,6.35,t);
      const rush=pow(clamp((t-5.40)/1.36),4);
      const x=w*.5,y=h*(.5-.056*(1-steer));
      const fit=max(w/1774,h/887*min(1,max(.61,w/h*1.61)));
      const k=fit*(1.03+.59*(1-wake)+.42*steer)+m/36*rush;
      const u=887+172*steer,v=398-111*steer;
      const turn=-.115*(1-wake)+.103*steer*(1-rush);
      const sc=plate(titan,w,h,u,v,k,x,y,turn);
      const dark=.12+.43*(1-ease(3.23,4.8,t));
      wash(ctx,0,0,w,h,'#160922',dark);
      for(const side of [-1,1]){
        const open=sweep(4.41+side*.075,5.55+side*.02,t);
        if(open<=0)continue;
        const dx=(side<0?718:1059)-u,dy=(side<0?286:287)-v;
        const px=x+sc*(dx*cos(turn)-dy*sin(turn)),py=y+sc*(dy*cos(turn)+dx*sin(turn));
        const stamp=side<0?ice:gold;
        ctx.save();ctx.translate(px,py);ctx.rotate(turn+side*.063);
        ctx.scale(-side*sc,sc);
        const aperture=()=>{ctx.beginPath();ctx.moveTo(-68,13);
        ctx.bezierCurveTo(-27,10-open*64,33,7-open*51,67,-4);
        ctx.bezierCurveTo(27,4+open*26,-37,12+open*35,-68,13);
        ctx.closePath();};
        aperture();ctx.save();ctx.clip();
        ctx.fillStyle='#03051b';ctx.fillRect(-80,-60,160,120);
        ctx.save();ctx.beginPath();ctx.arc(0,0,26,0,tau);ctx.clip();
        ctx.rotate(.3*t*side);ctx.drawImage(world,539,110,668,668,-28,-28,56,56);ctx.restore();
        ctx.globalCompositeOperation='lighter';
        pulse(stamp,0,0,88,.85,74);
        pulse(core,0,0,24*(1-open),.96);
        ctx.restore();
        ctx.globalCompositeOperation='lighter';aperture();litPath(side<0?'#96fbff':'#ffe386',1.6,open);
        pulse(stamp,0,0,173,open*.61,124);
        pulse(stamp,0,0,300,open*(.27+.65*flare(t-5.23,.20)),9);
        pulse(stamp,-58,13,51,open);
        pulse(stamp,57,-1,49,open);
        // Corona forks track the brow and cheek before the second ignition.
        for(let j=0;j<6;j++){
          const bolt=flare(t-4.89-.142*j,.16);
          if(bolt<.02)continue;
          ctx.beginPath();ctx.moveTo(-56,9);
          const stop=6+Math.floor(27*ease(4.65+j*.142,5.01+j*.142,t));
          for(let i=0;i<stop;i++){
            const [r,b]=dust[i+j*41];
            const sx=-54-7*i+17*(b-.5)+3*sin(41*t+i);
            const sy=9+(.5-j%2)*i*(9+j*.94)+23*(r-.5)+20*sin(i*.29);
            ctx.lineTo(sx,sy);
            if(i%6===2){ctx.lineTo(sx-12,sy+9);ctx.lineTo(sx-44,sy+17*(r-.3));ctx.moveTo(sx,sy);}
          }
          litPath(side<0?'#1a9dff':'#ed5214',5,bolt*.47);
          litPath(side<0?'#beeaff':'#ffdc86',1.12,bolt);
        }
        ctx.restore();
      }
      marble(t,w,h,m);
      if(t>5.16){
        const d=sweep(5.48,6.68,t);
        const px=x+sc*((1059-u)*cos(turn)-(287-v)*sin(turn));
        const py=y+sc*((1059-u)*sin(turn)+(287-v)*cos(turn));
        const size=(18*ease(5.16,5.44,t)+21*d)*sc+pow(d,9)*Math.hypot(w,h)*.6;
        ctx.save();ctx.beginPath();ctx.arc(px,py,size,0,tau);ctx.clip();
        labyrinth(t,w,h,m,px,py,min(1.25*size,m*.62));
        ctx.restore();
        ctx.save();ctx.globalCompositeOperation='lighter';
        ctx.translate(px,py);ctx.scale(size,size);
        for(let j=0;j<6;j++){
          ctx.beginPath();ctx.arc(0,0,1+.036*j,0,tau);
          litPath(j%2?'#ff8532':'#fffda1',.011+.014*j,(1-.16*j)*.84);
        }
        for(let i=0;i<103;i++){
          const [a,b,c]=dust[i],angle=tau*a-t*1.14;
          const rad=1+.29*b*b;
          pulse(i%3?gold:ice,rad*cos(angle),rad*sin(angle),.092+.16*c,.64);
        }
        ctx.restore();
      }
    }
    // Counter-rotating architectural shells. Mirrored continuations extend
    // the left and right arcades above and underneath on a barrel roll.
    function labyrinth(t,w,h,m,x,y,initial) {
      const emerge=sweep(5.29,6.67,t), dive=sweep(7.61,9.55,t);
      const span=(1-emerge)*initial+emerge*max(h,w*.53)*(.88+.6*dive+.35*(1-ease(6.63,7.59,t)));
      const s=span/875, theta=1.52*(1-sweep(5.67,7.82,t))-.13*(t-7.82)-.8*dive;
      const extent=Math.hypot(w,h)*.53;
      ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.rotate(theta);
      const limit=min(3,Math.ceil(extent/span+.5));
      for(let j=-limit;j<=limit;j++)for(let i=-1;i<=1;i++){
        if(Math.abs(i*1774)>extent/s+901||Math.abs(j*887)>extent/s+450)continue;
        ctx.save();ctx.translate(i*1774,j*887);ctx.scale(i?-1:1,j%2?-1:1);
        ctx.drawImage(world,-873,-444,1775,888);ctx.restore();
      }
      ctx.rotate(-theta);
      for(let j=0;j<4;j++){
        const r=[389,281,193,104][j];
        const spin=(j%2?1:-1)*(.16+.3*j);
        const rot=theta+spin*(t-7.52)+.15*sin(t*1.23+2*j);
        ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.clip();
        ctx.rotate(rot);ctx.drawImage(world,873-r,444-r,r*2,r*2,-r,-r,r*2,r*2);
        ctx.restore();
        ctx.globalCompositeOperation='lighter';
        ctx.beginPath();ctx.arc(0,0,r,0,tau);
        litPath(j%2?'#ffae44':'#ffe8ae',1.8,.45);
        for(let i=0;i<9;i++){
          const a=rot+i*tau/9;
          pulse(i%3?gold:ice,cos(a)*r,sin(a)*r,33,.68);
        }
        ctx.globalCompositeOperation='source-over';
      }
      ctx.globalCompositeOperation='lighter';
      pulse(gold,0,0,187,.76+.21*sin(t*5));
      pulse(gold,0,0,528,.69,12);
      ctx.restore();
    }

    // Woven banners on helical trajectories. The two long seams follow the
    // torsion of the ribbon. Each strip is depth projected, lit and culled.
    function silk(t,w,h,m) {
      const u=t-6.44, swell=ease(6.37,7.32,t)*(1-ease(8.60,9.58,t));
      if(swell<.001)return;
      ctx.save();ctx.translate(w/2,h/2);
      for(let j=0;j<5;j++){
        let la,lb;
        for(let i=0;i<=94;i++){
          const z=i/95, p=z+.48*u, a=j*tau/5+2.82*z+1.2*u+sin(p*6)*.22;
          const d=m/(1.043-z*.988);
          const r=(.114+.137*sin(p*1.25)**2)*d;
          const x=cos(a)*r,y=sin(a)*r;
          const ang=5.8*p+j+1.5*sin(8*p+j);
          const u0=.019*d*(.46+.6*cos(ang))*swell;
          const dx=u0*cos(a+.48),dy=u0*sin(a+.48);
          const a1=[x-dx,y-dy],b1=[x+dx,y+dy];
          if(i && Math.abs(x)<w*.7&&Math.abs(y)<h*.7){
            const l=Math.round(19+20*(.5+.5*sin(ang+.05))**2+18*(.5+.5*sin(28*p))**4);
            ctx.beginPath();ctx.moveTo(...la);ctx.lineTo(...a1);ctx.lineTo(...b1);ctx.lineTo(...lb);ctx.closePath();
            ctx.fillStyle='hsl('+(j===2?267:348+10*sin(ang))+',86%,'+l+'%)';ctx.fill();
            litPath(ctx.fillStyle,.7,.93);
            ctx.beginPath();ctx.moveTo(...la);ctx.lineTo(...a1);ctx.moveTo(...lb);ctx.lineTo(...b1);
            litPath('#ffd485',max(.4,d*.0014*swell),.93);
          }
          la=a1;lb=b1;
        }
      }
      ctx.restore();
    }

    function well(t,w,h,m) {
      labyrinth(t,w,h,m,w/2,h/2,0);
      silk(t,w,h,m);
      ctx.save();ctx.globalCompositeOperation='lighter';
      const speed=sweep(6.35,8.74,t);
      for(let i=0;i<280;i++){
        const [a,b,c,f,e]=dust[i],z=(b+t*(.18+f*.16)+.25*speed)%1;
        const k=1/(1.06-z), r=m*k*(.092+.11*c), theta=a*tau-.77*t;
        const x=w/2+cos(theta)*r,y=h/2+sin(theta)*r;
        const d=m*.0016*k*(.35+e*1.5);
        pulse(plates[i%5],x,y,d,sin(PI*z));
        if(e>.72)pulse(a>.5?rose:ice,x,y,d*9,.74*sin(PI*z));
      }
      const crush=ease(8.21,9.42,t);
      pulse(gold,w/2,h/2,m*(.1+.72*crush),crush,m*(.09+.46*crush));
      pulse(core,w/2,h/2,m*.18*crush,crush);
      ctx.restore();
    }
    // 14 radial cleavages, three depths. Freeze a single exposure on impact
    // and send its 42 independently pitching shards past the camera.
    let glass;
    function fracture(t,w,h,m) {
      const r=Math.hypot(w,h)*.57;
      const u=t-9.34;
      if(!glass||glass.width!==w||glass.height!==h) {
        const frame=make(w,h);well(9.34,w,h,m);
        frame.getContext('2d').drawImage(canvas,0,0);
        glass=frame;
      }
      gatePaint(t-offset);
      ctx.save();ctx.translate(w/2,h/2);
      const point=(i,j)=>{
        if(!j)return [0,0];
        const [a,b]=dust[(i%14)+j*14],ang=i*tau/14+.052*(a-.5)+.088*(j%2);
        const rr=j===3?r:m*(j===1?.113+b*.102:.368+b*.136);
        return [cos(ang)*rr,sin(ang)*rr];
      };
      for(let j=3;j>=1;j--)for(let i=0;i<14;i++){
        const [a,b,c,d,e,f]=dust[i+14*j];
        const p=clamp((u-((j-1)*.062+.22*c))/(.89+.41*d));
        if(p===1)continue;
        const pts=[point(i,j-1),point(i,j),point(i+1,j),point(i+1,j-1)];
        const xx=pts.map(q=>q[0]),yy=pts.map(q=>q[1]);
        const l=min(...xx),top=min(...yy),rw=max(...xx)-l,rh=max(...yy)-top;
        const x=l+rw*.5,y=top+rh*.5,z=p*p*(.7+b*.28);
        const k=1/(1-z),jump=p*p*(1+c*2),phi=p**1.4*(a-.47)*5;
        ctx.save();
        ctx.translate((x*(1+jump)+(e-.5)*m*.54*z)*k,(y*(1+jump)+(f-.5)*m*.58*z)*k);
        ctx.rotate(phi);ctx.scale(k*cos(p*(1.2+5*f)),k*cos(p*e*3.5));ctx.translate(-x,-y);
        ctx.beginPath();ctx.moveTo(...pts[0]);for(let v=1;v<4;v++)ctx.lineTo(...pts[v]);ctx.closePath();
        ctx.save();ctx.clip();ctx.globalAlpha=1-ease(.56,1,p);
        ctx.drawImage(glass,l+w/2-1,top+h/2-1,rw+2,rh+2,l-1,top-1,rw+2,rh+2);
        wash(ctx,l,top,rw,rh,'#1b0b33',.39*flare(p-.39,.16));
        ctx.restore();litPath(i%4?'#ffcb74':'#39ddff',m*(.0008+.001*k),ease(0,.12,u)*(1-p));ctx.restore();
      }
      ctx.restore();
      burst(t-9.34,w/2,h/2,max(w,h)*.83,555);
      ctx.save();ctx.globalCompositeOperation='lighter';
      pulse(gold,w/2,h/2,m*1.1,flare(u-.11,.23),m*.074);
      pulse(gold,w/2,h/2,m*.64,flare(u-.14,.28));ctx.restore();
    }

    function paint(t,target) {
      if(t>=11.05) {
        if(glass){glass.width=1;glass=null;}
        return gatePaint(t-offset,target);
      }
      const w=canvas.width,h=canvas.height,m=min(w,h);
      ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      ctx.fillStyle='#07020d';ctx.fillRect(0,0,w,h);
      if(t<3.63)creation(t,w,h,m);
      if(t>3.21&&t<6.68){
        ctx.save();
        if(t<3.63){
          const rad=Math.hypot(w,h)*.64*ease(3.21,3.63,t);
          ctx.beginPath();ctx.arc(w/2,h*.428,rad,0,tau);ctx.clip();
        }
        witness(t,w,h,m);ctx.restore();
        burst(t-3.21,w/2,h*.428,max(w,h)*.88,500,1.9);
      }
      if(t>=6.68&&t<9.34)well(t,w,h,m);
      if(t>=9.34)fracture(t,w,h,m);
      if(t<9.34){
        ctx.save();ctx.globalCompositeOperation='lighter';
        pulse(gold,w/2,h*.428,m*1.85,flare(t-3.35,.145),m*.082);
        pulse(rose,w/2,h*.428,m*1.26,.74*flare(t-3.38,.23));
        ctx.restore();
        pulse(shade,w/2,h/2,w*.71,.55,h*.76);
      }
      return 1;
    }

    return {paint, dispose(){if(glass)glass.width=1;metal.width=light.width=1;}};
  }
  root.FirstFireScene = {create,duration,still:11.51};
})(typeof window==='undefined' ? globalThis : window);
