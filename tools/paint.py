"""What goes on the surface: skin, rot, wounds, blood, cloth, hair. Works per texel, from the 3D position, so nothing breaks at a seam."""
import numpy as np
from scipy.spatial import cKDTree
def lum(c):return c[:,0]*.35+c[:,1]*.5+c[:,2]*.15
def shade(c,ao,k=1.,tint=(.80,.62,.58)):
  """darken toward a warm shadow instead of black"""
  a=np.clip(ao,0,1)[:,None]**k;return c*(a+(1-a)*np.array(tint,np.float32)*a*.55)
def blood(P,L,o,K):
  """0..1 how bloody, and 0..1 how fresh"""
  s=o.get('seed',1);b=o.get('blood',.6);M=L['mouth'];y=P[:,1];n=K.fbm(P,(26,9,26),4,0,s+3);n2=K.fbm(P,(90,16,90),3,0,s+5);fr=K.sm(.03,-.05,P[:,2])
  dx=np.abs(P[:,0]-M[0]);dy=M[1]-y;face=K.sm(.03,.012,np.hypot(dx*.75,np.minimum(dy,0)*1.6+np.maximum(dy-.05,0)*.35))*fr*K.sm(-.02,0,dy+.012)
  drip=K.sm(.52,.7,n2+.25*K.sm(.05,0,dx)-.9*np.maximum(dy-.03,0))*K.sm(0,.02,dy)*K.sm(.075,.03,dx)*fr
  bib=K.sm(.0,.25,(.62*n+.38*n2)-.33-np.abs(P[:,0]-M[0])*1.5-np.maximum(dy-.16,0)*.95)*K.sm(.08,.14,dy)*fr
  a,_=K.cells(P,17,s+9);r,_=K.cells(P,17.001,s+9);a2,_=K.cells(P,60,s+11);sp=np.maximum(K.sm(.30,.16,a+.35*n2)*K.sm(.5,.62,K.fbm(P,5,2,0,s+21)),K.sm(.22,.12,a2)*K.sm(.52,.66,K.fbm(P,7,2,0,s+23)))
  v=np.zeros(len(P),np.float32)
  for (x,yy,z,rr,k) in o.get('soak',[]):# wounds that bled into the cloth and ran down
    d=np.sqrt((P[:,0]-x)**2+((y-yy)*np.where(y<yy,.55,1.1))**2+(P[:,2]-z)**2);v=np.maximum(v,K.sm(rr,rr*.45,d+(n-.5)*rr*1.1+(n2-.5)*rr*.5)*k)
  hd=cKDTree(L['tips']).query(P)[0];hnd=K.sm(.16,.03,hd+(n-.5)*.14)*o.get('hands',.7)
  a=np.clip(np.maximum.reduce([face*o.get('gob',1),drip*.9*o.get('gob',1),bib*b*1.25,sp*b*.95,v,hnd]),0,1);return a,np.clip(n2*1.2-.1,0,1)
def gore(c,h,m,P,K,s):
  """open flesh where m is 1: torn edge, wet fibres, a hint of bone in the deepest part"""
  f=K.fbm(P,(120,34,120),3,1,s+31);g=K.fbm(P,60,3,0,s+33);fl=K.mix(np.array([.20,.02,.018],np.float32)[None]*(.55+.9*f)[:,None],np.array([.52,.13,.10],np.float32),K.sm(.62,.9,f)*.7);fl=K.mix(fl,np.array([.62,.47,.26],np.float32),K.sm(.68,.8,g)*.5)
  e=K.sm(.02,.35,m)*K.sm(.85,.45,m);c=K.mix(c,np.array([.10,.035,.028],np.float32),K.sm(0,.3,m)*.75);c=K.mix(c,fl,K.sm(.35,.6,m));return c,h-K.sm(.2,.7,m)*.38+e*.18+f*.12*K.sm(.4,.7,m)
def dummy(p,o,src,P,N,ao,L,K):
  """a shop mannequin: gloss paint over plaster, crazed and chipped"""
  s=o['seed'];_,e=K.cells(P,9,s);_,e2=K.cells(P,26,s+1);n=K.fbm(P,20,4,0,s+2);cr=K.sm(.014,.003,e+(n-.5)*.030)*K.sm(.44,.56,K.fbm(P,7,2,0,s+5));c2=K.sm(.022,.006,e2)*K.sm(.50,.62,n)*.8;c=np.repeat(K.hx('#e6e0d4')[None],len(P),0)*(.90+.16*n)[:,None];ch=K.sm(.60,.64,n);c=K.mix(c,np.array([.52,.47,.40],np.float32)*(.8+.4*K.fbm(P,90,3,0,s))[:,None],ch);c=K.mix(c,np.array([.05,.03,.03],np.float32),np.maximum(cr,c2*.8));h=.6-cr*.5-c2*.3-ch*.18
  if p.name=='head':dm=np.linalg.norm((P-L['mouth'])*[.72,1.3,.8],axis=1);l0=lum(src);red=np.clip((src[:,0]-src[:,1])*2.6-.28,0,1);c=K.mix(c,np.array([.55,.05,.07],np.float32),K.sm(.030,.018,dm)*np.clip(red*1.6,0,1));E=[L['eyeL'],L['eyeR']];de=np.minimum(np.linalg.norm((P-E[0])*[1,1.6,.8],axis=1),np.linalg.norm((P-E[1])*[1,1.6,.8],axis=1));c=K.mix(c,np.array([.08,.03,.035],np.float32),K.sm(.024,.012,de)*.9)
  b,fr=blood(P,L,o,K);c=K.mix(c,np.array([.24,.015,.012],np.float32),b*.9);return np.concatenate([shade(c,ao,.9,(.8,.75,.75)),np.ones((len(P),1),np.float32)],1),h
