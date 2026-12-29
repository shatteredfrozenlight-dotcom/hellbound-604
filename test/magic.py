"""The hero's magic: every move on every quality level. No errors, nothing left behind, no shader built mid-fight, and pools that stay within bounds."""
from shot import *
bad=0
def check(n,ok,i=''):
 global bad;bad+=not ok;print('ok  ' if ok else 'FAIL',n,'' if ok else i,flush=True)
SETUP="""()=>{const f=__fb;f.S.kills=99;f.S.tips=31;f.opt.xmas=false;f.jobs.next=9999;f.X.rain.at=()=>0;
 window.stage=(ab,own=[],n=5,hp=900)=>{const P=f.P;while(f.offer)f.choose(0);f.S.pw.length=0;f.S.pw.push(...own);f.load.abil=ab||'claw';for(const q of[...f.Zs.values()])f.drop(q);f.powers.reset();f.novas().length=0;Object.assign(P,{x:150,z:144,y:0,yaw:.6,pitch:-.05,vx:0,vz:0,vy:0,kx:0,kz:0,wep:0,cd:0,cast:0,claw:0,bt:9,ult:1,combo:0,ct:0,sw:0,leap:0,hp:100});
  for(let i=0;i<n;i++){const a=.6+(i-2)*.24,z=f.mkZ(5000+i,0,150-Math.sin(a)*(4+i%2*2),144-Math.cos(a)*(4+i%2*2),i%3);z.aw=1;z.hp=z.max=hp;f.Zs.set(z.id,z)}};
 window.go=(t,every=0)=>{const n=Math.round(t/.04),m={mist:0,k:0,q:0,lamp:0,num:1};for(let i=0;i<n;i++){f.P.inv=1e9;f.frame(.04);if(every&&i%every==0)f.render();m.mist=Math.max(m.mist,f.fx.mist.p.length);m.k=Math.max(m.k,f.novas().filter(q=>q.k).length);m.q=Math.max(m.q,f.cold.q.length);m.lamp=Math.max(m.lamp,f.X.ice.intensity);for(const q of[...f.Zs.values()])if(q.id<5000||q.id>6000)f.drop(q)}
  for(const q of f.fx.mist.p)for(const k in q)if(!Number.isFinite(q[k]))m.num=0;for(const q of f.fx.spikes)if(!Number.isFinite(q.x+q.h))m.num=0;return m}}"""
import sys
# magic.py [high|med|low]: one level at a time is kinder to a small machine
with sync_playwright() as p:
 for q,cap in(('high',150),('med',40),('low',18)):
  if len(sys.argv)>1 and q not in sys.argv[1:]:continue
  b=p.chromium.launch(args=A);g=mk(b,q,640,300);errs=[];g.on('pageerror',lambda e:errs.append(e.message[:200]));g.on('console',lambda m:m.type=='error' and errs.append(m.text[:300]));g.click('#go');fr(g,4);g.evaluate(SETUP);print(q)
  g.evaluate("stage('claw');go(.4,5);__fb.render()");n0=g.evaluate('__fb.X.R.info.programs.length');ab={'claw':1.4,'wall':1,'dash':1,'storm':1.4,'spears':1.4,'leap':1.6};pk={'mist':0,'k':0,'q':0}
  for tp in(1,0):
   g.evaluate(f'__fb.opt.tp=!!{tp}')
   for k,t in ab.items():
    g.evaluate(f"stage('{k}')");g.evaluate('go(.12)');g.evaluate('__fb.ability()');m=g.evaluate(f'go({t},12)');pk={a:max(pk[a],m[a]) for a in pk};check(f'{k} lights the street',m['lamp']>8 and m['num'],m)
  for i in range(5):g.evaluate(f"stage();(()=>{{const P=__fb.P;P.combo={i};P.ct=9;P.sw=0;__fb.swing(false)}})()");m=g.evaluate('go(.9,12)');pk={a:max(pk[a],m[a]) for a in pk}
  for n in('dawn','sky','burst','heart','fury','hop'):g.evaluate(f"__fb.powers.show('{n}',__fb.P.x,0,__fb.P.z)");m=g.evaluate('go(.3,6)');pk={a:max(pk[a],m[a]) for a in pk}
  g.evaluate("stage('claw',[],6,60);__fb.ultimate()");m=g.evaluate('go(6,20)');pk={a:max(pk[a],m[a]) for a in pk}
  check('breath stays in its pool',0<pk['mist']<=cap,pk);check('at most two patches of frost',pk['k']<=2,pk);check('nothing queues up for ever',pk['q']<=60 and g.evaluate('__fb.cold.q.length')==0,pk)
  n1=g.evaluate('__fb.X.R.info.programs.length');check('no shader is built in a fight',n1-n0<=0,(n0,n1))
  g.evaluate("stage('claw',[],0)");g.evaluate('go(3)');check('the lamp goes back to his feet',g.evaluate('__fb.X.ice.intensity<1&&__fb.X.ice.distance==18'));check('the bear is gone',not g.evaluate('__fb.bearOf().root.visible'))
  if q=='high':
   see="__fb.fx.sh.material.userData.see.uSeeK.value";g.evaluate('go(.1,1)');check('Best looks through ice',g.evaluate(see)==1)
   g.evaluate("__fb.X.lv=2;__fb.X.resize('high');stage('wall');__fb.ability();go(.5,3)");check('and stops when it steps down',g.evaluate(see)==0);g.evaluate("__fb.X.lv=0;__fb.X.resize('high');go(.2,1)");check('and starts again',g.evaluate(see)==1)
  elif q=='med':
   g.evaluate("__fb.ride(1)");g.evaluate("go(1,8)");check('works in a boss area',g.evaluate("(()=>{__fb.P.cd=0;__fb.ability();return go(1,8).num})()")==1)
  gl=g.evaluate("(()=>{const c=__fb.X.R.getContext();return c.getError()})()");check('no graphics errors',gl==0,gl);check('no errors',not errs,errs[:3]);b.close()
print('FAILED' if bad else 'all good',bad);raise SystemExit(bad>0)
