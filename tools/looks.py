"""modern clothes, a beard and swept-back hair for the two people you play: public-domain MakeHuman garments fitted to the body as they were
modelled, recoloured here, with hair laid on as ribbons of painted strands"""
import numpy as np,cv2,os,functools
from scipy.spatial import cKDTree
import gear as G
sm=G.sm;clip=np.clip;FINE=0# set by the Blender preview: more facets, and the paint worked out for each corner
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
def garment(name,src,pick,off,col,slot=0,rough=.8,size=(400,400),fit=None,cut=None,metal=0,relief=1.,sub=1,hem=None,clear=0):
  """one piece of a public-domain outfit. col(P,lum,u,J,K)->rgb,extra height"""
  def g(V,Vg,Nf,parts):
    import people as K
    S=np.array([-.1,.1,-.1])*np.abs(Vg[:,1]).sum()/np.abs(V[:,1]).sum()*10;P,FV,FT,UV,W,_,tx=K.wear('clothes',src,V);P=P*S;_,J=K.skeleton(Vg);E=sum(p.P.mean(0) for p in parts if p.kind=='eye')
    if pick is not None:q=comps(P,FV)[pick];k=q[FV].all(1);FV,FT=FV[k],FT[k]
    if cut:k=cut(P[FV].mean(1),J);FV,FT=FV[k],FT[k]
    if hem:# cut level, the edge laid along the line
      s_,yc=hem;yc=J[yc[0]][1]+yc[1];bd=np.abs(P[:,0])<(.245 if s_>0 else 9);k=(((P[FV][:,:,1]-yc)*s_>0)|~bd[FV]).any(1);FV,FT=FV[k],FT[k];P=P.copy();P[:,1]=np.where(bd,np.maximum(P[:,1],yc) if s_>0 else np.minimum(P[:,1],yc),P[:,1])
    for _ in range((1 if sub else 0)+FINE):P,W,UV,FV,FT=K.subdivide(P,W,UV,FV,FT)
    used=np.unique(FV);_,wd=np.unique(np.round(P,5),axis=0,return_inverse=True);wd=wd.reshape(-1);m=wd.max()+1
    import scipy.sparse as sp;e=np.concatenate([wd[FV[:,[i,(i+1)%4]]] for i in range(4)]);e=np.concatenate([e,e[:,::-1]]);A=(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(m,m)).tocsr()>0).astype(float);dg=np.maximum(np.asarray(A.sum(1)).ravel(),1)[:,None];X=np.zeros((m,3));X[wd]=P
    for k_ in(.5,-.52,.5,-.52):X=X+k_*((A@X)/dg-X)# round the facets off without shrinking it
    P=X[wd];N=K.normals(P,FV,wd);P=P+N*off
    if fit:P=fit(P.copy(),J,Vg)
    if clear:# clear of whatever is under it
      B=G.Wrap([p for p in parts if p.name in('torso','crop')],('skin','gear'));me=np.zeros((m,3));
      for _ in range(4):
        d,i=B.t.query(P,k=4);w=1/(d+2e-3)**2;w/=w.sum(1,keepdims=True);n_=unit((B.N[i]*w[...,None]).sum(1));h_=((P-(B.P[i]*w[...,None]).sum(1))*n_).sum(1);P=P+n_*(np.clip(clear-h_,0,.03)*sm(.05,.03,d[:,0])*sm(.27,.20,np.abs(P[:,0])))[:,None];X[wd]=P;X=X*.6+.4*(A@X)/dg;P=X[wd]*.5+P*.5
    P2,W2,U2,F2,vi=K.explode(P,W,FV,FT,UV);N2=K.normals(P2,F2,wd[vi]);hf=folds(tx)
    def pt(p,o,s_,P_,N_,ao,L,K):
      uv=np.stack([p.at(p.uv[:,0]),p.at(p.uv[:,1])],1);l=s_[:,0]*.3+s_[:,1]*.5+s_[:,2]*.2;h=K.sample(hf,uv)[:,0] if hf is not None else clip(.5+(l-l.mean())*.8,0,1);c,x=col(P_,l,h,L['J'],K);ao_=.42+.58*ao;return np.concatenate([(c*ao_[:,None]).clip(0,1),np.ones((len(P_),1),np.float32)],1).astype(np.float32),clip(h+x,0,1).astype(np.float32)
    q=K.Part(name,P2,F2,U2,tx,W2,slot,size,N=N2,kind='gear',rough=rough,metal=metal,paint=pt,col=np.ones(3),glow=0);q.relief=relief
    if FINE:im=cv2.imread(tx)[...,::-1].astype(np.float32)/255;a=np.clip((np.stack([1-U2[:,1],U2[:,0]],1)%1.0001*np.array(im.shape[:2])).astype(int),0,np.array(im.shape[:2])-1);l=im[a[:,0],a[:,1]]@np.array([.3,.5,.2],np.float32);q.cv=col(P2.astype(np.float32),l,np.full(len(P2),.5,np.float32),J,K)[0]
    print('     +',name,len(P2),'v');return[q]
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
      if p.name=='torso' and her:p.over=vine
      if p.name=='head' and her:p.over=makeup
      if p.name=='torso' and her:p.P=p.P-p.N*(.005*sm(J['hips'][1]+.10,J['hips'][1]+.06,p.P[:,1]))[:,None]
      if p.name=='torso':
        y=p.P[:,1];ax=np.abs(p.P[:,0]);hy=J['hips'][1];arm=p.W[:,[K.BI[b+S] for b in('sh','el','h') for S in'LR']].sum(1);hid=(y<hy+.02)|((ax>.14)&(arm>.45))|(arm>.8) if her else (y<E[1]-.30)|((ax>.11)&(y<E[1]-.19));k=~hid[p.F].all(1);p.F=p.F[k]
      if p.name=='hand':# the forearm is inside the sleeve
        w=np.minimum(np.linalg.norm(p.P-J['hL'],axis=1),np.linalg.norm(p.P-J['hR'],axis=1));e=np.minimum(np.linalg.norm(p.P-J['elL'],axis=1),np.linalg.norm(p.P-J['elR'],axis=1));p.F=p.F[~((w>.060)&(e<.24)&(p.W[:,[K.BI['hL'],K.BI['hR']]].sum(1)<.5))[p.F].all(1)]
      if p.name=='head':p.F=p.F[~(np.abs(p.P[:,0])>.17)[p.F].any(1)]# the body model counts one elbow as part of the head
      if p.name=='foot':p.F=p.F[:0+1]
    return[]
  return g
