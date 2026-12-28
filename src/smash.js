// A city that breaks: cars that dent, burn and go up in a chain, shop windows, hydrants, power boxes, and everything loose on the pavement.
// All of it can be used against the dead. Every phone builds the same city, so a thing is known by its number. The phone that runs the dead
// decides what breaks and who it hurts, and tells the others; each phone judges its own player. Anything broken comes back once nobody is near.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {frosty} from './world.js';
import {BRK} from './city.js';
import {Boom,FLAME,JET,SMOKE,GLOW,SCORCH,WATER,LIVE,EMBER,GLASS} from './boom.js';
import {Copter} from './copter.js';
const {sin,cos,abs,max,min,hypot,floor,PI}=Math,R=Math.random,rr=(a,b)=>a+R()*(b-a),cl=(v,a=0,b=1)=>max(a,min(b,v)),r2=v=>Math.round(v*100)/100,num=v=>{v=typeof v=='object'?0:+v;return v>-1e9&&v<1e9?v:0};
const CAR=0,HYD=1,BOX=2,NEWS=3,BIN=4,CONE=5,DRUM=6,CRATE=7;
//        how much it takes, size, height; the light things fly
const K=[{hp:260},{hp:24,w:.42,d:.42,h:.85},{hp:70,w:.95,d:.62,h:1.45},{hp:16,w:.55,d:.5,h:1.15,fly:1,m:1},{hp:14,w:.6,d:.6,h:1.0,fly:1,m:.9},{hp:4,fly:1,m:.4,h:.7},{hp:34,w:.62,d:.62,h:.95},{hp:8,w:.7,d:.55,h:.55,fly:1,m:.7}];
const TINT=[0,['#b3261c','#c9a227','#b3261c'],['#4d6152','#5b6266'],['#c8322c','#24508a','#d8b02a','#3f7a4a'],['#3a4144','#2f4a3c'],['#e8621c'],['#8c1f18','#7a2a1a'],['#8a6a44','#7a5f42']];
const SEE=[42,58],HOLD=['dent','burn','boom','hyd','zap','fly','glass','x','heli','bolt','dark','all'];
const hash=(x,z)=>{const v=abs(sin(Math.round(x)*127.1+Math.round(z)*311.7)*43758.5453);return v-floor(v)};
// the dice the shopfront shader rolls (fh in world.js), rolled again here so that a shot knows a window from a shutter
const f=Math.fround,fr=v=>f(v-floor(v)),fh=(x,y)=>{let a=fr(f(f(x*f(.3183099))+f(.11))),b=fr(f(f(y*f(.3678794))+f(.17)));const d=f(f(a*f(b+f(19.19)))+f(b*f(a+f(19.19))));a=f(a+d);b=f(b+d);return[fr(f(f(a*b)*f(95.43))),fr(f(f(f(a+b)*a)*f(47.17)))]};
// ---- the furniture itself, one shape for each kind
function street(){const G=[],tint=(g,c,k,own=0)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3),q=new T.Color(c),b=new Float32Array(n).fill(own);for(let i=0;i<n;i++)a.set([q.r,q.g,q.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.setAttribute('kd',new T.BufferAttribute(b,1));g.deleteAttribute('uv');(G[k]??=[]).push(g)},cy=(r1,r2,h,y,s=12,x=0,z=0)=>new T.CylinderGeometry(r1,r2,h,s).translate(x,y,z),bx=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z),W='#ffffff';
 // hydrant
 tint(cy(.2,.22,.07,.035),W,HYD,1);tint(cy(.125,.145,.50,.32),W,HYD,1);tint(cy(.165,.165,.05,.57),W,HYD,1);tint(new T.SphereGeometry(.135,12,6,0,6.3,0,PI/2).translate(0,.59,0),'#dfe3e2',HYD);tint(cy(.045,.055,.08,.75,6),'#dfe3e2',HYD);for(const s of[-1,1])tint(cy(.07,.07,.12,0,10).rotateZ(PI/2).translate(s*.17,.42,0),'#dfe3e2',HYD);tint(cy(.09,.09,.13,0,10).rotateX(PI/2).translate(0,.40,.17),'#dfe3e2',HYD);
 // power box: doors, vents, a warning plate, a hum you can almost see
 tint(bx(1.05,.10,.72,0,.05,0),'#8f8e88',BOX);tint(bx(.92,1.22,.58,0,.71,0),W,BOX,1);tint(bx(1.0,.07,.66,0,1.35,0),W,BOX,1);for(const s of[-1,1]){tint(bx(.42,1.04,.02,s*.222,.70,.295),W,BOX,1);for(let i=0;i<4;i++)tint(bx(.28,.018,.012,s*.222,.98+i*.045,.31),'#15181a',BOX);tint(bx(.028,.15,.03,s*.04,.68,.312),'#c9ced2',BOX)}{const g=new T.CircleGeometry(.12,3);g.rotateZ(PI/2);tint(g.translate(-.222,.72,.309),'#f2c21a',BOX);tint(bx(.018,.075,.004,-.222,.735,.311),'#111111',BOX)}
 // news box
 tint(bx(.46,.66,.42,0,.76,0),W,NEWS,1);tint(bx(.36,.32,.01,0,.86,.213),'#0c1014',NEWS);tint(bx(.30,.24,.006,0,.85,.216),'#b9b4a4',NEWS);tint(bx(.30,.05,.004,0,.94,.221),'#1c1c1e',NEWS);tint(bx(.40,.03,.05,0,.66,.225),'#d8dcdf',NEWS);tint(bx(.46,.10,.30,0,1.13,-.05),W,NEWS,1);for(const s of[-1,1])tint(bx(.05,.43,.36,s*.19,.215,0),'#2a2d30',NEWS);
 // litter bin
 tint(cy(.27,.22,.82,.45,12),W,BIN,1);tint(cy(.29,.29,.06,.88,12),'#1c2022',BIN);tint(new T.CylinderGeometry(.19,.29,.13,12,1,true).translate(0,.97,0),'#1c2022',BIN);tint(cy(.2,.2,.01,.90,10),'#060606',BIN);for(let i=0;i<10;i++){const a=i*.6283;tint(bx(.025,.7,.02,0,0,0).rotateY(-a+PI/2).translate(cos(a)*.262,.46,sin(a)*.262),'#565f62',BIN)}
 // cone
 tint(bx(.44,.04,.44,0,.02,0),'#17181a',CONE);tint(cy(.035,.155,.64,.36,12),W,CONE,1);tint(cy(.078,.105,.12,.43,12),'#e9ebe6',CONE);tint(cy(.05,.069,.07,.56,12),'#e9ebe6',CONE);
 // fuel drum
 tint(cy(.29,.29,.88,.44,16),W,DRUM,1);for(const y of[.03,.31,.59,.86])tint(cy(.305,.305,.035,y,16),W,DRUM,1);tint(cy(.05,.05,.03,.895,8,.14,0),'#c9ced2',DRUM);tint(bx(.30,.24,.006,0,.45,.292),'#e8b52a',DRUM);{const g=new T.ConeGeometry(.07,.15,8);tint(g.scale(1,1,.15).translate(0,.455,.300),'#1a0d06',DRUM)}
 // crate of bottles
 tint(bx(.66,.05,.5,0,.03,0),W,CRATE,1);for(const s of[-1,1]){for(const y of[.13,.28,.43]){tint(bx(.66,.09,.03,0,y,s*.235),W,CRATE,1);tint(bx(.03,.09,.5,s*.315,y,0),W,CRATE,1)}}for(let i=0;i<8;i++)tint(cy(.045,.05,.32,.22,7,-.22+(i%4)*.147,i<4?-.11:.11),i%3?'#1f5a3a':'#6a3a16',CRATE);
 return G.map(g=>g&&mergeGeometries(g))}
