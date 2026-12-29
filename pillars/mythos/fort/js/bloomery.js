/* The hearth behind the yard remains a warming hearth. The working shaft,
   tuyere, shear pins and pulling bed in front share their local dimensions
   with the bellows and hot bloom. The existing mill material turns about Z. */
import { MAT as M } from "./build.js";
import { FURNACE as D } from "./ironwork.js";

const oak={m:M.PLANK,c:"#94512b"}, heart={m:M.PLANK,c:"#cb8646"},
  dark={m:M.LOG,c:"#4f2e21"}, iron={m:M.METAL,c:"#34343b"},
  brass={m:M.METAL,c:"#cb8e45"}, ash={m:M.FLAG,c:"#75675e"},
  inside={m:M.SOIL,c:"#241a1a"}, skin={m:M.CLOTH,c:"#773524"},
  hot={m:M.GLOW,c:"#ff7c17"}, yellow={m:M.GLOW,c:"#ffdb6b"};
const top=l=>[0,.46,.5,.64,.76,.88][l];

export function bloomery(B,l){
  const {x,z,hinge,base}=D,h=top(l),stone=l<3?{m:M.PLASTER,c:"#995432"}:
    l<5?{m:M.RUBBLE,c:"#83766a"}:{m:M.BRICK,c:"#9e4f39"};
  // At town height keep the taper and the dark mouth legible. The close
  // view supplies the ironwork, feed gallery, tongs and stock cradles.
  if(B.lod===2){
    B.lathe(x,z,[[.203,.024],[.10,h],[0,h]],6,stone);
    return;
  }
  if(B.lod===1){
    B.lathe(x,z,[[.205,.024],[.177,.257],[.103,h],[.056,h]],8,stone);
    B.disc(x,h-.014,z,.059,8,inside);
    B.box(x,.04,z+.183,.175,.146,.058,inside);
    B.box(hinge+.163,.026,z,.321,base-.026,.147,dark);
    B.lathe(x,z,[[.20,.161],[.196,.19]],8,iron);
    if(l>=4)B.box(x,h-.036,z-.21,.593,.036,.17,oak);
    return;
  }
  const n=16;
  B.at(x,0,z,0,()=>{
    B.box(0,.024,.037,.45,.043,.49,ash);
    B.lathe(0,0,[[.206,.066],[.192,.21],[.134,.358],[.097,h-.07],
      [.108,h-.065],[.106,h],[.065,h],[.062,h-.063]],n,stone);
    B.disc(0,h-.054,0,.067,n,inside);
    B.box(0,.056,.185,.237,.178,.12,stone);
    B.box(0,.065,.253,.142,.119,.016,{m:M.PLAIN,c:"#150f0b"});
    B.box(0,.188,.249,.198,.028,.028,iron);
    // Drawing bed and iron guides for the tongs.
    B.box(0,.024,.398,.24,.04,.34,ash);
    for(const s of [-1,1]){
      B.box(s*.093,.064,.398,.019,.019,.341,iron);
      B.box(s*.088,.068,.253,.026,.123,.024,stone);
    }
    B.mid(()=>{
      for(const [r,y] of [[.198,.17],[.145,.35],[.11,h-.042]])
        B.lathe(0,0,[[r+.004,y],[r+.002,y+.023]],n,iron);
      for(let i=0;i<8;i++)B.at(0,0,0,i*Math.PI/4,()=>{
        B.box(0,h-.039,.111,.016,.016,.008,brass);
        if(l>=3)B.box(0,h-.005,.086,.061,.027,.047,stone);
      });
      // The first upgrade straps both lower courses. Keep the door clear.
      if(l>=2)for(const [radius,y] of [[.203,.174],[.15,.354]])
        for(let i=2;i<=14;i+=1)B.at(0,0,0,i*Math.PI/8,()=>{
          B.box(0,y,radius,.014,.015,.01,iron);
        });
      if(l>=3)for(const s of [-1,1]){
        B.box(s*.201,.06,-.083,.052,.36,.048,dark);
        B.bar([s*.201,.08,.181],[s*.201,.39,-.083],.031,oak);
        B.box(s*.201,.378,-.083,.064,.03,.063,brass);
      }
    });
    if(l>=4){
      // Stone piers and a charging gallery.
      for(const s of [-1,1]){
        B.box(s*.219,.03,-.208,.085,h-.053,.09,stone);
        B.box(s*.219,h-.075,-.208,.102,.054,.114,ash);
        B.box(s*.219,h,-.208,.03,.131,.031,dark);
      }
      B.box(0,h-.028,-.21,.593,.036,.17,oak);
      B.box(0,h+.104,-.21,.497,.024,.026,heart);
      B.fine(()=>{for(let i=0;i<8;i++)B.bar([.255,.04+.106*i,-.26],[.255,.04+.106*i,-.16],.015,heart)});
      for(const v of [-.26,-.16])B.bar([.29,.03,v],[.24,h,v],.019,dark);
    }
  });
  B.bar([x+.14,base,z],[hinge+.02,base,z],.047,iron);
  B.bar([hinge-.06,base,z],[hinge-.01,base,z],.054,brass);
  for(const s of [-1,1]){
    B.box(hinge+.173,.036,z+s*.081,.31,.032,.029,dark);
    for(const u of [.044,.296])B.box(hinge+u,.026,z+s*.081,.031,base-.026,.032,oak);
    B.box(hinge+.003,.078,z+s*.072,.041,.089,.025,brass);
  }
  B.box(hinge+.165,base-.02,z,.33,.02,.175,dark);
  B.bar([hinge,base,z-.11],[hinge,base,z+.11],.022,iron);
  // Empty stock cradles. Goods are added at draw time.
  for(const [u,v] of [[-.214,.797],[.655,.83],[.65,.51]]){
    B.box(u,.026,v,.32,.019,.176,oak);
    for(const side of [-1,1])B.box(u+side*.151,.04,v,.022,.065,.18,dark);
  }
}