def cropped(P,J,Vg):
  for S in'LR':# sleeves that follow the arm
    a,b,c=J['sh'+S],J['el'+S],J['h'+S];sd=np.sign(a[0]);k=sm(.02,.09,(P[:,0]-a[0])*sd)
    for p0,p1 in((a,b),(b,c)):
      t=((P-p0)@(p1-p0))/((p1-p0)@(p1-p0));on=k*((t>=0)|(p0 is a))*((t<1)|(p1 is c));q=p0+(p1-p0)*t[:,None];P=P-(P-q)*(.20*on)[:,None]
  w=sm(.24,.02,P[:,1]-(J['hips'][1]+.13))*(np.abs(P[:,0])<.20);zc=J['spine'][2];P[:,0]*=1-.13*w;P[:,2]=zc+(P[:,2]-zc)*(1-.10*w)
  ax=np.abs(P[:,0]);P[:,0]-=np.sign(P[:,0])*.022*sm(.10,.17,ax)*sm(.42,.26,ax);return P
def eased(P,J,Vg):
  ax=np.abs(P[:,0]);P[:,0]-=np.sign(P[:,0])*.012*sm(.14,.25,ax)*sm(.52,.36,ax);return P
def plunge(d=.045):
  """a lower, softer neckline on a top"""
  def f(P,J,Vg):
    top=J['shL'][1];x=np.abs(P[:,0]);vy=top-.040-d+1.05*np.sqrt(x*x+.0009)-.030;fr=P[:,2]<J['shL'][2]-.02;hi=fr&(P[:,1]>vy)&(x<.085);P[hi,1]=vy[hi]+(P[hi,1]-vy[hi])*.12;return P
  return f
