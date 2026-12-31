"""the bosses' heads: sculpted as smooth solids (one for the skull, one for the jaw), coloured by region, with a short coat combed
back from the nose. Units: -z forward, y up, the skull is about 1.3 across; put() places it on the shoulders"""
import numpy as np
from bear import smin,smax,ell,cap,sym,mesh,rot
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));unit=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-9)
hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)])/255.
def mix(a,b,t):t=np.asarray(t)[:,None];return a*(1-t)+b*t
def tubes(L):
  """a solid from tapering segments (a,b,ra,rb)"""
  return lambda p:np.min([cap(p,*q) for q in L],0)
def bez(P,r,n=9):
  from scipy.interpolate import CubicSpline as C
  t=np.linspace(0,1,len(P));u=np.linspace(0,1,n);Q=C(t,np.array(P,float))(u);R=np.interp(u,np.linspace(0,1,len(r)),r);return[(Q[i],Q[i+1],R[i],R[i+1]) for i in range(n-1)]
flip=lambda L:L+[(np.array(a)*[-1,1,1],np.array(b)*[-1,1,1],c,d) for a,b,c,d in L]
class Beast:
  eye=(.262,.150,-.600);er=.088;iris='#c9812a';lid=.18;tilt=.30;k=.285;nosec='#141214';mouth=.27;teeth=();fur=(.028,.11);bare=lambda s,p:np.zeros(len(p),bool);jz=-.36;neckc='#141416';neckf=.11;neckr=(.50,.60);bite=1.
  ym=lambda s,p:-.225+.41*np.abs(p[:,0])**1.6
  def lids(s,p):
    q=sym(p)-np.array(s.eye);n=np.linalg.norm(q,axis=1);c,z=np.cos(s.tilt),np.sin(s.tilt);return smax(n-s.er*1.13,-(q[:,1]*c+q[:,0]*z-s.er*s.lid),.006)
  def solid(s,p):d=s.skull(p);d=smax(d,-(np.linalg.norm(sym(p)-np.array(s.eye),axis=1)-s.er*1.06),.02);return smin(d,s.lids(p),.018)
  def low(s,p):# <0: belongs to the jaw
    return smax(p[:,1]-s.ym(p),p[:,2]-s.jz-.25*np.clip(p[:,1]+.25,-1,0)*0,.02)
  def upper(s,p):return smax(s.solid(p),-(s.low(p)-.003),.008)
  def lower(s,p):return smax(s.solid(p),s.low(p)+.003,.008)
  def extra(s):return[]
class Panda(Beast):
  fur=(.028,.113);bite=.42;jz=-.50
  def skull(s,p):
    q=sym(p);d=ell(p,(0,.16,.06),(.70,.62,.68));d=smin(d,ell(q,(.40,-.10,-.10),(.40,.42,.46)),.24);d=smin(d,ell(p,(0,-.30,-.10),(.46,.30,.50)),.22);d=smin(d,cap(p,(0,-.02,-.40),(0,-.09,-.80),.34,.235),.18);d=smin(d,ell(q,(.13,-.16,-.86),(.17,.13,.15)),.09);d=smin(d,ell(p,(0,-.30,-.74),(.20,.10,.17)),.09)
    e=ell(q,(.545,.63,.08),(.215,.215,.12),rz=-.45);e=smax(e,-ell(q,(.555,.645,-.045),(.135,.135,.10),rz=-.45),.05);return smin(d,e,.07)
  nose=lambda s,p:smin(ell(p,(0,.045,-1.005),(.115,.068,.070)),ell(p,(0,-.01,-1.02),(.055,.055,.045)),.04)
  def black(s,p):
    q=sym(p);a=sm(1.08,.92,np.hypot(((q[:,0]-.285)*.80+(q[:,1]-.095)*.60)/.165,(-(q[:,0]-.285)*.60+(q[:,1]-.095)*.80)/.245))*(q[:,2]<-.25);return np.maximum(a,sm(.40,.46,p[:,1]-.62*(.62-np.abs(p[:,0])))*(np.abs(p[:,0])>.36))
  def colour(s,p):return mix(hx('#e6dfd2'),hx('#1a1a1c'),s.black(p))
  def length(s,r):return .028+.085*sm(-.75,.0,r[:,2])*(1-.45*sm(.45,.6,r[:,1]))+.06*sm(.30,.6,np.abs(r[:,0]))*sm(.1,-.3,r[:,1])
  def extra(s):
    O=[];g=dict(rough=.22,metal=.95,col='#d9a03c');th=.0145
    for q in(-1,1):
      P=[]
      for i in range(10):a=i*np.pi/5+np.pi/2;R=.255 if i%2==0 else .135;v=np.array([R*np.cos(a),R*np.sin(a),0]);y=-q*.22;P.append(np.array([v[0]*np.cos(y),v[1],-v[0]*np.sin(y)])+[q*.285,.150,-.815])
      P=np.array(P);c=P.mean(0);O.append(dict(name='lens',P=np.r_[P,[c-[0,0,.02]]],F=np.array([[i,10,(i+1)%10] for i in range(10)]),rough=.10,metal=.55,col='#e0267a'));O.append(dict(name='frame',f=tubes([(P[i],P[(i+1)%10],th,th) for i in range(10)]),box=(P.min(0)-.03,P.max(0)+.03),h=.009,tri=1100,**g))
    y0=.215;O.append(dict(name='arms',f=tubes(flip([((.525,.225,-.76),(.665,.23,-.55),.011,.011),((.665,.23,-.55),(.72,.25,.12),.011,.011),((.035,.17,-.875),(.15,.20,-.86),.011,.011),((0,.165,-.878),(.035,.17,-.875),.011,.011)])),box=((-.78,.12,-.92),(.78,.29,.16)),h=.0095,tri=1100,**g));return O
