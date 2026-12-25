#!/usr/bin/env python3
"""Makes the city's materials: src/city.json. Everything is generated here except the sky, which is a photograph.

  python3 tools/city.py [names...]     needs numpy opencv playwright(chromium), node with ktx2-encoder (MO=<folder>)
  SKY=<the_sky_is_on_fire_2k.hdr>      Poly Haven, CC0. Also in google/filament under third_party/environments
"""
import base64,ctypes,json,os,subprocess,sys
import numpy as np,cv2
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'../src/city.json');MO=os.environ.get('MO','/tmp/mo');SKY=os.environ.get('SKY','/tmp/sky/the_sky_is_on_fire_2k.hdr')
SO='/tmp/city.so';subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-fopenmp','-shared','-fPIC',HERE+'/city.c','-o',SO,'-lm'])
C=ctypes.CDLL(SO);_p=lambda a:a.ctypes.data_as(ctypes.c_void_p);N=1024
def fbm(fx,fy=None,oct=5,seed=1,ridge=0,n=N,m=None):
  m=m or n;o=np.empty((m,n),np.float32);C.pfbm(n,m,fx,fy or fx,oct,seed,ridge,_p(o));return o
def cell(fx,fy=None,seed=1,jit=.9,n=N,m=None):
  m=m or n;a,b,i=[np.empty((m,n),np.float32) for _ in range(3)];C.pcell(n,m,fx,fy or fx,seed,ctypes.c_float(jit),_p(a),_p(b),_p(i));return a,b,i
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
hx=lambda h:np.array([int((h if len(h)>4 else '#'+''.join(c*2 for c in h[1:]))[i:i+2],16)/255 for i in(1,3,5)],np.float32)
mix=lambda a,b,t:a+(b-a)*(t[...,None] if np.ndim(t)==2 and (np.ndim(a)==3 or np.shape(a)==(3,)) else t)
def blur(a,s):
  k=int(s*4)|1;q=cv2.copyMakeBorder(a,k,k,k,k,cv2.BORDER_WRAP);return cv2.GaussianBlur(q,(0,0),s)[k:-k,k:-k]
def warp(a,dx,dy):
  h,w=a.shape[:2];y,x=np.mgrid[0:h,0:w].astype(np.float32);q=cv2.copyMakeBorder(a,32,32,32,32,cv2.BORDER_WRAP);return cv2.remap(q,x+dx+32,y+dy+32,cv2.INTER_LINEAR)
def ktx(a,kind):
  f='/tmp/_city';a=np.ascontiguousarray(a);a.tofile(f+'.rgba');subprocess.check_call(['node',HERE+'/pack.mjs',MO,f+'.rgba',str(a.shape[1]),str(a.shape[0]),kind,f+'.ktx2'],stdout=subprocess.DEVNULL);return base64.b64encode(open(f+'.ktx2','rb').read()).decode()
u8=lambda a:(np.clip(a,0,1)*255+.5).astype(np.uint8)
D={};SHOW={}
def colour(k,rgb,a=None):
  im=u8(np.dstack([rgb,np.ones(rgb.shape[:2]) if a is None else a]));SHOW[k]=im;D[k]=ktx(im,'colour')
def normal(k,h,amp):
  # height in metres-ish units to a slope map: x in the colour channels, y in alpha, because the packer keeps those two apart
  gx=(np.roll(h,-1,1)-np.roll(h,1,1))*amp;gy=(np.roll(h,1,0)-np.roll(h,-1,0))*amp;l=np.sqrt(gx*gx+gy*gy+1);nx=-gx/l*.5+.5;ny=-gy/l*.5+.5;D[k]=ktx(u8(np.dstack([nx,nx,nx,ny])),'relief');SHOW[k]=u8(np.dstack([nx,ny,1/l,np.ones_like(nx)]))
