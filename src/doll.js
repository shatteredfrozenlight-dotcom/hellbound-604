// Dead weight. When a zombie dies its joints become fourteen loose points tied together with bones: they fall, fold, slide off curbs and
// drape over cars, thrown by whatever killed them. A body goes to sleep once it settles, and then costs nothing.
import * as T from 'three';
import {nearB,obb,gy} from './world.js';
import {Limp} from './gait.js';
const N=0,H=1,SL=2,SR=3,EL=4,ER=5,WL=6,WR=7,TL=8,TR=9,KL=10,KR=11,AL=12,AR=13,NP=14,DT=1/60;
const BN=['head',null,'shL','shR','elL','elR','hL','hR','thL','thR','knL','knR','ftL','ftR'],RAD=[.11,.10,.11,.11,.06,.06,.05,.05,.12,.12,.07,.07,.075,.075];
// a, b, shortest, longest (as a share of the real distance)
const TIE=[[N,H,1,1],[SL,SR,1,1],[N,SL,1,1],[N,SR,1,1],[TL,TR,1,1],[SL,EL,1,1],[SR,ER,1,1],[EL,WL,1,1],[ER,WR,1,1],[TL,KL,1,1],[TR,KR,1,1],[KL,AL,1,1],[KR,AR,1,1],
 [SL,TL,.80,1.02],[SR,TR,.80,1.02],[SL,TR,.80,1.03],[SR,TL,.80,1.03],[H,SL,.78,1.12],[H,SR,.78,1.12],[TL,AL,.42,1],[TR,AR,.42,1],[SL,WL,.34,1],[SR,WR,.34,1],[KL,KR,.7,9],[AL,AR,.6,9],[H,TL,.62,9],[H,TR,.62,9]];