class Stag(Beast):
  eye=(.352,.215,-.335);er=.092;iris='#8a4614';lid=.42;tilt=-.30;mouth=.16;bite=.55;fur=(.022,.05);jz=-.50;k=.300;neckc='#4a2f1c';neckr=(.36,.44);neckf=.09
  ym=lambda s,p:-.215+.10*sm(-1.0,-.5,p[:,2])+.5*np.abs(p[:,0])**1.8
  def skull(s,p):
    q=sym(p);d=ell(p,(0,.17,.05),(.43,.43,.52));d=smin(d,cap(p,(0,.13,-.25),(0,-.09,-.98),.325,.180),.20);d=smin(d,ell(p,(0,-.05,-1.02),(.205,.165,.17)),.08);d=smin(d,ell(q,(.24,-.05,-.18),(.24,.30,.36)),.18);d=smin(d,cap(p,(0,-.12,-.30),(0,-.215,-.88),.20,.115),.09);d=smin(d,ell(q,(.27,.315,-.30),(.13,.07,.16),rz=-.25),.08)
    e=ell(q,(.66,.40,.14),(.33,.125,.075),rz=.32,ry=-.35);e=smax(e,-ell(q,(.68,.40,.06),(.25,.075,.055),rz=.32,ry=-.35),.03);return smin(d,e,.07)
  nose=lambda s,p:smax(smin(ell(p,(0,.0,-1.125),(.135,.080,.075)),ell(p,(0,-.07,-1.13),(.07,.06,.05)),.04),-ell(sym(p),(.072,.0,-1.195),(.026,.020,.04)),.01)
  def colour(s,p):
    q=sym(p);b=mix(hx('#6b4527'),hx('#3c2414'),sm(.18,.42,p[:,1]+.25*(p[:,2]+.4))*(q[:,0]<.26));b=mix(b,hx('#c9ab84'),np.maximum(sm(-.12,-.24,p[:,1])*.85,np.exp(-((q[:,0]-.17)/.10)**2-((p[:,1]+.05)/.10)**2)*(p[:,2]<-.85)*.8));b=mix(b,hx('#d8c3a0'),np.exp(-(np.linalg.norm(q-np.array(s.eye),axis=1)/.135)**6)*.55);return mix(b,hx('#e0cdb0'),sm(.02,-.03,ell(q,(.68,.40,.05),(.24,.07,.06),rz=.32,ry=-.35))*.7)
  def length(s,r):return .022+.05*sm(-.8,.1,r[:,2])*sm(.75,.45,np.abs(r[:,0]))
  def extra(s):
    main=bez([(.17,.54,.10),(.36,.86,.26),(.70,1.20,.30),(.92,1.62,.12),(.86,2.02,-.12)],[.085,.075,.066,.052,.018],14);L=main[:];tip=[(.86,2.02,-.12)]
    for i,to,b in((1,(.22,.98,-.42),(.22,.84,-.18)),(5,(.62,1.42,-.42),(.66,1.18,-.12)),(8,(1.22,1.72,-.12),(1.05,1.46,.10)),(10,(.60,1.92,-.30),(.76,1.72,-.04)),(3,(.62,.98,.62),(.52,.96,.42))):L+=bez([main[i][0],b,to],[main[i][2]*.80,.045,.014],8);tip.append(to)
    T=np.array(tip);T=np.r_[T,T*[-1,1,1]];from scipy.spatial import cKDTree;t=cKDTree(T);A=tubes(flip(L));gr=lambda p:.004*np.sin(np.arctan2(p[:,0],p[:,2])*9+p[:,1]*14)
    O=[dict(name='antlers',f=lambda p:smax(A(p)+gr(p),-(t.query(p)[0]-.15),.004),box=((-1.35,.42,-.55),(1.35,2.12,.75)),h=.020,tri=5200,rough=.62,metal=0,colf=lambda p:mix(hx('#6a4c30'),hx('#c9ad84'),sm(.55,1.7,p[:,1])),col='#a58660'),dict(name='tips',f=lambda p:smax(A(p)-.008,t.query(p)[0]-.165,.004),box=((-1.35,.5,-.55),(1.35,2.12,.75)),h=.012,tri=2600,rough=.22,metal=.95,col='#d9a03c')]
    R=[]
    for a in(0,.8):# rings on the ear, a stud chain between the main beams would swing: rings only
      c=np.array([.80+a*.07,.36+a*.03,.10]);n=22;R+=[(c+[.0,.045*np.cos(i/n*6.283),.045*np.sin(i/n*6.283)],c+[.0,.045*np.cos((i+1)/n*6.283),.045*np.sin((i+1)/n*6.283)],.010,.010) for i in range(n)]
    O.append(dict(name='earrings',f=tubes(R),box=((.76,.28,.02),(.90,.46,.18)),h=.006,tri=900,rough=.2,metal=.95,col='#d9a03c'));return O
