"""modern clothes, a beard and swept-back hair for the two people you play: public-domain MakeHuman garments fitted to the body as they were
modelled, recoloured here, with hair laid on as ribbons of painted strands"""
import numpy as np,cv2,os,functools
from scipy.spatial import cKDTree
import gear as G
sm=G.sm;clip=np.clip
unit=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-9)
@functools.lru_cache(None)
def folds(tx):
  """the height a normal map was made from, put back together: the game wants heights"""
  f=tx.replace('_diffuse','_normal')
  if not os.path.exists(f):return None
  a=cv2.imread(f)[...,::-1].astype(np.float32)/255*2-1;a=cv2.resize(a,(1024,1024),interpolation=cv2.INTER_AREA);z=np.maximum(a[...,2],.25);gx=-a[...,0]/z;gy=a[...,1]/z;h,w=gx.shape;u=np.fft.fftfreq(w)[None]*2*np.pi;v=np.fft.fftfreq(h)[:,None]*2*np.pi;d=u*u+v*v;d[0,0]=1;H=np.real(np.fft.ifft2((-1j*u*np.fft.fft2(gx)-1j*v*np.fft.fft2(gy))/d)).astype(np.float32);H-=cv2.GaussianBlur(H,(0,0),40);H=clip(.5+H/(np.percentile(np.abs(H),99)+1e-6)*.5,0,1);return np.repeat(H[...,None],4,2)
def comps(P,FV):
  import scipy.sparse as sp;from scipy.sparse.csgraph import connected_components as cc
  _,wd=np.unique(np.round(P,6),axis=0,return_inverse=True);wd=wd.reshape(-1);e=wd[FV];n,l=cc(sp.coo_matrix((np.ones(e.shape[0]*3),(np.r_[e[:,0],e[:,1],e[:,2]],np.r_[e[:,1],e[:,2],e[:,3]])),shape=(wd.max()+1,)*2));l=l[wd];return [l==c for c in np.argsort(-np.bincount(l))]
def garment(name,src,pick,off,col,slot=0,rough=.8,size=(400,400),fit=None,cut=None,metal=0,relief=1.,sub=1,hem=None):
  """one piece of a public-domain outfit. col(P,lum,u,J,K)->rgb,extra height"""
  def g(V,Vg,Nf,parts):
    import people as K
    S=np.array([-.1,.1,-.1]);P,FV,FT,UV,W,_,tx=K.wear('clothes',src,V);P=P*S;_,J=K.skeleton(Vg);E=sum(p.P.mean(0) for p in parts if p.kind=='eye')
    if pick is not None:q=comps(P,FV)[pick];k=q[FV].all(1);FV,FT=FV[k],FT[k]
    if cut:k=cut(P[FV].mean(1),J);FV,FT=FV[k],FT[k]
    if hem:# cut level, the edge laid along the line
      s_,yc=hem;yc=J[yc[0]][1]+yc[1];k=((P[FV][:,:,1]-yc)*s_>0).any(1);FV,FT=FV[k],FT[k];P=P.copy();P[:,1]=np.maximum(P[:,1],yc) if s_>0 else np.minimum(P[:,1],yc)
    if sub:P,W,UV,FV,FT=K.subdivide(P,W,UV,FV,FT)
    used=np.unique(FV);_,wd=np.unique(np.round(P,5),axis=0,return_inverse=True);wd=wd.reshape(-1);m=wd.max()+1
    import scipy.sparse as sp;e=np.concatenate([wd[FV[:,[i,(i+1)%4]]] for i in range(4)]);e=np.concatenate([e,e[:,::-1]]);A=(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(m,m)).tocsr()>0).astype(float);dg=np.maximum(np.asarray(A.sum(1)).ravel(),1)[:,None];X=np.zeros((m,3));X[wd]=P
    for k_ in(.5,-.52,.5,-.52):X=X+k_*((A@X)/dg-X)# round the facets off without shrinking it
    P=X[wd];N=K.normals(P,FV,wd);P=P+N*off
    if fit:P=fit(P.copy(),J,Vg)
    P2,W2,U2,F2,vi=K.explode(P,W,FV,FT,UV);N2=K.normals(P2,F2,wd[vi]);hf=folds(tx)
    def pt(p,o,s_,P_,N_,ao,L,K):
      uv=np.stack([p.at(p.uv[:,0]),p.at(p.uv[:,1])],1);l=s_[:,0]*.3+s_[:,1]*.5+s_[:,2]*.2;h=K.sample(hf,uv)[:,0] if hf is not None else clip(.5+(l-l.mean())*.8,0,1);c,x=col(P_,l,h,L['J'],K);ao_=.42+.58*ao;return np.concatenate([(c*ao_[:,None]).clip(0,1),np.ones((len(P_),1),np.float32)],1).astype(np.float32),clip(h+x,0,1).astype(np.float32)
    q=K.Part(name,P2,F2,U2,tx,W2,slot,size,N=N2,kind='gear',rough=rough,metal=metal,paint=pt,col=np.ones(3),glow=0);q.relief=relief;print('     +',name,len(P2),'v');return[q]
  return g
