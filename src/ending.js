// The last scene: dawn over the inlet, then a wedding, played by the real figures in the real city. About 75 seconds, and it can be skipped.
// Every pose here is worked out from the clock alone, so any moment can be looked at on its own (see(t)), and nothing drifts.
// The game stands still while it runs. It only runs when nobody else is playing along, and it puts everything back where it was.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {hero,ipose} from './rig.js';
import {wolf} from './wolf.js';
import {AURAS,DEF} from './data.js';
const PI=Math.PI,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k,sm=k=>k*k*(3-2*k),seg=(t,a,b)=>sm(cl((t-a)/(b-a))),hyp=Math.hypot;
const Yaw=(x,z)=>Math.atan2(-x,-z),turn=(a,b,k)=>{let d=(b-a)%(2*PI);d=d>PI?d-2*PI:d<-PI?d+2*PI:d;return a+d*k};
// ---------- where: the lawn by the Nine O'Clock Gun, looking across the harbour to the city. F is into the picture, R to its right
const AT=[-254.6,-641],SUN=[.5,.866],F=SUN,R=[-F[1],F[0]],at=(a,b)=>[AT[0]+R[0]*a+F[0]*b,AT[1]+R[1]*a+F[1]*b];
const YF=Yaw(...F),YB=Yaw(-F[0],-F[1]),YR=Yaw(...R),YL=Yaw(-R[0],-R[1]);
const WHO={Y:['You','#bfe8ff'],R:['Clair','#f2a56b'],J:['June','#ffd79a'],T:['Tess','#a5ecb4'],W:['Walt','#b3cbff'],D:['Danny','#f0b7cf'],M:['Paul','#e9e4d8']};
// when, for how long, who, what
const SAY=[[1.3,2,'Y','Same city.'],[6.0,1.7,'R','You are up early.'],[7.9,1.5,'Y','Same alarm.'],
 [10,1.6,'R','What time is it?'],[11.9,1.5,'Y','6:04.'],[13.8,1.8,'R','Where do you have to be?'],[16,1.5,'Y','Here.'],
 [18.8,2.4,'Y','I was going to say something. After.'],[21.4,1.4,'R','It is after.'],[23.3,1.9,'Y','I love you, Clair.'],[25.5,2.4,'R','I know, Bear. You are not a quiet man.'],
 [39.2,1.5,'R','Ash likes you.'],[41,1.4,'Y','He bit me.'],[42.7,1.4,'R','Constantly.'],
 [50.2,2.5,'J','If anybody objects, there is a wolf.'],[53,1.8,'W','No objections, then.'],
 [55.3,3.2,'Y','It is not a ring. You would lose a ring in the tomatoes.'],[59.4,2.1,'R','Kiss me before Tess films it.'],[63.8,1.4,'T','Too late!'],
 [67.6,2.7,'M','I know those two. They stopped.'],[70.8,1.3,'Y','Same city.'],[72.4,1.6,'R','Better company.']];
const DAWN_END=46.6,WED=49,END=76;
// the guests: who, where they stand, which way they fidget
const GUESTS=[['june',0,1.35,1],['tess',-2.15,-.75,4],['man',-2.85,-.1,5],['danny',2.25,-.7,0],['walt',2.95,.05,1]];
// ---------- two-bone reach, the same sum as in rig.js: put a wrist at a point measured from the chest, elbow falling toward the pole
const I0=new T.Vector3(),I1=new T.Vector3(),I2=new T.Vector3(),I3=new T.Vector3(),IQ=new T.Quaternion(),IR=new T.Quaternion(),AX=new T.Vector3(1,0,0),V=new T.Vector3(),U=new T.Vector3();
function reach(B,s,p,pole,k){const S=B['sh'+s],E=B['el'+s],l1=-E.position.y,l2=-B['h'+s].position.y,t=I0.copy(p).sub(S.position),d=Math.min(t.length(),(l1+l2)*.985),th=PI-Math.acos(cl((l1*l1+l2*l2-d*d)/(2*l1*l2),-1,1));t.normalize();
 IQ.setFromUnitVectors(I1.set(0,-l1-l2*Math.cos(th),-l2*Math.sin(th)).normalize(),t);const e=I2.set(0,-1,0).applyQuaternion(IQ);e.addScaledVector(t,-e.dot(t));const q=I3.copy(pole);q.addScaledVector(t,-q.dot(t));if(e.lengthSq()>1e-6&&q.lengthSq()>1e-6){e.normalize();q.normalize();IQ.premultiply(IR.setFromAxisAngle(t,Math.atan2(I1.crossVectors(e,q).dot(t),e.dot(q))))}
 S.quaternion.slerp(IQ,k);E.quaternion.slerp(IR.setFromAxisAngle(AX,th),k)}
