#!/usr/bin/env python3
"""Builds the realistic human characters in src/people.json.

The bodies, faces, clothes, hair and skins come from MakeHuman's system assets, which its authors released as CC0
(https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html). Only names on that list are allowed.
Everything else (shaping, rot, wounds, blood, gear, texture baking, fitting to the game's skeleton) happens here.

  git clone --depth 1 https://github.com/makehumancommunity/makehuman   -> MH=<that folder>/makehuman/data
  npm pack makehuman-data, unpacked                                      -> MD=<that folder>/public/data
  python3 tools/people.py [names...]      needs numpy scipy opencv bpy trimesh embreex pillow, node with meshoptimizer and ktx2-encoder (MO=<folder>)
"""
import base64,ctypes,io,json,os,subprocess,sys,zlib
import numpy as np,cv2
from scipy.spatial import cKDTree
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'../src/people.json')
MH=os.environ.get('MH','/home/claude/makehumancommunity/makehuman/makehuman/data');MD=os.environ.get('MD','/tmp/mh/d/package/public/data');MO=os.environ.get('MO','/tmp/mo')
CC0=set('''fedora fedora_cocked female_casualsuit01 female_casualsuit02 female_elegantsuit01 female_sportsuit01 male_casualsuit01 male_casualsuit02 male_casualsuit03
 male_casualsuit04 male_casualsuit05 male_casualsuit06 male_elegantsuit01 male_worksuit01 shoes01 shoes02 shoes03 shoes04 shoes05 shoes06 afro01 bob01 bob02 Braid01 long01
 ponytail01 short01 short02 short03 short04 Teeth_Base Low-Poly'''.split())|{f'eyebrow{i:03d}' for i in range(1,13)}|{f'eyelashes0{i}' for i in range(1,5)}
LOGO={'male_casualsuit02','male_casualsuit04','male_casualsuit06','female_casualsuit01','female_casualsuit02','female_sportsuit01'}
SO='/tmp/people.so'
if not os.path.exists(SO):subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-shared','-fPIC',HERE+'/people.c','-o',SO,'-lm'])
C=ctypes.CDLL(SO);_f=lambda a:a.ctypes.data_as(ctypes.c_void_p);F=ctypes.c_float
def fbm(P,s,oct=4,ridge=0,seed=1):
  s=(s,)*3 if np.isscalar(s) else s;P=np.ascontiguousarray(P,np.float32);o=np.empty(len(P),np.float32);C.fbm(len(P),_f(P),F(s[0]),F(s[1]),F(s[2]),oct,ridge,seed,_f(o));return o
def cells(P,f,seed=1):P=np.ascontiguousarray(P,np.float32);a=np.empty(len(P),np.float32);b=a.copy();C.cells(len(P),_f(P),F(f),seed,_f(a),_f(b));return a,b
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def mix(a,b,t):
  t=np.asarray(t,np.float32);return a+(b-a)*(t[...,None] if t.ndim==1 and (np.ndim(a)==2 or np.ndim(b)==2 or np.shape(a)==(3,)) else t)
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)],np.float32)
nz=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
# ---------------------------------------------------------------- MakeHuman data
BV=[];BT=[];BF=[];BFT=[];BG=[];g=''
for l in open(MH+'/3dobjs/base.obj'):
  s=l.split()
  if not s:continue
  if s[0]=='v':BV.append([float(x) for x in s[1:4]])
  elif s[0]=='vt':BT.append([float(x) for x in s[1:3]])
  elif s[0]=='g':g=s[1]
  elif s[0]=='f':q=[p.split('/') for p in s[1:]];BF.append([int(a[0])-1 for a in q]);BFT.append([int(a[1])-1 for a in q]);BG.append(g)
BV=np.array(BV);BT=np.array(BT);BF=np.array(BF);BFT=np.array(BFT);BG=np.array(BG)
SK=json.load(open(MH+'/rigs/default.mhskel'));MW=json.load(open(MH+'/rigs/default_weights.mhw'))['weights']
_T={}
def target(n):
  if n not in _T:
    I=[];D=[]
    for l in open(f'{MH}/targets/{n}.target'):
      if l[0]=='#' or not l.strip():continue
      a=l.split();I.append(int(a[0]));D.append([float(x) for x in a[1:4]])
    _T[n]=(np.array(I,int),np.array(D).reshape(-1,3))
  return _T[n]
def body(o):
  V=BV.copy()
  def ap(n,w):
    if abs(w)>1e-4:
      try:I,D=target(n)
      except FileNotFoundError:
        if 'macro' in n:return
        raise
      V[I]+=D*w
  g,a,m,w,h=o.get('g',1),o.get('age',.5),o.get('mus',.5),o.get('wt',.5),o.get('ht',.5)
  G={'male':g,'female':1-g};A={'young':min(1,2-2*a),'old':max(0,2*a-1)};tri=lambda x:{'min':max(0,1-2*x),'average':1-abs(2*x-1),'max':max(0,2*x-1)}
  E=o.get('eth',{'caucasian':1})
  for gn,gw in G.items():
    for an,aw in A.items():
      for e,ew in E.items():ap(f'macrodetails/{e}-{gn}-{an}',ew*gw*aw)
      for mn,mw in tri(m).items():
        for wn,ww in tri(w).items():
          f=gw*aw*mw*ww;ap(f'macrodetails/universal-{gn}-{an}-{mn}muscle-{wn}weight',f)
          for hn,hw in(('max',max(0,2*h-1)),('min',max(0,1-2*h))):ap(f'macrodetails/height/{gn}-{an}-{mn}muscle-{wn}weight-{hn}height',f*hw)
          ap(f'macrodetails/proportions/{gn}-{an}-{mn}muscle-{wn}weight-idealproportions',f*o.get('ideal',0))
  for n,w in o.get('t',{}).items():
    if n[0]=='*':ap(n.replace('*','l-',1) if '/' not in n else n[1:].replace('/','/l-',1),w);ap(n[1:].replace('/','/r-',1),w)
    elif n[0]=='~':
      for s in('left','right'):ap('expression/units/caucasian/'+n[1:].replace('#',s),w)
    else:ap(n,w)
  return V
JV={k:np.array(v) for k,v in SK['joints'].items()}
def joint(V,b,e='head'):return V[JV[SK['bones'][b][e]]].mean(0)
def rot(ax,t):
  x,y,z=ax/np.linalg.norm(ax);c,s=np.cos(t),np.sin(t);k=1-c;return np.array([[c+x*x*k,x*y*k-z*s,x*z*k+y*s],[y*x*k+z*s,c+y*y*k,y*z*k-x*s],[z*x*k-y*s,z*y*k+x*s,c+z*z*k]])
