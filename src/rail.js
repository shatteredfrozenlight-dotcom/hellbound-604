// The SkyTrain outside downtown: one smooth line of track on its columns, a train standing in the station, and the station itself.
// Everything is swept along the real track (OpenStreetMap), so deck, platforms, roof and train all follow the same curve.
import * as T from 'three';
const {sin,cos,abs,max,min,hypot,floor,ceil,PI}=Math;
export const DECK=8.6;// height of the running surface
const RAIL=DECK+.72,PLAT=DECK+1.62,ROOF=DECK+5.3;
// ---- lines
// the map cuts a line wherever a switch or a bridge starts: put the pieces back together, straightest way first
function chains(rail){const L=rail.map(l=>l.slice()),near=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])<.7,dir=(a,b)=>{const l=hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l]};
 for(let go=true;go;){go=false;let best=null,bs=.86;
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)for(const a of[0,1])for(const b of[0,1]){const A=L[i],B=L[j],ea=a?A.at(-1):A[0],eb=b?B.at(-1):B[0];if(!near(ea,eb))continue;const u=a?dir(A.at(-2),ea):dir(A[1],ea),v=b?dir(eb,B.at(-2)):dir(eb,B[1]),k=u[0]*v[0]+u[1]*v[1];if(k>bs){bs=k;best=[i,j,a,b]}}
  if(best){const[i,j,a,b]=best,A=a?L[i]:L[i].reverse(),B=b?L[j].reverse():L[j];L[i]=[...A,...B.slice(1)];L.splice(j,1);go=true}}
 return L}
// round the corners off, then measure it out: [x, z, along x, along z, metres so far]
function path(l){let p=l.filter((q,i)=>!i||hypot(q[0]-l[i-1][0],q[1]-l[i-1][1])>.4);
 for(let n=0;n<3;n++){const o=[p[0]];for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],d=hypot(b[0]-a[0],b[1]-a[1]),t=min(.25,9/d);if(i>1)o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);if(i<p.length-1)o.push([b[0]-(b[0]-a[0])*t,b[1]-(b[1]-a[1])*t])}o.push(p.at(-1));p=o}
 let s=0;const c=p.map((q,i)=>{if(i)s+=hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]);return s});
 const at=d=>{d=max(0,min(s,d));let i=1;while(i<c.length-1&&c[i]<d)i++;const u=(d-c[i-1])/(c[i]-c[i-1]||1);return[p[i-1][0]+(p[i][0]-p[i-1][0])*u,p[i-1][1]+(p[i][1]-p[i-1][1])*u]};
 const dirAt=d=>{const a=at(d-2.5),b=at(d+2.5),l=hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l]};
 return{len:s,at,dir:dirAt,
  // where to cut it: often on a bend, seldom on a straight
  cuts(a,b,most=14){const o=[a];let d=a;while(d<b-.01){let n=most;const u=dirAt(d);while(n>3){const v=dirAt(d+n),w=dirAt(d+n/2);if(u[0]*v[0]+u[1]*v[1]>.9988&&u[0]*w[0]+u[1]*w[1]>.9996)break;n*=.6}d=min(b,d+n);if(b-d<1)d=b;o.push(d)}return o}}}