export const FURNACE_PARTS={
  millSpinLid(B){
    B.box(.163,0,0,.327,.02,.188,oak);
    B.box(.201,.015,0,.422,.024,.038,heart);
    B.bar([D.handle,0,-.091],[D.handle,0,.091],.019,dark);
    for(const u of [.05,.285]){
      B.box(u,.02,0,.027,.008,.186,iron);
      for(const s of [-1,1])B.box(u,.027,s*.068,.011,.01,.011,brass);
    }
  },
  millSpinFold(B){
    // Each overlapping fold opens a fraction of the angle of the lid.
    B.box(.175,-.012,0,.285,.025,.155,skin);
    B.box(.307,-.014,0,.023,.029,.17,skin);
    for(const s of [-1,1]){
      B.box(.17,-.013,s*.079,.292,.026,.016,skin);
      B.bar([.034,0,s*.088],[.314,0,s*.088],.005,dark);
    }
  },
  bloomFire(B){
    B.box(0,0,0,.113,.083,.01,hot);
    B.box(0,0,.006,.089,.061,.008,yellow);
    for(let i=0;i<5;i++) B.cone((i-2)*.019,.035,.008,.019,.036+(i%2)*.031,5,i%2?hot:yellow);
  },
  bloomIron(B){
    B.blob(0,0,0,.061,{...hot,sq:.65,facet:1,seed:8,tiny:1});
    B.box(0,-.019,.045,.067,.027,.018,yellow);
  },
  bloomTongs(B){
    for(const s of [-1,1]){
      B.bar([s*.048,0,0],[-s*.024,.013,.164],.009,iron);
      B.bar([-s*.024,.013,.164],[-s*.033,.045,.242],.012,dark);
    }
    B.box(0,.007,.104,.014,.015,.014,brass);
  },
  ironBillet(B){B.box(0,0,0,.247,.025,.039,{m:M.METAL,c:"#747687"})},
  splitLog(B){B.bar([-.12,0,0],[.12,0,0],.039,heart)},
  fireCoal(B){B.blob(0,0,0,.042,{...inside,facet:1,seed:17,tiny:1})},
  redOre(B){B.blob(0,0,0,.047,{m:M.ROCK,c:"#94543d",facet:1,seed:12,tiny:1})},
  coalSpark(B){B.box(0,0,0,.008,.018,.008,yellow)}
};

