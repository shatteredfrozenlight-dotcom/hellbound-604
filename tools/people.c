// texel rasteriser and noise for people.py. gcc -O3 -march=native -ffast-math -shared -fPIC people.c -o /tmp/people.so -lm
#include <math.h>
#include <stdint.h>
static inline float fl(float x){return floorf(x);}
// uv in pixels, tri id and barycentrics out
void raster(int n,const float*uv,int W,int H,int*id,float*bc){for(int t=0;t<n;t++){const float*p=uv+t*6;float x0=p[0],y0=p[1],x1=p[2],y1=p[3],x2=p[4],y2=p[5];float d=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);if(fabsf(d)<1e-9f)continue;
 int ax=(int)fl(fminf(x0,fminf(x1,x2))-1),bx=(int)fl(fmaxf(x0,fmaxf(x1,x2))+1),ay=(int)fl(fminf(y0,fminf(y1,y2))-1),by=(int)fl(fmaxf(y0,fmaxf(y1,y2))+1);if(ax<0)ax=0;if(ay<0)ay=0;if(bx>=W)bx=W-1;if(by>=H)by=H-1;
 for(int y=ay;y<=by;y++)for(int x=ax;x<=bx;x++){float X=x+.5f,Y=y+.5f,a=((y1-y2)*(X-x2)+(x2-x1)*(Y-y2))/d,b=((y2-y0)*(X-x2)+(x0-x2)*(Y-y2))/d,c=1-a-b;if(a<-1e-4f||b<-1e-4f||c<-1e-4f)continue;int i=y*W+x;id[i]=t;bc[i*3]=a;bc[i*3+1]=b;bc[i*3+2]=c;}}}
static inline float h3(int x,int y,int z,int s){uint32_t h=(uint32_t)x*374761393u+(uint32_t)y*668265263u+(uint32_t)z*2147483647u+(uint32_t)s*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;return (h&0xffffff)/16777215.f;}
static inline float sm(float t){return t*t*t*(t*(t*6-15)+10);}
static float vn(float x,float y,float z,int s){int i=(int)fl(x),j=(int)fl(y),k=(int)fl(z);float u=sm(x-i),v=sm(y-j),w=sm(z-k);
#define L(a,b,t) ((a)+((b)-(a))*(t))
 return L(L(L(h3(i,j,k,s),h3(i+1,j,k,s),u),L(h3(i,j+1,k,s),h3(i+1,j+1,k,s),u),v),L(L(h3(i,j,k+1,s),h3(i+1,j,k+1,s),u),L(h3(i,j+1,k+1,s),h3(i+1,j+1,k+1,s),u),v),w);}
void fbm(int n,const float*p,float sx,float sy,float sz,int oct,int ridge,int seed,float*out){for(int i=0;i<n;i++){float x=p[i*3]*sx,y=p[i*3+1]*sy,z=p[i*3+2]*sz,a=1,t=0,s=0;for(int o=0;o<oct;o++){float q=vn(x,y,z,seed+o*17);if(ridge)q=1-fabsf(2*q-1);s+=q*a;t+=a;a*=.55f;x=x*2.03f+3.1f;y=y*2.03f+1.7f;z=z*2.03f+5.3f;}out[i]=s/t;}}
// distance to the nearest cell centre (F1) and the border (F2-F1)
void cells(int n,const float*p,float f,int seed,float*o1,float*o2){for(int q=0;q<n;q++){float x=p[q*3]*f,y=p[q*3+1]*f,z=p[q*3+2]*f;int i=(int)fl(x),j=(int)fl(y),k=(int)fl(z);float a=9,b=9;for(int c=-1;c<2;c++)for(int d=-1;d<2;d++)for(int e=-1;e<2;e++){int I=i+c,J=j+d,K=k+e;float X=I+h3(I,J,K,seed)-x,Y=J+h3(I,J,K,seed+7)-y,Z=K+h3(I,J,K,seed+13)-z,r=sqrtf(X*X+Y*Y+Z*Z);if(r<a){b=a;a=r;}else if(r<b)b=r;}o1[q]=a;o2[q]=b-a;}}
