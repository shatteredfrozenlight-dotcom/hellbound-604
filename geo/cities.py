# Turns four OpenStreetMap extracts into src/cities.json: real blocks, water, parks, parking, buildings, tracks and street names.
# usage: python3 geo/cities.py <dir with surrey.json burnaby.json richmond.json northvan.json>   (made by geo/osm.py)
import sys,os,json,math,re,collections
from shapely.geometry import Polygon,LineString,Point,MultiPolygon,box
from shapely.ops import unary_union,polygonize
from shapely import affinity
from shapely.strtree import STRtree
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));SRC=sys.argv[1];K=.42
# centre of the playable part (lat, lon), half size in metres of real ground, where it sits in the game, where the boss waits
KEEP={'River Rock Casino Resort','Metropolis at Metrotown','Surrey City Hall','Central City Shopping Centre','3 Civic Plaza','Lonsdale Quay Market','The Polygon Gallery','The Shipyards','ICBC'}
GATE=dict(richmond=(-172,52),burnaby=(-46,62),surrey=(42,-82),northvan=(4,146));ARR=dict(richmond=(2,14),burnaby=(-85,42),surrey=(14,-18),northvan=(-112,112))
C=[('richmond',49.19545,-123.12600,470,440,-930,2230),('burnaby',49.22640,-123.00150,470,430,-310,2230),('surrey',49.18900,-122.84800,470,450,310,2230),('northvan',49.31270,-123.07950,470,430,930,2230)]
WID=dict(motorway=26,trunk=30,primary=30,secondary=26,tertiary=22,residential=19,unclassified=19,living_street=16,primary_link=13,secondary_link=13,trunk_link=13,tertiary_link=12,busway=11)
polys=lambda g:[] if g.is_empty else [q for q in(g.geoms if hasattr(g,'geoms') else [g]) if q.geom_type=='Polygon']
r1=lambda v:round(v,1)
def num(s):
    m=re.match(r'\s*([\d.]+)',s or '');return float(m[1]) if m else None