FJ={}# where each finger joint ended up
def fingers(V,curl):
  """bend the fingers before the hand is fitted to the game's single hand bone"""
  tot=np.zeros((len(V),3));acc=np.zeros(len(V));FJ.clear()
  for S in'LR':
    c=curl.get(S,curl.get('',[.3]*5));w=joint(V,'wrist.'+S);i=joint(V,'finger2-1.'+S);p=joint(V,'finger5-1.'+S);m=joint(V,'finger3-1.'+S);N=np.cross(i-w,p-w);N/=np.linalg.norm(N)
    # the palm is the side the relaxed fingers already lean toward
    if N@(joint(V,'finger3-3.'+S,'tail')-m-(m-w)/np.linalg.norm(m-w)*np.linalg.norm(joint(V,'finger3-3.'+S,'tail')-m))<0:N=-N
    for f in range(1,6):
      M=np.eye(4);ang=c[f-1] if len(c)>=5 else c[0]
      for k in(1,2,3):
        b=f'finger{f}-{k}.{S}';h=joint(V,b);t=joint(V,b,'tail');d=(t-h)/np.linalg.norm(t-h)
        ax=np.cross(d,N if f>1 else nz((m-h)*.8+N*.7));R=np.eye(4);R[:3,:3]=rot(ax,ang[k-1] if np.ndim(ang) else ang*(1,1.15,.8)[k-1]*(1 if f>1 else .55));T=np.eye(4);T[:3,3]=h;Ti=np.eye(4);Ti[:3,3]=-h;M=M@T@R@Ti
        FJ[b]=M[:3,:3]@h+M[:3,3];FJ[b+'>']=M[:3,:3]@t+M[:3,3]
        ij=np.array([[int(a),b_] for a,b_ in MW.get(b,[])])
        if len(ij):
          I=ij[:,0].astype(int);W=ij[:,1];Q=(M[:3,:3]@V[I].T).T+M[:3,3];tot[I]+=(Q-V[I])*W[:,None];acc[I]+=W
  return V+tot
# ---------------------------------------------------------------- the game's 17 bones
BN='hips spine chest head hair shL elL hL shR elR hR thL knL ftL thR knR ftR'.split();BI={n:i for i,n in enumerate(BN)}
def owner(b):
  s=b[-1] if b[-2:] in('.L','.R') else '';n=b.split('.')[0]
  if n in('root','spine05') or n=='pelvis':return[('hips',1)]
  if n=='spine04':return[('hips',.35),('spine',.65)]
  if n=='spine03':return[('spine',.8),('chest',.2)]
  if n in('spine02','spine01','clavicle','breast'):return[('chest',1)]
  if n=='shoulder01':return[('chest',.55),('sh'+s,.45)]
  if n.startswith('upperarm'):return[('sh'+s,1)]
  if n.startswith('lowerarm'):return[('el'+s,1)]
  if n in('wrist',) or n.startswith(('metacarpal','finger')):return[('h'+s,1)]
  if n.startswith('upperleg'):return[('th'+s,1)]
  if n.startswith('lowerleg'):return[('kn'+s,1)]
  if n.startswith(('foot','toe')):return[('ft'+s,1)]
  if n=='neck01':return[('chest',.75),('head',.25)]
  if n=='neck02':return[('chest',.35),('head',.65)]
  return[('head',1)]
BW=np.zeros((len(BV),17))
for b,l in MW.items():
  for o_,k in owner(b):
    for i,w in l:BW[int(i),BI[o_]]+=w*k
BW/=np.maximum(BW.sum(1,keepdims=True),1e-9)
def skeleton(V):
  """V in game space. Joint places come from the body, so long arms get long bones"""
  J=lambda b,e='head':V[JV[SK['bones'][b][e]]].mean(0)
  thL,thR=J('upperleg01.L'),J('upperleg01.R');hip=(thL+thR)/2;hip[0]=0;hip=hip+[0,.05,0];nk=J('neck02');nk[0]=0;shL,shR=J('upperarm01.L'),J('upperarm01.R')
  sp=hip+(nk-hip)*np.array([0,.17,.4]);ch=hip+(nk-hip)*np.array([0,.51,.8]);W={'hips':hip,'spine':sp,'chest':ch,'head':nk,'hair':nk+[0,.12,.03],'shL':shL,'shR':shR}
  for S in'LR':W['el'+S]=J('lowerarm01.'+S);W['h'+S]=J('wrist.'+S);W['th'+S]=J('upperleg01.'+S);W['kn'+S]=J('lowerleg01.'+S);W['ft'+S]=J('foot.'+S)
  par={'hips':None,'spine':'hips','chest':'spine','head':'chest','hair':'head'}
  for S in'LR':par.update({'sh'+S:'chest','el'+S:'sh'+S,'h'+S:'el'+S,'th'+S:'hips','kn'+S:'th'+S,'ft'+S:'kn'+S})
  R={n:np.eye(3) for n in BN};kid={}
  for S in'LR':kid.update({'sh'+S:'el'+S,'el'+S:'h'+S,'th'+S:'kn'+S,'kn'+S:'ft'+S})
  for n in BN:
    if n in kid:# swing straight-down onto the limb, with no twist
      d=nz(W[kid[n]]-W[n]);a=np.array([0,-1.,0]);v=np.cross(a,d);c=a@d;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);R[n]=np.eye(3)+K+K@K/(1+c)
    elif n[0]=='h' and n[-1] in'LR':R[n]=R['el'+n[-1]]
  out=[]
  for n in BN:
    p=par[n];o=W[n] if p is None else R[p].T@(W[n]-W[p]);L=R[n] if p is None else R[p].T@R[n]
    y=np.arcsin(np.clip(L[0,2],-1,1));x=np.arctan2(-L[1,2],L[2,2]);z=np.arctan2(-L[0,1],L[0,0]);out.append([n,p,[round(float(q),5) for q in o],[round(float(q),5) for q in(x,y,z)]])
  return out,W
# ---------------------------------------------------------------- parts
class Part:
  def __init__(s,name,P,FV,UV,tex,W,slot,size,**k):s.name=name;s.P=P;s.F=FV;s.uv=UV;s.tex=tex;s.W=W;s.slot=slot;s.size=size;s.__dict__.update(rough=.6,metal=0,flat=0);s.__dict__.update(k)
def tris(F):return np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]])
def wear(kind,name,V):
  assert name in CC0,name+' is not on the CC0 list'
  d=json.load(open(f'{MD}/proxies/{kind}/{name}/{name}.json'));R=np.array(d['ref_vIdxs']);w=np.array(d['weights']);off=np.array(d['offsets']);P=(V[R]*w[:,:,None]).sum(1)+off
  W=(BW[R]*np.abs(w[:,:,None])).sum(1);W/=np.maximum(W.sum(1,keepdims=True),1e-9);f=np.array(d['faces']).reshape(-1,10);UV=np.array(d['uvs'][0]).reshape(-1,2);dv=d['metadata'].get('deleteVerts')
  return P,f[:,1:5],f[:,6:10],UV,W,(np.array(dv,bool) if dv else np.zeros(len(BV),bool)),f'{MD}/proxies/{kind}/{name}/'+(d['materials'][0].get('mapDiffuse') or '')
def explode(P,W,FV,FT,UV):
  """one vertex per position and texture corner"""
  key=FV.astype(np.int64)*1000003+FT;u,inv=np.unique(key,return_inverse=True);vi=u//1000003;ti=u%1000003;return P[vi],W[vi],UV[ti],inv.reshape(FV.shape),vi
