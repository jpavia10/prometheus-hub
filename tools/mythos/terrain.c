/* 22 Dec 2026: no longer an island. The game shows the map turned 45 degrees, so on the screen: the sea lies along the bottom (large x + y),
   woods fill the upper left (small x), mountains stand upper right and at the back (small y), and the land runs on past the other edges.
   Everything inside a plot is exactly what it was.

   Bakes the fort's land: one 1024x1024 height field (0 = plot level) and one forest-density field over the
   5,000 x 5,000 tile map. Run through bake-terrain.sh; the game only reads the baked result.
   Every plot is level (height 0) with a soft margin, highways run through eased ground, rivers and the sea lie
   below WATER, and the mountains are shaped by droplet erosion. Deterministic: same seed, same land. */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <stdint.h>
#define N 1024
#define MAP 5000.0
#define CELL (MAP / N)
#define WATER (-1.2f)
static float H[N*N], F[N*N], R[N*N], W[N*N];
static uint32_t hs(int x, int y, int s){ uint32_t h = (uint32_t)x*374761393u + (uint32_t)y*668265263u + (uint32_t)s*2246822519u; h = (h^(h>>13))*1274126177u; return h^(h>>16); }
static float gr(int ix,int iy,float fx,float fy,int s){ float a = (hs(ix,iy,s)&0xffff)/65536.0f*6.2831853f; return cosf(a)*fx+sinf(a)*fy; }
static float pn(float x,float y,int s){ int ix=(int)floorf(x), iy=(int)floorf(y); float fx=x-ix, fy=y-iy; float u=fx*fx*fx*(fx*(fx*6-15)+10), v=fy*fy*fy*(fy*(fy*6-15)+10);
  float a=gr(ix,iy,fx,fy,s), b=gr(ix+1,iy,fx-1,fy,s), c=gr(ix,iy+1,fx,fy-1,s), d=gr(ix+1,iy+1,fx-1,fy-1,s); return 1.5f*((a+(b-a)*u)+((c+(d-c)*u)-(a+(b-a)*u))*v); }