export function stackMetal(rig,name,x,z,amount,per=4,y=.05){
  const stick=name==="ironBillet"||name==="splitLog";
  for(let i=0;i<Math.min(12,Math.ceil(amount/per));i++){
    const u=stick?0:(i%3-1)*.082, v=stick?(i%3-1)*.047:(Math.floor(i/3)%2-.5)*.076;
    rig(name,x+u,y+(stick?Math.floor(i/3)*.036:.023+Math.floor(i/6)*.062),z+v,0,1,stick?0:i*1.73);
  }
}

export function drawBloomery(rig,y,p,man,detail){
  const {x,z,hinge,base,stand}=D, h=top(y.b.level||1);
  rig("millSpinLid",hinge,base,z,p.pump);
  const folds=detail?4:2;
  for(let i=1;i<=folds;i++)rig("millSpinFold",hinge,base,z,p.pump*i/folds);
  if(detail){
    stackMetal(rig,"redOre",-.214,.797,y.tray.ore,4);
    stackMetal(rig,"ironBillet",.655,.83,y.goods.iron,3);
    const fuel=(y.tray.coal||0)+(y.tray.charcoal||0);
    stackMetal(rig,"fireCoal",.65,.51,fuel,2);
    stackMetal(rig,"splitLog",.65,.51,(y.tray.firewood||0)+(y.tray.logs||0),3,fuel?.164:.068);
  }
  if(!y.run)return;
  // Approach the lever and step around its end to the pulling bed.
  const at=hinge+stand;
  if(p.progress<.12)man(at+.04*(1-p.charge),z,-Math.PI/2,5,p.charge*4);
  else if(p.progress<.74)man(at,z,-Math.PI/2,34,p.pump);
  else if(p.progress<.78){
    const u=(p.progress-.74)/.04;
    const turn=Math.min(1,u*2.8);
    const dx=Math.max(0,(u-.35)/.65);
    man(at+(x-at)*dx,z+.487*turn,turn<1?0:-Math.PI/2,1,21*u);
  }
  if(p.charge<1){
    // A charge descends into the throat. The fuel is the actual reserved good.
    for(let i=0;i<5;i++){
      const fuel=i%2===1;
      rig(!fuel?"redOre":["firewood","logs"].includes(p.fuel)?"splitLog":"fireCoal",
        x,h+.039*i+.03-p.charge*.26,z,0,.46,i*2);
    }
  }
  if(p.charge>.6&&p.cool<1){
    rig("bloomFire",x,.071,z+.261,0,(.76+.24*p.air)*(1-p.cool));
    rig("bloomIron",x,h-.031,z,0,.74+.24*p.air);
  }
  if(p.active&&p.air>.02&&detail){
    for(let i=0;i<7;i++){
      const t=(p.progress*18+i*.16)%1;
      rig("coalSpark",x+.102*t*Math.sin(i*2.4),h+.24*t-.10*t*t,z+.09*t*Math.cos(i*2.4),0,(1-t)*p.air);
    }
  }
  if(p.progress>=.78){
    const v=z+.202+.23*p.draw;
    rig("bloomIron",x,.104,v,0,1-.23*p.cool);
    rig("bloomTongs",x,.104,v);
    man(x,v+.304,Math.PI,35,p.draw);
  }
}
