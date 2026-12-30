#!/usr/bin/env python3
"""Finishes the weapons: src/arms.json. The guns' shapes come from tools/armoury.py. Each is unwrapped and given a painted, worn skin:
edges rolled over, shadow in the gaps, bare metal on the corners, scratches, stippled polymer, grime and engraving. The katana and the axe are photo scans.

  python3 tools/arms.py [names...]    needs numpy opencv scipy trimesh embreex xatlas bpy manifold3d shapely, node with esbuild and ktx2-encoder
  PH=<folder>  Poly Haven scans (CC0): metal_plate_02, blue_metal_plate textures; antique_katana_01, wooden_axe_02 models
"""
import base64,json,os,subprocess,sys
import numpy as np,cv2,trimesh,xatlas
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'../src/arms.json');MO=os.environ.get('MO','/tmp/mo');PH=os.environ.get('PH','/tmp/ph');rng=np.random.default_rng(3)
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode();sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)],np.float32)
def ktx(a,kind):
 f='/tmp/_arm';np.ascontiguousarray(a).tofile(f+'.rgba');subprocess.check_call(['node',HERE+'/pack.mjs',MO,f+'.rgba',str(a.shape[1]),str(a.shape[0]),kind,f+'.ktx2'],stdout=subprocess.DEVNULL);return base64.b64encode(open(f+'.ktx2','rb').read()).decode()
def vn3(P,f,seed=0):
 # smooth value noise at points
 P=P*f+seed*17.3;i=np.floor(P).astype(np.int64);u=P-i;u=u*u*(3-2*u)
 def h(a):n=(a[:,0]*73856093)^(a[:,1]*19349663)^(a[:,2]*83492791);n=(n^(n>>13))*1274126177&0x7fffffff;return ((n^(n>>16))&0xffff)/65535.
 o=0
 for x in(0,1):
  for y in(0,1):
   for z in(0,1):o=o+h(i+[x,y,z])*np.where(x,u[:,0],1-u[:,0])*np.where(y,u[:,1],1-u[:,1])*np.where(z,u[:,2],1-u[:,2])
 return o
def fbm(P,f,o=4,s=0):return sum(vn3(P,f*2**k,s+k)*.5**k for k in range(o))/sum(.5**k for k in range(o))
def tri(im,P,N,scale):
 # wrap a flat picture round the shape
 w=np.abs(N)**4;w/=w.sum(1,keepdims=True);h=im.shape[0];s=lambda a,b:im[(np.mod(a*scale,1)*h).astype(int)%h,(np.mod(b*scale,1)*h).astype(int)%h];return s(P[:,1],P[:,2])*w[:,:1]+s(P[:,2],P[:,0])*w[:,1:2]+s(P[:,1],P[:,0])*w[:,2:]