def vine(P,c,L,K):
  """a vine in dark green ink, out of the waistband and up over the ribs, and a small one below the collarbone"""
  J=L['J'];x,y,z=P.T;hy=J['hips'][1];m=np.zeros(len(P),np.float32);front=sm(J['shL'][2]+.05,J['shL'][2]+.01,z)
  def run(x0,y0,H,a,lam,sl,step,sz,flip):
    t=y-y0;cx=x0+sl*t+a*np.sin(t/lam*6.283);on=sm(-.002,.004,t)*sm(H,H-.012,t);d=np.abs(x-cx)/np.sqrt(1+(sl+a*6.283/lam*np.cos(t/lam*6.283))**2);q=sm(.0017,.0009,d)*on
    for i in range(int(H/step)):
      ty=(i+.6)*step;cy=y0+ty;c0=x0+sl*ty+a*np.sin(ty/lam*6.283);s=(1 if i%2 else -1)*flip;k=sz*(1-.35*i*step/H);u=np.array([s*.80,.60]);r=np.stack([x-c0,y-cy],1);l=r@u/k;v=(r@np.array([-u[1]*s,u[0]*s]))/k;w=.30*np.sqrt(np.clip(np.sin(np.clip(l,0,1)*np.pi),0,1))*(1-.35*np.clip(l,0,1));e=np.abs(v)-w;leaf=sm(.05,-.02,e)*((l>0)&(l<1));vein=sm(.045,.015,np.abs(v))*((l>.08)&(l<.85));q=np.maximum(q,leaf*(1-.75*vein))
    return q
  m=np.maximum(np.maximum(run(-.062,hy+.030,.26,.013,.115,-.10,.0165,.030,1),run(-.085,hy+.040,.10,.008,.09,.42,.015,.020,-1)),run(.050,J['shL'][1]-.040,.052,.004,.05,.55,.012,.015,1))*front;ink=np.array([.055,.105,.070],np.float32);o=c.copy();o[:,:3]=c[:,:3]*(1-.86*m)[:,None]+ink*(.86*m)[:,None];return o
def makeup(P,c,L,K):
  o=c.copy()
  for e in(L['eyeL'],L['eyeR']):
    s=np.sign(e[0]);dx=(P[:,0]-e[0])*s;dy=P[:,1]-e[1];lid=np.exp(-((dy-.0065-.10*np.clip(dx,0,1))/.0068)**2-((dx-.004)/.021)**2)*(P[:,2]<e[2]+.02);o[:,:3]=o[:,:3]*(1-.50*lid)[:,None]+np.array([.20,.105,.060],np.float32)*(.50*lid)[:,None];wing=np.exp(-((dy-.0015-.30*np.clip(dx-.012,0,1))/.0017)**2)*sm(-.014,.004,dx)*sm(.026,.018,dx);o[:,:3]*=(1-.80*wing)[:,None]
    ck=np.exp(-((dy+.036)/.014)**2-((dx-.014)/.018)**2);o[:,:3]=o[:,:3]*(1-.16*ck)[:,None]+np.array([.55,.20,.13],np.float32)*(.16*ck)[:,None]
  M=L['mouth'];r=P-M;lp=np.exp(-((r[:,1])/.0085)**4-(r[:,0]/.026)**4)*(P[:,2]<M[2]+.03)*sm(.02,.12,o[:,0]-o[:,1]);o[:,:3]=o[:,:3]*(1-.62*lp)[:,None]+np.array([.43,.125,.095],np.float32)*(.62*lp)[:,None];return o