# ---------------------------------------------------------------- brick, 2.4 m across: twelve bricks by thirty-six courses
def brick():
  y,x=np.mgrid[0:N,0:N].astype(np.float32);w1,w2=fbm(24,seed=3)-.5,fbm(24,seed=9)-.5;w3,w4=fbm(160,oct=2,seed=5)-.5,fbm(160,oct=2,seed=6)-.5
  X=x+w1*5+w3*3;Y=y+w2*4+w4*3;bw,bh=N/12,N/36;r=np.floor(Y/bh);X=X+(np.mod(r,2))*bw/2;c=np.floor(X/bw);u=X-c*bw;v=Y-r*bh;ci=np.mod(c,12).astype(int);ri=np.mod(r,36).astype(int)
  rs=np.random.RandomState(4);tone=rs.rand(36,12);tilt=rs.rand(36,12)-.5;tl2=rs.rand(36,12)-.5;kind=rs.rand(36,12);dep=rs.rand(36,12)
  t=tone[ri,ci];k=kind[ri,ci];e=np.minimum(np.minimum(u,bw-u),np.minimum(v,bh-v));m=sm(2.2,5.4,e)
  pal=[hx(q) for q in('#6d3527','#7d4130','#5c2c23','#8a4d38','#74392b','#4a2a24','#93604a')];pi=(t*6.999).astype(int);col=np.stack(pal)[pi]
  g=fbm(96,oct=4,seed=21);f=fbm(260,oct=2,seed=22);big=fbm(5,oct=5,seed=30);col=col*(.78+.44*g[...,None])*(.9+.2*f[...,None]);col=np.where((k>.93)[...,None],col*.5,col)
  pit=sm(.70,.8,fbm(200,oct=2,seed=44));col=col*(1-.26*pit[...,None]);white=sm(.56,.74,fbm(7,oct=5,seed=61))*sm(.35,.6,fbm(60,oct=3,seed=62));col=mix(col,hx('#b7a696'),white*.34)
  mor=hx('#8b7f73')*(.7+.5*fbm(220,oct=2,seed=70)[...,None])*(.75+.4*big[...,None]);rgb=mix(mor,col,m);ao=.72+.28*sm(0,7,e);rgb=rgb*np.where(m>.5,.88+.12*ao,ao)[...,None];rgb=rgb*(.74+.5*big[...,None])
  H=m*(1+.35*(dep[ri,ci]-.5))+(u/bw-.5)*tilt[ri,ci]*.35*m+(v/bh-.5)*tl2[ri,ci]*.3*m+(g-.5)*.35*m+(f-.5)*.3-pit*.25+(fbm(220,oct=2,seed=70)-.5)*.5*(1-m)
  colour('brickC',rgb);normal('brickN',blur(H,.7),2.0)
# ---------------------------------------------------------------- concrete, 4 m across. Kept pale: the game tints it
def concrete():
  a,b,s=fbm(5,oct=6,seed=101),fbm(40,oct=4,seed=102),fbm(300,oct=2,seed=103);dr=fbm(48,3,oct=4,seed=104);c1,_,_=cell(34,seed=105,jit=1);pin=sm(.055,.02,c1)*sm(.5,.56,fbm(9,oct=2,seed=106))*.8;cr=sm(.955,.985,fbm(4,oct=5,seed=108,ridge=1))
  L=.80+.30*(a-.5)+.16*(b-.5)+.12*(s-.5)-.20*sm(.54,.8,dr)*sm(.4,.7,a)-.42*pin-.34*cr;rgb=np.dstack([L*1.0,L*.985,L*.955])*(1-.10*sm(.55,.75,fbm(6,oct=4,seed=120))[...,None]*np.array([.2,.6,1.0]))
  colour('concC',rgb);normal('concN',blur((b-.5)*.8+(s-.5)*.55-pin*1.3-cr*1.2,.6),1.5)
# ---------------------------------------------------------------- asphalt, 4 m across: stones in tar
def asphalt():
  a,b,i=cell(230,seed=201,jit=.95);a2,b2,i2=cell(120,seed=205,jit=1);st=sm(.42,.26,a)*(i>.35);s2=sm(.36,.22,a2)*(i2>.62);big=fbm(4,oct=5,seed=210);md_=fbm(30,oct=4,seed=211);f=fbm(400,oct=1,seed=212)
  L=.205+.09*(big-.5)+.07*(md_-.5)+.06*(f-.5);L=mix(L,.23+.17*i,st*.62);L=mix(L,.25+.22*i2,s2*.62);rgb=np.dstack([L*1.0,L*1.0,L*1.015]);rgb=mix(rgb,rgb*np.array([1.1,1.0,.86]),sm(.5,.8,md_)*.5)
  colour('roadC',rgb);normal('roadN',blur(st*(.5+.5*i)+s2*.8+(f-.5)*.5+(md_-.5)*.6,.6),1.5)
  # wear over 24 m: sealed cracks, crazed patches, old repairs, oil
  y,x=np.mgrid[0:N,0:N].astype(np.float32);W=np.full((N,N),.78,np.float32)+(fbm(6,oct=6,seed=220)-.5)*.42;rs=np.random.RandomState(8)
  for _ in range(7):
    px,py,w,h=rs.randint(0,N),rs.randint(0,N),rs.randint(60,190),rs.randint(50,130);d=np.maximum(abs(np.mod(x-px+N/2,N)-N/2)-w/2,abs(np.mod(y-py+N/2,N)-N/2)-h/2)+(fbm(30,oct=3,seed=221)-.5)*6;W=mix(W,W*(.72 if rs.rand()<.7 else 1.14),sm(2,-2,d));W=W*(1-.5*sm(3.2,.8,abs(d)))
  aa,bb,_=cell(26,seed=230,jit=.95);aa=warp(bb-aa,(fbm(20,seed=231)-.5)*30,(fbm(20,seed=232)-.5)*30);W=W*(1-.55*sm(.10,.03,aa)*sm(.56,.66,fbm(5,oct=4,seed=233)))
  im=np.zeros((N*3,N*3),np.uint8)
  for _ in range(9):
    p=np.array([rs.rand()*N,rs.rand()*N]);an=rs.choice([0,1.57])+rs.normal()*.25;P=[]
    for _ in range(rs.randint(18,60)):P.append(p.copy());an+=rs.normal()*.22;p=p+np.array([np.cos(an),np.sin(an)])*14
    P=np.array(P)
    for ox in(0,N,2*N):
      for oy in(0,N,2*N):cv2.polylines(im,[np.int32((P+[ox,oy])*8)],False,255,rs.randint(3,6),cv2.LINE_AA,3)
  tar=blur((im[N:2*N,N:2*N]/255).astype(np.float32),1);W=W*(1-.62*tar)
  for _ in range(46):cx,cy,r=rs.rand()*N,rs.rand()*N,rs.uniform(3,15);d=np.hypot(np.mod(x-cx+N/2,N)-N/2,np.mod(y-cy+N/2,N)-N/2);W=W*(1-.34*rs.rand()*sm(r,r*.3,d+(fbm(60,oct=2,seed=240)-.5)*8))
  W=np.clip(W,0,1);colour('wear',np.dstack([W]*3))
