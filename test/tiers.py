# The three quality levels: Best has its own light, Balanced and Fast never pay for it, and stepping up or down never builds a shader or jumps
import sys
from shot import *
bad=0
def check(n,ok,x=''):
 global bad;print(('ok   ' if ok else 'FAIL ')+n,'' if ok else x,flush=True);bad+=not ok
PIC="""window.px=()=>{const c=document.querySelector('#c'),k=document.createElement('canvas');k.width=96;k.height=44;const g=k.getContext('2d',{willReadFrequently:true});f_.render();g.drawImage(c,0,0,96,44);const d=g.getImageData(0,0,96,44).data;return Array.from(d).filter((v,i)=>i%4<3)};window.f_=__fb;window.dif=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length;0"""
def page(b,q,E,w=360,h=162):
 g=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=True).new_page();g.on('pageerror',lambda e:E.append(e.message[:200]));g.on('console',lambda m:m.type=='error' and E.append(m.text[:300]))
 g.goto(F+'?dev&q='+q);g.wait_for_function('window.__fb',timeout=200000);g.evaluate('window.__stop=1');g.evaluate(PIC);return g
with sync_playwright() as p:
 b=p.chromium.launch(args=A);E=[];g=page(b,'high',E)
 r=g.evaluate("()=>{for(let i=0;i<30;i++){f_.frame(.03);f_.render()}return[f_.X.foc.k,f_.X.lux.k]}");check('the title screen has a lens and the light pass',r[0]==1 and r[1]>.9,r)
 g.evaluate("document.querySelector('#go').click()")
 r=g.evaluate("""()=>{const f=f_,P=f.P,gl=f.X.R.getContext(),o=[],l=gl.linkProgram;let n=0;gl.linkProgram=p=>{n++;window.__sh=gl.getAttachedShaders(p).map(x=>gl.getShaderSource(x)).join('').slice(0,1800);return l.call(gl,p)};P.inv=1e9;P.x=330;P.z=147;P.yaw=.3;for(const w of['rain','fog','storm']){f.storm.set(w);for(let i=0;i<3;i++){f.frame(.03);f.render()}}if(n)o.push(['weather',n]);
  for(const s of[1,2,3,4,5,6,5,4,3,2,1,0]){n=0;f.toStep(s);for(let i=0;i<4;i++){f.frame(.03);f.render()}const e=gl.getError();if(n||e)o.push([s,n,e,n?__sh:''])}n=0;P.ult=1;f.ultimate();for(let i=0;i<8;i++){f.frame(.05);f.render()}P.down=1;for(let i=0;i<4;i++){f.frame(.03);f.render()}P.down=0;if(n)o.push(['cine',n]);gl.linkProgram=l;return o}""")
 check('Best steps down and up without building a shader or an error',not r,r)
 r=g.evaluate("""()=>{const f=f_;for(let i=0;i<60;i++)f.frame(.05);f.X.lux.k=1;const M=f.X.R.info.memory;const t=()=>M.textures;for(let k=0;k<2;k++){f.toStep(4);f.render();f.toStep(0);f.render()}const a=t();for(let k=0;k<8;k++){f.toStep(4);f.render();f.toStep(0);f.render()}return[a,t()]}""");check('changing step leaks no pictures',r[1]<=r[0],r)
 r=g.evaluate("""()=>{const f=f_,L=f.X.lux;f.P.x=330;f.P.z=147;f.P.yaw=.3;f.storm.set('rain');for(let i=0;i<20;i++)f.frame(.03);L.want=2;L.k=1;for(let i=0;i<40;i++)f.render();const on=px(),on2=px(),n=L.light.uniforms.uN.value;let big=0,p=on;const sq=[];L.want=0;for(let i=0;i<50;i++){const q=px();sq.push(+dif(p,q).toFixed(1));big=Math.max(big,dif(p,q));p=q}const off=p;const k=L.k;L.want=2;L.k=0;for(let i=0;i<40;i++)f.render();return[dif(on,off),big,dif(on,on2),n,k,sq]}""")
 check('Best light is plain to see',r[0]>6 and r[3]>=6,r);check('it fades out without a jump, then stops',r[1]<r[0]*.3 and r[4]==0,r)
 r=g.evaluate("()=>{const L=f_.X.lux;for(let i=0;i<40;i++)f_.X.glow(1,1,1,'#fff',1,5,.1);const a=L.glows.length;for(let i=0;i<30;i++){f_.frame(.05);f_.render()}return[a,L.glows.length]}");check('passing lights are capped and go out',r[0]<=8 and r[1]==0,r)
 g.set_viewport_size({'width':300,'height':620});g.wait_for_timeout(200);r=g.evaluate("()=>{f_.frame(.03);f_.render();const X=f_.X;return[X.lux.A.width*2-X.w,X.lux.A.height*2-X.h,X.R.getContext().getError()]}");check('it follows the phone when it turns',0<=r[0]<2 and 0<=r[1]<2 and not r[2],r)
 g.set_viewport_size({'width':360,'height':162});r=g.evaluate("()=>{f_.openMenu();document.querySelector('#tabs [data-t=Settings]').click();return document.querySelector('#gqt')?.textContent||''}");check('settings say what the level gives','lamp' in r,r)
 if r:
  r=g.evaluate("()=>{const s=document.querySelector('#gq');s.value='med';s.onchange({target:s});for(let i=0;i<3;i++)f_.render();const a=document.querySelector('#gqt').textContent,k=f_.X.lux.k;s.value='high';s.onchange({target:s});for(let i=0;i<9;i++)f_.render();return[a,k,f_.X.lux.k,f_.X.R.getContext().getError()]}");check('switching level in the menu works both ways','Shadows' in r[0] and r[1]==0 and r[2]>.4 and not r[3],r)
 check('no errors on Best',not E,E)
 E.clear();g.evaluate("window.__old=1;f_.X.R.getContext().getExtension('WEBGL_lose_context').loseContext()")
 try:g.wait_for_function('!window.__old&&window.__fb',timeout=120000);ok=True
 except Exception:ok=False
 check('losing the graphics chip restarts the game',ok,E);g.context.close()
 for q in('med','low'):
  E=[];g=page(b,q,E);g.evaluate("document.querySelector('#go').click()")
  r=g.evaluate("""()=>{let n=0;const L=f_.X.lux;L.aim=()=>{n++};const gl=f_.X.R.getContext();for(const s of[0,3,6,0]){f_.toStep(s);for(let i=0;i<4;i++){f_.frame(.03);f_.render()}}return[n,L.k,!L.A,gl.getError()]}""");check('the light pass never runs, nor takes memory: '+q,r==[0,0,True,0] and not E,[r,E]);g.context.close()
 b.close()
sys.exit(1 if bad else 0)
