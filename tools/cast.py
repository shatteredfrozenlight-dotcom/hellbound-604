"""Who is who. Numbers are MakeHuman's sliders, 0 to 1. Positions are metres: x to the figure's right, y up, z behind."""
import numpy as np,gear as G,beast as B
sm=G.sm
CLAW=[.22,.40,.30,.38,.52];LOOSE=[.25,.35,.38,.42,.5];HOLD=[.75,1.05,1.1,1.1,1.1]
GAUNT={'*cheek/cheek-volume-decr':.9,'*eyes/eye-bag-incr':.7,'*cheek/cheek-bones-incr':.55,'head/head-fat-decr':.6}
MOAN={**GAUNT,'~mouth-open':.42,'~eyebrows-#-inner-up':.4};SNARL={**GAUNT,'~mouth-open':.30,'~mouth-upward-retraction':.75,'~nose-compression':.6,'~eyebrows-#-down':.9}
def hawaii(c,h,P,N,L,K):
  up=P[:,1]>.93;a,b=K.cells(P,11,5);a2,_=K.cells(P,17,9);n=K.fbm(P,60,3,0,2);th=K.sm(.30,.26,a+(n-.5)*.18);mid=K.sm(.10,.07,a);lf=K.sm(.30,.25,a2+(n-.5)*.2);base=np.repeat(K.hx('#c8321e')[None],len(P),0).astype(np.float32);base=K.mix(base,K.hx('#1f7a4a'),lf);base=K.mix(base,K.hx('#f4d9a0'),th);base=K.mix(base,K.hx('#e8902a'),mid);l=(c[:,0]*.3+c[:,1]*.5+c[:,2]*.2);k=np.clip(l/np.maximum(np.median(l[up]) if up.any() else .3,.05),.45,1.5);return np.where(up[:,None],base*k[:,None],c),h
def tie(c,h,P,N,L,K):
  y=P[:,1]-L['J']['shL'][1];w=.017+.017*np.clip(-(y-.02)/.26,0,1);t=(np.abs(P[:,0])<w)&(P[:,2]<0)&(y<.052)&(y>-.22)&(c.max(1)>-1);s=K.sm(.3,.7,np.sin((P[:,0]*.8+P[:,1])*330)*.5+.5);r=K.mix(K.hx('#8a1420')[None].repeat(len(P),0),K.hx('#c8a24a'),s*.55);return np.where(t[:,None],r*(.8+.4*K.fbm(P,200,2,0,1))[:,None],c),h
def bagtex(c,h,P,N,L,K):
  """a bin liner worn as a shirt"""
  n=K.fbm(P,(26,60,26),4,1,71);m=K.fbm(P,60,3,1,72);up=P[:,1]>.90;b=np.repeat(K.hx('#15161a')[None],len(P),0)*(.7+1.0*n)[:,None];b=K.mix(b,np.array([.42,.45,.50],np.float32),K.sm(.86,.95,n)*.55);return np.where(up[:,None],b,c).astype(np.float32),np.where(up,n*.75+m*.2,h).astype(np.float32)