def subdivide(P,W,UV,F,FT):
  def mid(F,X):
    e=np.sort(np.stack([F,np.roll(F,-1,1)],2).reshape(-1,2),1);u,i=np.unique(e,axis=0,return_inverse=True);n=len(X);return np.concatenate([X,X[u].mean(1)]),n+i.reshape(-1).reshape(F.shape)
  n=len(P);P2,e=mid(F,np.concatenate([P,W],1));t=len(UV);U2,et=mid(FT,UV);c=len(P2)+np.arange(len(F));ct=len(U2)+np.arange(len(F));P2=np.concatenate([P2,P2[F].mean(1)]);U2=np.concatenate([U2,U2[FT].mean(1)])
  q=lambda F,e,c:np.concatenate([np.stack([F[:,i],e[:,i],c,e[:,(i+3)%4]],1) for i in range(4)]);return P2[:,:3],P2[:,3:],U2,q(F,e,c),q(FT,et,ct)
def normals(P,F,vi=None):
  T=tris(F) if F.shape[1]==4 else F;n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);k=vi if vi is not None else np.arange(len(P));N=np.zeros((k.max()+1,3))
  for c in range(3):np.add.at(N,k[T[:,c]],n)
  return nz(N[k])
def load(p):
  a=np.asarray(Image.open(p).convert('RGBA'),np.float32)/255;return a
def sample(I,uv):
  h,w=I.shape[:2];n=len(uv);W=1024;H=-(-n//W);x=np.zeros(W*H,np.float32);y=x.copy();x[:n]=uv[:,0]*w-.5;y[:n]=(1-uv[:,1])*h-.5
  return cv2.remap(I,x.reshape(H,W),y.reshape(H,W),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).reshape(W*H,-1)[:n].clip(0,1)
def pack(sz,W,H):
  """skyline packing: put each box at the lowest place it fits"""
  o=sorted(range(len(sz)),key=lambda i:-sz[i][1]);pos=[None]*len(sz);sky=[0]*W
  for i in o:
    w,h=sz[i];best=None
    if w>W:return None
    for x in range(0,W-w+1,8):
      y=max(sky[x:x+w])
      if y+h<=H and(best is None or y<best[0]):best=(y,x)
    if best is None:return None
    y,x=best;pos[i]=(x,y);sky[x:x+w]=[y+h]*w
  return pos

# ---------------------------------------------------------------- putting one together
UVC=BT[BFT].mean(1)
def region(u,v):
  r=np.full(len(u),'torso',object);r[(u>.635)&(v>.14)]='head';r[(u>.75)&(v<.145)]='mouth';r[(u<.158)&(v>.53)&(v<.64)]='sock';r[(u>.355)&(u<=.77)&(v<.2)&~((u>.75)&(v<.145))]='hand';r[(u<=.37)&(v<.175)&~((u>.355)&(v<.2)&(u>.366))]='foot';return r
REG=region(UVC[:,0],UVC[:,1])
def headwarp(uv):
  """the skin layout gives the face hardly any room, so push the texture outward from the nose"""
  c=np.array([.872,.485]);d=uv-c;r=np.linalg.norm(d,axis=1);R=.37;return c+d*(np.maximum(r,1e-6)/R)[:,None]**-.42
def hang(n,P,W,UV,FV,FT,Vg,y0,q):
  """dress the body in Blender: the biggest top and the biggest bottom hang as cloth, small pieces ride on them"""
  from drape import drape;import scipy.sparse as sp;from scipy.sparse.csgraph import connected_components as cc
  while len(P)<q.get('fine',26000):P,W,UV,FV,FT=subdivide(P,W,UV,FV,FT)
  J=skeleton(Vg)[1]
  if 'elegantsuit' in n:q={**dict(extra=.020,stiff=7.,hold=.13),**q}# tailoring keeps its shape
  if n=='male_casualsuit05':q={**dict(extra=.018,stiff=6.,hold=.20),**q}# so does a jacket with pockets
  if 'tuck' in q:# trousers gathered into the boots
    for s_,b_ in((-1,'L'),(1,'R')):
      a,b2=J['ft'+b_],J['kn'+b_];h=(P[:,0]*s_>0)&(P[:,1]-y0<.42);t=np.clip((P[h,1]-a[1])/(b2[1]-a[1]),-.3,1);ax=a+(b2-a)*t[:,None];ax[:,1]=P[h,1];yy=P[h,1]-y0;sc=1-.46*sm(q['tuck']+.030,q['tuck']-.03,yy)+.10*sm(q['tuck']+.14,q['tuck']+.05,yy)*sm(q['tuck']+.0,q['tuck']+.05,yy);P[h]=ax+(P[h]-ax)*sc[:,None]
  P=P+normals(P,FV)*(q.get('puff',0)*(np.clip((P[:,1]-y0-q['pufffrom'])*12,0,1)[:,None] if 'pufffrom' in q else 1))
  _,fi,wd=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True);wd=wd.reshape(-1);p=P[fi];F=wd[FV];e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]);e=e[e[:,0]!=e[:,1]];A=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(p),)*2).tocsr();A=((A+A.T)>0).astype(float);nc,lb=cc(A)
  ln=np.bincount(lb);mn=np.full(nc,9.);np.minimum.at(mn,lb,p[:,1]-y0);mx_=np.full(nc,-9.);np.maximum.at(mx_,lb,p[:,1]-y0);k=y0*0+(1.17 if len(p) and (P[:,1].max()-y0)>1.9 else 1);lowc=(mn<.72)&(mx_<1.42*k);big=set()
  for g in(lowc,~lowc):
    c=np.nonzero(g)[0]
    if len(c):big.add(c[ln[c].argmax()])
  se=np.sort(e,1);ue,ct=np.unique(se,axis=0,return_counts=True);hemv=np.unique(ue[ct==1]);R=p.copy();done=np.zeros(len(p),bool)
  for c in sorted(big):
    m=lb==c;ix=np.nonzero(m)[0];mp=np.full(len(p),-1);mp[ix]=np.arange(len(ix));Fc=mp[F[m[F[:,0]]]];pc=p[ix];hh=mp[np.intersect1d(hemv,ix)];d=cKDTree(pc[hh]).query(pc)[0] if len(hh) else np.full(len(pc),9.);y=pc[:,1]-y0;top=y.max();pin=np.full(len(pc),q.get('hold',.05));up=sm(.10,.05,top-y) if lowc[c] else sm(.035,.0,d)*(np.abs(pc[:,0])<.17)*(y>1.2*k)
    pin=np.maximum(pin,up*.9);pin=np.maximum(pin,sm(.02,0,d)*.30)
    if lowc[c] and 'tuck' in q:pin=np.maximum(pin,sm(q['tuck']+.05,q['tuck'],y)*.6)
    B=BF[BG=='body'];R[ix]=drape(pc,Fc,Vg,B,pin,extra=q.get('extra',.055),stiff=q.get('stiff',1.),name=n+(' low' if lowc[c] else ' top'),key=q['n']);done[ix]=True
  if (~done).any():# pockets, buttons, ties, shirts under a jacket: carried along by the nearest cloth
    d,i=cKDTree(p[done]).query(p[~done],k=6);w=1/(d+.004)**2;R[~done]=p[~done]+((R-p)[done][i]*w[:,:,None]).sum(1)/w.sum(1,keepdims=True)
  dg=np.maximum(np.asarray(A.sum(1)).ravel(),1);sm_=lambda X,n:[X:=X*.4+(A@X)/dg[:,None]*.6 for _ in range(n)][-1];g=sm_(R,8);nn=normals(sm_(g,30),F);nh=normals(R,F);cav=(((sm_(R,1)-sm_(R,26))*nn).sum(1)/.0055).clip(-1,1)*.40+(nh[:,1]-nn[:,1])*.42;return g[wd],W,UV,FV,FT,nn[wd],nh[wd],cav[wd]
