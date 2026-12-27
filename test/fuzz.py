"""Hostile co-op traffic: a rogue player and a rogue device on the same Wi-Fi. The game must keep running with sane numbers."""
from shot import *
import sys
bad=0
def check(n,ok,i=''):
 global bad;bad+=not ok;print('ok  ' if ok else 'FAIL',n,i if not ok else '')
SANE="""(()=>{const f=__fb,P=f.P,b=[];for(const k of['x','y','z','yaw','pitch','hp','ammo','res','ult','st'])if(!Number.isFinite(P[k]))b.push('P.'+k);for(const z of f.Zs.values())for(const k of['x','z','hp','yaw'])if(!Number.isFinite(z[k])){b.push('zombie.'+k);break}for(const o of f.pl.values())for(const k of['x','y','z','yaw'])if(!Number.isFinite(o[k])){b.push('player.'+k);break}const S=f.S;if(!Number.isFinite(S.xp)||!(S.lvl>=1&&S.lvl<=50)||S.inf.some(v=>!(v>=-100&&v<=100)))b.push('save');return{b:[...new Set(b)],zombies:f.Zs.size,drops:f.drops.length,hz:f.hz.length,floats:f.novas().length,peers:f.net.peers.size}})()"""
FUZZ="""([seed,n,host])=>{const f=__fb,net=f.net;let s=seed;const r=()=>(s=s*16807%2147483647)/2147483647,pk=a=>a[r()*a.length|0];net.recv({i:'h'+seed,f:'rogue1',t:'h',h:0,d:{n:'<img src=x onerror=window.__xss=1>',load:{name:'<b>x',gun:'__proto__',melee:'constructor'},links:[],rank:host?-1:9e9,act:true}},'rogue1');
 const W=()=>pk([NaN,Infinity,-Infinity,1e308,-1e9,0,-1,.5,3,7,99,2**40,'x','__proto__','constructor','<img src=x onerror=window.__xss=1>',null,undefined,true,[],{},[1,2,3],{a:1},'5']),ids=()=>pk([...f.Zs.keys(),1,'L00','L41','L99',W()]);
 const T=['p','gone','z','dmg','vat','kill','hurt','fx','cast','boss','ramp','say','ev','ride','haggle','hunt','h','sig','toString','__proto__'],err=new Map();
 for(let i=0;i<n;i++){const t=pk(T);let d;const o={};for(const k of['id','k','d','x','z','a','t','to','by','s','g','l','m','p','r','u','i','j','c','f','tx','tz','v','e','h','n'])if(r()<.6)o[k]=W();if(r()<.7)o.id=ids();if(r()<.5)o.to=net.id;if(r()<.6)o.k=pk(['ult','ramp','claw','wall','dash','wake','slam','dance','deal','tax','sale','throw','die','stun','horde','disco','moon','crew','dbl','off','s','g','r','p','storm','spears','slam','constructor']);if(t=='z')o.z=pk([W(),Array.from({length:8},()=>Array.from({length:14},W)),Array.from({length:20},(_,q)=>[q+900,W(),W(),W(),W(),W(),W(),W(),W(),W(),W(),W(),W(),W()])]);if(r()<.3)o.n=pk(['dawn','sky','hop','burst','heart','fury']);if(t=='cast'&&r()<.5)o.t=Array.from({length:9},()=>pk([[W(),W(),W()],W()]));if(t=='ramp'&&r()<.6)o.p=Array.from({length:30},()=>pk([[W(),W()],W()]));if(t=='fx')o.e=Array.from({length:20},()=>pk([[W(),W(),W()],W()]));
  d=t=='p'?pk([W(),Array.from({length:15},W),[1,0,2,0,0,0,0,100,0,5,100,0,0,0,3]]):r()<.1?W():o;try{net.recv({i:'z'+seed+'_'+i,f:'rogue1',t,d,h:r()<.5?0:W(),...(r()<.2?{to:net.id}:{})},'rogue1')}catch(e){const m=t+': '+e.message;err.set(m,(err.get(m)||0)+1)}
  if(i%12==0){try{f.frame(.03)}catch(e){const m='FRAME: '+e.message;err.set(m,(err.get(m)||0)+1)}}}
 return[...err].sort((a,b)=>b[1]-a[1]).slice(0,14)}"""
with sync_playwright() as p:
 b=p.chromium.launch(args=A)
 for host in(0,1):
  g=mk(b,'low');errs=[];g.on('pageerror',lambda e:errs.append(e.message[:140]));g.click('#go');fr(g,5);print('rogue is',['a guest','the host'][host])
  for s in(11,222,3333):print('  thrown',g.evaluate(FUZZ,[s,2500,host]))
  r=g.evaluate(SANE);check('numbers stay sane',not r['b'],r);check('nothing piles up',r['zombies']<130 and r['drops']<80 and r['hz']<80,r);check('no script injection',not g.evaluate('window.__xss'))
  g.evaluate("__fb.net.recv({i:'end',f:'rogue1',t:'gone',h:0},'rogue1');__fb.net.peers.clear();__fb.net.on('gone',null,'rogue1')");
  try:fr(g,120);ok=g.evaluate("(()=>{const f=__fb;while(f.offer)f.choose(0);f.H.reset();for(let i=0;i<60;i++)f.frame(.04);return f.P.hp>0&&f.Zs.size>0})()")
  except Exception as e:ok=False;print(str(e)[:300])
  check('the game carries on after the rogue leaves',ok);check('no uncaught errors',not errs,errs[:4]);g.context.close()
 # a device shouting on the Wi-Fi
 c=b.new_context(viewport={'width':800,'height':360},has_touch=True);g=c.new_page();errs=[];g.on('pageerror',lambda e:errs.append(e.message[:140]))
 c.add_init_script("window.__pc=0;const R=RTCPeerConnection;window.RTCPeerConnection=function(...a){window.__pc++;return new R(...a)};window.Native={ip:()=>'10.0.0.1',send(){},beacon(){},buzz(){},copy(){}}")
 g.goto(F+'?dev&q=low');g.wait_for_function('window.__fb',timeout=120000);g.evaluate('window.__stop=1');g.click('#go')
 g.evaluate("(()=>{for(let i=0;i<600;i++){const id='a'+(1e5+i);onLan('10.0.0.9','J|'+id);onLan('10.0.0.9','B|'+id+'|<img src=x onerror=window.__xss=1>');onLan('10.0.0.9','O|garbage'+i);onLan('10.0.0.9','A|'+id+'|x');onLan('10.0.0.9',['','|||','B|','J|../../','Z|1'][i%5])}})()");g.wait_for_timeout(1500)
 n=g.evaluate('window.__pc');check('600 fake join requests cannot open hundreds of connections',n<=24,n);check('nor inject script',not g.evaluate('window.__xss'));check('no uncaught errors from Wi-Fi noise',not errs,errs[:3]);b.close()
print('all passed' if not bad else f'{bad} failed');sys.exit(bad>0)
