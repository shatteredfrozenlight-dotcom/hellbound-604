# Reads .osm files saved from OpenStreetMap and works out which city each one is. usage: python3 geo/osm.py <out dir> <files>
import os,sys,json,collections,xml.etree.ElementTree as E
C={'surrey':(49.1885,-122.8475),'richmond':(49.1955,-123.1260),'burnaby':(49.2262,-123.0020),'northvan':(49.3125,-123.0790)}
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
for f in sys.argv[2:]:
    head=open(f,'rb').read(4096)
    assert b'<!DOCTYPE' not in head and b'<!ENTITY' not in head
    N={};W=[];R=[];P=[];b=None
    for ev,e in E.iterparse(f):
        if e.tag=='bounds':b={k:float(e.get(k)) for k in('minlat','minlon','maxlat','maxlon')}
        elif e.tag=='node':
            q=(float(e.get('lat')),float(e.get('lon')));N[e.get('id')]=q;t={x.get('k'):x.get('v') for x in e.findall('tag')}
            if t:P.append([q,t])
            e.clear()
        elif e.tag=='way':
            W.append([e.get('id'),[x.get('ref') for x in e.findall('nd')],{x.get('k'):x.get('v') for x in e.findall('tag')}]);e.clear()
        elif e.tag=='relation':
            R.append([e.get('id'),[(x.get('type'),x.get('ref'),x.get('role')) for x in e.findall('member')],{x.get('k'):x.get('v') for x in e.findall('tag')}]);e.clear()
    la,lo=(b['minlat']+b['maxlat'])/2,(b['minlon']+b['maxlon'])/2
    n=min(C,key=lambda k:abs(C[k][0]-la)+abs(C[k][1]-lo))
    ways=[[i,[N[r] for r in rr if r in N],t] for i,rr,t in W]
    json.dump(dict(b=b,w=ways,r=R,p=P),open(f'{OUT}/{n}.json','w'))
    h=collections.Counter(t['highway'] for _,_,t in W if 'highway' in t)
    print('==',n,f[-14:],b,'nodes',len(N),'ways',len(W),'bldg',sum('building' in t for *_,t in W));print(dict(h.most_common(14)))
    nm=collections.Counter(t['name'] for _,_,t in W if t.get('highway') in('trunk','primary','secondary','tertiary','residential','unclassified','motorway','pedestrian') and 'name' in t);print('streets',[k for k,_ in nm.most_common(45)])
    print('rail/stations',sorted({t['name'] for _,t in P if (t.get('railway')=='station' or t.get('public_transport')=='station' or t.get('amenity')=='ferry_terminal') and 'name' in t}))
    print('named bldg',[(t['name'],t.get('height') or t.get('building:levels')) for *_,t in W if 'building' in t and 'name' in t][:60])
    print('water/park',[(t.get('natural') or t.get('waterway') or t.get('leisure'),t.get('name')) for *_,t in W if t.get('natural') in('water','coastline') or 'waterway' in t or t.get('leisure')=='park'][:16])