# ---------------------------------------------------------------- what they are made of
def leather(lo,hi):
  def c(P,l,h,J,K):n=K.fbm(P,300,3,0,301);b=K.fbm(P,9,3,0,302);w=clip((h-.62)*2.2,0,1)*b;v=lo+(hi-lo)*(.25+.75*h)*(.75+.5*b)+.10*w;return np.repeat(v[:,None],3,1).astype(np.float32),(n-.5)*.16
  return c
def plain(c0,weave=900,depth=.10):
  def c(P,l,h,J,K):n=K.fbm(P,20,3,0,303);tw=np.sin((P[:,0]+P[:,2])*weave)*np.sin(P[:,1]*weave);return (K.hx(c0)*(.62+.40*h+.28*n)[:,None]).astype(np.float32),depth*tw
  return c
def denim(c0,rips=0):
  def c(P,l,h,J,K):
    n=K.fbm(P,26,4,0,311);fd=clip((l-np.percentile(l,8))/(np.percentile(l,95)-np.percentile(l,8)+1e-3),0,1);tw=np.sin((P[:,0]+P[:,2])*1500+P[:,1]*2300);q=K.hx(c0)*(.45+.85*fd+.30*(n-.5)+.05*tw)[:,None];x=.05*tw
    if rips:
      for s,(kx,dy) in(('L',(.004,.012)),('R',(-.006,-.018))):
        k=J['kn'+s];r=np.stack([(P[:,0]-k[0]-kx)/.042,(P[:,1]-k[1]-dy)/.026],1);e=np.hypot(r[:,0],r[:,1])+.55*(K.fbm(np.stack([P[:,0]*40,P[:,1]*85,P[:,0]*0],1),1.,3,0,312)-.5);front=P[:,2]<k[2]-.012;hole=K.sm(1.0,.90,e)*front;fr=K.sm(1.22,1.0,e)*front*(1-hole);yy=P[:,1]*430+2.2*K.fbm(P,60,2,0,313);th=K.sm(.80,.93,np.sin(yy*2.3)*.5+.5)*hole;sk=np.array([.60,.40,.32],np.float32)*(.70+.35*K.fbm(P,30,2,0,314)-.18*K.sm(.6,.95,e))[:,None];q=K.mix(q,K.hx('#8f949c')*(.6+.6*n)[:,None],fr*.55);q=K.mix(q,sk,hole);q=K.mix(q,K.hx('#a9adb3')*(.7+.4*n)[:,None],th*.85);x=x-.30*hole+.30*th+.12*fr
    return q.astype(np.float32),x
  return c
def shoe(c0):
  def c(P,l,h,J,K):n=K.fbm(P,60,3,0,321);sole=K.sm(.030,.024,P[:,1]-P[:,1].min());q=K.hx(c0)*(.55+1.1*clip(l*2,0,1)+.35*n)[:,None];return K.mix(q,K.hx('#0d0d0e')*np.ones((len(P),1),np.float32),sole).astype(np.float32),(n-.5)*.1
  return c
# ---------------------------------------------------------------- fitting
def bare(her):
  """skin that no longer has anything to show for itself is not drawn"""
  def g(V,Vg,Nf,parts):
    import people as K
    _,J=K.skeleton(Vg);E=np.mean([p.P.mean(0) for p in parts if p.kind=='eye'],0)
    for p in parts:
      if p.name=='head' and not her:# the skull, rounded off where the crown turns into the back and the sides
        c=E+np.array([0,.018,.088]);d=p.P-c;up=d[:,1]>-.01;hd=up&(np.abs(d[:,0])<.09);ry,rz,rx,rf=d[hd,1].max(),d[hd,2].max(),np.percentile(np.abs(d[hd,0]),97),-d[hd,2].min();R=np.stack([d[:,0]/rx,np.maximum(d[:,1],0)/ry,np.where(d[:,2]>0,d[:,2]/rz,d[:,2]/rf*.90)],1);rho=(np.abs(R)**2.15).sum(1)**(1/2.15);k=np.where(rho>1,1/(1+(rho-1)*.9),1.);t=sm(-.01,.035,d[:,1])*sm(-.075,-.035,d[:,2]);p.P=p.P-d*((1-k)*t)[:,None]
      if p.name=='torso' and her:p.P=p.P-p.N*(.005*sm(J['hips'][1]+.10,J['hips'][1]+.06,p.P[:,1]))[:,None]
      if p.name=='torso':
        y=p.P[:,1];ax=np.abs(p.P[:,0]);hy=J['hips'][1];hid=(y<hy+.02)|(ax>.14+.55*clip(J['shL'][1]-.10-y,0,1)) if her else (y<E[1]-.30)|((ax>.11)&(y<E[1]-.19));k=~hid[p.F].all(1);p.F=p.F[k]
      if p.name=='foot':p.F=p.F[:0+1]
    return[]
  return g