def make(name,o):
  if o.get('ape'):return ape(name,o)
  V=body(o);cv={'L':o.get('curlL',o.get('curl',[.3]*5)),'R':o.get('curlR',o.get('curl',[.3]*5))};V=fingers(V,cv)
  S=np.array([-.1,.1,-.1])*o.get('scale',1);G=lambda P:P*S
  parts=[];dele=np.zeros(len(BV),bool);cloth=[]
  for q in o.get('wear',[]):
    q=dict(n=q) if isinstance(q,str) else dict(q);P,FV,FT,UV,W,dv,tx=wear('clothes',q['n'],V);tx=q.pop('tex',None) and f"{MD}/proxies/clothes/{q['n']}/textures/{q['tex']}" or tx
    P=G(P);sh='shoes' in q['n']
    if not sh and 'fedora' not in q['n'] and len(P)<6000:q.setdefault('sub',1);q.setdefault('fold',.011)
    y0=G(V)[:,1].min()
    if 'below' in q:k=P[FV][:,:,1].mean(1)-y0<q['below'];FV=FV[k];FT=FT[k];dv=dv&(G(V)[:,1]-y0<q['below']-.03)
    if 'above' in q:k=P[FV][:,:,1].mean(1)-y0>q['above'];FV=FV[k];FT=FT[k];dv=dv&(G(V)[:,1]-y0>q['above']+.03)
    N=normals(P,FV);
    NH=cav=None;nt0=len(FV)*4
    raw=o.get('raw') and not sh and 'fedora' not in q['n'] and 'puff' not in q and not q.get('hold')
    if raw:# as it was modelled, every fold where the tailor put it, eased off the skin
      P,W,UV,FV,FT=subdivide(P,W,UV,FV,FT);_,wd_=np.unique(np.round(P,5),axis=0,return_inverse=True);N=normals(P,FV,wd_.reshape(-1));P=P+N*q.get('ease',.005)
    elif not sh and 'fedora' not in q['n']:P,W,UV,FV,FT,N,NH,cav=hang(q['n'],P,W,UV,FV,FT,G(V),y0,q)
    P=P-N*(np.clip((P[:,1]-y0-.085)*30,0,1)*.011)[:,None] if sh else P
    if q.get('neck'):# an open neckline: a soft V over the collarbones, the cloth edge laid along it
      GV=G(V);jl=joint(GV,'upperarm01.L','head');vy=lambda x:jl[1]-.052+1.35*np.sqrt(x*x+.0012)-.047;fr=lambda p:p[:,2]<jl[2]+.045;up=lambda p:fr(p)&(p[:,1]>vy(p[:,0]))
      u=up(P);k=~u[FV].all(1);FV=FV[k];FT=FT[k];us=np.unique(FV);w=np.zeros(len(P),bool);w[us]=True;w&=u;P=P.copy();P[w,1]=vy(P[w,0]);dv=dv&~(fr(GV)&(GV[:,1]>vy(GV[:,0])-.03))
    # hem: open edges of the garment
    E={};_,wd=np.unique(np.round(P,4),axis=0,return_inverse=True);wd=wd.reshape(-1);first=np.zeros(wd.max()+1,int);first[wd[::-1]]=np.arange(len(wd))[::-1]
    # which separate piece each vertex belongs to: the lowest-reaching ones are trousers or a skirt
    import scipy.sparse as sp;from scipy.sparse.csgraph import connected_components as cc
    ed=np.concatenate([FV[:,[0,1]],FV[:,[1,2]],FV[:,[2,3]]]);nc,lb=cc(sp.coo_matrix((np.ones(len(ed)),(wd[ed[:,0]],wd[ed[:,1]])),shape=(wd.max()+1,)*2));lb=lb[wd];used=np.unique(FV);mn=np.full(nc,9.);np.minimum.at(mn,lb[used],P[used,1]-y0);mxy=np.full(nc,-9.);np.maximum.at(mxy,lb[used],P[used,1]-y0);low=((mn[lb]<q.get('lowcut',.72))&(mxy[lb]<q.get('lowtop',1.25)*o.get('scale',1))).astype(float)
    for f in first[wd[FV]]:
      for a,b in zip(f,np.roll(f,-1)):
        if a!=b:k=(min(a,b),max(a,b));E[k]=E.get(k,0)+1
    hem=np.unique([v for k,c in E.items() if c==1 for v in k]).astype(int)
    P2,W2,U2,F2,vi=explode(P,W,FV,FT,UV);hem=hem if len(hem) else np.array([0]);pt=Part(q['n'],P2,F2,U2,tx,W2,2,q.get('size',(250,250) if sh else (560,560)),N=normals(P2,F2,vi),kind='shoe' if sh else 'hat' if 'fedora' in q['n'] else 'cloth',hem=P[hem],rough=q.get('rough',.45 if sh else .82),q=q,low=low[vi]);pt.nt0=nt0;pt.drapd=NH is not None;pt.N=N[vi] if NH is not None else pt.N;pt.NH=NH[vi] if NH is not None else pt.N;pt.cav=cav[vi] if cav is not None else np.zeros(len(vi));parts.append(pt);cloth.append(pt);dele|=dv
  # keep skin near open hems, where a ragged edge shows it
  Vg=G(V)
  if len(cloth) and dele.any():
    hems=np.concatenate([c.hem for c in cloth if c.kind=='cloth'] or [np.zeros((1,3))+99]);d,_=cKDTree(hems).query(Vg);dele&=~((d<o.get('hemkeep',.0)))
  bod=BG=='body';keep=bod&~dele[BF].all(1);Nb=normals(Vg,BF[bod]);Nf=np.zeros_like(Vg);Nf[:len(Nb)]=Nb;tk=dele|(cKDTree(np.concatenate([c.P for c in cloth])).query(Vg)[0]<.02 if cloth else False)
  Vb=Vg-Nf*np.where(tk&(BW[:,BI['head']]<.5),.005,0)[:,None]
  skin=f"{MD}/skins/{o['skin']}/textures";skin=skin+'/'+o['skintex'] if 'skintex' in o else skin+'/'+sorted(f for f in os.listdir(skin) if 'suit' not in f)[0]
  sz=dict(head=(430,590),hand=(330,160),foot=(150,80),torso=(270,290),mouth=(64,50),sock=(32,24));sz.update(o.get('sz',{}))
  for r in('head','hand','torso','foot','mouth','sock'):
    k=keep&(REG==r)
    if not k.any():continue
    P2,W2,U2,F2,vi=explode(Vb,BW,BF[k],BFT[k],BT);parts.append(Part(r,P2,F2,U2,skin,W2,1 if r!='mouth' else 0,sz[r],N=Nf[vi],kind='skin',rough=.55,layout=headwarp(U2) if r=='head' else U2))
  def prop(kind,n,k,slot,size,**kw):
    P,FV,FT,UV,W,_,tx=wear(kind,n,V);P=G(P);P2,W2,U2,F2,vi=explode(P,W,FV,FT,UV)
    if k=='hair':# where the hair stops
      _,wd=np.unique(np.round(P,4),axis=0,return_inverse=True);wd=wd.reshape(-1);q=wd[FV];e=np.sort(np.stack([q,np.roll(q,-1,1)],2).reshape(-1,2),1);e=e[e[:,0]!=e[:,1]];ue,ct=np.unique(e,axis=0,return_counts=True);hb=np.unique(ue[ct==1]);share=len(hb)/max(1,len(np.unique(q)));print('     hair',n,'open edge %.2f'%share);kw['hem']=P[np.isin(wd,hb)] if share<.45 else None
    if 'tex' in kw:tx=f'{MD}/proxies/{kind}/{n}/textures/'+kw.pop('tex')
    parts.append(Part(n,P2,F2,U2,tx,W2,slot,size,N=normals(P2,F2,vi),kind=k,**kw))
  prop('eyes','Low-Poly','eye',4,o.get('eyesz',(96,96)),rough=.12,tex=o.get('eyes','blue_eye.png'))
  if o.get('teeth',1):prop('teeth','Teeth_Base','teeth',0,(110,110),rough=.3 if o.get('dead',1)<=0 else .7)
  if o.get('brow'):prop('eyebrows',o['brow'],'brow',0,(130,60),rough=.8)
  if o.get('lash'):prop('eyelashes',o['lash'],'brow',3 if o.get('lived') or o.get('fair') else 0,(80,40),rough=.8)
  if o.get('hair'):prop('hair',o['hair'],'hair',3,o.get('hairsz',(300,300)),rough=o.get('hairrough',.70))
  if o.get('raw'):
    import looks
    for p in parts:
      if p.kind=='cloth':p.fold=looks.folds(p.tex);p.rough=max(p.rough,.93) if o.get('dead',1)>0 else p.rough
      if p.kind=='hair':# a cap of hair that never sinks into the skull
        E_,above,_=looks._head(parts,V,Vg,o['hair']);r=p.P-E_;w=sm(-.07,-.02,r[:,1])*sm(.19,.15,r[:,2]);q_,_=above(p.P,0);d=((p.P-q_)*p.N).sum(1);up,_=above(p.P,np.maximum(d,.0045));k=(sm(.03,.015,np.abs(d))*w)[:,None];p.P=p.P*(1-k)+up*k
  for f in o.get('extra',[]):parts+=f(V,Vg,Nf,parts)
  bones,WJ=skeleton(Vg)
  if o.get('boss'):# an animal's head on the shoulders, with a jaw that moves
    import beast;parts=[p for p in parts if p.kind not in('eye','teeth','brow','hair') and p.name not in('head','mouth','sock')]
    eye_=Vg[JV[SK['joints'] and SK['bones']['eye.L']['head']]].mean(0);b=o['boss'];hd=WJ['head']+np.array(b.get('at',(0,0,0)));k=b.get('k',1.);xf=lambda P:(P-np.array(beast.LB['head']))*k+hd
    def Wh(P,si,sw):
      W=np.zeros((len(P),17));
      for c in range(4):
        for t in(3,4):W[:,t]+=sw[:,c]*(si[:,c]==t)
      W[:,3]+=1e-6;return W/W.sum(1,keepdims=True)
    lg=beast.legacy(b['id'],b['id'],xf,Wh,b.get('size',(620,560)),b.get('tone'),skinlike=b.get('leather'));parts.append(lg);bones[4]=['jaw','head',[0,round(.03*k+b.get('at',(0,0,0))[1],4),round(-.05*k,4)],[0,0,0]]
    if b.get('fur'):
      P,N,c,fu=lg.raw;Fk=lg.F[fu[lg.F].all(1)];P2=xf(P);cx=xf(np.array([[0,1.80,-.02]]))[0];parts.append(beast.fur('headfur',P2,N,c,lg.W,Fk,flow=lambda r,oo:np.stack([(r[:,0]-cx[0])*2.2,-.55+0*r[:,0],np.where(r[:,2]<cx[2]-.05,.9,.45)],1)+oo*.1,**b['fur']))
  if o.get('beast'):import heads;parts,jv=heads.wear(o['beast'],parts,WJ);bones[4]=['jaw','head',jv,[0,0,0]]
  # hair hangs from its own bone below the ears
  lo=min(p.P[:,1].min() for p in parts)
  for p in parts:
    p.P=p.P-[0,lo,0]
    if getattr(p,'hem',None) is not None:p.hem=p.hem-[0,lo,0]
    if getattr(p,'roots',None) is not None:p.roots=p.roots-[0,lo,0]
  bones[0][2][1]=round(bones[0][2][1]-lo,5);WJ={k:v-[0,lo,0] for k,v in WJ.items()}
  for p in parts:
    if p.kind=='hair':k=sm(WJ['head'][1]+.06,WJ['head'][1]-.1,p.P[:,1])*.8;p.W=p.W*(1-k)[:,None];p.W[:,BI['hair']]+=k
  Vg=Vg-[0,lo,0]
  # landmarks for the paint
  eyL,eyR=[Vg[JV[SK['bones']['eye.'+s]['head']]].mean(0) for s in'LR'];L=dict(eyeL=eyL,eyeR=eyR,mouth=Vg[JV[SK['bones']['oris01']['tail']]].mean(0),J=WJ,V=Vg,N=Nf)
  L['mouth']=(Vg[JV[SK['bones']['oris02']['tail']]].mean(0)+Vg[JV[SK['bones']['oris06']['tail']]].mean(0))/2;L['lo']=lo
  tips=[];
  for b,B in SK['bones'].items():
    if b.startswith('finger') and '-3' in b:tips.append(FJ[b+'>']*S-[0,lo,0])
  L['tips']=np.array(tips);L['V']=Vg
  # each finger's joints, the way it points, and which side the back of it is, for nails and knuckle creases
  L['fing']=[]
  for S_ in'LR':
    for i in range(1,6):
      j=[FJ[f'finger{i}-{k}.{S_}']*S-[0,lo,0] for k in(1,2,3)]+[FJ[f'finger{i}-3.{S_}>']*S-[0,lo,0]];ax=nz(j[3]-j[2]);bk=j[2]-(j[1]+j[3])/2;bk=bk-ax*(bk@ax);L['fing'].append((j,ax,nz(bk)))
  if o.get('arm'):return forearm(name,o,parts,WJ,lo,L)
  fig=assemble(name,o,parts,bones,L)
  # where a weapon sits in each hand, and how thick the sleeve is where the flag goes
  R=lambda b:bindrot(bones,b);gr={}
  for S_,b in(('L','hL'),('R','hR')):
    q=np.mean([FJ[f'finger{i}-{k}.{S_}'+t]*S-[0,lo,0] for i in(2,3,4) for k,t in((1,''),(2,''),(3,''),(3,'>'))],0);gr[b]=[round(float(x),4) for x in R(b).T@(q-WJ[b])]
  sl=np.concatenate([p.P[p.W[:,BI['shL']]>.7] for p in parts if p.kind=='cloth' or p.name=='jacket'] or [np.zeros((0,3))])
  if len(sl):l=(sl-WJ['shL'])@R('shL');l=l[(l[:,1]<-.10)&(l[:,1]>-.17)];fig['sleeve']=[round(float(x),4) for x in(l[:,0].min(),l[:,2].min(),l[:,2].max())] if len(l) else None
  fig['grip']=gr;return fig
