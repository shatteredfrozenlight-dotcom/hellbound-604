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
 for n,s in[('labs null','{"lvl":3,"labs":null}'),('caches number','{"lvl":3,"caches":5}'),('text xp','{"lvl":3,"xp":"abc","up":{"gun":"x"}}'),('not JSON','{{{'),('level 99','{"lvl":99}'),('influence junk','{"lvl":3,"v":2,"inf":[1e9,"x"]}')]:
  g=fresh(b,s);check('damaged save loads: '+n,bool(g) and not g.errs);g and g.context.close()
 g=fresh(b,None,'{"sens":"x","q":"ultra","vol":null}');check('damaged settings load',bool(g) and not g.errs);g.context.close()
 g=fresh(b);g.click('#go');fr(g,3);g.evaluate("__fb.gain(320)");g.reload();g.wait_for_function('window.__fb');g.evaluate('window.__stop=1');g.click('#go');fr(g,3)
 check('unclaimed upgrade survives a restart',g.evaluate("!!__fb.offer"));g.evaluate("__fb.choose(0)")
 g.evaluate("(()=>{"+RIDE%(3,3)+"const z=f.mkZ(1,3,A.x,A.z,3);z.hp=z.max=9e3;z.act='deal';z.fight=1;z.qd=9;z.q=0;f.Zs.set(1,z);f.frame(.02);f.gain(700);f.H.boss({k:'deal',f:3,i:0,j:1,x:z.x,z:z.z},f.net.id);f.choose(2)})()");g.wait_for_timeout(700)
 check('upgrade choice comes back after a boss deal',g.evaluate("!!__fb.offer&&!__fb.offer.deal"));g.evaluate("while(__fb.offer)__fb.choose(0)")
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
 check('each boss area sends its own zombies',g.evaluate("(()=>{const f=__fb,r=[];for(let a=1;a<5;a++){f.ride(a);f.P.inv=1e9;const s=new Set();for(let i=0;i<260;i++){f.frame(.04);f.P.inv=1e9;for(const z of f.Zs.values())if(z.f>3)s.add(z.f)}r.push(s.size==1&&s.has(3+a))}return r.every(Boolean)})()"))
 check('Burnaby: a mannequin stands still while watched and moves when not',g.evaluate("(()=>{"+AR%(2,2)+"const q=put(901,12,5);const z0=q.z;run(30);const a=Math.abs(q.z-z0);P.yaw=Math.PI;run(30);return[a<.05,Math.abs(q.z-z0)>1.5]})()")==[True,True])
 check('North Vancouver: the frostbitten cannot be frozen, others can',g.evaluate("(()=>{"+AR%(4,4)+"const q=put(902,8,7),o=put(903,9,0);P.ult=1;f.ultimate();let a=0,b=0;for(let i=0;i<60;i++){f.frame(.03);a=Math.max(a,q.fz);b=Math.max(b,o.fz)}return[a,b>1]})()")==[0,True])
 check('Surrey: a stinker leaves gas that hurts, unless it was frozen',g.evaluate("(()=>{"+AR%(3,3)+"const q=put(904,1.5,6);f.H.kill({id:904,by:0,s:1,g:0,a:0});const c=f.hz.filter(h=>h.k=='gas').length,q2=put(905,1.5,6);f.H.kill({id:905,by:0,s:0,g:0,a:0});P.inv=0;const h=P.hp;let n=0;for(let i=0;i<50;i++){f.frame(.03);P.reg=0}return[c,P.hp<h]})()")==[0,True])
 check('Richmond: a suitcase soaks up body shots from the front until it bursts',g.evaluate("(()=>{"+AR%(1,1)+"f.setGun('smg');P.wep=1;const hit=fc=>{const q=put(906+fc,6,fc);q.hp=q.max=200;P.ammo=20;for(let i=0;i<30;i++){P.aimT=1;P.pitch=-.12;q.x=P.x;q.z=P.z-6;q.yaw=Math.PI;f.frame(.02)}const h=q.hp;P.pitch=-.12;P.yaw=0;P.rcl=0;f.shoot();for(let i=0;i<5;i++)f.frame(.02);const d=h-q.hp;f.drop(q);return d};const a=hit(4),b=hit(0);return[a>0&&a<b*.45,a,b]})()")[0])
 check('distant zombies use the light model, near ones the detailed one',g.evaluate("(()=>{"+AR%(1,1)+"const q=put(920,4,0),o=put(921,24,0);f.frame(.03);f.frame(.03);return q.rig.mesh.geometry==q.rig.near&&o.rig.mesh.geometry==o.rig.far&&o.rig.far.index.count*3<q.rig.near.index.count})()"));check('no page errors from any of it',not g.errs,g.errs);g.context.close()
 # Richmond's lantern show: the right lantern saves you, the open does not, and one is always in reach
 g=fresh(b);g.click('#go');fr(g,3);SHOW="const f=__fb,P=f.P,W=f.W3;f.ride(1);for(let i=0;i<4;i++)f.frame(.03);const A=W.AR[1],go=safe=>{for(const q of[...f.Zs.values()])f.drop(q);P.hp=100;P.down=0;P.x=A.x;P.z=A.z+14;f.H.boss({k:'dance',f:1,s:4,x:A.x,z:A.z-26},f.net.id);const c=f.hz.find(h=>h.k=='dance').c,L=W.LAN.find(l=>l[2]==c);let O=null;for(let x=-20;x<21&&!O;x+=2)if(W.lanAt(A.x+x,A.z+28)<0&&!W.solidAt(A.x+x,A.z+28))O=[A.x+x,A.z+28];for(let i=0;i<140&&f.hz.filter(h=>h.k=='dance').length>2;i++){P.inv=0;P.vx=P.vz=P.kx=P.kz=0;P.reg=0;if(safe){P.x=L[0];P.z=L[1]}else{P.x=O[0];P.z=O[1]}for(const q of[...f.Zs.values()])f.drop(q);f.frame(.03)}const e=P.hp;P.inv=1e9;for(const h of f.hz)h.t=99;f.frame(.03);return e};"
 check('Richmond: standing under the called lantern is safe',g.evaluate("(()=>{"+SHOW+"return go(1)})()")==100);check('Richmond: standing in the open is not',g.evaluate("(()=>{"+SHOW+"return go(0)<100})()"))
 check('no lantern hangs inside a stall and every colour is within 10 m',g.evaluate("(()=>{const f=__fb,W=f.W3,A=W.AR[1];if(W.LAN.some(l=>W.solidAt(l[0],l[1])))return false;for(let x=-30;x<31;x+=2)for(let z=-26;z<34;z+=2){if(Math.hypot(x,z)>32||W.solidAt(A.x+x,A.z+z))continue;for(let c=0;c<3;c++)if(Math.min(...W.LAN.filter(l=>l[2]==c).map(l=>Math.hypot(l[0]-A.x-x,l[1]-A.z-z)))>13.4)return false}return true})()"));check('no page errors at the market',not g.errs,g.errs);g.context.close()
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
  c=b.new_context(viewport={'width':800,'height':360},device_scale_factor=2.5);g=c.new_page();c.add_init_script("if(!sessionStorage.z){sessionStorage.z=1;localStorage.setItem('hb_opt',"+json.dumps(o)+")}");c.route('https://hellbound.local/**',lambda r:r.fulfill(path=F[7:],content_type='text/html'));g.goto('https://hellbound.local/index.html?dev');g.wait_for_function('window.__fb',timeout=60000);g.evaluate('window.__stop=1');r=g.evaluate('[__fb.opt.q,__fb.opt.gv]');check('graphics setting after the update: '+want[0],r==want,r)
  r=g.evaluate("[document.querySelector('#c').width,document.querySelector('#c').height]");check('drawn at the full size of the screen: '+want[0],r==([2000,900] if want[0]=='med' else [1600,720]),r)
  g.click('#go');g.wait_for_timeout(300);r=g.evaluate("""()=>{const f=__fb,X=f.X,q=f.opt.q,o=[],A=X.w*X.h;let ch=0,l=X.lv;const run=(s,fn)=>{let t=0;ch=0;while(t<s){const r=fn();t+=r;f.pace(r);if(X.lv!=l){ch++;l=X.lv}}o.push([X.lv,ch])};f.pace(.2);run(25,()=>.012);run(60,()=>.004+.026*X.w*X.h/A);run(900,()=>.004+.026*X.w*X.h/A);const kept=JSON.parse(localStorage.hb_lv||'{}').n;run(400,()=>.012);run(40,()=>.05);const px=[X.w,X.h];return[o,f.opt.q==q,(JSON.parse(localStorage.hb_opt||'{}').q||q)==q,kept,px]}""")
  o=r[0];check('a fast phone keeps the full picture: '+want[0],o[0]==[0,0],r);check('a slow phone settles on a step that holds, and does not see-saw: '+want[0],1<=o[1][0]<=3 and o[2][0]==o[1][0] and o[2][1]<=14 and r[3]==o[2][0],r);check('the full picture comes back when the phone can manage: '+want[0],o[3][0]==0,r);check('a very slow phone goes to the lightest step, setting untouched: '+want[0],o[4][0]==6 and r[1] and r[2],r)
  g.reload();g.wait_for_function('window.__fb',timeout=60000);r=g.evaluate('__fb.X.lv');check('the step that worked is remembered: '+want[0],r==6,r);r=g.evaluate("(()=>{const f=__fb;for(let n=0;n<7;n++){f.toStep(n);f.frame(.03);f.render();if(f.X.R.getContext().getError())return n}return-1})()");check('every step draws without errors: '+want[0],r==-1,r);c.close()
 # no black flash: whatever the speed control does to the canvas, the same frame must end with a picture on it
 c=b.new_context(viewport={'width':640,'height':288},device_scale_factor=2.5);g=c.new_page();g.goto(F+'?dev');g.wait_for_function('window.__fb',timeout=90000);g.evaluate("window.requestAnimationFrame=f=>{window.__cb=f;return 1};document.querySelector('#go').click()");g.wait_for_timeout(1500)
 r=g.evaluate("""()=>{const f=__fb,cv=document.querySelector('#c'),gl=f.X.R.getContext(),px=new Uint8Array(4);f.P.inv=1e9;let t=performance.now()+1e4,blank=0,ch=0,w=cv.width;for(let i=0;i<110;i++){t+=60;const fn=window.__cb;fn(t);if(cv.width!=w){ch++;w=cv.width}gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(cv.width>>1,cv.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(!px[3])blank++}return[blank,ch,f.X.lv]}""");check('no blank frame when the drawing size changes',r[0]==0 and r[1]>0,r);c.close()
 # no freeze the first time something appears: every shader is built during loading and kept
 c=b.new_context(viewport={'width':480,'height':216});g=c.new_page();g.goto(F+'?dev&q=med');g.wait_for_function('window.__fb',timeout=90000);g.evaluate('window.__stop=1');g.evaluate("document.querySelector('#go').click()")
 r=g.evaluate("""()=>{const f=__fb,P=f.P,o=[],R=f.X.R,gl=R.getContext();P.inv=1e9;let n=0;const l=gl.linkProgram;gl.linkProgram=p=>{n++;return l.call(gl,p)};const T=(k,fn,m=3)=>{n=0;fn();for(let i=0;i<m;i++){f.frame(.05);f.render()}if(n)o.push([k,n])};T('start',()=>{});for(const g of['shotgun','smg','sniper','rifle','pistol','smg'])T('gun '+g,()=>{f.setGun(g);P.wep=1});T('shoot',()=>{f.mb[0]=1;P.click=1});f.mb[0]=0;
  for(let c=0;c<9;c++)T('zombie '+c,()=>{const q=f.mkZ(9000+c,c==8?4:0,P.x-Math.sin(P.yaw)*5,P.z-Math.cos(P.yaw)*5,c%8);f.Zs.set(q.id,q)});T('kill',()=>f.H.kill({id:9000,by:0,s:0,g:6,a:0}));T('shatter',()=>{f.Zs.get(9001).fz=3;f.H.kill({id:9001,by:0,s:1,g:0,a:0})});T('gas',()=>f.H.kill({id:9006,by:0,s:0,g:0,a:0}));T('ability',()=>f.ability());T('bear',()=>{P.ult=1;f.ultimate()},8);T('third person',()=>{f.opt.tp=true});for(const i of[1,2,3,4,0])T('ride '+i,()=>f.ride(i));for(let s=0;s<7;s++)T('step '+s,()=>f.toStep(s));return o}""");check('nothing builds a shader in the middle of play',not r,r)
 # walking: the player is never shoved or shaken by walls or the water's edge, zombies never snap, hop or share a spot
 r=g.evaluate("""()=>{const f=__fb,P=f.P,H=Math.hypot;f.opt.tp=false;let big=0,jit=0;for(const[x,z]of[[352.4,225.6],[330,147],[f.labs[0].x+8,f.labs[0].z]])for(let q=0;q<8;q++){P.x=x;P.z=z;P.yaw=q*.785+.2;let lx=0,lz=0;for(let i=0;i<150;i++){f.stick.y=-1;f.stick.run=true;const px=P.x,pz=P.z;f.frame(1/60);for(const z of[...f.Zs.values()])if(H(z.x-P.x,z.z-P.z)<3)f.drop(z);const dx=P.x-px,dz=P.z-pz;if(H(dx,dz)>.22&&i>1)big++;if(dx*lx+dz*lz<-.0009&&i>2)jit++;lx=dx;lz=dz}}return[big,jit]}""");check('walls and water never shake the player',r==[0,0],r)
 r=g.evaluate("""()=>{const f=__fb,P=f.P,W=(a=>Math.atan2(Math.sin(a),Math.cos(a))),K=['hips','head','shL','shR','thL','thR'],pr=new Map();let snap=0,hop=0,same=0;P.x=330;P.z=147;for(let i=0;i<1500;i++){P.yaw+=.004;f.stick.y=-1;f.stick.run=false;f.frame(1/60);const V=[...f.Zs.values()];for(const z of V){if(!z.rig)continue;const a=K.map(k=>z.rig.B[k].rotation.x),y=z.rig.root.position.y,o=pr.get(z.id);if(o&&o.r==z.rig){if(a.some((v,j)=>Math.abs(W(v-o.a[j]))>.45))snap++;if(Math.abs(y-o.y)>.08)hop++}pr.set(z.id,{a,y,r:z.rig})}for(let a=0;a<V.length;a++)for(let b=a+1;b<V.length;b++)if(Math.hypot(V[a].x-V[b].x,V[a].z-V[b].z)<.2)same++}f.stick.y=0;return[snap,hop,same]}""");check('zombies do not snap, hop or stand inside each other',r[0]<4 and r[1]==0 and r[2]<20,r);c.close()
 # clips: a tap saves about ten seconds with sound, the app gets every byte, a pause leaves no gap, and memory stays bounded
 c=b.new_context(viewport={'width':480,'height':216});c.route('https://hellbound.local/**',lambda r:r.fulfill(path=F[7:],content_type='text/html'));g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(e.message[:160]))
 c.add_init_script("window.__got=[];window.Native={ip:()=>'10.0.0.9',send(){},beacon(){},buzz(){},copy(){},clipAllowed:()=>true,clipBegin:n=>{__got=[n];return/^Hellbound604_[0-9]{8}_[0-9]{6}\\.mp4$/.test(n)},clipPart:s=>{__got.push(s);return true},clipEnd:()=>setTimeout(()=>onClip('content://media/1'),50),clipShare:u=>{window.__sh=u}}")
 g.goto('https://hellbound.local/index.html?dev&q=low');g.wait_for_function('window.__fb',timeout=90000)
 if g.evaluate("__fb.clips.ok&&VideoEncoder.isConfigSupported({codec:'avc1.42E01F',width:848,height:384}).then(s=>s.supported)"):
  g.evaluate("__fb.toStep(4);__fb.clips.lvl=2;__fb.clips.n=-1e9;__fb.P.inv=1e9;document.querySelector('#go').click()");g.wait_for_timeout(9000);t0=g.evaluate("__fb.clips.t");g.evaluate("document.querySelector('#pad [data-k=menu]').dispatchEvent(new PointerEvent('pointerdown'))");g.wait_for_timeout(2500);t1=g.evaluate("__fb.clips.t");check('a pause leaves no gap in the clip',(t1-t0)/1e6<1,(t1-t0)/1e6)
  g.evaluate("document.querySelector('#go').click()");g.wait_for_function('__fb.clips.t>19e6',timeout=60000);r=g.evaluate("(()=>{const c=__fb.clips;return[c.rolling,(c.t-c.V[0].t)/1e6]})()");check('only the last few seconds are kept in memory',r[0] and r[1]<14,r)
  g.evaluate("document.querySelector('#pad [data-k=clip]').dispatchEvent(new PointerEvent('pointerdown'))");g.wait_for_function("/saved to|not work|Could not/.test(document.querySelector('#clip').textContent)",timeout=30000)
  r=g.evaluate("""async()=>{const c=__fb.clips.list[0];if(!c)return[document.querySelector('#clip').textContent];const u=new Uint8Array(await c.blob.arrayBuffer()),got=__got.slice(1).map(s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0))),n=got.reduce((a,b)=>a+b.length,0);let same=n==u.length,k=0;for(const g of got)for(const v of g)if(v!=u[k++])same=false;const v=document.createElement('video');v.muted=true;v.src=URL.createObjectURL(c.blob);await new Promise(r=>{v.onloadeddata=v.onerror=r;setTimeout(r,8000)});document.querySelector('#clip button').click();return[document.querySelector('#clip').textContent,c.sec,c.sound,same,v.videoWidth,v.duration,c.uri,window.__sh]}""")
  check('the clip is about ten seconds, plays, and has sound',len(r)>1 and 8<r[1]<11.5 and r[2] and r[4]==848 and abs(r[5]-r[1])<1.5,r);check('the app receives every byte and can share it',len(r)>1 and r[3] and r[6]==r[7]=='content://media/1',r)
  g.evaluate("__fb.clips.mode='off';__fb.clips.stop();__fb.setGun('smg')");check('no errors while filming',not er,er)
 else:print('note this browser has no video encoder, clip test skipped')
 c.close()
 # the city is frozen in place to save work: nothing in it may have been moved afterwards, and it must stay cheap to draw
 c=b.new_context(viewport={'width':640,'height':320});g=c.new_page();g.goto(F+'?dev&q=med');g.wait_for_function('window.__fb',timeout=90000);g.evaluate('window.__stop=1');g.click('#go')
 r=g.evaluate("""()=>{const f=__fb,B=[];for(const i of[3,4,2,1,0]){f.ride(i);for(let k=0;k<20;k++)f.frame(.05)}const m=f.X.cam.matrix.clone();f.W3.L.still.traverse(o=>{m.compose(o.position,o.quaternion,o.scale);if(o.matrix.elements.some((v,i)=>Math.abs(v-m.elements[i])>1e-4)&&!o.isGroup)B.push(o.type+' '+o.geometry?.type)});return B.slice(0,5)}""");check('nothing in the frozen city has moved',not r,r)
 r=g.evaluate("""()=>{const f=__fb,P=f.P,o=[];P.inv=1e9;for(const[x,z,y]of[[330,147,1.47],[-366,112,.6],[30,8.5,-1.25]]){P.x=x;P.z=z;P.yaw=y;for(let i=0;i<9;i++)f.frame(.016);let m=0;for(let i=0;i<2;i++){f.render();m=Math.max(m,f.X.R.info.render.calls)}o.push(m)}return o}""");check('no street takes more than 620 pieces to draw',max(r)<620,r);c.close()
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
  c=b.new_context(viewport={'width':640,'height':320});g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(e.message[:160]));g.goto(F+'?dev&q='+q);g.wait_for_function('window.__fb',timeout=90000);g.evaluate('window.__stop=1');g.click('#go')
  r=g.evaluate("""()=>{const f=__fb,o=[];for(let i=0;i<14;i++){const t=[0,0,0,0,0,0,0,0,0,4,0,0,0,0][i],q=f.mkZ(5000+i,t,f.P.x+2+i*.3,f.P.z-3,[0,0,0,0,1,1,2,2,3,3,4,5,6,7][i]);q.aw=1;f.Zs.set(q.id,q)}f.P.inv=1e9;f.frame(.03);f.render();for(const z of f.Zs.values()){const u=z.rig?.mat.userData.u;o.push([u?.uMap.value?.image?.width||0,u?.uHgt.value?.image?.width||0])}return o}""");check('every character has a skin at the right size: '+q,len(r)>=14 and all(x==[w,w] for x in r if x!=[0,0]) and sum(x==[0,0] for x in r)<3,r)
  r=g.evaluate("()=>{const o=[];for(const z of __fb.Zs.values()){const u=z.rig?.mat.userData.u;if(u?.uMap.value)o.push([u.uMap.value,u.uHgt.value].every(t=>t.isCompressedTexture&&t.mipmaps.length>8&&t.mipmaps.every(m=>!m.data)))}const e=__fb.X.R.extensions;return[e.has('WEBGL_compressed_texture_s3tc')||e.has('WEBGL_compressed_texture_etc'),o]}");check('skins stay packed in graphics memory: '+q,not r[0] or(r[1] and all(r[1])),r)
  M=[]
  for _ in range(3):
   for i in(3,4,2,1):g.evaluate('i=>__fb.ride(i)',i);g.wait_for_timeout(1500);g.evaluate('__fb.frame(.03);__fb.render()')
   M.append(g.evaluate('__fb.X.R.info.memory.textures'))
  check('travelling between bosses does not pile up textures: '+q,M[2]-M[1]<=2,M);check('no errors with the new characters: '+q,not er,er);c.close()
 # feet: they lift on the way forward, stay put once planted, and never sink into the road
 g=fresh(b);g.click('#go');fr(g,3)
 r=g.evaluate(r"""()=>{const f=__fb,V=f.X.cam.position.constructor,a=new V,b=new V,o=[];f.P.inv=1e9;f.P.x=330;f.P.z=147;for(let i=0;i<3;i++)f.frame(.016);for(const ty of[0,1,2])for(const id of[9000,9001,9002]){for(const q of[...f.Zs.values()])f.drop(q);const q=f.mkZ(id,ty,316,146,0);q.aw=1;f.Zs.set(id,q);const R=[];for(let i=0;i<220;i++){f.P.hp=1e6;f.frame(1/60);for(const z of[...f.Zs.values()])if(z!==q)f.drop(z);if(i<60||!q.rig)continue;q.rig.root.updateMatrixWorld(true);q.rig.B.ftL.getWorldPosition(a);q.rig.B.ftR.getWorldPosition(b);R.push([a.x,a.y-q.rig.root.position.y,a.z,b.x,b.y-q.rig.root.position.y,b.z,q.x,q.z])}
  let sl=0,bd=0;for(let i=1;i<R.length;i++){const r=R[i],p=R[i-1],k=r[1]<r[4]?0:3;sl+=Math.hypot(r[k]-p[k],r[k+2]-p[k+2]);bd+=Math.hypot(r[6]-p[6],r[7]-p[7])}o.push([sl/bd,bd,Math.min(...R.map(r=>Math.min(r[1],r[4])))])}return o}""")
 check('zombies plant their feet instead of skating',len(r)==9 and all(x[0]<.8 and x[1]>2 for x in r),r);check('feet stay above the road',all(x[2]>.03 for x in r),r)
 r=g.evaluate("()=>{const h=__fb.me,B=h.B||h.R?.B;if(!B)return null;let n=0,m=0,p;for(let i=0;i<120;i++){h.pose(1/60,{spd:4,wep:0,pitch:0});const a=B.thL.rotation.x,k=B.knL.rotation.x;if(p!=null){if(a>p)n+=k;else m+=k}p=a}return[n,m]}")
 check('the hero bends the knee that swings forward',r and r[0]<r[1]*1.5,r);g.context.close()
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
