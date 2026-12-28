"""The city that breaks and the weather that lives: src/smash.js, boom.js, copter.js, storm.js. 'python3 test/world.py solo' skips the two linked phones."""
from shot import *
import sys,subprocess
bad=0
def check(n,ok,i=''):
 global bad;bad+=not ok;print('ok  ' if ok else 'FAIL',n,'' if ok else i,flush=True)
PRE="""()=>{const f=__fb,P=f.P,s=f.smash;f.opt.jobs=false;f.jobs.next=9999;f.S.tips=31;f.S.kills=99;window.log=[];const o=s.apply.bind(s);s.apply=(d,m)=>{log.push(d);return o(d,m)};
 window.hold=(t,keep=0,dt=.033)=>{for(let k=Math.round(t/dt);k-->0;){P.inv=keep==2?0:1e9;f.frame(dt);if(!keep)for(const q of[...f.Zs.values()])f.drop(q)}};
 window.go=(x,z)=>{P.x=x;P.z=z;P.y=0;P.vx=P.vz=P.kx=P.kz=0};
 window.lone=(k,x=330,z=147,r=300)=>{let b=null,bd=1e9;s.near(x,z,r,q=>{if(q.k!=k||q.st)return;const d=Math.hypot(q.x-x,q.z-z);if(d<bd){bd=d;b=q}});return b};
 window.zed=(x,z,id,hp=300)=>{const q=f.mkZ(id,0,x,z,0);q.aw=1;q.hp=q.max=hp;f.Zs.set(id,q);return q};go(330,147);hold(.3)}"""
