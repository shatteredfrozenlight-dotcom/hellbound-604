// So that no two in a crowd look alike: what each of the dead was wearing that day, and the caps, toques, headphones and
// backpacks they never took off. Those are drawn in one go per kind, however many are about.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {closeTex,WET,RIM} from './skin.js';
const PI=Math.PI,fr=x=>x-Math.floor(x),MAX=40;
const TOP=['#3a3f46','#26344f','#4d5534','#5c2430','#8f6a26','#8a4a2a','#2d5a5c','#a39a86','#6d7178','#3f2f4c','#25282c','#7c8c9c','#6b3f34','#35513f'],LEG=['#33456a','#343a46','#6d6047','#50555c','#3a2f28','#5d7391','#3a4a6a','#3d4048'];
const HAIR=['#ffffff','#5a5550','#e8b878','#b4b6bc','#d08a58','#ffffff','#7a6a5c'];
// how pale each figure's painted cloth is: [top, trousers] brings every one of them to the same starting point
const BASE={zA:[12.5,12],zB:[13,13],zC:[9.5,12],zD:[7,12],wA:[15,15],wB:[5.6,14],cvA:[1.55,1.7],cvB:[1.35,1.7]};
const dye=(h,k)=>new T.Color(h).multiplyScalar(k),pick=(L,x)=>L[Math.floor(fr(x)*L.length)];
// i: the figure's number. Returns what manMat needs
export function look(k,i){const b=BASE[k];if(!b)return null;const a=pick(TOP,i*.6180+.13*k.charCodeAt(1)),l=pick(LEG,i*.4142+.21*k.charCodeAt(1)),h=k=='wB'?fr(i*.37)<.5:0,suit=k=='wA',p=fr(i*.7321+.4),n=suit?(p<.4?4:0):k=='wB'?0:p<.18?1:p<.40?2:p<.55?3:0;
 const c=suit?pick(['#3a3f46','#2a3040','#4a4238','#2b2c30','#51565c'],i*.6180):a;
 return{plain:h?0:.86,cloth:h?'#f2e6e0':dye(c,b[0]),leg:dye(suit?c:l,b[1]),hair:pick(HAIR,i*.7549),pat:[n,n==4?34:n==1?9:n==2?7:1,1.27,!n?0:n==4?.35:n==3?.9:.62],patC:dye(n==4?'#8d929a':pick(TOP,i*.2718+.5),b[0]*(n==1?1.25:1))}}
// ---- things worn
const tint=(g,c,f)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3),k=new T.Color(c);for(let i=0;i<n;i++){const s=f?f(g.attributes.position,i):1;a.set([k.r*s,k.g*s,k.b*s],i*3)}g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
const bend=(g,f)=>{const p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){f(v.fromBufferAttribute(p,i));p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g};
const W='#ffffff';
// a soft box: packed cloth, not a crate
export const soft=(x,y,z,sx,sy,sz,c)=>tint(bend(new T.BoxGeometry(2,2,2,6,7,4),v=>{const n=Math.pow(Math.abs(v.x)**5+Math.abs(v.y)**5+Math.abs(v.z)**5,-.2);v.multiplyScalar(n);const sag=1+.10*Math.max(0,-v.y);v.set(x+v.x*sx*sag,y+v.y*sy,z+v.z*sz*sag)}),c);
export const strap=(P,r,c)=>tint(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p=>new T.Vector3(...p))),16,r,5),c);
const MAKE={
 cap:()=>{const seam=(p,i)=>{const a=Math.atan2(p.getX(i),p.getZ(i));return .82+.18*Math.min(1,Math.abs(Math.sin(a*3))*6)};
  const d=bend(new T.SphereGeometry(1,24,8,0,PI*2,0,PI*.5),v=>{const y=Math.max(0,v.y);v.set(v.x*.098,Math.pow(y,.86)*.098,v.z*.119);if(v.z<0)v.y+=.008*y});
  const b=bend(new T.CylinderGeometry(1,1,.05,20,3,false,PI*.68,PI*.64),v=>{const r=Math.hypot(v.x,v.z),z=-v.z;v.set(v.x*.098,v.y*.1-.010*Math.pow(Math.abs(v.x),2)*2.6,-(.052+z*.118)*Math.min(1,r));v.y-=Math.max(0,z-.5)*.016});
  return[tint(d,W,seam),tint(b,'#b9b9b9'),tint(new T.SphereGeometry(.008,8,5).translate(0,.099,0),'#c8c8c8'),tint(new T.TorusGeometry(1,.022,5,24).rotateX(PI/2).scale(.0985,.1,.1195),'#8e8e8e')]},
 toque:()=>{const rib=(p,i)=>.72+.28*(.5+.5*Math.sin(Math.atan2(p.getX(i),p.getZ(i))*18));
  const d=bend(new T.SphereGeometry(1,54,10,0,PI*2,0,PI*.55),v=>{const a=Math.atan2(v.x,v.z),q=1+.018*Math.sin(a*18);v.set(v.x*.104*q,v.y*.122,v.z*.122*q)});
  const c=bend(new T.TorusGeometry(1,.11,6,54).rotateX(PI/2),v=>{const a=Math.atan2(v.x,v.z),q=1+.016*Math.sin(a*18);v.set(v.x*.1*q,v.y*.25,v.z*.119*q)});
  const pm=bend(new T.IcosahedronGeometry(.034,2),v=>{const n=Math.sin(v.x*410)*Math.sin(v.y*390+1)*Math.sin(v.z*430+2);v.multiplyScalar(1+.22*n);v.y+=.135});return[tint(d,W,rib),tint(c,'#d9d9d9',rib),tint(pm,'#f4efe4')]},
 cans:()=>{const h=new T.TorusGeometry(.098,.0085,8,24,PI).scale(1,1.08,1.7),g=[tint(h,W)];for(const s of[-1,1])g.push(tint(new T.CylinderGeometry(.036,.040,.026,16).rotateZ(PI/2).translate(s*.103,-.012,0),W),tint(new T.TorusGeometry(.028,.012,6,16).rotateY(PI/2).translate(s*.088,-.012,0),'#3a3a3e'),tint(new T.CylinderGeometry(.020,.020,.004,12).rotateZ(PI/2).translate(s*.118,-.012,0),'#8a8a90'));return g},
 pack:()=>{const rb=soft;
  const g=[rb(0,-.02,.085,.145,.205,.075,W),rb(0,-.10,.150,.112,.090,.030,'#cfcfcf'),rb(0,.10,.142,.10,.012,.018,'#7d7d7d')];
  for(const s of[-1,1])g.push(tint(new T.TubeGeometry(new T.CatmullRomCurve3([[s*.075,.17,.05],[s*.088,.235,-.055],[s*.095,.17,-.165],[s*.118,.02,-.168],[s*.150,-.09,-.06],[s*.125,-.15,.05]].map(p=>new T.Vector3(...p))),16,.0125,5),'#5a5a5e'));return g}};
