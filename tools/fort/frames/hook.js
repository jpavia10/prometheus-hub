/* counts what each frame sends to the graphics card and how long the page's own work takes. DRY: the card's drawing itself is skipped, so what is left is the phone's processor work */
(()=>{const DRY=!!window.__DRY; const F=window.__F={cur:null,all:[],on:false,compiles:[],raf:0};
const P=WebGL2RenderingContext.prototype;const now=()=>performance.now();
const wrap=(n,f)=>{const o=P[n];if(!o)return;P[n]=function(...a){return f(o,this,a)}};
const add=(k,v=1)=>{const c=F.cur;if(c)c[k]=(c[k]||0)+v};
const size=(a)=>{for(const x of a)if(x&&x.byteLength!==undefined)return x.byteLength;return 0};
for(const n of['drawElementsInstanced','drawArraysInstanced','drawElements','drawArrays'])wrap(n,(o,g,a)=>{add('draws');const tri=n==='drawElementsInstanced'?a[1]*a[4]/3:n==='drawElements'?a[1]/3:0;add('tris',tri);if(DRY)return;const t=now();o.apply(g,a);add('tDraw',now()-t)});
for(const n of['bufferData','bufferSubData'])wrap(n,(o,g,a)=>{const t=now();const b=n==='bufferData'&&typeof a[1]==='number'?a[1]:(n==='bufferSubData'&&a.length>=5?(a[4]||0)*(a[2].BYTES_PER_ELEMENT||1):size(a));const r=o.apply(g,a);add(n);add('upBytes',b);add('tUp',now()-t);return r});
for(const n of['texImage2D','texSubImage2D','texStorage2D','texSubImage3D','texImage3D','texStorage3D','renderbufferStorage','renderbufferStorageMultisample','generateMipmap','blitFramebuffer','clear','framebufferTexture2D'])wrap(n,(o,g,a)=>{add(n);if(DRY&&(n==='blitFramebuffer'||n==='clear'))return;const t=now();const r=o.apply(g,a);add('tTex',now()-t);return r});
for(const n of['compileShader','linkProgram','createProgram'])wrap(n,(o,g,a)=>{add(n);const t=now();const r=o.apply(g,a);add('tShader',now()-t);if(n==='linkProgram')F.compiles.push([+now().toFixed(0),F.on]);return r});
for(const n of['getProgramParameter','getProgramInfoLog','getShaderInfoLog','getShaderParameter','getActiveUniform','getError','readPixels','checkFramebufferStatus','getParameter','clientWaitSync','finish'])wrap(n,(o,g,a)=>{const t=now();const r=o.apply(g,a);add('n_'+n);add('tSync',now()-t);return r});
const raf=window.requestAnimationFrame.bind(window);
/* every callback of one refresh is one frame */
let stamp=-1;
window.requestAnimationFrame=(f)=>raf((ts)=>{if(ts!==stamp){stamp=ts;if(F.cur&&F.on){F.all.push(F.cur)}F.cur={ts,js:0,leg:window.__leg||''}}const t=now(),me=F.cur;me.t0=me.t0||t;try{f(ts)}finally{me.js+=now()-t;me.t1=now()}});
try{new PerformanceObserver(l=>{for(const e of l.getEntries())(F.long=F.long||[]).push([e.startTime,e.duration])}).observe({entryTypes:['longtask']})}catch(_){}
})();
