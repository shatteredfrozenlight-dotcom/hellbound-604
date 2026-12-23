# Builds tools/head.json (the hero's head) from the MakeHuman base mesh. Run inside a folder that holds
# MakeHuman's base.obj and its targets as t/targets/. See README, "Rebuilding the characters".
import numpy as np,json,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))
from collections import defaultdict
V=[];G=defaultdict(list);UV=[];g=None
for l in open('base.obj'):
  a=l.split()
  if not a:continue
  if a[0]=='v':V.append([float(x) for x in a[1:4]])
  elif a[0]=='vt':UV.append([float(x) for x in a[1:3]])
  elif a[0]=='g':g=a[1]
  elif a[0]=='f':G[g].append([int(x.split('/')[0])-1 for x in a[1:]])
V=np.array(V)
def T(p,w):
  global V
  for l in open('t/targets/'+p+'.target'):
    if l[0]=='#' or not l.strip():continue
    i,x,y,z=l.split();V[int(i)]+=w*np.array([float(x),float(y),float(z)])
def B(p,w):
  for s in 'lr':T(p.replace('@',s),w)
T('macrodetails/caucasian-male-young',1);T('macrodetails/universal-male-young-averagemuscle-averageweight',.35);T('macrodetails/universal-male-young-maxmuscle-averageweight',.65)
exec(open(HERE+'/look.py').read())
ey={s:V[sorted({i for f in G[f'joint-{s}-eye'] for i in f})].mean(0) for s in 'lr'}
hel={s:V[sorted({i for f in G.get(f'helper-{s}-eye',[]) for i in f})] for s in 'lr'}
neck=V[sorted({i for f in G['joint-neck'] for i in f})].mean(0) if 'joint-neck' in G else None
hd=V[sorted({i for f in G['joint-head'] for i in f})].mean(0) if 'joint-head' in G else None
print('eye',ey,'r',{s:(np.linalg.norm(h-h.mean(0),axis=1).max(),h.mean(0)) for s,h in hel.items() if len(h)},'neck',neck,'head',hd)
F=[f for f in G['body']]
ycut=hd[1]-1.15
F=[f for f in F if min(V[i][1] for i in f)>ycut and max(abs(V[i][0]) for i in f)<1.6]
# keep the outer skin component only: drop mouth cavity by component size? keep all
def cc(V,F):
  F=[f if len(f)==4 else f for f in F];n=len(V);fp=np.array([V[f].mean(0) for f in F]);E={};
  for k,f in enumerate(F):
    for a,b in zip(f,f[1:]+f[:1]):E.setdefault((min(a,b),max(a,b)),[]).append(k)
  ei={e:n+len(F)+i for i,e in enumerate(E)};ep=[]
  vf=defaultdict(list);ve=defaultdict(list);bd=defaultdict(list)
  for k,f in enumerate(F):
    for a in f:vf[a].append(k)
  for e,fs in E.items():
    m=(V[e[0]]+V[e[1]])/2
    if len(fs)==2:ep.append((V[e[0]]+V[e[1]]+fp[fs[0]]+fp[fs[1]])/4)
    else:
      ep.append(m)
      for a in e:bd[a].append(m)
    for a in e:ve[a].append(m)
  N=V.copy()
  for a in vf:
    if a in bd:N[a]=(V[a]*6+sum(bd[a][:2]))/8 if len(bd[a])>=2 else V[a]
    else:
      n_=len(vf[a]);N[a]=(fp[vf[a]].mean(0)+2*np.mean(ve[a],0)+(n_-3)*V[a])/n_
  NF=[]
  for k,f in enumerate(F):
    L=len(f)
    for i in range(L):
      a,b,c=f[i-1],f[i],f[(i+1)%L];NF.append([ei[(min(a,b),max(a,b))],b,ei[(min(b,c),max(b,c))],n+k])
  return np.vstack([N,fp,np.array(ep)]),NF
used=sorted({i for f in F for i in f});mp={v:i for i,v in enumerate(used)};P=V[used];F=[[mp[i] for i in f] for f in F]
P,F=cc(P,F)
used=sorted({i for f in F for i in f});mp={v:i for i,v in enumerate(used)};P=P[used];F=np.array([[mp[i] for i in f] for f in F])
tri=np.vstack([F[:,[0,1,2]],F[:,[0,2,3]]])
top=P[:,1].max();em=(ey['l']+ey['r'])/2
S=.1*1.02   # dm -> m
C=np.array([0,em[1],em[2]])
Q=(P-C)*S;Q[:,0]*=-1;Q[:,2]*=-1   # face -z, eye line at origin
import trimesh
m=trimesh.Trimesh(Q,tri,process=False);nr=m.vertex_normals.copy()
rng=np.random.default_rng(1);D=rng.normal(size=(72,3));D/=np.linalg.norm(D,axis=1)[:,None];ao=np.zeros(len(Q));w=np.zeros(len(Q))
for d in D:
  c=nr@d;k=np.where(c>.05)[0];hit=m.ray.intersects_any(Q[k]+nr[k]*.0006,np.repeat(d[None],len(k),0));ao[k]+=(~hit)*c[k];w[k]+=c[k]
ao/=np.maximum(w,1e-6)
er=np.mean([np.linalg.norm(h-h.mean(0),axis=1).max() for h in hel.values() if len(h)])*S
ec=[[-(ey[s][0]-0)*S,0,-(ey[s][2]-em[2])*S] for s in 'lr']
print('verts',len(Q),'tris',len(tri),'bbox',Q.min(0),Q.max(0),'eye',ec,er)
json.dump(dict(p=Q.round(5).ravel().tolist(),n=nr.round(3).ravel().tolist(),ao=ao.round(3).tolist(),i=tri.ravel().tolist(),eyes=ec,er=er,chin=float(Q[(np.abs(Q[:,0])<.01)&(Q[:,2]<-.04)][:,1].min())),open(HERE+'/../head.json','w'))
