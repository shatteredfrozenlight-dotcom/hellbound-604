"""The city missions: every start and target is ground you can reach, every one can be finished, lost and left, nothing starts while something bigger
is on, finished ones are kept, and the list fits a phone. python3 test/missions.py [pictures] also saves pictures of a few of them to /tmp."""
from shot import *
import sys,json
bad=0
def check(n,ok,i=''):
 global bad;bad+=not ok;print('ok  ' if ok else 'FAIL',n,i if not ok else '',flush=True)
LIB="""()=>{const f=__fb,P=f.P,Y=f.missions,W=f.W3;window.f=f;window.Y=Y;f.S.tips=31;f.opt.story=false;f.opt.xmas=false;f.jobs.next=9999;f.X.rain.at=()=>0;
 // some seconds of play in which nothing can hurt you
 window.go=(s,dt=.04)=>{for(let t=0;t<s;t+=dt){P.inv=1e9;P.hp=100;f.jobs.next=9999;while(f.offer)f.choose(0);f.frame(dt)}};
 window.to=(x,z)=>{P.x=x;P.z=z;P.y=0;P.vx=P.vz=0};window.city=p=>{if(W.placeAt(P.x,P.z)!=p||f.missions.c.home()!=p)f.ride(p);go(.2)};window.clean=()=>{for(const z of[...f.Zs.values()])f.drop(z)};
 window.sk=()=>{f.story.R.length=0;f.story.now=null;Y.R.length=0;Y.now=null};
 // stand where a mission begins
 window.begin=id=>{const q=Y.MS.find(q=>q.id==id);Y.shelve();Y.off=-1;Y.hiT=1e9;city(q.p);sk();to(q.at[0]+1,q.at[1]);clean();go(.5);return Y.m?.q.id};
 // do what the step asks, by standing in the right places. Whoever is in your care is let alone
 window.play=()=>{const log=[];let n=0,k=-1;while(Y.m&&n++<4000){const m=Y.m,s=Y.step;if(k!=m.s){k=m.s;log.push(s.k)}const g=Y.aim();if(s.k=='photo'){const i=s.at.findIndex((q,i)=>!(m.got>>i&1)),q=s.at[i];to(q[0],q[1]);P.yaw=Math.atan2(P.x-q[2],P.z-q[3])}else if(s.k=='walk'){const a=m.a[0],l=Math.hypot(g.x-a.x,g.z-a.z);to(a.x+(g.x-a.x)/l*Math.min(l,6),a.z+(g.z-a.z)/l*Math.min(l,6));a.hp=1;a.x+=(g.x-a.x)*.05;a.z+=(g.z-a.z)*.05}else to(g.x,g.z);if(s.k=='clear'){m.w=99;f.H.kill&&(()=>{const z=f.mkZ(8000+n,0,P.x+2,P.z);f.Zs.set(z.id,z);f.H.kill({id:z.id,by:f.net.id,p:0},f.net.id)})()}if(m.a[0])m.a[0].hp=1;if(n%8==0)clean();go(.12,.06)}return log}}"""