def creases(P,L,K,s,age=1.):
  """the lines a face lives in: lids, bags, crow's feet, frown, brow, the fold from nose to mouth. Returns fine dark lines and soft hollows, 0..1"""
  E=L['eyeL'];ex,ey=abs(E[0]),E[1];my=L['mouth'][1];w1=K.fbm(P,(60,60,60),3,0,s+81)-.5;w2=K.fbm(P,(60,60,60),3,0,s+82)-.5;w3=K.fbm(P,(22,22,22),2,0,s+84)-.5;x=np.abs(P[:,0])+w1*.006;y=P[:,1]+w2*.007+w3*.012*np.sign(P[:,0]);br=K.sm(.36,.66,K.fbm(P,48,3,0,s+83)+.10*age);fr=K.sm(.050,.030,P[:,2]-E[2])
  def d(pts):
    o=np.full(len(P),9.,np.float32)
    for(a,b),(c,e) in zip(pts,pts[1:]):
      ux,uy=c-a,e-b;t=np.clip(((x-a)*ux+(y-b)*uy)/(ux*ux+uy*uy),0,1);o=np.minimum(o,np.hypot(x-a-ux*t,y-b-uy*t))
    return o
  ln=lambda pts,w,k=1.:K.sm(w,w*.25,d(pts))*k
  f=[ln([(.0165,my+.031),(.025,my+.020),(.0345,my+.004),(.037,my-.010)],.0030,.72),ln([(ex-.015,ey-.0085),(ex-.003,ey-.0150),(ex+.012,ey-.0115),(ex+.019,ey-.004)],.0026,1.),ln([(ex-.019,ey-.013),(ex-.006,ey-.0235),(ex+.011,ey-.021)],.0024,.75),ln([(ex-.014,ey+.006),(ex-.001,ey+.0125),(ex+.013,ey+.0085),(ex+.020,ey+.001)],.0026,1.),
    ln([(ex+.021,ey+.001),(ex+.036,ey+.011)],.0018,.7),ln([(ex+.022,ey-.001),(ex+.039,ey-.001)],.0018,.7),ln([(ex+.021,ey-.003),(ex+.035,ey-.012)],.0018,.7),ln([(.0060,ey+.009),(.0078,ey+.018),(.0072,ey+.027)],.0020,.50),ln([(0,my-.0195),(.015,my-.022)],.0026,.8),ln([(.040,my+.030),(.036,my+.004),(.030,my-.016)],.0018,.45)]
  for i,q in enumerate((.040,.0515,.063)):f.append(K.sm(.0021,.0002,np.abs(y-(ey+q+.002*np.sin(x*80+i*1.7))))*K.sm(.044,.018,x)*(.62-.10*i))
  hol=np.maximum(K.sm(.026,.004,np.hypot((x-.043),(y-(my+.022))*.7)),K.sm(.020,.004,np.hypot(x-(ex+.030),(y-ey-.020)*.8))*.7)
  return np.clip(np.maximum.reduce(f)*(.12+.88*br),0,1)*fr,hol*fr
def scalp(c,p,o,P,L,K):
  if p.name=='head' and L.get('beardtree') is not None:# the skin under a beard is in its shade
    ds=L['beardtree'].query(P)[0];st=K.fbm(P,(900,190,900),2,0,64);k=np.clip(K.sm(.0100,.0020,ds)*1.35-K.sm(.35,.72,st)*.55*K.sm(.001,.006,ds),0,1);c=K.mix(c,K.hx(o['browc'])*.50,k*.86)
  if p.name!='head' or L.get('hairtree') is None:return c
  d=L['hairtree'].query(P)[0];bk=P[:,2]-L['eyeL'][2];st=K.fbm(P,(620,130,620),2,0,63)
  # hair does not stop at a line: it thins to stubble over a couple of centimetres
  k=np.clip(K.sm(.030,.004,d)*1.25-K.sm(.35,.75,st)*.45,0,1)*K.sm(-.035,.03,P[:,1]-L['eyeL'][1]+np.clip(bk-.05,0,1)*1.2)*np.maximum(K.sm(.035,.055,bk),K.sm(*o.get('scalpy',(.066,.078)),P[:,1]-L['eyeL'][1]));hc=(K.hx(o.get('browc',o['hairc']))*(.75 if o.get('dead',1)<=0 else .42) if 'hairc' in o else np.array([.07,.055,.05],np.float32));return K.mix(c,hc,k*o.get('scalp',.72 if o.get('dead',1)<=0 else .88))
