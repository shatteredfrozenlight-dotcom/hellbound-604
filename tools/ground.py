#!/usr/bin/env python3
"""Makes the ground and the sea: src/ground.json. Sand with ripples and footprints, winter turf, dirt and gravel, road cracks,
wind waves (from a real sea spectrum), and a sheet of small things that lie about: leaves, shells, litter. All of it is worked out
here from numbers; nothing is photographed or fetched.

  python3 tools/ground.py [names...]     needs what tools/city.py needs
"""
import os,sys,json
import numpy as np,cv2
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import city as K
from city import fbm,cell,sm,hx,mix,blur,warp
OUT=os.path.join(HERE,'../src/ground.json');N=1024;K.D={};K.SHOW={}
wrapd=lambda a,c:np.mod(a-c+N/2,N)-N/2
def relief(k,a,b):K.D[k]=K.ktx(K.u8(np.dstack([a,a,a,b])),'relief');K.SHOW[k]=K.u8(np.dstack([a,b,a*0,a*0+1]))
def slopes(h,k):return (np.roll(h,-1,1)-np.roll(h,1,1))*k,(np.roll(h,-1,0)-np.roll(h,1,0))*k
half=lambda k,a,b:relief(k,*[cv2.resize(np.clip(q*.5+.5,0,1).astype(np.float32),(N//2,N//2),interpolation=cv2.INTER_AREA) for q in(a,b)])
def stamp(P,draw,S):
  # draw at every wrapped copy that touches the sheet
  for ox in(-1,0,1):
    for oy in(-1,0,1):
      q=P+np.array([ox*S,oy*S],np.float32)
      if q[:,0].max()<0 or q[:,1].max()<0 or q[:,0].min()>S or q[:,1].min()>S:continue
      draw(q)
fx=lambda P:np.int32(np.round(P*16))
# ---------------------------------------------------------------- sand, 1.6 m across: every grain, a few pebbles and broken shell
def sand():
  rs=np.random.RandomState(4);g=rs.rand(N,N).astype(np.float32);cl=blur(rs.rand(N,N).astype(np.float32),1.1);cl=(cl-cl.mean())/cl.std();big=fbm(7,oct=6,seed=5);dark=fbm(16,oct=5,seed=9)
  L=.62+.055*np.clip(cl,-2.5,2.5)+.10*(big-.5);c=np.dstack([L*1.0,L*.885,L*.715])
  # basalt, rust and quartz grains among the tan
  c=mix(c,hx('#4a4642'),(g<.075+.11*sm(.5,.75,dark)).astype(np.float32)*.72);c=mix(c,hx('#9a6a48'),((g>.40)&(g<.44)).astype(np.float32)*.6);c=mix(c,hx('#f3ead8'),(g>.955).astype(np.float32)*.7)
  h=.42+.05*np.clip(cl,-2,2)+.10*(big-.5)
  a,b,i=cell(30,seed=21,jit=.95);y,x=np.mgrid[0:N,0:N].astype(np.float32)
  r=np.where(np.mod(i*37.7,1)<.055,.07+.30*np.mod(i*91.3,1)**2,0);d=a+(fbm(90,oct=2,seed=30)-.5)*.10;m=sm(r,r-.05,d)*(r>0);dome=np.sqrt(np.clip(1-(d/np.maximum(r,.01))**2,0,1))*(r>0)
  t=np.mod(i*13.13,1);pc=np.stack([mix(hx('#6f7274'),hx('#a99c8a'),t),mix(hx('#4b4f55'),hx('#8f6f5a'),t)],0);pc=np.where((np.mod(i*7.7,1)>.5)[...,None],pc[0],pc[1])*(.62+.5*dome[...,None]);sh=np.roll(np.roll(m,4,0),4,1)*(1-m);c=c*(1-.38*sh[...,None]);c=mix(c,pc,m);h=np.maximum(h,m*(.45+.5*dome))
  im=np.zeros((N,N,4),np.float32)
  for _ in range(150):
    p=rs.rand(2)*N;s=rs.uniform(3,10);k=rs.randint(3,6);an=np.sort(rs.rand(k)*6.28);P=np.stack([np.cos(an)*s,np.sin(an)*s*rs.uniform(.4,1)],1).astype(np.float32)+p;co=[(.93,.90,.84),(.80,.74,.80),(.36,.38,.52),(.88,.78,.66)][rs.randint(0,4)];v=rs.uniform(.75,1.05)
    stamp(P,lambda q:(cv2.fillPoly(im,[fx(q+2)],(0,0,0,.35),cv2.LINE_AA,4),cv2.fillPoly(im,[fx(q)],(co[0]*v,co[1]*v,co[2]*v,1.),cv2.LINE_AA,4)),N)
  al=im[...,3];c=mix(c*(1-.6*al*(al<.5))[...,None],im[...,:3],np.where(al>.5,al,0));h=np.maximum(h,np.where(al>.5,.62,0))
  K.colour('sandC',np.clip(c,0,1)*.93,np.clip(h,0,1))
# ---------------------------------------------------------------- the shape of a beach, 6 m across: wind ripples, tracks of the living and the other kind
def sandshape():
  y,x=np.mgrid[0:N,0:N].astype(np.float32);px=6000/N# mm in a pixel
  u=(x*3+y*11)/N*2*np.pi;w=(fbm(4,oct=4,seed=41)-.5)*17+(fbm(13,oct=3,seed=42)-.5)*4.2;ph=u*4.2//1*0+(x*12+y*58)/N*2*np.pi+w;rp=np.sin(ph)*.5+.5;rp=rp**1.5;am=sm(.36,.66,fbm(5,oct=4,seed=43));h=rp*9*am+(fbm(8,oct=5,seed=44)-.5)*46+(fbm(60,oct=3,seed=45)-.5)*7
  rs=np.random.RandomState(12)
  def foot(cx,cy,a,L,dep,drag=0):
    nonlocal h;c,s=np.cos(a),np.sin(a);X,Y=wrapd(x,cx),wrapd(y,cy);u,v=(X*c+Y*s)*px,(-X*s+Y*c)*px# along, across in mm
    wd=(.165+.022*np.tanh(u/(.12*L)))*L*(1-.11*np.exp(-((u+.04*L)/(.15*L))**2));q=np.sqrt(abs(u/(.5*L))**2.6+abs(v/wd)**2.6)+(fbm(80,oct=2,seed=47)-.5)*.35;ins=sm(1.05,.82,q);rim=np.exp(-((q-1.22)/.17)**2);tread=(np.sin(u*.21)>.1)*3.2*(abs(v)<wd*.7);dp=dep*(1+.35*sm(.1*L,.5*L,u)-.2*np.exp(-((u+.02*L)/(.12*L))**2))
    h=h*(1-ins*.8)-ins*(dp-tread)+rim*dep*.34*(1-ins)
    if drag:
      t=sm(-.5*L,-.62*L,u)*sm(-.5*L-drag,-.5*L-drag*.6,u)*sm(60,28,abs(v+(fbm(20,oct=2,seed=49)-.5)*60));h-=t*dep*.55
  for tr,(gait,L,dep,drag,n) in enumerate([(700,290,24,0,9),(560,265,20,0,11),(430,300,26,330,14),(640,240,15,0,9)]):
    p=np.array([rs.rand()*N,rs.rand()*N]);a=[.25,1.75,2.9,-.6][tr]
    for i in range(n):
      sd=1 if i%2 else -1;q=p+np.array([-np.sin(a),np.cos(a)])*sd*(95 if not drag else 130)/px;foot(q[0]%N,q[1]%N,a+sd*.10+rs.normal()*.07,L*rs.uniform(.97,1.03),dep*rs.uniform(.7,1.1),drag if sd>0 else 0);p=p+np.array([np.cos(a),np.sin(a)])*gait/px;a+=rs.normal()*.10
  im=np.zeros((N,N),np.float32)# gulls
  for _ in range(3):
    p=rs.rand(2)*N;a=rs.rand()*6.28
    for i in range(16):
      sd=1 if i%2 else -1;c=p+np.array([-np.sin(a),np.cos(a)])*sd*5
      for e in(-.62,0,.62):P=np.stack([c,c+np.array([np.cos(a+e),np.sin(a+e)])*7.5]).astype(np.float32);stamp(P,lambda q:cv2.polylines(im,[fx(q)],False,1.,2,cv2.LINE_AA,4),N)
      p=p+np.array([np.cos(a),np.sin(a)])*15;a+=rs.normal()*.12
  h-=blur(im,.7)*7;h=blur(h,.8);gx,gy=slopes(h,1/(2*px));print('sand slope rms',gx.std(),gy.std());relief('sandN',np.clip(gx*1.15*.5+.5,0,1),np.clip(gy*1.15*.5+.5,0,1))
  # height for damp hollows, and where wood chips, eelgrass and bark have drifted
  H=(h-h.min())/(h.max()-h.min());H=np.clip((H-np.percentile(H,2))/(np.percentile(H,99)-np.percentile(H,2)),0,1);im=np.zeros((N,N),np.float32);den=fbm(4,oct=4,seed=61)
  for _ in range(5200):
    p=rs.rand(2)*N
    if den[int(p[1]),int(p[0])]<rs.uniform(.38,.72):continue
    a=rs.normal()*.8+(1.57 if rs.rand()<.3 else 0);l=rs.exponential(5)+2;b=rs.normal()*.5;P=np.stack([p,p+np.array([np.cos(a),np.sin(a)])*l,p+np.array([np.cos(a),np.sin(a)])*l+np.array([np.cos(a+b),np.sin(a+b)])*l]).astype(np.float32);w=1 if rs.rand()<.8 else 2;v=rs.uniform(.5,1);stamp(P,lambda q:cv2.polylines(im,[fx(q)],False,v,w,cv2.LINE_AA,4),N)
  f=lambda a:cv2.resize(a,(512,512),interpolation=cv2.INTER_AREA);relief('sandH',f(H.astype(np.float32)),f(im))
# ---------------------------------------------------------------- winter turf, 1.5 m across, drawn blade by blade
def turf():
  S=2*N;rs=np.random.RandomState(7);base=fbm(9,oct=6,seed=70,n=S);im=np.dstack([mix(hx('#241f15'),hx('#40361f'),np.clip(base*1.6-.3+.5*(fbm(90,oct=4,seed=73,n=S)-.5),0,1)),np.zeros((S,S),np.float32)]).astype(np.float32).copy();th=fbm(6,oct=4,seed=71,n=S);cl=fbm(13,oct=3,seed=72,n=S)
  G=[hx(h) for h in('#4f6a2c','#5f7a34','#3f5a28','#6f8440','#55702f','#7a8a4a')];D=[hx(h) for h in('#8f8450','#a3945c','#7a6a3e')];n=52000
  for i in range(n):
    z=i/n;p=rs.rand(2)*S;q=th[int(p[1])%S,int(p[0])%S]
    if q<.30 and rs.rand()<(.30-q)*4:continue
    dry=rs.rand()<.10+.30*(q<.42);c=(D if dry else G)[rs.randint(0,3 if dry else 6)]*(.34+.80*z)*rs.uniform(.8,1.15);a=rs.rand()*6.28;l=rs.uniform(26,70)*(1.1-.3*z);b=rs.normal()*.7;w=rs.uniform(2.2,4.6);T=np.linspace(0,1,5);A=a+b*T;P=np.cumsum(np.stack([np.cos(A),np.sin(A)],1)*l/4,0);P-=P[0];nn=np.stack([-np.sin(A),np.cos(A)],1)*(w*(1-T**2)*.5+.35)[:,None];poly=(np.concatenate([P+nn,(P-nn)[::-1]])+p).astype(np.float32);v=.12+.80*z
    if z>.25:stamp(poly+np.array([2.5,3.5],np.float32),lambda q:cv2.fillConvexPoly(im,fx(q),tuple(map(float,(*(c*.22),v*.7))),cv2.LINE_AA,4),S) if i%3==0 else None
    stamp(poly,lambda q:cv2.fillPoly(im,[fx(q)],tuple(map(float,(*c,v))),cv2.LINE_AA,4),S)
    stamp((P+p+nn*.25).astype(np.float32),lambda q:cv2.polylines(im,[fx(q)],False,tuple(map(float,(*np.minimum(c*1.32,1),v))),1,cv2.LINE_AA,4),S) if z>.55 and i%2 else None
  for i in range(420):# clover and moss
    p=rs.rand(2)*S
    if cl[int(p[1]),int(p[0])]<.55:continue
    r=rs.uniform(7,13);c=hx('#4a7038')*rs.uniform(.7,1.1);a=rs.rand()*6
    for k in range(3):
      e=a+k*2.094;q0=p+np.array([np.cos(e),np.sin(e)])*r*.8;P=np.stack([q0+np.array([np.cos(t),np.sin(t)])*r*.72 for t in np.linspace(0,6.28,12)]).astype(np.float32);stamp(P,lambda q:(cv2.fillPoly(im,[fx(q+3)],tuple(map(float,(*(c*.25),.6))),cv2.LINE_AA,4),cv2.fillPoly(im,[fx(q)],tuple(map(float,(*c,.95))),cv2.LINE_AA,4)),S)
  a=cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA);h=a[...,3];K.colour('turfC',np.clip(a[...,:3],0,1),h);gx,gy=slopes(blur(h,.9),2.2);half('turfN',gx,gy)
# ---------------------------------------------------------------- dirt, 1.6 m across: mud, gravel and fir needles
def dirt():
  rs=np.random.RandomState(17);a=fbm(8,oct=7,seed=80);b=fbm(40,oct=4,seed=81);c=mix(hx('#3a2f24'),hx('#6a5843'),np.clip(a*1.25-.15+.35*(b-.5),0,1));h=.25+.30*(a-.5)+.12*(b-.5);y,x=np.mgrid[0:N,0:N].astype(np.float32)
  for q,(f,pr,r0,r1) in enumerate([(70,.52,.20,.44),(34,.30,.20,.42),(15,.16,.18,.36)]):
    d,_,i=cell(f,seed=90+q,jit=.9);d=d+(fbm(f*3,oct=2,seed=95+q)-.5)*.16;pk=np.mod(i*57.3,1);r=np.where(pk<pr*sm(.25,.62,fbm(5,oct=3,seed=99+q))*1.7,r0+(r1-r0)*np.mod(i*23.9,1),0);m=sm(r,r-.05,d)*(r>0);dm=np.sqrt(np.clip(1-(d/np.maximum(r,.01))**2,0,1))*(r>0);t=np.mod(i*13.7,1)[...,None];s=np.where((np.mod(i*5.1,1)<.55)[...,None],hx('#6d7073')*(.62+.75*t),mix(hx('#7d6a55'),hx('#a5988a'),np.mod(i*13.7,1)));s=s*(.50+.62*dm[...,None])*(.86+.28*fbm(160,oct=2,seed=101)[...,None]);sh=np.roll(np.roll(m,3+q*2,0),3+q*2,1)*(1-m);c=c*(1-.5*sh[...,None]);c=mix(c,s,m);h=np.maximum(h,m*(.40+.45*dm*(.6+.2*q)))
  im=np.zeros((N,N,4),np.float32)
  for _ in range(2600):
    p=rs.rand(2)*N;t=rs.rand()*6.28;l=rs.uniform(8,24);P=np.stack([p,p+np.array([np.cos(t),np.sin(t)])*l]).astype(np.float32);co=[(.42,.27,.13),(.55,.38,.20),(.24,.20,.10)][rs.randint(0,3)];stamp(P,lambda q:cv2.polylines(im,[fx(q)],False,(*co,1.),1,cv2.LINE_AA,4),N)
  c=mix(c,im[...,:3]/np.maximum(im[...,3:],.01),im[...,3]*.9);h=np.maximum(h,im[...,3]*.5);K.colour('dirtC',*[cv2.resize(np.clip(q,0,1).astype(np.float32),(N//2,N//2),interpolation=cv2.INTER_AREA) for q in(c,h)]);gx,gy=slopes(blur(h,.8),2.6);half('dirtN',gx,gy)
# ---------------------------------------------------------------- roads: cracks in the colour channels (7 m), hollows where water stands in alpha (used 30 m across)
def cracks():
  a,b,i=cell(9,seed=110,jit=1);w1=(fbm(12,oct=5,seed=111)-.5);w2=(fbm(12,oct=5,seed=112)-.5);e=warp((b-a).astype(np.float32),w1*52,w2*52);sel=sm(.46,.62,fbm(4,oct=3,seed=113));A=sm(.050,.012,e)*sel
  a,b,i=cell(44,seed=114,jit=1);e2=warp((b-a).astype(np.float32),w1*30,w2*30);al=sm(.12,.03,e2)*sm(.60,.70,fbm(5,oct=4,seed=115));rs=np.random.RandomState(6);im=np.zeros((N,N),np.float32)
  for _ in range(10):
    p=rs.rand(2)*N;t=rs.choice([0,1.57])+rs.normal()*.2;P=[]
    for _ in range(rs.randint(20,70)):P.append(p.copy());t+=rs.normal()*.30;p=p+np.array([np.cos(t),np.sin(t)])*11
    stamp(np.array(P,np.float32),lambda q:cv2.polylines(im,[fx(q)],False,1.,1,cv2.LINE_AA,4),N)
  C=np.clip(np.maximum(np.maximum(A,al*.85),blur(im,.6)*1.5),0,1);b=fbm(5,oct=6,seed=120);b=np.clip((b-b.min())/(b.max()-b.min()),0,1);relief('crack',C,b)
# ---------------------------------------------------------------- wind waves: slopes of a sea grown from a directional spectrum
def waves():
  n=512;rs=np.random.RandomState(3);k=np.fft.fftfreq(n)*n;kx,ky=np.meshgrid(k,k);K_=np.hypot(kx,ky);K_[0,0]=1;c=kx/K_;P=np.exp(-(3.1/K_)**2)/K_**3.55*np.exp(-(K_/150)**2)*(.10+c**2*(c>0)+.25*abs(c)**4);P[0,0]=0
  H=np.sqrt(P)*(rs.normal(size=(n,n))+1j*rs.normal(size=(n,n)));sx=np.real(np.fft.ifft2(1j*kx*H));sy=np.real(np.fft.ifft2(1j*ky*H));s=np.hypot(sx,sy).std();q=lambda a:np.clip(np.tanh(a/s/3.4)*.5+.5,0,1).astype(np.float32);relief('waveN',q(sx),q(sy))
# ---------------------------------------------------------------- small things, sixteen to the sheet: eight leaves, four from the sea, four from people
def bits():
  S=2048;q=S//4;im=np.zeros((S,S,4),np.float32);rs=np.random.RandomState(9);R=rs.uniform
  M=[(0,-1),(.1,-.74),(.2,-.6),(.3,-.68),(.46,-.78),(.43,-.55),(.41,-.38),(.6,-.42),(.95,-.44),(.84,-.27),(.68,-.1),(.8,.02),(.9,.14),(.6,.22),(.34,.3),(.4,.42),(.38,.52),(.16,.44),(.03,.42)]
  oval=[(0,-1),(.18,-.86),(.33,-.6),(.42,-.28),(.42,.05),(.33,.36),(.18,.6),(.03,.72)];oak=[(0,-1),(.17,-.93),(.2,-.74),(.13,-.6),(.36,-.6),(.42,-.44),(.2,-.3),(.46,-.26),(.52,-.06),(.24,.02),(.42,.14),(.4,.3),(.17,.32),(.12,.5),(.03,.66)]
  def leaf(i,sh,c0,c1,sp):
    cx,cy=(i%4+.5)*q,(i//4+.5)*q;r=q*.44;P=np.array(sh+[(-a,b) for a,b in sh[::-1]],np.float32);P=P+rs.normal(size=P.shape)*.018;lay=np.zeros((S,S),np.uint8);cv2.fillPoly(lay,[fx(P*r+[cx,cy])],255,cv2.LINE_AA,4);A=lay/255.;y,x=np.mgrid[0:S,0:S].astype(np.float32);X,Y=(x-cx)/r,(y-cy)/r;t=np.clip(.5+.55*Y+.8*(fbm(20,oct=5,seed=130+i,n=S)-.5),0,1);c=mix(hx(c0),hx(c1),t)*(.80+.40*fbm(60,oct=4,seed=150+i,n=S))[...,None];v=np.zeros((S,S),np.uint8)
    ends=[(0,-.9),(.42,-.7),(-.42,-.7),(.86,-.38),(-.86,-.38),(.8,.1),(-.8,.1)] if sh is M else [(s*(.34 if sh is oval else .4),y0) for y0 in(-.75,-.5,-.25,0,.22) for s in(-1,1)]
    for e in ends:o=(0,.42) if sh is M else (0,e[1]+.28);cv2.line(v,tuple(fx(np.array(o)*r+[cx,cy]).tolist()),tuple(fx(np.array(e)*r+[cx,cy]).tolist()),255,3,cv2.LINE_AA,4)
    cv2.line(v,tuple(fx(np.array((0,-.9))*r+[cx,cy]).tolist()),tuple(fx(np.array((.04,1.02))*r+[cx,cy]).tolist()),255,7,cv2.LINE_AA,4);vv=v/255.;st=((Y>.40)&(vv>.2)).astype(np.float32)*vv;A=np.maximum(A,st);c=mix(c,hx(c1)*.55,np.clip(vv,0,1)*.75)
    spm=sm(.62,.75,fbm(26,oct=3,seed=170+i,n=S))*sp;c=mix(c,hx('#22160c'),spm);im[...,:3]=np.where((A>0)[...,None],c*A[...,None],im[...,:3]);im[...,3]=np.maximum(im[...,3],A)
  leaf(0,M,'#c47a22','#8a4a16',.6);leaf(1,M,'#a8481c','#5f2410',.7);leaf(2,M,'#8a6a34','#4a3218',.9);leaf(3,M,'#d3a23a','#a0641e',.4);leaf(4,oval,'#b5602a','#6a2c14',.6);leaf(5,oval,'#c79a3c','#7a5a22',.7);leaf(6,oak,'#7a5228','#43290f',.8);leaf(7,oval,'#6f7434','#3f4a1e',.6)
  def cel(i):return np.array([(i%4+.5)*q,(i//4+.5)*q],np.float32)
  def fan(i,c0,c1,sq,ribs,wd=1.):
    o=cel(i)+[0,q*.30]
    for k in range(26,0,-1):
      s=k/26;P=np.array([[np.sin(t)*q*.40*s*wd,-(np.cos(t)*.5+.5)*q*.66*sq*s] for t in np.linspace(-2.6,2.6,40)],np.float32)+o;c=mix(hx(c0),hx(c1),(np.sin(k*1.15)*.5+.5)*.8)*(.72+.34*s);cv2.fillPoly(im,[fx(P)],(*map(float,c),1.),cv2.LINE_AA,4)
    for t in np.linspace(-1.1,1.1,ribs):cv2.line(im,tuple(fx(o).tolist()),tuple(fx(o+np.array([np.sin(t)*q*.38,-(np.cos(t)*.5+.5)*q*.62*sq],np.float32)).tolist()),(*map(float,hx(c1)*.8),1.),2,cv2.LINE_AA,4)
  fan(8,'#efe6d6','#b9a58c',1.,13);fan(9,'#4d5a86','#1e2440',1.25,0,.52)
  o=cel(10)
  for k in range(60):# eelgrass and kelp
    a=R(0,6.28);l=R(.2,.62)*q;b=R(-1.6,1.6);T=np.linspace(0,1,12);P=(np.cumsum(np.stack([np.cos(a+b*T),np.sin(a+b*T)],1)*l/12,0)+o+rs.normal(size=2)*q*.10);P=np.clip(P,o-q*.47,o+q*.47).astype(np.float32);c=hx(['#2f3a1c','#4a4a20','#1e2814','#5a4a22'][k%4])*R(.7,1.2);cv2.polylines(im,[fx(P)],False,(*map(float,c),1.),rs.randint(4,11),cv2.LINE_AA,4)
  o=cel(11)
  for k in range(9):# bark and chips
    a=R(0,3.14);l,w=R(.10,.36)*q,R(.03,.09)*q;c_=np.array([np.cos(a),np.sin(a)]);n_=np.array([-c_[1],c_[0]]);m=o+rs.uniform(-.22,.22,2)*q;P=np.array([m-c_*l*.5-n_*w*R(.3,1),m+c_*l*.5-n_*w*R(.3,1),m+c_*l*R(.4,.6)+n_*w,m-c_*l*.5+n_*w*R(.4,1)],np.float32);c=hx(['#6a4a30','#8f7356','#4a3524','#a58a68'][k%4]);cv2.fillPoly(im,[fx(P)],(*map(float,c),1.),cv2.LINE_AA,4)
    for e in(.25,.55,.8):cv2.line(im,tuple(fx(P[0]+(P[3]-P[0])*e).tolist()),tuple(fx(P[1]+(P[2]-P[1])*e).tolist()),(*map(float,c*.6),1.),3,cv2.LINE_AA,4)
  o=cel(12)# a coffee lid, trodden on
  for r,c in((.40,'#dcdad4'),(.37,'#a9a7a2'),(.345,'#ecebe6'),(.25,'#b9b7b2'),(.235,'#d6d4ce')):cv2.ellipse(im,tuple(map(int,o)),(int(r*q),int(r*q*.94)),12,0,360,(*map(float,hx(c)),1.),-1,cv2.LINE_AA)
  cv2.ellipse(im,tuple(map(int,o+[0,-.29*q])),(int(.055*q),int(.02*q)),0,0,360,(.1,.1,.1,1.),-1,cv2.LINE_AA);cv2.polylines(im,[np.int32(o+np.array([[-.3,.1],[-.12,.06],[.02,.17],[.2,.12]])*q)],False,(.45,.44,.42,1.),5,cv2.LINE_AA)
  o=cel(13);P=(np.array([[-.17,-.45],[.16,-.43],[.19,.42],[.05,.45],[-.02,.41],[-.15,.44]])*q+o).astype(np.float32);cv2.fillPoly(im,[fx(P)],(.80,.79,.74,1.),cv2.LINE_AA,4)# a receipt
  for k in range(17):
    yy=o[1]+(-.38+k*.046)*q;cv2.line(im,(int(o[0]-.12*q),int(yy)),(int(o[0]+R(-.04,.10)*q),int(yy+3)),(.42,.41,.40,1.),5,cv2.LINE_AA)
  o=cel(14);P=(np.array([[-.42,-.20],[-.2,-.26],[.05,-.17],[.40,-.24],[.43,.10],[.2,.22],[-.1,.15],[-.40,.24]])*q+o).astype(np.float32);cv2.fillPoly(im,[fx(P)],(.66,.12,.10,1.),cv2.LINE_AA,4)# a chocolate bar's wrapper
  for a,b,c in((-.42,-.30,(.78,.78,.80)),(.32,.43,(.78,.78,.80)),(-.18,.22,(.92,.74,.16))):P=(np.array([[a,-.20],[b,-.20],[b-.02,.16],[a+.02,.18]])*q+o).astype(np.float32);cv2.fillPoly(im,[fx(P)],(*c,1.),cv2.LINE_AA,4)
  for k in range(9):cv2.line(im,tuple(np.int32(o+rs.uniform([-.38,-.18],[.38,.18])*q).tolist()),tuple(np.int32(o+rs.uniform([-.38,-.18],[.38,.18])*q).tolist()),(.30,.10,.09,1.),3,cv2.LINE_AA)
  o=cel(15)# butts
  for k in range(4):
    a=R(0,6.28);d=np.array([np.cos(a),np.sin(a)]);m=o+rs.uniform(-.26,.26,2)*q;cv2.line(im,tuple(np.int32(m-d*.13*q).tolist()),tuple(np.int32(m+d*.02*q).tolist()),(.80,.78,.73,1.),24,cv2.LINE_AA);cv2.line(im,tuple(np.int32(m+d*.02*q).tolist()),tuple(np.int32(m+d*.10*q).tolist()),(.72,.46,.22,1.),24,cv2.LINE_AA);cv2.circle(im,tuple(np.int32(m-d*.14*q).tolist()),12,(.12,.11,.10,1.),-1,cv2.LINE_AA)
  a=cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA);al=a[...,3];c=a[...,:3]/np.maximum(al,.02)[...,None]
  c=np.where((al>.02)[...,None],c,0);w=(al>.02).astype(np.float32);b=c*w[...,None];
  for s in(2,5,12,30):
    f=cv2.GaussianBlur(w,(0,0),s);g=cv2.GaussianBlur(c*w[...,None],(0,0),s)/np.maximum(f,1e-4)[...,None];k=(w<.5)&(f>.004)&(b.sum(2)==0);b[k]=g[k]
  K.colour('bits',np.clip(b,0,1),al)
# ---------------------------------------------------------------- evergreens: a drooping hemlock bough (left), and a whole tree seen from far off (right). Palm fronds share the sheet's spare corner
def fir():
  S=1024;rs=np.random.RandomState(21);im=np.zeros((S,S,4),np.float32);R=rs.uniform
  def needles(x0,y0,x1,y1,k,ln,dr,w=3):
    # a twig with needles both sides, darker underneath
    L=np.hypot(x1-x0,y1-y0);n=int(L/3.2);a=np.arctan2(y1-y0,x1-x0);cv2.line(im,(int(x0*16),int(y0*16)),(int(x1*16),int(y1*16)),(.16*k,.11*k,.07*k,1.),max(2,w),cv2.LINE_AA,4)
    for i in range(n):
      t=i/n;x=x0+(x1-x0)*t;y=y0+(y1-y0)*t
      for s in(-1,1):
        b=a+s*R(.75,1.15);l=ln*(1-.55*t)*R(.7,1.15);c=np.array([.115,.205,.085])*k*R(.62,1.35)*(1.15 if s<0 else .85)
        if rs.rand()<.12:c=c*np.array([1.5,1.35,1.0])
        cv2.line(im,(int(x*16),int(y*16)),(int((x+np.cos(b)*l)*16),int((y+np.sin(b)*l+dr*l)*16)),(*map(float,c),1.),2,cv2.LINE_AA,4)
  # bough: root at the middle left, reaching right and hanging
  px=lambda t:20+t*470;py=lambda t:250+t*t*150
  for lay in range(3):
    for i in range(34):
      t=(i+rs.rand())/34;s=1 if i%2 else -1;l=(1-t*.72)*R(120,205)*(1-.12*lay);a=s*R(.75,1.05)+.30;x,y=px(t),py(t);k=.55+.28*lay+.25*(s<0);x1,y1=min(504,x+np.cos(a)*l),y+np.sin(a)*l*.92+28;needles(x,y,x1,y1,k,17,.35)
      for j in range(3):q=(j+1)/4;b=a+(.7 if j%2 else -.6);m=l*.36*(1-q*.4);X,Y=x+(x1-x)*q,y+(y1-y)*q;needles(X,Y,min(506,X+np.cos(b)*m),Y+np.sin(b)*m+8,k*1.05,13,.35,2)
  for i in range(24):cv2.line(im,(int(px(i/24)),int(py(i/24))),(int(px((i+1)/24)),int(py((i+1)/24))),(.13,.095,.065,1.),max(2,int(8*(1-i/26))),cv2.LINE_AA)
  # the whole tree
  cx=768;cv2.line(im,(cx,30),(cx,1010),(.13,.10,.075,1.),9,cv2.LINE_AA)
  for i in range(330):
    t=(i/330)**.86;y=30+t*915;w=(18+t*205)*R(.55,1.08)*(1+.16*np.sin(t*41));s=1 if i%2 else -1;dp=R(.18,.42);k=(.50+.75*R(0,1))*(1.12 if s<0 else .82);n=int(w/3.6)+3
    for j in range(n):
      u=j/n;x=cx+s*u*w;yy=y+u*u*w*dp+u*w*.10
      for q in range(3):c=np.array([.105,.185,.080])*k*R(.6,1.4);l=R(6,17)*(1-.4*u);b=R(.2,2.9);cv2.line(im,(int(x*16),int(yy*16)),(int((x+np.cos(b)*l)*16),int((yy+np.sin(b)*l)*16)),(*map(float,c),1.),2,cv2.LINE_AA,4)
  # a palm frond along the bottom left
  for i in range(150):
    t=i/150;x=16+t*478;y=880+np.sin(t*2.6)*-46;l=(150*np.sin(min(1,t*1.5+.18)*1.57)*(1-t*.62))
    for s in(-1,1):b=s*(1.12-.55*t);c=np.array([.17,.25,.09])*R(.6,1.3)*(1.15 if s<0 else .8);cv2.line(im,(int(x*16),int(y*16)),(int(min(506,x+np.cos(b)*l)*16),int((y+np.sin(b)*l*.72+l*.10)*16)),(*map(float,c),1.),4,cv2.LINE_AA,4)
  cv2.polylines(im,[np.array([[16+t*478,880-np.sin(t*2.6)*46] for t in np.linspace(0,1,30)],np.int32)],False,(.24,.21,.10,1.),7,cv2.LINE_AA)
  a=cv2.resize(im,(512,512),interpolation=cv2.INTER_AREA);al=a[...,3];c=a[...,:3].copy();w=(al>.3).astype(np.float32);b=np.where((al>.05)[...,None],c/np.maximum(al,.05)[...,None],0)
  for s in(2,6,16,40):
    f=cv2.GaussianBlur(w,(0,0),s);g=cv2.GaussianBlur(b*w[...,None],(0,0),s)/np.maximum(f,1e-4)[...,None];k=(w<.5)&(f>.004)&(c.sum(2)<=.02);c[k]=g[k]
  c=np.where((al>.05)[...,None],b,c);K.colour('fir',np.clip(c*1.0,0,1)**(1/1.5),np.clip(al*1.25,0,1))
ALL=dict(fir=fir,sand=sand,sandshape=sandshape,turf=turf,dirt=dirt,cracks=cracks,waves=waves,bits=bits)
if __name__=='__main__':
  K.D=json.load(open(OUT)) if os.path.exists(OUT) else {}
  for k in sys.argv[1:] or list(ALL):ALL[k]();print(k,flush=True)
  json.dump(K.D,open(OUT,'w'),separators=(',',':'));print({k:len(v)*3//4//1024 for k,v in K.D.items()},'KB',os.path.getsize(OUT)//1024)
  for k,v in K.SHOW.items():cv2.imwrite(f'/tmp/g_{k}.png',cv2.cvtColor(v[...,:3],cv2.COLOR_RGB2BGR))
