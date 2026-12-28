# How bodies move: feet that stay put, joints that never jump, falls that do not spin, bosses with weight. Measured in the real game, nothing drawn.
import sys
from shot import *
bad=[]
def check(n,ok,i=''):
 print('ok  ' if ok else 'FAIL',n,'' if ok else i,flush=True)
 if not ok:bad.append(n)
SET="""()=>{const f=__fb,P=f.P,H=Math.hypot;f.jobs.next=9999;f.S.tips=31;f.S.kills=99;f.opt.assist=false;f.opt.tp=true;
window.clr=(l=12)=>{f.S.lvl=l;f.S.pw=[];f.S.up={};f.setEv('');while(f.offer)f.setS({pw:f.S.pw})||f.choose(0);f.S.pw.length=0;for(const q of[...f.Zs.values()])f.drop(q);f.foe.next=1e9;Object.assign(P,{x:150,z:144,y:0,yaw:.6,pitch:0,vx:0,vz:0,vy:0,kx:0,kz:0,hp:100,inv:1e9,down:0,cast:0,wep:0,cd:0,rel:0,sw:0,cb:0,ct:0,combo:0});f.me.swing=null;P.vs=null;f.keys.clear();f.stick.x=f.stick.y=0;f.stick.run=0};
window.Z=(id,ty,fwd,side=0,o={})=>{const s=Math.sin(P.yaw),c=Math.cos(P.yaw),z=f.mkZ(id,ty,P.x-s*fwd+c*side,P.z-c*fwd-s*side,0);z.aw=1;z.fold=.3;z.yaw=P.yaw+Math.PI;z.hp=z.max=5000;Object.assign(z,o);f.Zs.set(id,z);return z};
window.run=(t,fn,dt=1/60)=>{for(let k=0;k<t/dt-1e-6;k++){f.frame(dt);for(const q of[...f.Zs.values()])if(q.id!=1&&(q.id<5000||q.id>5999))f.drop(q);if(fn&&fn(k*dt)===false)break}};
const at=(m,y,z)=>{const e=m.elements;return[e[4]*y+e[8]*z+e[12],e[5]*y+e[9]*z+e[13],e[6]*y+e[10]*z+e[14]]};
// follows one body: how fast its soles move while they touch the ground, how low they go, the biggest turn of any joint in a frame
window.Eye=class{constructor(r,sole,k=1){this.r=r;this.s=sole;this.k=k;this.sl=[];this.lo=[];this.mx=[0,''];this.nan=0}
 add(dt=1/60){const B=this.r.B,o=this.r.root;o.updateMatrixWorld(true);const F=[],Q={};let lo=9;for(const n of['ftL','ftR'])for(const z of this.s.slice(1)){const q=at(B[n].matrixWorld,-this.s[0],z);q[1]-=this.k?f.W3.gy(q[0],q[2])-.02:o.position.y;F.push(q);lo=Math.min(lo,q[1])}this.lo.push(lo);
  for(const n in B){const q=B[n].quaternion;if(!(q.lengthSq()>.9))this.nan++;Q[n]=q.clone();if(this.p&&n!='hair'){const a=q.angleTo(this.p.Q[n]);if(a>this.mx[0])this.mx=[a,n]}}
  if(this.p)F.forEach((q,i)=>{const p=this.p.F[i];if(q[1]<.02&&p[1]<.02)this.sl.push(H(q[0]-p[0],q[2]-p[2])/dt)});this.p={F,Q}}
 out(){const a=this.sl.sort((x,y)=>x-y),l=this.lo.sort((x,y)=>x-y);return{slip:a[a.length>>1]||0,p80:a[a.length*.8|0]||0,lo:l[l.length*.05|0],mid:l[l.length>>1],mx:+this.mx[0].toFixed(2),j:this.mx[1],nan:this.nan}}}}"""