const AT={cap:['head',.142,.006,.02],toque:['head',.140,.012,.16],cans:['head',.098,.022,-.06],pack:['chest',.055,.105,0]};
const DYES={cap:['#8a2a26','#22304c','#2a2c30','#c8bfa8','#2f5a3c','#b8642a'],toque:['#8c2f2a','#2c4a6b','#d8cfb8','#3a4a34','#2b2d31','#b98a2c'],cans:['#26282c','#d8d6d0','#7c2a30'],pack:['#2c3340','#5c3a2a','#3c4a34','#702c2c','#2a2c30','#2f5560']};
// who might wear what, and how often
const WHO={zA:[['cap',.24],['toque',.16],['cans',.10]],zD:[['cap',.30],['toque',.30],['cans',.12]],wA:[['cans',.22]],zC:[['toque',.30]],zB:[],wB:[],cvA:[['cap',.26],['toque',.26]],cvB:[['toque',.28]]},PACK={zA:.26,zB:.30,zC:.24,wB:.10,cvA:.2,cvB:.3};
export function worn(k,i){const o=[],r=fr(i*.5497+k.charCodeAt(1)*.171);let s=0;for(const[n,p]of WHO[k]||[]){s+=p;if(r<s){o.push(n);break}}if(fr(i*.3819+.27)<(PACK[k]||0))o.push('pack');return o.map(n=>({n,c:new T.Color(pick(DYES[n],i*.7236+.2)).multiplyScalar(1.15)}))}
const mat=()=>{const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,envMapIntensity:.8,side:2});m.customProgramCacheKey=()=>'worn';m.onBeforeCompile=s=>{s.uniforms.uCl={value:closeTex()};s.uniforms.uWet=WET;s.uniforms.uRim=RIM;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vQ,vQN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position;vQN=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vQ,vQN;uniform sampler2D uCl;uniform vec3 uWet,uRim;float cl_;').replace('#include <color_fragment>','#include <color_fragment>\n{vec3 w=abs(vQN);cl_=texture2D(uCl,(w.y>max(w.x,w.z)?vQ.xz:w.x<w.z?vQ.xy:vQ.zy)*19.).r;diffuseColor.rgb*=(.58+.62*cl_)*(1.-.40*uWet.x);}')
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness-.34*uWet.x;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat fr=pow(1.-min(1.,abs(dot(normal,normalize(vViewPosition)))),3.);totalEmissiveRadiance+=(uRim*.35+vec3(.09,.13,.20))*fr;')};return m};
export class Wardrobe{constructor(scene){this.L={};const m=mat();for(const n in MAKE){const q=this.L[n]=new T.InstancedMesh(mergeGeometries(MAKE[n]()),m,MAX);q.frustumCulled=false;q.count=0;q.visible=false;q.castShadow=false;q.setColorAt(0,new T.Color());const[,y,z,rx]=AT[n];q.O=new T.Matrix4().makeRotationX(rx).setPosition(0,y,z);scene.add(q)}this.M=new T.Matrix4()}
 // after everyone has been posed. hats: false while something else is on their heads
 update(cast,cx,cz,hats=true){for(const n in this.L)this.L[n].count=0;for(const r of cast){if(!r.worn?.length||!r.root.visible)continue;const p=r.root.position;if(Math.hypot(p.x-cx,p.z-cz)>62)continue;
   for(const w of r.worn){const q=this.L[w.n],on=AT[w.n][0];if(q.count>=MAX||on=='head'&&(!hats||r.cut?.includes('head')))continue;const b=r.B[on];b.updateWorldMatrix(true,false);q.setMatrixAt(q.count,this.M.multiplyMatrices(b.matrixWorld,q.O));q.setColorAt(q.count++,w.c)}}
  for(const n in this.L){const q=this.L[n];q.visible=q.count>0;if(q.count){q.instanceMatrix.needsUpdate=true;q.instanceColor.needsUpdate=true}}}}
