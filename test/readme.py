"""The other README pictures: the bear, the night market, the dead of each city, co-op, gore, and both fighters.
readme.py [bear,market,dead,coop,gore,first]"""
import sys,subprocess
from shot import *
from PIL import Image
from gore import SET,STEP,KILL
W=sys.argv[1].split(',') if len(sys.argv)>1 else ['bear','market','dead','coop','gore','first']
HIDE="for(const k of['#toast','#card','#offer','#call','#cross','#pad','#stick','#mk'])document.querySelector(k).style.visibility='hidden';"
sheet=lambda fs,cols,out,w=1170,h=540:(lambda M:([M.paste(Image.open(f'/tmp/{f}.png').convert('RGB').resize((w,h),Image.LANCZOS),(i%cols*w,i//cols*h)) for i,f in enumerate(fs)],M.save(ROOT+'/docs/'+out,quality=89)))(Image.new('RGB',(cols*w,-(-len(fs)//cols)*h)))
START="()=>{const f=__fb;f.opt.story=false;f.S.tips=31;f.jobs.next=9999;f.S.kills=99;"+HIDE+"window.hold=(x,z,yaw,pt,n,keep=()=>false)=>{const P=f.P;for(let i=0;i<n;i++){P.inv=1e9;P.x=x;P.z=z;P.yaw=yaw;P.pitch=pt;P.vx=P.vz=0;while(f.offer)f.choose(0);for(const q of[...f.Zs.values()])if(!keep(q))f.drop(q);f.frame(.03)}}}"
with sync_playwright() as p:
 b=p.chromium.launch(args=A);new=lambda:(lambda g:(g.click('#go'),fr(g,3),g.evaluate(START),g)[-1])(mk(b,'high',1170,540,device_scale_factor=1.3))
 if 'bear' in W:
  g=new();g.evaluate("()=>{const f=__fb,P=f.P;f.opt.tp=true;f.P.ult=1;P.x=150;P.z=144;P.yaw=.6;for(let i=0;i<7;i++){const a=.6+(i-3)*.2,d=5+i%3*1.7,z=f.mkZ(5000+i,0,150-Math.sin(a)*d,144-Math.cos(a)*d,i%3);z.aw=1;z.hp=z.max=90;f.Zs.set(z.id,z)}window.K=q=>q.id>=5000&&q.id<5010;hold(150,144,.6,-.02,20,K);P.ult=1;f.ultimate()}")
  for i in range(6):g.evaluate("hold(150,144,.6,.02,20,K)");sh(g,f'b{i}')
  g.close()
 if 'market' in W:
  g=new();g.evaluate("()=>{__fb.ride(1);const A=__fb.W3.AR[1];__fb.opt.tp=false;__fb.P.wep=0;hold(A.x,A.z+35.5,0,.06,45)}");sh(g,'m0');g.evaluate("()=>{const A=__fb.W3.AR[1];hold(A.x+10,A.z+3,-1.1,.02,45)}");sh(g,'m1');sheet(['m0','m1'],2,'market.jpg');g.close()
 if 'dead' in W:
  g=new()
  for i in(1,2,3,4):
   g.evaluate("""i=>{const f=__fb,A=f.W3.AR[i];f.ride(i);f.opt.tp=false;f.P.wep=0;const x=A.x+(i==2?9:i==4?9:0),z=A.z+(i==3?8:12);hold(x,z,0,-.06,30);[[-1.5,3.6],[.1,4.6],[1.9,3.9],[-2.6,6],[2.9,6.4]].forEach(([s,d],k)=>{const q=f.mkZ(6000+k*3,0,x+s,z-d,i+3);q.sp=1;q.aw=1;q.fold=.15;q.yaw=Math.PI;f.Zs.set(q.id,q)});window.K=q=>q.id>=6000&&q.id<6020;const p=[...f.Zs.values()].filter(K).map(q=>[q,q.x,q.z]);for(let k=0;k<14;k++){for(const[q,a,c]of p){q.x=a;q.z=c;q.yaw=Math.PI}hold(x,z,0,-.06,1,K)}}""",i);sh(g,f'd{i}')
  sheet(['d1','d2','d3','d4'],2,'regional.jpg');g.close()
 if 'gore' in W:
  g=new();g.evaluate(SET,['mix',1]);g.evaluate(STEP,4);g.evaluate(KILL,'mix');g.evaluate(STEP,5);sh(g,'g0');g.evaluate(STEP,55);sh(g,'g1');sheet(['g0','g1'],2,'gore.jpg');g.close()
 if 'first' in W:
  g=new();g.evaluate("()=>{const f=__fb;f.setS({lvl:30});f.opt.tp=false;f.P.wep=1;[[7,1],[9,-2],[12,2.5],[15,0],[10,.4]].forEach(([a,c],i)=>{const q=f.mkZ(200+i,i%2,330-Math.sin(1.47)*a-Math.cos(1.47)*c,147-Math.cos(1.47)*a+Math.sin(1.47)*c,i%3);q.hp=9e5;f.Zs.set(q.id,q)});window.K=q=>q.id>=200&&q.id<206}")
  for k,ad in(('rifle',0),('br',1),('shotgun',0),('auto',0)):
   g.evaluate("([k,a])=>{const f=__fb;const n=Object.keys(f.D.GUNS);if(!n.includes(k))k=n[k=='br'?6:5];f.setGun(k);f.P.wep=1;f.P.aimT=a;hold(330,147,1.47,-.03,34,K)}",[k,ad]);sh(g,'f'+k)
  sheet(['frifle','fbr','fshotgun','fauto'],2,'firstperson.jpg');g.close()
 if 'coop' in W:
  IP=subprocess.check_output("hostname -I",shell=True,text=True).split()[0];P=[];q=[]
  for i in range(2):
   c=b.new_context(viewport={'width':1170,'height':540},has_touch=True);g=c.new_page();c.expose_function('__tx',lambda to,m,i=i:q.append((i,to,m)));c.add_init_script("window.Native={ip:()=>'%s',send:(ip,m)=>__tx(ip,m),beacon:m=>__tx('*',m),buzz(){},copy(){}}"%IP);g.goto(F+'?dev&q=med');g.wait_for_function('window.__fb',timeout=200000);g.evaluate("window.__stop=1");P.append(g)
  def pump(n):
   for _ in range(n):
    while q:
     i,to,m=q.pop(0)
     for j,g in enumerate(P):
      if j!=i and to in('*','10.0.0.%d'%(j+1)):g.evaluate("([a,b])=>window.onLan(a,b)",['10.0.0.%d'%(i+1),m])
    P[0].wait_for_timeout(150)
  P[1].evaluate("__fb.S.won=true")
  for g,o in zip(P,("{name:'Bear'}","{name:'Clair',who:'rowan',coat:'Moss leather',hair:'Chestnut',aura:'New leaf'}")):g.click('[data-t=Co-op]');g.evaluate(f"Object.assign(__fb.load,{o})")
  pump(56);print('peers',[g.evaluate('__fb.net.peers.size') for g in P])
  for g in P:g.click('#go');fr(g,3);g.evaluate(START);g.evaluate("__fb.opt.tp=true")
  a=[(28,8.6,-1.05),(31.2,10.6,1.45)]
  for r in range(14):
   for i,g in enumerate(P):x,z,y=a[i];g.evaluate("([x,z,y])=>{__fb.P.wep=1;hold(x,z,y,-.03,5)}",[x,z,y])
   pump(2)
  for i,g in enumerate(P):sh(g,f'c{i}')
  sheet(['c0','c1'],2,'coop.jpg')
 b.close()