def cropped(P,J,Vg):
  ax=np.abs(P[:,0]);P[:,0]-=np.sign(P[:,0])*.022*sm(.10,.17,ax)*sm(.42,.26,ax);return P
def eased(P,J,Vg):
  ax=np.abs(P[:,0]);P[:,0]-=np.sign(P[:,0])*.012*sm(.14,.25,ax)*sm(.52,.36,ax);return P
# ---------------------------------------------------------------- hair
def _head(parts,V,Vg,cap):
  """points on the scalp, a way to stay a given height above it, and where a haircut from the library would grow"""
  import people as K
  hp=[p for p in parts if p.name=='head'][0];F=hp.F;T=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]);E=np.mean([p.P.mean(0) for p in parts if p.kind=='eye'],0);Q=hp.P[T];n=hp.N[T];w=np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4]])/np.array([[3],[6],[6],[6]]);SP=np.einsum('kj,njc->nkc',w,Q).reshape(-1,3);SN=unit(np.einsum('kj,njc->nkc',w,n).reshape(-1,3));tr=cKDTree(SP)
  def above(p,h,pull=1.):
    d,i=tr.query(p,k=5);k=1/(d+2e-3)**2;k/=k.sum(1,keepdims=True);q=(SP[i]*k[...,None]).sum(1);m=unit((SN[i]*k[...,None]).sum(1));return p+m*((h-((p-q)*m).sum(1))*pull)[:,None],m
  cp=K.wear('hair',cap,V)[0]*np.array([-.1,.1,-.1]);tc=cKDTree(cp);ear=lambda r:(np.abs(r[:,0])>.066)&(r[:,1]-E[1]<.030)&(r[:,2]-E[2]>.062)&(r[:,2]-E[2]<.128)
  def pick(rng,n,f,m=40000):
    a=np.linalg.norm(np.cross(Q[:,1]-Q[:,0],Q[:,2]-Q[:,0]),axis=1);i=rng.choice(len(T),m,p=a/a.sum());b=rng.dirichlet((1,1,1),m);r=(Q[i]*b[...,None]).sum(1);k=unit((hp.N[T][i]*b[...,None]).sum(1));w=f(r-E,tc.query(r)[0])*~ear(r);j=rng.choice(m,n,replace=False,p=w/w.sum());return r[j],k[j]
  return E,above,pick