def hide(p,o,src,P,N,ao,L,K):
  """an animal's bare pads and knuckles, or a glove"""
  q=o['hide'];n=K.fbm(P,70,4,0,3);cr=K.fbm(P,(90,150,90),4,1,4);st=K.fbm(P,(300,60,300),3,0,5);c=K.hx(q['c'])*(.62+.55*n+(.5*(st-.5) if q.get('fur') else 0))[:,None];c=K.mix(c,c*.55,K.sm(.78,.94,cr)*q.get('wr',.8));tp=np.linalg.norm(P[:,None]-L['tips'][None],axis=2).min(1)
  if 'nail' in q:c=K.mix(c,K.hx(q['nail']),K.sm(.014,.009,tp))
  return np.concatenate([shade(c.astype(np.float32),ao,.95),np.ones((len(P),1),np.float32)],1),(.5-(cr-.6)*.4).astype(np.float32)
def hands(c,h,P,N,L,K,dead):
  """nails, knuckle creases, and blood close under the skin where a hand works"""
  ds=np.array([np.linalg.norm(P-(f[0][2]+f[0][3])/2,axis=1) for f in L['fing']]);w=ds.argmin(0)
  for i,(j,ax,bk) in enumerate(L['fing']):
    m=np.nonzero(np.array([np.linalg.norm(P-q,axis=1) for q in j]).min(0)<.030)[0]
    if not len(m):continue
    q=P[m];d=N[m]@bk;cr=np.zeros(len(m),np.float32);rd=cr.copy()
    for k in(1,2):
      a=nz_(j[k+1]-j[k]);a=nz_(a+nz_(j[k]-j[k-1]));t=(q-j[k])@a;r=np.linalg.norm(q-j[k]-t[:,None]*a,axis=1);z=K.sm(.0070,.0030,np.abs(t))*(r<.016)*K.sm(-.1,.4,d);cr=np.maximum(cr,z*K.sm(.25,.85,np.abs(np.sin(t*1350+2*K.fbm(q,90,2,0,3)))));rd=np.maximum(rd,K.sm(.014,.004,np.abs(t))*(r<.018)*K.sm(-.1,.4,d))
    s_=np.cross(ax,bk);t=(q-j[3])@ax;u=(q-j[3])@s_;mine=(w[m]==i)&(d>.25);tip=K.sm(.016,.004,np.linalg.norm(q-j[3],axis=1))
    x=np.hypot(np.maximum(np.abs(u)-.0022,0)/.0036,np.maximum(np.abs(t+.0045)-.0032,0)/.0034);nl=K.sm(1.15,.85,x)*mine;ed=K.sm(.75,1.0,x)*K.sm(1.5,1.15,x)*mine;y=c[m]
    y=K.mix(y,y*np.array([1.05,.80,.76],np.float32),np.maximum(rd*.55,tip*.5)*(0 if dead else 1));y=K.mix(y,y*np.array([.62,.50,.46],np.float32),cr*.75)
    nc=np.array([.17,.13,.10] if dead else [.80,.60,.54],np.float32)*(1+.16*K.sm(-.002,.001,t))[:,None];y=K.mix(y,nc.astype(np.float32),nl*.85);y=K.mix(y,y*np.array([.52,.40,.36],np.float32),ed*.8);c[m]=y;h[m]=h[m]-cr*.22+nl*.22-ed*.25
  return c,h
