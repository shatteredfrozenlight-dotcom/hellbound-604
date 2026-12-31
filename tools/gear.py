"""Hats, vests, belts, armour: modelled as solids wrapped around the dressed body, then cut out, unwrapped and painted."""
import numpy as np,xatlas
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import paint
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
mx=np.maximum;mn=np.minimum
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def rbox(p,c,s,r=.004,ry=0,rx=0,rz=0):
  q=p-np.asarray(c)
  for a,i,j in((ry,0,2),(rx,1,2),(rz,0,1)):
    if a:ca,sa=np.cos(a),np.sin(a);q=q.copy();q[:,i],q[:,j]=ca*q[:,i]-sa*q[:,j],sa*q[:,i]+ca*q[:,j]
  d=np.abs(q)-np.asarray(s)+r;return np.linalg.norm(mx(d,0),axis=1)+mn(d.max(1),0)-r
def cap(p,a,b,r,r2=None):
  a=np.asarray(a,float);b=np.asarray(b,float);ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1);return np.linalg.norm(p-a-t[:,None]*ab,axis=1)-(r if r2 is None else r+(r2-r)*t)
def ell(p,c,r):q=(p-np.asarray(c))/np.asarray(r);l=np.linalg.norm(q,axis=1);return (l-1)*min(r)
def cone(p,a,b,r):a=np.asarray(a,float);b=np.asarray(b,float);ab=b-a;L=np.linalg.norm(ab);u=ab/L;t=(p-a)@u;w=np.linalg.norm(p-a-t[:,None]*u,axis=1);return mx(w-r*(1-t/L),mx(-t,t-L))
class Wrap:
  """signed distance to what the figure is already wearing"""
  def __init__(s,parts,kinds=('skin','cloth','shoe')):
    P=[];N=[]
    for p in parts:
      if p.kind not in kinds or p.name in('mouth','sock'):continue
      T=np.concatenate([p.F[:,[0,1,2]],p.F[:,[0,2,3]]]) if p.F.shape[1]==4 else p.F;A=p.P[T];n=p.N[T];
      for w in((1,0,0),(0,1,0),(0,0,1),(.33,.33,.34),(.5,.5,0),(0,.5,.5),(.5,0,.5),(.66,.17,.17),(.17,.66,.17),(.17,.17,.66)):w=np.array(w)[None,:,None];P.append((A*w).sum(1));N.append((n*w).sum(1))
    s.P=np.concatenate(P);s.N=np.concatenate(N);s.N/=np.maximum(np.linalg.norm(s.N,axis=1,keepdims=True),1e-9);s.t=cKDTree(s.P)
  def __call__(s,p,k=6):
    d,i=s.t.query(p,k=k);e=((p[:,None]-s.P[i])*s.N[i]).sum(2);w=1/(d+1e-4);side=(e*w).sum(1)/w.sum(1);out=side>0;return np.where(out,mn(d[:,0],np.abs(side)+d[:,0]*.4),-d[:,0])
def solid(f,lo,hi,res):
  lo=np.asarray(lo,float);n=np.ceil((np.asarray(hi)-lo)/res).astype(int)+1;g=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*res for i in range(3)],indexing='ij'),-1).reshape(-1,3);d=np.empty(len(g))
  for i in range(0,len(g),400000):d[i:i+400000]=f(g[i:i+400000])
  v,t,_,_=marching_cubes(d.reshape(n),0,spacing=(res,)*3);v=v+lo
  # pull vertices onto the surface and read true normals
  e=res*.35;G=lambda p:np.stack([f(p+np.eye(3)[i]*e)-f(p-np.eye(3)[i]*e) for i in range(3)],1)
  for _ in range(2):N=G(v);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);v=v-N*np.clip(f(v),-res,res)[:,None]*.8
  N=G(v);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);t=t[:,::-1] if np.einsum('ij,ij->i',np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]),N[t[:,0]]).sum()<0 else t;return v,t,N
def trim(v,t,N,n):
  import json,subprocess,os;import people as K
  if len(t)<=n:return v,t,N
  np.concatenate([v,N,np.zeros((len(v),2))],1).astype(np.float32).tofile('/tmp/_v.bin');t.astype(np.uint32).tofile('/tmp/_i.bin');np.zeros(len(t),np.uint32).tofile('/tmp/_p.bin');json.dump(dict(target=int(n),w=[1]),open('/tmp/_j.json','w'));subprocess.check_call(['node',K.HERE+'/simplify.mjs',K.MO]);T=np.fromfile('/tmp/_o.bin',np.uint32).reshape(-1,3);u,i=np.unique(T,return_inverse=True);return v[u],i.reshape(-1,3),N[u]
def part(name,f,lo,hi,res,tri,col,W,size=(200,200),weights=None,bone=None,rough=.6,metal=0,pat=None,mats=None,slot=0,glow=0,wrap=None):
  """f: solid. col or mats(P,N)->rgb,height,rough. W: skin weights from the nearest clothing, or one bone"""
  import people as K
  v,t,N=trim(*solid(f,lo,hi,res),tri);vm,ix,uv=xatlas.parametrize(v.astype(np.float32),t.astype(np.uint32),N.astype(np.float32));P=v[vm];N=N[vm]
  if bone:w=np.zeros((len(P),17));w[:,K.BI[bone]]=1
  else:d,i=W['tree'].query(P,k=6);k=1/(d+1e-3)**2;w=(W['w'][i]*k[...,None]).sum(1);w/=w.sum(1,keepdims=True)
  def pt(p,o,src,P,N,ao,L,K):
    s=o.get('seed',1)+11
    P0=P+np.array([0,L['lo'],0],np.float32)
    if mats:c,h=mats(P0,N,K,L)
    else:c=np.repeat(K.hx(col)[None],len(P),0);h=np.full(len(P),.5,np.float32)
    n2=K.fbm(P,70,4,0,s);n=K.fbm(P,16,4,0,s+1);c=c*(.86+.28*n2)[:,None];h=h+(n2-.5)*.12;ed=sm(.55,.85,n2);c=K.mix(c,c*1.5+.03,ed*.22)
    if o.get('dead',1)>0:
      c=K.mix(c,c*np.array([.45,.38,.30],np.float32)+np.array([.02,.016,.01],np.float32),sm(.45,.7,n)*.75*o.get('dirt',.8));b,fr=paint.blood(P,L,o,K);c=K.mix(c,K.mix(np.array([.11,.010,.008],np.float32)[None].repeat(len(P),0),np.array([.32,.02,.015],np.float32),fr),b*.85)
      if o.get('frost'):f_=sm(.5,.8,n*.55+mx(N[:,1],0)*.5+n2*.2)*o['frost'];c=K.mix(c,np.array([.82,.91,.97],np.float32),f_*.85)
    return np.concatenate([paint.shade(c,ao,1.,(.6,.6,.7)).clip(0,1),np.ones((len(P),1),np.float32)],1),h
  print('     +',name,len(P),'v',len(ix),'t');return K.Part(name,P,ix.astype(int),uv.astype(float),None,w,slot,size,N=N,kind='gear',rough=rough,metal=metal,paint=pt,col=np.ones(3),glow=glow)
def ctx(V,Vg,Nf,parts):
  import people as K
  P=np.concatenate([p.P for p in parts if p.kind in('skin','cloth','shoe') and p.name not in('mouth','sock')]);w=np.concatenate([p.W for p in parts if p.kind in('skin','cloth','shoe') and p.name not in('mouth','sock')]);_,J=K.skeleton(Vg);e=[p for p in parts if p.kind=='eye'][0].P;hd=Vg[(K.BW[:,K.BI['head']]>.9)][:];hd=hd[:];b=Vg[np.unique(K.BF[K.REG=='head'])];b=b[b[:,1]>J['head'][1]+.06]
  return dict(tree=cKDTree(P),w=w,J=J,eL=e[e[:,0]<0].mean(0),eR=e[e[:,0]>0].mean(0),top=b[:,1].max(),front=b[:,2].min(),back=b[:,2].max(),side=np.abs(b[(b[:,1]>e[:,1].mean()+.03)][:,0]).max(),D=Wrap(parts),H=Wrap([p for p in parts if p.name=='head']))
WEB=lambda f=900:(lambda P,K:.5+.12*np.sin(P[:,1]*f)*np.sin((P[:,0]+P[:,2])*f))
# ---------------------------------------------------------------- things to wear
def beanie(c1,c2=None,slouch=.0):
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);y0=C['eL'][1]+.032;zc=(C['front']+C['back'])/2;top=C['top'];D=C['H']
    def f(p):
      d=D(p);tilt=(p[:,2]-zc)*.38;yy=p[:,1]+tilt;rib=.0016*np.sin(np.arctan2(p[:,0],p[:,2]-zc)*46);crown=ell(p,[0,top-.075,zc],[C['side']+.013,.098+slouch,(C['back']-C['front'])/2+.010]);sh=mn(d-.012,crown)-rib;cuff=mx(d-.021-rib,np.abs(yy-y0-.022)-.026);return mx(smin(mx(sh,-(yy-y0-.004)),cuff,.006),-(d-.001))
    return[part('beanie',f,[-.12,y0-.09,C['front']-.05],[.12,top+.06+slouch,C['back']+.05],.0045,900,c1,C,(150,150),bone='head',rough=.92,mats=lambda P,N,K,L:(np.where(((P[:,1]+(P[:,2]-zc)*.38)<y0+.048)[:,None],K.hx(c2 or c1),K.hx(c1))*np.ones((len(P),1),np.float32),.5+.18*np.sin(np.arctan2(P[:,0],P[:,2]-zc)*46*2)+.1*np.sin(P[:,1]*1500)))]
  return g
def bucket(c1,c2):
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);y0=C['eL'][1]+.045;zc=(C['front']+C['back'])/2;top=C['top'];a=C['side']+.012;b=(C['back']-C['front'])/2+.008
    def f(p):
      q=np.hypot(p[:,0]/a,(p[:,2]-zc)/b);r=(q-1)*a;tp=.012*np.clip((p[:,1]-y0)/.09,0,1);crown=mx(r+tp,mx(p[:,1]-top-.014,y0-p[:,1]))-.003;th=np.arctan2(p[:,0],p[:,2]);br=mx(np.abs(p[:,1]-(y0+.006-np.clip(r,0,1)*.62+.004*np.sin(th*5)))-.0026,mx(r-.052,-r-.004));ins=mx(r+tp+.006,p[:,1]-top-.006);return mx(smin(crown,br,.006),-ins)
    def m(P,N,K,L):
      band=np.abs(P[:,1]-y0-.02)<.010;r=(np.hypot(P[:,0]/a,(P[:,2]-zc)/b)-1)*a;st=.5+.16*np.sin(r*900)*(r>.004)+.06*np.sin(P[:,1]*1400);return np.where(band[:,None],K.hx(c2),K.hx(c1)).astype(np.float32),st.astype(np.float32)
    return[part('bucket',f,[-.17,y0-.05,C['front']-.08],[.17,top+.03,C['back']+.08],.0045,1300,c1,C,(180,150),bone='head',rough=.85,mats=m)]
  return g
def shades(frame,lens,h=.019,rnd=.011):
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);e=(C['eL']+C['eR'])/2;w=abs(C['eR'][0]);zf=min(C['eL'][2],C['eR'][2])-.021
    def lensf(p,g=0.):
      q=p.copy();q[:,0]=np.abs(q[:,0]);cz=zf+q[:,0]**2*3.4;return mx(rbox(np.stack([q[:,0],q[:,1],q[:,2]*0],1),[w+.001,e[1]-.002,0],[.027+g,h+g,1],rnd),np.abs(q[:,2]-cz)-.0026-g*.35)
    def fr(p):
      q=p.copy();q[:,0]=np.abs(q[:,0]);rim=mx(lensf(p,.0032),-lensf(p,-.0004)-0*q[:,0]);br=cap(q,[0,e[1]+.005,zf],[w-.024,e[1]+.005,zf+.001],.0026);xt=w+.031;tm=cap(q,[xt,e[1]+.006,zf+xt**2*3.4],[C['side']+.004,e[1]+.004,e[2]+.095],.0026,.0032);return mn(mn(rim,br),tm)
    def lens_():
      # two smooth curved sheets, rather than carved solids, so the reflections run clean
      import people as K
      P=[];N=[];F=[];U=[]
      for s in(-1,1):
        o=len(P);nr,na=5,28
        for r in range(nr+1):
          for a in range(na):
            t=a/na*2*np.pi;c,q=np.cos(t),np.sin(t);k=4.5;m=(abs(c)**k+abs(q)**k)**(-1/k);u,v=c*m*r/nr,q*m*r/nr;x=w+.001+u*.0275;y=e[1]-.002+v*h*1.02;P.append([s*x,y,zf+x*x*3.4-.001]);n=np.array([-s*0-s*x*-6.8*1,-v*.25,-1.]);n[0]=s*(x*6.8+u*.25);N.append(n/np.linalg.norm(n));U.append([u*.5+.5,v*.5+.5])
        for r in range(nr):
          for a in range(na):
            b=(a+1)%na;i,j,k_,l=o+r*na+a,o+r*na+b,o+(r+1)*na+b,o+(r+1)*na+a;F+=[[i,j,k_],[i,k_,l]] if s<0 else[[i,k_,j],[i,l,k_]]
      P=np.array(P);W=np.zeros((len(P),17));W[:,K.BI['head']]=1
      def pt(p,o,src,P_,N_,ao,L,K):g=sm(-.02,.02,P_[:,1]+L['lo']-e[1])[:,None].astype(np.float32);c=K.hx(lens)*(.7+g*1.5);return np.concatenate([c.clip(0,1).astype(np.float32),np.ones((len(P_),1),np.float32)],1),np.full(len(P_),.5,np.float32)
      return K.Part('lens',P,np.array(F),np.array(U),None,W,0,(60,40),N=np.array(N),kind='gear',rough=.08,metal=.35,paint=pt,col=np.ones(3),glow=0)
    lo=[-.10,e[1]-.045,zf-.02];hi=[.10,e[1]+.04,e[2]+.11];return[lens_(),part('frame',fr,lo,hi,.0024,900,frame,C,(70,50),bone='head',rough=.3)]
  return g
def goggles(strap,lens):
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);e=(C['eL']+C['eR'])/2;D=C['H'];z0=e[2]-.02
    def f(p):q=p.copy();q[:,0]=np.abs(q[:,0]);d=D(p);return mx(mx(d-.026,-(d-.002)),mx(rbox(np.stack([q[:,0],q[:,1],q[:,2]*0],1),[0,e[1]+.002,0],[.078,.040,1],.028),q[:,2]-e[2]-.035))
    def ln(p):q=p.copy();q[:,0]=np.abs(q[:,0]);d=D(p);return mx(mx(d-.031,-(d-.02)),mx(rbox(np.stack([q[:,0],q[:,1],q[:,2]*0],1),[0,e[1]+.002,0],[.068,.031,1],.022),q[:,2]-e[2]-.02))
    def st(p):d=D(p);return mx(mx(d-.009,-(d-.001)),mx(np.abs(p[:,1]-e[1]-.002)-.017,-(p[:,2]-e[2]-.015)))
    lo=[-.12,e[1]-.06,C['front']-.06];hi=[.12,e[1]+.06,C['back']+.03];return[part('gogframe',f,lo,hi,.0042,500,'#17191d',C,(70,60),bone='head',rough=.5),part('goglens',ln,lo,hi,.004,260,lens,C,(70,50),bone='head',rough=.05,metal=.7),part('gogstrap',st,lo,hi,.004,320,strap,C,(120,40),bone='head',rough=.9)]
  return g
def policecap(c='#141a26'):
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);y0=C['eL'][1]+.046;zc=(C['front']+C['back'])/2;a=C['side']+.008;b=(C['back']-C['front'])/2+.006
    def f(p):
      th=(p[:,2]-zc)*.16;y=p[:,1]+th;q=np.hypot(p[:,0]/a,(p[:,2]-zc)/b);r=(q-1)*a;band=mx(np.abs(y-y0-.018)-.020,mx(r-.004,-r-.004));cr=mx(np.hypot(mx(r-.022,0),(y-y0-.052)*1.5)-.020,-99);disc=mx(r-.024,np.abs(y-y0-.054)-.0135)-.004;slope=mx(mx(r-.004-(y-y0-.03)*1.1,y-y0-.056),y0+.03-y);v=mx(mx(np.abs(y-y0-.004+np.clip(-(p[:,2]-zc)-b*.72,0,1)*.62)-.0024,r-.046+np.abs(p[:,0])**2*4.2),mx(-r-.002,p[:,2]-zc+b*.42));return mn(smin(mn(band,slope),disc,.006),v)
    def bd(p):return mn(ell(p,[0,y0+.044,zc-b-.018],[.014,.019,.006]),1e9)
    def m(P,N,K,L):
      y=P[:,1]+(P[:,2]-zc)*.16;q=np.hypot(P[:,0]/a,(P[:,2]-zc)/b);r=(q-1)*a;band=(np.abs(y-y0-.018)<.013)&(np.abs(r)<.008);vis=(y<y0+.006)&(P[:,2]<zc-b*.4)&(r>.004);col=np.where(band[:,None],K.hx('#7a1c22'),np.where(vis[:,None],K.hx('#08090b'),K.hx(c))).astype(np.float32);tw=np.sin((P[:,0]+P[:,2])*2400)*.5+.5;pipe=K.sm(.0022,.0010,np.abs(np.hypot(P[:,0]/(a+.024),(P[:,2]-zc)/(b+.024))-1)*a)*(y>y0+.045);col=col*(.86+.22*tw*(~vis))[:,None];col=K.mix(col,K.hx('#2b3650'),pipe*.8);return col.astype(np.float32),(.5+.035*tw*(~vis)).astype(np.float32)
    lo=[-.16,y0-.05,C['front']-.09];hi=[.16,y0+.11,C['back']+.06];return[part('pcap',f,lo,hi,.0045,1500,c,C,(200,160),bone='head',rough=.6,mats=m),part('badge',bd,[-.03,y0,zc-b-.05],[.03,y0+.08,zc-b+.01],.003,90,'#c9a24a',C,(30,34),bone='head',rough=.28,metal=.9)]
  return g