def forearm(name,o,parts,WJ,lo,L):
  """the right arm from just above the elbow, closed round a grip that runs up the y axis, seen from your own eyes"""
  S=np.array([-.1,.1,-.1]);j=lambda b:FJ[b]*S-[0,lo,0];e,h=BI['elR'],BI['hR'];wr,el=WJ['hR'],WJ['elR'];kn=[j(f'finger{i}-1.R') for i in(2,3,4,5)];mid=(kn[1]+kn[2])/2
  Y=nz(kn[0]-kn[3]);Z=wr-mid;Z=nz(Z-Y*(Z@Y));X=np.cross(Y,Z);B=np.stack([X,Y,Z]);c=np.mean([j(f'finger{i}-{k}.R'+t) for i in(o['arm'].get('round',(2,3,4,5))) for k,t in((1,''),(2,''),(3,''),(3,'>'))],0)
  a=o['arm'];rx=lambda t:np.array([[1,0,0],[0,np.cos(t),-np.sin(t)],[0,np.sin(t),np.cos(t)]]);H=rx(a.get('tilt',0))@B
  if 'palm' in a:# say which way the palm looks and where the first knuckle points
    X=-nz(np.array(a['palm'],float));Y=np.array(a['idx'],float);Y=nz(Y-X*(Y@X));H=np.stack([X,Y,np.cross(X,Y)],1)@B
  f=nz(el-wr);f1=H@f;tg=nz(np.array(a['dir']));v=np.cross(f1,tg);k=f1@tg;K_=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);Fr=(np.eye(3)+K_+K_@K_/(1+k))@H;out=[]
  for p in parts:
    w=p.W[:,h]+p.W[:,e]+p.W[:,BI['shR']]*(np.linalg.norm(p.P-el,axis=1)<.34);keep=w>.55;Fk=p.F[keep[p.F].all(1)]
    if not len(Fk) or p.kind in('shoe',) or p.name in('head','foot'):continue
    u,i=np.unique(Fk,return_inverse=True);p.F=i.reshape(Fk.shape)
    for q in('P','uv','W','N','NH','cav','low','layout'):
      if hasattr(p,q):setattr(p,q,getattr(p,q)[u])
    if p.name=='hand' and a.get('full'):p.slot=0;p.rough=.90
    p.P0,p.N0=p.P,p.N;hw=(p.W[:,h]/np.maximum(p.W[:,h]+p.W[:,e]+p.W[:,BI['shR']],1e-6))[:,None];hw=np.where(p.W[:,h:h+1]>.98,1,hw)
    Pw=(H@(wr-c));p.P=((H@(p.P-c).T).T)*hw+(Pw+(Fr@(p.P-wr).T).T)*(1-hw);eb=Pw+Fr@(el-wr);t=np.maximum((p.P-eb)@tg,0);p.P=p.P+tg*(t*1.9)[:,None];p.N=nz(((H@p.N.T).T)*hw+((Fr@p.N.T).T)*(1-hw));p.NH=nz(((H@p.NH.T).T)*hw+((Fr@p.NH.T).T)*(1-hw)) if hasattr(p,'NH') else p.N;p.W=np.zeros((len(p.P),17));p.W[:,0]=1;out.append(p)
  return assemble(name,o,out,[['r',None,[0,0,0],[0,0,0]]],L)
