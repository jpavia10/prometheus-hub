// Trace in the logical painting, not the decoded bitmap. Points were checked
// against both the interim plates and the registered restoration. All table
// geometry stays behind the existing atlas projection.
function locked(value) {
  if(value && typeof value==='object')Object.values(value).forEach(locked);
  return Object.freeze(value);
}
export const masks=locked({
  city:{
    // Upper casement on the far left of the harbour. Keep both shutters dark.
    panes:['M380 564L386 565V607H380Z M389 565L395 566V610H389Z'],
    candles:[[384,607,2.2],[412,715,2.2],[254,1075,6],[638,1215,9],[2763,855,6],
      [84,1113,18],[1514,970,3],[1801,990,3],[1221,1007,3],[2456,1075,3],
      [658,1050,3],[842,1015,3],[1929,1098,3],[1976,1125,4],[724,913,3],[852,912,3]],
    spill:['M373 616L404 617L410 627L371 621Z',378,616,32,12],
    // Under the sun and the dock lamps. Never streak over the headland or sails.
    ripples:[[2696,414,98,80],[1230,1154,44,100],[1599,1187,45,105],[1348,1262,49,91],
      [278,1250,46,65],[2708,671,79,93]],
    frost:'M204 507L288 506L455 554 M368 790L469 802 M725 797L813 762L898 795 M2100 480L2253 422L2354 472'
  },
  'hearth-district':{
    panes:['M749 245L770 248V296H749Z M754 302H770V344H754Z',
      'M774 247H784V263H774Z M774 265H784V283H774Z M774 285H784V296H774Z M774 303H784V344H774Z'],
    rail:[748,297,344,5.1,1.1,.011],
    windows:['M649 435H659V459H649Z M663 435H677V457H663Z M650 461H659V471H650Z',
      'M902 404H913V421H902Z M917 404H934V421H917Z M902 424H913V445H902Z M917 424H934V459H917Z',
      'M921 255H930V284H921Z M933 255H942V284H933Z'],
    candles:[[754,293,3.2],[655,453,2.7],[847,425,5.5],[919,447,2.8],[757,464,3],
      [976,625,6.5],[1170,678,9],[553,292,4],[556,113,3]],
    spill:['M755 510L787 512L804 533L852 551L855 565L745 564L716 554L751 533Z',764,521,99,48],
    ripples:[[781,533,75,34],[824,566,92,14],[1088,796,129,50],[956,765,73,43]],
    frost:'M676 163L743 158L945 185L1039 219 M765 650L1173 505L1427 617 M403 309L612 367 M640 591L833 572'
  },
  hearth:{
    // The casement is open. The left side is an interior, the right is
    // curtained glass. Leave the wood stiles and transoms in the painting.
    panes:['M845 90L896 97V303L867 303L868 248L846 231Z',
      'M905 104L921 100V144L905 147Z M924 100L943 96V142L924 144Z M905 151L921 149V193L905 192Z M924 148L943 145V195L924 193Z M905 199L921 201V259L905 262Z M924 201L943 202V257L924 260Z M905 265L921 263V307L905 306Z M924 263L943 261V309L924 307Z'],
    rail:[841,185,305,17.5,3,.094],
    windows:['M576 483L604 501V535H570V504Z M620 439H656V482H620Z M620 487H656V535H620Z M570 541H606V570H570Z M621 541H656V564H621Z',
      'M1271 447H1291V491H1271Z M1302 447H1332V492H1302Z M1271 495H1291V541H1271Z M1302 496H1332V542H1302Z M1302 546H1332V591H1302Z',
      'M1283 142L1296 144V179L1283 178Z M1304 145L1325 148V184L1304 182Z M1304 187L1325 189V226L1304 223Z M1304 229L1325 231V262L1304 258Z'],
    candles:[[883,183,5],[625,503,4.7],[1135,476,11],[886,584,9],[1311,583,4],[940,551,3.2]],
    spill:['M842 725L943 722L943 745L1024 763L1058 776L1176 875L1180 887H880L839 775Z',899,758,214,148],
    ripples:[[925,772,124,38],[1019,813,171,74],[1170,820,94,67]],
    frost:'M595 619L688 618 M732 321L1133 340 M830 765L1041 756 M1134 797L1205 794 M1241 610L1373 606 M488 0L1235 66'
  }
});