def vest(c='#12161c',pouch=True,plate=True,hi=.0,label=None,trimc=None,mol=True):
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];J=C['J'];ys=J['shL'][1];yb=J['spine'][1]-.005;xs=abs(J['shL'][0])
    def body(p):
      d=D(p);ax=np.abs(p[:,0]);arm=mx(ax-(xs-.028)-np.clip(ys-.10-p[:,1],0,.10)*.55,-99);neck=np.hypot(p[:,0]*1.0,(p[:,1]-(ys+.075))*.85+np.clip(-p[:,2]-.02,0,1)*.9)-.092;return mx(mx(d-.026,-(d-.003)),mx(mx(arm,yb-p[:,1]),mx(p[:,1]-ys-.075,-neck)))
    P=[];pl=[]
    def plates(p):
      o=np.full(len(p),9.);d=D(p)
      if plate:
        for s in(-1,1):o=mn(o,mx(mx(d-.041,-(d-.02)),mx(rbox(np.stack([p[:,0],p[:,1],p[:,2]*0],1),[0,(ys+yb)/2+.012,0],[.112,.128,1],.03),p[:,2]*s+.02)))
      if pouch:
        for x,w,h,y in((-.078,.030,.052,yb+.072),(-.008,.030,.052,yb+.072),(.062,.030,.052,yb+.072),(.082,.022,.030,ys-.075)):o=mn(o,mx(mx(d-.066,-(d-.03)),mx(rbox(np.stack([p[:,0],p[:,1],p[:,2]*0],1),[x,y,0],[w,h,1],.008),p[:,2]+.03)))
      return o
    f=lambda p:mn(body(p),plates(p))
    def m(P_,N,K,L):
      d=np.zeros(len(P_));col=np.repeat(K.hx(c)[None],len(P_),0);y=P_[:,1];h=.5+.10*np.sin(P_[:,0]*1900)*np.sin(y*1900)
      if mol:r=((y-yb)/.026)%1;w=sm(.0,.12,r)*sm(.62,.5,r);inn=(np.abs(P_[:,0])<.115)&(y<ys-.02);st=sm(.42,.5,np.abs(((P_[:,0]/.038)%1)-.5));h=h+np.where(inn,w*.35-w*st*.25,0);col=K.mix(col,col*.62,np.where(inn,(1-w)*.75+w*st*.4,0).astype(np.float32))
      if hi:s=np.abs(y-(yb+.155))<.018;col[s]=K.hx('#cfd6d8')
      if trimc:s=(np.abs(P_[:,0])>.118)&(np.abs(P_[:,0])<.126);col[s]=K.hx(trimc)
      if label:
        import cv2
        for s,(tx,yy,ww) in label.items():
          im=np.zeros((64,256),np.uint8);(tw,th),_=cv2.getTextSize(tx,cv2.FONT_HERSHEY_DUPLEX,1.7,4);cv2.putText(im,tx,((256-tw)//2,(64+th)//2),cv2.FONT_HERSHEY_DUPLEX,1.7,255,4,cv2.LINE_AA);yc=yb+yy;ok=(P_[:,2]*s>.03)&(np.abs(y-yc)<ww/8)&(np.abs(P_[:,0])<ww/2)&(N[:,2]*s>.3);u=((P_[:,0]*s)/ww+.5)*255;v=(.5-(y-yc)/(ww/4))*63;a=im[v.clip(0,63).astype(int),u.clip(0,255).astype(int)]/255.;pn=(np.abs(y-yc)<ww/8)&ok;col[pn]=K.hx('#0b0d10');h=np.where(pn,.62,h);col=K.mix(col,K.hx('#dfe6ea'),np.where(ok,a,0).astype(np.float32))
      return col.astype(np.float32),h.astype(np.float32)
    lo=[-.26,yb-.02,-.26];hi_=[.26,ys+.10,.26];return[part('vest',f,lo,hi_,.0062,3200,c,C,(330,330),rough=.8,mats=m)]
  return g
def belt(c='#15120f',kit=True,y=.055,buckle='#8d949a',w=.022):
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];yc=C['J']['hips'][1]+y;tl=lambda p:p[:,1]-yc+p[:,2]*.10
    def f(p):
      d=D(p);o=mx(mx(d-.012,-(d+.004)),np.abs(tl(p))-w)
      if kit:
        for a,ww,hh,t in((-1.25,.030,.045,.050),(-.62,.026,.036,.040),(.62,.026,.036,.040),(1.35,.034,.075,.052),(2.5,.030,.040,.044),(-2.4,.034,.030,.044)):
          an=np.arctan2(p[:,0],-p[:,2]);da=(an-a+np.pi)%(2*np.pi)-np.pi;o=mn(o,mx(mx(d-t,-(d-.004)),mx(np.abs(da)*.155-ww,np.abs(p[:,1]-yc+hh*.35)-hh)))
      return o
    r=[part('belt',f,[-.27,yc-.14,-.27],[.27,yc+.07,.27],.0055,1500 if kit else 600,c,C,(230,110),rough=.42)]
    zf=None;q=C['D'].P;k=(np.abs(q[:,0])<.03)&(np.abs(q[:,1]-yc)<.02);zf=q[k][:,2].min();r.append(part('buckle',lambda p:rbox(p,[0,yc,zf-.014],[.024,w*.95,.005],.003),[-.04,yc-.04,zf-.03],[.04,yc+.04,zf+.01],.0035,60,buckle,C,(30,26),bone='hips',rough=.25,metal=.9));return r
  return g
def pillow(c):
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);n=C['J']['head']+[0,-.045,.012]
    def f(p):q=np.hypot(p[:,0],(p[:,2]-n[2])*.95);a=np.hypot(q-.088,(p[:,1]-n[1]-.0+p[:,2]*-.25)*.92)-.043;gap=mx(-(p[:,2]-n[2]+.075),np.abs(p[:,0])-.030);return mx(a,-gap)
    return[part('pillow',f,[-.16,n[1]-.09,n[2]-.16],[.16,n[1]+.09,n[2]+.16],.006,900,c,C,(130,130),bone='chest',rough=.95)]
  return g
def chain(c='#d9a441'):
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];ys=C['J']['shL'][1]
    def f(p):
      ax=np.abs(p[:,0]);yl=ys+.035-.165*np.clip(1-ax/.115,0,1)**.8;d=D(p);s=np.arctan2(ax,1)*300;return mx(mx(d-.010,-(d-.001)),mx(np.abs(p[:,1]-yl)-.011-.003*np.sin(p[:,1]*330+ax*200),np.maximum(p[:,2],ax-.13)))
    q=D.P;k=(np.abs(q[:,0])<.03)&(np.abs(q[:,1]-(ys-.155))<.03);z=q[k][:,2].min();md=lambda p:mx(np.hypot(p[:,0],p[:,1]-(ys-.155))-.032,np.abs(p[:,2]-z+.008)-.006)
    return[part('chain',f,[-.17,ys-.17,-.25],[.17,ys+.08,.05],.0042,900,c,C,(110,90),rough=.25,metal=.95),part('medal',md,[-.05,ys-.2,z-.03],[.05,ys-.1,z+.01],.004,140,c,C,(44,44),bone='chest',rough=.22,metal=.95)]
  return g

# ---------------------------------------------------------------- the hero's kit
def _strap(d,t0,t1,x,w):return mx(mx(d-t1,-(d-t0)),np.abs(x)-w)
def collar(c):
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);n=C['J']['head'];ys=C['J']['shL'][1]
    def f(p):
      z=p[:,2]-n[2]-.004;y=p[:,1];r=np.hypot(p[:,0]*1.0,z*.94);t=np.clip((y-ys-.02)/.10,0,1);an=np.arctan2(p[:,0],-z);R=.080+.034*t**1.4+.020*np.exp(-(an/.6)**2)*t;top=ys+.146-.022*np.exp(-(an/.55)**2)+.014*np.cos(an)+.010*np.sin(an*2)**2;op=(.014+.080*np.clip((y-ys-.02)/.10,0,1)**.8)-np.abs(p[:,0]);op=np.where(z<0,op,-1);return mx(mx(np.abs(r-R)-.0055,mx(y-top,ys+.005-y)),op)
    def m(P,N,K,L):
      y=P[:,1];z=P[:,2]-n[2]-.004;an=np.arctan2(P[:,0],-z);st=np.abs(((y-ys)/.026)%1-.5)>.46;h=.5+.05*np.sin(y*1500)-.2*st;return np.repeat(K.hx(c)[None],len(P),0)*((1-.35*st)*1.45*(1+.9*sm(ys+.05,ys+.0,y)))[:,None].astype(np.float32),h.astype(np.float32)
    return[part('collar',f,[-.14,ys-.01,n[2]-.14],[.14,ys+.18,n[2]+.15],.0042,2200,c,C,(220,140),bone='chest',rough=.72,mats=m,slot=2)]
  return g
def harness(c='#17181b',b='#8f979c'):
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];ys=C['J']['shL'][1];yb=C['J']['spine'][1];x0=.092
    def f(p):
      d=D(p);ax=np.abs(p[:,0]);o=mx(_strap(d,.001,.009,ax-x0-.018*np.clip((ys-p[:,1])/.3,-.5,1),.019),mx(yb-.02-p[:,1],-9));ch=mx(_strap(d,.001,.009,p[:,1]-(ys-.115),.014),ax-.10);bk=mx(_strap(d,.001,.010,p[:,1]-(ys-.10),.017),mx(ax-.11,-p[:,2]));o=mn(mn(o,ch),bk)
      for y in(ys-.055,ys-.175):o=mn(o,mx(mx(d-.015,-(d-.004)),mx(np.abs(ax-x0-.004)-.024,np.abs(p[:,1]-y)-.013)))
      o=mn(o,mx(mx(d-.034,-(d-.004)),mx(np.abs(p[:,0]-.112)-.022,mx(np.abs(p[:,1]-ys+.235)-.036,p[:,2]))));o=mn(o,mx(mx(d-.030,-(d-.004)),mx(np.abs(p[:,0]+.112)-.026,mx(np.abs(p[:,1]-ys+.240)-.030,p[:,2]))));return o
    def m(P,N,K,L):
      ax=np.abs(P[:,0]);y=P[:,1];col=np.repeat(K.hx(c)[None],len(P),0);h=.5+.12*np.sin(y*1500)*np.sin(P[:,0]*1500)
      for yy in(ys-.055,ys-.175):k=(np.abs(ax-x0-.004)<.026)&(np.abs(y-yy)<.0145);kk=k&((np.abs(y-yy)>.007)|(np.abs(ax-x0-.004)>.017));col[kk]=K.hx(b);h=np.where(kk,.7,h)
      st=(np.abs(np.abs(ax-x0-.018*np.clip((ys-y)/.3,-.5,1))-.0145)<.0012);col=K.mix(col,K.hx('#4a4e54'),(st*.8).astype(np.float32));return col,h.astype(np.float32)
    return[part('harness',f,[-.20,yb-.03,-.24],[.20,ys+.09,.22],.0048,4200,c,C,(330,240),rough=.55,mats=m)]
  return g
def kneepads(c='#131518'):
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];out=[]
    for S,s in(('L',-1),('R',1)):
      k=C['J']['kn'+S]+[0,.015,0]
      def f(p,k=k):
        d=D(p);x=p[:,0]-k[0];y=p[:,1]-k[1];e=np.sqrt((x/.062)**2+(y/.088)**2)-1;fr=p[:,2]-k[2]+.01;pad=mx(mx(d-.016-.016*np.clip(-e,0,1)**.5,-(d-.001)),mx(e*.06,fr));rim=mx(mx(d-.021,-(d-.001)),mx(np.abs(e+.10)*.06-.006,fr));cap_=mx(mx(d-.036,-(d-.01)),mx((np.sqrt((x/.036)**2+((y-.004)/.050)**2)-1)*.04,fr));o=smin(mn(pad,rim),cap_,.006)
        for yy in(.052,-.056):o=mn(o,mx(_strap(d,.0,.0075,y-yy,.013),np.abs(x)-.09))
        return o
      def m(P,N,K,L,k=k):
        x=P[:,0]-k[0];y=P[:,1]-k[1];e=np.sqrt((x/.062)**2+(y/.088)**2)-1;hard=(e<-.02)&(P[:,2]<k[2]-.012);col=np.where(hard[:,None],K.hx(c)*1.5,K.hx('#1a1b1e')).astype(np.float32);sc=K.sm(.80,.9,K.fbm(P,(160,30,160),3,1,77));col=K.mix(col,col*2.4+.05,(sc*hard*.7).astype(np.float32));return col,np.where(hard,.55,.5+.12*np.sin(y*1400)).astype(np.float32)
      out.append(part('knee'+S,f,[k[0]-.11,k[1]-.12,k[2]-.16],[k[0]+.11,k[1]+.12,k[2]+.14],.0048,1300,c,C,(130,130),rough=.42,mats=m))
    return out
  return g
def boots(c='#1c1c20',top=.235):
  def g(V,Vg,Nf,parts):
    import people as K
    leg=K.BF[(K.BG=='body')][Vg[K.BF[K.BG=='body']][:,:,1].mean(1)<Vg[:,1].min()+.55];NN=K.normals(Vg,leg);NN=np.concatenate([NN,np.zeros((len(Vg)-len(NN),3))]);LG=type('q',(),dict(P=Vg,F=leg,N=NN,kind='skin',name='leg'))
    C=ctx(V,Vg,Nf,parts);D=Wrap([LG]);lo=min(p.P[:,1].min() for p in parts);out=[]
    for S,s in(('L',-1),('R',1)):
      a=C['J']['ft'+S]
      def f(p,a=a):
        d=D(p);y=p[:,1]-lo;fold=.0022*np.sin(y*95+np.sin(p[:,0]*40)*1.2)*sm(.08,.14,y)*sm(top,.2,y);sh=mx(d-.015-fold-.004*sm(top-.035,top-.012,y),y-top-.012*np.cos((p[:,2]-a[2])*20));sole=mx(d-.026,y-.034);heel=mx(mx(d-.027,y-.046),-(p[:,2]-a[2]+.005));toe=mx(d-.021,mx(y-.062,p[:,2]-a[2]+.125));lug=.0035*((np.sin(p[:,2]*260)>.2)&(y<.014));return mx(mn(smin(sh,toe,.005),mn(sole,heel)),-(y+.004-lug))
      def m(P,N,K,L,a=a):
        y=P[:,1]-lo;x=P[:,0]-a[0];z=P[:,2]-a[2];col=np.repeat(K.hx(c)[None],len(P),0);n=K.fbm(P,(50,90,50),4,1,91);h=.5+(n-.6)*.35;sole=y<.029;col[sole]=K.hx('#0a0a0b');fr=(z<-.02)&(np.abs(x)<.030)&(y>.075)&(y<top-.01)&(N[:,2]<-.15)|((np.abs(x)<.026)&(y>.06)&(y<.12)&(z<-.02)&(z>-.13)&(N[:,1]>.3));t=np.where(z>-.045,y,.075+(-.045-z)*.75);la=np.abs(((t+np.abs(x)*.42)/.0165)%1-.5)<.17;col=np.where((fr&la)[:,None],K.hx('#3a3c40'),np.where(fr[:,None],K.hx('#0d0d0f'),col)).astype(np.float32);h=np.where(fr&la,.85,np.where(fr,.35,h));e=np.abs(np.abs(x)-.031)<.004;col[e&(y>.075)&(y<top-.01)&(z<-.01)&(np.abs(((t)/.0165)%1-.5)<.2)]=K.hx('#8a8f94');w=np.abs(y-.031)<.0022;col[w]=K.hx('#3a3a38');sc=K.sm(.55,.8,K.fbm(P,40,4,0,93))*(y<.09);col=K.mix(col,col*1.9+.03,(sc*.45).astype(np.float32));return col.astype(np.float32),h.astype(np.float32)
      out.append(part('boot'+S,f,[a[0]-.11,lo-.008,a[2]-.27],[a[0]+.11,lo+top+.03,a[2]+.13],.0052,2600,c,C,(240,240),rough=.40,mats=m))
    return out
  return g
