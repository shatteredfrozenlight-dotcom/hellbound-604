"""Retarget the Universal Animation Library (Quaternius, CC0) to this game's skeletons -> src/moves.json
   python3 tools/moves.py UAL1_Standard.glb UAL2_Standard.glb
Every pose is carried over as each bone's turn away from the library's rest pose, so it fits any of our bodies. Limbs of ours hang
straight down at rest and we face -z; theirs is a T-pose facing +z."""
import sys,json,struct,base64,numpy as np
FPS=30
B=['hips','spine','chest','head','shL','elL','hL','shR','elR','hR','thL','knL','ftL','thR','knR','ftR']
PA=[-1,0,1,2,2,4,5,2,7,8,0,10,11,0,13,14]
SRC=['pelvis','spine_01','spine_03','Head','upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r']
TIP={4:'lowerarm_l',5:'hand_l',7:'lowerarm_r',8:'hand_r',10:'calf_l',11:'foot_l',13:'calf_r',14:'foot_r'}
# name: (file, clip, start, end, loops)
WANT={'idle':(2,'Idle_No_Loop',0,None,1),'swordIdle':(1,'Sword_Idle',0,None,1),'gunIdle':(1,'Pistol_Idle_Loop',0,None,1),'walk':(1,'Walk_Loop',0,None,1),'jog':(1,'Jog_Fwd_Loop',0,None,1),'sprint':(1,'Sprint_Loop',0,None,1),
 'cutA':(2,'Sword_Regular_A',0,None,0),'cutArec':(2,'Sword_Regular_A_Rec',0,None,0),'cutB':(2,'Sword_Regular_B',0,None,0),'cutBrec':(2,'Sword_Regular_B_Rec',0,None,0),'cutC':(2,'Sword_Regular_C',0,None,0),'heavy':(2,'Sword_Heavy_Combo',0,None,0),'chop':(1,'Sword_Attack',0,None,0),'swordDash':(2,'Sword_Dash',0,None,0),
 'leap':(1,'Jump_Start',0,None,0),'land':(1,'Jump_Land',0,None,0),'roll':(1,'Roll',0,None,0),'cast':(1,'Spell_Simple_Shoot',0,None,0),
 'zIdle':(2,'Zombie_Idle_Loop',0,None,1),'zWalk':(2,'Zombie_Walk_Fwd_Loop',0,None,1),'zScratch':(2,'Zombie_Scratch',0,None,0),'hook':(2,'Melee_Hook',0,None,0),'cross':(1,'Punch_Cross',0,None,0),'hitChest':(1,'Hit_Chest',0,None,0),'hitHead':(1,'Hit_Head',0,None,0),'knock':(2,'Hit_Knockback',0,None,0),
 'talk':(1,'Idle_Talking_Loop',0,None,1),'phone':(2,'Idle_TalkingPhone_Loop',0,None,1),'fold':(2,'Idle_FoldArms_Loop',0,None,1)}
def qm(a,b):
    a,b=np.broadcast_arrays(a,b);x,y,z,w=np.moveaxis(a,-1,0);X,Y,Z,W=np.moveaxis(b,-1,0)
    return np.stack([w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z],-1)
qi=lambda q:q*np.array([-1,-1,-1,1.])
def rot(q,v):return qm(qm(q,np.concatenate([np.broadcast_to(v,q.shape[:-1]+(3,)),np.zeros(q.shape[:-1]+(1,))],-1)),qi(q))[...,:3]
def arc(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);q=np.array([*np.cross(a,b),1+a@b]);return q/np.linalg.norm(q)
class Glb:
    def __init__(s,p):
        d=open(p,'rb').read();l=struct.unpack('<I',d[12:16])[0];s.j=json.loads(d[20:20+l]);s.b=d[28+l:];s.N=s.j['nodes'];s.pa={c:i for i,n in enumerate(s.N) for c in n.get('children',[])};s.ix={n['name']:i for i,n in enumerate(s.N)};s.A={a['name']:a for a in s.j['animations']}
        s.order=[];[s.walk(r) for r in s.j['scenes'][0]['nodes']]
    def walk(s,i):s.order.append(i);[s.walk(c) for c in s.N[i].get('children',[])]
    def acc(s,i):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t={5126:np.float32,5122:np.int16,5123:np.uint16}[a['componentType']];n={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]
        assert not v.get('byteStride') or v['byteStride']==n*np.dtype(t).itemsize
        x=np.frombuffer(s.b,t,a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n).astype(float);return x/32767 if t==np.int16 else x
    def pose(s,clip=None,t=np.zeros(1)):
        T={i:np.tile(np.array(n.get('translation',[0,0,0]),float),(len(t),1)) for i,n in enumerate(s.N)};Q={i:np.tile(np.array(n.get('rotation',[0,0,0,1]),float),(len(t),1)) for i,n in enumerate(s.N)}
        if clip:
            a=s.A[clip]
            for c in a['channels']:
                S=a['samplers'][c['sampler']];k=s.acc(S['input'])[:,0];v=s.acc(S['output']);i=c['target']['node'];p=c['target']['path']
                if p=='scale':continue
                j=np.clip(np.searchsorted(k,t,'right')-1,0,max(0,len(k)-2));u=np.clip((t-k[j])/(k[min(1,len(k)-1)]-k[0]+1e-9 if len(k)<2 else k[np.minimum(j+1,len(k)-1)]-k[j]),0,1)[:,None];x,y=v[j],v[np.minimum(j+1,len(v)-1)]
                if p=='rotation':y=np.where((x*y).sum(1,keepdims=True)<0,-y,y);q=x+(y-x)*u;Q[i]=q/np.linalg.norm(q,axis=1,keepdims=True)
                else:T[i]=x+(y-x)*u
        W={},{}
        for i in s.order:
            if i in s.pa:p=s.pa[i];W[0][i]=W[0][p]+rot(W[1][p],T[i]);W[1][i]=qm(W[1][p],Q[i])
            else:W[0][i]=T[i];W[1][i]=Q[i]
        # turn them round to face -z
        Y=np.array([0,1.,0,0]);return{s.N[i]['name']:v*[-1,1,-1] for i,v in W[0].items()},{s.N[i]['name']:qm(Y,v) for i,v in W[1].items()}
