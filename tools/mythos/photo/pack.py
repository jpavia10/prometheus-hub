# 32 scanned surfaces into two sheets of 8 by 4: colour (with its own shade baked in) and relief (slope x, slope y, height)
import glob,sys,numpy as np
from PIL import Image
L="castle_brick_01 rustic_stone_wall old_stone_wall medieval_red_brick worn_mossy_plasterwall wall_bricks_plaster weathered_brown_planks weathered_planks wood_trunk_wall reed_roof_04 clay_roof_tiles roof_tiles_14 roof_slates_02 grey_roof_tiles cobblestone_floor_04 cobblestone_floor_08 mossy_cobblestone monastery_stone_floor leafy_grass forrest_ground_01 grass_path_2 dry_mud_field_001 stony_dirt_path coast_sand_01 rock_face_03 aerial_rocks_02 forest_leaves_02 snow_02 stone_wall_04 medieval_wall_01 castle_wall_varriation aerial_grass_rock".split()
S=int(sys.argv[1]) if len(sys.argv)>1 else 512
def op(n,t,mode): 
    f=glob.glob(f'src/{n}_{t}.*'); return Image.open(f[0]).convert(mode) if f else None
C=Image.new('RGB',(8*S,4*S)); R=Image.new('RGB',(8*S,4*S))
for i,n in enumerate(L):
    d,nn,a,h=op(n,'d','RGB'),op(n,'n','RGB'),op(n,'a','L'),op(n,'h','L')
    if n=='reed_roof_04': # leave the brick ridge off, and mirror so it repeats
        w,H=d.size; box=(0,int(H*.12),w,int(H*.62)); fl=lambda m:(lambda t:(lambda o:(o.paste(t,(0,0)),o.paste(t.transpose(Image.FLIP_TOP_BOTTOM),(0,t.height)),o)[-1])(Image.new(m.mode,(w,t.height*2))))(m.crop(box)); d,nn,a,h=map(fl,(d,nn,a,h))
    f=lambda m:np.asarray(m.resize((S,S),Image.LANCZOS)).astype(np.float32)/255
    D,N,A,Hh=f(d),f(nn),f(a),f(h); Hh=(Hh-Hh.min())/max(1e-3,Hh.max()-Hh.min()); D=D*(.45+.55*A[...,None])*(.78+.22*np.clip(Hh*1.6,0,1)[...,None])
    x,y=(i%8)*S,(i//8)*S; C.paste(Image.fromarray((np.clip(D,0,1)*255).astype(np.uint8)),(x,y)); R.paste(Image.fromarray((np.dstack([N[...,0],N[...,1],Hh])*255).astype(np.uint8)),(x,y))
    print(i,n,(D.mean((0,1))*255).astype(int))
C.save('photo.webp',quality=74,method=5); R.save('relief.webp',quality=66,method=6)
