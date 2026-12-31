/* what every person on the screen does, frame by frame */
()=>{const F=__fort,T=F.C.T,S=F.S;if(window.__M)return;const M=window.__M={on:false,ev:[],n:0,frames:0,last:new Map(),kinds:{}};const o=T.draw;
T.draw=function(R,dt){const r=o.call(this,R,dt);if(!M.on)return r;M.frames++;const now=performance.now()/1000,seen=new Set();
 /* bodies: every instance of a crew figure that has a person beside it in hits */
 const byAt=new Map();for(const h of S.hits)if(h&&h[0]&&h[0].id!==undefined&&!h[0].u)byAt.set(h[1].toFixed(3)+','+h[3].toFixed(3),h[0]);
 for(const [name,b] of T.crews){if(!b||!b.n||!b.d||b.d.length<3||name[0]==='~'||name.startsWith('ring'))continue;const A=b.d[0].array,B=b.d[1].array;for(let i=0;i<b.n;i++){const q=i*4,x=A[q],y=A[q+2],p=byAt.get(x.toFixed(3)+','+y.toFixed(3));if(!p||seen.has(p.id))continue;seen.add(p.id);const s={t:now,x,y,h:A[q+1],a:A[q+3],act:B[q],ph:B[q+1],who:name};const w=M.last.get(p.id);M.last.set(p.id,s);if(!w||now-w.t>.35)continue;const d=now-w.t;M.n++;const m=Math.hypot(x-w.x,y-w.y);let da=Math.abs(s.a-w.a)%6.2832;if(da>Math.PI)da=6.2832-da;
  if(m>.12+d*1.2)M.ev.push(['jump',+m.toFixed(2),w.act,s.act,p.id]);else if(da>1.0)M.ev.push(['spin',+da.toFixed(1),w.act,s.act,p.id]);
  if(s.act!==w.act)M.ev.push(['pose',0,w.act,s.act,p.id]);
  s.still=(s.act===1||s.act===2||s.act===6)&&Math.abs(s.ph-w.ph)<1e-4?(w.still||0)+d:0;if(s.still>.5&&!(w.still>.5))M.ev.push(['frozen walking',+s.still.toFixed(1),w.act,s.act,p.id]);
  s.slide=m>.004&&(s.act===0||s.act===10)?(w.slide||0)+d:0;if(s.slide>.3&&!(w.slide>.3))M.ev.push(['sliding',0,w.act,s.act,p.id]);
  s.idle=s.act>2&&s.act!==9&&Math.abs(s.ph-w.ph)<1e-4?(w.idle||0)+d:0;if(s.idle>1&&!(w.idle>1))M.ev.push(['frozen working',+s.idle.toFixed(1),w.act,s.act,p.id])}}
 for(const [id,w] of M.last)if(!seen.has(id)&&now-w.t<.2&&!w.gone){w.gone=1;const q=S.project(w.x,w.h,w.y);if(q[0]>20&&q[1]>20&&q[0]<S.w-20&&q[1]<S.h-20)M.ev.push(['vanished on screen',0,w.act,-1,id])}
 return r}}