HD=lambda P:(lambda w:(w.__setitem__((slice(None),__import__('people').BI['head']),1.),w)[1])(np.zeros((len(P),17)))
def swept(cap='short04',n=560,edge=300,seed=3,front=.0095,crown=.0075,nape=.0035,drop=.75,size=(430,330)):
  """short hair combed straight back, close to the head so that the back of it is as round as the skull is"""
  def g(V,Vg,Nf,parts):
    rng=np.random.default_rng(seed);E,above,pick=_head(parts,V,Vg,cap)
    def comb(r,o,L,m,lift):
      p=r-o*.0015;Q=[p];M=[o];d=None;S=3;K_=(m-1)*S;ph=np.floor(r[:,0]*70)*1.7+np.floor(r[:,2]*40)
      for k in range(1,K_+1):
        t=k/K_;z=p[:,2]-E[2];y=p[:,1]-E[1];f=np.stack([.10*np.sign(p[:,0])*(np.abs(p[:,0])<.05)+.16*np.sin(ph),.50-1.7*sm(.045,.150,z)-.35*sm(.05,.0,y),1.-1.05*sm(.115,.175,z)],1);_,nn=above(p,0,0);f=unit(f-nn*(f*nn).sum(1,keepdims=True));d=f if d is None else unit(d*.55+f*.45);p=p+d*(L/K_)[:,None];hh=(nape+(crown-nape)*sm(-.02,.05,y)+(front-crown)*sm(.085,.03,z)*sm(.03,.06,y))*lift*sm(0,.30,t)*(1-.30*t);p,nn=above(p,hh)
        if k%S==0:Q.append(p);M.append(nn)
      return np.stack(Q,1),np.stack(M,1)
    tone=lambda n_,m:(rng.normal(.95,.07,n_)[:,None]*(.72+.34*np.linspace(0,1,m))[None])[:,:,None]*np.ones(3)
    grow=lambda r,d:sm(.0150,.006,d)*(r[:,1]>-.085)*sm(-.02,.015,r[:,2]+.02+np.maximum(r[:,1],0))
    m=7;r,o=pick(rng,n,lambda r,d:grow(r,d)*(1+1.2*sm(.09,.04,r[:,2])));L=rng.uniform(.055,.085,n);lift=rng.uniform(.45,1.05,n);Q,M=comb(r,o,L,m,lift);w=np.linspace(0,1,m);out=[G._ribbons('mane',Q,unit(M+np.array([0,.05,0])),rng.uniform(.0062,.0092,n)[:,None]*(.65+.35*sm(0,.2,w))[None]*(1-.5*w**2)[None],(rng.random(n)<.18).astype(int),tone(n,m),HD,size,seed=seed+20)]
    # where it starts: fine hairs over the skin
    m=4;r,o=pick(rng,edge,lambda r,d:sm(.0040,.0070,d)*sm(.0185,.0125,d)*(r[:,2]<.075)*(r[:,1]>.012));L=rng.uniform(.018,.040,edge);Q,M=comb(r,o,L,m,rng.uniform(.4,.8,edge));w=np.linspace(0,1,m);out.append(G._ribbons('hairline',Q,M,rng.uniform(.0022,.0042,edge)[:,None]*(1-.5*w**2)[None],np.ones(edge,int),tone(edge,m)*.95,HD,(200,110),rag=.3,seed=seed+25));return out
  return g
def beard(n=900,long=1.55,seed=5,size=(420,300)):
  """a full beard and moustache: short ribbons that follow the jaw and come together under the chin"""
  def g(V,Vg,Nf,parts):
    rng=np.random.default_rng(seed);E,above,pick=_head(parts,V,Vg,'short04')
    def where(r,_):
      x,y,z=r.T;ax=np.abs(x);line=-.046-.12*clip(z-.02,0,1)+.42*clip(ax-.044,0,1)+.010*np.exp(-((ax-.036)/.010)**2);side=sm(.062,.074,z)*sm(.100,.092,z)*sm(.030,.018,y);m=np.maximum(sm(.006,-.006,y-line)*sm(.104,.094,z),side*.7);lip=np.exp(-((y+.0745)/.0068)**4-(ax/.0245)**4);m=m*(1-clip(lip*1.6,0,1));m=m*~((y>-.0555)&(ax<.020));return m*sm(-.165,-.135,y)*(1+1.2*((y>-.070)&(ax<.036)&(z<.03)))
    m=5;r,o=pick(rng,n,where,60000);x,y,z=(r-E).T;ax=np.abs(x);mo=(y>-.070)&(ax<.036)&(z<.03);chin=sm(.045,.0,ax)*sm(-.075,-.10,y);L=(.012+.010*sm(-.02,-.09,y)+.016*chin)*long;L=np.where(mo,.017,L);L=np.where(y>-.02,.009,L)*rng.uniform(.75,1.15,n)
    f=np.stack([np.where(mo,np.sign(x)*.75,-.16*np.sign(x)*(ax>.03)),-np.ones(n),np.where(mo,.10,.06-.20*chin)],1)+rng.normal(0,.10,(n,3));f=unit(f-o*(f*o).sum(1,keepdims=True)*.85);t=np.linspace(0,1,m)[None,:,None];LL=L[:,None,None];Q=r[:,None]-o[:,None]*.0008+f[:,None]*LL*t+o[:,None]*LL*(.46*t-.34*t**2)+np.array([0,-1.,0])*LL*.25*t**2;M=np.repeat(unit(o+np.array([0,.0,-.15]))[:,None],m,1);w=t[0,:,0];W=np.where(mo,.0034,.0052)*rng.uniform(.8,1.25,n);tone=(rng.normal(.90,.08,n)[:,None]*(.70+.34*w)[None])[:,:,None]*np.array([1.,.96,.92]);return[G._ribbons('beard',Q,M,W[:,None]*(1-.55*w**2)[None],(rng.random(n)<.35).astype(int),tone,HD,size,rag=.10,seed=seed+30)]
  return g
