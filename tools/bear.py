#!/usr/bin/env python3
"""Sculpts the spirit bear into src/bear.json: a real head, chest and paws as smooth solids, plus which way the fur lies and how long
it is. The fur itself is grown in the shader (src/bear.js).   needs numpy scipy scikit-image fast-simplification"""
import numpy as np,json,base64,os
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
import fast_simplification as fs
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../src/bear.json')
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def rot(p,rx=0,ry=0,rz=0):
 x,y,z=p.T
 if rz:c,s=np.cos(-rz),np.sin(-rz);x,y=x*c-y*s,x*s+y*c
 if ry:c,s=np.cos(-ry),np.sin(-ry);x,z=x*c+z*s,-x*s+z*c
 if rx:c,s=np.cos(-rx),np.sin(-rx);y,z=y*c-z*s,y*s+z*c
 return np.stack([x,y,z],1)
def ell(p,c,r,**k):q=(rot(p-np.array(c),**k))/np.array(r);l=np.linalg.norm(q,axis=1);g=np.linalg.norm(q/np.array(r),axis=1)+1e-9;return l*(l-1)/g
def cap(p,a,b,ra,rb):
 a,b=np.array(a,float),np.array(b,float);ab=b-a;t=np.clip((p-a)@ab/(ab@ab),0,1);return np.linalg.norm(p-a-t[:,None]*ab,axis=1)-(ra+(rb-ra)*t)
sym=lambda p:np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],1)
# -z is forward. Same joints as before: head at (0,4.5,-.55), jaw at head+(0,-.2,-.12), arms at (+-1.45,3.35,-.15), forearms at +(+-.3,-1.15,-.4)
def body(p):
 q=sym(p);d=ell(p,(0,1.35,.45),(1.22,1.55,1.12));d=smin(d,ell(p,(0,2.85,.24),(1.66,1.15,1.10)),.6);d=smin(d,ell(p,(0,3.55,.18),(1.62,.82,.96)),.5);d=smin(d,ell(q,(1.32,3.50,.02),(.74,.70,.74)),.45) # shoulders
 d=smin(d,cap(p,(0,3.6,.25),(0,4.55,-.35),1.02,.66),.45);d=smin(d,ell(p,(0,3.95,.62),(.85,.55,.55)),.4);d=smin(d,ell(q,(.50,2.95,-.55),(.58,.55,.42)),.35);d=smin(d,ell(q,(.86,.35,-.05),(.70,.95,.86)),.4);return d
def head(p):
 q=sym(p);d=ell(p,(0,.14,.06),(.62,.55,.66));d=smin(d,ell(p,(0,.36,-.18),(.42,.26,.40)),.22) # skull, forehead
 d=smin(d,cap(p,(0,.10,-.45),(0,-.02,-1.18),.34,.205),.20);d=smin(d,ell(p,(0,.055,-1.14),(.225,.165,.20)),.10) # muzzle
 d=smin(d,ell(q,(.40,-.04,-.10),(.30,.34,.42)),.22) # cheeks
 d=smin(d,ell(q,(.255,.30,-.54),(.16,.075,.15),rz=-.45),.09) # angry brows
 d=smax(d,-ell(q,(.245,.185,-.66),(.105,.068,.13),rz=-.35),.05) # sockets
 e=ell(q,(.47,.60,.10),(.215,.235,.115),rz=-.45);e=smax(e,-ell(q,(.485,.62,-.02),(.135,.155,.12),rz=-.45),.05);d=smin(d,e,.08)
 # snarl: lips pulled up off the teeth, a wrinkled bridge
 y,z=p[:,1],p[:,2];d=d-.012*np.sin((z+.25*np.abs(p[:,0]))*38)*np.exp(-((z+.86)/.20)**2)*np.clip((y-.08)/.1,0,1)
 pal=ell(p,(0,-.30,-.70),(.235,.20,.62));d=smax(d,-pal,.05);thr=ell(p,(0,-.30,-.20),(.28,.24,.42));return smax(d,-thr,.06)
def jaw(p):
 d=cap(p,(0,-.06,-.02),(0,-.10,-.92),.255,.150);d=smin(d,ell(p,(0,-.17,-.30),(.27,.13,.42)),.14);d=smax(d,-ell(p,(0,.09,-.52),(.185,.155,.58)),.04);t=ell(p,(0,-.02,-.50),(.125,.055,.42));t=smin(t,ell(p,(0,.0,-.78),(.105,.045,.14)),.05);return smin(d,t,.02)
