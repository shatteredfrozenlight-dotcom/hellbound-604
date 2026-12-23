# Turns City of Vancouver block outlines into src/geo.json. Needs numpy, opencv-python and shapely.
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import json,math,numpy as np,cv2
from shapely.geometry import Polygon,Point,MultiPolygon,box
from shapely.ops import unary_union
from shapely import affinity
d=json.load(open(ROOT+'/geo/blocks.json'))['features']
LON0,LAT0=-123.1089,49.2844;K=.42;MX=111320*math.cos(math.radians(49.284))*K;MZ=111200*K
def g(lon,lat):return((lon-LON0)*MX,-(lat-LAT0)*MZ)
B=[]
for q in d:
  G=q['geometry']
  for p in (G['coordinates'] if G['type']=='MultiPolygon' else [G['coordinates']]):
    r=[g(*c[:2]) for c in p[0]]
    P=Polygon(r).buffer(0)
    if P.is_empty:continue
    x0,y0,x1,y1=P.bounds
    if x1<-1300 or x0>1150 or y1<-620 or y0>1000:continue
    B.append(P.simplify(.5))
# playable region
R=Polygon([g(*p) for p in[(-123.1600,49.3010),(-123.1355,49.2985),(-123.1180,49.2925),(-123.0880,49.2905),(-123.0880,49.2795),(-123.0985,49.2795),(-123.0985,49.2722),(-123.1080,49.2722),(-123.1300,49.2700),(-123.1345,49.2745),(-123.1385,49.2790),(-123.1480,49.2840),(-123.1510,49.2915)]])
S=2;X0,Z0,X1,Z1=-1280,-640,1200,1040;W,H=(X1-X0)*S,(Z1-Z0)*S
def ras(ps):
  m=np.zeros((H,W),np.uint8)
  for P in ps:
    for q in (P.geoms if hasattr(P,'geoms') else [P]):cv2.fillPoly(m,[np.int32((np.array(q.exterior.coords)-[X0,Z0])*S)],255)
  return m
pl=[P for P in B if P.representative_point().within(R)];bk=[P for P in B if not P.representative_point().within(R)]
def close(m,r):
  k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1));return cv2.erode(cv2.dilate(m,k),k)
def polys(m,eps,amin):
  c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);o=[]
  for q in c:
    if cv2.contourArea(q)<amin*S*S:continue
    q=cv2.approxPolyDP(q,eps*S,True)[:,0,:]/S+[X0,Z0]
    if len(q)>2:o.append(q)
  return o
land=polys(close(ras(pl),int(9*S)),.8,3000);back=polys(close(ras(bk),int(9*S)),1.5,1500)
print('play blocks',len(pl),'back',len(bk),'land polys',[len(l) for l in land],'back',[len(l) for l in back])

allm=close(ras(B),int(16*S));back=polys(allm,1.5,1500)
bm=ras(pl);lm=np.zeros_like(bm)
for l in land:cv2.fillPoly(lm,[np.int32((l-[X0,Z0])*S)],255)
road=((lm>0)&(bm==0)).astype(np.uint8);dt=cv2.distanceTransform(road,cv2.DIST_L2,5)/S
def snap(la,lo,r=22):
  x,z=g(lo,la);i,j=int((x-X0)*S),int((z-Z0)*S);R_=int(r*S);sub=dt[j-R_:j+R_,i-R_:i+R_];
  yy,xx=np.mgrid[-R_:R_,-R_:R_];sc=sub-np.hypot(xx,yy)/S*.12
  q=np.unravel_index(sc.argmax(),sc.shape);return[round((i-R_+q[1])/S+X0,1),round((j-R_+q[0])/S+Z0,1),round(float(sub[q]),1)]
LM={k:[round(v,1) for v in g(lo,la)] for k,(la,lo) in json.load(open(ROOT+'/geo/lm.json')).items()}
labs={'Granville Strip lab':(49.2802,-123.1205),'Coal Harbour lab':(49.2896,-123.1285),'Yaletown lab':(49.2757,-123.1215),'Chinatown lab':(49.2799,-123.0998),'English Bay lab':(49.2869,-123.1405)}
labs=[[n,*snap(*p)] for n,p in labs.items()];print(labs)
ca=[(49.2869,-123.1115),(49.2885,-123.1200),(49.2838,-123.1187),(49.2800,-123.1255),(49.2788,-123.1165),(49.2765,-123.1080),(49.2738,-123.1255),(49.2745,-123.1010),(49.2822,-123.1005),(49.2835,-123.0935),(49.2843,-123.1330),(49.2915,-123.1345),(49.2825,-123.1370),(49.2862,-123.1245),(49.2818,-123.1125)]
ca=[snap(*p) for p in ca]
st={'Waterfront':(49.2857,-123.1121),'Burrard':(49.2857,-123.1200),'Granville':(49.2834,-123.1160),'City Centre':(49.2822,-123.1187),'Yaletown':(49.2745,-123.1219),'Stadium':(49.2795,-123.1096),'Main Street':(49.2735,-123.1003),'English Bay':(49.2865,-123.1420)}
st=[[n,*snap(*p)] for n,p in st.items()];print(st)
# downtown grid axes: strongest peaks of road coverage along the two directions
import itertools
A=[]
for P in pl:
  c=P.representative_point()
  if -900<c.x<-60 and -200<c.y<420:
    q=np.array(P.minimum_rotated_rectangle.exterior.coords);e=q[1]-q[0];A.append(math.degrees(math.atan2(e[1],e[0]))%90)
th=np.median(A);print('grid angle',th)
a=math.radians(th);U=np.array([math.cos(a),math.sin(a)]);V=np.array([-math.sin(a),math.cos(a)])
jj,ii=np.where(road>0);xz=np.c_[ii/S+X0,jj/S+Z0];uu,vv=xz@U,xz@V
def pk(c,o,lo,hi,h=.5):
  k=(o>lo)&(o<hi);H_,e=np.histogram(c[k],bins=np.arange(c.min(),c.max(),1));T=(hi-lo)*S*S;f=H_/T;o_=[];i=0
  while i<len(f):
    if f[i]>h:
      j=i
      while j<len(f) and f[j]>h:j+=1
      o_.append((round((e[i]+e[j])/2,1),j-i));i=j
    i+=1
  return o_
G_=np.array(LM['Granville Strip']);print('gran strip u,v',G_@U,G_@V,'marine',np.array(LM['Marine Bldg'])@U,np.array(LM['Marine Bldg'])@V,'hotel',np.array(LM['Hotel Van'])@U,np.array(LM['Hotel Van'])@V,'wall',np.array(LM['Wall Centre'])@U,np.array(LM['Wall Centre'])@V)
c0u,c0v=G_@U,G_@V
print('const v (east part)',pk(vv,uu,c0u-60,c0u+100,.6));print('const v west',pk(vv,uu,c0u-420,c0u-200,.6));print('const u',pk(uu,vv,c0v-60,c0v+60,.6));print('const u west',pk(uu,vv,c0v-120,c0v+30,.6))
out=dict(b=[[round(v*10) for p in list(P.exterior.coords)[:-1] for v in p] for P in pl],land=[[round(v*10) for p in l for v in p] for l in land],back=[[round(v*10) for p in l for v in p] for l in back],lm=LM,labs=labs,caches=ca,st=st,grid=[float(th)])
json.dump(out,open(ROOT+'/src/geo.json','w'),separators=(',',':'));import os;print(os.path.getsize(ROOT+'/src/geo.json'))
