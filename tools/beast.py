"""The five bosses. Their heads (and all of Kilo) were sculpted earlier (tools/sculpt.mjs, version 0.14 and before) and are kept in beasts.npz; here they get real
bodies and tailoring, a proper texture, and fur made of thousands of strands."""
import numpy as np,xatlas,os
from scipy.spatial import cKDTree
import paint
from gear import sm,mx,mn,part,ctx,Wrap,rbox
HERE=os.path.dirname(os.path.abspath(__file__));Z=np.load(HERE+'/beasts.npz')
LB=dict(hips=(0,.84,0),spine=(0,1.,0),chest=(0,1.28,0),head=(0,1.62,-.05),jaw=(0,1.65,-.10))
def comps(n,I):
  import scipy.sparse as sp;from scipy.sparse.csgraph import connected_components as cc
  e=np.concatenate([I[:,[0,1]],I[:,[1,2]]]);return cc(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)))
def load(k,spikes=False):
  g={q:Z[k+'_'+q] for q in'pncaswi'};P=g['p'].astype(float);N=g['n']/127.;c=(g['c']/255.);I=g['i'].astype(int);A=g['a']/255.
  _,wd=np.unique(np.round(P,4),axis=0,return_inverse=True);nc,lb=comps(wd.max()+1,wd.reshape(-1)[I]);lb=lb[wd.reshape(-1)];cnt=np.bincount(lb,minlength=nc);small=cnt[lb]<=14;furry=((np.abs(A[:,0]-.75)<.02)|(np.abs(A[:,0]-.7176)<.01))&(A[:,1]<.1)&(A[:,2]<.05);drop=small&furry if not spikes else np.zeros(len(P),bool);I=I[~drop[I].any(1)]
  return P,N,c**.92,A,g['s'].astype(int),g['w']/255.,I,furry
def legacy(name,k,xf,W,size,tone=None,K=None,sel=None,skinlike=None):
  P,N,c,A,si,sw,I,fu=load(k);I=I if sel is None else I[sel(P,A)[I].all(1)];u,i=np.unique(I,return_inverse=True);I=i.reshape(-1,3);P,N,c,A,fu,si,sw=[q[u] for q in(P,N,c,A,fu,si,sw)]
  vm,ix,uv=xatlas.parametrize(P.astype(np.float32),I.astype(np.uint32),N.astype(np.float32));P,N,c,A,fu,si,sw=[q[vm] for q in(P,N,c,A,fu,si,sw)];N=N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6)
  if tone:c=tone(P,c,A)
  leather=np.zeros(len(P)) if skinlike is None else skinlike(P,c,A).astype(float)
  def pt(p,o,src,P_,N_,ao,L,K):
    vc=np.stack([p.at(p.vcol[:,j]) for j in range(3)],1).astype(np.float32);f=np.clip(p.at(p.furry),0,1);lt=np.clip(p.at(leather),0,1);s=o.get('seed',1);h=np.full(len(P_),.5,np.float32)
    st=K.fbm(P_,(230,46,230),4,0,s+1);st2=K.fbm(P_,(60,20,60),3,0,s+2);cf=vc*(.50+.62*st+.35*st2)[:,None];hf=.35+.45*st
    n=K.fbm(P_,90,4,0,s+3);cr=K.fbm(P_,(70,110,70),4,1,s+4);po,_=K.cells(P_,300,s+5);cs=vc*(.86+.30*n)[:,None]*(1-.35*K.sm(.80,.95,cr))[:,None];hs=.5-(cr-.6)*.45-K.sm(.5,.2,po)*.12
    f=f*(1-lt);c=K.mix(cs,cf.astype(np.float32),f.astype(np.float32));h=hs*(1-f)+hf*f;c=paint.shade(c.astype(np.float32),ao,.95,(.7,.62,.62));return np.concatenate([c.clip(0,1),np.ones((len(P_),1),np.float32)],1).astype(np.float32),h.astype(np.float32)
  import people as K
  p=K.Part(name,xf(P),ix.astype(int),uv.astype(float),None,W(P,si,sw),0,size,N=N,kind='gear',rough=.7,metal=0,paint=pt,col=np.ones(3),glow=0);p.vcol=c;p.furry=(fu&(leather<.5)).astype(float);p.auxv=np.concatenate([A[:,:3],np.zeros((len(P),1))],1);p.raw=(P,N,c,fu&(leather<.5));print('     +',name,len(P),'v',len(ix),'t');return p
