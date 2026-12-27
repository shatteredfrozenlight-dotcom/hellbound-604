# The score and the volumes. Nobody can listen here, so every state is rendered to numbers: level, clipping, tuning, tempo, how states differ,
# and whether the live game starts, pauses and stops it. Exits with an error if any check fails.
import sys,json,threading,functools,http.server,os.path as _p
from shot import *
class _Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
_s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(_Q,directory=_p.dirname(F[7:])));threading.Thread(target=_s.serve_forever,daemon=True).start();WEB='http://127.0.0.1:%d/index.html'%_s.server_port
bad=[]
def check(n,ok,info=''):
 print('ok  ' if ok else 'FAIL',n,'' if ok else info)
 if not ok:bad.append(n)
def fresh(b,opt=None,q='low'):
 c=b.new_context(viewport={'width':800,'height':360},has_touch=True);g=c.new_page();g.errs=[];g.on('pageerror',lambda e:g.errs.append(e.message[:200]));g.on('console',lambda m:'sound' in m.text and m.type=='warning' and g.errs.append(m.text[:200]))
 if opt:c.add_init_script("if(!sessionStorage.z){sessionStorage.z=1;localStorage.setItem('hb_opt',%s)}"%json.dumps(opt))
 g.goto(WEB+'?dev&q='+q);g.wait_for_function('window.__fb',timeout=120000);g.evaluate('window.__stop=1');return g
# the score played into a buffer by a pretend game: [time, change] pairs
SIM="""window.sim=async(script,dur,o={})=>{const f=__fb,L=f.score,Score=L.constructor,sr=48000,ac=new OfflineAudioContext(2,dur*sr,sr),Zs=new Map(),c={inGame:true,run:true,dead:false,bear:false,quiet:false,area:-1,lair:false,ev:'',boss:null,cold:0,city:0,maxHp:100,Zs,P:{x:0,y:0,z:0,yaw:0,hp:100,down:0,reg:9},S:{lvl:3,pw:[],won:false},opt:{vol:.8,mus:.7},rain:{a:o.rain||0,sn:0,A:[],B:[]},rail:()=>null,crowd(n,r=9){Zs.clear();for(let i=0;i<n;i++)Zs.set(i+10,{type:0,aw:1,fz:0,x:Math.cos(i)*r,z:Math.sin(i)*r})}};
 const s=new Score(c);s.seed=7;s.band=()=>{};s.wire(ac,ac.createGain(),ac.destination);for(const[k,b]of L.B)s.B.set(k,b);const log=[],modes=[],note=s.note.bind(s);s.note=(i,m,v,t,d,r)=>{if(!r)log.push([i,m,t,s.mode,s.bar,s.step]);note(i,m,v,t,d,r)};let i=0;
 const step=()=>{const t=ac.currentTime;while(i<script.length&&script[i][0]<=t)script[i++][1](c,s);s.tick(.05);if(modes.at(-1)?.[1]!=s.mode)modes.push([t,s.mode])};for(let t=.05;t<dur;t+=.05)ac.suspend(t).then(()=>{step();ac.resume()});step();const t0=performance.now(),b=await ac.startRendering(),ms=performance.now()-t0;
 const x=b.getChannelData(0),y=b.getChannelData(1),from=(o.from||0)*sr;let pk=0,e=0,nan=0,dc=0;for(let i=from;i<x.length;i++){const q=(x[i]+y[i])/2;pk=Math.max(pk,Math.abs(x[i]),Math.abs(y[i]));e+=(x[i]*x[i]+y[i]*y[i])/2;dc+=q;if(q!=q)nan++}
 // how the energy is spread: 24 bands by filter bank, enough to tell two pieces apart
 const N=16384,H=[];const re=new Float64Array(N),im=new Float64Array(N),P=new Float64Array(N/2);for(let at=from;at+N<x.length;at+=N*3){for(let i=0;i<N;i++){re[i]=(x[at+i]+y[at+i])*.5*(.5-.5*Math.cos(6.28318*i/N));im[i]=0}for(let i=1,j=0;i<N;i++){let b=N>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]]}}for(let l=2;l<=N;l<<=1){const a=-6.283185307/l;for(let i=0;i<N;i+=l)for(let k=0;k<l/2;k++){const wr=Math.cos(a*k),wi=Math.sin(a*k),u=i+k,v=u+l/2,tr=re[v]*wr-im[v]*wi,ti=re[v]*wi+im[v]*wr;re[v]=re[u]-tr;im[v]=im[u]-ti;re[u]+=tr;im[u]+=ti}}for(let i=0;i<N/2;i++)P[i]+=re[i]*re[i]+im[i]*im[i]}
 const ch=new Array(12).fill(0),bd=[0,0,0,0,0];let tot=0;for(let i=4;i<N/2;i++){const h=i*sr/N,p=P[i];tot+=p;bd[h<150?0:h<400?1:h<1000?2:h<3000?3:4]+=p;if(h>70&&h<2200)ch[((Math.round(69+12*Math.log2(h/440))%12)+12)%12]+=p}
 const db=v=>+(20*Math.log10(v+1e-12)).toFixed(1);window.OUT=x;return{pk:db(pk),rms:db(Math.sqrt(e/(x.length-from))),nan,dc:dc/(x.length-from),bands:bd.map(v=>Math.round(v/tot*100)),ch:ch.map(v=>+(v/ch.reduce((a,b)=>a+b)).toFixed(3)),log,modes,lost:s.lost,cut:s.cut||0,sum:s.sum,x:dur*1000/ms}}"""