def cargo(c='#1d1f23'):
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];J=C['J'];out=[];tl,tr=J['thL'],J['thR'];kl,kr=J['knL'],J['knR'];y1=tl[1]-.17;y2=tr[1]-.165
    def pk(p):d=D(p);x=p[:,0]-tl[0];z=p[:,2]-tl[2];an=np.arctan2(-x,-z);da=an-1.25;b=mx(mx(d-.026,-(d-.0)),mx(np.abs(da)*.085-.056,np.abs(p[:,1]-y1)-.076));fl=mx(mx(d-.032,-(d-.0)),mx(np.abs(da)*.085-.060,np.abs(p[:,1]-y1-.052)-.026));return mx(mn(b,fl),x+.005)
    def pm(P,N,K,L):y=P[:,1]-y1;h=.5+(K.fbm(P,(60,30,60),4,1,95)-.6)*.4;col=np.repeat(K.hx(c)[None],len(P),0);x=P[:,0]-tl[0];z=P[:,2]-tl[2];da=np.arctan2(-x,-z)-1.25;st=(np.abs(np.abs(da)*.085-.050)<.0012)|(np.abs(y-.032)<.0012);col=K.mix(col,K.hx('#44474c'),(st*.7).astype(np.float32));b=(np.hypot(np.abs(np.abs(da)*.085-.034),y-.041)<.006);col[b]=K.hx('#7d8388');return col,h.astype(np.float32)
    out.append(part('cargo',pk,[tl[0]-.16,y1-.10,tl[2]-.15],[tl[0]+.02,y1+.10,tl[2]+.15],.005,700,c,C,(130,130),rough=.85,mats=pm))
    def ho(p):
      d=D(p);x=p[:,0]-tr[0];z=p[:,2]-tr[2];an=np.arctan2(x,-z);da=an-1.55;y=p[:,1]-y2;pl=mx(mx(d-.012,-(d-.0)),mx(np.abs(da)*.085-.058,np.abs(y)-.078));hb=mx(mx(d-.050,-(d-.004)),mx(np.abs(da-.05+y*1.2)*.09-.030,np.abs(y+.012)-.072));gr=mx(mx(d-.046,-(d-.016)),mx(np.abs(da-.42-y*2.0)*.09-.019,np.abs(y-.092)-.040));o=mn(mn(pl,hb),gr)
      for yy in(.030,-.052):o=mn(o,_strap(d,.0,.0075,y-yy,.014))
      return mx(o,-(x+.105))
    def hm(P,N,K,L):y=P[:,1]-y2;x=P[:,0]-tr[0];d=np.hypot(x,P[:,2]-tr[2]);h=.5+.1*np.sin(y*1400);col=np.repeat(K.hx('#141517')[None],len(P),0);gr=(y>.066);col[gr]=K.hx('#24272b');h=np.where(gr,.5+.3*(np.sin(y*900)*np.sin(P[:,2]*900)),h);return col,h.astype(np.float32)
    out.append(part('holster',ho,[tr[0]-.11,y2-.11,tr[2]-.16],[tr[0]+.17,y2+.15,tr[2]+.16],.005,1700,c,C,(180,150),rough=.5,mats=hm));return out
  return g
def knuckles(c='#1b1d21'):
  """a moulded guard across the back of each hand"""
  def g(V,Vg,Nf,parts):
    import people as K
    C=ctx(V,Vg,Nf,parts);out=[];Gm=np.array([-.1,.1,-.1]);jt=lambda b,e='head':Vg[K.JV[K.SK['bones'][b][e]]].mean(0);H=Wrap([p for p in parts if p.name=='hand'])
    for S in'RL':# MakeHuman's own left and right, which match ours after turning round
      w=jt('wrist.'+S);kn=[jt(f'finger{i}-1.{S}') for i in(2,3,4,5)];mid=(kn[1]+kn[2])/2;n=np.cross(kn[0]-w,kn[3]-w);n/=np.linalg.norm(n);tip=jt('finger3-3.'+S,'tail')
      if n@(tip-mid)>0:n=-n
      def f(p,kn=kn,n=n,mid=mid,w=w):
        d=H(p);o=np.full(len(p),9.)
        for q in kn:o=mn(o,mx(np.linalg.norm(p-q-n*.004,axis=1)-.0135,d-.013))
        u=(w-mid)/np.linalg.norm(w-mid);t=(p-mid)@u;o=smin(o,mx(mx(np.abs(t-.032)-.018,d-.0085),np.linalg.norm(p-mid-u*.03-n*.012,axis=1)-.034),.004);return mx(mx(o,-(d-.0005)),-((p-mid)@n-.002))
      a=np.array(kn+[w]);out.append(part('knuck'+S,f,a.min(0)-.035,a.max(0)+.035,.0030,420,c,C,(60,60),bone='h'+S,rough=.35))
    return out
  return g
def sheath(c='#14171c'):
  def g(V,Vg,Nf,parts):return[]
  return g

def tousle(n=300,length=.040,seed=3,wd=.0092,lie=.20,size=None):
  """a head of hair in locks: each one a curved card of single strands that thins out toward its tips. It covers the whole cap,
  long and swept on top, short and flat down the sides and the nape"""
  def g(V,Vg,Nf,parts):
    import people as K
    hp=[p for p in parts if p.kind=='hair'][0];rng=np.random.default_rng(seed);T=np.concatenate([hp.F[:,[0,1,2]],hp.F[:,[0,2,3]]]) if hp.F.shape[1]==4 else hp.F;C=ctx(V,Vg,Nf,parts);eye=C['eL'];zc=(C['front']+C['back'])/2;top=C['top'];cen=np.array([0,top-.085,zc]);bz=C['back']-zc
    A=hp.P[T];ct=A.mean(1);bk=np.clip((ct[:,2]-zc)/bz,0,1);ok=ct[:,1]>eye[1]+.045-.085*bk;T=T[ok];ct=ct[ok];ar=np.linalg.norm(np.cross(hp.P[T[:,1]]-hp.P[T[:,0]],hp.P[T[:,2]]-hp.P[T[:,0]]),axis=1);up=np.clip((ct[:,1]-eye[1]+.02)/.11,.40,1);i=rng.choice(len(T),n,p=ar*up/(ar*up).sum());P=[];N=[];F=[];U=[]
    for q_,j in enumerate(i):
      w=rng.dirichlet([1,1,1]);r=(hp.P[T[j]]*w[:,None]).sum(0);o=r-cen;o/=np.linalg.norm(o);r=r-o*.004;t=np.clip((r[1]-eye[1]-.05)/.07,0,1);fr=np.clip((zc-r[2])/.09,-1,1);part_=np.sign(r[0]+.018)
      tg=np.array([.30*part_*t+.06*np.sign(r[0]),-.10*t-1.0*(1-t),-.80*t*(1 if fr>-.2 else .15)+(.30 if fr<0 else .05)*(1-t)]);tg-=o*(tg@o);tg/=np.linalg.norm(tg)+1e-9
      d=o*(.05+lie*t*(.7+.6*rng.random()))+tg+np.array([0,.30*t*(fr>.35),0])+rng.normal(0,.05+.11*t,3);d/=np.linalg.norm(d);L=length*(.60+.70*rng.random())*(.42+.70*t)*(1+.30*max(fr,0)*t);hw0=wd*(.7+.6*rng.random());side=np.cross(d,o);side/=np.linalg.norm(side)+1e-9;nn=np.cross(side,d);nn*=np.sign(nn@o) or 1;bend=(o*-(.16+.40*t)+np.array([0,-.22,0])+side*rng.normal(0,.30))*L*.55;b=len(P);S=4
      for k in range(S+1):
        u=k/S;c=r+d*L*u+bend*u*u;hw=hw0*(1-.45*u)*min(1,.6+u*2)
        for q,lift in((-1,0),(0,.0016*(1-.5*u)),(1,0)):P.append(c+side*hw*q+nn*lift);z=o+side*q*.28+nn*.35+d*.12;N.append(z/np.linalg.norm(z));U.append([(q+1)/2*.046+.002+(q_%20)*.05,u])
      for k in range(S):
        for q in(0,1):a=b+k*3+q;F+=[[a,a+1,a+4],[a,a+4,a+3]]
    P=np.array(P);W=np.zeros((len(P),17));W[:,K.BI['head']]=1
    def pt(p,o,src,P_,N_,ao,L_,K):
      U0=p.at(np.array(p.uv[:,0]));V0=p.at(np.array(p.uv[:,1])).clip(0,1);col=np.floor(U0*20);x=(U0*20)%1;n1=K.fbm(np.stack([U0*20*6.5,V0*1.4,col*3.7],1),1.,2,0,7);n3=K.fbm(np.stack([U0*20*15.,V0*1.1,col*9.1],1),1.,2,0,17);n2=K.fbm(P_,30,2,0,8);s_=.6*n1+.4*n3
      e=np.abs(x-.5)*2;a=sm(-.05,.07,s_-(.22+.46*V0**1.25+.22*e**3+.25*sm(.93,1.,V0)));c=(.42+.95*n3)*(.52+.66*V0**.7)*(.80+.40*n2)*(1 if o.get('hairc')=='#ffffff' else .30*o.get('hairg',2.4))
      return np.concatenate([((c*(.55+.45*ao))[:,None]*(K.hx(o['hairc']) if 'hairc' in o else np.array([.23,.17,.13],np.float32))).clip(0,1),a[:,None]],1).astype(np.float32),(.30+.45*s_).astype(np.float32)
    print('     + tousle',len(P),'v',len(F),'t');return[K.Part('tousle',P,np.array(F),np.array(U),None,W,3,size or ((420,150) if n>600 else (330,110)),N=np.array(N),kind='lock',rough=.70,metal=0,paint=pt,col=np.ones(3),glow=0)]
  return g

def locks(n=46,length=.16,seed=5,w=.0036):
  """long hair coming apart: loose strands hanging round the face and over the shoulders"""
  def g(V,Vg,Nf,parts):
    import people as K
    hp=[p for p in parts if p.kind=='hair'][0];rng=np.random.default_rng(seed);T=np.concatenate([hp.F[:,[0,1,2]],hp.F[:,[0,2,3]]]) if hp.F.shape[1]==4 else hp.F;C=ctx(V,Vg,Nf,parts);eye=C['eL'];zc=(C['front']+C['back'])/2;top=C['top'];cen=np.array([0,top-.085,zc])
    ct=hp.P[T].mean(1);fr=(ct[:,2]<zc+.02);hi=(ct[:,1]>eye[1]+.02);k=np.where(fr&hi&(np.abs(ct[:,0])>.022),1.,np.where(ct[:,1]>eye[1]-.08,.6,.15));i=rng.choice(len(T),n,p=k/k.sum());P=[];N=[];F=[];U=[]
    for q_,j in enumerate(i):
      r=(hp.P[T[j]]*rng.dirichlet([1,1,1])[:,None]).sum(0);o=r-cen;o[1]*=.4;o/=np.linalg.norm(o);d=np.array([o[0]*.10+np.sign(r[0])*.10,-1.,o[2]*.05])+rng.normal(0,.055,3);d/=np.linalg.norm(d);side=np.cross(d,o);side/=np.linalg.norm(side)+1e-9;nn=np.cross(side,d);L=length*(.45+.9*rng.random());hw0=w*(.5+.8*rng.random());ph=rng.random()*6;b=len(P);S=5
      for k_ in range(S+1):
        u=k_/S;c=r+o*(-.004*(1-u)**4+.010*np.sin(u*2.6))+d*L*u+side*.007*np.sin(ph+u*4.5)*u;hw=hw0*(1-u)**.6*min(1,.12+u*3.2)
        for q,lift in((-1,0),(0,.0018*(1-u)),(1,0)):P.append(c+side*hw*q+o*lift);m=o*.9+side*q*.6;N.append(m/np.linalg.norm(m));U.append([(q+1)/2*.045+(q_%20)*.05,u])
      for k_ in range(S):
        for q in(0,1):a=b+k_*3+q;F+=[[a,a+1,a+4],[a,a+4,a+3]]
    P=np.array(P);W=np.zeros((len(P),17));W[:,K.BI['head']]=1
    def pt(p,o,src,P_,N_,ao,L_,K):
      U0=p.at(np.array(p.uv[:,0]));V0=p.at(np.array(p.uv[:,1]));n1=K.fbm(np.stack([U0*420,V0*3,U0*0],1),1.,3,0,7);c=(.35+.95*n1)*(.75+.45*V0)*.46*max(2.2,o.get('hairg',2.4));return np.concatenate([((c*(.6+.4*ao))[:,None]*(K.hx(o['hairc']) if 'hairc' in o else np.array([.23,.17,.13],np.float32))).clip(0,1),np.ones((len(P_),1))],1).astype(np.float32),(.35+.3*n1).astype(np.float32)
    print('     + locks',len(P),'v',len(F),'t');return[K.Part('locks',P,np.array(F),np.array(U),None,W,3,(130,60),N=np.array(N),kind='lock',rough=.72,metal=0,paint=pt,col=np.ones(3),glow=0)]
  return g
def wrist(c='#1c1e20'):
  """the glove's own cuff, drawn tight with a strap and a pull tab"""
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=Wrap([p for p in parts if p.kind=='cloth' or p.name=='hand']);out=[]
    for S in'LR':
      e,h=C['J']['el'+S],C['J']['h'+S];u=(e-h)/np.linalg.norm(e-h);z=np.array([0,0,-1.]);z=z-u*(z@u);z/=np.linalg.norm(z);x=np.cross(u,z)
      def q(p,h=h,u=u,z=z,x=x):r=p-h;return r@u,np.arctan2(r@x,r@z),r
      def f(p,q=q):
        t,a,r=q(p);d=D(p);o=mx(mx(d-.0042,-(d-.0002)),np.abs(t-.040)-.034);o=mn(o,mx(mx(d-.0066,-(d-.002)),np.abs(t-.030)-.0115));return mn(o,mx(mx(d-.0092,-(d-.003)),mx(np.abs(t-.030)-.0135,np.abs(a-.35)*.032-.017)))
      def m(P,N,K,L,q=q):
        t,a,r=q(P);n=K.fbm(P,(70,70,70),4,1,121);kn=np.sin(a*150)*np.sin(t*4200);col=K.hx(c)*(.72+.5*n+.10*kn)[:,None];H=.5+.04*kn;st=np.abs(t-.030)<.0125;ww=np.sin(t*5200)*.5+.5;col=np.where(st[:,None],K.hx('#2a2c2e')*(.7+.4*ww+.3*n)[:,None],col);H=np.where(st,.55+.06*ww,H);tb=(np.abs(t-.030)<.0140)&(np.abs(a-.35)*.032<.0172);col=np.where(tb[:,None],K.hx('#131415')*(.8+.6*n)[:,None],col);H=np.where(tb,.72,H);ed_=np.exp(-((np.abs(t-.030)-.0100)/.0007)**2)*tb+np.exp(-((np.abs(a-.35)*.032-.0140)/.0007)**2)*tb;th=np.clip(ed_,0,1)*(np.sin((t+a*.032)*3000)>-.2);col=K.mix(col,K.hx('#6a685e'),(th*.8).astype(np.float32));hm=np.exp(-((np.abs(t-.040)-.0315)/.0011)**2);col=col*(1-.5*hm)[:,None];return col.astype(np.float32),(H-.25*hm).astype(np.float32)
      out.append(part('cuff'+S,f,np.minimum(h,h+u*.1)-.07,np.maximum(h,h+u*.1)+.07,.0032,1700,c,C,(230,140),rough=.94,mats=m))
    return out
  return g
def cuffs(c='#191a1d'):
  """strapped leather over the end of each sleeve"""
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=Wrap([p for p in parts if p.kind=='cloth' or p.name=='hand']);out=[]
    for S in'LR':
      e,h=C['J']['el'+S],C['J']['h'+S];u=(e-h)/np.linalg.norm(e-h);z=np.array([0,0,-1.]);z=z-u*(z@u);z/=np.linalg.norm(z);x=np.cross(u,z)
      def q(p,h=h,u=u,z=z,x=x):r=p-h;return r@u,np.arctan2(r@x,r@z),r
      def f(p,q=q):
        t,a,r=q(p);d=D(p);o=mx(mx(d-.0065,-(d-.0005)),np.abs(t-.052)-.036);o=mx(o,-(np.abs(((a+np.pi)%(2*np.pi))-np.pi-2.2)*.035-.004))
        for y in(.034,.070):o=mn(o,mx(mx(d-.0115,-(d-.002)),np.abs(t-y)-.0075));o=mn(o,mx(mx(d-.0165,-(d-.005)),mx(np.abs(t-y)-.0105,np.abs(a-.35)*.035-.009)))
        return o
      def m(P,N,K,L,q=q):
        t,a,r=q(P);col=np.repeat(K.hx(c)[None],len(P),0);h_=.5+(K.fbm(P,(90,90,90),4,1,121)-.6)*.4
        for y in(.034,.070):k=np.abs(t-y)<.0085;col[k]=K.hx('#0e0f11');b=(np.abs(t-y)<.0115)&(np.abs(a-.35)*.035<.010);b2=b&((np.abs(t-y)>.0055)|(np.abs(a-.35)*.035>.0055));col[b2]=K.hx('#9aa2a8');h_=np.where(b2,.75,h_)
        for y in(.022,.052,.082):s=np.hypot(t-y,((a*7/3.1416)%1-.5)*.014)<.0026;col[s]=K.hx('#858d93');h_=np.where(s,.85,h_)
        e_=np.minimum(np.abs(t-.0185),np.abs(t-.0855))<.0016;col=K.mix(col,K.hx('#4a4d52'),(e_*.8).astype(np.float32));w=K.sm(.6,.85,K.fbm(P,50,4,0,122));return K.mix(col,col*2.+.02,(w*.4).astype(np.float32)),h_.astype(np.float32)
      out.append(part('cuff'+S,f,np.minimum(h,h+u*.1)-.07,np.maximum(h,h+u*.1)+.07,.0036,1500,c,C,(170,110),rough=.45,mats=m))
    return out
  return g
