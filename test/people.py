# How people look: dyes, hats, rain, civilians, and that nobody's skeleton moved. Prints ok/FAIL, exit 1 on failure
import json,subprocess,sys
from shot import *
bad=0
def ok(n,c,x=''):
 global bad;bad+=not c;print('ok  ' if c else 'FAIL',n,x)
now=json.load(open(ROOT+'/src/people.json'))
try:
 was=json.loads(subprocess.check_output(['git','show','1b04216:src/people.json'],cwd=ROOT));d=[k for k in was if k not in now or was[k]['bones']!=now[k]['bones'] or was[k].get('grip')!=now[k].get('grip')];ok('skeletons and grips are as they were',not d,d)
except subprocess.CalledProcessError:print('ok   (skeletons: no old copy to compare with)')
with sync_playwright() as p:
 b=p.chromium.launch(args=A);msgs=[];c=b.new_context(viewport={'width':640,'height':360});g=c.new_page();g.on('console',lambda m:m.type in('error','warning') and 'GPU stall' not in m.text and 'parallel_shader' not in m.text and msgs.append(m.text[:300]));g.on('pageerror',lambda e:msgs.append(e.message))
 g.goto(F+'?dev&q=high');g.wait_for_function('window.__fb?.people',timeout=300000);g.evaluate("window.__stop=1;__fb.S.kills=99;__fb.S.tips=31;document.querySelector('#go').click();__fb.opt.xmas=false;__fb.X.rain.at=()=>0;for(let i=0;i<4;i++)__fb.frame(.05)")
 r=g.evaluate("""()=>{const f=__fb,R=f.people,o={};const hx=c=>c.getHexString();
  o.kinds={};for(const k of['zA','zB','zC','wA','cvA','cvB'])for(const lo of[0,1]){const a=R.geo(k,lo).attributes.aux;let t=0,l=0;for(let i=0;i<a.count;i++){const w=a.getW(i)*4,s=Math.floor(w+.45);if(s==2)w-s>.2?l++:t++}o.kinds[k+lo]=[t,l]}
  o.dye={};for(const k of['zA','zB','zC','wA']){const s=new Set();for(let i=0;i<14;i++){const l=f.people.zombie(k,i).mat.userData.u;s.add(hx(l.uCoat.value)+hx(l.uLeg.value)+l.uPat.value.x)}o.dye[k]=s.size}
  for(const z of[...f.Zs.values()])f.drop(z);const z=f.mkZ(7001,0,f.P.x+3,f.P.z,0);f.Zs.set(z.id,z);f.frame(.03);z.rig.worn=[{n:'cap',c:new f.X.moon.color.constructor('#f00')},{n:'pack',c:new f.X.moon.color.constructor('#0f0')}];
  const L=f.wd.L,others=()=>L.cap.count;f.frame(.03);const M=L.cap.instanceMatrix.array,h=z.rig.B.head.matrixWorld.elements;let near=9;for(let i=0;i<L.cap.count;i++)near=Math.min(near,Math.hypot(M[i*16+12]-h[12],M[i*16+13]-h[13],M[i*16+14]-h[14]));o.hat=near;
  const c0=L.cap.count;f.gore.sever(z.rig,'head',1,0);f.frame(.03);o.cut=[c0,L.cap.count];const lm=f.gore.lm[(f.gore.li+f.gore.lm.length-1)%f.gore.lm.length].m.material.userData.u,su=z.rig.mat.userData.u;o.limb=hx(lm.uCoat.value)==hx(su.uCoat.value)&&hx(lm.uLeg.value)==hx(su.uLeg.value)&&lm.uPlain.value==su.uPlain.value;
  o.wornMeshes=Object.keys(L).length;
  o.story={};for(const k of['tess','june','danny','live','s1','s2','man','w1','w2'])o.story[k]=f.story.rig(k).mesh.geometry.attributes.position.count==R.geo(k=='live'?'iA':['tess','june','s1','w1'].includes(k)?'cvB':'cvA').attributes.position.count;
  o.job=['iA','iB'].includes(R.kindOf({id:900003,type:4,f:9}));o.inf=R.kindOf({id:3,type:4,f:3});
  const W=R.WET.value;W.x=0;for(let i=0;i<300;i++)R.weather(.1,1,0);o.soaked=W.x;for(let i=0;i<300;i++)R.weather(.1,0,0);o.drying=W.x;for(let i=0;i<1800;i++)R.weather(.1,0,0);o.dry=W.x;
  f.render();const n=f.X.R.info.programs.length,fi=f.X.L.fine;f.toStep(2);f.render();o.step=[fi,f.X.L.fine,f.X.R.info.programs.length-n];return o}""")
 ok('shirts and trousers are told apart, near and far',all(a>50 and l>50 for a,l in r['kinds'].values()),r['kinds'])
 ok('a crowd of one kind wears many things',all(v>=9 for v in r['dye'].values()),r['dye'])
 ok('a cap sits on its head',r['hat']<.25,round(r['hat'],3));ok('and comes off with it',r['cut'][1]<r['cut'][0],r['cut']);ok('four draws at most for all hats and packs',r['wornMeshes']<=4)
 ok('a severed limb keeps its clothes',r['limb']);ok('story people have bodies of their own',all(r['story'].values()),r['story']);ok('people who call for help are not influencers, influencers still are',not r['job'] and r['inf'][0]=='i')
 ok('rain soaks, then dries slowly',r['soaked']>.8 and .3<r['drying']<r['soaked'] and r['dry']<.1,[round(r[k],2) for k in('soaked','drying','dry')])
 ok('stepping down from Best builds no shader',r['step'][0]==2 and r['step'][1]==1 and r['step'][2]==0,r['step']);ok('nothing in the console',not msgs,msgs[:4]);b.close()
sys.exit(1 if bad else 0)
