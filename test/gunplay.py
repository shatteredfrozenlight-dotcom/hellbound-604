# How shooting feels (src/gunfx.js): flash, kick, brass, holes, hits, held time, and that none of it piles up. Exits with an error if a check fails.
import sys,subprocess
from shot import *
bad=[]
def check(n,ok,i=''):
 print('ok  ' if ok else 'FAIL',n,'' if ok else i,flush=True)
 if not ok:bad.append(n)
SET="""()=>{const f=__fb;f.opt.xmas=false;f.jobs.next=9999;f.S.pw.length=0;f.S.kills=99;f.S.tips=31;f.opt.calm=false;for(const k in f.D.GUNS)f.D.GUNS[k].hip=0;// no luck in these checks

 window.run=(t,dt=.0167)=>{for(let i=0;i<Math.round(t/dt);i++){while(f.offer)f.choose(0);f.P.inv=1e9;f.frame(dt);for(const q of[...f.Zs.values()])if(q.id<5000||q.id>6000)f.drop(q)}};
 window.put=(gun,o={})=>{const P=f.P;for(const q of[...f.Zs.values()])f.drop(q);f.load.gmod=o.mod||'ext';f.opt.tp=!!o.tp;f.setGun(gun);f.guns.clear();f.guns.stopT=0;P.wep=1;P.x=150;P.z=144;P.y=0;P.yaw=o.yaw??.6;P.pitch=o.pit??-.04;P.vx=P.vz=P.kx=P.kz=P.rcl=P.rel=P.sw=P.stop=0;f.mb[0]=0;f.mb[1]=o.aim?1:0;P.ammo=7;P.res=60;run(.8);P.yaw=o.yaw??.6;P.pitch=o.pit??-.04;P.x=150;P.z=144;P.ammo=7;
  if(o.z){const d=o.z.d||3,z=f.mkZ(5000,o.z.ty||0,P.x-Math.sin(P.yaw)*d,P.z-Math.cos(P.yaw)*d,o.z.f||0);z.yaw=z.tyaw=P.yaw+Math.PI;z.aw=1;z.hp=z.max=o.z.hp||900;if(o.z.fz)z.fz=9;f.Zs.set(5000,z);run(.05);z.rise=0;run(.0167);f.render();P.yaw=Math.atan2(-(z.x-P.x),-(z.z-P.z));{const e=z.fold||0,hf=o.z.y=='head'?.22+.4*e:0,y=o.z.y=='head'?1.6-.82*e:o.z.y||.95,x=z.x-Math.sin(z.yaw)*hf,w=z.z-Math.cos(z.yaw)*hf;P.yaw=Math.atan2(-(x-P.x),-(w-P.z));P.pitch=Math.atan2(y-1.66,Math.hypot(x-P.x,w-P.z))};run(.0167);return z}}}"""
