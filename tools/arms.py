#!/usr/bin/env python3
"""Finishes the weapons: src/arms.json. The guns' shapes come from src/guns.js. Each is unwrapped and given a painted, worn skin:
shadow in the gaps, bright metal on the edges, scratches, stippled polymer, grime and engraving. The katana and the axe are photo scans.

  python3 tools/arms.py [names...]    needs numpy opencv trimesh embreex xatlas fast-simplification, node with esbuild and ktx2-encoder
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
MT=dict(steel=('#4b5258',.34,.92,.8,'m'),dark=('#24282c',.46,.80,1.0,'m'),alloy=('#2e3338',.52,.62,1.0,'m'),bright=('#9aa2a8',.24,.97,.3,'m'),black=('#0a0b0c',.80,.1,.1,'m'),brass=('#b98a3c',.30,.95,.4,'m'),
 poly=('#1f2225',.62,.0,.35,'p'),grip=('#17191b',.80,.0,.25,'g'),green=('#3a4230',.68,.0,.45,'p'),tan=('#86734f',.66,.0,.45,'p'),rub=('#141516',.86,.0,.1,'r'),red=('#8e1d17',.48,.0,.3,'p'))
SAY={'pistol':[('HB-9  9x19',.062,.0545,.0052),('604-0917',.060,.0250,.0040)],'shotgun':[('12 GA  3 IN',.080,.0535,.0060),('604-1212',.012,.0445,.0050)],'smg':[('9 MM  SEMI',.020,.0745,.0052),('604-0042',.176,.0745,.0046)],'sniper':[('CAL .338',.255,.0375,.0066),('604-0338',.015,.0370,.0050)],'rifle':[('CAL 5.56 MM',.068,.0250,.0052),('604-5560',.0,.0420,.0050)]}
def dump():
 js='/tmp/_arms.mjs';src="""import {shape} from '/tmp/_guns.mjs';import fs from 'fs';const O={};const mods=['','ext','hollow'];for(const k of['pistol','shotgun','smg','sniper','rifle']){O[k]={};for(const m of mods){const s=shape(k,m);O[k][m]={};for(const p in s.G)for(const q in s.G[p])if(!/^(glow|lens|dot|decal)$/.test(q))O[k][m][p+'|'+q]=[Array.from(s.G[p][q].attributes.position.array),Array.from(s.G[p][q].attributes.normal.array)]}}fs.writeFileSync('/tmp/_arms.json',JSON.stringify(O));"""
 open('/tmp/_guns.mjs','w').write(open(HERE+'/../src/guns.js').read().replace("import {has,skin,piece} from './arms.js';","const has=()=>0,skin=0,piece=0;"))
 open('/tmp/_a.mjs','w').write(src);subprocess.check_call(['npx','esbuild','/tmp/_a.mjs','--bundle','--platform=node','--format=esm','--outfile='+js,'--log-level=error'],cwd=HERE+'/..',env={**os.environ,'NODE_PATH':HERE+'/../node_modules'});subprocess.check_call(['node',js]);return json.load(open('/tmp/_arms.json'))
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
def gun(kind,G,n=1024):
 base=G[''];groups=[]
 for m in G:
  for key,(P,N) in G[m].items():
   P=np.array(P,np.float64).reshape(-1,3);N=np.array(N,np.float64).reshape(-1,3);b=0
   if m:b=len(base[key][0])//3 if key in base else 0
   if len(P)>b:
    # attachments only ever add pieces; a merged list can interleave, so match by what is new
    if m and key in base:
     old=set(map(tuple,np.round(np.array(base[key][0]).reshape(-1,9),5)));T=np.round(P.reshape(-1,9),5);k=np.array([tuple(t) not in old for t in T]);P,N=P.reshape(-1,3,3)[k].reshape(-1,3),N.reshape(-1,3,3)[k].reshape(-1,3)
    if len(P):groups.append((m,*key.split('|'),P,N))
 V=np.concatenate([g[3] for g in groups]);NN=np.concatenate([g[4] for g in groups]);NN/=np.linalg.norm(NN,axis=1,keepdims=True)+1e-9;gi=np.concatenate([np.full(len(g[3])//3,i) for i,g in enumerate(groups)]);F=np.arange(len(V)).reshape(-1,3)
 ar=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1);ok=ar>1e-12;F=F[ok];gi=gi[ok]
 # weld by place, normal and group so the unwrapper sees whole pieces
 key=np.concatenate([np.round(V*2e5),np.round(NN*60),np.repeat(np.concatenate([np.full(len(g[3])//3,i) for i,g in enumerate(groups)]),3)[:,None]],1);_,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();V2,N2=V[first],NN[first];F2=inv[F];g2=(F2[:,0]!=F2[:,1])&(F2[:,1]!=F2[:,2])&(F2[:,0]!=F2[:,2]);F2=F2[g2];gi=gi[g2]
 at=xatlas.Atlas();at.add_mesh(V2.astype(np.float32),F2.astype(np.uint32),N2.astype(np.float32));co=xatlas.ChartOptions();co.max_iterations=2;co.normal_seam_weight=2.;po=xatlas.PackOptions();po.padding=3;po.resolution=n;po.bruteForce=False;at.generate(co,po);vm,F3,uv=at[0]
 P3,N3=V2[vm],N2[vm];print(kind,'tris',len(F3),'verts',len(vm),'charts',at.chart_count,'used %.2f'%at.utilization,'pages',at.atlas_count,at.width,at.height,flush=True)
 y,x,t,B=raster(uv.astype(np.float64),F3,n);P=(P3[F3[t]]*B[...,None]).sum(1);N=(N3[F3[t]]*B[...,None]).sum(1);N/=np.linalg.norm(N,axis=1,keepdims=True);g=gi[t]
 # the gaps go dark, the edges go bright. Moving parts and attachments are left out of each other's shadow
 bf=np.array([groups[i][0]=='' for i in gi]);M=trimesh.Trimesh(P3,F3[bf],process=False);from trimesh.ray.ray_pyembree import RayMeshIntersector as RI;R=RI(M,scale_to_box=False);R2=RI(trimesh.Trimesh(P3,F3,process=False),scale_to_box=False);ao=np.zeros(len(P));ed=np.zeros(len(P));K=28
 import embreex
 for _ in range(K):
  d=dirs(N,1);L,ri,_t=R.intersects_location(P+N*2e-4,d,multiple_hits=False);dist=np.linalg.norm(L-(P[ri]+N[ri]*2e-4),axis=1);ao[ri]+=np.exp(-dist/.022)
 for _ in range(14):
  d=dirs(-N,1);L,ri,_t=R2.intersects_location(P-N*5e-5,d,multiple_hits=False);dist=np.linalg.norm(L-P[ri],axis=1);turn_=np.abs((R2.mesh.face_normals[_t]*N[ri]).sum(1));ed[ri]+=(dist<.0021)&(turn_<.80)# a corner, not just a thin wall
 ao=1-np.clip(ao/K,0,1);ed=ed/14
 mats=[groups[i][2] for i in range(len(groups))];col=np.zeros((len(P),3),np.float32);ro=np.zeros(len(P),np.float32);me=ro.copy();hgt=ro.copy();sc=tri(lum('metal_plate_02'),P,N,7.)[:,0];s2=tri(lum('blue_metal_plate'),P,N,5.)[:,0];n1=fbm(P,60,4,1);n2=fbm(P,420,3,2);n3=fbm(P*np.array([1,1,.12]),900,2,3);gr=fbm(P,22,4,4)
 scr=sm(.80,.86,fbm(P@np.array([[1,.3,0],[0,1,.2],[.1,0,.05]]),700,2,6))
 for i,m in enumerate(mats):
  k=g==i
  if not k.any():continue
  c,r,mt,w,ty=MT[m];c=hx(c)**2.2;q=k;wear=np.clip(sm(.30,.62,ed[q]+(n1[q]-.5)*.62+(n2[q]-.5)*.22)*w*.85,0,1);C=np.repeat(c[None],q.sum(),0);var=(.80+.40*n1[q])*(.86+.28*np.clip(sc[q],.6,1.4)-.14)
  if ty=='m':
   C=C*var[:,None];bare=np.array([.44,.45,.47])*(.75+.5*n3[q])[:,None];C=C*(1-wear[:,None])+bare*wear[:,None];sk=scr[q]*.30*(w>.2);C=C*(1-sk[:,None])+bare*sk[:,None]*.8;ro[q]=np.clip(r+(n1[q]-.5)*.30+(1-np.clip(s2[q],.6,1.4))*.25-.10*wear+.12*sk,.14,.95);me[q]=np.clip(mt+wear*.3,0,1);hgt[q]=n2[q]*.10+n3[q]*.10-sk*.5
  else:
   C=C*var[:,None]*1.0;pale=C*2.6+.02;C=C*(1-wear[:,None]*.8)+pale*wear[:,None]*.8;ro[q]=np.clip(r+(n1[q]-.5)*.22-.18*wear,.25,.98);me[q]=0
   if ty=='g':
    f=2*np.pi/.0021;a,b=P[q,2]+P[q,1],P[q,2]-P[q,1];d=np.clip(np.sin(a*f)*np.sin(b*f)*1.6,-.6,1);hgt[q]=d*.9;C*=(.72+.38*np.clip(d+.3,0,1))[:,None]
   elif ty=='p':hgt[q]=(vn3(P[q],2600,9)-.5)*.55
   else:hgt[q]=(vn3(P[q],1500,9)-.5)*.6
  col[q]=C
 # engraving, both sides
 for txt,a,yy,h in SAY[kind]:
  s=60;(w,hh),bl=cv2.getTextSize(txt,cv2.FONT_HERSHEY_DUPLEX,2,4);im=np.zeros((hh+30,w+30),np.uint8);cv2.putText(im,txt,(15,hh+15),cv2.FONT_HERSHEY_DUPLEX,2,255,4,cv2.LINE_AA);W=h*im.shape[1]/im.shape[0]
  for sd in(-1,1):
   u=((-P[:,2]-a)/W) if sd>0 else 1-((-P[:,2]-a)/W);u=u if sd>0 else u;v=1-(P[:,1]-yy)/h;k=(N[:,0]*sd>.85)&(u>0)&(u<1)&(v>0)&(v<1);z=im[(v[k]*(im.shape[0]-1)).astype(int),(u[k]*(im.shape[1]-1)).astype(int)]/255.;col[k]=col[k]*(1-z[:,None])+np.array([.36,.37,.36])*z[:,None]*(.55+.45*n1[k])[:,None];hgt[k]-=z*1.2;ro[k]=ro[k]*(1-z)+.6*z
 dust=sm(.62,.30,ao)*sm(.35,.65,gr)*.55;col=col*(.10+.90*ao[:,None]**1.25);col=col*(1-dust[:,None]*.5)+np.array([.075,.062,.048])*dust[:,None]*.5;ro=np.clip(ro+dust*.35,.1,1);me=me*(1-dust*.6)
 mask=np.zeros((n,n),bool);mask[y,x]=1;Cx=np.zeros((n,n,3),np.float32);Cx[y,x]=np.clip(col,0,1)**(1/2.2);Rx=np.zeros((n,n,3),np.float32);Rx[y,x]=np.stack([ao,ro,me],1);H=np.zeros((n,n,1),np.float32);H[y,x,0]=hgt;Cx,Rx,H=grow(Cx,mask),grow(Rx,mask),grow(H,mask)[...,0]
 # relief: slope in texture space, in the frame the renderer rebuilds from the unwrap
 gx=(np.roll(H,-1,1)-np.roll(H,1,1))*.55;gy=(np.roll(H,1,0)-np.roll(H,-1,0))*.55;l=np.sqrt(gx*gx+gy*gy+1);u8=lambda a:(np.clip(a,0,1)*255+.5).astype(np.uint8);one=np.ones((n,n))
 fig=dict(map=ktx(u8(np.dstack([Cx,one])),'colour'),orm=ktx(cv2.resize(u8(np.dstack([Rx,one])),(n//2,n//2),interpolation=cv2.INTER_AREA),'linear'),nrm=ktx(u8(np.dstack([-gx/l*.5+.5]*3+[-gy/l*.5+.5])),'relief'),parts={})
 for m in G:
  for p in sorted({q[1] for q in groups if q[0]==m}):
   k=np.array([groups[i][0]==m and groups[i][1]==p for i in gi]);u,iv=np.unique(F3[k],return_inverse=True);assert len(u)<65536;e=float(np.abs(P3[u]).max());fig['parts'][p+('+'+m if m else '')]=dict(n=len(u),ext=e,p=b64(np.round(P3[u]/e*32767).astype('<i2')),nr=b64(np.round(N3[u]*127).astype(np.int8)),t=b64(np.round(np.clip(uv[u],0,1)*65535).astype('<u2')),i=b64(iv.reshape(-1).astype('<u2')))
 cv2.imwrite(f'/tmp/arm_{kind}.png',u8(Cx)[...,::-1]);return fig
def model(k,fit,n=1024,tri_=None):
 d=f'{PH}/m/{k}/';j=json.load(open(d+k+'.gltf'));bf=open(d+j['buffers'][0]['uri'],'rb').read();acc=lambda i:(lambda a,v:np.frombuffer(bf,{5126:np.float32,5123:np.uint16,5125:np.uint32}[a['componentType']],a['count']*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']],v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1))(j['accessors'][i],j['bufferViews'][j['accessors'][i]['bufferView']])
 p=j['meshes'][0]['primitives'][0];P,N,T,F=acc(p['attributes']['POSITION']).astype(float),acc(p['attributes']['NORMAL']).astype(float),acc(p['attributes']['TEXCOORD_0']),acc(p['indices']).reshape(-1,3);P,N=fit(P,N);img=lambda s:cv2.cvtColor(cv2.imread(f'{d}textures/{k}_{s}_1k.jpg'),cv2.COLOR_BGR2RGB);A=lambda a:np.dstack([a,np.full(a.shape[:2],255,np.uint8)]);nr=img('nor_gl');e=float(np.abs(P).max());print(k,len(P),'verts',P.min(0).round(3),P.max(0).round(3))
 return dict(map=ktx(A(img('diff')),'colour'),orm=ktx(cv2.resize(A(img('arm')),(n//2,n//2),interpolation=cv2.INTER_AREA),'linear'),nrm=ktx(np.dstack([nr[...,0]]*3+[nr[...,1]]),'relief'),parts={'body':dict(n=len(P),ext=e,p=b64(np.round(P/e*32767).astype('<i2')),nr=b64(np.round(N*127).astype(np.int8)),t=b64(np.round(np.mod(T,1.00001)*65535).astype('<u2')),i=b64(F.reshape(-1).astype('<u2')))})
def turn(a,dy,s=1):
 c,q=np.cos(a),np.sin(a);R=np.array([[c,0,q],[0,1,0],[-q,0,c]]);return lambda P,N:((P@R.T)*s+[0,dy,0],N@R.T)
ALL=dict(katana=lambda:model('antique_katana_01',turn(np.pi/2,.105,1.10)),axe=lambda:model('wooden_axe_02',turn(np.pi/2,.10,1.32)))
if __name__=='__main__':
 want=sys.argv[1:] or ['pistol','shotgun','smg','sniper','rifle','katana','axe'];D=json.load(open(OUT)) if os.path.exists(OUT) else {};G=dump() if any(w not in ALL for w in want) else None
 for w in want:D[w]=ALL[w]() if w in ALL else gun(w,G[w]);json.dump(D,open(OUT,'w'),separators=(',',':'))
 print('%.2f MB'%(os.path.getsize(OUT)/1e6))
