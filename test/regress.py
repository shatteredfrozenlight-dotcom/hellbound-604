# Bugs that were found once and must not come back. Exits with an error if any check fails.
import json,sys
from shot import *
# saving needs a real address, not a file. A small local server: handing the page over through the browser tool takes half a minute
import threading,functools,http.server,os.path as _p
class _Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
_s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(_Q,directory=_p.dirname(F[7:])));threading.Thread(target=_s.serve_forever,daemon=True).start();WEB='http://127.0.0.1:%d'%_s.server_port
bad=[]
def check(n,ok,info=''):
 print('ok  ' if ok else 'FAIL',n,'' if ok else info)
 if not ok:bad.append(n)
# the street the walking, falling and sword checks use: ignore whatever happens to be parked in it
CLEAR='(()=>{for(const b of __fb.W3.boxes)if(b.hx>0&&b.x>304&&b.x<331&&Math.abs(b.z-146.5)<3.6){b.h=-1;b.hx=b.hz=0}})()'
def fresh(b,save=None,opt=None,size=(800,360)):
 c=b.new_context(viewport={'width':size[0],'height':size[1]},has_touch=True);g=c.new_page();g.errs=[];g.on('pageerror',lambda e:g.errs.append(e.message[:120]))
 c.add_init_script("if(!sessionStorage.z){sessionStorage.z=1;"+(f"localStorage.setItem('hb_save',{json.dumps(save)});" if save else '')+(f"localStorage.setItem('hb_opt',{json.dumps(opt)});" if opt else '')+"}");g.goto(F+'?dev&q=low')
 try:g.wait_for_function('window.__fb',timeout=240000);g.evaluate('window.__stop=1');return g
 except Exception:return None
