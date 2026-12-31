/* Academia's scene (21 Dec 2026): the painted model bridge is what you build. Every question you answer lays one piece of it, from the two
   piers towards the crown; what you haven't learned yet stands there only as a faint drawing on the air. When the crown closes, a stone
   ball rolls across on the rails, and from then on you can take the ball and roll it along: the arch gives under it and rises on the
   other side, as an arch does. The pieces are the painting's own bridge; behind them is the same terrace with no bridge (bare.webp). */
(function () {
  "use strict";
  const A = window.ACADEMIA; if (!A || !window.PAINT) return;
  const GL = PAINT.open({ url: "../../art/worlds/world_academia.webp", region: [0, 960, 1080, 1380], tex: { BR: "bare.webp", BM: "bridge_m.webp" },
    uniforms: "uniform vec4 SG[24];uniform float NS;uniform vec4 BL;uniform vec3 LD;uniform float GH;uniform float WARM;",
    glsl: `
vec2 box(vec2 p){return vec2(p.x/1080.,(p.y-960.)/420.);}
float ax(vec2 p){return p.x-(p.x-549.)*(p.y-1080.)*.0011;}              /* pieces are cut square to the arch, not straight down */
/* the arch under a load: it sinks where the load is and lifts on the far side */
float sag(float x){float e=smoothstep(141.,250.,x)*(1.-smoothstep(850.,957.,x)),far=1098.-LD.x,k=abs(LD.x-549.)/250.;return LD.z*e*(exp(-pow((x-LD.x)/125.,2.))-.42*min(1.,k)*exp(-pow((x-far)/150.,2.)));}
vec4 scene(vec2 p,vec2 u){
  vec3 bare=texture2D(BR,box(p)).rgb,col=bare;float a=0.;vec3 bm=texture2D(BM,box(p)).rgb;vec2 sp=p;
  /* the shadow on the table follows the pieces that are there */
  float sh=0.;for(int i=0;i<24;i++){if(float(i)>=NS)break;vec4 s=SG[i];sh+=s.z*smoothstep(s.x-7.,s.x+7.,p.x)*(1.-smoothstep(s.y-7.,s.y+7.,p.x));}
  if(bm.g>.004){col=mix(bare,pic(p),clamp(sh,0.,1.));a=max(a,bm.g);}
  /* what isn't built: its drawing, faintly */
  vec2 q=vec2(p.x,p.y-sag(p.x));vec3 b0=texture2D(BM,box(q)).rgb;
  if(b0.r>.004||bm.r>.004){float line=b0.b;vec3 g=mix(bare,mix(pic(q),vec3(.98,.90,.74),.32),line*GH);col=mix(col,g,max(b0.r,bm.r));a=max(a,max(b0.r,bm.r));}
  float glow=0.;
  for(int i=0;i<24;i++){if(float(i)>=NS)break;vec4 s=SG[i];if(s.z<=.001)continue;float e=1.-s.z;vec2 o=vec2(sign((s.x+s.y)*.5-549.)*18.*e,-74.*e*e-10.*e);vec2 r=vec2(p.x,p.y-sag(p.x))-o;
    float x=ax(r),in1=smoothstep(s.x-.8,s.x+.8,x)*(1.-smoothstep(s.y-.8,s.y+.8,x));if(in1<=0.)continue;vec3 m=texture2D(BM,box(r)).rgb;float k=in1*m.r*mix(m.b,1.,smoothstep(.96,1.,s.z))*smoothstep(0.,.35,s.z);if(k<=.002)continue;vec3 c=pic(r);c+=vec3(.34,.24,.10)*s.w*m.b*(.4+.6*smoothstep(.2,.8,c.r));col=mix(col,c,k);sp=mix(sp,r,k);a=max(a,k);}
  col+=vec3(.16,.10,.03)*WARM*bm.b*smoothstep(0.,1.,sh);
  /* the ball, turned from the painting's own column */
  if(BL.z>.5){vec2 d=(p-BL.xy)/BL.z;float r=length(d);
    float cs=(1.-smoothstep(.2,1.25,length((p-BL.xy-vec2(0.,BL.z*.9))/vec2(BL.z*1.15,BL.z*.42))))*.5;col*=1.-cs*step(1.,r);a=max(a,cs*step(1.,r));
    if(r<1.03){float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(d.x,d.y,z);float c=cos(BL.w),s=sin(BL.w);vec3 t=vec3(c*n.x+s*n.y,-s*n.x+c*n.y,n.z);t=vec3(t.x,t.y*.94-t.z*.34,t.z*.94+t.y*.34);
      vec2 w=vec2(atan(t.x,t.z)*34.,asin(clamp(t.y,-1.,1.))*60.);vec3 st=mix(pic(vec2(224.+w.x*.62,640.+w.y*1.7)),pic(vec2(650.+w.y*.5,700.+w.x*1.6)),.35);float vein=smoothstep(.09,.0,abs(fract(t.y*1.6+t.x*.7+n2(vec2(t.x*3.+7.,t.y*3.+t.z*2.))*.5)-.5));
      float l=clamp(dot(n,normalize(vec3(-.42,-.72,.56))),0.,1.),rim=pow(1.-z,3.);vec3 b=st*(.62+1.12*l)*vec3(1.04,1.,.94);b=mix(b,b*vec3(.62,.50,.40),vein*.55);b+=vec3(1.,.93,.78)*pow(l,26.)*.42;b+=vec3(.42,.24,.10)*smoothstep(.25,.95,n.y)*(1.-l)*.5;b*=1.-rim*.35;
      float k=1.-smoothstep(.97,1.03,r);col=mix(col,b,k);sp=mix(sp,vec2(900.,1000.),k);a=max(a,k);}}
  return vec4(lit(col,sp,u),a);}` });

  /* the rails the ball runs on, in the painting's pixels */
  const RAIL = [[60, 1140], [100, 1118], [141, 1101], [200, 1076], [250, 1056], [300, 1038], [350, 1024], [400, 1014], [450, 1008], [500, 1004], [549, 1002], [600, 1004], [650, 1008], [700, 1015], [750, 1028], [800, 1043], [850, 1060], [900, 1081], [957, 1105], [1000, 1124], [1040, 1142]];
  const railY = (x) => { x = Math.max(60, Math.min(1040, x)); let i = 0; while (i < RAIL.length - 2 && RAIL[i + 1][0] < x) i++; const a = RAIL[i], b = RAIL[i + 1], t = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; };
  const L = 141, R = 957, C = 549, BR = 21;
  let laid = [], K = 0, ball = { x: 96, v: 0, a: 0, on: false }, hold = null, load = 0, lx = C, warm = 0, cross = 0, wait = 0, glow = [], inited = false;
  /* sunlit terrace dust motes drifting across the Acropolis stone (skipped under reduced motion) */
  const sunSprite = (() => { const c = document.createElement("canvas"); c.width = c.height = 40; const ctx = c.getContext("2d"), r = ctx.createRadialGradient(20, 20, 0, 20, 20, 20); r.addColorStop(0, "rgba(255,248,224,1)"); r.addColorStop(0.28, "rgba(255,232,178,.65)"); r.addColorStop(1, "rgba(244,212,148,0)"); ctx.fillStyle = r; ctx.fillRect(0, 0, 40, 40); return c; })();
  const sunMotes = Array.from({ length: 14 }, (_, k) => ({ u: 0.1 + ((k * 0.381966) % 0.8), v: 0.16 + ((k * 0.618034) % 0.44), r: 0.004 + (k % 3) * 0.0014, sp: 0.18 + (k % 4) * 0.06, ph: k * 1.41 }));
  /* piece k of n, in the order they are laid: left, right, left, right, and the crown last */
  function seg(k, n) { const half = n / 2, i = Math.floor(k / 2), w = (C - L) / half; if (k === n - 1 && n % 2) return [C - w / 2, C + w / 2]; return k % 2 ? [R - (i + 1) * w, R - i * w] : [L + i * w, L + (i + 1) * w]; }
  function read(now) { const b = A.bridge(), n = Math.max(3, Math.min(24, b.n + 2)), have = Math.max(2, Math.min(n, b.have + 2));   /* the two end pieces always stand: they are where you build from */ if (n !== K || (now && !inited)) { K = n; laid = Array.from({ length: n }, (_, k) => (k < have ? 1 : 0)); glow = laid.map(() => 0); } inited = true; return have; }
  const whole = () => laid.length && laid.every((x) => x >= 1);
  const ends = () => { if (whole()) return [66, 1034]; let e = L; for (let k = 0; k < K; k += 2) if (laid[k] >= 1) e = seg(k, K)[1]; else break; return [66, Math.max(110, e - 26)]; };
  const spot = (x) => [x, railY(x) - BR * 0.74 + sagAt(x)];
  const sagAt = (x) => { const s = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, e = s(141, 250, x) * (1 - s(850, 957, x)), k = Math.min(1, Math.abs(lx - C) / 250); return load * e * (Math.exp(-(((x - lx) / 125) ** 2)) - 0.42 * k * Math.exp(-(((x - (1098 - lx)) / 150) ** 2))); };
  const toPic = (x, y, S) => { const o = S.at(0.5, 1080 / 1935), k = o[2] / 1080; return [540 + (x - o[0]) / k, 1080 + (y - o[1]) / k]; };
  const PL = A.place({
    label: "The model bridge on the table: each answer lays a piece of it. When it is whole, roll the stone ball across.",
    grab(x, y, S) { const p = toPic(x, y, S), b = spot(ball.x); if (Math.hypot(p[0] - b[0], p[1] - b[1]) < 95) { hold = "ball"; ball.v = 0; cross = 0; return true; } return false; },
    drag(x, y, dx, dy, S, h) { if (!h || hold !== "ball") return; const [a, b] = ends(), p = toPic(x, y, S), was = ball.x; ball.x = Math.max(a, Math.min(b, p[0])); ball.a += (ball.x - was) / BR; ball.v = ball.v * 0.5 + 0.5 * (ball.x - was) / Math.max(0.008, S.dt || 0.016); },
    release() { hold = null; },
    tap(x, y, S) { const p = toPic(x, y, S); if (Math.abs(p[0] - ball.x) < 80 && Math.abs(p[1] - spot(ball.x)[1]) < 80) { ball.v += ball.x > C ? -420 : 420; return; } if (p[1] > 960 && p[1] < 1345 && p[0] > 20 && p[0] < 1060 && !document.body.classList.contains("ac-learning")) A.openBridge(); },
    draw(g, S) {
      const dt = S.still ? 1 : S.dt, have = read(S.still); let done = true;
      for (let k = 0; k < K; k++) { const want = k < have ? 1 : 0; if (laid[k] !== want) { const prev = k === 0 || laid[k - 1] > 0.55 || want === 0; if (prev || S.still) { const was = laid[k]; laid[k] = want ? Math.min(1, laid[k] + dt * 1.7) : Math.max(0, laid[k] - dt * 2.4); if (was < 1 && laid[k] === 1) glow[k] = 1; } done = false; } glow[k] = Math.max(0, glow[k] - dt * 0.9); }
      const w = whole(); if (w && !ball.was && !S.still && A.justClosed()) { cross = 1; wait = 0.7; ball.x = 70; ball.v = 0; warm = 1; } ball.was = w;
      if (!S.still) {
        if (cross && done) { if (wait > 0) wait -= dt; else { ball.v += (260 - ball.v) * Math.min(1, dt * 2); if (ball.x > 1030) { cross = 0; A.crossed(); } } }
        else if (hold !== "ball") { const s = (railY(ball.x + 6) - railY(ball.x - 6)) / 12; ball.v += s * 900 * dt; ball.v *= Math.exp(-dt * 0.55); }
        if (hold !== "ball") { const [a, b] = ends(); let nx = ball.x + ball.v * dt; if (nx < a) { nx = a; ball.v = Math.abs(ball.v) > 60 ? -ball.v * 0.25 : 0; } if (nx > b) { nx = b; ball.v = Math.abs(ball.v) > 60 ? -ball.v * 0.25 : 0; } ball.a += (nx - ball.x) / BR; ball.x = nx; }
      }
      warm = Math.max(0, warm - dt * 0.16); const on = ball.x > 150 && ball.x < 948 ? 1 : 0; load += (on * (hold === "ball" ? 11 : 7) - load) * Math.min(1, dt * 9); if (on) lx = ball.x; else lx += (Math.max(150, Math.min(948, ball.x)) - lx) * Math.min(1, dt * 5);
      const SG = new Float32Array(96); for (let k = 0; k < K; k++) { const s = seg(k, K), t = laid[k], e = t < 1 ? 1 - (1 - t) ** 3 : 1; SG.set([s[0] - (k < 2 ? 9 : 0) * (k % 2 ? 0 : 1), s[1] + (k === 1 ? 9 : 0), e, glow[k]], k * 4); }
      const b = spot(ball.x), gh = S.still ? 0.27 : 0.27 + 0.045 * Math.sin(S.t * 0.9);
      GL.draw(g, S, { SG: { n: 4, v: SG }, NS: K, BL: [b[0], b[1], BR, ball.a], LD: [lx, 0, load], GH: gh, WARM: warm }, hold || !done || Math.abs(ball.v) > 6);
      if (!S.still && S.fade > 0.01) {
        g.save(); g.globalCompositeOperation = "lighter";
        for (const m of sunMotes) {
          const du = m.u + Math.sin(S.t * m.sp + m.ph) * 0.016, dv = m.v - ((S.t * m.sp * 0.012 + m.ph * 0.025) % 0.12), p = S.at(du, dv), s = S.per(m.r);
          const tw = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(S.t * (0.6 + m.sp) + m.ph), 2);
          g.globalAlpha = tw * 0.28 * S.fade; g.drawImage(sunSprite, p[0] - s, p[1] - s, s * 2, s * 2);
        }
        g.restore();
      }
    }
  });
  A.scene = { get state() { return { laid, ball, load }; } };
  if (PL.scene) { const c = PL.scene.S.canvas; c.tabIndex = 0; c.addEventListener("keydown", (e) => { if (e.key === "Enter") A.openBridge(); if (e.key === "ArrowRight") ball.v += 260; if (e.key === "ArrowLeft") ball.v -= 260; }); }
})();