const POLE={L:new T.Vector3(-.6,-1,.2),R:new T.Vector3(.6,-1,.2)};
// a hand to a point in the world, k of the way there
function hand(r,s,w,k,pole=POLE[s]){if(k<=0)return;r.root.updateMatrixWorld(true);reach(r.B,s,r.B.chest.worldToLocal(U.copy(w)),pole,k)}
// ---------- what this body looks like: where its mouth is, how deep its chest is. Read from the figure itself, so a new figure needs no new numbers
function measure(r){const g=r.mesh.geometry,P=g.attributes.position,I=g.attributes.skinIndex,W=g.attributes.skinWeight,L=r.mesh.skeleton.bones,H=L.indexOf(r.B.head),C=L.indexOf(r.B.chest),X=L.indexOf(r.B.spine),inv=r.mesh.skeleton.boneInverses,hv=[],cf=[],cb=[];
 for(let i=0;i<P.count;i++){let b=0;for(let j=1;j<4;j++)if(W.getComponent(i,j)>W.getComponent(i,b))b=j;b=I.getComponent(i,b);V.fromBufferAttribute(P,i);if(b==H){const v=V.clone().applyMatrix4(inv[H]);if(Math.abs(v.x)<.022&&v.y>-.02&&v.y<.16)hv.push(v)}else if(b==C||b==X){V.applyMatrix4(inv[C]);if(Math.abs(V.x)<.09&&V.y>-.16&&V.y<.14)(V.z<0?cf:cb).push(V.z)}}
 let nose=null;for(const v of hv)if(v.y>.02&&(!nose||v.z<nose.z))nose=v;nose??=new T.Vector3(0,.07,-.12);let m=null;for(const v of hv)if(Math.abs(v.y-(nose.y-.036))<.013&&(!m||v.z<m.z))m=v;const q=(a,k,d)=>{if(!a.length)return d;a.sort((x,y)=>x-y);return a[Math.floor(a.length*k)]};
 return{nose:nose.clone(),mouth:m?m.clone():new T.Vector3(0,nose.y-.036,nose.z+.02),front:-q(cf,.12,-.14),back:q(cb,.88,.14)}}
// ---------- standing and walking, then what is laid over it
const Z={id:0,ph:0,v:0,die:0,calm:1};
function stand(r,x,z,yaw,t,id=0,v=0,ph=0,gy=0){const B=r.B;B.hips.position.x=0;B.hips.position.z=B.hips.userData.z||0;for(const n in B)B[n].rotation.set(0,0,0);Z.id=id;Z.v=v;Z.ph=ph;ipose(r,Z,t);r.root.position.set(x,gy-.01,z);r.root.rotation.set(0,yaw,0);if(v<.1){const b=Math.sin(t*1.5+id*1.3)*.012;B.chest.rotation.x+=b;B.head.rotation.x-=b;B.shL.rotation.z=-.10;B.shR.rotation.z=.10;B.elL.rotation.x=.26;B.elR.rotation.x=.26}}
const gold=()=>new T.MeshStandardMaterial({color:'#d9a441',metalness:.95,roughness:.28,emissive:'#5a3408',emissiveIntensity:.35});
function arch(){const G=[],col=(g,c)=>{g=g.index?g.toNonIndexed():g;const k=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');G.push(g)};let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;
 const P=[];for(let i=0;i<=40;i++){const u=i/40;P.push(u<.3?[-1.35,u/.3*1.75]:u>.7?[1.35,(1-u)/.3*1.75]:[-1.35*Math.cos((u-.3)/.4*PI),1.75+1.05*Math.sin((u-.3)/.4*PI)])}
 for(const z of[-.16,.16])col(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p=>new T.Vector3(p[0],p[1],z))),60,.032,6),'#6b5038');
 for(let i=0;i<620;i++){const p=P[Math.floor(rnd()*41)],a=rnd()*6.28,q=.04+rnd()*.17;col(new T.ConeGeometry(.024+rnd()*.018,.085+rnd()*.06,4).scale(1,1,.3).rotateX(rnd()*3).rotateY(a).translate(p[0]+Math.cos(a)*q,p[1]+(rnd()-.5)*.2,Math.sin(a)*q*1.3),['#4f8a3a','#6aa548','#87a84a','#b8752c'][Math.floor(rnd()*4)])}
 for(let i=0;i<34;i++){const p=P[3+Math.floor(rnd()*35)],x=(rnd()-.5)*.26,z=(rnd()-.5)*.4;for(let b=0;b<5;b++)col(new T.IcosahedronGeometry(.027,0).translate(p[0]+x+(rnd()-.5)*.09,p[1]-.04+(rnd()-.5)*.09,z+(rnd()-.5)*.08),'#d8321c')}
 return mergeGeometries(G)}
