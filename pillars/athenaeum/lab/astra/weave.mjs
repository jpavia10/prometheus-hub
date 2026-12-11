// Draw a continuous woven sample. Each selectable band belongs to exactly one API result.
export function weave(canvas, ids, active){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const w=Math.round(canvas.clientWidth*Math.min(devicePixelRatio,1.6)),h=Math.round(canvas.clientHeight*Math.min(devicePixelRatio,1.6));
 canvas.width=w;canvas.height=h;
 const ink=ctx.createImageData(w,h),out=ink.data;
 const seeds=ids.map(id=>Array.from(id).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,1));
 const palette=[[122,196,192],[228,133,115],[134,149,221],[202,170,211],[148,191,151]];
 for(let x=0;x<w;x++){
  const u=x/w,band=Math.min(ids.length-1,Math.floor(u*ids.length)),seed=seeds[band]||1;
  const a=palette[seed%5],b=palette[(seed%5+2)%5],local=(u*ids.length)%1;
  for(let y=0;y<h;y++){
   const v=y/h,t=u*7+v*4,fold=v+(.13*Math.sin(u*8+v*5)+.09*Math.sin(t*1.7))*(.8+.15*Math.sin(seed));
   const stitch=Math.cos(fold*150+Math.sin(u*13)*4),pick=Math.cos(x*1.8+Math.sin(y*.04)*1.5);
   const banding=.5+.5*Math.sin(fold*17+local*.7+seed%6);
   const shine=(.37+.45*Math.pow(.5+.5*stitch,1.6)+.12*pick)*(band===active?1.15:.66);
   const p=4*(y*w+x),hem=(local<.008||local>.992)?.45:1;
   for(let k=0;k<3;k++)out[p+k]=12+((1-banding)*a[k]+banding*b[k])*shine*hem;
   out[p+3]=255;
  }
 }
 ctx.putImageData(ink,0,0);
}
