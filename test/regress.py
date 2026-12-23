# Bugs that were found once and must not come back. Exits with an error if any check fails.
import json,sys
from shot import *
bad=[]
def check(n,ok,info=''):
 print('ok  ' if ok else 'FAIL',n,'' if ok else info)
 if not ok:bad.append(n)
def fresh(b,save=None,opt=None,size=(800,360)):
 c=b.new_context(viewport={'width':size[0],'height':size[1]},has_touch=True);g=c.new_page();g.errs=[];g.on('pageerror',lambda e:g.errs.append(e.message[:120]))
 c.add_init_script("if(!sessionStorage.z){sessionStorage.z=1;"+(f"localStorage.setItem('hb_save',{json.dumps(save)});" if save else '')+(f"localStorage.setItem('hb_opt',{json.dumps(opt)});" if opt else '')+"}");g.goto(F+'?dev&q=low')
 try:g.wait_for_function('window.__fb',timeout=60000);g.evaluate('window.__stop=1');return g
 except Exception:return None
RIDE="const f=__fb;f.P.inv=1e9;f.ride(%d);for(let i=0;i<5;i++)f.frame(.04);for(const q of[...f.Zs.values()])f.drop(q);const A=f.W3.AR[%d];"
with sync_playwright() as p:
 b=p.chromium.launch(args=A)
 for n,s in[('labs null','{"lvl":3,"labs":null}'),('caches number','{"lvl":3,"caches":5}'),('text xp','{"lvl":3,"xp":"abc","up":{"gun":"x"}}'),('not JSON','{{{'),('level 99','{"lvl":99}')]:
  g=fresh(b,s);check('damaged save loads: '+n,bool(g) and not g.errs);g and g.context.close()
 g=fresh(b,None,'{"sens":"x","q":"ultra","vol":null}');check('damaged settings load',bool(g) and not g.errs);g.context.close()
 g=fresh(b);g.click('#go');fr(g,3);g.evaluate("__fb.gain(200)");g.reload();g.wait_for_function('window.__fb');g.evaluate('window.__stop=1');g.click('#go');fr(g,3)
 check('unclaimed upgrade survives a restart',g.evaluate("!!__fb.offer"));g.evaluate("__fb.choose(0)")
 g.evaluate("(()=>{"+RIDE%(3,3)+"const z=f.mkZ(1,3,A.x,A.z,3);z.hp=z.max=9e3;z.act='deal';z.fight=1;z.qd=9;z.q=0;f.Zs.set(1,z);f.frame(.02);f.gain(260);f.H.boss({k:'deal',f:3,i:0,j:1,x:z.x,z:z.z},f.net.id);f.choose(2)})()");g.wait_for_timeout(700)
 check('upgrade choice comes back after a boss deal',g.evaluate("!!__fb.offer&&!__fb.offer.deal"));g.evaluate("while(__fb.offer)__fb.choose(0)")
 r=g.evaluate("(()=>{"+RIDE%(1,1)+"const z=f.mkZ(1,3,A.x,A.z,1);z.hp=5e3;z.max=9e3;z.act='';f.Zs.set(1,z);const s=new Set();for(let i=0;i<500;i++){f.frame(.04);const b=f.Zs.get(1);if(b)s.add(b.act)}return[...s]})()")
 check('a boss handed over by a leaving host still attacks',len([a for a in r if a in('throw','slam','charge','swipe')])>1,r)
 g.evaluate("__fb.ride(0)");fr(g,30);r=g.evaluate("(()=>{const f=__fb;const i=f.X.R.info.memory;for(let k=0;k<10;k++){f.nextGun();f.frame(.016)}f.render();const a=i.geometries;for(let k=0;k<100;k++){f.nextGun();f.frame(.016)}f.render();return i.geometries-a})()");check('switching guns does not leak',r<12,r)
 g.context.close()
 for size in[(640,320),(800,360),(915,412)]:
  g=fresh(b,None,None,size);g.click('#go');fr(g,5);g.evaluate("(()=>{"+RIDE%(3,3)+"const z=f.mkZ(1,3,A.x,A.z+16,3);z.hp=z.max=9e3;z.act='deal';z.fight=1;z.qd=60;z.q=0;f.Zs.set(1,z);f.frame(.02);f.H.boss({k:'deal',f:3,i:0,j:3,x:z.x,z:z.z},f.net.id);f.frame(.02)})()")
  hit="(q=>[...document.querySelectorAll(q)].every(e=>{const r=e.getBoundingClientRect(),t=(x,y)=>{const h=document.elementFromPoint(x,y);return h&&(h==e||e.contains(h))};return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&t(r.left+6,r.top+8)&&t(r.right-6,r.top+8)&&t(r.right-6,r.bottom-8)}))"
  check(f'every deal button can be tapped at {size[0]}x{size[1]}',g.evaluate(hit+"('#offer button')"));g.evaluate("(()=>{const f=__fb;f.choose(2);f.ride(0);const s=f.W3.STN[0];f.P.x=s.px+1.5;f.P.z=s.pz+1.5;for(let i=0;i<8;i++)f.frame(.05)})()");check(f'every station button can be tapped at {size[0]}x{size[1]}',g.evaluate("document.querySelectorAll('#stn button').length==11")and g.evaluate(hit+"('#stn button')"));check(f'no page errors at {size[0]}x{size[1]}',not g.errs,g.errs);g.context.close()
 # two phones near each other appear in each other's game with nothing tapped
 import subprocess
 IP=subprocess.check_output("hostname -I",shell=True,text=True).split()[0]
 def pair(near):
  P=[];q=[]
  for i in range(2):
   c=b.new_context(viewport={'width':800,'height':360},has_touch=True);g=c.new_page();c.expose_function('__tx',lambda to,m,i=i:q.append((i,to,m)));c.add_init_script("window.Native={ip:()=>'%s',send:(ip,m)=>__tx(ip,m),beacon:m=>__tx('*',m),buzz(){},copy(){}};%s"%(IP,"" if near or i else "localStorage.setItem('hb_opt','{\"near\":false}')"));g.goto(F+'?dev&q=low');g.wait_for_function('window.__fb');g.evaluate('window.__stop=1');g.click('#go');P.append(g)
  for _ in range(90 if near else 45):
   while q:
    i,to,m=q.pop(0)
    for j,g in enumerate(P):
     if j!=i and to in('*','10.0.0.%d'%(j+1)):g.evaluate("([a,b])=>window.onLan(a,b)",['10.0.0.%d'%(i+1),m])
   for g in P:fr(g,2)
   P[0].wait_for_timeout(130)
   if near and all(g.evaluate("[...__fb.pl.values()].some(o=>o.h.root.visible)") for g in P):break
  return P
 P=pair(1);check('nearby players see each other without tapping anything',all(g.evaluate("[...__fb.pl.values()].some(o=>o.h.root.visible)") for g in P))
 P[0].evaluate("__fb.ride(2)")
 for _ in range(12):
  for g in P:fr(g,3)
  P[0].wait_for_timeout(60)
 check('a player who leaves does not drag the other along',P[1].evaluate("__fb.W3.arenaAt(__fb.P.x,__fb.P.z)==0&&__fb.Zs.size>5&&!!__fb.offer?.inv"));check('both run their own place',all(g.evaluate('__fb.isW()') for g in P))
 for g in P:g.context.close()
 P=pair(0);check('nearby players switched off means nobody appears',not any(g.evaluate("__fb.pl.size") for g in P))
 for g in P:g.context.close()
 b.close()
print('all passed' if not bad else f'{len(bad)} failed');sys.exit(1 if bad else 0)