nz_=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def skin(p,o,src,P,N,ao,L,K):
  if 'hide' in o:return hide(p,o,src,P,N,ao,L,K)
  if o.get('dummy'):return dummy(p,o,src,P,N,ao,L,K)
  c=src[:,:3].copy();s=o.get('seed',1);D=o.get('dead',1);h=np.full(len(P),.5,np.float32);l0=lum(c);l1=lum(p.soft[:,:3])
  # the source photo is small: put back pores, creases and mottling at the real texture size
  po,_=K.cells(P,620,s);po=K.sm(.5,.16,po);cr=K.fbm(P,(170,260,170),3,1,s+2);mo=K.fbm(P,34,4,0,s+4);fine=K.fbm(P,420,2,0,s+6);h+=-(po*.10)+(cr-.6)*-.13+(l0-l1)*1.3
  if p.name=='mouth':return np.concatenate([shade(np.array([.26,.05,.045],np.float32)*(.5+.7*mo)[:,None],ao,1.3),np.ones((len(P),1),np.float32)],1),h
  if p.name=='sock':return np.concatenate([np.full((len(P),3),(.09,.03,.025),np.float32),np.ones((len(P),1),np.float32)],1),h
  red=np.clip((c[:,0]-c[:,1])*2.6-.28,0,1);E=[L['eyeL'],L['eyeR']];de=np.minimum(np.linalg.norm((P-E[0])*[1,1.15,.8],axis=1),np.linalg.norm((P-E[1])*[1,1.15,.8],axis=1));M=L['mouth'];dm=np.linalg.norm((P-M)*[.72,1.3,.8],axis=1);lip=K.sm(.030,.018,dm)*np.clip(red*1.5,0,1)
  c*=(1+((fine-.5)*.10+(mo-.5)*.16-po*.05)*(.35 if o.get('fair') else 1))[:,None]
  if D<=0:# alive
    h=.5+(h-.5)*(.38 if not o.get('lived') else .25)*(.16 if o.get('fair') else 1)
    c=K.mix(c,c*np.array([1.10,.86,.82],np.float32),K.sm(.5,.8,mo)*(.35 if not o.get('fair') else .08));c=shade(c,ao,.9,(.95,.62,.52))
    if p.name=='head':
      fx=np.abs(P[:,0]);ey_=L['eyeL'][1];exx=abs(L['eyeL'][0]);nose=np.exp(-((P[:,0]/.017)**2+((P[:,1]-(ey_-.036))/.017)**2))*K.sm(.0,-.03,P[:,2]-L['eyeL'][2]);chk=np.exp(-(((fx-.045)/.022)**2+((P[:,1]-(ey_-.036))/.020)**2));ear=K.sm(.070,.080,fx);c=K.mix(c,c*np.array([1.08,.72,.68],np.float32),np.clip((nose*.8+chk*.6)*o.get('blush',1.)+ear*.7,0,1)*(.55+.6*mo)*(1 if not o.get('lived') else .62));c=K.mix(c,c*np.array([.80,.78,.86],np.float32),np.exp(-(((fx-exx)/.020)**2+((P[:,1]-(ey_-.016))/.009)**2))*(.7 if not o.get('fair') else .12));fk,_=K.cells(P,260,s+97);c=K.mix(c,c*np.array([.70,.56,.46],np.float32),K.sm(.20,.10,fk)*np.clip(chk+nose,0,1)*(.45 if not o.get('fair') else .22));c=K.mix(c,lum(c)[:,None]*np.array([1.05,.99,.95],np.float32),np.full(len(P),.18,np.float32));h=h+((l0-l1)*1.2-po*.05)*(1 if not o.get('fair') else .12)
    if o.get('lived') and p.name=='head':# a face that has been outdoors for years: lines where it moves, thin skin round the eyes, blood under some of it and not the rest
      cz,hol=creases(P,L,K,s);lv=o['lived']*.72;h=.5+(h-.5)*.55;bk=K.sm(.085,.115,P[:,2]-L['eyeL'][2])*K.sm(.035,.012,fx)*K.sm(-.03,-.05,P[:,1]-ey_);nm=np.median(c[(P[:,1]<ey_-.05)],0) if (P[:,1]<ey_-.05).any() else c.mean(0);c=K.mix(c,np.repeat(nm[None],len(P),0)*(.94+.12*mo)[:,None],bk*.85);c=K.mix(c,c*np.array([.66,.50,.46],np.float32),np.clip(cz*lv,0,1)*.62);c=K.mix(c,c*np.array([.80,.72,.72],np.float32),hol*.30*lv);h=h-cz*lv*.13;y=P[:,1]-ey_;fh=K.sm(.018,.034,y);c=c*K.mix(np.ones(3,np.float32),np.array([1.02,.995,.93],np.float32),fh);lid=np.exp(-(((fx-exx)/.017)**2+((y-.007)/.006)**2));c=K.mix(c,c*np.array([.86,.70,.70],np.float32),lid*.55);v2=K.fbm(P,(75,75,75),3,1,s+140);c=K.mix(c,c*np.array([1.07,.80,.78],np.float32),K.sm(.80,.95,v2)*np.clip(chk+nose,0,1)*.45);sp_,_=K.cells(P,115,s+141);c=K.mix(c,c*np.array([.72,.55,.46],np.float32),K.sm(.13,.05,sp_)*.40)
    tn=np.array(o.get('tone',(1,1,1)),np.float32);c=c*tn
    if o.get('lip') and p.name=='head':fx=np.abs(P[:,0]);c=K.mix(c,lum(c)[:,None]*np.array([1.30,.70,.72],np.float32),lip*o['lip'])# colour in the lips
    if o.get('scar') and p.name=='head':# claw marks through the left brow and down the cheek
      x=P[:,0]*np.sign(L['eyeL'][0]);y=P[:,1]-L['eyeL'][1];ex=abs(L['eyeL'][0])
      for dx,t0,t1,w in((-.004,.040,-.030,1.),(.009,.032,-.040,.8)):
        u=x-(ex+dx+.16*(y*-1));k=np.exp(-(u/.0013)**2)*K.sm(t0,t0-.012,y)*K.sm(t1,t1+.014,y)*(np.abs(y+.002)>.008)*(P[:,2]<L['eyeL'][2]+.04)*w;c=K.mix(c,np.array([.62,.40,.34],np.float32),k*.75);h=h-k*.30
    if o.get('stubble') and p.name=='head':
      j=K.sm(.004,.030,L['eyeL'][1]-.030-P[:,1]+np.clip(P[:,2]-L['eyeL'][2]-.055,0,1)*.9)*K.sm(.02,-.02,P[:,2]-L['eyeL'][2]-.095)*K.sm(-.155,-.12,P[:,1]-L['eyeL'][1]);j=np.maximum(j*K.sm(.012,.026,dm)*K.sm(.0,.02,L['eyeL'][1]-.03-P[:,1]+np.abs(P[:,0])*.35),0);d,_=K.cells(P,900,s+40);dt=K.sm(.52,.3,d);c=K.mix(c,np.array(o['stubble'],np.float32),j*(.14+.42*dt)*(.75+.5*mo))
      h=h+j*dt*.05
    if p.name=='hand':c,h=hands(c,h,P,N,L,K,0)
    if p.name=='hand' and 'glove' in o:c,h=o['glove'](c,h,P,N,ao,L,K,o)
    if p.name=='head' and L.get('browtree') is not None and 'browc' in o:d=L['browtree'].query(P)[0];hs=K.fbm(P,(900,420,900),3,1,61);c=K.mix(c,K.hx(o['browc'])*.8,K.sm(.0055,.0015,d)*K.sm(.35,.75,hs)*(.85 if not o.get('lived') else .42) if not o.get('softbrow') else K.sm(.0036,.0002,d)*(.35+.75*hs)*o['softbrow'])
    c=scalp(c,p,o,P,L,K);return np.concatenate([c,np.ones((len(P),1),np.float32)],1),h
  # drained of blood: pull the colour out, then put sickness in
  l=lum(c);pal=[K.hx(x) for x in o.get('pal',('#9aa38c','#a89f86','#7f8f94'))];q=K.fbm(P,9,3,0,s+8);g=K.mix(np.broadcast_to(pal[0],c.shape)*1.1,pal[1]*1.1,K.sm(.42,.62,q));g=K.mix(g,pal[2],K.sm(.5,.72,K.fbm(P,13,3,0,s+10)));k=.80*D;c=K.mix(c,g*(.30+l*1.22)[:,None],np.full(len(P),k,np.float32))
  cz,hol=creases(P,L,K,s) if p.name=='head' else (np.zeros(len(P),np.float32),)*2;c=K.mix(c,c*np.array([.44,.34,.38],np.float32),hol*.80)
  vn=K.fbm(P,(17,13,17),4,1,s+12);ve=K.sm(.80,.93,vn)*K.sm(.35,.6,K.fbm(P,6,2,0,s+13));c=K.mix(c,c*np.array([.50,.42,.62],np.float32),ve*.75);h+=ve*.10
  br=K.sm(.55,.78,K.fbm(P,11,4,0,s+14));c=K.mix(c,c*np.array([.66,.40,.50],np.float32),br*.65)
  lv=K.sm(.55,.75,K.fbm(P,(7,16,7),3,0,s+15));c=K.mix(c,c*np.array([.62,.66,.40],np.float32),lv*.5)
  # sunken eyes, black lips, hollow cheeks
  c=K.mix(c,np.array([.17,.055,.055],np.float32),K.sm(.036,.013,de+(mo-.5)*.014)*.86);c=K.mix(c,np.array([.30,.17,.19],np.float32),K.sm(.052,.03,de+(mo-.5)*.02)*.45);c=K.mix(c,np.array([.12,.045,.045],np.float32),lip*.8);h-=lip*cr*.25
  if False:pass
  if p.name=='hand':ht=cKDTree(L['tips']).query(P)[0];c=K.mix(c,np.array([.07,.05,.045],np.float32),K.sm(.05,.004,ht+(mo-.5)*.03)*.8)
  # fine dead veins, then the lines of the face cut in over the bruising
  v2=K.fbm(P,(44,36,44),3,1,s+91);v2=K.sm(.86,.95,v2)*K.sm(.46,.62,K.fbm(P,12,2,0,s+92));c=K.mix(c,np.array([.17,.075,.13],np.float32),v2*.55);h+=v2*.10
  c=K.mix(c,np.array([.10,.040,.038],np.float32),cz*.60);h-=cz*.50;ck=K.sm(.62,.80,K.fbm(P,(520,70,160),3,1,s+93))*lip;c=K.mix(c,np.array([.045,.012,.012],np.float32),ck*.8);h-=ck*.35
  # rot: patches where the skin has gone
  rt=K.fbm(P,15,4,0,s+16);w=np.clip((rt-(1-o.get('rot',.36)*.92))*9,0,1).astype(np.float32);w*=K.sm(.018,.034,de)
  for(x,y,z,r)in o.get('holes',[]):w=np.maximum(w,K.sm(r,r*.5,np.linalg.norm(P-np.array([x,y,z]),axis=1)+(mo-.5)*r*1.1+(cr-.5)*r*.4))
  ring=K.sm(0,.12,np.clip((rt-(1-o.get('rot',.36)*.92))*3+.35,0,1))*0;c=K.mix(c,c*np.array([.42,.30,.30],np.float32),np.clip((rt-(1-o.get('rot',.36)*.92))*5+.5,0,1)*.75);c,h=gore(c,h,w,P,K,s)
  if o.get('jawbone') and p.name=='head':# cheek torn open to the teeth
    sd=o['jawbone'];x=P[:,0]*sd;yy=P[:,1]-M[1];zz=P[:,2]-M[2];wb=(K.fbm(P,(70,70,70),3,0,s+95)-.5);d=np.hypot((x-.034)/.024,(yy+.002-(x-.034)*.35)/.0165)+wb*.75;t=np.where(x>.004,K.sm(1.12,.86,d),0);c,h=gore(c,h,t,P,K,s+5)
    u=(np.hypot(x,zz-.02)*145)%1-.5;row=yy-(x-.034)*.30+.001;tu=np.abs(row)-.0056;tt=K.sm(.40,.30,np.abs(u))*K.sm(.0056,.0044,np.abs(tu))*K.sm(.80,.62,d);iv=np.array([.62,.54,.36],np.float32)*(.55+.55*K.fbm(P,(90,300,90),3,0,s+96))[:,None];c=K.mix(c,iv*(1-.5*K.sm(.2,.38,np.abs(u)))[:,None],tt);c=K.mix(c,np.array([.03,.008,.008],np.float32),K.sm(.0013,.0004,np.abs(row))*K.sm(.8,.6,d));h+=tt*.45
  dirt=K.sm(.5,.75,K.fbm(P,20,4,0,s+17));c=K.mix(c,c*np.array([.45,.38,.30],np.float32),dirt*.45);c=scalp(c,p,o,P,L,K);b,fr=blood(P,L,o,K);bc=K.mix(np.array([.16,.012,.010],np.float32)[None].repeat(len(P),0),np.array([.36,.022,.016],np.float32),fr);c=K.mix(c,bc,b*.93);h+=b*fr*.10
  if o.get('boils'):a,_=K.cells(P,34,s+50);z=K.sm(.40,.20,a+(mo-.5)*.1)*K.sm(.45,.6,K.fbm(P,8,2,0,s+51))*o['boils'];c=K.mix(c,np.array([.52,.20,.12],np.float32),K.sm(.0,.5,z)*.6);c=K.mix(c,np.array([.86,.83,.38],np.float32),K.sm(.5,.95,z));h+=z*.45
  if o.get('frost'):f=K.sm(.45,.8,K.fbm(P,22,4,0,s+44)*.7+np.maximum(N[:,1],0)*.35+K.fbm(P,200,2,0,s+45)*.15)*o['frost'];c=K.mix(c,np.array([.80,.90,.97],np.float32),f*.85);h+=f*.2
  c=np.clip(c,0,1)**.90*1.10;c=shade(c,ao,.92,(.80,.58,.56));return np.concatenate([c.clip(0,1),np.ones((len(P),1),np.float32)],1),h
