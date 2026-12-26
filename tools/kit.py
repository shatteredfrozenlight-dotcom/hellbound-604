"""Window sections from the Downtown City MegaKit (Quaternius, CC0) -> src/kit.json: shapes only, each corner tagged with what it is
made of, so src/city.js can dress them in this game's own brick, stone, paint and rooms.
   python3 tools/kit.py "<folder with the kit's glTF files>" """
import sys,json,base64,numpy as np,trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector as RI
D=sys.argv[1].rstrip('/')+'/'
WANT=dict(arch='Brick_Window_CurvedDouble',quoin='Brick_RedWhite_DoubleWindow',key='Brick_Window_Trim',keyS='Brick_Window_Trim_Single',bay='Brick_Inset_Window_Curved',sash='Brick_Inset_Window',small='Brick_Inset_Window_Curved_Small',ac='Prop_ACUnit')
MAT=[('RedBrick',0),('FakeInterior',-1),('Interior',-1),('Glass',3),('Trim_Dark',2),('Trim_Green',2),('MetalConcrete',1),('Trim',1),('Ornaments',4)]
T_={5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def load(n):
    j=json.load(open(D+n+'.gltf'));B=[open(D+b['uri'].replace('%20',' '),'rb').read() for b in j['buffers']]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=T_[a['componentType']];k=NC[a['type']];assert not v.get('byteStride') or v['byteStride']==k*np.dtype(t).itemsize
        return np.frombuffer(B[v['buffer']],t,a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
    P,N,I,M=[],[],[],[];o=0
    for nd in j['nodes']:
        if 'mesh' not in nd:continue
        assert not nd.get('rotation') and not nd.get('scale'),n;tr=np.array(nd.get('translation',[0,0,0]))
        for p in j['meshes'][nd['mesh']]['primitives']:
            name=j['materials'][p['material']]['name'];m=next(v for k,v in MAT if k in name);a=p['attributes'];x=acc(a['POSITION'])+tr;f=acc(p['indices']).reshape(-1,3).astype(int)
            P.append(x);N.append(acc(a['NORMAL']));I.append(f+o);M.append(np.full(len(f),m));o+=len(x)
    return np.concatenate(P).astype(float),np.concatenate(N).astype(float),np.concatenate(I),np.concatenate(M)
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
out={}
for k,n in WANT.items():
    P,N,I,M=load(n);full=trimesh.Trimesh(P,I[M>=0],process=False)
    keep=M>=0;I,M=I[keep],M[keep];fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);ar=np.linalg.norm(fn,axis=1);fn/=np.maximum(ar,1e-12)[:,None]
    # anything no one in the street could ever see goes: faces looking into the building, and faces buried in others
    c=P[I].mean(1);see=np.zeros(len(I),bool);R=RI(full)
    for a in np.linspace(-1.35,1.35,11):
        for e in(-1.1,-.6,-.2,.15):
            d=np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]);w=(fn@d>.02)&~see
            for b in(np.array([1,1,1])/3,np.array([.8,.1,.1]),np.array([.1,.8,.1]),np.array([.1,.1,.8])):
                q=(P[I]*b[None,:,None]).sum(1)+fn*1e-3;w=(fn@d>.02)&~see
                if w.any():see[np.nonzero(w)[0][~R.intersects_any(q[w],np.tile(d,(w.sum(),1)))]]=True
    see&=ar>1e-7;I,M=I[see],M[see]
    # corners: split by material, soft darkening where the wall folds in on itself
    key=np.stack([I.reshape(-1),np.repeat(M,3)],1);u,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.reshape(-1);p=P[u[:,0]];nn=N[u[:,0]];m=u[:,1];F=inv.reshape(-1,3)
    rng=np.random.default_rng(1);dr=rng.normal(size=(48,3));dr/=np.linalg.norm(dr,axis=1)[:,None];ao=np.zeros(len(p));ct=np.zeros(len(p))
    for d in dr:
        s=np.sign(nn@d);d2=d[None]*s[:,None];w=np.abs(nn@d);h=RI(full).intersects_location(p+nn*4e-3,d2,multiple_hits=False);near=np.zeros(len(p));near[h[1]]=np.clip(1-np.linalg.norm(h[0]-p[h[1]],axis=1)/.45,0,1);ao+=w*(1-near);ct+=w
    ao=ao/np.maximum(ct,1e-6)
    # which pane each piece of glass belongs to, as a place within its own window
    g=np.zeros((len(p),4));gi=np.nonzero(m==3)[0]
    if len(gi):
        x=np.sort(p[gi,0]);cut=[(x[i]+x[i+1])/2 for i in range(len(x)-1) if x[i+1]-x[i]>.12 and not any(((p[F[(M==3)]][:,:,0].min(1)<(x[i]+x[i+1])/2-.01)&(p[F[(M==3)]][:,:,0].max(1)>(x[i]+x[i+1])/2+.01)))];grp=np.digitize(p[gi,0],cut)
        for q in np.unique(grp):
            w=gi[grp==q];lo,hi=p[w,:2].min(0),p[w,:2].max(0);g[w,:2]=(p[w,:2]-lo)/(hi-lo);g[w,2:]=hi-lo
    if k=='ac':g[:,:2]=(p[:,:2]-p[:,:2].min(0))/np.ptp(p[:,:2],axis=0)
    W=round(float(np.ptp(P[:,0])));gz=p[m==3,2]
    print(k,n,'tris',len(full.faces),'->',len(F),'verts',len(p),'width',np.ptp(p[:,0]).round(2),'z',p[:,2].min().round(3),p[:,2].max().round(3),'glass z',(gz.min().round(3),gz.max().round(3)) if len(gz) else None,'panes',np.unique(g[gi,2:].round(2),axis=0).tolist())
    out[k]=dict(w=W,p=b64((p*8000).round().astype('<i2')),n=b64(np.c_[(nn*127).round().astype(np.int8),np.zeros(len(p),np.int8)]),m=b64(np.c_[m,(ao*255).round()].astype(np.uint8)),g=b64((g*8000).round().astype('<i2')),i=b64(F.astype('<u2')))
s=json.dumps(out,separators=(',',':'));open('src/kit.json','w').write(s);print(len(s)//1024,'KB')
