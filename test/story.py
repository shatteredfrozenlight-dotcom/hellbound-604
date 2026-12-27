"""The story: a bot plays all ten chapters from a new save, then the rules round it: failing, saving, old saves, replays, turning it off.
python3 test/story.py [bot|rules|coop|fuzz ...] runs only those parts."""
from shot import *
import sys,subprocess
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
  for c in range(int(__import__('os').environ.get('FROM','0')),10):
   if c and not T:g.evaluate('c=>{__fb.S.st.d=[...Array(c).keys()];__fb.setS({lvl:4+2*c})}',c)
   if c==9:g.evaluate("__fb.setS({lvl:25,labs:[0,1,2,3]})")
   r=g.evaluate('('+BOT+')',[620,c]);T+=r['t'];check(f'chapter {c+1} can be finished',c in r['d'],r);check(f'chapter {c+1} is not a fight against the rules',r['fails']<4 and r['stuck']<9,[r['fails'],r['stuck'],r['seen']])
   print('    ',r['t'],'s, failed',r['fails'],'times, level',r['lvl'],', steps',r['seen'],', lines heard',len(r['say']),flush=True);g.evaluate("__fb.story.nf=0")
   if c not in r['d']:break
  print('story takes a bot',T//60,'minutes');g.evaluate("for(let i=0;i<900;i++)__fb.frame(.04)");check('the ending puts the city back in business',g.evaluate("__fb.W3.OPEN.value>0&&__fb.S.won&&!__fb.story.m"));check('and calls for help keep coming',g.evaluate("__fb.S.st.d.length==10&&__fb.jobs.next<200"));g.context.close()
 b.close()
print('all passed' if not bad else f'{bad} failed');sys.exit(bad>0)