with sync_playwright() as p:
 b=p.chromium.launch(args=A);g=b.new_context(viewport={'width':800,'height':360},has_touch=True).new_page();errs=[];g.on('pageerror',lambda e:errs.append((e.stack or e.message)[:300]))
 g.goto(F+'?dev&q=low');g.wait_for_function('window.__fb',timeout=200000);g.evaluate('window.__stop=1');g.click('#go');g.evaluate(SET)
 for tp in(0,1):
  for k in('pistol','shotgun','smg','rifle','sniper','auto12','battle'):
   r=g.evaluate("""([k,tp])=>{const f=__fb,G=f.guns;put(k,{tp});f.shoot();run(.0167);const q=f.me.k,o={live:G.n.live,li:f.X.flash.intensity,z:q.z},p0=f.P.pitch;let r=0,sl=0,br=0;for(let i=0;i<85;i++){run(.0167);r=Math.max(r,q.r);const gd=(tp?f.me.gun:f.vmOf().gw).userData,p=gd.parts,m=p.slide||p.bolt||p.pump;sl=Math.max(sl,Math.abs(m?.position.z||0));br=Math.max(br,G.n.brass)}run(2.4);const c=G.cl.find(c=>c.l>0);return{...o,r,sl,br,end:Math.abs(q.r)+Math.abs(q.z),rest:!!c?.z,zoom:f.X.cam.zoom}}""",[k,tp])
   check(f"{k}, {'third' if tp else 'first'} person: flash, light, kick, action, brass, and all of it settles",r['live']>1 and r['li']>1 and r['r']>.02 and (r['sl']>.01 or k=='smg' and tp) and r['br']==1 and r['end']<.004 and r['rest'] and abs(r['zoom']-1)<.002,r)
 r=g.evaluate("""()=>{const f=__fb,P=f.P,v=new f.guns.pt.constructor();put('shotgun',{pit:0});f.shoot();const w=[];for(let i=0;i<12;i++){run(.0167);f.X.cam.getWorldDirection(v);w.push(Math.abs(Math.asin(v.y)-P.pitch))}return Math.max(...w)}""")
 check('the picture jumps but the aim goes where the player points it',r<.012,r)
 r=g.evaluate("""()=>{const f=__fb,P=f.P;put('rifle',{pit:0});const go=pull=>{P.pitch=0;P.rcl=0;P.rp=0;for(let i=0;i<4;i++){P.sw=0;f.shoot();run(.0167)}const top=P.pitch;if(pull)P.pitch=0;run(.9);return[top,P.pitch]};return[go(0),go(1)]}""")
 check('left alone the muzzle comes most of the way back',r[0][0]>.02 and 0<r[0][1]<r[0][0]*.6,r);check('pulled down by hand, it is not pulled down twice',abs(r[1][1])<.006,r)
 r=g.evaluate("""()=>{const f=__fb,P=f.P,S=f.fx.smash||f.smash,o={};put('launcher',{pit:-.06});P.x=150;P.z=144;const Z=[];for(let i=0;i<5;i++){const d=16+i%2,s=(i-2)*1.4,z=f.mkZ(5100+i,0,P.x-Math.sin(P.yaw)*d+Math.cos(P.yaw)*s,P.z-Math.cos(P.yaw)*d-Math.sin(P.yaw)*s,0);z.hp=z.max=200;z.aw=1;f.Zs.set(z.id,z);Z.push(z)}const cl=()=>{};const am=P.ammo;f.shoot();o.used=am-P.ammo;o.air=f.shots.length;o.nade=!!f.shots[0]?.g.nade;let far=0;for(let i=0;i<90;i++){P.inv=1e9;f.frame(.0167);if(f.shots[0])far=f.shots[0].go;while(f.offer)f.choose(0)}o.far=far;o.left=Z.filter(z=>f.Zs.get(z.id)===z&&!z.die&&z.hp>0).length;o.gone=f.shots.length;
  put('launcher',{pit:-1.3});P.inv=0;P.hp=100;f.shoot();for(let i=0;i<20;i++)f.frame(.0167);o.self=P.hp;P.hp=100;P.down=0;o.mag=(f.load.gmod='ext',f.setGun('pistol'),P.am2={},f.setGun('launcher'),P.ammo);const G=f.D.GUNS.launcher;P.ammo=2;P.res=9;P.rel=0;P.sw=0;f.reload();for(let i=0;i<220;i++){P.inv=1e9;f.frame(.0167)}o.re=P.ammo;const dr=f.vmOf().gd.parts.drum;o.drum=!!dr&&Math.abs(dr.rotation.z)>.5;return o}""")
 check('a grenade is one round, flies, takes a crowd with it, and is dangerous up close',r['used']==1 and r['nade'] and r['far']>8 and r['left']<=1 and r['gone']==0 and r['self']<95,r);check('the drum holds six whatever is fitted, turns, and is filled by hand',r['mag']==6 and r['re']>=6 and r['drum'],r)
 # surfaces
 r=g.evaluate("""()=>{const f=__fb,G=f.guns,W=f.W3,V=G.pt.constructor,seen={},bad=[];for(let i=0;i<5000;i++){const a=i*2.399,o={x:150+Math.cos(i)*30*Math.random(),y:1.66,z:144+Math.sin(i)*30*Math.random()};if(W.solidAt(o.x,o.z))continue;const e=(Math.random()-.4)*.9,d=new V(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)),l=W.ray(o,d,90);if(l>=90)continue;const h=G.probe(new V(o.x+d.x*l,o.y+d.y*l,o.z+d.z*l),d);seen[h.k]=(seen[h.k]||0)+1;if(!(Math.abs(h.n.length()-1)<.001)||h.n.dot(d)>.02||!Number.isFinite(h.off))bad.push([h.k,h.n.toArray(),d.toArray()])}return{seen,bad:bad.length,b:bad.slice(0,3)}}""")
 check('brick, stone, glass, metal, wood, road and pavement are told apart',all(r['seen'].get(k,0)>5 for k in('brick','stone','glass','metal','road','walk')) and r['seen'].get('wood',0)+r['seen'].get('tree',0)>0,r);check('and each faces the shooter',r['bad']<20,r);print('    ',r['seen'])
 r=g.evaluate("""()=>{const f=__fb,G=f.guns;put('rifle',{pit:-.5});const a=G.n.holes;f.shoot();run(.1);const b=G.n.holes;run(5);G.hl.forEach(h=>h.l=Math.min(h.l,1));run(1.3);return[a,b,G.n.holes]}""")
 check('a hole appears, and fades',r[0]==0 and r[1]==1 and r[2]==0,r)
 # bodies
 r=g.evaluate("""()=>{const f=__fb,G=f.guns,o={};let z=put('rifle',{z:{y:'head'}});const m=document.querySelector('#hitm');f.shoot();run(.034);o.w=G.n.wounds;o.mark=m.className;o.part=G.re.find(r=>r.t<1)?.g;run(.3);z=put('rifle',{z:{y:.45}});f.shoot();run(.034);o.leg=G.re.find(r=>r.t<1)?.g;o.mark2=m.className;run(.3);
  z=put('rifle',{z:{hp:10}});f.shoot();run(.034);o.kill=m.className;o.gone=!f.Zs.has(5000);f.hitM(0);o.keep=m.className;f.corpses().forEach(c=>c.hold=99);run(.1);o.w2=G.n.wounds;z=put('rifle',{z:{fz:1}});f.shoot();run(.034);o.ice=G.n.chips;o.w3=G.n.wounds;return o}""")
 check('a wound where it landed, and the part that was hit answers',r['w']==1 and r['part']=='h' and r['leg'] in('L','R'),r);check('hit, head and kill are marked differently',r['mark'].startswith('on crit') and r['mark2'] in('on','on b') and r['kill'].startswith('on kill') and r['keep'].startswith('on kill'),r);check('wounds go with the body, ice only chips',r['w2']==0 and r['ice']>2 and r['w3']==0,r)
 r=g.evaluate("""()=>{const f=__fb,G=f.guns,o=[];for(const[solo,calm,ty]of[[1,0,2],[0,0,2],[1,1,2],[1,0,0]]){put('rifle',{z:{ty,hp:10}});G.c.solo=()=>!!solo;f.opt.calm=!!calm;f.shoot();let m=0;for(let i=0;i<4;i++){f.frame(.0167);m=Math.max(m,f.P.stop||0)}o.push([f.Zs.has(5000),m>0])}G.c.solo=()=>!f.net.links.size;f.opt.calm=false;return o}""")
 check('time holds for a big kill, only alone, and never with less shaking on or for a small one',r==[[False,True],[False,False],[False,False],[False,False]],r)
 # a long fight costs what a short one does
 r=g.evaluate("""()=>{const f=__fb,G=f.guns,P=f.P;put('rifle',{pit:-.1});P.yaw=0;run(.1);f.render();const n0=f.X.scene.children.length,p0=f.X.R.info.programs.length;let live=0,t=0,n=0;const up=G.update.bind(G);G.update=dt=>{const a=performance.now();up(dt);t+=performance.now()-a;n++};for(let i=0;i<420;i++){P.sw=0;P.ammo=20;if(i%3==0)f.shoot();P.yaw+=.013;P.pitch=-.1+.3*Math.sin(i*.1);run(.0167);live=Math.max(live,G.n.live)}delete G.update;f.render();return{grew:f.X.scene.children.length-n0,prog:f.X.R.info.programs.length-p0,live,cap:G.n.cap,ms:t/n,n:G.n}}""")
 check('140 rounds later nothing was added to the scene and no shader was built',r['grew']<=2 and r['prog']==0 and r['live']<=r['cap']+48,r);check('and it takes little time',r['ms']<1.5,r);print('     update %.3f ms, at most %d pieces of %d'%(r['ms'],r['live'],r['cap']))
 r=g.evaluate("""()=>{const f=__fb,G=f.guns,o={x:151,z:144,yaw:0,h:f.me,load:{gun:'shotgun',gmod:'cryo',aura:'nope'}};const W=[NaN,Infinity,-1e9,1e308,'x',null,{},[],undefined,3];try{for(let i=0;i<300;i++){const w=()=>W[Math.random()*W.length|0];o.gfT=0;G.remote(o,{e:Array.from({length:40},()=>Math.random()<.2?w():[w(),w(),w()])});G.remote(o,{e:w()});G.remote(null,{e:[]});G.remote({...o,load:{gun:'zip'}},{e:[[1,2,3]]});if(i%10==0)f.frame(.03)}for(const v of G.P.a)if(!Number.isFinite(v))return'bad number';return Number.isFinite(f.X.flash.intensity)&&Number.isFinite(f.me.k.r)?'':'bad light'}catch(e){return e.message}}""")
 check('nonsense from another phone does no harm',r=='',r)
 check('no errors',not errs,errs[:3]);g.context.close()
 # two linked players
 if '--solo' not in sys.argv:
  IP=subprocess.check_output('hostname -I',shell=True,text=True).split()[0];P=[];q=[]
  for i in range(2):
   c=b.new_context(viewport={'width':640,'height':300},has_touch=True);g=c.new_page();g.errs=[];g.on('pageerror',lambda e,g=g:g.errs.append(e.message[:200]));c.expose_function('__tx',lambda to,m,i=i:q.append((i,to,m)));c.add_init_script("window.Native={ip:()=>'%s',send:(ip,m)=>__tx(ip,m),beacon:m=>__tx('*',m),buzz(){},copy(){}}"%IP);g.goto(F+'?dev&q=low');g.wait_for_function('window.__fb',timeout=200000);g.evaluate('window.__stop=1');P.append(g)
  def pump(n):
   for _ in range(n):
    while q:
     i,to,m=q.pop(0)
     for j,g in enumerate(P):
      if j!=i and to in('*','10.0.0.%d'%(j+1)):g.evaluate('([a,b])=>window.onLan(a,b)',['10.0.0.%d'%(i+1),m])
    P[0].wait_for_timeout(150)
  for g in P:g.click('[data-t=Co-op]')
  for _ in range(9):
   pump(8)
   if all(g.evaluate('__fb.net.links.size')==1 for g in P):break
  for g in P:g.click('#go');fr(g,2);g.wait_for_timeout(150)
  def rnd(n):
   for _ in range(n):
    for g in P:g.evaluate("__fb.P.inv=1e9");fr(g,2)
    P[0].wait_for_timeout(25)
  P[1].evaluate("(()=>{const f=__fb;f.setGun('shotgun');f.P.wep=1;f.P.x=152;f.P.z=144})()");P[0].evaluate("__fb.P.x=150;__fb.P.z=144");rnd(30)
  P[1].evaluate("__fb.P.sw=0;__fb.P.ammo=5;__fb.P.pitch=-1;__fb.shoot()");s=[0,0,0]
  for _ in range(12):
   P[0].wait_for_timeout(25);r=P[0].evaluate("(()=>{const f=__fb;f.P.inv=1e9;f.frame(.0167);const o=[...f.pl.values()][0];return[f.guns.n.live,o?.h.k.r||0,f.guns.n.holes]})()");s=[max(a,c) for a,c in zip(s,r)]
  check("a friend's shotgun flashes, kicks and marks the street on your phone",s[0]>4 and s[1]>.05 and s[2]>=1,s)
  r=[g.evaluate("(()=>{const f=__fb;f.P.stop=0;f.P.wep=1;f.setGun('rifle');f.guns.since=0;f.guns.stopT=0;f.guns.killed({x:f.P.x,z:f.P.z,type:2},{g:6});return[f.net.links.size,f.P.stop]})()") for g in P];check('time never holds in co-op',r==[[1,0],[1,0]],r);check('no errors on either phone',not P[0].errs and not P[1].errs,P[0].errs+P[1].errs)
 b.close()
sys.exit(1 if bad else 0)