def solo(b):
 g=mk(b,'low',800,366);errs=[];g.on('pageerror',lambda e:errs.append(e.message[:200]));g.click('#go');g.evaluate(PRE)
 r=g.evaluate("()=>{const s=__fb.smash,n={};for(const o of s.it)n[o.k]=(n[o.k]||0)+1;return[n,s.it.every((o,i)=>o.i==i),s.it.filter(o=>o.k&&__fb.W3.STN.some(t=>Math.hypot(o.x-t.px,o.z-t.pz)<3)).length,s.it.filter(o=>o.k&&Math.hypot(o.x-__fb.W3.START.x,o.z-__fb.W3.START.z)<5).length]}")
 check('the city has things to break, all numbered, none in a doorway',len(r[0])==8 and all(v>200 for v in r[0].values()) and r[1] and not r[2] and not r[3],r)
 # a car: dent, fire, explosion, neighbours, the dead, and back again
 r=g.evaluate("""()=>{const f=__fb,s=f.smash,P=f.P;let a=null,b=null;for(const o of s.it){if(o.k||!f.W3.isRoad(o.x,o.z)||f.W3.regionAt(o.x,o.z)||f.W3.arenaAt(o.x,o.z,20))continue;s.near(o.x,o.z,6.2,q=>{if(!q.k&&q!=o&&!a){a=o;b=q}});if(a)break}window.A_=a;window.B_=b;go(a.x+22,a.z);const o=[];log.length=0;s.hit(a,120);o.push(a.st);s.hit(a,200);o.push(a.st,a.lt?1:0);const z=zed(a.x+2.4,a.z,7001,100),far=zed(a.x+14,a.z,7002,100);for(let i=0;i<300&&b.st<3;i++){f.P.inv=1e9;f.frame(.033)}o.push(a.st,b.st,f.Zs.has(7001),f.Zs.has(7002),log.filter(d=>d.k=='boom').length);
  const C=a.q.m[0][0];const c=C.instanceColor.array[a.q.m[0][1]*3];o.push(c>=8);for(const q of[...f.Zs.values()])f.drop(q);go(a.x+300,a.z);hold(1);for(let i=0;i<36;i++){s.scan=0;f.frame(.033);for(const q of[...f.Zs.values()])f.drop(q)}o.push(a.st,C.instanceColor.array[a.q.m[0][1]*3]<2,a.b.h==1.5,a.lt?1:0);return o}""")
 check('a car dents, then burns and lights the street',r[:3]==[1,2,1],r);check('it explodes, sets off the car beside it, kills who is close and spares who is not',r[3:5]==[3,3] and not r[5] and r[7]>=2 and r[8],r);check('it is whole again once everybody has left',r[9:]==[0,True,True,0],r)
 r=g.evaluate("""()=>{const f=__fb,s=f.smash,P=f.P,a=A_;go(a.x+2.6,a.z);P.hp=100;s.out({k:'burn',i:a.i,t:.06});for(let i=0;i<4;i++){P.inv=0;f.frame(.033)}const h=P.hp;P.hp=100;P.down=0;P.inv=1e9;hold(1);return[h,!f.dead]}""");check('standing next to it hurts, but does not kill at once',30<r[0]<95 and r[1],r)
 # water, sparks, glass, clutter
 r=g.evaluate("""()=>{const f=__fb,s=f.smash,o=[];const h=lone(1);go(h.x+9,h.z);hold(.2);const z=zed(h.x+1,h.z,7100,9999);s.hit(h,50);o.push(h.st,h.b.h<0);const x0=z.x;for(let i=0;i<40;i++){f.P.inv=1e9;f.frame(.033)}o.push(Math.hypot(z.x-h.x,z.z-h.z)>1.6);
  const e=lone(2);go(e.x+12,e.z);const q=zed(e.x+2,e.z,7101,9999),t=zed(e.x+2,e.z+30,7102,9999);f.X.rain.u.uAmt.value=0;s.hit(e,99);const dry=s.zap[0].r;const hp=q.hp;for(let i=0;i<60;i++){f.P.inv=1e9;f.frame(.033)}o.push(q.hp<hp-60,t.hp==9999,dry);const e2=lone(2);f.storm.set('storm');f.X.rain.u.uAmt.value=1;s.hit(e2,99);o.push(s.zap.at(-1).r>dry);
  const c=lone(3);go(c.x+8,c.z);const cz=zed(c.x-2.2,c.z,7103,500);log.length=0;s.hit(c,60,-9,0);for(let i=0;i<40;i++){f.P.inv=1e9;f.frame(.033)}o.push(c.st,!!c.pos,cz.hp<500);return o}""")
 check('a hydrant bursts and shoves them back',r[:3]==[3,True,True],r);check('a power box shocks who is near, further in the wet, and nobody across the road',r[3] and r[4] and r[5]<4 and r[6],r);check('a news box flies and hurts',r[7]==3 and r[8] and r[9],r)
 r=g.evaluate("""()=>{const f=__fb,s=f.smash,W=f.W3;go(330,147);hold(.2);let p=null;for(const[X,Z,nx,nz,h]of W.L.shop){if(Math.hypot(X-330,Z-147)>90)continue;for(let u=-h+1;u<h;u+=1.3){const q=s.pane(X+nz*u,Z-nx*u,1.4);if(q&&!W.solidAt(q.px+nx*2,q.pz+nz*2)){p=q;break}}if(p)break}if(!p)return 0;go(p.px+p.nx*6,p.pz+p.nz*6);const n=s.panes.length,z=zed(p.px+p.nx*1.2,p.pz+p.nz*1.2,7200,500);
  f.load.gun='rifle';const v={x:-p.nx,z:-p.nz};const d=f.W3.ray({x:f.P.x,y:1.4,z:f.P.z},{x:v.x,y:0,z:v.z},30);const hit=s.bullet({x:f.P.x+v.x*d,y:1.4,z:f.P.z+v.z*d},v.x,v.z,60);f.frame(.033);s.pn=0;f.frame(.033);return[hit,s.panes.length-n,z.hp<500,s.pane(p.px,p.pz,3.2)===null]}""")
 check('a round through a shop window breaks it over whoever stands below',r and r==[True,1,True,True],r)
 # real shots and real swings reach the city
 r=g.evaluate("""()=>{const f=__fb,s=f.smash,P=f.P;f.opt.assist=false;s.heal(A_);const a=A_;let yaw=0;for(let k=0;k<32;k++){const y=k*.196,x=a.x+Math.sin(y)*6,z=a.z+Math.cos(y)*6;if(!f.W3.solidAt(x,z)&&f.W3.ray({x,y:.8,z},{x:-Math.sin(y),y:0,z:-Math.cos(y)},9)>3){go(x,z);yaw=y;break}}P.yaw=yaw;P.pitch=-.14;f.opt.tp=false;f.setGun('rifle');P.wep=1;hold(.6);P.pitch=-.14;P.yaw=yaw;const h=a.hp;for(let i=0;i<4;i++){P.sw=0;f.shoot();hold(.1);P.pitch=-.14;P.yaw=yaw}const g1=h-a.hp;
  const c=lone(3);c.st&&s.heal(c);go(c.x+Math.sin(c.ry)*1.6,c.z+Math.cos(c.ry)*1.6);P.yaw=Math.atan2(P.x-c.x,P.z-c.z);P.wep=0;P.sw=0;hold(.1);P.yaw=Math.atan2(P.x-c.x,P.z-c.z);f.swing(false);hold(.8);return[g1,c.st]}""")
 check('bullets and blades both count',r[0]>40 and r[1]==3,r)
 # many explosions: pools hold, the scene does not grow, numbers stay sane
 r=g.evaluate("""()=>{const f=__fb,s=f.smash,S=f.X.scene;go(330,147);hold(1);const n0=S.children.length,p0=f.X.R.info.programs.length;let m=0,t=0,n=0;for(let i=0;i<60;i++){s.explode(330+(i%9)*3-12,147,{s:1});for(let k=0;k<5;k++){const q=performance.now();f.P.inv=1e9;f.P.hp=100;f.frame(.033);t+=performance.now()-q;n++;for(const q of[...f.Zs.values()])f.drop(q)}if(i%20==0)f.render()}f.render();const e=f.X.R.getContext().getError();hold(3);return[S.children.length-n0,f.X.R.info.programs.length-p0,e,s.fly.length,s.panes.length,s.on.size,f.P.x,t/n,s.boom.bt.length]}""")
 check('sixty explosions leave nothing behind and build no new shaders',r[0]<12 and r[1]==0 and r[2]==0 and r[3]<=26 and r[4]<=40 and r[5]<150 and r[6]==r[6],r);print('      worst case, game logic per frame: %.2f ms'%r[7])
 # the helicopter
 r=g.evaluate("""()=>{const f=__fb,s=f.smash,c=s.copter;go(318,150);f.P.yaw=1.47;hold(.2);let d=null;for(let i=0;i<30&&!d;i++){f.P.yaw=i*.21;d=c.look()}if(!d)return 0;const l=Math.hypot(d.x-f.P.x,d.z-f.P.z);s.out(d);hold(2.6);const up=c.g.position.y,on=c.on;hold(3.2);const b=!!c.box,down=c.g.position.y;f.render();const e=f.X.R.getContext().getError();go(f.P.x+300,f.P.z);c.t=81;hold(.1);return[l,up,on,down,b,c.on,c.g.visible,e]}""")
 check('a helicopter comes down up the street, stays as a wreck, and is gone later',r and 15<r[0]<35 and r[1]>8 and r[2]==1 and r[3]<2 and r[4] and r[5]==0 and not r[6] and r[7]==0,r)
 # weather
 r=g.evaluate("""()=>{const f=__fb,t=f.storm,o={};go(330,147);const seen=new Set();let mx=0,fl=0,last=0,fast=0,strikes=0,b=0,j=0,pr=0;t.set('dusk');for(let i=0;i<460*8;i++){f.P.inv=1e9;f.P.hp=100;t.hitS=1;f.smash.copter.next=99;const o_={play:true,busy:true,snow:false,hold:0,calm:false,pool:f.X.pool};t.tick(.125,o_);seen.add(t.name);const r=t.w.rain;j=Math.max(j,Math.abs(r-pr));pr=r;mx=Math.max(mx,r);if(t.bt!=null&&t.bt<.13&&!b){strikes++;if(i*.125-last<3)fast++;last=i*.125;b=1}if(t.bt==null)b=0}
  o.a=[seen.size,mx>.9,j,strikes,fast];t.set('storm');t.strike(0,2000);let m=0;f.opt.calm=true;for(let i=0;i<40;i++){f.frame(.033);m=Math.max(m,t.e)}o.calm=m;f.opt.calm=false;t.bt=null;t.strike(0,2000);m=0;for(let i=0;i<10;i++){f.frame(.033);m=Math.max(m,t.e)}o.e=m;o.th=t.th.length;
  f.opt.rain=false;t.th.length=0;t.bt=null;let s=0;for(let i=0;i<900;i++){t.tick(.1,{play:true,busy:true,hold:0,pool:f.X.pool});if(t.bt!=null)s++}o.off=s;f.opt.rain=true;
  t.dark(330,147);let p=1,q=0;for(let i=0;i<14*30;i++){f.frame(.033);p=Math.min(p,...f.X.pool.filter(l=>l.color.g>.4).map(l=>l.intensity))}q=t.d.r;for(let i=0;i<45*10;i++)t.tick(.1,{play:true,busy:true,hold:0,pool:f.X.pool});o.dark=[p<3,q>200,t.d.r<=0];
  f.P.ult=1;f.P.cast=0;f.P.down=0;f.ultimate();for(let i=0;i<80;i++){f.P.inv=1e9;f.frame(.033)}o.au=t.u.uAu.value.x;return o}""")
 check('every kind of weather comes round, and changes gently',r['a'][0]==8 and r['a'][1] and r['a'][2]<.05,r);check('lightning strikes, seconds apart',r['a'][3]>=3 and r['a'][4]==0,r);check('less flashing means a soft glow',r['calm']<.25 and r['e']>.6 and r['th']>=1,r);check('no rain, no lightning',r['off']==0,r);check('the lights of a district fail and come back',all(r['dark']),r);check('the aurora answers the bear',r['au']>.5,r)
 # hostile messages
 r=g.evaluate("""()=>{const f=__fb,s=f.smash,net=f.net,P=f.P;for(const q of[...s.on])s.heal(q);const a=A_;go(a.x+15,a.z);hold(.2);net.recv({i:'h1',f:'rogue1',t:'h',h:0,d:{n:'x',load:{},links:[],rank:9e9,act:true}},'rogue1');let n=0;const say=(t,d)=>net.recv({i:'q'+(n++),f:'rogue1',t,h:0,d},'rogue1');say('p',[a.x+10,0,a.z,0,0,0,0,100,0,5,100,0,0,0,0]);const o=[];
  say('bk',{k:'boom',i:a.i});o.push(a.st);const w=lone(0,a.x+500,a.z,300)||s.it.find(q=>!q.k&&Math.hypot(q.x-a.x,q.z-a.z)>300);say('bh',{i:w.i,d:900});o.push(w.st);log.length=0;for(let i=0;i<200;i++)say('bh',{e:1,x:a.x+12,z:a.z,r:1e9,d:1e9,s:1e9});o.push(log.filter(d=>d.k=='x').length);
  s.tok.clear();say('bh',{i:a.i,d:900});o.push(a.st);const W=[NaN,Infinity,-1,1e308,'x','__proto__',null,[],{},[[1]],true,undefined,.5,99999999];let e=0;for(let i=0;i<4000;i++){const d={};for(const k of['k','i','x','y','z','r','d','s','t','g','e','l'])if(Math.random()<.6)d[k]=W[Math.random()*W.length|0];if(Math.random()<.6)d.k=['dent','burn','boom','hyd','zap','fly','glass','x','heli','bolt','dark','all'][i%12];if(Math.random()<.5)d.i=i%s.it.length;s.tok.clear();try{s.net(i%2?'bh':'bk',d,i%2?'rogue1':net.id);if(i%60==0){P.inv=1e9;P.hp=100;f.frame(.033)}}catch(x){e++;window.__e=x.stack}}
  hold(1);const ok=Number.isFinite(P.x+P.z+P.hp)&&s.fly.every(q=>Number.isFinite(q.x+q.y+q.z));net.peers.clear();net.on('gone',null,'rogue1');return[o,e,window.__e,ok,s.on.size]}""")
 check('a guest cannot order explosions, or break what is far away',r[0][0]==0 and r[0][1]==0 and r[0][2]<=2 and r[0][3]==2,r);check('garbage neither throws nor spreads',r[1]==0 and r[3],r[1:4]);check('no errors',not errs,errs[:3]);g.context.close()
