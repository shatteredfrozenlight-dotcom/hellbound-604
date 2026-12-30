# Stanley Park and the seawall, for src/park.json. The shoreline is the City of Vancouver's own park outline (open data, parks-polygon-representation),
# kept here as geo/park-outline.json. Roads, lagoon and landmarks are placed by hand from their real positions. Needs shapely and numpy.
import json,math,os,sys
import numpy as np
from shapely.geometry import Polygon,LineString,Point,MultiPolygon,MultiLineString
from shapely.ops import unary_union,linemerge
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MX=111320*math.cos(math.radians(49.284))*.42;MZ=111200*.42
g=lambda la,lo:((lo+123.1089)*MX,-(la-49.2844)*MZ)
O=json.load(open(ROOT+'/geo/park-outline.json'));park=Polygon([g(la,lo) for lo,la in O]).buffer(0)
if park.geom_type!='Polygon':park=max(park.geoms,key=lambda p:p.area)
geo=json.load(open(ROOT+'/src/geo.json'));un=lambda a:[(a[i]/10,a[i+1]/10) for i in range(0,len(a),2)]
land=unary_union([Polygon(un(l)).buffer(0) for l in geo['land']]);back=unary_union([Polygon(un(l)).buffer(0) for l in geo['back']])
# False Creek: the first map had closed it over. Everything between the downtown shore and the real blocks on the south side is water again
MB=[]
for q in json.load(open(ROOT+'/geo/blocks.json'))['features']:
 G=q['geometry']
 for c in(G['coordinates'] if G['type']=='MultiPolygon' else [G['coordinates']]):
  P=Polygon([g(p[1],p[0]) for p in c[0]]).buffer(0)
  if not P.is_empty and P.intersects(Point(-450,600).buffer(700)):MB.append(P)
creek=Polygon([(x-1150,z+200) for x,z in[(318,150),(400,240),(520,400),(640,440),(780,440),(880,380),(975,325),(1180,225),(1290,205),(1300,470),(1130,385),(1100,400),(960,440),(900,445),(870,520),(790,545),(690,590),(585,590),(495,560),(505,480),(415,400),(370,330),(310,330),(335,280),(270,215),(255,190)]])
creek=creek.difference(unary_union(MB).buffer(4).buffer(-3.4)).difference(land.buffer(.5)).buffer(-1).buffer(1);creek=max(creek.geoms,key=lambda p:p.area) if hasattr(creek,'geoms') else creek
back=back.difference(creek.buffer(.4))
# take the pebble-sized wiggles out of the shore: a wall is laid in long smooth curves
def smooth(P,r):return P.buffer(r).buffer(-2*r).buffer(r)
park=smooth(park,5).simplify(.7);park=max(park.geoms,key=lambda p:p.area) if hasattr(park,'geoms') else park;park=Polygon(park.exterior)
lagoon=Polygon([g(*q) for q in[(49.2951,-123.1374),(49.2962,-123.1377),(49.2971,-123.1388),(49.2975,-123.1405),(49.2974,-123.1422),(49.2968,-123.1436),(49.2960,-123.1449),(49.2951,-123.1452),(49.2945,-123.1443),(49.2944,-123.1428),(49.2945,-123.1411),(49.2943,-123.1396),(49.2945,-123.1383)]]).buffer(12).buffer(-12).buffer(-8).buffer(8).simplify(.6)
way=LineString([g(*q) for q in[(49.2940,-123.1364),(49.2952,-123.1357),(49.2980,-123.1362),(49.3018,-123.1390),(49.3058,-123.1416),(49.3098,-123.1417),(49.3128,-123.1404),(49.3160,-123.1385)]])
way=way.buffer(40,join_style=1).buffer(0);way=LineString([g(*q) for q in[(49.2940,-123.1364),(49.2952,-123.1357),(49.2966,-123.1357),(49.2980,-123.1362),(49.2999,-123.1375),(49.3018,-123.1389),(49.3038,-123.1404),(49.3058,-123.1414),(49.3078,-123.1419),(49.3098,-123.1417),(49.3114,-123.1411),(49.3128,-123.1404),(49.3160,-123.1385)]]).buffer(5.6)
def disc(la,lo,r):return Point(*g(la,lo)).buffer(r)
band=park.difference(park.buffer(-15))
beach=[band.intersection(disc(49.2934,-123.1512,78)),band.intersection(disc(49.3029,-123.1572,62))]
beach=[max(b.geoms,key=lambda p:p.area) if hasattr(b,'geoms') else b for b in beach];beach=[b.buffer(-1).buffer(1).simplify(.5) for b in beach]
drive=park.buffer(-34).buffer(-10).buffer(20).buffer(-10).exterior.buffer(3.6)
cut=[LineString([g(49.2960,-123.1420),g(49.2966,-123.1560)]).buffer(2.6),LineString([g(49.2966,-123.1400),g(49.3030,-123.1480),g(49.3085,-123.1500),g(49.3100,-123.1555)]).buffer(2.4),LineString([g(49.2990,-123.1370),g(49.3010,-123.1300),g(49.3000,-123.1210),g(49.2994,-123.1180)]).buffer(2.4),LineString([g(49.3010,-123.1300),g(49.3090,-123.1390)]).buffer(2.2)]
inner=park.buffer(-34)
cut=[c.intersection(inner.buffer(2)) for c in cut]
rest=park.difference(unary_union([way,drive,lagoon,*beach,*cut])).buffer(-.3).buffer(.3)
# what downtown already has stays as it is
rest=rest.difference(land.buffer(1.0))
blocks=[]
def split(P):
 if P.interiors:
  x0,y0,x1,y1=P.bounds;c=Point(P.interiors[0].centroid);L=LineString([(c.x,c.y),(c.x,y1+9)]).buffer(1.6);q=P.difference(L);[split(r) for r in (q.geoms if hasattr(q,'geoms') else [q])];return
 P=P.simplify(.45)
 if P.area>160:blocks.append(P)
