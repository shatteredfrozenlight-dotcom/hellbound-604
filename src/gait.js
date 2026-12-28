// Feet that stay where they are put. Clips and key poses say what the upper body does; this decides where each foot stands, when it lifts
// and where it comes down next, in any direction, and bends the legs to fit (two bones each, solved directly).
//   Walker  two feet with a plan: the hero, friends and the bosses
//   pin     feet that already know their gait (the dead, the living): holds a planted foot still in the world and puts it on the kerb
//   Limp    hair and anything else that hangs
// Nothing here moves a body, changes a speed or decides a hit: it only draws. No garbage per frame.
import * as T from 'three';
const PI=Math.PI,TAU=2*PI,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=x=>{x=cl(x);return x*x*(3-2*x)},ex=(k,dt)=>1-Math.exp(-k*dt);
export const wrap=a=>{a%=TAU;return a>PI?a-TAU:a<-PI?a+TAU:a};
const v3=()=>new T.Vector3(),q4=()=>new T.Quaternion(),A=v3(),D=v3(),P=v3(),F=v3(),X=v3(),Y=v3(),Z=v3(),W=v3(),U=v3(),M=new T.Matrix4(),Qt=q4(),Qk=q4(),Qf=q4(),Qi=q4(),Qa=q4(),AX=new T.Vector3(1,0,0),UP=new T.Vector3(0,1,0),AZ=new T.Vector3(0,0,1);
// ---- one leg. p: where the ankle goes, in the root's own space (model units). pole: which way the knee points. foot: how the foot is turned, or
// null to let it hang from the shin at angle `hang`. Returns how much of the leg's length was missing
export function leg(B,s,p,pole,foot,hang=0,hk=0){const H=B.hips,t=B['th'+s],k=B['kn'+s],f=B['ft'+s],l1=-k.position.y,l2=-f.position.y;A.copy(t.position).applyQuaternion(H.quaternion).add(H.position);D.subVectors(p,A);const d0=D.length(),d=cl(d0,Math.abs(l1-l2)+.12*l1,(l1+l2)*.998);D.multiplyScalar(1/(d0||1));
 P.copy(pole).addScaledVector(D,-pole.dot(D));if(P.lengthSq()<1e-4)P.set(0,0,-1).addScaledVector(D,D.z);P.normalize();const a=Math.acos(cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),c=Math.cos(a),n=Math.sin(a);
 Y.copy(D).multiplyScalar(-c).addScaledVector(P,-n);Z.copy(D).multiplyScalar(n).addScaledVector(P,-c);X.crossVectors(Y,Z);Qt.setFromRotationMatrix(M.makeBasis(X,Y,Z));
 Qk.setFromAxisAngle(AX,-Math.acos(cl((d*d-l1*l1-l2*l2)/(2*l1*l2),-1,1)));Qi.copy(H.quaternion).invert();t.quaternion.copy(Qi).multiply(Qt);k.quaternion.copy(Qk);Qt.multiply(Qk);// Qt: the shin
 if(foot){Qi.copy(Qt).invert().multiply(foot);if(hk>0)Qi.slerp(Qk.setFromAxisAngle(AX,hang),hk);
  // an ankle has a stop at each end
  const e=2*Math.acos(cl(Math.abs(Qi.w),0,1));if(e>1.15)Qi.slerp(Qk.set(0,0,0,1),1-1.15/e);f.quaternion.copy(Qi)}else f.quaternion.setFromAxisAngle(AX,hang);return Math.max(0,d0-(l1+l2)*.998)}