def belt(c='#3a2416',gc='#c9993f'):
  """a leather belt that follows the waistband, with a gold leaf for a buckle"""
  def g(V,Vg,Nf,parts):
    C=G.ctx(V,Vg,Nf,parts);j=[p for p in parts if p.name=='jeans'][0];P=j.P;zc=C['J']['hips'][2];th=lambda p:np.arctan2(p[:,0],-(p[:,2]-zc));b=np.linspace(-np.pi,np.pi,25);k=np.digitize(th(P),b);tp=np.array([np.percentile(P[k==i][:,1],98) if (k==i).sum()>3 else np.nan for i in range(1,25)]);tp=np.where(np.isnan(tp),np.nanmean(tp),tp);tp=(np.roll(tp,1)+tp*2+np.roll(tp,-1))/4;tp=.6*tp+.4*tp.mean();cb=(b[1:]+b[:-1])/2;yt=lambda p:np.interp(th(p),np.r_[cb[-1]-2*np.pi,cb,cb[0]+2*np.pi],np.r_[tp[-1],tp,tp[0]])-.010;up=P[:,1]>yt(P)+.012;j.P=P=P.copy();P[up,1]=yt(P[up])+.012;W=G.Wrap([j],('gear',));sk=G.Wrap([p for p in parts if p.name=='torso']);D=lambda p:np.minimum(W(p),sk(p));lo,hi=P[P[:,1]>tp.min()-.03].min(0)-.02,P.max(0)+.03;lo[1]=tp.min()-.05
    f=lambda p:np.maximum(np.maximum(D(p)-.0075,-(D(p)-.0005)),np.abs(p[:,1]-yt(p))-.0165);y0=yt(np.array([[0,0,zc-.2]]))[0];z0=P[(np.abs(P[:,0])<.03)&(np.abs(P[:,1]-y0)<.03)][:,2].min()-.010
    def lf(p):r=p-[0,y0,z0];l=(r[:,0]+.030)/.060;w=.0175*np.sqrt(np.clip(np.sin(np.clip(l,0,1)*np.pi),0,1))*(1.12-.45*np.clip(l,0,1));return np.maximum(np.maximum(np.abs(r[:,1])-w,np.abs(r[:,2]+.10*np.abs(r[:,1])-1.2*r[:,0]**2)-.003),np.abs(l-.5)*.060-.030)
    return[G.part('belt',f,lo,hi,.0048,1700,c,C,(420,60),rough=.55),G.part('buckle',lf,np.array([-.036,y0-.024,z0-.012]),np.array([.036,y0+.024,z0+.014]),.0017,900,gc,C,(90,70),bone='hips',rough=.26,metal=.95,mats=lambda P,N,K,L:((K.hx(gc)*(.70+.40*(np.abs((P[:,0])*420+np.abs(P[:,1]-y0)*380)%1>.28))[:,None]).astype(np.float32),np.full(len(P),.5,np.float32)))]
  return g