def recolor(c,q,K):
  t=q.get('tint')
  if t is not None:l=lum(c)[:,None];s=q.get('sat',0);c=(l+(c-l)*s)*K.hx(t)*q.get('gain',2.2)
  elif 'mul' in q:c=c*np.array(q['mul'],np.float32)
  return c
def cloth(p,o,src,P,N,ao,L,K):
  q=p.q;c=src[:,:3].copy();a=src[:,3].copy();s=o.get('seed',1)+7;D=o.get('dead',1);l0=lum(c);l1=lum(p.soft[:,:3]);h=.5+(l0-l1)*1.5
  if 'split' in q:# different colour below the belt
    t2=q['split'];lo=p.at(p.low)>.5;c2=recolor(c,t2,K);c=recolor(c,q,K);c[lo]=c2[lo]
  else:c=recolor(c,q,K)
  if getattr(p,'fold',None) is not None:# the modelled folds, as height and as the dirt that sits in them
    fh=K.sample(p.fold,np.stack([p.at(p.uv[:,0]),p.at(p.uv[:,1])],1))[:,0];h=.5+(fh-.5)*1.25+(l0-l1)*.8;c=c*(.58+.84*fh)[:,None]
  L['low_']=p.at(p.low)
  if 'paint' in q:c,h=q['paint'](c,h,P,N,L,K)
  n=K.fbm(P,14,4,0,s);n2=K.fbm(P,60,4,0,s+1);fo=K.fbm(P,(16,42,16),3,1,s+2);c*=(.90+.22*n2)[:,None];h+=(fo-.6)*(0 if L.get('draped') else .10)+(n2-.5)*.05
  if L.get('draped'):cv_=p.at(p.cav);c=c*np.clip(1+cv_*1.15,.34,1.75)[:,None]
  wn=K.sm(.62,.9,n2)*K.sm(.02,.12,ao-.55);c=K.mix(c,c*1.35+.03,wn*.35)
  if D>0:
    y=P[:,1];dt=np.clip(K.sm(.40,.72,n+.30*K.sm(.75,.05,y)+.12*K.sm(1.0,.6,y)+(n2-.5)*.45),0,1)*o.get('dirt',.8);c=K.mix(c,c*np.array([.38,.32,.25],np.float32)+np.array([.028,.021,.013],np.float32),dt*.82)
    sw=K.sm(.55,.75,K.fbm(P,(9,5,9),3,0,s+3))*K.sm(1.0,1.25,y);c=K.mix(c,c*np.array([.62,.58,.45],np.float32),sw*.5)
    # rips
    r=K.fbm(P,(24,30,24),4,0,s+4);z=np.zeros(len(P),np.float32)
    for(x,yy,zz,rr)in o.get('rips',[]):z=np.maximum(z,K.sm(rr*1.25,rr*.35,np.linalg.norm((P-np.array([x,yy,zz]))*[1,.75,1],axis=1)))
    w=np.clip((r+z*.42-(1-.45*o.get('rip',.3)-.13))*11,0,1).astype(np.float32)
    if (w>0).any():
      pal=K.hx(o.get('pal',('#9aa38c',))[0]);sk=pal*(.50+.5*n2)[:,None]*.85;w2=np.clip((w-.55)*2.4,0,1)*K.sm(.42,.6,K.fbm(P,30,3,0,s+6)+z*.12);sk,h2=gore(sk,h-.22,w2,P,K,s);th=K.sm(.30,.5,w)*K.sm(.75,.55,w);fr=K.fbm(P,(300,40,300),2,1,s+8);c=K.mix(c,c*.30,K.sm(.0,.3,w)*.0);c=K.mix(c,sk*.8,K.sm(.45,.56,w));c=K.mix(c,np.clip(lum(c)[:,None]*0+np.array([.42,.40,.35],np.float32),0,1),th*K.sm(.62,.8,fr)*.8);c=K.mix(c,c*.35,K.sm(.52,.62,w)*K.sm(.95,.7,w)*.7);h=np.where(w>.5,h2,h)
    b,fr=blood(P,L,o,K);dk=np.array([.115,.012,.010],np.float32);lt=np.array([.30,.020,.016],np.float32);c=K.mix(c,K.mix(np.broadcast_to(dk,c.shape),lt,fr*.85)*(.75+.5*n2)[:,None],b*.90);h+=b*.05
    if len(p.hem) and p.kind=='cloth':
      d=cKDTree(p.hem).query(P)[0];rg=o.get('ragged',.045);nk=K.sm(L['J']['head'][1]-.16,L['J']['head'][1]-.10,y);ends=np.where(p.at(p.low)>.5,y<.17,(y<1.08)|(np.abs(P[:,0])>.30));a=a*np.where(ends&(d<rg*(1.7*K.fbm(P,(70,14,70),3,0,s+9)-.35)*(1-nk)),0,1);c=K.mix(c,c*.45,K.sm(rg*1.6,.0,d)*.55)
    if o.get('frost'):f=K.sm(.45,.8,n*.6+np.maximum(N[:,1],0)*.45+n2*.2)*o['frost'];c=K.mix(c,np.array([.82,.91,.97],np.float32),f*.85);h+=f*.25
  c=np.clip(c,0,1)**.92*1.08;c=shade(c,ao,.9,(.7,.7,.78));return np.concatenate([c.clip(0,1),a[:,None]],1),h