BOSS="[[0,c=>c.boss={f:%d,act:'',x:5,z:5,hp:%d,max:1000}]]"
with sync_playwright() as p:
 b=p.chromium.launch(args=A)
 # ---- settings
 g=fresh(b,'{"vol":0.4,"q":"low","sens":1}');check('an old save keeps its volume for sound, and music gets a sensible start',g.evaluate("[__fb.opt.vol,__fb.opt.mus]")==[.4,.7]);
 g.click('#tabs button[data-t="Settings"]');g.evaluate("(()=>{const m=document.querySelector('#gmus');m.value=.25;m.dispatchEvent(new Event('input',{bubbles:true}));const v=document.querySelector('#gvol');v.value=.6;v.dispatchEvent(new Event('input',{bubbles:true}))})()")
 r=g.evaluate("[__fb.opt.vol,__fb.opt.mus,__fb.score.sg.gain.value,+(__fb.score.mg.gain.value/.9).toFixed(3)]");check('the two sliders act apart',r[:2]==[.6,.25] and abs(r[2]-1)<1e-6 and abs(r[3]-.25/.6)<.01,r)
 g.reload();g.wait_for_function('window.__fb',timeout=120000);check('and both are remembered',g.evaluate("[__fb.opt.vol,__fb.opt.mus]")==[.6,.25]);check('no errors in settings',not g.errs,g.errs);g.context.close()
 g=fresh(b,'{"vol":0,"q":"low"}');check('someone who had turned sound off does not get music',g.evaluate("[__fb.opt.vol,__fb.opt.mus]")==[0,0]);g.context.close()
 g=fresh(b,'{"vol":0.8,"mus":"loud","q":"low"}');check('a broken music setting is repaired',g.evaluate("__fb.opt.mus")==.7);g.context.close()
 # ---- live
 g=fresh(b);g.click('#go');check('the instruments get made',bool(g.wait_for_function("(()=>{const s=__fb.score;return s.B.size>40&&[...s.B.values()].every(Boolean)&&!s.w})()",timeout=60000)))
 run="async([n,ms])=>{for(let i=0;i<n;i++){__fb.frame(.05);await new Promise(r=>setTimeout(r,ms||50))}const s=__fb.score;return[s.ac.state,s.mode,s.want,s.sum|0,!!s.windS]}"
 r=g.evaluate(run,[12,60]);check('walking has its music and the wind',r[0]=='running' and r[1]=='walk' and r[4],r)
 put="n=>{const f=__fb,P=f.P;f.jobs.next=9999;P.hp=100;for(let i=0;i<n;i++){const z=f.mkZ(6000+i,0,P.x+7*Math.cos(i),P.z+7*Math.sin(i),0);z.aw=1;z.fz=0;f.Zs.set(z.id,z)}}"
 g.evaluate(put,9);r=g.evaluate("async()=>{for(let i=0;i<60&&__fb.score.mode!='fight';i++){__fb.P.inv=1e9;__fb.frame(.03);await new Promise(r=>setTimeout(r,60))}return __fb.score.mode}");check('a crowd brings the drums within two bars',r=='fight',r)
 g.evaluate("__fb.snd('rifle',null,null,1)");g.wait_for_timeout(110);r=g.evaluate("__fb.score.dg.gain.value");check('a shot makes the music step back',r<.85,r)
 g.evaluate("__fb.talk('0wake0',__fb.P.x,__fb.P.z)");g.wait_for_timeout(700);r=g.evaluate("__fb.score.dg.gain.value");check('and a voice makes it step back further',r<.45,r)
 g.evaluate("document.querySelector('#pad [data-k=menu]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");r=g.evaluate(run,[28,60]);check('pausing stops everything',r[0]=='suspended' and r[1]=='' and not r[4],r)
 g.evaluate("(()=>{const m=document.querySelector('#gmus')||(document.querySelector('#tabs button[data-t=\"Settings\"]').click(),document.querySelector('#gmus'));m.value=.5;m.dispatchEvent(new Event('input',{bubbles:true}))})()");g.wait_for_timeout(300);check('but a slider can still be heard',g.evaluate("__fb.score.ac.state")=='running');r=g.evaluate(run,[60,60]);check('and it goes quiet again',r[0]=='suspended',r)
 g.click('#go');r=g.evaluate(run,[14,60]);check('it comes back after the pause',r[0]=='running' and r[1]!='',r)
 g.evaluate("__fb.playFilm()");g.wait_for_timeout(1300);r=g.evaluate("(()=>{const s=__fb.score,q=[s.ac.state,s.mode,!!s.windS];__fb.film.stop();return q})()");check('the film has the phone to itself',r==['suspended','',False],r);g.wait_for_timeout(300);r=g.evaluate(run,[12,60]);check('and the city has its sound back afterwards',r[0]=='running' and r[1]!='',r)
 r=g.evaluate("""async()=>{const f=__fb,s=f.score;f.boss;for(const z of[...f.Zs.values()])f.drop(z);const z=f.mkZ(1,3,f.P.x+6,f.P.z,6);z.f=7;z.act='roar';f.Zs.set(1,z);let ok=1;try{s.c;const c=Object.create(s.c,{boss:{value:{f:'__proto__',act:'',x:f.P.x,z:f.P.z,hp:1,max:2}}}),o=s.c;s.c=c;s.look(.2);s.clock();s.c=Object.create(o,{boss:{value:{f:7,act:'',x:f.P.x,z:f.P.z,hp:1,max:2}}});s.look(.2);s.clock();s.c=o}catch(e){ok=e.message}f.drop(z);return ok}""");check('a boss that does not exist does not break the band',r==1,r)
 # the clip recorder hears music and sound at full level however low the phone is set
 r=g.evaluate("(()=>{const f=__fb;return f.clips.src===f.score.lim})()");check('clips are recorded from the whole mix',r)
 # ---- every state, as numbers
 g.evaluate("(()=>{const s=__fb.score,b=s.band.bind(s);s.band=()=>{};for(let i=0;i<5;i++)s.load([['anvil'],['kick','clap','hatO','clav:57','clav:64','dstr:57','dstr:64','dstr:71','dstr:78'],['org:47','org:59','org:66','org:73','org:80','ding','stomp'],['twang:40','twang:46','twang:52','twang:60'],['tuba:36','tuba:43','snr']][i])})()");g.wait_for_function("[...__fb.score.B.values()].every(Boolean)",timeout=60000)
 g.evaluate(SIM+";0");R={}
 CASE={'walk':('[[0,(c,s)=>{s.go("walk",.1);s.want="walk";s.bar=8}]]',16),'stalk':('[[0,c=>c.crowd(1,30)]]',14),'fight':('[[0,c=>c.crowd(12)]]',28),'dread':('[[0,c=>{c.crowd(12);c.P.hp=20}]]',14),'bear':('[[0,c=>{c.crowd(12);c.bear=true}]]',14),**{'boss %d'%i:(BOSS%(i,900),18) for i in range(5)},**{'boss %d, angry'%i:(BOSS%(i,300),18) for i in range(5)}}
 for k,(s,d) in CASE.items():
  r=R[k]=g.evaluate(f"sim({s},{d},{{from:3}})");print('    ',k.ljust(15),'rms',r['rms'],'peak',r['pk'],'bands',r['bands'],'notes',r['sum'],'made room',r['cut'],'x%d'%r['x'])
  check(k+': clean',r['pk']<-.5 and not r['nan'] and abs(r['dc'])<.002 and not r['lost'],[r['pk'],r['nan'],r['dc'],r['lost']])
  check(k+': can be heard from a phone speaker',sum(r['bands'][1:])>=25 and -34<r['rms']<-14,[r['rms'],r['bands']])
 check('fighting is louder than walking, and the bear is not quieter than that',R['walk']['rms']+3<R['fight']['rms']<=R['bear']['rms']+1.5,[R[k]['rms'] for k in('walk','fight','bear')])
 check('low health is darker',sum(R['dread']['bands'][3:])<sum(R['fight']['bands'][3:])*.6,[R['dread']['bands'],R['fight']['bands']])
 # tempo: every note sits on its own grid
 # (a phrase may lean on a beat by a set fraction of a step; what must not happen is drift)
 for k,bpm,div in(('fight',144,4),('boss 0',132,4),('boss 1',122,4),('boss 2',174,4),('boss 3',104,3),('boss 4',112,4)):
  sd=60/bpm/div;T=[n[2] for n in R[k]['log'] if n[0] in('taiko','tick','kick','bass','stomp','snr')];w=max(abs(((t-T[0])/sd+.5)%1-.5)*sd for t in T);check(f'{k}: steady at {bpm} beats a minute',w<.0002 and T[-1]>10,w)
 import math
 def far(a,b):return math.sqrt(sum((math.sqrt(x)-math.sqrt(y))**2 for x,y in zip(R[a]['ch'],R[b]['ch'])))+sum(abs(x-y) for x,y in zip(R[a]['bands'],R[b]['bands']))/200+len(set(n[0] for n in R[a]['log'])^set(n[0] for n in R[b]['log']))*.05
 N=['walk','stalk','fight','bear']+['boss %d'%i for i in range(5)];m=min((far(a,b),a,b) for i,a in enumerate(N) for b in N[i+1:]);check('no two pieces sound alike (notes, colour, instruments)',m[0]>.35,m)
 # tuning: a held E from each instrument is an E
 r=g.evaluate("""async()=>{const o={},sr=48000;for(const[i,m]of[['ice',64],['bow',64],['pad',64],['choir',64],['brs',52],['bass',40],['bell',76],['org',64],['dstr',69],['twang',52],['tuba',43],['ice',66],['bow',69]]){const ac=new OfflineAudioContext(1,sr*2,sr),s=new __fb.score.constructor(__fb.score.c);s.wire(ac,ac.createGain(),ac.destination);for(const[k,b]of __fb.score.B)s.B.set(k,b);s.dg.gain.value=s.mg.gain.value=1;s.note(i,m,1,.01);const x=(await ac.startRendering()).getChannelData(0);let best=[0,0];const f0=440*2**((m-69)/12),a=Math.floor(sr*(i=='pad'?.9:.06)),n=i=='tuba'?sr*.3|0:sr*.8|0;for(let c=-60;c<=60;c+=2){const w=6.283185307*f0*(i=='bass'||i=='tuba'?2:1)*2**(c/1200)/sr;let u=0,v=0;for(let k=0;k<n;k++){const h=.5-.5*Math.cos(6.283185*k/n);u+=x[a+k]*h*Math.cos(w*k);v+=x[a+k]*h*Math.sin(w*k)}const e=u*u+v*v;if(e>best[0])best=[e,c]}o[i+m]=best[1]}return o}""");check('every instrument is in tune (within 20 cents)',all(abs(v)<=20 for v in r.values()),r)
 # ---- the shape of an evening
 r=g.evaluate("sim([[0,(c,s)=>{s.go('walk',.1);s.want='walk'}],[4,c=>c.crowd(1,30)],[9,c=>c.crowd(12)],[16,c=>c.Zs.clear()]],36)");M=[m for _,m in r['modes']];check('walk, dread, fight, a proper ending, and quiet again',M==['walk','stalk','fight','rest','walk'],r['modes'])
 J={};[J.setdefault(n[3],n) for n in r['log']];check('each change lands on a bar line',all(J[k][5]==0 for k in('stalk','fight','rest')),J)
 r=g.evaluate("sim([[0,c=>c.boss={f:2,act:'',x:5,z:5,hp:300,max:1000}],[9,c=>c.boss.act='die'],[12,c=>c.boss=null]],36,{from:9})");check('a beaten boss is followed by the whole tune',[m for _,m in r['modes']]==['b2','won','walk'] and r['pk']<-.5,r['modes'])
 r=g.evaluate("sim([[0,c=>c.crowd(9)],[5,c=>c.dead=true],[22,c=>{c.dead=false;c.Zs.clear()}]],26)");check('dying has its own ending, then silence, then the street again',[m for _,m in r['modes']]==['fight','fell','','walk'],r['modes'])
 r=g.evaluate("sim([[0,c=>c.crowd(9)],[5,c=>c.bear=true],[11,c=>{c.bear=false;c.Zs.clear()}]],24)");M=[m for _,m in r['modes']];check('the bear cuts in, finishes, and lets go',M[:3]==['fight','bear','thaw'] and M[-1]=='walk' and r['modes'][1][0]<5.6,r['modes'])
 for k in('c.S.lvl++',"c.S.pw.push('x')"):
  r=g.evaluate(f"sim([[2,c=>{{{k}}}]],8)");q=g.evaluate("sim([],8)");check('a sting for '+k,r['sum']>=q['sum']+6 and r['pk']<-.5,[r['sum'],q['sum']])
 r=g.evaluate("sim([[0,c=>c.opt.mus=0]],6,{rain:1})");check('rain and wind on their own stay in the background',not r['sum'] and -42<r['rms']<-24,r['rms'])
 check('a minute takes well under a tenth of the time to play it',min(R[k]['x'] for k in R)>12,{k:round(R[k]['x']) for k in R})
 check('no errors',not g.errs,g.errs);b.close()
print(f"{len(bad)} failed" if bad else "all passed");sys.exit(bool(bad))