def gold(c='#c9993f'):
  """a fine chain with a leaf on it, a shorter one above, and hoops"""
  def g(V,Vg,Nf,parts):
    C=G.ctx(V,Vg,Nf,parts);J=C['J'];sk=G.Wrap([p for p in parts if p.name in('torso','head')]);out=[];top=J['shL'][1]
    for w,dp,r,n in((.060,.105,.0013,70),(.052,.052,.0011,54)):
      u=np.linspace(-1,1,n);X=w*np.sin(u*np.pi/2);Y=top+.030-dp*(1-np.abs(u)**2.2);A=np.stack([G._front(C,sk,x,y,.0042) for x,y in zip(X,Y)]);T=cKDTree(A);f=lambda p,T=T,r=r:T.query(p)[0]-r*1.55;out.append(G.part('chain%d'%n,f,A.min(0)-.006,A.max(0)+.006,.0021,900,c,C,(60,60),rough=.25,metal=.95))
      if dp>.1:
        q=A[n//2]-np.array([0,.019,.002])
        def lf(p,q=q):r=p-q;l=(r[:,1]+.017)/.034;w_=.0088*np.sqrt(np.clip(np.sin(np.clip(l,0,1)*np.pi),0,1))*(1.15-.5*np.clip(l,0,1));return np.maximum(np.maximum(np.abs(r[:,0])-w_,np.abs(r[:,2]+.10*np.abs(r[:,0]))-.0014),np.abs(l-.5)*.034-.017)
        out.append(G.part('leaf',lf,q-[.014,.022,.008],q+[.014,.022,.008],.0013,700,c,C,(60,60),rough=.24,metal=.95,mats=lambda P,N,K,L,q=q:((K.hx(c)*(.75+.35*(np.abs((P[:,1]-q[1])*900+np.abs(P[:,0])*700)%1>.3))[:,None]).astype(np.float32),np.full(len(P),.5,np.float32))))
    h=[p for p in parts if p.name=='head'][0];E=np.mean([p.P.mean(0) for p in parts if p.kind=='eye'],0)
    for s in(-1,1):
      r=h.P-E;k=(r[:,0]*s>.060)&(r[:,1]<.0)&(r[:,1]>-.05)&(r[:,2]>.05)&(r[:,2]<.125);q=h.P[k];q=q[np.abs(q[:,0])>np.percentile(np.abs(q[:,0]),70)];lob=q[q[:,1].argmin()]+np.array([s*.002,-.0155,0]);f=lambda p,l=lob:(lambda r:np.hypot(np.hypot(r[:,1],r[:,2])-.0165,r[:,0])-.0013)(p-l);out.append(G.part('hoop',f,lob-.021,lob+.021,.0018,700,c,C,(50,50),bone='head',rough=.22,metal=.95))
    return out
  return g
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
    rng=np.random.default_rng(seed);h=[p for p in parts if p.kind=='hair'][0];E,above,_=_head(parts,V,Vg,'ponytail01');r=h.P-E;hd=sm(-.06,-.02,r[:,1])*sm(.175,.150,r[:,2]);fr=sm(.085,.02,r[:,2])*sm(.02,.05,r[:,1]);P=h.P.copy();P[:,1]-=.012*fr;P[:,2]-=.005*fr;q,_=above(P,0);d=np.linalg.norm(P-q,axis=1)*np.sign(((P-q)*h.N).sum(1));want=.0030+.010*sm(.02,.09,r[:,2])*sm(.03,.08,r[:,1])+.0125*sm(.060,.098,r[:,1])*sm(.115,.045,r[:,2])+.0045*sm(.045,.065,np.abs(r[:,0]))*sm(.015,.05,r[:,1]);u,_=above(P,np.maximum(d,want));k=(sm(.035,.02,d)*hd)[:,None];h.P=P*(1-k)+u*k
    import people as K
    _,J=K.skeleton(Vg);b=(sm(J['head'][1]+.06,J['head'][1]-.1,h.P[:,1])*.8)[:,None];h.W=h.W*(1-b);h.W[:,K.BI['hair']]+=b[:,0];h.kind='lock';h.metal=1;h.rough=.6;h.relief=.6
    def pt(p,o,c,P_,N_,ao,L,K):
      l=c[:,:3]@np.array([.3,.5,.2],np.float32);ls=p.soft[:,:3]@np.array([.3,.5,.2],np.float32);d_=clip(l/np.maximum(ls,.02)-1,-.6,.8);y=P_[:,1]-L['eyeL'][1];v=(.72+.42*d_+.16*sm(.02,-.16,y)+.10*sm(.05,.09,y))*(.62+.38*ao);return np.concatenate([np.repeat(v[:,None],3,1).clip(0,1),c[:,3:]],1).astype(np.float32),clip(.5+.7*d_,0,1).astype(np.float32)
    h.paint=pt
    # soft edge
    _,_,pick=_head(parts,V,Vg,'ponytail01');tc=cKDTree(h.P);n=260;m=5;r,o=pick(rng,n,lambda r,_:(lambda d:sm(.0035,.006,d)*sm(.0150,.0095,d))(tc.query(r+E)[0])*(r[:,2]<.085)*(r[:,1]>-.005));L=rng.uniform(.022,.046,n);p=r-o*.001;Q=[p];M=[o]
    for i in range(1,m):f=np.stack([.05*np.sign(p[:,0]),.55-1.*sm(.03,.12,p[:,2]-E[2]),np.ones(n)],1)+rng.normal(0,.06,(n,3));p=p+unit(f)*(L/(m-1))[:,None];p,nn=above(p,.0034+.0035*np.minimum(i/2,1));Q.append(p);M.append(nn)
    Q,M=np.stack(Q,1),np.stack(M,1);w=np.linspace(0,1,m);tn=lambda n_,m_,a=1.16:(rng.normal(a,.05,n_)[:,None]*(.85+.25*np.linspace(0,1,m_))[None])[:,:,None]*np.ones(3);out=[G._ribbons('mane',Q,M,rng.uniform(.0024,.0046,n)[:,None]*(1-.4*w**2)[None],np.ones(n,int),tn(n,m),HD,(220,120),rag=.25,seed=41)]
    from scipy.interpolate import CubicSpline as CS
    Qs=[];hw=[]
    for s in(-1,1):
      for (bx,by,bz,ln,bow),c in(((.053,.056,.034,.175,.026),24),((.044,.068,.022,.118,.036),13)):
        ph=rng.uniform(0,6)
        for _ in range(c):
          j=rng.normal(0,1,3)*[1,.5,1];e=rng.uniform(.80,1.06);v=np.linspace(0,1,7);K0=np.stack([bx+bow*np.sin(np.minimum(v*2.2,1)*1.57)*(1-.75*np.clip(v-.45,0,1)**1.2/.55**1.2)+.0045*np.sin(v*8.5+ph)*v,by-ln*e*v-.006*v**2,bz-.018*np.sin(v*1.9)+.004*np.cos(v*8.5+ph)*v],1)*[s,1,1]+E+j*(.0021-.0008*v)[:,None];Qs.append(CS(v,K0)(np.linspace(0,1,12)));hw.append(rng.uniform(.0024,.0036))
    Q=np.stack(Qs);n_=len(Q);w=np.linspace(0,1,12);M=unit(Q-E-np.array([0,-.02,.09]));out.append(G._ribbons('strands',Q,M,np.array(hw)[:,None]*(.7+.3*sm(0,.2,w))[None]*(1-.75*w**2.5)[None],(rng.random(n_)<.35).astype(int),tn(n_,12,1.22),HD,(160,220),rag=.12,seed=43))
    # the tail
    r=h.P-E;tl=sm(.180,.200,r[:,2]);b0=h.P[(r[:,2]>.178)&(r[:,2]<.200)].mean(0) if ((r[:,2]>.178)&(r[:,2]<.200)).any() else E+[0,.02,.19];lo_=h.P[tl>.5];y0,y1=lo_[:,1].max(),lo_[:,1].min();nT=64;m=12;v=np.linspace(0,1,m);bx=[lo_[np.abs(lo_[:,1]-(y0+(y1-y0)*q))<.02].mean(0) for q in v];ax_=np.stack(bx);ax_[0]=b0;Qs=[]
    for i in range(nT):a=i*2.39996;rr=np.sqrt((i+.5)/nT);ph=np.round(a)*1.3;wd=(.010+.024*np.sin(np.clip(v*1.15+.08,0,1)*np.pi)**.8)*rr;L_=rng.uniform(.95,1.22);q=CS(v,ax_)(np.clip(v*min(L_,1),0,1));q[:,1]-=np.maximum(L_-1,0)*(y0-y1)*v**2;q=q+np.stack([np.cos(a)*wd,0*v,np.sin(a)*wd*.8+.006*v],1)+np.stack([np.sin(v*9+ph),0*v,np.cos(v*9+ph)],1)*(.0075*v)[:,None];Qs.append(q)
    Q=np.stack(Qs);cn=np.repeat(CS(v,ax_)(v)[None],nT,0);M=unit(Q-cn+np.array([0,.004,.004]));wt=lambda P:(lambda w_,k:(w_.__setitem__((slice(None),K.BI['head']),1-k),w_.__setitem__((slice(None),K.BI['hair']),k),w_)[2])(np.zeros((len(P),17)),sm(J['head'][1]+.07,J['head'][1]-.06,P[:,1])*.85);out.append(G._ribbons('tail',Q,M,rng.uniform(.0075,.0115,nT)[:,None]*(.55+.45*sm(0,.15,v))[None]*(1-.6*v**2.5)[None],(rng.random(nT)<.25).astype(int),tn(nT,m,1.18)*(1+.10*v)[None,:,None],wt,(300,420),seed=47));return out
  return g

# ---------------------------------------------------------------- the bosses' tailoring
def suit(cloth,shirt,tie,tie2=None):
  """a two-piece suit: the library paints shirt, tie and cloth in one sheet, told apart by how bright they are. cloth(P,n,K)->rgb"""
  def c(P,l,h,J,K):
    n=K.fbm(P,40,4,0,341);q=cloth(P,n,K)*(.70+.35*h+.22*(n-.5))[:,None];col=(P[:,1]>J['hips'][1])&(np.abs(P[:,0])<.17)&(P[:,2]<J['shL'][2]);sh=sm(.55,.66,l);t=sm(.27,.33,l)*(1-sh)*col;u=K.hx(tie)*np.ones((len(P),1),np.float32)
    if tie2:u=K.mix(u,K.hx(tie2)*np.ones((len(P),1),np.float32),sm(-.2,.2,np.sin((P[:,1]+P[:,0]*.8)*210)))
    q=K.mix(q.astype(np.float32),u.astype(np.float32),t.astype(np.float32));return K.mix(q,(K.hx(shirt)*(.85+.25*h)[:,None]).astype(np.float32),sh.astype(np.float32)),(n-.5)*.14
  return c
velvet=lambda a,b:lambda P,n,K:K.mix(K.hx(a)*np.ones((len(P),1),np.float32),K.hx(b)*np.ones((len(P),1),np.float32),K.fbm(P,11,4,0,342))
def plaid(P,n,K):
  u=P[:,0]+P[:,2]*.6;v=P[:,1];b=lambda x,f,w,o=0:sm(w,w*.6,np.abs(((x*f+o)%1)-.5));q=K.hx('#c98f1e')*np.ones((len(P),1),np.float32);q=K.mix(q,K.hx('#5e2f14')*np.ones((len(P),1),np.float32),(np.maximum(b(u,11,.20),b(v,11,.20))*.45+b(u,11,.20)*b(v,11,.20)*.35).astype(np.float32));q=K.mix(q,K.hx('#0e6f6b')*np.ones((len(P),1),np.float32),(np.maximum(b(u,11,.035,.5),b(v,11,.035,.5))*.9).astype(np.float32));return q
def pinstripe(a,b):return lambda P,n,K:K.mix(K.hx(a)*np.ones((len(P),1),np.float32),K.hx(b)*np.ones((len(P),1),np.float32),(.55*sm(.06,.03,np.abs(((P[:,0]*1.+P[:,2]*.35)*34%1)-.5))).astype(np.float32))
def sequin(c0,c1):
  def c(P,l,h,J,K):
    q=P*np.array([1,1.12,1]);cd,i=K.cells(q,130,351);n=(np.sin(np.floor(q[:,0]*130)*12.9+np.floor(q[:,1]*130)*78.2+np.floor(q[:,2]*130)*37.7)*43758.5)%1;v=K.mix(K.hx(c0)*np.ones((len(P),1),np.float32),K.hx(c1)*np.ones((len(P),1),np.float32),(n**3).astype(np.float32));return (v*(.62+.45*h+.35*(n-.4))[:,None]).astype(np.float32),(n-.5)*.30-.12*sm(.004,.0,cd*0+np.abs(((q[:,1]*130)%1)-.0)*.01)
  return c
def links(x=.185,drop=.205,c='#d9a03c',n=46,R=.0115,r=.0042,med=None):
  """a chunky chain round the neck, over whatever is worn"""
  def g(V,Vg,Nf,parts):
    import people as K
    _,J=K.skeleton(Vg);E=np.mean([p.P.mean(0) for p in parts if p.kind=='eye'],0);top=J['shL'][1];w=G.Wrap([p for p in parts if p.name in('jacket','shirt','collar','suit')],('gear',));P=[];N=[];F=[];o=0;a,b=10,6;s=(1+2*FINE*0)
    f=w.P;fr=f[f[:,2]<J['shL'][2]]
    for i in range(n):
      u=(i/(n-1)-.5)*2;px=x*np.sin(u*1.45);py=top+.055-drop*(1-abs(u)**2);k=(np.abs(fr[:,0]-px)<.03)&(np.abs(fr[:,1]-py)<.03);pz=(np.percentile(fr[k][:,2],4) if k.sum()>3 else E[2]-.12+.10*abs(u))-.010;P0=np.array([px,py,pz])
      if i and len(P)>0:pz=.5*pz+.5*lz;P0[2]=pz
      lz=pz;t=np.array([np.cos(u*1.45)*x,2*drop*u,0]);t/=np.linalg.norm(t)+1e-9;up=np.array([0,0,-1.]) if i%2 else np.cross(t,[0,0,-1.]);sd=np.cross(up,t);A=np.repeat(np.arange(a),b)/a*6.2832;B=np.tile(np.arange(b),a)/b*6.2832;d=t*np.cos(A)[:,None]*1.25+sd*np.sin(A)[:,None];q=P0+d*R+(unit(d)*np.cos(B)[:,None]+up*np.sin(B)[:,None])*r;P.append(q);N.append(unit(d)*np.cos(B)[:,None]+up*np.sin(B)[:,None]);F+=[[o+i_*b+j,o+((i_+1)%a)*b+j,o+((i_+1)%a)*b+(j+1)%b] for i_ in range(a) for j in range(b)]+[[o+i_*b+j,o+((i_+1)%a)*b+(j+1)%b,o+i_*b+(j+1)%b] for i_ in range(a) for j in range(b)];o+=a*b
    P=np.concatenate(P);N=np.concatenate(N);F=np.array(F);fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);F=F if (fn*N[F[:,0]]).sum()>0 else F[:,::-1];return[solidpart('chainlinks',P,N,F,np.repeat(np.clip(np.array([K.hx(c)])*(1. if FINE else 1.3),0,1),len(P),0),.22,.95,'chest')]
  return g