def ape(name,o):
  """Kilo keeps his own sculpted body"""
  import beast
  bn=[['hips',None,[0,.78,.1],[0,0,0]],['spine','hips',[0,.12,-.02],[0,0,0]],['chest','spine',[0,.32,-.04],[0,0,0]],['head','chest',[0,.42,-.2],[0,0,0]],['jaw','head',[0,.03,-.06],[0,0,0]]]
  for s,q in(('L',-1),('R',1)):bn+=[['sh'+s,'chest',[q*.46,.26,-.04],[0,0,q*.55]],['el'+s,'sh'+s,[0,-.52,0],[0,0,0]],['h'+s,'el'+s,[0,-.5,0],[0,0,0]]]
  for s,q in(('L',-1),('R',1)):bn+=[['th'+s,'hips',[q*.2,-.04,0],[0,0,q*.2]],['kn'+s,'th'+s,[0,-.34,0],[0,0,0]],['ft'+s,'kn'+s,[0,-.33,0],[0,0,0]]]
  def W(P,si,sw):
    w=np.zeros((len(P),17))
    for c in range(4):np.add.at(w,(np.arange(len(P)),si[:,c]),sw[:,c])
    return w/np.maximum(w.sum(1,keepdims=True),1e-6)
  b=o['boss'];lg=beast.legacy('kilo','kilo',lambda P:P,W,(980,900),b.get('tone'),skinlike=b.get('leather'));P,N,c,fu=lg.raw;Fk=lg.F[fu[lg.F].all(1)];parts=[lg]
  for i,q in enumerate(b['coat']):parts.append(beast.fur(f'coat{i}',P,N,c,lg.W,Fk,flow=lambda r,oo:np.stack([r[:,0]*.35,-1+0*r[:,0],.30+0*r[:,0]],1),**q))
  z=np.zeros(3);L=dict(eyeL=z,eyeR=z,mouth=z,J={},V=P,lo=0,tips=np.zeros((1,3))+9);return assemble(name,o,parts,bn,L)
def bindrot(bones,b):
  D={q[0]:q for q in bones};M=np.eye(3)
  L=[]
  while b:L.insert(0,b);b=D[b][1]
  for n in L:x,y,z=D[n][3];cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z);M=M@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
  return M