// it is always the Bear who stands there, whoever you came as
const bearLoad=l=>l.who=='rowan'?{...l,...DEF,name:l.name,who:'bear'}:l;
export class Ending{
 // c: what the game lends us, see main.js
 constructor(c){this.c=c;this.on=false}
 css(){if(this.styled)return;this.styled=1;const s=document.createElement('style');s.textContent=`#last{position:fixed;inset:0;z-index:40;color:#f2efe9;text-align:center;overflow:hidden;transition:opacity .7s ease}#last.off{opacity:0;pointer-events:none}#last>i{position:absolute;left:0;right:0;height:9.5vh;background:#000}#last>i:first-child{top:0}#last>i:nth-child(2){bottom:0}#last .k{position:absolute;inset:0;background:#000;opacity:1}
#last .cap{position:absolute;z-index:2;left:50%;transform:translateX(-50%);bottom:max(11.5vh,env(safe-area-inset-bottom));margin:0;width:max-content;max-width:min(560px,calc(100vw - 60px));padding:5px 14px 7px;background:rgba(6,12,18,.72);border-left:3px solid var(--w,#fff);border-radius:3px;font-size:clamp(17px,4.6vh,26px);font-weight:600;line-height:1.18;text-align:left;opacity:0;transition:opacity .2s}#last .cap.on{opacity:1}#last .cap b{display:block;color:var(--w,#fff);font-size:14px;font-weight:700;line-height:1.2}
#last .mid{position:absolute;z-index:2;inset:0;display:grid;place-content:center;gap:8px;padding:0 24px;opacity:0;pointer-events:none}#last .mid h2{margin:0;font:900 clamp(34px,11vh,72px)/.95 "Big Shoulders Stencil Display",sans-serif}#last .mid p{margin:0;font-size:clamp(17px,4.6vh,24px);color:#f2a56b;font-weight:600}
#last button{position:absolute;z-index:4;right:max(20px,env(safe-area-inset-right));top:max(14px,env(safe-area-inset-top));min-width:84px;min-height:44px;background:#0b0f14b8;color:#f2efe9;border:1px solid #ffffff38;border-radius:4px;font:inherit;font-weight:600}`;document.head.append(s)}
 start(){const c=this.c,{P,X,storm}=c;if(this.on||c.linked()||!c.S.won)return false;this.on=true;this.css();this.t=0;this.card=0;this.sol={};this.line=-1;c.clear();if(c.jobs.j)c.jobs.end(false);
  // everything that has to go back afterwards
  const p={};for(const k of['x','y','z','yaw','pitch','vx','vz','spd','wep','run','aim','am','inv','lift'])p[k]=P[k];this.was={P:p,fov:c.cam.fov,near:c.cam.near,t0:storm.t0,w:{...storm.w},bk:storm.bk,bz:storm.bz,xmas:c.opt.xmas,next:c.jobs.next,moon:X.moon.color.clone()};
  c.opt.xmas=false;storm.set('dusk');storm.bk=-240;P.vx=P.vz=P.spd=0;P.y=0;P.x=AT[0];P.z=AT[1];
  const h=this.H=hero(bearLoad(c.load));h.mel.visible=h.gun.visible=false;c.scene.add(h.root);const r=this.O=c.story.rig('rowan');this.S_=[h,r];this.scale=[h.root.scale.x,r.sc||1];this.M=[measure(h),measure(r)];
  this.G=GUESTS.map(g=>c.story.rig(g[0]));this.wolf=wolf('#8fe07a',c.opt.q);c.scene.add(this.wolf.root);
  const m=this.own=new T.Group();this.arch=new T.Mesh(arch(),new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:2}));this.arch.castShadow=true;{const[x,z]=at(0,.62);this.arch.position.set(x,c.W3.gy(x,z),z);this.arch.rotation.y=Math.atan2(F[0],F[1])}
  const ring=new T.TorusGeometry(.052,.0085,8,28).rotateX(PI/2),two=new T.TorusGeometry(.050,.0045,6,28,5.2).rotateX(PI/2).translate(0,.017,0);this.ring=new T.Mesh(mergeGeometries([ring,two]),gold());this.ring.castShadow=true;
  const s=this.sun=new T.Sprite(new T.SpriteMaterial({map:c.W3.L.rad,color:'#ffcf8a',transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending})),d=this.disc=new T.Mesh(new T.CircleGeometry(34,40),new T.MeshBasicMaterial({color:new T.Color('#ffe9b8').multiplyScalar(2.2),fog:false,depthWrite:false}));s.scale.setScalar(1500);m.add(this.arch,this.ring,s,d);c.scene.add(m);
  const e=this.el=document.createElement('div');e.id='last';e.innerHTML='<i></i><i></i><div class="k"></div><p class="cap" aria-live="polite"><b></b><span></span></p><div class="mid"><h2></h2><p></p></div><button>Skip</button>';document.body.append(e);document.body.classList.add('film');this.k=e.querySelector('.k');this.cap=e.querySelector('.cap');this.mid=e.querySelector('.mid');this.btn=e.querySelector('button');this.btn.onclick=()=>this.skip();
  this.key=q=>{if(q.code=='Escape'||q.code=='Enter'){q.preventDefault();q.stopImmediatePropagation();if(!q.repeat)this.skip()}else q.stopImmediatePropagation()};addEventListener('keydown',this.key,true);document.exitPointerLock?.();return true}
 // the first tap goes to the last card, because it says something you need to know. The second one goes back to the city
 skip(){if(!this.on)return;if(this.t<END){this.t=END;this.card=0}else this.stop()}
 stop(){if(!this.on)return;const c=this.c,{P,X,storm}=c,w=this.was;this.on=false;removeEventListener('keydown',this.key,true);Object.assign(P,w.P);P.inv=Math.max(3,w.P.inv||0);c.cam.fov=w.fov;c.cam.near=w.near;c.cam.updateProjectionMatrix();storm.t0=w.t0;Object.assign(storm.w,w.w);storm.bk=w.bk;storm.bz=w.bz;if(w.xmas===undefined)delete c.opt.xmas;else c.opt.xmas=w.xmas;c.jobs.next=Math.max(w.next,12);X.moon.color.copy(w.moon);X.foc.k=0;c.W3.clearView(P.x,P.z,false);
  const h=this.H;c.scene.remove(h.root,this.wolf.root,this.own);h.dispose();this.O.B.elL.scale.setScalar(1);for(const r of[this.O,...this.G]){r.root.visible=false;r.pb=null}this.wolf.mat.dispose();c.bear.root.scale.setScalar(1);c.bear.set({op:0,t:0});for(const o of[this.arch,this.ring,this.disc]){o.geometry.dispose();o.material.dispose()}this.ring.removeFromParent();this.sun.material.dispose();
  document.body.classList.remove('film');const e=this.el;e.classList.add('off');setTimeout(()=>e.remove(),700);const st=c.S.st;if(st&&!st.e){st.e=1;c.save()}c.clear();c.fresh();this.H=this.O=this.G=this.own=this.wolf=this.S_=null}
 tick(dt){if(this.c.linked())return this.stop();this.t+=dt;if(this.t>END+9)return this.stop();this.draw(dt)}
 see(t){this.t=t;this.draw(0)}
 draw(dt){const c=this.c,{cam,P,X,W3}=c,t=this.t,wed=t>=DAWN_END;P.x=AT[0];P.z=AT[1];P.inv=9;if(c.storm.name!='dusk')c.storm.set('dusk');W3.DAWN.value=1;c.jobs.next=99;this.shot(t);cam.updateMatrixWorld();c.look(dt);
  if(c.me)c.me.root.visible=false;if(c.vm)c.vm.g.visible=false;
  this.play(t,wed);c.hats(cam.position.x,cam.position.z);W3.clearView(cam.position.x,cam.position.z,true);
  // the light: low and warm out of the east, then a clear morning from over the shoulder
  const d=wed?[F[0]*.2-R[0]*.95,.52,F[1]*.2-R[1]*.95]:[SUN[0],.16+t*.0012,SUN[1]],l=hyp(...d);X.moon.color.set(wed?'#ffe6c4':'#ffc48c');X.moon.intensity=wed?3.4:2.7;X.moon.target.position.set(P.x,0,P.z);X.moon.position.set(P.x+d[0]/l*70,d[1]/l*70,P.z+d[2]/l*70);X.hemi.intensity*=wed?.80:.74;
  {const D=3000,e=wed?.30:.055+t*.0011,g=[SUN[0]*D,e*D,SUN[1]*D];this.disc.position.set(cam.position.x+g[0],g[1],cam.position.z+g[2]);this.disc.scale.setScalar(2.4);this.disc.lookAt(cam.position);this.sun.position.set(cam.position.x+g[0]*.97,g[1]*.97,cam.position.z+g[2]*.97);this.sun.material.opacity=wed?.5:.62}
  {const f=X.foc,m=this.foc||4;f.k=m<5?.7:0;f.d=m}this.words(t)}
 words(t){const i=t<END?SAY.findIndex(q=>t>=q[0]&&t<q[0]+q[1]):-1;if(i!=this.line){this.line=i;if(i>=0){const w=WHO[SAY[i][2]];this.cap.style.setProperty('--w',w[1]);this.cap.firstChild.textContent=w[0];this.cap.lastChild.textContent=SAY[i][3]}this.cap.classList.toggle('on',i>=0)}
  this.k.style.opacity=t<2?1-seg(t,.2,2):t<WED+1.2?seg(t,45,46.4)*(1-seg(t,WED,WED+1.2)):seg(t,74,75.6);const m=this.mid,say=(a,b,o)=>{if(m.firstChild.textContent!=a){m.firstChild.textContent=a;m.lastChild.textContent=b}m.style.opacity=o};
  if(t<END)say('Some time later','',seg(t,46.6,47.3)*(1-seg(t,48.5,49.1)));else{if(!this.card){this.card=1;this.btn.textContent='Continue'}say('Clair is with you now','Play as her: Fighter, in the menu',seg(t,END,END+.8))}}
 // ---------- the camera: from where, to where, over how long, how wide
 shot(t){const c=this.cam_=this.c.cam,g=(a,b)=>this.c.W3.gy(...at(a,b)),set=(k,p,q,l,m,fov,f1=fov)=>{const e=sm(cl(k)),v=[0,1,2].map(i=>mix(p[i],q[i],e)),w=[0,1,2].map(i=>mix(l[i],m[i],e)),[x,z]=at(v[0],v[1]),[X,Z_]=at(w[0],w[1]);c.position.set(x,v[2]+this.gy,z);c.fov=mix(fov,f1,e);c.near=.1;c.lookAt(X,w[2]+this.gy,Z_);c.updateProjectionMatrix();this.foc=hyp(X-x,Z_-z)};
  this.gy??=g(0,0);const s=(a,b)=>cl((t-a)/(b-a));
  if(t<9.6)set(s(0,9.6),[1.5,-7.4,1.5],[.7,-4.6,1.55],[-.4,4,1.9],[-.2,4,1.75],42);
  else if(t<18.5)set(s(9.6,18.5),[.75,3.1,1.5],[.15,2.8,1.5],[0,0,1.30],[0,0,1.26],38);
  else if(t<22.8)set(s(18.5,22.8),[-1.55,-1.15,1.78],[-1.45,-1.0,1.76],[.45,.1,1.50],[.45,.1,1.52],30);
  else if(t<28.2)set(s(22.8,28.2),[1.5,-1.1,1.62],[1.4,-.95,1.62],[-.45,.1,1.60],[-.45,.1,1.60],31);
  else if(t<37)set(s(28.2,37),[.1,-3.1,1.55],[-.05,-2.0,1.60],[0,1,1.52],[0,1,1.56],33,30);
  else if(t<DAWN_END)set(s(37,46.4),[.9,-3.6,1.5],[1.9,-8.4,2.1],[0,1,1.5],[0,5,2.7],42,46);
  else if(t<54.9)set(s(WED,54.9),[.5,-7.2,2.0],[0,-5.6,1.7],[0,1,1.55],[0,1,1.5],40);
  else if(t<62.2)set(s(54.9,62.2),[-.15,-2.15,1.62],[.1,-1.85,1.6],[0,0,1.28],[0,0,1.42],36);
  else if(t<66.9)set(s(62.2,66.9),[1.5,-3.9,1.6],[.7,-3.5,1.6],[0,.4,1.45],[0,.4,1.45],40);
  else set(s(66.9,76),[0,-6.0,1.8],[-.6,-10.8,4.2],[0,1,1.3],[0,9,1.5],42,46)}
 // ---------- a kiss: worked out once from the two bodies, then eased into. a, b: [x,z] in the picture, face to face along it
 // how far apart, how far aside, how far he bends and how high she stands for their mouths to meet
 lean(k,q){const[h,r]=this.S_,A=h.B,B=r.B;A.spine.rotation.x-=(.05+q.b*.45)*k;A.chest.rotation.x-=q.b*.55*k;A.head.rotation.x-=(.16+q.b*.25)*k;A.head.rotation.z+=.24*k;A.head.rotation.y*=1-k;B.head.rotation.y*=1-k;B.spine.rotation.x-=.03*k;B.head.rotation.x+=.30*k;B.head.rotation.z+=.20*k;if(q.up){B.hips.position.y+=q.up*k;for(const s of['L','R'])B['ft'+s].rotation.x-=q.up*5.5*k}}
 solve(t){if(this.sol.kiss)return this.sol.kiss;const[h,r]=this.S_,q={b:.12,up:0,d:.4,l:0},m=[0,1].map(()=>new T.Vector3());for(let i=0;i<14;i++){this.face(t,q.d,q.l);this.lean(1,q);[h,r].forEach((o,j)=>{o.root.updateMatrixWorld(true);m[j].copy(this.M[j].mouth);o.B.head.localToWorld(m[j])});const dx=m[1].x-m[0].x,dz=m[1].z-m[0].z,dy=m[0].y-m[1].y;q.d-=(dx*R[0]+dz*R[1]+.014)*.9;q.l-=(dx*F[0]+dz*F[1])*.9;q.up=cl(q.up+dy*.4,0,.055);q.b=cl(q.b+dy*1.1,-.05,.75)}q.miss=m[0].distanceTo(m[1]);return this.sol.kiss=q}
 // the two of them square on, d apart, she l to the side
 face(t,d,l=0,x=0,b=0){const[h,r]=this.S_,o=this.H0??=.40,[ax,az]=at(x-d/2,b),[bx,bz]=at(x+d/2,b+l);stand(h,ax,az,YR,t,0,0,0,this.gy);stand(r,bx,bz,YL,t,4,0,0,this.gy)}
 // her arms round his neck, his round her waist
 hold(k){const[h,r]=this.S_,w=(o,bone,x,y,z)=>o.B[bone].localToWorld(new T.Vector3(x,y,z)),[a,b]=this.M;h.root.updateMatrixWorld(true);r.root.updateMatrixWorld(true);const sc=this.scale[1]/this.scale[0];hand(h,'L',w(r,'spine',.15,.05,b.back*.3),k);hand(h,'R',w(r,'chest',-.155,.0,b.back*.3),k);h.root.updateMatrixWorld(true);hand(r,'R',w(h,'chest',.03,.24,a.back*.55),k,new T.Vector3(.9,-.3,-.1));hand(r,'L',w(h,'chest',-a.front*.35,.06,-a.front-.02),k*.96)}
 play(t,wed){const[h,r]=this.S_,B=h.B,O=r.B,gy=this.gy,all=[h,r,...this.G];for(const o of this.G)o.root.visible=false;h.root.visible=r.root.visible=true;h.root.scale.setScalar(this.scale[0]);r.root.scale.setScalar(this.scale[1]);if(r.arm)r.arm.visible=false;h.mel.visible=h.gun.visible=false;for(const o of[r,...this.G])o.lod?.(false);this.arch.visible=wed;this.ring.visible=wed;
  c_:{const c=this.c,s=!wed?seg(t,38,43):0;for(const[b,x,q]of[[c.bear,-4.6,.62],]){const[X,Z_]=at(x,10.5);b.root.position.set(X,gy-1.1,Z_);b.root.rotation.set(0,YB,0);b.root.scale.setScalar(q);b.set({op:.62*s,rise:cl(.15+s),roar:0,t:t+3,turn:x<0?-.35:.35})}
   // Ash is real enough to stand on the grass with them
   const w=this.wolf,[X,Z_]=at(1.35,.45);w.root.position.set(X,gy,Z_);w.root.rotation.set(0,turn(YL,YB,.30),0);w.root.scale.setScalar(.23);w.set({op:.95*s,rise:cl(.15+s),roar:0,t:t+3,turn:.1})}
  if(!wed){
   if(t<9.6||t<18.5){// she comes up beside him; both look out at the water
    const T0=1.2,T1=5.8,u=cl((t-T0)/(T1-T0)),e=u<.8?u/.8*.9:.9+.1*(1-(1-(u-.8)/.2)**2),v=u>0&&u<1?1.35*(u<.8?1:1-(u-.8)/.2*.8):0,from=[3.9,-5.6],to=[.36,0],x=mix(from[0],to[0],e),b=mix(from[1],to[1],e),dx=to[0]-from[0],dz=to[1]-from[1],yw=Yaw(R[0]*dx+F[0]*dz,R[1]*dx+F[1]*dz);
    const[hx,hz]=at(-.36,0),[rx,rz]=at(x,b),k=seg(t,5.2,6.4),l=seg(t,6.2,7.2)*(1-seg(t,9.2,10.4)),l2=seg(t,10.2,11)*(1-seg(t,12.4,13.2))+seg(t,14,14.8);stand(h,hx,hz,YF,t,0,0,0,gy);stand(r,rx,rz,turn(yw,YF,k),t,4,v,e*13,gy);
    B.head.rotation.y-=.55*l+.35*seg(t,11.4,12)*(1-seg(t,13,13.6))+.62*seg(t,15.4,16.2);O.head.rotation.y+=.62*l+.60*l2;O.head.rotation.x+=.10*(l+l2);B.head.rotation.x-=.05*l;
    // the watch: he looks, though he knows
    const w=seg(t,11,11.7)*(1-seg(t,13,13.7));if(w>0){B.shL.rotation.set(mix(0,.72,w),mix(0,-.55,w),-.1);B.elL.rotation.x=mix(.26,1.65,w);B.head.rotation.x-=.34*w;B.head.rotation.y+=.45*w}
    // and the hands
    const q=seg(t,14.6,16.4);if(q>0){const[mx,mz]=at(0,-.06);V.set(mx,gy+.86,mz);const p=V.clone();hand(h,'R',p.clone().add(new T.Vector3(-R[0]*.014,.05,-R[1]*.014)),q);hand(r,'L',p.clone().add(new T.Vector3(R[0]*.014,.05,R[1]*.014)),q)}}
   else if(t<28.2){// turned to each other, both her hands in his
    const k=seg(t,18.1,19.2);this.face(t,.86);B.head.rotation.x-=.16;O.head.rotation.x+=.18+.05*seg(t,25.4,26);O.head.rotation.z+=.07*seg(t,21.2,22)+.06*seg(t,25.4,26.2);B.head.rotation.x-=.10*seg(t,18.8,19.4)*(1-seg(t,22.6,23.2));B.head.rotation.z-=.05;this.hands(1)}
   else if(t<37.2)this.kiss(t,seg(t,28.7,31.4)*(1-.0*t));
   else this.hug(t,1)}
  else{// ---- the wedding
   this.G.forEach((o,i)=>{const[k,x,b,id]=GUESTS[i],[X,Z_]=at(x,b),y=this.c.W3.gy(X,Z_);o.root.visible=true;o.root.scale.setScalar(o.sc);const to=k=='june'?YB:Yaw(...(()=>{const q=at(0,0);return[q[0]-X,q[1]-Z_]})());stand(o,X,Z_,to,t+i*1.7,id,0,0,y);const j=seg(t,63+i*.12,63.6+i*.12)*(1-seg(t,70,71)),w=Math.sin(t*9+i*1.9);
     if(k=='june'){o.B.shL.rotation.set(.62,.35,-.05);o.B.shR.rotation.set(.62,-.35,.05);o.B.elL.rotation.x=o.B.elR.rotation.x=1.15;o.B.head.rotation.x-=.06}
     if(j>0){if(k=='tess'){o.B.shR.rotation.set(2.75*j,0,.25+.14*w);o.B.shL.rotation.set(2.5*j,0,-.3-.14*w);o.B.elR.rotation.x=o.B.elL.rotation.x=.3;o.B.hips.position.y+=.07*j*Math.max(0,Math.sin(t*8))}
      else{const cp=.10+.10*Math.max(0,w);o.B.shL.rotation.set(mix(o.B.shL.rotation.x,1.0,j),mix(o.B.shL.rotation.y,-.42+cp,j),0);o.B.shR.rotation.set(mix(o.B.shR.rotation.x,1.0,j),mix(o.B.shR.rotation.y,.42-cp,j),0);o.B.elL.rotation.x=mix(o.B.elL.rotation.x,1.05,j);o.B.elR.rotation.x=mix(o.B.elR.rotation.x,1.05,j)}}});
   const k=t<62.2?0:seg(t,62.3,63.4);if(k<=0){this.face(t,.80);B.head.rotation.x-=.17+.12*seg(t,55.4,56.2)*(1-seg(t,58.6,59.4));O.head.rotation.x+=.16-.30*seg(t,55.8,56.6)*(1-seg(t,58.2,59));B.head.rotation.z-=.04;O.head.rotation.z+=.06*seg(t,59,59.8);
     if(t<55)this.hands(1);else this.band(seg(t,55.5,56.2),seg(t,56.2,58.3))}
   else if(t<67)this.kiss(t,k);else{this.kiss(t,1)}
   if(t>=62.2)this.wear()}
  for(const o of all)o.root.updateMatrixWorld(true)}
 hands(k){const[h,r]=this.S_,g=this.gy;for(const s of['L','R']){const o=s=='L'?'R':'L',e=s=='L'?1:-1,[x,z]=at(-.02,e*.13);const p=new T.Vector3(x,g+1.02,z);/* his left meets her right */
  hand(h,s,p.clone().add(new T.Vector3(-R[0]*.05,-.015,-R[1]*.05)),k);hand(r,o,p.clone().add(new T.Vector3(R[0]*.045,.02,R[1]*.045)),k)}}
 kiss(t,k){const q=this.solve(t);this.face(t,mix(.82,q.d,k),q.l*k);this.lean(k,q);if(k<.35)this.hands(1-k/.35);this.hold(sm(cl((k-.15)/.7)))}
 // chest to chest, each over the other's shoulder
 hug(t,k){const[a,b]=this.M,s=this.scale,d=a.front*s[0]+b.front*s[1]-.03,sway=Math.sin(t*.9)*.02;this.face(t,d,.10);const[h,r]=this.S_,A=h.B,B=r.B;for(const o of[h,r])o.root.rotation.z=0;A.spine.rotation.x-=.07;A.chest.rotation.x-=.07;A.head.rotation.x-=.20;A.head.rotation.z+=.20;A.head.rotation.y-=.35;B.spine.rotation.x-=.05;B.head.rotation.x+=.05;B.head.rotation.z+=.22;B.head.rotation.y-=.75;A.spine.rotation.z+=sway;B.spine.rotation.z-=sway;
  const w=(o,n,x,y,z)=>o.B[n].localToWorld(new T.Vector3(x,y,z));h.root.updateMatrixWorld(true);r.root.updateMatrixWorld(true);hand(h,'L',w(r,'spine',.15,.08,b.back*.35),k);hand(h,'R',w(r,'chest',-.155,.03,b.back*.35),k);hand(r,'L',w(h,'chest',.20,-.08,a.back*.45),k);hand(r,'R',w(h,'chest',-.18,.12,a.back*.45),k,new T.Vector3(.9,-.4,.1))}
 // the arm ring: her left arm held out, his right hand slides it up from the wrist
 band(k,u){const[h,r]=this.S_,g=this.gy,p=at(.02,-.13),q=new T.Vector3(p[0],g+1.10,p[1]);hand(r,'L',q,1);r.root.updateMatrixWorld(true);const e=r.B.elL,l=r.B.hL.position.y,y=mix(l*1.12,l*.52,u),w=e.localToWorld(new T.Vector3(0,y,0)),side=new T.Vector3(-F[0],0,-F[1]);
  hand(h,'L',e.localToWorld(new T.Vector3(0,l*1.05,0)).add(new T.Vector3(-R[0]*.05,-.06,-R[1]*.05)),1);hand(h,'R',w.clone().addScaledVector(side,.05).add(new T.Vector3(-R[0]*.06,.05,-R[1]*.06)),k*(1-seg(this.t,58.6,59.4)));this.wear(y)}
 wear(y){const e=this.O.B.elL,l=this.O.B.hL.position.y;if(this.ring.parent!=e)e.add(this.ring);this.ring.position.set(0,y??l*.52,0);this.ring.rotation.set(0,0,0);const w=cl(((y??l*.52)/l-.5)/.6);this.ring.scale.setScalar(mix(1.02,.86,w))}
}
