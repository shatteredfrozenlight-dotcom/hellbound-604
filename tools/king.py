"""Kilo: a silverback in what is left of a very good suit, sculpted straight onto the skeleton he has always had (see people.ape)"""
import numpy as np
from bear import smin,smax,ell,cap,sym,mesh,rot
from heads import sm,unit,hx,mix,tubes,bez,flip
S55,C55,S2,C2=np.sin(.55),np.cos(.55),np.sin(.2),np.cos(.2)
J=dict(hips=(0,.78,.10),spine=(0,.90,.08),chest=(0,1.22,.04),head=(0,1.64,-.16),jaw=(0,1.67,-.22))
for s,q in(('L',-1),('R',1)):
  a=np.array([q*.46,1.48,0.]);d=np.array([q*S55,-C55,0]);b=a+.52*d;J['sh'+s],J['el'+s],J['h'+s]=a,b,b+.5*d;t=np.array([q*.2,.74,.1]);e=np.array([q*S2,-C2,0]);J['th'+s],J['kn'+s],J['ft'+s]=t,t+.34*e,t+.67*e
BONES=['hips','spine','chest','head','jaw','shL','elL','hL','shR','elR','hR','thL','knL','ftL','thR','knR','ftR'];R_=lambda k:np.array(J[k+'R'],float);AD=np.array([S55,-C55,0])
n3=lambda p,f:np.sin(p[:,0]*f+1.3*np.sin(p[:,1]*f*.7))*np.sin(p[:,1]*f*1.1+p[:,2]*f*.8)
def limbs(p):
  q=sym(p);sh,el,h=R_('sh'),R_('el'),R_('h');d=cap(q,sh,el,.165,.128);d=smin(d,ell(q,sh+[.055,-.02,0],(.215,.235,.215)),.10);d=smin(d,ell(q,sh+AD*.26+[.03,.02,-.06],(.13,.19,.12),rz=.55),.06);d=smin(d,cap(q,el,h,.142,.100),.06);d=smin(d,ell(q,el+AD*.17+[.02,0,-.01],(.140,.21,.135),rz=.55),.07)
  t,k,f=R_('th'),R_('kn'),R_('ft');l=smin(cap(q,t,k,.185,.125),cap(q,k,f+[0,.0,0],.128,.085),.06);l=smin(l,ell(q,k+[0,-.10,.04],(.105,.15,.115)),.05);return d,l
def torso(p):
  q=sym(p);d=ell(p,(0,.82,.08),(.30,.23,.24));d=smin(d,ell(p,(0,1.03,.0),(.345,.32,.30)),.12);d=smin(d,ell(p,(0,1.36,.03),(.47,.30,.31)),.14);d=smin(d,ell(p,(0,1.58,.12),(.36,.24,.26)),.12);d=smin(d,ell(q,(.185,1.345,-.215),(.195,.150,.115)),.05);d=smin(d,cap(p,(0,1.55,.02),(0,1.70,-.10),.20,.150),.08)
  y=p[:,1];ab=(np.exp(-((np.abs(p[:,0]))/.014)**2)+.7*np.exp(-((y-1.10)/.014)**2)+.7*np.exp(-((y-.99)/.014)**2))*(np.abs(p[:,0])<.17)*sm(1.22,1.16,y)*sm(.84,.90,y)*(p[:,2]<0);return d+.012*ab
def hand(p):
  q=sym(p);h=R_('h');u=AD;c=h+u*.095;d=ell(q,c+[0,0,-.005],(.085,.100,.105),rz=.55)
  for i in range(4):
    z=-.075+i*.050;k=h+u*.17+[0,0,z];d=smin(d,cap(q,h+u*.09+[.01,0,z],k+[.012,0,0],.034,.038),.020);d=smin(d,cap(q,k+[.012,0,0],k+[-.062,-.018,0],.036,.031),.012);d=smin(d,cap(q,k+[-.062,-.018,0],k+[-.075,.045,0],.030,.026),.010)
  return smin(d,smin(cap(q,h+u*.05+[-.03,0,-.09],h+u*.13+[-.075,0,-.115],.036,.032),cap(q,h+u*.13+[-.075,0,-.115],h+u*.17+[-.085,0,-.055],.031,.026),.012),.02)
def foot(p):
  q=sym(p);f=R_('ft');d=ell(q,f+[.0,-.045,-.055],(.090,.055,.165))
  for i in range(4):d=smin(d,ell(q,f+[-.045+i*.036,-.062,-.215+abs(i-1)*.012],(.021,.022,.042)),.012)
  return smin(d,ell(q,f+[-.095,-.055,-.10],(.028,.026,.062),ry=.5),.025)