def eye(p,o,src,P,N,ao,L,K):
  s=np.where(P[:,0]<0,0,1);E=np.stack([L['eyeL'],L['eyeR']])[s];d=P-E;r=np.linalg.norm(d,axis=1).mean()+1e-6;g=np.array(o.get('gaze',(0,0)),np.float32);r2=np.hypot(d[:,0]/r-g[0],d[:,1]/r-g[1]);fr=d[:,2]<0;c=src[:,:3].copy()
  if o.get('dead',1)>0:
    v=K.fbm(P,(260,260,260),3,1,5);sc=K.mix(np.array([.70,.66,.50],np.float32)[None].repeat(len(P),0),np.array([.50,.08,.06],np.float32),K.sm(.72,.9,v)*.8);ir=K.sm(.46,.40,r2);pu=K.sm(.17,.12,r2);ic=K.hx(o.get('iris','#c9d6a2'));an=np.arctan2(d[:,1],d[:,0]);c=K.mix(sc,ic*(.65+.35*np.sin(an*23)*.5+.2)[:,None],ir);c=K.mix(c,np.array([.30,.33,.26],np.float32),pu*o.get('pupil',.7));c=K.mix(c,c*.3,K.sm(.33,.45,r2)*K.sm(.52,.45,r2)*.8);c=c*(.35+.65*ao)[:,None]
  elif 'iris2' in o:# painted at full size: a dark ring, fibres running in to the pupil, a little rust round it, and whites that are not white
    a=np.arctan2(d[:,1]/r-g[1],d[:,0]/r-g[0]);ix,iy=np.cos(a),np.sin(a);A_=np.stack([ix,iy,s*3.+0*ix],1);f1=K.fbm(np.stack([ix*13,iy*13,r2*2.2+s*7],1),1.,3,0,5);f2=K.fbm(np.stack([ix*34,iy*34,r2*3+s*7],1),1.,2,0,6);R0=.435;u=r2/R0;lo_,mi,hi_=[K.hx(x) for x in o['iris2']];ic=K.mix(np.repeat(mi[None],len(P),0),lo_,K.sm(.62,1.0,u));ic=ic*(.62+.50*f1+.42*(f2-.4))[:,None];ic=K.mix(ic,hi_*(.7+.6*f2)[:,None],K.sm(.66,.42,u+.22*(f1-.5))*.60);ic=K.mix(ic,lo_*.35,np.exp(-((u-.97)/.085)**2)*.85);ic=K.mix(ic,np.full(3,.012,np.float32),K.sm(.405,.355,u+.02*(f1-.5)))
    ve=K.fbm(P,(330,520,330),3,1,15);cn=np.clip(np.abs(d[:,0]/r)*1.25-.45,0,1);w=np.repeat(np.array([[.74,.69,.64]],np.float32),len(P),0);w=K.mix(w,np.array([.66,.40,.34],np.float32),np.clip(cn*.55+K.sm(.84,.96,ve)*(.20+.5*cn),0,1));c=K.mix(w,ic,K.sm(1.04,.965,u));lid=K.sm(.02,.42,d[:,1]/r);c=c*(.40+.60*ao)[:,None]*(1-.52*lid)[:,None]*(1-.22*K.sm(-.30,-.5,d[:,1]/r))[:,None]
  else:c=c*(.45+.55*ao)[:,None]
  return np.concatenate([c.clip(0,1),np.ones((len(P),1),np.float32)],1),np.full(len(P),.5,np.float32)