SO="[.098,.04,-.10]"
with sync_playwright() as p:
 b=p.chromium.launch(args=A);g=mk(b,'high',480,240);errs=[];g.on('pageerror',lambda e:errs.append(e.message[:200]));g.evaluate("document.querySelector('#go').click()");fr(g,3);g.evaluate(SET);E=lambda s:g.evaluate('()=>{const f=__fb,P=f.P,H=Math.hypot;'+s+'}')
 # the hero
 for n,js in[('walks','f.stick.y=-.4'),('jogs','f.stick.y=-1'),('sidesteps','f.stick.x=1'),('backs up','f.stick.y=1'),('jogs with a gun','P.wep=1;f.stick.y=-1')]:
  r=E(f"clr();{js};run(1);const e=new Eye(f.me,{SO});run(1,()=>e.add());return e.out()");check(f'planted feet stay put when he {n}',r['slip']<.12 and r['mx']<.9 and not r['nan'],r)
 r=E(f"clr();run(1);const e=new Eye(f.me,{SO});run(1.2,()=>{{P.yaw+=.05;e.add()}});return[e.out(),f.me.w.L.yaw,P.yaw]");check('he steps round when he turns on the spot',r[0]['slip']<.12 and abs(r[1]-r[2])<1.6,r)
 r=E(f"clr();run(1);const e=new Eye(f.me,{SO});run(3,()=>e.add());return e.out()");check('at rest his soles are on the ground',abs(r['mid'])<.02 and r['slip']<.05,r)
 r=E(f"clr();const o=[];run(.5);f.keys.add('Space');let up=0,h=[];run(1.2,t=>{{if(t>.05)f.keys.delete('Space');up=Math.max(up,f.me.w.air);if(P.y<.02&&up)h.push(f.me.B.hips.position.y)}});return[up,Math.min(...h),f.me.B.hips.position.y]");check('a jump leaves the ground, and landing bends his knees',r[0]>.9 and r[1]<r[2]-.06,r)
 r=E(f"clr();run(.5);const e=new Eye(f.me,{SO}),k=new Set();P.click=1;run(4.2,t=>{{P.click=P.sw<=0?1:P.click;if(f.me.swing)k.add(f.me.swing.kind);if(!(f.me.swing?.kind==5)&&!(f.me.w.air>0))e.add();else e.p=null}});P.click=0;return[e.out(),[...k]]");check('the whole combo: every cut, feet planted, no joint jumps',len(r[1])==5 and r[0]['p80']<1 and r[0]['mx']<.95 and r[0]['lo']>-.12,r)
 r=E("clr();run(.4);P.click=1;const h=[];const q=f.H.dmg;let t0=-1,at=-1;const z=Z(5001,0,1.6);z.lc=99;f.H.dmg=(d,x)=>{if(at<0)at=P.sw;return q(d,x)};run(.05);const T=P.sw;run(.5);f.H.dmg=q;return(T-at)/T");check('the blow still lands when it did',.2<r<.45,r)
 r=E("clr();P.inv=0;P.down=5;run(1.5);f.me.root.updateMatrixWorld(true);const y=f.me.B.head.matrixWorld.elements[13]-f.me.root.position.y;P.down=0;P.hp=60;P.inv=1e9;run(1.6);f.me.root.updateMatrixWorld(true);return[y,f.me.B.head.matrixWorld.elements[13]-f.me.root.position.y]");check('down he lies on the ground, and then he gets up',.03<r[0]<.7 and r[1]>1.4,r)
 r=E("clr();P.dash=.18;let lo=9;run(.3,()=>{lo=Math.min(lo,f.me.B.hips.position.y)});return lo");check('a dash goes in low',r<.95,r)
 # first person
 r=E("clr();f.opt.tp=false;run(.5);const v=f.vmOf().g;let m=0;run(.6,()=>{P.yaw+=.06;m=Math.max(m,Math.abs(v.rotation.y))});P.wep=1;P.aimT=9;P.aim=1;run(1);let a=0;run(.6,()=>{P.yaw+=.02;P.aimT=9;a=Math.max(a,Math.abs(v.rotation.y),v.position.length())});f.opt.tp=true;return[m,a]");check('the weapon trails the view, and hardly at all down the sights',r[0]>.03 and r[1]<.02,r)
 # the dead
 r=E(f"clr();const L=[];for(let i=0;i<8;i++)Z(5000+i,i%4==1?1:i%4==3?2:0,9+i%3,(i-4)*1.6);run(1.4);for(const z of f.Zs.values())if(z.rig){{const k=z.rig.root.scale.y;L.push([z,new Eye(z.rig,[.092*1,.04,-.10])])}}run(1.6,()=>{{for(const[z,e]of L)if(!z.mo&&!z.doll&&z.kn<=0)e.add();else e.p=null}});const o=L.map(([z,e])=>e.out()).filter(q=>q.mx);const md=o.map(q=>q.slip).sort((a,b)=>a-b);return[md[md.length>>1],Math.max(...o.map(q=>q.mx)),Math.min(...o.map(q=>q.lo)),o.reduce((s,q)=>s+q.nan,0)]");check('the feet of the dead hold the ground',r[0]<.45 and r[1]<1.0 and r[2]>-.16 and not r[3],r)
 r=E("clr();const o={};for(const st of[5,12,7,10,11,8]){clr();const z=Z(5001,st==8?2:0,6);run(.8);z.lc=99;f.foe.go(z,st,3);z.tg=f.net.id;let q=[];run(.6,t=>{if(z.mo!=st||t<.4)return;z.rig.root.updateMatrixWorld(true);const s=z.rig.root.scale.y;q.push(Math.min(...['ftL','ftR'].map(n=>z.rig.B[n].matrixWorld.elements[13]))/s-(z.rig.root.position.y)/s)});if(q.length)o[st]=q.reduce((a,b)=>a+b)/q.length}return o");check('nobody hovers while crouching, grabbing or howling',len(r)>=4 and all(.05<v<.16 for v in r.values()),r)
 r=E("let big=0,n=0,mx=0;for(let k=0;k<4;k++){clr();for(let i=0;i<4;i++)Z(5000+i,i%2,4+i,(i-1.5)*1.6,{hp:1});run(.5);for(const z of[...f.Zs.values()])f.H.dmg({id:z.id,d:9999,m:k%2,k:[5-k*3,8]},f.net.id);const p=new Map();run(2.2,()=>{for(const c of f.corpses()){if(!c.doll||!c.rig)continue;const o=p.get(c)||{};for(const b in c.rig.B){if(b=='hair'||b=='hips')continue;const q=c.rig.B[b].quaternion;if(o[b]){const a=q.angleTo(o[b]);n++;mx=Math.max(mx,a);if(a>.9)big++;o[b].copy(q)}else o[b]=q.clone()}p.set(c,o)}})}return[n,big,mx]");check('limbs of the falling never spin',r[0]>2000 and r[1]==0,r)
 # the living, and the bosses
 r=E("""const o=[];const T=f.me.root.constructor;clr();const B=f.bossRig;for(const k of['kilo','panda','stag','pig']){const R=B(k),s=k=='kilo'?2.7:2.6;R.root.scale.setScalar(s);let x=0,t=0;const e=new Eye(R,k=='kilo'?[.10,.05,-.14]:[.11,.05,-.12],0);for(let i=0;i<240;i++){t+=1/60;x-=3.6/60;R.root.position.set(5,0,x);R.pose(t,{act:'',q:0,spd:3.6,ph:t*5});if(i>90)e.add()}const w=e.out();for(const a of['slam','swipe','throw','roar','die'])for(let i=0;i<=60;i++){t+=1/60;R.pose(t,{act:a,q:i/60,spd:0,ph:0});for(const n in R.B)if(!(R.B[n].quaternion.lengthSq()>.9))w.nan++}o.push([k,+w.slip.toFixed(3),w.mx,w.nan])}return o""");check('bosses put their feet down and leave them there',all(q[1]<.3 and q[2]<.9 and not q[3] for q in r),r)
 # Fast skips the extras but not the feet; nothing leaks from one level to the next
 r=E(f"clr();const L=f.X.L,k=L.fine;L.fine=0;f.stick.y=-1;run(1);const e=new Eye(f.me,{SO});run(.8,()=>e.add());L.fine=k;return e.out()");check('the feet hold on Fast too',r['slip']<.12,r)
 r=g.evaluate("""()=>{const f=__fb,P=f.P,gl=f.X.R.getContext(),l=gl.linkProgram;let n=0;clr();Z(5001,0,6);run(.3);f.render();gl.linkProgram=q=>{n++;return l.call(gl,q)};f.stick.y=-1;P.click=1;run(.4);f.render();P.dash=.18;run(.2);f.render();gl.linkProgram=l;return n}""");check('no shader is built by any of this',r==0,r)
 check('no errors',not errs,errs[:4]);b.close()
print('all passed' if not bad else f'{len(bad)} failed');sys.exit(len(bad)>0)
