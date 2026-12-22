import os, numpy as np, cv2
S=512; sub={0:1,7:8,11:12}
N=np.zeros((4*S,4*S,4),np.uint8); C=N.copy()
for i in range(16):
    k=i if os.path.exists(f'cells/{i}_c.png') else sub[i]
    n=cv2.imread(f'cells/{k}_n.png',-1).astype(np.float32); c=cv2.imread(f'cells/{k}_c.png',-1).astype(np.float32)
    if k!=i: n=n[:,::-1].copy(); c=c[:,::-1].copy(); n[...,2]=255-n[...,2]
    ys,xs=np.where(c[...,3]>30); H0=c.shape[0]; bx,by=.5*H0,.8*H0; k2=min(1.7,(.5*H0-8)/max(1,np.percentile(np.abs(xs-bx),99.9)),(by-8)/max(1,by-ys.min()),(.2*H0-6)/max(1,ys.max()-by)); print(i,round(k2,2)); M=np.float32([[k2,0,bx-k2*bx],[0,k2,by-k2*by]])
    n,c=[cv2.warpAffine(np.dstack([q[...,:3]*q[...,3:]/255,q[...,3:]]),M,(H0,H0),flags=cv2.INTER_CUBIC) for q in (n,c)]; n,c=[np.dstack([np.clip(q[...,:3]/np.maximum(q[...,3:]/255,.004),0,255)*(q[...,3:]>1),np.clip(q[...,3:],0,255)]) for q in (n,c)]
    def down(im,bo):
        a=im[...,3:]/255; p=np.dstack([im[...,:3]*a,a]); p=cv2.resize(p,(S,S),interpolation=cv2.INTER_AREA); al=p[...,3:]; col=np.where(al>.004,p[...,:3]/np.maximum(al,.004),0); al=np.clip(al*bo,0,1); 
        # bleed colour outward so mip levels never darken the edge
        m=(p[...,3]>.02).astype(np.uint8); cc=np.clip(col,0,255).astype(np.uint8)
        blur=cv2.GaussianBlur((col*al).astype(np.float32),(0,0),6); w=cv2.GaussianBlur(al.astype(np.float32),(0,0),6)[...,None]; fill=blur/np.maximum(w,.001)
        col=np.where(al>.05,col,fill); return np.dstack([np.clip(col,0,255),al*255]).astype(np.uint8)
    x,y=(i%4)*S,(3-i//4)*S; N[y:y+S,x:x+S]=down(n,1.6); C[y:y+S,x:x+S]=down(c,1.6)
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../pillars/mythos/fort/art/')
from PIL import Image
for nm,a,q in(('trees-n',N,72),('trees-c',C,78)): Image.fromarray(cv2.cvtColor(a,cv2.COLOR_BGRA2RGBA)).save(out+nm+'.webp',quality=q,method=5,alpha_quality=80,exact=True); print(nm,os.path.getsize(out+nm+'.webp')//1024,'KB')
bg=np.full((4*S,4*S,3),(96,120,110),np.float32); a=C[...,3:]/255.; Image.fromarray(cv2.cvtColor((C[...,:3]*a+bg*(1-a)).astype(np.uint8),cv2.COLOR_BGR2RGB)).resize((1024,1024)).save('atlas.jpg')