def two(b):
 IP=subprocess.check_output("hostname -I",shell=True,text=True).split()[0];P=[];q=[]
 for i in range(2):
  c=b.new_context(viewport={'width':640,'height':300},has_touch=True);g=c.new_page();g.on('pageerror',lambda e:check('no page errors',False,e.message))
  c.expose_function('__tx',lambda to,m,i=i:q.append((i,to,m)));c.add_init_script("window.Native={ip:()=>'%s',send:(ip,m)=>__tx(ip,m),beacon:m=>__tx('*',m),buzz(){},copy(){}}"%IP);g.goto(F+'?dev&q=low');g.wait_for_function('window.__fb',timeout=200000);g.evaluate("window.__stop=1");P.append(g)
 for i,g in enumerate(P):g.click('[data-t=Co-op]');g.evaluate(f"__fb.load.name='P{i}'")
 for _ in range(80):
  while q:
   i,to,m=q.pop(0);P[1-i].evaluate("([a,b])=>window.onLan(a,b)",['10.0.0.%d'%(i+1),m])
  P[0].wait_for_timeout(150)
  if all(g.evaluate('__fb.net.links.size') for g in P):break
 check('two phones link',all(g.evaluate('__fb.net.links.size') for g in P))
 for g in P:g.click('#go');g.evaluate(PRE)
 def rnd(n):
  for _ in range(n):
   for g in P:g.evaluate("hold(.1)")
   P[0].wait_for_timeout(25)
 rnd(8);w=[g.evaluate('__fb.isW()') for g in P];check('one of them runs the dead',sum(w)==1,w);W,Gs=(P[0],P[1]) if w[0] else (P[1],P[0])
 D="()=>{const s=__fb.smash;let h=0;for(const o of s.it)h=(h*31+Math.round(o.x*10)+Math.round(o.z*10)*7+o.k)|0;return[s.it.length,h]}";a,c=[g.evaluate(D) for g in P];check('both built the same city',a==c,(a,c))
 i=Gs.evaluate("()=>{window.car=lone(0,330,147);__fb.smash.hit(car,900);return car.i}");rnd(4);S="i=>__fb.smash.it[i].st";r=[g.evaluate(S,i) for g in P];check('a guest sets a car alight and both see it',min(r)>=2,r)
 rnd(55);r=[g.evaluate(S,i) for g in P];n=[g.evaluate("log.filter(d=>d.k=='boom').map(d=>d.i)") for g in P];check('it goes up on both, once each, and so does everything it sets off',r==[3,3] and sorted(n[0])==sorted(n[1]) and len(set(n[0]))==len(n[0]),(r,n))
 t="()=>{const s=__fb.smash;return[...s.on].map(o=>[o.i,o.st]).filter(q=>q[1]>1).sort((a,b)=>a[0]-b[0])}"
 for k in(1,2,3):Gs.evaluate("k=>{const o=lone(k);__fb.smash.hit(o,500,6,0)}",k);rnd(2)
 rnd(8);r=[g.evaluate(t) for g in P];check('hydrants, power boxes and clutter agree',r[0]==r[1] and len(r[0])>3,r)
 # somebody who comes late sees the same wreck
 W.evaluate("__fb.smash.seen.clear()");Gs.evaluate("()=>{const s=__fb.smash;for(const o of[...s.on])s.heal(o)}");rnd(16);r=[g.evaluate(S,i) for g in P];check('a phone that joins late is told what is already broken',r==[3,3],r)
with sync_playwright() as p:
 b=p.chromium.launch(args=A);solo(b)
 if 'solo' not in sys.argv:two(b)
 b.close()
print('all passed' if not bad else f'{bad} failed');sys.exit(bad>0)
