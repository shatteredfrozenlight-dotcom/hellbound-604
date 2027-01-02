"""Downtown's parks, for src/parks.json. Outlines: City of Vancouver open data (parks-polygon-representation), thinned to their corners. Needs shapely.
The waterfront parks follow the shore the game already has, so those are given as a point and take the shore block they stand on."""
import json,math,os
from shapely.geometry import Polygon,Point
from shapely.ops import unary_union
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MX=111320*math.cos(math.radians(49.284))*.42;MZ=111200*.42;g=lambda a,b:((a/1e5-123-.1089+0)*0+(-(123+a/1e5)+123.1089)*MX,-((49+b/1e5)-49.2844)*MZ)
# minutes past 123 W and 49 N, in hundred-thousandths of a degree
P={'Alexandra Park':('band',[(14239,28611),(14150,28553),(14266,28476)]),
'Dr. Sun Yat-Sen Garden':('garden',[(10428,27986),(10354,27985),(10353,28013),(10323,28012),(10324,27984),(10298,27984),(10247,27966),(10249,27931),(10430,27936)]),
'Morton Park':('palms',[(14152,28757),(14181,28738),(14228,28768),(14231,28809)]),
'Victory Square':('cenotaph',[(10998,28264),(10979,28251),(10974,28240),(11002,28173),(11011,28172),(11075,28213)]),
'Trillium Park':('field',[(9493,27407),(9430,27566),(9366,27561),(9331,27563),(9270,27536),(9218,27525),(9279,27371)]),
'Andy Livingstone Park':('field',[(10673,27836),(10629,27940),(10500,27920),(10390,27917),(10232,27914),(10225,27890),(10225,27775),(10300,27767),(10338,27768),(10414,27785),(10589,27812)]),
'Cathedral Square':('plaza',[(11422,28238),(11352,28284),(11316,28261),(11387,28214)]),
'Skate Plaza':('skate',[(10234,27754),(10225,27749),(10225,27680),(10235,27684),(10285,27729),(10331,27755)]),
'Art Phillips Park':('grove',[(12014,28581),(12047,28560),(12103,28596),(12043,28587)]),
'Oppenheimer Park':('diamond',[(9517,28302),(9349,28299),(9353,28226),(9520,28229)]),
'Maclean Park':('play',[(8738,27917),(8741,27845),(8951,27848),(8948,27920)]),
'Pigeon Park':('plaza',[(10479,28167),(10447,28190),(10448,28161)]),
'Nelson Park':('grove',[(13037,28361),(13050,28335),(12950,28270),(12917,28270),(12885,28291),(12820,28249),(12907,28192),(13104,28319),(13038,28362)]),
'Emery Barnes Park':('water',[(12340,27711),(12371,27690),(12327,27665),(12424,27601),(12501,27651),(12376,27734)]),
'Yaletown Park':('plaza',[(11861,27701),(11897,27677),(11933,27700),(11896,27725)]),
'Wendy Poole Park':('grove',[(9979,28440),(9943,28448),(9966,28419),(9980,28419)]),
'Thornton Park':('grove',[(9876,27312),(9895,27303),(9980,27317),(9973,27481),(9868,27479)]),
'Portal Park':('plaza',[(11922,28818),(11889,28806),(11906,28782),(11955,28796)]),
'Helmcken Park':('grove',[(12018,27521),(11998,27534),(11933,27492),(11946,27469),(11962,27466),(11978,27476),(11964,27486)]),
'Barclay Heritage Square':('houses',[(13209,28738),(13180,28719),(13148,28740),(13119,28721),(13237,28684),(13304,28727),(13217,28785),(13178,28759)])}
# point, how much ground (along the street grid, across it), in game metres; 0 takes the whole block
SHORE={'Devonian Harbour Park':('grove',13439,29416,0,0),'George Wainborn Park':('water',12937,27248,88,58),"Coopers' Park":('play',11424,27325,96,40),'Harbour Green Park':('water',12114,28996,128,54),'Sunset Beach':('beach',13658,27768,0,0),
'Coal Harbour Park':('play',12496,29007,44,40),'English Bay Beach':('beach',14151,28355,0,0),'Cardero Park':('grove',12809,29234,52,36),'David Lam Park':('field',12450,27226,0,0),'CRAB Park':('play',10232,28520,92,56),'Creekside Park':('play',10297,27405,46,80),'May & Lorne Brown Park':('grove',13205,27521,34,30),'Rainbow Park':('play',11868,27919,36,36)}
geo=json.load(open(ROOT+'/src/geo.json'));B=[Polygon([(b[i]/10,b[i+1]/10) for i in range(0,len(b),2)]).buffer(0) for b in geo['b']]
big=lambda q:max(q.geoms,key=lambda p:p.area) if hasattr(q,'geoms') else q
out=[]
def put(n,t,q,bi):
    f=q.area/B[bi].area;out.append(dict(n=n,t=t,b=bi,w=int(f>.72),p=[[round(x,1),round(z,1)] for x,z in list(q.exterior.coords)[:-1]]));print(f'{n:26s}{t:9s} block {bi:3d} area {q.area:6.0f} of {B[bi].area:6.0f} at {q.centroid.x:6.0f},{q.centroid.y:5.0f} corners {len(q.exterior.coords)-1}')
for n,(t,p) in P.items():
    Q=Polygon([g(*c) for c in p]).buffer(0);hit=[(Q.intersection(b).area,i) for i,b in enumerate(B)];a,i=max(hit)
    if a<40:i=min(range(len(B)),key=lambda k:B[k].distance(Q));print('--',n,'overlap',round(a),'nearest block',i,round(B[i].distance(Q),1),round(Q.centroid.x),round(Q.centroid.y));continue
    for a,i in sorted(hit,reverse=True):
        if a<max(60,.14*Q.area) and a!=max(hit)[0]:continue
        q=big(B[i].intersection(Q.buffer(1.5)).intersection(B[i].buffer(-1.9)).buffer(-.5).buffer(.5)).simplify(.25)
        if q.area>30:put(n,t,q,i)
from shapely import affinity
from shapely.geometry import box
for n,(t,a,b,w,d) in SHORE.items():
    c=Point(*g(a,b));i=min(range(len(B)),key=lambda k:B[k].distance(c));q=B[i].buffer(-1.9)
    if w:q=q.intersection(affinity.rotate(box(c.x-w/2,c.y-d/2,c.x+w/2,c.y+d/2),geo['grid'][0],origin=(c.x,c.y)))
    put(n,t,big(q.buffer(-.5).buffer(.5)).simplify(.3),i)
json.dump(out,open(ROOT+'/src/parks.json','w'),separators=(',',':'),ensure_ascii=False)