class Coon(Beast):
  eye=(.235,.150,-.490);er=.085;iris='#d9a21e';lid=.12;tilt=-.25;mouth=.17;k=.300;neckc='#55524f';neckr=(.38,.42);neckf=.10;fur=(.03,.15);jz=-.40
  ym=lambda s,p:-.200+.10*sm(-.95,-.5,p[:,2])+.75*np.abs(p[:,0])**1.6
  def skull(s,p):
    q=sym(p);d=ell(p,(0,.14,.06),(.62,.52,.58));d=smin(d,ell(q,(.40,-.08,-.02),(.34,.34,.38)),.22);d=smin(d,cap(p,(0,.05,-.35),(0,-.075,-.93),.285,.125),.20);d=smin(d,ell(p,(0,-.22,-.20),(.36,.26,.44)),.18);d=smin(d,cap(p,(0,-.16,-.45),(0,-.185,-.82),.16,.085),.07);d=smin(d,ell(q,(.24,.27,-.46),(.15,.06,.10),rz=.30),.08)
    e=ell(q,(.44,.63,.10),(.175,.235,.095),rz=-.30);e=smax(e,-ell(q,(.45,.64,.01),(.115,.17,.08),rz=-.30),.04);return smin(d,e,.07)
  nose=lambda s,p:smin(ell(p,(0,-.030,-1.050),(.085,.062,.060)),ell(p,(0,-.075,-1.05),(.04,.04,.035)),.03)
  def colour(s,p):
    q=sym(p);x,y,z=q.T;f=sm(.05,-.15,z);b=mix(hx('#8b8781'),hx('#5d5955'),sm(.2,.55,y));m=sm(1.12,.90,np.hypot(((x-.32)*.88+(y-.05)*.47)/.30,(-(x-.32)*.47+(y-.05)*.88)/.150))*f;wb=sm(1.1,.8,np.hypot((x-.27)/.27,(y-.31-.12*(x-.2))/.075))*f;ws=sm(1.1,.8,np.hypot((x-.36)/.30,(y+.17-.18*(x-.3))/.11))*f;mz=sm(-.60,-.70,z);br=sm(.075,.045,x)*sm(-.12,.02,y)*sm(-.3,-.45,z);b=mix(b,hx('#ece7dd'),np.clip(wb+ws+mz*.95,0,1));b=mix(b,hx('#191719'),np.clip(m,0,1));b=mix(b,hx('#3a3636'),br*.9);er=(y>.52)&(x>.25);rim=sm(.05,.12,np.abs(ell(q,(.45,.64,.01),(.115,.17,.08),rz=-.30)));return mix(b,hx('#d8d2c8'),er*(1-rim)*.0+er*sm(.80,.84,y+.1*x)*.9)
  def length(s,r):return .030+.085*sm(-.7,.0,r[:,2])*sm(.75,.5,r[:,1])+.12*sm(.35,.6,np.abs(r[:,0]))*sm(.25,-.1,r[:,1])
  def extra(s):# aviators, pushed up on the forehead
    O=[];g=dict(rough=.22,metal=.95,col='#d9a03c')
    for q in(-1,1):
      a=np.linspace(0,2*np.pi,26,endpoint=False);X=.175*np.cos(a)*(1+.10*np.sin(a));Y=.135*np.sin(a)-.02*(np.cos(a)*-1)*(np.sin(a)<0);tl=.75;P=np.stack([q*(.205+X),.470+Y*np.cos(tl),-.485+Y*np.sin(tl)+.42*np.abs(X+.06)**1.5+.10*np.maximum(X,0)],1);c=P.mean(0);n=len(P);O.append(dict(name='lens',P=np.r_[P,[c-[0,-.012,.020]]],F=np.array([[i,n,(i+1)%n] if q>0 else [i,(i+1)%n,n] for i in range(n)]),rough=.08,metal=.6,col='#4a2f10'));O.append(dict(name='frame',f=tubes([(P[i],P[(i+1)%n],.0115,.0115) for i in range(n)]),box=(P.min(0)-.03,P.max(0)+.03),h=.0085,tri=1000,**g))
    O.append(dict(name='arms',f=tubes(flip([((.385,.50,-.40),(.60,.40,.02),.010,.010),((0,.50,-.525),(.045,.50,-.52),.010,.010)])),box=((-.65,.36,-.56),(.65,.54,.06)),h=.0095,tri=800,**g));return O