# ---------------------------------------------------------------- the Bear: hair combed by hand, a beard, and what he took from the north
def _tris(p):return np.concatenate([p.F[:,[0,1,2]],p.F[:,[0,2,3]]]) if p.F.shape[1]==4 else p.F
def _comb(name,r,o,D,flow,length,wd,rng,S=4,rest=.006,rise=.010,size=(420,170),kind='lock',grey=0,fall=0,bone=('head',),W=None,look=None,hairs=30,hw_=.021,vary=None,relief=1.):
  """locks of hair that start at r and are combed along flow(p,u). They lie a given height off whatever is under them, so they follow the skull,
  the jaw and the neck instead of sticking out"""
  import people as K
  n=len(r);L=length;d=flow(r,0.);path=[r-o*.003];nn=[o];p=r.copy()
  for k in range(1,S+1):
    u=k/S;f=flow(p,u);d=d*.45+f*.55;d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9;p=p+d*(L/S)[:,None];h=rest+rise*np.sin(np.pi*min(u*1.15,1))+.002*rng.random(n)
    e=.004;s0=D(p);g=np.stack([D(p+np.eye(3)[i]*e)-D(p-np.eye(3)[i]*e) for i in range(3)],1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9;q=h-s0;pull=np.where(q>0,q,q*(.75*(1-fall*u)));p=p+g*np.clip(pull,-.02,.03)[:,None];path.append(p.copy());nn.append(g)
  # eight different locks are painted; the last three are sparse, for where hair begins and thins out
  P=[];N=[];U=[];col=rng.integers(0,5,n);col=col if look is None else np.where(look>0,rng.integers(5,8,n),col);flip=rng.random(n)<.5;hw0=wd*(.75+.5*rng.random(n))
  for k in range(S+1):
    u=k/S;c=path[k];t=path[min(k+1,S)]-path[max(k-1,0)];t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9;s=np.cross(t,nn[k]);s/=np.linalg.norm(s,axis=1,keepdims=True)+1e-9;hw=hw0*(1-.25*u)*min(1,.75+u*2)
    for q in(-1,1):P.append(c+s*(hw*q)[:,None]);z=nn[k]+s*q*.38;N.append(z/np.linalg.norm(z,axis=1,keepdims=True));U.append(np.stack([(np.where(flip,-q,q)+1)/2*.117+.004+col*.125,np.full(n,u)],1))
  m=(S+1)*2;P=np.stack(P,1).reshape(-1,3);N=np.stack(N,1).reshape(-1,3);U=np.stack(U,1).reshape(-1,2);b=np.arange(n)[:,None]*m;F=[]
  for k in range(S):
    a=b+k*2;F+=[a+[0,1,3],a+[0,3,2]]
  F=np.concatenate(F);w=np.zeros((len(P),17));
  if W is None:w[:,K.BI[bone[0]]]=1
  else:w=W(P)
  def pt(p,o,src,P_,N_,ao,L_,K):
    # every hair drawn on its own: where it starts, how it bends in to its neighbours, how long it is, how it thins to a point
    U0=p.at(np.array(p.uv[:,0]));V0=p.at(np.array(p.uv[:,1])).clip(0,1);c=np.floor(U0*8).astype(int).clip(0,7);x=((U0*8)%1-.032)/.936;R=np.random.default_rng(77);m=len(x);al=np.zeros(m,np.float32);lit=np.full(m,.55,np.float32);gr=np.zeros(m,np.float32);ht=np.zeros(m,np.float32)
    for i in range(hairs):
      T=lambda lo,hi:R.uniform(lo,hi,8)[c].astype(np.float32)
      sp=c>4;x0=(i+T(.1,.9))/hairs*.90+.05;cl=np.where(x0<.5,.30,.70)+T(-.12,.12);en=np.where(i%3==0,T(.80,1.0),T(.45,.95));st=np.where(sp,T(0,.30),T(0,.08));xc=x0+(cl-x0)*T(.10,.62)*V0**1.4+T(-.025,.025)*np.sin(V0*T(2,6)+T(0,6));w=hw_*T(.6,1.25)*np.clip((en-V0)/(en-st),0,1)**.55*np.clip((V0-st)/.05,0,1)
      w=np.where(sp&(i%2==0),0,w);d=np.abs(x-xc);a_=np.clip((w-d)/.010+.5,0,1)*(w>.0015);top=a_>.35;br=T(.55,1.10);al=np.maximum(al,a_);lit=np.where(top,br*(.82+.18*np.clip(1-d/np.maximum(w,1e-4),0,1)),lit);gr=np.where(top,(T(0,1)<grey)*1.,gr);ht=np.where(top,np.clip(1-d/np.maximum(w,1e-4),0,1)*.35+br*.3,ht)
    # shade between the hairs near the root, so skin never shows through a full head of it
    e=np.abs(x-.5)*2;fill=.9*sm(.46,.20,V0+.30*K.fbm(np.stack([U0*160,V0*2,c*3.7],1),1.,2,0,7))*sm(.95,.45,e+.5*(K.fbm(np.stack([U0*90,V0*1.5,c*2.1],1),1.,2,0,9)-.5))*sm(.0,.05,V0)*(c<5);al=np.maximum(al,fill)
    k=lit*(.58+.42*V0**.7)*(.80+.40*K.fbm(P_,30,2,0,8));base=K.hx(o['hairc'])*.30*o.get('hairg',2.4) if o.get('hairc')!='#ffffff' else np.full(3,.86,np.float32);cc=(k*(.80+.20*ao))[:,None]*(base*(1-gr)[:,None]+np.array([1.05,1.05,1.08],np.float32)*gr[:,None]);return np.concatenate([cc.clip(0,1),al[:,None]],1).astype(np.float32),(.25+ht).astype(np.float32)
  print('     +',name,n,'locks',len(P),'v',len(F),'t');q=K.Part(name,P,F.astype(int),U,None,w,3,size,N=N,kind=kind,rough=.62,metal=1,paint=pt,col=np.ones(3),glow=0);q.roots=r;q.relief=relief;return q
def _roots(hp,keep,n,rng,bias=None):
  N_=n;n=n*9;T=_tris(hp);A=hp.P[T];ct=A.mean(1);ar=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1);k=np.maximum(keep(ct),np.maximum(keep(A[:,0]),np.maximum(keep(A[:,1]),keep(A[:,2]))))*ar
  if bias is not None:k=k*bias(ct)
  i=rng.choice(len(T),n,p=k/k.sum());w=rng.dirichlet([1,1,1],n)[:,:,None];r=(A[i]*w).sum(1);o=(hp.N[T[i]]*w).sum(1);k=np.nonzero(keep(r)>.5)[0];k=k[:N_] if len(k)>=N_ else rng.choice(k,N_);r,o=r[k],o[k];return r,o/(np.linalg.norm(o,axis=1,keepdims=True)+1e-9)
def _mouth(Vg):
  import people as K
  return(Vg[K.JV[K.SK['bones']['oris02']['tail']]].mean(0)+Vg[K.JV[K.SK['bones']['oris06']['tail']]].mean(0))/2
def mane(n=2050,seed=4,lift=1.,keep=1.,low=0.):
  """hair swept back off the brow, close at the temples and joined to the beard in front of the ear, down to the collar behind"""
  def g(V,Vg,Nf,parts):
    rng=np.random.default_rng(seed);C=ctx(V,Vg,Nf,parts);E=(C['eL']+C['eR'])/2;hp=[p for p in parts if p.name=='head'][0];zc=(C['front']+C['back'])/2
    def edge(c):# height above the hairline: a slight peak, back at the temples, down in front of the ear, across the nape
      x=np.abs(c[:,0]);z=c[:,2]-E[2];y=c[:,1]-E[1];w=.0014*np.sin(c[:,0]*620)+.0012*np.sin(z*900+c[:,0]*300);fr=.057-low-.0025*np.exp(-(x/.014)**2)+.012*np.exp(-((x-.040)/.016)**2);tm=.066-2.6*np.clip(z-.022,0,1);side=np.where(z<.080,np.maximum(tm,-.004),np.where(z<.118,.016,-.060));return np.where(z<.022,y-fr,y-side)+w
    line=lambda c:((edge(c)>0)&(np.abs(c[:,0])<.095)).astype(float)
    r,o=_roots(hp,line,n,rng,lambda c:.55+np.clip((c[:,1]-E[1]-.01)/.07,0,1)+2.8*sm(.016,.0,edge(c))*(c[:,2]-E[2]<.085));D=Wrap([p for p in parts if p.name=='head' or p.kind=='cloth' or p.name=='torso'])
    def flow(p,u):
      y=np.clip((p[:,1]-E[1]-.035)/.055,0,1);b=np.clip((p[:,2]-zc-.030)/.055,0,1);x=np.sign(p[:,0]);f=np.stack([x*.16*y-.10*x*(1-y),(.18*(1-b)*y-.62*(1-y)-1.35*b-.25*u),1.0-.92*b],1);return f/np.linalg.norm(f,axis=1,keepdims=True)
    ed=edge(r);nr=sm(.012,.0,ed)*(r[:,2]-E[2]<.085);tp=nr*(r[:,1]-E[1]<.045);y=np.clip((r[:,1]-E[1]-.02)/.06,0,1);b=np.clip((r[:,2]-zc)/.08,0,1);L=(.046+.085*y+.030*b*(1-y))*(.72+.5*rng.random(n))*(1-.35*nr)*(1-.45*tp)*keep;return[_comb('mane',r,o,D,flow,L,.0080-.0025*nr,rng,5,.0040*(.6+.4*lift),.0125*lift*(1-.55*np.clip(1-y,0,1)*(1-b)),(400,250),grey=.035,look=(rng.random(n)<nr*1.5).astype(int),hairs=34)]
  return g
def beard(n=2300,seed=9,long=1.):
  """a full beard kept short: thick on the chin, thinning up the cheeks, the moustache parted and combed out"""
  def g(V,Vg,Nf,parts):
    rng=np.random.default_rng(seed);C=ctx(V,Vg,Nf,parts);E=(C['eL']+C['eR'])/2;M=_mouth(Vg);hp=[p for p in parts if p.name=='head'][0];D=Wrap([p for p in parts if p.name in('head','torso')])
    def top(c):# how far inside the edge on the cheek a point is
      x=np.abs(c[:,0]);y=c[:,1]-M[1];z=c[:,2]-E[2];ck=.004+.62*np.clip(x-.030,0,1)*1.35+.0022*np.sin(z*700)+.0016*np.sin(z*1500+2);bu=np.minimum(z-(.052+.12*np.clip(c[:,1]-E[1]+.02,0,1)),.082-z);return np.maximum(ck-y,np.where(c[:,1]<E[1]+.024,bu,-1))
    def on(c):
      x=np.abs(c[:,0]);y=c[:,1]-M[1];z=c[:,2]-M[2];jaw=(top(c)>0)&(z<.102)&(y>-.082);mous=(y>.0045)&(y<.021+.004*np.exp(-((x-.012)/.008)**2))&(x<.036)&(z<.024);lip=(np.hypot(c[:,0]/.025,(y+.001)/.0088)<1)&(z<.03);bare=(np.abs(y+.013)<.0025)&(x>.012)&(x<.018);ph=(x<.0016)&(y>.012);return((jaw|mous)&~lip&~bare&~ph&(c[:,1]<E[1]+.030)).astype(float)
    r,o=_roots(hp,on,n,rng,lambda c:.75+1.0*np.exp(-((c[:,1]-M[1]+.035)/.03)**2)*np.exp(-(c[:,0]/.05)**2)+1.6*((c[:,1]>M[1]+.004)&(np.abs(c[:,0])<.036))+.9*(c[:,1]>M[1]+.018)*(np.abs(c[:,0])>.045));y=r[:,1]-M[1];x=r[:,0];mo=(y>.004)&(np.abs(x)<.036)&(r[:,2]-M[2]<.024);chin=np.exp(-(x/.034)**2)*sm(-.004,-.030,y);nr=np.where(mo,0,sm(.013,.0,top(r)))
    jx=rng.normal(0,.16,n);jz=rng.normal(0,.10,n)
    def flow(p,u):f=np.stack([np.where(mo,np.sign(x)*(.80-.35*u)+jx*.6,-x*4.0*u+jx),np.where(mo,-.70-.7*u,-1.),np.where(mo,-.12,-.22*chin+.16*(1-chin)+jz)],1);return f/np.linalg.norm(f,axis=1,keepdims=True)
    L=np.where(mo,.0175,.0125+.026*chin+.010*sm(.0,-.03,y))*(.65+.65*rng.random(n))*(1-.35*nr)*np.where(mo,1.,long);return[_comb('beard',r,o,D,flow,L,np.where(mo,.0034,.0046)*(1-.25*nr),rng,3,np.where(mo,.0036,.0042)-.0018*nr,.0045,(360,150),fall=.7,grey=.07,look=(rng.random(n)<nr*1.2).astype(int),hairs=26,hw_=.025)]
  return g
def brows(n=230,seed=12,size=(200,70),hw=.040,thick=1.,relief=1.,own=None):
  """eyebrows hair by hair along the brow, up at the nose and out toward the temple"""
  def g(V,Vg,Nf,parts):
    import people as K
    rng=np.random.default_rng(seed);C=ctx(V,Vg,Nf,parts);E=(C['eL']+C['eR'])/2;bp=[p for p in parts if p.name.startswith('eyebrow')][0];hp=[p for p in parts if p.name=='head'][0];parts.remove(bp);D=Wrap([hp]);B=bp.P-E;R_=[];O_=[]
    from scipy.spatial import cKDTree
    ht=cKDTree(hp.P)
    for s in(-1,1):
      q=B[B[:,0]*s>0];ax=np.abs(q[:,0]);lo,hi=ax.min(),ax.max();m=n//2;t=rng.beta(1.05,1.25,m);X=np.linspace(lo,hi,13);mid=np.array([[(lambda w:(w*q[:,k]).sum()/w.sum())(np.exp(-((ax-v)/.004)**2)+1e-9) for k in(1,2)] for v in X]);px=lo+.002+(hi-lo-.007)*t;wd=.0037*thick*np.sqrt(np.clip(1-t*.86,0,1))*np.clip(.55+t*3,0,1);cy=np.interp(px,X,mid[:,0])+(0 if thick>.9 else .0022*np.exp(-((t-.62)/.26)**2)-.0004);cz=np.interp(px,X,mid[:,1]);p=np.stack([s*px,cy+rng.uniform(-1,1,m)*wd*.75,cz],1)+E;j=ht.query(p)[1];nn=hp.N[j];p=p-nn*D(p)[:,None];R_.append(p);O_.append(nn)
    r=np.concatenate(R_);o=np.concatenate(O_);n_=len(r);x=np.abs(r[:,0]-E[0]);t=np.clip((x-.012)/.045,0,1);up=1.15*np.clip(1-t*2.4,0,1)-.22*t
    flow=lambda p,u:(lambda f:f/np.linalg.norm(f,axis=1,keepdims=True))(np.stack([np.sign(r[:,0])*(.35+1.1*t),up*(1-.5*u)+rng.normal(0,.05,n_),.25*t],1))
    b_=_comb('eyebrows_c',r,o,D,flow,(.0088-.002*t)*(.75+.5*rng.random(n_)),.0021,rng,2,.0034 if thick>.9 else .0017,.0010,size,look=np.ones(n_,int)*(rng.random(n_)<.75),hairs=12,hw_=hw,relief=relief)
    if own:# in a colour of their own, not the hair's
      f_=b_.paint;b_.slot=0;b_.metal=0;b_.rough=.85;b_.paint=lambda *a:(lambda c,h:(np.concatenate([(K.hx(own)*(.62+.5*c[:,:1])).astype(np.float32),c[:,3:]],1),h))(*f_(*a))
    return[b_]
  return g
def _front(C,D,x,y,off,zs=-1):
  """the point on the dressed front of the body at x, y, standing off it"""
  z=np.linspace(-.34,.05,160) if zs<0 else np.linspace(.36,-.05,160);p=np.stack([np.full(160,x),np.full(160,y),z],1);d=D(p);i=np.argmax(d<off);return np.array([x,y,z[i]])
