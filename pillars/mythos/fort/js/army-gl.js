/* Soldiers and horses: every part is carried by a bone, and what someone is doing (iB.x) decides how the bones move. From Highwater. */
export const MAN_VERT = /* glsl */`
uniform mat4 projectionMatrix, viewMatrix; in vec3 position; in vec4 nrm; in vec4 col; in vec4 mtl; /* bone, colour slot, kind */ in vec4 iA; /* x y z yaw */ in vec4 iB; /* what they're doing, how far through it, seed, size */ in vec4 iC; /* cloth colour, hurt */ uniform float uHorse;
out vec3 vN, vW, vC; out float vAo; flat out float vK; out float vY; flat out vec2 vHeal;
vec3 rx(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c); } vec3 rz(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z); } vec3 ry(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c); }
/* cloth below the hips (bone 13) belongs to neither leg: it hangs, and goes out only where a leg is in the way, forward over the one in front and back over the one behind, taut between them; its hem comes up by as much as it is pushed out. l, k: how far each thigh and each knee is bent, left and right. Over a lap it lies on the thighs and falls from the knees */
vec2 soft(vec2 v, float k){ return .5*(v+sqrt(v*v+k*k)); } /* no less than nothing, without a corner */ vec3 skirt(vec3 p, vec2 l, vec2 k){ float d=max(.45-p.y,1e-4), R=.074-.021*smoothstep(0.,.22,d), sit=smoothstep(.6,1.,min(l.x,l.y)); vec3 o=p;
  if(sit<1.){ vec2 s=clamp(l-k,-1.2,1.2), hk=.215*cos(l), he=hk+.19*cos(s), z=mix(mix(d*tan(clamp(l,-1.2,1.2)),.215*sin(l)+(d-hk)*tan(s),step(hk,vec2(d))),.215*sin(l)+.19*sin(s),step(he,vec2(d))), q=1.-smoothstep(vec2(.035),vec2(.17),abs(vec2(p.x+.05,p.x-.05))), r=R/mix(cos(l),cos(s),smoothstep(hk-.02,hk+.07,vec2(d)))-max(R,.83*sqrt(max(pow(.095+.09*d,2.)-p.x*p.x,0.))), F=soft(r+z*1.08,.02)*q, K=soft(r-z*1.08,.02)*q; /* how far depends on the place and not on the cloth: whoever wears two gowns keeps the one over the other */ float f=smoothstep(-.04,.04,p.z), u=mix(-K.y-soft(vec2(K.x-K.y),.02).x+.01,F.y+soft(vec2(F.x-F.y),.02).x-.01,f)*smoothstep(.485,.445,p.y), g=min(.26,abs(z.x-z.y)*.75); vec2 e=.8*max(d-he-.012,0.)*smoothstep(vec2(.05),vec2(.14),mix(K,F,f)); /* and where a heel comes up behind, it takes the hem up with it */ o.z+=u; o.y+=max(d*(1.-1./sqrt(1.+u*u/(d*d))),max(e.x,e.y)); o.x-=sign(p.x)*g*3.*max(abs(p.x)-.10,0.); }
  if(sit>0.){ float w=smoothstep(-.05,.05,p.x), K=mix(k.x,k.y,w)*smoothstep(.241,.235,p.y), H=mix(l.x,l.y,w)*smoothstep(.446,.440,p.y); vec3 q=p; q.y-=.235; q=rx(q,K); q.y+=.235-.45; q=rx(q,-H); q.y+=.45; o=mix(o,q,sit); } return o; }
void main(){ vec3 p=position*1., n=nrm.xyz; int b=int(mtl.x+.5), a=int(iB.x+.5); float t=iB.y, sd=iB.z, S=sin(t), C=cos(t); float lean=0., bob=0., tw=0., drop=0., fall=0.; vec2 aL=vec2(0.,.08), aR=vec2(0.,.08); float eL=.18, eR=.18, lL=0., lR=0., kL=0., kR=0., hd=0., hy=0., wp=0.;
    /* between two poses (gait.js, told): below the number, how far he has got into it; above it, how far his legs swing */ float told=iB.x-float(a), into=told<-.001?clamp(1.+told/.45,0.,1.):1., sway=0.;
  if(uHorse<.5){
    if(a==0){ float q=sin(uTime*1.4+sd*30.); bob=q*.004; hy=.45*sin(uTime*.31+sd*40.)*step(.4,fract(sd*7.)); aL.x=.05*q; aR.x=-.04*q; /* he rests on one leg and then on the other */ float s=smoothstep(-.3,.3,sin(uTime*(.17+.11*fract(sd*5.))+sd*47.))*2.-1.; sway=.014*s; lL=.10*max(s,0.); kL=.20*max(s,0.); lR=.10*max(-s,0.); kR=.20*max(-s,0.); }
    /* the same with empty hands, at his ease: some fold their arms, some put a hand on the hip or both behind them, the rest let them hang; he looks about him, and shifts from one leg to the other */
    else if(a==40){ float q=sin(uTime*1.4+sd*30.), s=smoothstep(-.35,.35,sin(uTime*(.16+.12*fract(sd*5.))+sd*47.))*2.-1., g=fract(sd*13.7), o=smoothstep(.1,.7,sin(uTime*.23+sd*61.)); bob=q*.003; sway=.022*s; tw=.09*s; lean=.02+.05*(fract(sd*3.3)-.5);
      lL=.17*max(s,0.); kL=.34*max(s,0.); lR=.17*max(-s,0.); kR=.34*max(-s,0.); hy=.60*o*sin(uTime*.41+sd*23.)-.05*s; hd=.10*sin(uTime*.29+sd*11.);
      if(g<.26){ aL=vec2(.62+.02*q,-.34); aR=vec2(.54-.02*q,-.34); eL=1.42; eR=1.50; } else if(g<.44){ aR=vec2(-.30,.52); eR=1.05; aL=vec2(.05*q,.09); eL=.24; } else if(g<.60){ aL=aR=vec2(-.42,-.12); eL=eR=.30; lean-=.04; } else { aL=vec2(.05*q+.05*s,.09); aR=vec2(-.04*q-.05*s,.09); eL=.26; eR=.22; } }
    else if(a==1||a==2||a==6||a==25||a==41||a==42){ float k=a==2?1.45:1., free=1.;
      if(a!=25){ /* The foot on the ground stays where it was put down: the thigh goes back evenly while it bears him and comes forward quickly, and swings as far as he really moves. Who says nothing about it goes 26 a tile, and then it follows from his size */
        if(told>.003) k=told/.2475; else if(a!=2) k=asin(clamp(.1208/iB.w,.12,.80))/.55; t-=.19*sin(2.*t); S=sin(t); C=cos(t); free=.75+.5*fract(sd*5.3); }
      lL=S*.55*k; lR=-S*.55*k; kL=cos(t-.35); kR=.9*k*pow(max(0.,-kL),1.5)+.08; kL=.9*k*pow(max(0.,kL),1.5)+.08; /* the knee bends in the leg that comes forward, off the ground */ aL.x=-S*.5*k; aR.x=S*.5*k; eL=eR=a==2?1.2:.35; bob=abs(C)*.018*k; lean=a==2?.24:.07; tw=S*.10;
      if(a!=25){ /* he comes down onto each foot and over it; everybody has his own way of holding himself */ float own=fract(sd*3.7)-.5; bob=.008-.038*k*k*S*S; sway=.016*C*min(k,1.); tw=S*.15*k*free; hy=-tw*.7+.12*sin(uTime*.5+sd*50.); if(a==1){ aL.x=aL.x*free+.04; aR.x=aR.x*free+.04; eL=.24+.30*fract(sd*9.1); eR=eL+.22*max(0.,S)*k; eL+=.22*max(0.,-S)*k; lean=.02+.06*k+.10*own; aL.y=aR.y=.07+.06*fract(sd*4.9); } }
      if(a==6){ aL=vec2(1.05,-.10); aR=vec2(1.05,-.10); eL=eR=.55; lean=-.06; /* held against him, and it sinks a little at each step */ float g=.05*S*S*k; aL.x-=g; aR.x-=g; tw*=.35; kL+=.06; kR+=.06; bob-=.006; }
      /* a log or a beam along the right shoulder, that hand on it and the other arm swinging; a sack or a cask on his back, bent under it with both hands at his neck */
      if(a==41){ aR=vec2(1.08+.03*S,-.02); eR=1.42; aL=vec2(-S*.42*k*free+.02,.16); eL=.34; lean=.07+.03*k; tw=tw*.4+.05; hy=.10; kL+=.07; kR+=.07; bob-=.008; }
      if(a==42){ aL=aR=vec2(.56,.12); eL=eR=2.50; lean=.27+.03*S*S; hd=.16; tw*=.45; kL+=.12; kR+=.12; bob-=.014; }
      /* with a staff in his right hand, which stays upright */ if(a==25){ aR=vec2(.12+.07*S,.05); eR=.26; wp=lean+.18-aR.x-eR; } }
    else if(a==3){ float q=fract(t/6.283), u=q<.55?smoothstep(0.,.55,q):1.-smoothstep(.55,.70,q); aR=vec2(.3+2.1*u,.05); aL=vec2(.35+1.9*u,-.35); eR=.5+.5*u; eL=.6+.4*u; lean=.32-.42*u; tw=-.3+.5*u; lL=.32; lR=-.28; kR=.1; kL=.15; wp=.7*(1.-u); }
    else if(a==4){ float q=.5+.5*S; aR=vec2(.7+1.1*q,.1); eR=.9; aL=vec2(.75,.05); eL=.7; lean=.22; lL=.2; lR=-.15; wp=.5; }
    /* bent over what he does with his hands: they go round by turns, near him and away from him, and his weight goes with them */
    else if(a==5){ float q=.5+.5*S, u=.5+.5*sin(t+1.9), v=sin(t*.5+sd*9.); aR=vec2(.52+.46*q,-.12+.05*C); aL=vec2(.62+.46*u,-.22-.05*C); eR=.62-.24*q; eL=.66-.26*u; lean=.38-.07*(q+u)+.04*v; tw=.12*(q-u); lL=.30+.05*v; lR=-.24+.05*v; kL=.26+.06*v; kR=.12-.05*v; sway=.012*v; bob=-.010+.006*C; hd=-.12; hy=.10*(u-q); }
    /* a hoe: up slowly, down at once, drawn towards him, and a small step on now and then */
    else if(a==43){ float f=fract(t/6.2831853), u=smoothstep(.02,.44,f)*(1.-smoothstep(.46,.57,f)), d=smoothstep(.58,.84,f)*(1.-smoothstep(.88,1.,f)), v=sin(t*.25+sd*9.); aR=vec2(.42+.95*u-.16*d,-.10); aL=vec2(.70+.72*u-.22*d,-.27); eR=.40+.34*d+.10*u; eL=.42+.36*d; lean=.50-.36*u-.12*d; tw=-.10+.16*u; lL=.34+.05*v; lR=-.27; kL=.24-.10*u; kR=.10+.08*d; bob=-.012+.012*u; sway=.010*v; hd=-.14*(1.-u); wp=.10-.20*u; }
    /* he bends down for something, takes hold of it, and comes up with it against him. t: one lift in 6.28 */
    else if(a==44){ float f=fract(t/6.2831853), d=smoothstep(.0,.30,f)*(1.-smoothstep(.46,.86,f)), g=smoothstep(.36,.80,f)*(1.-smoothstep(.90,1.,f)); lean=.06+.86*d-.06*g; drop=.085*d; lL=.12+.62*d; lR=-.06+.58*d; kL=.10+1.06*d; kR=.10+1.02*d; aL=aR=vec2(.22+.62*d+.78*g,-.08); eL=eR=.30+.16*d+.24*g; hd=-.20*d; }
    else if(a==7){ float q=clamp(t,0.,1.), u=q<.4?smoothstep(0.,.4,q):1.-smoothstep(.4,.58,q); aR=vec2(.5+1.9*u,.35*u); eR=.35+.9*u; tw=.55*u-.35*(1.-u)*step(.4,q); lean=.12+.12*(1.-u); aL=vec2(.75,.1); eL=1.1; lL=.38; lR=-.34; kR=.12; wp=.4-.9*u; }
    else if(a==8){ float q=clamp(t,0.,1.), u=smoothstep(.08,.6,q)*(1.-step(.72,q)); aL=vec2(1.52,.0); eL=.04; aR=vec2(1.50,.25*u); eR=.2+2.15*u; tw=-.75; hy=.75; lL=.22; lR=-.22; }
    else if(a==9){ float q=clamp(t,0.,1.); fall=q*q*1.52; aL.x=.8*q; aR.x=1.3*q; kL=.6*q; kR=.3*q; }
    else if(a==10){ drop=.24; lL=1.45; lR=1.35; kL=1.5; kR=1.45; aL=vec2(.6,.1); aR=vec2(.7,.1); eL=eR=.7; lean=.1; bob=sin(uTime*1.2+sd*9.)*.003; }
    else if(a==11){ float q=.5+.5*S; aR=vec2(2.35+.10*q,.24+.20*S); eR=.42-.26*S; aL=vec2(.42+.10*q,.22); eL=.75; lean=-.05-.03*q; tw=.10+.07*S; lL=.13; lR=-.17; kL=.10; kR=.09; sway=.012*S; bob=.004*C; hd=.06; hy=.14*sin(uTime*.6+sd*31.); }
    else if(a>=12&&a<=15){ lL=lR=1.02; kL=kR=.95; aL=vec2(.55,.02); eL=.95; aR=vec2(.35,.12); eR=.7; if(a==14){ lean=.28; bob=S*.03; } if(a==13) bob=abs(S)*.012; if(a==15){ float q=clamp(t,0.,1.), u=q<.4?smoothstep(0.,.4,q):1.-smoothstep(.4,.6,q); aR=vec2(.5+2.1*u,.5*u); eR=.4+.6*u; lean=.2; wp=.3-.7*u; } }
    else if(a==16){ float q=clamp(t,0.,1.), u=q<.45?-smoothstep(0.,.45,q)*.5:smoothstep(.45,.58,q)*(1.-smoothstep(.62,1.,q)); aR=vec2(1.0+.35*u,.1); eR=.9-.8*max(u,0.)+.5*max(-u,0.); aL=vec2(1.05,-.05); eL=.6-.4*max(u,0.); lean=.12+.16*max(u,0.); lL=.4+.1*u; lR=-.4; wp=-1.05; }
    /* a scythe, swung from the hips; seed cast from a basket on the arm; the handles of a plough */
    else if(a==17){ float q=sin(t); tw=.80*q; aL=vec2(.62,.02); eL=.45; aR=vec2(.70,.10); eR=.40; lean=.20; lL=.20; lR=-.18; kL=.12; kR=.10; hy=-.35*q; wp=-1.10; bob=-.012+.006*cos(t*2.); }
    else if(a==18||a==19){ lL=S*.50; lR=-S*.50; kL=max(0.,C)*.8+.08; kR=max(0.,-C)*.8+.08; bob=abs(C)*.014; if(a==18){ float u=sin(t*.5), v=max(0.,u); aL=vec2(.42,.16); eL=1.35; aR=vec2(.30+1.0*v,.05+.75*v); eR=1.1-.95*v; tw=.30*u; lean=.05; } else { aL=aR=vec2(.66,.02); eL=eR=.42; lean=.20; bob*=.6; } }
    /* healers. t: 0 to 1 gathering, 1 to 2 letting go. kneeling with both hands on him; arms up from the ground and down again; the lantern held out; the lantern held high */
    else if(a==20){ float q=smoothstep(0.,.35,t)*(1.-smoothstep(1.55,2.,t)), s=sin(uTime*7.+sd*9.); drop=.205*q; lL=.10*q; lR=-.06*q; kL=1.50*q; kR=1.62*q; aL=aR=vec2(.35+.62*q+.03*s,.08-.20*q); eL=eR=.25+.30*q; lean=.10+.30*q; hd=-.10*q; }
    else if(a==21){ float u=smoothstep(.0,.85,t), v=smoothstep(1.,1.35,t)*(1.-smoothstep(1.7,2.,t)), e=smoothstep(1.55,2.,t); aL=aR=vec2(mix(mix(.55,2.75,u),1.35,smoothstep(1.,1.3,t))*(1.-e*.9),mix(-.12,.35,u)+.75*v); eL=eR=mix(.6,.12,u)+.2*e; lean=mix(.20,-.12,u)+.12*v+.05*e; hd=mix(-.1,.42,u)*(1.-smoothstep(1.,1.4,t)); bob=.020*u*(1.-v); tw=.10*sin(t*4.); lL=.12; lR=-.12; }
    else if(a==22){ float u=smoothstep(0.,.8,t)*(1.-smoothstep(1.45,2.,t)), k=smoothstep(.92,1.08,t)*(1.-smoothstep(1.2,1.6,t)); aR=vec2(1.24*u+.12*k,.02); eR=mix(.18,.22,u); wp=mix(0.,-1.66-.16*k,u); aL=vec2(.2+.9*u-.3*k,.35*u); eL=.3+.5*u; lean=-.10*u+.22*k; tw=.18*u; lL=.30*u; lR=-.26*u; kR=.08; }
    else if(a==23){ float u=smoothstep(0.,.75,t)*(1.-smoothstep(1.5,2.,t)), s=sin(uTime*11.)*.012*u; aR=vec2(2.62*u+s,.06); eR=mix(.18,.12,u); wp=mix(0.,-2.74,u); aL=vec2(2.35*u-s,.30*u); eL=.2; lean=-.10*u; hd=.40*u; bob=.018*u; lL=.14*u; lR=-.16*u; }
    /* the lamplighter (envoys.js): up on his toes, the pole held up to the lamp, t 0 to 2, and down again; and the fool with three balls in the air: his hands go up and down by turns */
    else if(a==24){ float u=smoothstep(0.,.45,t)*(1.-smoothstep(1.55,2.,t)); aR=vec2(mix(.12,2.36,u),.05+.05*u); eR=mix(.26,.10,u); lean=mix(.04,-.07,u); wp=lean+.18-aR.x-eR-.26*u; aL=vec2(.18-.30*u,.12*u); eL=.35; hd=.52*u; bob=.022*u; tw=.08*u; }
    /* Reciprocal crosscut pull and vertical pit saw, both hands on the haft. */
    else if(a==27){
      float phase=abs(t)-1., beat=phase/6.283185, returning=smoothstep(8.,9.,beat);
      float depth=beat<8.?(beat-sin(phase)/6.283185)/8.:1.-returning;
      float reach=.065-(beat<8.?sign(t)*.034*sin(phase):0.);
      // Upper arm and forearm aim at the crossbar. Lean into the long reach.
      lean=.045+.37*smoothstep(.032,.098,reach); hd=-.12; lL=.20; lR=-.21; kR=.15; kL=.13;
      float y=(.245-.104*depth)/iB.w-.46-.285*cos(lean), z=reach/iB.w-.285*sin(lean);
      float elbow=acos(clamp((y*y+z*z-.145*.145-.12*.12)/(.29*.12),-.98,.999));
      aL=aR=vec2(atan(z,-y)-atan(.12*sin(elbow),.145+.12*cos(elbow))+lean,-.04);
      eL=eR=elbow;
    }
    else if(a==28){aL=aR=vec2(1.05+.67*S,.02);eL=eR=.63-.16*S;lean=.19-.13*S;hd=-.13; lL=.20;lR=-.18;kL=.12;kR=.14;}
    // Brace on both legs, tap the block level with the free hand beside it.
    else if(a==29){
      float f=fract(t/6.2831853);
      float lift=smoothstep(.06,.58,f)*(1.-smoothstep(.58,.76,f));
      float recoil=.12*max(0.,1.-abs(f-.82)*16.);
      aR=vec2(.82+.74*lift+recoil,.09);eR=.49+.45*lift;wp=.27-.22*lift;
      aL=vec2(.89,-.10);eL=.32;lean=.80-.26*lift;tw=.06-.16*lift;
      lL=.98;lR=.38;kL=1.28;kR=1.41;drop=.12;hd=.18;
    }
    // Hand over hand on the two falls. Lean back under the suspended load.
    else if(a==30){
      float take=.5+.5*S;
      aL=vec2(1.06+.89*take,-.08);aR=vec2(1.95-.89*take,-.08);
      eL=.38+.42*(1.-take);eR=.38+.42*take;
      lean=-.10-.12*abs(C);tw=.14*S;hd=-.29;
      lL=.38;lR=-.15;kL=.44;kR=.18;drop=.025+.022*abs(C);
    }
    // Ascend and descend facing the rungs. Opposite foot and hand advance.
    else if(a==31){
      aL=vec2(1.82+.39*S,.04);aR=vec2(1.82-.39*S,.04);
      eL=.56-.35*S;eR=.56+.35*S;
      lL=.68-.44*S;lR=.68+.44*S;kL=.80-.44*S;kR=.80+.44*S;
      tw=.08*S;lean=.14;hd=-.24;
    }
    // Timber mallet. Long backswing, quick strike and a short rebound.
    else if(a==32){
      float f=fract(t/6.2831853);
      float lift=smoothstep(.04,.59,f)*(1.-smoothstep(.59,.76,f));
      float recoil=.17*max(0.,1.-abs(f-.83)*14.);
      aR=vec2(.84+.99*lift+recoil,.13);eR=.56+.57*lift;wp=.32-.48*lift;
      aL=vec2(.97,-.08);eL=.39;lean=.34-.29*lift;
      tw=.16-.34*lift;hd=.10;lL=.24;lR=-.11;kL=.24+.12*(1.-lift);kR=.15;
    }
    // Forge hammer. At t=0 the face lies level on the work. The wrist
    // rolls back as the elbow lifts. The left hand stays on the tongs.
    else if(a==33){
      lean=.29; hd=-.13; lL=.21; lR=-.19; kL=.23; kR=.14;
      aL=vec2(1.25,0.); eL=.70;
      aR=vec2(1.335+.90*t,0.); eR=.95+.18*t; wp=-1.995+.52*t;
    }
    // Bellows crossbar. t is the actual board angle in radians.
    else if(a==34){
      lean=.22+.22*(.28-t)/.19; hd=-.12; lL=.21; lR=-.22; kR=.14; kL=.20;
      float y=(.137+.40*sin(t)-.026)/iB.w-.46-.285*cos(lean);
      float z=(.45-.40*cos(t))/iB.w-.285*sin(lean);
      float elbow=acos(clamp((y*y+z*z-.145*.145-.1256*.1256)/(.29*.1256),-.99,.999));
      aL=aR=vec2(atan(z,-y)-atan(.1256*sin(elbow),.145+.1256*cos(elbow))+lean,0.);
      eL=eR=elbow-.241;
    }
    else if(a==35){ // Tongs grip at the end of the bloom bed.
      lean=.50; lL=.23;lR=-.13;kL=.26;kR=.18;hd=-.14;
      float y=(.149-.026)/iB.w-.46-.285*cos(lean), z=.062/iB.w-.285*sin(lean);
      float elbow=acos(clamp((y*y+z*z-.145*.145-.1256*.1256)/(.29*.1256),-.99,.999));
      aL=aR=vec2(atan(z,-y)-atan(.1256*sin(elbow),.145+.1256*cos(elbow))+lean,0.);
      eL=eR=elbow-.241;
    }
    else if(a==36){ // In transit t is the height of the steel in the tongs.
      lean=.28+.38*(1.-smoothstep(.11,.23,t));hd=-.12;
      float y=(t+.004-.026)/iB.w-.46-.285*cos(lean), z=.0845/iB.w-.285*sin(lean);
      float elbow=acos(clamp((y*y+z*z-.145*.145-.1256*.1256)/(.29*.1256),-.99,.999));
      aL=vec2(atan(z,-y)-atan(.1256*sin(elbow),.145+.1256*cos(elbow))+lean,0.);
      eL=elbow-.241;aR=vec2(.46,.17);eR=.39;
      lL=.28*sin(t*88.);lR=-lL;kL=.19;kR=.16;
    }
    else if(a==37){ // The blade rides on the hearth. Both hands follow the cross-grip.
      float level=smoothstep(.095,.164,t);
      lean=.60-.31*level; hd=-.12; lL=.31;lR=-.21;kL=.23;kR=.13;
      float y=t/iB.w-.46-.285*cos(lean), z=.067/iB.w-.285*sin(lean);
      float elbow=acos(clamp((y*y+z*z-.145*.145-.1256*.1256)/(.29*.1256),-.99,.999));
      aL=aR=vec2(atan(z,-y)-atan(.1256*sin(elbow),.145+.1256*cos(elbow))+lean,0.);
      eL=eR=elbow-.241;
    }
    else if(a==26){ aL=vec2(.30+.16*S,.10); aR=vec2(.30-.16*S,.10); eL=1.08+.20*S; eR=1.08-.20*S; hd=.24+.05*sin(t*2.); hy=.10*C; lean=-.05; lL=.10; lR=-.06; }
    /* ---- timber, 60 to 64 (crewkit.js, grip; woodsmen.js). 60: both hands on one thing, 61: the same on one knee, 63: the same while he goes along with it. t says where that thing is: 1000 times how high over his feet, and how far
       before him, in tiles. He leans and stoops as far as his arms need, so a saw, a pole or a log is really held, and his back goes with every pull ---- */
    else if(a==60||a==61||a==63){
      float n=floor(t+.0005), z=max(t-n,0.)/iB.w, go=0.; if(a==63){ go=mod(n,100.)*.0628318; n=floor(n*.01)*5.; }
      float y=n*.001/iB.w, bend=0.; drop=a==61?.205:.15*(1.-smoothstep(.05,.42,y))+.012;
      float hip=.46-drop, r=max(length(vec2(z,y-hip)),.02);
      lean=clamp(atan(z,y-hip)-acos(clamp((.0812+r*r-.0576)/(.57*r),-1.,1.)),-.12,a==61?1.3:1.15);
      float Y=y-hip-.285*cos(lean), Z=z-.285*sin(lean), e=acos(clamp((Y*Y+Z*Z-.145*.145-.1237*.1237)/(.29*.1237),-.99,.999));
      aL=aR=vec2(atan(Z,-Y)-atan(.1237*sin(e),.145+.1237*cos(e))+lean,-.05); eL=eR=e-.2415; hd=-.22*lean; hy=.05*sin(uTime*.7+sd*19.); sway=.004*sin(uTime*1.1+sd*30.);
      if(a==61){ lL=1.50; kL=1.50; lR=-.05; kR=1.60; }
      else { bend=acos(clamp(1.-(drop-.012)/.45,0.,1.)); if(a==63){ float q=sin(go), w=cos(go); lL=bend+.40*q; lR=bend-.40*q; kL=2.*bend+.75*max(0.,w)+.08; kR=2.*bend+.75*max(0.,-w)+.08; } else { lL=bend+.24; lR=bend-.24; kL=2.*bend+.12; kR=2.*bend+.08; } }
    }
    /* 62: an axe swung from the side into a standing trunk, 64: from over his head into what lies before him. It goes back slowly, comes down at once (.62 of the way through), sticks, and is worked loose */
    else if(a==62||a==64){
      float f=fract(t/6.2831853), w=smoothstep(.02,.45,f)*(1.-smoothstep(.50,.62,f)), h=smoothstep(.62,.65,f)*(1.-smoothstep(.74,.86,f))*sin((f-.62)*90.)*.05;
      if(a==62){ tw=-.20+1.10*w+h; aR=vec2(1.00+.74*w,.06+.30*w); aL=vec2(1.06+.48*w,-.46+.10*w); eR=.30+.42*w; eL=.34+.30*w; lean=.52-.42*w; wp=-1.; lL=.38-.14*w; lR=-.34; kL=.36-.12*w; kR=.10+.12*w; sway=-.022+.040*w; }
      else { tw=.05-.16*w; aR=vec2(1.05+1.45*w,.05); aL=vec2(1.10+1.24*w,-.40); eR=.25+.65*w; eL=.30+.55*w; lean=.64-.76*w+h; wp=-1.05-.10*w; lL=.36; lR=-.34; kL=.32-.12*w; kR=.12; bob=.012*w; }
      drop=.026; hd=-.22*(1.-w);
    }
    /* ---- end of timber ---- */
    bool L=b==2||b==4||b==6||b==8||b==11; float sx=L?-1.:1.;
    /* on his way into a pose or out of it: from standing, joint by joint */ if(into<1.){ vec2 z=vec2(0.,.08); aL=mix(z,aL,into); aR=mix(z,aR,into); eL=mix(.18,eL,into); eR=mix(.18,eR,into); lL*=into; lR*=into; kL*=into; kR*=into; lean*=into; bob*=into; tw*=into; drop*=into; hd*=into; hy*=into; wp*=into; sway*=into; }
    if(b==10){ vec3 h=vec3(sx*.125,.48,.03); p-=h; p=rx(p,-wp); n=rx(n,-wp); p+=h; } if(b==4||b==5||b==10||b==11){ vec3 e=vec3(sx*.125,.60,0.); float q=L?eL:eR; p-=e; p=rx(p,-q); n=rx(n,-q); p+=e; } if(b==2||b==3||b==4||b==5||b==10||b==11){ vec3 s=vec3(sx*.115,.745,0.); vec2 q=L?aL:aR; p-=s; p=rx(p,-q.x); n=rx(n,-q.x); p=rz(p,sx*q.y); n=rz(n,sx*q.y); p+=s; }
    if(b==8||b==9){ vec3 k=vec3(sx*.05,.235,0.); float q=L?kL:kR; p-=k; p=rx(p,q); n=rx(n,q); p+=k; } if(b==13){ vec2 l=vec2(lL,lR), k=vec2(kL,kR); vec3 u=normalize(abs(n.y)<.9?vec3(n.z,0.,-n.x):vec3(1.,0.,0.)), v=cross(n,u), o=skirt(p,l,k); n=normalize(cross(skirt(p+u*.004,l,k)-o,skirt(p+v*.004,l,k)-o)+n*1e-9); p=o; }
    if(b>=6&&b<=9){ vec3 h=vec3(sx*.05,.45,0.); float q=L?lL:lR; p-=h; p=rx(p,-q); n=rx(n,-q); p+=h; }
    if(b==1){ vec3 h=vec3(0.,.80,0.); p-=h; p=ry(p,hy); n=ry(n,hy); p=rx(p,-hd+lean*.6); n=rx(n,-hd+lean*.6); p+=h; } if(b==12){ float q=.12+lean*.5+(a==1||a==25||a==6||a==41||a==42?.18:a==2||a==14?.65:a==13?.3:.0)+.07*sin(uTime*2.6+sd*20.+p.y*6.); vec3 h=vec3(0.,.76,-.06); p-=h; p=rx(p,q*(.4+.6*smoothstep(0.,.4,-p.y))); p+=h; }
    float up=b==13?smoothstep(.43,.48,position.y):b<6||b>=10?1.:0.; if(up>0.){ vec3 h=vec3(0.,.46,0.); p-=h; p=ry(p,tw*up); n=ry(n,tw*up); p=rx(p,lean*up); n=rx(n,lean*up); p+=h; } p.x+=sway*smoothstep(0.,.45,p.y); p.y+=bob-drop; if(fall>0.){ p=rx(p,-fall); n=rx(n,-fall); p.y+=.07*fall; }
  } else { /* four legs. bones: 0 body 1 neck and head 2-5 upper legs 6-9 lower legs 10 tail */
    float run=a==14||a==2?1.:0., wk=a==13||a==1||a==6?1.:0.; if(a==0||a==12||a==15){ hd=.10+.10*sin(uTime*.7+sd*20.); } if(a==17){ hd=.95+.08*sin(uTime*2.1+sd*9.); } if(a==18) hd=.12+.06*sin(uTime*.9+sd*20.); if(a==19) hd=.62+.10*sin(uTime*.6+sd*20.); /* a dog that sits */ float amp=run*.85+wk*.42; bob=run*S*.045+wk*abs(S)*.012; float pt=run*C*.09; if(a==9){ fall=clamp(t,0.,1.); }
    if(b>=2&&b<=9){ int i=(b-2)%4; bool fr=i<2; float ph=run>.5?(fr?(i==0?0.:.5):(i==2?2.8:3.3)):(i==0?0.:i==1?3.14:i==2?3.9:.76); float q=sin(t+ph)*amp, kn=max(0.,cos(t+ph))*amp*1.25; vec3 hp=vec3(position.x>0.?.085:-.085,fr?.52:.55,fr?.29:-.31); if(b>=6){ vec3 kp=vec3(hp.x,.29,hp.z+(fr?0.:-.03)); p-=kp; p=rx(p,fr?kn:kn*.9); n=rx(n,fr?kn:kn*.9); p+=kp; } if(a==18){ if(b>=6){ vec3 kp=vec3(hp.x,.29,hp.z); p-=kp; p=rx(p,2.45); n=rx(n,2.45); p+=kp; } q=1.42; } if(a==19){ if(fr) q=-.72; else { if(b>=6){ vec3 kp=vec3(hp.x,.29,hp.z-.03); p-=kp; p=rx(p,2.45); n=rx(n,2.45); p+=kp; } q=1.21; } } p-=hp; p=rx(p,-q); n=rx(n,-q); p+=hp; }
    if(b==1){ vec3 h=vec3(0.,.70,.33); p-=h; float q=hd-run*.12+run*S*.10; p=rx(p,q); n=rx(n,q); p+=h; } if(b==10){ vec3 h=vec3(0.,.70,-.43); p-=h; p=rx(p,run*.8+wk*.2); p=ry(p,.25*sin(uTime*1.7+sd*30.)); p+=h; } p=rx(p,pt); if(a==19){ vec3 h=vec3(0.,.55,-.31); p-=h; p=rx(p,-.72); n=rx(n,-.72); p+=h; p.y-=.385; } p.y+=bob-(a==18?.42:0.); if(fall>0.){ p=rz(p,fall*1.45); n=rz(n,fall*1.45); p.y+=.12*fall; } }
  float cy=cos(iA.w), sy=sin(iA.w); mat3 R=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy); vec3 w=R*(p*iB.w)+iA.xyz; vN=R*n; vW=w; vY=w.y-iA.y; int sl=int(mtl.y+.5); vec3 c=pow(col.rgb,vec3(2.2)); if(sl==1) c*=iC.rgb*1.6; else if(sl==2){ float q=fract(sd*17.3); c=q<.3?vec3(.055,.032,.018):q<.55?vec3(.15,.075,.03):q<.75?vec3(.36,.22,.09):q<.88?vec3(.30,.09,.03):vec3(.32,.30,.28); } else if(sl==3){ float q=fract(sd*7.9); c=mix(vec3(.62,.36,.24),vec3(.20,.10,.06),q*q); } else if(sl==4){ float q=fract(sd*11.1); c*=q<.25?vec3(.16,.08,.04)*1.6:q<.5?vec3(.42,.22,.10):q<.7?vec3(.62,.58,.52):q<.85?vec3(.05,.045,.04)*1.4:vec3(.50,.36,.20); } else if(sl==5) c*=iC.rgb*.75; vC=mix(c,vec3(.9,.25,.15),max(iC.a,0.)*.45); vHeal=iC.a<0.?vec2(fract(-iC.a*.999),floor(-iC.a*.999)):vec2(0.); /* being healed: how much, and by which light */ vAo=col.a; vK=mtl.z; if(vK>3.5) vC=col.rgb; /* a pane: where on it (lamps.js) */ gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
export const MAN_FRAG = /* glsl */`in vec3 vN, vW, vC; in float vAo; flat in float vK; in float vY; flat in vec2 vHeal; out vec4 outC; void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 c=vC; if(vK>3.5){ /* horn, with a candle behind it */ vec2 p=(vC.xy-.5)*.08; vec3 q, r=lit(pane(p,vC.z*.1,peerIn(vW,N,p),1.,mix(.55,1.,uGlowy),.37,(fwidth(p.x)+fwidth(p.y))*.25,q),N,vW,1.,max(vY,0.),.25)+q; outC=vec4(finish(r*1.12,vW,vY),1.); return; } float g=texture(tNoise,vW.xy*4.+vW.z*3.).b; float velvet=step(2.5,vK); c*=mix(.86+.28*g,.92+.10*g+.08*texture(tNoise,vW.xy*31.+vW.z*23.).r,velvet); vec3 r=lit(c,N,vW,vAo,max(vY,0.),.25); if(velvet>.5){ float e=1.-abs(dot(N,uViewDir)); r=r*(1.-.30*(1.-e))+c*(uSky*.9+uSunCol*.35)*e*e*1.1; } if(vK>.5&&vK<1.5){ vec3 H=normalize(uViewDir+uSun); r+=(vC*.6+.2)*(uSunCol*pow(max(dot(N,H),0.),36.)*1.6+uSky*.20); } if(vK>1.5&&vK<2.5) r+=vC*mix(1.,2.4,uGlowy); r+=uSky*pow(1.-max(dot(N,uViewDir),0.),3.)*.08; if(vHeal.x>.0){ vec3 hc=vHeal.y<.5?vec3(.66,1.,.40):vec3(1.,.66,.26); float f=1.-max(dot(N,uViewDir),0.), y=fract(uTime*.55)*1.5-.25, b=exp(-pow((vY/.27-y)*6.5,2.)); r+=hc*vHeal.x*(f*f*f*.62+b*.44+.02)/max(uExpo,.2); }
 outC=vec4(finish(r*1.12,vW,vY),1.); }`;
/* a soft dark patch under each of them */
export const FOOT_VERT = /* glsl */`uniform mat4 projectionMatrix, viewMatrix; in vec2 aQ; in vec4 iA; in vec4 iB; out vec2 vQ; out vec3 vW; flat out float vF; void main(){ vQ=aQ*2.-1.; vF=iB.y; vec3 w=iA.xyz+vec3(vQ.x*iA.w+uSun.x*-.25*iB.x,.012,vQ.y*iA.w*(iB.y!=0.?1.:.8)+uSun.z*-.25*iB.x); vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
export const FOOT_FRAG = /* glsl */`in vec2 vQ; in vec3 vW; flat in float vF; out vec4 o; void main(){ if(vF<-1.){ /* smoke from a pipe */ float n=texture(tNoise,vW.xz*2.1+vec2(uTime*.05,-uTime*.09)).g, k=smoothstep(1.,.0,length(vQ))*(-vF-1.)*smoothstep(.08,.55,n); if(k<.01) discard; vec3 c=vec3(.80,.82,.84)*(uSky*1.4+uSunCol*.4+.16); c*=uExpo; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); o=vec4(pow(c,vec3(1./2.2)),k); return; } if(vF<0.){ /* dust */ float n=texture(tNoise,vW.xz*1.3+vec2(0.,uTime*.12)).g; float k=smoothstep(1.,.0,length(vQ))*-vF*smoothstep(.12,.5,n); if(k<.01) discard; vec3 c=vec3(.66,.55,.42)*(uSky*1.1+uSunCol*.5)*.9; c*=uExpo; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); o=vec4(pow(c,vec3(1./2.2)),k); return; } if(vF>0.){ /* foam */ float n=texture(tNoise,vW.xz*.9+vec2(uTime*.05,0.)).g; float k=smoothstep(1.,.1,length(vQ))*vF*smoothstep(.30,.62,n); if(k<.01) discard; vec3 c=(uSky*1.3+uSunCol*.5)*.8; c*=uExpo; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); o=vec4(pow(c,vec3(1./2.2)),k); return; } float a=smoothstep(1.,.15,length(vQ))*.55; if(a<.01) discard; o=vec4(0.,0.,0.,a); }`;
