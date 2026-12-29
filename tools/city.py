#!/usr/bin/env python3
"""Makes the city's materials: src/city.json. Brick, concrete, asphalt, sidewalk, shutters and boards start from photo scans
(Poly Haven, CC0), colour-matched to the game's dusk. The signs, graffiti, rooms and cars are drawn here. The sky is a photograph.

  python3 tools/city.py [names...]     needs numpy opencv playwright(chromium), node with ktx2-encoder (MO=<folder>)
  PH=<folder>  where the scans are kept; missing ones are downloaded from dl.polyhaven.org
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
  f='/tmp/_city%d'%os.getpid();a=np.ascontiguousarray(a);a.tofile(f+'.rgba');subprocess.check_call(['node',HERE+'/pack.mjs',MO,f+'.rgba',str(a.shape[1]),str(a.shape[0]),kind,f+'.ktx2'],stdout=subprocess.DEVNULL);return base64.b64encode(open(f+'.ktx2','rb').read()).decode()
u8=lambda a:(np.clip(a,0,1)*255+.5).astype(np.uint8)
D={};SHOW={}
def colour(k,rgb,a=None):
  im=u8(np.dstack([rgb,np.ones(rgb.shape[:2]) if a is None else a]));SHOW[k]=im;D[k]=ktx(im,'colour')
def normal(k,h,amp):
  # height in metres-ish units to a slope map: x in the colour channels, y in alpha, because the packer keeps those two apart
  gx=(np.roll(h,-1,1)-np.roll(h,1,1))*amp;gy=(np.roll(h,1,0)-np.roll(h,-1,0))*amp;l=np.sqrt(gx*gx+gy*gy+1);nx=-gx/l*.5+.5;ny=-gy/l*.5+.5;D[k]=ktx(u8(np.dstack([nx,nx,nx,ny])),'relief');SHOW[k]=u8(np.dstack([nx,ny,1/l,np.ones_like(nx)]))
# ---------------------------------------------------------------- photo scans
PH=os.environ.get('PH','/tmp/ph')
def scan(k,m,n,res='2k'):
  f=f'{PH}/{k}_{m}_{res}.jpg'
  if not os.path.exists(f):os.makedirs(PH,exist_ok=True);subprocess.check_call(['curl','-sfS','-o',f,f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/{res}/{k}/{k}_{m}_{res}.jpg'])
  i=cv2.cvtColor(cv2.imread(f),cv2.COLOR_BGR2RGB);return cv2.resize(i,(n,n),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def flatten(a,s,k):
  # take out the big light and dark patches that would show the pattern repeating
  l=a.mean(2,keepdims=True);b=blur(l[...,0],s)[...,None];return a*(1-k+k*b.mean()/np.maximum(b,.04))
def grade(a,mean,con=1,sat=1):
  # same average colour as the game already uses, so the lighting still sits right
  l=a.mean(2,keepdims=True);a=l+(a-l)*sat;m=a.mean((0,1));a=(a/m-1)*con+1;return np.clip(a,0,None)*np.array(mean)
def crisp(a,k=.5):return np.clip(a+(a-np.dstack([blur(a[...,c],1.1) for c in range(3)]))*k,0,1)
def slope(k,n,extra=None):
  # x in the colour channels, y in alpha
  q=n*2-1;x,y=q[...,0],q[...,1]
  if extra is not None:x=x+(np.roll(extra,1,1)-np.roll(extra,-1,1));y=y+(np.roll(extra,-1,0)-np.roll(extra,1,0))
  x,y=np.clip(x,-1,1)*.5+.5,np.clip(y,-1,1)*.5+.5;D[k]=ktx(u8(np.dstack([x,x,x,y])),'relief');SHOW[k]=u8(np.dstack([x,y,y*0+1,y*0+1]))
tile=lambda a:np.tile(a,(2,2,1))
def brick():
  a=scan('brick_wall_006','diff',N);big=fbm(5,oct=5,seed=30);a=grade(flatten(a,90,.6),(.350,.200,.155),1.55,1.15);l=a.mean(2)
  # city soot: some bricks burnt nearly black, and a bloom of old salt
  c,_,ci=cell(26,46,seed=8,jit=.5);a=a*(1-.16*sm(.80,.86,ci)*sm(.10,.17,l))[...,None];white=sm(.58,.78,fbm(7,oct=5,seed=61))*sm(.4,.65,fbm(60,oct=3,seed=62));a=mix(a,hx('#a99a8b'),white*.22)*(.80+.40*big[...,None])
  colour('brickC',crisp(a,.8));slope('brickN',scan('brick_wall_006','nor_gl',N))
def concrete():
  a=scan('dirty_concrete','diff',N);a=grade(flatten(a,70,.75),(.765,.75,.72),.95,.7);colour('concC',crisp(np.clip(a,0,.98)));slope('concN',scan('dirty_concrete','nor_gl',N))
def asphalt():
  a=tile(scan('asphalt_pit_lane','diff',N//2));a=grade(flatten(a,60,.8),(.215,.215,.218),2.3,.4);md_=fbm(30,oct=4,seed=211);a=a*(.88+.24*md_[...,None]);colour('roadC',crisp(a,.8));slope('roadN',tile(scan('asphalt_pit_lane','nor_gl',N//2)))
  # wear over 23 m: a real road seen from the air, plus the utility cuts and tar lines every Vancouver street has
  y,x=np.mgrid[0:N,0:N].astype(np.float32);w=scan('aerial_asphalt_01','diff',N).mean(2);W=(.72*blur(w,1.6)+.28*w)/blur(w,120);W=(W-1)*1.5+.76;W=W+(fbm(6,oct=6,seed=220)-.5)*.20;rs=np.random.RandomState(8)
  for _ in range(7):
    px,py,w,h=rs.randint(0,N),rs.randint(0,N),rs.randint(60,190),rs.randint(50,130);d=np.maximum(abs(np.mod(x-px+N/2,N)-N/2)-w/2,abs(np.mod(y-py+N/2,N)-N/2)-h/2)+(fbm(30,oct=3,seed=221)-.5)*6;W=mix(W,W*(.72 if rs.rand()<.7 else 1.14),sm(2,-2,d));W=W*(1-.5*sm(3.2,.8,abs(d)))
  im=np.zeros((N*3,N*3),np.uint8)
  for _ in range(9):
    p=np.array([rs.rand()*N,rs.rand()*N]);an=rs.choice([0,1.57])+rs.normal()*.25;P=[]
    for _ in range(rs.randint(18,60)):P.append(p.copy());an+=rs.normal()*.22;p=p+np.array([np.cos(an),np.sin(an)])*14
    P=np.array(P)
    for ox in(0,N,2*N):
      for oy in(0,N,2*N):cv2.polylines(im,[np.int32((P+[ox,oy])*8)],False,255,rs.randint(3,6),cv2.LINE_AA,3)
  tar=blur((im[N:2*N,N:2*N]/255).astype(np.float32),1);W=W*(1-.50*tar)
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
  # the slabs, joints, gum and moss are laid out above; the surface itself is scanned
  a=tile(scan('brushed_concrete','diff',N//2));a=flatten(a,40,.7).mean(2);a=1+(a/a.mean()-1)*2.0;rgb=rgb*a[...,None];colour('walkC',crisp(rgb));slope('walkN',tile(scan('brushed_concrete','nor_gl',N//2)),blur(-gr*3.2-cr*1.4,.6)*.75)
def yard():
  # left: shutter steel, rust in alpha-free colour; right: boards
  h=N//2;m=scan('rusty_metal_sheet','diff',h);w=scan('weathered_brown_planks','diff',h);w=grade(w,(.30,.215,.145),1.15,1.0);colour('yard',crisp(np.concatenate([m,w],1)))
exec(open(HERE+'/city_art.py').read()) if os.path.exists(HERE+'/city_art.py') else None
if __name__=='__main__':
  ALL={k:v for k,v in dict(brick=brick,concrete=concrete,asphalt=asphalt,walk=walk,yard=yard).items()};ALL.update(globals().get('ART',{}))
  D=json.load(open(OUT)) if os.path.exists(OUT) else {};want=sys.argv[1:] or list(ALL)
  for k in want:ALL[k]();json.dump(D,open(OUT,'w'),separators=(',',':'))
  json.dump(D,open(OUT,'w'),separators=(',',':'));print({k:len(v)*3//4//1024 for k,v in D.items()},'KB')
  for k,v in SHOW.items():cv2.imwrite(os.environ.get('SHOWTO','/tmp')+f'/c_{k}.png',cv2.cvtColor(v[...,:3],cv2.COLOR_RGB2BGR))
