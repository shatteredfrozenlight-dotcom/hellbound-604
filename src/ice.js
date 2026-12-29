// Ice you can look into: clear and dark where it is thick, split by cracks that hang pale veils inside it, frosted white where it faces the sky and
// where it stands in the street. On Best the street behind really bends through it.
import * as T from 'three';
import {FT,SEE} from './frost.js';
import {FCOL} from './world.js';
const N=`float ih(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float in3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ih(i),ih(i+vec3(1,0,0)),f.x),mix(ih(i+vec3(0,1,0)),ih(i+vec3(1,1,0)),f.x),f.y),mix(mix(ih(i+vec3(0,0,1)),ih(i+vec3(1,0,1)),f.x),mix(ih(i+vec3(0,1,1)),ih(i+1.),f.x),f.y),f.z);}`;
// size: how fine the cracks are. base 1: it grows out of the ground, so its foot is packed with snow
export function ice(size=1,base=0){const m=new T.MeshStandardMaterial({color:'#ffffff',roughness:.08,metalness:0,envMapIntensity:1.5,transparent:true,opacity:1,side:2,flatShading:true});m.customProgramCacheKey=()=>'ice';const u=m.userData.see={uK:{value:size},uBs:{value:base},uFT:FT,uAu:FCOL,...SEE};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vI,vL;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;vI=position;\n#ifdef USE_INSTANCING\nvI=(instanceMatrix*vec4(position,0.)).xyz+instanceMatrix[3].xyz*.37;\n#endif');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vI,vL;uniform float uK,uBs,uSeeK;uniform vec2 uSeeR;uniform sampler2D uFT,uSee;uniform vec3 uAu;float iF,iC,iW;vec3 iT;`)
 .replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 V=normalize(vViewPosition),fn_=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));iF=pow(1.-abs(dot(fn_,V)),2.4);
  vec3 w=normalize(cross(dFdx(vI),dFdy(vI)))*vec3(1.),aw=abs(w),d=V*mat3(viewMatrix);if(dot(w,d)<0.)w=-w;
  // look a little way in, twice, for cracks at different depths
  vec3 a=vI*uK-d*.10,b=vI*uK-d*.34;vec2 qa,qb,q0;if(aw.x>aw.y&&aw.x>aw.z){q0=vI.zy;qa=a.zy;qb=b.zy;}else if(aw.y>aw.z){q0=vI.xz;qa=a.xz;qb=b.xz;}else{q0=vI.xy;qa=a.xy;qb=b.xy;}
  vec4 A=texture2D(uFT,qa*.42),B=texture2D(uFT,qb*.27+.37),F=texture2D(uFT,q0*uK*.55+.61);
  iC=clamp(A.g*.95+B.g*.55,0.,1.);float up=clamp(w.y,0.,1.),ft=uBs*smoothstep(.22,.0,vL.y);
  iW=clamp(smoothstep(.55,1.05,F.r*.55+up*.62+ft*.85+iF*.42+F.b*.28),0.,1.);
  vec3 deep=mix(vec3(.004,.028,.070),vec3(.018,.115,.205),B.b),k=mix(deep,vec3(.40,.60,.74),iC*.62);k=mix(k,vec3(.62,.75,.85),iW*.85);
  if(uSeeK<.5)k+=vec3(.030,.095,.150)*(.4+B.b)*(1.-iW);vec3 tint=diffuseColor.rgb;diffuseColor.rgb=k*mix(vec3(1.),tint,.45);iT=mix(uAu,tint,.35);
  float al=clamp(.50+.32*iF+.45*iC+.5*iW,0.,1.);
  if(uSeeK>.5){vec2 o=(fn_.xy*(.030+.075/(1.+vViewPosition.z*.22))+(A.b-.5)*.018)*vec2(1.,1.4),p=gl_FragCoord.xy*uSeeR;vec3 bg=vec3(texture2D(uSee,p-o*.96).r,texture2D(uSee,p-o).g,texture2D(uSee,p-o*1.05).b);iT=mix(iT,vec3(1.),0.);
   // what comes through has lost its red on the way
   sB=min(bg,vec3(4.))*mix(vec3(.46,.70,.80),vec3(.72,.88,.94),iF)*(1.-iW*.92)*(1.-iC*.62)*.92;al=1.;}
  diffuseColor.a*=al;}`)
 .replace('float iF,iC,iW;vec3 iT;','float iF,iC,iW;vec3 iT,sB=vec3(0.);')
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.07,.62,iW);')
 .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=sB+iT*(.008+.20*iF*(1.-iW*.6)+.13*iC*(1.-iW));')};return m}
// a crystal: six uneven sides and a chiselled, off-centre point. more: smaller ones leaning out round its foot, as they grow in the wild
export function crystal(seed=3,more=0){let s=seed;const r=()=>(s=s*16807%2147483647)/2147483647,V=[];
 const one=(ox,oz,k,h,lx,lz)=>{const P=[],n=6,R=[],a0=r()*6;for(let i=0;i<n;i++)R.push((.15+.12*r())*k);for(const[y,q]of[[0,1.02],[.38,1.05],[.70,.80]])for(let i=0;i<n;i++){const a=a0+i/n*6.283+.35*r()*(y?0:1),yy=(y+(y?.13*(r()-.5):0))*h;P.push([ox+Math.cos(a)*R[i]*q+lx*yy,yy,oz+Math.sin(a)*R[i]*q+lz*yy])}
  const tip=[ox+.07*k+lx*h,h,oz-.05*k+lz*h];for(let l=0;l<2;l++)for(let i=0;i<n;i++){const j=(i+1)%n,a=P[l*n+i],b=P[l*n+j],c=P[l*n+n+i],d=P[l*n+n+j];V.push(...a,...c,...b,...b,...c,...d)}for(let i=0;i<n;i++)V.push(...P[2*n+i],...tip,...P[2*n+(i+1)%n])};
 one(0,0,1,1,0,0);for(let i=0;i<more;i++){const a=i/more*6.283+r(),d=.15+.08*r();one(Math.cos(a)*d,Math.sin(a)*d,.42+.3*r(),.26+.34*r(),Math.cos(a)*(.25+.4*r()),Math.sin(a)*(.25+.4*r()))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.computeVertexNormals();return g}
export function splinter(){let s=11;const r=()=>(s=s*16807%2147483647)/2147483647,g=new T.OctahedronGeometry(.1),p=g.attributes.position,h={};for(let i=0;i<p.count;i++){const k=[0,1,2].map(c=>p.getComponent(i,c).toFixed(3)).join();const o=h[k]??=[(r()-.5)*.07,(r()-.5)*.07,(r()-.5)*.07];p.setXYZ(i,p.getX(i)*.8+o[0],p.getY(i)*1.25+o[1],p.getZ(i)*.8+o[2])}g.computeVertexNormals();return g}
// three or four claws raked through the air: white-hot in the middle, blue at the edge, thinning to nothing at both ends
export const rake=c=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:T.AdditiveBlending,toneMapped:false,uniforms:{uC:{value:new T.Color(c)},uL:{value:0},uS:{value:Math.random()*9}},vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 v;uniform vec3 uC;uniform float uL,uS;${N}
 void main(){float a=atan(v.y,v.x)/1.05,r=length(v)-2.3,t=max(0.,1.-a*a);float head=smoothstep(uL*3.4-1.15,uL*3.4-1.55,a),tail=smoothstep(uL*2.6-2.4,uL*2.6-1.2,a);float n=in3(vec3(a*3.,r*30.,uS)),w=.16*t*(1.-.5*uL);float core=smoothstep(w*.35,0.,abs(r)),glow=smoothstep(w,0.,abs(r)+n*w*.7);float k=head*tail*t;gl_FragColor=vec4((vec3(1.9,2.2,2.4)*core+uC*1.7*glow*(.5+n))*k,1.);}`});