def strands(p,o,src,P,N,ao,L,K):
  """a strip of four little tufts, white, with see-through gaps; the colour comes from each card"""
  u=p.at(p.uv[:,0]);v=p.at(p.uv[:,1]);a=np.zeros(len(P));sh=np.zeros(len(P));rng=np.random.default_rng(5)
  for t in range(4):
    for i in range(13):
      x0=(t+.5+(rng.random()-.5)*.80)/4;x1=x0+(rng.random()-.5)*.10;L_=.62+.38*rng.random();w=.0115*(.7+.6*rng.random());vv=np.clip(v/L_,0,1);cx=x0+(x1-x0)*vv**1.6;d=np.abs(u-cx)/(w*(1-vv**2.2)+1e-5);k=(d<1)&(v<L_);b=.55+.45*rng.random();a=np.where(k,1,a);sh=np.where(k,b*(1-.35*d),sh)
  a=np.where(v<.10,np.where(np.abs((u*4)%1-.5)<.40,1,a),a);sh=np.where(sh==0,.55,sh);c=np.repeat((sh*(.72+.62*v))[:,None],3,1);return np.concatenate([c.clip(0,1),a[:,None]],1).astype(np.float32),np.full(len(P),.5,np.float32)
def fur(name,P,N,C,W,F,n,length,width=.030,flow=(0,-1.,.25),lift=.55,seed=1,jit=.22,curl=.35,size=(260,90),lenf=None,shine=.62):
  """n cards scattered over a surface. flow: which way the coat lies; lift: how far it stands off"""
  import people as K
  rng=np.random.default_rng(seed);A=P[F];ar=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1);i=rng.choice(len(F),n,p=ar/ar.sum());w=rng.dirichlet([1,1,1],n)[:,:,None];r=(P[F[i]]*w).sum(1);o=(N[F[i]]*w).sum(1);o/=np.linalg.norm(o,axis=1,keepdims=True)+1e-9;c=(C[F[i]]*w).sum(1);wt=(W[F[i]]*w).sum(1);fl=np.asarray(flow(r,o) if callable(flow) else np.repeat([flow],n,0),float)
  t=fl-o*(fl*o).sum(1,keepdims=True);t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-6;d=t*(1-lift)+o*lift+rng.normal(0,jit,(n,3));d/=np.linalg.norm(d,axis=1,keepdims=True);ln=length*(.65+.7*rng.random(n))*(lenf(r) if lenf else 1);s=np.cross(d,o);s/=np.linalg.norm(s,axis=1,keepdims=True)+1e-9;wd=width*(.7+.6*rng.random(n));tv=rng.integers(0,4,n);sh=.82+.36*rng.random(n)
  Q=[];Nn=[];U=[];Cc=[];W2=[];r=r-o*.003
  for k in range(3):
    v=k/2;ct=r+d*(ln*v)[:,None]+(t*curl-o*curl*.35)*(ln*v*v*.5)[:,None]
    for q in(-1,1):Q.append(ct+s*(wd*.5*q)[:,None]);m=o*.85+s*q*.25;Nn.append(m/np.linalg.norm(m,axis=1,keepdims=True));U.append(np.stack([(tv+.5+q*.48)/4,np.full(n,v)],1));Cc.append(np.clip(c*sh[:,None]*(.72+.5*v),0,1));W2.append(wt)
  ord_=lambda X:np.stack(X,1).reshape(n*6,-1);b=np.arange(n)[:,None]*6;T=np.concatenate([b+[0,1,3],b+[0,3,2],b+[2,3,5],b+[2,5,4]]);p=K.Part(name,ord_(Q),T.astype(int),ord_(U),None,ord_(W2),0,size,N=ord_(Nn),kind='fur',rough=shine,metal=0,paint=strands,col=np.ones(3),glow=0);p.vc=ord_(Cc);print('     +',name,n,'tufts');return p
def ruff(col,R=.13,r=.055,n=900,length=.075,bone='chest',at=(0,.02,.0),sq=1.,seed=7,flow=None,tilt=.25,width=.04,op=0):
  """a fur collar or boa: strands standing off a ring round the neck. col: colour, or f(angle)->colours"""
  def g(V,Vg,Nf,parts):
    import people as K
    C=ctx(V,Vg,Nf,parts);n0=C['J']['head']+np.array(at);a,b=48,14;u=np.repeat(np.arange(a)/a*2*np.pi,b);v=np.tile(np.arange(b)/b*2*np.pi,a);rr=r*(1+.25*np.cos(u*3));q=R+rr*np.cos(v);P=np.stack([np.sin(u)*q,rr*np.sin(v),np.cos(u)*q*sq],1);P[:,1]+=P[:,2]*tilt;N=np.stack([np.sin(u)*np.cos(v),np.sin(v),np.cos(u)*np.cos(v)],1);P=P+n0;F=[]
    for i in range(a):
      if op and abs(((i/a*2*np.pi)-np.pi))<op:continue
      for j in range(b):x,y=i*b+j,i*b+(j+1)%b;x2,y2=((i+1)%a)*b+j,((i+1)%a)*b+(j+1)%b;F+=[[x,x2,y2],[x,y2,y]]
    cc=col(u) if callable(col) else np.repeat(K.hx(col)[None],len(P),0);W=np.zeros((len(P),17));W[:,K.BI[bone]]=1;F=np.array(F)
    core=K.Part('ruffcore',P-N*.008,F,np.stack([u/6.2832,v/6.2832],1),None,W,0,(90,40),N=N,kind='gear',rough=.9,metal=0,paint=lambda p,o,src,P_,N_,ao,L,K:(np.concatenate([np.stack([p.at(cc[:,j]) for j in range(3)],1)*.55*(.4+.6*ao)[:,None],np.ones((len(P_),1))],1).astype(np.float32),np.full(len(P_),.5,np.float32)),col=np.ones(3),glow=0)
    return[core,fur('ruff',P,N,cc,W,F,n,length,width,flow or(lambda r,o:np.repeat([[0,-1.,0.]],len(r),0)+o*.6),.55,seed)]
  return g
