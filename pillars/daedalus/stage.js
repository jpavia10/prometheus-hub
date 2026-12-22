/* Daedalus's scene (21 Dec 2026): the painted mechanical bird flies. Take a wing and it beats with your finger; wind the brass base round and
   let go, and the clockwork beats the wings by itself until it runs down and settles. Each wing is the painter's own, turned at its
   shoulder with the tip a little behind the root; the body lifts against the beat, the head nods and the wheels turn. bird_m.webp holds
   the near wing, the far wing and the body; behind them is the same yard with no bird (bare.webp). At rest nothing is drawn at all: the
   painting is the painting. */
(function () {
  "use strict";
  const A = window.DAEDALUS; if (!A || !window.PAINT) return;
  const GL = PAINT.open({ url: "../../art/worlds/world_daedalus.webp", region: [0, 720, 1080, 1450], tex: { BR: "bare.webp", BM: "bird_m.webp" },
    uniforms: "uniform vec3 NW;uniform vec3 FW;uniform float BOB;uniform float NOD;uniform float GR;uniform float LID;uniform float ON;",
    glsl: `
const vec2 NS=vec2(463.,1080.),FS=vec2(722.,1084.);
vec2 box(vec2 p){return vec2(p.x/1080.,(p.y-890.)/560.);}
float inb(vec2 p){return step(891.,p.y)*step(p.y,1449.);}
vec2 rot(vec2 d,float a){float c=cos(a),s=sin(a);return vec2(d.x*c-d.y*s,d.x*s+d.y*c);}
float bend(vec3 a,float r){return a.x+(a.y*4.-a.z-a.x*3.)*r+(a.x*2.-a.y*4.+a.z*2.)*r*r;}      /* the turn at the root, half way and at the tip */
vec3 bare(vec2 p){vec3 a=pic(p);if(p.y<894.||p.y>1446.)return a;vec3 b=texture2D(BR,box(p)).rgb;return mix(a,b,smoothstep(894.,902.,p.y)*(1.-smoothstep(1438.,1446.,p.y)));}
vec4 scene(vec2 p,vec2 u){
  if(ON<=0.)return vec4(0.);vec2 sp=p;vec3 col=bare(p);
  /* the lid of the base goes round under the feet */
  {vec2 e=(p-vec2(495.,1389.))/vec2(180.,15.5);float r=length(e);if(r<1.){vec2 q=vec2(495.,1389.)+rot(e,LID)*vec2(180.,15.5);col=mix(col,bare(q),(1.-smoothstep(.9,1.,r))*step(.01,abs(LID)));}}
  vec2 w=p-vec2(0.,BOB);
  /* the far wing, behind the body */
  {vec2 d=w-FS;float r=length(d)/385.;vec2 q=FS+rot(d,bend(FW,min(r,1.3)));float edge=712.-max(0.,q.y-1112.)*.62;float ext=step(q.x,edge)*step(630.,q.x)*step(1092.,q.y)*step(q.y,1176.-(712.-q.x)*.25);vec2 s=q;if(ext>.5)s.x=2.*edge-q.x+4.;
    if(s.x>1078.){float o=s.x-1078.;s=vec2(1078.-o,s.y+o*.05);}
    float a=max(texture2D(BM,box(s)).g*inb(s),ext*.96);if(a>.004&&s.x>0.){vec3 c=pic(s);float lift=-bend(FW,.6);c*=1.+clamp(lift,-.5,.5)*.42;c+=vec3(.10,.06,.02)*max(0.,lift);col=mix(col,c,a);sp=mix(sp,s,a);}}
  /* the body on its stand */
  {float up=1.-smoothstep(1186.,1292.,p.y);vec2 q=p-vec2(0.,BOB*up);vec2 n=q-vec2(664.,1118.);float nr=length(n);float k=NOD*smoothstep(26.,190.,nr)*smoothstep(1120.,1080.,q.y)*smoothstep(590.,650.,q.x);q=vec2(664.,1118.)+rot(n,k);
    vec2 g=q-vec2(475.,1143.);if(length(g)<27.)q=vec2(475.,1143.)+rot(g,GR);g=q-vec2(526.,1238.);if(length(g)<19.)q=vec2(526.,1238.)+rot(g,-GR*1.4);g=q-vec2(561.,1236.);if(length(g)<14.)q=vec2(561.,1236.)+rot(g,GR*1.9);g=q-vec2(452.,1339.);if(length(g)<14.)q=vec2(452.,1339.)+rot(g,GR*1.5);
    float a=texture2D(BM,box(q)).b*inb(q);if(a>.004){col=mix(col,pic(q),a);sp=mix(sp,q,a);}}
  /* the near wing, in front */
  {vec2 d=w-NS;float r=length(d)/465.;vec2 s=NS+rot(d,-bend(NW,min(r,1.3)));
    if(s.x<2.){float o=2.-s.x;s=vec2(2.+o,s.y+o*.274);}
    float a=texture2D(BM,box(s)).r*inb(s);if(a>.004){vec3 c=pic(s);float lift=bend(NW,.6);c*=1.+clamp(lift,-.5,.5)*.40;c+=vec3(.12,.07,.02)*max(0.,lift);col=mix(col,c,a);sp=mix(sp,s,a);}}
  float f=smoothstep(720.,736.,p.y)*(1.-smoothstep(1438.,1448.,p.y));
  return vec4(lit(col,sp,u),ON*f);}` });

  const P = (x, y) => [x / 1080, y / 1935], UP = 0.44, DOWN = -0.42;
  let ph = 0, wound = 0, ang = 0, vel = 0, hold = null, g0 = 0, a0 = 0, lag = [0, 0, 0], gear = 0, lid = 0, bob = 0, on = 0, touched = false, idle = 0, lastA = 0, wa = 0, quiet = 0, told = false;
  const toPic = (x, y, S) => { const o = S.at(0.5, 1150 / 1935), k = o[2] / 1080; return [540 + (x - o[0]) / k, 1150 + (y - o[1]) / k]; };
  const what = (x, y, S) => { const [u, v] = toPic(x, y, S); if (v > 1352 && v < 1480 && u > 250 && u < 740) return "base"; if (v < 1345 && v > 860) { if (u < 470) return "near"; if (u > 700) return "far"; if (v > 900) return "body"; } return null; };
  const turnAt = (x, y, S, w) => { const [u, v] = toPic(x, y, S), c = w === "far" ? [722, 1084] : [463, 1080]; return w === "far" ? Math.atan2(-(v - c[1]), Math.max(60, u - c[0])) : Math.atan2(-(v - c[1]), Math.max(60, c[0] - u)); };
  const PL = A.place({
    label: "The mechanical bird: drag a wing up and down, or wind the brass base round and let go",
    grab(x, y, S) { const w = what(x, y, S); if (!w) return false; hold = w; touched = true; told = false; vel = 0; if (w === "base") { const [u, v] = toPic(x, y, S); wa = Math.atan2(v - 1395, u - 495); } else { g0 = w === "body" ? y : turnAt(x, y, S, w); a0 = ang; } return true; },
    drag(x, y, dx, dy, S, h) {
      if (!h || !hold) return; const dt = Math.max(0.008, S.dt || 0.016), was = ang;
      if (hold === "base") { const m = Math.hypot(dx, dy) / S.per(1); wound = Math.min(1, wound + m * 0.62); lid += (dx >= 0 ? 1 : -1) * m * 5; gear -= m * 14; ang += (0.16 * wound - ang) * 0.2; return; }
      const t = hold === "body" ? a0 - (y - g0) / S.per(0.42) : a0 + (turnAt(x, y, S, hold) - g0); ang = Math.max(DOWN, Math.min(UP, t)); vel = vel * 0.5 + 0.5 * (ang - was) / dt; gear += (ang - was) * 5;
    },
    release(x, y, S, moved) { if (hold === "base") { ph = 0.4; } else if (hold && moved > 8) { wound = Math.max(wound, Math.min(0.42, Math.abs(vel) * 0.05 + Math.abs(ang) * 0.3)); ph = Math.asin(Math.max(-1, Math.min(1, ang / 0.44))); } hold = null; },
    tap(x, y, S) { const w = what(x, y, S); if (!w) return; touched = true; wound = Math.max(wound, w === "base" ? 0.6 : 0.34); ph = 0; if (S.still) { ang = ang > 0.1 ? 0 : 0.36; lag = [ang * 0.8, ang, ang * 1.02]; on = 1; } },
    draw(g, S) {
      const dt = S.still ? 0 : S.dt;
      if (!S.still) {
        if (!touched) { idle += dt; const k = idle % 8; if (k > 1.6 && k < 1.6 + dt * 1.5) { wound = 0.17; ph = 0; } }        // left alone, it stirs now and then
        if (!hold) {
          if (wound > 0.004) { const amp = 0.45 * Math.sqrt(Math.min(1, wound)), sp = 2 * Math.PI * (1.15 + 0.95 * Math.sqrt(wound)), s = Math.sin(ph); ph += sp * dt * (Math.cos(ph) < 0 ? 1.28 : 0.82); const want = amp * (s > 0 ? s * 0.98 : s * 0.9); ang += (want - ang) * Math.min(1, dt * 18); wound = Math.max(0, wound - dt * (0.055 + 0.13 * wound)); gear += sp * dt * 0.55; lid += dt * wound * 0.9; }
          else { ang += (0 - ang) * Math.min(1, dt * 5); if (Math.abs(ang) < 0.002) ang = 0; }
        }
        lag[0] += (ang * 0.72 - lag[0]) * Math.min(1, dt * 40); lag[1] += (ang - lag[1]) * Math.min(1, dt * 26); lag[2] += (ang * 1.16 - lag[2]) * Math.min(1, dt * 13);
        const v = (ang - lastA) / Math.max(0.008, dt); lastA = ang; bob += (Math.max(-9, Math.min(9, v * 2.3)) - bob) * Math.min(1, dt * 12);
        const moving = hold || wound > 0.004 || Math.abs(ang) > 0.002 || Math.abs(lag[2]) > 0.002 || Math.abs(bob) > 0.15; quiet = moving ? 0 : quiet + dt; if (moving) on = 1; else if (quiet > 0.05) { on = Math.max(0, on - dt * 5); lid = 0; }
      }
      if (on <= 0 && GL.clearNow && GL.clearNow()) return;
      const far = lag.map((a, i) => a * [0.94, 0.94, 0.9][i]);
      GL.draw(g, S, { NW: lag, FW: far, BOB: bob, NOD: bob * 0.012, GR: gear, LID: lid, ON: on }, on > 0);
    }
  });
  A.scene = { wind: (k) => { touched = true; wound = Math.min(1, k || 1); ph = 0; }, pose: (a) => { touched = true; wound = 0; hold = "x"; ang = a; lag = [a * 0.72, a, a * 1.16]; }, get state() { return { ang, wound, on, bob }; } };
  if (PL.scene) { const c = PL.scene.S.canvas; c.tabIndex = 0; c.addEventListener("keydown", (e) => { if (["Enter", " ", "ArrowUp"].includes(e.key)) { e.preventDefault(); A.scene.wind(0.8); } }); }
})();