for P in rest.geoms:split(P)
# ---- the seawall: a line 3.3 m in from the water, all the way round; behind the sand where there is a beach
LANDS=unary_union([land,park]).buffer(9).buffer(-9)
# English Bay's sand is two of downtown's own blocks
bay=[P for P in(Polygon(un(b)).buffer(0) for b in geo['b']) if P.area>7000 and P.centroid.x<-900 and -260<P.centroid.y<190]
sand=beach+[max((q.geoms if hasattr(q,'geoms') else [q]),key=lambda p:p.area) for q in(b.difference(LANDS.difference(b.buffer(.5)).buffer(9.5).difference(unary_union([Point(-1130,-215).buffer(1)]))) for b in bay)];dry=LANDS.difference(unary_union([b.buffer(1.5) for b in sand]).buffer(8).buffer(-8))
if hasattr(dry,'geoms'):dry=max(dry.geoms,key=lambda p:p.area)
dry=Polygon(dry.exterior);lip=dry.buffer(-3.4).buffer(-5).buffer(10).buffer(-5);lip=max(lip.geoms,key=lambda p:p.area) if hasattr(lip,'geoms') else lip
r=lip.exterior;n=int(r.length/3);pts=[r.interpolate(i*r.length/n) for i in range(n)]
sea=lambda p:not back.buffer(3).contains(p) or True
wet=[]
allland=unary_union([LANDS,back])
for p in pts:
 # is there water within ten metres?
 q=dry.exterior.interpolate(dry.exterior.project(p));dx,dy=q.x-p.x,q.y-p.y;l=math.hypot(dx,dy) or 1;o=Point(q.x+dx/l*4,q.y+dy/l*4);s=Point(q.x+dx/l*9,q.y+dy/l*9)
 ok=l<9 and (not allland.contains(o) or any(b.buffer(2).contains(o) for b in sand))
 # the real one runs from Canada Place round the park and English Bay to Science World. East of that is the port
 if p.x>-150 and p.y<120:ok=False
 if p.x>190:ok=False
 wet.append(ok)
# no gaps shorter than a minute's walk
for i in range(n):
 if not wet[i] and wet[i-1]:
  j=next((j for j in range(1,44) if wet[(i+j)%n]),0)
  for q in range(j):wet[(i+q)%n]=True
runs=[];i=0;st=next(i for i in range(n) if not wet[i]);cur=[]
for k in range(n+1):
 j=(st+k)%n
 if k<n and wet[j]:cur.append((pts[j].x,pts[j].y))
 elif cur:
  if len(cur)>9:runs.append(cur)
  cur=[]
