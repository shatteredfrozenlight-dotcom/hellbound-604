#!/usr/bin/env python3
"""Sculpts Ash, Rowan's wolf, into src/wolf.json the way tools/bear.py makes the bear: smooth solids, which way the coat lies and how long it is.
The coat itself grows in the shader (src/bear.js); src/wolf.js puts the parts together and moves them.  needs the same modules as bear.py"""
import numpy as np,json,os
from bear import smin,smax,ell,cap,sym,mesh,claw,ball,sm,enc
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../src/wolf.json')
# -z is forward. Joints: head (0,3.02,-1.72), jaw head+(0,-.13,-.10), front legs (+-.34,1.95,-.86) and +(0,-.85,.10), hind (+-.32,1.98,1.22) and +(0,-.78,-.24), tail (0,2.42,1.62)
def body(p):
 q=sym(p);d=ell(p,(0,2.14,-.80),(.52,.74,.74));d=smin(d,ell(p,(0,2.20,-.05),(.48,.60,.95)),.35);d=smin(d,ell(p,(0,2.32,.72),(.36,.42,.72)),.30);d=smin(d,ell(p,(0,2.28,1.22),(.44,.48,.56)),.25)
 d=smin(d,ell(q,(.34,2.22,-.82),(.24,.52,.42)),.18);d=smin(d,ell(q,(.30,2.02,1.20),(.24,.50,.44)),.18);d=smin(d,cap(p,(0,2.40,-.95),(0,2.98,-1.62),.54,.36),.35);return smin(d,ell(p,(0,2.02,-1.22),(.36,.50,.34)),.25)
def head(p):
 q=sym(p);d=ell(p,(0,.05,.02),(.335,.29,.40));d=smin(d,ell(p,(0,.12,-.20),(.24,.17,.26)),.14)
 d=smin(d,cap(p,(0,-.015,-.36),(0,-.075,-.96),.185,.105),.13);d=smin(d,ell(p,(0,-.03,-.98),(.115,.085,.10)),.05) # a long muzzle
 d=smin(d,ell(q,(.24,-.05,-.08),(.17,.21,.28)),.14) # cheeks
 d=smin(d,ell(q,(.140,.170,-.33),(.095,.040,.10),rz=-.35),.05);d=smax(d,-ell(q,(.150,.098,-.395),(.062,.040,.075),rz=-.35),.03)
 # ears: upright, pointed, hollow in front
 e=smax(cap(q,(.185,.20,.06),(.245,.66,.11),.150,.012),-(p[:,2]+.02),.03);e=smax(e,p[:,2]-.17,.03);e=smax(e,-cap(q,(.190,.26,-.035),(.240,.58,.045),.090,.008),.02);d=smin(d,e,.06)
 pal=ell(p,(0,-.21,-.60),(.115,.115,.50));return smax(d,-pal,.03)
def jaw(p):
 d=cap(p,(0,-.045,.02),(0,-.055,-.76),.120,.062);d=smin(d,ell(p,(0,-.09,-.18),(.13,.09,.30)),.08);d=smax(d,-ell(p,(0,.055,-.44),(.082,.080,.46)),.025);return smin(d,ell(p,(0,-.02,-.46),(.055,.028,.38)),.02)
def fore(p):return smin(cap(p,(0,.10,0),(0,-.85,.10),.225,.130),ell(p,(0,-.20,.04),(.20,.38,.27)),.12)
def forelow(p):
 d=cap(p,(0,.03,0),(0,-.92,-.03),.128,.088)
 for i in(-1.5,-.5,.5,1.5):d=smin(d,ell(p,(i*.062,-1.02,-.19+abs(i)*.022),(.050,.060,.105)),.035)
 return smin(d,ell(p,(0,-.99,-.08),(.115,.080,.15)),.05)
def hind(p):return smin(cap(p,(0,.05,0),(0,-.78,-.24),.30,.145),ell(p,(0,-.22,.02),(.22,.44,.36)),.14)
def hindlow(p):
 d=cap(p,(0,.02,0),(0,-.42,.42),.140,.085);d=smin(d,cap(p,(0,-.42,.42),(0,-1.02,.26),.082,.072),.05)
 for i in(-1.5,-.5,.5,1.5):d=smin(d,ell(p,(i*.060,-1.08,.09+abs(i)*.022),(.048,.056,.100)),.035)
 return smin(d,ell(p,(0,-1.05,.19),(.110,.075,.14)),.05)
def tail(p):return smin(cap(p,(0,0,0),(0,-.34,.52),.120,.170),cap(p,(0,-.34,.52),(0,-.95,.86),.170,.040),.12)
def blunt(P,o=0.):
 # a shorter, deeper muzzle than the solids give
 R=[]
 for v,*r in P:v=np.array(v);z=v[:,2]+o;k=sm(-.36,-.80,z);v[:,2]=np.where(z<-.36,-.36+(z+.36)*.82,z)-o;v[:,1]=v[:,1]*(1+.20*k);v[:,0]=v[:,0]*(1+.14*k);R.append((v,*r))
 return R