def tie(strands=1,seed=9):
  """the library's ponytail, its hairline brought down and lifted clear of the skin, softened with fine hairs and two loose strands"""
  def g(V,Vg,Nf,parts):
    rng=np.random.default_rng(seed);h=[p for p in parts if p.kind=='hair'][0];E,above,_=_head(parts,V,Vg,'ponytail01');r=h.P-E;hd=sm(-.06,-.02,r[:,1])*sm(.175,.150,r[:,2]);fr=sm(.085,.02,r[:,2])*sm(.02,.05,r[:,1]);P=h.P.copy();P[:,1]-=.012*fr;P[:,2]-=.005*fr;q,_=above(P,0);d=np.linalg.norm(P-q,axis=1)*np.sign(((P-q)*h.N).sum(1));want=.0028+.008*sm(.02,.09,r[:,2])*sm(.03,.08,r[:,1]);u,_=above(P,np.maximum(d,want));k=(sm(.035,.02,d)*hd)[:,None];h.P=P*(1-k)+u*k
    import people as K
    _,J=K.skeleton(Vg);b=(sm(J['head'][1]+.06,J['head'][1]-.1,h.P[:,1])*.8)[:,None];h.W=h.W*(1-b);h.W[:,K.BI['hair']]+=b[:,0];h.kind='lock';h.metal=1;h.rough=.6;h.relief=.6
    def pt(p,o,c,P_,N_,ao,L,K):
      l=c[:,:3]@np.array([.3,.5,.2],np.float32);ls=p.soft[:,:3]@np.array([.3,.5,.2],np.float32);d_=clip(l/np.maximum(ls,.02)-1,-.6,.8);y=P_[:,1]-L['eyeL'][1];v=(.72+.42*d_+.16*sm(.02,-.16,y)+.10*sm(.05,.09,y))*(.62+.38*ao);return np.concatenate([np.repeat(v[:,None],3,1).clip(0,1),c[:,3:]],1).astype(np.float32),clip(.5+.7*d_,0,1).astype(np.float32)
    h.paint=pt
    # soft edge
    _,_,pick=_head(parts,V,Vg,'ponytail01');tc=cKDTree(h.P);n=260;m=5;r,o=pick(rng,n,lambda r,_:(lambda d:sm(.0035,.006,d)*sm(.0150,.0095,d))(tc.query(r+E)[0])*(r[:,2]<.085)*(r[:,1]>-.005));L=rng.uniform(.022,.046,n);p=r-o*.001;Q=[p];M=[o]
    for i in range(1,m):f=np.stack([.05*np.sign(p[:,0]),.55-1.*sm(.03,.12,p[:,2]-E[2]),np.ones(n)],1)+rng.normal(0,.06,(n,3));p=p+unit(f)*(L/(m-1))[:,None];p,nn=above(p,.0034+.0035*np.minimum(i/2,1));Q.append(p);M.append(nn)
    Q,M=np.stack(Q,1),np.stack(M,1);w=np.linspace(0,1,m);tn=lambda n_,m_,a=.94:(rng.normal(a,.05,n_)[:,None]*(.85+.25*np.linspace(0,1,m_))[None])[:,:,None]*np.ones(3);out=[G._ribbons('mane',Q,M,rng.uniform(.0024,.0046,n)[:,None]*(1-.4*w**2)[None],np.ones(n,int),tn(n,m),HD,(220,120),rag=.25,seed=41)]
    Qs=[];hw=[]
    for s in(-1,1):
      for (bx,by,bz,ln,bow),c in(((.054,.052,.030,.118,.018),7),((.063,.036,.046,.095,.013),5)):
        for _ in range(c):
          j=rng.normal(0,1,3)*[1,.5,1];e=rng.uniform(.86,1.06);K0=np.array([[bx,by,bz],[bx+bow*.8,by-.022,bz-.012],[bx+bow+.004,by-.022-ln*.32*e,bz-.014],[bx+bow*.6+.002,by-.022-ln*.68*e,bz-.018],[bx+bow*.1-.002,by-.022-ln*e,bz-.022]])*[s,1,1]+E+j*np.array([.0016,.0018,.0016,.0012,.0006])[:,None]
          from scipy.interpolate import CubicSpline as CS
          Qs.append(CS(np.linspace(0,1,5),K0)(np.linspace(0,1,10)));hw.append(rng.uniform(.0016,.0028))
    Q=np.stack(Qs);n_=len(Q);w=np.linspace(0,1,10);M=unit(Q-E-np.array([0,-.02,.09]));out.append(G._ribbons('strands',Q,M,np.array(hw)[:,None]*(.7+.3*sm(0,.2,w))[None]*(1-.75*w**2.5)[None],(rng.random(n_)<.5).astype(int),tn(n_,10,.92),HD,(120,160),seed=43));return out
  return g
