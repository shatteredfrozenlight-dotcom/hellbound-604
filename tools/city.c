// speed helpers for tools/city.py: noise that repeats without a seam, and a small light simulator for the rooms behind windows
#include <math.h>
#include <stdlib.h>
#include <string.h>
static unsigned h3(int x,int y,int s){unsigned h=x*374761393u+y*668265263u+s*2246822519u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static float r3(int x,int y,int s){return (h3(x,y,s)&0xffffff)/16777215.f;}
static int md(int a,int n){a%=n;return a<0?a+n:a;}
static float vn(float x,float y,int px,int py,int s){int i=floorf(x),j=floorf(y);float u=x-i,v=y-j;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);
 float a=r3(md(i,px),md(j,py),s),b=r3(md(i+1,px),md(j,py),s),c=r3(md(i,px),md(j+1,py),s),d=r3(md(i+1,px),md(j+1,py),s);return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;}
// n x m picture, fx x fy cells across it
void pfbm(int n,int m,int fx,int fy,int oct,int seed,int ridge,float*o){for(int y=0;y<m;y++)for(int x=0;x<n;x++){float s=0,a=.5,t=0;int px=fx,py=fy;for(int k=0;k<oct;k++){float v=vn((x+.5f)*px/n,(y+.5f)*py/m,px,py,seed+k*17);if(ridge)v=1-fabsf(v*2-1);s+=a*v;t+=a;a*=.5;px*=2;py*=2;}o[y*n+x]=s/t;}}
// distance to nearest and second nearest seed point, and which one it was
void pcell(int n,int m,int fx,int fy,int seed,float jit,float*a,float*b,float*id){for(int y=0;y<m;y++)for(int x=0;x<n;x++){float X=(x+.5f)*fx/n,Y=(y+.5f)*fy/m;int i=X,j=Y;float d1=9,d2=9,w=0;for(int q=-2;q<=2;q++)for(int p=-2;p<=2;p++){int ci=md(i+p,fx),cj=md(j+q,fy);float dx=i+p+.5f+(r3(ci,cj,seed)-.5f)*jit-X,dy=j+q+.5f+(r3(ci,cj,seed+7)-.5f)*jit-Y,d=dx*dx+dy*dy;if(d<d1){d2=d1;d1=d;w=r3(ci,cj,seed+13);}else if(d<d2)d2=d;}a[y*n+x]=sqrtf(d1);b[y*n+x]=sqrtf(d2);id[y*n+x]=w;}}
// ---- rooms: boxes x0 y0 z0 x1 y1 z1 r g b emit, lit by their glowing boxes. The eye stands ez metres outside the window at z=0
typedef struct{float x,y,z;}V;static unsigned rs[64];
static inline float rn(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return (*s>>8)*(1.f/16777216.f);}
static int hit(const float*B,int n,V o,V d,float*T,int*ax){float best=1e9;int w=-1,A=0;float ix=1/d.x,iy=1/d.y,iz=1/d.z;for(int i=0;i<n;i++){const float*b=B+i*10;float a0=(b[0]-o.x)*ix,a1=(b[3]-o.x)*ix,b0=(b[1]-o.y)*iy,b1=(b[4]-o.y)*iy,c0=(b[2]-o.z)*iz,c1=(b[5]-o.z)*iz;float lx=fminf(a0,a1),hx=fmaxf(a0,a1),ly=fminf(b0,b1),hy=fmaxf(b0,b1),lz=fminf(c0,c1),hz=fmaxf(c0,c1);float lo=fmaxf(lx,fmaxf(ly,lz)),hi=fminf(hx,fminf(hy,hz));if(hi<lo||hi<1e-4f)continue;float t=lo>1e-4f?lo:hi;if(t<best){best=t;w=i;if(lo>1e-4f)A=lo==lx?0:lo==ly?1:2;else A=hi==hx?0:hi==hy?1:2;}}*T=best;*ax=A;return w;}
void room(const float*B,int n,int W,int H,float w,float h,float ez,int spp,int seed,float*out){
 #pragma omp parallel for schedule(dynamic,4)
 for(int y=0;y<H;y++){unsigned s=seed*7919u+y*104729u+1;for(int x=0;x<W;x++){float R=0,G=0,Bl=0;for(int k=0;k<spp;k++){V e={w/2,h*.5f,-ez},o,d;float px=(x+rn(&s))/W*w,py=(1-(y+rn(&s))/H)*h;d.x=px-e.x;d.y=py-e.y;d.z=ez;float l=1/sqrtf(d.x*d.x+d.y*d.y+d.z*d.z);d.x*=l;d.y*=l;d.z*=l;o.x=px;o.y=py;o.z=0;float r=1,g=1,b=1;for(int q=0;q<6;q++){float t;int a;int i=hit(B,n,o,d,&t,&a);if(i<0)break;const float*c=B+i*10;if(c[9]>0){float m=c[9];R+=r*c[6]*m;G+=g*c[7]*m;Bl+=b*c[8]*m;break;}r*=c[6];g*=c[7];b*=c[8];if(q>2){float p=fmaxf(r,fmaxf(g,b));if(rn(&s)>p)break;r/=p;g/=p;b/=p;}o.x+=d.x*t;o.y+=d.y*t;o.z+=d.z*t;float u1=rn(&s),u2=rn(&s)*6.2831853f,sr=sqrtf(u1),lx=cosf(u2)*sr,ly=sinf(u2)*sr,lz=sqrtf(1-u1);float sg=(a==0?d.x:a==1?d.y:d.z)>0?-1:1;V nd;if(a==0){nd.x=sg*lz;nd.y=lx;nd.z=ly;}else if(a==1){nd.y=sg*lz;nd.x=lx;nd.z=ly;}else{nd.z=sg*lz;nd.x=lx;nd.y=ly;}d=nd;o.x+=d.x*1e-3f;o.y+=d.y*1e-3f;o.z+=d.z*1e-3f;}}
  float*p=out+(y*W+x)*3;p[0]=R/spp;p[1]=G/spp;p[2]=Bl/spp;}}}
