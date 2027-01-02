from shot import *
import subprocess,re
IP=subprocess.check_output("hostname -I",shell=True,text=True).split()[0];print('ip',IP)
with sync_playwright() as p:
 b=p.chromium.launch(args=A+['--js-flags=--expose-gc']);P=[];q=[]
 for i in range(3):
  c=b.new_context(viewport={'width':700,'height':324},has_touch=True);g=c.new_page();g.on('pageerror',lambda e:print('ERR',e.message,(e.stack or '')[:500]))
  c.expose_function('__tx',lambda to,m,i=i:q.append((i,to,m)))
  c.add_init_script("window.Native={ip:()=>'%s',send:(ip,m)=>__tx(ip,m),beacon:m=>__tx('*',m),buzz(){},copy(){}}"%IP);g.goto(F+'?dev&q=low');g.wait_for_function('window.__fb',timeout=200000);g.evaluate("window.__stop=1;window.gc&&gc()");P.append(g)
 def pump(n=6):
  for _ in range(n):
   while q:
    i,to,m=q.pop(0)
    for j,g in enumerate(P):
     if j!=i and to in('*','10.0.0.%d'%(j+1)):g.evaluate("([a,b])=>window.onLan(a,b)",['10.0.0.%d'%(i+1),m])
   P[0].wait_for_timeout(150)
 for i,g in enumerate(P):g.click('[data-t=Co-op]');g.evaluate(f"__fb.load.name='P{i}'")
 pump(16);sh(P[1],'c1');print('near',P[1].locator('.near').count())
 pump(12);print('links',[g.evaluate('__fb.net.links.size') for g in P])
 pump(40);print('mesh',[g.evaluate('[__fb.net.links.size,__fb.net.peers.size]') for g in P])
 for g in P:g.click('#go');fr(g,2);g.wait_for_timeout(150)
 P[0].wait_for_timeout(1300)
 def rnd(n):
  for _ in range(n):
   for g in P:fr(g,3)
   P[0].wait_for_timeout(20)
 rnd(25);S="({w:__fb.isW(),z:__fb.Zs.size,pl:[...__fb.pl.values()].map(o=>o.n+':'+o.hp),k:__fb.S.kills,xp:__fb.S.xp})";print([g.evaluate(S) for g in P])
 P[0].evaluate('__fb.S.inf=[80,-70,-40]');rnd(6);print('each player keeps their own influence, and the others know it',[g.evaluate('[__fb.S.inf,[...__fb.pl.values()].map(o=>o.n+o.inf)]') for g in P]);P[0].evaluate('__fb.S.inf=[0,0,0]')
 P[1].evaluate("__fb.S.pw=['orbit','cub'];__fb.load.abil='spears';__fb.P.cd=0;__fb.ability()");rnd(1);print("a friend's spears are in the air",[g.evaluate('__fb.powers.sp.length') for g in P]);P[1].evaluate("__fb.load.abil='storm';__fb.P.cd=0;__fb.ability();__fb.powers.show('dawn',__fb.P.x,0,__fb.P.z)");rnd(4)
 r=[g.evaluate('[__fb.powers.cubs.size,__fb.powers.blades.count,__fb.powers.st.length]') for g in P];print("everyone sees a friend's cub, blades and storm",r);assert all(q[0]==1 and q[1]>=3 and q[2]==1 for q in r);P[1].evaluate("__fb.S.pw=[]");rnd(4);assert all(g.evaluate('__fb.powers.cubs.size')==0 for g in P)
 P[2].evaluate("()=>{for(const v of __fb.labs[1].v)__fb.isW()?__fb.H.dmg({id:v.id,d:999},__fb.net.id):__fb.net.send('dmg',{id:v.id,d:999})}");rnd(6);print('labs',[g.evaluate('[__fb.S.labs,__fb.S.xp,__fb.S.lvl]') for g in P])
 for i,g in enumerate(P):g.evaluate(f"__fb.setS({{lvl:50}});__fb.P.x=__fb.W3.LAIR.x-4;__fb.P.z=__fb.W3.LAIR.z+{i*2-2};__fb.P.inv=99;__fb.P.yaw=-1.57")
 rnd(60);print('boss',[g.evaluate("__fb.boss&&[__fb.boss.act,__fb.boss.hp|0,__fb.boss.x|0]") for g in P])
 P[1].evaluate("__fb.P.ult=1;__fb.ultimate()");rnd(12);print('frozen',[g.evaluate("__fb.boss.fz.toFixed(1)") for g in P])
 P[2].evaluate("__fb.opt.tp=true;__fb.P.x=__fb.W3.LAIR.x-10;__fb.P.cast=0");rnd(14);print('ramps',[g.evaluate('__fb.ramps().length') for g in P]);sh(P[2],'c2');rnd(30);print('boss after bear',[g.evaluate('__fb.boss.hp|0') for g in P])
 P[0].close();P=P[1:];P[0].wait_for_timeout(7500);rnd(8);print('host left',[g.evaluate(S) for g in P]);b.close()