const BEND=[['thL'],['thR'],['shL'],['shR']],v=()=>new T.Vector3(),a=v(),b=v(),c=v(),d=v(),X=v(),Y=v(),Z=v(),M=new T.Matrix4(),UP=new T.Vector3(0,1,0),DN=new T.Vector3(0,-1,0),q=()=>new T.Quaternion(),qr=q(),qp=q(),qc=q(),qs=q(),qi=q(),qt=q(),R=Math.random;
export class Doll{
 // how: 0 body, 1 head, 2-3 arm, 4-5 leg, 6 blown apart. p: how hard, m: with a blade. (dx,dz) is the way the blow was going
 constructor(rig,z,how,p,m,dx,dz,s){this.r=rig;const B=rig.B,o=rig.root;o.updateMatrixWorld(true);this.o=o.position.clone();this.o.y=gy(z.x,z.z);this.q0=o.quaternion.clone().invert();this.s=o.scale.clone();this.P=[];this.L=[];this.t=0;this.acc=0;this.still=0;this.near=null;
  const rest=n=>{const r=v();for(let j=B[n];j&&j!==o;j=j.parent)r.add(j===B.hips?a.set(0,0,0):j.position);return r.multiply(this.s)},RS=BN.map(n=>n&&rest(n));RS[H]=RS[N].clone().add(a.set(0,.2*s,0));
  for(let i=0;i<NP;i++){const w=v();if(i==H){B.head.localToWorld(w.set(0,.2,0))}else B[BN[i]].getWorldPosition(w);this.P.push(w)}
  for(const[i,j,lo,hi]of TIE){const l=RS[i].distanceTo(RS[j]);this.L.push([i,j,l*lo,l*hi])}
  this.rad=RAD.map(r=>r*s);const f=v().set(-Math.sin(z.yaw),0,-Math.cos(z.yaw)).multiplyScalar(Math.min(3.5,z.gv||0)),V=this.P.map(()=>f.clone()),add=(I,x,y,w)=>I.forEach(i=>{V[i].x+=x;V[i].y+=y;V[i].z+=w}),all=[...Array(NP).keys()],top=[N,H,SL,SR],sd=R()<.5?-1:1,k=1/Math.max(1,s*.95),blast=!m&&p>2;p=Math.min(p,14);
  add(all,dx*p*.16*k,0,dz*p*.16*k);
  if(how==6||blast){const u=(how==6?4.4:3.4)*k;add(all,dx*u,1.5*k,dz*u);add(top,dx*2.6*k,.9*k,dz*2.6*k);add([sd>0?SL:SR],-dx*2,0,-dz*2)}
  else if(how==1){add([H],dx*6*k,.8,dz*6*k);add([N,SL,SR],dx*3*k,.2,dz*3*k);add([KL,KR],-dx*.9,0,-dz*.9)}
  else if(how>3){const l=how==4;add(l?[KL,AL]:[KR,AR],dx*4.6*k,.7,dz*4.6*k);add(top,-dx*.8,0,-dz*.8)}
  else if(how>1)add(how==2?[SL,EL]:[SR,ER],dx*5.2*k,.3,dz*5.2*k);
  else add(top,dx*2.1*k,0,dz*2.1*k);
  if(m){const u=(1.4+p*.16)*k;add([SL,EL,WL],-dz*u*sd+dx*u,.5,dx*u*sd+dz*u);add([SR,ER,WR],dz*u*sd*.4+dx*u,.3,-dx*u*sd*.4+dz*u);add([N,H],dx*u,.2,dz*u)}
  // a plain shot takes the strings away: straight down to the knees first, then over
  this.up=how==0&&!m&&!blast&&R()<.55?.34:0;for(const w of V){w.x+=(R()-.5)*.5;w.z+=(R()-.5)*.5}
  this.O=this.P.map((w,i)=>w.clone().addScaledVector(V[i],-DT))}
 step(g){const P=this.P,O=this.O,near=this.near=nearB((P[TL].x+P[TR].x)/2,(P[TL].z+P[TR].z)/2);let mx=0,my=0,mz=0;for(let i=0;i<NP;i++){mx+=P[i].x-O[i].x;my+=P[i].y-O[i].y;mz+=P[i].z-O[i].z}mx/=NP;my/=NP;mz/=NP;
  for(let i=0;i<NP;i++){const p=P[i],o=O[i];let x=p.x-o.x,y=p.y-o.y,z=p.z-o.z;x+=(mx-x)*.035;y+=(my-y)*.035;z+=(mz-z)*.035;const l=Math.hypot(x,y,z),k=l>.22?.22/l:.996;o.copy(p);p.x+=x*k;p.y+=y*k-g*DT*DT;p.z+=z*k}
  if(this.t<this.up){const u=g*DT*DT*1.25*(1-this.t/this.up*.5);for(const i of[N,H,SL,SR])P[i].y+=u}
  for(let n=0;n<7;n++){for(const[i,j,lo,hi]of this.L){const p=P[i],r=P[j],x=r.x-p.x,y=r.y-p.y,z=r.z-p.z,l=Math.hypot(x,y,z)||1e-4,w=l<lo?lo:l>hi?hi:0;if(!w)continue;const k=(l-w)/l*.5;p.x+=x*k;p.y+=y*k;p.z+=z*k;r.x-=x*k;r.y-=y*k;r.z-=z*k}
   if(n%3==0){// knees fold back, elbows fold forward
    this.frame(TL,TR,X,Y,Z);this.hinge(TL,KL,AL,-1);this.hinge(TR,KR,AR,-1);this.frame(SL,SR,X,Y,Z);this.hinge(SL,EL,WL,1);this.hinge(SR,ER,WR,1)}
   for(let i=0;i<NP;i++)this.solid(P[i],O[i],this.rad[i],near,n==6)}}
 frame(l,r,x,y,z){const P=this.P;x.subVectors(P[r],P[l]).normalize();y.addVectors(P[SL],P[SR]).sub(P[TL]).sub(P[TR]).normalize();z.crossVectors(x,y).normalize();y.crossVectors(z,x)}
 hinge(i,j,k,sg){const P=this.P,p=P[j];const w=((p.x-(P[i].x+P[k].x)/2)*Z.x+(p.y-(P[i].y+P[k].y)/2)*Z.y+(p.z-(P[i].z+P[k].z)/2)*Z.z)*sg;if(w<.012){const u=(.012-w)*.45*sg;p.addScaledVector(Z,u);P[i].addScaledVector(Z,-u*.3);P[k].addScaledVector(Z,-u*.3)}}
 solid(p,o,r,near,last){for(const e of near){if(p.y-r>=e.h)continue;obb(e);const x=p.x-e.x,z=p.z-e.z,lx=x*e.c-z*e.s,lz=x*e.s+z*e.c,px=e.hx+r-Math.abs(lx),pz=e.hz+r-Math.abs(lz);if(px<=0||pz<=0)continue;const py=e.h<2.4?e.h+r-p.y:9;
   if(py<px&&py<pz){p.y+=py;if(last){o.x+=(p.x-o.x)*.22;o.z+=(p.z-o.z)*.22;o.y=p.y-Math.max(-.004,(p.y-o.y)*.1)}}else{let nx=lx,nz=lz;if(px<pz)nx+=lx<0?-px:px;else nz+=lz<0?-pz:pz;p.x=e.x+nx*e.c+nz*e.s;p.z=e.z-nx*e.s+nz*e.c}}
  const g=gy(p.x,p.z)+r;if(p.y<g){if(g-p.y>.09&&o.y-r<g-r-.03&&p.y>g-.16){/* a curb: ride up it over a few steps */p.y+=(g-p.y)*.5}else p.y=g;if(last){o.x+=(p.x-o.x)*.42;o.z+=(p.z-o.z)*.42;if(o.y>p.y)o.y=p.y+(o.y-p.y)*.18}}}
 update(dt,moon){if(this.still>.45)return false;this.acc=Math.min(this.acc+dt,DT*4);while(this.acc>=DT){this.acc-=DT;this.t+=DT;this.step(moon?2.2:11.5);let e=0;for(let i=0;i<NP;i++)e=Math.max(e,this.P[i].distanceToSquared(this.O[i]));if(!this.hitd){const c=(this.P[SL].y+this.P[SR].y)/2,v=(this.O[SL].y+this.O[SR].y)/2-c;if(c-this.o.y<.34*this.s.y){this.hitd=1;this.thud=1.5+this.fast*60}else this.fast=Math.max(v,(this.fast||0)*.9)}this.still=e<(this.t>2?4e-5:9e-6)&&this.t>.5?this.still+DT:this.t>6?1:0}return true}
 // put the skeleton where the points are. A limb is turned by the plane it bends in, and while it is almost straight by the plane it bent in last:
 // working it out from its direction alone lets a tumbling arm flip right round between two frames
 pose(){const P=this.P,B=this.r.B,loc=(n,w,par)=>B[n].quaternion.copy(qi.copy(par).invert().multiply(w));
  this.frame(TL,TR,X,Y,Z);qp.setFromRotationMatrix(M.makeBasis(X,Y,Z));a.addVectors(P[TL],P[TR]).multiplyScalar(.5).addScaledVector(Y,.05*this.s.y).sub(this.o).applyQuaternion(this.q0).divide(this.s);B.hips.position.copy(a);
  if(!this.s0){const h=this.r.pb;this.s0=h?h.slice():[];this.b0=this.t}const J=this.J??=BEND.map(([s])=>v().set(1,0,0).applyQuaternion(B[s].getWorldQuaternion(qt)).normalize());
  this.frame(SL,SR,b,c,d);qc.setFromRotationMatrix(M.makeBasis(b,c,d));qs.copy(qp).slerp(qc,.5);B.hips.quaternion.copy(qt.copy(this.q0).multiply(qp));loc('spine',qs,qp);loc('chest',qc,qs);
  const aim=(n,par,i,j,rest,out)=>{a.subVectors(P[j],P[i]).applyQuaternion(qi.copy(par).invert()).normalize();B[n].quaternion.setFromUnitVectors(rest,a);out.copy(par).multiply(B[n].quaternion)};
  aim('head',qc,N,H,UP,qt);if(B.hair&&!this.r.root.userData.nohair)(this.r.lh??=new Limp(B.hair,this.r.root,1)).update(1/60);
  const w1=(i,par,sh,el,p0,p1,p2,sg)=>{b.subVectors(P[p1],P[p0]).normalize();c.subVectors(P[p2],P[p1]).normalize();const x=J[i];x.addScaledVector(b,-x.dot(b));if(x.lengthSq()<1e-3)x.set(1,0,0).applyQuaternion(par).addScaledVector(b,-b.dot(x));x.normalize();d.crossVectors(b,c);const l=d.length();if(l>.08){d.multiplyScalar(sg/l);const w=Math.atan2(a.crossVectors(x,d).dot(b),x.dot(d)),m=.16*Math.min(1,l*1.6);x.applyAxisAngle(b,Math.max(-m,Math.min(m,w)))}x.normalize();
   c.copy(b).negate();d.crossVectors(x,c);qr.setFromRotationMatrix(M.makeBasis(x,c,d));B[sh].quaternion.copy(qi.copy(par).invert()).multiply(qr);b.subVectors(P[p2],P[p1]).applyQuaternion(qi.copy(qr).invert()).normalize();B[el].quaternion.setFromUnitVectors(DN,b)};
  for(const[s,t,k,f,p,w,e,h]of[['L',TL,KL,AL,qp,SL,EL,WL],['R',TR,KR,AR,qp,SR,ER,WR]]){const i=s=='L'?0:1;w1(i,p,'th'+s,'kn'+s,t,k,f,-1);B['ft'+s].rotation.set(-.45,0,0);w1(i+2,qc,'sh'+s,'el'+s,w,e,h,1);B['h'+s].rotation.set(-.2,0,0)}
  // out of whatever it was doing and into the fall, over a moment
  const u=(this.t-this.b0)/.14,h=this.s0;if(u<1&&h.length){let i=0;for(const n in B){const q=B[n].quaternion;if(n!='hips')q.slerp(qt.set(h[i],h[i+1],h[i+2],h[i+3]),(1-u)*(1-u));i+=4}}}}