def cufffur(col,n=260,length=.05):
  def g(V,Vg,Nf,parts):
    import people as K
    C=ctx(V,Vg,Nf,parts);out=[]
    for S in'LR':
      h,e=C['J']['h'+S],C['J']['el'+S];u=(e-h)/np.linalg.norm(e-h);x=np.cross(u,[0,0,1.]);x/=np.linalg.norm(x);z=np.cross(x,u);a,b=18,5;P=[];N=[]
      for i in range(a):
        t=i/a*2*np.pi;d=x*np.cos(t)+z*np.sin(t)
        for j in range(b):P.append(h+u*(.0+j*.018)+d*.056);N.append(d)
      P=np.array(P);N=np.array(N);F=np.array([[i*b+j,((i+1)%a)*b+j,((i+1)%a)*b+j+1] for i in range(a) for j in range(b-1)]+[[i*b+j,((i+1)%a)*b+j+1,i*b+j+1] for i in range(a) for j in range(b-1)]);W=np.zeros((len(P),17));W[:,K.BI['el'+S]]=1;out.append(fur('cufffur'+S,P,N,np.repeat(K.hx(col)[None],len(P),0),W,F,n,length,.035,-u,.6,11))
    return out
  return g
def sash(c='#b3121f',trimc='#d9a441'):
  def g(V,Vg,Nf,parts):
    import people as K
    C=ctx(V,Vg,Nf,parts);D=C['D'];ys=C['J']['shL'][1];yh=C['J']['hips'][1]+.02;x0=.15
    def f(p):k=((p[:,1]-yh)/(ys+.03-yh))*2-1;l=(p[:,0]+k*x0*np.where(p[:,2]<0,1,1))*.88;d=D(p);return mx(mx(d-.010,-(d-.001)),mx(np.abs(l)-.048,mx(p[:,1]-ys-.09,yh-.03-p[:,1])))
    def m(P,N,K,L):k=((P[:,1]-yh)/(ys+.03-yh))*2-1;l=(P[:,0]+k*x0)*.88;col=np.repeat(K.hx(c)[None],len(P),0);e=np.abs(np.abs(l)-.040)<.004;col[e]=K.hx(trimc);w=K.fbm(P,(40,8,40),3,1,5);return K.mix(col,col*.6,K.sm(.75,.95,w)*.5),.5+.1*np.sin((P[:,0]+P[:,1])*900)
    r=[part('sash',f,[-.46,yh-.05,-.66],[.46,ys+.10,.46],.0062,1700,c,C,(220,170),rough=.38,mats=m)]
    for i,(x,y) in enumerate(((.105,ys-.10),(.155,ys-.115),(.13,ys-.165))):
      q=D.P;k=(np.abs(q[:,0]-x)<.02)&(np.abs(q[:,1]-y)<.02);z=q[k][:,2].min() if k.any() else -.2
      def st(p,x=x,y=y,z=z):an=np.arctan2(p[:,0]-x,p[:,1]-y);rd=np.hypot(p[:,0]-x,p[:,1]-y);return mx(rd-(.017+.008*np.cos(an*5)),np.abs(p[:,2]-z+.004)-.005)
      r.append(part(f'medal{i}',st,[x-.035,y-.035,z-.02],[x+.035,y+.035,z+.012],.0032,160,trimc if i else '#d9dde0',C,(34,34),bone='chest',rough=.22,metal=.95))
    return r
  return g
def bow(c='#a0121e'):
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];n=C['J']['shL'][1]+.045;q=D.P;k=(np.abs(q[:,0])<.02)&(np.abs(q[:,1]-n)<.03);z=q[k][:,2].min()-.012
    def f(p):ax=np.abs(p[:,0]);return mn(mx(mx(np.abs(p[:,1]-n)-.012-ax*.42,ax-.068),np.abs(p[:,2]-z-ax*.25)-.011),np.linalg.norm((p-[0,n,z])*[1,.8,1],axis=1)-.015)
    return[part('bow',f,[-.08,n-.06,z-.03],[.08,n+.06,z+.05],.0042,500,c,C,(80,50),bone='chest',rough=.35)]
  return g
