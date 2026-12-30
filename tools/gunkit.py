"""A small machine shop for tools/armoury.py. Solids are cut from side profiles in metres: a is forward, y is up, x is to the right.
Every solid gets a real bevel in Blender, cuts are true booleans (manifold3d), and normals are weighted so that flats stay flat and only the
bevels turn."""
import numpy as np,bpy,bmesh,manifold3d as m3
from shapely.geometry import Polygon
from shapely import affinity
def rnd(pts,r=0,n=4):
 """a profile with its corners rounded, inside ones and outside ones alike"""
 P=Polygon(pts)
 if not P.is_valid:P=P.buffer(0)
 while r and P.buffer(-r*1.06).is_empty:r*=.8
 if r:P=P.buffer(-r,quad_segs=n).buffer(2*r,quad_segs=n).buffer(-r,quad_segs=n)
 if P.geom_type!='Polygon':P=max(P.geoms,key=lambda g:g.area)
 P=P.simplify(min(2e-5,r*.02 or 2e-5));return P
def _bev(bm,b,seg,ang):
 me=bpy.data.meshes.new('t');bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
 if b>0:
  o=bpy.data.objects.new('t',me);bpy.context.scene.collection.objects.link(o);m=o.modifiers.new('b','BEVEL');m.width=b;m.segments=seg;m.limit_method='ANGLE';m.angle_limit=np.radians(ang);m.use_clamp_overlap=True;m.miter_outer='MITER_SHARP'
  d=bpy.context.evaluated_depsgraph_get();q=bpy.data.meshes.new_from_object(o.evaluated_get(d));bpy.data.objects.remove(o);bpy.data.meshes.remove(me);me=q
 me.calc_loop_triangles();V=np.array([v.co[:] for v in me.vertices],np.float64);F=np.array([t.vertices[:] for t in me.loop_triangles],np.int64);bpy.data.meshes.remove(me);return V,F
def solid(V,F):
 V=np.round(V*1e6)/1e6;u,i=np.unique(V,axis=0,return_inverse=True);F=i.reshape(-1)[F];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])];M=m3.Mesh(u.astype(np.float32),F.astype(np.uint32));M.merge();r=m3.Manifold(M)
 if r.volume()<0:M=m3.Mesh(u.astype(np.float32),F[:,::-1].astype(np.uint32));M.merge();r=m3.Manifold(M)
 if r.status()!=m3.Error.NoError or r.is_empty():raise ValueError('not a solid: %s'%r.status())
 return r
def prof(pts,w,b=.0012,x=0,r=0,seg=1,ang=28,n=4):
 """side profile (a,y) pushed out to width w"""
 P=pts if isinstance(pts,Polygon) else rnd(pts,r,n);bm=bmesh.new();c=list(P.exterior.coords)[:-1];vs=[bm.verts.new((x-w/2,y,-a)) for a,y in c];f=bm.faces.new(vs);g=bmesh.ops.extrude_face_region(bm,geom=[f]);bmesh.ops.translate(bm,verts=[v for v in g['geom'] if isinstance(v,bmesh.types.BMVert)],vec=(w,0,0));s=solid(*_bev(bm,min(b,w*.45),seg,ang))
 for h in P.interiors:s=s-prof(Polygon(h),w+.01,0,x)
 return s
def box(a0,a1,y0,y1,w,b=.0008,x=0,r=0):return prof([(a0,y0),(a1,y0),(a1,y1),(a0,y1)],w,b,x,r)
def top(pts,y0,y1,b=.0008,r=0,seg=1):
 """a profile seen from above, (a,x), standing from y0 to y1"""
 s=prof(rnd(pts,r),y1-y0,b,0,0,seg);return s.rotate((0,0,90)).translate((0,(y0+y1)/2,0)).mirror((0,0,0)) if 0 else s.transform([[0,1,0,0],[1,0,0,(y0+y1)/2],[0,0,1,0]])
def front(pts,a0,a1,b=.0008,r=0,seg=1,n=4,ang=28):
 """a profile seen from the front, (x,y), running from a0 to a1"""
 s=prof(rnd(pts,r,n),a1-a0,b,0,0,seg,ang);return s.transform([[0,0,-1,0],[0,1,0,0],[-1,0,0,-(a0+a1)/2]])
