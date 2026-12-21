// One optional, pooled point pass for the painted routes. The canvas is a
// child of the moving picture. No DOM camera reads, readback or post pass.
const vertex = '#version 300 es\n'+String.raw`
layout(location=0) in vec4 seed;
layout(location=1) in vec4 region;
layout(location=2) in vec2 type;
uniform float seconds;
uniform float pitch;
uniform vec4 bounds;
out vec4 value;
out vec4 kernel;
void main(){
  float t=seconds;
  float kind=type.x;
  float speed=type.y;
  float depth=seed.w*seed.w;
  float angle=seed.x*6.283;
  float span=(seed.y-.5)*2.;
  float scale=.64+depth*1.26;
  float age=fract(seed.z+t*speed*(.64+.69*seed.y));
  float env=smoothstep(0.,.11,age)*(1.-smoothstep(.68,1.,age));
  float focal=smoothstep(.81,1.,depth);
  float turn=t*(1.3+seed.y)+angle;
  float breeze=sin(turn*.9+age*2.1)+.56*sin(turn*1.84+span);
  float heat=1.;
  float squash=.83;
  float theta=angle;
  float radius=.53+.69*scale+.49*seed.y;
  vec3 hue=vec3(1.,.89,.61);
  vec2 q=vec2(seed.x,age);
  vec2 p;
  if(kind<.5){
    // Cinders lift in a narrow, accelerating convection column. Cool as
    // they travel away from the flame. A few tipped fragments tumble.
    float y=age*(.42+.58*age)*(.46+.54*seed.x);
    p=region.xy+region.zw*vec2(span*(.08+.57*y)+breeze*(.04+.16*y)+.31*y,-y);
    theta=1.37+breeze*.26+sin(turn*3.)*.44;
    radius*=1.04+seed.x*.72;
    squash=.21+seed.x*.17;
    hue=mix(vec3(1.,.26,.03),vec3(1.,.91,.49),.5+.5*cos(age*4.+angle));
    heat=1.08+.26*sin(turn*4.);
  }else if(kind<1.5){
    // Sunlight falls to the left. Only dust crossing an opening gets hot.
    p=region.xy+region.zw*vec2(q.x-.57*q.y,q.y);
    p+=vec2(14.*breeze+23.*span*age,6.*sin(turn*.8))*scale;
    float path=(p.x-region.x)/region.z+.57*(p.y-region.y)/region.w;
    float band=cos(16.*path+1.3)+.39*sin(path*33.);
    heat=.18+1.13*smoothstep(-.66,.54,band);
    heat*=smoothstep(-.02,.19,path)*(1.-smoothstep(.81,1.,path));
  }else if(kind<2.5){
    // Project the lens aperture, then let the air drift across its edge.
    float d=.03+.97*pow(seed.x,.83);
    vec2 v=vec2(-d,(age-.5)*d);
    p=region.xy+region.zw*v+vec2(8.*breeze+span*age*22.,8.*cos(turn))*scale;
    float edge=abs((p.y-region.y)/region.w)/d;
    heat=(1.-smoothstep(.33,.56,edge))*(.5+.47*cos(turn*.9));
    hue=vec3(1.,.962,.84);
    radius*=.86;
  }else if(kind<3.5){
    // The rare close, sunlit edge of a tumbling leaf.
    p=region.xy+region.zw*vec2(q.x-.48*q.y+.09*breeze,q.y+.032*cos(turn*2.));
    theta=turn+sin(turn+span);
    radius*=2.12;
    squash=.08+.43*abs(sin(turn*1.4));
    hue=mix(vec3(.88,.44,.08),vec3(1.,.93,.63),abs(cos(turn)));
    heat=.83*abs(sin(turn*1.4));
  }else if(kind<4.5){
    // A draft lifts loose fibres from the desk or the threshold.
    p=region.xy+region.zw*vec2(span*(.12+.42*age)+breeze*age*.16-.41*age,-age*scale*.73);
    theta=turn+span*2.;
    squash=.24+seed.x*.38;
    heat=.63+.64*abs(cos(turn*1.4));
    hue=vec3(1.,.84,.55);
  }else if(kind<5.5){
    // Starlight on an instrument. Keep points in their own circular orbits.
    float a=angle+t*(.08+.14*depth);
    p=region.xy+region.zw*vec2(cos(a),sin(a))*sqrt(seed.y);
    heat=.28+.99*pow(.5+.5*sin(turn*1.8),3.);
    hue=mix(vec3(.39,.71,1.),vec3(1.,.92,.67),seed.w);
  }else if(kind<6.5){
    // The flat silver reflection breaks and reforms as a wave travels.
    p=region.xy+region.zw*vec2(seed.x+.03*age,seed.y+.017*sin(t*2.+angle));
    theta=.05*sin(turn);squash=.12;radius*=2.9;
    heat=.15+.95*pow(.5+.5*sin(seed.y*45.+angle*1.4-t*3.),3.);
    hue=vec3(.67,.94,1.);
  }else if(kind<7.5){
    p=region.xy+region.zw*vec2(seed.x-.13*age,age);
    theta=1.69;squash=.11;radius*=1.96;
    heat=.28+.25*seed.x;hue=vec3(.68,.81,1.);
  }else{
    p=region.xy+region.zw*vec2(seed.x+.13*breeze-age*.29,age+.033*sin(turn));
    radius*=1.6;theta=turn;
    squash=.13+abs(cos(turn))*.64;heat=.47+.48*abs(cos(turn));
    hue=mix(vec3(.83,.44,.91),vec3(1.,.81,.69),seed.y);
  }
  float flare=1.+focal*1.95;
  float width=clamp(radius*2.45*pitch*flare,3.,54.);
  vec2 pos=(p-bounds.xy)/bounds.zw;
  gl_Position=vec4(2.*pos.x-1.,1.-2.*pos.y,0.,1.);
  gl_PointSize=width;
  value=vec4(hue,env*heat*(.64+.36*seed.x)/(1.+focal*3.8));
  kernel=vec4(cos(theta),sin(theta),mix(squash,.94,focal),focal);
}`;
const fragment='#version 300 es\n'+String.raw`
precision mediump float;
in vec4 value;
in vec4 kernel;
out vec4 color;
void main(){
  vec2 r=gl_PointCoord*2.-1.;
  vec2 u=vec2(dot(r,kernel.xy),dot(r,vec2(-kernel.y,kernel.x))/kernel.z);
  float d=dot(u,u);
  float soft=kernel.w;
  float core=1.-smoothstep(.002+soft*.12,.103+soft*.39,d);
  float halo=max(0.,1.-d);
  float a=min(1.,value.w*(core+.22*halo*halo*halo));
  color=vec4(mix(value.xyz,min(vec3(1.),value.xyz*1.27),core*.66)*a,a);
}`;

