import {MeshoptSimplifier as MS} from 'meshoptimizer/simplifier';import fs from 'fs';import os from 'os';
await MS.ready;const {sin,cos,abs,max,min,sqrt,hypot,PI,floor,exp}=Math,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
// ---------- noise
const hs=(x,y,z)=>{let h=(x*374761393+y*668265263+z*2147483647)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967295};
const vn=(x,y,z)=>{const i=floor(x),j=floor(y),k=floor(z);let a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);const L=(q,w,t)=>q+(w-q)*t;return L(L(L(hs(i,j,k),hs(i+1,j,k),a),L(hs(i,j+1,k),hs(i+1,j+1,k),a),b),L(L(hs(i,j,k+1),hs(i+1,j,k+1),a),L(hs(i,j+1,k+1),hs(i+1,j+1,k+1),a),b),c)};
const fbm=(x,y,z)=>.55*vn(x,y,z)+.3*vn(x*2.1,y*2.1,z*2.1)+.15*vn(x*4.3,y*4.3,z*4.3);
// ---------- primitives, in bone space
const rc=(a,b,r1,r2)=>{const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2],l=X*X+Y*Y+Z*Z||1e-9;const f=(x,y,z)=>{x-=a[0];y-=a[1];z-=a[2];const t=cl((x*X+y*Y+z*Z)/l);return hypot(x-X*t,y-Y*t,z-Z*t)-(r1+(r2-r1)*t)};f.c=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];f.r=sqrt(l)/2+max(r1,r2);return f};
const rotm=r=>{if(!r)return null;const[a,b,c]=r,A=cos(a),B=sin(a),C=cos(b),D=sin(b),E=cos(c),F=sin(c);return[C*E,A*F+B*D*E,B*F-A*D*E,-C*F,A*E-B*D*F,B*E+A*D*F,D,-B*C,A*C]};// columns of XYZ euler => transpose apply
const loc=(c,m,g)=>m?(x,y,z)=>{x-=c[0];y-=c[1];z-=c[2];return g(m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z,m[6]*x+m[7]*y+m[8]*z)}:(x,y,z)=>g(x-c[0],y-c[1],z-c[2]);
const el=(c,r,rot)=>{const[a,b,d]=r;const f=loc(c,rotm(rot),(x,y,z)=>{const k=hypot(x/a,y/b,z/d),q=hypot(x/a/a,y/b/b,z/d/d);return q<1e-9?-min(a,b,d):k*(k-1)/q});f.c=c;f.r=max(a,b,d);return f};
const bx=(c,h,r=.01,rot)=>{const f=loc(c,rotm(rot),(x,y,z)=>{const a=abs(x)-h[0]+r,b=abs(y)-h[1]+r,d=abs(z)-h[2]+r;return hypot(max(a,0),max(b,0),max(d,0))+min(max(a,b,d),0)-r});f.c=c;f.r=hypot(...h);return f};
const slab=(ax,lo,hi)=>(x,y,z)=>{const v=ax=='x'?x:ax=='y'?y:z;return max(lo-v,v-hi)};
// ---------- figure
export class Fig{constructor(bones){this.b=bones.map(([n,p,o,r])=>({n,p,o,r:r||[0,0,0]}));this.ix=Object.fromEntries(bones.map((b,i)=>[b[0],i]));for(const b of this.b){const m=rotm(b.r),R=[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];// R row-major local->parent
  if(b.p==null){b.R=R;b.t=b.o}else{const P=this.b[this.ix[b.p]],Q=P.R;b.R=[0,1,2].flatMap(i=>[0,1,2].map(j=>Q[i*3]*R[j]+Q[i*3+1]*R[3+j]+Q[i*3+2]*R[6+j]));b.t=[0,1,2].map(i=>Q[i*3]*b.o[0]+Q[i*3+1]*b.o[1]+Q[i*3+2]*b.o[2]+P.t[i])}}
  this.pr=[];this.at=[]}
 w(b,p){const B=this.b[this.ix[b]],R=B.R;return[0,1,2].map(i=>R[i*3]*p[0]+R[i*3+1]*p[1]+R[i*3+2]*p[2]+B.t[i])}
 l(B,x,y,z){const R=B.R,t=B.t;x-=t[0];y-=t[1];z-=t[2];return[R[0]*x+R[3]*y+R[6]*z,R[1]*x+R[4]*y+R[7]*z,R[2]*x+R[5]*y+R[8]*z]}
 add(bone,f,m,k=.02,o={}){this.pr.push({b:this.ix[bone],f,m,k,op:'+',...o,wc:f.c&&this.w(bone,f.c),wr:f.r});return this}
 sub(bone,f,k=.01,m){this.pr.push({b:this.ix[bone],f,m,k,op:'-'});return this}
 band(bone,f,t,m,o={}){this.pr.push({b:this.ix[bone],f,t,m,op:'b',k:.004,...o});return this}
 dis(fn){this.disf=fn;return this}
 ev(x,y,z,S,info){let d=1e3,m=null;const n=this.b.length;const L=this._L??=new Array(n);const got=this._g??=new Uint8Array(n);got.fill(0);const W=info?.W;
  for(const p of S){if(p.op=='+'){let near=1;if(p.wc){const q=hypot(x-p.wc[0],y-p.wc[1],z-p.wc[2])-p.wr*1.05-(p.dm||0);if(q>d+p.k&&!(W&&q<.12))continue}}else if(d>.12||d<-.12)continue;
   if(!got[p.b]){got[p.b]=1;L[p.b]=this.l(this.b[p.b],x,y,z)}const q=L[p.b];let e=p.f(q[0],q[1],q[2],x,y,z);
   if(p.op=='+'){if(p.d)e+=p.d(q[0],q[1],q[2]);if(W)W[p.b]+=exp(-max(e,0)/(p.sg||.022))*(p.nw?.002:1)+1e-9;if(e<d)m=p.m;const h=max(p.k-abs(d-e),0)/p.k;d=min(d,e)-h*h*p.k*.25}
   else if(p.op=='-'){const h=max(p.k-abs(-e-d),0)/p.k;const v=max(d,-e)+h*h*p.k*.25;if(-e>d-.002&&p.m)m=p.m;d=v}
   else{const v=max(d-p.t,e);if(v<d){d=v;m=p.m}}}
  if(info)info.m=m;return d}
 mesh(S,h,tris,o={}){const lo=[9,9,9],hi=[-9,-9,-9];for(const p of S)if(p.wc)for(let i=0;i<3;i++){lo[i]=min(lo[i],p.wc[i]-p.wr-.03);hi[i]=max(hi[i],p.wc[i]+p.wr+.03)}
  const N=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+1),[nx,ny,nz]=N,G=new Float32Array(nx*ny*nz).fill(1),B=6;const E=(x,y,z)=>this.ev(x,y,z,S);
  for(let k=0;k<nz;k+=B)for(let j=0;j<ny;j+=B)for(let i=0;i<nx;i+=B){const c=E(lo[0]+(i+B/2)*h,lo[1]+(j+B/2)*h,lo[2]+(k+B/2)*h);const act=abs(c)<B*h*1.25+.02;for(let c3=k;c3<min(k+B,nz);c3++)for(let b=j;b<min(j+B,ny);b++)for(let a=i;a<min(i+B,nx);a++)G[(c3*ny+b)*nx+a]=act?E(lo[0]+a*h,lo[1]+b*h,lo[2]+c3*h):c}
  const V=[],I=[],id=new Int32Array(nx*ny*nz).fill(-1),at=(i,j,k)=>(k*ny+j)*nx+i;
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=at(i,j,k),g=[G[a],G[a+1],G[a+nx],G[a+nx+1],G[a+nx*ny],G[a+nx*ny+1],G[a+nx*ny+nx],G[a+nx*ny+nx+1]];let s=0;for(let q=0;q<8;q++)if(g[q]<0)s|=1<<q;if(!s||s==255)continue;let X=0,Y=0,Z=0,n=0;for(const[u,v]of[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]])if((g[u]<0)!=(g[v]<0)){const t=g[u]/(g[u]-g[v]);X+=mix(u&1,v&1,t);Y+=mix(u>>1&1,v>>1&1,t);Z+=mix(u>>2,v>>2,t);n++}id[a]=V.length/3;V.push(lo[0]+(i+X/n)*h,lo[1]+(j+Y/n)*h,lo[2]+(k+Z/n)*h)}
  const quad=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=at(i,j,k),s=G[a]<0;if(s!=G[a+1]<0)quad(id[a],id[a-nx],id[a-nx-nx*ny],id[a-nx*ny],s);if(s!=G[a+nx]<0)quad(id[a],id[a-nx*ny],id[a-nx*ny-1],id[a-1],s);if(s!=G[a+nx*ny]<0)quad(id[a],id[a-1],id[a-1-nx],id[a-nx],s)}
  // normals + material weights drive the simplifier so edges between gear and cloth survive
  const n=V.length/3,P=new Float32Array(V),AT=new Float32Array(n*6);const gr=(x,y,z)=>{const e=h*.7,a=E(x+e,y,z)-E(x-e,y,z),b=E(x,y+e,z)-E(x,y-e,z),c=E(x,y,z+e)-E(x,y,z-e),l=hypot(a,b,c)||1;return[a/l,b/l,c/l]};
  for(let i=0;i<n;i++){const q=P.subarray(i*3,i*3+3);const g=gr(...q);const inf={W:new Float32Array(this.b.length)};this.ev(...q,S,inf);const c=this.mat[inf.m].c;AT.set(g,i*6);AT.set(c,i*6+3)}
  let[ix]=MS.simplifyWithAttributes(new Uint32Array(I),P,3,AT,6,[.35,.35,.35,o.cw||.5,o.cw||.5,o.cw||.5],null,tris*3,o.err||.04,[]);
  const map=new Map(),out={p:[],n:[],c:[],a:[],si:[],sw:[],i:[]};
  for(const v of ix){let k=map.get(v);if(k==null){k=map.size;map.set(v,k);const x=P[v*3],y=P[v*3+1],z=P[v*3+2],g=[AT[v*6],AT[v*6+1],AT[v*6+2]],inf={W:new Float32Array(this.b.length)};this.ev(x,y,z,S,inf);let ao=0;for(const[t,w]of[[.02,.5],[.05,.3],[.1,.2]])ao+=w*cl(E(x+g[0]*t,y+g[1]*t,z+g[2]*t)/t);const cu=cl(.5+(E(x+g[0]*.012,y+g[1]*.012,z+g[2]*.012)/.012-1)*.8+0);this.vert(out,[x,y,z],g,inf.m,mix(this.mat[inf.m].ao??(this.mat[inf.m].t>2&&this.mat[inf.m].t<5?.55:.28),1,ao),inf.W)}out.i.push(k)}
  return out}
 vert(o,p,n,mn,ao,W){const M=this.mat[mn],q=M.f?M.f(p,n,this):null;const c=(q?.c||M.c).map(v=>v*ao);o.p.push(...p);o.n.push(...n);o.c.push(...c);o.a.push(q?.r??M.r??.8,q?.m??M.m??0,q?.e??M.e??0,(M.t||0)/4);const r=[...W].map((w,i)=>[w,i]).sort((a,b)=>b[0]-a[0]).slice(0,4),s=r.reduce((a,b)=>a+b[0],0)||1;for(const[w,i]of r){o.si.push(i);o.sw.push(w/s)}}
 // small rigid extras: cones, spheres, links
 cone(o,bone,a,dir,len,r,m,bend=[0,0,0],sg=2,sd=4,ao=1){const wa=this.w(bone,a),wd=[0,1,2].map(i=>this.w(bone,dir)[i]-this.w(bone,[0,0,0])[i]),wb=[0,1,2].map(i=>this.w(bone,bend)[i]-this.w(bone,[0,0,0])[i]);const l=hypot(...wd);let d=wd.map(v=>v/l),pt=[...wa];const W=new Float32Array(this.b.length);W[this.ix[bone]]=1;const base=o.p.length/3;const up=abs(d[1])>.9?[1,0,0]:[0,1,0];
  for(let s=0;s<=sg;s++){const t=s/sg,R=r*(1-t)*(1-t*.2);let u=[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]];const ul=hypot(...u);u=u.map(v=>v/ul);const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];for(let k=0;k<sd;k++){const a=k/sd*2*PI,n=[0,1,2].map(i=>u[i]*cos(a)+v[i]*sin(a));this.vert(o,[0,1,2].map(i=>pt[i]+n[i]*R),n.map((q,i)=>q*.8+d[i]*.4),m,ao*mix(.5,1.1,t),W)}
   if(s<sg)for(let k=0;k<sd;k++){const a=base+s*sd+k,b=base+s*sd+(k+1)%sd;o.i.push(a,a+sd,b,b,a+sd,b+sd)}pt=pt.map((q,i)=>q+d[i]*len/sg);d=d.map((q,i)=>q+wb[i]/sg);const L=hypot(...d);d=d.map(q=>q/L)}}
 ball(o,bone,c,r,m,s=8){const W=new Float32Array(this.b.length);W[this.ix[bone]]=1;const b=o.p.length/3,R=Array.isArray(r)?r:[r,r,r],O=this.w(bone,[0,0,0]);for(let j=0;j<=s/2;j++)for(let i=0;i<=s;i++){const a=i/s*2*PI,t=j/(s/2)*PI,n=[sin(t)*cos(a),cos(t),sin(t)*sin(a)];this.vert(o,this.w(bone,[c[0]+n[0]*R[0],c[1]+n[1]*R[1],c[2]+n[2]*R[2]]),this.w(bone,n).map((v,q)=>v-O[q]),m,1,W)}for(let j=0;j<s/2;j++)for(let i=0;i<s;i++){const a=b+j*(s+1)+i;o.i.push(a,a+1,a+s+1,a+1,a+s+2,a+s+1)}}
 torus(o,bone,c,R,r,rot,m,sx=1,seg=14,sd=6){const W=new Float32Array(this.b.length);W[this.ix[bone]]=1;const b=o.p.length/3,M=rotm(rot||[0,0,0]),ap=(x,y,z)=>[M[0]*x+M[3]*y+M[6]*z,M[1]*x+M[4]*y+M[7]*z,M[2]*x+M[5]*y+M[8]*z],O=this.w(bone,[0,0,0]);for(let i=0;i<=seg;i++)for(let j=0;j<=sd;j++){const a=i/seg*2*PI,t=j/sd*2*PI,n=ap(cos(a)*cos(t),sin(a)*cos(t),sin(t)),q=ap(cos(a)*R*sx+cos(a)*cos(t)*r,sin(a)*R+sin(a)*cos(t)*r,sin(t)*r);this.vert(o,this.w(bone,[c[0]+q[0],c[1]+q[1],c[2]+q[2]]),this.w(bone,n).map((v,k)=>v-O[k]),m,1,W)}for(let i=0;i<seg;i++)for(let j=0;j<sd;j++){const a=b+i*(sd+1)+j;o.i.push(a,a+sd+1,a+1,a+1,a+sd+1,a+sd+2)}}
 save(name,parts){for(const q of parts)q.p.forEach((v,i)=>{if(!isFinite(v)&&!globalThis['w'+name]){globalThis['w'+name]=1;console.log('NaN',name,i,q.p.length)}});const o={p:[],n:[],c:[],a:[],si:[],sw:[],i:[]};for(const q of parts){const b=o.p.length/3;for(const k of['p','n','c','a','si','sw'])for(const v of q[k])o[k].push(v);for(const v of q.i)o.i.push(v+b)}
  const n=o.p.length/3,ext=o.p.reduce((a,b)=>max(a,abs(b)),0);const b64=t=>Buffer.from(t.buffer).toString('base64');if(n>65535)throw n;console.log(name,n,'v',o.i.length/3,'t');
  return{bones:this.b.map(b=>[b.n,b.p,b.o.map(v=>+v.toFixed(4)),b.r]),n,ext,p:b64(Int16Array.from(o.p,v=>Math.round(v/ext*32767))),nr:b64(Int8Array.from(o.n,v=>Math.round(cl(v,-1,1)*127))),c:b64(Uint8Array.from(o.c,v=>cl(sqrt(max(v,0)))*255)),a:b64(Uint8Array.from(o.a,v=>cl(v)*255)),si:b64(Uint8Array.from(o.si)),sw:b64(Uint8Array.from(o.sw,v=>Math.round(v*255))),i:b64(Uint16Array.from(o.i))}}}
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));const lm=(a,b,t)=>a.map((v,i)=>mix(v,b[i],cl(t)));
function car(name,o){const F=new Fig([['r',null,[0,0,0]]]),b='r',sm=(a,c,k)=>{const h=max(k-abs(a-c),0)/k;return max(a,c)+h*h*k*.25},L=o.len/2,ss=(a,c,t)=>{t=cl((t-a)/(c-a));return t*t*(3-2*t)};
 const P=(c,r,m=0,e=0)=>({c:hex(c),r,m,e});F.mat={body:{c:[.86,.86,.86],r:.3},glass:P('#0b1218',.06),trim:P('#101214',.55),dark:P('#050607',.9),chrome:P('#b9c0c6',.2),head:P('#fff4dc',.1,0,1),tail:P('#c81a10',.2,0,1),plate:P('#e9ecee',.5),amber:P('#ff9a2a',.3)};
 const top=z=>o.belt-.02+ (z>o.ws?-(o.hood)*ss(o.ws,L,z)-.05*ss(L-.3,L,z):0)-(z<-o.rs?.05*ss(o.rs,L,-z):0),wid=(y,z)=>.915-.05*ss(.62,.98,y)-.035*ss(.5,.25,y)-.11*Math.pow(cl(abs(z)/L),5);
 const body=(x,y,z)=>.85*sm(sm(sm(abs(x)-wid(y,z),y-top(z),.16),o.low-y,.1),abs(z)-L+.05*ss(.75,1.0,y)*(z>0?2.2:1)+.05*ss(.5,.25,y),.22);body.c=[0,.65,0];body.r=L+.5;F.add(b,body,'body',.01);
 const rf=z=>z>o.ws-.08?-9:z>o.rfF?o.belt-.06+(o.h-o.belt+.06)*ss(o.ws+.12,o.rfF-.1,z):z>-o.rfR?o.h-.03*Math.pow((z+.3)/1.1,2):o.belt-.06+(o.h-o.belt+.06)*ss(-(o.rs+.12),-o.rfR+.08,z);
 const cab=(x,y,z)=>.8*sm(sm(abs(x)-(.815-.3*(y-o.belt)),(y-rf(z))*.72,.13),o.belt-.12-y,.05);cab.c=[0,o.belt+.2,-.3];cab.r=2;F.add(b,cab,'body',.05);
 // glass sits a hair proud of the shell, with pillars left between the panes
 const pane=(cond)=>{const f=(x,y,z)=>max(cab(x,y,z)-.006,cond(x,y,z));f.c=[0,o.belt+.2,-.3];f.r=1.8;return f},yb=o.belt+.045,yt=o.h-.085;
 F.add(b,pane((x,y,z)=>max(yb-y,y-yt,.55-abs(x),...[(z-(o.ws-.22-(y-yb)*o.ra)),(-(o.rs-.2)-z+(y-yb)*o.rb),...o.pil.map(q=>.035-abs(z-q))].map(v=>v))),'glass',.001);
 F.add(b,pane((x,y,z)=>max(yb-y,y-yt-.02,abs(x)-.66+.16*(y-yb),o.rfF-.06-z)),'glass',.001).add(b,pane((x,y,z)=>max(yb+.02-y,y-yt,abs(x)-.62+.16*(y-yb),z+o.rfR+.06)),'glass',.001);
 // arches, sills, bumpers, seams
 for(const s of[-1,1])for(const z of[o.wf,-o.wr]){const f=(x,y,q)=>max(hypot(y-.345,q-z)-.415,.62-abs(x));F.sub(b,f,.015,'dark')}
 F.band(b,(x,y,z)=>max(y-o.low-.07,abs(z)-L+.3),.012,'trim').band(b,(x,y,z)=>max(abs(y-.44)-.055,L-.42-z,abs(x)-.9),.014,'trim').band(b,(x,y,z)=>max(abs(y-.46)-.06,L-.4+z,abs(x)-.9),.014,'trim');
 for(const z of o.doors)F.sub(b,(x,y,q)=>max(abs(q-z-(y>o.belt?0:0))-.006,.5-abs(x),y-o.belt-.02,.36-y),.004,'dark');F.sub(b,(x,y,z)=>max(abs(y-o.low-.17)-.005,.5-abs(x),abs(z)-1.05),.004,'dark');F.sub(b,(x,y,z)=>max(abs(z-o.ws-.02)-.006,abs(x)-.72,o.belt-.25-y),.004,'dark').sub(b,(x,y,z)=>max(abs(z+L-.12)-.005,abs(x)-.62,.62-y,y-o.belt-.05),.004,'dark');
 // face and tail
 F.band(b,(x,y,z)=>max(abs(y-.62)-.052,abs(x)-.4,L-.3-z),.008,'dark');for(const q of[-.03,0,.03])F.band(b,(x,y,z)=>max(abs(y-.62-q)-.005,abs(x)-.39,L-.3-z),.014,'chrome');for(const s of[-1,1]){F.band(b,(x,y,z)=>max(abs(y-.645-(abs(x)-.66)*.1)-.05,abs(s*x-.66)-.17,L-.5-z),.011,'head').band(b,(x,y,z)=>max(abs(y-.43)-.03,abs(s*x-.7)-.06,L-.4-z),.02,'amber').band(b,(x,y,z)=>max(abs(y-o.tail)-o.th,abs(s*x-.66)-.19,L-.42+z),.012,'tail');
  F.add(b,bx([s*.965,o.belt+.05,o.ws-.28],[.075,.05,.04],.03),'body',.004).add(b,bx([s*.965,o.belt+.05,o.ws-.323],[.06,.037,.004],.002),'glass',.001).add(b,rc([s*.86,o.belt+.0,o.ws-.27],[s*.93,o.belt+.04,o.ws-.27],.016,.016),'trim',.004);for(const z of o.hand)F.add(b,bx([s*(.905),o.belt-.12,z],[.012,.014,.07],.01),'chrome',.002)}
 F.band(b,(x,y,z)=>max(abs(y-.6)-.055,abs(x)-.17,L-.4+z),.012,'plate').band(b,(x,y,z)=>max(abs(y-.44)-.04,abs(x)-.15,L-.4-z),.02,'plate');if(o.rails)for(const s of[-1,1])F.add(b,rc([s*.62,o.h+.035,.1],[s*.62,o.h+.03,-1.55],.016,.016),'chrome',.002).add(b,rc([s*.62,o.h-.02,.1],[s*.62,o.h+.03,.1],.014,.014),'chrome',.002).add(b,rc([s*.62,o.h-.03,-1.55],[s*.62,o.h+.03,-1.55],.014,.014),'chrome',.002);else F.add(b,rc([0,o.h-.02,-.85],[0,o.h+.05,-1.0],.012,.006),'trim',.004);
 const m=F.mesh(F.pr,.026,3400,{cw:1.6,err:.02});const r=F.save(name,[m]);return r}
const only=process.argv[2];const path='src/figs.json';let out=only&&fs.existsSync(path)?JSON.parse(fs.readFileSync(path)):{};
const J={car:()=>car('car',{len:4.5,belt:.93,low:.24,h:1.44,ws:.98,hood:.2,rs:1.5,rfF:.12,rfR:.72,ra:1.05,rb:.95,pil:[-.28],doors:[.78,-.28,-1.12],hand:[-.16,-1.0],wf:1.36,wr:1.36,tail:.77,th:.05}),suv:()=>car('suv',{len:4.7,belt:1.08,low:.3,h:1.74,ws:1.02,hood:.17,rs:2.1,rfF:.3,rfR:1.78,ra:.75,rb:.3,pil:[-.22,-1.12],doors:[.84,-.22,-1.12],hand:[-.1,-1.0],wf:1.42,wr:1.42,tail:.98,th:.1,rails:1})};
for(const k in J)if(!only||only.split(',').includes(k)){const t=Date.now();out[k]=J[k]();console.log(k,Date.now()-t,'ms')}
fs.writeFileSync(path,JSON.stringify(out));console.log((fs.statSync(path).size/1e6).toFixed(2),'MB');