def pelt(c='#ece7db',seed=6,n=3000):
  """a polar bear's hide across the shoulders: ragged down the back, forepaws and claws hanging in front"""
  def g(V,Vg,Nf,parts):
    import people as K,beast
    C=ctx(V,Vg,Nf,parts);D=C['D'];J=C['J'];ys=J['shL'][1];xs=abs(J['shL'][0]);z0=J['shL'][2];nk=J['head'];nz_=lambda p,f,s:K.fbm(p,f,3,0,s)
    def low(p):
      b=sm(-.015,.060,p[:,2]-z0);ax=np.abs(p[:,0]);rg=.030*np.sin(p[:,0]*47+1.3)+.018*np.sin(p[:,0]*101);return ys-.075-.030*sm(xs-.02,xs+.05,ax)+b*(-.345+1.05*np.clip(ax-.05,0,1)+rg)
    def f(p):
      d=D(p);ax=np.abs(p[:,0]);b=sm(-.02,.04,p[:,2]-z0);neck=.094-np.hypot(p[:,0],(p[:,2]-nk[2]-.004)*.95);op=(.050+.30*np.clip(ys+.02-p[:,1],0,1))-ax;op=np.where(p[:,2]<z0-.01,op,-1);body=mx(mx(d-.058,-(d-.034)),mx(low(p)-p[:,1],mx(p[:,1]-ys-.090,neck)));return mx(mx(body,op),ax-xs-.120)
    v,t,N=trim(*solid(f,[-.36,ys-.52,-.30],[.36,ys+.12,.34],.0085),5200);W=C['tree'].query(v,k=8);k=1/(W[0]+2e-3)**2;w=(C['w'][W[1]]*k[...,None]).sum(1);w/=w.sum(1,keepdims=True)
    # the hide rides on the chest more than on the arms, so a raised arm lifts it without tearing it
    for S in'LR':
      a=w[:,K.BI['el'+S]]+w[:,K.BI['h'+S]];w[:,K.BI['sh'+S]]+=a;w[:,K.BI['el'+S]]=w[:,K.BI['h'+S]]=0;m=w[:,K.BI['sh'+S]]*.42;w[:,K.BI['sh'+S]]-=m;w[:,K.BI['chest']]+=m
    m=w[:,K.BI['hips']];w[:,K.BI['spine']]+=m;w[:,K.BI['hips']]=0
    def tone(P):
      n1=nz_(P,14,3);n2=nz_(P,46,5);q=np.repeat(K.hx(c)[None],len(P),0);q=K.mix(q,K.hx('#b9ab8e'),sm(.45,.78,n1)*.55);q=K.mix(q,K.hx('#5d5546'),sm(.16,.0,P[:,1]-low(P))*(.35+.55*n2));return(q*(.70+.26*n2)[:,None]).clip(0,1).astype(np.float32)
    out=[K.Part('pelt',v,t,np.stack([v[:,0],v[:,1]],1),None,w,0,(150,150),N=N,kind='gear',rough=.95,metal=0,paint=lambda p,o,src,P_,N_,ao,L,K:(np.concatenate([tone(P_)*.62*(.45+.55*ao)[:,None],np.ones((len(P_),1))],1).astype(np.float32),np.full(len(P_),.5,np.float32)),col=np.ones(3),glow=0)]
    import xatlas as X;vm,ix,uv=X.parametrize(v.astype(np.float32),t.astype(np.uint32),N.astype(np.float32));p0=out[0];p0.P=v[vm];p0.N=N[vm];p0.W=w[vm];p0.F=ix.astype(int);p0.uv=uv.astype(float)
    rd=v*[1,0,1]-[0,0,nk[2]+.004];rd/=np.linalg.norm(rd,axis=1,keepdims=True)+1e-9;outer=((D(v)>.037)[t].mean(1)>.5)&((N*rd).sum(1)>-.35)[t].all(1);fl=lambda r,o:np.stack([np.sign(r[:,0])*.55*sm(.05,.2,np.abs(r[:,0])),-1.+0*r[:,0],.30*sm(-.02,.05,r[:,2]-z0)-.10],1);ed=lambda r:1.+.55*sm(.06,.0,r[:,1]-low(r));out.append(beast.fur('peltfur',v,N,tone(v),w,t[outer],n,.058,.034,fl,.36,seed,jit=.17,curl=.35,size=(420,150),lenf=ed));q=out[-1];q.metal=.06;pp=q.paint;rq=q.P*[1,0,1]-[0,0,nk[2]+.004];rq/=np.linalg.norm(rq,axis=1,keepdims=True)+1e-9;q.N=q.N*.55+rq*.5+np.array([0,.4,0]);q.N/=np.linalg.norm(q.N,axis=1,keepdims=True);q.paint=lambda p,o,src,P_,N_,ao,L,K:pp(p,o,src,P_,N_,np.maximum(ao,.62),L,K)
    # forepaws
    from functools import partial
    for s in(-1,1):
      cx=s*.108
      def paw(p,cx=cx):
        d=D(p);q=np.stack([p[:,0],p[:,1],0*p[:,0]],1);bend=cx+(.012*np.sin((ys-p[:,1])*16))*np.sign(cx);w_=.026+.016*sm(ys-.165,ys-.215,p[:,1]);o=mx(np.abs(p[:,0]-bend)-w_,mx(ys-.262-p[:,1],p[:,1]-ys-.02));th=sm(ys+.03,ys-.05,p[:,1])*.034-.004+.013*sm(ys-.165,ys-.215,p[:,1])*np.sqrt(np.clip(1-((p[:,0]-bend)/(w_+.004))**2,0,1))+.010;return mx(mx(o,mx(d-.040-th,-(d-.040))),p[:,2]-z0+.02)
      a=part('paw'+('L' if s<0 else 'R'),paw,[min(cx-.06,cx+.06),ys-.28,-.34],[max(cx-.06,cx+.06),ys+.04,.0],.0060,900,c,C,(110,150),bone='chest',rough=.95,mats=lambda P,N,K,L:(tone(P)*.80,np.full(len(P),.5,np.float32)));out.append(a);out.append(beast.fur('pawfur'+str(s),a.P,a.N,tone(a.P),a.W,a.F[a.N[a.F].mean(1)[:,2]<.25],560,.036,.022,(0,-1.,-.12),.26,seed+3+s,jit=.14,size=(200,90)))
      def claws(p,cx=cx):
        o=np.full(len(p),9.)
        for k in range(4):
          x=cx+np.sign(cx)*.012*np.sin(.262*16)+(k-1.5)*.0190;y=ys-.258-.004*np.cos((k-1.5)*1.2);a=_front(C,D,x,y,.074);b=a+[0,-.026,-.014];e=b+[(k-1.5)*.001,-.030,.006];o=mn(o,smin(cap(p,a,b,.0070,.0058),cap(p,b,e,.0058,.0008),.004))
        return o
      out.append(part('claws'+str(s),claws,[cx-.07,ys-.36,-.36],[cx+.07,ys-.20,.0],.0030,620,'#5b4a38',C,(60,60),bone='chest',rough=.28))
    return out
  return g
def bracer(c='#26292d',trimc='#6f767c'):
  """three overlapping plates down the outside of each forearm, on leather, with two straps"""
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];out=[]
    for S in'LR':
      e,h=C['J']['el'+S],C['J']['h'+S];Ln=np.linalg.norm(e-h);u=(e-h)/Ln;z=np.array([0,0,-1.]);z=z-u*(z@u);z/=np.linalg.norm(z);x=np.cross(u,z);sg=1 if S=='R' else -1
      def q(p,h=h,u=u,z=z,x=x,sg=sg):r=p-h;a=np.arctan2(r@x,r@z);return r@u,(a-sg*(-1.15)+np.pi)%(2*np.pi)-np.pi
      def f(p,q=q):
        t,a=q(p);d=D(p);o=mx(mx(d-.0058,-(d-.0008)),mx(np.abs(t-.135)-.070,np.abs(a)*.042-.098))
        for i in range(3):w=.056-.004*i;c0=.092+.042*i;o=mn(o,mx(mx(d-.0130-.0030*np.clip((t-c0)/.024,-1,1),-(d-.004)),mx(np.abs(t-c0)-.0235,np.abs(a)*.042-w)))
        for y in(.082,.186):o=mn(o,mx(mx(d-.0095,-(d-.0004)),np.abs(t-y)-.0085))
        return o
      def m(P,N,K,L,q=q):
        t,a=q(P);n=K.fbm(P,60,4,1,131);n2=K.fbm(P,220,3,0,132);d=D(P-[0,0,0]) if 0 else None;pl=np.zeros(len(P));ed=np.zeros(len(P))
        for i in range(3):w=.056-.004*i;c0=.092+.042*i;s_=mx(np.abs(t-c0)-.0235,np.abs(a)*.042-w);pl=mx(pl,(s_<.0006)*1.);ed=mx(ed,np.exp(-((s_+.0012)/.0016)**2)*(s_<.001))
        col=np.where(pl[:,None]>.5,K.hx(c)*(.72+.6*n)[:,None],K.hx('#241c16')*(.6+.7*n)[:,None]);wr=np.clip(ed*sm(.45,.72,n+.3*(n2-.5)),0,1)*pl;col=K.mix(col.astype(np.float32),K.hx(trimc),(wr*.9).astype(np.float32));H=np.where(pl>.5,.62+(n2-.5)*.16,.48+(n2-.5)*.4)
        for y in(.082,.186):b=(np.abs(t-y)<.0085)&(pl<.5);col=np.where(b[:,None],K.hx('#15120f')*(.7+.5*n)[:,None],col)
        # three claw marks scored across the middle plate
        for k in(-1,0,1):g_=np.exp(-((a*.042-k*.013-(t-.134)*.35)/.0016)**2)*(np.abs(t-.134)<.019);col=K.mix(col,K.hx('#aeb6bc'),(g_*pl*.75).astype(np.float32));H=H-g_*pl*.4
        return col.astype(np.float32),H.astype(np.float32)
      out.append(part('bracer'+S,f,np.minimum(h,e)-.09,np.maximum(h,e)+.09,.0034,2600,c,C,(230,190),bone='el'+S,rough=.42,mats=m))
    return out
  return g
def pendant():
  """a bear's claw on a cord, lit from inside by whatever lives in him"""
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];J=C['J'];ys=J['shL'][1];nk=J['head'];Q=[]
    for a in np.linspace(-2.6,2.6,27):k=abs(a)/2.6;x=np.sin(a)*(.080 if abs(a)>1.57 else .080);y=ys+.060-.150*np.cos(a/2.6*np.pi/2)**1.6;z=nk[2]+.004+.080*(1 if abs(a)>1.9 else 0);Q.append(_front(C,D,np.sign(a)*.084*np.sin(min(k,1)*np.pi/2),y,.047) if abs(a)<1.95 else np.array([np.sign(a)*.080,ys+.060,nk[2]+.0]))
    def cord(p):
      o=np.full(len(p),9.)
      for a,b in zip(Q[:-1],Q[1:]):
        if 1e-4<np.linalg.norm(a-b)<.09:o=mn(o,cap(p,a,b,.0022))
      return o
    c0=Q[13];a=c0+[0,-.004,-.004];b=a+[.004,-.022,-.004];e=b+[.010,-.020,.004]
    f=lambda p:smin(cap(p,a,b,.0066,.0056),cap(p,b,e,.0056,.0007),.005);bd=lambda p:mn(cap(p,a+[0,.004,0],a+[0,-.004,0],.0078),mn(cap(p,Q[12]+[0,0,-.002],Q[12]+[-.004,.003,-.002],.0050),cap(p,Q[14]+[0,0,-.002],Q[14]+[.004,.003,-.002],.0050)))
    lo,hi=np.min(Q,0)-.03,np.max(Q,0)+.03;lo[1]-=.05;lo[2]-=.02
    return[part('cord',cord,lo,hi,.0026,700,'#120e0b',C,(70,50),bone='chest',rough=.8),part('capclaw',bd,c0-.03,c0+.03,.0020,420,'#8d959b',C,(50,50),bone='chest',rough=.3,metal=.8),part('claw',f,c0-[.04,.075,.03],c0+[.04,.03,.03],.0020,520,'#efe6d0',C,(60,60),bone='chest',rough=.25,glow=.62)]
  return g

# ---------------------------------------------------------------- Rowan: a gardener's braids, a wrap, old gold and feathers
def _sleeves(at=.30):
  """marks everything below a line on the upper arm as the second colour (figs.js slot 2.4), so sleeves are dyed apart from the bodice"""
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);J=C['J']
    for p in parts:
      if p.kind!='cloth':continue
      v=np.full(len(p.P),p.slot/4.)
      for S in'LR':
        a,b=J['sh'+S],J['el'+S];t=((p.P-a)@(b-a))/((b-a)@(b-a));arm=(np.abs(p.P[:,0])>abs(a[0])+.012)&(p.P[:,1]>J['hips'][1]-.02);v[arm&(t>at)]=.6
      p.slotv=v
    return[]
  return g
def wrapbands(trimc='#c89a48',w=.058):
  """a wrap top: two broad folds of satin crossing on the breastbone, dyed with the bodice, their edges corded in gold"""
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];J=C['J'];yt=J['shL'][1]+.070;yb=J['hips'][1]+.075;out=[]
    for s in(1,-1):
      def l(p,s=s):k=(p[:,1]-yb)/(yt-yb);return (p[:,0]*s-(-.100+.225*k+.030*np.sin(k*np.pi)))*.88
      e=.0034 if s>0 else 0
      def f(p,l=l,e=e):d=D(p);q=l(p);return mx(mx(d-.0066-e-.0022*np.sin(q*150+3*np.sin(p[:,1]*9)),-(d-.0006)),mx(np.abs(q)-w,mx(p[:,2]-.02,mx(p[:,1]-yt-.03,yb-.03-p[:,1]))))
      def m(P,N,K,L,l=l):q=l(P);fo=.5+.5*np.sin(q*150+3*np.sin(P[:,1]*9));n=K.fbm(np.stack([q*60,P[:,1]*6,P[:,2]*6],1),1.,3,0,211);b=.60+.30*fo+.16*(n-.5);return np.repeat(b[:,None],3,1).astype(np.float32),(.34+.34*fo+.2*(n-.5)).astype(np.float32)
      q_=part('wrap'+('A' if s>0 else 'B'),f,[-.26,yb-.05,-.30],[.26,yt+.05,.05],.0052,1900,'#ffffff',C,(170,280),rough=.88,mats=m,slot=2);q_.paint=(lambda pt:lambda p,o,src,P_,N_,ao,L,K:pt(p,o,src,P_,N_,.62+.38*ao,L,K))(q_.paint);out.append(q_)
      def h(p,l=l,e=e):d=D(p);q=l(p);return mx(np.hypot(q-w*(-1 if s>0 else -1),d-.0058-e)-.0036,mx(p[:,2]-.02,mx(p[:,1]-yt-.02,yb-.02-p[:,1])))
      def hm(P,N,K,L):t=np.sin(P[:,1]*900+P[:,0]*900)*.5+.5;return (K.hx(trimc)*(.55+.6*t)[:,None]).astype(np.float32),(.35+.4*t).astype(np.float32)
      out.append(part('cord'+('A' if s>0 else 'B'),h,[-.26,yb-.05,-.30],[.26,yt+.05,.05],.0034,900,trimc,C,(30,200),rough=.38,metal=.75,mats=hm))
    return out
  return g
def _trim(P,F,U,N,W,H,nm,trimc,ground):
  """the worked border of a sheet, in its own colours however the sheet is dyed"""
  import people as K
  def pt(p,o,src,P_,N_,ao,L,K):
    u=p.at(p.uv[:,0]);v=p.at(p.uv[:,1]);w_=np.where(v<2,v,v-2);l_=u;kn=np.maximum(sm(.30,.1,np.abs(np.sin(l_*95)*.36+.5-w_)),sm(.30,.1,np.abs(np.sin(l_*95+3.14)*.36+.5-w_)));ln=sm(.10,.05,np.abs(w_-.06))+sm(.10,.05,np.abs(w_-.94));dot=sm(.10,.05,np.hypot((np.abs(np.sin(l_*95))-0)*.30,w_-.5));g_=np.clip(kn+ln+dot,0,1);n2=K.fbm(P_,240,2,0,232);c=K.mix(np.repeat(K.hx(ground)[None],len(P_),0)*(.7+.4*n2)[:,None],K.hx(trimc)*(.75+.45*n2)[:,None],g_*.96);c=paint.shade(c.astype(np.float32),ao,.6,(.7,.65,.6));return np.concatenate([c.clip(0,1),np.ones((len(P_),1),np.float32)],1).astype(np.float32),(.40+.35*g_).astype(np.float32)
  return K.Part(nm,P,F,U,None,W,0,(420,60),N=N,kind='gear',rough=.62,metal=.10,paint=pt,col=np.ones(3),glow=0)
def _border(P,N,W,rows,off=.0022):
  """a ribbon laid along a list of (outer, inner) rows of a sheet"""
  PP=[];UU=[];FF=[];NN=[];WW=[];
  for a,b in rows:
    o=len(PP);s_=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P[a],axis=0),axis=1))])
    for k,(x,y) in enumerate(zip(a,b)):
      for z,q in((x,0.),(y,1.)):PP.append(P[z]+N[z]*off);UU.append([s_[k],q]);NN.append(N[z]);WW.append(W[z])
    for k in range(len(a)-1):A=o+k*2;FF+=[[A,A+1,A+3],[A,A+3,A+2]]
  return np.array(PP),np.array(UU),np.array(FF),np.array(NN),np.array(WW)
def _sheetN(P,F,o_):
  fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);N=np.zeros_like(P)
  for c_ in range(3):np.add.at(N,F[:,c_],fn)
  N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
  return (-N,F[:,::-1]) if (N*o_).sum()<0 else (N,F)
def goldbelt(c='#a87a34',y=.055,w=.030):
  """a wide belt of old gold: a row of worked plates between two cords, and a boss at the front"""
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];yc=C['J']['hips'][1]+y;tl=lambda p:p[:,1]-yc+p[:,2]*.10;an=lambda p:np.arctan2(p[:,0],-p[:,2])
    def f(p):
      d=D(p);t=tl(p);o=mx(mx(d-.0185,-(d+.004)),np.abs(t)-w)
      for q in(-1,1):o=smin(o,np.hypot(t-q*(w-.002),d-.0185)-.0042,.002)
      return o
    def m(P,N,K,L):
      t=tl(P);a=an(P)*.135;u=((a/.034+.5)%1-.5)*.034;n=K.fbm(P,60,4,1,221);n2=K.fbm(P,230,3,0,222);r=np.hypot(u,t);ring=sm(.0018,.0006,np.abs(r-.0105))+sm(.0018,.0006,np.abs(r-.0050));kn=sm(.0016,.0005,np.abs(np.abs(u*.9)-np.abs(t)*.8))*(r>.012);bar=sm(.0016,.0008,np.abs(np.abs(u)-.0166));cord=(np.abs(t)>w-.007);tw=np.sin((a+t)*1500)*.5+.5;H=np.where(cord,.40+.4*tw,.50+.30*np.clip(ring+kn,0,1)-.45*bar);dk=np.clip(.55*(1-np.clip(ring+kn+cord,0,1))+.8*bar,0,1);col=K.hx(c)*(.80+.30*n2)[:,None];col=K.mix(col,K.hx('#3a2712')*(.7+.6*n)[:,None],dk*.72);return col.astype(np.float32),H.astype(np.float32)
    q=D.P;k=(np.abs(q[:,0])<.03)&(np.abs(q[:,1]-yc)<.02);zf=q[k][:,2].min()-.006
    def bs(p):r=np.hypot(p[:,0],p[:,1]-yc);z=p[:,2]-zf+.012;return mn(ell(p,[0,yc,zf-.012],[.030,.030,.013]),np.hypot(r-.034,z)-.0055)
    def bm(P,N,K,L):r=np.hypot(P[:,0],P[:,1]-yc);a=np.arctan2(P[:,0],P[:,1]-yc);q_=np.sin(a*8+r*260)*.5+.5;H=np.where((r>.012)&(r<.028),.35+.4*q_,.6);col=K.hx(c)*(.62+.55*H)[:,None]*1.12;return col.astype(np.float32),H.astype(np.float32)
    return[part('gbelt',f,[-.27,yc-.075,-.27],[.27,yc+.075,.27],.0050,1900,c,C,(420,90),rough=.34,metal=.85,mats=m),part('boss',bs,[-.05,yc-.05,zf-.04],[.05,yc+.05,zf+.01],.0030,520,c,C,(60,60),bone='hips',rough=.28,metal=.9,mats=bm)]
  return g