class Pig(Beast):
  eye=(.235,.190,-.535);er=.070;iris='#6fa0c8';lid=.02;tilt=.40;mouth=.22;k=.300;nosec='#d08a86';neckc='#c98a80';neckr=(.50,.50);neckf=0;fur=(.02,.02);jz=-.38
  ym=lambda s,p:-.300+.10*sm(-.95,-.5,p[:,2])+.55*np.abs(p[:,0])**1.7
  def skull(s,p):
    q=sym(p);d=ell(p,(0,.16,.05),(.62,.58,.62));d=smin(d,ell(q,(.36,-.22,-.12),(.38,.36,.42)),.20);d=smin(d,ell(p,(0,-.42,-.10),(.48,.26,.46)),.18);d=smin(d,cap(p,(0,.02,-.45),(0,-.03,-.84),.245,.205),.16);d=smin(d,cap(p,(0,-.28,-.42),(0,-.30,-.74),.19,.11),.08);d=smin(d,ell(q,(.24,.315,-.52),(.17,.065,.11),rz=-.32),.07);x,y,z=p.T;d=d-.010*np.sin((y+.3*np.abs(x))*60)*np.exp(-((z+.68)/.10)**2)*sm(-.05,.08,y)
    e=ell(q,(.52,.60,-.10),(.20,.27,.070),rz=-.55,rx=.65);e=smax(e,-ell(q,(.52,.575,-.175),(.13,.19,.05),rz=-.55,rx=.65),.03);return smin(d,e,.06)
  def nose(s,p):x,y,z=p.T;d=smax(np.hypot(x/1.12,(y+.02))-.205,np.abs(z+.93)-.075,.05);return smax(d,-ell(sym(p),(.080,-.015,-1.02),(.050,.078,.120),rz=-.2),.02)
  def colour(s,p):
    q=sym(p);n=.5+.5*np.sin(p[:,0]*9+2*np.sin(p[:,1]*7))*np.sin(p[:,2]*8+p[:,1]*5);b=mix(hx('#dda094'),hx('#cf8578'),n*.6);b=mix(b,hx('#c2675f'),np.exp(-((q[:,0]-.38)/.17)**2-((p[:,1]+.10)/.15)**2)*sm(0,-.3,p[:,2])*.6);b=mix(b,hx('#b9625c'),np.exp(-(np.linalg.norm(q-np.array(s.eye),axis=1)/.125)**6)*.5);return mix(b,hx('#b7615a'),sm(.02,-.04,ell(q,(.52,.575,-.175),(.13,.19,.05),rz=-.55,rx=.65))*.6)
  def length(s,r):return .035+0*r[:,0]
  def extra(s):
    O=[];g=dict(rough=.22,metal=.95,col='#d9a03c');c=np.array([.235,.185,-.655]);n=28;a=np.linspace(0,2*np.pi,n,endpoint=False);P=np.stack([c[0]+.125*np.cos(a),c[1]+.125*np.sin(a),c[2]+.35*(.125*np.cos(a))],1);O.append(dict(name='monocle',f=tubes([(P[i],P[(i+1)%n],.0135,.0135) for i in range(n)]+bez([(.355,.15,-.60),(.45,-.10,-.62),(.44,-.42,-.55),(.36,-.80,-.48)],[.006]*4,14)),box=((.09,-.83,-.74),(.50,.33,-.44)),h=.0085,tri=1500,**g))
    def hat(p):x,y,z=(rot(p-np.array([0,.66,.02]),rz=.10,rx=.06)).T;r=np.hypot(x,z);crown=smax(np.abs(y-.30)-.34,r-(.375+.10*np.clip(y,0,1)**1.5),.025);brim=smax(np.abs(y+.03-.16*np.clip(np.abs(x)-.3,0,1))-.020,np.hypot(x,z)-.60,.02);return smin(crown,brim,.03)
    def hc(p):y=rot(p-np.array([0,.66,.02]),rz=.10,rx=.06)[:,1];return mix(np.repeat(hx('#121216')[None],len(p),0),hx('#a3182a'),sm(.02,.03,y)*sm(.17,.16,y))
    O.append(dict(name='hat',f=hat,box=((-.68,.50,-.66),(.68,1.40,.70)),h=.020,tri=3000,rough=.34,metal=0,colf=hc,col='#121216'))
    A=np.array([.10,-.268,-.80]);B=np.array([.23,-.30,-1.22]);O.append(dict(name='cigar',f=lambda p:cap(p,A,B,.036,.040),box=((.04,-.36,-1.28),(.29,-.21,-.76)),h=.010,tri=700,rough=.8,metal=0,colf=lambda p:(lambda t:mix(mix(np.repeat(hx('#5a3820')[None],len(p),0),hx('#d9a03c'),(t>.30)*(t<.42)*1.),hx('#ff7a2a'),sm(.93,.96,t)))(((p-A)@(B-A))/((B-A)@(B-A))),col='#5a3820',bone='jaw'));return O