// Scene coordinates are transformed once, including the gutter beyond the
// viewport. Shadows from balcony iron are subtracted before broad bloom.
export function illuminate(c,p,g,halo,warmth) {
  const mask=masks[p.id], [W,H]=p.logicalSize;
  const [x,y,w,h]=p.homeUV.map((v,i)=>v*(i%2?H:W));
  const power=g.k/.84, intensity=power*warmth;
  if(!intensity)return;
  const warm=[[0,'#ffe4a5f7'],[.16,'#ffb354cf'],[.49,'#ff822967'],[1,'#fc520000']];
  const rim=[[0,'#ffdb819e'],[.4,'#ff782547'],[1,'#e74e1200']];
  const color=c.createLinearGradient(0,y-h*.61,0,y+h*.79);
  color.addColorStop(0,'#f88b1933');color.addColorStop(.51,'#ff98279a');color.addColorStop(1,'#ffb93321');
  c.save();
  for(const [i,path] of mask.panes.entries()){
    c.save();c.clip(new Path2D(path));c.globalAlpha=intensity*(i?.83:.75);
    c.fillStyle=color;c.fillRect(x-w,y-h,w*2,h*2);
    halo(c,x-.15*w,y+.06*h,w*.73,h*.73,warm);
    c.restore();
  }
  if(mask.rail){
    const [left,top,end,step,line,slope]=mask.rail;
    c.save();c.globalCompositeOperation='destination-out';c.lineWidth=line;
    c.beginPath();
    for(let i=0;i<10;i++){
      const u=left+i*step;
      c.moveTo(u,top+slope*i*step);c.lineTo(u,end+slope*i*step);
    }
    for(const v of [top,top+step,end]){
      c.moveTo(left,v);c.lineTo(left+9*step,v+9*step*slope);
    }
    c.stroke();c.restore();
  }
  for(const path of mask.windows||[]){
    const pane=new Path2D(path);
    c.save();c.clip(pane);c.globalAlpha=intensity*.29;c.fillStyle='#ff9837';c.fill(pane);
    c.restore();
  }
  const [boundary,sx,sy,rx,ry]=mask.spill;
  c.save();c.clip(new Path2D(boundary));c.globalAlpha=intensity*.52;
  halo(c,sx,sy,rx,ry,warm);c.restore();
  c.globalAlpha=intensity*.57;
  halo(c,x,y,w*1.55,h*1.14,rim);
  halo(c,x,y+h*.73,w*1.6,h*.12,rim);
  for(const [u,v,r] of mask.candles){
    c.globalAlpha=intensity*(r>8?.78:.95);
    halo(c,u,v,10*r,11*r,rim);
    halo(c,u,v,2*r,2.7*r,warm);
    halo(c,u,v,r*.74,r*1.5,[[0,'#fffee2'],[1,'#fffeb100']]);
  }
  if(g.variant==='snow'){
    c.lineJoin='round';c.lineCap='round';c.strokeStyle='#e5f2ff';
    for(const [line,a] of [[10,.12],[4,.35],[1.3,.71]]){
      c.lineWidth=line;c.globalAlpha=power*a;c.stroke(new Path2D(mask.frost));
    }
  }
  if(g.variant==='rain'||p.id==='city')for(const [u,v,width,height] of mask.ripples){
    const wet=g.variant==='rain';
    const glint=c.createLinearGradient(u-width/2,v,u+width/2,v);
    glint.addColorStop(0,'#fc8f3000');glint.addColorStop(.5,wet?'#ffc375':'#ffc893');glint.addColorStop(1,'#ffb36300');
    c.fillStyle=glint;
    for(let i=0;i<27;i++){
      const phase=i*1.739+u;
      c.globalAlpha=(wet?.59:.68)*intensity*(1-i/30)*(.6+.39*Math.sin(phase));
      c.fillRect(u-width*(.46+.12*Math.sin(phase*3)),v+height*i/27,width*(.77+.23*Math.cos(phase)),.65+.89*Math.cos(phase)**2);
    }
  }
  c.restore();
}
