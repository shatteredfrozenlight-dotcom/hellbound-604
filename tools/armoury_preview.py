"""A quick studio picture of one gun from three sides: python3 tools/armoury_preview.py rifle [folder]"""
import sys,os,math,numpy as np;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,mathutils
from gunkit import *;import armoury
CO=dict(alloy=(.055,.06,.066,.45,.6),dark=(.03,.033,.036,.38,.8),steel=(.12,.13,.14,.32,.9),bright=(.55,.56,.58,.22,1),black=(.004,.004,.004,.9,0),brass=(.6,.38,.12,.28,1),copper=(.5,.2,.1,.3,1),poly=(.022,.024,.026,.6,0),grip=(.014,.015,.016,.85,0),green=(.055,.068,.038,.6,0),tan=(.3,.22,.13,.6,0),rub=(.01,.01,.011,.9,0),red=(.45,.02,.01,.4,0),optic=(.035,.038,.04,.55,.3),wood=(.17,.075,.030,.42,0),gold=(.55,.36,.10,.35,.8),glow=(.3,.8,.5,.3,0))
def load(g):
 n=0;bpy.ops.wm.read_factory_settings(use_empty=True)
 for i,(p,mat,m,k) in enumerate(g.P):
  V,N=split(m);n+=len(V)//3;me=bpy.data.meshes.new(mat);me.from_pydata([(v[2],v[0],v[1]) for v in V],[],[(j*3,j*3+1,j*3+2) for j in range(len(V)//3)]);me.normals_split_custom_set([(q[2],q[0],q[1]) for q in N]);o=bpy.data.objects.new(mat,me);bpy.context.scene.collection.objects.link(o);M=bpy.data.materials.new(mat);M.use_nodes=True;b=M.node_tree.nodes['Principled BSDF'];c=CO[mat];b.inputs['Base Color'].default_value=(*c[:3],1);b.inputs['Roughness'].default_value=c[3];b.inputs['Metallic'].default_value=c[4];me.materials.append(M)
 return n
def studio(out,az=35,el=18,size=(1100,560),spp=24,fit=1.05,objs=None):
 S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=spp;S.cycles.use_denoising=True;S.render.resolution_x,S.render.resolution_y=size;S.render.filepath=out;S.view_settings.view_transform='AgX'
 W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.10,.11,.13,1);W.node_tree.nodes['Background'].inputs[1].default_value=1
 M=[o for o in S.objects if o.type=='MESH' and not o.hide_render];P=[o.matrix_world@mathutils.Vector(c) for o in M for c in o.bound_box];lo=mathutils.Vector([min(p[i] for p in P) for i in range(3)]);hi=mathutils.Vector([max(p[i] for p in P) for i in range(3)]);c=(lo+hi)/2;L=(hi-lo).length
 a,e=math.radians(az),math.radians(el);d=mathutils.Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
 cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;cam.type='ORTHO';cam.ortho_scale=L*fit;cam.clip_start=.001;co.location=c+d*L*3;co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
 for q,s,p,col in(((1,-1,1.6),1.2,60,(1,.95,.88)),((-1.4,.3,.8),.9,40,(.7,.82,1)),((.3,1.2,1),.6,40,(1,.85,.7))):
  l=bpy.data.lights.new('l','AREA');l.size=s*L;l.energy=p*L*L;l.color=col;o=bpy.data.objects.new('l',l);S.collection.objects.link(o);v=mathutils.Vector(q)*L;o.location=c+v;o.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
 bpy.ops.render.render(write_still=True)
if __name__=='__main__':
 D=sys.argv[2] if len(sys.argv)>2 else '.'
 g=getattr(armoury,sys.argv[1])();n=load(g);print('TRIS',n)
 for i,(az,el) in enumerate(((180,12),(0,12),(118,24))):
  studio(f'{D}/{sys.argv[1]}_{i}.png',az,el,(1500,600),20,max(1.0,2.0 if sys.argv[1]=='pistol' else 1.25 if sys.argv[1] in('smg','rifle') else 1.05))
  for o in list(bpy.context.scene.objects):
   if o.type!='MESH':bpy.data.objects.remove(o)
