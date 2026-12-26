"""Real folds: puts a garment on its body in Blender and lets it hang as cloth. A little extra fabric makes it buckle the way
clothes do. Needs the bpy module (pip install bpy). Results are kept in DRAPE (default /tmp/drape) by what went in."""
import os,hashlib,numpy as np
CACHE=os.environ.get('DRAPE','/tmp/drape');os.makedirs(CACHE,exist_ok=True)
def drape(P,F,body,bodyF,pin,extra=.07,stiff=1.,frames=34,name='',mass=.30,key=''):
  """P,F: garment, one vertex per place. body: what it lies on. pin 0..1: how firmly each point is held where it was"""
  h=hashlib.md5(b''.join(np.ascontiguousarray(x).tobytes() for x in(P.round(5),F,body.round(5),pin.round(3)))+repr((extra,stiff,frames,mass,key,3)).encode()).hexdigest()[:16];fn=f'{CACHE}/{h}.npy'
  if os.path.exists(fn):return np.load(fn)
  import bpy,time;t=time.time();bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.frame_start=1;S.frame_end=frames;S.gravity=(0,0,-9.81)
  Z=lambda A:np.stack([A[:,0],-A[:,2],A[:,1]],1)# y up -> z up
  def obj(n,A,Q):
    m=bpy.data.meshes.new(n);m.from_pydata(Z(A).tolist(),[],[list(dict.fromkeys(map(int,q))) for q in Q]);m.update();o=bpy.data.objects.new(n,m);S.collection.objects.link(o);return o
  b=obj('body',body,bodyF);b.modifiers.new('c','COLLISION');b.collision.thickness_outer=.004;b.collision.thickness_inner=.02;b.collision.cloth_friction=12
  g=obj('cloth',P,F);g.data.polygons.foreach_set('use_smooth',[True]*len(g.data.polygons));vg=g.vertex_groups.new(name='pin');pr=(pin*50).round()/50
  for v in np.unique(pr):
    if v>0:vg.add(np.nonzero(pr==v)[0].tolist(),float(v),'REPLACE')
  c=g.modifiers.new('cloth','CLOTH');s=c.settings;s.quality=7;s.mass=mass;s.air_damping=1.5;s.tension_stiffness=s.compression_stiffness=18;s.shear_stiffness=6;s.bending_stiffness=.35*stiff;s.tension_damping=s.compression_damping=8;s.shear_damping=6;s.bending_damping=.6
  s.vertex_group_mass='pin';s.pin_stiffness=1.;s.shrink_min=-extra;s.shrink_max=-extra;k=c.collision_settings;k.collision_quality=3;k.distance_min=.003;k.use_self_collision=False;c.point_cache.frame_start=1;c.point_cache.frame_end=frames
  for f in range(1,frames+1):S.frame_set(f)
  d=bpy.context.evaluated_depsgraph_get();e=g.evaluated_get(d);m=e.to_mesh();o=np.empty(len(P)*3,np.float32);m.vertices.foreach_get('co',o);o=o.reshape(-1,3);R=np.stack([o[:,0],o[:,2],-o[:,1]],1).astype(float);e.to_mesh_clear()
  dd=np.linalg.norm(R-P,axis=1);print('     ~ drape %s %d v  moved %.1f mm (most %.0f)  %.0f s'%(name,len(P),dd.mean()*1e3,dd.max()*1e3,time.time()-t),flush=True);np.save(fn,R);return R