def solidpart(name,P,N,F,C,rough,metal,bone,size=(60,60),uv=None,slot=0,grain=.10):
  """a mesh with a colour for each corner, as a part"""
  import people as K
  W=np.zeros((len(P),17));bone=4 if bone=='jaw' else K.BI[bone];W[:,bone]=1
  if uv is None:q_=P[:,:2]-P[:,:2].min(0);uv=.02+.96*q_/(q_.max()+1e-9)
  def pt(p,o,s_,P_,N_,ao,L,K):c=np.stack([p.at(C[:,j].astype(np.float32)) for j in range(3)],1);n=K.fbm(P_,70,3,0,361);return np.concatenate([(c*(1-grain+2*grain*n)[:,None]*(.5+.5*ao)[:,None]).clip(0,1),np.ones((len(P_),1),np.float32)],1).astype(np.float32),(.5+3*grain*(n-.5)).astype(np.float32)
  q=K.Part(name,P,np.asarray(F).astype(int),uv,None,W,slot,size,N=N,kind='gear',rough=rough,metal=metal,paint=pt,col=np.ones(3),glow=0);q.cv=C;return q

def fringe(n=170,seed=15):
  """fine loose hairs along the edge of a library haircut, so that it does not stop in a line"""
  def g(V,Vg,Nf,parts):
    rng=np.random.default_rng(seed);h=[p for p in parts if p.kind=='hair'][0];E,above,pick=_head(parts,V,Vg,'short04');tc=cKDTree(h.P);r,o=pick(rng,n,lambda r,_:(lambda d:sm(.003,.006,d)*sm(.016,.010,d))(tc.query(r+E)[0])*(r[:,1]>.0)*(r[:,2]<.09));L=rng.uniform(.016,.040,n);p=r+o*.001;Q=[p];M=[o]
    for i in range(1,3):f=np.stack([.35*np.sign(p[:,0])+rng.normal(0,.3,n),.15+rng.normal(0,.4,n),.8+0*L],1);p=p+unit(f)*(L/2)[:,None];p,nn=above(p,.004+.004*i);Q.append(p);M.append(nn)
    return[G._ribbons('hairline',np.stack(Q,1),np.stack(M,1),rng.uniform(.0030,.0055,n)[:,None]*np.array([.8,1,.5])[None],np.ones(n,int),(rng.normal(.55,.08,n)[:,None]*np.array([.8,1,1.1])[None])[:,:,None]*np.ones(3),HD,(160,70),rag=.3,seed=77)]
  return g