def skirt(c='#1c4231',trimc='#b98a3c',lining='#5a1420',drop=None,off=0.,gap=(.012,.105),dyed=0,flare=1.,back=None,seed=231,rough=.74,size=(560,260)):
  """a split riding skirt: two sheets, open before and behind, that go with the legs"""
  def g(V,Vg,Nf,parts):
    import people as K
    C=ctx(V,Vg,Nf,parts);D=C['D'];J=C['J'];yh=J['hips'][1]+.066;yk=J['knL'][1]+.075 if drop is None else yh-drop if drop<.5 else J['knL'][1]-(drop-.5);H=yh-yk;zc=J['hips'][2]+.004;q=D.P;q=q[np.abs(q[:,0])<.27];na,nt=44,22;P=[];U=[];F=[];nn=[]
    def half(y):b=q[np.abs(q[:,1]-y)<.018];b=b[np.abs(b[:,0])<np.percentile(np.abs(b[:,0]),97)] if y>yh-.02 else b;return np.abs(b[:,0]).max(),np.abs(b[:,2]-zc).max()
    w0=half(yh);w1=half(J['thL'][1]+.01)
    for s in(-1,1):
      o=len(P)
      for i in range(nt+1):
        t=i/nt;y=yh-t*H;e=sm(0,.30,t);a=w0[0]*(1-e)+(w1[0]+.010)*e+.075*flare*max(t-.2,0)+off;b=w0[1]*(1-e)+(w1[1]+.010)*e+.070*flare*max(t-.2,0)+off
        # how far open it is before and behind
        g0=np.arcsin(min(.95,(gap[0]+gap[1]*t**1.2)/a));g1=np.pi-np.arcsin(min(.95,(.004+.060*t)/a)) if back is None else back
        for k in range(na+1):
          u=k/na;th=g0+(g1-g0)*u;fo=(.003+.017*t)*np.sin(u*34+1.6*np.sin(t*4+u*3)+s)+.006*t*np.sin(u*71+s);rr=1+fo/(a+b)*2;P.append([s*np.sin(th)*a*rr,y+.035*t*np.cos(th)**2*(1 if u<.5 else .3),zc-np.cos(th)*b*rr]);U.append([u*.5+(s>0)*.5*1.0,1-t]);nn.append([s*np.sin(th),.12,-np.cos(th)])
      for i in range(nt):
        for k in range(na):A=o+i*(na+1)+k;B=A+na+1;F+=[[A,A+1,B+1],[A,B+1,B]] if s>0 else[[A,B+1,A+1],[A,B,B+1]]
    P=np.array(P);U=np.array(U);F=np.array(F);o_=np.array(nn);o_/=np.linalg.norm(o_,axis=1,keepdims=True)
    for _ in range(14):d=D(P);P=P+o_*(np.clip(.013+off-d,0,.012)*((1-U[:,1])*H>.050)+np.clip(.0045+off*.3-d,-.006,.006)*((1-U[:,1])*H<=.050))[:,None]*np.array([1,0,1])
    G=P.reshape(2,nt+1,na+1,3)
    for _ in range(2):G[:,1:-1]=G[:,1:-1]*.5+(G[:,:-2]+G[:,2:])*.25
    P=G.reshape(-1,3);fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);N=np.zeros_like(P)
    for c_ in range(3):np.add.at(N,F[:,c_],fn)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    if (N*o_).sum()<0:N=-N;F=F[:,::-1]
    def pt(p,o,src,P_,N_,ao,L,K):
      u=p.at(p.uv[:,0]);t=1-p.at(p.uv[:,1]);u=(u*2)%1;e=mn((1-t)*H,mn(u,1-u)*.42*(1+.4*t));n=K.fbm(np.stack([u*30,t*2.2,P_[:,0]*3],1),1.,3,0,231);n2=K.fbm(P_,220,2,0,232);ed=(1-t)*H<mn(u,1-u)*.42*(1+.4*t);v=np.where(ed,u*.42,t*H);cr=np.sin(u*34+1.6*np.sin(t*4+u*3)+np.sign(P_[:,0]));col=K.hx(c)*((.62+.60*n+.18*n2)*(1+.20*cr))[:,None];b_=sm(.024,.0225,e)*sm(.0045,.006,e);w_=(e-.0142)/.0075;kn=np.maximum(sm(.34,.1,np.abs(np.sin(v*140)-w_)),sm(.34,.1,np.abs(np.sin(v*140+3.14)-w_)));ln=sm(.0018,.0009,np.abs(e-.024))+sm(.0018,.0009,np.abs(e-.0042));g_=np.clip(b_*kn+ln,0,1);col=K.mix(col.astype(np.float32),K.hx(lining)*(.7+.5*n)[:,None],b_*.85);col=K.mix(col,K.hx(trimc)*(.8+.4*n2)[:,None],g_*.95);col=paint.shade(col.astype(np.float32),ao,.8,(.6,.6,.7));return np.concatenate([col.clip(0,1),np.ones((len(P_),1),np.float32)],1).astype(np.float32),(.45+.25*g_+(n-.5)*.25).astype(np.float32)
    t=np.clip((yh-P[:,1])/H,0,1);s=sm(-.05,.05,P[:,0]);k=sm(.04,.55,t)*.92;W=np.zeros((len(P),17));W[:,K.BI['hips']]=1-k;W[:,K.BI['thL']]=k*(1-s);W[:,K.BI['thR']]=k*s
    if back:# what lies under the cloak stays with it
      z_=sm(.02,.12,P[:,2]-zc)*.45
      for S in'LR':W[:,K.BI['hips']]+=W[:,K.BI['th'+S]]*z_;W[:,K.BI['th'+S]]*=1-z_
    if drop and drop>=.5:# past the knee it goes with the shin as well
      kn_=sm(J['knL'][1]+.09,J['knL'][1]-.12,P[:,1])*.80
      for S in'LR':W[:,K.BI['kn'+S]]=W[:,K.BI['th'+S]]*kn_;W[:,K.BI['th'+S]]*=1-kn_
    print('     + skirt',len(P),'v')
    if dyed:
      def pd(p,o,src,P_,N_,ao,L,K):u=p.at(p.uv[:,0]);t=1-p.at(p.uv[:,1]);u=(u*2)%1;fo=.5+.5*np.sin(u*34+1.6*np.sin(t*4+u*3)+np.sign(P_[:,0]));n=K.fbm(np.stack([u*26,t*2.0,P_[:,0]*3],1),1.,3,0,seed);b=(.58+.30*fo+.22*(n-.5))*(.60+.40*ao);return np.concatenate([np.repeat(b[:,None],3,1).clip(0,1),np.ones((len(P_),1),np.float32)],1).astype(np.float32),(.38+.30*fo+.2*(n-.5)).astype(np.float32)
      m1=K.Part('skirt',P,F,U,None,W,2,size,N=N,kind='gear',rough=rough,metal=0,paint=pd,col=np.ones(3),glow=0);ix=lambda s_,i,k:(s_>0)*(nt+1)*(na+1)+i*(na+1)+k;rw=[]
      for s_ in(-1,1):rw+=[([ix(s_,nt,k) for k in range(na+1)],[ix(s_,nt-2,k) for k in range(na+1)]),([ix(s_,i,0) for i in range(nt+1)],[ix(s_,i,2) for i in range(nt+1)]),([ix(s_,i,na) for i in range(nt+1)],[ix(s_,i,na-2) for i in range(nt+1)])]
      Q=_border(P,N,W,rw);return[m1,_trim(Q[0],Q[2],Q[1],Q[3],Q[4],H,'hem',trimc,lining)]
    return[K.Part('skirt',P,F,U,None,W,0,(560,260),N=N,kind='gear',rough=.74,metal=0,paint=pt,col=np.ones(3),glow=0)]
  return g
def cloak(trimc='#c08f40',lining='#1f5a40',ground='#3a0c18'):
  """a velvet cloak hung from under the feathers down to the calf, lined with green satin, its edge worked in gold"""
  def g(V,Vg,Nf,parts):
    import people as K
    C=ctx(V,Vg,Nf,parts);D=C['D'];J=C['J'];yt=J['shL'][1]-.010;yb=J['knL'][1]-.20;H=yt-yb;q=D.P;q=q[np.abs(q[:,0])<.20];na,nt=40,26;P=[];U=[];bz=[]
    for i in range(nt+1):y=yt-H*i/nt;b=q[np.abs(q[:,1]-y)<.025];bz.append(b[:,2].max() if len(b) else bz[-1])
    bz=np.array(bz);m=bz.copy()
    for i in range(1,nt+1):m[i]=max(m[i],m[i-1]-.004)# cloth does not follow the small of the back in
    for i in range(nt+1):
      t=i/nt;y=yt-H*t;w=.185+.115*t**.8;z=m[i]+.020+.050*sm(.24,.46,t)+.085*sm(.35,1.,t)
      for k in range(na+1):u=k/na*2-1;fo=(.002+.020*t)*np.cos(u*17+1.2*np.sin(t*3+u*2))+.007*t*np.cos(u*41);P.append([u*w,y+.035*u*u*(1-t)-.02*t*u*u,z-(.085*(1-t)+.105*t)*np.abs(u)**2.4+fo]);U.append([k/na,1-t])
    P=np.array(P);U=np.array(U);F=np.array([f_ for i in range(nt) for k in range(na) for A in[i*(na+1)+k] for f_ in([A,A+1,A+na+2],[A,A+na+2,A+na+1])]);o_=np.stack([P[:,0]*2.2,0*P[:,0],np.full(len(P),.5)],1);o_/=np.linalg.norm(o_,axis=1,keepdims=True)
    for _ in range(12):P=P+o_*np.clip(.017-D(P),0,.012)[:,None]
    G_=P.reshape(nt+1,na+1,3)
    for _ in range(2):G_[1:-1]=G_[1:-1]*.5+(G_[:-2]+G_[2:])*.25
    P=G_.reshape(-1,3);N,F=_sheetN(P,F,o_);t=1-U[:,1];W=np.zeros((len(P),17));lo=sm(.22,.62,t);leg=sm(.48,1.,t)*.42;sh=sm(-.10,.10,P[:,0]);up=(1-lo);arm=sm(.12,.19,np.abs(P[:,0]))*(1-sm(.0,.22,t))*.35;W[:,K.BI['chest']]=up*(1-arm);W[:,K.BI['shL']]=up*arm*(P[:,0]*J['shL'][0]>0);W[:,K.BI['shR']]=up*arm*(P[:,0]*J['shL'][0]<=0);W[:,K.BI['hips']]=lo*(1-leg)
    lf=(sh if J['thL'][0]>0 else 1-sh);W[:,K.BI['thL']]=lo*leg*lf;W[:,K.BI['thR']]=lo*leg*(1-lf);W/=W.sum(1,keepdims=True)
    def po(p,o,src,P_,N_,ao,L,K):u=p.at(p.uv[:,0])*2-1;t=1-p.at(p.uv[:,1]);fo=.5+.5*np.cos(u*17+1.2*np.sin(t*3+u*2));n=K.fbm(np.stack([u*14,t*2.2,u*0],1),1.,3,0,251);nn=K.fbm(P_,300,2,0,252);b=(.42+.30*fo+.22*(n-.5)+.05*nn)*(.65+.35*ao);return np.concatenate([np.repeat(b[:,None],3,1).clip(0,1),np.ones((len(P_),1),np.float32)],1).astype(np.float32),(.40+.24*fo+.10*nn).astype(np.float32)
    def pi(p,o,src,P_,N_,ao,L,K):u=p.at(p.uv[:,0])*2-1;t=1-p.at(p.uv[:,1]);fo=.5-.5*np.cos(u*17+1.2*np.sin(t*3+u*2));n=K.fbm(np.stack([u*18,t*2.5,u*0],1),1.,3,0,253);c=K.hx(lining)*((.55+.65*fo+.3*(n-.5))*(.6+.4*ao))[:,None];return np.concatenate([c.clip(0,1),np.ones((len(P_),1),np.float32)],1).astype(np.float32),(.4+.3*fo).astype(np.float32)
    ix=lambda i,k:i*(na+1)+k;Q=_border(P,N,W,[([ix(nt,k) for k in range(na+1)],[ix(nt-2,k) for k in range(na+1)]),([ix(i,0) for i in range(nt+1)],[ix(i,2) for i in range(nt+1)]),([ix(i,na) for i in range(nt+1)],[ix(i,na-2) for i in range(nt+1)])]);kw=dict(kind='gear',metal=0,col=np.ones(3),glow=0);print('     + cloak',len(P),'v')
    return[K.Part('cloak',P,F,U,None,W,2,(430,380),N=N,rough=.80,paint=po,**kw),K.Part('lining',P-N*.005,F[:,::-1],U.copy(),None,W.copy(),0,(240,220),N=-N,rough=.62,paint=pi,**kw),_trim(Q[0],Q[2],Q[1],Q[3],Q[4],H,'cloakhem',trimc,ground)]
  return g
def beltchain(c='#c89a48'):
  """two fine gold chains looped from the belt, with little bells on the longer one"""
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];J=C['J'];y0=J['hips'][1]+.030;zf=lambda x,y,o:_front(C,D,x,y,o);L=[]
    for x0,x1,dr in((.035,.118,.085),(.050,.135,.150)):
      n=int(9+dr*90)
      for i in range(n):u=i/(n-1);x=x0+(x1-x0)*u;y=y0-dr*4*u*(1-u)-.012*u;L.append((zf(x,y,.038),.0042 if i%2 else .0032,0));
      if dr>.1:
        for u in(.3,.5,.7):x=x0+(x1-x0)*u;y=y0-dr*4*u*(1-u)-.020;L.append((zf(x,y,.038),.0078,1))
    A=np.array([q[0] for q in L]);R_=np.array([q[1] for q in L]);from scipy.spatial import cKDTree;T=cKDTree(A)
    def f(p):d,i=T.query(p,k=3);return (d-R_[i]).min(1)
    return[part('bchain',f,A.min(0)-.012,A.max(0)+.012,.0030,1500,c,C,(80,80),bone='hips',rough=.26,metal=.92)]
  return g
def bib(c='#b3853a',n=3):
  """a collar necklace: three worked bands on the breastbone and a row of drops under them"""
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];J=C['J'];ys=J['shL'][1];cy=ys+.085
    pol=lambda p:(np.hypot(p[:,0]*.96,p[:,1]-cy),np.arctan2(p[:,0],cy-p[:,1]))
    def f(p):
      r,a=pol(p);d=D(p);fr=p[:,2]-J['head'][2]+.01;o=np.full(len(p),9.);ok=np.abs(a)-1.42
      for i in range(n):R=.088+.0165*i;o=mn(o,mx(np.hypot(r-R,(d-.006)*.9)-(.0066-.0006*i),(np.abs(a)-1.42+.16*i)*R))
      # drops, longest in the middle
      da=.155;k=np.clip(np.round(a/da),-5,5);aa=(a-k*da)*r;L_=.030-.0036*np.abs(k)+.012*(k==0);o=mn(o,mx(np.hypot(aa,(d-.0055))-.0024,np.abs(r-.121-L_*.5)-L_*.5));o=mn(o,np.sqrt(aa**2+(d-.006)**2*1.2+((r-.121-L_)*.75)**2)-(.0052+.003*(k==0)));return mx(o,fr)
    def m(P,N,K,L):r,a=pol(P);n2=K.fbm(P,230,3,0,241);b=(r<.128);kn=np.sin(a*r*760+np.sin((r-.088)/.0165*6.283)*1.5)*.5+.5;gap=sm(.0030,.0012,np.abs(((r-.088)/.0165+.5)%1-0)*.0165)*b;H=np.where(b,.38+.42*kn,.55);col=K.hx(c)*(.55+.60*H+.2*n2)[:,None];col=K.mix(col,K.hx('#33210e'),np.clip(gap+.35*(kn<.25)*b,0,1)*.8);return col.astype(np.float32),H.astype(np.float32)
    return[part('bib',f,[-.16,cy-.19,-.26],[.16,cy+.03,J['head'][2]+.01],.0030,3600,c,C,(230,170),bone='chest',rough=.30,metal=.9,mats=m)]
  return g
