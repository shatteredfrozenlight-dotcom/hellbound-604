// Spirit powers: what the bear gives him on the way up. You pick one at each power level, and from then on it works by itself.
// Also the three abilities that open later: Blizzard, Ice spears and Bear leap. Whoever owns a power does its damage; the
// other phones only draw it, from a small message.
import * as T from 'three';
import {SPIRIT} from './force.js';
import {ice,crystal} from './ice.js';
import {helper} from './wolf.js';
import {leafBlade} from './earth.js';
import {isEarth} from './data.js';
import {FINE} from './gfx.js';
const PI=Math.PI,hyp=Math.hypot,rand=(a,b)=>a+Math.random()*(b-a),cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ex=(k,dt)=>1-Math.exp(-k*dt),r2=v=>Math.round(v*100)/100;
const angD=(a,b)=>{let d=(b-a)%(2*PI);return d>PI?d-2*PI:d<-PI?d+2*PI:d};
// curtains of light, drawn on a tube: the pillar that falls, and the storm that rolls down the street
const light=body=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:T.AdditiveBlending,toneMapped:false,uniforms:{uC:{value:new T.Color()},uK:{value:0},uT:{value:0},uS:{value:0}},
 vertexShader:'varying vec2 v;varying float e;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);e=abs(dot(n,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
 fragmentShader:`varying vec2 v;varying float e;uniform vec3 uC;uniform float uK,uT,uS;${SPIRIT}\nvoid main(){vec2 q=vec2(cos(v.x*6.2832),sin(v.x*6.2832));vec3 c;${body}gl_FragColor=vec4(c*uK,1.);}`});
