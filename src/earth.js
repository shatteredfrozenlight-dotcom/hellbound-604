// Clair's element. Where he has ice she has living things: roots that break the street, leaves on a wind, bark that closes over the dead. Nothing here
// changes damage or timing. It stands in for the ice in actors.js, call for call, whenever fx.el says that whoever is casting belongs to the earth.
import * as T from 'three';
import {isEarth} from './data.js';
import {FINE} from './gfx.js';
const rand=(a,b)=>a+Math.random()*(b-a),C=new T.Color(),COLD=new Set(['#bfe6ff','#e6f7ff','#cfefff','#9fd8ff']),LEAF=['#6fa534','#8fbf3e','#4c8a35','#c9a63a','#d2782c','#a8c94a'];
// a leaf: folded along its rib and curled at the tip
function leaf(){const g=new T.BufferGeometry(),P=[],I=[],n=5;for(let i=0;i<=n;i++){const u=i/n,w=.34*Math.sin(Math.PI*u**.8)*(1-.25*u),y=u-.5,z=-.16*(u-.5)**2*2;P.push(-w,y,z+.10*w*2,0,y,z,w,y,z+.10*w*2);if(i<n){const a=i*3;I.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4)}}g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
// a root: three strands twisting round each other out of the ground, thorned, green where they are youngest
function root(){let s=7;const r=()=>(s=s*16807%2147483647)/2147483647,P=[],K=[],I=[],bark=new T.Color('#4a3320'),moss=new T.Color('#6d9a34');const tube=(f,r0,n=9,m=5)=>{const b=P.length/3;for(let i=0;i<=n;i++){const u=i/n,c=f(u),R=r0*(1-u)**.8+.002;for(let j=0;j<m;j++){const a=j/m*6.283;P.push(c[0]+Math.cos(a)*R*(1+.25*Math.sin(j*3+i)),c[1]+Math.sin(u*9+j)*.01,c[2]+Math.sin(a)*R);C.copy(bark).lerp(moss,Math.max(0,u-.35)*1.3+.18*r()).multiplyScalar(.7+.6*r());K.push(C.r,C.g,C.b);if(i<n){const p=b+i*m+j,q=b+i*m+(j+1)%m;I.push(p,p+m,q,q,p+m,q+m)}}}};
 for(let k=0;k<3;k++){const a=k*2.09,h=[1,.78,.60][k],o=.09+.03*k;tube(u=>{const t=a+u*3.4;return[Math.cos(t)*o*(1+u*.9)+.16*u*u*Math.cos(a),u*h,Math.sin(t)*o*(1+u*.9)+.16*u*u*Math.sin(a)]},.085-.012*k);for(let i=0;i<4;i++){const u=.25+i*.17,t=a+u*3.4,x=Math.cos(t)*o*(1+u*.9)+.16*u*u*Math.cos(a),z=Math.sin(t)*o*(1+u*.9)+.16*u*u*Math.sin(a),q=t+1+i;tube(v=>[x+Math.cos(q)*v*.13,u*h+v*.06,z+Math.sin(q)*v*.13],.020,2,3)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();return g}
// wind: a ribbon that winds upward, with the air running along it
function ribbon(){const P=[],U=[],I=[],n=44;for(let i=0;i<=n;i++){const u=i/n,a=u*7.2,r=.75+.35*u,w=.10*Math.sin(u*Math.PI);for(const s of[-1,1]){P.push(Math.cos(a)*r,u*1.5+s*w,Math.sin(a)*r);U.push(u,s)}if(i<n){const b=i*2;I.push(b,b+1,b+2,b+1,b+3,b+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g}
const windMat=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:T.AdditiveBlending,toneMapped:false,uniforms:{uC:{value:new T.Color()},uU:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform vec3 uC;uniform float uU;void main(){float h=uU*1.6-.2,a=smoothstep(h-.55,h-.05,v.x)*smoothstep(h+.06,h-.02,v.x),e=1.-v.y*v.y;gl_FragColor=vec4((uC*.7+.12)*a*e*e*(1.-uU)*.9,1.);}'});
export class Earth{
 constructor(scene,gy,fx,low){this.gy=gy;this.fx=fx;this.l=[];this.r=[];this.t=0;this.N=low?200:460;fx.el=0;
  this.lm=new T.InstancedMesh(leaf(),new T.MeshStandardMaterial({color:'#fff',roughness:.62,side:2,emissive:'#2c3a10',emissiveIntensity:.55}),this.N);this.rm=new T.InstancedMesh(root(),new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:2,emissive:'#1c2a0a',emissiveIntensity:.5}),240);
  this.lm.setColorAt(0,C.set('#fff'));for(const m of[this.lm,this.rm]){m.count=0;m.visible=false;m.frustumCulled=false;scene.add(m)}this.rm.castShadow=!low;
  this.w=Array.from({length:8},()=>{const m=new T.Mesh(ribbon(),windMat());m.visible=false;m.frustumCulled=false;m.renderOrder=41;scene.add(m);return{m,u:1,d:1,s:0}});this.M=new T.Object3D();
  // the ice, call for call
  const sp=fx.spike.bind(fx),sh=fx.shatter.bind(fx),br=fx.breath.bind(fx),up=fx.update.bind(fx);
  fx.spike=(x,z,h,life,tilt,delay)=>fx.el?this.root(x,z,h,life,tilt,delay):sp(x,z,h,life,tilt,delay);
  fx.shatter=(x,y,z,n=16,s=1,col=null,dir=null)=>fx.el&&!col?this.burst(x,y+.5*s,z,n,s,dir):sh(x,y,z,n,s,col,dir);
  fx.breath=(x,y,z,c,s)=>fx.el&&(COLD.has(c)||isEarth(c))?this.leaf(x,y,z,rand(-1,1),rand(.2,1.4),rand(-1,1)):br(x,y,z,c,s);
  // whose magic is being drawn: a colour of hers, or one of his
  fx.tint=c=>{fx.el=isEarth(c)?1:0};fx.update=dt=>{up(dt);this.update(dt)}}
 root(x,z,h,life,tilt=.4,delay=0){if(this.r.length<240)this.r.push({x,z,h,life,t:-delay,rx:rand(-tilt,tilt),rz:rand(-tilt,tilt),a:rand(0,6.28),w:rand(.7,1.5)});if(Math.random()<.3)this.leaf(x,this.gy(x,z)+rand(.1,h),z,rand(-1,1),rand(.5,2),rand(-1,1))}
 leaf(x,y,z,vx=0,vy=0,vz=0,s=1,sw=0){if(this.l.length>=this.N)this.l.shift();const l=1.3+Math.random()*1.7;this.l.push({x,y,z,vx,vy,vz,l,m:l,s:s*rand(.10,.21),a:rand(0,6.28),b:rand(0,6.28),w:rand(-6,6),q:rand(1.5,4),c:LEAF[Math.random()*LEAF.length|0],sw,cx:x,cz:z})}
 burst(x,y,z,n=16,s=1,dir=null){n=Math.min(40,Math.ceil(n*(FINE.value?.9:.5)));for(let i=0;i<n;i++){const a=rand(0,6.28),v=rand(1,4.2);this.leaf(x+rand(-.35,.35)*s,y+rand(0,1)*s,z+rand(-.35,.35)*s,Math.cos(a)*v+(dir?dir[0]*rand(2,7):0),rand(1,4.5),Math.sin(a)*v+(dir?dir[1]*rand(2,7):0),.75+.35*s)}this.fx.spark(x,y+.4,z,Math.min(12,n),'#c8e07a',dir?7:4,.55)}
 // leaves caught in a ring and carried round by the wind
 whirl(x,y,z,R,n,c,up=1.6){if(!FINE.value)n=Math.ceil(n*.5);for(let i=0;i<n;i++){const a=i/n*6.283,r=R*rand(.55,1.05);this.leaf(x+Math.cos(a)*r,y+rand(0,1.2),z+Math.sin(a)*r,0,rand(.3,up),0,1,rand(3,5.5)*(R>4?1.6:1));const l=this.l[this.l.length-1];l.cx=x;l.cz=z}this.wind(x,y,z,R,c);this.wind(x,y+.3,z,R*.72,c,.12)}
 wind(x,y,z,s,c,delay=0){const o=this.w.reduce((a,b)=>b.u>a.u?b:a);o.u=-delay;o.d=.9;o.m.material.uniforms.uC.value.set(c);o.m.position.set(x,y,z);o.m.scale.set(s,Math.min(2.2,.8+s*.22),s);o.m.rotation.y=rand(0,6.28)}
 heal(x,y,z,c){this.whirl(x,y+.1,z,1.15,20,c,2.4)}
 update(dt){this.t+=dt;const M=this.M;let n=0;
  this.l=this.l.filter(p=>(p.l-=dt)>0);for(const p of this.l){const e=Math.exp(-dt*1.7);if(p.sw){const dx=p.x-p.cx,dz=p.z-p.cz,d=Math.hypot(dx,dz)||1;p.vx+=(-dz/d*p.sw-p.vx)*Math.min(1,dt*7);p.vz+=(dx/d*p.sw-p.vz)*Math.min(1,dt*7);p.vy+=(.9-p.vy)*dt}else{p.vx*=e;p.vz*=e;p.vy=p.vy*e-dt*2.1;p.vx+=Math.sin(this.t*p.q+p.a)*dt*4;p.vz+=Math.cos(this.t*p.q*.8+p.b)*dt*4}
   p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const g=this.gy(p.x,p.z)+.025;if(p.y<g){p.y=g;p.vy=0;p.vx*=.8;p.vz*=.8;p.w*=.9;p.b+=(Math.PI/2-p.b)*Math.min(1,dt*8)}else{p.a+=p.w*dt;p.b+=p.w*.7*dt}const s=p.s*Math.min(1,p.l*2.5,(p.m-p.l)*9+.3);M.position.set(p.x,p.y,p.z);M.rotation.set(p.b,p.a,p.b*.6);M.scale.setScalar(s);M.updateMatrix();this.lm.setMatrixAt(n,M.matrix);this.lm.setColorAt(n++,C.set(p.c))}
  this.lm.count=n;this.lm.visible=n>0;if(n){this.lm.instanceMatrix.needsUpdate=true;this.lm.instanceColor.needsUpdate=true}
  n=0;this.r=this.r.filter(p=>(p.t+=dt)<p.life);for(const p of this.r){if(p.t<0)continue;const u=Math.min(1,p.t/.20),k=(1-(1-u)**3)*(1+.10*Math.sin(u*3.14)),o=Math.min(1,(p.life-p.t)/.45),h=p.h*1.12*k*o;M.position.set(p.x,this.gy(p.x,p.z)-.05,p.z);M.rotation.set(p.rx,p.a+.5*(1-u),p.rz);M.scale.set((.55+.45*p.h)*p.w*Math.max(.05,Math.min(1,o*1.6)),Math.max(.01,h),(.55+.45*p.h)*p.w*Math.max(.05,Math.min(1,o*1.6)));M.updateMatrix();this.rm.setMatrixAt(n++,M.matrix)}
  this.rm.count=n;this.rm.visible=n>0;if(n)this.rm.instanceMatrix.needsUpdate=true;
  for(const o of this.w){if(o.u>=1){o.m.visible=false;continue}o.u+=dt/o.d;o.m.visible=o.u>0&&o.u<1;o.m.material.uniforms.uU.value=Math.max(0,o.u);o.m.rotation.y+=dt*2.2}}
}
// for the blades that circle her: a long leaf in place of a crystal
export const leafBlade=()=>{const g=leaf();g.scale(.62,1,.8);return[g,new T.MeshStandardMaterial({color:'#5d8a2c',roughness:.8,side:2,emissive:'#26380a',emissiveIntensity:.5})]};