ALL=dict(panda=Panda,stag=Stag,coon=Coon,pig=Pig)
def build(id,fine=1.):
  """meshes in head units: list of dict(name,P,N,F,C (per vertex), rough, metal, bone, coat)"""
  s=ALL[id]();out=[]
  if id=='stag':x=np.linspace(.2,.6,200);d=s.skull(np.stack([x,0*x+s.eye[1],0*x+s.eye[2]],1));s.eye=(float(x[np.argmax(d>0)])-s.er*.42,s.eye[1],s.eye[2])
  lo,hi=(-1.08,-.95,-1.2),(1.08,1.12,1.0)
  for nm,f,b in(('head',s.upper,'head'),('jaw',s.lower,'jaw')):
    V,N,T=mesh(f,lo,hi,.030/fine,int((13000 if b=='head' else 3600)*fine**2));cut=(s.solid(V)<-.022);C=s.colour(V);C[cut]=hx('#4a1015');lip=np.exp(-((V[:,1]-s.ym(V))/.026)**2)*(V[:,2]<s.jz+.03)*(np.abs(V[:,0])<s.mouth+.06);C=mix(C,hx('#1a0f10') if id!='pig' else hx('#7a3230'),np.clip(lip*1.3,0,1)*.92);out.append(dict(name=nm,P=V,N=N,F=T,C=C,rough=.72 if id!='pig' else .50,metal=0,bone=b,coat=1,cut=cut,lip=lip))
  nk=lambda p:smin(cap(p,(0,-.25,.14),(0,-.92,.34),*s.neckr),ell(p,(0,-.98,.30),(s.neckr[1]*1.12,.30,.50)),.3);V,N,T=mesh(nk,(-1.25,-1.5,-.8),(1.25,.4,1.35),.055/fine,int(1800*fine**2));out.append(dict(name='neck',P=V,N=N,F=T,C=np.repeat(hx(s.neckc)[None],len(V),0),rough=.8,metal=0,bone='neck',coat=2 if s.neckf else 0,cut=s.solid(V)<-.02,lip=np.zeros(len(V))))
  V,N,T=mesh(s.nose,(-.27,-.26,-1.24),(.27,.22,-.82),.012/min(fine,1.5),int(1300*fine**2));out.append(dict(name='nose',P=V,N=N,F=T,C=mix(np.repeat(hx(s.nosec)[None],len(V),0),hx('#4a1f1f'),sm(.35,-.1,ell(sym(V),(.080,-.015,-1.02),(.062,.092,.135),rz=-.2)/.05)) if id=='pig' else np.repeat(hx(s.nosec)[None],len(V),0),rough=.30,metal=0,bone='head',coat=0))
  # teeth
  w=s.mouth;L=[];M=[]
  for q in(-1,1):
    for x,h,up in((.62,.085,1),(.36,.040,1),(.14,.040,1),(.52,.070,0),(.26,.036,0)):
      h=h*s.bite;X=q*w*x;z=-.0;pr=np.array([[X,0,-1.3+i*.02] for i in range(45)]);pr[:,1]=s.ym(pr)+(.03 if up else -.03);i=np.argmax(s.solid(pr)<-.030);b=pr[i];(L if up else M).append((b+[0,.02 if up else -.02,0],b+[0,-h-.02 if up else h+.02,-.012],.022 if h>.05 else .024,.004 if h>.05 else .016))
  for nm,l,b in(('teethU',L,'head'),('teethL',M,'jaw')):
    A=np.array([[q[0],q[1]] for q in l]).reshape(-1,3);V,N,T=mesh(tubes(l),A.min(0)-.04,A.max(0)+.04,.0095,700);C=np.repeat(hx('#e8dcc0')[None],len(V),0)
    if id=='coon' and b=='head':C[(V[:,0]>w*.5)]=hx('#d9a03c')
    out.append(dict(name=nm,P=V,N=N,F=T,C=C,rough=.32,metal=0,bone=b,coat=0))
  # eyes: a ball with the iris turned a little inwards
  for q in(-1,1):
    n,m=14,20;th=np.linspace(0,np.pi,n+1);ph=np.linspace(0,2*np.pi,m+1);D=np.array([[np.sin(a)*np.cos(b),np.sin(a)*np.sin(b),-np.cos(a)] for a in th for b in ph]);F=np.array([[i*(m+1)+j,i*(m+1)+j+1,(i+1)*(m+1)+j+1] for i in range(n) for j in range(m)]+[[i*(m+1)+j,(i+1)*(m+1)+j+1,(i+1)*(m+1)+j] for i in range(n) for j in range(m)]);yw=-q*(.18 if id!='stag' else .75);R=np.array([[np.cos(yw),0,-np.sin(yw)],[0,1,0],[np.sin(yw),0,np.cos(yw)]]);out.append(dict(name='eye',P=D@R*s.er+np.array(s.eye)*[q,1,1],N=D@R,F=F[:,::-1],D=D,ang=np.repeat(th,m+1),iris=s.iris,C=np.where((np.repeat(th,m+1)<.36)[:,None],hx('#050505'),np.where((np.repeat(th,m+1)<.82)[:,None],hx(s.iris),hx(dict(panda='#2a1a10',stag='#2c150a').get(id,'#e8e0d4')))),rough=.24,metal=0,bone='head',coat=0))
  for q in out:# every face looks the way its normal does
    f=np.cross(q['P'][q['F'][:,1]]-q['P'][q['F'][:,0]],q['P'][q['F'][:,2]]-q['P'][q['F'][:,0]]);
    if (f*q['N'][q['F'][:,0]]).sum()<0:q['F']=q['F'][:,::-1]
  for e in s.extra():
    if 'f' in e:P,N,F=mesh(e['f'],*e['box'],e['h']/min(fine,1.3),int(e['tri']*fine**2))
    else:
      P,F=e['P'],e['F'];n=unit(np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]).sum(0));N=np.repeat(n[None],len(P),0)
    out.append(dict(name=e['name'],P=P,N=N,F=F,C=e['colf'](P) if 'colf' in e else np.repeat(hx(e['col'])[None],len(P),0),rough=e['rough'],metal=e['metal'],bone=e.get('bone','head'),coat=0,colf=e.get('colf')))
  return s,out
