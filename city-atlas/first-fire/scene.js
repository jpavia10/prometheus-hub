/* The First Fire · one clock for the in-app sequence and the film export.
   All measurements in the vestibule use the coordinates of gate.webp. */
((root) => {
  'use strict';
  const { min, max, sin, cos, pow, PI, exp } = Math;
  const duration = 10.8;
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

    function paint(t, target) {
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
      return 1-ease(9.71,duration,t);
    }
    return {paint, dispose(){metal.width=light.width=1;}};
  }
  root.FirstFireScene = {create,duration};
})(typeof window==='undefined' ? globalThis : window);