export class Smash{
 // c: see main.js. it holds everything that breaks, in the same order on every phone
 constructor(c){this.c=c;const{scene,W3}=c,it=this.it=[];this.cells=new Map();this.boom=new Boom({scene,low:c.low,cam:c.cam,fx:c.fx,gY:c.gY});this.t=0;this.on=new Set();this.fly=[];this.fuse=[];this.zap=[];this.jets=[];this.panes=[];this.at=[1e9,0];this.see=0;this.scan=0;this.seen=new Set();this.tok=new Map();this.boot=[];
  this.V=new T.Vector3();this.Q=new T.Quaternion();this.E=new T.Euler(0,0,0,'YXZ');this.S=new T.Vector3();this.M=new T.Matrix4();this.C=new T.Color();this.M0=new T.Matrix4().makeScale(0,0,0);
  const add=o=>{o.i=it.length;o.st=0;o.hp=K[o.k].hp;it.push(o);const k=floor(o.x/24)*4096+floor(o.z/24);let l=this.cells.get(k);if(!l)this.cells.set(k,l=[]);l.push(o);if(o.b)o.b.bk=o;return o},lampy=[];
  for(const k in W3.L.items)for(const q of W3.L.items[k]){if((q.t=='car'||q.t=='suv')&&q.b&&q[1]<.01&&q[5]!='#241c19')add({k:CAR,x:q[0],z:q[2],y:0,ry:q[3],q,b:q.b});else if(q.t=='lamp')lampy.push(q)}
  // along every kerb, near a lamp: always the same things in the same places
  const taken=(x,z)=>[W3.START,...W3.LABS,...W3.STN].some(s=>hypot(x-s.x,z-s.z)<6)||W3.STN.some(s=>hypot(x-s.px,z-s.pz)<4)||W3.CACHES.some(s=>hypot(x-s[0],z-s[1])<4)||W3.CITY.some(s=>hypot(x-s.gate[0],z-s.gate[1])<11)||W3.arenaAt(x,z,20)||W3.inDock(x,z,3);
  for(const l of lampy){const h=hash(l[0],l[2]),ry=l[3],tx=cos(ry),tz=-sin(ry),nx=sin(ry),nz=cos(ry),s=h*7%1<.5?-1:1,put=(k,along,inn,turn=0)=>{const x=l[0]+tx*along*s+nx*inn,z=l[2]+tz*along*s+nz*inn;if(c.gY(x,z)<.1&&k!=CONE||taken(x,z)||W3.solidAt(x,z)||[[.7,0],[-.7,0],[0,.7],[0,-.7]].some(([a,b])=>W3.solidAt(x+a,z+b)))return;const w=K[k],a=ry+PI+turn,o=add({k,x,z,y:c.gY(x,z),ry:a,b:w.w?W3.addBox(W3.mkBox(x,z,w.w,w.d,w.h,a)):null});o.c=TINT[k][floor(h*97)%TINT[k].length]};
   if(h<.15)put(HYD,1.7,.05);else if(h<.30)put(BOX,2.1,.55);else if(h<.48){put(NEWS,1.5,.25);put(NEWS,2.15,.27);if(h<.40)put(NEWS,2.8,.22)}else if(h<.62)put(BIN,1.2,.15);else if(h<.68){for(let i=0;i<3;i++)put(CONE,2+i*1.3,-1.1-.2*(i%2),i)}else if(h<.75){put(DRUM,2.4,.5);if(h<.72)put(DRUM,3.05,.62)}else if(h<.86){put(CRATE,1.6,.3,.2);put(BIN,2.5,.2)}}
  const N=this.N=c.low?46:84,m=frosty(new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.12})),fb=m.onBeforeCompile;m.customProgramCacheKey=()=>'street';m.onBeforeCompile=s=>{fb(s);s.vertexShader=s.vertexShader.replace('varying vec3 vFW;','varying vec3 vFW;attribute float kd;attribute vec3 own;').replace('#include <color_vertex>','vColor=vec4(color,1.);if(kd>.5)vColor.rgb*=own;')};
  this.ms=street().map(g=>{const n=c.low?16:26;g.setAttribute('own',new T.InstancedBufferAttribute(new Float32Array(n*3),3));const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.count=0;o.receiveShadow=true;o.castShadow=true;o.layers.set(1);scene.add(o);return o});
  // shopfronts, by where they are
  this.shop=new Map();for(const q of W3.L.shop||[]){const[x,z,nx,nz,h]=q,n=Math.ceil(h/6);let lk;for(let i=-n;i<=n;i++){const u=h*i/n,k=floor((x+nz*u)/24)*4096+floor((z-nx*u)/24);if(k==lk)continue;lk=k;(this.shop.get(k)||this.shop.set(k,[]).get(k)).push(q)}}
  this.copter=new Copter(Object.assign(Object.create(c),{boom:this.boom,blast:(...a)=>this.blast(...a)}))}
 // ---------- finding things
 near(x,z,r,f){const a=floor((x-r)/24),b=floor((x+r)/24),p=floor((z-r)/24),q=floor((z+r)/24);for(let i=a;i<=b;i++)for(let j=p;j<=q;j++){const l=this.cells.get(i*4096+j);if(l)for(const o of l)if((o.x-x)**2+(o.z-z)**2<r*r)f(o)}}
 // the pane at a spot on a wall, if there is glass there: its middle, and which way it faces
 pane(x,z,y,far=.35){if(y>2.75||y<.5)return null;const l=this.shop.get(floor(x/24)*4096+floor(z/24));if(!l)return null;let best=null;for(const[X,Z,nx,nz,h,u0,u2,sd]of l){const dx=x-X,dz=z-Z,o=abs(dx*nx+dz*nz);if(o>far)continue;const s=(dx*nz-dz*nx)/h;if(abs(s)>1)continue;const cx=u0+(s+1)/2*u2,id=floor(cx),mx=(cx-id)*5.2;if(mx<.3||mx>4.9)continue;const t=fh(f(f(id+f(sd*f(5.3)))+.5),f(f(0+f(sd*f(2.7)))+.5))[0];if(t<.40||t>=.88)continue;far=o;const m=((id+.5-u0)/u2*2-1)*h;best={x:X+nz*m,z:Z-nx*m,nx,nz,px:X+nz*s*h,pz:Z-nx*s*h,id:id+'|'+X.toFixed(1)+'|'+Z.toFixed(1)}}return best}
 // ---------- hurting things. by any phone; the one that runs the dead decides
 hit(o,d,kx=0,kz=0){if(!o||o.st>2||o.q?.dead||o.k!=CAR&&o.st)return false;const m={i:o.i,d:Math.round(d),x:r2(kx),z:r2(kz)};if(this.c.warden())this.take(m,this.c.me());else if((o.ask||0)<this.t){o.ask=this.t+.04;m.d+=o.owe||0;o.owe=0;this.c.send('bh',m)}else o.owe=(o.owe||0)+m.d;return true}
 take(m,by){const o=this.it[m.i];if(!o||o.st>2||o.q?.dead)return;const d=m.d,out=k=>this.out(k);if(o.k==CAR){if(o.st==2)return;o.hp-=d;o.by=by;if(o.hp<=0)out({k:'burn',i:o.i,t:r2(d>=300?rr(.35,1.25):rr(3.2,4.8))});else if(o.st<1&&o.hp<165)out({k:'dent',i:o.i});return}
  if(o.st)return;o.hp-=d;if(o.hp>0)return;o.by=by;out(o.k==HYD?{k:'hyd',i:o.i}:o.k==BOX?{k:'zap',i:o.i,r:this.wetAt(o.x,o.z)?6.2:3.1}:o.k==DRUM?{k:'burn',i:o.i,t:.12}:{k:'fly',i:o.i,x:m.x,z:m.z})}
 out(d){this.apply(d,1);if(this.c.link())this.c.send('bk',d)}
 // a round went into something solid
 bullet(p,dx,dz,d){const W3=this.c.W3;for(const b of W3.nearB(p.x,p.z))if(b.bk&&p.y<b.h+.1){const X=p.x-b.x,Z=p.z-b.z;if(abs(X*b.c-Z*b.s)<b.hx+.12&&abs(X*b.s+Z*b.c)<b.hz+.12){const o=b.bk;if(o.k==CAR&&R()<.5)this.c.fx.spark(p.x,p.y,p.z,3,'#ffd9a0',3,.3);return this.hit(o,d,dx*3,dz*3)}}
  let hit=0;this.near(p.x,p.z,1.1,o=>{if(!hit&&o.k==CONE&&!o.st)hit=this.hit(o,d,dx*5,dz*5)});if(hit)return true;return this.glass(p.x,p.y,p.z,.9)}
 // the edge of a blade, or whatever he throws in front of him
 blow(x,z,fx,fz,reach,d,push=1){let n=0;this.near(x,z,reach+1.6,o=>{const dx=o.x-x,dz=o.z-z,l=hypot(dx,dz)||1;if(l-(o.k==CAR?1.5:.3)>reach||l>1.4&&(dx*fx+dz*fz)/l<.35)return;if(this.hit(o,o.k==CAR?d*.45:d,fx*6*push,fz*6*push))n++});for(const u of[-.5,0,.5]){const a=fx-fz*u,b=fz+fx*u,l=hypot(a,b),D=this.c.W3.ray({x,y:1.4,z},{x:a/l,y:0,z:b/l},reach);if(D<reach-.05&&this.glass(x+a/l*D,1.4,z+b/l*D,1.15)){n++;break}}return n}
 // smash the pane at a spot. r is how wide the hole starts
 glass(x,y,z,r=.9,tell=1){const q=this.pane(x,z,y);if(!q)return false;const old=this.panes.find(p=>p.id==q.id);if(old&&old.r>1.7)return false;if(tell){const d={k:'glass',x:r2(q.px),y:r2(y),z:r2(q.pz),r};if(this.c.warden())this.out(d);else this.c.send('bh',{g:1,...d})}else this.crash(q,y,r);return true}
 crash(q,y,r){const{fx,snd,P}=this.c;let p=this.panes.find(p=>p.id==q.id);if(p){p.r=min(2.3,p.r+r*.8);p.t=this.t}else{p={id:q.id,x:q.px,y:cl(y,1.1,1.9),z:q.pz,r:min(2.3,r),t:this.t};this.panes.push(p);if(this.panes.length>40)this.panes.shift()}this.pn=0;
  if(hypot(q.px-P.x,q.pz-P.z)>75)return;const n=this.c.low?14:26,s=r>1.6?1.5:1;for(let i=0;i<3;i++){const u=rr(-1,1)*s;this.boom.shards(q.px+q.nx*.25+q.nz*u,.9+i*.55,q.pz+q.nz*.25-q.nx*u,n/3|0,q.nx,q.nz)}this.boom.decal(q.px+q.nx*1.3,this.c.gY(q.px+q.nx*1.3,q.pz+q.nz*1.3),q.pz+q.nz*1.3,1.6*s,1.9*s,60,GLASS);snd('glass',q.px,q.pz,1.25)}
 // ---------- an explosion anywhere, for anybody: explode(x,z,{r,d,s,by}). r how far it reaches, d the damage at the middle, s how big it looks
 explode(x,z,o={}){const d={k:'x',x:r2(x),z:r2(z),y:r2(o.y||0),r:cl(o.r??6,1,10),d:cl(o.d??240,0,600),s:cl(o.s??.8,.2,1.8)};if(this.c.warden())this.by=o.by??this.c.me(),this.out(d);else this.c.send('bh',{e:1,...d})}
 // only what it looks like
 show(x,z,s=.7,col){this.boom.explode(x,.3,z,s,col)}
 blast(x,z,r,d,by,s){const C=this.c,{P,Zs}=C,w=C.warden();
  if(w&&d>0)for(const q of[...Zs.values()]){if(q.die||q.pal||q.act=='die'||q.act=='sit')continue;const dx=q.x-x,dz=q.z-z,l=hypot(dx,dz)||1,R_=r+(q.type==3?1.6:.3);if(l>R_)continue;const e=1-l/R_,k=6+13*e;C.dmg({id:q.id,d:q.type==3?d*.9*(.35+.65*e):d*(.22+.95*e)*C.scale(),k:[dx/l*k,dz/l*k],x:l<r*.55?1:0},by)}
  if(w){const n=[];this.near(x,z,r+1.5,o=>{if(o.st>2)return;const l=hypot(o.x-x,o.z-z);if(l>.1&&(l<r||o.k!=CAR))n.push([o,l])});for(const[o,l]of n){const e=1-l/(r+1.5),dx=(o.x-x)/(l||1),dz=(o.z-z)/(l||1);if(K[o.k].fly){if(!o.st)this.out({k:'fly',i:o.i,x:r2(dx*(4+12*e)),z:r2(dz*(4+12*e))})}else if(o.k!=CAR||l<r*.86)this.take({i:o.i,d:o.k==CAR?(e>.28?400:130):200,x:dx,z:dz},by)}}
  // the windows on both sides of the street
  if(r>3){let n=0;const seen=new Set();for(let a=floor((x-r-2)/24);a<=floor((x+r+2)/24);a++)for(let b=floor((z-r-2)/24);b<=floor((z+r+2)/24);b++)for(const q of this.shop.get(a*4096+b)||[]){if(seen.has(q)||n>=(C.low?3:6))continue;seen.add(q);const[X,Z,nx,nz,h]=q,o=(x-X)*nx+(z-Z)*nz;if(o<0||o>r+2)continue;const m=(x-X)*nz-(z-Z)*nx,e=Math.sqrt((r+2)**2-o*o);for(let u=max(-h,m-e)+.6;u<min(h,m+e)&&n<(C.low?3:6);u+=1.7){const p=this.pane(X+nz*u,Z-nx*u,1.4);if(p&&!this.panes.some(k=>k.id==p.id&&k.r>1.7)){n++;this.crash(p,1.35,2)}}}}
  // and him
  const dx=P.x-x,dz=P.z-z,l=hypot(dx,dz)||1;if(l<r*.95&&d>0&&C.play()){const e=1-l/(r*.95);C.hurt(Math.round(9+min(44,d*.15)*e));P.kx+=dx/l*(4+9*e);P.kz+=dz/l*(4+9*e)}
  C.snd('boom',x,z,s>.6?1.35:.9);if(s>.6)C.snd('slam',x,z,.7);if(l<42)C.bump(cl(1.15-l/36)*min(1.1,.5+s*.5));if(w)C.wake(x,z,46)}
 // ---------- what happens, on every phone. mine: this phone decided it
 net(t,d,by){if(!d||typeof d!='object')return;const C=this.c;if(!C.play(1))return;
  // no phone may shout faster than anybody could shoot
  let k=this.tok.get(by);if(!k){if(this.tok.size>30)this.tok.clear();this.tok.set(by,k={n:30,t:this.t,e:1.5})}k.n=min(30,k.n+(this.t-k.t)*26);k.e=min(2,k.e+(this.t-k.t)*.7);k.t=this.t;if(--k.n<0)return;
  if(t=='bk'){if(by==C.wardenId()&&HOLD.includes(d.k))this.apply(d,0);return}
  if(t!='bh'||!C.warden())return;const p=C.where(by);if(!p)return;
  if(d.g){const x=num(d.x),z=num(d.z);if(hypot(x-p.x,z-p.z)<150&&this.pane(x,z,cl(num(d.y),.5,2.7)))this.out({k:'glass',x:r2(x),y:r2(cl(num(d.y),.6,2.6)),z:r2(z),r:cl(num(d.r),.4,2)});return}
  if(d.e){const x=num(d.x),z=num(d.z);if(k.e<1||hypot(x-p.x,z-p.z)>70)return;k.e--;this.by=by;this.out({k:'x',x:r2(x),z:r2(z),y:cl(num(d.y),0,12),r:cl(num(d.r),1,8),d:cl(num(d.d),0,340),s:cl(num(d.s),.2,1.2)});return}
  const o=this.ref(d.i);if(o&&hypot(o.x-p.x,o.z-p.z)<150)this.take({i:o.i,d:cl(num(d.d),0,900),x:cl(num(d.x),-12,12),z:cl(num(d.z),-12,12)},by)}
 ref(i){return Number.isInteger(i)&&i>=0&&i<this.it.length?this.it[i]:null}
 apply(d,mine){const C=this.c,{P}=C,k=d.k;
  if(k=='all'){if(Array.isArray(d.l))for(const q of d.l.slice(0,90)){if(!Array.isArray(q))continue;const o=this.ref(q[0]),s=cl(num(q[1])|0,0,3);if(o&&s>o.st)this.quiet(o,s)}return}
  if(k=='glass'){const y=cl(num(d.y),.5,2.7),q=this.pane(num(d.x),num(d.z),y);if(q){this.crash(q,y,cl(num(d.r),.4,2));if(mine)this.cut(q)}return}
  if(k=='x'){const x=num(d.x),z=num(d.z),r=cl(num(d.r),1,10),s=cl(num(d.s),.2,1.8);if(!this.calmly())return;this.boom.explode(x,cl(num(d.y),0,12)+.2,z,s);this.blast(x,z,r,cl(num(d.d),0,600),this.by,s);return}
  if(k=='heli'){this.copter.go(num(d.x),num(d.z),num(d.a));return}
  if(k=='dark'){C.storm().dark(num(d.x),num(d.z),cl(num(d.r)||270,60,320));return}
  const o=this.ref(d.i);if(!o)return;
  if(k=='bolt'){if(o.k!=BOX)return;const S=C.storm();S.strike(0,0,[o.x,o.y+1.3,o.z]);S.dark(o.x,o.z);this.boom.put(o.x,o.y+1,o.z,0,0,0,.4,1.5,4,GLOW);this.boom.decal(o.x,C.gY(o.x,o.z),o.z,2,2,60,SCORCH);C.fx.spark(o.x,o.y+1.2,o.z,50,'#cfe0ff',9,1);if(mine&&!o.st)this.out({k:'zap',i:o.i,r:6.2});return}
  if(k=='dent'){if(o.k==CAR&&o.st<1){o.st=1;this.mark(o);this.paint(o);const s=hypot(o.x-P.x,o.z-P.z);if(s<60){this.boom.shards(o.x,1.1,o.z,8);C.snd('glass',o.x,o.z,.6);C.snd('hit',o.x,o.z,.9)}}return}
  if(k=='burn'){if((o.k!=CAR&&o.k!=DRUM)||o.st>1)return;o.st=2;this.mark(o);o.f=cl(num(d.t),.05,6);o.f0=o.f;this.fuse.push(o);if(o.k==CAR){this.paint(o);const sx=sin(o.ry),sz=cos(o.ry);o.fl=[[1.35,.95],[-.2,1.25],[1.6,.75]].slice(0,C.low?1:3).map(([u,y],i)=>this.boom.put(o.x+sx*u+rr(-.3,.3),y-.25,o.z+sz*u+rr(-.3,.3),0,0,0,26,(i?1.0:1.35)*rr(.85,1.15),1,FLAME,i*min(.5,o.f*.2)));this.lamp(o,1.7);o.gl=this.boom.decal(o.x,0,o.z,5,5,26,EMBER);C.snd('hit',o.x,o.z,.8)}return}
  if(k=='boom'){if((o.k!=CAR&&o.k!=DRUM)||o.st>2)return;this.blow1(o);return}
  if(k=='hyd'){if(o.k!=HYD||o.st)return;o.st=3;this.mark(o);this.see=0;this.open(o);const g=o.y;o.fl=[this.boom.put(o.x,g+.05,o.z,0,0,0,34,1,6.4,JET)];o.gl=this.boom.decal(o.x+.8,.02,o.z+.6,1,8.5,50,WATER);this.jets.push({o,t:34,w:50,k:0});C.snd('boom',o.x,o.z,.35);C.snd('swing',o.x,o.z,1,.6);C.fx.spark(o.x,g+.5,o.z,20,'#bcd6ea',7,.8);return}
  if(k=='zap'){if(o.k!=BOX||o.st)return;o.st=3;this.mark(o);const r=cl(num(d.r),2,6.5);this.zap.push({o,r,t:7,k:0,a:0});this.boom.decal(o.x,C.gY(o.x,o.z),o.z,r,r,7,LIVE);C.fx.spark(o.x,o.y+1.1,o.z,40,'#bfe0ff',8,.8);C.snd('snap',o.x,o.z,1.4);C.snd('boom',o.x,o.z,.4);return}
  if(k=='fly'){if(!K[o.k].fly||o.st)return;o.st=3;this.mark(o);this.open(o);let x=cl(num(d.x),-18,18),z=cl(num(d.z),-18,18);const l=hypot(x,z)||1,m=K[o.k].m;if(l>1e-3){x/=m;z/=m}this.fly.push({o,x:o.x,y:o.y+.05,z:o.z,vx:x+rr(-.6,.6),vy:min(9,2.2+l*.42)/Math.sqrt(m),vz:z+rr(-.6,.6),rx:0,rz:0,ry:o.ry,wx:rr(4,11)*(R()<.5?-1:1),wz:rr(-7,7),t:0,hit:null});if(this.fly.length>26)this.fly.shift().o.hide=1;this.see=0;if(hypot(o.x-P.x,o.z-P.z)<60){if(o.k==NEWS)for(let i=0;i<7;i++)this.boom.bit(o.x,o.y+.9,o.z,x*.4+rr(-2,2),rr(2,6),z*.4+rr(-2,2),rr(.22,.34),'#d8d4c6',6);if(o.k==CRATE){this.boom.shards(o.x,.4,o.z,8);C.snd('glass',o.x,o.z,.6)}C.snd(o.k==CONE?'thud':'hit',o.x,o.z,.8,o.k==BIN?.8:1)}}}
 // a car or a drum goes up
 blow1(o){const C=this.c,car=o.k==CAR,s=car?1:.72;o.st=3;this.mark(o);o.heat=1;const i=this.fuse.indexOf(o);if(i>=0)this.fuse.splice(i,1);if(o.fl)for(const q of o.fl)this.boom.stop(q);if(o.gl!=null)this.boom.undecal(o.gl);o.gl=null;
  if(this.calmly())this.boom.explode(o.x,.35,o.z,s,car?o.q[5]:o.c);
  if(car){o.b.h=1.25;const h=hash(o.x*3,o.z);o.jump={y:0,vy:6.2+h*2.6,rx:0,rz:0,wx:(h*9%1-.5)*1.5,wz:(h*17%1<.24?PI:(h*5%1-.5)*.5)/1.05,yw:(h*31%1-.5)*.8,d:0};this.boot.push(o);this.paint(o);o.fl=[[1.2,.75],[-.6,.95]].slice(0,C.low?1:2).map(([u,y],i)=>this.boom.put(o.x+sin(o.ry)*u,y-.35,o.z+cos(o.ry)*u,0,0,0,i?13:19,i?1.25:1.7,1,FLAME,.75+i*.2));this.lamp(o,2);o.gl=this.boom.decal(o.x,0,o.z,5.5,5.5,19,EMBER,.7)}else{this.open(o);this.see=0}
  this.blast(o.x,o.z,car?7.6:5.4,car?330:210,o.by,s)}
 // so many at once look like fewer: past this they still count, but nobody could tell them apart
 calmly(){const n=this.bang=(this.bang||[]).filter(t=>this.t-t<.28);if(n.length>=(this.c.low?2:4))return false;n.push(this.t);return true}
 cut(q){for(const z of this.c.Zs.values()){const dx=z.x-q.px,dz=z.z-q.pz,a=dx*q.nx+dz*q.nz;if(z.type<3&&!z.pal&&a>-.6&&a<2.4&&abs(dx*q.nz-dz*q.nx)<2)this.c.dmg({id:z.id,d:48*this.c.scale(),k:[q.nx*4,q.nz*4]},this.c.me())}}
 // ---------- keeping track of what is broken
 mark(o){this.on.add(o);o.away=0}
 open(o){if(o.b){o.b.keep??=o.b.h;o.b.h=-1}}
 lamp(o,s){const L=this.c.W3.L.lt,k=floor(o.x/this.c.W3.TS)*1000+floor(o.z/this.c.W3.TS);if(!o.lt)(L[k]??=[]).push(o.lt=[o.x,2.1,o.z,s]);else o.lt[3]=s;o.lk=k}
 unlamp(o){if(!o.lt)return;const l=this.c.W3.L.lt[o.lk],i=l.indexOf(o.lt);if(i>=0)l.splice(i,1);o.lt=null}
 // state without the show: for somebody who has just walked in
 quiet(o,s){if(o.k==CAR){o.st=s==2?3:s;o.heat=0;this.paint(o);this.pose(o)}else if(s>2){o.st=3;this.open(o);o.hide=1;this.see=0}this.mark(o)}
 heal(o){o.st=0;o.hp=K[o.k].hp;o.hide=0;o.heat=0;o.jump=null;o.pos=null;o.owe=0;if(o.b){if(o.b.keep!=null)o.b.h=o.b.keep;if(o.k==CAR)o.b.h=1.5}this.unlamp(o);if(o.fl)for(const q of o.fl)this.boom.stop(q);o.fl=null;if(o.gl!=null)this.boom.undecal(o.gl);o.gl=null;for(const l of[this.fly,this.zap,this.jets])for(let i=l.length;i--;)if((l[i].o)==o)l.splice(i,1);{const i=this.fuse.indexOf(o);if(i>=0)this.fuse.splice(i,1)}if(o.k==CAR){this.paint(o);this.pose(o)}else this.see=0;this.on.delete(o)}
 paint(o){if(o.q.dead)return;const C=this.C.set(o.q[5]),d=o.st>2?8:o.st?4:0,h=o.st>2?Math.round((o.heat||0)*8)*4:0;C.r+=d;C.g+=h;for(const[m,i]of o.q.m)if(m.instanceColor){m.setColorAt(i,C);m.instanceColor.needsUpdate=true}}
 pose(o){const q=o.q;if(q.dead)return;const j=o.jump;for(const[m,i]of q.m){const flat=!m.material.isMeshStandardMaterial;if(j&&!flat){const up=abs(j.rz)>1.6?1.02:0;this.E.set(j.rx,o.ry+j.yw*min(1,j.d),j.rz);this.V.set(o.x,j.y+up*min(1,abs(j.rz)/PI),o.z)}else{this.E.set(0,o.ry,0);this.V.set(o.x,0,o.z)}this.M.compose(this.V,this.Q.setFromEuler(this.E),this.S.set(1,1,1));m.setMatrixAt(i,this.M);m.instanceMatrix.needsUpdate=true}}
 wetAt(x,z){return this.c.wet()>.3||this.jets.some(j=>hypot(j.o.x-x,j.o.z-z)<9)}
 place(o,i){const p=o.pos;if(p){this.E.set(p.rx,p.ry,p.rz);this.V.set(p.x,p.y,p.z)}else{this.E.set(0,o.ry,0);this.V.set(o.x,o.y,o.z)}this.M.compose(this.V,this.Q.setFromEuler(this.E),this.S.set(1,1,1));const m=this.ms[o.k];m.setMatrixAt(i,this.M);m.instanceMatrix.needsUpdate=true}
 // ---------- every frame
 tick(dt,o){this.t+=dt;const C=this.c,{P,W3,fx,Zs}=C,w=C.warden(),B=this.boom,X=C.cam.position.x,Z=C.cam.position.z;
  // which of the small things to draw
  if(!this.see||hypot(X-this.at[0],Z-this.at[1])>7){this.see=1;this.at=[X,Z];const L=[];this.near(X,Z,SEE[C.low?0:1],q=>{if(q.k!=CAR&&!q.hide&&!(q.st>2&&(q.k==HYD||q.k==DRUM))){q.dd=(q.x-X)**2+(q.z-Z)**2;L.push(q)}});L.sort((a,b)=>a.dd-b.dd);for(const m of this.ms)if(m)m.count=0;for(let j=0;j<L.length;j++){const q=L[j],m=this.ms[q.k];if(j>=this.N||m.count>=m.instanceMatrix.count){q.slot=-1;continue}const i=q.slot=m.count++;this.place(q,i);C2.set(q.c);if(q.k==BOX&&q.st)C2.multiplyScalar(.3);const a=m.geometry.attributes.own;a.setXYZ(i,C2.r,C2.g,C2.b);a.needsUpdate=true}for(const m of this.ms)if(m)m.visible=m.count>0}
  // fuses
  for(let i=this.fuse.length;i--;){const q=this.fuse[i];q.f-=dt;if(q.q?.dead){this.fuse.splice(i,1);this.heal(q);q.st=3;continue}if(R()<dt*10&&q.k==CAR)B.put(q.x+sin(q.ry)*1.2,1.5,q.z+cos(q.ry)*1.2,0,1.8,0,rr(2.5,4),.35,rr(1.1,1.7),SMOKE);
   // water puts a burning car out
   if(q.k==CAR&&q.f>.4&&this.jets.some(j=>hypot(j.o.x-q.x,j.o.z-q.z)<4.5)){this.fuse.splice(i,1);if(w){q.st=1;q.hp=90;this.unlamp(q);for(const s of q.fl||[])B.stop(s);q.fl=null;if(q.gl!=null)B.undecal(q.gl);q.gl=null;for(let k=0;k<5;k++)B.put(q.x+rr(-1,1),1,q.z+rr(-1,1),0,1.5,0,3,.6,2,SMOKE)}continue}
   if(q.f<=0&&w)this.out({k:'boom',i:q.i});else if(q.f<-2){this.fuse.splice(i,1);this.quiet(q,3)}}
  // cars coming back down
  for(let i=this.boot.length;i--;){const q=this.boot[i],j=q.jump;if(!j){this.boot.splice(i,1);continue}if(!j.on){j.d+=dt;j.vy-=13.5*dt;j.y+=j.vy*dt;j.rx+=j.wx*dt;j.rz+=j.wz*dt;const roll=abs(j.wz)>2,done=roll?abs(j.rz)>=PI:0;if(done){j.rz=PI*Math.sign(j.wz);j.wz=0.0001}if(j.y<=0){j.y=0;if(j.vy<-3.4&&!j.b){j.b=1;j.vy*=-.24;j.wx*=-.5;if(!roll)j.wz*=-.5;C.snd('slam',q.x,q.z,.8);C.snd('clack',q.x,q.z,.7);B.decal(q.x,0,q.z,1.5,4,.5,1);fx.spark(q.x,.3,q.z,14,'#ffb060',6,.6);if(hypot(q.x-P.x,q.z-P.z)<25)C.bump(.3)}else{j.on=1;j.rx=(hash(q.x,q.z*2)-.5)*.10;j.rz=roll?PI*Math.sign(j.rz||1)+.06:(hash(q.x*2,q.z)-.5)*.12}}this.pose(q)}
   const h=Math.round((q.heat=max(0,q.heat-dt/16))*8);if(h!=q.hq){q.hq=h;this.paint(q)}if(q.lt&&q.heat<.05)this.unlamp(q);if(R()<dt*(C.low?.7:1.5)*q.heat+.0)B.put(q.x+rr(-.8,.8),1.4,q.z+rr(-.8,.8),0,1.6,0,rr(5,8),.7,rr(2.2,3.4),SMOKE);if(q.heat<=0&&j.on)this.boot.splice(i,1)}
  // things in the air. The heavy ones hurt whoever they land on
  if(this.fly.length){for(let i=this.fly.length;i--;){const a=this.fly[i],q=a.o,m=K[q.k];a.t+=dt;a.vy-=14*dt;const ox=a.x,oz=a.z;a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;a.rx+=a.wx*dt;a.rz+=a.wz*dt;if(a.y<3&&W3.solidAt(a.x,a.z)){a.x=ox;a.z=oz;a.vx*=-.35;a.vz*=-.35}const g=C.gY(a.x,a.z)+.22;if(a.y<g&&a.vy<0){a.y=g;if(a.vy<-2.5){if(hypot(a.x-P.x,a.z-P.z)<40)C.snd(q.k==BIN||q.k==NEWS?'clack':'thud',a.x,a.z,cl(-a.vy*.08,.2,.8));a.vy*=-.34;a.vx*=.62;a.vz*=.62;a.wx*=.6;a.wz*=.6}else{a.vx*=1-min(1,9*dt);a.vz*=1-min(1,9*dt);if(hypot(a.vx,a.vz)<.4||a.t>5){a.rx=PI/2;a.rz=Math.round(a.rz);a.y=C.gY(a.x,a.z)+(q.k==CONE?.16:.24);q.pos={x:a.x,y:a.y,z:a.z,rx:a.rx,ry:a.ry,rz:a.rz};this.fly.splice(i,1);if(q.slot>=0)this.place(q,q.slot);continue}}}
    if(w&&m.m>.5&&a.t>.03&&a.t<1.6&&hypot(a.vx,a.vz)>5)for(const z of Zs.values())if(z.type<3&&!z.pal&&!z.die&&abs(z.x-a.x)<.8&&abs(z.z-a.z)<.8&&a.y<2&&!(a.hit??=new Set()).has(z.id)){a.hit.add(z.id);C.dmg({id:z.id,d:70*m.m*C.scale(),k:[a.vx*.6,a.vz*.6]},q.by??C.me());a.vx*=.6;a.vz*=.6}
    q.pos??={};Object.assign(q.pos,{x:a.x,y:a.y,z:a.z,rx:a.rx,ry:a.ry,rz:a.rz});if(q.slot>=0)this.place(q,q.slot)}}
  // walk through a cone and it goes
  if(P.spd>2.5&&o.play&&!P.down)this.near(P.x,P.z,.55,q=>{if(q.k==CONE&&!q.st&&!(q.ask>this.t)){q.ask=this.t+.5;this.hit(q,9,P.vx*.8,P.vz*.8)}});
  // hydrants: they shove, and they soak
  for(let i=this.jets.length;i--;){const j=this.jets[i],q=j.o;j.t-=dt;if((j.w-=dt)<=0){this.jets.splice(i,1);continue}if(j.t<=0)continue;if(R()<dt*9)fx.breath(q.x+rr(-2,2),rr(.2,1.5),q.z+rr(-2,2),'#8fa6ba',.35);if(R()<dt*24)fx.spark(q.x+rr(-1.2,1.2),rr(3,5.4),q.z+rr(-1.2,1.2),1,'#9fb8cc',2.4,1.1,9);if((j.k-=dt)<=0){j.k=.45;C.snd('swing',q.x,q.z,.35,.5);if(w)for(const z of[...Zs.values()]){const dx=z.x-q.x,dz=z.z-q.z,l=hypot(dx,dz);if(l<2.6&&z.type<3&&!z.pal){C.dmg({id:z.id,d:4,k:[dx/(l||1)*8,dz/(l||1)*8]},q.by);z.kn=max(z.kn||0,.7)}}}const dx=P.x-q.x,dz=P.z-q.z,l=hypot(dx,dz);if(o.play&&l<1.7&&l>.01){P.kx+=dx/l*22*dt;P.kz+=dz/l*22*dt}}
  // broken power boxes: sparks jump to whoever is near, and further over wet ground
  if(this.zap.length){this.az=(this.az||0)-dt;const re=this.az<=0;if(re){this.az=o.calm?.16:.06;B.arc.clear()}for(let i=this.zap.length;i--;){const a=this.zap[i],q=a.o;a.t-=dt;if(a.t<=0){this.zap.splice(i,1);this.see=0;continue}
     if(re){let n=0;const y=q.y+1.0;for(const z of Zs.values()){const l=hypot(z.x-q.x,z.z-q.z);if(n<(C.low?2:4)&&z.type!=4&&!z.pal&&l<a.r&&R()<.8){n++;B.spark(q.x,y,q.z,z.x+rr(-.2,.2),rr(.5,1.6),z.z+rr(-.2,.2));z.twitch=max(z.twitch||0,.7);if(R()<.25)fx.spark(z.x,1.1,z.z,3,'#bfe0ff',3,.35)}}for(;n<2;n++){const b=R()*6.28,l=rr(.5,a.r*.7);B.spark(q.x+rr(-.3,.3),y,q.z,q.x+cos(b)*l,C.gY(q.x+cos(b)*l,q.z+sin(b)*l)+.03,q.z+sin(b)*l,6)}}
     if((a.a-=dt)<=0){a.a=.3;C.snd('snap',q.x,q.z,.55);if(R()<.5)B.put(q.x,q.y+1,q.z,0,0,0,.22,.8,2.4,GLOW);if(w)for(const z of[...Zs.values()]){const l=hypot(z.x-q.x,z.z-q.z);if(l<a.r+.2&&!z.pal&&z.type<4&&z.act!='die'&&z.act!='sit'){z.kn=max(z.kn||0,.75);if(z.type<3)z.atk=0;C.dmg({id:z.id,d:(z.type==3?22:15)*C.scale(),k:[0,0]},q.by)}}if(o.play&&hypot(P.x-q.x,P.z-q.z)<a.r*.8&&P.y<.5){C.hurt(5);C.bump(.12)}}}
    if(re)B.arc.done()}B.arc.m.visible=this.zap.length>0;
  // the eight broken panes closest to the eye
  if((this.pn=(this.pn||0)-dt)<=0){this.pn=.5;const L=this.panes;for(const p of L)p.dd=(p.x-X)**2+(p.z-Z)**2;L.sort((a,b)=>a.dd-b.dd);for(let i=0;i<8;i++){const p=L[i],v=BRK.value[i];if(p&&p.dd<6400)v.set(p.x,p.y,p.z,p.r);else v.set(0,0,0,0)}while(L.length&&L[L.length-1].dd>150*150)L.pop()}
  // when everyone has gone, somebody puts it all back
  if((this.scan-=dt)<=0){this.scan=1;let far=null,fd=0;for(const q of this.on){let d=hypot(q.x-P.x,q.z-P.z);for(const p of C.pl.values())if(Number.isFinite(p.tx))d=min(d,hypot(q.x-p.tx,q.z-p.tz));if(d>115){if(++q.away>30){this.heal(q);continue}}else q.away=0;if(d>fd){fd=d;far=q}}if(this.on.size>(C.low?80:140)&&far&&fd>50)this.heal(far);
   if(w)for(const id of C.pl.keys())if(!this.seen.has(id)){this.seen.add(id);const l=[...this.on].filter(q=>q.st).slice(-80).map(q=>[q.i,q.st]);if(l.length)C.send('bk',{k:'all',l})}for(const id of this.seen)if(!C.pl.has(id))this.seen.delete(id)}
  this.copter.tick(dt,o);B.tick(dt,o.pool,o.calm)}
 // the nearest power box he could see struck: ahead of him if there is one
 box(){const{P}=this.c;let b=null,bd=1e9;this.near(P.x,P.z,95,o=>{if(o.k!=BOX||o.st)return;const dx=o.x-P.x,dz=o.z-P.z,l=hypot(dx,dz);if(l<16)return;const a=(-sin(P.yaw)*dx-cos(P.yaw)*dz)/l,s=abs(l-34)+(a>.75?0:a>.3?35:120);if(s<bd){bd=s;b=o}});return b}
}
const C2=new T.Color();