def armring(c='#a87a34',at=.32):
  """a twisted gold ring round each upper arm, where the bodice ends and the sleeve begins"""
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];out=[]
    for S in'LR':
      a,b=C['J']['sh'+S],C['J']['el'+S];Ln=np.linalg.norm(b-a);u=(b-a)/Ln;z=np.array([0,0,-1.]);z=z-u*(z@u);z/=np.linalg.norm(z);x=np.cross(u,z);c0=Ln*at
      def q(p,a=a,u=u,z=z,x=x):r=p-a;return r@u,np.arctan2(r@x,r@z),np.linalg.norm(r-(r@u)[:,None]*u,axis=1)
      def f(p,q=q):t,an,r=q(p);d=D(p);o=np.full(len(p),9.);[None for _ in()];o=mn(np.hypot(t-c0+.008,d-.006)-.0062,np.hypot(t-c0-.008,d-.006)-.0062);return mx(mn(o,mx(np.abs(t-c0)-.009,mx(d-.0075,-(d-.0002)))),r-.105)
      def m(P,N,K,L,q=q):t,an,r=q(P);tw=np.sin(an*34+(t-c0)*900)*.5+.5;H=.35+.45*tw;return(K.hx(c)*(.50+.62*tw)[:,None]).astype(np.float32),H.astype(np.float32)
      m0=a+u*c0;out.append(part('ring'+S,f,m0-.12,m0+.12,.0038,900,c,C,(130,40),bone='sh'+S,rough=.30,metal=.9,mats=m))
    return out
  return g
def goldcuff(c='#a87a34'):
  """worked gold vambraces with a vine running up them"""
  def g(V,Vg,Nf,parts):
    C=ctx(V,Vg,Nf,parts);D=C['D'];out=[]
    for S in'LR':
      e,h=C['J']['el'+S],C['J']['h'+S];u=(e-h)/np.linalg.norm(e-h);z=np.array([0,0,-1.]);z=z-u*(z@u);z/=np.linalg.norm(z);x=np.cross(u,z)
      def q(p,h=h,u=u,z=z,x=x):r=p-h;return r@u,np.arctan2(r@x,r@z),np.linalg.norm(r-(r@u)[:,None]*u,axis=1)
      def f(p,q=q):
        t,a,r=q(p);d=D(p);o=mx(mx(d-.0075,-(d-.0008)),np.abs(t-.120)-.046)
        for y in(.074,.166):o=mn(o,np.hypot(t-y,d-.0062)-.0056)
        return mx(o,r-.085)
      def m(P,N,K,L,q=q):
        t,a,r=q(P);n=K.fbm(P,60,4,1,251);v=np.abs(a*.040-.010*np.sin((t-.12)*95));vine=sm(.0026,.0012,v);u_=((t*36)%1-.5)/36;sd=np.sign(np.sin(t*36*np.pi));lf=np.hypot((a*.040-.010*np.sin((t-.12)*95)-sd*.0095)/.0085,u_/.0065);leaf=sm(1.05,.85,lf);rim=(np.abs(t-.12)>.041);tw=np.sin(a*26+t*700)*.5+.5;H=np.where(rim,.40+.4*tw,.42+.36*np.maximum(vine,leaf));dk=np.where(rim,.5*(1-tw),1-np.maximum(vine,leaf));col=K.mix((K.hx(c)*(.9+.3*n)[:,None]).astype(np.float32),K.hx('#3c2913')*(.8+.5*n)[:,None],dk*.66);return col.astype(np.float32),H.astype(np.float32)
      out.append(part('vamb'+S,f,np.minimum(h,h+u*.18)-.08,np.maximum(h,h+u*.18)+.08,.0036,1700,c,C,(210,170),bone='el'+S,rough=.32,metal=.88,mats=m))
    return out
  return g
def _feather(p,o,src,P,N,ao,L,K):
  """one feather to a card, four kinds: a quill, barbs raked back from it, a few of them parted, a round tip"""
  u=p.at(p.uv[:,0])*4;v=p.at(p.uv[:,1]).clip(0,1);k=np.floor(u).clip(0,3);x=(u-k-.5)*2.08;k=k.astype(int);lean=np.array([.10,-.12,.05,-.04])[k];x=x-lean*v*v;ax=np.abs(x);w=.80*np.clip(v/.16,0,1)**.6*np.sqrt(np.clip(1-((v-.42)/.58).clip(0,1)**3.2,0,1))+.03;b=v-ax*.34;ph=b*np.array([92,80,100,86])[k];ba=np.sin(ph*6.283)*.5+.5;spl=np.sin(b*np.array([11,14,9,12])[k]*6.283+k*2.)+.6*np.sin(b*31+k);a=(ax<w*(1-.42*np.clip(spl-.95,0,1)*(ax/np.maximum(w,.01)>.25)))*1.;a=np.where((v<.14)&(ax<.10),1,a);q=sm(.075,.03,ax);sh=.42+.30*ba+.22*sm(.2,.9,ax/np.maximum(w,.01));c=np.repeat(sh[:,None],3,1)*np.array([.86,1.,.94]);irid=sm(.25,.8,ax/np.maximum(w,.01))*sm(.2,.8,v);c=c+irid[:,None]*np.array([.0,.26,.20])*(.5+.5*ba)[:,None];c=c*(1-q)[:,None]+q[:,None]*.30;return np.concatenate([c.clip(0,1),a[:,None]],1).astype(np.float32),(.4+.25*ba+.25*q).astype(np.float32)
def mantle(seed=8,n=1500):
  """black-green feathers lapped over both shoulders and across the back of the neck, open at the front"""
  def g(V,Vg,Nf,parts):
    import people as K,beast,xatlas as X
    C=ctx(V,Vg,Nf,parts);D=C['D'];J=C['J'];ys=J['shL'][1];xs=abs(J['shL'][0]);z0=J['shL'][2];nk=J['head']
    def low(p):b=sm(-.02,.06,p[:,2]-z0);ax=np.abs(p[:,0]);return ys-.060-.030*sm(xs-.03,xs+.04,ax)-b*(.075-.10*ax)
    def f(p):
      d=D(p);ax=np.abs(p[:,0]);neck=.082-np.hypot(p[:,0],(p[:,2]-nk[2]-.004)*.95);op=np.where(p[:,2]<z0-.005,.118+.10*np.clip(ys+.05-p[:,1],0,1)-ax,-1);return mx(mx(mx(d-.022,-(d-.006)),mx(low(p)-p[:,1],mx(p[:,1]-ys-.075,neck))),mx(op,ax-xs-.080))
    v,t,N=trim(*solid(f,[-.36,ys-.22,-.26],[.36,ys+.11,.28],.0080),3600);W=C['tree'].query(v,k=8);k=1/(W[0]+2e-3)**2;w=(C['w'][W[1]]*k[...,None]).sum(1);w/=w.sum(1,keepdims=True)
    for S in'LR':
      a=w[:,K.BI['el'+S]]+w[:,K.BI['h'+S]];w[:,K.BI['sh'+S]]+=a;w[:,K.BI['el'+S]]=w[:,K.BI['h'+S]]=0;m=w[:,K.BI['sh'+S]]*.40;w[:,K.BI['sh'+S]]-=m;w[:,K.BI['chest']]+=m
    def tone(P):
      n1=K.fbm(P,30,3,0,seed);n2=K.fbm(P,75,2,0,seed+1);q=np.repeat(np.array([[.10,.13,.12]],np.float32),len(P),0);q=K.mix(q,np.array([.11,.31,.22],np.float32),sm(.48,.66,n1)*.8);q=K.mix(q,np.array([.26,.10,.14],np.float32),sm(.55,.72,n2)*.6);return q.astype(np.float32)
    vm,ix,uv=X.parametrize(v.astype(np.float32),t.astype(np.uint32),N.astype(np.float32));base=K.Part('mantle',v[vm],ix.astype(int),uv.astype(float),None,w[vm],0,(110,110),N=N[vm],kind='gear',rough=.85,metal=0,paint=lambda p,o,src,P_,N_,ao,L,K:(np.concatenate([np.repeat(K.hx('#10201a')[None],len(P_),0)*(.4+.6*ao)[:,None],np.ones((len(P_),1))],1).astype(np.float32),np.full(len(P_),.5,np.float32)),col=np.ones(3),glow=0)
    outer=((D(v)>.017)[t].mean(1)>.5)&((N[:,1]>-.25)&((N*[1,0,1]@np.eye(3)*(v*[1,0,1]-[0,0,nk[2]])).sum(1)>-.02))[t].all(1)
    def fl(r,o):s=np.sign(r[:,0]);out_=sm(.05,.20,np.abs(r[:,0]));return np.stack([s*(.45+.55*out_),-.80-.3*out_,.55*sm(-.02,.05,r[:,2]-z0)-.30*sm(.02,-.05,r[:,2]-z0)],1)
    q=beast.fur('feathers',v,N,tone(v),w,t[outer],n,.110,.040,fl,.13,seed,jit=.07,curl=.62,size=(300,150),lenf=lambda r:.72+.55*sm(.06,.0,r[:,1]-low(r))+.15*sm(xs-.04,xs+.05,np.abs(r[:,0])),shine=.86);q.paint=_feather;return[base,q]
  return g
def _hairW(P,E,J,back):
  """hair rides on the head, then lets go of it and lies on the body"""
  import people as K
  w=np.zeros((len(P),17));h=sm(J['shL'][1]+.045,E[1]-.055,P[:,1]);k=.34 if back else .10;w[:,K.BI['head']]=h;w[:,K.BI['hair']]=(1-h)*k;w[:,K.BI['chest']]=(1-h)*(1-k);return w
def _ribbons(name,Q,Nr,hw,look,tone,W,size,roots=None,rag=.05,relief=.30,seed=31):
  """long hair as ribbons along ready-made lines. Q: n lines of m points, Nr: which way is out at each, tone: a colour for each point
  (darker at the root and underneath, gold at the ends). Each ribbon carries one of eight painted locks, the last three thin ones"""
  import people as K
  n,m=Q.shape[:2];rng=np.random.default_rng(seed);t=np.gradient(Q,axis=1);t/=np.linalg.norm(t,axis=2,keepdims=True)+1e-9;s=np.cross(t,Nr);s/=np.linalg.norm(s,axis=2,keepdims=True)+1e-9;col=np.where(look>0,rng.integers(5,8,n),rng.integers(0,5,n));fl=np.where(rng.random(n)<.5,-1,1);V=np.linspace(0,1,m);P=[];N=[];U=[]
  for q in(-1,1):
    P.append(Q+s*(hw*q)[:,:,None]);z=Nr+s*q*.30;N.append(z/np.linalg.norm(z,axis=2,keepdims=True));U.append(np.stack([np.repeat(((fl*q+1)/2*.117+.004+col*.125)[:,None],m,1),np.repeat(V[None],n,0)],2))
  S=lambda A:np.stack(A,2).reshape(n*m*2,-1);P,N,U=S(P),S(N),S(U);a=(np.arange(n)[:,None]*m*2+np.arange(m-1)[None]*2).reshape(-1,1);F=np.concatenate([a+[0,1,3],a+[0,3,2]])
  def pt(p,o,src,P_,N_,ao,L_,K):
    U0=p.at(np.array(p.uv[:,0]));V0=p.at(np.array(p.uv[:,1])).clip(0,1);c=np.floor(U0*8).astype(int).clip(0,7);x=((U0*8)%1-.032)/.936;sp=c>4;R=np.random.default_rng(seed);nz=lambda fx,fv,k:K.fbm(np.stack([x*fx+c*9.7,V0*fv,c*3.1],1),1.,2,0,k);bend=.10*np.sin(V0*4.5+c*1.9)*V0;xb=x+bend
    fine=K.fbm(np.stack([xb*52+c*9.7,V0*1.6,c*3.1],1),1.,3,0,41);mid=K.fbm(np.stack([xb*9+c*9.7,V0*1.1,c*3.1],1),1.,2,0,43);lum=.84+.58*(fine-.5)+.26*(mid-.5);ht=.5+.9*(fine-.5)+.3*(mid-.5);al=np.zeros(len(x),np.float32);e=np.abs(x-.5)*2
    for i in range(30):# single hairs, for the edges, the start and the ends
      T=lambda lo,hi:R.uniform(lo,hi,8)[c].astype(np.float32);x0=(i+T(.1,.9))/30*.92+.04;cl=np.where(x0<.36,.26,np.where(x0<.66,.52,.76))+T(-.05,.05);en=T(.62,1.0);st=np.where(sp,T(0,.22),T(0,rag));xc=x0+(cl-x0)*T(.35,.95)*V0**2.2-bend*.6+T(-.02,.02)*np.sin(V0*T(2,6)+T(0,6));w=np.where(sp,.022,.027)*T(.7,1.2)*np.clip((en-V0)/(en-st)*1.6,0,1)**.7*np.clip((V0-st)/max(rag*.8,.03)+.12,0,1)*(V0>=st);w=np.where(sp&(i%2==0),0,w);d=np.abs(x-xc);a_=np.clip((w-d)/.012+.5,0,1)*(w>.002);top=a_>.4;al=np.maximum(al,a_);mk=.5*np.where(sp,1,sm(.30,.75,V0));lum=np.where(top,lum*(1-mk)+mk*T(.74,1.06),lum)
    body=sm(.92,.58,V0+.35*(nz(16,3.,7)-.5))*sm(1.,.72,e+.7*(nz(20,3.5,9)-.5))*sm(rag*.5,rag*1.3,V0-rag*1.1*e*e+rag*2.6*(nz(22,.5,11)-.5))*~sp;al=np.maximum(al,body);cc=(lum*(.90+.10*ao)).clip(0,1)[:,None];return np.concatenate([np.repeat(cc,3,1),al[:,None]],1).astype(np.float32),ht.clip(0,1).astype(np.float32)
  q=K.Part(name,P,F.astype(int),U,None,W(P),3,size,N=N,kind='lock',rough=.62,metal=1,paint=pt,col=np.ones(3),glow=0,vc=np.repeat(tone.reshape(n*m,3),2,0).clip(0,1));q.roots=Q[:,0] if roots is None else roots;q.relief=relief;q.nt0=len(F)*250# a card is as plain as it can be already: the trimmer leaves these alone
  print('     +',name,n,'ribbons',len(P),'v',len(F),'t');return q
