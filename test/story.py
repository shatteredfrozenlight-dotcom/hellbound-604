"""The story: a bot plays all thirteen chapters from a new save, then the rules round it: failing, saving, old saves, replays, turning it off.
python3 test/story.py [bot|rules|coop|fuzz ...] runs only those parts."""
from shot import *
import sys,subprocess,json
FROM,TO=int(os.environ.get('FROM','0')),int(os.environ.get('TO','13'))# which chapters the bot plays
want=set(sys.argv[1:]);on=lambda k:not want or k in want
bad=0
def check(n,ok,i=''):
 global bad;bad+=not ok;print('ok  ' if ok else 'FAIL',n,i if not ok else '',flush=True)
# walks to the pale marker, hits what is in the way or in need of hitting, rides when the marker says so. It cannot be hurt, but the people it looks after can
BOT="""([maxT,stopC])=>{const f=__fb,P=f.P,W=f.W3,G=W.G,Y=f.story,N=G.w*G.h,seen=[],say=[];let cop=null,gx=1e9,gz=0,age=1e9,t=0,last='',fails=0,stuck=0,px=P.x,pz=P.z;if(!Y.bt){Y.bt=1;const q=Y.fail.bind(Y);Y.fail=(...a)=>{Y.nf=(Y.nf||0)+1;q(...a)}}
 while(t<maxT){P.inv=1e9;P.st=1;P.ammo=30;P.wep=0;while(f.offer)f.choose(0);if(f.S.st.d.includes(stopC)&&!Y.m)break;const m=Y.m,s=Y.step,k=m?m.c+'.'+m.s+'.'+m.ph:'-';if(k!=last){last=k;seen.push([k,t|0])}if(Y.now&&say.at(-1)!=Y.now.t)say.push(Y.now.t);
  f.stick.x=f.stick.y=0;f.stick.run=false;f.mb[0]=0;f.keys.clear();const here=W.placeAt(P.x,P.z);let g=f.goal(),b=null,bd=1e9;
  if(s?.k=='ride'&&g&&Math.hypot(g.x-P.x,g.z-P.z)<4)f.ride(s.p);else if(s?.k=='boss'&&s.i&&here!=s.i&&(here!=4+s.i||g&&Math.hypot(g.x-P.x,g.z-P.z)<5))f.ride(here==4+s.i?s.i:4+s.i);
  else if(s&&s.k!='boss'&&s.p!=null&&here&&here!=s.p&&(here<5||!s.p))f.ride(s.p);
  if(f.boss&&(s?.k=='boss')){const B=f.boss;if(B.act&&B.act!='sit'){B.fz=0;B.hp=Math.min(B.hp,60);f.H.dmg({id:1,d:50},f.net.id)}else if(B.act=='sit'){b=B;bd=Math.hypot(B.x-P.x,B.z-P.z)}}
  for(const z of f.Zs.values()){if(z.act=='sit'||z.act=='die'||z.type>2||z.pal||!z.aw)continue;const d=Math.hypot(z.x-P.x,z.z-P.z);if(d<bd){bd=d;b=z}}
  if(m&&(s.k=='smash'||s.k=='stop'||s.k=='lab')){let u=[];Y.tgts(u);for(const l of f.labs)if(!l.done)u.push(...l.v.filter(v=>v.hp>0));for(const q of u){const d=Math.hypot(q.x-P.x,q.z-P.z)-1;if(d<4&&(d<bd||s.k=='stop')){bd=d;b=q}}}
  const care=m&&/chase|tail/.test(s.k);
  if(b&&b.type!=3&&bd<(care?0:s?.k=='go'||!m?.ph?3.2:8)){P.yaw=Math.atan2(-(b.x-P.x),-(b.z-P.z));f.mb[0]=1;P.click=1;if(bd>2.1)f.stick.y=-1;if(bd<5&&!care)f.ability()}
  else if(b&&b.type==3&&W.inDock(P.x,P.z,-2)){P.yaw=Math.atan2(-(b.x-P.x),-(b.z-P.z));f.stick.y=-1}
  else if(g||s?.k=='boss'&&s.i==0){let X=g?g.x:W.LAIR.x,Z=g?g.z:W.LAIR.z,d=Math.hypot(X-P.x,Z-P.z),stop=!m?1:s.k=='tail'?26:s.k=='hold'?2.5:s.k=='vigil'?3:s.k=='protect'?3.5:s.k=='lead'?5:s.k=='stop'||s.k=='smash'?1.2:1.5;
   if(d>stop){if(!cop||++age>220||Math.hypot(X-gx,Z-gz)>(care||s?.k=='stop'?3:7)){age=0;gx=X;gz=Z;W.flow([{x:X,z:Z}],d<70?120:9999);cop=new Int16Array(W.field)}const i=Math.floor((P.x-G.x0)/2),j=Math.floor((P.z-G.z0)/2),k=j*G.w+i;let v=cop[k]<0?9999:cop[k],bx=0,bz=0;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++){const q=cop[(j+c)*G.w+i+a];if(q>=0&&q<v&&(!a||!c||(cop[k+a]>=0&&cop[k+c*G.w]>=0))){v=q;bx=G.x0+(i+a+.5)*2-P.x;bz=G.z0+(j+c+.5)*2-P.z}}if(!bx&&!bz){bx=X-P.x;bz=Z-P.z}P.yaw=Math.atan2(-bx,-bz);f.stick.y=-1;f.stick.run=d>14||care}}
  f.frame(.04);t+=.04;if(f.stick.y&&Math.hypot(P.x-(Y.ax??0),P.z-(Y.az??0))<.02){if((Y.an=(Y.an||0)+1)>40){Y.an=0;const a=P.yaw+(Math.random()<.5?1.3:-1.3);for(let i=0;i<30;i++){P.yaw=a+Math.sin(i*.2);f.stick.y=-1;f.keys.add('Space');f.frame(.04);f.keys.clear();t+=.04}age=1e9}}else Y.an=0;Y.ax=P.x;Y.az=P.z;if(((t/.04)|0)%200==0){if(Math.hypot(P.x-px,P.z-pz)<.3&&f.stick.y)stuck++;px=P.x;pz=P.z}}
 return{t:t|0,seen,say,fails:Y.nf||0,kills:f.S.kills,stuck,d:[...f.S.st.d],st:{...f.S.st},pos:[P.x|0,P.z|0],obj:document.querySelector('#obj').textContent,lvl:f.S.lvl,xp:f.S.xp,dead:f.dead}}"""