# ---------------------------------------------------------------- sidewalk, 3 m across: four broomed slabs with tooled edges, gum and stains
def walk():
  y,x=np.mgrid[0:N,0:N].astype(np.float32);S=N/2;u,v=np.mod(x,S),np.mod(y,S);ix,iy=(x//S).astype(int),(y//S).astype(int);e=np.minimum(np.minimum(u,S-u),np.minimum(v,S-v))+(fbm(60,oct=3,seed=301)-.5)*3
  gr=sm(3.6,1.4,e);ed=sm(15,12,e);br=fbm(6,340,oct=2,seed=303);br2=fbm(340,6,oct=2,seed=304);B=np.where((ix+iy)%2==0,br,br2);big=fbm(5,oct=6,seed=306);md_=fbm(40,oct=4,seed=307);f=fbm(380,oct=1,seed=308);tn=np.array([[.0,.045],[-.05,.02]])[iy,ix]
  L=.60+tn+.20*(big-.5)+.12*(md_-.5)+.07*(f-.5)+(B-.5)*.11*(1-ed);L=L*(1-.62*gr)*(1-.07*ed);rs=np.random.RandomState(5)
  for _ in range(64):
    cx,cy,r=rs.rand()*N,rs.rand()*N,rs.uniform(2.5,5.5);d=np.hypot(np.mod(x-cx+N/2,N)-N/2,(np.mod(y-cy+N/2,N)-N/2)*rs.uniform(.8,1.3));L=L*(1-rs.uniform(.25,.6)*sm(r+1.2,r-1,d+(md_-.5)*5))
  for _ in range(9):
    cx,cy,r=rs.rand()*N,rs.rand()*N,rs.uniform(25,95);d=np.hypot(np.mod(x-cx+N/2,N)-N/2,np.mod(y-cy+N/2,N)-N/2);L=L*(1-rs.uniform(.08,.26)*sm(r,r*.5,d+(md_-.5)*r*1.3))
  cr=sm(.965,.99,fbm(3,oct=6,seed=330,ridge=1));L=L*(1-.5*cr);rgb=np.dstack([L*1.0,L*.98,L*.94]);moss=gr*sm(.45,.7,fbm(12,oct=3,seed=340));rgb=mix(rgb,hx('#3d4326')*.8,moss*.6)
  colour('walkC',rgb);normal('walkN',blur(-gr*3.2+(B-.5)*1.1*(1-ed)+(f-.5)*.5+(md_-.5)*.8-cr*1.4,.6),1.5)
exec(open(HERE+'/city_art.py').read()) if os.path.exists(HERE+'/city_art.py') else None
if __name__=='__main__':
  ALL={k:v for k,v in dict(brick=brick,concrete=concrete,asphalt=asphalt,walk=walk).items()};ALL.update(globals().get('ART',{}))
  D=json.load(open(OUT)) if os.path.exists(OUT) else {};want=sys.argv[1:] or list(ALL)
  for k in want:ALL[k]();json.dump(D,open(OUT,'w'),separators=(',',':'))
  json.dump(D,open(OUT,'w'),separators=(',',':'));print({k:len(v)*3//4//1024 for k,v in D.items()},'KB')
  for k,v in SHOW.items():cv2.imwrite(f'/tmp/c_{k}.png',cv2.cvtColor(v[...,:3],cv2.COLOR_RGB2BGR))
