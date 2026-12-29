"""The buildings and what hangs on them: src/city.js, dress.js, marks.js, roofs.js. python3 test/city.py"""
import sys
from shot import *
import json,re
bad=0
def check(n,ok,i=''):
 global bad;bad+=not ok;print('ok  ' if ok else 'FAIL',n,'' if ok else i,flush=True)
src=lambda f:open(ROOT+'/src/'+f).read()
c=json.loads(src('city.json'));check('every picture of the city is there',{'sign','graf','wall','shopIn','homeIn','brickC','car'}<=set(c) and all(len(v)>9000 for v in c.values()),list(c))
art=open(ROOT+'/tools/city_art.py').read();s=art[art.index('SIGNS=['):art.index('def signs')];exec(s);check('sixty-four signs, no two alike',len(SIGNS)==64==len({x[0] for x in SIGNS}))
GO="""()=>{const f=__fb,P=f.P;f.opt.jobs=false;f.jobs.next=9999;f.S.tips=31;f.S.kills=99;window.go=(x,z,y=0,n=10)=>{for(let i=0;i<n;i++){P.x=x;P.z=z;P.y=0;P.yaw=y;P.inv=1e9;P.vx=P.vz=0;f.frame(.03);for(const q of[...f.Zs.values()])f.drop(q)}}}"""
with sync_playwright() as p:
 b=p.chromium.launch(args=A);ids={}
 for q in('high','low'):
  errs=[];g=b.new_context(viewport={'width':480,'height':220}).new_page();g.on('pageerror',lambda e:errs.append(e.message[:300]));g.on('console',lambda m:('ERROR' in m.text or 'INVALID' in m.text) and errs.append(re.sub(r'\s+',' ',m.text)[:400]))
  g.goto(F+'?dev&q='+q);g.wait_for_function('window.__fb',timeout=300000);g.evaluate('window.__stop=1');g.click('#go');g.evaluate(GO)
  r=g.evaluate("""()=>{const D=__fb.W3.L.dress,B=__fb.W3.L.bl;let h=0;for(const l of D.c.values())for(const o of l)h=(h*31+Math.round(o.x*10)+Math.round(o.z*10)*7+o.t.length)|0;return[D.n,h,B.length,[...D.c.values()].every(l=>l.every(o=>o.m.every(Number.isFinite)&&o.c.every(Number.isFinite)))]}""");ids[q]=r[:3];check(q+': the walls are dressed, with sane numbers',r[0]>20000 and r[3],r)
  if q=='high':
   r=g.evaluate("""()=>{const f=__fb,D=f.W3.L.dress,o=[];for(const[x,z]of[[200,146],[-237,60],[-9,8],[-395,2269],[321,2212],[-300,1520]]){go(x,z);f.render();let over=0,n=0;for(const t in D.m){const m=D.m[t];n+=m.count;if(m.count>m.instanceMatrix.count)over++}o.push([n,over,f.X.R.info.render.calls])}return o}""");check('something hangs on the walls everywhere, and no list runs over',all(x[0]>30 and not x[1] for x in r),r);check('no street takes more than 620 pieces to draw',max(x[2] for x in r)<620,r)
   r=g.evaluate("""()=>{const f=__fb,D=f.W3.L.dress;go(200,146);const o=[];for(const n of[0,2,4]){f.toStep(n);go(200,146);f.W3.cull(200,146,200);f.render();let k=0;for(const t in D.m)k+=D.m[t].count;o.push(k)}const p=f.X.R.info.programs.length;f.toStep(0);go(200,146);f.render();o.push(f.X.R.info.programs.length-p);return o}""");check('a slower phone gets less of it, and stepping back up builds no shader',r[0]>r[1]>r[2] and r[3]==0,r)
   r=g.evaluate("""()=>{const f=__fb,D=f.W3.L.dress;go(200,146);const k0=f.X.scene.children.length;for(let i=0;i<30;i++)go(200+i*6,146,0,3);return f.X.scene.children.length-k0}""");check('walking adds nothing to the scene',r<8,r)
   # what a shot meets: the office glass sums agree with the shader's own table
   r=g.evaluate("""()=>{const f=__fb,B=f.W3.L.bl;return new Set(B.filter(b=>b.m=='office').map(b=>b.sd%6)).size*10+new Set(B.filter(b=>b.m=='glass').map(b=>b.sd%5)).size}""");check('all six office designs and all five glass ones stand somewhere',r==65,r)
   r=g.evaluate("""()=>{const f=__fb;go(-300,1520);let t=0;f.X.scene.traverse(o=>{if(/tree/i.test(o.name))t++});return[f.W3.solidAt(-300,1494),f.W3.steam?f.W3.solidAt(f.W3.steam.x,f.W3.steam.z):0]}""");check('the mall tower and the steam clock are as solid as before',r==[True,True],r)
  g.evaluate('__fb.render()');check(q+': no shader or page errors',not errs,errs[:3]);g.context.close()
 check('every phone hangs the same things in the same places',ids['high']==ids['low'],ids);b.close()
print(bad,"failed");sys.exit(bad>0)