def tresses(seed=14,long=320,fill=250,edge_=330):
  """long thick hair from a soft side parting: lifted off the brow, over the crown and on down the back in one piece, gathered into
  waving locks, some of it in front of the shoulders, a few strands loose by the cheeks"""
  def g(V,Vg,Nf,parts):
    rng=np.random.default_rng(seed);C=ctx(V,Vg,Nf,parts);J=C['J'];ys=J['shL'][1];E=(C['eL']+C['eR'])/2;hp=[p for p in parts if p.name=='head'][0];zc=(C['front']+C['back'])/2;sd=C['side'];pt=.020;eye=np.eye(3)*.005;H=C['H'];D=Wrap([p for p in parts if p.name in('head','torso','mantle') or p.kind=='cloth'],('skin','cloth','gear'));u_=lambda f:f/(np.linalg.norm(f,axis=-1,keepdims=True)+1e-9)
    grad=lambda F,p:u_(np.stack([F(p+eye[i])-F(p-eye[i]) for i in range(3)],1))
    def edge(c):# how far above the hairline
      x=np.abs(c[:,0]);z=c[:,2]-E[2];y=c[:,1]-E[1];w=.0016*np.sin(c[:,0]*410)+.0012*np.sin(z*700+c[:,0]*300);fr=.0500-.0025*np.exp(-((c[:,0]-.006)/.016)**2)-5.*np.clip(x-.016,0,1)**2+.0022*np.sin(c[:,0]*95+1.)+.0012*np.sin(c[:,0]*930);tm=.0345-1.6*np.clip(z-.022,0,1);side=np.where(z<.080,np.maximum(tm,-.034),np.where(z<.112,.014,-.062));return np.where(z<.022,y-fr,y-side)+w
    on=lambda a,b:lambda c:((edge(c)>a)&(edge(c)<b)&(np.abs(c[:,0])<.095)).astype(float);hi=lambda p:np.clip((p[:,1]-E[1]-.030)/.055,0,1);bk=lambda p:sm(zc+.005,zc+.080,p[:,2]);hang=lambda p:sm(E[1]-.005,E[1]-.075,p[:,1])
    # the back of whatever she has on, smoothed: hair slides out over a collar, it does not pile up on it
    from scipy.interpolate import RegularGridInterpolator as Rg
    from scipy.ndimage import gaussian_filter as Gf
    gx=np.linspace(-.17,.17,23);gy=np.linspace(ys-.46,ys+.16,42);zz=np.linspace(.36,-.03,100);q=np.stack(np.meshgrid(gx,gy,zz,indexing='ij'),-1);i=(D(q.reshape(-1,3)).reshape(q.shape[:3])<.004);zb=np.where(i.any(2),zz[i.argmax(2)],-.03);zb=np.maximum(zb,J['head'][2]+.01)
    for k in range(len(gy)-2,-1,-1):zb[:,k]=np.maximum(zb[:,k],zb[:,k+1]-(gy[1]-gy[0])*.10)# it falls clear of the waist
    zb=Gf(zb,(1.6,1.5));Zb=Rg((gx,gy),zb,bounds_error=False,fill_value=None);back=lambda x,y:Zb(np.stack([np.clip(x,-.17,.17),np.clip(y,gy[0],gy[-1])],1))
    def flow(p,s,x0,lay):
      y=hi(p);b=bk(p);h=hang(p)*sm(zc-.01,zc+.03,p[:,2]);z=p[:,2]-E[2];sg=np.tanh((p[:,0]-pt*np.clip(1-z/.10,0,1))/.024);up=np.clip(1-s/.045,0,1)*sm(.045,.0,z)
      f=np.stack([sg*(.25*y*(1-b)+.06)-.5*p[:,0]/.08*b*(1-y),.20*(1-b)*y+.95*up-.50*(1-y)*sm(.01,.05,z)-1.7*b,1.0-.95*b],1);zt=back(p[:,0],p[:,1]-.035)+.008+.034*lay;dn=np.stack([((x0-p[:,0])*6.).clip(-.6,.6),-1.+0*y,((zt-p[:,2])*16*sm(ys+.24,ys+.12,p[:,1])).clip(-.35,.95)],1);return u_(u_(f)*(1-h)[:,None]+dn*h[:,None])
    def walk(r,o,L,lay,m,sub,lift=1.):
      """comb each line over the head, held at the height the hairdo has there, and let it hang once it is past the neck"""
      M=(m-1)*sub;p=r-o*.003;d=None;Q=[p];x0=(np.argsort(np.argsort(r[:,0]))/len(r)*2-1)*.110+rng.normal(0,.007,len(r))
      for k in range(1,M+1):
        s=L*k/M;f=flow(p,s,x0,lay);d=f if d is None else u_(d*.6+f*.4);p=p+d*(L/M)[:,None];e=np.where(hang(p)>.98,1.,sm(-.004,.050,edge(p)));y=hi(p);tall=(.0045+(.0105+.0125*y+.005*bk(p))*e)*lift;t=.30+.55*lay+.15*sm(0,.15,s);h=np.where(hang(p)>.5,.012+.026*lay,tall*t)*sm(0,.030,s+.006);a=hang(p)[:,None];w=h-H(p);p=p+grad(H,p)*(np.where(w>0,w*.8,w*.45).clip(-.006,.012))[:,None]*(1-a)
        Q.append(p)
      return np.stack(Q[::sub],1)
    def curl(Q,L,amp,lam,grp,pull,start=.10):
      """gather lines into locks that wave together and draw in toward their ends"""
      n,m=Q.shape[:2];c=Q[:,m//2];G=rng.choice(n,grp,replace=False);i=cKDTree(c[G]).query(c)[1];T=np.linspace(0,1,m)[None,:,None];s=T*L[:,None,None];k=pull*sm(.30,1.,T);Q=Q*(1-k)+(Q[G[i]]+(Q[:,:1]-Q[G[i]][:,:1])*.12)*k;t=u_(np.gradient(Q,axis=1));out=u_(Q-np.array([0,0,zc])*[1,0,1]-Q*[0,1,0]);sv=u_(np.cross(t,out));ph=(c[G,0]*9+rng.normal(0,.45,grp))[i][:,None,None]+rng.normal(0,.28,n)[:,None,None];l=(lam*rng.uniform(.94,1.07,grp))[i][:,None,None];a=amp*(sm(start,start+.22,s) if start<.09 else .12+.88*sm(E[1]+.015,E[1]-.105,Q[:,:,1:2]));w=(E[1]-Q[:,:,1:2])/l*2*np.pi+ph;return Q+sv*a*np.sin(w)+out*a*.40*np.cos(w)
    def clear(Q,off,it=3,D=D):
      sh=Q.shape
      for _ in range(it):p=Q.reshape(-1,3);d=D(p);Q=(p+grad(D,p)*np.clip(off.reshape(-1)-d,0,.014)[:,None]).reshape(sh)
      return Q
    def norm(Q):
      p=Q.reshape(-1,3);a=hang(p)[:,None];o=u_(np.stack([p[:,0],0*p[:,0]+.02,p[:,2]-zc+.02],1));g=u_(p-[0,E[1]+.015,zc]);n=u_(g*(1-a)+o*a).reshape(Q.shape);t=u_(np.gradient(Q,axis=1));return u_(n-t*(n*t).sum(2,keepdims=True)*.5)
    def tone(Q,L,lay,k=1.):
      n,m=Q.shape[:2];s=Q[:,:,1];e=sm(E[1]+.085,ys-.12,s)[:,:,None];b=(rng.normal(1,.035,n)[:,None]*(.84+.16*lay[:,None]))[:,:,None]*k;g=(rng.random(n)<.25)[:,None,None]*.22;w=np.clip(e+g,0,1);return b*(np.array([.80,.68,.59])*(1-w)+np.array([.98,.98,.98])*w)
    hw=lambda w,m,tp=.55,st=.55:w[:,None]*(st+(1-st)*sm(0,.12,np.linspace(0,1,m)))[None]*(1-tp*np.linspace(0,1,m)**2.2)[None];Wt=lambda P:_hairW(P,E,J,1);out=[]
    # the length of it: from the brow and the crown to the middle of the back
    r,o=_roots(hp,on(.009,1),long,rng,lambda c:.5+1.1*np.clip((c[:,1]-E[1]-.02)/.06,0,1)+.8*(c[:,2]>zc)+1.3*sm(.03,.0,edge(c))*(c[:,2]-E[2]<.06));lay=rng.random(long);y0=np.clip(r[:,1]-E[1],-.05,.1);L=(.50+1.1*y0+.55*np.clip(zc-r[:,2],0,1))*rng.uniform(.80,1.10,long);fw=lambda r:np.clip(.62*sm(E[2]+.17,E[2]+.02,r[:,2])+.38*sm(E[1]-.03,E[1]+.09,r[:,1]),0,1);lay=np.clip(.80*fw(r)+.20*lay,0,1);m=17;Q=walk(r,o,L,lay,m,4);Q=curl(Q,L,.0185,.160,54,.52,.1);Q=clear(Q,np.where(np.arange(m)<1,-.01,np.minimum(.004+.010*lay[:,None],.02))*np.ones((long,m)));out.append(_ribbons('mane',Q,norm(Q),hw(rng.uniform(.0105,.0150,long),m),np.zeros(long),tone(Q,L,lay),Wt,(520,520)))
    # shorter pieces that thicken the crown and close the partings
    r,o=_roots(hp,on(.007,1),fill,rng,lambda c:.8+1.4*sm(.035,.01,edge(c))*(c[:,2]-E[2]<.05)+.8*np.clip((c[:,1]-E[1]-.02)/.06,0,1)-.79*((c[:,2]>zc)&(c[:,1]<E[1]+.055)));lay=np.clip(.35*fw(r)+.08*rng.random(fill),0,.4);L=rng.uniform(.08,.15,fill)*(1-.45*bk(r));m=6;Q=walk(r,o,L,lay,m,5);Q=curl(Q,L,.0035,.10,70,.25,.03);out.append(_ribbons('crown',Q,norm(Q),hw(rng.uniform(.0095,.0135,fill),m,.4),rng.random(fill)<.25,tone(Q,L+.06,lay),Wt,(300,170),rag=.16,seed=33))
    # where it starts: fine short hairs, thinning out over the skin
    r,o=_roots(hp,lambda c:on(-.0045,.015)(c)*((c[:,2]-E[2])<.075),edge_,rng);lay=rng.random(edge_)*.6;L=rng.uniform(.026,.066,edge_)*(1-.35*sm(.004,-.003,edge(r)));m=4;Q=walk(r,o,L,lay,m,4,.75);out.append(_ribbons('hairline',Q,norm(Q),hw(rng.uniform(.0022,.0042,edge_),m,.5,.7),np.ones(edge_),tone(Q,L+.10,lay*.4+.6),Wt,(200,120),rag=.34,seed=35))
    # in front of the shoulders, and by the cheeks
    B_=C['D'];over=lambda x:.012+.022*sm(.100,.122,np.abs(x));Fr=lambda x,y:_front(C,B_,x,y,over(x)+.004)
    Qs=[];Ls=[];ws=[];lk=[]
    for s in(-1,1):
      for dx,dz,ln in((.016,.012,-.30),(-.020,.006,-.24),(.034,.020,-.34)):
        top=[[s*(sd-.016),E[1]+.052,E[2]+.100],[s*(sd+.002),E[1]-.004,E[2]+.090],[s*(sd+.006),E[1]-.070,E[2]+.076],[s*(sd+.013),E[1]-.125,E[2]+.060]];fr=[Fr(s*(x+dx*f),ys+y) for x,y,f in((.100,.004,.6),(.108,-.060,1),(.108,-.130,1),(.100,-.200,1),(.090,ln,.8))];g0,l=_spline(top+[list(q+np.array([0,0,dz*.3])) for q in fr],40);g0=_settle(g0,B_,.012,3);nn=9
        for j in range(nn):a=rng.normal(0,.008,3)*[1,.3,.8];e=int(40*rng.uniform(.78,1.));q,l=_spline(g0[:e:3]+a,17);Qs.append(q);Ls.append(l);ws.append(rng.uniform(.008,.012));lk.append(rng.random()<.35)
    Q=np.stack(Qs);L=np.array(Ls);n=len(Q);Q=curl(Q,L,.0115,.15,12,.45,.05);Q=clear(Q,over(Q[:,:,0])*sm(ys+.13,ys+.05,Q[:,:,1])+.003,D=B_);lay=rng.random(n)*.5+.4;out.append(_ribbons('fall',Q,norm(Q),hw(np.array(ws),17,.6),np.array(lk),tone(Q,L,lay),Wt,(300,300),seed=37))
    Qs=[];Ls=[]
    for s in(-1,1):
      for x,y,z,ln,bow in((.062,.040,.026,.20,.013),(.067,.030,.036,.235,.017),(.069,.020,.044,.17,.014)):
        k=rng.uniform(.92,1.08);P_=[[s*x,E[1]+y,E[2]+z],[s*(x+.010),E[1]+y-.022,E[2]+z-.007],[s*(sd+bow*.9),E[1]-.012,E[2]+z-.004],[s*(sd+bow*.55),E[1]-.055,E[2]+z-.002],[s*(sd+bow*.05),E[1]-.095*k,E[2]+z-.006],[s*(sd-.004+bow*.5),E[1]+y-ln*k,E[2]+z-.002]];g0,l=_spline(P_,30);g0=_settle(g0,Wrap([p for p in parts if p.name in('head','torso')]),.004,3)
        for j in range(3):q,l=_spline(g0[::3]+rng.normal(0,.0022,3)+np.linspace(0,1,10)[:,None]*rng.normal(0,.005,3)*[1,0,1],13);Qs.append(q);Ls.append(l)
    Q=np.stack(Qs);L=np.array(Ls);n=len(Q);T=np.linspace(0,1,13)[None,:]*L[:,None];ph=np.repeat(rng.random(6)*6,3)[:,None]+rng.normal(0,.25,(n,1));Q[:,:,2]+=.0045*sm(.02,.09,T)*np.sin(T/.075*6.283+ph);Q[:,:,0]+=.0028*sm(.02,.09,T)*np.cos(T/.075*6.283+ph);out.append(_ribbons('wisps',Q,norm(Q),hw(rng.uniform(.0030,.0048,n),13,.6),np.arange(n)%3>0,tone(Q,L+.08,np.full(n,.9)),lambda P:_hairW(P,E,J,0),(150,260),seed=39));return out
  return g
def _spline(Q,m):
  from scipy.interpolate import CubicSpline
  Q=np.array(Q,float);s=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]);return CubicSpline(s,Q)(np.linspace(0,s[-1],m)),s[-1]
def _settle(P,D,off,it=6):
  """lift a line clear of what is under it, and keep it smooth"""
  e=.004
  for _ in range(it):
    d=D(P);g=np.stack([D(P+np.eye(3)[i]*e)-D(P-np.eye(3)[i]*e) for i in range(3)],1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9;P=P+g*np.clip(off-d,0,.02)[:,None];P[1:-1]=P[1:-1]*.5+(P[:-2]+P[2:])*.25
  return P
def plaits(c='#b98a3c'):
  """two thick braids in front with gold rings on them, and a thin one along each side of the head"""
  def g(V,Vg,Nf,parts):
    import people as K
    C=ctx(V,Vg,Nf,parts);J=C['J'];E=(C['eL']+C['eR'])/2;ys=J['shL'][1];zc=(C['front']+C['back'])/2;sd=C['side'];Dh=Wrap([p for p in parts if p.name in('head','torso') or p.kind=='cloth']);D=C['D'];X0=J['head'];hP=[];hN=[];hU=[];hF=[];o0=0;rings=[]
    def rope(Q,r0,per,taper,off):
      nonlocal o0
      P,Ln=_spline(Q,90);P=_settle(P,Dh,off);P,Ln=_spline(P[::6],int(Ln/per*12)+1);m=len(P);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);e=.004;G=np.stack([Dh(P+np.eye(3)[i]*e)-Dh(P-np.eye(3)[i]*e) for i in range(3)],1)
      for _ in range(6):G[1:-1]=G[1:-1]*.5+(G[:-2]+G[2:])*.25
      G=G-T*(G*T).sum(1,keepdims=True);G/=np.linalg.norm(G,axis=1,keepdims=True)+1e-9;S=np.cross(T,G);u=np.linspace(0,1,m);R=r0*(1-taper*u**2)*np.clip(.45+u*7,0,1)*np.where(u>.93,1-.45*(u-.93)/.07,1);th=u*Ln/per*2*np.pi;c_=8
      for j in range(3):
        a=th+j*2*np.pi/3;cen=P+S*(np.sin(a)*R*1.02)[:,None]+G*(np.sin(2*a)*R*.48)[:,None];t=np.gradient(cen,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True);n1=G-t*(G*t).sum(1,keepdims=True);n1/=np.linalg.norm(n1,axis=1,keepdims=True);n2=np.cross(t,n1);V_=[];N_=[];U_=[]
        for k in range(c_+1):q=k/c_*2*np.pi;d=n1*np.cos(q)*.80+n2*np.sin(q)*1.06;V_.append(cen+d*(R*.80)[:,None]);z=n1*np.cos(q)*1.06+n2*np.sin(q)*.80;N_.append(z/np.linalg.norm(z,axis=1,keepdims=True));U_.append(np.stack([np.full(m,(j+k/c_)/3),u],1))
        hP.append(np.stack(V_,1).reshape(-1,3));hN.append(np.stack(N_,1).reshape(-1,3));hU.append(np.stack(U_,1).reshape(-1,2));i=(np.arange(m-1)[:,None]*(c_+1)+np.arange(c_)).reshape(-1)+o0;A=np.stack([i,i+1,i+c_+2],1);B=np.stack([i,i+c_+2,i+c_+1],1);F=np.concatenate([A,B]);fn=np.cross(hP[-1][F[:,1]-o0]-hP[-1][F[:,0]-o0],hP[-1][F[:,2]-o0]-hP[-1][F[:,0]-o0]);hF.append(F if (fn*hN[-1][F[:,0]-o0]).sum()>0 else F[:,::-1]);o0+=m*(c_+1)
      return P,T,R,Ln
    big=[]
    for s in(-1,1):
      top=[[s*(sd-.012),E[1]+.046,E[2]+.072],[s*(sd+.004),E[1]-.010,E[2]+.052],[s*(sd-.001),E[1]-.060,E[2]+.050],[s*(sd-.004),E[1]-.105,E[2]+.044]];fr=[_front(C,D,s*x,ys+y,.024) for x,y in((.088,.012),(.098,-.050),(.102,-.120),(.098,-.200),(.088,-.275),(.080,-.335))];big.append(rope(top+[list(q) for q in fr],.0128,.076,.28,.016))
      rope([[s*.030,E[1]+.066,E[2]+.004],[s*.060,E[1]+.066,E[2]+.030],[s*.076,E[1]+.052,E[2]+.075],[s*.070,E[1]+.034,zc+.045],[s*.040,E[1]+.022,C['back']-.006],[s*.006,E[1]+.012,C['back']+.004]],.0068,.036,.15,.012)
    P=np.concatenate(hP);N=np.concatenate(hN);U=np.concatenate(hU);F=np.concatenate(hF)
    def pt(p,o,src,P_,N_,ao,L_,K):
      U0=p.at(p.uv[:,0]);V0=p.at(p.uv[:,1]);n1=K.fbm(np.stack([U0*130,V0*9,0*U0],1),1.,3,0,261);n2=K.fbm(np.stack([U0*230,V0*12,0*U0+3],1),1.,2,0,262);x=(U0*3)%1;e=np.abs(np.cos(x*np.pi));k=(.40+.75*n1+.50*(n2-.5))*(.52+.48*e)*(.66+.34*ao)*1.28;return np.concatenate([np.repeat((k*.92)[:,None],3,1).clip(0,1),np.ones((len(k),1))],1).astype(np.float32),(.3+.5*n1+.25*(n2-.5)).astype(np.float32)
    out=[K.Part('plaits',P,F,U,None,_hairW(P,E,J,0),3,(150,560),N=N,kind='gear',rough=.62,metal=1,paint=pt,col=np.ones(3),glow=0)];print('     + plaits',len(P),'v',len(F),'t')
    for s,(Q,T,R,Ln) in zip('LR',big):
      m=len(Q);at=[int(m*v) for v in(.40,.44,.62,.80,.95)]
      def f(p,Q=Q,T=T,R=R,at=at):
        o=np.full(len(p),9.)
        for i in at:d=p-Q[i];t=d@T[i];r=np.linalg.norm(d-t[:,None]*T[i],axis=1);rr=R[i]*1.46;o=mn(o,mx(np.abs(t)-.0058,np.abs(r-rr)-.0024));o=mn(o,np.hypot(np.abs(t)-.0055,r-rr-.001)-.0022)
        return o
      pr=part('beads'+s,f,Q.min(0)-.035,Q.max(0)+.035,.0030,1300,c,C,(90,90),rough=.28,metal=.92,mats=lambda P,N,K,L:((K.hx(c)*(.75+.45*(np.sin(P[:,1]*2600)*.5+.5))[:,None]).astype(np.float32),(.4+.4*(np.sin(P[:,1]*2600)*.5+.5)).astype(np.float32)));pr.W=_hairW(pr.P,E,J,0);out.append(pr)
    return out
  return g