def teeth(p,o,src,P,N,ao,L,K):
  c=src[:,:3];n=K.fbm(P,120,3,0,3)
  if o.get('dead',1)>0:c=c*np.array([.78,.60,.34],np.float32)*((.45+.6*n)*(.25+.75*ao))[:,None];c=K.mix(c,np.array([.20,.02,.015],np.float32),K.sm(.5,.72,K.fbm(P,70,3,0,8))*.85)
  else:ao=.55+.45*ao;c=np.clip(c*1.15,0,1)
  return np.concatenate([shade(c,ao,.9),np.ones((len(P),1),np.float32)],1),n*.2+.4
def strands(P,L,K,s):
  """noise drawn out along the way hair grows: outward from the crown, then straight down"""
  E=L['eyeL'];c=np.array([0,E[1]+.045,E[2]+.085]);d=P-c;r=np.linalg.norm(d,axis=1)+1e-6;po=np.arccos(np.clip(d[:,1]/r,-1,1));a=np.hypot(d[:,0],d[:,2])+1e-6;dn=K.sm(.02,-.05,P[:,1]-E[1]);R=.095
  Q=np.stack([K.mix(d[:,0]/a*R,P[:,0]*1.,dn),K.mix(d[:,2]/a*R,P[:,2]*1.,dn),po*.010+P[:,1]*.03],1).astype(np.float32);return K.fbm(Q,300,3,1,s+71),K.fbm(Q,95,3,0,s+72),K.fbm(Q,210,2,0,s+73)
