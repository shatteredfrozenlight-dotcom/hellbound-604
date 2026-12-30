"""A bot walks the whole seawall on foot, from Coal Harbour round Stanley Park and English Bay to Science World, with the dead about."""
import sys
from shot import *
bad=0
def check(n,ok,i=''):
 global bad;bad+=not ok;print('ok  ' if ok else 'FAIL',n,i if not ok else '',flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(args=A);g=mk(b,'low',640,288);er=[];g.on('pageerror',lambda e:er.append(e.message[:200]));g.evaluate("localStorage.clear()");g.reload();g.wait_for_function('window.__fb',timeout=240000);g.evaluate("window.__stop=1;__fb.opt.story=false;__fb.jobs.next=9999");g.click('#go')
 r=g.evaluate("""()=>{const W=__fb.W3,L=W.seawall();let gap=0,solid=0,wet=0;for(const l of L)l.forEach((q,i)=>{if(i)gap=Math.max(gap,Math.hypot(q.x-l[i-1].x,q.z-l[i-1].z));if(W.solidAt(q.x,q.z))solid++;if(!W.inLand(q.x,q.z,.7))wet++});return{lines:L.length,len:Math.round(L[0].at(-1).s),gap,solid,wet}}""")
 check('one unbroken line, more than six kilometres, nothing standing on it',r['lines']==1 and r['len']>6000 and r['gap']<4 and not r['solid'] and not r['wet'],r);print('    ',r)
 g.evaluate("""()=>{const f=__fb,l=f.W3.seawall()[0];window.k=4;window.T=0;window.stuck=0;window.boom=0;f.P.x=l[2].x;f.P.z=l[2].z;f.P.down=0}""")
 n=r['len'];tot=0
 for _ in range(80):
  r=g.evaluate("""()=>{const f=__fb,P=f.P,l=f.W3.seawall()[0];f.keys.add('KeyW');f.keys.add('ShiftLeft');let a=0,far=0;while(a<700&&k<l.length-1){a++;const q=l[k];const d=Math.hypot(q.x-P.x,q.z-P.z);if(d<2.2){k+=1;window.nd=0;continue}window.nd=(window.nd||0)+1;if(nd>220){stuck++;P.x=q.x;P.z=q.z;nd=0}P.yaw=Math.atan2(P.x-q.x,P.z-q.z);P.inv=1e9;f.frame(.05);T+=.05;while(f.offer)f.choose(0);far=Math.max(far,d)}f.keys.clear();return{k,n:l.length,far,z:f.Zs.size}}""")
  tot=max(tot,r['z'])
  if r['k']>=r['n']-1:break
 r=g.evaluate("()=>({k,n:__fb.W3.seawall()[0].length,min:+(T/60).toFixed(1),stuck,wk:__fb.S.wk.length,sg:__fb.S.sg.slice(),lvl:__fb.S.lvl})");print('    ',r,'most dead at once',tot)
 check('walked to the far end without getting stuck',r['k']>=r['n']-1 and r['stuck']==0,r);check('the dead came along',tot>8,tot);check('every hundred metres was counted',r['wk']>=n//100,r);check('passed at least six sights on the way',len(r['sg'])>=6,r)
 s=g.evaluate("""()=>{const f=__fb,P=f.P;for(const q of f.W3.SIGHTS){P.x=q.x;P.z=q.z;if(!f.W3.inLand(q.x,q.z)){for(let a=0;a<64;a++)for(let d=4;d<q.r-1;d+=3){const x=q.x+Math.cos(a/10.2)*d,z=q.z+Math.sin(a/10.2)*d;if(f.W3.inLand(x,z,1)&&!f.W3.solidAt(x,z)){P.x=x;P.z=z}}}for(let i=0;i<14;i++){P.inv=1e9;f.frame(.05);while(f.offer)f.choose(0)}}return[f.S.sg.length,f.W3.SIGHTS.length]}""");check('all ten sights can be found',s[0]==s[1],s)
 g.reload();g.wait_for_function('window.__fb',timeout=240000);r2=g.evaluate("[__fb.S.sg.length,__fb.S.wk.length]");check('and are remembered',r2==[s[0],r['wk']],[r2,s,r['wk']])
 g.evaluate("window.__stop=1;const S=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>/save/.test(k))));S.sg=['x',99,-1,2,2];S.wk={a:1};localStorage.setItem(Object.keys(localStorage).find(k=>/save/.test(k)),JSON.stringify(S))");g.reload();g.wait_for_function('window.__fb',timeout=240000);r=g.evaluate("[__fb.S.sg,__fb.S.wk]");check('a damaged walk record loads',r==[[2],[]],r)
 check('no errors on the way',not er,er[:3]);b.close()
print('all passed' if not bad else 'FAILED');sys.exit(bool(bad))