out=[]
for name,la0,lo0,HX,HZ,GX,GZ in C:
    D=json.load(open(f'{SRC}/{name}.json'));mx=111320*math.cos(math.radians(la0))*K;mz=111200*K
    g=lambda p:((p[1]-lo0)*mx,-(p[0]-la0)*mz)
    b=D['b'];x0,z1=g((b['minlat'],b['minlon']));x1,z0=g((b['maxlat'],b['maxlon']));BB=box(x0,z0,x1,z1);R=box(-HX*K,-HZ*K,HX*K,HZ*K)
    W=[(i,[g(p) for p in q],t) for i,q,t in D['w'] if len(q)>1];byid={i:q for i,q,_ in W}
    blds=[]
    for i,q,t in W:
        if 'building' in t and len(q)>3 and t.get('location')!='underground' and t['building'] not in('roof','no','construction'):
            P=Polygon(q).buffer(0)
            if P.area>1:blds.append((P,t))
    for i,m,t in D['r']:
        if 'building' in t:
            ln=[LineString(byid[r]) for ty,r,ro in m if ty=='way' and ro!='inner' and r in byid]
            for P in polygonize(unary_union(ln)) if ln else []:blds.append((P,t))
    # water: cut the map along every shoreline, then keep the pieces that hold no buildings and no streets
    sh=[LineString(q) for i,q,t in W if t.get('natural')=='coastline']
    for i,m,t in D['r']:
        if t.get('natural')=='water' or t.get('waterway')=='riverbank':sh+=[LineString(byid[r]) for ty,r,ro in m if ty=='way' and r in byid]
    sh+=[LineString(q) for i,q,t in W if t.get('natural')=='water' and Polygon(q).area>900 if len(q)>3]
    roads=[(LineString(q),t) for i,q,t in W if t.get('highway') in WID and t.get('tunnel')!='yes']
    ground=[(l,t) for l,t in roads if t.get('bridge') in(None,'no') and t['highway']!='motorway' and int(num(t.get('layer')) or 0)<=0]
    water=Polygon()
    if sh:
        cells=list(polygonize(unary_union([*sh,BB.exterior])));wt=[]
        gl=unary_union([l for l,_ in ground]);bc=[P.centroid for P,_ in blds]
        for c in cells:
            nb=sum(c.contains(p) for p in bc);ln=gl.intersection(c).length
            if not(nb<=max(2,c.area/9000) and ln<c.area/160) and not(ln<1 and c.area>9e4):continue
            # where the map lacks a stretch of shore, solid ground is wherever something has been built
            on=[P.convex_hull.buffer(13) for P,_ in blds if P.intersects(c)]+[LineString(q).buffer(7) for i,q,t in W if (t.get('highway') in('service','footway','track') and t.get('bridge') in(None,'no')) and LineString(q).intersects(c)]+[Polygon(q).buffer(5) for i,q,t in W if t.get('amenity')=='parking' and len(q)>3 and LineString(q).intersects(c)]
            wt.append(c.difference(unary_union(on).buffer(12).buffer(-12)) if on and name=='richmond' else c)
        water=unary_union(wt).intersection(BB)
    # streets carve the blocks
    cut=unary_union([l.buffer(WID[t['highway']]*K/2,cap_style=2,join_style=1) for l,t in ground]+[Point(l.coords[k]).buffer(WID[t['highway']]*K/2) for l,t in ground for k in(0,-1)])
    dry=BB.difference(water.buffer(.6)) if not water.is_empty else BB
    bl=[]
    for P in polys(dry.difference(cut)):
        for q in polys(P.buffer(-1.7).buffer(1.7,join_style=1)):
            if q.area<70:continue
            q=Polygon(q.exterior).simplify(.35);
            if q.area>70:bl.append(q)
    # superblocks run off the edge of the map: trim them to the playable part plus a rim
    R2=R.buffer(6,join_style=2);play=[];back=[]
    for q in bl:
        a=q.intersection(R2)
        if a.area>.55*q.area or a.area>2600:
            for w in polys(a.buffer(-1.5).buffer(1.5,join_style=1)):
                if w.area>90:play.append(w.simplify(.3))
        elif a.area>400:
            for w in polys(a.buffer(-1.5).buffer(1.5,join_style=1)):
                if w.area>300:play.append(w.simplify(.3))
    land=unary_union([p.buffer(8.5,join_style=2) for p in play]+[cut.intersection(R2)]).intersection(dry).buffer(5).buffer(-5)
    land=max(polys(land),key=lambda q:q.area);land=Polygon(land.exterior).simplify(.5);play=[p for p in play if land.buffer(1).contains(p.representative_point())]
    bk=[q.simplify(1.5) for q in polys(dry.intersection(R.buffer(150,join_style=2)).buffer(-2).buffer(2)) if q.area>1500]
    tree=STRtree(play)
    # buildings: real spot, real size, real height. L and U shapes become a few boxes
    def rects(P):
        r=P.minimum_rotated_rectangle
        if r.geom_type!='Polygon':return[]
        c=list(r.exterior.coords);an=math.degrees(math.atan2(c[1][1]-c[0][1],c[1][0]-c[0][0]));o=(0,0);A=affinity.rotate(P,-an,origin=o);out_=[]
        def cut_(Q,d):
            x0,z0,x1,z1=Q.bounds;w,h=x1-x0,z1-z0
            if Q.area>.86*w*h or d>4 or min(w,h)<5:
                k=min(1,math.sqrt(Q.area/(w*h))+.06);cx,cz=Q.centroid.x,Q.centroid.y;out_.append(affinity.rotate(box(max(x0,cx-w*k/2),max(z0,cz-h*k/2),min(x1,cx+w*k/2),min(z1,cz+h*k/2)),an,origin=o));return
            best=None
            for ax in(0,1):# the cut that leaves the two fullest halves
                L,lo=(w,x0) if ax==0 else(h,z0)
                for f in(.25,.33,.42,.5,.58,.67,.75):
                    if L*min(f,1-f)<3.2:continue
                    m=lo+L*f;a=Q.intersection(box(x0,z0,m,z1) if ax==0 else box(x0,z0,x1,m));b=Q.intersection(box(m,z0,x1,z1) if ax==0 else box(x0,m,x1,z1));t=sum((q.bounds[2]-q.bounds[0])*(q.bounds[3]-q.bounds[1]) for q in(a,b) if not q.is_empty)
                    if best is None or t<best[0]:best=(t,a,b)
            if not best:out_.append(affinity.rotate(box(x0,z0,x1,z1),an,origin=o));return
            for q in polys(best[1])+polys(best[2]):
                if q.area>10:cut_(q,d+1)
        cut_(A,0);return out_
    def box5(r):
        c=list(r.exterior.coords);e=[(c[1][0]-c[0][0],c[1][1]-c[0][1]),(c[2][0]-c[1][0],c[2][1]-c[1][1])];w,d=math.hypot(*e[0]),math.hypot(*e[1]);ce=r.centroid
        return[ce.x,ce.y,w,d,-math.atan2(e[0][1],e[0][0])]
    lv=lambda t:num(t.get('height')) or (num(t.get('building:levels')) or 0)*3.1
    B=[];BK=[];taken=[]
    blds.sort(key=lambda q:-q[0].area)
    for P,t in blds:
        k=t['building'];h=lv(t);a=P.area/K/K
        if a<70 or k in('garage','garages','shed','carport','service','kiosk'):continue
        house=k in('house','detached','semidetached_house') or(k in('yes','residential') and a<260 and h<11)
        if not h:h={'apartments':11,'retail':6.5,'commercial':8,'office':14,'industrial':8,'school':8,'hotel':22,'church':10,'parking':10}.get(k,7 if house else 7.5)
        h=min(h,190);h=h if h<=22 else 22+(h-22)*.6
        use='h' if house else 'a' if k in('apartments','residential','dormitory') or(k=='yes' and h>26 and 'shop' not in t) else 'o' if k in('office','commercial','civic','government','hospital','university','college','public','hotel') or t.get('office') else 'r' if k in('retail','supermarket') or t.get('shop') or t.get('amenity') in('restaurant','fast_food','cafe','bank') else 'i' if k in('industrial','warehouse','parking','hangar','train_station','transportation') else 'x'
        hit=[int(i) for i in tree.query(P) if play[int(i)].intersects(P)]
        if not hit:
            if P.centroid.distance(R)<150 and a>220 and P.centroid.within(dry):
                r=P.minimum_rotated_rectangle
                if r.geom_type=='Polygon':
                    q=box5(r);BK.append([*map(r1,q[:4]),round(q[4],2),r1(h),use])
            continue
        i=max(hit,key=lambda i:play[i].intersection(P).area);Q=P.intersection(play[i].buffer(-1.3 if not house else -.8))
        if Q.is_empty or Q.area<.35*P.area:continue
        for q in polys(Q):
            if q.area<9:continue
            for r in rects(q):
                n=box5(r)
                if house:
                    s=max(1,4.6/min(n[2],n[3]));n[2]*=s;n[3]*=s
                if min(n[2],n[3])<3:continue
                me=affinity.rotate(box(n[0]-n[2]/2,n[1]-n[3]/2,n[0]+n[2]/2,n[1]+n[3]/2),-math.degrees(n[4]),origin=(n[0],n[1]))
                if any(me.intersection(o).area>.2*min(me.area,o.area) for o in taken if o.distance(me)==0):continue
                taken.append(me);B.append([*map(r1,n[:4]),round(n[4],2),r1(h),use,t['name'] if t.get('name') in KEEP else ''])
    TB=unary_union(taken) if taken else Polygon()
    def area(sel,amin,sub):
        o=[]
        for i,q,t in W:
            if len(q)>3 and sel(t):
                P=Polygon(q).buffer(0)
                for p in play:
                    if p.intersects(P):
                        for w in polys(p.buffer(-1.4).intersection(P).difference(sub)):
                            w=Polygon(w.exterior).simplify(.5)
                            if w.area>amin:o.append([r1(v) for c in list(w.exterior.coords)[:-1] for v in c])
        return o
    park=area(lambda t:t.get('leisure') in('park','garden','pitch') or t.get('landuse')=='grass' or t.get('natural')=='wood',40,Polygon())
    lot=area(lambda t:t.get('amenity')=='parking' and t.get('parking','surface')=='surface',45,TB.buffer(.8))
    rail=[[r1(v) for c in LineString(q).simplify(.4).coords for v in c] for i,q,t in W if t.get('railway') in('light_rail','subway') and t.get('tunnel')!='yes' and not t.get('service') and LineString(q).intersects(R.buffer(110))]
    bridges=[[r1(l.length and WID[t['highway']]*K),*[r1(v) for c in l.simplify(.5).coords for v in c]] for l,t in roads if (t.get('bridge') not in(None,'no') or t['highway']=='motorway') and l.intersects(R.buffer(90)) and l.length>12]
    names=collections.defaultdict(list);SH=dict(Avenue='Ave',Street='St',Boulevard='Blvd',Road='Rd',Drive='Dr',Highway='Hwy',Crescent='Cres',Place='Pl',Way='Way',Court='Ct',Extension='Ext')
    for l,t in ground:
        if t.get('name') and l.intersects(R2):
            for q in(l.intersection(R2.buffer(10)),):
                for w in(q.geoms if hasattr(q,'geoms') else[q]):
                    if w.geom_type=='LineString':names[t['name']].append(w)
    st=[]
    for n,ls in names.items():
        if sum(l.length for l in ls)<14:continue
        from shapely.ops import linemerge
        m=unary_union(ls);m=linemerge(m) if m.geom_type=='MultiLineString' else m;m=[m] if m.geom_type=='LineString' else list(m.geoms);st.append([n,*[[r1(v) for c in l.simplify(.6).coords for v in c] for l in m if l.length>3]])
    stn={}
    for q,t in D['p']:
        if (t.get('railway')=='station' or t.get('public_transport')=='station') and t.get('name') and t['name']!='Waterfront':stn.setdefault(t['name'],[r1(v) for v in g(q)])
    # what fills a block between its buildings: lawn where people live, asphalt where they shop, paving on squares and the waterfront
    fill=[]
    for p in play:
        inn=p.buffer(-3.4)
        if inn.area<260:continue
        u=collections.Counter()
        sq=False
        for q in B:
            if p.contains(Point(q[0],q[1])):
                u[q[6]]+=q[2]*q[3]
                if q[7] in('3 Civic Plaza','Surrey City Hall'):sq=True
        if sq or(name=='northvan' and p.centroid.y>70):continue
        homes=u['a']+u['h'];shops=u['r']+u['x']+u['i']+u['o']
        kind=0 if (name=='richmond' and shops<.45*p.area) or homes>=shops else 1
        for w in polys(inn):
            w=Polygon(w.exterior).simplify(.4)
            if w.area>200:fill.append([kind,*[r1(v) for c in list(w.exterior.coords)[:-1] for v in c]])
    # open ground nearest to where the train lets you off, and to where the boss waits
    L_=land.buffer(-4.5);TT=STRtree(taken)
    def spot(t,r,road=False):
        best=None
        for i in range(-60,61):
            for j in range(-60,61):
                q=Point(t[0]+i*1.5,t[1]+j*1.5);d=math.hypot(i,j)
                if best and d>=best[0]:continue
                if not L_.contains(q) or any(taken[int(k)].distance(q)<r for k in TT.query(q.buffer(r))):continue
                if road and any(p.distance(q)<2.5 for p in play):continue
                best=(d,[r1(q.x),r1(q.y)])
        return best[1]
    gate=spot(GATE[name],7.5);arr=spot(ARR[name],3.5,True);print('  arrive',arr,'gate',gate)
    fl=lambda P:[round(v*10) for c in list(P.exterior.coords)[:-1] for v in c]
    out.append(dict(n=name,at=[GX,GZ],la=[la0,lo0],b=[fl(p) for p in play],land=fl(land),back=[fl(p) for p in bk],h=B,far=BK,park=park,lot=lot,fill=fill,rail=rail,br=bridges,st=st,stn=[[k,*v] for k,v in stn.items()],arr=arr,gate=gate))
    print(name,'blocks',len(play),'back',len(bk),'buildings',len(B),collections.Counter(q[6] for q in B),'far',len(BK),'parks',len(park),'lots',len(lot),'rail',len(rail),'bridges',len(bridges),'streets',len(st),'stn',stn,'land',round(land.area),'water',round(water.area))
json.dump(out,open(ROOT+'/src/cities.json','w'),separators=(',',':'),ensure_ascii=False);print(os.path.getsize(ROOT+'/src/cities.json'))