def lathe(pts,y=0,x=0,s=28,ax='a'):
 """turned on a lathe: (a,r) along the bore"""
 P=[(max(r,0),a) for a,r in pts];
 if P[0][0]>0:P=[(0,P[0][1])]+P
 if P[-1][0]>0:P=P+[(0,P[-1][1])]
 q=Polygon(P)
 if not q.is_valid:raise ValueError('lathe profile crosses itself')
 c=np.array(q.exterior.coords)[:-1]
 if q.exterior.is_ccw is False:c=c[::-1]
 M=m3.Manifold.revolve(m3.CrossSection([c.astype(np.float32)]),s)# round z, profile y -> z
 T={'a':[[1,0,0,x],[0,1,0,y],[0,0,-1,0]],'x':[[0,0,1,0],[0,1,0,y],[1,0,0,x]],'y':[[1,0,0,x],[0,0,1,0],[0,1,0,y]]}[ax];r=M.transform(T);return r if r.volume()>0 else M.transform(T)
def cyl(r1,r2,a0,a1,y,x=0,s=24,b=.0006):
 b=min(b,abs(a1-a0)*.4,min(r1,r2)*.5);return lathe([(a0,r1-b),(a0+b,r1),(a1-b,r2),(a1,r2-b)],y,x,s)
def tube(ro,ri,a0,a1,y,x=0,s=30,b=.0006):return cyl(ro,ro,a0,a1,y,x,s,b)-cyl(ri,ri,a0-.01,a1+.01,y,x,s,0)
def pin(r,a,y,x0,x1,s=16,b=.0004,r2=None):
 """across the gun, from x0 to x1"""
 r2=r2 or r;b=min(b,abs(x1-x0)*.4,r*.4);M=lathe([(x0,r-b),(x0+b,r),(x1-b,r2),(x1,r2-b)],0,0,s,'a');return M.transform([[0,0,-1,0],[0,1,0,y],[1,0,0,-a]])
def post(r,a,x,y0,y1,s=18,b=.0004,r2=None):
 r2=r2 or r;b=min(b,abs(y1-y0)*.4,r*.4);M=lathe([(y0,r-b),(y0+b,r),(y1-b,r2),(y1,r2-b)],0,0,s,'a');return M.transform([[1,0,0,x],[0,0,-1,0],[0,1,0,-a]])
def ring(R,t,a,y,x=0,s=22,q=8,ax='a'):
 c=m3.CrossSection([[(R+t*np.cos(i/q*2*np.pi),t*np.sin(i/q*2*np.pi)) for i in range(q)]]);M=m3.Manifold.revolve(c,s);T={'a':[[1,0,0,x],[0,1,0,y],[0,0,1,-a]],'x':[[0,0,1,x],[0,1,0,y],[1,0,0,-a]],'y':[[1,0,0,x],[0,0,1,y],[0,1,0,-a]]}[ax];r=M.transform(T);return r if r.volume()>0 else r.mirror((1,0,0))
def spin(m,deg,ax,at):
 """turn a piece about a point, axis x y or z; at is (x,y,a)"""
 p=(at[0],at[1],-at[2]);r=[0,0,0];r['xyz'.index(ax)]=deg;return m.translate(tuple(-np.array(p))).rotate(tuple(r)).translate(p)
def many(L):return m3.Manifold.batch_boolean(list(L),m3.OpType.Add)
def flip(m):return m.mirror((1,0,0))
def both(m):return m+flip(m)
def rail(a0,a1,y,w=.0212,h=.0,slot=.01,x=0):
 """a proper 1913 rail: dovetail section, a slot every 10 mm"""
 k=w/2;P=[(-k*.74,y-.0045-h),(k*.74,y-.0045-h),(k*.74,y-.0006),(k,y+.0010),(k,y+.0026),(k*.73,y+.0052),(-k*.73,y+.0052),(-k,y+.0026),(-k,y+.0010),(-k*.74,y-.0006)]
 s=front([(p[0]+x,p[1]) for p in P],a0,a1,.0004);n=int((a1-a0-.004)/slot);o=(a1-a0-(n-1)*slot)/2;return s-many([box(a0+o+i*slot-.0026,a0+o+i*slot+.0026,y+.0020,y+.01,w+.01,0,x) for i in range(n)])
