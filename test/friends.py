"""Playing with friends whose saves are not like yours, and what is left when they go. Two phones, linked by hand."""
from shot import *
import subprocess
bad=0
def check(n,ok,i=''):
 global bad;bad+=not ok;print('ok  ' if ok else 'FAIL',n,'' if ok else i,flush=True)
IP=subprocess.check_output("hostname -I",shell=True,text=True).split()[0]
with sync_playwright() as p:
 b=p.chromium.launch(args=A);P=[];q=[];E=[]
 for i in range(2):
  c=b.new_context(viewport={'width':640,'height':300},has_touch=True);g=c.new_page();g.on('pageerror',lambda e:E.append(e.message[:300]));c.expose_function('__tx',lambda to,m,i=i:q.append((i,to,m)))
  c.add_init_script("window.Native={ip:()=>'%s',send:(ip,m)=>__tx(ip,m),beacon:m=>__tx('*',m),buzz(){},copy(){}}"%IP);g.goto(F+'?dev&q=low');g.wait_for_function('window.__fb',timeout=200000);g.evaluate("window.__stop=1");P.append(g)
 a,z=P
 def pump(n=6):
  for _ in range(n):
   while q:
    i,to,m=q.pop(0)
    for j,g in enumerate(P):
     if j!=i and to in('*','10.0.0.%d'%(j+1)):g.evaluate("([a,b])=>window.onLan(a,b)",['10.0.0.%d'%(i+1),m])
   P[0].wait_for_timeout(120)
 def rnd(n,k=4):
  for _ in range(n):
   for g in P:g.evaluate("k=>{const f=__fb;f.P.inv=1e9;while(f.offer&&!f.offer.inv)f.choose(0);for(let i=0;i<k;i++)f.frame(.04)}",k)
   pump(1)
 for g in P:g.click('[data-t=Co-op]')
 pump(56);check('they find each other',all(g.evaluate('__fb.net.peers.size')==1 for g in P))
 for g in P:g.click('#go');g.evaluate("()=>{const f=__fb;f.opt.story=false;f.jobs.next=9999}")
 rnd(6);w=[g.evaluate("__fb.net.rank") for g in P];h,o=(a,z) if w[0]<w[1] else (z,a)
 # the one who runs the zombies has beaten Kilo, the other has not
 h.evaluate("()=>{const f=__fb;f.S.won=true;f.setS({lvl:30,won:true})}");o.evaluate("()=>{const f=__fb;f.setS({lvl:30});const L=f.W3.LAIR;f.P.x=L.x-14;f.P.z=L.z}");rnd(14)
 check('Kilo waits for whoever still needs him',o.evaluate("[...__fb.Zs.values()].some(z=>z.type==3&&!z.f)"),o.evaluate("[__fb.P.x,__fb.P.z,__fb.Zs.size]"))
 h.evaluate("()=>{const f=__fb,L=f.W3.LAIR;f.P.x=L.x-10;f.P.z=L.z+4}");rnd(8);h.evaluate("()=>{const f=__fb;const k=[...f.Zs.values()].find(z=>z.type==3);if(k){k.fight=1;k.act='';k.hp=k.max*.3}}");rnd(24)
 J="()=>{const f=__fb,k=[...f.Zs.values()].find(z=>z.type==3);return k?+(k.hp/k.max).toFixed(2):null}";r=[g.evaluate(J) for g in P];check('both see the same Kilo, hurt',None not in r and abs(r[0]-r[1])<.1 and r[0]<.6,r)
 for g in P:g.evaluate("()=>{const f=__fb;f.P.x=f.W3.START.x;f.P.z=f.W3.START.z}")
 rnd(4)
 # one is in the middle of a boss fight when the one who ranks first turns up
 o.evaluate("__fb.ride(1)");rnd(6);
 for _ in range(170):
  o.evaluate("()=>{const f=__fb,A=f.W3.AR[1];f.P.x=A.x;f.P.z=A.z+12;for(const z of[...f.Zs.values()])if(z.type<3)f.H.kill({id:z.id,by:0,s:0,g:0,a:0},0)}");rnd(1,12)
  if o.evaluate("!!__fb.boss"):break
 o.evaluate("()=>{const f=__fb,k=f.boss;if(k){k.fight=1;k.aw=1;k.act='';k.hp=k.max*.4}}");rnd(3);b0=o.evaluate(J)
 h.evaluate("__fb.ride(1)");rnd(10);h.evaluate("()=>{const e=document.querySelector('#stn');}");r=[g.evaluate(J) for g in P];check('a friend who arrives does not start the fight again',b0 is not None and None not in r and all(x<.6 for x in r),[b0,r])
 check('and sees the right boss',h.evaluate("[...__fb.Zs.values()].filter(z=>z.type==3).every(z=>z.f==1)"),[g.evaluate("[...__fb.Zs.values()].filter(z=>z.type==3).map(z=>[z.id,z.f,z.act,z.hp|0,__fb.net.rank,__fb.P.x|0,__fb.P.z|0])") for g in P])
 # everybody leaves while you are on the ground
 o.evaluate("()=>{const f=__fb;f.P.down=6;f.P.hp=0}");h.context.close();P.remove(h);o.evaluate("()=>{const f=__fb;for(const id of[...f.net.peers.keys()]){f.net.peers.delete(id);f.H.gone(0,id)}}");pump(30)
 r=o.evaluate("()=>{const f=__fb;for(let i=0;i<600&&!f.dead;i++)f.frame(.04);return[f.dead,f.P.down]}");check('left on the ground alone, you can get back up',r[0],r)
 o.evaluate("document.querySelector('#again').click()");o.evaluate("for(let i=0;i<30;i++)__fb.frame(.04)");check('and do',o.evaluate("!__fb.dead&&!(__fb.P.down>0)&&__fb.P.hp>0"))
 # a grenade does something to a lab
 r=o.evaluate("""()=>{const f=__fb,l=f.labs[0],v=l.v[0],P=f.P;f.ride(0);for(let i=0;i<10;i++)f.frame(.04);f.setGun(Object.keys(f.D.GUNS).find(k=>/gren|launch|40/i.test(k+f.D.GUNS[k].n))||'gl');P.wep=1;const x=v.box.x??(v.box.x0+v.box.x1)/2,z=v.box.z??(v.box.z0+v.box.z1)/2;const h0=v.hp;for(let k=0;k<4;k++){P.inv=1e9;for(const q of[...f.Zs.values()])f.drop(q);P.x=x;P.z=z-7;P.vx=P.vz=0;P.yaw=Math.PI;P.pitch=-.03;P.rel=0;P.ammo=6;P.cd=0;P.sw=0;f.shoot();for(let i=0;i<40;i++){P.x=x;P.z=z-7;f.frame(.03)}}return[h0,v.hp,f.load.gun]}""");check('the launcher breaks a lab tank',r[1]<r[0],r)
 check('no page errors',not E,E);b.close()
print('all passed' if not bad else f'{bad} FAILED');import sys;sys.exit(bad>0)
