"""Half an hour of play squeezed into a minute or two: memory, scene size and drawing cost must stay level."""
from shot import *
import sys,time
RUN="""([sec])=>{const f=__fb,P=f.P;let worst=0;for(let i=0;i<sec*25;i++){P.inv=1e9;P.res=300;P.hp=100;if(i%700==0)f.ride((i/700|0)%5);if(i%40==0){P.yaw+=1;P.wep=i%80?1:0;if(i%200==0)f.nextGun()}f.stick.y=-1;P.click=1;f.mb[0]=1;if(P.ult>=1||i%500==0){P.ult=1;f.ultimate()}if(i%90==0)f.ability();if(f.offer)f.choose(i%3);if(i%25==0)for(const z of[...f.Zs.values()].slice(0,2))if(z.type<3)f.H.kill({id:z.id,by:f.net.id,s:i%2,g:i%7,a:1});const t=performance.now();f.frame(.04);worst=Math.max(worst,performance.now()-t);if(i%10==0)__mark(1);if(i%120==0)f.render()}f.stick.y=0;f.mb[0]=0;return worst}"""
SZ="""()=>{const f=__fb,I=f.X.R.info;let n=0;f.X.scene.traverse(()=>n++);return{objects:n,geometries:I.memory.geometries,textures:I.memory.textures,programs:I.programs.length,dom:document.querySelectorAll('*').length,store:JSON.stringify(localStorage).length}}"""
with sync_playwright() as p:
 b=p.chromium.launch(args=A+['--js-flags=--expose-gc','--enable-precise-memory-info']);t=time.time();g=mk(b,'low');print('load %.1f s'%(time.time()-t));errs=[];g.on('pageerror',lambda e:errs.append(e.message[:100]));g.click('#go')
 # draw every place first, so what follows only counts things made during play
 g.evaluate("(()=>{const f=__fb,o=[];f.X.scene.traverse(q=>{if(q.isMesh||q.isPoints){o.push([q,q.frustumCulled,q.visible,q.layers.mask]);q.frustumCulled=false;q.visible=true;q.layers.enable(0)}});f.render();for(const[q,c,v,m]of o){q.frustumCulled=c;q.visible=v;q.layers.mask=m}})()")
 L=[]
 g.evaluate("(()=>{const f=__fb;window.__seen=new WeakSet();window.__new={};const o=f.X.scene;const mark=n=>o.traverse(q=>{const g=q.geometry;if(g&&!__seen.has(g)){__seen.add(g);if(n){const k=g.type+' '+(g.attributes.position?.count||0);__new[k]=(__new[k]||0)+1}}});mark(0);window.__mark=mark})()")
 for k in range(int(os.environ.get("N","6"))):
  w=g.evaluate(RUN,[300]);
  for _ in range(3):g.evaluate('__fb.render()')
  g.evaluate('window.gc&&gc()');g.wait_for_timeout(300);g.evaluate('window.gc&&gc()');s=g.evaluate(SZ);s['heap_MB']=round(g.evaluate('performance.memory.usedJSHeapSize')/1e6,1);s['worst_frame_ms']=round(w,1);L.append(s);print(f'{(k+1)*5} min',s)
 print('shapes made during play',g.evaluate('Object.entries(__new).sort((a,b)=>b[1]-a[1]).slice(0,9)'));a,z=L[1],L[-1];h=L[:len(L)//2];bad=[k for k in('objects','geometries','textures','dom')if z[k]>max(q[k] for q in h)*1.04+12]+(['heap']if z['heap_MB']>a['heap_MB']*1.15+4 else[])+errs
 print('all passed' if not bad else 'FAIL grows: '+str(bad));b.close();sys.exit(bool(bad))