def screw(r,a,y,x,side=1,h=.0011,kind='hex',tip=.0):
 """a screw head on the side of the gun"""
 x1=x+side*h;s=pin(r,a,y,min(x-side*.002,x1),max(x-side*.002,x1),18,.0003);x2=x1+side*.001;x3=x1-side*h*.75;lo,hi=min(x2,x3),max(x2,x3)
 if kind=='hex':return s-pin(r*.52,a,y,lo,hi,6,0)
 if kind=='slot':return s-spin(box(a-r*1.2,a+r*1.2,y-r*.14,y+r*.14,hi-lo,0,(lo+hi)/2),tip,'x',(0,y,a))
 if kind=='pin':return s-pin(r*.45,a,y,lo,hi,10,0)
 return s
def tscrew(r,a,x,y,h=.0011,kind='hex',tip=0):
 s=post(r,a,x,y-.002,y+h,18,.0003);
 if kind=='hex':return s-post(r*.52,a,x,y+h*.25,y+h+.001,6,0)
 return s-spin(box(a-r*1.2,a+r*1.2,y+h*.3,y+h+.001,r*.28,0,x),tip,'y',(x,y,a))
def mlok(a0,n,y,x,side=1,step=.0385,L=.032,h=.0070,d=.004):
 """the oval slots along a modern handguard"""
 return many([prof(rnd([(a0+i*step,y-h/2),(a0+i*step+L,y-h/2),(a0+i*step+L,y+h/2),(a0+i*step,y+h/2)],h*.48),d,0,x) for i in range(n)])
def sweep(a,y,L,d,w,rake,curve,n=10,b=.002,r=.003,taper=0):
 """a curved box magazine"""
 f,bk=[],[]
 for i in range(n+1):t=i/n;Y=y-L*t;A=a+rake*t+curve*t*t;f.append((A+d/2-taper*t,Y));bk.append((A-d/2,Y))
 return prof(Polygon(f+bk[::-1]),w,b,0,0,1,40)
class Gun:
 """pieces by moving part and material, plus the numbers the game needs"""
 def __init__(s):s.P=[];s.meta={};s.say=[]
 def add(s,mat,m,part='body',k=1.):
  if not isinstance(m,m3.Manifold):m=many(m)
  if m.is_empty() or m.status()!=m3.Error.NoError:raise ValueError('empty piece '+mat)
  s.P.append((part,mat,m,k));return m
def split(m,crease=38):
 """positions and weighted normals, corner by corner"""
 q=m.to_mesh();V=np.asarray(q.vert_properties,np.float64)[:,:3];F=np.asarray(q.tri_verts,np.int64);_,i=np.unique(np.round(V*2e6),axis=0,return_inverse=True);i=i.reshape(-1);F=i[F];X=np.zeros((i.max()+1,3));X[i]=V;c=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]);A=np.linalg.norm(c,axis=1);ok=A>1e-13;F,c,A=F[ok],c[ok],A[ok];fn=c/A[:,None]
 co=np.cos(np.radians(crease));N=np.zeros((len(F),3,3));L=[[] for _ in range(len(X))]
 # the bigger face wins, by a lot: that is what keeps a flat flat right up to its bevel. Coplanar triangles count as one face
 for f,t in enumerate(F):
  for v in t:L[v].append(f)
 e=X[F];g=[e[:,(k+1)%3]-e[:,k] for k in range(3)];an=np.stack([np.arccos(np.clip(-(g[k]*g[(k+2)%3]).sum(1)/(np.linalg.norm(g[k],axis=1)*np.linalg.norm(g[(k+2)%3],axis=1)+1e-20),-1,1)) for k in range(3)],1);pos={(f,v):k for f,t in enumerate(F) for k,v in enumerate(t)}
 for v,fs in enumerate(L):
  fs=np.array(fs);n=fn[fs];D=n@n.T;w=A[fs]*np.array([an[f,pos[f,v]] for f in fs]);
  big=(D>.9998)@A[fs];w=w*big
  for a,f in enumerate(fs):q=(n*(w*(D[a]>co))[:,None]).sum(0);N[f,pos[f,v]]=q/(np.linalg.norm(q)+1e-20)
 return X[F].reshape(-1,3),N.reshape(-1,3)