EY=np.array([.063,1.782,-.318]);ER=.0235;YM=lambda p:1.628-.9*np.abs(p[:,0])**1.75
def skull(p):
  q=sym(p);d=ell(p,(0,1.795,-.13),(.150,.165,.185));d=smin(d,ell(p,(0,1.925,-.065),(.050,.085,.150)),.07);d=smin(d,cap(q,(0,1.822,-.318),(.115,1.812,-.262),.032,.030),.030);d=smin(d,ell(q,(.090,1.725,-.225),(.075,.075,.085)),.04);d=smin(d,ell(p,(0,1.735,-.27),(.085,.090,.090)),.04);d=smin(d,ell(p,(0,1.655,-.320),(.108,.075,.088)),.045);d=smin(d,ell(p,(0,1.590,-.270),(.112,.062,.110)),.045);d=smin(d,ell(q,(.095,1.630,-.17),(.085,.105,.11)),.06)
  nz=ell(q,(.034,1.712,-.392),(.036,.027,.030));d=smin(d,nz,.018);d=smax(d,-ell(q,(.034,1.704,-.418),(.017,.011,.022)),.006);w=.0035*np.sin((p[:,1]-.4*q[:,0])*330)*np.exp(-((p[:,1]-1.755)/.030)**2)*(p[:,2]<-.29)*(q[:,0]<.05);d=d+w
  d=smin(d,smax(ell(q,(.163,1.775,-.09),(.022,.043,.034)),-ell(q,(.183,1.775,-.10),(.014,.028,.020)),.006),.012);d=smax(d,-(np.linalg.norm(q-EY,axis=1)-ER*1.08),.006);v=q-EY;lid=smax(np.linalg.norm(v,axis=1)-ER*1.16,-(v[:,1]*.955-v[:,0]*.30-ER*.18),.003);lo=smax(np.linalg.norm(v,axis=1)-ER*1.14,(v[:,1]+ER*.42),.003);return smin(smin(d,lid,.006),lo,.006)
low=lambda p:smax(p[:,1]-YM(p),p[:,2]+.150,.006)
upper=lambda p:smax(skull(p),-(low(p)-.0012),.003);lower=lambda p:smax(skull(p),low(p)+.0012,.003)
def body(p):a,l=limbs(p);d=smin(torso(p),a,.09);d=smin(d,l,.08);d=smin(d,hand(p),.03);return smin(d,foot(p),.03)
def bulk(p):a,l=limbs(p);return smin(smin(torso(p),a,.09),l,.08)
al=lambda p:(sym(p)-R_('sh'))@AD;isarm=lambda p:(np.abs(p[:,0])>.40+.45*np.clip(1.42-p[:,1],0,1))&(p[:,1]>.40)
rag=lambda p:.030*n3(p,34)+.020*n3(p[:,[2,0,1]],71)
def cut(p):# <0 inside the open front
  x=np.abs(p[:,0]);y=p[:,1];w=.055+.20*np.clip(1.16-y,0,1)+.30*np.clip(y-1.16,0,1);return smax(x-w,p[:,2]+.02,.01)
def crease(p):
  """cloth pulled tight over all that: folds at the elbows, the waist, the armpits and behind the knees"""
  a=al(p);ar=isarm(p);w=n3(p,7);e=np.where(ar,np.exp(-((a-.50)/.13)**2)+.6*np.exp(-((a-.12)/.10)**2),np.exp(-((p[:,1]-1.02)/.11)**2)+np.exp(-((p[:,1]-.44)/.10)**2)+.5*np.exp(-((p[:,1]-.74)/.07)**2));u=np.where(ar,a,p[:,1]+.35*np.abs(p[:,0]));return .0085*e*(1-np.abs(np.sin(u*46+2.4*w)))**1.5*2-.004*e
def jacket(p):
  d=bulk(p)+crease(p);sh=smax(d-.034,-(d-.012),.004);sh=smax(sh,.74+rag(p)*1.5-p[:,1],.006);sh=smax(sh,np.where(isarm(p),al(p)-.60-rag(p)*1.7,-1.),.006);nk=smax(np.linalg.norm((p-[0,1.70,-.10])*[1,.62,1],axis=1)*-1.+.178,-1.+0*d,.01);sh=smax(sh,nk,.01);leg=np.where(isarm(p),-1,1);sh=smax(sh,-cut(p),.006);return sh
def lapel(p):
  d=bulk(p);c=cut(p);y=p[:,1];b=np.interp(y,[1.08,1.20,1.42,1.44,1.62],[.0,.075,.125,.080,.085]);l=smax(smax(d-.052,-(d-.030),.004),smax(c-b,-c+.002,.004),.004);return smax(l,smax(1.10-y,y-1.66,.01),.004)
def trousers(p):
  _,l=limbs(p);d=bulk(p)+crease(p);q=sym(p);sh=smax(d-.024,-(d-.004),.004);return smax(smax(sh,p[:,1]-.90+.03*(p[:,2]>0),.004),np.where(p[:,1]<.45,.20+rag(p)*1.2-p[:,1],-1.),.004)*1.+np.where(isarm(p),1.,0)