runs=[list(LineString(r_).simplify(.35).coords) for r_ in runs]
flat=lambda c:[round(v*10) for q in c for v in q]
# fill the thin gaps between the park and downtown, and call the sum the park's ground
whole=unary_union([park,land]).buffer(9).buffer(-9);ground=unary_union([park.buffer(.2),whole.difference(land.buffer(-.5)).intersection(unary_union([Point(-840,-500).buffer(190),Point(-1138,-262).buffer(55)]))]);ground=max(ground.geoms,key=lambda p:p.area) if hasattr(ground,'geoms') else ground
out={'land':flat(Polygon(ground.exterior).simplify(.2).exterior.coords[:-1]),'lagoon':flat(lagoon.exterior.coords[:-1]),'b':[flat(p.exterior.coords[:-1]) for p in blocks],'beach':[flat(b.exterior.coords[:-1]) for b in beach],'wall':[flat(r_) for r_ in runs]}
SP={'Brockton Point Lighthouse':(49.3009,-123.1170),"Nine O'Clock Gun":(49.2979,-123.1166),'Totem Poles':(49.2993,-123.1212),'Bear in a Wetsuit':(49.3026,-123.1263),"Lumberman's Arch":(49.3012,-123.1302),'Prospect Point':(49.3138,-123.1417),'Siwash Rock':(49.3089,-123.1565),'Third Beach':(49.3029,-123.1572),'Second Beach':(49.2934,-123.1512),'Lost Lagoon':(49.2958,-123.1415),'Hollow Tree':(49.3072,-123.1535)}
M_=MultiLineString([LineString(r_) for r_ in runs]);out['spot']={}
for k,q in SP.items():
 p=Point(*g(*q));w=M_.interpolate(M_.project(p));o=dry.exterior.interpolate(dry.exterior.project(w));l=math.hypot(o.x-w.x,o.y-w.y) or 1
 # where it is, the nearest spot on the seawall, and which way the water lies from there
 out['spot'][k]=[round(v,1) for v in(p.x,p.y,w.x,w.y)]+[round((o.x-w.x)/l,2),round((o.y-w.y)/l,2)]
geo['back']=[flat(Polygon(p.exterior).simplify(.4).exterior.coords[:-1]) for p in(back.geoms if hasattr(back,'geoms') else [back]) if p.area>900]
json.dump(geo,open(ROOT+'/src/geo.json','w'),separators=(',',':'))
print('back',[len(b)//2 for b in geo['back']],'creek',round(creek.area))
json.dump(out,open(ROOT+'/src/park.json','w'),separators=(',',':'))
print('park',round(park.area),'shore',round(park.length),'blocks',[round(b.area) for b in blocks],'pts',sum(len(b.exterior.coords) for b in blocks),'bay',[round(b.area) for b in bay],'wall runs',[(len(r_),round(LineString(r_).length)) for r_ in runs])
if len(sys.argv)>1:
 from PIL import Image,ImageDraw
 W=Image.new('RGB',(1500,1500),(20,40,60));d=ImageDraw.Draw(W);f=lambda a:((a[0]+1600)*.78,(a[1]+1460)*.78);import random;random.seed(2)
 for l in(land,):
  for P in(l.geoms if hasattr(l,'geoms') else [l]):d.polygon([f(q) for q in P.exterior.coords],fill=(80,80,84))
 d.polygon([f(q) for q in park.exterior.coords],fill=(110,110,112))
 for b in blocks:d.polygon([f(q) for q in b.exterior.coords],fill=(random.randint(30,70),random.randint(80,130),50))
 for b in beach:d.polygon([f(q) for q in b.exterior.coords],fill=(210,190,140))
 d.polygon([f(q) for q in lagoon.exterior.coords],fill=(40,90,130))
 for r_ in runs:d.line([f(q) for q in r_],fill=(255,90,60),width=3)
 for k,v in out['spot'].items():x,y=f(v[:2]);d.ellipse([x-5,y-5,x+5,y+5],fill='yellow');d.text((x+8,y-5),k,fill='white')
 W.save(sys.argv[1])