const PILLAR=`vec2 m=spirit(q*1.1+vec2(uS,v.y*4.6+uT*1.5),uT*1.5);float up=pow(1.-v.y,1.8),f=e*e*(.55+.45*e);c=(mix(uC,sec(uC),v.y*1.4)*(.10+.75*m.x*m.x)+(uC+.2)*m.y*.45)*up*f*smoothstep(0.,.035,v.y+.012)+(uC*.6+.12)*exp(-v.y*20.)*f*smoothstep(0.,.02,v.y)*.6;`;
const GALE=`float a=v.x*3.+v.y*1.1-uT*.75;q=vec2(cos(a*6.2832/3.),sin(a*6.2832/3.));vec2 m=spirit(q*1.9+vec2(uS,v.y*2.6-uT*.6),uT*2.);float f=smoothstep(0.,.5,e)*smoothstep(0.,.10,v.y)*smoothstep(1.,.45,v.y);float st=smoothstep(.42,.85,m.x);c=(mix(uC,vec3(.8,.92,1.),.25)*(.04+.62*st*m.x)+(uC*.9+.15)*m.y*.28)*f;`;
export class Powers{
 // c is the game: see main.js for what is in it
 constructor(c){this.c=c;const S=c.scene;this.t=0;this.ang=0;this.jobs=[];this.hitT=new Map();
  const g=crystal();g.translate(0,-.5,0);const m=this.im=ice(1);m.emissive=new T.Color('#000');
  this.blades=new T.InstancedMesh(g,m,24);this.blades.frustumCulled=false;this.blades.count=0;S.add(this.blades);
  const tube=(r1,r2,h,b)=>{const o=new T.Mesh(new T.CylinderGeometry(r1,r2,h,28,1,true).translate(0,h/2,0),light(b));o.visible=false;o.renderOrder=41;S.add(o);return o};
  this.pil=[tube(1.1,1.5,19,PILLAR),tube(1.1,1.5,19,PILLAR)];this.gale=[tube(3.6,1.5,6.4,GALE),tube(2.3,.8,5.4,GALE)];
  this.cubs=new Map();this.reset()}
 has(k){return this.c.S.pw.includes(k)}
 reset(){this.sp=[];this.st=[];this.fr=[];this.q=[];this.nx=3;this.heart=0;this.kn=0;this.kt=0;this.shots=0;this.gcd=0;this.trd=0;this.trt=0;const P=this.c.P;P.fury=0;P.leap=0;P.sky=0;P.dj=0}
 col(o){return this.c.aura(o)}
 // the ones worth hitting: awake, not a friend, not somebody filming himself
 foes(x,z,r){const a=[];for(const q of this.c.Zs.values()){if(q.type==4||q.pal||q.die||q.act=='die'||q.act=='sit'||!(q.aw||q.type==3||q.fz>0))continue;const d=hyp(q.x-x,q.z-z);if(d<r)a.push([d,q])}return a.sort((p,q)=>p[0]-q[0]).map(p=>p[1])}
 all(x,z,r){return[...this.c.Zs.values()].filter(q=>q.type!=4&&!q.pal&&!q.die&&q.act!='die'&&q.act!='sit'&&hyp(q.x-x,q.z-z)<r+(q.type==3?1.7:.3))}
 hit(z,d,ch=0,px=0,pz=0,x=0){this.c.toW('dmg',{id:z.id,d:Math.round(d*this.c.pow()),c:ch,x,k:[r2(px),r2(pz)]})}
 blast(x,z,r,d,ch,push=5){for(const q of this.all(x,z,r)){const l=hyp(q.x-x,q.z-z)||1;this.hit(q,d,ch,(q.x-x)/l*push,(q.z-z)/l*push)}}
 // show it here and on every phone nearby
 show(n,x,y,z){this.draw(n,x,y,z,this.col());this.c.send('fx',{k:'p',n,x:r2(x),y:r2(y),z:r2(z)})}
 draw(n,x,y,z,c){
  this.c.fx.tint(c);this.draw_(n,x,y,z,c);this.c.fx.tint(this.col())}
 draw_(n,x,y,z,c){this.c.cold?.power(n,x,y,z,c);const{fx,force,motes,snd,gY}=this.c,g=gY(x,z),ring=(k,h=.6)=>{for(let i=0;i<k;i++){const a=i/k*6.283,r=rand(.7,1);fx.spike(x+Math.cos(a)*r*this.R,z+Math.sin(a)*r*this.R,rand(.4,1)*h,1.2,.55,.004*i)}};
  if(n=='dawn'){const o=this.pil.find(o=>!o.visible)||this.pil[0];o.visible=true;o.u=0;o.position.set(x,g,z);const u=o.material.uniforms;u.uC.value.set(c);u.uS.value=Math.random()*40;force.ring(x,g+.05,z,4,c,.7);this.R=1.6;ring(9,1.1);motes.add(x,g+1,z,c,26,2.4,0,1.5,0);snd('ice',x,z);snd('nova',x,z,.35)}
  else if(n=='sky'||n=='slam'){const R=this.R=n=='slam'?4.2:3.1;force.ring(x,g+.05,z,R*1.7,c,.9);force.ring(x,g+.4,z,R*1.2,c,.6);ring(n=='slam'?30:18,n=='slam'?1.5:.9);for(let i=0;i<34;i++){const a=rand(0,6.283),r=rand(.5,R);motes.add(x+Math.cos(a)*r,g+rand(.1,.8),z+Math.sin(a)*r,c,1,.2,Math.cos(a)*3,.9,Math.sin(a)*3)}if(n=='slam')for(let i=0;i<3;i++)fx.shatter(x+rand(-2,2),g+.1,z+rand(-2,2),12,1);snd('slam',x,z,n=='slam'?1.1:.7);snd('ice',x,z)}
  else if(n=='hop'){force.ring(x,y+.05,z,1.7,c,.7);motes.add(x,y,z,c,14,.7,0,-1.2,0);snd('swing',x,z,.7)}
  else if(n=='burst'){this.R=1;force.ring(x,Math.max(g+.1,y),z,2.6,c,.8);fx.shatter(x,Math.max(g,y-.5),z,16,.8);motes.add(x,y,z,c,14,.8);snd('ice',x,z,.9)}
  else if(n=='heart'){this.R=6.5;force.ring(x,g+.05,z,11,c,1);force.ring(x,g+1,z,7,c,.8);ring(46,1.6);motes.add(x,g+1.2,z,c,50,3,0,1.4,0);snd('roar',x,z);snd('nova',x,z,.8)}
  else if(n=='fury'){force.ring(x,y+.1,z,3,c,.8);motes.add(x,y+1,z,c,24,1.2,0,1.6,0);snd('level',x,z,.6)}}
 // ---------- the three later abilities. k, where, which way, who: everyone draws, the caster hurts
 cast(k,x,z,a,by,mine,aim){const c=this.col(mine?null:by),dx=-Math.sin(a),dz=-Math.cos(a),{snd}=this.c;
  if(k=='storm'){this.st=this.st.filter(s=>s.by!=by);if(this.st.length>1)this.st.shift();this.st.push({by,mine,x:x+dx*3,z:z+dz*3,dx,dz,t:0,tk:0,c,s:Math.random()*40});snd('nova',x,z,.6)}
  if(k=='spears'){const T_=aim||[];for(let i=0;i<5;i++){const q=T_[i%Math.max(1,T_.length)],s=(i-2)*.55,y=this.c.gY(x,z)+2.1+.35*(1-Math.abs(i-2)/2);const f=[x-dz*s-dx*.5,y,z+dx*s-dz*.5];this.sp.push({mine,c,t:-.10*i-.12,d:.42,f,to:q?[q[1],1.2,q[2]]:[x+dx*16+rand(-1,1)*(i-2),.3,z+dz*16+rand(-1,1)],id:q?q[0]:0})}if(this.sp.length>20)this.sp.splice(0,this.sp.length-20);snd('ice',x,z,.8)}
  if(k=='slam'){this.draw('slam',x,0,z,c);if(mine)this.blast(x,z,6.4,95,.9,9)}}
 // ---------- things that happen to him
 // enough to die from? The bear says no, once in a while
 save(){if(!this.has('heart')||this.heart>0)return false;this.heart=90;const{P,c}={P:this.c.P,c:this.c};P.hp=Math.round(c.maxHp()*.5);P.inv=2.6;P.claw=.9;this.show('heart',P.x,P.y,P.z);this.blast(P.x,P.z,9,30,2,10);c.toast(isEarth(this.col())?'Ash will not let you fall':'The bear will not let you fall',3000);return true}
 killed(z,ice){if(this.has('blood')&&ice){const P=this.c.P;if(!P.down){P.hp=Math.min(this.c.maxHp(),P.hp+3);P.ult=cl(P.ult+.012)}}
  if(this.has('chain')&&ice&&this.q.length<14){let n=0;for(const q of this.foes(z.x,z.z,8)){if(q.id==z.id)continue;this.q.push({t:.10+n*.05,f:[z.x,1.1,z.z],id:q.id});if(++n>2)break}}
  if(this.has('fury')&&!(this.c.P.fury>0)){this.kn=this.kt>0?this.kn+1:1;this.kt=5;if(this.kn>=8){this.kn=0;const P=this.c.P;P.fury=7;this.show('fury',P.x,P.y,P.z);this.c.toast(isEarth(this.col())?'Wild heart':'Cold fury',1600)}}}
 // every sixth trigger pull is loaded with something else
 shot(){if(!this.has('rounds'))return false;return++this.shots%6==0}
 burst(p){this.show('burst',p.x,p.y,p.z);this.blast(p.x,p.z,3.4,60,.6,4)}
 finisher(P){if(!this.has('great')||this.gcd>0)return false;this.gcd=2.5;return true}
 // in the air and he jumps again; coming down is the point
 air(press,P){const up=P.y>P.fl+.35;if(press&&up&&!P.dj&&this.has('sky')){P.dj=1;P.sky=1;P.vy=5.8;this.show('hop',P.x,P.y,P.z)}if(P.y<=P.fl+.02&&!(P.vy>0)){P.dj=0;if(P.sky){P.sky=0;this.show('sky',P.x,P.y,P.z);this.blast(P.x,P.z,5.2,70,.8,8);this.c.bump(.35)}}}
 // ---------- every frame
 tick(dt,play){this.t+=dt;const c=this.c,P=c.P,{motes,fx,gY,Zs}=c,on=play&&!P.down;
  this.heart=Math.max(0,this.heart-dt);this.gcd=Math.max(0,this.gcd-dt);if((this.kt-=dt)<0)this.kn=0;if(P.fury>0){P.fury-=dt;if(Math.random()<dt*34)motes.add(P.x+rand(-.6,.6),P.y+rand(.2,1.7),P.z+rand(-.6,.6),this.col(),1,.2,0,1.1,0)}
  for(const[k,t]of this.hitT)if(t<this.t)this.hitT.delete(k);
  // who has what: me from my save, friends from what they send
  const who=[];if(play)who.push({id:0,x:P.x,y:P.y,z:P.z,yaw:P.yaw,m:(this.has('orbit')?1:0)|(this.has('cub')?2:0),mine:1,down:P.down});for(const o of c.pl.values())if(o.pw&&hyp(o.x-P.x,o.z-P.z)<45)who.push({id:o.id,x:o.x,y:o.y,z:o.z,yaw:o.yaw,m:o.pw|0,o,down:o.down});
  const I=this.blades,M=this.M??=new T.Object3D(),C=this.C??=new T.Color();let n=0;this.ang+=dt*2.5;
  for(const w of who)if(w.m&1&&!w.down)for(let i=0;i<3&&n<9;i++){const a=this.ang+i*2.0944,x=w.x+Math.cos(a)*2.05,z=w.z-Math.sin(a)*2.05,y=gY(x,z)+w.y+1.0+.12*Math.sin(this.t*2+i*2);M.position.set(x,y,z);M.rotation.set(PI/2-.25,a+PI*.98,0,'YXZ');M.scale.set(.62,1.25,.30);M.updateMatrix();I.setMatrixAt(n,M.matrix);I.setColorAt(n++,C.set(this.col(w.o)).lerp(W_,.55));if(Math.random()<dt*16)motes.add(x,y,z,this.col(w.o),1,.12);
   if(w.mine&&on)for(const q of this.foes(x,z,(1.0)))if(!this.hitT.has(q.id)){this.hitT.set(q.id,this.t+.65);const l=hyp(q.x-P.x,q.z-P.z)||1;this.hit(q,24,.28,(q.x-P.x)/l*4,(q.z-P.z)/l*4);fx.spark(q.x,1.1,q.z,8,this.col(),3,.4);c.snd('hit',q.x,q.z,.5)}}
  // spears: rise at his shoulder, then go
  this.sp=this.sp.filter(s=>{fx.tint(s.c);s.t+=dt;const u=cl(s.t/s.d),q=s.id&&Zs.get(s.id);if(q)s.to=[q.x,(q.type==3?2.2:1.15)+gY(q.x,q.z),q.z];const e=u*u,px=s.f[0]+(s.to[0]-s.f[0])*e,py=s.f[1]+(s.to[1]-s.f[1])*e+Math.sin(u*PI)*.5,pz=s.f[2]+(s.to[2]-s.f[2])*e;if(s.t>=s.d){fx.shatter(s.to[0],s.to[1]-.6,s.to[2],10,.6);motes.add(...s.to,s.c,8,.5);c.snd('glass',s.to[0],s.to[2],.5);fx.mist.puff(s.to[0],s.to[1],s.to[2],s.c,4,.35,.95,1.1,.42);c.cold?.pulse(...s.to,s.c,48,.35);for(let i=0;i<5;i++)fx.spike(s.to[0]+rand(-.6,.6),s.to[2]+rand(-.6,.6),rand(.3,.9),1.8,.7,i*.01);if(s.mine&&q&&!q.die){const l=hyp(q.x-P.x,q.z-P.z)||1;this.hit(q,82,.55,(q.x-P.x)/l*7,(q.z-P.z)/l*7)}return false}
   if(n<24){M.position.set(px,py,pz);V.set(s.to[0]-s.f[0],s.to[1]-s.f[1]+Math.cos(u*PI)*2*(u>0?1:0),s.to[2]-s.f[2]).normalize();M.quaternion.setFromUnitVectors(UP,V);const g=cl(s.t+.5,0,.5)*2;M.scale.set(.36*g,1.85*g,.36*g);M.updateMatrix();I.setMatrixAt(n,M.matrix);I.setColorAt(n++,C.set(s.c).lerp(W_,.55));if(s.t>0){motes.add(px,py,pz,s.c,1,.1);if(FINE.value>1)fx.mist.puff(px,py,pz,s.c,1,.05,.42,.55,.30,0,0,0)}}return true});
  I.count=n;I.visible=n>0;if(n){I.instanceMatrix.needsUpdate=true;I.instanceColor.needsUpdate=true}
  // the storm rolls on until something solid stops it, dragging them in
  this.gale.forEach(g=>g.visible=false);const D=6.5;this.st=this.st.filter((s,i)=>{fx.tint(s.c);s.t+=dt;if(s.t>D)return false;const nx=s.x+s.dx*2.7*dt,nz=s.z+s.dz*2.7*dt;if(!c.W3.solidAt(nx+s.dx*1.2,nz+s.dz*1.2)&&c.W3.inLand(nx,nz)){s.x=nx;s.z=nz}const k=cl(s.t/.5)*cl((D-s.t)/.8),y=gY(s.x,s.z);
   const G=i==this.st.length-1?this.gale:[];G.forEach((g,j)=>{g.visible=true;g.position.set(s.x,y,s.z);g.scale.set(.6+.4*k,k,.6+.4*k);const u=g.material.uniforms;u.uC.value.set(s.c);u.uK.value=k*(j?1:.75);u.uT.value=s.t*(j?1.25:1);u.uS.value=s.s+j*9});
   for(let j=0;j<2;j++)if(Math.random()<dt*40){const a=rand(0,6.283),r=rand(1,3.6);motes.add(s.x+Math.cos(a)*r,y+rand(.2,3.6),s.z-Math.sin(a)*r,s.c,1,.2,-Math.sin(a)*6,.6,-Math.cos(a)*6)}if(Math.random()<dt*14)fx.breath(s.x+rand(-2.5,2.5),y+rand(.2,2.5),s.z+rand(-2.5,2.5),'#cfefff',.5);if(Math.random()<dt*9){const a=rand(0,6.283),r=rand(1.5,4);fx.spike(s.x+Math.cos(a)*r,s.z+Math.sin(a)*r,rand(.3,.8),1.6,.5)}
   if((s.tk-=dt)<0){s.tk=.4;if(s.mine)for(const q of this.all(s.x,s.z,5.4)){const l=hyp(q.x-s.x,q.z-s.z)||1,p=Math.min(4,l*1.5);this.hit(q,15,.3,(s.x-q.x)/l*p,(s.z-q.z)/l*p)}if(Math.random()<.5)c.snd('swing',s.x,s.z,.5)}return true});
  fx.tint(this.col());
  // pillars of light, falling
  for(const o of this.pil)if(o.visible){o.u+=dt/.95;const u=o.u,U=o.material.uniforms;if(u>=1){o.visible=false;continue}U.uK.value=Math.min(1,u*14)*(1-u)**1.4*1.5;U.uT.value+=dt;const w=.55+.6*u;o.scale.set(w,1,w)}
  // shards that jump from the one that broke
  this.q=this.q.filter(s=>{if((s.t-=dt)>0)return true;const q=Zs.get(s.id);if(q&&!q.die){const y=gY(q.x,q.z)+1.1;fx.tracer(new T.Vector3(...s.f),new T.Vector3(q.x,y,q.z),this.col());fx.shatter(q.x,y-.6,q.z,6,.5);motes.add(q.x,y,q.z,this.col(),6,.4);const l=hyp(q.x-s.f[0],q.z-s.f[2])||1;this.hit(q,38,.45,(q.x-s.f[0])/l*3,(q.z-s.f[2])/l*3)}return false});
  if(!on)this.fr=[];else{
   if(this.has('dawn')&&(this.nx-=dt)<0){this.nx=.5;const b=this.foes(P.x,P.z,18).filter(q=>c.sees(q)).sort((p,q)=>q.hp-p.hp)[0];if(b){this.nx=7;this.show('dawn',b.x,0,b.z);this.jobs.push({t:.12,x:b.x,z:b.z})}}
   for(let i=this.jobs.length;i--;)if((this.jobs[i].t-=dt)<=0){const j=this.jobs.splice(i,1)[0],near=this.all(j.x,j.z,3.2);for(const q of near)this.hit(q,hyp(q.x-j.x,q.z-j.z)<1.4?150:60,.8)}
   if(this.has('trail')){this.trd+=P.run?P.spd*dt:0;if(this.trd>1.3&&P.y<.4){this.trd=0;this.fr.push({x:P.x,z:P.z,t:4});if(this.fr.length>26)this.fr.shift();for(let i=0;i<2;i++)fx.spike(P.x+rand(-.7,.7),P.z+rand(-.7,.7),rand(.12,.42),3.8,.6);motes.add(P.x,P.y+.2,P.z,this.col(),2,.8)}this.fr=this.fr.filter(f=>(f.t-=dt)>0);if(this.fr.length&&(this.trt-=dt)<0){this.trt=.3;for(const q of this.foes(P.x,P.z,34))if(this.fr.some(f=>hyp(f.x-q.x,f.z-q.z)<1.4))this.hit(q,7,.28)}}}
  this.cubTick(dt,who,on)}
 // a small one of its own mind. It stays near, and it does not like the dead
 cubTick(dt,who,on){const c=this.c,seen=new Set();for(const w of who){if(!(w.m&2))continue;seen.add(w.id);let b=this.cubs.get(w.id);
   if(b&&b.el!=isEarth(this.col(w.o))){c.scene.remove(b.b.root);b.b.mat.dispose();b=null}
   if(!b){b={b:helper(this.col(w.o),'low'),el:isEarth(this.col(w.o)),x:w.x+1,z:w.z+1,yaw:0,v:0,cd:0,at:9,left:0,op:0};b.b.root.scale.setScalar(b.el?.25:.30);b.b.root.rotation.order='YXZ';c.scene.add(b.b.root);this.cubs.set(w.id,b)}
   if(hyp(b.x-w.x,b.z-w.z)>24){b.x=w.x-Math.sin(w.yaw+2.4)*1.6;b.z=w.z-Math.cos(w.yaw+2.4)*1.6;b.op=0}
   b.cd-=dt;b.at+=dt;b.op=Math.min(1,b.op+dt*2);// seen through your own eyes he keeps further off, or he is all you see
   const eye=w.mine&&!c.opt?.tp,ca=eye?.62:.95,cd_=eye?4.6:2.5;let tx=w.x-Math.sin(w.yaw+ca)*cd_,tz=w.z-Math.cos(w.yaw+ca)*cd_,near=1.0,foe=null;
   if(!w.down)for(const q of this.foes(b.x,b.z,9))if(hyp(q.x-w.x,q.z-w.z)<12&&c.sees(q,b)){foe=q;break}
   if(foe){tx=foe.x;tz=foe.z;near=1.15+(foe.type==3?1.7:foe.type==2?.4:0)}
   const dx=tx-b.x,dz=tz-b.z,d=hyp(dx,dz)||1;let sp=0;if(d>near)sp=foe?8.5:Math.min(9.5,(d-near)*3.2);b.v+=(sp-b.v)*ex(9,dt);if(b.at>.32){b.x+=dx/d*b.v*dt;b.z+=dz/d*b.v*dt;const p={x:b.x,z:b.z};c.W3.collide(p,.35,0,0);b.x=p.x;b.z=p.z}
   if(d>.5)b.yaw+=angD(b.yaw,Math.atan2(-dx,-dz))*ex(foe?14:6,dt);
   if(foe&&d<near+.55&&b.cd<=0){b.cd=.85;b.at=0;b.left^=1;b.h=foe.id;c.snd('swing',b.x,b.z,.7)}
   if(b.h&&b.at>.2){const q=c.Zs.get(b.h);b.h=0;if(q&&!q.die){c.fx.spark(q.x,1,q.z,10,this.col(w.o),4,.45);c.motes.add(q.x,1,q.z,this.col(w.o),6,.5);if(w.mine&&on){const l=hyp(q.x-b.x,q.z-b.z)||1;this.hit(q,46,.42,(q.x-b.x)/l*6,(q.z-b.z)/l*6)}}}
   b.ph=(b.ph||0)+dt*(2+b.v*1.5);const run=cl(b.v/6),r=b.b.root;r.position.set(b.x,c.gY(b.x,b.z)+Math.abs(Math.sin(b.ph))*.20*run,b.z);r.rotation.set(-.42*run+(b.at<.4?-.25*Math.sin(b.at/.4*PI):0),b.yaw,Math.sin(b.ph)*.07*run);b.b.set({op:.9*b.op*cl((hyp(c.cam.position.x-b.x,c.cam.position.z-b.z)-(eye?1.9:1.1))/(eye?1.5:1.2)),rise:1,roar:b.at<.4?.7:0,t:this.t,run,ph:b.ph,...(b.at<.45?{claw:cl(b.at/.38),left:b.left}:{})})}
  for(const[k,b]of this.cubs)if(!seen.has(k)){c.scene.remove(b.b.root);b.b.mat.dispose();this.cubs.delete(k)}}
 // her blades are leaves
 dress(){const e=isEarth(this.col());if(e==!!this.lb)return;this.lb=e;this.ice_??=[this.blades.geometry,this.blades.material];const[g,m]=e?this.leaf_??=leafBlade():this.ice_;this.blades.geometry=g;this.blades.material=m}
 recolour(){for(const[k,b]of this.cubs)if(!k)b.b.mat.uniforms.uC.value.set(this.col())}
}
const W_=new T.Color('#fff'),V=new T.Vector3(),UP=new T.Vector3(0,1,0);