def arm(s):
 def f(p):d=ell(p,(s*.05,-.05,.0),(.56,.60,.56));d=smin(d,cap(p,(s*.10,-.1,-.05),(s*.30,-1.12,-.38),.50,.40),.25);return smin(d,ell(p,(s*.16,-.5,-.36),(.30,.46,.26)),.2)
 return f
def fore(s):
 def f(p):
  d=cap(p,(0,.05,.02),(0,-.72,-.42),.40,.33);d=smin(d,ell(p,(0,-.40,-.05),(.36,.46,.36)),.2);d=smin(d,ell(p,(0,-.92,-.60),(.46,.28,.42),rx=.5),.22)
  for i in(-2,-1,0,1,2):d=smin(d,ell(p,(i*.185,-1.04+abs(i)*.045,-.90+abs(i)*.055),(.125,.125,.20),rx=.7),.07)
  return smin(d,ell(p,(0,-1.06,-.52),(.30,.10,.22),rx=.5),.05)
 return f
def mesh(f,lo,hi,h,n):
 lo,hi=np.array(lo,float),np.array(hi,float);g=[np.arange(lo[i],hi[i]+h,h) for i in range(3)];X=np.stack(np.meshgrid(*g,indexing='ij'),-1).reshape(-1,3);D=np.concatenate([f(X[i:i+400000]) for i in range(0,len(X),400000)]).reshape([len(a) for a in g]).astype(np.float32)
 v,t,_,_=marching_cubes(D,0,spacing=(h,)*3);v=v+lo;t=t[:,::-1]
 if len(t)>n:v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_count=n)
 e=1e-3;N=np.stack([f(v+np.eye(3)[i]*e)-f(v-np.eye(3)[i]*e) for i in range(3)],1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
 fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);s=(fn*N[t].mean(1)).sum(1).mean()
 if s<0:t=t[:,::-1]
 return v,N,t
def claw(a,d,up,L,r,n=9,m=7):
 # curved, tapering, sharp
 a,d,up=[np.array(x,float) for x in(a,d,up)];d/=np.linalg.norm(d);up=up-d*(up@d);up/=np.linalg.norm(up);s=np.cross(d,up);V=[];N=[];T=[]
 for i in range(n+1):
  u=i/n;c=a+d*L*np.sin(u*1.15)/np.sin(1.15)+up*L*.42*(np.cos(u*1.15)-1);R=r*(1-u)**.75*(1 if u else .9)
  for j in range(m):q=j/m*2*np.pi;o=s*np.cos(q)*.72+up*np.sin(q);V.append(c+o*R);N.append(o)
 for i in range(n):
  for j in range(m):A=i*m+j;B=i*m+(j+1)%m;T+=[[A,B,A+m],[B,B+m,A+m]]
 V,N,T=np.array(V),np.array(N),np.array(T);fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
 return V,N,(T[:,::-1] if (fn*N[T].mean(1)).sum()<0 else T)
def ball(c,r):
 th,ph=np.meshgrid(np.linspace(0,np.pi,9),np.linspace(0,2*np.pi,13)[:-1],indexing='ij');n=np.stack([np.sin(th)*np.cos(ph),np.cos(th),np.sin(th)*np.sin(ph)],-1).reshape(-1,3);T=[]
 for i in range(8):
  for j in range(12):a=i*12+j;b=i*12+(j+1)%12;T+=[[a,b,a+12],[b,b+12,a+12]]
 V=n*np.array(r)+np.array(c);T=np.array(T);fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);return V,n,(T[:,::-1] if (fn*n[T].mean(1)).sum()<0 else T)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def enc(parts):
 # k: 0 fur, .25 wet skin (nose, mouth), .5 tooth and claw, 1 eye
 V=[];N=[];T=[];K=[];L=[];D=[];o=0
 for v,n,t,k,l,d in parts:V.append(v);N.append(n);T.append(t+o);K.append(np.broadcast_to(k,len(v)));L.append(np.broadcast_to(l,len(v)));D.append(np.broadcast_to(d,(len(v),3)));o+=len(v)
 V,N,T,K,L,D=[np.concatenate(x) for x in(V,N,T,K,L,D)];ext=float(np.abs(V).max());b=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode();D=D-N*(D*N).sum(1,keepdims=True)*.75;D/=np.linalg.norm(D,axis=1,keepdims=True)+1e-6;assert len(V)<65536
 return dict(n=len(V),ext=ext,p=b(np.round(V/ext*32767).astype('<i2')),nr=b(np.round(N*127).astype(np.int8)),a=b(np.concatenate([np.round(np.stack([K,L],1)*255).astype(np.uint8).astype(int),np.round(D*127+128).astype(int)],1).astype(np.uint8)),i=b(T.astype('<u2')))