START="(()=>{const f=__fb;document.querySelector('#go').click();f.S.tips=31;f.X.rain.at=()=>0})()"
with sync_playwright() as p:
 b=p.chromium.launch(args=A)
 if on('bot'):
  g=mk(b,'low');g.evaluate(START);T=0
  for c in range(FROM,TO):
   if c and not T:g.evaluate('c=>{__fb.S.st.d=[...Array(c).keys()];__fb.setS({lvl:Math.min(24,4+2*c)})}',c)
   if c==12:g.evaluate("__fb.setS({lvl:25,labs:[0,1,2,3]})")
   r=g.evaluate('('+BOT+')',[1100 if c==12 else 900,c]);T+=r['t'];check(f'chapter {c+1} can be finished',c in r['d'],r);check(f'chapter {c+1} is not a fight against the rules',r['fails']<4 and r['stuck']<9,[r['fails'],r['stuck'],r['seen']])
   print('    ',r['t'],'s, failed',r['fails'],'times, level',r['lvl'],', steps',r['seen'],', lines heard',len(r['say']),flush=True);g.evaluate("__fb.story.nf=0")
   if c not in r['d']:break
  print('that took the bot',T//60,'minutes')
  if TO==13:
   r=g.evaluate("(()=>{const f=__fb;let n=0;while(!f.ending.on&&n++<1500){f.P.inv=1e9;f.frame(.04)}const a=f.ending.on;n=0;while(f.ending.on&&n++<3000)f.frame(.04);return[a,Math.round(n*.04),f.S.st.e,f.story.on()]})()");check('and then the last scene plays by itself, once',r[0] and 80<r[1]<90 and r[2]==1,r);g.evaluate("for(let i=0;i<900;i++)__fb.frame(.04)");check('the ending puts the city back in business',g.evaluate("__fb.W3.OPEN.value>0&&__fb.S.won&&!__fb.story.m"));check('and calls for help keep coming',g.evaluate("__fb.S.st.d.length==13&&!__fb.ending.on&&__fb.jobs.next<200"))
  g.context.close()
 # jump to a step of a chapter, as if the player had just reached it
 AT="""([c,s,ph])=>{const f=__fb,Y=f.story,P=f.P;f.S.tips=31;f.jobs.next=999;while(f.offer)f.choose(0);Y.st.d=[...Array(c).keys()];Y.st.c=c;Y.st.s=s;Y.play=null;Y.drop();Y.begin(c,s,1);const m=Y.m,st=Y.step,o=m.v||m.a[0]||(st.at?{x:st.at[0][0],z:st.at[0][1]}:m);if(ph){P.x=o.x+1.5;P.z=o.z+1.5;f.W3.collide(P,.4);P.inv=1e9;for(let i=0;i<4;i++)f.frame(.04)}return[m.c,m.s,m.ph]}"""
 RUN="n=>{for(let i=0;i<n;i++){__fb.P.inv=1e9;while(__fb.offer)__fb.choose(0);__fb.frame(.04)}}"
 def seed(save,q='low'):
  c=b.new_context(viewport={'width':960,'height':440},has_touch=True);c.add_init_script("if(!sessionStorage.s){sessionStorage.s=1;localStorage.setItem('hb_save',%r)}"%save);g=c.new_page();g.on('pageerror',lambda e:check('no errors',False,e.message));g.goto(F+'?dev&q='+q);g.wait_for_function('window.__fb',timeout=120000);g.evaluate('window.__stop=1');return g
 if on('rules'):
  g=mk(b,'low',960,440);g.evaluate(START);r=g.evaluate("(()=>{for(let i=0;i<140;i++)__fb.frame(.04);return[__fb.story.m&&[__fb.story.m.c,__fb.story.m.s],document.querySelector('#obj').textContent,document.querySelector('#radio b').textContent,__fb.goal()?.st]})()");check('the story starts by itself, with a marker, a line and a voice',r[0]==[0,0] and 'radio' in r[1] and r[2]=='Radio' and r[3]==1,r)
  r=g.evaluate(AT,[0,1,1]);check('walking up to Tess begins it',r==[0,1,1] and g.evaluate('__fb.story.busy'))
  r=g.evaluate("(()=>{const f=__fb;f.jobs.next=1;for(let i=0;i<2400;i++){f.P.inv=1e9;while(f.offer)f.choose(0);f.story.m.n=20;f.story.m.a[0].hp=1;f.frame(.04)}return[!!f.jobs.j,f.ev.k,f.story.busy]})()");check('no calls for help and no city events during a mission',r==[False,'',True],r)
  r=g.evaluate("(()=>{const f=__fb,Y=f.story;Y.m.a[0].hp=-1;f.frame(.04);const a=[Y.m.c,Y.m.s,Y.m.ph,Y.m.a[0].hp];let n=0;while(!Y.busy&&n++<200){f.P.inv=1e9;f.frame(.04)}return[a,n<100,f.S.st.s]})()");check('losing a step starts the same step again within seconds',r==[[0,1,0,1],True,1],r)
  r=g.evaluate("(()=>{const f=__fb,Y=f.story,P=f.P;Y.begin(0,2,1);Y.m.ph=1;P.inv=-1;P.hp=1;for(const q of[...f.Zs.values()])f.drop(q);const z=f.mkZ(7001,0,P.x+.9,P.z);z.aw=1;z.fold=.2;f.Zs.set(7001,z);let n=0;while(!f.dead&&n++<300){P.inv=-1;P.hp=Math.min(P.hp,1);f.frame(.04)}const d=f.dead;document.querySelector('#again').click();const a=Y.m.a[0];return[d,Math.hypot(P.x-a.x,P.z-a.z)<32,Y.m.s,Y.m.ph,f.W3.solidAt(P.x,P.z)]})()");check('going down puts you back where the step begins',r==[True,True,2,0,False],r)
  g.evaluate(AT,[2,1,0]);g.evaluate("__fb.story.credit(2,0,false);__fb.story.credit(2,1,false)");g.reload();g.wait_for_function('window.__fb',timeout=120000);g.evaluate('window.__stop=1');g.evaluate(START);g.evaluate(RUN,160);r=g.evaluate("[__fb.S.st,__fb.story.m.c,__fb.story.m.s]");check('the step reached is still there after a restart',r==[{'v':2,'d':[0,1],'c':2,'s':2,'e':0},2,2],r)
  r=g.evaluate("(()=>{const f=__fb;f.opt.story=false;for(let i=0;i<4;i++)f.frame(.04);const g=f.goal();const a=[!!f.story.m,g.c,document.querySelector('#obj').textContent];f.opt.story=true;return a})()");check('with the story off the green lab markers are back',r[0]==False and r[1]=='#8dff3a' and 'Destroy' in r[2],r)
  # replays
  r=g.evaluate("(()=>{const f=__fb,Y=f.story;for(let i=0;i<60;i++)f.frame(.04);const x=f.S.xp,l=f.S.lvl,s=JSON.stringify(f.S.st);Y.again(1);const d=Math.hypot(f.P.x+112,f.P.z+60);for(let i=0;i<60;i++){f.P.inv=1e9;f.frame(.04)}const m=[Y.m.c,Y.m.s,d<45];Y.done(Y.m,Y.step);Y.done(Y.m,Y.step);return[m,f.S.xp==x&&f.S.lvl==l,JSON.stringify(f.S.st)==s,Y.play]})()");check('a chapter can be played again, for nothing but itself',r==[[1,0,True],True,True,None],r)
  r=g.evaluate("(()=>{const f=__fb,Y=f.story;f.setS({won:true,lvl:30});Y.st.d=[...Array(13).keys()];Y.play=12;Y.drop();Y.begin(12,3,1);f.P.x=f.W3.LAIR.x-8;f.P.z=f.W3.LAIR.z;for(let i=0;i<120;i++){f.P.inv=1e9;f.frame(.04)}const a=!!f.boss;f.ride(0);Y.drop();Y.play=null;return a})()");check('Kilo can be fought again from the Story view',r,r)
  g.evaluate("__fb.openMenu()");g.click('[data-t=Story]');n=g.locator('.chs li.ok').count();check('the Story view lists what is done',n==13,n);g.locator('[data-ch="2"]').click();r=g.evaluate("(()=>{for(let i=0;i<80;i++)__fb.frame(.04);return[document.body.classList.contains('menu'),__fb.story.m?.c]})()");check('and starts one with a tap',r==[False,2],r);g.context.close()
  # a radio line never covers a button, whatever the phone
  for w,h in((640,340),(740,360),(960,440),(1170,540)):
   g=mk(b,'low',w,h);g.evaluate(START);r=g.evaluate("""()=>{const f=__fb,Y=f.story,out=[];const L=[];Y.CH.forEach(c=>c.s.forEach(s=>['in','mid','out'].forEach(k=>(s[k]||[]).forEach(q=>L.push(q.at(-1))))));const t=L.sort((a,b)=>b.length-a.length)[0];const hit=(a,b)=>a.width&&b.width&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;for(const pick of[0,1]){Y.now=null;Y.R=[{w:'J',t}];f.frame(.02);document.body.classList.toggle('pick',!!pick);if(pick){f.credQ=1;for(let i=0;i<40&&!f.offer;i++)f.frame(.02)}Y.now.d=9;const r=document.querySelector('#radio').getBoundingClientRect();for(const e of document.querySelectorAll('#pad button:not([hidden]),#stick,#tl,#tc,#tr,#offer button'))if(getComputedStyle(e).visibility!='hidden'&&hit(r,e.getBoundingClientRect()))out.push((e.dataset.k||e.id||'offer')+(pick?'+':''));if(r.left<0||r.bottom>innerHeight)out.push('edge')}return out}""");check(f'the radio covers no button at {w}x{h}',not r,r);g.context.close()
  # saves from before Clair: ten chapters, counted the old way
  for old,want in((dict(d=[0,1,2,3],c=4,s=1),([0,1,2,4],5,1,5)),(dict(d=[0,1,2],c=3,s=0),([0,1,2],4,0,3)),(dict(d=list(range(9)),c=9,s=3),([0,1,2,4,5,6,7,8,10],12,3,12)),(dict(d=list(range(10)),c=9,s=0),([0,1,2,4,5,6,7,8,10,12],12,0,3))):
   g=seed(json.dumps(dict(v=2,lvl=40,won=len(old['d'])==10,labs=[0,1,2,3,4],bs=[1,2,3,4] if len(old['d'])>8 else [],st=old)));g.evaluate(START);r=g.evaluate("(()=>{const f=__fb,a=JSON.parse(JSON.stringify(f.S.st)),b=JSON.stringify(f.mend(JSON.parse(JSON.stringify(f.S))).st)==JSON.stringify(f.S.st);const n=f.story.next();for(let i=0;i<140;i++){f.P.inv=1e9;while(f.offer)f.choose(0);f.frame(.04)}return[a,n,b,f.story.m&&[f.story.m.c,f.story.m.s],f.ending.on]})()");check(f'an old save keeps its place: {old}',r[0]['d']==want[0] and [r[0]['c'],r[0]['s']]==list(want[1:3]) and r[1]==want[3] and r[2] and r[3]==[want[3],want[2] if want[3]==want[1] else 0] and not r[4],r);g.context.close()
  # somebody who has seen it all but the new parts gets the ending after them; it leaves everything as it was, with the story off nothing starts
  g=mk(b,'low',960,440);g.evaluate(START);r=g.evaluate("""()=>{const f=__fb,Y=f.story,P=f.P,run=n=>{for(let i=0;i<n;i++){P.inv=1e9;while(f.offer)f.choose(0);f.frame(.04)}};f.setS({won:true,lvl:40});Y.st.d=[...Array(13).keys()];Y.st.d.splice(11,1);Y.drop();Y.play=null;f.jobs.next=999;run(20);const o={};o.next=Y.next();o.no=f.ending.on;Y.st.d.push(11);Y.drop();Y.R.length=0;Y.now=null;Y.gap=0;f.opt.story=false;run(60);o.off=f.ending.on;f.opt.story=true;P.x=30;P.z=5;P.yaw=1;f.jobs.next=999;let n=0;const kids=()=>f.scene.children.length;run(3);const k0=kids(),t0=f.X.R.info.memory.geometries;while(!f.ending.on&&n++<200)run(1);o.on=f.ending.on;const x=P.x,w=JSON.stringify([f.opt.xmas,f.opt.story]);for(let i=0;i<60;i++)f.frame(.05);o.film=document.body.classList.contains('film');o.hud=getComputedStyle(document.querySelector('#hud')).display;f.ending.skip();for(let i=0;i<3;i++)f.frame(.05);o.card=document.querySelector('#last .mid').textContent;f.ending.skip();o.end=f.ending.on;o.e=Y.st.e;o.back=[Math.hypot(P.x-30,P.z-5)<9,document.body.classList.contains('film')];run(5);o.kids=kids()-k0;f.ending.start();for(let i=0;i<10;i++)f.frame(.05);window.onBack();window.onBack();run(3);o.kids2=kids()-k0;run(300);o.again=f.ending.on;o.warden=f.Zs.size>0;f.setS({won:false});o.lost=f.ending.start();return o}""");check('the ending comes once, by itself, and puts the city back',r['next']==11 and not r['no'] and not r['off'] and r['on'] and r['film'] and r['hud']=='none' and 'Clair is with you now' in r['card'] and not r['end'] and r['e']==1 and r['back']==[True,False] and r['kids2']<=r['kids']+2 and not r['again'] and r['warden'] and r['lost'] is False,r);g.context.close()
  # saves from before the story, and broken ones
  g=seed('{"v":2,"lvl":30,"labs":[0,1],"bs":[1,3],"kills":900}');g.evaluate(START);r=g.evaluate("[__fb.S.st.d,__fb.story.next(),(()=>{__fb.S.st.d.push(0,1,2,3);return __fb.story.next()})(),__fb.S.lvl,__fb.S.st.d]");check('an old save keeps its bosses: that chapter is done, the rest is new',r[1]==0 and r[2]==5 and 4 in r[4] and 10 not in r[4] and r[3]==30,r);g.context.close()
  g=seed('{"v":2,"lvl":40,"won":true,"labs":[0,1,2,3,4],"bs":[1,2,3,4]}');g.evaluate(START);r=g.evaluate("(()=>{const Y=__fb.story;Y.next();Y.st.d.push(0,1,2,3,5,7,8,9,11);const n=Y.next();Y.begin(12,0,1);for(let i=0;i<30;i++){__fb.P.inv=1e9;__fb.frame(.04)}return[n,Y.m.s,Y.step.k]})()");check('after Kilo is dead only the gate and the walk home are left of the end',r[0]==12 and r[1]>=2,r);g.context.close()
  for bad_ in('"st":5','"st":[1]','"st":{"d":"x","c":99,"s":-4}','"st":{"d":[0,0,77,"a",null,3],"c":2,"s":1e9}','"st":null','"st":{"v":2,"d":[12,13,-1],"c":13,"s":2,"e":7}'):
   g=seed('{"v":2,"lvl":3,'+bad_+'}');g.evaluate(START);g.evaluate(RUN,100);r=g.evaluate("[__fb.S.st,__fb.S.lvl,!!__fb.story.m]");check('a damaged story save is mended '+bad_,all(isinstance(q,int) and 0<=q<13 for q in r[0]['d']) and 0<=r[0]['c']<13 and r[0]['s']==0 and r[1]>=3 and r[2],r);g.context.close()
 if on('coop'):
  b.close();b=p.chromium.launch(args=A)# a fresh browser: three cities at once need the room
  IP=subprocess.check_output("hostname -I",shell=True,text=True).split()[0];P=[];q=[]
  for i in range(3):
   c=b.new_context(viewport={'width':960,'height':440},has_touch=True);g=c.new_page();g.on('pageerror',lambda e:check('no errors in co-op',False,(e.stack or e.message)[:400]));c.expose_function('__tx',lambda to,m,i=i:q.append((i,to,m)))
   c.add_init_script("window.Native={ip:()=>'%s',send:(ip,m)=>__tx(ip,m),beacon:m=>__tx('*',m),buzz(){},copy(){}}"%IP);g.goto(F+'?dev&q=low');g.wait_for_function('window.__fb',timeout=200000);g.evaluate("window.__stop=1");P.append(g)
  def pump(n):
   for _ in range(n):
    while q:
     i,to,m=q.pop(0)
     for j,g in enumerate(P):
      if j!=i and to in('*','10.0.0.%d'%(j+1)):g.evaluate("([a,b])=>window.onLan(a,b)",['10.0.0.%d'%(i+1),m])
    P[0].wait_for_timeout(150)
  def rnd(n,k=3):
   for _ in range(n):
    for g in P:g.evaluate("k=>{const f=__fb;for(let i=0;i<k;i++){f.P.inv=1e9;while(f.offer)f.choose(0);f.frame(.033)}}",k)
    P[0].wait_for_timeout(20)
  for g in P:g.click('[data-t=Co-op]')
  pump(70);check('three phones linked',all(g.evaluate('__fb.net.peers.size')==2 for g in P));A_=P[2];
  # the third is still in the menu: he joins later
  for g in P[:2]:g.evaluate(START);g.wait_for_timeout(200)
  P[0].wait_for_timeout(1300);rnd(8);w=[g.evaluate('__fb.isW()') for g in P[:2]].index(True);L=P[1-w];O=P[w]
  O.evaluate("__fb.story.st.d=[0,1,2,3,5,6,7]")
  # the phone that starts the mission is not the one that runs the dead
  RICH="__fb.ride(5);__fb.S.st.d=[0,1,2,3];__fb.S.st.c=4;__fb.S.st.s=1;__fb.story.play=null;__fb.story.drop();__fb.story.gap=0"
  for g in(L,O):g.evaluate("__fb.ride(5)")
  rnd(6);
  for g in(L,O):g.evaluate("while(__fb.offer)__fb.choose(1)")
  L.evaluate(RICH);O.evaluate("__fb.story.drop();__fb.story.gap=999");TO="__fb.P.x=-962;__fb.P.z=2270.5";
  for g in(L,O):g.evaluate(TO)
  rnd(14);S="[__fb.story.m&&[__fb.story.m.c,__fb.story.m.s,__fb.story.m.ph],__fb.story.lead,__fb.isW()]";r=[g.evaluate(S) for g in(L,O)];check('both see the same step; one leads it, the other runs the dead',r[0][0]==[4,1,1] and r[1][0]==[4,1,1] and [r[0][1],r[1][1]]==[True,False],r)
  T_=O.evaluate("document.querySelector('#obj').textContent");check('the friend has the line on the screen',T_.startswith('Smash'),T_)
  O.evaluate("__fb.H.dmg({id:'s0',d:9999},__fb.net.id)");rnd(4);r=[g.evaluate('__fb.story.m.h') for g in(L,O)];check('what a friend breaks is broken for everyone',r[0][0]==0 and r[1][0]==0,r)
  # the third arrives in the middle of it
  P[2].evaluate(START);P[2].wait_for_timeout(1300);rnd(3);P[2].evaluate("__fb.S.st.d=[0,1,2,3];__fb.ride(5);__fb.P.x=-1000;__fb.P.z=2271");rnd(16)
  r=P[2].evaluate("[__fb.story.m&&[__fb.story.m.c,__fb.story.m.s],__fb.story.lead,__fb.story.m?.h]");check('a late joiner is part of it, with the damage already done',r[0]==[4,1] and not r[1] and r[2][0]==0,r)
  toW="(()=>{const f=__fb;const h=f.H;if(f.isW())h.dmg({id:'s1',d:9999},f.net.id);else f.net.send('dmg',{id:'s1',d:4000})})()"
  P[2].evaluate(toW);rnd(5);r=[g.evaluate('__fb.story.m.h') for g in P];check('and can do his share',all(x[1]==0 for x in r),r)
  # the one who started it leaves: somebody carries on from the same place
  L.evaluate("__fb.net.peers.size");i=P.index(L);P.pop(i);L.close();P[0].wait_for_timeout(7500);rnd(30);r=[g.evaluate("[__fb.story.lead,__fb.story.m?.c,__fb.story.m?.s,__fb.story.m?.h]") for g in P];check('when the leader leaves another carries on where it was',sorted(x[0] for x in r)==[False,True] and all(x[1:3]==[4,1] and x[3][:2]==[0,0] and x[3][2]>0 for x in r),r)
  x0=[g.evaluate("[__fb.S.st.d,__fb.S.xp]") for g in P];P[0].evaluate(toW.replace("'s1'","'s2'"));rnd(8);r=[g.evaluate("[__fb.S.st,__fb.story.m&&[__fb.story.m.c,__fb.story.m.s]]") for g in P];J=[x for x in r if 5 not in x[0]['d']];check('both get the credit for the step',len(J)==1 and J[0][0]['c']==4 and J[0][0]['s']==2,r)
  # the end of a chapter counts for everybody who was there
  for g in P:g.evaluate("while(__fb.offer)__fb.choose(1);__fb.ride(0)")
  rnd(6);l=P[0];l.evaluate("(()=>{const Y=__fb.story;Y.st.d=[0];Y.st.c=1;Y.st.s=1;Y.drop();Y.begin(1,1,1);__fb.P.x=-68;__fb.P.z=-28})()");P[1].evaluate("(()=>{const Y=__fb.story;Y.st.d=[0];Y.drop();Y.gap=99;__fb.P.x=-66;__fb.P.z=-28;})()");rnd(20);r=[g.evaluate(S) for g in P];check('a mission downtown is shared as well',all(x[0]==[1,1,1] for x in r),r)
  for g in P:g.evaluate("__fb.story.m.n=.3")
  rnd(8);r=[g.evaluate("[__fb.S.st.d,__fb.story.m]") for g in P];check('the whole chapter is credited to both',all(1 in x[0] for x in r),r);[g.context.close() for g in P]
 if on('fuzz'):
  b.close();b=p.chromium.launch(args=A)# a fresh browser: three cities at once need the room
  g=mk(b,'low');errs=[];g.on('pageerror',lambda e:errs.append(e.message[:160]));g.evaluate(START);g.evaluate(RUN,20)
  r=g.evaluate("""()=>{const f=__fb,net=f.net,Y=f.story;let s=77;const r=()=>(s=s*16807%2147483647)/2147483647,pk=a=>a[r()*a.length|0],W=()=>pk([NaN,Infinity,-1e9,0,-1,.5,1,2,3,7,2**40,'x','__proto__',null,undefined,true,[],{},[1,2,3],'5']);net.recv({i:'h',f:'a00000',t:'h',h:0,d:{n:'<b>r',load:{},links:[],rank:9e9,act:true}},'a00000');const at=()=>net.recv({i:'p'+r(),f:'a00000',t:'p',d:[f.P.x+2,0,f.P.z,0,0,0,0,100,0,5,100,0,0,0,0],h:0},'a00000');at();f.frame(.03);
   const errs=new Map(),d0=JSON.stringify(f.S.st.d),x0=f.S.xp,l0=f.S.lvl;for(let i=0;i<9000;i++){if(i%50==0)at();const d={};for(const k of['c','s','p','n','f','x','z','k','i','d'])if(r()<.7)d[k]=r()<.6?W():r()*10|0;if(r()<.6)d.a=pk([W(),Array.from({length:7},()=>pk([W(),[W(),W(),W(),W(),W(),W()],[5,5,1,1,1,1]]))]);if(r()<.6)d.v=pk([W(),[W(),W(),W(),W(),W(),W()]]);if(r()<.6)d.h=pk([W(),[W(),W(),W(),W()]]);if(Number.isInteger(d.c))d.c+=100;if(r()<.2)d.k=pk(['ok','no','hit']);else if(r()<.8)delete d.k;try{net.recv({i:'z'+i,f:'a00000',t:'st',d:r()<.05?W():d,h:0},'a00000');if(i%6==0){f.P.inv=1e9;f.frame(.03)}}catch(e){errs.set(e.message,(errs.get(e.message)||0)+1)}}
   const m=Y.m,nan=[];if(m)for(const o of[m,...m.a,m.v||{}])for(const k in o)if(typeof o[k]=='number'&&!Number.isFinite(o[k]))nan.push(k);return{e:[...errs].slice(0,6),nan,P:[f.P.x,f.P.z,f.P.hp].every(Number.isFinite),q:Y.R.length,gain:f.S.lvl-l0,st:f.S.st,rigs:Object.keys(Y.rigs).length}}""")
  check('hostile story messages break nothing',not r['e'] and not r['nan'] and r['P'] and r['q']<20 and not errs,[r,errs]);print('     ',r);r=g.evaluate("(()=>{const f=__fb;f.net.peers.clear();f.net.on('gone',null,'a00000');for(let i=0;i<4500&&!f.story.lead;i++){f.P.inv=1e9;while(f.offer)f.choose(0);f.frame(.04)}return[!!f.story.m,f.story.lead]})()");check('the story carries on after the rogue leaves',r==[True,True],r);g.context.close()
 b.close()
print('all passed' if not bad else f'{bad} failed');sys.exit(bad>0)