def belt(p):d=bulk(p);return smax(smax(d-.040,-(d-.015),.004),np.abs(p[:,1]-.885)-.030,.006)+np.where(isarm(p),1.,0)
def cuffs(p):q=sym(p);a=(q-R_('h'))@AD;d,_=limbs(p);return smax(smax(d-.022,-(d-.002),.004),np.abs(a+.045)-.034,.006)+np.where(isarm(p),0,1.)
def rings(p):
  q=sym(p);h=R_('h');o=[]
  for i in(0,1,3):k=h+AD*.115+[.010,0,-.075+i*.050];v=q-k;a=v@AD;r=np.linalg.norm(v-a[:,None]*AD,axis=1);o.append(smax(np.abs(a)-.011,np.abs(r-.040)-.006,.003));o.append(ell(q,k+[.050,.02,0],(.014,.020,.020)))
  return np.min(o,0)
SC=[((.11,1.45,-.37),(.03,1.18,-.36)),((.17,1.42,-.36),(.10,1.16,-.36)),((-.20,1.10,-.30),(-.08,.95,-.33)),((-.26,1.40,-.33),(-.17,1.26,-.36))]
cuts=lambda p:np.max([np.exp(-(cap(p*[1,1,.15],np.array(a)*[1,1,.15],np.array(b)*[1,1,.15],0,0)/(.0125+.0030*n3(p,46)))**2) for a,b in SC],0)*(p[:,2]<-.12)*(np.abs(p[:,0])<.4)
def bareskin(p):
  """1 where he has skin and not coat"""
  q=sym(p);x,y,z=q.T;face=sm(.012,-.012,ell(q,(0,1.700,-.33),(.118,.158,.125)))*(z<-.18);ch=sm(.03,-.02,np.hypot(x/.36,(y-1.20)/.34)-1+.05*n3(p,22))*(z<-.04);h=sm(-.01,.03,(q-R_('h'))@AD)*isarm(p)*1.;f=sm(.13,.09,y);e=sm(.150,.160,x)*sm(1.70,1.72,y);return np.clip(np.maximum.reduce([face,ch,h,f,e]),0,1)
silver=lambda p:sm(.05,.20,p[:,2]+.10*sm(1.3,1.7,p[:,1]))*sm(.85,1.05,p[:,1])*sm(1.80,1.62,p[:,1])*(np.abs(p[:,0])<.52)
def colour(p):
  b=bareskin(p);k=mix(np.repeat(hx('#1b1819')[None],len(p),0),hx('#9a9894'),silver(p)*.95);s=mix(np.repeat(hx('#38302f')[None],len(p),0),hx('#241e1f'),.5+.5*n3(p,40));lip=np.exp(-((p[:,1]-YM(p))/.010)**2)*(p[:,2]<-.25)*(np.abs(p[:,0])<.12);s=mix(s,hx('#5a4643'),np.exp(-(np.linalg.norm(p-[0,1.655,-.40],axis=1)/.07)**2)*.35);s=mix(s,hx('#120c0c'),lip*.8);c=mix(k,s,b);c=mix(c,hx('#7a4a44'),np.exp(-(cap(p,(.105,1.90,-.29),(.045,1.70,-.36),0,0)/.0055)**2)*.8*(p[:,1]>1.55));return mix(c,hx('#1d0f0e'),cuts(p)*.9)
def length(p):return .034+.024*sm(1.74,1.86,p[:,1])*sm(-.27,-.18,p[:,2])+.030*sm(1.75,1.55,p[:,1])+.030*isarm(p)*sm(.15,.5,al(p))+.022*silver(p)-.012*sm(1.70,1.80,p[:,1])
def flow(p):
  a=isarm(p)[:,None];s=np.sign(p[:,:1]);f=np.where(a,np.concatenate([s*S55,-C55+0*s,.25+0*s],1),np.concatenate([.15*s,-1+0*s,.18+0*s],1));h=(p[:,1]>1.70)[:,None];return np.where(h,np.concatenate([.2*s,.25-1.1*sm(-.12,.02,p[:,2])[:,None],1+0*s],1),f)
def weights(P):
  seg=[];q=lambda k:np.array(J[k],float);seg=[(q('hips')+[0,-.05,0],q('spine'),.30),(q('spine'),q('chest'),.33),(q('chest'),q('chest')+[0,.30,.02],.42),(q('head')+[0,.05,.02],q('head')+[0,.22,-.02],.17),(np.array([0,9.,0]),np.array([0,9.1,0]),.1)]
  for s,t in(('L',-1),('R',1)):d=np.array([t*S55,-C55,0]);seg+=[(q('sh'+s),q('el'+s),.165),(q('el'+s),q('h'+s),.14),(q('h'+s)+d*.03,q('h'+s)+d*.18,.12)]
  for s in'LR':seg+=[(q('th'+s)+[0,-.06,0],q('kn'+s),.17),(q('kn'+s),q('ft'+s),.13),(q('ft'+s)+[0,-.03,0],q('ft'+s)+[0,-.04,-.18],.09)]
  W=np.stack([np.exp(-7.*np.maximum(np.linalg.norm(P-a-np.clip(((P-a)@(b-a))/((b-a)@(b-a)),0,1)[:,None]*(b-a),axis=1)/r-.35,0)) for a,b,r in seg],1);W[:,3]*=1+30*sm(1.60,1.70,P[:,1])*sm(.02,-.06,P[:,2]);W=W**2;W[W<.02*W.max(1,keepdims=True)]=0;return W/W.sum(1,keepdims=True)