def logo(txt,col):
  def f(c,h,P,N,L,K):
    import cv2;im=np.zeros((64,256),np.uint8);k=1.8*240/cv2.getTextSize(txt,cv2.FONT_HERSHEY_DUPLEX,1.8,5)[0][0];(w,q),_=cv2.getTextSize(txt,cv2.FONT_HERSHEY_DUPLEX,k,4);cv2.putText(im,txt,((256-w)//2,(64+q)//2),cv2.FONT_HERSHEY_DUPLEX,k,255,4,cv2.LINE_AA);y=L['J']['shL'][1]-.10;ok=(P[:,2]<-.02)&(np.abs(P[:,1]-y)<.030)&(np.abs(P[:,0])<.108);u=((-P[:,0]/.216)+.5)*255;v=(.5-(P[:,1]-y)/.060)*63;a=im[v.clip(0,63).astype(int),u.clip(0,255).astype(int)]/255.;return K.mix(c,K.hx(col),np.where(ok,a,0).astype(np.float32)),h
  return f
def plain(tint,gain=2.2,sat=0,**k):return dict(tint=tint,gain=gain,sat=sat,**k)
def jacket(c,h,P,N,L,K):
  """a fitted field jacket: yoke, zip, seams, creases at the elbows. Baked pale; the coat colour is multiplied in at run time"""
  J=L['J'];ys=J['shL'][1];y=P[:,1];x=P[:,0];ax=np.abs(x);l=(c[:,0]*.35+c[:,1]*.5+c[:,2]*.15);l=l/np.maximum(np.median(l),.02);b=(.74*np.clip(l,.55,1.5)**.7);fo=K.fbm(P,(15,40,15),4,1,31);fi=K.fbm(P,(34,90,34),4,1,32)
  arm=ax>.235;el=np.minimum(np.linalg.norm(P-J['elL'],axis=1),np.linalg.norm(P-J['elR'],axis=1));k=K.sm(.16,.03,el);dr=L.get('draped');h=np.full(len(P),.5,np.float32)+(fi-.62)*.05 if dr else .5+(fo-.62)*.55*(.45+k)+(fi-.62)*.25;b=b if dr else b*(1-.32*K.sm(.70,.95,fo)*(.4+k))
  def seam(d,w=.0016):return K.sm(w*2.2,w*.6,np.abs(d))
  yk=ys-.045-.03*np.clip(ax/.15,0,1);sm_=np.maximum.reduce([seam(y-yk)*(~arm),seam(ax-.128+.10*np.clip((ys-.05-y),0,.4)*.35)*(~arm)*(y<yk),seam(np.hypot(y-ys-.005,ax-.175)-.075)*(P[:,2]<9)]);h=h-sm_*.35;b=b*(1-sm_*.5);dd=np.minimum(np.abs(np.abs(y-yk)-.005),9);dt=((K.sm(.0012,.0005,dd))*(~arm)*(np.sin(x*1400)>-.2));b=b+dt*.35
  z=(ax<.0045)&(P[:,2]<0);zt=z&(np.sin(y*1300)>0);fl=(ax<.016)&(P[:,2]<0);b=np.where(fl,b*.72,b);h=np.where(fl&~z,h+.14,h);b=np.where(zt,1.5,np.where(z,.35,b))
  for s in(-1,1):# chest pockets and cuffs
    px=np.abs(x-s*.088);q=np.maximum(px-.043,np.abs(y-(ys-.165))-.045);e=seam(q,.0014)*(P[:,2]<0)*(~arm);b=b*(1-e*.5);h=h-e*.3
  cf=np.minimum(np.linalg.norm(P-J['hL'],axis=1),np.linalg.norm(P-J['hR'],axis=1));e=seam(cf-.055);b=b*(1-e*.5);w=K.sm(.72,.92,K.fbm(P,46,4,0,33));b=b*(1+w*.32);r=b[:,None]*np.array([1.,1.,1.],np.float32);lo=np.zeros(len(P),bool);return r.astype(np.float32),h.astype(np.float32)
def fatigues(c,h,P,N,L,K):
  l=(c[:,0]*.35+c[:,1]*.5+c[:,2]*.15);l=l/np.maximum(np.median(l),.02);J=L['J'];kn=np.minimum(np.linalg.norm(P-J['knL'],axis=1),np.linalg.norm(P-J['knR'],axis=1));fo=K.fbm(P,(18,34,18),4,1,41);k=K.sm(.24,.08,kn)+K.sm(.42,.27,P[:,1]);b=np.clip(l,.5,1.7)**.75*(1-.30*K.sm(.70,.94,fo)*(.4+k));h=h+(fo-.62)*.6*(.4+k);w=K.sm(.6,.85,K.fbm(P,30,4,0,43));return (K.hx('#24272c')*(b*(1+w*.35))[:,None]*1.15).astype(np.float32),h.astype(np.float32)
def herosuit(c,h,P,N,L,K):
  a,ha=jacket(c,h,P,N,L,K);b,hb=fatigues(c,h,P,N,L,K);lo=L['low_']>.5
  # what makes it a jacket and not a shirt: raised shoulder and sleeve panels, two rows of rivets, scuffed edges
  J=L['J'];ys=J['shL'][1];y=P[:,1];ax=np.abs(P[:,0])
  for S in('L','R'):
    s,e,w=J['sh'+S],J['el'+S],J['h'+S];u=(e-s)/np.linalg.norm(e-s);t=(P-s)@u/np.linalg.norm(e-s);v=(w-e)/np.linalg.norm(w-e);t2=(P-e)@v/np.linalg.norm(w-e);near=np.linalg.norm(P-s-np.clip(t,0,1)[:,None]*(e-s),axis=1)<.12;near2=(np.linalg.norm(P-e-np.clip(t2,0,1)[:,None]*(w-e),axis=1)<.09)&(t2>.05)
    for tt,nn,q in((t,near,(.16,.74)),(t2,near2,(.14,.80))):
      d=np.minimum(np.abs(tt-q[0]),np.abs(tt-q[1]))*.27;k=nn&(ax>.17);inn=k&(tt>q[0])&(tt<q[1]);ha=np.where(inn,ha+.10,ha);sm2=K.sm(.0040,.0012,d)*k;ha=ha-sm2*.42;a=a*(1-sm2*.55)[:,None]
      ang=np.arctan2(P[:,2]-s[2],P[:,1]-(s[1]+(e[1]-s[1])*np.clip(t,0,1)));rv=np.hypot((np.minimum(np.abs(tt-q[0]-.05),np.abs(tt-q[1]+.05))*.27),((ang*7/np.pi+.5)%1-.5)*.026);r=K.sm(.0036,.0022,rv)*k;ha=ha+r*.5;a=a*(1+r*1.1)[:,None]
  ed=K.sm(.62,.80,K.fbm(P,38,5,0,61))*K.sm(.35,.6,K.fbm(P,9,3,0,62));a=a*(1+.45*ed)[:,None]
  # a grey shirt shows in the open neck; the trousers are a different cloth altogether
  nk=(P[:,2]<L['J']['head'][2]+.02)&(~lo)&(y>ys-.060+ax*1.05)&(ax<.085);a=np.where(nk[:,None],np.array([2.6,2.45,2.3],np.float32)*(.80+.35*K.fbm(P,(220,40,220),2,0,71))[:,None],a);ha=np.where(nk,.42+.10*K.fbm(P,(260,60,260),2,0,72),ha)
  dg=K.fbm(P,(9,13,9),4,0,73);b=b*np.array([1.75,1.66,1.42],np.float32);b=K.mix(b,b*np.array([.62,.63,.66],np.float32),K.sm(.52,.56,dg)*.75);b=K.mix(b,b*np.array([1.30,1.28,1.20],np.float32),K.sm(.60,.63,K.fbm(P,(11,16,11),4,0,74))*.6);return np.where(lo[:,None],b,a),np.where(lo,hb,ha)
def glove(c,h,P,N,ao,L,K,o):
  d=np.linalg.norm(P[:,None]-L['tips'][None],axis=2);t=d.min(1);g=K.sm(.0265,.0285,t);n=K.fbm(P,80,4,1,51);b=K.hx('#1a1b1e')*(.8+.6*n)[:,None];e=K.sm(.0045,.0,np.abs(t-.0290));b=K.mix(b,np.array([.03,.03,.03],np.float32),e*.8);ed=K.sm(.6,.85,K.fbm(P,60,3,0,52));b=K.mix(b,b*1.8,ed*.4);return K.mix(c,b.astype(np.float32),g),np.where(g>.5,.62+(n-.6)*.3,h)
def bearsuit(c,h,P,N,L,K):
  """a heavy combat shirt in the coat's colour over dark winter trousers with sewn-in knees"""
  a,ha=fieldsleeve(c,h,P,N,L,K);b,hb=fatigues(c,h,P,N,L,K);J=L['J'];lo=L['low_']>.5;l=np.clip(b.mean(1)/np.maximum(np.median(b.mean(1)),.01),.97,1.04);n=K.fbm(P,26,4,1,91);kn=np.minimum(np.linalg.norm((P-J['knL'])*[1,.62,1],axis=1),np.linalg.norm((P-J['knR'])*[1,.62,1],axis=1));tw=np.sin(P[:,0]*2300+P[:,1]*2300)*.5+.5;q=K.hx('#2f302c')*(l*(.84+.28*n)*(.97+.05*tw))[:,None];p_=K.sm(.108,.104,kn);q=q*(1-.38*p_)[:,None];e=np.exp(-((kn-.106)/.0016)**2);q=q*(1-.5*e)[:,None];mud=K.sm(.42,.10,P[:,1]-L['J']['ftL'][1])*K.sm(.42,.72,K.fbm(P,16,4,0,92));q=K.mix(q,K.hx('#6b5a45')*(.6+.6*n)[:,None],mud*.55);return np.where(lo[:,None],q,a).astype(np.float32),np.where(lo,hb*.30+.35+(K.fbm(P,(13,24,13),3,1,93)-.6)*.34+.10*p_-.2*e,ha).astype(np.float32)
def fieldsleeve(c,h,P,N,L,K):
  """a combat shirt's sleeve: rip-stop cloth in the coat's colour, a doubled seam along it, a reinforced elbow"""
  a,ha=herosuit(c,h,P,N,L,K);l=lum_(a);l=np.clip(l/np.maximum(np.median(l),.02),.6,1.35);J=L['J'];n=K.fbm(P,42,4,1,81);tw=np.sin(P[:,0]*2600+P[:,1]*2600)*.5+.5;g=np.maximum((np.sin(P[:,1]*2*np.pi/.0062)>.93),(np.sin((P[:,0]+P[:,2])*2*np.pi/.0062)>.93)).astype(np.float32);b=.43*l**.6*(.74+.42*n)*(.90+.14*tw)*(1+.16*g);e=np.minimum(np.linalg.norm(P-J['elL'],axis=1),np.linalg.norm(P-J['elR'],axis=1));p_=K.sm(.088,.085,e);b=b*(1-.28*p_);q=np.exp(-((e-.086)/.0012)**2);b=b*(1-.5*q);w=K.sm(.60,.84,K.fbm(P,30,4,0,82));b=b*(1+.35*w);return np.repeat(b[:,None],3,1).astype(np.float32),(.5+.045*(tw-.5)+.05*g+.08*p_-.25*q+(K.fbm(P,(26,60,26),3,1,83)-.6)*.42).astype(np.float32)
def tacglove(c,h,P,N,ao,L,K,o):
  """whole-hand shooting gloves: knit back, grained leather palm and fingertips, moulded guards on the fingers, stitched seams"""
  n=len(P);best=np.full(n,9.);S=np.zeros(n);T=np.ones(n);sd=np.zeros(n);fi=np.zeros(n,int);jd=np.full(n,9.)
  for i,(j,ax,bk) in enumerate(L['fing']):
    a=0
    for k in range(3):
      p,q=j[k],j[k+1];l=np.linalg.norm(q-p);u=(q-p)/l;b=bk-u*(bk@u);b/=np.linalg.norm(b);t=((P-p)@u).clip(0 if k else -.004,l+.012*(k==2));d=np.linalg.norm(P-p-t[:,None]*u,axis=1);m=d<best;best=np.where(m,d,best);S=np.where(m,a+t,S);sd=np.where(m,N@b,sd);fi=np.where(m,i,fi);T=np.where(m,t/l,T);e=np.abs(a+t-a);jd=np.where(m,np.where(k>0,t,9.),jd);jd=np.where(m,np.minimum(jd,np.where(k<2,l-t,9.)),jd);a+=l
  tot=np.array([sum(np.linalg.norm(j[k+1]-j[k]) for k in range(3)) for j,_,_ in L['fing']])[fi];on=K.sm(.017,.0145,best)*K.sm(.004,.010,S);thumb=fi%5==0
  # which side is the palm: it looks the way the fingers' insides do
  bk=np.stack([f[2] for f in L['fing']]);B_=np.where((P[:,0]>0)[:,None],bk[6:10].mean(0),bk[1:5].mean(0)) if np.mean([f[0][0][0] for f in L['fing'][5:]])>0 else np.where((P[:,0]>0)[:,None],bk[1:5].mean(0),bk[6:10].mean(0));back=(N*B_).sum(1);bs=np.where(on>.5,sd,back)
  n1=K.fbm(P,70,4,1,51);n2=K.fbm(P,330,3,0,52);kn=np.sin(P[:,0]*3600)*np.sin(P[:,1]*3600+P[:,2]*3600);knit=K.hx('#363a3d')*(.74+.30*n1+.16*kn)[:,None];lea=K.hx('#242220')*(.66+.55*n1+.28*n2)[:,None];w=K.sm(-.10,.02,bs);col=K.mix(lea,knit,w);H=np.where(w>.5,.55+.035*kn,.50+(n2-.5)*.20)
  # the seam where knit meets leather, and its thread
  s_=np.exp(-((bs+.04)/.055)**2);th=(np.abs(bs+.04-.13)<.05)&(np.sin(S*2600+P[:,1]*900)>-.2);col=col*(1-s_*.55)[:,None];H=H-s_*.25;col=np.where(th[:,None],K.hx('#77756b')*(.8+.4*n2)[:,None],col);H=np.where(th,H+.12,H)
  # folds across each joint, front and back
  f=np.sin(S*2*np.pi/.0026)*K.sm(.0085,.002,jd)*on;H=H+f*.20*K.sm(.1,.5,np.abs(sd));col=col*(1-.24*np.clip(-f,0,1))[:,None]
  # moulded guards on the first two bones, leather caps on the tips
  g=on*K.sm(.40,.50,sd)*K.sm(.0060,.0076,jd)*(S<tot-.030)*(S>.012)*(~thumb);rib=(np.sin(S*2*np.pi/.0056)>.62);col=K.mix(col,K.hx('#1d2022')*(.85+.5*n1)[:,None],g);H=np.where(g>.5,.86-.22*rib,H);e=np.exp(-((g-.5)/.32)**2)*(g>.02);col=col*(1-.45*e)[:,None]
  tp=on*K.sm(.0245,.0225,tot-S)*K.sm(.62,.40,sd);col=K.mix(col,lea*1.30,tp);H=np.where(tp>.5,.60+(n2-.5)*.18,H);q=np.exp(-((tot-S-.0238)/.0009)**2)*on;col=col*(1-.6*q)[:,None];H=H-.25*q
  ed=K.sm(.60,.84,K.fbm(P,46,4,0,53))*(1-.5*w);col=K.mix(col,col*1.7+.012,ed*.45);dt=K.sm(.55,.80,K.fbm(P,24,4,0,54));col=K.mix(col,col*.6+np.array([.075,.062,.045],np.float32)*.6,dt*.45);col=col*(.45+.55*ao)[:,None];return col.astype(np.float32).clip(0,1),H.astype(np.float32)
def rowansuit(c,h,P,N,L,K):
  """a close crimson bodice and sleeves, baked pale and dyed in the game, over brown riding leggings"""
  J=L['J'];lo=L['low_']>.5;y=P[:,1];x=P[:,0];n=K.fbm(P,30,4,0,281);n2=K.fbm(P,250,2,0,282);tw=np.sin(x*2400+y*2400)*.5+.5;ax=np.abs(x);arm=ax>abs(J['shL'][0])+.01
  # folds drawn toward the crossing of the wrap
  k=np.arctan2(y-J['spine'][1]-.02,ax+.05);fo=K.fbm(np.stack([k*7,np.hypot(ax,y-J['spine'][1])*3,P[:,2]*4],1),1.,3,0,283);fa=K.fbm(P,(20,46,20),3,1,284);b=np.where(arm,.50*(.80+.34*n)*(1-.20*K.sm(.70,.95,fa)),.50*(.66+.60*fo))*(.95+.08*tw)*(.92+.16*n2);H=np.where(arm,.5+(fa-.6)*.35,.5+(fo-.5)*.55)+.03*(tw-.5)
  kn=np.minimum(np.linalg.norm((P-J['knL'])*[1,.62,1],axis=1),np.linalg.norm((P-J['knR'])*[1,.62,1],axis=1));p_=K.sm(.106,.102,kn);q=K.hx('#3b2a1e')*((.72+.50*n)*(.93+.12*n2)*(1-.22*p_))[:,None];e=np.exp(-((kn-.104)/.0016)**2);q=q*(1-.5*e)[:,None];se=np.exp(-((P[:,2]-J['knL'][2]-.004)/.0022)**2)*(ax>.10);q=q*(1-.45*se)[:,None];hb=.45+(K.fbm(P,(16,30,16),3,1,285)-.6)*.4+.12*p_-.2*e-.2*se;return np.where(lo[:,None],q,np.repeat(b[:,None],3,1)).astype(np.float32),np.where(lo,hb,H).astype(np.float32)
JEANS=dict(mul=(1,1,1));BLK=plain('#23252a',2.0);HL='*'
def parka(c,h,P,N,L,K):
  """the living wear their own colours: baked as pale cloth, and tinted in the game"""
  l=lum_(c);lo=L['low_']>.5;out=np.empty(len(P),np.float32)
  for m in(lo,~lo):
    if m.any():out[m]=np.clip(l[m]/max(np.median(l[m]),.02),.40,1.7)**.8*.62
  return np.repeat(out[:,None],3,1).astype(np.float32),h
def softshell(c,h,P,N,L,K):
  a,ha=jacket(c,h,P,N,L,K);b,hb=parka(c,h,P,N,L,K);lo=L['low_']>.5;a=.62*a+.38*np.median(a[~lo],0);return np.where(lo[:,None],b,a).astype(np.float32),np.where(lo,h,ha)
lum_=lambda c:c[:,0]*.35+c[:,1]*.5+c[:,2]*.15
CAST={
 # you
 'hero':dict(dead=0,age=.56,mus=.88,wt=.60,ht=.66,ideal=.8,t={'chin/chin-width-incr':.55,'chin/chin-prominent-incr':.30,'chin/chin-bones-incr':.35,'*cheek/cheek-bones-incr':.45,'*cheek/cheek-volume-decr':.25,'head/head-rectangular':.30,'~eyebrows-#-down':.42,'~eye-#-slit':.24,'asym/asym-brown-1-l':.45,'asym/asym-eye-3-r':.35,'asym/asym-mouth-1-l':.30,'asym/asym-nose-2-r':.45,'asym/asym-jaw-2-l':.30,'*eyes/eye-bag-incr':.35,'nose/nose-hump-incr':.25,'nose/nose-scale-horiz-incr':.25,'neck/neck-scale-horiz-incr':.45,'neck/neck-scale-depth-incr':.25,'torso/torso-vshape-incr':.55,'torso/torso-scale-horiz-incr':.30,'torso/torso-muscle-dorsi-incr':.35,'armslegs/upperlegs-height-incr':.35,'armslegs/lowerlegs-height-incr':.30,'*armslegs/upperarm-shoulder-muscle-incr':.35,'*armslegs/upperleg-muscle-incr':.65,'*armslegs/upperleg-scale-horiz-incr':.45,'*armslegs/lowerleg-muscle-incr':.55},skin='middleage_caucasian_male',atlas=3072,hsize=2048,q=86,near=50300,far=0,rays=56,
  wear=[dict(n='male_casualsuit02',puff=.004,extra=.046,hold=.07,tuck=.225,lowtop=1.42,paint=lambda c,h,P,N,L,K:bearsuit(c,h,P,N,L,K),lowslot=0,rough=.86,size=(500,500)),dict(n='shoes03',size=(60,60))],hairline=0,brow='eyebrow004',lash='eyelashes02',eyes='lightblue_eye.png',curl=[.55,1.05,1.1,1.1,1.1],seed=5,hemkeep=.018,ragged=0,hairc='#ffffff',hairg=2.9,browc='#3a2a1e',scalp=.85,stubble=(.20,.15,.11),scar=1,lived=1.,lodw=dict(cloth=2.6,lock=1.25),eyesz=(150,150),iris2=('#26343f','#6d8796','#8c7a56'),glove=lambda *a:tacglove(*a),sz=dict(head=(430,580),hand=(330,170),torso=(80,80)),
  extra=[G.vest('#2b2f2e',trimc=None),G.belt('#1f1a16',y=.070,w=.026),G.cargo('#23262a'),G.kneepads('#1d2023'),G.boots('#211d1a'),G.knuckles(),G.wrist(),G.bracer(),G.pelt(),G.pendant(),G.brows(),G.beard(),G.mane()]),
 # the folded: jacket, hoodie, camisole, bare chest
 'zA':dict(age=.60,mus=.40,wt=.24,ht=.56,jawbone=1,t={**MOAN,'~mouth-open':.24,'~nose-compression':.4},skin='middleage_caucasian_male',wear=[dict(n='male_casualsuit05',mul=(1.75,1.7,1.5),split=(dict(mul=(1.1,1.1,1.1)))),dict(n='shoes02',mul=(1.3,1.3,1.3))],hair='short01',hairc='#8f8478',hairg=1.5,browc='#3a2c24',brow='eyebrow004',curl=CLAW,seed=3,rot=.40,blood=.75,rip=.34,hemkeep=.07,rips=[(-.11,.52,-.07,.10),(.13,1.27,-.08,.10),(.10,.95,-.10,.07)],extra=[G.tousle(260,.036,7)]),
 'zB':dict(age=.42,mus=.38,wt=.20,ht=.60,t={**SNARL,'~mouth-open':.14},skin='young_caucasian_male',wear=[dict(n='male_casualsuit02',tint='#80672f',gain=2.7,split=(plain('#4a4d55',2.2))),'shoes06'],brow='eyebrow002',curl=CLAW,seed=11,rot=.34,blood=.6,rip=.40,hemkeep=.07,extra=[G.beanie('#2c4a3a','#23392e')],rips=[(.11,.50,-.07,.11),(-.12,1.22,-.09,.09)]),
 'zC':dict(g=0,age=.50,mus=.35,wt=.18,ht=.52,t={**MOAN,'~mouth-open':.55},skin='middleage_caucasian_female',wear=[dict(n='female_casualsuit01',tint='#b9b2a4',gain=2.6,split=(dict(mul=(.72,.72,.80)))),dict(n='shoes05',mul=(.8,.75,.7))],hair='long01',brow='eyebrow009',lash='eyelashes02',curl=CLAW,seed=19,rot=.42,blood=.85,rip=.32,hemkeep=.09,hairc='#8a6a48',hairg=2.6,rips=[(-.10,.50,-.06,.10),(.06,1.12,-.10,.08)],extra=[G.locks(84,.16,5)]),
 'zD':dict(age=.56,mus=.55,wt=.16,ht=.62,t={**SNARL,'~mouth-open':.6},skin='middleage_african_male',pal=('#8b8a7c','#96897a','#74808a'),wear=[dict(n='male_casualsuit04',below=.985,mul=(.62,.60,.62)),dict(n='shoes02')],curl=CLAW,seed=27,rot=.50,blood=1.0,rip=.42,hemkeep=.07,rays=40,sz=dict(torso=(430,470)),rips=[(-.10,.52,-.07,.12),(.10,.30,-.05,.10)],holes=[(.075,1.24,-.12,.060),(-.06,1.10,-.11,.050),(.15,1.36,-.02,.045)]),
 # office dead
 'wA':dict(age=.55,mus=.45,wt=.42,ht=.56,jawbone=-1,t={**GAUNT,'~mouth-open':.10},skin='middleage_asian_male',wear=[dict(n='male_elegantsuit01',gain=1.0,mul=(1.55,1.6,1.75)),'shoes03'],hair='short04',hairc='#857c74',hairg=1.7,browc='#2c2420',brow='eyebrow006',curl=LOOSE,seed=33,rot=.33,blood=.9,rip=.24,hemkeep=.05,ragged=.02,rips=[(-.17,1.28,.0,.08)],extra=[G.tousle(260,.028,9)]),
 'wB':dict(g=0,age=.55,mus=.40,wt=.36,ht=.55,t={**GAUNT,'~mouth-open':.34},skin='middleage_caucasian_female',wear=[dict(n='female_elegantsuit01',mul=(1.5,1.5,1.6)),'shoes03'],hair='bob02',brow='eyebrow010',lash='eyelashes02',curl=LOOSE,seed=41,rot=.35,blood=.8,rip=.28,hemkeep=.07,ragged=.03,sz=dict(torso=(330,360)),hairc='#6b4630',hairg=1.5,extra=[G.locks(60,.10,6)]),
 # badges
 'cop':dict(age=.52,mus=.62,wt=.55,ht=.62,t={**SNARL,'head/head-fat-decr':.2,'~mouth-open':.12},skin='middleage_caucasian_male',wear=[dict(n='male_casualsuit01',tint='#3b4354',gain=2.3,split=(plain('#282c36',2.5))),'shoes03'],brow='eyebrow004',curl=CLAW,seed=47,rot=.32,blood=.8,rip=.22,hemkeep=.05,ragged=.02,near=14000,extra=[G.vest('#1c222c',label={-1:('POLICE',.200,.19),1:('POLICE',.235,.25)}),G.belt(),G.policecap()]),
 'pol':dict(age=.86,mus=.42,wt=.66,ht=.54,t={'~mouth-open':.30,'~mouth-corner-puller':.7,'*eyes/eye-bag-incr':.8,'neck/neck-double-incr':.6},skin='old_caucasian_male',wear=[dict(n='male_elegantsuit01',mul=(1.35,1.50,1.95),paint=tie),'shoes04'],hair='short03',brow='eyebrow004',curl=LOOSE,seed=55,rot=.32,blood=.85,rip=.20,hemkeep=.05,ragged=.02,hairc='#c9c6bf',hairg=3.4,browg=2.2,extra=[G.tousle(260,.026,11),G.chain()]),
 # one special for each city
 'spL':dict(age=.60,mus=.40,wt=.62,ht=.50,t={**MOAN,'head/head-fat-decr':0},skin='middleage_asian_male',wear=[dict(n='male_casualsuit04',paint=hawaii,split=(plain('#c9b48a',2.3))),dict(n='shoes05')],hair='short02',brow='eyebrow004',curl=HOLD,seed=61,rot=.32,blood=.55,rip=.16,hemkeep=.09,ragged=.02,sz=dict(torso=(330,360)),extra=[G.tousle(260,.032,13),G.pillow('#5a6f9c'),G.shades('#1a1b1e','#101318')]),
 'spM':dict(g=.0,age=.5,mus=.5,wt=.34,ht=.66,t={'head/head-oval':.5},skin='young_caucasian_female',dummy=1,wear=[dict(n='male_elegantsuit01',mul=(4.4,.62,.70)),'shoes03'],curl=[.08,.12,.14,.16,.2],seed=67,rot=0,blood=.35,rip=.10,dirt=.45,hemkeep=.03,ragged=.0,gob=.0,hands=.9,hairc='#e8dcc0',hairg=1.4,iris='#ff3a22',pupil=1),
 'spS':dict(age=.58,mus=.30,wt=1.0,ht=.50,t={'~mouth-open':.45,'neck/neck-double-incr':1.0,'head/head-fat-incr':.8,'stomach/stomach-tone-decr':.8,'stomach/stomach-pregnant-incr':.75,'*eyes/eye-bag-incr':.9},skin='middleage_caucasian_male',pal=('#a3a65c','#8f9a4e','#77884a'),wear=[dict(n='male_casualsuit02',rough=.30,hold=.09,puff=.012,pufffrom=.95,paint=bagtex,split=(plain('#4d4a38',2.2))),dict(n='shoes02')],hair='short01',brow='eyebrow004',curl=CLAW,seed=73,rot=.42,blood=.35,rip=.26,hemkeep=.09,boils=1.0,ragged=.05,rips=[(.0,1.12,-.20,.16),(-.18,1.30,-.02,.09)]),
 'spF':dict(age=.50,mus=.60,wt=.45,ht=.62,t=MOAN,skin='young_caucasian_male',pal=('#8fa3b4','#a5b0b8','#7690a8'),wear=[dict(n='male_casualsuit05',puff=.013,pufffrom=.80,tint='#d8542a',gain=2.9,split=(plain('#2f3a4e',2.4,puff=.01))),dict(n='shoes03')],brow='eyebrow004',curl=HOLD,seed=79,rot=.30,blood=.45,rip=.16,dirt=.3,hemkeep=.04,ragged=.02,frost=.9,extra=[G.beanie('#e8e4da','#c23a2a',.01),G.goggles('#22262e','#e08a2a')]),
 # the living, for now
 'iA':dict(dead=0,age=.38,mus=.45,wt=.40,ht=.58,t={'~mouth-corner-puller':.9,'~mouth-open':.12,'~eyebrows-#-up':.6},skin='young_caucasian_male',wear=[dict(n='male_casualsuit02',tint='#f07a1c',gain=2.7,paint=logo('SUBSCRIBE','#fff4e2'),split=(plain('#d9d2c2',2.0))),'shoes05'],hair='short02',brow='eyebrow004',lash='eyelashes02',curlL=[.2,.3,.3,.35,.4],curlR=HOLD,seed=83,hemkeep=.05,ragged=0,hairc='#7a5230',hairg=2.6,stubble=(.30,.20,.14),extra=[G.tousle(150,.032,15),G.bucket('#1fb5a6','#f6f2ea'),G.shades('#f4f1ea','#14161c')]),
 'iB':dict(dead=0,g=0,age=.36,mus=.55,wt=.34,ht=.56,t={'~mouth-corner-puller':1.0,'~mouth-open':.10,'~eyebrows-#-up':.8,'*cheek/cheek-bones-incr':.4},skin='young_caucasian_female',wear=[dict(n='female_sportsuit01',split=(plain('#23242c',2.6)),tint='#f0489a',gain=2.9),dict(n='shoes05')],hair='long01',brow='eyebrow009',lash='eyelashes02',curlL=[.2,.2,.25,.3,.4],curlR=HOLD,seed=89,hemkeep=.05,ragged=0,hairc='#e2b468',hairg=3.2,tone=(1.02,.96,.93),sz=dict(torso=(420,460)),extra=[G.locks(60,.17,8,.0034),G.shades('#fff6ee','#3a1430',.015,.012)]),
}

# people with somewhere to be: no wounds, no costume, tinted in the game (src/story.js)
CAST['cvA']=dict(dead=0,age=.50,mus=.48,wt=.44,ht=.57,t={'~eyebrows-#-inner-up':.35,'*eyes/eye-bag-incr':.35,'chin/chin-width-incr':.25},skin='young_caucasian_male',wear=[dict(n='male_casualsuit05',paint=parka,rough=.80),dict(n='shoes03',mul=(.8,.75,.7))],hair='short02',scalp=.35,hairline=0,brow='eyebrow004',eyes='brown_eye.png',curl=LOOSE,seed=127,hemkeep=.04,ragged=0,hairc='#d8d4cc',hairg=2.6,browc='#5a463a',stubble=(.30,.23,.18),sz=dict(head=(430,560)),extra=[G.tousle(420,.042,21,lie=.22)],near=11500,far=2200)
CAST['cvB']=dict(dead=0,g=0,age=.46,mus=.42,wt=.40,ht=.53,t={'~eyebrows-#-inner-up':.35,'*cheek/cheek-bones-incr':.25},skin='young_caucasian_female',wear=[dict(n='male_casualsuit02',paint=softshell,rough=.70,hold=.07,extra=.040),dict(n='shoes03',mul=(.8,.75,.7))],hair='ponytail01',scalp=.25,hairline=0,brow='eyebrow009',lash='eyelashes02',eyes='brown_eye.png',curl=LOOSE,seed=131,hemkeep=.04,ragged=0,hairc='#d8d4cc',hairg=2.6,browc='#7a6450',tone=(1.02,.96,.93),sz=dict(head=(430,560)),near=11500,far=2200)

# Rowan: the other one who stopped walking past
CAST['rowan']=dict(dead=0,g=0,age=.53,mus=.62,wt=.44,ht=.60,ideal=.75,t={'~mouth-corner-puller':.28,'~eyebrows-#-up':.24,'*cheek/cheek-bones-incr':.40,'head/head-oval':.60,'head/head-fat-decr':.35,'*cheek/cheek-volume-decr':.25,'head/head-invertedtriangular':.35,'chin/chin-width-decr':.80,'chin/chin-jaw-drop-decr':.25,'nose/nose-scale-horiz-decr':.65,'nose/nose-point-width-decr':.55,'nose/nose-nostrils-width-decr':.30,'nose/nose-width3-decr':.30,'*eyes/eye-scale-incr':.60,'mouth/mouth-upperlip-volume-incr':.60,'mouth/mouth-lowerlip-volume-incr':.50,'asym/asym-brown-1-l':.12,'asym/asym-mouth-1-l':.10,'*armslegs/upperarm-shoulder-muscle-incr':.20,'*armslegs/upperleg-muscle-incr':.30},skin='young_caucasian_female',atlas=2048,hsize=2048,q=86,near=50000,far=0,rays=48,
  wear=[dict(n='male_casualsuit02',puff=.001,extra=.026,hold=.10,tuck=.225,lowtop=1.42,paint=rowansuit,lowslot=0,rough=.74,size=(430,430)),dict(n='shoes03',size=(50,50))],hairline=0,brow='eyebrow009',lash='eyelashes02',eyes='green_eye.png',curl=[.55,1.05,1.1,1.1,1.1],seed=151,hemkeep=.018,ragged=0,hairc='#ffffff',hairg=2.9,browc='#7a4528',softbrow=.80,blush=.25,scalp=.80,lived=.30,lip=.80,tone=(1.03,.97,.94),lodw=dict(cloth=2.0,lock=1.25),eyesz=(120,120),iris2=('#2c3a35','#80958a','#8f8a66'),glove=lambda *a:glove(*a),sz=dict(head=(400,540),hand=(240,120),torso=(70,70)),
  extra=[G._sleeves(.30),G.wrapbands(),G.skirt(),G.goldbelt(),G.boots('#2e2017',top=.26),G.goldcuff(),G.wrist('#2b2018'),G.armring(at=.30),G.mantle(),G.bib(),G.brows(330,12,(330,120),.046,.78,.12,'#8a5232'),G.crownhair(),G.waves(),G.plaits()])

# what you see of yourself in first person
_OLD=dict(
dead=0,age=.40,mus=.70,wt=.34,ht=.64,ideal=.9,t={'chin/chin-width-incr':.45,'chin/chin-prominent-incr':.35,'chin/chin-bones-incr':.45,'*cheek/cheek-bones-incr':.5,'*cheek/cheek-volume-decr':.35,'head/head-rectangular':.35,'head/head-fat-decr':.35,'~eyebrows-#-down':.55,'~eye-#-slit':.18,'mouth/mouth-scale-horiz-incr':.15,'neck/neck-scale-horiz-decr':.30,'neck/neck-scale-vert-incr':.25,'torso/torso-vshape-incr':.35,'torso/torso-scale-horiz-decr':.30,'torso/torso-scale-depth-decr':.25,'hip/hip-scale-horiz-decr':.25,'armslegs/upperlegs-height-incr':.45,'armslegs/lowerlegs-height-incr':.40,'*armslegs/upperarm-shoulder-muscle-decr':.35,'*armslegs/upperarm-fat-decr':.4},skin='young_caucasian_male',atlas=2048,hsize=2048,q=86,near=38000,far=0,rays=56,
  wear=[dict(n='male_casualsuit02',puff=.003,extra=.042,hold=.07,tuck=.225,lowtop=1.42,paint=lambda c,h,P,N,L,K:herosuit(c,h,P,N,L,K),lowslot=0,rough=.50,size=(520,520)),dict(n='shoes03',size=(60,60))],hair='short02',hairrough=.78,hairsz=(420,420),brow='eyebrow004',lash='eyelashes02',eyes='lightblue_eye.png',curl=[.55,1.05,1.1,1.1,1.1],seed=5,hemkeep=.04,ragged=0,hairc='#ffffff',hairg=2.9,browc='#4a3626',stubble=(.30,.22,.17),glove=glove,sz=dict(head=(380,520),hand=(330,170),torso=(110,110)),
  extra=[G.collar('#f4f4f4'),G.harness('#2a1e16','#a5acb2'),G.belt('#241a13',y=.075,w=.024),G.cargo(),G.kneepads(),G.boots(),G.knuckles(),G.cuffs(),G.tousle(1300,.050,lie=.26)])
_F={**_OLD,'atlas':1024,'hsize':1024,'near':12500,'far':0,'glove':tacglove,'hairsz':(40,40),'sz':dict(head=(30,40),hand=(640,340),torso=(40,40)),'extra':[G.knuckles(),G.wrist()],
 'wear':[dict(_OLD['wear'][0],size=(700,700),fold=.012,rough=.88,paint=fieldsleeve),dict(n='shoes03',size=(30,30))]}
# closed round a sword or a magazine; the trigger hand; the hand under a handguard; the hand folded over the other one on a pistol
CAST['fist']={**_F,'arm':dict(tilt=.50,dir=(-.07,-.93,.34),full=1)}
CAST['hgrip']={**_F,'curl':[(.18,.34,.42),(.30,.66,.34),(1.00,1.12,.62),(1.04,1.14,.66),(1.08,1.12,.70)],'arm':dict(palm=(-.97,0,-.22),idx=(0,.95,-.30),dir=(.26,-.70,.66),round=(3,4,5),full=1)}
CAST['hhold']={**_F,'curl':[(.05,.16,.22),(.62,.72,.42),(.66,.76,.46),(.70,.78,.50),(.76,.78,.52)],'arm':dict(palm=(-.50,.86,.05),idx=(.60,.39,-.68),dir=(.52,-.40,.76),full=1)}
CAST['hcup']={**_F,'curl':[(.05,.10,.12),(.80,.86,.46),(.84,.90,.50),(.88,.92,.54),(.92,.90,.56)],'arm':dict(palm=(-.94,.10,-.30),idx=(-.10,.80,-.60),dir=(.36,-.78,.50),full=1)}

# ---------------------------------------------------------------- the bosses
BIG=dict(dead=0,age=.55,mus=.62,wt=1.0,ht=.62,scale=1.17,skin='middleage_caucasian_male',hemkeep=0,ragged=0,atlas=2048,hsize=2048,q=84,near=42000,far=0,curl=[.35,.5,.5,.55,.6],sz=dict(hand=(300,150),torso=(60,60)))
LEGS={'*armslegs/upperleg-scale-vert-decr':1.75,'*armslegs/lowerleg-scale-vert-decr':1.75,'neck/neck-scale-vert-decr':.6}
SHORT={**LEGS,'stomach/stomach-pregnant-incr':1.15,'torso/torso-scale-horiz-incr':2.1,'torso/torso-scale-depth-incr':1.3,'hip/hip-scale-horiz-incr':1.9,'hip/hip-scale-depth-incr':1.2}
FAT={**SHORT,'stomach/stomach-pregnant-incr':1.7,'torso/torso-scale-horiz-incr':2.5,'hip/hip-scale-horiz-incr':2.3}
BUFF={**LEGS,'torso/torso-scale-horiz-incr':2.4,'torso/torso-scale-depth-incr':1.2,'hip/hip-scale-horiz-incr':1.0,'torso/torso-vshape-incr':1.1,'torso/torso-muscle-dorsi-incr':.8,'stomach/stomach-pregnant-incr':.25}
def disco(c,h,P,N,L,K):
  y=P[:,1];low=L['low_']>.5;l=c.mean(1);red=(c[:,0]>c[:,1]*1.35)&~low;a,b=K.cells(P,210,3);sp=(np.sin(a*91+b*37)*.5+.5);q=K.hx('#e0218f')*(.45+.95*sp**2)[:,None];q=K.mix(q,np.array([1.,.78,.95],np.float32),K.sm(.92,.98,sp)*.8);w=np.clip(l*1.2,.0,1);sh=np.repeat(np.clip(.62+l[:,None]*.9,0,.95),3,1)*np.array([1,.97,.9],np.float32);leo=K.hx('#17151c')*(1.+.6*K.fbm(P,40,3,0,4))[:,None];k=.55+.45*np.clip(l/.25,.3,1.6);return np.where(low[:,None],leo,np.where(red[:,None],sh,q*k[:,None])).astype(np.float32),np.where(low|red,h,.35+.5*K.sm(.0,.12,b)).astype(np.float32)
def plaid(c,h,P,N,L,K):
  """a car salesman's jacket"""
  l=c.mean(1);wh=l>.42;u=np.where(np.abs(P[:,0])>.33,P[:,2],P[:,0]);b=lambda v,f,w:(np.abs(((v*f)%1)-.5)<w).astype(np.float32);a=b(u,9,.16)*.5+b(P[:,1],9,.16)*.5;t=np.maximum(b(u+.02,9,.02),b(P[:,1]+.02,9,.02));q=K.mix(K.hx('#c08a1e')[None].repeat(len(P),0),K.hx('#6b3d12'),a);q=K.mix(q,K.hx('#f3e2a0'),t*.8)*np.clip(.55+l*3.,.5,1.25)[:,None];y=P[:,1]-L['J']['shL'][1];w=.022+.018*np.clip(-(y-.02)/.26,0,1);ti=(np.abs(P[:,0])<w)&(P[:,2]<0)&(y<.07)&(y>-.24)&(l<.7)&(l>.0);q=np.where(wh[:,None],c*np.array([.95,.93,.86],np.float32),q);return np.where((ti&(np.abs(P[:,0])<w))[:,None],K.hx('#157a4a')*(.7+.6*K.fbm(P,60,3,0,1))[:,None],q).astype(np.float32),h
def tux(c,h,P,N,L,K):
  l=c.mean(1);wh=l>.40;y=P[:,1]-L['J']['shL'][1];ti=(np.abs(P[:,0])<.05)&(P[:,2]<0)&(y<.08)&(y>-.28)&~wh&(c.max(1)-c.min(1)>.03);return np.where((wh|ti)[:,None],np.array([.90,.89,.86],np.float32),c*np.array([.95,.95,1.05],np.float32)*1.25).astype(np.float32),h
def rainbow(u):
  import colorsys;return np.array([colorsys.hsv_to_rgb((a/6.2832*2)%1,.42,1.) for a in u])
def warm(m,a=(1,1,1)):return lambda P,c,A:np.clip(c*np.array(a)*m,0,1)
pigskin=lambda P,c,A:(np.abs(A[:,0]-.75)<.35)&(A[:,1]<.1)&(c[:,0]>.45)
CAST['panda']={**BIG,'t':SHORT,'seed':101,'boss':dict(id='panda',tone=warm(1.65),k=1.2,at=(0,.03,-.02),fur=dict(n=3900,length=.042,width=.031,lift=.42)),'hide':dict(c='#17161a',fur=1,nail='#050506'),'wear':[dict(n='male_casualsuit05',paint=disco,rough=.34,size=(760,760),fold=.012),dict(n='shoes05',tint='#e0218f',gain=2.6,rough=.25)],'extra':[B.ruff(rainbow,.150,.062,1000,.10,sq=1.0,seed=3,op=.0,at=(0,-.03,-.0)),G.chain(),B.cufffur('#1a191d',300,.045)]}
CAST['stag']={**BIG,'t':BUFF,'wt':.86,'mus':.8,'seed':103,'boss':dict(id='stag',k=1.10,at=(0,.04,-.02),size=(700,700),tone=warm(1.25,(1.05,1,.95)),fur=dict(n=3200,length=.027,width=.026,lift=.28)),'hide':dict(c='#3a2618',fur=1,nail='#0c0907'),'wear':[dict(n='male_elegantsuit01',mul=(3.1,.55,.95),size=(760,760),rough=.6),dict(n='shoes03')],'extra':[B.ruff('#f3efe6',.135,.050,900,.070,seed=4,at=(0,-.045,0)),B.cufffur('#f3efe6',420,.055),G.chain()]}
CAST['coon']={**BIG,'t':SHORT,'wt':.92,'seed':107,'boss':dict(id='coon',tone=warm(1.18),k=1.12,at=(0,.03,-.02),fur=dict(n=4000,length=.044,width=.031,lift=.40)),'hide':dict(c='#1d1b1d',fur=1,nail='#0a0909'),'wear':[dict(n='male_elegantsuit01',paint=plaid,size=(800,800),rough=.75),dict(n='shoes01')],'extra':[B.ruff('#8d8a88',.115,.040,700,.060,seed=5,at=(0,-.03,0)),G.chain()]}
CAST['pig']={**BIG,'t':FAT,'seed':109,'boss':dict(id='pig',k=1.14,at=(0,.03,-.02),leather=pigskin,size=(700,620),tone=lambda P,c,A:np.where((pigskin(P,c,A))[:,None],np.clip(c*np.array([1.05,.93,.90]),0,1),c)),'hide':dict(c='#e9e6de',wr=.35),'wear':[dict(n='male_elegantsuit01',paint=tux,size=(780,780),rough=.55),dict(n='shoes03',rough=.18)],'extra':[B.sash(),B.bow()]}
CAST['kilo']=dict(ape=1,dead=0,seed=113,atlas=2048,hsize=2048,q=84,near=44000,far=0,boss=dict(tone=warm(1.2,(1.0,.97,1.0)),coat=[dict(n=5200,length=.09,width=.045,lift=.30,jit=.18),dict(n=1700,length=.16,width=.05,lift=.36,jit=.2,seed=9,lenf=lambda r:.35+.9*sm(.45,.9,np.abs(r[:,0])))]))
