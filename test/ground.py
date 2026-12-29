"""The ground and nature: src/ground.js. Every surface builds, wets and dries, costs no shader when the quality steps down, and the sea mirrors the sky."""
from shot import *
import os,sys
bad=0
def check(n,ok,i=''):
 global bad;bad+=not ok;print('ok  ' if ok else 'FAIL',n,'' if ok else i,flush=True)
PRE="""()=>{const f=__fb;f.S.kills=99;f.S.tips=31;f.opt.jobs=false;f.jobs.next=9999;document.querySelector('#go').click();window.go=(x,z,yaw,n=3)=>{const P=f.P;for(let i=0;i<n;i++){P.x=x;P.z=z;P.y=0;P.yaw=yaw;P.pitch=-.2;P.inv=1e9;P.vx=P.vz=0;f.frame(.033);for(const q of[...f.Zs.values()])f.drop(q)}};
 window.lum=(u0,v0,u1,v1)=>{const R=f.X.R,gl=R.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;f.render();const W=(u1-u0)*w|0,H=(v1-v0)*h|0,a=new Uint8Array(W*H*4);gl.readPixels(u0*w|0,v0*h|0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);let s=0,q=0;for(let i=0;i<a.length;i+=4){const l=(a[i]+a[i+1]+a[i+2])/3;s+=l;q+=l*l}const n=W*H;s/=n;return[s,Math.sqrt(q/n-s*s)]}}"""
with sync_playwright() as p:
 b=p.chromium.launch(args=A);sz=os.path.getsize(ROOT+'/src/ground.json');check('the art stays within 3 MB',sz<3145728,sz)
 for q in('low','med','high'):
  c=b.new_context(viewport={'width':640,'height':300},has_touch=True);g=c.new_page();errs=[];g.on('pageerror',lambda e:errs.append(e.message[:200]));g.on('console',lambda m:m.type in('error','warning') and 'GPU stall' not in m.text and 'parallel_shader' not in m.text and errs.append(m.text[:300]))
  g.goto(F+'?dev&q='+q);g.wait_for_function('window.__fb',timeout=200000);g.evaluate('window.__stop=1');g.evaluate(PRE)
  r=g.evaluate("""()=>{const f=__fb,W=f.W3,g=W.L.gmap,o={},bl=k=>W.L.BL.find(b=>b.k==k),be=bl('beach'),pk=W.L.BL.filter(b=>b.k=='park');
   o.road=g.at(330,147,0)<128;o.block=W.L.BL.filter(b=>b.A>900&&W.inLand(b.x,b.z)).slice(0,40).filter(b=>g.at(b.x,b.z,0)>140).length;o.grass=pk.some(b=>g.at(b.x,b.z,2)>150);o.sea=g.at(-560,-420,1)<110;o.land=g.at(330,147,1)>200;o.bay=g.at(-1112,30,3)>150;return o}""")
  check(q+': the map knows road, block, grass, land and sea',r['road'] and r['block']>25 and r['grass'] and r['sea'] and r['land'] and r['bay'],r)
  r=g.evaluate("""()=>{const f=__fb,X=f.X,s=f.storm,o=[];go(-764,-466,1.8);f.render();const n0=X.scene.children.length;const spots=[[330,147,1.47],[-1092,5,2.13],[-494,-361,-.5],[-5,14,-1.2],[381,-85,.8],[-843,2404,.5],[-929,2160,0],[1052,2288,0]];
   for(const[x,z,y]of spots){go(x,z,y);f.render()}const p0=X.R.info.programs.length,F=W=>W;const fine=X.L.fine,u=f.W3.L.ground;for(const v of[2,1,0,fine]){X.fineTo?.(v);f.FINE.value=v;for(const[x,z,y]of spots){go(x,z,y,1);f.render()}}
   return[X.R.info.programs.length-p0,X.scene.children.length-n0,X.R.getContext().getError()]}""")
  check(q+': stepping the quality up and down builds no shader and adds nothing',r[0]==0 and r[1]==0 and r[2]==0,r)
  r=g.evaluate("""()=>{const f=__fb,s=f.storm,W=f.GWX,g=f.W3.L.ground,o=[];const run=(rain,wind,t)=>{for(let i=0;i<t*10;i++)g.tick(.1,0,0,{rain,wind,hold:0})};run(0,0,600);o.push(W[0]);run(1,1,25);o.push(W[0],W[2]);run(0,0,30);o.push(W[0]);run(0,0,600);o.push(W[0]);g.tick(.1,0,0,{rain:NaN,wind:NaN,hold:0});run(0,0,5);o.push(Number.isFinite(W[0]+W[2]));return o}""")
  check(q+': rain soaks the ground in seconds and it dries slowly',r[0]<.45 and r[1]>.9 and r[2]>.9 and r[3]>.75 and r[4]<.5 and r[5],r)
  r=g.evaluate("""()=>{const f=__fb,m=f.W3.L.growth,o=[];go(-764,-461,.6);f.W3.L.ground.c=0;go(-764,-461,.6,1);o.push(m.tuft.visible);f.W3.L.ground.c=0;go(330,147,1.47,2);f.W3.L.ground.c=0;go(330,147,1.47,1);o.push(m.tuft.visible);return o}""")
  check(q+': grass stands up in the park and nowhere on the street'+(' (never on Fast)' if q=='low' else ''),r==[q!='low',False],r)
  r=g.evaluate("""()=>{const f=__fb;f.storm.set('dusk');f.X.rain.u.uAmt.value=0;const at=(x,z,y,p)=>{go(x,z,y,4);const c=f.X.cam;f.X.vm&&(f.X.vm.visible=false);c.position.set(x,1.7,z);c.rotation.set(p,y,0);c.updateMatrixWorld();return lum(.3,.12,.7,.40)};return at(-494,-361,-.5,0)}""")
  check(q+': the harbour is neither black nor a flat sheet',r[0]>18 and r[1]>5,r)
  check(q+': no errors',not errs,errs[:3]);c.close()
 b.close()
sys.exit(bad>0)