def go():
 O={};one=lambda v:np.ones(len(v));o0=lambda v:0*v[:,0]
 v,n,t=mesh(body,(-1.1,1.1,-2.3),(1.1,3.7,2.1),.036,13000);y,z=v[:,1],v[:,2];ruff=sm(-.55,-1.15,z);ln=.26+.42*ruff+.16*sm(2.5,2.9,y)*sm(-.2,.4,z)+.06*sm(1.95,1.7,y);O['body']=enc([(v,n,t,0,ln,np.stack([v[:,0]*.35,-.42-.35*ruff,one(v)*.95],1))])
 v,n,t=mesh(head,(-.6,-.5,-1.25),(.6,.85,.60),.0145,14000);x,y,z=v[:,0],v[:,1],v[:,2];ax=np.abs(x)
 nose=ell(v,(0,-.005,-1.055),(.070,.055,.055))<.004;inn=ell(v,(0,-.21,-.60),(.115,.115,.50))<.02;ear=cap(sym(v),(.190,.26,-.035),(.240,.58,.045),.090,.008)<.012;k=np.where(nose|inn,.25,0.)
 ln=.030+.06*sm(-.85,-.35,z)+.34*sm(-.22,.25,z)*sm(.34,.16,y)+.26*sm(.20,.34,ax)*sm(.10,-.12,y);ln=np.where(y>.26,.055,ln);ln=np.where(ear,.02,ln);ln=np.where(ell(sym(v),(.150,.098,-.395),(.09,.06,.10),rz=-.35)<.01,.015,ln);ln=np.where(k>0,0,ln);P=[(v,n,t,k,ln,np.stack([x*1.3,np.where(y>.26,.9,.15*(y-.1)-.18),one(v)],1))]
 for s in(-1,1):
  P.append((*ball((s*.150,.098,-.400),(.040,.029,.036)),1.,0,(0,0,1)));P.append((*claw((s*.070,-.105,-.90),(s*.04,-1,-.06),(0,0,-1),.150,.024),.5,0,(0,0,1)))
  for i in range(2):P.append((*claw((s*(.018+i*.024),-.110,-.965+i*.012),(0,-1,0),(0,0,-1),.045,.011),.5,0,(0,0,1)))
  for i in range(5):P.append((*claw((s*(.086+.008*i),-.105+.003*i,-.80+i*.085),(s*.06,-1,0),(s,0,0),.055+.02*(i%2),.018),.5,0,(0,0,1)))
 O['head']=enc(blunt(P))
 v,n,t=mesh(jaw,(-.3,-.35,-1.0),(.3,.25,.35),.0125,5000);inn=(ell(v,(0,.055,-.44),(.082,.080,.46))<.018)|(ell(v,(0,-.02,-.46),(.055,.028,.38))<.02);k=np.where(inn,.25,0.);ln=np.where(inn,0,.04+.20*sm(-.5,.05,v[:,2]));P=[(v,n,t,k,ln,np.stack([v[:,0],-.4*one(v),one(v)],1))]
 for s in(-1,1):
  P.append((*claw((s*.056,-.02,-.73),(s*.06,1,-.06),(0,0,1),.120,.021),.5,0,(0,0,1)))
  for i in range(5):P.append((*claw((s*(.068+.008*i),-.012,-.62+i*.085),(s*.05,1,0),(s,0,0),.048+.016*(i%2),.016),.5,0,(0,0,1)))
 O['jaw']=enc(blunt(P,-.10));dn=lambda v:np.stack([o0(v),-one(v),.35*one(v)],1)
 for nm,f,lo,hi,l in(('fore',fore,(-.5,-1.15,-.5),(.5,.5,.5),lambda v:.20-.10*sm(-.3,-.9,v[:,1])),('forelow',forelow,(-.35,-1.2,-.45),(.35,.3,.35),lambda v:.075-.04*sm(-.7,-1.,v[:,1])),('hind',hind,(-.6,-1.2,-.7),(.6,.6,.6),lambda v:.24-.12*sm(-.2,-.8,v[:,1])),('hindlow',hindlow,(-.35,-1.25,-.3),(.35,.3,.75),lambda v:.075-.04*sm(-.7,-1.05,v[:,1]))):
  v,n,t=mesh(f,lo,hi,.022,3600);P=[(v,n,t,0,l(v),dn(v))]
  if 'low' in nm:
   z0,y0=(-.28,-1.045) if nm=='forelow' else(.005,-1.10)
   for i in(-1.5,-.5,.5,1.5):P.append((*claw((i*.062,y0,z0+abs(i)*.022),(0,-.35,-1),(0,1,-.3),.10,.018),.5,0,(0,0,1)))
  O[nm]=enc(P)
 v,n,t=mesh(tail,(-.4,-1.2,-.3),(.4,.35,1.15),.025,3600);O['tail']=enc([(v,n,t,0,.34+.34*sm(.1,.6,v[:,2]),np.stack([v[:,0]*.4,-.72*one(v),.70*one(v)],1))])
 json.dump(O,open(OUT,'w'),separators=(',',':'));print({k:v['n'] for k,v in O.items()},os.path.getsize(OUT)//1024,'KB')
if __name__=='__main__':go()
