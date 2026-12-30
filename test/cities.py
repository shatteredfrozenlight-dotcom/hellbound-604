# Two linked players travel to the real cities together, split up and meet again. Then a bot walks every city from the station to the boss's gate.
import subprocess,sys
from shot import *
bad=[]
def check(n,ok,i=''):
 print('ok  ' if ok else 'FAIL',n,'' if ok else i)
 if not ok:bad.append(n)
with sync_playwright() as p:
 b=p.chromium.launch(args=A);IP=subprocess.check_output("hostname -I",shell=True,text=True).split()[0];P=[];q=[];er=[]
 for i in range(2):
  c=b.new_context(viewport={'width':800,'height':360},has_touch=True);g=c.new_page();g.on('pageerror',lambda e:er.append(e.message[:300]));c.expose_function('__tx',lambda to,m,i=i:q.append((i,to,m)))
  c.add_init_script("window.Native={ip:()=>'%s',send:(ip,m)=>__tx(ip,m),beacon:m=>__tx('*',m),buzz(){},copy(){}}"%IP);g.goto(F+'?dev&q=low');g.wait_for_function('window.__fb',timeout=200000);g.evaluate("window.__stop=1;__fb.jobs.next=9999");g.click('#go');P.append(g)
 def rnd(n,f=2):
  for _ in range(n):
   while q:
    i,to,m=q.pop(0)
    for j,g in enumerate(P):
     if j!=i and to in('*','10.0.0.%d'%(j+1)):g.evaluate("([a,b])=>window.onLan(a,b)",['10.0.0.%d'%(i+1),m])
   for g in P:g.evaluate("n=>{for(let i=0;i<n;i++){__fb.P.inv=1e9;__fb.frame(.04)}}",f)
   P[0].wait_for_timeout(120)
 for _ in range(90):
  rnd(1)
  if all(g.evaluate("[...__fb.pl.values()].some(o=>o.h.root.visible)") for g in P):break
 at="__fb.W3.placeAt(__fb.P.x,__fb.P.z)";sees="[...__fb.pl.values()].some(o=>o.h.root.visible&&Math.hypot(o.tx-__fb.P.x,o.tz-__fb.P.z)<30)"
 P[0].evaluate("__fb.ride(7)");rnd(6);t=P[1].evaluate("__fb.offer&&document.querySelector('#offer').textContent");check('the other phone is asked along',bool(t) and 'Surrey' in t and 'streets' in t,t)
 r=[g.evaluate(at) for g in P];check('nobody is dragged there',r==[7,0],r);P[1].evaluate("__fb.choose(0)");rnd(14)
 r=[g.evaluate(at) for g in P];s=[g.evaluate(sees) for g in P];check('together in Surrey, seeing each other',r==[7,7] and all(s),[r,s])
 z=[g.evaluate("[...__fb.Zs.values()].filter(z=>z.type<3).length") for g in P];rnd(20);z=[g.evaluate("[...__fb.Zs.values()].filter(z=>z.type<3).map(z=>z.id).sort().join()") for g in P];n=len(set(z[0].split(','))&set(z[1].split(',')));check('the same dead on both phones',n>4,z)
 P[1].evaluate("__fb.ride(6)");rnd(25);r=[g.evaluate(at) for g in P];z=[g.evaluate("[...__fb.Zs.values()].filter(z=>z.type<3).length") for g in P]
 while P[0].evaluate("!!__fb.offer"):P[0].evaluate("__fb.choose(1)")
 check('apart in two cities, each with its own dead',r==[7,6] and min(z)>3,[r,z])
 P[1].evaluate("while(__fb.offer)__fb.choose(1);__fb.ride(3)");rnd(6);t=P[0].evaluate("__fb.offer&&document.querySelector('#offer').textContent");P[0].evaluate("__fb.offer&&__fb.choose(0)");rnd(12);r=[g.evaluate(at) for g in P];check('into the fight together',r==[3,3] and 'Lowball' in (t or ''),[r,t]);check('no errors on either phone',not er,er[:3])
 for g in P:g.context.close()
 g=mk(b,'low');g.click('#go')
 r=g.evaluate("(()=>{const W=__fb.W3,o=[0,1,2,3,4].map(()=>[0,0]);for(const b of W.L.bl){const k=o[W.regionAt(b.x,b.z)];k[0]++;if(b.m=='brick')k[1]++}return o})()");check('old Hastings brick stays downtown',r[0][1]>60 and not r[1][1] and not r[2][1] and not r[3][1] and r[4][1]<r[4][0]*.05 and min(q[0] for q in r)>60,r)
 for c in(1,2,3,4):
  r=g.evaluate("""c=>{const f=__fb,W=f.W3,P=f.P,C=W.CITY[c-1];f.jobs.next=9999;f.opt.assist=false;f.ride(4+c);let t=0,stuck=0,lx=P.x,lz=P.z,far=0,d=0,inwall=0,maxz=0;
   while(t<240){d=Math.hypot(C.gate[0]-P.x,C.gate[1]-P.z);if(d<4)break;W.flow([{x:C.gate[0],z:C.gate[1]}],600);const s=W.steer(P.x,P.z);if(!s){stuck=99;break}P.yaw=Math.atan2(-s[0],-s[1]);f.keys.add('KeyW');for(let i=0;i<6;i++){P.inv=1e9;f.frame(.04);t+=.04}f.keys.delete('KeyW');if(W.solidAt(P.x,P.z))inwall++;for(const z of f.Zs.values()){maxz=Math.max(maxz,f.Zs.size);if(!W.inLand(z.x,z.z))far++}while(f.offer)f.choose(0)}f.keys.clear();return{t:Math.round(t),d:Math.round(d),stuck,inwall,wet:far,dead:maxz}}""",c);check(['','Richmond','Burnaby','Surrey','North Vancouver'][c]+': walked from the station to the boss',r['d']<=4 and not r['inwall'] and not r['wet'] and r['dead']>5,r);print('    ',r)
 b.close()
print('all passed' if not bad else 'FAILED: '+', '.join(bad));sys.exit(bool(bad))