def soil(P):
  """ivory cloth that has been through it: grey with the street at the hems, brown with old blood here and there"""
  c=mix(np.repeat(hx('#dde3ee')[None],len(P),0),hx('#c0c8d6'),.5+.5*n3(P,14));e=np.where(isarm(P),sm(.42,.62,al(P)),sm(.42,.18,P[:,1]));c=mix(c,hx('#5a5146'),np.clip(e*(.65+.35*n3(P,30)),0,1)*.85);b=sm(.62,.85,n3(P+[.3,.1,.2],9)*.6+n3(P,37)*.4);b=b*(1-np.exp(-(np.hypot(P[:,0]/.24,(P[:,1]-.66)/.17))**4));c=mix(c,hx('#4a1512'),b*.85);return mix(c,hx('#2a2622'),sm(-.35,.0,-np.abs(P[:,1]-.79)*6)*.35*(P[:,1]>.7))
def one(b):
  def f(P):w=np.zeros((len(P),17));w[:,BONES.index(b)]=1;return w
  return f
def build(fine=1.,suit=1):
  O=[];h0=.022/min(fine,1.6);add=lambda name,f,lo,hi,h,tri,C,rough,metal=0,W=weights,**k:(lambda m:O.append(dict(name=name,P=m[0],N=m[1],F=m[2],C=C(m[0]) if callable(C) else np.repeat(hx(C)[None],len(m[0]),0),rough=rough,metal=metal,W=W(m[0]),**k)))(mesh(f,lo,hi,h,int(tri*fine**2)))
  add('body',body,(-1.25,-.08,-.50),(1.25,1.95,.55),h0,15000,colour,.66,coat=1);hs=.0085/min(fine,1.5);add('head',upper,(-.23,1.48,-.47),(.23,2.05,.10),hs,9000,colour,.58,W=lambda P:(lambda w,k:w*(1-k)+one('head')(P)*k)(weights(P),1.),coat=1);add('jaw',lower,(-.23,1.48,-.47),(.23,1.70,.10),hs,2600,colour,.58,W=one('jaw'),coat=1)
  for o in O[1:]:c=skull(o['P'])<-.006;o['C'][c]=hx('#3d0d10');o['cut']=c
  O[0]['cut']=skull(O[0]['P'])<-.01
  g='#d9a03c'
  if suit:
    ck=lambda P:soil(P);add('jacket',jacket,(-1.05,.62,-.55),(1.05,1.96,.58),h0*.9,11000,ck,.62,cloth=1);add('lapel',lapel,(-.55,1.05,-.55),(.55,1.72,.40),h0*.55,2600,'#0c0c0f',.30,cloth=1)
  zq=np.linspace(-.6,0,400);BZ=float(zq[np.argmax(bulk(np.stack([0*zq,0*zq+.885,zq],1))<.044)]);lm=lambda v:v
  add('trousers',trousers,(-.60,.12,-.40),(.60,.96,.50),h0*.75,9000,soil,.72,cloth=1);add('belt',belt,(-.50,.83,-.42),(.50,.94,.48),h0*.6,1500,'#0b0a0a',.35);add('buckle',lambda p:smax(np.abs(np.max(np.abs((p-[0,.885,-.255])*[1,1.25,0]),axis=1)-.050)-.012,np.abs(p[:,2]+.262)-.014,.004) if 0 else smin(ell(p,(0,.885,BZ),(.085,.062,.024)),ell(p,(0,.885,BZ-.018),(.052,.038,.020)),.004),(-.10,.80,BZ-.06),(.10,.97,BZ+.04),.007,500,g,.2,.95,W=one('hips'))
  add('cuffs',cuffs,(-1.15,.45,-.25),(1.15,.85,.25),h0*.6,2200,g,.24,.95);add('rings',rings,(-1.2,.40,-.18),(1.2,.62,.16),.0085,2200,g,.2,.95)
  # a chain you could moor a boat with
  n=30;P=[]
  for i in range(n):u=(i/(n-1)-.5)*2;P.append([.235*np.sin(u*1.5),1.62-.37*(1-abs(u)**2.1),0])
  P=np.array(P);zs=np.linspace(-.6,.1,240);z=[]
  for x,y,_ in P:d=bulk(np.stack([0*zs+x,0*zs+y,zs],1));z.append(zs[np.argmax(d<(.074 if suit and abs(x)>.055 else .030))])
  P[:,2]=z;P[:,2]=np.convolve(np.pad(P[:,2],2,'edge'),[.2]*5,'valid');L=[]
  if not suit:# round the back of the neck, where the collar would have hidden it
    G=np.array([[.262,1.675,-.09],[.262,1.73,.0],[.215,1.79,.10],[.11,1.82,.17],[0,1.83,.19]]);step=np.linalg.norm(np.diff(P,axis=0),axis=1).mean()
    for _ in range(12):
      g_=np.stack([bulk(G+np.eye(3)[i]*1e-3)-bulk(G-np.eye(3)[i]*1e-3) for i in range(3)],1)/2e-3;G=G-(bulk(G)-.026)[:,None]*g_/np.maximum((g_**2).sum(1),.2)[:,None]
    from scipy.interpolate import CubicSpline as CS;e_=P[-1];Q=np.concatenate([[e_],G]);s_=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]);R_x=CS(s_,Q)(np.arange(1,int(s_[-1]/step)+1)*step);mid=P[n//2].copy();P=np.concatenate([(R_x*[-1,1,1])[::-1],P,R_x]);n=len(P);P=np.concatenate([P])
  outw=lambda c:unit(np.array([bulk((c+np.eye(3)[i]*1e-3)[None])[0]-bulk((c-np.eye(3)[i]*1e-3)[None])[0] for i in range(3)]))
  for i,c in enumerate(P):
    t=unit(P[min(i+1,n-1)]-P[max(i-1,0)]);o=np.array([0,0,-1.]) if suit else outw(c);s_=unit(np.cross(t,o));o=np.cross(s_,t);b=s_ if i%2 else unit(o+.6*s_);a=np.linspace(0,2*np.pi,11);R=[c+t*.0245*np.cos(x)+b*.0165*np.sin(x) for x in a];L+=[(R[j],R[j+1],.0072,.0072) for j in range(10)]
  add('chain',tubes(L),P.min(0)-.05,P.max(0)+.05,.0062,5200 if suit else 7400,g,.22,.95,W=one('chest'));m=P[np.argmin(P[:,1])]*[0,1,1]-[0,.085,.012];add('medal',lambda p:(lambda v:smin(smax(np.hypot(v[:,0],v[:,1])-.066,np.abs(v[:,2])-.010,.004),smin(tubes([((.022,-.036,-.012),(.022,.036,-.012),.008,.008),((.016,0,-.012),(-.026,.036,-.012),.008,.008),((.016,0,-.012),(-.026,-.036,-.012),.008,.008)])(v),np.abs(np.hypot(np.hypot(v[:,0],v[:,1])-.062,v[:,2]+.006))-.007,.002),.003))(p-m),m-.08,m+.08,.0055,2200,g,.22,.95,W=one('chest'))
  A=np.array([.055,1.612,-.375]);B=np.array([.135,1.585,-.560]);add('cigar',lambda p:cap(p,A,B,.0155,.0175),(.02,1.55,-.60),(.17,1.65,-.34),.0055,600,lambda P:(lambda t:mix(mix(np.repeat(hx('#5a3820')[None],len(P),0),hx(g),((t>.32)&(t<.44))*1.),hx('#ff7a2a'),sm(.93,.96,t)))(((P-A)@(B-A))/((B-A)@(B-A))),.8,W=one('jaw'))
  T=[[],[]]
  for q in(-1,1):
    for x,h,up in((.050,.040,1),(.030,.020,1),(.011,.021,1),(.043,.036,0),(.022,.019,0)):
      X=q*x;pr=np.array([[X,0,-.46+i*.004] for i in range(60)]);pr[:,1]=YM(pr)+(.012 if up else -.012);b=pr[np.argmax(skull(pr)<-.012)];s=1 if up else -1;T[1-up].append((b+[0,s*.008,0],b+[0,-s*h,-.004],.0085,.0022 if h>.03 else .0072))
  for nm,l,b in(('teethU',T[0],'head'),('teethL',T[1],'jaw')):A_=np.array([[q[0],q[1]] for q in l]).reshape(-1,3);add(nm,tubes(l),A_.min(0)-.015,A_.max(0)+.015,.0038,900,lambda P,b=b:np.where(((P[:,0]>.038)&(b=='head'))[:,None],hx(g),hx('#e2d5b4')),.3,W=one(b))
  for q in(-1,1):
    n_,m_=14,20;th=np.linspace(0,np.pi,n_+1);ph=np.linspace(0,2*np.pi,m_+1);D=np.array([[np.sin(a)*np.cos(b),np.sin(a)*np.sin(b),-np.cos(a)] for a in th for b in ph]);F=np.array([[i*(m_+1)+j,(i+1)*(m_+1)+j+1,i*(m_+1)+j+1] for i in range(n_) for j in range(m_)]+[[i*(m_+1)+j,(i+1)*(m_+1)+j,(i+1)*(m_+1)+j+1] for i in range(n_) for j in range(m_)]);an=np.repeat(th,m_+1);P=D*ER+EY*[q,1,1];O.append(dict(name='eye',P=P,N=D,F=F,D=D,ang=an,C=np.where((an<.30)[:,None],hx('#050505'),np.where((an<.80)[:,None],hx('#b8ff3a'),hx('#4a2a18'))),rough=.10,metal=0,W=one('head')(P),glow=1))
  return O
def split(lo,hi,h,tri,f,keep,**k):return mesh(lambda p:smax(f(p),-keep(p),.002),lo,hi,h,tri)
def scars():
  """thin lines of the green, lying in the seams"""
  L=[]
  for j,(a,b) in enumerate(SC):
    a,b=np.array(a),np.array(b);n=9;u=np.linspace(0,1,n);Q=a+(b-a)*u[:,None];s=unit(np.cross(b-a,[0,0,1.]));Q=Q+s*(np.array([0,1,-1,.6,-.8,1,-.6,.5,0])*.0055)[:,None];zs=np.linspace(-.6,0,500)
    for q in Q:q[2]=zs[np.argmax(bulk(np.stack([0*zs+q[0],0*zs+q[1],zs],1))<.0015)]
    r=.0062*np.sin(np.pi*(.06+.88*u))**.6;L+=[(Q[i],Q[i+1],r[i],r[i+1]) for i in range(n-1)]
  return L
def wear(BI):
  """for the game. Each part says when it is worn: 0 with the suit, 1 always, 2 only once the jacket is gone"""
  import people as K,looks as L,gear as G,xatlas
  suit=build(1.,1);bare=[q for q in build(1.,0) if q['name'] in('chain','medal')];O=[(q,0 if q['name'] in('jacket','lapel','chain','medal') else 1) for q in suit]+[(q,2) for q in bare];out=[];rng=np.random.default_rng(6)
  # fists and feet finer than the rest of him: the joins are under the gold and up the trouser legs
  bx=[q for q in O if q[0]['name']=='body'][0];O.remove(bx);ha=lambda p:np.where(isarm(p),(sym(p)-R_('h'))@AD+.046,-1.);fo=lambda p:.26-p[:,1]
  def piece(n,k,lo,hi,h,tri):
    P,N,F=split(lo,hi,h,tri,body,k);C=colour(P);O.append((dict(name=n,P=P,N=N,F=F,C=C,rough=.66,metal=0,W=weights(P),cut=skull(P)<-.01),1))
  piece('body',lambda p:np.minimum(-ha(p)+.008,p[:,1]-.245),(-1.25,.20,-.50),(1.25,1.95,.55),.022,13000);piece('hands',ha,(-1.25,.35,-.20),(1.25,.66,.18),.0095,6400);piece('feet',fo,(-.62,-.06,-.36),(.62,.28,.26),.012,2800)
  P,N,F=mesh(tubes(scars()),(-.32,.90,-.50),(.24,1.50,-.10),.0052,1500);O.append((dict(name='scars',P=P,N=N,F=F,C=np.repeat(hx('#8dff3a')[None],len(P),0),rough=.4,metal=0,W=weights(P),glow=1),1))
  SZ=dict(body=(900,820),head=(560,460),jaw=(260,200),jacket=(860,640),lapel=(300,260),trousers=(620,460),hands=(420,340),feet=(280,240),belt=(260,80))
  for q,g in O:
    n=q['name'];P=q['P']
    if n in('jacket','trousers','lapel','belt'):# cloth is seen from both sides anyway: the lining would only come through at the knees
      F=q['F'];c=P[F].mean(1);e=np.eye(3)*1e-3;gd=np.stack([bulk(c+e[i])-bulk(c-e[i]) for i in range(3)],1);nn=np.einsum('ij,ij->i',unit(q['N'][F].mean(1)),unit(gd));F=F[nn>-.35];u,iv=np.unique(F,return_inverse=True);q={**q,'P':P[u],'N':q['N'][u],'C':q['C'][u],'W':q['W'][u],'F':iv.reshape(-1,3)};P=q['P']
    if n in SZ:
      vm,ix,uv=xatlas.parametrize(P.astype(np.float32),q['F'].astype(np.uint32),q['N'].astype(np.float32));cu=None if q.get('cut') is None else q['cut'][vm].astype(np.float32);cv=q['C'][vm].astype(np.float32)
      def pt(p,o,s_,P_,N_,ao,L_,K,n=n,cu=cu,cv=cv):
        r=P_.astype(float);f1=K.fbm(P_,60,4,0,371)
        if n in('body','head','jaw','hands','feet'):
          b=bareskin(r);c=colour(r);a=isarm(r);w=np.where(a,al(r),r[:,1]+.35*r[:,2]);s1=np.where(a,(sym(r)@np.array([C55,S55,0])),r[:,0]);s2=np.where(a,r[:,2],r[:,2]);st=K.fbm(np.stack([s1*95,w*11,s2*95],1),1.,4,0,373);s3=K.fbm(np.stack([s1*34,w*5,s2*34+3],1),1.,3,0,374)
          fur=c*(.50+.72*st+.34*s3)[:,None]+.022*(st-.5)[:,None];cr=K.fbm(P_,(48,70,48),4,1,375);po,_=K.cells(P_,150,376);sk=c*(.86+.30*f1)[:,None]*(1-.30*K.sm(.80,.95,cr))[:,None];c=mix(fur,sk,b);h=(1-b)*(.32+.5*st)+b*(.5-(cr-.6)*.5-K.sm(.5,.2,po)*.13)
          if cu is not None:c=mix(c,hx('#4a1015')*np.ones(3),p.at(cu))
        elif n in('jacket','trousers'):c=soil(r)*(.88+.24*f1)[:,None];sp=K.fbm(P_,(70,34,70),4,0,377)*.55+K.fbm(P_,6,2,0,379)*.45;c=mix(c,hx('#4a1512'),K.sm(.63,.67,sp)*.70*(np.abs(r[:,0])>.2));gr=K.fbm(P_,9,4,0,378);c=mix(c,hx('#5b5a5c'),K.sm(.48,.72,gr)*.42);a=isarm(r);u=np.where(a,np.arctan2(r[:,2],sym(r)@np.array([C55,S55,0])-.46*C55-1.48*S55)*.15,np.where(r[:,1]<.72,np.arctan2(r[:,2]-.10,np.abs(r[:,0])-.27)*.15,np.arctan2(r[:,0],np.where(r[:,2]<.02,-1,1)*(r[:,2]-.02)+.02)*.36));q=(u/.034)%1;c=mix(c,hx('#20222c'),np.exp(-((q-.5)/.075)**2)*.80);h=.5+.10*(f1-.5)
        else:c=np.stack([p.at(cv[:,j]) for j in range(3)],1)*(.75+.5*f1)[:,None];h=.4+.25*f1
        c=c*(.42+.58*ao)[:,None];return np.concatenate([c.clip(0,1),np.ones((len(P_),1))],1).astype(np.float32),np.clip(h,0,1).astype(np.float32)
      part=K.Part('k_'+n,P[vm],ix.astype(int),uv.astype(float),None,q['W'][vm],2 if n in('jacket','trousers') else 0,SZ[n],N=q['N'][vm],kind='gear',rough=.90 if n in('jacket','trousers') else q['rough'],metal=q['metal'],paint=pt,col=np.ones(3),glow=0)
    else:
      e=n=='eye';part=L.solidpart('k_'+n,P,q['N'],q['F'],np.clip(q['C']*(1.3 if q['metal']>.9 else 1.),0,1),q['rough'],q['metal'],'head',(90,90) if e else (110,80) if n in('chain','rings','cuffs') else (60,60),grain=0. if e else .08,uv=(lambda a,D:.5+.48*(a/np.pi)[:,None]*unit(D[:,:2]+1e-9))(q['ang'],q['D']) if e else None);part.W=q['W']
      if e:part.auxv=np.stack([0*P[:,0]+.10,0*P[:,0],np.where((q['ang']>.30)&(q['ang']<.80),.62,0.),0*P[:,0]],1)
      if n=='scars':part.glow=.85
    if n=='body':# nothing under the cloth to come poking out of it: his back and arms are only there once the jacket is off, his thighs never
      r=part.P[part.F].mean(1);tr=(r[:,1]<.84)&(r[:,1]>.27)&~isarm(r);jc=np.where(isarm(r),al(r)<.50,(r[:,1]>.93)&(np.linalg.norm((r-[0,1.70,-.10])*[1,.62,1],axis=1)>.225)&(cut(r)>.055));import copy
      for m,gg in((jc&~tr,2),(~jc&~tr,1)):
        u,iv=np.unique(part.F[m],return_inverse=True);z=copy.copy(part);z.name='k_body' if gg==1 else 'k_back';z.P,z.uv,z.N,z.W=part.P[u],part.uv[u],part.N[u],part.W[u];z.F=iv.reshape(-1,3);z.grp=gg;z.size=(620,560) if gg==1 else (720,680);z.paint=(lambda u,pt,cu,cv:lambda p,*a:pt(p,*a,cu=cu[u],cv=cv[u]))(u,pt,cu,cv);out.append(z)
      continue
    part.grp=g;out.append(part)
  # the coat: painted on, with real tufts laid over it. What the jacket covers only gets them when the jacket goes
  def tufts(nm,q,m_,g,keep,seed,wd=1.):
    V,N,T=q['P'],q['N'],q['F'];B=V[T];a=np.linalg.norm(np.cross(B[:,1]-B[:,0],B[:,2]-B[:,0]),axis=1);M=m_*9;i=rng.choice(len(T),M,p=a/a.sum());b=rng.dirichlet((1,1,1),M);r=(B[i]*b[...,None]).sum(1);o=unit((N[T[i]]*b[...,None]).sum(1));ok=(bareskin(r)<.30)&keep(r)&(cuts(r)<.2)
    if q.get('cut') is not None:ok&=~q['cut'][T[i]].any(1)
    j=np.flatnonzero(ok)[:m_];r,o=r[j],o[j];n=len(r);ln=length(r)*1.35*rng.uniform(.7,1.25,n);f=unit(flow(r))+rng.normal(0,.13,(n,3));f=unit(f-o*(f*o).sum(1,keepdims=True));t=np.linspace(0,1,3)[None,:,None];Q=r[:,None]-o[:,None]*.004+f[:,None]*ln[:,None,None]*t+o[:,None]*ln[:,None,None]*(.34*t-.25*t**2);C=colour(r);tn=np.clip(C[:,None]*rng.uniform(.85,1.25,(n,1,1))*np.array([.80,1.05,1.30])[None,:,None],0,1)
    W0=weights(r);z=G._ribbons(nm,Q,np.repeat(unit(o+f*.12)[:,None],3,1),np.clip(ln*.24,.0070,.0165)[:,None]*np.array([.9,1.,.55])[None]*wd,np.ones(n,int),tn,lambda P_:np.repeat(W0,6,0) if q['name']!='jaw' and q['name']!='head' else one('jaw' if q['name']=='jaw' else 'head')(P_),(620,150),seed=seed,rag=.10);z.metal=.06;z.rough=.72;z.slot=0;z.roots=None;z.grp=g;out.append(z)
  D={q['name']:q for q,_ in O};cov=lambda r:(jacket_(r)|((r[:,1]<.90)&(r[:,1]>.17)&~isarm(r)));jk=lambda r:jacket_(r)&(r[:,1]>.93)
  tufts('t_head',D['head'],1900,1,lambda r:r[:,1]>1.5,21,.8);tufts('t_jaw',D['jaw'],260,1,lambda r:r[:,1]>1.4,22,.8);tufts('t_arm',D['body'],1700,1,lambda r:~cov(r)&~((np.abs((sym(r)-R_('h'))@AD+.045)<.075)&isarm(r)),23);tufts('t_back',D['body'],2500,2,jk,24)
  for z in out:print('    ',z.name,z.grp,len(z.P),'v',len(z.F),'t')
  return out
def jacket_(p):return np.where(isarm(p),al(p)<.57,(p[:,1]>.74)&(np.linalg.norm((p-[0,1.70,-.10])*[1,.62,1],axis=1)>.17)&(cut(p)>-.01))
# ---- posing, for pictures
def eul(x,y,z):cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z);return np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
def pose(R,dy=0):
  par=dict(hips=None,spine='hips',chest='spine',head='chest',jaw='head');bz={}
  for s,q in(('L',-1),('R',1)):par.update({'sh'+s:'chest','el'+s:'sh'+s,'h'+s:'el'+s,'th'+s:'hips','kn'+s:'th'+s,'ft'+s:'kn'+s});bz['sh'+s]=q*.55;bz['th'+s]=q*.2
  B={};G={}
  for b in BONES:
    p=par[b];l=eul(0,0,bz.get(b,0));Bp=B[p] if p else (np.eye(3),np.zeros(3));Rb=Bp[0]@l;B[b]=(Rb,np.array(J[b],float));off=Bp[0].T@(B[b][1]-Bp[1]);Gp=G[p] if p else (np.eye(3),np.array([0,dy,0.]));G[b]=(Gp[0]@eul(*R.get(b,(0,0,bz.get(b,0)))),Gp[1]+Gp[0]@off)
  M=[(G[b][0]@B[b][0].T,G[b][1]-G[b][0]@B[b][0].T@B[b][1]) for b in BONES]
  return lambda P,W,v=0:sum(W[:,i,None]*(P@M[i][0].T+(0 if v else M[i][1])) for i in range(17))
STAND=dict(hips=(-.16,0,.02),spine=(-.05,.06,0),chest=(-.10,.05,0),head=(.24,-.08,0),jaw=(-.03,0,0),shL=(.22,0,-.42),shR=(.30,0,.46),elL=(.42,0,0),elR=(.55,0,0),hL=(.1,0,0),hR=(.1,0,0),thL=(.34,0,-.24),thR=(.12,0,.24),knL=(-.30,0,0),knR=(-.18,0,0),ftL=(.12,0,0),ftR=(.22,0,0))
RAGE=dict(hips=(.02,0,0),spine=(.10,0,0),chest=(.16,0,0),head=(.10,-.1,0),jaw=(-.62,0,0),shL=(.55,0,-1.15),shR=(.60,0,1.20),elL=(1.05,0,0),elR=(1.0,0,0),thL=(.30,0,-.30),thR=(.22,0,.30),knL=(-.46,0,0),knR=(-.42,0,0),ftL=(.14,0,0),ftR=(.18,0,0))
