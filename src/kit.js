// Real window sections on the brick buildings close to you. Each front is made up from a few shapes (tools/kit.py), drawn many times
// over; past about sixty metres they dissolve into the painted wall behind them.
import * as T from 'three';
import K from './kit.json';
const bin=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
export const NEAR={value:70},OUT=.27;
const geo=k=>{const q=K[k],g=new T.BufferGeometry(),P=Float32Array.from(bin(q.p,Int16Array),v=>v/8000),G=Float32Array.from(bin(q.g,Int16Array),v=>v/8000);g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(bin(q.n,Int8Array),4,true));g.setAttribute('aM',new T.BufferAttribute(bin(q.m,Uint8Array),2));g.setAttribute('aG',new T.BufferAttribute(G,4));g.setIndex(new T.BufferAttribute(bin(q.i,Uint16Array),1));return g};
const post=()=>{const g=new T.BoxGeometry(1,1,1);g.translate(0,.5,.5);const n=g.attributes.position.count,m=new Uint8Array(n*2);for(let i=0;i<n;i++)m[i*2+1]=235;g.deleteAttribute('uv');g.setAttribute('aM',new T.BufferAttribute(m,2));g.setAttribute('aG',new T.BufferAttribute(new Float32Array(n*4),4));return g};
// what the fronts are made of: usual floor, top floor, corner stones
const STYLE=[['arch','arch',0],['quoin','quoin',1],['key','keyS',1],['bay','small',0],['sash','sash',0],['bay','bay',0]],CAP={arch:150,quoin:150,key:300,keyS:110,bay:190,sash:150,small:110,ac:50,post:420};
export class Kit{constructor(scene,mat,faces,solid){this.c={};this.m={};this.at=[1e9,0];let s=77;const r=()=>(s=s*16807%2147483647)/2147483647,Q=new T.Quaternion(),Y=new T.Vector3(0,1,0),V=new T.Vector3(),S=new T.Vector3(),C=new T.Color();let nf=0;
  const add=(t,x,y,z,ry,sx,sy,sz,nx,nz,seed,win,ov,c)=>{Q.setFromAxisAngle(Y,ry);const o={t,x,z,nx,nz,m:new T.Matrix4().compose(V.set(x,y,z),Q,S.set(sx,sy,sz)).toArray(),s:[seed,win,ov],c};(this.c[Math.floor(x/24)*4096+Math.floor(z/24)]??=[]).push(o)};
  for(const f of faces){const nx=Math.sin(f.ry),nz=Math.cos(f.ry),tx=nz,tz=-nx;// is there open air in front of this wall?
   if(solid(f.x+nx*1.6,f.z+nz*1.6)||f.len<3)continue;nf++;const[a,b,q]=STYLE[f.seed%STYLE.length],n4=K[a].w,n=Math.max(1,Math.round(f.len/n4)),fl=Math.max(1,Math.round((f.y1-f.y0)/3)),w=f.len/n,h=(f.y1-f.y0)/fl;C.set(f.c);const c=C.toArray();
   for(let j=0;j<fl;j++)for(let i=0;i<n;i++){const u=(i+.5)*w-f.len/2,t=j==fl-1&&fl>1?b:a,x=f.x+tx*u+nx*OUT,z=f.z+tz*u+nz*OUT,y=f.y0+j*h;add(t,x,y,z,f.ry,w/n4,h/3,1,nx,nz,f.seed,r(),-1,c);if(r()<.10&&t!='quoin')add('ac',x+tx*(n4>3?w*.36:0),y+.10,z+tz*(n4>3?w*.36:0),f.ry,.9,.9,.9,nx,nz,f.seed,r(),-1,[1,1,1])}
   const open=[-1,1].map(e=>solid(f.x+tx*e*(f.len/2+.7),f.z+tz*e*(f.len/2+.7))?0:1);
  // a solid cornice in three steps, turning the corner where the building ends
  for(const[y,hh,d]of[[0,.16,.36],[.16,.14,.50],[.30,.36,.66]]){const a=open[0]*d,b=open[1]*d,l=f.len+a+b,u=(b-a)/2;add('post',f.x+tx*u,f.y1+y,f.z+tz*u,f.ry,l,hh,d,nx,nz,f.seed,0,1,c)}
  for(const e of[-1,1]){const o=solid(f.x+tx*e*(f.len/2+.7),f.z+tz*e*(f.len/2+.7))?0:.29,wd=.16+o,u=e*(f.len/2-.16+wd/2);add('post',f.x+tx*u,f.y0,f.z+tz*u,f.ry,wd,f.y1-f.y0,OUT+.025,nx,nz,f.seed,0,q,c)}}
  this.fronts=nf;for(const t in CAP){const g=t=='post'?post():geo(t),n=CAP[t];g.setAttribute('aS',new T.InstancedBufferAttribute(new Float32Array(n*3),3));g.setAttribute('aT',new T.InstancedBufferAttribute(new Float32Array(n*3),3));const m=new T.InstancedMesh(g,mat,n);m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=-2;m.layers.set(1);scene.add(m);this.m[t]=m}}
 // gather what is near and faces this way, closest first
 update(x,z,near){const force=near!=NEAR.value;NEAR.value=near;if(!force&&Math.hypot(x-this.at[0],z-this.at[1])<4)return;this.at=[x,z];const L=[],a=Math.floor(x/24),b=Math.floor(z/24);for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)for(const o of this.c[(a+i)*4096+b+j]||[]){const dx=x-o.x,dz=z-o.z,d=dx*dx+dz*dz;if(d<(near+4)**2&&dx*o.nx+dz*o.nz>-6){o.d=d;L.push(o)}}L.sort((p,q)=>p.d-q.d);const n={};
  for(const o of L){const i=n[o.t]??0,m=this.m[o.t];if(i>=CAP[o.t])continue;n[o.t]=i+1;m.instanceMatrix.array.set(o.m,i*16);m.geometry.attributes.aS.array.set(o.s,i*3);m.geometry.attributes.aT.array.set(o.c,i*3)}
  for(const t in this.m){const m=this.m[t];m.count=n[t]||0;m.visible=m.count>0;m.instanceMatrix.needsUpdate=m.geometry.attributes.aS.needsUpdate=m.geometry.attributes.aT.needsUpdate=true}}}