def assemble(name,o,parts,bones,L):
  A=o.get('atlas',1024);bx=[]
  for p in parts:
    l=getattr(p,'layout',p.uv);p.lay=l;p.b0=l.min(0);p.b1=l.max(0)
    if p.kind=='skin' and p.name in('hand','foot','torso','head','mouth','sock') or p.kind in('eye','teeth','brow'):pass
    else:p.b0=np.maximum(p.b0,l.min(0));
  lo_,hi=.2,3.;best=None
  for _ in range(12):
    k=(lo_+hi)/2;s=[(int(p.size[0]*k*A/1024)//8*8+8,int(p.size[1]*k*A/1024)//8*8+8) for p in parts];q=pack(s,A,A)
    if q:best=(k,s,q);lo_=k
    else:hi=k
  k,s,q=best
  PV=[];NV=[];SU=[];AU=[];WV=[];TI=[];PI=[];n=0
  for i,p in enumerate(parts):
    e=np.maximum(p.b1-p.b0,1e-6);u=(p.lay-p.b0)/e;pad=2.5;a=np.stack([q[i][0]+pad+u[:,0]*(s[i][0]-2*pad),q[i][1]+pad+(1-u[:,1])*(s[i][1]-2*pad)],1);T=tris(p.F) if p.F.shape[1]==4 else p.F;T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
    PV.append(p.P);NV.append(p.N);SU.append(p.uv);AU.append(a);WV.append(p.W);TI.append(T+n);PI.append(np.full(len(T),i));n+=len(p.P)
  PV,NV,SU,AU,WV,TI,PI=map(np.concatenate,(PV,NV,SU,AU,WV,TI,PI));print(name,'parts',[p.name for p in parts],'fill %.2f'%k,len(PV),'v',len(TI),'t')
  # ---- bake
  H=A;ID=np.full(A*A,-1,np.int32);BC=np.zeros((A*A,3),np.float32);uvp=np.ascontiguousarray(AU[TI].reshape(-1,6),np.float32);C.raster(len(TI),_f(uvp),A,A,_f(ID),_f(BC))
  t=np.nonzero(ID>=0)[0];tr=TI[ID[t]];bc=BC[t][:,:,None];at=lambda X:(X[tr]*bc).sum(1)
  P=at(PV).astype(np.float32);N=nz(at(NV)).astype(np.float32);PQ=at(np.concatenate([getattr(p,'P0',p.P) for p in parts])).astype(np.float32);NQ=nz(at(np.concatenate([getattr(p,'N0',p.N) for p in parts]))).astype(np.float32);U=at(SU);part=PI[ID[t]]
  NHt=nz(at(np.concatenate([getattr(p,'NH',p.N) for p in parts]))).astype(np.float32)
  # ambient light, by casting rays against the whole figure (thin things like hair let some through)
  import trimesh;from trimesh.ray.ray_pyembree import RayMeshIntersector as RI
  hard=~np.isin(PI,[i for i,p in enumerate(parts) if p.kind in('hair','brow','fur','lock')]);R=RI(trimesh.Trimesh(PV,TI[hard],process=False));h=np.nonzero(((t%A)%2==0)&((t//A)%2==0))[0];rng=np.random.default_rng(4);nr=o.get('rays',40);acc=np.zeros(len(h));Pn=P[h]+N[h]*.0035
  up=np.zeros(3);up[1]=1
  for r in range(nr):
    z=rng.normal(size=(len(h),3));d=nz(nz(z)+N[h]*1.02);w=.65+.35*d[:,1];hit=R.intersects_any(Pn,d);loc=1.
    acc+=np.where(hit,.0,1.)*w+np.where(hit,.12,0)
  ao=np.zeros(A*A,np.float32);cn=np.zeros(A*A,np.float32);ao[t[h]]=np.clip(acc/nr/.8,0,1);cn[t[h]]=1;ao=ao.reshape(A,A)[::2,::2];cn=cn.reshape(A,A)[::2,::2];b=cv2.GaussianBlur(ao*cn,(0,0),1.1)/np.maximum(cv2.GaussianBlur(cn,(0,0),1.1),1e-3);AO=cv2.resize(b,(A,A),interpolation=cv2.INTER_LINEAR).reshape(-1)[t].clip(0,1)
  rgb=np.zeros((len(t),4),np.float32);hgt=np.full(len(t),.5,np.float32)
  import paint
  offs=np.cumsum([0]+[len(p.P) for p in parts])
  if 'aofl' in o:q_=np.isin(part,[i for i,p in enumerate(parts) if p.kind=='cloth']);AO=np.where(q_,o['aofl']+(1-o['aofl'])*AO,AO)# layered cloth moves: do not burn one layer's shadow into another
  hp=[p.P for p in parts if p.kind=='hair']+[p.roots for p in parts if getattr(p,'name','')=='mane'];L['hairtree']=cKDTree(np.concatenate(hp)) if hp else None;bq=[p.roots for p in parts if p.name=='beard'];L['beardtree']=cKDTree(bq[0]) if bq else None;bp=[p.P for p in parts if p.name.startswith('eyebrow')];L['browtree']=cKDTree(np.concatenate(bp)) if bp else None
  for i,p in enumerate(parts):
    m=np.nonzero(part==i)[0]
    if not len(m):continue
    if p.tex is None:src=np.ones((len(m),4),np.float32);src[:,:3]=p.col
    else:
      I=load(p.tex)
      if p.name in LOGO:# paint out the printed emblem and orange piping
        R8=(I[...,:3]*255).astype(np.uint8);lg=((I[...,0]>I[...,2]*.86)&(I[...,0]>.20)&(I[...,3]>.1)).astype(np.uint8);lg=cv2.dilate(lg,np.ones((5,5),np.uint8));I=np.concatenate([cv2.inpaint(R8,lg,5,cv2.INPAINT_TELEA).astype(np.float32)/255,I[...,3:]],2)
      if p.kind in('hair','brow'):# clear pixels are often white: give them the colour of the hair beside them
        w=I[...,3:]**2;b=cv2.GaussianBlur(I[...,:3]*w,(0,0),5)/np.maximum(cv2.GaussianBlur(w,(0,0),5),1e-3).reshape(w.shape);I=np.concatenate([np.where(w>.7,I[...,:3],b),I[...,3:]],2)
      src=sample(I,U[m]);sf=sample(cv2.GaussianBlur(I,(0,0),4),U[m]);p.soft=sf
    L['draped']=getattr(p,'drapd',False);p.at=(lambda X,m=m,i=i:(X[tr[m]-offs[i]]*bc[m][:,:,0]).sum(1));c,hh=paint.PAINT[p.kind](p,o,src,PQ[m],NQ[m],AO[m],L,sys.modules[__name__])
    if hasattr(p,'over'):c=p.over(PQ[m],c,L,sys.modules[__name__])
    rgb[m]=c;hgt[m]=hh
  img=np.zeros((A*A,4),np.float32);hi_=np.full(A*A,.5,np.float32);img[t]=rgb;hi_[t]=hgt
  # bleed outward so the edges never show seams
  mask=(ID.reshape(A,A)<0).astype(np.uint8);_,lab=cv2.distanceTransformWithLabels(mask,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);z=np.zeros(lab.max()+1,int);zi=np.nonzero(mask.reshape(-1)==0)[0];z[lab.reshape(-1)[zi]]=zi;src=z[lab.reshape(-1)];img=img[src].reshape(A,A,4);hi_=hi_[src].reshape(A,A)
  # height: local detail only
  hi_=np.clip(.5+(hi_-cv2.GaussianBlur(hi_,(0,0),A/90))*1.,0,1)
  # what the light sees, in the frame the game rebuilds from the unwrap: the hanging folds plus every pore and stitch
  T3=TI[ID[t]];a0,a1,a2=[AU[T3[:,i]] for i in range(3)];p0,p1,p2=[PV[T3[:,i]] for i in range(3)];d1,d2=a1-a0,a2-a0;q1,q2=p1-p0,p2-p0;dt=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1];dt=np.where(np.abs(dt)<1e-9,1e-9,dt)[:,None];Pu=(q1*d2[:,1:]-q2*d1[:,1:])/dt;Pv=(q2*d1[:,:1]-q1*d2[:,:1])/dt
  sg=np.sign((np.cross(Pu,Pv)*N).sum(1))[:,None];gu=nz(np.cross(Pv,N)*sg);gv=nz(np.cross(N,Pu)*sg);nn=np.maximum((NHt*N).sum(1),.25);pu=(NHt*gu).sum(1)/nn;pv=(NHt*gv).sum(1)/nn;aa=(gu*gv).sum(1).clip(-.85,.85);sx=(pu-aa*pv)/(1-aa*aa);sy=(pv-aa*pu)/(1-aa*aa)
  gy_,gx_=np.gradient(hi_);kk=np.array([.0036 if p.slot==2 else .0046 for p in parts])[part]*np.array([getattr(p,'relief',1.) for p in parts])[part];sx*=1.25;sy*=1.25;sx-=kk*gx_.reshape(-1)[t]/np.maximum(np.linalg.norm(Pu,axis=1),2e-4);sy-=kk*gy_.reshape(-1)[t]/np.maximum(np.linalg.norm(Pv,axis=1),2e-4)
  ns=np.zeros((A*A,2),np.float32);ns[t]=np.stack([sx,sy],1).clip(-1,1);ns=ns[src].reshape(A,A,2)
  if os.environ.get('DBG'):print('     slopes',[(p.name,round(float(np.abs(sx[part==i]).mean()),2),round(float(np.percentile(np.abs(sx[part==i]),95)),2)) for i,p in enumerate(parts) if (part==i).any()]);cv2.imwrite(f'/tmp/slope_{name}.png',np.dstack([ns[...,1]*.5+.5,ns[...,0]*.5+.5,ns[...,0]*0+.5])*255)
  im8=(img.clip(0,1)*255+.5).astype(np.uint8);op=bool((im8[...,3]<250).any());
  if os.environ.get('DBG'):Image.fromarray(im8,'RGBA').save(f'/tmp/atlas_{name}.png');Image.fromarray((hi_*255).astype(np.uint8)).save(f'/tmp/atlas_{name}_h.png')
  hs=o.get('hsize',A);hq=((cv2.resize(ns,(hs,hs),interpolation=cv2.INTER_AREA) if hs!=A else ns)*.5+.5)
  def ktx(a,kind):
    a=np.ascontiguousarray(a);a.tofile('/tmp/_t.rgba');subprocess.check_call(['node',HERE+'/pack.mjs',MO,'/tmp/_t.rgba',str(a.shape[1]),str(a.shape[0]),kind,'/tmp/_t.ktx2'],stdout=subprocess.DEVNULL);return base64.b64encode(open('/tmp/_t.ktx2','rb').read()).decode()
  if not op:im8[...,3]=255
  fig=dict(bones=bones,map=ktx(im8,'colour'),hgt=ktx((np.dstack([hq[...,0]]*3+[hq[...,1]])*255+.5).astype(np.uint8),'relief'))
  # ---- geometry, trimmed for up close and again for far away
  aux=np.zeros((len(PV),4),np.float32);a=0
  for p in parts:
    n=len(p.P);aux[a:a+n]=[p.rough,p.metal,getattr(p,'glow',0),p.slot/4]
    if hasattr(p,'auxv'):aux[a:a+n]=p.auxv
    if hasattr(p,'slotv'):aux[a:a+n,3]=p.slotv
    if hasattr(p,'low') and 'lowslot' in p.q:aux[a:a+n,3]=np.where(p.low>.5,p.q['lowslot']/4,aux[a:a+n,3])
    a+=n
  VC=np.concatenate([getattr(p,'vc',np.ones((len(p.P),3))) for p in parts]);tint=any(hasattr(p,'vc') for p in parts)
  uv=AU/A;pw=np.zeros(len(PV),np.float32);a=0
  for p in parts:n=len(p.P);a+=n
  def simp(target,lock=0):
    np.concatenate([PV.astype(np.float32),NV.astype(np.float32),uv.astype(np.float32)],1).astype(np.float32).tofile('/tmp/_v.bin');
    # big triangles for hidden or flat things, small ones for the face
    TI.astype(np.uint32).tofile('/tmp/_i.bin');PI.astype(np.uint32).tofile('/tmp/_p.bin');json.dump(dict(target=target,w=[o.get('lodw',{}).get(p.kind,dict(fur=50,eye=1,teeth=.12,brow=.6,hair=.55,shoe=.45,cloth=1.15,skin=1,gear=1,hat=.6,lock=1.6 if target>6000 else .05).get(p.kind,1))*(getattr(p,'nt0',len(p.F))/len(p.F))**.8*(dict(head=1.25,hand=.5,torso=.4,foot=.3,mouth=.3,sock=.1).get(p.name,1)) for p in parts]),open('/tmp/_j.json','w'))
    subprocess.check_call(['node',HERE+'/simplify.mjs',MO]);return np.fromfile('/tmp/_o.bin',np.uint32).reshape(-1,3)
  def enc(T):
    u,inv=np.unique(T,return_inverse=True);T=inv.reshape(-1,3);assert len(u)<65536,(name,'too many vertices',len(u));P_=PV[u];ext=float(np.abs(P_).max());w=WV[u];o4=np.argsort(-w,1)[:,:4];w4=np.take_along_axis(w,o4,1);w4/=w4.sum(1,keepdims=True);q=np.round(w4*255).astype(int);q[:,0]+=255-q.sum(1);b=lambda x:base64.b64encode(np.ascontiguousarray(x).tobytes()).decode()
    return dict(n=len(u),ext=ext,p=b(np.round(P_/ext*32767).astype('<i2')),nr=b(np.round(NV[u]*127).astype(np.int8)),t=b(np.round(uv[u].clip(0,1)*65535).astype('<u2')),a=b(np.round(aux[u]*255).astype(np.uint8)),**(dict(c=b(np.round(VC[u].clip(0,1)*255).astype(np.uint8))) if tint else {}),si=b(o4.astype(np.uint8)),sw=b(q.astype(np.uint8)),i=b(T.astype('<u2'))),len(u),len(T)
  nt=o.get('near',12500);T_=simp(nt)
  while len(np.unique(T_))>65400:nt=int(nt*.985);T_=simp(nt)# 16-bit indices
  near,a,b_=enc(T_);fig.update(near);c=d=0
  if o.get('far',2600):fig['far'],c,d=enc(simp(o.get('far',2600)))
  print('   near',a,'v',b_,'t  far',c,'v',d,'t   map %d KB  relief %d KB'%(len(fig['map'])*.75/1e3,len(fig['hgt'])*.75/1e3));return fig
if __name__=='__main__':
  sys.path.insert(0,HERE);sys.modules['people']=sys.modules['__main__'];from cast import CAST
  want=sys.argv[1:] or list(CAST);D=json.load(open(OUT)) if os.path.exists(OUT) else {}
  for n in want:D[n]=make(n,CAST[n]);json.dump({k:D[k] for k in CAST if k in D},open(OUT,'w'),separators=(',',':'))
  json.dump({k:D[k] for k in CAST if k in D},open(OUT,'w'),separators=(',',':'));print('%.2f MB'%(os.path.getsize(OUT)/1e6))