static float fbm(float x,float y,int o,int s){ float a=.5f,t=0; for(int i=0;i<o;i++){ t+=a*pn(x,y,s+i*17); x=x*2.03f+13.7f; y=y*2.03f-7.1f; a*=.5f; } return t; }
static float ridge(float x,float y,int o,int s){ float a=.5f,t=0,w=1; for(int i=0;i<o;i++){ float n=1-fabsf(pn(x,y,s+i*31)); n*=n; n*=w; w=fminf(1,fmaxf(0,n*1.8f)); t+=a*n; x=x*2.07f+3.1f; y=y*2.07f+9.2f; a*=.5f; } return t; }
static float ss(float a,float b,float x){ float t=(x-a)/(b-a); t=t<0?0:t>1?1:t; return t*t*(3-2*t); }
static float cl(float x,float a,float b){ return x<a?a:x>b?b:x; }
static float PL[6][2]={{2500,2500},{1083,1083},{3917,1083},{750,2500},{4250,2500},{2500,4250}};
/* highways, exactly the road points in world.json */
static float RD[5][4][2]={{{2500,2500},{1917,2000},{1458,1500},{1083,1083}},{{2500,2500},{3083,2000},{3542,1500},{3917,1083}},{{2500,2500},{1750,2458},{1208,2500},{750,2500}},{{2500,2500},{3250,2458},{3792,2500},{4250,2500}},{{2500,2500},{2458,3250},{2500,3792},{2500,4250}}};
static float RV1[][3]={{2430,330,3},{2440,620,5},{2330,940,7},{2210,1300,8},{2060,1650,10},{1985,2010,11},{2010,2300,12},{1960,2640,13},{1990,3010,14},{1830,3380,15},{1720,3720,18},{1700,4080,20},{1770,4430,23},{1960,4660,28},{2330,4790,34},{2700,4800,46},{3000,4880,80}};
static float RV2[][3]={{3260,380,3},{3170,760,5},{3230,1150,7},{3390,1480,8},{3440,1820,9},{3330,2160,10},{3390,2520,11},{3310,2920,12},{3420,3300,14},{3560,3560,18},{3700,3800,26},{3830,4060,44},{4000,4400,70}};
static float OV1[][3]={{2430,330,3},{2440,620,5},{2330,940,7},{2210,1300,8},{2060,1650,10},{1985,2010,11},{2010,2300,12},{1960,2640,13},{1990,3010,14},{1830,3380,15},{1560,3700,17},{1390,4060,19},{1330,4450,24},{1300,4990,60}};
static float OV2[][3]={{3260,380,3},{3170,760,5},{3230,1150,7},{3390,1480,8},{3440,1820,9},{3330,2160,10},{3390,2520,11},{3310,2920,12},{3420,3300,14},{3680,3640,16},{3820,4020,18},{4010,4420,24},{4150,4990,60}};
static float RV3[][3]={{600,3120,3},{900,3220,4},{1210,3330,5},{1520,3420,6},{1830,3380,8}};
static float seg(float px,float py,float ax,float ay,float bx,float by,float*t){ float dx=bx-ax,dy=by-ay; float u=((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy); u=cl(u,0,1); *t=u; float ex=px-ax-dx*u,ey=py-ay-dy*u; return sqrtf(ex*ex+ey*ey); }
/* smooth a river with Catmull-Rom and take the distance beyond its bank */
static float river(float x,float y,float (*P)[3],int n){ float best=1e9f; for(int i=0;i<n-1;i++){ float*a=P[i>0?i-1:0],*b=P[i],*c=P[i+1],*d=P[i+2<n?i+2:n-1]; float mx=(b[0]+c[0])*.5f,my=(b[1]+c[1])*.5f; if(hypotf(x-mx,y-my)>650) continue; float qx=b[0],qy=b[1],qw=b[2]; for(int k=1;k<=10;k++){ float t=k/10.0f,t2=t*t,t3=t2*t; float v[3]; for(int j=0;j<3;j++) v[j]=.5f*((2*b[j])+(-a[j]+c[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(-a[j]+3*b[j]-3*c[j]+d[j])*t3); float u,ds=seg(x,y,qx,qy,v[0],v[1],&u)-(qw+(v[2]-qw)*u); if(ds<best) best=ds; qx=v[0];qy=v[1];qw=v[2]; } } return best; }
static float at(float*A,float x,float y){ x=cl(x,0,N-1.001f); y=cl(y,0,N-1.001f); int i=(int)x,j=(int)y; float u=x-i,v=y-j; float*p=A+j*N+i; return (p[0]*(1-u)+p[1]*u)*(1-v)+(p[N]*(1-u)+p[N+1]*u)*v; }
static void erode(int drops){ uint32_t s=99173; 
#define RND ((s=s*1664525u+1013904223u),(s>>8)/16777216.0f)
  for(int d=0;d<drops;d++){ float x=2+RND*(N-5),y=2+RND*(N-5),dx=0,dy=0,sp=1,wa=1,sed=0; for(int k=0;k<60;k++){ int i=(int)x,j=(int)y; float u=x-i,v=y-j; float*p=H+j*N+i; float gx=(p[1]-p[0])*(1-v)+(p[N+1]-p[N])*v, gy=(p[N]-p[0])*(1-u)+(p[N+1]-p[1])*u; float h=at(H,x,y); dx=dx*.06f-gx*.94f; dy=dy*.06f-gy*.94f; float l=sqrtf(dx*dx+dy*dy); if(l<1e-5f) break; dx/=l;dy/=l; float nx=x+dx,ny=y+dy; if(nx<2||ny<2||nx>N-3||ny>N-3) break; float dh=at(H,nx,ny)-h; float cap=fmaxf(-dh,.02f)*sp*wa*2.6f; float am; if(sed>cap||dh>0){ am=dh>0?fminf(dh,sed):(sed-cap)*.12f; sed-=am; p[0]+=am*(1-u)*(1-v);p[1]+=am*u*(1-v);p[N]+=am*(1-u)*v;p[N+1]+=am*u*v; } else { am=fminf((cap-sed)*.28f,-dh); sed+=am; for(int b=-2;b<=2;b++) for(int a=-2;a<=2;a++){ int q=(j+b)*N+i+a; if(q>=0&&q<N*N){ float w=fmaxf(0,2.4f-sqrtf(a*a+b*b))/14.6f; H[q]-=am*w; } } } sp=sqrtf(fmaxf(0,sp*sp-dh*3)); wa*=.985f; x=nx;y=ny; } } }
/* the island as it was until 22 Dec 2026, for a build with no land file to start from: only the ground inside the plots is taken from it */
static void island(void){
  for(int j=0;j<N;j++) for(int i=0;i<N;i++){ float x=(i+.5f)*CELL,y=(j+.5f)*CELL; float wx=x+90*fbm(x/420,y/420,3,5),wy=y+90*fbm(x/420+9,y/420-4,3,6);
    /* uplands: a northern range, two southern massifs, and spurs between the towns */
    float m=0; float G[][4]={{2820,620,560,1.0f},{1880,700,360,.8f},{3420,760,220,.5f},{1000,3780,560,1.0f},{1650,3250,260,.5f},{4200,3760,500,1.0f},{3500,3330,260,.6f},{500,1760,330,.7f},{4560,1780,330,.75f},{1640,1080,240,.5f},{3330,3050,210,.45f},{1500,2020,240,.5f},{3330,1500,170,.35f},{420,760,260,.5f},{2820,1700,240,.5f},{3080,3900,240,.45f},{1950,3850,220,.35f}};
    for(int g=0;g<17;g++){ float d=hypotf(wx-G[g][0],wy-G[g][1])/G[g][2]; m=fmaxf(m,G[g][3]*expf(-d*d*1.35f)); }
    float hills=5.5f+9*fbm(x/300,y/300,4,21); float mt=ridge(x/520+3,y/520,6,40); float h=fmaxf(.4f,hills)*.7f+m*(34+330*powf(mt,1.5f)); H[j*N+i]=h; }
  erode(700000);
  for(int j=0;j<N;j++) for(int i=0;i<N;i++){ int q=j*N+i; float x=(i+.5f)*CELL,y=(j+.5f)*CELL,h=H[q],u;
    /* a town's core is level; the ground starts to roll toward the edges of its plot, on an irregular outline */
    float dp=1e9; for(int p=0;p<6;p++){ float ax=x-PL[p][0],ay=y-PL[p][1]; float d=powf(powf(fabsf(ax),3)+powf(fabsf(ay),3),1/3.f)-(p==0?300:265)-60*fbm(x/140,y/140,3,808); if(d<dp) dp=d; }
    float dr=1e9; for(int r=0;r<5;r++) for(int k=0;k<3;k++){ float d=seg(x,y,RD[r][k][0],RD[r][k][1],RD[r][k+1][0],RD[r][k+1][1],&u); if(d<dr) dr=d; }
    R[q]=dr; float ease=ss(6,150,dr+30*fbm(x/80,y/80,3,31)); h*=.10f+.90f*ease; h*=.0f+ss(0,210,dp)*.75f+.25f*ss(60,420,dp);
    float wk=ss(-60,120,dp); float wa=(24+86*wk)*fbm(x/230,y/230,3,70)+8*fbm(x/50,y/50,3,77), wb=(24+86*wk)*fbm(x/230+7,y/230-3,3,71)+8*fbm(x/50+2,y/50,3,78);
    if(h>105) h=105+95*(1-expf(-(h-105)/95));
    float rv=fminf(river(x+wa,y+wb,OV1,14),fminf(river(x+wa,y+wb,OV2,13),river(x+wa,y+wb,RV3,5)));
    /* lakes */ float L[][3]={{2010,2300,0},{2290,1130,34},{3420,1810,30},{1560,3700,46},{3700,3650,40},{2960,1420,54},{1720,2820,36},{2900,3420,46},{1750,1330,30},{3420,2720,34},{1130,3050,40},{4080,3150,36},{2140,480,30}}; for(int k=1;k<13;k++){ float ex=x+wa*1.3f-L[k][0],ey=y+wb*1.3f-L[k][1]; float d=hypotf(ex,ey*1.35f)-L[k][2]; if(d<rv) rv=d; }
    float keep=ss(-10,30,dp); if(rv>0) rv*=.62f+.75f*fabsf(fbm(x/120,y/120,4,900))+.3f*ss(0,120,rv); float valley=rv<0?-1.6f+fmaxf(rv*.16f,-3.4f):-1.6f+rv*.13f+rv*rv*.0042f; if(keep>0&&valley<h) h=h+(valley-h)*keep;
    /* an island: rounded corners, long bays and headlands; no town ever loses land */
    float cx=fabsf(x-2500),cy=fabsf(y-2500); float cr=1150; float qx=fmaxf(cx-(2500-cr),0),qy=fmaxf(cy-(2500-cr),0); float edge=cr-hypotf(qx,qy); if(cx<2500-cr&&cy<2500-cr) edge=fminf(2500-cx,2500-cy);
    float plotd=1e9; for(int p=0;p<6;p++){ float ax=fabsf(x-PL[p][0])-375,ay=fabsf(y-PL[p][1])-375; float d=ax>0&&ay>0?hypotf(ax,ay):fmaxf(ax,ay); if(d<plotd) plotd=d; }
    float coast=215+330*fbm(x/520,y/520,4,300)+46*fbm(x/90,y/90,4,310); float sd=edge-coast; sd=fmaxf(sd,70-plotd+22*fbm(x/60,y/60,3,311)); float sea=-1.2f+(sd<0?fmaxf(sd*.045f,-6):sd*.05f+sd*sd*.0012f); if(sea<h) h=sea; if(h<-7) h=-7;
    H[q]=h; W[q]=fminf(rv,sd); }
}
static void coastland(void){
  for(int j=0;j<N;j++) for(int i=0;i<N;i++){ float x=(i+.5f)*CELL,y=(j+.5f)*CELL; float wx=x+90*fbm(x/420,y/420,3,5),wy=y+90*fbm(x/420+9,y/420-4,3,6);
    /* uplands: a northern range, two southern massifs, and spurs between the towns */
    float m=0; float G[][4]={{2820,620,560,1.0f},{1880,700,360,.8f},{3420,760,220,.5f},{500,1760,330,.55f},{4560,1780,330,.6f},{1640,1080,240,.5f},{3330,3050,210,.35f},{1500,2020,240,.5f},{3330,1500,170,.35f},{420,760,260,.5f},{2820,1700,240,.5f},{1650,3250,260,.35f},{260,260,560,1.25f},{1300,180,480,1.1f},{2250,120,520,1.2f},{3250,90,520,1.15f},{4350,170,460,1.05f},{4880,900,380,.9f},{900,3820,420,.42f},{420,4300,460,.55f},{140,2900,300,.5f},{4780,3050,210,.25f}};
    for(int g=0;g<22;g++){ float d=hypotf(wx-G[g][0],wy-G[g][1])/G[g][2]; m=fmaxf(m,G[g][3]*expf(-d*d*1.35f)); }
    float hills=5.5f+9*fbm(x/300,y/300,4,21); float mt=ridge(x/520+3,y/520,6,40); float h=fmaxf(.4f,hills)*.7f+m*(34+330*powf(mt,1.5f)); H[j*N+i]=h; }
  static float B0[N*N]; memcpy(B0,H,sizeof H); erode(700000);
  /* the rains carve far too deep where the map stops, so the rim keeps its own shape */
  for(int j=0;j<N;j++) for(int i=0;i<N;i++){ int e=i<j?i:j; if(N-1-i<e) e=N-1-i; if(N-1-j<e) e=N-1-j; float k=ss(14,84,(float)e); H[j*N+i]=B0[j*N+i]+(H[j*N+i]-B0[j*N+i])*k; }
  for(int j=0;j<N;j++) for(int i=0;i<N;i++){ int q=j*N+i; float x=(i+.5f)*CELL,y=(j+.5f)*CELL,h=H[q],u;
    /* a town's core is level; the ground starts to roll toward the edges of its plot, on an irregular outline */
    float dp=1e9; for(int p=0;p<6;p++){ float ax=x-PL[p][0],ay=y-PL[p][1]; float d=powf(powf(fabsf(ax),3)+powf(fabsf(ay),3),1/3.f)-(p==0?300:265)-60*fbm(x/140,y/140,3,808); if(d<dp) dp=d; }
    float dr=1e9; for(int r=0;r<5;r++) for(int k=0;k<3;k++){ float d=seg(x,y,RD[r][k][0],RD[r][k][1],RD[r][k+1][0],RD[r][k+1][1],&u); if(d<dr) dr=d; }
    R[q]=dr; float ease=ss(6,150,dr+30*fbm(x/80,y/80,3,31)); h*=.10f+.90f*ease; h*=.0f+ss(0,210,dp)*.75f+.25f*ss(60,420,dp);
    float wk=ss(-60,120,dp); float wa=(24+86*wk)*fbm(x/230,y/230,3,70)+8*fbm(x/50,y/50,3,77), wb=(24+86*wk)*fbm(x/230+7,y/230-3,3,71)+8*fbm(x/50+2,y/50,3,78);
    if(h>105) h=105+95*(1-expf(-(h-105)/95));
    float rv=fminf(river(x+wa,y+wb,RV1,17),fminf(river(x+wa,y+wb,RV2,13),river(x+wa,y+wb,RV3,5)));
    /* lakes */ float L[][3]={{2010,2300,0},{2290,1130,34},{3420,1810,30},{3500,3440,250},{2330,930,62},{1810,3420,60},{2960,1420,54},{1720,2820,36},{2900,3420,46},{1750,1330,30},{3420,2720,34},{1130,3050,40},{4080,3150,36},{2140,480,30}}; for(int k=1;k<14;k++){ float ex=x+wa*1.3f-L[k][0],ey=y+wb*1.3f-L[k][1]; float d=hypotf(ex,ey*1.35f)-L[k][2]; if(d<rv) rv=d; }
    float keep=ss(-10,30,dp); if(rv>0) rv*=.62f+.75f*fabsf(fbm(x/120,y/120,4,900))+.3f*ss(0,120,rv); float valley=rv<0?-1.6f+fmaxf(rv*.16f,-3.4f):-1.6f+rv*.13f+rv*rv*.0042f; if(keep>0&&valley<h) h=h+(valley-h)*keep;
    /* the coast: a long ragged shore across the bottom of the screen, with bays, headlands and a few islets; no town ever loses land */
    float along=(x-y)*.70711f, down=(x+y)*.70711f;
    float plotd=1e9; for(int p=0;p<6;p++){ float ax=fabsf(x-PL[p][0])-375,ay=fabsf(y-PL[p][1])-375; float d=ax>0&&ay>0?hypotf(ax,ay):fmaxf(ax,ay); if(d<plotd) plotd=d; }
float shore=5560+210*fbm(along/760+3,1.7f,3,300)+95*fbm(along/210,down/900,4,305)+34*fbm(x/90,y/90,4,310)-150*expf(-powf((along+60)/330,2)); float sd=shore-down; { float is=fbm(x/170,y/170,4,330)-.24f-fmaxf(0,(down-shore-420)/900); if(sd<-60&&is>0) sd=fmaxf(sd,-60+is*620); } sd=fmaxf(sd,46-plotd+22*fbm(x/60,y/60,3,311)); float crag=ss(.02f,.30f,fbm(x/260,y/260,3,320)); float sea=-1.2f+(sd<0?fmaxf(sd*.045f,-6):sd*(.045f+.16f*crag)+sd*sd*.0010f*(1+2*crag)); if(sea<h) h=sea; if(h<-7) h=-7;
    H[q]=h; W[q]=fminf(rv,sd); }
}
int main(int c,char**v){ const char*out=c>1?v[1]:"terrain.raw";
  static float OH[N*N]; int had=0; if(c>2){ FILE*f=fopen(v[2],"rb"); if(f){ had=fread(OH,4,N*N,f)==N*N; fclose(f); } } if(!had){ island(); memcpy(OH,H,sizeof H); }
  coastland();
  /* one light smoothing so the 5-tile cells never show as facets */
  for(int k=0;k<1;k++){ static float T[N*N]; memcpy(T,H,sizeof H); for(int j=1;j<N-1;j++) for(int i=1;i<N-1;i++){ int q=j*N+i; H[q]=T[q]*.5f+(T[q-1]+T[q+1]+T[q-N]+T[q+N])*.125f; } }
  for(int j=0;j<N;j++) for(int i=0;i<N;i++){ int q=j*N+i; float x=(i+.5f)*CELL,y=(j+.5f)*CELL; float dp=1e9; for(int p=0;p<6;p++){ float ax=fabsf(x-PL[p][0])-375,ay=fabsf(y-PL[p][1])-375; float d=ax>0&&ay>0?hypotf(ax,ay):fmaxf(ax,ay); if(d<dp) dp=d; }
    for(int p=0;p<6;p++) if(fabsf(x-PL[p][0])<205&&fabsf(y-PL[p][1])<205&&fabsf(H[q])<.35f) H[q]=0;
    float sl=0; if(i>0&&j>0&&i<N-1&&j<N-1) sl=hypotf(H[q+1]-H[q-1],H[q+N]-H[q-N])/(2*CELL);
    float f=ss(-.12f,.30f,fbm(x/210,y/210,5,500)+.18f*fbm(x/900,y/900,2,520)); f=fmaxf(f,.55f*ss(1,14,H[q])*ss(-.35f,.1f,fbm(x/160,y/160,3,540))); { float nw=ss(2050,900,x)*ss(4500,3300,y)*ss(300,900,y+x*.4f), ne=ss(1900,900,y)*ss(900,1700,x); f=fmaxf(f,.98f*nw*ss(-.42f,-.02f,fbm(x/190,y/190,4,550))); f=fmaxf(f,.8f*ne*ss(-.20f,.16f,fbm(x/170,y/170,4,555))); f*=1-.75f*ss(5150,5450,(x+y)*.70711f); } f*=ss(-.9f,.6f,H[q])*(1-ss(62,105,H[q]))*(1-ss(.7f,1.25f,sl))*ss(7,30,R[q])*ss(-4,60,dp+26*fbm(x/55,y/55,3,560)); F[q]=cl(f,0,1); }
  /* the ground inside every plot is taken, cell by cell, from the land that is there already; from 12 to 130 tiles outside it eases into the new country */
  for(int j=0;j<N;j++) for(int i=0;i<N;i++){ int q=j*N+i; float x=(i+.5f)*CELL,y=(j+.5f)*CELL,pd=1e9; for(int p=0;p<6;p++){ float ax=fabsf(x-PL[p][0])-375,ay=fabsf(y-PL[p][1])-375; float d=ax>0&&ay>0?hypotf(ax,ay):fmaxf(ax,ay); if(d<pd) pd=d; } float k=ss(12,130,pd); H[q]=k<=0?OH[q]:OH[q]+(H[q]-OH[q])*k; }
  FILE*o=fopen(out,"wb"); fwrite(H,4,N*N,o); fwrite(F,4,N*N,o); fclose(o); float lo=1e9,hi=-1e9; int wet=0; for(int q=0;q<N*N;q++){ if(H[q]<lo)lo=H[q]; if(H[q]>hi)hi=H[q]; wet+=H[q]<WATER; } printf("height %.1f..%.1f, water %.1f%%\n",lo,hi,100.0*wet/(N*N)); return 0; }