def lum(k):
 f=f'{PH}/{k}_diff.jpg'
 if not os.path.exists(f):subprocess.check_call(['curl','-sfS','-o',f,f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{k}/{k}_diff_1k.jpg'])
 i=cv2.imread(f).astype(np.float32).mean(2)/255;i=i/cv2.GaussianBlur(cv2.copyMakeBorder(i,200,200,200,200,cv2.BORDER_WRAP),(0,0),60)[200:-200,200:-200];return np.clip(i,.4,1.8)[...,None]
# what each named material is made of: colour, roughness, metal, how it wears, how it is textured
MT=dict(steel=('#5a6066',.36,.95,.6,'b'),dark=('#2b2f33',.44,.86,1.0,'m'),alloy=('#3a3f45',.52,.55,1.0,'a'),bright=('#a3a9ae',.25,1.,.3,'b'),black=('#08090a',.85,.1,.0,'a'),brass=('#c29242',.27,1.,.3,'b'),copper=('#a85f38',.30,1.,.3,'b'),
 poly=('#26292c',.60,.0,.30,'p'),grip=('#1b1d20',.82,.0,.22,'g'),green=('#4a5339',.58,.0,.55,'c'),tan=('#8f7a57',.58,.0,.55,'c'),rub=('#17181a',.88,.0,.1,'r'),red=('#a5201a',.42,.0,.25,'s'),optic=('#2d3033',.62,.25,.85,'a'),wood=('#6a4124',.46,.0,.45,'w'),gold=('#b08a3a',.38,.75,.4,'a'))
INK=dict(w=(.62,.63,.60),r=(.60,.05,.03),k=(.05,.05,.05))
LEAF=dict(rifle=(.0915,.0125,.0110),sniper=(-.2900,-.0060,.0190),smg=(.1050,.0270,.0085),shotgun=(-.2250,.0370,.0200),pistol=(.0920,.0290,.0056),auto12=(-.0300,.0430,.0100),battle=(-.2600,.0120,.0260),launcher=(.2130,.0480,.0140))# forward, up, size
def leafpic():
 L=[(0,-22),(4,-14),(9,-17),(7,-6),(13,-12),(15,-8),(21,-9),(18,-2),(21,0),(10,9),(11,13),(1.2,11),(1.2,21)];im=np.zeros((256,256),np.uint8);cv2.fillPoly(im,[np.int32(np.array(L+[(-x,y) for x,y in L[::-1]])*5+128)],255,cv2.LINE_AA);return im
def scratches(n=2048,k=520):
 """fine marks from years of slings, holsters and tailgates, on a picture that tiles"""
 im=np.zeros((n,n),np.float32);g=np.random.default_rng(8)
 for i in range(k):
  x,y=g.random(2)*n;t=g.normal(0,.55)+(np.pi/2 if g.random()<.2 else 0);L=g.exponential(90)+14;c=g.normal(0,.0016);w=1 if g.random()<.86 else 2;v=g.random()**1.6;P=[(x+np.cos(t+c*u)*u,y+np.sin(t+c*u)*u) for u in np.linspace(0,L,7)];
  for ox in(-n,0,n):
   for oy in(-n,0,n):
    Q=np.int32([(p[0]+ox)*8 for p in P]),np.int32([(p[1]+oy)*8 for p in P])
    if Q[0].max()<0 or Q[1].max()<0 or Q[0].min()>n*8 or Q[1].min()>n*8:continue
    l=np.zeros_like(im) if 0 else im;cv2.polylines(l,[np.stack(Q,1)],False,float(v),w,cv2.LINE_AA,3)
 return im[...,None]
def raster(uv,F,n):
 # which triangle and where in it, for every texel
 A=np.full((n,n),-1,np.int32);T=uv[F]*n
 im=np.zeros((n,n),np.int32)
 for i,t in enumerate(T):cv2.fillConvexPoly(im,np.round((t-.5)*16).astype(np.int32),i+1,cv2.LINE_8,4)
 y,x=np.nonzero(im);t=im[y,x]-1;a,b,c=T[t,0],T[t,1],T[t,2];p=np.stack([x+.5,y+.5],1);v0,v1,v2=b-a,c-a,p-a;d=v0[:,0]*v1[:,1]-v1[:,0]*v0[:,1];d=np.where(abs(d)<1e-12,1e-12,d);v=(v2[:,0]*v1[:,1]-v1[:,0]*v2[:,1])/d;w=(v0[:,0]*v2[:,1]-v2[:,0]*v0[:,1])/d;B=np.clip(np.stack([1-v-w,v,w],1),0,1);B/=B.sum(1,keepdims=True);return y,x,t,B
def dirs(N,n):
 k=len(N);u=rng.random((k,2));r=np.sqrt(u[:,0]);p=2*np.pi*u[:,1];t=np.where(np.abs(N[:,:1])>.8,[[0,1,0]],[[1,0,0]]);a=np.cross(N,t);a/=np.linalg.norm(a,axis=1,keepdims=True);b=np.cross(N,a);return a*(r*np.cos(p))[:,None]+b*(r*np.sin(p))[:,None]+N*np.sqrt(1-u[:,:1])
def grow(im,mask,it=10):
 k=np.ones((3,3),np.uint8);im=im.astype(np.float32)
 for _ in range(it):
  m=mask.astype(np.float32);s=cv2.blur(im*m[...,None],(3,3)).reshape(im.shape);c=cv2.blur(m,(3,3));n=(c>0)&~mask;im[n]=(s/np.maximum(c,1e-6)[...,None])[n];mask=mask|n
 return im
def gun(kind,n=2048):
 import armoury;from gunkit import split;from scipy.spatial import cKDTree;import time;t0=time.time();rng_=np.random.default_rng(5)
 GN=getattr(armoury,kind)();groups=[('',)+p for p in GN.P]
 for m,L in armoury.attach(kind,GN).items():groups+=[(m,p,mt,s,1.) for p,mt,s in L]
 VV=[split(g[3]) for g in groups];kk=[g[4]*(.55 if (v[0][:,2].min()>.055) else 1) for g,v in zip(groups,VV)]
 V=np.concatenate([v[0] for v in VV]);NN=np.concatenate([v[1] for v in VV]);gv=np.concatenate([np.full(len(v[0]),i) for i,v in enumerate(VV)]);F=np.arange(len(V)).reshape(-1,3)
 key=np.concatenate([np.round(V*1e6),np.round(NN*60),gv[:,None]],1);_,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();V2,N2,g2=V[first],NN[first],gv[first];F2=inv[F];q=(F2[:,0]!=F2[:,1])&(F2[:,1]!=F2[:,2])&(F2[:,0]!=F2[:,2]);F2=F2[q]
 # more of the picture for what sits close to your eye: the unwrapper is shown those pieces enlarged, each standing clear of the others
 kv=np.array(kk)[g2][:,None];off=np.stack([g2*3.,g2*0,g2*0],1);at=xatlas.Atlas();at.add_mesh((V2*kv+off).astype(np.float32),F2.astype(np.uint32),N2.astype(np.float32));co=xatlas.ChartOptions();co.max_iterations=2;co.normal_seam_weight=2.;po=xatlas.PackOptions();po.padding=4;po.resolution=n;po.bruteForce=False;at.generate(co,po);vm,F3,uv=at[0];pg=at.atlas_count
 if pg>1 or max(at.width,at.height)!=n:
  # pack it again at whatever density just fits one sheet
  lo,hi=100.,40000.
  at=xatlas.Atlas();at.add_mesh((V2*kv+off).astype(np.float32),F2.astype(np.uint32),N2.astype(np.float32));at.generate(co,po);lo=at.texels_per_unit*.4;hi=at.texels_per_unit*1.3;best=None
  for _ in range(7):
   mid=(lo+hi)/2;po.texels_per_unit=mid;at=xatlas.Atlas();at.add_mesh((V2*kv+off).astype(np.float32),F2.astype(np.uint32),N2.astype(np.float32));at.generate(co,po)
   if at.atlas_count==1 and max(at.width,at.height)<=n:lo=mid;best=(at[0],at.width,at.height,at.chart_count,at.utilization)
   else:hi=mid
  (vm,F3,uv),w_,h_,cc,ut=best;uv=uv*np.array([w_,h_])/max(w_,h_)
 else:cc,ut=at.chart_count,at.utilization
 P3,N3,g3=V2[vm],N2[vm],g2[vm];gi=g3[F3[:,0]];print(kind,'tris',len(F3),'verts',len(vm),'charts',cc,'used %.2f'%ut,'%.0fs'%(time.time()-t0),flush=True)
 uv=uv.astype(np.float64);y,x,t,B=raster(uv,F3,n);P=(P3[F3[t]]*B[...,None]).sum(1);N=(N3[F3[t]]*B[...,None]).sum(1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;g=gi[t]
 # which way the picture runs across the surface
 e1,e2=P3[F3[:,1]]-P3[F3[:,0]],P3[F3[:,2]]-P3[F3[:,0]];u1,u2=uv[F3[:,1]]-uv[F3[:,0]],uv[F3[:,2]]-uv[F3[:,0]];dt=u1[:,0]*u2[:,1]-u2[:,0]*u1[:,1];dt=np.where(np.abs(dt)<1e-14,1e-14,dt)[:,None];TU=(e1*u2[:,1:]-e2*u1[:,1:])/dt;TV=(e2*u1[:,:1]-e1*u2[:,:1])/dt
 tu,tv=TU[t],TV[t];tu=tu-N*(tu*N).sum(1,keepdims=True);tv=tv-N*(tv*N).sum(1,keepdims=True);tu/=np.linalg.norm(tu,axis=1,keepdims=True)+1e-12;tv/=np.linalg.norm(tv,axis=1,keepdims=True)+1e-12
 # every edge is really a small radius. Average the surface around each texel: the normal rolls over the corner, and which side the
 # neighbours fall on says whether it is an edge that wears or a corner that collects dirt
 A=np.linalg.norm(np.cross(e1,e2),axis=1);M_=int(2.6e6);ft=rng_.choice(len(F3),M_,p=A/A.sum());r1,r2=rng_.random((2,M_));s1=np.sqrt(r1);W=np.stack([1-s1,s1*(1-r2),s1*r2],1);SP=(P3[F3[ft]]*W[...,None]).sum(1);SN=(N3[F3[ft]]*W[...,None]).sum(1);SN/=np.linalg.norm(SN,axis=1,keepdims=True)+1e-9;Z=lambda p,i:p+np.stack([i*7.,i*0,i*0],1);tr=cKDTree(Z(SP,gi[ft]),balanced_tree=False,compact_nodes=False);NB=np.zeros_like(N);ed=np.zeros(len(P),np.float32);R_=.00085
 for a in range(0,len(P),400000):
  s=slice(a,a+400000);dd,ii=tr.query(Z(P[s],g[s]),k=14,distance_upper_bound=R_,workers=-1);ok=ii<M_;ii=np.where(ok,ii,0);w=np.where(ok,(1-(np.where(ok,dd,0)/R_)**2)**2,0);sn=SN[ii];w=w*((sn*N[s][:,None]).sum(2)>-.05);NB[s]=(sn*w[...,None]).sum(1)+N[s]*.35;ed[s]=-(((SP[ii]-P[s][:,None])*N[s][:,None]).sum(2)*w).sum(1)/(w.sum(1)+.35)/R_
 NB/=np.linalg.norm(NB,axis=1,keepdims=True)+1e-9;cv=np.clip(ed*4.2,0,1);cc_=np.clip(-ed*5,0,1)
 # shadow in the gaps, from the closed gun. Attachments are left out of it. Every second texel is enough
 bf=np.array([groups[i][0]=='' for i in gi]);from trimesh.ray.ray_pyembree import RayMeshIntersector as RI;R=RI(trimesh.Trimesh(P3,F3[bf],process=False),scale_to_box=False);h=np.nonzero((x%2==0)&(y%2==0))[0];ao=np.zeros(len(h));K=36
 for _ in range(K):
  L,ri,_t=R.intersects_location(P[h]+N[h]*1.5e-4,dirs(N[h],1),multiple_hits=False);dist=np.linalg.norm(L-P[h][ri],axis=1);np.add.at(ao,ri,.55*np.exp(-dist/.030)+.45*np.exp(-dist/.006))
 ao=1-np.clip(ao/K,0,1);im=np.zeros((n//2,n//2,1),np.float32);mk=np.zeros((n//2,n//2),bool);im[y[h]//2,x[h]//2,0]=ao;mk[y[h]//2,x[h]//2]=1;im=grow(im,mk,8)[...,0];im=cv2.bilateralFilter(im,5,.12,1.6);ao=im[np.minimum(y//2,n//2-1),np.minimum(x//2,n//2-1)]
 print('  baked %.0fs'%(time.time()-t0),flush=True)
 mats=[q[2] for q in groups];col=np.zeros((len(P),3),np.float32);ro=np.zeros(len(P),np.float32);me=ro.copy();hgt=ro.copy();sc=tri(lum('metal_plate_02'),P,N,7.)[:,0];s2=tri(lum('blue_metal_plate'),P,N,5.)[:,0];n1=fbm(P,60,4,1);n2=fbm(P,420,3,2);nb=fbm(P*np.array([1,1,.035]),2600,2,3);gr=fbm(P,22,4,4);oil=fbm(P,34,3,11);gn=vn3(P,3400,9);SC=scratches();sk=np.clip(tri(SC,P,N,6.1)[:,0]*1.2,0,1);sk2=np.clip(tri(SC,P+.37,N,2.6)[:,0]*1.2,0,1)
 for i,m in enumerate(mats):
  k=g==i
  if not k.any():continue
  c,r,mt,w,ty=MT[m];c=hx(c)**2.2;C=np.repeat(c[None],k.sum(),0);e=cv[k];nn=(n1[k]-.5)*1.05+(n2[k]-.5)*.55;wear=np.clip(sm(.62,1.02,e*(.62+.30*w)+(nn*.95+(gr[k]-.52)*1.5)*(e>.10))*(.35+.65*w),0,1);var=(.86+.28*n1[k])*(.90+.20*np.clip(sc[k],.6,1.4)-.10);S=np.clip(sk[k]*.8+sk2[k]*.5,0,1)*(gr[k]>.42)
  if ty in'mab':
   C=C*var[:,None];bare=np.array([.50,.51,.53])*(.78+.44*nb[k])[:,None];
   if ty=='b':C=C*(.80+.40*nb[k])[:,None];wear=wear*.5
   C=C*(1-wear[:,None])+bare*wear[:,None];q=S*(.55 if ty!='b' else .30)*(w>.0);C=C*(1-q[:,None])+bare*q[:,None]*.75
   ro[k]=np.clip(r+(n1[k]-.5)*.18+(1-np.clip(s2[k],.6,1.4))*.22+(oil[k]-.5)*.30-.12*wear+(gn[k]-.5)*(.10 if ty=='a' else .04),.16,.92);me[k]=np.clip(mt+wear*.45+q*.4,0,1);hgt[k]=(gn[k]-.5)*(.17 if ty=='a' else .05)+(nb[k]*.24 if ty=='b' else 0)-S*.9
  else:
   C=C*var[:,None];pale=C*1.9+.012;C=C*(1-wear[:,None]*.75)+pale*wear[:,None]*.75;q=S*.35;C=C*(1-q[:,None])+pale*1.2*q[:,None];ro[k]=np.clip(r+(n1[k]-.5)*.16+(oil[k]-.5)*.26-.16*wear,.26,.98);me[k]=0;hgt[k]=-S*.6
   if ty=='c':# paint over metal: it chips to the bare stuff on the corners
    ch=sm(.80,.92,e*.85+(nn*.9+(gr[k]-.52)*1.6)*(e>.12))*w;C=C*(1-ch[:,None])+np.array([.30,.31,.32])*ch[:,None];me[k]=ch*.9;ro[k]=ro[k]*(1-ch)+.36*ch;hgt[k]+=(gn[k]-.5)*.20-ch*.8
   elif ty=='g':# stippling: raised points in a staggered grid
    f=2*np.pi/.0019;ax_=np.abs(N[k,0])>np.abs(N[k,2]);a=np.where(ax_,P[k,2],P[k,0]);b=P[k,1];d_=np.clip(np.sin((a+b)*f)*np.sin((a-b)*f)*1.7,-.5,1);hgt[k]+=d_*1.5;C*=(.70+.42*np.clip(d_+.3,0,1))[:,None]
   elif ty=='p':hgt[k]+=(gn[k]-.5)*.55
   elif ty=='r':hgt[k]+=(vn3(P[k],1700,9)-.5)*.8
   elif ty=='w':# oiled walnut: long dark grain, rubbed pale on the corners and dark where hands have been
    q_=P[k]*np.array([1.,1.,.045]);g1=fbm(q_+fbm(P[k],9,2,21)[:,None]*.004,520,4,22);g2=fbm(q_,1900,2,23);ln=sm(.52,.70,g1);C=C*(1.18-.62*ln+(g2-.5)*.34)[:,None]*np.array([1.,.94,.86])**(1-ln)[:,None];hd=sm(.52,.70,oil[k]);C=C*(1-.30*hd)[:,None];ro[k]=np.clip(ro[k]-.10*hd+.12*ln,.24,.9);hgt[k]+=-ln*.30+(g2-.5)*.18
   elif ty=='s':hgt[k]+=np.sin(P[k,1]*0)*0;C*=(.88+.24*nb[k])[:,None]
  col[k]=C
 # markings, cut in and filled with paint, on both sides
 J=[(q,None) for q in GN.say]
 if kind in LEAF:J.append((('',)+LEAF[kind]+('w',),leafpic()))
 for(txt,a,yy,h_,ink),im in J:
  if im is None:(w,hh),bl=cv2.getTextSize(txt,cv2.FONT_HERSHEY_DUPLEX,3,6);im=np.zeros((hh+44,w+44),np.uint8);cv2.putText(im,txt,(22,hh+22),cv2.FONT_HERSHEY_DUPLEX,3,255,6,cv2.LINE_AA)
  W=h_*im.shape[1]/im.shape[0]
  for sd in(-1,1):
   u=((-P[:,2]-a)/W) if sd>0 else 1-((-P[:,2]-a)/W);v=1-(P[:,1]-yy)/h_;k=np.nonzero((N[:,0]*sd>.85)&(u>0)&(u<1)&(v>0)&(v<1)&(ao>.30))[0]
   if not len(k):continue
   fy,fx=v[k]*(im.shape[0]-1),u[k]*(im.shape[1]-1);z=cv2.remap(im,fx.astype(np.float32).reshape(-1,1)[:30000*1000],fy.astype(np.float32).reshape(-1,1),cv2.INTER_LINEAR)[:,0]/255. if len(k)<32000 else im[fy.astype(int),fx.astype(int)]/255.
   z=z*(.62+.38*sm(.25,.55,n1[k]))*(1-S_(sk,k));col[k]=col[k]*(1-z[:,None])+np.array(INK[ink])*z[:,None]*(.65+.35*n1[k])[:,None];hgt[k]-=z*1.6;ro[k]=ro[k]*(1-z)+.62*z;me[k]*=1-z
 dust=np.clip(sm(.66,.30,ao)*.8+cc_*.8,0,1)*sm(.30,.62,gr)*.55;col=col*(.22+.78*ao[:,None]**1.15);col=col*(1-dust[:,None]*.55)+np.array([.060,.051,.040])*dust[:,None]*.55;ro=np.clip(ro+dust*.35,.1,1);me=me*(1-dust*.6)
 mask=np.zeros((n,n),bool);mask[y,x]=1;Cx=np.zeros((n,n,3),np.float32);Cx[y,x]=np.clip(col,0,1)**(1/2.2);Rx=np.zeros((n,n,3),np.float32);Rx[y,x]=np.stack([ao,ro,me],1);H=np.zeros((n,n,1),np.float32);H[y,x,0]=hgt;Cx,Rx,H=grow(Cx,mask),grow(Rx,mask),grow(H,mask)[...,0]
 # relief: the rolled edges and the fine height together, in the frame the renderer rebuilds from the unwrap
 z=np.maximum((NB*N).sum(1),.25);BN=np.zeros((n,n,2),np.float32);BN[y,x,0]=(NB*tu).sum(1)/z;BN[y,x,1]=(NB*tv).sum(1)/z;BN=grow(BN,mask);gx=BN[...,0]-(np.roll(H,-1,1)-np.roll(H,1,1))*.42;gy=BN[...,1]-(np.roll(H,-1,0)-np.roll(H,1,0))*.42;l=np.sqrt(gx*gx+gy*gy+1);u8=lambda a:(np.clip(a,0,1)*255+.5).astype(np.uint8);one=np.ones((n,n))
 X=lambda L:[[q if isinstance(q,str) else round(float(q),5) for q in r] for r in L];fig=dict(map=ktx(u8(np.dstack([Cx,one])),'colour'),orm=ktx(cv2.resize(u8(np.dstack([Rx,one])),(n//2,n//2),interpolation=cv2.INTER_AREA),'linear'),nrm=ktx(u8(np.dstack([gx/l*.5+.5]*3+[-gy/l*.5+.5])),'guns'),meta=dict(GN.meta,lens=X(getattr(GN,'lens',[])),glow=X(getattr(GN,'glow',[])),dot=[round(float(q),5) for q in getattr(GN,'dot',[])]),parts={})
 for m in('','ext','hollow'):
  for p in sorted({q[1] for q in groups if q[0]==m}):
   k=np.array([groups[i][0]==m and groups[i][1]==p for i in gi]);u,iv=np.unique(F3[k],return_inverse=True);assert len(u)<65536,(kind,p,len(u));e=float(np.abs(P3[u]).max());fig['parts'][p+('+'+m if m else '')]=dict(n=len(u),ext=e,p=b64(np.round(P3[u]/e*32767).astype('<i2')),nr=b64(np.round(N3[u]*127).astype(np.int8)),t=b64(np.round(np.clip(uv[u],0,1)*65535).astype('<u2')),i=b64(iv.reshape(-1).astype('<u2')))
 cv2.imwrite(f'/tmp/arm_{kind}.png',u8(Cx)[...,::-1]);cv2.imwrite(f'/tmp/arm_{kind}_n.png',u8(np.dstack([gx/l*.5+.5,gy/l*.5+.5,1/l])));print('  done %.0fs'%(time.time()-t0),flush=True);return fig
S_=lambda s,k:s[k]*.6
def model(k,fit,n=1024,tri_=None):
 d=f'{PH}/m/{k}/';j=json.load(open(d+k+'.gltf'));bf=open(d+j['buffers'][0]['uri'],'rb').read();acc=lambda i:(lambda a,v:np.frombuffer(bf,{5126:np.float32,5123:np.uint16,5125:np.uint32}[a['componentType']],a['count']*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']],v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1))(j['accessors'][i],j['bufferViews'][j['accessors'][i]['bufferView']])
 p=j['meshes'][0]['primitives'][0];P,N,T,F=acc(p['attributes']['POSITION']).astype(float),acc(p['attributes']['NORMAL']).astype(float),acc(p['attributes']['TEXCOORD_0']),acc(p['indices']).reshape(-1,3);P,N=fit(P,N);img=lambda s:cv2.cvtColor(cv2.imread(f'{d}textures/{k}_{s}_1k.jpg'),cv2.COLOR_BGR2RGB);A=lambda a:np.dstack([a,np.full(a.shape[:2],255,np.uint8)]);nr=img('nor_gl');e=float(np.abs(P).max());print(k,len(P),'verts',P.min(0).round(3),P.max(0).round(3))
 return dict(map=ktx(A(img('diff')),'colour'),orm=ktx(cv2.resize(A(img('arm')),(n//2,n//2),interpolation=cv2.INTER_AREA),'linear'),nrm=ktx(np.dstack([nr[...,0]]*3+[nr[...,1]]),'relief'),parts={'body':dict(n=len(P),ext=e,p=b64(np.round(P/e*32767).astype('<i2')),nr=b64(np.round(N*127).astype(np.int8)),t=b64(np.round(np.mod(T,1.00001)*65535).astype('<u2')),i=b64(F.reshape(-1).astype('<u2')))})
def turn(a,dy,s=1):
 c,q=np.cos(a),np.sin(a);R=np.array([[c,0,q],[0,1,0],[-q,0,c]]);return lambda P,N:((P@R.T)*s+[0,dy,0],N@R.T)
ALL=dict(katana=lambda:model('antique_katana_01',turn(np.pi/2,.105,1.10)),axe=lambda:model('wooden_axe_02',turn(np.pi/2,.10,1.32)))
if __name__=='__main__':
 want=sys.argv[1:] or ['pistol','shotgun','smg','sniper','rifle','auto12','battle','launcher','katana','axe'];D=json.load(open(OUT)) if os.path.exists(OUT) else {}
 for w in want:D[w]=ALL[w]() if w in ALL else gun(w);json.dump(D,open(OUT,'w'),separators=(',',':'))
 print('%.2f MB'%(os.path.getsize(OUT)/1e6))
