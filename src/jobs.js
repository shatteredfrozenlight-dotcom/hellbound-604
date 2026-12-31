// Calls for help: short jobs that find you while you roam downtown. Each phone runs its own; the dead they bring are real for everybody.
import * as T from 'three';
const JOBS={
 rescue:{t:'Somebody is trapped',o:n=>`Clear the dead around them: ${n} left`,go:'Someone is calling for help',say:['Over here! Please!','They are everywhere!','Hurry!'],win:['You are a legend. Terrible city, great people','I am never leaving my apartment again'],xp:70},
 hold:{t:'Hold the block',o:n=>`Hold the circle: ${n} s`,go:'Get to the circle and hold it',xp:80},
 escort:{t:'Walk them home',o:n=>`Get them to ${n}`,go:'Someone needs a walk to the SkyTrain',say:['Is it far? My feet hurt','Do you do this for a living?','I had tickets for tonight','Please keep swinging that'],win:['Service is suspended? Of course it is','Thank you. Mind the gap'],xp:100}};
export const DAILY=[{k:'head',n:20,t:'Take off 20 heads'},{k:'ice',n:25,t:'Shatter 25 frozen zombies'},{k:'melee',n:30,t:'Put down 30 with your blade'},{k:'gun',n:35,t:'Put down 35 with a gun'},{k:'run',n:12,t:'Catch 12 runners'},{k:'brute',n:3,t:'Bring down 3 brutes'},{k:'cop',n:12,t:'Retire 12 public servants'},{k:'job',n:2,t:'Answer 2 calls for help'}];
export const dayId=(d=new Date())=>d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate();
export const daily=id=>DAILY[(id*2654435761>>>0)%DAILY.length];
const h2=(a,b,c,d)=>Math.hypot(a-c,b-d);
export class Jobs{
 // c: what the game lends us
 constructor(c){this.c=c;this.j=null;this.next=75;this.last='';
  const ring=new T.Mesh(new T.CylinderGeometry(1,1,1.1,48,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{uC:{value:new T.Color('#ffd23c')}},vertexShader:'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;uniform vec3 uC;void main(){gl_FragColor=vec4(uC*1.3,.5*pow(1.-h,2.2));}'}));ring.visible=false;ring.layers.set(1);c.scene.add(ring);this.ring=ring}
 free(){const{P,c}=this;return this.c.free()}
 // somewhere on the street the player can really walk to
 spot(lo,hi,x=this.c.P.x,z=this.c.P.z){const r=this.c.reach();for(let t=0;t<90&&r.n;t++){const[a,b]=this.c.W3.cell(r.at(Math.random()*r.n|0)),d=h2(a,b,x,z);if(d>lo&&d<hi&&!this.c.W3.inDock(a,b,8)&&!this.c.W3.solidAt(a,b))return[a,b]}return null}
 start(k){const c=this.c;k??=['rescue','hold','escort'].filter(q=>q!=this.last)[Math.random()*2|0];const s=this.spot(28,85);if(!s)return false;const j={k,x:s[0],z:s[1],t:240,st:0,n:0,xp:JOBS[k].xp};
  if(k=='escort'){let b=null,bd=1e9;for(const q of c.W3.STN){const d=h2(q.x,q.z,j.x,j.z);if(d>45&&d<bd){bd=d;b=q}}if(!b||bd>420)return this.start('rescue');j.to=b;j.t=360}
  if(k=='rescue')j.n=7;if(k=='hold')j.n=35;if(k!='hold'){j.sv={x:j.x,z:j.z,yaw:Math.random()*6,ph:0,v:0,hp:100,id:900001+(Math.random()*400|0)*2,t:0,say:3}}
  this.j=j;this.last=k;c.toast(JOBS[k].go,3800);c.snd('pick');return true}
 end(win){const j=this.j,c=this.c;if(!j)return;this.ring.visible=false;this.next=win?70+Math.random()*50:55;this.j=null;const s=j.sv;if(win){c.gain(Math.round(j.xp*(1+.12*c.pl())));c.snd('level');c.toast(j.k=='hold'?'The block is yours':'They made it. Nice work',3200);c.drop(c.P.x+1.2,c.P.z);c.drop(c.P.x-1.2,c.P.z);c.did('job');if(s){const w=JOBS[j.k].win;c.float(s.x,s.z,w[Math.random()*w.length|0])}}
  if(s?.rig){const r=s.rig;if(win)this.bye={r,s,t:2.6};else{if(r.stick)r.stick.visible=true;c.pool.put(r)}}}
 goal(){const j=this.j;if(!j)return null;return j.k=='escort'&&j.st?{x:j.to.x,z:j.to.z,n:j.to.n,c:'#ffd23c',job:1}:{x:j.x,z:j.z,n:JOBS[j.k].t,c:'#ffd23c',job:1}}
 text(){const j=this.j;return j&&(j.k=='escort'?j.st?JOBS.escort.o(j.to.n+' station'):JOBS.escort.t:j.k=='hold'?j.st?JOBS.hold.o(Math.ceil(j.n)):JOBS.hold.t:j.st?JOBS.rescue.o(j.n):JOBS.rescue.t)}
 // someone put down a zombie at x,z
 kill(x,z){const j=this.j;if(j?.k=='rescue'&&j.st&&h2(x,z,j.x,j.z)<26&&--j.n<=0)this.end(true)}
 wave(n,r0=9,r1=20){this.c.wave(this.j.x,this.j.z,n,r0,r1)}
 update(dt){const c=this.c,P=c.P;if(this.bye&&(this.bye.t-=dt)<=0){const r=this.bye.r;this.bye=null;if(r.stick)r.stick.visible=true;c.pool.put(r)}
  if(this.j?!c.alive()||c.W3.placeAt(P.x,P.z)!=c.W3.placeAt(this.j.x,this.j.z):!c.free()){if(this.j)this.end(false);this.next=Math.max(this.next,25);return}
  if(!this.j){if((this.next-=dt)<=0){this.next=12;this.start()}return}
  const j=this.j,s=j.sv,d=h2(P.x,P.z,j.x,j.z);if((j.t-=dt)<=0){c.toast(s?'You were too late':'The block is lost',2800);this.end(false);return}
  if(!j.st&&d<(j.k=='rescue'?30:j.k=='hold'?9:3.4)){j.st=1;if(j.k=='rescue'){this.wave(7,3,13);c.toast('Clear them out!',2200)}if(j.k=='hold'){this.wave(4);j.w=7;c.toast('Hold it!',2200)}if(j.k=='escort')c.toast(`Take them to ${j.to.n} station`,3400)}
  if(j.k=='hold'){this.ring.visible=true;this.ring.position.set(j.x,.55+c.W3.gy(j.x,j.z),j.z);this.ring.scale.set(9,1,9);const inn=d<9;this.ring.material.uniforms.uC.value.set(inn?'#7dffa0':'#ffd23c');if(j.st){if(inn)j.n-=dt;if((j.w-=dt)<0){j.w=7;this.wave(inn?4:2)}if(j.n<=0){this.end(true);return}}}
  // the dead wander: if a rescue runs dry, more of them come
  if(j.k=='rescue'&&j.st&&(j.w=(j.w??16)-dt)<0){j.w=14;this.wave(Math.min(4,j.n),6,16)}
  if(!s)return;
  if(j.k=='escort'&&j.st){const dx=P.x-s.x,dz=P.z-s.z,l=Math.hypot(dx,dz)||1,go=l>2.6?Math.min(5.6,(l-2)*1.8):0;s.v+=(go-s.v)*Math.min(1,dt*6);const q={x:s.x+dx/l*s.v*dt,z:s.z+dz/l*s.v*dt};c.W3.collide(q,.35);if(l>7&&h2(q.x,q.z,s.x,s.z)<s.v*dt*.35)s.stk=(s.stk||0)+dt;else s.stk=0;
   // lost behind something: they catch up while nobody is looking
   if(l>38||s.stk>2.5&&!c.sees(s.x,s.z)){const a=P.yaw+(Math.random()-.5);const nx=P.x+Math.sin(a)*4,nz=P.z+Math.cos(a)*4;if(!c.W3.solidAt(nx,nz)&&c.W3.inLand(nx,nz)){q.x=nx;q.z=nz;s.stk=0}}s.x=q.x;s.z=q.z;if(s.v>.3)s.yaw+=(((Math.atan2(-dx,-dz)-s.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI)*Math.min(1,dt*8);j.x=s.x;j.z=s.z;
   if((j.w=(j.w??12)-dt)<0){j.w=16+Math.random()*8;c.wave(P.x,P.z,3,13,24)}
   if(h2(s.x,s.z,j.to.x,j.to.z)<11){this.end(true);return}}
  else s.yaw+=dt*.6*Math.sin(j.t*.7);
  let near=0;for(const z of c.Zs.values())if(z.aw&&z.type<3&&!z.pal&&!(z.fz>0)&&h2(z.x,z.z,s.x,s.z)<1.6)near++;if(j.st&&near){s.hp-=dt*(j.k=='rescue'?2.2:6)*Math.min(3,near);if(s.hp<=0){c.fx.spark(s.x,1.1,s.z,20,'#8a1408',4,.6);c.snd('gore',s.x,s.z);c.toast('They did not make it',2800);this.end(false);return}}else s.hp=Math.min(100,s.hp+dt*4);s.near=near;
  if((s.say-=dt)<0&&h2(P.x,P.z,s.x,s.z)<26){s.say=near?3.2:7+Math.random()*5;const L=JOBS[j.k].say;c.float(s.x,s.z,near?'Get it off me!':L[Math.random()*L.length|0])}}
 // draw whoever we are looking after
 draw(dt,t,ipose,ease){for(const s of[this.j?.sv,this.bye?.s]){if(!s)continue;if(!s.rig){if(!this.j)continue;if(h2(s.x,s.z,this.c.P.x,this.c.P.z)>70)continue;s.rig=this.c.pool.get({id:s.id,type:4,f:9});if(!s.rig)continue;if(s.rig.stick)s.rig.stick.visible=false}
   const r=s.rig,B=r.B,W=this.c.W3;s.ph+=dt*(1.5+s.v*(s.v>2?1.7:3.8));r.root.visible=true;r.root.position.set(s.x,W.gy(s.x,s.z)-.01,s.z);r.root.rotation.y=s.yaw;r.root.scale.setScalar(1);ipose(r,{id:s.id,ph:s.ph,v:s.v,die:0},t);const w=Math.min(1,s.v/1.2),a=Math.sin(s.ph)*.55*w,sc=s.near?1:0,sh=Math.sin(t*19)*.03*(1-w);
   B.shL.rotation.set(-a+(1-w)*(.75+1.1*sc),0,(1-w)*(.38+.1*sc)+sh);B.shR.rotation.set(a+(1-w)*(.75+1.1*sc),0,-(1-w)*(.38+.1*sc)+sh);B.elL.rotation.set(.5+(1-w)*1.35,0,0);B.elR.rotation.set(.5+(1-w)*1.35,0,0);if(this.bye?.s==s){B.shR.rotation.set(2.7,0,.2+.35*Math.sin(t*11));B.elR.rotation.set(.3,0,0)}else if(w<.5){B.spine.rotation.x-=.22;B.head.rotation.y=.7*Math.sin(t*1.7+s.id)}
   ease(r,1-Math.exp(-18*dt),{mo:0,v:s.v})}}}