RIDE="const f=__fb;f.P.inv=1e9;f.ride(%d);for(let i=0;i<5;i++)f.frame(.04);for(const q of[...f.Zs.values()])f.drop(q);const A=f.W3.AR[%d];"
with sync_playwright() as p:
 b=p.chromium.launch(args=A)
 for n,s in[('labs null','{"lvl":3,"labs":null}'),('caches number','{"lvl":3,"caches":5}'),('text xp','{"lvl":3,"xp":"abc","up":{"gun":"x"}}'),('not JSON','{{{'),('level 99','{"lvl":99}'),('influence junk','{"lvl":3,"v":2,"inf":[1e9,"x"]}')]:
  g=fresh(b,s);check('damaged save loads: '+n,bool(g) and not g.errs);g and g.context.close()
 g=fresh(b,None,'{"sens":"x","q":"ultra","vol":null}');check('damaged settings load',bool(g) and not g.errs);g.context.close()
 # levels, spirit powers and the abilities that open later
 g=fresh(b,'{"lvl":31,"v":2,"up":{"gun":3},"pw":["orbit","orbit","nope","great","__proto__",7]}');g.click('#go');fr(g,3)
 check('a save with odd powers is repaired',g.evaluate("JSON.stringify(__fb.S.pw)")=='["orbit"]',g.evaluate("__fb.S.pw"))
 r=g.evaluate("(()=>{const f=__fb,L=[];let n=0;while(n++<400){f.P.inv=1e9;f.frame(.04);if(!f.offer)continue;L.push(f.offer.pw?'p':f.offer.ab?'a':'u');f.choose(0)}return[L.join(''),f.S.pw.length,new Set(f.S.pw).size,f.S.ab,f.load.abil,f.S.up]})()")
 check('an old save is owed every choice it earned',r[0]=='p'*5+'aaa'+'u'*7 and r[1]==r[2]==6 and r[3]==3 and r[4]=='leap',r)
 r=g.evaluate("(()=>{const f=__fb,D=f.D;let s=0,o=0;for(let l=1;l<D.GATE;l++)s+=D.need(l);const a=[];for(let l=1;l<50;l++)a.push(D.next(l)?.l>l);return[s,a.every(Boolean),D.next(50)]})()")
 check('the climb is long and every level names what is next',r[0]>28000 and r[1] and r[2] is None,r)
 r=g.evaluate("""(()=>{const f=__fb,P=f.P,D=f.D,out={};f.jobs.next=9999;f.S.pw.length=0;const clear=()=>{for(const q of[...f.Zs.values()])f.drop(q);f.powers.reset();P.x=150;P.z=144;P.y=0;P.yaw=.6;P.vx=P.vz=P.kx=P.kz=0;P.cd=0;P.hp=100;P.wep=0;P.down=0},put=(n,fz,r=4)=>{for(let i=0;i<n;i++){const a=.6+(i-(n-1)/2)*.3,z=f.mkZ(7000+i,2,P.x-Math.sin(a)*r,P.z-Math.cos(a)*r,0);z.aw=1;z.hp=z.max=5000;z.fz=fz||0;f.Zs.set(z.id,z)}},run=t=>{for(let k=0;k<t*25;k++){P.inv=1e9;f.frame(.04);for(const q of[...f.Zs.values()])if(q.id<7000||q.id>7100)f.drop(q)}},lost=()=>[...f.Zs.values()].reduce((s,z)=>s+5000-z.hp,0);
  for(const k of['storm','spears','leap']){clear();put(4,0,k=='leap'?13:4);f.load.abil=k;f.ability();run(3);out[k]=lost()>50}
  for(const k of['orbit','cub','dawn']){clear();f.S.pw=[k];put(3,0,k=='dawn'?9:2);run(k=='dawn'?4:3);out[k]=lost()>20}
  clear();f.S.pw=[];put(3,0,9);run(1);out.none=lost()==0;
  clear();f.S.pw=['heart'];P.inv=0;f.H.hurt({to:f.net.id,d:100});out.heart=P.hp>30&&!P.down&&!f.dead;P.inv=0;P.hp=1;f.H.hurt({to:f.net.id,d:50});out.heartOnce=!!P.down;return out})()""")
 for k,v in r.items():check('power works: '+k,v)
 g.click('#again');fr(g,3);r=g.evaluate("""(()=>{const f=__fb,P=f.P,out={};f.S.pw=['breath','sky'];P.inv=1e9;P.cd=0;f.load.abil='dash';f.ability();for(let i=0;i<12;i++)f.frame(.04);const a=P.cd;f.ability();out.twice=P.cd>a;for(let i=0;i<12;i++)f.frame(.04);const c=P.cd;f.ability();out.notThree=P.cd==c;
  const J=n=>{f.keys.add('Space');for(let i=0;i<n;i++)f.frame(.04);f.keys.delete('Space');f.frame(.04)};P.x=150;P.z=144;P.y=0;P.vy=0;for(let i=0;i<9;i++)f.frame(.04);J(6);let y=P.y;J(1);out.jump=P.vy>4;J(1);out.jumpTwiceOnly=P.vy<7;for(let i=0;i<60;i++)f.frame(.04);out.lands=P.y<.6&&!P.sky&&!P.dj;
  f.S.lvl=3;f.S.pw=[];return out})()""")
 for k,v in r.items():check('power works: '+k,v)
 check('no errors from the powers',not g.errs,g.errs);g.context.close()
 g=fresh(b);g.click('#go');fr(g,3);g.evaluate("__fb.gain(320)");g.reload();g.wait_for_function('window.__fb');g.evaluate('window.__stop=1');g.click('#go');fr(g,3)
 check('unclaimed upgrade survives a restart',g.evaluate("!!__fb.offer"));g.evaluate("__fb.choose(0)")
 g.evaluate("(()=>{"+RIDE%(3,3)+"const z=f.mkZ(1,3,A.x,A.z,3);z.hp=z.max=9e3;z.act='deal';z.fight=1;z.qd=9;z.q=0;f.Zs.set(1,z);f.frame(.02);f.gain(700);f.H.boss({k:'deal',f:3,i:0,j:1,x:z.x,z:z.z},f.net.id);f.choose(2)})()")
 for _ in range(50):# it comes back after a short pause; a busy machine may need longer
  if g.evaluate("!!__fb.offer"):break
  g.wait_for_timeout(200)
 check('upgrade choice comes back after a boss deal',g.evaluate("!!__fb.offer&&!__fb.offer.deal"),g.evaluate("[!!__fb.offer,__fb.S.lvl,__fb.S.xp,__fb.S.up,__fb.dead]"));g.evaluate("while(__fb.offer)__fb.choose(0)")
 r=g.evaluate("(()=>{"+RIDE%(1,1)+"const z=f.mkZ(1,3,A.x,A.z,1);z.hp=5e3;z.max=9e3;z.act='';f.Zs.set(1,z);const s=new Set();for(let i=0;i<1000;i++){f.P.inv=1e9;f.frame(.04);const b=f.Zs.get(1);if(b)s.add(b.act)}return[...s]})()")
 check('a boss handed over by a leaving host still attacks',len([a for a in r if a in('throw','slam','charge','swipe','dance')])>2,r)
 g.evaluate("__fb.ride(0)");fr(g,30);r=g.evaluate("(()=>{const f=__fb;const i=f.X.R.info.memory;const go=()=>{for(let k=0;k<100;k++){f.nextGun();f.frame(.016);if(k%9==0)f.render()}f.render();return i.geometries};go();go();const a=go();return go()-a})()");check('switching guns does not leak',r<8,r)
 g.context.close()
 for size in[(640,320),(800,360),(915,412)]:
  g=fresh(b,None,None,size);g.click('#go');fr(g,5);g.evaluate("(()=>{"+RIDE%(3,3)+"const z=f.mkZ(1,3,A.x,A.z+16,3);z.hp=z.max=9e3;z.act='deal';z.fight=1;z.qd=60;z.q=0;f.Zs.set(1,z);f.frame(.02);f.H.boss({k:'deal',f:3,i:0,j:3,x:z.x,z:z.z},f.net.id);f.frame(.02)})()")
  hit="(q=>[...document.querySelectorAll(q)].every(e=>{const r=e.getBoundingClientRect(),t=(x,y)=>{const h=document.elementFromPoint(x,y);return h&&(h==e||e.contains(h))};return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&t(r.left+6,r.top+8)&&t(r.right-6,r.top+8)&&t(r.right-6,r.bottom-8)}))"
  check(f'every deal button can be tapped at {size[0]}x{size[1]}',g.evaluate(hit+"('#offer button')"));g.evaluate("(()=>{const f=__fb;f.choose(2);f.ride(0);const s=f.W3.STN[0];f.P.x=s.px+1.5;f.P.z=s.pz+1.5;for(let i=0;i<8;i++)f.frame(.05)})()");check(f'every station button can be tapped at {size[0]}x{size[1]}',g.evaluate("document.querySelectorAll('#stn button').length==11")and g.evaluate(hit+"('#stn button')"));check(f'no page errors at {size[0]}x{size[1]}',not g.errs,g.errs);g.context.close()
 # levels, influence, police ammo, gore and voices
 g=fresh(b,'{"lvl":10,"xp":5,"up":{"gun":9}}');check('an old level 10 save becomes level 50',g.evaluate("[__fb.S.lvl,__fb.S.v]")==[50,2]);g.reload();g.wait_for_function('window.__fb');check('and is only converted once',g.evaluate("__fb.mend({lvl:12,v:2}).lvl")==12);g.context.close()
 g=fresh(b);g.click('#go');fr(g,3);check('a new player starts neutral with everyone',g.evaluate("__fb.S.inf")==[0,0,0])
 check('no two groups can love you, and a perfect friend costs you the rest',g.evaluate("(()=>{const f=__fb,I=f.D.INF;for(let i=0;i<20000;i++){const r=Math.random();f.favour(Math.random()*3|0,...(r<.7?I.kill:r<.9?I.star:I.credit));const q=[...f.S.inf].sort((a,b)=>b-a);if(q[1]>=I.love||q[0]>=99&&q[1]>I.hate)return false}return true})()"))
 PUT="const f=__fb,P=f.P;f.S.inf=[%s];f.setEv('');for(const q of[...f.Zs.values()])f.drop(q);P.x=200;P.z=138;f.W3.collide(P,.4,0);P.inv=1e9;"
 check('a killed police zombie always drops ammo',g.evaluate("(()=>{"+PUT%'0,0,0'+"let n=0;for(let i=0;i<20;i++){const q=f.mkZ(700+i*3+1,0,P.x+20,P.z,2);f.Zs.set(q.id,q);const b=f.drops.length;f.H.kill({id:q.id,by:f.net.id,s:i%2,g:i%7,a:0});const d=f.drops.slice(b);if(d.length==1&&!d[0].hp)n++}return n})()")==20)
 check('zombies that love you follow and fight for you',g.evaluate("(()=>{"+PUT%'90,-60,-60'+"const a=f.mkZ(801,0,P.x+3,P.z,0),e=f.mkZ(802,0,P.x+5,P.z+1,1);a.aw=e.aw=1;f.Zs.set(801,a);f.Zs.set(802,e);const h=e.hp;for(let i=0;i<200&&e.hp==h;i++)f.frame(.04);return a.pal&&!e.pal&&e.hp<h})()"))
 check('a hated group sends a hunting party',g.evaluate("(()=>{"+PUT%'-90,20,20'+"for(let i=0;i<20;i++)f.frame(.04);f.huntNow();for(let i=0;i<200;i++){f.frame(.04);if([...f.Zs.values()].some(z=>z.hunt&&z.f==0))return true}return false})()"))
 check('a body that lost its head is whole again when reused',g.evaluate("(()=>{"+PUT%'0,0,0'+"const q=f.mkZ(904,0,P.x+4,P.z,0);q.aw=1;f.Zs.set(904,q);f.frame(.03);const r=q.rig;f.H.kill({id:904,by:0,s:0,g:6,a:0});const cut=(r.cut||[]).length;for(let i=0;i<300;i++)f.frame(.04);return cut>0&&!r.cut&&['head','shL','shR','knL','knR'].every(j=>r.B[j].scale.x>.9)})()"))
 g.evaluate("document.querySelector('#pad [data-k=menu]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:5}))");g.wait_for_timeout(80);g.evaluate("[...document.querySelectorAll('#tabs button')].find(b=>b.dataset.t=='Settings').click()");g.evaluate("document.querySelector('#gg').click()");g.click('#go')
 check('a body keeps its clothes after the hit that killed it',g.evaluate("(()=>{"+PUT%'0,0,0'+"const q=f.mkZ(905,0,P.x+3,P.z,0);q.aw=1;q.hp=20;f.Zs.set(905,q);f.frame(.03);f.H.dmg({id:905,d:90,g:4,k:[1,0]},f.net.id);for(let i=0;i<20;i++)f.frame(.03);const c=f.corpses().at(-1);return!!c?.rig&&c.rig.mat.userData.u.uHit.value===0})()"))
 check('blood and gore can be turned off',g.evaluate("(()=>{"+PUT%'0,0,0'+"const q=f.mkZ(907,0,P.x+4,P.z,0);f.Zs.set(907,q);f.frame(.03);f.H.kill({id:907,by:0,s:0,g:6,a:0});for(let i=0;i<5;i++)f.frame(.04);return !f.gore.on&&!f.gore.sp.a.length&&!f.gore.gb.length&&!f.opt.gore})()"))
 r=g.evaluate("(async()=>{const f=__fb,bad=[];for(const[b,B]of f.D.BOSS.entries())for(const k in B.l)B.l[k].forEach((_,i)=>f.VOICE[''+b+k+i]||bad.push(''+b+k+i));let n=0;for(const k in f.VOICE)try{const d=await f.ac.decodeAudioData(Uint8Array.from(atob(f.VOICE[k]),c=>c.charCodeAt(0)).buffer);if(d.duration>.25)n++}catch{bad.push(k)}return[n,bad]})()")
 check('every boss line has a recording that plays',r[0]>50 and not r[1],r);g.context.close()
 # the four regional zombies, each with its own rule
 g=fresh(b);g.click('#go');fr(g,3);AR="const f=__fb,P=f.P;f.ride(%d);for(let i=0;i<4;i++)f.frame(.03);for(const q of[...f.Zs.values()])f.drop(q);P.hp=100;P.inv=1e9;P.yaw=0;P.pitch=0;f.keys.clear();const A=f.W3.AR[%d],put=(id,d,fc)=>{const q=f.mkZ(id,0,P.x,P.z-d,fc);q.aw=1;f.Zs.set(id,q);return q},run=n=>{for(let i=0;i<n;i++){f.frame(.03);P.vx=P.vz=0;for(const q of[...f.Zs.values()])if(q.id<900&&q.type<3)f.drop(q)}};"
 check('each boss area sends its own zombies',g.evaluate("(()=>{const f=__fb,r=[];for(let a=1;a<5;a++){f.ride(a);f.P.inv=1e9;const s=new Set();for(let i=0;i<260||!s.size&&i<900;i++){f.frame(.04);f.P.inv=1e9;for(const z of f.Zs.values())if(z.f>3)s.add(z.f)}r.push(s.size==1&&s.has(3+a))}return r.every(Boolean)})()"))
 check('Burnaby: a mannequin stands still while watched and moves when not',g.evaluate("(()=>{"+AR%(2,2)+"const q=put(901,12,5);const z0=q.z;run(30);const a=Math.abs(q.z-z0);P.yaw=Math.PI;run(30);return[a<.05,Math.abs(q.z-z0)>1.5]})()")==[True,True])
 check('North Vancouver: the frostbitten cannot be frozen, others can',g.evaluate("(()=>{"+AR%(4,4)+"const q=put(902,8,7),o=put(903,9,0);P.ult=1;f.ultimate();let a=0,b=0;for(let i=0;i<60;i++){f.frame(.03);a=Math.max(a,q.fz);b=Math.max(b,o.fz)}return[a,b>1]})()")==[0,True])
 check('Surrey: a stinker leaves gas that hurts, unless it was frozen',g.evaluate("(()=>{"+AR%(3,3)+"const q=put(904,1.5,6);f.H.kill({id:904,by:0,s:1,g:0,a:0});const c=f.hz.filter(h=>h.k=='gas').length,q2=put(905,1.5,6);f.H.kill({id:905,by:0,s:0,g:0,a:0});P.inv=0;const h=P.hp;let n=0;for(let i=0;i<50;i++){f.frame(.03);P.reg=0}return[c,P.hp<h]})()")==[0,True])
 check('Richmond: a suitcase soaks up body shots from the front until it bursts',g.evaluate("(()=>{"+AR%(1,1)+"f.setGun('smg');P.wep=1;const hit=fc=>{const q=put(906+fc,6,fc);q.hp=q.max=200;P.ammo=20;for(let i=0;i<30;i++){P.aimT=1;P.pitch=-.12;q.x=P.x;q.z=P.z-6;q.yaw=Math.PI;f.frame(.02)}const h=q.hp;P.pitch=-.12;P.yaw=0;P.rcl=0;f.shoot();for(let i=0;i<5;i++)f.frame(.02);const d=h-q.hp;f.drop(q);return d};const a=hit(4),b=hit(0);return[a>0&&a<b*.45,a,b]})()")[0])
 check('distant zombies use the light model, near ones the detailed one',g.evaluate("(()=>{"+AR%(1,1)+"const q=put(920,4,0),o=put(921,24,0);f.frame(.03);f.frame(.03);return q.rig.mesh.geometry==q.rig.near&&o.rig.mesh.geometry==o.rig.far&&o.rig.far.index.count*3<q.rig.near.index.count})()"));check('no page errors from any of it',not g.errs,g.errs);g.context.close()
 # Richmond's lantern show: the right lantern saves you, the open does not, and one is always in reach
 g=fresh(b);g.click('#go');fr(g,3);SHOW="const f=__fb,P=f.P,W=f.W3;f.ride(1);for(let i=0;i<4;i++)f.frame(.03);const A=W.AR[1],go=safe=>{for(const q of[...f.Zs.values()])f.drop(q);P.hp=100;P.down=0;P.x=A.x;P.z=A.z+14;f.H.boss({k:'dance',f:1,s:4,x:A.x,z:A.z-26},f.net.id);const c=f.hz.find(h=>h.k=='dance').c,L=W.LAN.find(l=>l[2]==c);let O=null;for(let x=-20;x<21&&!O;x+=2)if(W.lanAt(A.x+x,A.z+28)<0&&!W.solidAt(A.x+x,A.z+28))O=[A.x+x,A.z+28];for(let i=0;i<140&&f.hz.filter(h=>h.k=='dance').length>2;i++){P.inv=0;P.vx=P.vz=P.kx=P.kz=0;P.reg=0;if(safe){P.x=L[0];P.z=L[1]}else{P.x=O[0];P.z=O[1]}for(const q of[...f.Zs.values()])f.drop(q);f.frame(.03)}const e=P.hp;P.inv=1e9;for(const h of f.hz)h.t=99;f.frame(.03);return e};"
 check('Richmond: standing under the called lantern is safe',g.evaluate("(()=>{"+SHOW+"return go(1)})()")==100);check('Richmond: standing in the open is not',g.evaluate("(()=>{"+SHOW+"return go(0)<100})()"))
 check('no lantern hangs inside a stall and every colour is within 10 m',g.evaluate("(()=>{const f=__fb,W=f.W3,A=W.AR[1];if(W.LAN.some(l=>W.solidAt(l[0],l[1])))return false;for(let x=-30;x<31;x+=2)for(let z=-26;z<34;z+=2){if(Math.hypot(x,z)>32||W.solidAt(A.x+x,A.z+z))continue;for(let c=0;c<3;c++)if(Math.min(...W.LAN.filter(l=>l[2]==c).map(l=>Math.hypot(l[0]-A.x-x,l[1]-A.z-z)))>13.4)return false}return true})()"));check('no page errors at the market',not g.errs,g.errs);g.context.close()
 # the opening film: plays by itself once, can be skipped, never keeps anyone from the game
 c=b.new_context(viewport={'width':800,'height':360},has_touch=True)
 def cine():
  n=c.new_page();n.errs=[];n.on('pageerror',lambda q:n.errs.append(q.message[:160]));n.goto(WEB+'/index.html?dev&intro&q=low',timeout=240000);n.wait_for_function('window.__fb',timeout=240000);n.click('#go');return n
 IN="()=>{const f=__fb;return!f.film.on&&!document.body.classList.contains('film')&&!document.body.classList.contains('menu')&&Math.hypot(f.P.x-f.W3.START.x,f.P.z-f.W3.START.z)<5&&getComputedStyle(document.querySelector('#pad')).display!='none'}"
 g=cine();g.wait_for_function("!__fb.film.on||__fb.film.v.currentTime>1.6",timeout=240000)
 if not g.evaluate('__fb.film.on'):print('skip the film itself: this machine is too slow to play it, so the game moved on',flush=True);g.wait_for_timeout(900);check('a machine too slow for the film still gets the game',g.evaluate(IN));g.close()
 else:
  r=g.evaluate("[__fb.film.v.videoWidth,__fb.film.v.duration,document.querySelector('#intro .cap').textContent]");check('the opening film plays, with its words',r[0]==1280 and 60<r[1]<75 and 'Same alarm' in r[2],r)
  g.evaluate("__fb.film.v.currentTime=__fb.film.v.duration-.6");g.wait_for_function("!__fb.film.on",timeout=240000);g.wait_for_timeout(900);check('the film ends where the game begins',g.evaluate(IN) and g.evaluate("!document.querySelector('#intro')"));check('no errors in the film',not g.errs,g.errs);g.close()
 g=cine();check('it does not play by itself a second time',not g.evaluate('__fb.film.on'));g.close()
 for how in('button','back'):
  g=c.new_page();g.goto(WEB+'/index.html?dev&intro&q=low',timeout=240000);g.evaluate("localStorage.removeItem('hb_intro')");g.close();g=cine();on=g.evaluate('__fb.film.on')
  if on and how=='button':# a slow machine may give the film up before the tap lands
   try:g.click('#intro button',timeout=20000)
   except Exception:print('skip the tap: the film had already given way',flush=True)
  elif on:g.evaluate('onBack()')
  g.wait_for_function('!__fb.film.on',timeout=60000)
  check('Skip goes straight into the game: '+how, g.evaluate(IN) and not g.errs,[on,g.errs]);g.evaluate("localStorage.removeItem('hb_intro')");g.close()
 c.route('**/film.webm',lambda r:r.abort());g=cine();g.wait_for_function('!__fb.film.on',timeout=30000);check('a phone that cannot play the film still gets the game',g.evaluate(IN));c.close()
 # the first minute of a new game, and running down an open street
 g=fresh(b);g.evaluate('window.__stop=1');g.click('#go')
 r=g.evaluate("""()=>{const f=__fb,P=f.P,z=[...f.Zs.values()].filter(z=>z.type<3).map(z=>{const x=z.x-P.x,w=z.z-P.z,d=Math.hypot(x,w);return[d,(-Math.sin(P.yaw)*x-Math.cos(P.yaw)*w)/d]});f.frame(.4);f.frame(.4);return{z,tip:document.querySelector('#toast').textContent}}""")
 check('a new game starts with somebody folded in the road ahead, and says how to walk',len(r['z'])==3 and all(10<d<24 and a>.6 for d,a in r['z']) and 'thumb' in r['tip'],r)
 r=[g.evaluate("""()=>{const f=__fb,P=f.P;let ahead=0,far=0,n=0;for(const z of[...f.Zs.values()])f.drop(z);f.stick.y=-1;f.stick.x=0;for(let x=110;x<235;x+=.16){P.x=x;P.z=144;P.y=0;P.yaw=-Math.PI/2;P.hp=100;f.frame(1/30);if(++n%30==0&&n>90){ahead+=[...f.Zs.values()].some(z=>z.type<3&&z.x-x>4&&Math.hypot(z.x-x,z.z-P.z)<36);far++}}f.stick.y=0;return ahead/far}""") for _ in range(30)]
 check('running down Hastings there is nearly always someone close ahead',sum(r)/30>.70,r);check('no errors in the first minute',not g.errs,g.errs);g.context.close()
 # reloading: the left hand carries the magazine, in both views, for every gun; and the light a sword leaves
 g=fresh(b);g.evaluate('window.__stop=1');g.click('#go');fr(g,3)
 r=g.evaluate("""()=>{const f=__fb,P=f.P,R={},V=P.V3||null;for(const k of['pistol','rifle','smg','sniper','shotgun'])for(const tp of[0,1]){f.opt.tp=!!tp;f.setGun(k);P.wep=1;for(let i=0;i<25;i++){P.inv=1e9;for(const z of[...f.Zs.values()])f.drop(z);f.frame(.03)}P.ammo=0;P.res=50;f.reload();const vm=f.vmOf(),gd=tp?f.me.gun.userData:vm.gd,H=()=>{const o=tp?f.me.B.hL:vm.b2;o.updateWorldMatrix(true,false);const q=o.matrixWorld.elements;return[q[12]-P.x,q[13],q[14]-P.z]},a=H();let far=0,out=0,back=0,n=0,gap=0;while((P.rel>0||P.ammo<1)&&n++<400){f.frame(.02);const h=H();far=Math.max(far,Math.hypot(h[0]-a[0],h[1]-a[1],h[2]-a[2]));const g=gd.parts.mag;if(g){const m=g.position;out=Math.max(out,Math.hypot(m.x,m.y,m.z))}const s=gd.parts.slide||gd.parts.bolt;if(s)back=Math.max(back,Math.abs(s.position.z));if(k=='shotgun'&&P.ammo>1)break}
  const full=P.ammo;P.rel=0;for(let i=0;i<40;i++)f.frame(.03);const e=gd.parts.mag;R[k+tp]={far,out,back,full,home:!e||e.position.length()<1e-6&&e.visible}}f.opt.tp=false;P.wep=0;return R}""")
 check('every reload is done by hand, in both views',all(v['far']>.12 and v['full']>0 and v['home'] and (k[:4]=='shot' or v['out']>.12 and v['back']>.01) for k,v in r.items()),r)
 r=g.evaluate("""()=>{const f=__fb,P=f.P,o={};f.setGun('rifle');P.wep=1;for(let i=0;i<20;i++)f.frame(.03);P.ammo=5;P.res=60;f.reload();for(let i=0;i<20;i++)f.frame(.03);f.keys.clear();document.querySelector('#pad [data-k=swap]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:5}));for(let i=0;i<30;i++)f.frame(.03);const m=f.vmOf().gd.parts.mag;o.wep=P.wep;o.rel=P.rel;P.wep=1;P.rel=0;for(let i=0;i<30;i++)f.frame(.03);o.mag=m.position.length()<1e-6&&m.visible;o.hand=f.vmOf().b2.position.distanceTo(f.vmOf().b2p);return o}""")
 check('a reload cut short leaves the gun whole',r['mag'] and r['rel']<=0 and r['hand']<.01,r)
 check('no errors while reloading',not g.errs,g.errs);g.context.close()
 # the four cities on real streets
 g=fresh(b);g.click('#go');fr(g,3)
 r=g.evaluate("""()=>{const f=__fb,W=f.W3,P=f.P,o=[];f.jobs.next=9999;for(const c of W.CITY){f.ride(4+c.i);for(let i=0;i<40;i++){P.inv=1e9;f.frame(.04)}const z=[...f.Zs.values()],own=z.filter(q=>q.f==3+c.i).length,near=z.every(q=>W.regionAt(q.x,q.z)==c.i),r=W.flow([{x:c.arr[0],z:c.arr[1]}],600),G=W.G,k=Math.floor((c.gate[1]-G.z0)/2)*G.w+Math.floor((c.gate[0]-G.x0)/2),walk=W.field[k]*2,goal=document.querySelector('#obj').textContent;
  for(const q of z)f.drop(q);const s=W.STN[7+c.i];P.x=s.px+1;P.z=s.pz+1;for(let i=0;i<4;i++)f.frame(.04);const st=[...document.querySelectorAll('#stn button')].map(e=>e.textContent);
  P.x=c.gate[0];P.z=c.gate[1];for(let i=0;i<4;i++)f.frame(.04);const b=[...document.querySelectorAll('#stn button')];const gate=b.length==1&&!document.querySelector('#stn').hidden;b[0].click();for(let i=0;i<4;i++)f.frame(.04);
  o.push({n:c.n,own,near,walk,goal,st,gate,name:W.streetName(...c.arr),dist:W.district(...c.arr),arena:W.arenaAt(P.x,P.z,8)==c.i})}return o}""")
 for q in r:
  check('train to '+q['n']+': its own dead, a named street, a station',q['own']>0 and q['near'] and len(q['name'])>4 and len(q['st'])==4 and q['st'][0]=='Downtown',q);check(q['n']+': the boss can be reached on foot and lets you in',20<q['walk']<400 and q['gate'] and q['arena'] and q['goal'].startswith('Find '),q)
 r=g.evaluate("""()=>{const f=__fb,W=f.W3,P=f.P;f.ride(7);for(let i=0;i<5;i++)f.frame(.04);P.inv=0;const a=W.regionAt(P.x,P.z);f.H.reset();for(let i=0;i<3;i++)f.frame(.04);const back=W.regionAt(P.x,P.z);f.ride(0);for(let i=0;i<3;i++)f.frame(.04);return[a,back,W.placeAt(P.x,P.z),W.streetName(200,140),W.district(W.START.x,W.START.z)]}""");check('you come back to the city you fell in, and downtown is untouched',r==[3,3,0,r[3],'Gastown'],r);check('no errors on the way round',not g.errs,g.errs);g.context.close()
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
 # the picture on a real phone: full resolution, and one hiccup never costs it for good
 # served from the app's own address, because the browser sometimes forgets what file:// pages stored
 for o,want in(('{"q":"low"}',['med',2]),('{"q":"low","gv":2}',['low',2])):
  c=b.new_context(viewport={'width':800,'height':360},device_scale_factor=2.5);g=c.new_page();c.add_init_script("if(!sessionStorage.z){sessionStorage.z=1;localStorage.setItem('hb_opt',"+json.dumps(o)+")}");g.goto(WEB+'/index.html?dev');g.wait_for_function('window.__fb',timeout=240000);g.evaluate('window.__stop=1');r=g.evaluate('[__fb.opt.q,__fb.opt.gv]');check('graphics setting after the update: '+want[0],r==want,r)
  r=g.evaluate("[document.querySelector('#c').width,document.querySelector('#c').height]");check('drawn at the full size of the screen: '+want[0],r==([2000,900] if want[0]=='med' else [1600,720]),r)
  g.click('#go');g.wait_for_timeout(300);r=g.evaluate("""()=>{const f=__fb,X=f.X,q=f.opt.q,o=[],A=X.w*X.h;let ch=0,l=X.lv;const run=(s,fn)=>{let t=0;ch=0;while(t<s){const r=fn();t+=r;f.pace(r);if(X.lv!=l){ch++;l=X.lv}}o.push([X.lv,ch])};f.pace(.2);run(25,()=>.012);run(60,()=>.004+.026*X.w*X.h/A);run(900,()=>.004+.026*X.w*X.h/A);const kept=JSON.parse(localStorage.hb_lv||'{}').n;run(400,()=>.012);run(40,()=>.05);const px=[X.w,X.h];return[o,f.opt.q==q,(JSON.parse(localStorage.hb_opt||'{}').q||q)==q,kept,px]}""")
  o=r[0];check('a fast phone keeps the full picture: '+want[0],o[0]==[0,0],r);check('a slow phone settles on a step that holds, and does not see-saw: '+want[0],1<=o[1][0]<=3 and o[2][0]==o[1][0] and o[2][1]<=14 and r[3]==o[2][0],r);check('the full picture comes back when the phone can manage: '+want[0],o[3][0]==0,r);check('a very slow phone goes to the lightest step, setting untouched: '+want[0],o[4][0]==6 and r[1] and r[2],r)
  g.reload();g.wait_for_function('window.__fb',timeout=240000);r=g.evaluate('__fb.X.lv');check('the step that worked is remembered: '+want[0],r==6,r);r=g.evaluate("(()=>{const f=__fb;for(let n=0;n<7;n++){f.toStep(n);f.frame(.03);f.render();if(f.X.R.getContext().getError())return n}return-1})()");check('every step draws without errors: '+want[0],r==-1,r);c.close()
 # no black flash: whatever the speed control does to the canvas, the same frame must end with a picture on it
 c=b.new_context(viewport={'width':640,'height':288},device_scale_factor=2.5);g=c.new_page();g.goto(F+'?dev');g.wait_for_function('window.__fb',timeout=240000);g.evaluate("window.requestAnimationFrame=f=>{window.__cb=f;return 1};document.querySelector('#go').click()");g.wait_for_timeout(1500)
 r=g.evaluate("""()=>{const f=__fb,cv=document.querySelector('#c'),gl=f.X.R.getContext(),px=new Uint8Array(4);f.P.inv=1e9;let t=performance.now()+1e4,blank=0,ch=0,w=cv.width;for(let i=0;i<110;i++){t+=60;const fn=window.__cb;fn(t);if(cv.width!=w){ch++;w=cv.width}gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(cv.width>>1,cv.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(!px[3])blank++}return[blank,ch,f.X.lv]}""");check('no blank frame when the drawing size changes',r[0]==0 and r[1]>0,r);c.close()
 # no freeze the first time something appears: every shader is built during loading and kept
 c=b.new_context(viewport={'width':480,'height':216});g=c.new_page();g.goto(F+'?dev&q=med');g.wait_for_function('window.__fb',timeout=240000);g.evaluate('window.__stop=1');g.evaluate("document.querySelector('#go').click()")
 r=g.evaluate("""()=>{const f=__fb,P=f.P,o=[],R=f.X.R,gl=R.getContext();P.inv=1e9;let n=0;const l=gl.linkProgram;gl.linkProgram=p=>{n++;return l.call(gl,p)};const T=(k,fn,m=3)=>{n=0;fn();for(let i=0;i<m;i++){f.frame(.05);f.render()}if(n)o.push([k,n])};T('start',()=>{});for(const g of['shotgun','smg','sniper','rifle','pistol','smg'])T('gun '+g,()=>{f.setGun(g);P.wep=1});T('shoot',()=>{f.mb[0]=1;P.click=1});f.mb[0]=0;
  for(let c=0;c<9;c++)T('zombie '+c,()=>{const q=f.mkZ(9000+c,c==8?4:0,P.x-Math.sin(P.yaw)*5,P.z-Math.cos(P.yaw)*5,c%8);f.Zs.set(q.id,q)});T('kill',()=>f.H.kill({id:9000,by:0,s:0,g:6,a:0}));T('shatter',()=>{f.Zs.get(9001).fz=3;f.H.kill({id:9001,by:0,s:1,g:0,a:0})});T('gas',()=>f.H.kill({id:9006,by:0,s:0,g:0,a:0}));T('ability',()=>f.ability());T('bear',()=>{P.ult=1;f.ultimate()},8);T('third person',()=>{f.opt.tp=true});for(const i of[1,2,3,4,0])T('ride '+i,()=>f.ride(i));for(let s=0;s<7;s++)T('step '+s,()=>f.toStep(s));return o}""");check('nothing builds a shader in the middle of play',not r,r)
 # walking: the player is never shoved or shaken by walls or the water's edge, zombies never snap, hop or share a spot
 r=g.evaluate("""()=>{const f=__fb,P=f.P,H=Math.hypot;f.opt.tp=false;let big=0,jit=0;for(const[x,z]of[[352.4,225.6],[330,147],[f.labs[0].x+8,f.labs[0].z]])for(let q=0;q<8;q++){P.x=x;P.z=z;P.yaw=q*.785+.2;let lx=0,lz=0;for(let i=0;i<150;i++){f.stick.y=-1;f.stick.run=true;const px=P.x,pz=P.z;f.frame(1/60);for(const z of[...f.Zs.values()])if(H(z.x-P.x,z.z-P.z)<3)f.drop(z);const dx=P.x-px,dz=P.z-pz;if(H(dx,dz)>.22&&i>1)big++;if(dx*lx+dz*lz<-.0009&&i>2)jit++;lx=dx;lz=dz}}return[big,jit]}""");check('walls and water never shake the player',r==[0,0],r)
 r=g.evaluate("""()=>{const f=__fb,P=f.P,W=(a=>Math.atan2(Math.sin(a),Math.cos(a))),K=['hips','head','shL','shR','thL','thR'],pr=new Map();let snap=0,hop=0,same=0;/* bodies falling, lying or getting up tumble as they please */const lie=z=>z.mo==1||z.mo==2;P.x=330;P.z=147;for(let i=0;i<1500;i++){P.yaw+=.004;f.stick.y=-1;f.stick.run=false;f.frame(1/60);const V=[...f.Zs.values()];for(const z of V){if(!z.rig)continue;const a=K.map(k=>z.rig.B[k].quaternion.toArray()),y=z.rig.root.position.y,o=pr.get(z.id);if(o&&o.r==z.rig){if(!lie(z)&&!o.l&&a.some((v,j)=>{const w=o.a[j];return 2*Math.acos(Math.min(1,Math.abs(v[0]*w[0]+v[1]*w[1]+v[2]*w[2]+v[3]*w[3])))>.45}))snap++;if(Math.abs(y-o.y)>.08&&!(z.rise>0||o.up))hop++}pr.set(z.id,{a,y,r:z.rig,l:lie(z),up:z.rise>0})}for(let a=0;a<V.length;a++)for(let b=a+1;b<V.length;b++)if(!lie(V[a])&&!lie(V[b])&&Math.hypot(V[a].x-V[b].x,V[a].z-V[b].z)<.2)same++}f.stick.y=0;return[snap,hop,same]}""");check('zombies do not snap, hop or stand inside each other',r[0]<4 and r[1]==0 and r[2]<20,r);c.close()
 # clips: a tap saves about ten seconds with sound, the app gets every byte, a pause leaves no gap, and memory stays bounded
 c=b.new_context(viewport={'width':480,'height':216});g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(e.message[:160]))
 c.add_init_script("window.__got=[];window.Native={ip:()=>'10.0.0.9',send(){},beacon(){},buzz(){},copy(){},clipAllowed:()=>true,clipBegin:n=>{__got=[n];return/^Hellbound604_[0-9]{8}_[0-9]{6}\\.mp4$/.test(n)},clipPart:s=>{__got.push(s);return true},clipEnd:()=>setTimeout(()=>onClip('content://media/1'),50),clipShare:u=>{window.__sh=u}}")
 g.goto(WEB+'/index.html?dev&q=low');g.wait_for_function('window.__fb',timeout=240000)
 if g.evaluate("__fb.clips.ok&&VideoEncoder.isConfigSupported({codec:'avc1.42E01F',width:848,height:384}).then(s=>s.supported)"):
  g.evaluate("__fb.toStep(4);__fb.clips.lvl=2;__fb.clips.n=-1e9;__fb.P.inv=1e9;document.querySelector('#go').click()");g.wait_for_timeout(9000);t0=g.evaluate("__fb.clips.t");g.evaluate("document.querySelector('#pad [data-k=menu]').dispatchEvent(new PointerEvent('pointerdown'))");g.wait_for_timeout(2500);t1=g.evaluate("__fb.clips.t");check('a pause leaves no gap in the clip',(t1-t0)/1e6<1,(t1-t0)/1e6)
  g.evaluate("document.querySelector('#go').click()");g.wait_for_function('__fb.clips.t>19e6',timeout=240000);r=g.evaluate("(()=>{const c=__fb.clips;return[c.rolling,(c.t-c.V[0].t)/1e6]})()");check('only the last few seconds are kept in memory',r[0] and r[1]<14,r)
  g.evaluate("document.querySelector('#pad [data-k=clip]').dispatchEvent(new PointerEvent('pointerdown'))");g.wait_for_function("/saved to|not work|Could not/.test(document.querySelector('#clip').textContent)",timeout=30000)
  r=g.evaluate("""async()=>{const c=__fb.clips.list[0];if(!c)return[document.querySelector('#clip').textContent];const u=new Uint8Array(await c.blob.arrayBuffer()),got=__got.slice(1).map(s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0))),n=got.reduce((a,b)=>a+b.length,0);let same=n==u.length,k=0;for(const g of got)for(const v of g)if(v!=u[k++])same=false;const v=document.createElement('video');v.muted=true;v.src=URL.createObjectURL(c.blob);await new Promise(r=>{v.onloadeddata=v.onerror=r;setTimeout(r,8000)});document.querySelector('#clip button').click();return[document.querySelector('#clip').textContent,c.sec,c.sound,same,v.videoWidth,v.duration,c.uri,window.__sh]}""")
  check('the clip is about ten seconds, plays, and has sound',len(r)>1 and 8<r[1]<11.5 and r[2] and r[4]==848 and abs(r[5]-r[1])<1.5,r);check('the app receives every byte and can share it',len(r)>1 and r[3] and r[6]==r[7]=='content://media/1',r)
  g.evaluate("__fb.clips.mode='off';__fb.clips.stop();__fb.setGun('smg')");check('no errors while filming',not er,er)
 else:print('note this browser has no video encoder, clip test skipped')
 c.close()
 # the city is frozen in place to save work: nothing in it may have been moved afterwards, and it must stay cheap to draw
 c=b.new_context(viewport={'width':640,'height':320});g=c.new_page();g.goto(F+'?dev&q=med');g.wait_for_function('window.__fb',timeout=240000);g.evaluate('window.__stop=1');g.click('#go')
 r=g.evaluate("""()=>{const f=__fb,B=[];for(const i of[3,4,2,1,0]){f.ride(i);for(let k=0;k<20;k++)f.frame(.05)}const m=f.X.cam.matrix.clone();f.W3.L.still.traverse(o=>{m.compose(o.position,o.quaternion,o.scale);if(o.matrix.elements.some((v,i)=>Math.abs(v-m.elements[i])>1e-4)&&!o.isGroup)B.push(o.type+' '+o.geometry?.type)});return B.slice(0,5)}""");check('nothing in the frozen city has moved',not r,r)
 r=g.evaluate("""()=>{const f=__fb,P=f.P,o=[];f.opt.xmas=true;P.inv=1e9;for(const[x,z,y]of[[330,147,1.47],[-366,112,.6],[30,8.5,-1.25]]){P.x=x;P.z=z;P.yaw=y;for(let i=0;i<9;i++)f.frame(.016);let m=0;for(let i=0;i<2;i++){f.render();m=Math.max(m,f.X.R.info.render.calls)}o.push(m)}return o}""");check('no street takes more than 720 pieces to draw',max(r)<720,r);c.close()
 # phones unpack skins into ETC2, which no desktop browser offers: stand in for the chip and check every size asked of it. Then a chip with no packed layout, then no unpacker at all
 SPY="""(()=>{const P=WebGL2RenderingContext.prototype,G=P.getExtension,E={COMPRESSED_RGB8_ETC2:0x9274,COMPRESSED_SRGB8_ETC2:0x9275,COMPRESSED_RGBA8_ETC2_EAC:0x9278,COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:0x9279},es=Object.values(E);window.__L={ok:0,bad:0};P.getExtension=function(n){return n=='WEBGL_compressed_texture_etc'&&MODE=='etc'?E:/compress/i.test(n)?null:G.call(this,n)};let cur=0;const S=P.texStorage2D;P.texStorage2D=function(t,l,f,w,h){cur=es.includes(f)?f:0;if(!cur)return S.apply(this,arguments)};P.compressedTexSubImage2D=function(t,l,x,y,w,h,f,d){__L[f==cur&&d.byteLength==Math.ceil(w/4)*Math.ceil(h/4)*(f>0x9277?16:8)?'ok':'bad']++};if(MODE=='broken')WebAssembly.instantiate=()=>Promise.reject(Error('no'))})()"""
 for mode in('etc','plain','broken'):
  c=b.new_context(viewport={'width':640,'height':320});g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(e.message[:160]));g.add_init_script("window.MODE='%s';"%mode+SPY);g.goto(F+'?dev&q=low');
  try:g.wait_for_function('window.__fb',timeout=120000)
  except Exception:pass
  r=g.evaluate("""()=>{const f=window.__fb;if(!f)return[0];window.__stop=1;document.querySelector('#go').click();f.P.inv=1e9;const q=f.mkZ(5000,0,f.P.x+2,f.P.z-3,0);f.Zs.set(5000,q);f.frame(.03);f.render();return[__L,f.X.R.getContext().getError(),q.rig.mat.userData.u.uMap.value.image.width]}""")
  check('skins load on a chip that is '+{'etc':'a phone\'s','plain':'without packed layouts','broken':'left without an unpacker'}[mode],r[0] and not er and not r[1] and r[0]['bad']==0 and(r[0]['ok']>200)==(mode=='etc') and r[2]=={'etc':1024,'plain':512,'broken':1}[mode],[r,er]);c.close()
 # characters: everyone arrives dressed, bosses load when you travel, and only one boss holds graphics memory at a time
 for q,w in(('med',1024),('low',1024)):
  c=b.new_context(viewport={'width':640,'height':320});g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(e.message[:160]));g.goto(F+'?dev&q='+q);g.wait_for_function('window.__fb',timeout=240000);g.evaluate('window.__stop=1');g.click('#go')
  r=g.evaluate("""()=>{const f=__fb,o=[];for(let i=0;i<14;i++){const t=[0,0,0,0,0,0,0,0,0,4,0,0,0,0][i],q=f.mkZ(5000+i,t,f.P.x+2+i*.3,f.P.z-3,[0,0,0,0,1,1,2,2,3,3,4,5,6,7][i]);q.aw=1;f.Zs.set(q.id,q)}f.P.inv=1e9;f.frame(.03);f.render();for(const z of f.Zs.values()){const u=z.rig?.mat.userData.u;o.push([u?.uMap.value?.image?.width||0,u?.uHgt.value?.image?.width||0])}return o}""");check('every character has a skin at the right size: '+q,len(r)>=14 and all(x==[w,w] for x in r if x!=[0,0]) and sum(x==[0,0] for x in r)<3,r)
  r=g.evaluate("()=>{const o=[];for(const z of __fb.Zs.values()){const u=z.rig?.mat.userData.u;if(u?.uMap.value)o.push([u.uMap.value,u.uHgt.value].every(t=>t.isCompressedTexture&&t.mipmaps.length>8&&t.mipmaps.every(m=>!m.data)))}const e=__fb.X.R.extensions;return[e.has('WEBGL_compressed_texture_s3tc')||e.has('WEBGL_compressed_texture_etc'),o]}");check('skins stay packed in graphics memory: '+q,not r[0] or(r[1] and all(r[1])),r)
  M=[]
  for _ in range(3):
   for i in(3,4,2,1):g.evaluate('i=>__fb.ride(i)',i);g.wait_for_timeout(1500);g.evaluate('__fb.frame(.03);__fb.render()')
   M.append(g.evaluate('__fb.X.R.info.memory.textures'))
  check('travelling between bosses does not pile up textures: '+q,M[2]-M[1]<=2,M);check('no errors with the new characters: '+q,not er,er);c.close()
 # feet: they lift on the way forward, stay put once planted, and never sink into the road
 g=fresh(b);g.click('#go');fr(g,3);g.evaluate(CLEAR)
 r=g.evaluate(r"""()=>{const f=__fb,V=f.X.cam.position.constructor,a=new V,b=new V,o=[];f.P.inv=1e9;f.P.x=330;f.P.z=147;for(let i=0;i<3;i++)f.frame(.016);for(const ty of[0,1,2])for(const id of[9000,9001,9002]){for(const q of[...f.Zs.values()])f.drop(q);const q=f.mkZ(id,ty,316,146,0);q.aw=1;f.Zs.set(id,q);const R=[];for(let i=0;i<220;i++){f.P.hp=1e6;f.frame(1/60);for(const z of[...f.Zs.values()])if(z!==q)f.drop(z);if(i<60||!q.rig)continue;q.rig.root.updateMatrixWorld(true);q.rig.B.ftL.getWorldPosition(a);q.rig.B.ftR.getWorldPosition(b);R.push([a.x,a.y-q.rig.root.position.y,a.z,b.x,b.y-q.rig.root.position.y,b.z,q.x,q.z])}
  let sl=0,bd=0;for(let i=1;i<R.length;i++){const r=R[i],p=R[i-1],k=r[1]<r[4]?0:3;sl+=Math.hypot(r[k]-p[k],r[k+2]-p[k+2]);bd+=Math.hypot(r[6]-p[6],r[7]-p[7])}o.push([sl/bd,bd,Math.min(...R.map(r=>Math.min(r[1],r[4])))])}return o}""")
 check('zombies plant their feet instead of skating',len(r)==9 and all(x[0]<.8 and x[1]>2 for x in r),r);check('feet stay above the road',all(x[2]>.03 for x in r),r)
 r=g.evaluate("""()=>{const h=__fb.me,B=h.B,V=h.root.position.clone(),o=[];h.root.position.set(0,0,0);h.root.rotation.set(0,0,0);for(const v of[1.5,4.6,8]){let up=0,nu=0,dn=0,nd=0,p;for(let i=0;i<200;i++){h.pose(1/60,{spd:v,wep:0,pitch:0});h.root.updateMatrixWorld(true);B.ftL.getWorldPosition(V);if(i>20){if(V.z<p){up+=V.y;nu++}else{dn+=V.y;nd++}}p=V.z}o.push([up/nu,dn/nd])}return o}""")
 check('the hero lifts the foot that swings forward',all(a>b+.02 for a,b in r),r);g.context.close()
 # bodies: they fall, settle on something solid, go to sleep, and different blows give different falls
 g=fresh(b);g.click('#go');fr(g,3);g.evaluate(CLEAR)
 r=g.evaluate(r"""()=>{const f=__fb,o=[];f.P.inv=1e9;f.P.x=330;f.P.z=147;for(let i=0;i<3;i++)f.frame(.016);for(const[n,G,p,m]of[[0,1,1,0],[1,0,2.7,0],[2,4,1,0],[3,3,6,1],[4,6,4,0]]){for(const q of[...f.Zs.values()])f.drop(q);f.corpses().length=0;const q=f.mkZ(9000+n,0,322,146,0);q.aw=1;f.Zs.set(q.id,q);for(let i=0;i<20;i++){f.P.hp=1e6;f.frame(1/60);for(const z of[...f.Zs.values()])if(z!==q)f.drop(z)}const x0=q.x;f.H.kill({id:q.id,by:0,s:0,g:G,a:-1.57,p,m});for(let i=0;i<240;i++){f.frame(1/60);for(const z of[...f.Zs.values()])f.drop(z)}const c=f.corpses()[0],d=c&&c.doll;o.push(d?[d.P.every(w=>isFinite(w.x+w.y+w.z)),Math.min(...d.P.map(w=>w.y)),Math.max(...d.P.map(w=>w.y)),d.still>.4,x0-d.P[8].x,c.rig.B.hips.quaternion.toArray().every(isFinite)]:null)}return o}""")
 check('bodies fall and lie still',len(r)==5 and all(x and x[0] and x[5] and x[1]>0 and x[2]<.75 and x[3] for x in r),r);check('a shotgun throws a body further than a head shot drops it',r[1] and r[0] and r[1][4]>r[0][4]+.3,r)
 r=g.evaluate("()=>{const f=__fb,q=f.mkZ(9100,0,325,146,0);q.aw=1;q.hp=q.max=900;f.Zs.set(q.id,q);for(let i=0;i<70;i++)f.frame(1/60);const v0=q.v;f.H.dmg({id:q.id,d:20,l:1,k:[0,0]},f.net.id);let lo=1e9;for(let i=0;i<40;i++){f.frame(1/60);lo=Math.min(lo,q.v);}return[v0,lo,q.limp,q.kn]}")
 check('a leg shot drops them to a knee, then they limp',r[0]>.8 and r[1]<.4 and r[2]==1,r);g.context.close()
 # calls for help: each kind starts, pays once and cleans up; the daily challenge counts and pays once; Kilo's gate
 g=fresh(b);g.click('#go');fr(g,20)
 r=g.evaluate(r"""()=>{const f=__fb,J=f.jobs,o=[];const K=n=>{for(let i=0;i<n;i++){f.P.inv=1e9;f.P.hp=100;f.frame(1/30)}};for(const k of['rescue','hold','escort']){J.j=null;let ok=false;for(let i=0;i<30&&!ok;i++){K(3);ok=J.start(k)}const n0=f.S.jobs;let t=0;const kind=J.j&&J.j.k;while(J.j&&t<3000){const j=J.j;if(j.k=='escort'&&j.st){f.P.x=j.x=j.to.x;f.P.z=j.z=j.to.z;j.sv.x=j.to.x+2;j.sv.z=j.to.z}else{f.P.x=j.x+1.2;f.P.z=j.z+1.2}if(t%10==0)for(const z of[...f.Zs.values()])if(z.type<3)f.H.kill({id:z.id,by:f.net.id,s:1,g:0,a:0});K(1);t++}o.push([kind,f.S.jobs-n0,!J.j,J.ring.visible])}return o}""")
 check('every call for help can be won, once',all(x[1:]==[1,True,False] for x in r) and [x[0] for x in r]==['rescue','hold','escort'],r)
 r=g.evaluate("()=>{const f=__fb;for(let i=0;i<400;i++)for(const k of['head','ice','melee','gun','run','brute','cop','job'])f.did(k);const x=f.S.xp+f.S.lvl*1e6;for(let i=0;i<99;i++)f.did('head');return[f.S.day.ok,x==f.S.xp+f.S.lvl*1e6]}");check('the daily challenge pays once',r==[True,True],r)
 r=g.evaluate("()=>{const f=__fb,o=[];for(const l of[24,25]){f.setS({lvl:l});for(let i=0;i<3;i++)f.frame(.03);o.push(f.W3.GATE.open)}return o}");check("Kilo's gate opens at 25",r==[False,True],r);check('no errors in the new jobs',not g.errs,g.errs);g.context.close()
 g=fresh(b,'{"lvl":3,"v":2,"day":{"id":"x","n":"y"},"jobs":-4}');check('a damaged daily challenge loads',bool(g) and not g.errs and g.evaluate("__fb.S.day.n==0&&__fb.S.jobs==0"));g.context.close()
 g=fresh(b,None,'{"xmas":true}');g.click('#go');fr(g,5);check('holiday mode left on over Christmas is switched off once',g.evaluate("__fb.opt.xmas===undefined&&__fb.opt.xo==1"));g.context.close()
 check('it is only Christmas from December 10 to 26',open('../src/festive.js' if _p.exists('../src/festive.js') else 'src/festive.js').read().count('q>=10&&q<=26')==1)
 g=fresh(b,None,'{"xmas":true,"xo":1}');g.click('#go');fr(g,30);r=g.evaluate("()=>{const f=__fb;return[f.festive.on,f.X.rain.u.uSn.value,f.W3.REF.uRn.value]}");check('holiday mode turns on',r==[True,1,0],r);g.evaluate("__fb.opt.xmas=false");fr(g,3);check('and off again',g.evaluate("!__fb.festive.on&&__fb.X.rain.u.uSn.value==0"));check('no errors in holiday mode',not g.errs,g.errs);g.context.close()
 # the everyday aura stays on the ground, and every scanned material made it to the graphics chip
 c=b.new_context(viewport={'width':640,'height':300});g=c.new_page();g.errs=[];g.on('pageerror',lambda e:g.errs.append(e.message[:120]));g.on('console',lambda m:m.type=='error' and g.errs.append(m.text[:200]));g.goto(F+'?dev&q=med');g.wait_for_function('window.__fb',timeout=240000);g.evaluate('window.__stop=1');g.click('#go');fr(g,3)
 r=g.evaluate("""()=>{const f=__fb;f.opt.xmas=false;f.P.inv=1e9;f.P.x=318.5;f.P.z=151;f.P.yaw=2.75;f.P.pitch=.1;for(let i=0;i<6;i++){f.P.x=318.5;f.P.z=151;f.frame(.02);for(const q of[...f.Zs.values()])f.drop(q)}if(f.X.vm)f.X.vm.visible=false;f.X.rain.mesh.visible=false;f.render();const c=document.createElement('canvas');c.width=64;c.height=30;const x=c.getContext('2d');x.drawImage(document.querySelector('#c'),0,0,64,30);const d=x.getImageData(4,3,14,7).data;let R=0,B=0;for(let i=0;i<d.length;i+=4){R+=d[i];B+=d[i+2]}return[R,B]}""");check('the aura does not paint shopfronts blue',r[0]>0 and r[1]<r[0]*1.6,r);check('no shader errors with the scanned materials',not g.errs,g.errs);c.close()
 # weapons and the bear: every finish map keeps all its channels, blades and guns use their finished skins, the bear draws clean
 g=fresh(b);g.click('#go');fr(g,3);g.evaluate("()=>{const f=__fb;f.load.melee='katana';f.buildMe();f.P.wep=1}")
 for k in('pistol','shotgun','smg','sniper','rifle'):g.evaluate("k=>{__fb.setGun(k)}",k);fr(g,2)
 g.wait_for_timeout(9000);r=g.evaluate("()=>{const f=__fb,o=[];for(const w of[f.vmOf().gw,f.vmOf().mw,f.me.root])w.traverse(q=>{const m=q.material;if(m?.defines?.XA_NORMAL&&m.roughnessMap)o.push([m.map.image.width>=1024,m.roughnessMap.format!=1028&&m.roughnessMap.format!=36283,m.normalMap.format!=36283,m.roughnessMap.image.width>1])});return o}")
 check('weapon skins arrive whole',len(r)>4 and all(all(x) for x in r),r[:4])
 r=g.evaluate("()=>{const f=__fb,z=f.spawn?.length;let m=0;f.P.ult=100;f.opt.tp=true;f.bearOf().set({op:1,rise:1,t:1,roar:1,turn:0,lunge:0,claw:.5,left:0});f.bearOf().root.visible=true;f.render();return f.bearOf().root.visible}");check('the bear draws without errors',r and not g.errs,g.errs);g.context.close()
 # the sword chain: five swings, each throwing force past the blade, and the finisher furthest
 g=fresh(b);g.click('#go');fr(g,3);g.evaluate(CLEAR)
 r=g.evaluate("""()=>{const f=__fb,P=f.P,o={k:[]};f.jobs.next=9999;P.wep=0;const clear=()=>{for(const q of[...f.Zs.values()])f.drop(q)},go=n=>{for(let i=0;i<n;i++){P.inv=1e9;P.x=330;P.z=147;P.kx=P.kz=0;P.yaw=1.47;f.frame(.0167)}};
  const at=(d,s=0)=>{const fx=-Math.sin(1.47),fz=-Math.cos(1.47),z=f.mkZ(9500+Math.random()*400|0,1,330+fx*d-fz*s,147+fz*d+fx*s,0);z.hp=z.max=99999;f.Zs.set(z.id,z);return z};
  const run=(n,d,s)=>{P.combo=n;P.sw=0;clear();go(1);clear();const z=at(d,s);f.swing();o.k.push(f.me.swing.kind);for(let i=0;i<110;i++){z.x=330-Math.sin(1.47)*d+Math.cos(1.47)*(s||0);z.z=147-Math.cos(1.47)*d-Math.sin(1.47)*(s||0);z.atk=0;for(const q of[...f.Zs.values()])if(q!=z)f.drop(q);go(1)}return z.hp<99999};
  o.near=[0,1,2,3,4].map(n=>run(n,4.6));o.far=[0,1,2,3,4].map(n=>run(n,9.5));o.side=run(4,8,5);go(90);o.all=f.force.all.length;o.idle=f.force.a.length;return o}""")
 check('five swings in the chain',r['k'][:5]==[0,1,3,4,5],r);check('every swing throws force past the blade',all(r['near']),r);check('only the finisher reaches far down the street',r['far']==[False]*4+[True],r);check('force goes where it is aimed',not r['side'],r);check('force effects are put away',r['idle']==0 and r['all']<26,r);check('no errors in the chain',not g.errs,g.errs);g.context.close()
 # animator-made moves: they fit our bodies, feet stay near the ground, and the blade really travels in every cut
 g=fresh(b);g.click('#go');fr(g,3)
 r=g.evaluate("""()=>{const f=__fb,h=f.me,o={bad:0,feet:[],cut:[]},V=f.P&&h.root.position.clone();f.P.wep=0;const J=f.me.B,tip=()=>{h.root.updateMatrixWorld(true);return h.mel.localToWorld(V.clone().set(0,1.1,0))};
  h.root.position.set(0,0,0);h.root.rotation.set(0,0,0);const low=()=>{h.root.updateMatrixWorld(true);return Math.min(J.ftL.getWorldPosition(V.clone()).y,J.ftR.getWorldPosition(V.clone()).y)};
  for(const v of[0,1.5,4.6,8]){let a=9,b=-9;for(let i=0;i<120;i++){h.pose(1/60,{spd:v,wep:0,pitch:0,guard:true});const y=low();if(i>30){a=Math.min(a,y);b=Math.max(b,y)}}o.feet.push([a.toFixed(2),b.toFixed(2)])}
  for(const k of[0,1,3,4,5]){for(let i=0;i<30;i++)h.pose(1/60,{spd:0,wep:0,pitch:0,guard:true});h.swing={t:0,dur:.6,kind:k};let d=0,l=tip();for(let i=0;i<34;i++){h.pose(1/60,{spd:0,wep:0,pitch:0,guard:true});const p=tip();d+=p.distanceTo(l);l=p}o.cut.push(+d.toFixed(1))}
  for(const n in J){const q=J[n].quaternion;if(!(Math.abs(q.length()-1)<.01))o.bad++}return o}""")
 check('animated moves fit the body',r['bad']==0 and all(-.12<float(a)<.2 for a,_ in r['feet']),r);check('the blade travels in every cut',all(x>3 for x in r['cut']),r);g.context.close()
 # window sections: on open walls only, near ones only, and never more than there is room for
 g=fresh(b);g.click('#go');fr(g,3)
 r=g.evaluate("""()=>{const f=__fb,k=f.W3.L.kit,c=()=>Object.fromEntries(Object.entries(k.m).map(([n,m])=>[n,[m.count,m.instanceMatrix.count]]));k.update(330,147,70);const a=c();k.update(330,147,38);const b=c();k.update(-900,-900,70);const d=c(),s=o=>Object.values(o).reduce((q,v)=>q+v[0],0);return{fronts:k.fronts,all:f.W3.L.kf.length,near:s(a),short:s(b),none:s(d),fit:Object.values(a).every(([n,m])=>n<=m)}}""")
 check('window sections stand on open walls near you',r['fronts']>500 and r['fronts']<r['all'] and r['near']>100 and r['short']<r['near'] and r['none']==0 and r['fit'],r);check('no errors on the new fronts',not g.errs,g.errs);g.context.close()
 # rain: belongs to the world, keeps time on a slow phone, hangs still in Absolute Zero, stays out of the mirror, and can be switched off
 g=fresh(b);g.click('#go');fr(g,3)
 r=g.evaluate("()=>{const R=__fb.X.rain,u=R.u,o={};const run=(n,dt,on,h)=>{const t=u.uT.value;for(let i=0;i<n;i++)R.at(0,dt,on,h);return u.uT.value-t};o.fast=run(120,1/60,1,0);o.slow=run(20,.1,1,0);o.ice=run(60,1/60,1,1);o.wet=[u.uAmt.value,R.mesh.visible];run(80,1/60,0,0);o.off=[u.uAmt.value,R.mesh.visible];o.dry=[...Array(240).keys()].filter(t=>{for(let i=0;i<40;i++)R.at(t,.1,1,0);return u.uAmt.value<.01}).length;const m=R.mesh.layers;o.lay=[m.isEnabled(0),m.isEnabled(1),m.isEnabled(2)];return o}")
 check('rain keeps the same time at any frame rate',abs(r['fast']-2)<.02 and abs(r['slow']-2)<.02,r);check('Absolute Zero stops the rain in mid-air',r['ice']==0,r);check('rain starts, stops and takes breaks',r['wet'][0]>.3 and r['wet'][1] and r['off']==[0,False] and 40<r['dry']<140,r);check('rain is not drawn twice in the mirror',r['lay']==[False,True,False],r)
 g.context.close();g=fresh(b,None,'{"rain":false}');g.click('#go');fr(g,8);check('the rain switch in settings works',g.evaluate("!__fb.X.rain.mesh.visible&&__fb.X.rain.u.uAmt.value==0"));g.context.close()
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