def hair(p,o,src,P,N,ao,L,K):
  c=src[:,:3];a=src[:,3];h=lum(c);s1,s2,s3=strands(P,L,K,o.get('seed',1))
  if 'hairc' in o:c=np.clip(lum(c)[:,None]*K.hx(o['hairc'])*o.get('hairg',3.),0,1)
  if o.get('dead',1)>0:c=c*(.62+.5*K.fbm(P,40,3,0,9))[:,None];b=K.sm(.56,.7,K.fbm(P,18,3,0,12));c=K.mix(c,np.array([.12,.012,.01],np.float32),b*o.get('blood',.6)*.6);a=a*(K.fbm(P,30,3,0,14)>o.get('bald',.0))
  c=c*((.38+1.0*s1)*(.60+.85*s2))[:,None]*1.12
  # the cap of hair must not end in a clean line: let single strands run out over the skin
  E=L['eyeL'];V=p.P;z0=E[2]+.085;up=(V[:,1]>E[1]+.018)&(V[:,2]<E[2]+.075);th=lambda X:np.arctan2(X[:,0],-(X[:,2]-z0))
  if up.sum()>20 and o.get('hairline',1):
    B=np.linspace(-1.25,1.25,41);t=th(V[up]);y=V[up,1];lo=np.array([np.percentile(y[np.abs(t-b)<.07],4) if (np.abs(t-b)<.07).sum()>2 else np.nan for b in B]);ok=~np.isnan(lo);lo=np.interp(B,B[ok],lo[ok]);q=th(P);yl=np.interp(q,B,lo);inn=K.sm(1.25,1.0,np.abs(q))*(P[:,1]>E[1]+.01);near=cKDTree(L['V']).query(P)[0]<.017;a=a*np.where(near&(inn>.05)&(P[:,1]-yl<(.016 if o['hair'][:3] in('lon','bob') else .040)*inn*np.clip(s3*1.7-.42,0,1)),0,1);c=K.mix(c,c*.72,inn*K.sm(.012,.0,P[:,1]-yl)*.5)
    if o['hair'][:5]=='short':a=a*np.where((np.abs(q)<.8)&(P[:,1]<E[1]+.034),0,1)
  return np.concatenate([shade(c,.42+.58*ao,1.),a[:,None]],1),h*.25+.25+s1*.5
def brow(p,o,src,P,N,ao,L,K):
  c=src[:,:3]
  if 'browc' in o:c=np.clip(.35+lum(c)[:,None]*1.2,0,1)*K.hx(o['browc'])
  elif 'hairc' in o:c=np.clip(lum(c)[:,None]*K.hx(o['hairc'])*o.get('browg',1.6),0,1)
  return np.concatenate([c,src[:,3:]],1),np.full(len(P),.5,np.float32)
def gear(p,o,src,P,N,ao,L,K):return p.paint(p,o,src,P,N,ao,L,K)
PAINT=dict(fur=gear,lock=gear,skin=skin,cloth=cloth,shoe=cloth,hat=cloth,eye=eye,teeth=teeth,hair=hair,brow=brow,gear=gear)