// where the sole is under a foot bone, measured once from the model itself: [height, heel z, ball z]
const SO=new WeakMap();
export function sole(mesh){const g=mesh.geometry;let o=SO.get(g);if(o)return o;const p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,L=mesh.skeleton.bones,b=L.findIndex(q=>q.name=='ftL'),inv=mesh.skeleton.boneInverses[b],y=[],z=[];let lo=0;
 for(let i=0;i<p.count;i++){let w=0;for(let k=0;k<4;k++)if(si.getComponent(i,k)==b)w+=sw.getComponent(i,k);if(w<.7)continue;A.fromBufferAttribute(p,i).applyMatrix4(inv);y.push(A.y);z.push(A.z);lo=Math.min(lo,A.y)}
 let z0=9,z1=-9;for(let i=0;i<y.length;i++)if(y[i]<lo+.03){z0=Math.min(z0,z[i]);z1=Math.max(z1,z[i])}if(z0>z1){z0=-.17;z1=.07}SO.set(g,o=[-lo,z1-.03,z0+.07]);return o}
// ---- cadence. For a body whose leg is one metre: at this speed, how long a full cycle takes and how much of it each foot is down
const SP=[0,1,2,3.2,4.9,7,9,14,40],TC=[1.15,1.0,.80,.68,.60,.53,.46,.40,.30],DU=[.72,.66,.60,.45,.35,.30,.26,.21,.16];
const tab=(L,v)=>{let i=0;while(i<SP.length-2&&v>SP[i+1])i++;return mix(L[i],L[i+1],cl((v-SP[i])/(SP[i+1]-SP[i])))};
const foot=()=>({x:0,y:0,z:0,yaw:0,up:0,sd:.3,on:1,fx:0,fy:0,fz:0,fw:0,fp:0,pit:0,lx:0,lz:0,ly:0,t:9,ax:0,ay:0,az:0});
export class Walker{
 // o: hip half width and how the feet stand at rest, for each foot [out to its own side, forward, turned out]; heavy: slower, harder steps
 constructor(R,o={}){this.R=R;this.B=R.B;this.o={heavy:0,lane:.075,...o};this.L=foot();this.F=foot();this.ph=0;this.go=0;this.first=1;this.vx=this.vz=0;this.ax=this.az=0;this.lx=this.lz=0;this.yr=0;this.air=0;this.land=0;this.lv=0;this.crouch=0;this.bob=0;this.home=[[.15,.14,.12],[.15,-.16,.5]];this.T=.6;this.d=.4;this.lean=0;this.roll=0;this.tw=0;this.hy=0;this.sink=0;this.big=0;this.strike=0;this.hop=0;this.mt=0;
  const s=R.mesh||null;this.s=s?sole(s):[.09,.05,-.12]}
 // the ground under a point, for a body whose floor is at y
 g(x,z){const o=this.o,y=this.fy;if(!o.gy||!this.flat)return y;const h=o.gy(x,z)+(o.lift||0);return Math.abs(h-y)<.32?h:y}
 lift(f,sd){f.on=0;f.up=0;f.sd=sd;f.fx=f.ax;f.fy=f.ay;f.fz=f.az;f.fw=f.yaw;f.fp=f.pit;f.t=0}
 // the ankle for a foot standing at f, rocked by its pitch about the heel or the ball
 stand(f,sc){const[h,he,ba]=this.s,p=f.pit,z=p>0?he:ba,c=Math.cos(p),n=Math.sin(p),az=z+h*n-z*c,ay=h*c+z*n;// the pivot stays put while the ankle turns over it
  const s=Math.sin(f.yaw),k=Math.cos(f.yaw);f.ax=f.x+az*s*sc;f.az=f.z+az*k*sc;f.ay=f.y+ay*sc}
 // dt; vx,vz: how the body really moves; yaw; air: height above the floor; vy; tw: how far the hips are turned towards the way it goes
 // mind: 0 the feet follow the plan, 1 they follow what the clip already holds
 step(dt,vx,vz,yaw,air,vy,mind=0,fine=1){const R=this.R,B=this.B,r=R.root,sc=r.scale.y,o=this.o,L0=this.L,R0=this.F,x=r.position.x,y=r.position.y,z=r.position.z,l=(-B.knL.position.y-B.ftL.position.y)*sc;
  const v=Math.hypot(vx,vz),q=v/Math.sqrt(l);if(this.first||Math.hypot(x-this.px,z-this.pz)>4){this.first=0;this.fy=y;this.flat=1;this.yaw=yaw;this.reset(x,z,yaw,l);this.hy=y;this.vx=vx;this.vz=vz}
  this.px=x;this.pz=z;const wy=wrap(yaw-this.yaw)/Math.max(dt,1e-3);this.yaw=yaw;this.yr+=(cl(wy,-9,9)-this.yr)*ex(9,dt);
  // push and brake, felt as lean
  const sn=Math.sin(yaw),cs=Math.cos(yaw),kx=(vx-this.vx)/Math.max(dt,1e-3),kz=(vz-this.vz)/Math.max(dt,1e-3);this.vx=vx;this.vz=vz;const fwd=-sn*kx-cs*kz,sid=cs*kx-sn*kz;this.ax+=(cl(fwd,-45,45)-this.ax)*ex(11,dt);this.az+=(cl(sid,-45,45)-this.az)*ex(11,dt);
  const vf=(-sn*vx-cs*vz),vs=(cs*vx-sn*vz);
  // in the air?
  const fly=air>.045;if(fly){this.big=Math.max(this.big,air);this.air=Math.min(1,this.air+dt*9);this.lv=Math.min(this.lv,vy)}else{if(this.air>.3&&this.lv<-1){this.hy=y;this.land=Math.max(this.land,cl(-this.lv/11)*(.55+.45*cl(this.big)));this.touch(x,z,yaw,l,vx,vz)}this.big=0;this.lv=0;this.air=Math.max(0,this.air-dt*14);
   // the floor may step up under him: the body rides over it, it does not jump
   const g=y;if(Math.abs(g-this.fy)>.6)this.hy=g;this.fy=g}
  const G=o.gy?o.gy(x,z)+(o.lift||0):y;this.flat=Math.abs(G-this.fy)<.06;
  this.hy=fly?mix(this.hy,y,ex(30,dt)):this.hy+(y-this.hy)*ex(12,dt);this.land*=Math.exp(-7.5*dt);
  // the plan
  const back=vf<-.35*v&&v>.3,side=v>.3?cl(Math.abs(vs)/v):0,T_=tab(TC,q)*Math.sqrt(l)*(back?.84:1)*(1-.16*side)*(1+.12*o.heavy),d=this.d=tab(DU,q);this.T=T_;const mv=v>(this.go?.22:.45);
  if(mv&&!this.go){this.go=1;// push off with the foot that is further behind
   const f=(L0.x-x)*vx+(L0.z-z)*vz<(R0.x-x)*vx+(R0.z-z)*vz;this.ph=f?d:d+.5;if(this.ph>=1)this.ph-=1;this.mt=0}
  if(!mv&&this.go)this.go=0;this.mt+=dt;if(this.go)this.ph=(this.ph+dt/T_)%1;
  const hw=B.thR.position.x*sc,lane=mix(hw,o.lane*l,cl((q-.4)/2))*(1+.35*side+.5*(back?1:0)),hyaw=yaw+this.tw,hs=Math.sin(hyaw),hc=Math.cos(hyaw),hom=this.home,ahead=d*T_*(back?.52:mix(.45,.36,cl((q-2)/3)));let late=null,bad=0;
  // standing still: which foot is worse placed for where he faces now
  if(!this.go&&!fly)for(let i=0;i<2;i++){const f=i?R0:L0,c=i?1:-1,h=hom[i];if(!f.on)continue;const e=Math.hypot(f.x-x-cs*c*h[0]*l+sn*h[1]*l,f.z-z+sn*c*h[0]*l+cs*h[1]*l)/((h[3]?.07:.13)*l)+Math.abs(wrap(f.yaw-(yaw-c*h[2])))/.45;if(e>bad){bad=e;late=f}}
  for(let i=0;i<2;i++){const f=i?R0:L0,c=i?1:-1,oth=i?L0:R0,h=hom[i];f.t+=dt;const p=(this.ph+(i?.5:0))%1;
   // where it would like to stand
   if(this.go){if(f.on){const far=Math.hypot(f.x-x-vx*.02,f.z-z-vz*.02);if(p>=d&&p<.92||far>(q>2?.86:.68)*l&&(f.x-x)*vx+(f.z-z)*vz<0&&(oth.on||q>2.5))this.lift(f,Math.max(.10,(p>=d?1-p:1-d)*T_));
     else if(far>1.25*l)this.lift(f,.12)}}
   else if(f.on&&!fly&&mind<.5&&f==late&&bad>1&&f.t>.05&&(oth.on||h[3]&&oth.up>.45))this.lift(f,h[3]||mix(.32,.17,cl(Math.abs(this.yr)/5+(bad-1)*.25))*Math.sqrt(l)*(1+.25*o.heavy));
   if(!f.on){// swinging: from where it left to where the body will be by then
    f.up=Math.min(1,f.up+dt/f.sd);const u=f.up,left=(1-u)*f.sd;let tx,tz,ty,tw;if(this.go){const s=left+ahead;tx=x+vx*s+hc*c*lane;tz=z+vz*s-hs*c*lane;tw=hyaw-c*(.10+.05*side)}else{tx=x+vx*left+cs*c*h[0]*l-sn*h[1]*l;tz=z+vz*left-sn*c*h[0]*l-cs*h[1]*l;tw=yaw-c*h[2]}
    if(u<.85||!f.lk){f.lx=tx;f.lz=tz;f.lk=u>=.85}ty=this.g(f.lx,f.lz);f.ly=ty;const run=cl((q-2.2)/2.6),s=sm(mix(mix(u,Math.sqrt(u),.25),Math.pow(u,1.12),run)),[h0]=this.s;f.x=f.lx;f.z=f.lz;f.y=ty;
    f.yaw=f.fw+wrap(tw-f.fw)*sm(u);const lf=this.go?mix(.075+.03*cl(q),.30+.10*cl((q-4.5)/5),run)*(back?.62:1)*l:.075*l+.06*Math.abs(ty-f.fy);const hp=Math.sin(PI*Math.pow(u,mix(.85,.66,run)));
    f.ax=mix(f.fx,f.lx,s);f.az=mix(f.fz,f.lz,s);f.ay=mix(f.fy,ty+h0*sc,sm(u))+lf*hp;f.pit=this.go&&!back?mix(f.fp,mix(.24,.10,run),sm(u*1.1))*(1-.0*run):mix(f.fp,back?-.22:0,sm(u));f.hang=run*sm(Math.sin(PI*cl(u*1.04))*1.5);
    if(u>=1){f.on=1;f.t=0;f.lk=0;f.hang=0;this.strike=Math.max(this.strike,cl(q/5)+.4*o.heavy);f.p0=f.pit}}
   if(f.on){f.hang=0;const u=this.go&&p<.92?cl(p/d):0,s=this.go?1:0;// land on the heel, roll over the foot, leave from the ball
    const off=this.go&&!back?-mix(.62,.95,cl((q-2)/3))*sm((u-.52)/.48):back?-.30*(1-sm(u*3)):0;const hit=Math.max(0,(f.p0||0))*Math.exp(-f.t*(this.go?26:18));const w=this.go?off+hit:hit+f.pit*0;f.pit=s?w:mix(f.pit,hit,ex(16,dt));f.y+=(this.g(f.x,f.z)-f.y)*ex(20,dt);this.stand(f,sc)}}
  this.strike*=Math.exp(-9*dt);
  // ---- the hips
  const H=B.hips,base=H.userData.y,run=cl((q-2.2)/2),wk=cl(q/1.2)*(1-run),ct=2*TAU*(this.ph-d/2);const amp=this.go?(-.028*run+.016*wk)*(1+.9*o.heavy):0;this.bob+=(amp*Math.cos(ct)-this.bob)*ex(30,dt);
  const lz=cl(this.ax*.0085,-.24,.20),lx_=cl(this.az*.006+vf*this.yr*.007,-.20,.20);this.lean+=(lz-this.lean)*ex(12,dt);this.roll+=(lx_-this.roll)*ex(9,dt);
  this.crouch=.022+.012*run+.018*wk+.21*this.land+.055*cl(Math.abs(this.ax)/40)+.02*o.heavy;
  return this}
 // forget the past: both feet under the body
 reset(x,z,yaw,l){const s=Math.sin(yaw),c=Math.cos(yaw);for(let i=0;i<2;i++){const f=i?this.F:this.L,k=i?1:-1,h=this.home[i];f.x=x+c*k*h[0]*l-s*h[1]*l;f.z=z-s*k*h[0]*l-c*h[1]*l;f.y=this.fy;f.yaw=yaw-k*h[2];f.on=1;f.pit=0;f.t=9;f.lk=0;this.stand(f,this.R.root.scale.y)}}
 // back on the ground: both feet come down where they are, one a little ahead
 touch(x,z,yaw,l,vx,vz){for(const f of[this.L,this.F]){f.on=1;f.t=0;f.lk=0;f.x=f.ax;f.z=f.az;f.y=this.g(f.x,f.z);f.pit=0;f.p0=-.2}const f=(this.L.x-x)*vx+(this.L.z-z)*vz>(this.F.x-x)*vx+(this.F.z-z)*vz;this.ph=f?.02:.52}
 // hold: where the clip has the ankles counts this much (0..1); clipY: how far the clip lowers the hips
 solve(dt,hold=0,clipY=0,vy=0,free=0){const R=this.R,B=this.B,r=R.root,sc=r.scale.y,H=B.hips,yaw=this.yaw,sn=Math.sin(yaw),cs=Math.cos(yaw),x=r.position.x,y=r.position.y,z=r.position.z,l=(-B.knL.position.y-B.ftL.position.y),a=sm(this.air),fr=Math.max(a,free);
  const E=this.E??=[0,1].map(()=>({p:v3(),q:q4(),c:v3(),cq:q4(),t:q4(),k:q4(),f:q4()})),ride=cl(this.hy-y,-.3,.3)/sc;
  if(hold>0)for(let i=0;i<2;i++){const s=i?'R':'L',e=E[i],t=B['th'+s],k=B['kn'+s],f=B['ft'+s];e.cq.copy(H.quaternion).multiply(t.quaternion);e.c.copy(t.position).applyQuaternion(H.quaternion).add(H.position);e.c.add(W.copy(k.position).applyQuaternion(e.cq));e.cq.multiply(k.quaternion);e.c.add(W.copy(f.position).applyQuaternion(e.cq));e.cq.multiply(f.quaternion);e.t.copy(t.quaternion);e.k.copy(k.quaternion);e.f.copy(f.quaternion)}
  // lean from the ankles: the hips go with it
  H.position.y=H.userData.y-(this.crouch-this.bob)*l*(1-a)*(1-hold)-clipY+ride*(1-a);H.position.z-=this.lean*.30*l*(1-a)*(1-hold);H.position.x+=this.roll*.34*l*(1-a)*(1-hold);
  Qi.setFromAxisAngle(AX,-this.lean*.62*(1-hold));H.quaternion.premultiply(Qi);Qi.setFromAxisAngle(AZ,-this.roll*.8*(1-hold));H.quaternion.premultiply(Qi);
  for(let i=0;i<2;i++){const f=i?this.F:this.L,e=E[i],c=i?1:-1;let dx=f.ax-x,dy=f.ay-y,dz=f.az-z;e.p.set((cs*dx-sn*dz)/sc,dy/sc,(sn*dx+cs*dz)/sc);Qf.setFromAxisAngle(UP,f.yaw-yaw);e.q.copy(Qf).multiply(Qa.setFromAxisAngle(AX,f.pit));
   if(fr>0){// off the ground: one knee drives up, the other trails; coming down, both reach for the floor
    const lead=(this.lead??=this.ph<.5?1:0)==i,up=cl(vy/6,-1,1),k=sm(.5-up*.7),run=cl(Math.hypot(this.vx,this.vz)/6);W.set(c*(.10+.03*k),mix(lead?.42:.20,lead?.15:.13,k)*l+(this.hop||0),(lead?-1:1)*mix(mix(.12,.34,run),mix(.10,.24,run),k)*l+(lead?0:.05*l));e.p.lerp(W,fr);Qf.setFromAxisAngle(AX,mix(lead?-.35:-1.05,lead?.05:-.35,k));e.q.slerp(Qf,fr)}
   if(hold>.6){f.on=1;f.t=0;f.lk=0;f.pit=0;f.hang=0;f.x=x+(cs*e.c.x+sn*e.c.z)*sc;f.z=z+(-sn*e.c.x+cs*e.c.z)*sc;f.y=this.g(f.x,f.z);W.set(0,0,-1).applyQuaternion(e.cq);if(W.x*W.x+W.z*W.z>.1)f.yaw=yaw+Math.atan2(-W.x,-W.z);this.stand(f,sc)}}
  if(!(this.air>0))this.lead=undefined;
  // never stretch: come down until both standing legs reach
  if(fr<1&&hold<1){let low=0;for(let i=0;i<2;i++){const f=i?this.F:this.L;if(!f.on&&f.up<.8)continue;const t=B[i?'thR':'thL'],e=E[i],m=(-B.knL.position.y-B.ftL.position.y)*.994;A.copy(t.position).applyQuaternion(H.quaternion).add(H.position);const h=Math.hypot(e.p.x-A.x,e.p.z-A.z),y1=e.p.y+Math.sqrt(Math.max(.02,m*m-h*h));low=Math.max(low,(A.y-y1)*(f.on?1:sm((f.up-.8)*5)))}low=Math.min(low,.45*l)*(1-fr)*(1-hold);this.sink=low>this.sink?mix(this.sink,low,ex(45,dt)):mix(this.sink,low,ex(14,dt));H.position.y-=Math.max(this.sink,low*.85)}
  for(let i=0;i<2;i++){const f=i?this.F:this.L,e=E[i],c=i?1:-1,w=f.yaw-yaw,hw=this.tw;const m=w*.55+hw*.45;F.set(-Math.sin(m)+c*.10*Math.cos(m),0,-Math.cos(m)-c*.10*Math.sin(m));leg(B,i?'R':'L',e.p,F,e.q,-.30,(f.hang||0)*(1-fr)+(fr*.35));
   if(hold>0){const s=i?'R':'L';B['th'+s].quaternion.slerp(e.t,hold);B['kn'+s].quaternion.slerp(e.k,hold);B['ft'+s].quaternion.slerp(e.f,hold)}}}
}
// legs go where the feet are, but no faster than a leg can: only felt when one move cuts into the next
export function calm(o,dt,rate){const B=o.B,m=rate*dt;let p=o.lb,i=0;const fresh=!p;if(!p)p=o.lb=[];for(const n of LEGN){const q=B[n].quaternion;if(!fresh){Qa.set(p[i],p[i+1],p[i+2],p[i+3]);const a=2*Math.acos(cl(Math.abs(q.dot(Qa)),0,1));if(a>m)q.copy(Qa.slerp(q,m/a))}p[i++]=q.x;p[i++]=q.y;p[i++]=q.z;p[i++]=q.w}}
const LEGN=['thL','knL','ftL','thR','knR','ftR'];
// where a clip has the feet right now, as places to stand: [out, forward, turned out] in leg lengths
export function clipFeet(B){const l=-B.knL.position.y-B.ftL.position.y,o=[];for(const s of['L','R']){const c=s=='L'?-1:1,t=B['th'+s],k=B['kn'+s],f=B['ft'+s];Qt.copy(B.hips.quaternion).multiply(t.quaternion);A.copy(t.position).applyQuaternion(B.hips.quaternion).add(B.hips.position);A.add(W.copy(k.position).applyQuaternion(Qt));Qt.multiply(k.quaternion);A.add(W.copy(f.position).applyQuaternion(Qt));Qt.multiply(f.quaternion);W.set(0,0,-1).applyQuaternion(Qt);const w=Math.atan2(-W.x,-W.z);o.push([A.x*c/l,-A.z/l,cl(-c*w,-.4,1.1),.15])}return o}
// no joint turns faster than a body can: whatever the poses ask for, it gets there over a few frames instead of in one
export function cap(o,dt,rate){const B=o.B;let p=o.pb,i=0;const fresh=!p;if(!p)p=o.pb=[];const m=rate*dt;for(const n in B){if(n>'fs'&&n<'fu'||n>'kn'&&n<'ko'||n>'th'&&n<'ti'||n=='hair')continue;const q=B[n].quaternion;if(!fresh){Qa.set(p[i],p[i+1],p[i+2],p[i+3]);const a=2*Math.acos(cl(Math.abs(q.dot(Qa)),0,1));if(a>m)q.copy(Qa.slerp(q,m/a))}p[i++]=q.x;p[i++]=q.y;p[i++]=q.z;p[i++]=q.w}}
// hair: it wants to hang, lags behind the head, swings past and settles
export class Limp{constructor(b,root,k=1){this.b=b;this.k=k;this.r=root;this.x=this.z=this.vx=this.vz=0;this.p=v3();this.v=v3();this.f=1}
 update(dt){const b=this.b,h=b.parent;dt=Math.min(dt,.05);if(dt<=0)return;// the head's place and turn, up the chain from the root
  A.copy(b.position);Qt.identity();for(let j=h;j&&j!==this.r;j=j.parent){A.applyQuaternion(j.quaternion).add(j.position);Qt.premultiply(j.quaternion)}A.multiply(this.r.scale).applyQuaternion(this.r.quaternion).add(this.r.position);Qt.premultiply(this.r.quaternion);
  if(this.f||A.distanceToSquared(this.p)>4){this.f=0;this.p.copy(A);this.v.set(0,0,0)}W.subVectors(A,this.p).multiplyScalar(1/dt);this.p.copy(A);D.subVectors(W,this.v).multiplyScalar(1/dt).clampLength(0,40);this.v.lerp(W,.5);
  // what pulls on it, seen from the head: gravity, the head's own push, the wind of moving
  D.multiplyScalar(-.35).addScaledVector(W,-.55);D.y-=9.8;D.applyQuaternion(Qt.invert());const gx=cl(Math.atan2(-D.z,Math.max(2.5,-D.y+3)),-.8,.8),gz=cl(Math.atan2(D.x,Math.max(2.5,-D.y+3))*.5,-.24,.24);
  for(let n=0;n<2;n++){const e=dt/2;this.vx+=((gx*this.k-this.x)*90-this.vx*9)*e;this.vz+=((gz*this.k-this.z)*90-this.vz*9)*e;this.x=cl(this.x+this.vx*e,-.9,.9);this.z=cl(this.z+this.vz*e,-.3,.3)}b.rotation.set(this.x,0,this.z)}}