def comb(s,r,part):
  """which way the coat lies"""
  if part=='neck':return np.repeat(np.array([[0,-1.,-.1]]),len(r),0)
  z0=-1.05;return unit(r-np.array([0,-.02,z0]))*np.array([1,.8,1])+np.array([0,-.55,0])*sm(-.55,.1,r[:,2])[:,None]+np.array([0,.55,0])*sm(.25,.55,r[:,1])[:,None]
def bald(s,r):return (np.linalg.norm(sym(r)-np.array(s.eye),axis=1)<s.er*1.10)|(s.nose(r)<.025)

def wear(id,parts,WJ,lo_=None):
  """for the game: the same head as parts, painted, with its coat laid on as short ribbons; and where the jaw hangs"""
  import people as K,looks as L,gear as G,xatlas
  E=np.mean([p.P.mean(0) for p in parts if p.kind=='eye'],0);s,hd=build(id);k=s.k;O=E+np.array([0,-.035,.090]);w_=lambda v:v*k+O;rng=np.random.default_rng(3);keep=[]
  for p in parts:
    if p.kind in('eye','teeth','brow','hair') or p.name in('head','mouth','sock'):continue
    if p.name in('torso','foot'):p.F=p.F[:1]
    keep.append(p)
  coat=[]
  def wt(b):
    def f(P):
      W=np.zeros((len(P),17))
      if b=='neck':y=sm(WJ['head'][1]-.10,WJ['head'][1]+.05,P[:,1]);W[:,K.BI['head']]=y;W[:,K.BI['chest']]=1-y
      else:W[:,4 if b=='jaw' else K.BI['head']]=1
      return W
    return f
  SZ=dict(head=(620,560),jaw=(300,230),neck=(200,160),hat=(260,200),antlers=(300,260))
  for q in hd:
    n=q['name'];P=w_(q['P'])
    if n in SZ:
      vm,ix,uv=xatlas.parametrize(P.astype(np.float32),q['F'].astype(np.uint32),q['N'].astype(np.float32));cut=q.get('cut');cu=None if cut is None else cut[vm].astype(np.float32);li=None if cut is None else q['lip'][vm].astype(np.float32);CV=q['C'][vm].astype(np.float32)
      def pt(p,o,s_,P_,N_,ao,L_,K,n=n,cu=cu,li=li,CV=CV,cf=q.get('colf')):
        r=(P_+np.array([0,L_['lo'],0])-O)/k;f1=K.fbm(P_,90,4,0,371);f2=K.fbm(P_,16,3,0,372);h=np.full(len(P_),.5,np.float32)
        if n in('head','jaw'):
          c=s.colour(r);d=r-np.array([0,-.02,-1.05]);a=np.arctan2(d[:,0],d[:,1]);R_=np.linalg.norm(d,axis=1)
          if s.neckf:st=K.fbm(np.stack([a*46,R_*5,a*0],1),1.,4,0,373);s2=K.fbm(np.stack([a*17,R_*2.2,a*0+3],1),1.,3,0,374);c=c*(.62+.50*st+.30*s2)[:,None]+.02*(st-.5)[:,None];h=.32+.5*st
          else:cr=K.fbm(P_,(70,110,70),4,1,375);po,_=K.cells(P_,300,376);c=c*(.88+.26*f1)[:,None]*(1-.28*K.sm(.80,.95,cr))[:,None];h=.5-(cr-.6)*.4-K.sm(.5,.2,po)*.10
          C_=p.at(cu);l=p.at(li)*np.exp(-((r[:,1]-s.ym(r))/.026)**2);c=mix(c,hx('#4a1015')*np.ones(3),C_);c=mix(c,hx('#1a0f10') if s.neckf else hx('#7a3230'),np.clip(l*1.3,0,1)*.92)
        else:c=cf(r) if cf else np.stack([p.at(CV[:,j]) for j in range(3)],1);c=c*(.82+.36*f1)[:,None];h=.4+.25*f1
        c=c*(.45+.55*ao)[:,None];return np.concatenate([c.clip(0,1),np.ones((len(P_),1))],1).astype(np.float32),np.clip(h,0,1).astype(np.float32)
      part=K.Part(n if n!='head' else 'beast',P[vm],ix.astype(int),uv.astype(float),None,wt(q['bone'])(P[vm]),0,SZ[n],N=q['N'][vm],kind='gear',rough=q['rough'],metal=q['metal'],paint=pt,col=np.ones(3),glow=0);keep.append(part)
    else:keep.append(L.solidpart(n,P,q['N'],q['F'],np.clip(q['C']*(1.3 if q['metal']>.9 else 1.),0,1),q['rough'],q['metal'],q['bone'],(90,90) if n=='eye' else (70,70),grain=0. if n=='eye' else .10,uv=(lambda a,D:.5+.48*(a/np.pi)[:,None]*unit(D[:,:2]+1e-9))(q['ang'],q['D']) if n=='eye' else None))
    if q['coat'] and s.neckf:
      V,N,T=q['P'],q['N'],q['F'];m_=dict(head=3300,jaw=520,neck=620)[n];B=V[T];a=np.linalg.norm(np.cross(B[:,1]-B[:,0],B[:,2]-B[:,0]),axis=1);M=m_*4;i=rng.choice(len(T),M,p=a/a.sum());b=rng.dirichlet((1,1,1),M);r=(B[i]*b[...,None]).sum(1);o=unit((N[T[i]]*b[...,None]).sum(1));bad=(np.einsum('nk,nk->n',q['cut'][T[i]].astype(float),b)>.05)|(np.einsum('nk,nk->n',q['lip'][T[i]],b)>.25)|(bald(s,r) if n!='neck' else s.solid(r)<.02)|(rng.random(M)<.75*sm(.05,.026,s.length(r))*(n!='neck'));j=np.flatnonzero(~bad)[:m_];r,o=r[j],o[j]
      ln=np.maximum((s.length(r) if n!='neck' else np.full(len(r),s.neckf))*1.25,.055)*rng.uniform(.75,1.2,len(r));f=comb(s,r,n)+rng.normal(0,.10,(len(r),3));f=unit(f-o*(f*o).sum(1,keepdims=True));t=np.linspace(0,1,3)[None,:,None];Q=w_(r[:,None]-o[:,None]*.004+f[:,None]*ln[:,None,None]*t+o[:,None]*ln[:,None,None]*(.42*t-.27*t**2));C=s.colour(r) if n!='neck' else np.repeat(hx(s.neckc)[None],len(r),0);tn=np.clip(C[:,None]*rng.uniform(.92,1.16,(len(r),1,1))*np.array([.80,1.0,1.14])[None,:,None],0,1);g=G._ribbons('coat_'+n,Q,np.repeat(unit(o+f*.12)[:,None],3,1),np.clip(ln*k*.30,.0052,.0100)[:,None]*np.array([.9,1.,.55])[None],np.ones(len(r),int),tn,wt(q['bone']),(720,150),seed=61,rag=.10);g.metal=.06;g.rough=.72;g.roots=None;coat.append(g)
  J=w_(np.array([0,-.17,-.30]))-WJ['head'];return keep+coat,[round(float(v),4) for v in J]