def go():
 O={}
 v,n,t=mesh(body,(-2.1,-.7,-1.4),(2.1,5.2,1.9),.05,15000);ln=.62+.38*sm(1.2,3.6,v[:,1]);O['body']=enc([(v,n,t,0,ln,np.stack([v[:,0]*.12,-np.ones(len(v)),.55+0*v[:,0]],1))])
 v,n,t=mesh(head,(-1.0,-.8,-1.6),(1.0,1.0,.95),.022,14000);y,z,ax=v[:,1],v[:,2],np.abs(v[:,0])
 nose=ell(v,(0,.085,-1.33),(.150,.105,.150))<0;inn=ell(v,(0,-.30,-.70),(.235,.20,.62))<.03;inn|=ell(v,(0,-.30,-.20),(.28,.24,.42))<.03;k=np.where(nose|inn,.25,0.)
 ln=.06+.16*sm(-1.1,-.5,z)+.62*sm(-.45,.45,z)+.25*sm(.30,.60,ax)*sm(.3,-.2,y);ln=np.where(ell(sym(v),(.245,.185,-.66),(.15,.10,.17))<.02,.03,ln);ln=np.where(k>0,0,np.clip(ln,0,1));dr=np.stack([v[:,0]*1.1,.25*(y-.1)-.12,np.ones(len(v))*1.0],1);P=[(v,n,t,k,ln,dr)]
 for s in(-1,1):
  P.append((*ball((s*.232,.175,-.655),(.062,.042,.055)),1.,0,(0,0,1)));P.append((*claw((s*.150,-.075,-1.13),(s*.05,-1,-.10),(0,0,-1),.31,.050),.5,0,(0,0,1)))
  for i in range(3):P.append((*claw((s*(.030+i*.042),-.09,-1.215+i*.020),(0,-1,0),(0,0,-1),.085+.01*i,.022),.5,0,(0,0,1)))
  for i in range(5):P.append((*claw((s*(.178+.010*i),-.085+.004*i,-.98+i*.115),(s*.08,-1,0),(s,0,0),.10+.02*(i%2),.034),.5,0,(0,0,1)))
 O['head']=enc(P)
 v,n,t=mesh(jaw,(-.5,-.6,-1.25),(.5,.35,.45),.02,6000);y=v[:,1];inn=(ell(v,(0,.09,-.52),(.185,.155,.58))<.03)|(ell(v,(0,-.02,-.50),(.125,.055,.42))<.03);k=np.where(inn,.25,0.);ln=np.where(inn,0,.10+.42*sm(-.7,.1,v[:,2]));P=[(v,n,t,k,ln,np.stack([v[:,0],-.5+0*y,1+0*y],1))]
 for s in(-1,1):
  P.append((*claw((s*.112,.0,-.93),(s*.10,1,-.10),(0,0,1),.25,.044),.5,0,(0,0,1)))
  for i in range(2):P.append((*claw((s*(.028+i*.040),.0,-1.0+i*.012),(0,1,0),(0,0,-1),.075,.019),.5,0,(0,0,1)))
  for i in range(5):P.append((*claw((s*(.150+.012*i),.01,-.80+i*.115),(s*.05,1,0),(s,0,0),.09+.02*(i%2),.030),.5,0,(0,0,1)))
 O['jaw']=enc(P)
 for nm,s in(('L',-1),('R',1)):
  v,n,t=mesh(arm(s),(-1.0,-1.8,-1.1),(1.0,.8,.8),.04,5000);O['arm'+nm]=enc([(v,n,t,0,.85,np.stack([0*v[:,0],-np.ones(len(v)),.35+0*v[:,0]],1))])
  v,n,t=mesh(fore(s),(-.9,-1.5,-1.4),(.9,.6,.6),.03,8000);ln=.80-.55*sm(-.75,-1.05,v[:,2]);P=[(v,n,t,0,ln,np.stack([0*v[:,0],-np.ones(len(v))*.7,-.75+0*v[:,0]],1))]
  for i in(-2,-1,0,1,2):P.append((*claw((i*.188,-1.07+abs(i)*.045,-1.03+abs(i)*.055),(i*.05,-.62,-.78),(0,.78,-.62),.60-.05*abs(i),.072,11,8),.5,0,(0,0,1)))
  O['fore'+nm]=enc(P)
 json.dump(O,open(OUT,'w'),separators=(',',':'));print({k:v['n'] for k,v in O.items()},os.path.getsize(OUT)//1024,'KB')
if __name__=='__main__':go()
