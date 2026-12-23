# The city director (horde nights and party moments), then an area boss with three linked players.
import subprocess
from shot import *
snap=len(__import__('sys').argv)>1
with sync_playwright() as p:
 b=p.chromium.launch(args=A);g=mk(b,'med' if snap else 'low');g.click('#go')
 g.evaluate("()=>{const f=__fb;f.P.inv=1e9;f.opt.assist=false;f.P.x=45;f.P.z=14;f.W3.collide(f.P,.4,0);for(let i=0;i<60;i++)f.frame(.04)}")
 print('order the director picks',g.evaluate("()=>{const f=__fb,o=[],w=()=>[...f.Zs.values()].filter(z=>z.type<3&&z.aw).length;for(let n=0;n<8;n++){f.dirNow();let i=0;while(!f.ev.k&&i++<200)f.frame(.04);const k=f.ev.k,x0=f.S.xp;let m=0,t=0;while(f.ev.k&&t<60){f.frame(.04);t+=.04;m=Math.max(m,w())}o.push([k,t.toFixed(0)+'s','most awake '+m,'xp +'+(f.S.xp-x0)]);if(f.offer)f.choose(0)}return o}"))
 print('disco: do they attack?',g.evaluate("()=>{const f=__fb,P=f.P;f.setEv('disco');P.inv=-1;P.hp=100;const z=f.mkZ(5001,0,P.x+1.2,P.z);z.aw=1;z.fold=.3;f.Zs.set(z.id,z);for(let i=0;i<80;i++){P.inv=-1;f.frame(.04)}const a=P.hp;f.setEv('');for(let i=0;i<120;i++){P.inv=-1;f.frame(.04)}const r={hp_after_dancing:a|0,hp_after_music_stops:P.hp|0};if(f.dead)document.querySelector('#again').click();return r}"))
 print('jump height normal / low gravity',g.evaluate("()=>{const f=__fb,P=f.P,j=()=>{P.hp=100;P.inv=1e9;let m=0;f.keys.add('Space');f.frame(.02);f.keys.clear();for(let i=0;i<200;i++){f.frame(.02);m=Math.max(m,P.y-P.fl)}return+m.toFixed(2)};const a=j();f.setEv('moon');const c=j();f.setEv('');return[a,c]}"))
 if snap:
  for k,yaw in[('horde',-1.25),('disco',-1.25),('moon',-1.25),('heads',-1.25)]:
   g.evaluate("""([k,yaw])=>{const f=__fb,P=f.P;for(const q of[...f.Zs.values()])f.drop(q);f.setEv('');f.opt.tp=k=='moon'||k=='disco';P.x=30;P.z=8.5;P.yaw=yaw;P.pitch=-.04;P.inv=1e9;f.setEv(k);f.setGun('rifle');P.wep=1;const V=(a,c)=>[30-Math.sin(yaw)*a+Math.cos(yaw)*c,8.5-Math.cos(yaw)*a-Math.sin(yaw)*c];for(let i=0;i<16;i++){const[x,z]=V(6+i*1.1,(i%5-2)*1.7),q=f.mkZ(6000+i*5+i%4,i==11?2:i%6==5?1:0,x,z,i%3);q.aw=1;q.fold=.3;f.W3.collide(q,.5,0,0);f.Zs.set(q.id,q)}for(let i=0;i<(k=='horde'?22:34);i++){P.x=30;P.z=8.5;f.frame(.03)}if(k=='moon'){f.keys.add('Space');f.frame(.02);f.keys.clear();for(const q of[...f.Zs.values()].filter(q=>q.id>=6000&&q.id<6040))f.H.dmg({id:q.id,d:999,k:[2,1]},f.net.id);for(let i=0;i<26;i++)f.frame(.03)}}""",[k,yaw]);sh(g,'E'+k)
 g.close()
 if len(__import__('sys').argv)>2:raise SystemExit
 IP=subprocess.check_output("hostname -I",shell=True,text=True).split()[0];P=[];q=[]
 for i in range(3):
  c=b.new_context(viewport={'width':1000,'height':462},has_touch=True);g=c.new_page();g.on('pageerror',lambda e:print('ERR',e.message,(e.stack or '')[:500]));c.expose_function('__tx',lambda to,m,i=i:q.append((i,to,m)))
  c.add_init_script("window.Native={ip:()=>'%s',send:(ip,m)=>__tx(ip,m),beacon:m=>__tx('*',m),buzz(){},copy(){}}"%IP);g.goto(F+'?dev&q=low');g.wait_for_function('window.__fb',timeout=200000);g.evaluate("window.__stop=1");P.append(g)
 def pump(n=6):
  for _ in range(n):
   while q:
    i,to,m=q.pop(0)
    for j,g in enumerate(P):
     if j!=i and to in('*','10.0.0.%d'%(j+1)):g.evaluate("([a,b])=>window.onLan(a,b)",['10.0.0.%d'%(i+1),m])
   P[0].wait_for_timeout(150)
 for i,g in enumerate(P):g.click('[data-t=Co-op]')
 pump(70);print('linked with no taps',[g.evaluate('__fb.net.peers.size') for g in P])
 for g in P:g.click('#go');fr(g,2);g.wait_for_timeout(150)
 P[0].wait_for_timeout(1300)
 def rnd(n,k=3):
  for _ in range(n):
   for g in P:fr(g,k)
   P[0].wait_for_timeout(20)
 rnd(10);w=[g.evaluate('__fb.isW()') for g in P].index(True);o=(w+1)%3
 X="[__fb.W3.arenaAt(__fb.P.x,__fb.P.z),__fb.isW()]"
 P[o].evaluate("__fb.ride(3)");rnd(8);print('one leaves for Surrey [place, runs its own world]',[g.evaluate(X) for g in P]);print('the others are asked',[g.evaluate("__fb.offer&&document.querySelector('#offer p').textContent") for g in P])
 t=(w+2)%3;P[w].evaluate("__fb.choose(1)");P[t].evaluate("__fb.choose(1)");rnd(40);print('both stay: downtown still alive, Surrey fight starts',[g.evaluate("[__fb.W3.arenaAt(__fb.P.x,__fb.P.z),__fb.Zs.size,[...__fb.pl.values()].filter(o=>o.h.root.visible).length+' visible']") for g in P])
 for g in(P[w],P[t]):g.evaluate("__fb.ride(3)")
 rnd(10);print('they follow: all in Surrey, all visible, one host',[g.evaluate("[__fb.W3.arenaAt(__fb.P.x,__fb.P.z),__fb.isW(),[...__fb.pl.values()].filter(o=>o.h.root.visible).length]") for g in P]);w=[g.evaluate('__fb.isW()') for g in P].index(True);o=(w+1)%3
 for g in P:g.evaluate("while(__fb.offer)__fb.choose(1)")
 for g in P:g.evaluate("__fb.P.inv=1e9")
 for _ in range(60):
  P[w].evaluate("()=>{for(const z of[...__fb.Zs.values()])if(z.type<3)__fb.H.dmg({id:z.id,d:9999},'x')}");rnd(3)
  if all(g.evaluate('!!(__fb.boss&&__fb.boss.f==3)') for g in P):break
 rnd(6);print('same boss for all',[g.evaluate('[__fb.boss.f,__fb.boss.hp|0]') for g in P])
 for _ in range(60):
  rnd(2)
  if all(g.evaluate('!!__fb.offer?.deal') for g in P):break
 print('everyone gets an offer',[g.evaluate('__fb.offer&&__fb.offer.map(o=>o.t)') for g in P])
 h0=P[w].evaluate('__fb.boss.hp|0');P[o].evaluate("()=>{const i=__fb.offer.findIndex(x=>x.k=='none');__fb.choose(i)}");rnd(10);print('a guest says no deal: boss',P[w].evaluate("[__fb.boss.act,__fb.boss.mad]"))
 P[o].evaluate("__fb.net.send('dmg',{id:1,d:4000},[...__fb.net.peers.keys()].concat(__fb.net.id).sort()[0])") if False else P[w].evaluate("()=>{const b=__fb.boss;b.hp=5;b.fz=0;__fb.H.dmg({id:1,d:50},'x')}");rnd(8);
 for g in P:g.wait_for_timeout(900);
 rnd(4);print('beaten on every phone',[g.evaluate('[__fb.S.bs,__fb.arDone]') for g in P])
 [g.evaluate("(()=>{while(__fb.offer)__fb.choose(1);__fb.ride(2)})()") for g in P];rnd(10);[g.evaluate("while(__fb.offer)__fb.choose(1)") for g in P];w=[g.evaluate('__fb.isW()') for g in P].index(True);P[w].evaluate("()=>{const f=__fb,A=f.W3.AR[2];for(const z of[...f.Zs.values()])f.drop(z);const z=f.mkZ(1,3,A.x,A.z+10,2);z.hp=z.max=2e4;z.act='';z.cd=1;z.sp=9;z.fight=1;z.aw=1;f.Zs.set(1,z)}");rnd(6)
 gone=P.pop(w);gone.close();P[0].wait_for_timeout(7500);acts=set()
 for _ in range(60):
  rnd(1,4);acts|={g.evaluate("__fb.boss?__fb.boss.act||'-':'no boss'") for g in P}
 print('host quits mid-fight, boss keeps going',sorted(acts),[g.evaluate('__fb.isW()') for g in P]);o=0
 for g in P:g.evaluate("(()=>{while(__fb.offer)__fb.choose(1);__fb.ride(0)})()")
 rnd(6);for_off=P[0];for_off.evaluate("(()=>{document.querySelector('#go');const f=__fb;f.opt.near=false})()");print('all home',[g.evaluate('[__fb.W3.arenaAt(__fb.P.x,__fb.P.z),__fb.W3.district(__fb.P.x,__fb.P.z)]') for g in P]);b.close()