// ---- feet that already know their gait. Runs last, once the pose is settled: r is a body from rig.js, z what it is doing.
// sl, sr: whether each foot should be bearing weight now (null: judge by height). settle: bring the hips down or up until the lower foot stands
const ft=()=>({on:0,x:0,z:0,w:0,ox:0,oz:0,oy:0,ow:0,p:v3(),q:q4(),k:v3(),h:0});
export function pin(r,dt,gy,sl,sr,settle,full){const o=r.root,B=r.B,H=B.hips,sc=o.scale.y,cx=o.scale.x,yaw=o.rotation.y,sn=Math.sin(yaw),cs=Math.cos(yaw),x=o.position.x,z=o.position.z,S=sole(r.mesh);let N=r.fp;if(!N)N=r.fp=[ft(),ft()];const back=N.f==null||Math.hypot(x-N.x,z-N.z)>1.5||N.t>.3;N.f=1;N.x=x;N.z=z;N.t=0;if(back){N.g=0;for(const f of N)f.on=f.ox=f.oz=f.oy=f.ow=0}
 let lo=9;for(let i=0;i<2;i++){const f=N[i],s=i?'R':'L',t=B['th'+s],k=B['kn'+s],a=B['ft'+s];Qt.copy(H.quaternion).multiply(t.quaternion);f.k.copy(t.position).applyQuaternion(H.quaternion).add(H.position);f.k.add(W.copy(k.position).applyQuaternion(Qt));Qt.multiply(k.quaternion);f.p.copy(a.position).applyQuaternion(Qt).add(f.k);f.q.copy(Qt).multiply(a.quaternion);
  let h=9;for(let j=1;j<3;j++){W.set(0,-S[0],S[j]).applyQuaternion(f.q);h=Math.min(h,W.y)}f.h=f.p.y+h;lo=Math.min(lo,f.h)}
 // hips first: nobody hovers, and nobody stands knee-deep in the road
 const g=settle?cl(-lo,-.35,.35):lo<-.012?-lo-.012:0;N.g=back?g:mix(N.g,g,ex(settle?24:40,dt));H.position.y+=N.g;if(!full){if(settle)return;N.t=1;return}
 let any=0;for(let i=0;i<2;i++){const f=N[i],px=x+cs*f.p.x*cx+sn*f.p.z*sc,pz=z-sn*f.p.x*cx+cs*f.p.z*sc,st=(i?sr:sl)??f.h-lo<.035;f.p.y+=N.g;
  if(st&&!f.on&&!(f.wait>0)){f.on=1;f.x=px+f.ox;f.z=pz+f.oz;f.w=yaw+f.ow}if(f.wait>0)f.wait-=dt;if(!st)f.on=0;
  if(f.on){f.ox=f.x-px;f.oz=f.z-pz;f.ow=wrap(f.w-yaw);if(Math.hypot(f.ox,f.oz)>.24*sc||Math.abs(f.ow)>.75){f.on=0;f.wait=.16;f.hop=1}}else{const e=Math.exp(-13*dt);f.ox*=e;f.oz*=e;f.ow*=e}
  f.hop=Math.max(0,(f.hop||0)-dt*5);const up=gy?gy(px+f.ox,pz+f.oz)-gy(x,z):0;f.oy+=(cl(up,-.2,.2)-f.oy)*ex(16,dt);if(Math.abs(f.ox)+Math.abs(f.oz)>.003||Math.abs(f.oy)>.003||Math.abs(f.ow)>.02||f.hop>0)any=1}
 if(!any)return;const drop=Math.min(0,N[0].oy,N[1].oy);H.position.y+=drop/sc*.9;
 for(let i=0;i<2;i++){const f=N[i],s=i?'R':'L',t=B['th'+s];A.copy(t.position).applyQuaternion(H.quaternion).add(H.position);const hx=f.ox,hz=f.oz;U.copy(f.p);U.x+=(cs*hx-sn*hz)/cx;U.z+=(sn*hx+cs*hz)/sc;U.y+=f.oy/sc+.05*Math.sin(PI*f.hop);
  // the knee keeps pointing the way the pose had it
  F.copy(f.k);F.y+=N.g;F.addScaledVector(A,-.5).addScaledVector(f.p,-.5);W.set(0,0,-.05).applyQuaternion(f.q);F.add(W);Qf.setFromAxisAngle(UP,f.ow).multiply(f.q);leg(B,s,U,F,Qf)}}