// x,y,w,h are painting coordinates. Each row is count, behaviour, source
// rectangle and inverse lifetime. No random positions change between cuts.
const sources={
  theatre:[[165,0,324,214,54,118,.56],[155,0,475,220,51,108,.49],[96,0,398,210,36,84,.53],
    [135,0,445,233,43,97,.61],[180,4,414,295,175,287,.24]],
  dionysia:[[235,0,188,279,96,192,.43],[207,0,677,278,91,193,.4],[223,0,466,245,44,96,.54],
    [174,4,446,298,69,142,.37],[159,4,473,396,234,340,.21]],
  acropolis:[[880,1,413,-43,344,328,.084],[38,3,377,12,316,287,.19]],
  athenaeum:[[810,1,460,-8,300,465,.095],[29,3,464,12,234,382,.15],[241,4,530,358,92,211,.25]],
  projector:[[1400,2,892,244,362,221,.136],[88,4,738,376,231,236,.14]],
  folio:[[1040,1,550,-24,362,451,.08],[391,4,542,353,123,169,.34],[72,4,707,347,47,86,.48]]
};
// Clip the target to each emitter field, including room for its eddies.
const boxes={
  theatre:[160,0,468,320],dionysia:[70,44,746,378],
  acropolis:[135,0,703,353],athenaeum:[160,0,666,450],
  projector:[450,88,466,331],folio:[183,0,792,464]
};
// Reuse these small point clouds. The parent places them on each actual
// object, so adding destinations never allocates another emission buffer.
const shaft=[695,1,148,4,275,294,.1], lift=[235,4,242,235,119,171,.25];
const fields={
  fire:[[437,0,230,160,118,164,.51],[194,4,235,174,211,141,.29]],
  sun:[shaft,lift],
  paper:[shaft,[311,4,243,165,161,154,.29]],
  leaf:[shaft,[45,3,128,8,300,268,.21]],
  petal:[shaft,[72,8,113,8,313,274,.15]],
  brass:[shaft,[260,5,230,160,100,78,.36]],
  stars:[[677,5,230,157,168,99,.23],[131,5,233,159,111,29,.34]],
  glass:[[421,5,230,157,168,99,.23],shaft],
  sea:[[568,6,60,124,330,66,.72],[123,4,254,180,168,112,.17]],
  rain:[[732,7,128,12,278,263,.78],[177,6,91,259,276,22,.73]]
};
for(const [k,emitters] of Object.entries(fields)){
  sources[k]=emitters;
  boxes[k]=[0,0,460,320];
}
export function createAir(){
  const canvas=document.createElement('canvas');
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const gl=canvas.getContext('webgl2',{alpha:true,depth:false,stencil:false,antialias:false,
    premultipliedAlpha:true,powerPreference:'low-power'});
  if(!gl)return;
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);gl.compileShader(shader);
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  const time=gl.getUniformLocation(program,'seconds'),bounds=gl.getUniformLocation(program,'bounds');
  const pitch=gl.getUniformLocation(program,'pitch');
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  for(const i of [0,1,2]){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?2:4,gl.FLOAT,false,40,i*16);
  }
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const buffer=[],ranges={};
  let seed=158;
  const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const [key,emitters] of Object.entries(sources)){
    const first=buffer.length/10;
    for(const [count,kind,x,y,w,h,v] of emitters){
      for(let i=0;i<count;i++)buffer.push(next(),next(),next(),next(),x,y,w,h,kind,v);
    }
    ranges[key]=[first,buffer.length/10-first];
  }
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(buffer),gl.STATIC_DRAW);
  // Bound fill rate independently of the DPR, pinch zoom and 8K refinement.
  let raf=0;
  canvas.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(raf);canvas.remove()});
  return (parent,key)=>{
    if(!ranges[key]||gl.isContextLost())return;
    cancelAnimationFrame(raf);
    const [x,y,w,h]=boxes[key];
    const density=Math.min(1.78,Math.sqrt(680000/(w*h)));
    const cw=Math.floor(w*density),ch=Math.floor(h*density);
    if(canvas.width!==cw||canvas.height!==ch){
      canvas.width=cw;canvas.height=ch;
      gl.viewport(0,0,cw,ch);
      Object.assign(canvas.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
      gl.uniform4f(bounds,x,y,w,h);
      gl.uniform1f(pitch,density);
    }
    parent.append(canvas);
    const draw=now=>{
      if(!parent.isConnected||canvas.parentNode!==parent||document.hidden){canvas.remove();return}
      gl.uniform1f(time,now*.001);
      gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.POINTS,...ranges[key]);
      raf=requestAnimationFrame(draw);
    };
    raf=requestAnimationFrame(draw);
  };
}
