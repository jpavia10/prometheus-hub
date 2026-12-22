/* Archimedes's scene (21 Dec 2026): the painted water screw turns. A turning screw looks exactly like its blades climbing the axis, so the
   painted blades are carried one step up the trough and handed to the next one, along the painting's own perspective (measured blade by
   blade: screw_w.webp), and every blade you see is the painter's. Drag it and it follows your finger; let go and it runs on, slows under
   the weight of the water and rolls back a little. Water climbs, comes out of the stone below the trough and falls into the pool, which
   answers. Stop, and it drips. How much one blade lifts is the model's (models.js), for the screw as it is set on the bench. */
(function () {
  "use strict";
  const A = window.ARCHIMEDES; if (!A || !window.PAINT) return;
  const GL = PAINT.open({ url: "../../art/worlds/world_archimedes.webp", region: [0, 655, 1080, 1820], tex: { SM: "screw_m.webp", SW: "screw_w.webp" },
    uniforms: "uniform float PH;uniform float RUN;uniform float WT;uniform float POUR;uniform float FALL;uniform vec4 RP[6];uniform vec4 DR[4];",
    glsl: `
const vec2 VP=vec2(3859.,-531.);
vec2 up(vec2 p,float f,float b){float d=VP.x-p.x;return VP+(p-VP)/(1.-f*b*1e-4*d);}
/* running water: the painted water slides over itself in two takes, each fading in as the other goes */
vec3 run(vec2 p,vec2 v,float k){float a=fract(WT*.9),b=fract(WT*.9+.5);vec3 x=pic(p-v*(a-.5)),y=pic(p-v*(b-.5));return mix(pic(p),mix(x,y,abs(a*2.-1.)),k);}
float strands(float x,float t,float s){float v=n2(vec2(x*5.+s,t*2.3))*.55+n2(vec2(x*13.+s*3.,t*4.1))*.3+n2(vec2(x*31.,t*7.+s))*.15;return v;}
/* one falling sheet: from (cx,y0) down to y1, half its width h0 at the lip and h1 at the foot */
vec4 sheet(vec2 p,float cx,float y0,float y1,float h0,float h1,float s,float am,float dk){float t=(p.y-y0)/(y1-y0);if(t<-.04||t>1.||am<.01)return vec4(0.);
  float fall=sqrt(max(0.,t)*2.+.02),hw=mix(h0,h1,t)*mix(.35,1.,am)*(1.+.12*(n2(vec2(p.y*.03-WT*5.,s))-.5)),x=(p.x-cx-(n2(vec2(fall*3.-WT*2.2,s+4.))-.5)*7.)/hw;float e=1.-smoothstep(.72,1.05,abs(x)+(n2(vec2(x*3.+s,p.y*.05-WT*6.))-.5)*.34);
  float v=strands(x,fall*2.6-WT*2.7,s),hi=smoothstep(.52,.8,v),lo=smoothstep(.5,.2,v),rim=smoothstep(.55,.95,abs(x));
  vec3 c=mix(vec3(.36,.32,.29),vec3(.60,.57,.55),smoothstep(.3,.6,v));c=mix(c,vec3(.19,.14,.10),lo*dk);c=mix(c,vec3(.98,.93,.86),hi*(.65+.35*rim));c=mix(c,vec3(.80,.60,.34),.18*(1.-t));
  float a=e*(.36+.5*hi+.22*rim+.12*lo*dk)*smoothstep(-.03,.03,t)*(.45+.55*am);return vec4(c,a*smoothstep(0.,.2,am+hi*.3));}
vec2 land(vec2 p){float d=max(20.,p.y-640.);return vec2((p.x-540.)/d,1400./d);}
vec4 scene(vec2 p,vec2 u){
  vec4 m=texture2D(SM,u);vec3 w=texture2D(SW,u).rgb;vec3 col=pic(p);vec2 sp=p;float a=0.;
  if(m.r>.002){
    float ba=.118+w.r*.05,bb=.118+w.g*.05;vec2 pa=up(p,PH,ba),pb=up(p,PH-1.,bb);
    float ha=texture2D(SM,pa/IR).g,hb=1.-smoothstep(1040.,1076.,pb.x),k=mix(PH,smoothstep(.12,.88,PH),.7);k=mix(1.,k,ha);k=min(k,mix(k,0.,(1.-hb)*ha));
    float wa=texture2D(SW,pa/IR).b,wb=texture2D(SW,pb/IR).b;vec2 dn=vec2(26.,40.);
    vec3 A1=wa>.02?run(pa,dn,wa):pic(pa),B1=wb>.02?run(pb,dn,wb):pic(pb);col=mix(col,mix(A1,B1,k),m.r);sp=mix(p,mix(pa,pb,step(.5,k)),m.r);
    col*=1.-.4*PH*smoothstep(950.,1060.,p.x)*m.r;a=m.r;
  }
  if(m.r<.998&&w.b>.01){col=mix(run(p,mix(vec2(-14.,22.),vec2(3.,46.),smoothstep(1296.,1350.,p.y)),w.b),col,m.r);a=max(a,smoothstep(0.,.1,w.b));}
  if(m.b>.004){
    vec2 q=land(p);float s=0.;vec2 g=vec2(0.);for(int i=0;i<6;i++){if(RP[i].w<=0.)continue;vec2 d=q-land(RP[i].xy);float r=length(d)+1e-4,f=RP[i].z*.42,x=(r-f)*26.,e=exp(-x*x*.09)*RP[i].w*exp(-RP[i].z*.9)*smoothstep(0.,.05,r);float wv=cos(x)*e/(1.+r*2.5);g+=d/r*wv;s+=wv;}
    float t2=WT*.5;vec2 lap=vec2(n2(vec2(q.x*9.+t2,q.y*7.-t2))-.5,n2(vec2(q.x*6.-t2,q.y*16.+t2*1.3))-.5);
    vec2 o=g*vec2(26.,40.)+lap*vec2(5.,7.)*(.5+RUN*.6);o*=m.b;vec3 c=pic(p+o);float li=clamp(-g.y*1.2+g.x*.5,0.,1.);c+=vec3(1.,.82,.55)*li*li*.55*(.35+.65*smoothstep(1440.,1560.,p.y))+vec3(.45,.55,.7)*clamp(g.y,0.,1.)*.16;c*=1.-clamp(s,-.4,.6)*.18;col=mix(col,c,m.b);a=max(a,m.b);sp=p+o;
  }
  col=lit(col,sp,u);
  if(POUR>.004||FALL>.004){
    vec4 l=vec4(0.);float cx=898.;
    vec4 s2=sheet(p,cx+7.,1350.,1436.,40.,46.,7.3,FALL,.25),s1=sheet(p,cx,1108.,1343.,24.,33.,2.1,POUR,.75);
    /* it runs out across the ledge between the two falls */
    float ly=(p.y-1345.)/13.,lx=(p.x-cx-4.)/(46.*(.4+.6*FALL)),lf=(1.-smoothstep(.6,1.1,length(vec2(lx,ly))))*FALL,ln=n2(vec2(p.x*.09,p.y*.3-WT*5.));vec4 s3=vec4(mix(vec3(.42,.38,.36),vec3(.97,.92,.86),smoothstep(.45,.8,ln)),lf*(.45+.4*ln));
    /* where it lands: spray on the ledge, foam in the pool */
    float hop=max(0.,1344.-p.y)/(26.+14.*n2(vec2(p.x*.12,WT*3.))),bx=(p.x-cx-2.)/(37.+18.*hop),bn=n2(vec2(p.x*.33+WT*2.,p.y*.33+WT*7.))*.6+n2(vec2(p.x*.8,p.y*.8+WT*11.))*.4;
    vec4 s5=vec4(mix(vec3(.62,.57,.53),vec3(1.,.97,.91),bn),POUR*(1.-smoothstep(.55,1.1,abs(bx)))*(1.-smoothstep(.25,1.,hop))*(1.-smoothstep(1348.,1356.,p.y))*smoothstep(.34,.86,bn+(.30-hop*.35))*.7);
    vec2 fp=(p-vec2(cx+7.,1441.))/vec2(74.,17.);float fr=length(fp),fn=n2(vec2(p.x*.13+WT*1.1,p.y*.42-WT*2.2))*.6+n2(vec2(p.x*.36-WT*1.6,p.y*.8+WT*1.4))*.4;vec4 s4=vec4(mix(vec3(.52,.48,.45),vec3(1.,.97,.91),smoothstep(.35,.7,fn)),(1.-smoothstep(.2,1.,fr))*FALL*smoothstep(.22+.3*fr,.62+.2*fr,fn)*.95);
    l=s1;l=vec4(mix(l.rgb,s3.rgb,s3.a),max(l.a,s3.a));l=vec4(mix(l.rgb,s2.rgb,s2.a),max(l.a,s2.a));l=vec4(mix(l.rgb,s4.rgb,s4.a),max(l.a,s4.a));l=vec4(mix(l.rgb,s5.rgb,s5.a),max(l.a,s5.a));
    /* wet stone beside it */
    float wet=max(POUR*(1.-smoothstep(30.,58.,abs(p.x-cx)))*step(1106.,p.y)*(1.-smoothstep(1330.,1344.,p.y)),FALL*(1.-smoothstep(44.,70.,abs(p.x-cx-7.)))*smoothstep(1338.,1350.,p.y)*(1.-smoothstep(1426.,1440.,p.y)));
    col=mix(col,col*vec3(.62,.60,.60),wet*.8);a=max(a,wet);col=mix(col,l.rgb*(.86+.1*sin(T*1.7+p.y*.05)),clamp(l.a,0.,.96));a=max(a,l.a);
  }
  for(int i=0;i<4;i++){vec2 d=(p-DR[i].xy)/vec2(3.1,3.1+DR[i].z);float r=length(d);float k=(1.-smoothstep(.7,1.15,r))*DR[i].w;if(k>0.){vec3 c=mix(vec3(.30,.25,.22),vec3(1.,.96,.88),smoothstep(.1,-.6,d.x+d.y*.4)+.25);col=mix(col,c,k*.9);a=max(a,k);}}
  return vec4(col,a);}` });

  const P = (x, y) => [x / 1080, y / 1935], AX = [0.908, -0.419];
  let ph = 0, om = 0, head = 0, run = 0, pour = 0, fall = 0, wt = 0, held = false, touched = false, nudge = 0, dripAt = 1.2, lastV = 0, told = 0;
  const rip = [], drops = [];
  const over = (x, y, S) => { const a = S.at(...P(20, 1090)), b = S.at(...P(1080, 690)), c = S.at(...P(1080, 1010)), d = S.at(...P(150, 1480)); const t = (x - a[0]) / Math.max(1, b[0] - a[0]); if (t < -0.05 || t > 1.05) return false; const top = a[1] + (b[1] - a[1]) * t, bot = d[1] + (c[1] - d[1]) * Math.max(0, (x - d[0]) / Math.max(1, c[0] - d[0])); return y > top - 26 && y < bot + 12; };
  const pool = (x, y, S) => { const a = S.at(...P(300, 1660)), b = S.at(...P(900, 1445)), t = (x - a[0]) / (b[0] - a[0]); return x > a[0] - 30 && y > a[1] + (b[1] - a[1]) * Math.min(1.2, t) && y < S.at(...P(700, 1780))[1]; };
  const ring = (x, y, amp) => { rip.unshift([x, y, 0, amp]); rip.length = Math.min(6, rip.length); };
  const step = (S) => S.per(150 / 1080);
  function turn(d) {          // d: blades climbed (may be negative); the water in the screw follows
    ph += d; while (ph >= 1) ph -= 1; while (ph < 0) ph += 1;
    if (d > 0 && touched) A.lift(d);
  }
  const PL = A.place({
    label: "The bronze water screw: drag along it to turn it, tap to give it a push",
    grab(x, y, S) { const on = over(x, y, S); if (on) { held = true; touched = true; lastV = 0; } return on; },
    drag(x, y, dx, dy, S, h) { if (!h) return; const d = (dx * AX[0] + dy * AX[1]) / step(S); turn(d); lastV = lastV * 0.6 + 0.4 * d / Math.max(0.008, S.dt || 0.016); om = Math.max(-3, Math.min(6, lastV)); },
    release() { held = false; },
    tap(x, y, S) { touched = true; if (over(x, y, S)) { om = Math.min(6, om + 1.7); if (S.still) { turn(0.5); pour = fall = 0.8; run = 0.5; } } else if (pool(x, y, S)) { const a = S.at(...P(540, 1400)), k = S.per(1 / 1080); ring(540 + (x - a[0]) / k, 1400 + (y - a[1]) / k, 1); } },
    draw(g, S) {
      const dt = S.still ? 0 : S.dt;
      if (!touched && !S.still) { nudge += dt; const k = nudge % 7; om = k > 1.1 && k < 2.3 ? Math.sin((k - 1.1) / 1.2 * Math.PI) * 0.75 : om; }   // an untouched screw turns over now and then
      if (!held) { om += (-om / 1.7 - 0.55 * head) * dt; if (Math.abs(om) < 0.02 && head < 0.05) om = 0; turn(om * dt); } else if (Math.abs(lastV) > 0) { lastV *= Math.exp(-dt * 9); if (S.t % 1 < 0) om = 0; om *= Math.exp(-dt * 5); }
      const f = Math.max(0, Math.min(1, om / 1.6)); head = Math.max(0, Math.min(1, head + (Math.max(0, om) * 1.1 - head * 0.9) * dt)); run += (Math.min(1, Math.abs(om) / 1.5) - run) * Math.min(1, dt * 3);
      pour += (f - pour) * Math.min(1, dt * (f > pour ? 2.6 : 0.9)); fall += (pour - fall) * Math.min(1, dt * 3.4); wt += dt * (0.55 + 1.1 * run);
      if (fall > 0.08 && !S.still && S.t - told > 0.5 - fall * 0.25) { told = S.t; ring(880 + Math.random() * 50, 1440 + Math.random() * 8, 0.35 + fall * 0.55); }
      if (pour < 0.12 && !S.still) { dripAt -= dt; if (dripAt < 0) { dripAt = 1.1 + Math.random() * 1.9; drops.push({ x: 888 + Math.random() * 22, y: 1110, v: 0 }); } }
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.v += 620 * dt; d.y += d.v * dt; if (!d.b && d.y > 1345) { d.b = 1; d.v = 60; d.x += 5; d.y = 1356; } if (d.y > 1440) { ring(d.x, 1443, 0.7); drops.splice(i, 1); } }
      for (const r of rip) r[2] += dt; while (rip.length && rip[rip.length - 1][2] > 5) rip.pop();
      const RP = new Float32Array(24); rip.forEach((r, i) => RP.set(r, i * 4)); const DR = new Float32Array(16); drops.slice(0, 4).forEach((d, i) => DR.set([d.x, d.y, Math.min(9, d.v * 0.014), 1], i * 4));
      GL.draw(g, S, { PH: ph, RUN: run, WT: S.still ? 1.3 : wt, POUR: pour, FALL: fall, RP: { n: 4, v: RP }, DR: { n: 4, v: DR } }, held || Math.abs(om) > 0.05);
    }
  });
  A.scene = { push: (v) => { touched = true; om = Math.min(6, om + (v || 2)); }, get state() { return { ph, om, pour, fall, head }; } };
  if (PL.scene) { const c = PL.scene.S.canvas; c.tabIndex = 0; c.addEventListener("keydown", (e) => { if (["Enter", " ", "ArrowRight", "ArrowUp"].includes(e.key)) { e.preventDefault(); A.scene.push(1.4); } }); }
})();
