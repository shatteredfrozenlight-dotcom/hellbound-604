// How his magic looks: the wind-up, the strike and what it leaves behind, for every move. Nothing here hurts anyone or takes any time away: the game
// decides what happens and when, and calls in. Light comes from one lamp that is always in the scene, moved to whatever strikes last; on Best the
// light pass in gfx.js adds more of its own.
import * as T from 'three';
import {FINE} from './gfx.js';
const PI=Math.PI,rand=(a,b)=>a+Math.random()*(b-a),hyp=Math.hypot,cl=v=>Math.max(0,Math.min(1,v));
export class Cold{
 // c: what it may use of the game. patch(x,z,R,seconds) lays frost on the street and hands it back, so that it can be moved
 constructor(c){this.c=c;c.fx.eye=c.cam.position;this.q=[];this.P=null;this.lamp={x:0,y:0,z:0,k:0,t:9,d:1,c:new T.Color()};this.iced=new Map();this.mst=0;this.lvl=0;this.up=0;this.pt=[]}
 get rich(){return FINE.value>1}
 later(t,f){const fx=this.c.fx,e=fx.el;if(this.q.length<60)this.q.push({t,f:()=>{const w=fx.el;fx.el=e;f();fx.el=w}})}
 // light on the street and the walls: k how strong, d how long it takes to die
 pulse(x,y,z,col,k=60,d=.5){const l=this.lamp;if(k<l.k*(1-l.t/l.d)*.8)return;l.x=x;l.y=y;l.z=z;l.k=k;l.d=d;l.t=0;l.c.set(col);this.c.X.lux?.glow(x,y+.4,z,col,k/45,8+k/14,d*1.3)}
 frost(x,z,R,dur=1.4){const p=this.c.patch(x,z,R,dur);return p}
 // snow thrown up with it: fine, slow, everywhere
 snow(x,y,z,col,n,s,vx=0,vy=.4,vz=0){this.c.motes.add(x,y,z,col,this.rich?n*2:n,s,vx,vy,vz)}
 // ---------- the blade. kind as in data.js CHAIN: slash, backhand, heavy, rising cut, whirl, finisher
 swing(kind,x,y,z,dx,dz,col,mine){
  if(this.c.fx.el){const e=this.c.earth;if(kind==4)e?.whirl(x,y+.4,z,2.6,26,col);else for(let i=0;i<(kind==5?22:7);i++){const t=rand(1.2,kind==5?9:3.6),s=rand(-1,1);e?.leaf(x+dx*t-dz*s,y+rand(.5,1.7),z+dz*t+dx*s,dx*rand(2,7),rand(.2,2.4),dz*rand(2,7))}}
  const{mist,gY}=this.c,g=gY(x,z),f=mine&&!this.c.tp()?1.6:0;
  if(kind<2){const s=kind?-1:1;for(let i=-1;i<2;i++)mist.puff(x+dx*2.3-dz*i*1.1*s,y+1+i*.3,z+dz*2.3+dx*i*1.1*s,col,1,.2,.55,.8,.30,dx*4,.1,dz*4);this.pulse(x+dx*2,y+1.3,z+dz*2,col,16,.30)}
  else if(kind<4){for(let i=0;i<6;i++)mist.puff(x+dx*(1.6+i*1.1),g+.3,z+dz*(1.6+i*1.1),col,1,.3,.7,1.1,.34,dx,1.1,dz);this.pulse(x+dx*3.5,g+1,z+dz*3.5,col,26,.40);this.frost(x+dx*4.5,z+dz*4.5,2.4,.8)}
  else if(kind==4){mist.roll(x,g+.35,z,col,1.4,14,4.5,.85,1.2,.34);this.pulse(x,g+1.2,z,col,40,.45);this.frost(x,z,4.2,.9);this.snow(x,y+1,z,col,14,3,0,.6,0)}
  else{for(let i=0;i<12;i++)mist.puff(x+dx*(1.5+f+i*.85),g+.35,z+dz*(1.5+f+i*.85),col,1,.45,1.0,1.7,.42,dx*1.2,.7,dz*1.2);mist.roll(x+dx*2.6,g+.3,z+dz*2.6,col,.8,10,4.5,.9,1.4,.34);
   this.pulse(x+dx*3.6,g+1.6,z+dz*3.6,col,95,.75);this.frost(x+dx*3.2,z+dz*3.2,3.2,2);this.frost(x+dx*8,z+dz*8,2.8,1.6);this.later(.12,()=>this.pulse(x+dx*8,g+1.3,z+dz*8,col,70,.6))}}
 // ---------- the abilities
 cast(k,x,z,a,col,mine){
  if(this.c.fx.el)this.grow(k,x,z,a,col);
  const{fx,mist,force,gY,X}=this.c,dx=-Math.sin(a),dz=-Math.cos(a),g=gY(x,z);
  if(k=='claw'){// it rears up out of the cold, rakes the street open, and the street stays white
   mist.roll(x+dx*3,g+.4,z+dz*3,col,1.2,12,2.4,1.1,1.5,.40);this.pulse(x+dx*3,2.6,z+dz*3,col,34,.45);
   this.later(.24,()=>{fx.slash(x+dx*3.1,1.55,z+dz*3.1,a-PI/2,1,col);this.pulse(x+dx*4,1.8,z+dz*4,col,110,.7);for(const s of[-.85,0,.85])force.gouge(x+dx*1.6-dz*s,g+.05,z+dz*1.6+dx*s,a+s*.10,.52,col);this.frost(x+dx*4.6,z+dz*4.6,4.6,2.4);
    for(let i=0;i<12;i++){const t=rand(1.5,8),s=rand(-1,1)*t*.4;mist.puff(x+dx*t-dz*s,g+.3,z+dz*t+dx*s,col,1,.3,1,1.6,.42,dx*3,.5,dz*3)}fx.shatter(x+dx*3.4,g+.1,z+dz*3.4,this.rich?20:10,.7,null,[dx*.8,dz*.8]);this.snow(x+dx*4,g+1,z+dz*4,col,18,3,dx*2,.7,dz*2)})}
  if(k=='wall'){const cx=x+dx*3,cz=z+dz*3,at=u=>[cx+u*Math.cos(a),cz-u*Math.sin(a)];this.pulse(cx,1.4,cz,col,80,.9);
   for(let i=-3;i<4;i++){const[X_,Z]=at(i*1.15);this.later(Math.abs(i)*.055,()=>{mist.puff(X_,g+.3,Z,col,2,.4,1.1,1.7,.40,-dx*1.2,.5,-dz*1.2);this.snow(X_,g+1.2,Z,col,3,1,0,1,0)})}
   // smaller ones shoulder in at the foot, on the side he stands on and the other
   for(let i=0;i<18;i++){const[X_,Z]=at(rand(-3.9,3.9)),s=i&1?1:-1,w=rand(.5,.95);fx.spike(X_+dx*w*s,Z+dz*w*s,rand(.35,1.15),8.8,.42,.14+i*.012)}
   this.later(8.35,()=>{for(let i=-2;i<3;i++){const[X_,Z]=at(i*1.5);fx.shatter(X_,g+.2,Z,this.rich?9:5,.8);mist.puff(X_,g+.4,Z,col,2,.5,1.1,1.5,.34)}})}
  if(k=='dash'){// he is gone before the frost closes behind him
   force.gouge(x+dx*.4,g+.05,z+dz*.4,a,.9,col);force.ring(x,g+.05,z,2.6,col,.8);this.pulse(x+dx*1.5,1.2,z+dz*1.5,col,70,.5);this.frost(x+dx*2.4,z+dz*2.4,2.7,1.8);
   for(let i=0;i<10;i++){const t=i*.95;this.later(i*.024,()=>{mist.puff(x+dx*t,g+.7,z+dz*t,col,2,.35,.95,1.3,.28,dx*2,.35,dz*2);this.snow(x+dx*t,g+1,z+dz*t,col,3,.9,dx*3,.3,dz*3);for(const s of[-1,1])fx.spike(x+dx*t-dz*s*rand(.75,1.15),z+dz*t+dx*s*rand(.75,1.15),rand(.35,1.05),2.1,.55)})}
   for(const[t,s]of[[.05,.5],[.12,-.5],[.19,.5]])this.later(t,()=>force.wave(x+dx*t*32,g+1.1,z+dz*t*32,a,PI/2+s,.8,4.5,col,.8));
   this.later(.24,()=>{const X_=x+dx*8,Z=z+dz*8;this.pulse(X_+dx*2.4,1.8,Z+dz*2.4,col,70,.6);force.ring(X_,g+.05,Z,3.4,col,.8);mist.roll(X_,g+.3,Z,col,.5,9,4,.9,1.2,.4);this.frost(X_,Z,2.9,1.8)})}
  if(k=='storm'){this.pulse(x+dx*3,2,z+dz*3,col,70,.7);mist.roll(x+dx*3,g+.4,z+dz*3,col,2.6,14,-3,1.2,1.4,.4)}
  if(k=='spears'){this.pulse(x+dx*.6,2.3,z+dz*.6,col,38,.55);for(let i=-2;i<3;i++){const s=i*.55;mist.puff(x-dz*s,g+2.2,z+dx*s,col,1,.1,.5,.8,.34,0,.2,0);this.snow(x-dz*s,g+2.2,z+dx*s,col,4,.4)}}
  if(k=='slam'){this.pulse(x+dx*3,2.6,z+dz*3,col,150,1);mist.roll(x,g+.4,z,col,1,22,7,1.3,1.9,.46);mist.puff(x,g+.6,z,col,6,1.2,1.4,1.8,.36,0,1.2,0);this.frost(x,z,7,2.6);for(let i=0;i<5;i++)force.gouge(x,g+.05,z,a+i*1.2566+rand(-.2,.2),.55,col);this.snow(x,g+1,z,col,30,5,0,1.2,0)}
  if(k=='ult'){// the breath before: everything is drawn in towards him
   for(let i=0;i<7;i++)this.later(i*.09,()=>{mist.roll(x,g+.5,z,col,5.2-i*.5,this.rich?9:5,-5.5,1,.75,.34)});this.pulse(x,2.6,z,col,46,.8);
   this.later(.76,()=>{this.pulse(x,2.2,z,col,190,1.5);force.ring(x,g+.05,z,15,col,1.1);force.ring(x,g+1.3,z,11,col,.7);mist.roll(x,g+.6,z,col,2,30,12,1.6,2,.5);this.snow(x,2,z,col,50,8,0,1.4,0)})}}
 // what the earth adds of its own: the wind goes round, and it carries leaves
 grow(k,x,z,a,col){const e=this.c.earth,g=this.c.gY(x,z),dx=-Math.sin(a),dz=-Math.cos(a);if(!e)return;if(k=='ult'){for(let i=0;i<4;i++)this.later(i*.18,()=>e.whirl(x,g+.2,z,5.4-i*1.1,24,col,2.6));this.later(.80,()=>{for(let i=0;i<3;i++)e.whirl(x,g+.2,z,4+i*3.6,38,col,2)})}
  else if(k=='dash')for(let i=0;i<5;i++)this.later(i*.045,()=>e.whirl(x+dx*i*2,g+.3,z+dz*i*2,.9,7,col));else if(k=='wall')for(const s of[-2.4,0,2.4])e.whirl(x+dx*3-dz*s,g+.2,z+dz*3+dx*s,1.5,10,col);else e.whirl(x+dx*(k=='slam'?0:3),g+.2,z+dz*(k=='slam'?0:3),k=='slam'?3.6:2.4,k=='slam'?36:22,col)}
 // the bear among the frozen: one blow, and at the end the last roar that brings the rest down
 blow(x,z,dx,dz,col){const{mist,gY}=this.c,g=gY(x,z);this.pulse(x,1.5,z,col,85,.5);mist.puff(x,g+.8,z,col,5,.9,1.3,1.4,.42,dx*3,.8,dz*3);this.snow(x,g+1.2,z,col,14,2.2,dx*3,.8,dz*3)}
 last(x,z,R,col){const{mist,force,gY}=this.c,g=gY(x,z);this.pulse(x,2.4,z,col,190,1.3);force.ring(x,g+.05,z,R*.8,col,1);mist.roll(x,g+.5,z,col,1.5,26,11,1.6,2,.46);this.snow(x,2,z,col,40,7,0,1.6,0)}
 // spirit powers, by name, drawn on every phone
 power(n,x,y,z,col){
  if(this.c.fx.el&&n!='burst')this.c.earth?.whirl(x,y+this.c.gY(x,z)+.1,z,n=='heart'?4:n=='hop'?.9:2,n=='heart'?40:n=='hop'?8:20,col);
  const{mist,gY}=this.c,g=gY(x,z);if(n=='dawn'){this.pulse(x,1.8,z,col,110,.8);mist.roll(x,g+.35,z,col,.8,12,3.6,.9,1.5,.4);this.frost(x,z,3,1.6)}
  else if(n=='sky'){this.pulse(x,1.2,z,col,85,.6);mist.roll(x,g+.35,z,col,.8,12,5,1,1.4,.42);this.frost(x,z,4.2,1.4)}
  else if(n=='slam')return;else if(n=='burst'){this.pulse(x,y,z,col,60,.4);mist.puff(x,y,z,col,5,.5,1,1.1,.42)}
  else if(n=='heart'){this.pulse(x,2,z,col,170,1.1);mist.roll(x,g+.5,z,col,1.2,24,8,1.4,1.9,.46);this.frost(x,z,8,2.4)}
  else if(n=='hop')mist.roll(x,y+.1,z,col,.2,6,2.4,.6,.8,.34);else if(n=='fury'){this.pulse(x,1.6,z,col,60,.8);mist.roll(x,g+.5,z,col,1.4,10,-2,.9,1,.34)}}
 // a new level: the cold stands up round him for a moment
 level(x,z,big,col){
  this.c.fx.tint(col);if(this.c.fx.el)this.c.earth?.whirl(x,this.c.gY(x,z)+.1,z,big?2:1.3,big?34:18,col);
  const{mist,force,motes,gY}=this.c,g=gY(x,z);this.pulse(x,1.6,z,col,big?80:42,1);force.ring(x,g+.05,z,big?5:3.2,col,.8);mist.roll(x,g+.3,z,col,.9,big?12:7,1.6,.8,1.5,.32);const n=big?46:26;for(let i=0;i<n;i++){const a=i/n*12.566,r=.95-.3*i/n;motes.add(x+Math.cos(a)*r,g+.1+i/n*1.9,z+Math.sin(a)*r,col,1,.05,-Math.sin(a)*1.3,1.5,Math.cos(a)*1.3)}if(big)this.frost(x,z,3.4,1.2)}
 // ---------- every frame, before the lights are set
 tick(dt){const{P,Zs,fx,mist,X,gY,col,cam,powers,force}=this.c;for(let i=0;i<this.q.length;){const j=this.q[i];if((j.t-=dt)>0){i++;continue}this.q.splice(i,1);j.f()}
  const me=col();
  // a blizzard carries its own snow, and whitens the street under it
  for(const s of powers.st){const g=gY(s.x,s.z);if(!s.fr){s.fr=this.frost(s.x,s.z,4.4,6);s.nl=0}s.fr.x=s.x;s.fr.z=s.z;if((s.nl-=dt)<0){s.nl=.10;const n=this.rich?3:1;for(let i=0;i<n;i++){const a=rand(0,6.283),r=rand(1.2,3.9);mist.puff(s.x+Math.cos(a)*r,g+rand(.2,3.4),s.z-Math.sin(a)*r,s.c,1,.2,1.35,1.1,.25,-Math.sin(a)*6.5,.7,-Math.cos(a)*6.5)}if(s.t<5.8)this.pulse(s.x,2.2,s.z,s.c,42+14*Math.sin(s.t*9),.35)}}
  // he leaves the ground, and the bear leaves it with him
  if(P.leap&&!this.up){mist.roll(P.x,.4,P.z,me,.4,12,4,1,1.3,.42);force.ring(P.x,gY(P.x,P.z)+.05,P.z,3,me,.8);this.pulse(P.x,1,P.z,me,60,.5);this.frost(P.x,P.z,2.4,1);for(let i=0;i<9;i++){const a=i*.7;fx.spike(P.x+Math.cos(a)*1.1,P.z+Math.sin(a)*1.1,rand(.3,.8),1.2,.6,.01*i)}}
  this.up=P.leap?1:0;if(P.leap){this.snow(P.x,P.y+.7,P.z,me,Math.random()<dt*60?3:0,.9,0,-1,0);if(Math.random()<dt*40)mist.puff(P.x,P.y+.5,P.z,me,1,.3,.9,.8,.36,0,-.6,0);if(this.lamp.t>.3)this.pulse(P.x,P.y+.8,P.z,me,34,.4)}
  // what freezes solid: ice closes over its feet, and it smokes; what thaws drops its shell
  let n=0;for(const z of Zs.values()){const on=z.fz>0,was=z.icd;if(on==!!was)continue;z.icd=on;const d=hyp(z.x-cam.position.x,z.z-cam.position.z);if(d>30||n++>6)continue;const s=z.type==2?1.5:1,g=gY(z.x,z.z);if(on){const m=this.rich?5:3;for(let i=0;i<m;i++){const a=i/m*6.283+z.id;fx.spike(z.x+Math.cos(a)*.34*s,z.z+Math.sin(a)*.34*s,rand(.22,.55)*s,Math.min(z.fz,8)+.2,.5,i*.02)}mist.puff(z.x,g+.9*s,z.z,me,2,.4,.8*s,1.2,.36,0,.3,0);this.snow(z.x,g+1.1,z.z,me,4,.9)}else if(!z.die&&z.act!='die')fx.shatter(z.x,g+.5,z.z,this.rich?9:5,.45*s)}
  // in his own eyes the bear stands between him and what it hits: leave its legs as mist, so he can see past
  if(this.c.bear()){const w=P.claw>0&&!(P.cast>0)?(this.c.tp()?1.2:2.6):0,u=this.c.bear().mat.uniforms.uM;u.value+=(w-u.value)*(1-Math.exp(-dt*(w?40:6)))}}
 // the one lamp, after the game has put it at his feet
 light(dt){const l=this.lamp,L=this.c.X.ice;l.t+=dt;if(l.t>=l.d){if(this.lit){this.lit=0;L.color.set(this.c.col());L.distance=18}return}this.lit=1;const u=1-l.t/l.d;L.position.set(l.x,l.y+.9,l.z);L.color.copy(l.c);L.intensity=Math.max(L.intensity,l.k*u*u*.62);L.distance=18+l.k*.05}
 clear(){this.q.length=0;this.lamp.t=9}
}