with sync_playwright() as p:
 b=p.chromium.launch(args=A);c=b.new_context(viewport={'width':740,'height':340},has_touch=True);g=c.new_page();g.on('pageerror',lambda e:check('no errors',False,(e.stack or e.message)[:500]));g.goto(F+'?dev&q=low');g.wait_for_function('window.__fb',timeout=200000);g.evaluate("window.__stop=1;document.querySelector('#go').click()");g.evaluate(LIB);g.evaluate("go(.4)")
 # ---- the ground
 r=g.evaluate("""()=>{const G=W3.G,bad=[],far=[];return 0}""") if 0 else None
 r=g.evaluate("""()=>{const W=f.W3,G=W.G,bad=[],ids=Y.MS.map(q=>q.id),n={};const idx=(x,z)=>Math.floor((z-G.z0)/2)*G.w+Math.floor((x-G.x0)/2);for(const p of[0,5,6,7,8]){const s=p?W.STN.find(s=>s.rg==p-4):W.START;W.flow([{x:s.x,z:s.z}],30000);for(const q of Y.MS)if(q.p==p){n[p]=(n[p]||0)+1;for(const[k,x,z]of Y.spots(q)){const c={x,z};W.collide(c,.45);const why=!W.inLand(x,z,.6)?'no ground':W.solidAt(x,z)?'inside something':Math.hypot(c.x-x,c.z-z)>.3?'pushed away':!(W.field[idx(x,z)]>=0)?'cannot walk there':W.placeAt(x,z)!=p?'wrong city':!(W.gy(x,z)<1)?'height':W.inDock(x,z,14)?'docks':'';if(why)bad.push([q.id,k,x,z,why])}}}return{bad,n,ok:new Set(ids).size==ids.length&&ids.every(i=>Number.isInteger(i)&&i>=0&&i<64)}}""")
 check('every start and target is ground you can walk to',not r['bad'],r['bad']);check('three or more in every city, with ids that fit the save',r['ok'] and all(r['n'][k]>=3 for k in('0','5','6','7','8')),r)
 # ---- play them all
 g.evaluate("f.S.ms.length=0")
 for i in range(18):
  a=g.evaluate("id=>begin(id)",i);x=g.evaluate("[f.S.xp,f.S.lvl]");l=g.evaluate("play()");d=g.evaluate("id=>[f.S.ms.includes(id),!!Y.m,Y.open(Y.MS.find(q=>q.id==id)),f.S.xp,f.S.lvl]",i);check(f'mission {i} begins and can be finished',a==i and d[0] and not d[1] and not d[2] and (d[3]>x[0] or d[4]>x[1]),[a,l,d]);print('    ',i,l,flush=True)
 r=g.evaluate("[Y.items,Y.trk,f.goal()?.o]");check('the eight things from 6:04 open the corner on Water Street',r[0]==8 and r[1]==18,r)
 a=g.evaluate("begin(18)");l=g.evaluate("play()");r=g.evaluate("[f.S.ms.slice().sort((a,b)=>a-b).join(),begin(18)??null,begin(3)??null]");check('the last one closes it, and nothing done starts again',a==18 and r[0]==','.join(map(str,range(19))) and r[1] is None and r[2] is None,r)
 # ---- losing, leaving, going down
 g.evaluate("f.S.ms.length=0");r=g.evaluate("(()=>{Y.shelve();to(60,60);begin(1);Y.m.n=.01;go(.2);const a=!Y.m;go(1);const b=!Y.m;to(60,60);go(1);sk();to(80,-11);go(1);return[a,b,Y.m?.q.id]})()");check('running out of time puts it back; it starts again once you step away',r==[True,True,1],r)
 r=g.evaluate("(()=>{begin(8);for(let i=0;i<3;i++){Y.m.last=100;Y.m.rt=0;f.P.inv=1e9;f.P.hp=80;f.frame(.04);if(!Y.m)break}return[!!Y.m,f.S.ms.length]})()");check('three bites spill the soup',r==[False,0],r)
 r=g.evaluate("(()=>{begin(0);Y.m.a[0].hp=-1;go(.1);return!!Y.m})()");check('losing the one you guard ends it',r is False,r)
 r=g.evaluate("(()=>{begin(13);to(250,2110);go(8);return!!Y.m})()");check('walking off puts it away',r is False,r)
 r=g.evaluate("(()=>{begin(7);f.ride(0);go(.3);return!!Y.m})()");check('so does taking the train',r is False,r)
 r=g.evaluate("(()=>{begin(12);const z=f.mkZ(7001,0,Y.m.a[0].x+3,Y.m.a[0].z,0);const l=Y.lure(z,12);const o=l&&Math.abs(l.d-3)<.2;Y.shelve();return[!!o,Y.lure(z,12)]})()");check('the dead go for whoever is in your care',r==[True,None],r)
 # ---- something bigger is on
 r=g.evaluate("(()=>{const o=[],Q=Y.MS[1];const t=(n,on,off)=>{to(60,60);city(0);Y.shelve();sk();clean();on();Y.off=-1;to(80.5,-11);for(let i=0;i<20;i++){f.P.inv=1e9;f.frame(.04)}o.push([n,!!Y.m]);off()};const S=f.story;t('event',()=>f.setEv('horde'),()=>f.H.ev({k:'',d:0}));t('job',()=>f.jobs.start('rescue'),()=>f.jobs.end(false));f.opt.story=true;f.S.st.d.length=0;f.S.st.d.push(0,1,2,3,4);t('story step',()=>{S.begin(5,1,1);S.m.ph=1;S.m.x=80;S.m.z=-11;S.m.n=40;S.R.length=0},()=>{S.drop();f.opt.story=false});t('kilo or a boss',()=>{const z=f.mkZ(1,3,90,-11);z.act='roar';z.fight=1;z.hp=z.max=9e5;f.Zs.set(1,z)},()=>{clean();f.frame(.04)});return o})()");check('nothing begins during an event, a call, a story step or a boss',all(not q[1] for q in r) and len(r)==4,r)
 r=g.evaluate("(()=>{f.opt.story=false;f.story.drop();const a=begin(1);f.opt.story=true;f.story.begin(5,1,1);f.story.m.ph=1;f.story.m.x=80;f.story.m.z=-11;f.story.m.n=40;for(let i=0;i<4;i++)f.frame(.04);const b=!!Y.m;f.story.drop();f.opt.story=false;const c=begin(1);f.ride(1);go(.3);const d=!!Y.m;f.ride(0);go(.2);return[a,b,c,d]})()");check('and one under way steps aside for them',r==[1,False,1,False],r)
 r=g.evaluate("(()=>{f.opt.story=true;f.story.st.d.length=0;f.story.st.c=0;f.story.st.s=0;f.story.drop();to(80.5,-11);Y.off=-1;for(let i=0;i<30;i++){sk();f.frame(.04)}const a=!!Y.m,o=Y.MS.filter(q=>Y.open(q)).length;f.story.st.d.push(0);const p=Y.MS.filter(q=>Y.open(q)).length;f.story.st.d.push(1,2);const q=Y.MS.filter(q=>Y.open(q)).length;return[a,o,p,q]})()");check('they open as you meet the people in them',r[0] is False and r[1]==0 and 9<r[2]<r[3]==17,r)
 # ---- markers: the story keeps the big one
 r=g.evaluate("(()=>{f.story.st.c=3;f.story.begin(3,0,1);to(40,40);go(.4);Y.track(9);go(.4);const g=f.goal(),e=document.querySelector('#mk2');const a=[g.o,e.hidden,e.textContent];Y.track(9);to(70,24);go(.6);const b=[f.goal().o==g.o,e.hidden,e.textContent];to(4,60);go(.6);const n=e.textContent;f.ride(6);go(.4);Y.track(9);go(.3);const d=e.textContent;Y.track(9);f.ride(0);go(.3);return[a,b,n,d]})()");check('a picked mission has its own small marker, with the train if it is far',r[0][1] is False and 'SkyTrain to Burnaby' in r[0][2] and r[0][0]!='' and 'SkyTrain to Burnaby' not in r[0][0] and 'End of the line' in r[3],r);check('a close one shows by itself, and the big marker stays with the story',r[1][0] and r[1][1] is False and 'The usual' in r[1][2],r)
 # ---- people already in the save, and rubbish
 r=g.evaluate("(()=>[f.mend({ms:[1,1,3,70,-2,'a',2.5,null,18]}).ms,f.mend({ms:'x'}).ms,f.mend({}).ms])()");check('a damaged list is mended',r==[[1,3,18],[],[]],r)
 # ---- the list
 g.evaluate("f.opt.story=true;f.story.st.d.push(0,1,2,3);f.S.ms.length=0;f.S.ms.push(0,6,9,3,14);Y.trk=-1;Y.list=true;document.body.classList.contains('menu')||f.missions;__fb.openMenu?__fb.openMenu():0")
 if not g.evaluate("document.body.classList.contains('menu')"):g.keyboard.press('Escape')
 if not g.evaluate("document.body.classList.contains('menu')"):g.evaluate("document.querySelector('#pad [data-k=menu],#mb,#pause')?.click()")
 for w,h in((740,340),(640,340),(960,440)):
  g.set_viewport_size({'width':w,'height':h});g.click('[data-t=Story]');r=g.evaluate("""()=>{const P=document.querySelector('#pane').getBoundingClientRect(),D=document.querySelector('.mss'),o=[];for(const e of D.querySelectorAll('summary,h4,li,li>*,p')){const r=e.getBoundingClientRect();if(r.right>P.right+1||r.left<P.left-1||e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!='inline')o.push(e.textContent.slice(0,40))}for(const e of D.querySelectorAll('.b')){const r=e.getBoundingClientRect();if(r.height<44||r.width<60)o.push('small button')}const q=document.querySelector('#pane');return{o,open:D.open,n:D.querySelectorAll('li').length,ok:D.querySelectorAll('li.ok').length,h:[...D.querySelectorAll('h4')].map(e=>e.textContent),side:q.scrollWidth-q.clientWidth}}""");check(f'the list fits at {w}x{h}',not r['o'] and r['open'] and r['n']==18 and r['ok']==5 and r['side']<=1 and any('Richmond1 of 3' in t for t in r['h']),r)
  if (w,h)==(740,340):
   g.screenshot(path='/tmp/missions_menu1.png');g.evaluate("document.querySelector('#pane').scrollTop=330");g.screenshot(path='/tmp/missions_menu2.png');g.evaluate("document.querySelector('#pane').scrollTop=0")
 g.set_viewport_size({'width':740,'height':340});g.locator('[data-ms="12"]').click();r=g.evaluate("(()=>{go(.3);return[Y.trk,document.body.classList.contains('menu'),document.querySelector('#mk2').textContent]})()");check('Track picks one and goes back to the street',r[0]==12 and not r[1] and 'Surrey' in r[2],r)
 # ---- kept
 g.evaluate("f.S.ms.length=0;f.opt.story=false;begin(1);play()");g.reload();g.wait_for_function('window.__fb',timeout=200000);g.evaluate("window.__stop=1;document.querySelector('#go').click()");r=g.evaluate("[__fb.S.ms,__fb.missions.done(1)]");check('what is done is still done after a restart',r==[[1],True],r)
 # ---- quiet moments cost nothing
 g.evaluate(LIB);r=g.evaluate("(()=>{city(0);clean();to(-330,40);go(1);const s=Y.slot.map(s=>s.g.visible),t=performance.now();for(let i=0;i<20000;i++){Y.update(.0001);Y.draw(.0001,1)}return[s.some(q=>q),!!Y.rig,(performance.now()-t)/20000]})()");check('nothing is drawn with nothing near, and it takes no time',not r[0] and not r[1] and r[2]<.05,r);print('     ms a frame when quiet',round(r[2],4))
 if 'pictures' in sys.argv:
  g.set_viewport_size({'width':900,'height':420});g.evaluate("f.S.ms.length=0;f.opt.tp=true;f.storm.set('dusk');Y.hiT=1e9")
  # id, step (-1: waiting), how far off, which way
  for n,(i,s,d,a) in enumerate(((0,-1,4.2,.6),(1,0,3.6,2.4),(4,1,3.2,.5),(6,1,3.2,2.6),(13,0,4,3.4),(14,0,2.6,1),(16,0,3,1.2),(17,1,3.4,.4),(18,0,3.4,3.3),(9,0,5,2.0))):
   g.evaluate("""([i,s,d,a])=>{const q=Y.MS.find(q=>q.id==i);if(i==18)f.S.ms=Y.MS.filter(q=>q.it).map(q=>q.id);else f.S.ms.length=0;Y.S_=f.S;if(s<0){Y.shelve();Y.off=i;city(q.p)}else{begin(i);if(Y.m?.q.id!=i)return;while(Y.m.s<s){sk();Y.next()}}const m=Y.m,o=m?Y.aim():{x:q.at[0],z:q.at[1]};let best=0,ba=a;for(let k=0;k<12;k++){const e=a+k*.524,x=o.x+Math.sin(e)*d,z=o.z+Math.cos(e)*d;const w=f.W3.solidAt(x,z)?0:f.W3.ray({x:o.x,y:1.3,z:o.z},{x:Math.sin(e),y:0,z:Math.cos(e)},d+5);if(w>best+.5){best=w;ba=e}}to(o.x+Math.sin(ba)*d,o.z+Math.cos(ba)*d);f.P.yaw=ba+.2;f.opt.tp=true;f.P.pitch=-.2;for(let t=0;t<30;t++){f.P.inv=1e9;if(t%5==0)clean();f.frame(.04)}for(let k=0;k<3;k++){if(f.X.lux?.want)f.X.lux.k=1;f.render()}}""",[i,s,d,a]);g.wait_for_timeout(900);sh(g,f'missions_p{n}')
 b.close()
print('missions:','all good' if not bad else f'{bad} failed');sys.exit(bool(bad))