export function skytrain(k,c){
 const{box,put,beam,at,cellAt,isRoad,neon,detail,solid,clear,col}=k;if(!c.rail.length)return;
 const own=chains(c.rail).map(path).filter(p=>p.len>30).sort((a,b)=>b.len-a.len);
 // a cross-section [sideways, height] drawn along the track from a to b, in short lengths so far ones can be skipped
 const sweep=(m,p,a,b,sec,color,glow=1,cap=true,most)=>{const D=p.cuts(max(0,a),min(p.len,b),most),n=sec.length;let area=0;for(let i=0;i<n;i++){const q=sec[i],r=sec[(i+1)%n];area+=q[0]*r[1]-r[0]*q[1]}const S=area>0?sec:sec.slice().reverse();
  for(let s=0;s<D.length-1;s+=6){const d=D.slice(s,s+7);if(d.length<2)break;const P=[],N=[],I=[];
   const F=d.map(e=>[p.at(e),p.dir(e)]),X=(f,q)=>[f[0][0]-f[1][1]*q[0],q[1],f[0][1]+f[1][0]*q[0]];
   for(let i=0;i<n;i++){const q=S[i],r=S[(i+1)%n],l=hypot(r[0]-q[0],r[1]-q[1]);if(l<1e-4)continue;const nx=(r[1]-q[1])/l,ny=-(r[0]-q[0])/l,o=P.length/3;for(const f of F){P.push(...X(f,q),...X(f,r));for(let t=0;t<2;t++)N.push(-f[1][1]*nx,ny,f[1][0]*nx)}for(let j=0;j<F.length-1;j++){const v=o+j*2;I.push(v,v+1,v+2,v+1,v+3,v+2)}}
   if(cap)for(const e of[0,1]){if(e?s+7<D.length:s>0)continue;const f=F[e?F.length-1:0],o=P.length/3,T3=T.ShapeUtils.triangulateShape(S.map(q=>new T.Vector2(...q)),[]);for(const q of S){P.push(...X(f,q));N.push(f[1][0]*(e?1:-1),0,f[1][1]*(e?1:-1))}for(const[x,y,z]of T3)e?I.push(o+x,o+z,o+y):I.push(o+x,o+y,o+z)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(N),3));
   // triangles must face the way their normals point
   {const p0=P,A=I;for(let i=0;i<A.length;i+=3){const[a,b,e]=[A[i]*3,A[i+1]*3,A[i+2]*3],ux=p0[b]-p0[a],uy=p0[b+1]-p0[a+1],uz=p0[b+2]-p0[a+2],vx=p0[e]-p0[a],vy=p0[e+1]-p0[a+1],vz=p0[e+2]-p0[a+2];if((uy*vz-uz*vy)*N[a]+(uz*vx-ux*vz)*N[a+1]+(ux*vy-uy*vx)*N[a+2]<0){const t=A[i+1];A[i+1]=A[i+2];A[i+2]=t}}}
   g.setIndex(I);put(m,g,color,glow)}};
 const rect=(a,b,y,Y)=>[[a,y],[b,y],[b,Y],[a,Y]];
 // ---- which track runs through the station, and the one beside it
 let main=null,s0=0,bd=1e9;for(const p of own)for(let d=30;d<p.len-30;d+=1.5){const q=p.at(d),e=hypot(q[0]-c.arr[0],q[1]-c.arr[1]);if(e<bd-.3){bd=e;main=p;s0=d}}
 let two=0;if(main){const o=[];for(let e=-24;e<=24;e+=6){const q=main.at(s0+e),u=main.dir(s0+e);let b=9,w=0;for(const p of own)if(p!=main)for(let d=0;d<p.len;d+=1){const r=p.at(d),dx=r[0]-q[0],dz=r[1]-q[1],al=dx*u[0]+dz*u[1],sd=-dx*u[1]+dz*u[0];if(abs(al)<.8&&abs(sd)<b&&abs(sd)>2){b=abs(sd);w=sd}}if(w)o.push(w)}if(o.length>5)two=o.sort((a,b)=>a-b)[o.length>>1]}
 const lo=min(0,two)-1.62,hi=max(0,two)+1.62,A=s0-23,B=s0+23,PW=3.7;
 // ---- the deck: a box girder with low walls, two running rails and the drive rail between them
 const post=(x,z,ry,half)=>{at(x,z,ry,()=>{box('flat',0,-3,0,1.25,DECK+1.1,1.25,'#a9aaa6');const g=new T.CylinderGeometry(1.0,.62,1.1,4,1);g.rotateY(PI/4);g.scale(half/.707,1,1.05/.99);g.rotateY(PI/2);g.translate(0,DECK-1.45,0);put('flat',g,'#b1b2ae');box('flat',0,0,0,1.7,.5,1.7,'#9c9d99')});if(cellAt(x,z))col(x,z,1.3,1.3,DECK,ry)};
 for(const p of own){sweep('flat',p,0,p.len,[[-1.6,DECK+.35],[-1.6,DECK],[-.85,DECK-1],[.85,DECK-1],[1.6,DECK],[1.6,DECK+.35]],'#b9bab6');
  for(const e of[-1,1])sweep('flat',p,0,p.len,rect(e*1.6-(e>0?.16:0),e*1.6+(e>0?0:.16),DECK+.35,DECK+.95),'#c3c4c0',1,true);
  detail(1);for(const e of[-.72,.72])sweep('metal',p,0,p.len,rect(e-.05,e+.05,DECK+.35,DECK+.5),'#8a8f94',1,false);sweep('metal',p,0,p.len,rect(-.16,.16,DECK+.35,DECK+.42),'#6e7378',1,false);detail(0);
  for(let d=9;d<p.len;d+=25){for(const e of[0,-4,4,-8,8]){const s=d+e;if(s<0||s>p.len)continue;const[x,z]=p.at(s),u=p.dir(s);if(isRoad(x,z)||solid(x,z,1.4)||clear(x,z,1)||hypot(x-c.arr[0],z-c.arr[1])<3.5)continue;post(x,z,-Math.atan2(u[1],u[0]),1.45);break}}}
 if(!main)return;
 // ---- the train. It stands on the main track, every car turned to its own bit of the curve
 const N=4,CL=16.2,GAP=.55;for(let i=0;i<N;i++){const s=s0+(i-(N-1)/2)*(CL+GAP)-1,a=main.at(s-5.4),b=main.at(s+5.4),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,ry=-Math.atan2(b[1]-a[1],b[0]-a[0]),end=i==0?-1:i==N-1?1:0;at(x,z,ry,()=>car(end,i))}
 function car(end,n){const h=CL/2,w=1.28,y0=RAIL+.35,y1=RAIL+3.35,sec=[[-w+.12,y0],[-w,y0+.35],[-w,y1-.55],[-w+.28,y1-.12],[-w+.7,y1],[w-.7,y1],[w-.28,y1-.12],[w,y1-.55],[w,y0+.35],[w-.12,y0]];
  // body: straight through, with a raked nose on the end cars
  const body=(xs,color,m='metal')=>{const P=[],I=[],q=sec.length;const V=(x,f,i)=>{const[a,b]=sec[i];return[x+(f?f*(b-y0)*-.30*Math.sign(x):0),b,a*(f?1-.10*f:1)]};for(let r=0;r<xs.length-1;r++)for(let i=0;i<q;i++){const j=(i+1)%q,o=P.length/3;P.push(...V(...xs[r],i),...V(...xs[r],j),...V(...xs[r+1],i),...V(...xs[r+1],j));I.push(o,o+2,o+1,o+1,o+2,o+3)}for(const e of[0,xs.length-1]){const o=P.length/3;for(let i=0;i<q;i++)P.push(...V(...xs[e],i));for(let i=1;i<q-1;i++)e?I.push(o,o+i+1,o+i):I.push(o,o+i,o+i+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.setIndex(I);const f=g.toNonIndexed();f.computeVertexNormals();
   {const p=f.attributes.position,q=f.attributes.normal;let s=0;for(let i=0;i<p.count;i++)s+=q.getZ(i)*p.getZ(i)+q.getY(i)*(p.getY(i)-(y0+y1)/2);if(s<0){const a=p.array;for(let i=0;i<a.length;i+=9)for(let j=0;j<3;j++){const t=a[i+3+j];a[i+3+j]=a[i+6+j];a[i+6+j]=t}f.computeVertexNormals()}}put(m,f,color)};
  const xs=[];if(end<0)xs.push([-h-.5,1],[-h+1.5,0]);else xs.push([-h,0]);if(end>0)xs.push([h-1.5,0],[h+.5,1]);else xs.push([h,0]);body(xs,'#e9edef');
  const a=end<0?-h+1.9:-h+.35,b=end>0?h-1.9:h-.35,L=b-a,m=(a+b)/2,dark=n==2;
  box('metal',m,RAIL-.12,0,L-2,.5,2.1,'#26292c');for(const e of[-1,1])for(const t of[-1,1])for(const q of[-.8,.8])box('metal',e*h*.62+q,RAIL-.2,t*.72,.62,.62,.14,'#1b1d1f');
  for(const e of[-1,1]){const z=e*(w+.02);box('metal',m,y0+1.05,z,L,1.32,.04,'#15191e');// one long dark window band, lit from inside where the power still holds
   for(let x=a+.35,i=0;x<b-.9;x+=1.62,i++){const door=i%4==2;if(door){box('metal',x+.62,y0+.12,z+e*.03,1.36,2.42,.05,'#c3c9cd');for(const t of[-1,1])box(dark?'metal':'glow',x+.62+t*.33,y0+.95,z+e*.07,.5,1.3,.03,dark?'#1a2128':'#ffe6b8',0,dark?1:.62)}else if((i*7+n*3)%5||!dark)box(dark&&i%3?'metal':'glow',x+.62,y0+1.16,z+e*.035,1.34,1.08,.04,dark&&i%3?'#1f2932':'#ffe6b8',0,dark&&i%3?1:.62)}
   box('metal',m,y0+.55,z+e*.005,L,.30,.04,'#1c57b0');box('metal',m,y0+.41,z+e*.005,L,.12,.04,'#f2c21a')}
  for(const u of[-.27,.27])box('metal',m+u*L,y1-.03,0,2.9,.30,1.5,'#aeb5b9');
  if(end){const X=end*(h+.02);at0(X,end,y0)}
  if(n<N-1)box('metal',h+GAP/2,y0+.1,0,GAP+.3,2.7,2.0,'#1c1e20')}
 function at0(X,e,y0){// the face: raked windscreen, route sign, two lamps
  const pl=(y,h,w,c,m='metal',o=.0,kk=1)=>{const g=new T.BoxGeometry(.05,h,w);g.rotateZ(e*Math.atan(.30));g.translate(X+e*(.51-(y+h/2-y0)*.30+o),y+h/2,0);put(m,g,c,kk)};pl(y0+1.0,1.25,2.02,'#0f1418');pl(y0+2.34,.32,1.5,'#ffb43a','glow',.02,.9);pl(y0+.45,.3,2.2,'#1c57b0');for(const t of[-1,1]){const g=new T.CylinderGeometry(.15,.15,.08,12);g.rotateZ(PI/2);g.translate(X+e*(.5-.62*.30+.05),y0+.62,t*.82);put('glow',g,e>0?'#fff3d6':'#ff3322',1.5)}}
 // ---- the station: platforms either side, a glass back wall, and one long roof carried on ribs
 let pn=0;const side=[[lo-PW,lo,-1],[hi,hi+PW,1]];
 for(const[a,b,e]of side){sweep('flat',main,A,B,rect(a,b,PLAT-.55,PLAT),'#cbccc8',1,true,8);const edge=e<0?b:a,back=e<0?a:b;
  sweep('metal',main,A,B,rect(edge+(e<0?-.5:.12),edge+(e<0?-.12:.5),PLAT,PLAT+.03),'#f0c419',1,false,8);
  sweep('flat',main,A,B,rect(back+(e<0?-.16:0),back+(e<0?0:.16),PLAT-1.1,PLAT+.55),'#8d959a',1,true,8);
  for(let s=A+1.6;s<B-1;s+=3.2){const[x,z]=main.at(s),u=main.dir(s),ry=-Math.atan2(u[1],u[0]),X=x-u[1]*back,Z=z+u[0]*back;if(++pn%4==0)box('glass',X,PLAT+.55,Z,3.0,1.75,.07,'#bcd7dc',ry,.9,()=>[.02,.05,.01,.01]);else for(const y of[.95,1.3])box('metal',X,PLAT+y,Z,3.1,.06,.06,'#77838a',ry);box('metal',X,PLAT+2.3,Z,3.2,.09,.12,'#5d676d',ry);const q=main.at(s-1.6),v=main.dir(s-1.6);box('metal',q[0]-v[1]*back,PLAT+.5,q[1]+v[0]*back,.1,1.85,.13,'#5d676d',-Math.atan2(v[1],v[0]))}
  // benches, a map board, lamps under the roof
  detail(1);for(const o of[-14,-4,7,16]){const s=s0+o,[x,z]=main.at(s),u=main.dir(s),ry=-Math.atan2(u[1],u[0]),t=back-e*.75;box('metal',x-u[1]*t,PLAT+.42,z+u[0]*t,2.6,.08,.5,'#5b4a3a',ry);for(const q of[-1,1])box('metal',x-u[1]*t+u[0]*q,PLAT,z+u[0]*t+u[1]*q,.08,.42,.42,'#3a3f43',ry)}detail(0);
  {const s=s0+1.4,[x,z]=main.at(s),u=main.dir(s),ry=-Math.atan2(u[1],u[0]),t=back-e*.2;box('glow',x-u[1]*t,PLAT+.8,z+u[0]*t,1.5,1.2,.06,'#cfe6ff',ry,.55)}
  const lm=(a+b)/2;sweep('glow',main,A+1.5,B-1.5,rect(lm-.09,lm+.09,ROOF-.62,ROOF-.55),'#fff0cf',1.05,false,8)}
 // the roof: a shallow arch from one back wall to the other
 const mid=(lo+hi)/2,half=(hi-lo)/2+PW+.7,arc=(t,o=0)=>[mid+t*half,ROOF+o+(1-t*t)*2.1],up=[],dn=[];for(let i=0;i<=10;i++){const t=i/5-1;up.push(arc(t,.16));dn.push(arc(t))}
 for(let i=0;i<10;i++)sweep(i==4||i==5?'glass':'metal',main,A-1.2,B+1.2,[dn[i],dn[i+1],up[i+1],up[i]],i==4||i==5?'#9fc3d0':'#dfe4e6',1,true,8);
 for(const t of[-1,1])sweep('metal',main,A-1.2,B+1.2,rect(mid+t*half-.1,mid+t*half+.1,ROOF-.22,ROOF+.3),'#2a6fc4',1,true,8);
 for(let s=A+.6;s<=B-.5;s+=7.3){const[x,z]=main.at(s),u=main.dir(s),W=(q,y)=>[x-u[1]*q,y,z+u[0]*q],ry=-Math.atan2(u[1],u[0]);let p=null;for(let i=0;i<=8;i++){const q=arc(i/4-1,-.12),w=W(...q);if(p)beam('metal',p,w,.2,'#77838a');p=w}
  for(const[a,b,e]of side){const back=(e<0?a:b)-e*.12,q=W(back,0),f=W(back-e*1.7,0);box('metal',q[0],PLAT,q[2],.22,ROOF-PLAT+.35,.22,'#77838a',ry);beam('metal',W(back,PLAT+2.5),W(back-e*1.7,arc((back-e*1.7-mid)/half)[1]-.1),.13,'#77838a');
   // what holds the platform up: a leg to the street where there is room for one
   const g=W((a+b)/2+e*.4,0),ok=!isRoad(g[0],g[2])&&!solid(g[0],g[2],.9)&&!clear(g[0],g[2],1)&&cellAt(g[0],g[2])&&hypot(g[0]-c.arr[0],g[2]-c.arr[1])>2.6;beam('flat',W(e<0?lo+1:hi-1,PLAT-1.0),W(back,PLAT-.85),.55,'#a9aaa6');if(ok){box('flat',g[0],0,g[2],.6,PLAT-1.1,.6,'#a9aaa6',ry);col(g[0],g[2],.7,.7,7,ry)}}}
 for(const[a,b,e]of side){const[x,z]=main.at(s0),u=main.dir(s0),t=(e<0?a:b)+e*.35;neon(c.stn.toUpperCase(),'#58b4ff',x-u[1]*t,PLAT-.2,z+u[0]*t,-Math.atan2(u[1],u[0]),false)}}
// the halls at street level under it: glass, a lit ticket floor and the blue band
export function hall({box,lcol},w,d){const H=6.1;box('flat',0,0,0,w+.2,.35,d+.2,'#8f918e');box('flat',0,.35,0,w-.3,H-1.2,d-.3,'#3b4248');
 for(const[l,o,ry]of[[w,d/2,0],[d,w/2,PI/2]])for(const e of[-1,1]){const n=max(1,Math.round(l/2.3)),s=l/n;for(let i=0;i<=n;i++){const t=-l/2+i*s;box('metal',ry?e*o:t,.3,ry?t:e*o,.16,H-1,.16,'#4b555b')}for(let i=0;i<n;i++){const t=-l/2+(i+.5)*s,lit=(i*5+(e>0?2:0))%4;if(lit)box('glass',ry?e*(o-.03):t,.35,ry?t:e*(o-.03),ry?.05:s-.2,2.75,ry?s-.2:.05,'#ffe9c4',0,1.15,()=>[.02+(i%3)*.33,.05,.09,.012]);else box('metal',ry?e*(o-.02):t,.35,ry?t:e*(o-.02),ry?.08:s-.2,2.75,ry?s-.2:.08,'#6e7a80');box('glass',ry?e*(o-.03):t,3.25,ry?t:e*(o-.03),ry?.05:s-.2,1.9,ry?s-.2:.05,'#a9c8d0',0,.85,()=>[.02,.05,.01,.01])}box('metal',ry?e*o:0,3.1,ry?0:e*o,ry?.2:l,.16,ry?l:.2,'#4b555b')}
 box('flat',0,H-.85,0,w+.1,.5,d+.1,'#1c57b0');box('flat',0,H-.35,0,w+1.1,.35,d+1.1,'#d2d4d0');lcol(0,0,w,d,H)}