G={k:Glb(p) for k,p in zip((1,2),sys.argv[1:3])}
R={k:Glb(p.replace('.glb','_RM.glb')) for k,p in zip((1,2),sys.argv[1:3])}
fig=json.load(open('src/people.json'))['hero'];OP={b[0]:np.array(b[2]) for b in fig['bones']}
out={'bones':B,'fps':FPS,'clips':{}}
for k,g in G.items():
    P0,Q0=g.pose();g.P0,g.Q0=P0,Q0
    down=np.array([0,-1.,0]);g.C=[np.array([0,0,0,1.])]*16
    for i,t in TIP.items():g.C[i]=arc(down,(P0[t]-P0[SRC[i]])[0])
    g.C[6]=g.C[5];g.C[9]=g.C[8];g.leg=(P0['pelvis']-P0['foot_l'])[0,1]
    print(k,'rest: arm',(P0['lowerarm_r']-P0['upperarm_r'])[0].round(2),'leg',(P0['calf_r']-P0['thigh_r'])[0].round(2),'toe',(P0['ball_r']-P0['foot_r'])[0].round(2),'pelvis',P0['pelvis'][0].round(2))
ours=-(OP['thL'][1]+OP['knL'][1]+OP['ftL'][1])
def world(g,P,Q):return[qm(qm(Q[s],qi(g.Q0[s])),g.C[i]) for i,s in enumerate(SRC)]
for name,(f,clip,a,b,loop) in WANT.items():
    g=G[f];an=g.A[clip];end=max(g.acc(s['input'])[-1,0] for s in an['samplers']);b=b or end;n=max(2,round((b-a)*FPS)+1);t=np.linspace(a,b,n);P,Q=g.pose(clip,t);W=world(g,P,Q)
    L=[W[i] if PA[i]<0 else qm(qi(W[PA[i]]),W[i]) for i in range(16)];L=np.stack(L,1)
    for i in range(1,n):L[i]*=np.where((L[i]*L[i-1]).sum(-1,keepdims=True)<0,-1,1)
    k=ours/g.leg;H=(P['pelvis']-g.P0['pelvis'])*k
    # our feet end up where theirs are: fix the hip height so the lower ankle sits at the height it should
    foot=[];their=[]
    for s,(th,kn,ft) in(('l',(10,11,12)),('r',(13,14,15))):
        q=rot(W[0],OP[B[th]])+rot(W[th],OP[B[kn]])+rot(W[kn],OP[B[ft]]);foot.append(q[:,1]);their.append((P['foot_'+s]-g.P0['foot_'+s])[:,1]*k)
    foot=np.stack(foot);their=np.stack(their);low=their.argmin(0);H[:,1]=their[low,range(n)]-(foot[low,range(n)]+ours)
    # how far a foot on the ground travels under the body in one cycle
    st=0
    if loop:r=R[f].pose(clip,np.array([0,b]))[0]['pelvis'];st=np.hypot(*(r[1]-r[0])[[0,2]])*k if clip in R[f].A else 0
    lz=(P['foot_l']-P['foot_r'])[:,2]
    out['clips'][name]=dict(n=n,d=round(float(b-a),3),loop=loop,stride=round(float(st),3),contact=round(float(lz.argmin()/(n-1)),3),q=base64.b64encode((L*32767).round().astype('<i2').tobytes()).decode(),h=base64.b64encode((H*8192).round().astype('<i2').tobytes()).decode())
    print(name,n,'stride',round(float(st),2),'left foot forward at',out['clips'][name]['contact'],'hip',H[:,1].min().round(2),H[:,1].max().round(2))
# how a sword sits in the hand: along the knuckles, edge away from the wrist
g=G[2];P,Q=g.pose('Sword_Regular_A',np.array([.1]));hw=world(g,P,Q)[9][0];y=(P['index_01_r']-P['pinky_01_r'])[0];y/=np.linalg.norm(y);x=(P['middle_01_r']-P['hand_r'])[0];x-=y*(x@y);x/=np.linalg.norm(x);z=np.cross(x,y);hi=qi(hw)
out['grip']=[[round(float(v),4) for v in rot(hi,a)] for a in(x,y,z)];print('grip',out['grip'])
s=json.dumps(out,separators=(',',':'));open('src/moves.json','w').write(s);print(len(s)//1024,'KB')
