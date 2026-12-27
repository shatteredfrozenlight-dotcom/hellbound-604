// December: Santa hats for the dead and coloured lights round the street lamps. One draw each. (The snow is in rain.js)
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const MX=1500;
export const season=(d=new Date())=>{const m=d.getMonth(),q=d.getDate();return m==11&&q>=10||m==0&&q<=2};
const tint=(g,c)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3),k=new T.Color(c);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
export class Festive{constructor(scene){this.scene=scene;this.on=false;this.at=[1e9,0]}
 build(){// a cone that flops over, a fur brim and a pompom
  const p=[],n=10,c=new T.ConeGeometry(.118,.30,14,n);{const a=c.attributes.position;for(let i=0;i<a.count;i++){const u=Math.max(0,(a.getY(i)+.15)/.30),b=u*u*1.5;a.setX(i,a.getX(i)+Math.sin(b)*.15*u);a.setY(i,-.15+u*.30*Math.cos(b*.62)+.15)}c.computeVertexNormals()}
  p.push(tint(c,'#b5121c'),tint(new T.TorusGeometry(.112,.030,8,18).rotateX(Math.PI/2).translate(0,.012,0),'#f1efe8'),tint(new T.IcosahedronGeometry(.036,1).translate(.150,.172,0),'#f7f5ee'));
  this.h=new T.InstancedMesh(mergeGeometries(p),new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),48);this.h.frustumCulled=false;this.h.count=0;this.h.castShadow=false;this.scene.add(this.h);
  this.b=new T.InstancedMesh(new T.OctahedronGeometry(.10,1),this.m=new T.MeshBasicMaterial(),MX);// real bulbs are small: full size only where they would otherwise be lost in the distance
  this.m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed*=clamp(distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,cameraPosition)*.05,.3,1.);')};this.b.frustumCulled=false;this.b.layers.set(1);this.scene.add(this.b);this.O=new T.Matrix4().makeRotationX(.10).setPosition(0,.150,.012);this.M=new T.Matrix4();this.V=new T.Vector3()}
 update(on,t,heads,lamps,eaves,x,z,gy){if(!on){if(this.on){this.h.visible=this.b.visible=false;this.on=false}return}if(!this.h)this.build();if(!this.on){this.h.visible=this.b.visible=true;this.on=true}
  let n=0;for(const h of heads){if(n>=48)break;h.updateWorldMatrix(true,false);this.h.setMatrixAt(n++,this.M.multiplyMatrices(h.matrixWorld,this.O))}this.h.count=n;this.h.instanceMatrix.needsUpdate=true;
  const step=Math.floor(t*1.6),mv=Math.hypot(x-this.at[0],z-this.at[1])>9;if(mv){this.at=[x,z];const L=this.L=[];
   // round the nearest lamp posts, and along the eaves of every shop in sight
   for(const l of lamps.map(l=>[Math.hypot(l[0]-x,l[1]-z),l]).filter(l=>l[0]<45).sort((a,b)=>a[0]-b[0]).slice(0,14)){const[u,v]=l[1],g=gy(u,v);for(let j=0;j<26;j++)L.push([u+Math.cos(j*.8)*.17,g+.4+j*.13,v+Math.sin(j*.8)*.17])}
   for(const c of eaves.map(c=>[Math.hypot(c[0]-x,c[1]-z)-Math.max(c[2],c[3]),c]).filter(c=>c[0]<48&&c[1][6]>3.3&&c[1][6]<3.6&&c[1][2]+c[1][3]>4).sort((a,b)=>a[0]-b[0])){const[u,v,hx,hz,C,S,y]=c[1];for(const[ax,az,bx,bz]of[[-hx,-hz,hx,-hz],[hx,-hz,hx,hz],[hx,hz,-hx,hz],[-hx,hz,-hx,-hz]]){const l=Math.hypot(bx-ax,bz-az),n=Math.floor(l/.62);for(let j=0;j<n&&L.length<MX;j++){const k=(j+.5)/n,e=1.02,lx=(ax+(bx-ax)*k)*e,lz=(az+(bz-az)*k)*e,wx=u+lx*C+lz*S,wz=v-lx*S+lz*C;if(Math.hypot(wx-x,wz-z)<48)L.push([wx,y-.06-.10*Math.abs(Math.sin(k*n*.5)),wz])}}if(L.length>=MX)break}
   L.forEach((l,i)=>this.b.setMatrixAt(i,this.M.makeTranslation(...l)));this.b.count=L.length;this.b.instanceMatrix.needsUpdate=true}
  if(mv||step!=this.st){this.st=step;const C=this.C??=['#ff3524','#2bff5a','#ffc23a','#3f8dff','#ff4fd0'].map(c=>new T.Color(c)),k=this.c??=new T.Color();for(let i=0;i<this.L.length;i++)this.b.setColorAt(i,k.copy(C[i%5]).multiplyScalar((i+step)%3?4.2:.7));if(this.b.instanceColor)this.b.instanceColor.needsUpdate=true}}}
