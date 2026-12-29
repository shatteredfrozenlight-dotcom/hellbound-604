import * as T from 'three';
import {reloadAt,gunParts,shellMesh} from './reload.js';
import {play,CLIP,GRIP,ALL,LEGS,HIPS,ARMS,TORSO,UPPER,SINK} from './moves.js';
import {FIG,geo,skinTex} from './figs.js';
import {Walker,Limp,cap,calm,clipFeet,pin} from './gait.js';
import {weapon} from './actors.js';
import {buildGun} from './guns.js';
import {COATS,HAIRS,AURAS} from './data.js';
const PI=Math.PI,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
export {FIG,geo};export {dress,dressBoss,ready} from './figs.js';
export const RIM={value:new T.Color('#ff9a5c').multiplyScalar(.3)};
// ---------------- the dead's own material. One small texture carries four patterns: r grain, g cracks and veins,
// b blotches, a blood spatter. Every zombie reads it from a different place, so no two are stained alike
let gt;const grimeTex=()=>{if(gt)return gt;const n=256,d=new Uint8Array(n*n*4);let s=77;const R=()=>(s=s*16807%2147483647)/2147483647;
 const lay=(cells,oct,ridge)=>{const h=new Float32Array(n*n);let am=1,tot=0;for(let o=0,c=cells;o<oct;o++,c*=2){const v=Float32Array.from({length:c*c},R),g=n/c;for(let y=0;y<n;y++){const b=y/g,j=b|0,w0=b-j,w=w0*w0*(3-2*w0),J=(j+1)%c*c;for(let x=0;x<n;x++){const a=x/g,i=a|0,u0=a-i,u=u0*u0*(3-2*u0),I=(i+1)%c;let q=(v[j*c+i]*(1-u)+v[j*c+I]*u)*(1-w)+(v[J+i]*(1-u)+v[J+I]*u)*w;if(ridge)q=1-Math.abs(2*q-1);h[y*n+x]+=q*am}}tot+=am;am*=.55}let lo=9,hi=-9;for(let i=0;i<n*n;i++){h[i]/=tot;lo=Math.min(lo,h[i]);hi=Math.max(hi,h[i])}for(let i=0;i<n*n;i++)h[i]=(h[i]-lo)/(hi-lo);return h};
 const g1=lay(32,3),g2=lay(8,3,1),g3=lay(4,4),sp=new Float32Array(n*n);
 const dab=(cx,cy,rx,ry,a,v)=>{const m=Math.ceil(Math.max(rx,ry)*1.3),c=Math.cos(a),q=Math.sin(a);for(let y=-m;y<=m;y++)for(let x=-m;x<=m;x++){const u=(x*c+y*q)/rx,w=(y*c-x*q)/ry,l=Math.hypot(u,w);if(l<1.15){const i=((cy+y|0)+n*4)%n*n+((cx+x|0)+n*4)%n;sp[i]=Math.max(sp[i],v*clamp((1.15-l)*4))}}};
 for(let k=0;k<13;k++){const x=R()*n,y=R()*n,b=5+R()*13;for(let i=0;i<7;i++)dab(x+(R()-.5)*b,y+(R()-.5)*b,b*(.4+R()*.5),b*(.3+R()*.4),R()*6,.75+.25*R());for(let i=0;i<26;i++){const a=R()*6.28,l=b*(1+R()*2.4);dab(x+Math.cos(a)*l,y+Math.sin(a)*l,1+R()*2.6,.7+R()*1.2,a,.6+.4*R())}if(R()<.7)dab(x,y+b*1.6,1.2+R()*1.6,b*(1+R()*1.3),0,.85)}
 for(let i=0;i<n*n;i++){d[i*4]=g1[i]*255;d[i*4+1]=g2[i]*255;d[i*4+2]=g3[i]*255;d[i*4+3]=sp[i]*255}
 gt=new T.DataTexture(d,n,n);gt.wrapS=gt.wrapT=T.RepeatWrapping;gt.magFilter=T.LinearFilter;gt.minFilter=T.LinearMipmapLinearFilter;gt.generateMipmaps=true;gt.anisotropy=4;gt.needsUpdate=true;return gt};
// ---------------- textured people, living or dead. The painted skin and cloth carry the detail; on top of that each one
// gets its own tint, its own extra stains, wet blood, ice, and light that shines a little way into the skin
// what you only see up close, shared by everyone: cloth weave in red, skin pores and creases in green. Further off it blurs away to nothing by itself
let dt_;const closeTex=()=>{if(dt_)return dt_;const n=256,d=new Uint8Array(n*n*4);let s=41;const R=()=>(s=s*16807%2147483647)/2147483647,G=18,P=[];for(let y=0;y<G;y++)for(let x=0;x<G;x++)P.push([(x+R())/G*n,(y+R())/G*n]);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*16,v=y/n*16,o=(Math.floor(u)+Math.floor(v))%2,a=o?u%1:v%1,b=o?v%1:u%1,th=Math.pow(Math.sin(a*PI),.6)*(.72+.28*Math.sin(b*PI)),fz=R();let m=1e9,m2=1e9;const cx=Math.floor(x/n*G),cy=Math.floor(y/n*G);for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const p=P[(cy+j+G)%G*G+(cx+i+G)%G];let dx=Math.abs(x-p[0]),dy=Math.abs(y-p[1]);dx=Math.min(dx,n-dx);dy=Math.min(dy,n-dy);const q=dx*dx+dy*dy;if(q<m){m2=m;m=q}else if(q<m2)m2=q}
  const e=Math.sqrt(m2)-Math.sqrt(m),k=(y*n+x)*4;d[k]=255*clamp(th*.86+fz*.14);d[k+1]=255*clamp(.18+.82*clamp(e/5)-.3*clamp(1-Math.sqrt(m)/2)+(fz-.5)*.12);d[k+3]=255}
 dt_=new T.DataTexture(d,n,n);dt_.wrapS=dt_.wrapT=T.RepeatWrapping;dt_.generateMipmaps=true;dt_.minFilter=T.LinearMipmapLinearFilter;dt_.magFilter=T.LinearFilter;dt_.anisotropy=4;dt_.needsUpdate=true;return dt_};
export function manMat(k,o={}){const C=(c,n=1)=>({value:new T.Color(c).multiplyScalar(n)}),t=k?skinTex(k):null,u={uMap:{value:t?.map||null},uHgt:{value:t?.hgt||null},uTone:C(o.tone||'#fff'),uCoat:C(o.cloth||'#fff'),uHair:C(o.hair||'#fff'),uGlow:C(o.glow||'#c8ff5a',o.gk??1.5),uPlain:{value:0},uIce:{value:0},uHit:{value:0},uN:{value:grimeTex()},uCl:{value:closeTex()},uRim:o.rim?C(o.rim,o.rk||.8):RIM,uSeed:{value:new T.Vector4(...(o.seed||[0,0,0,0]))},uOff:{value:new T.Vector3()},uMess:{value:o.mess??1},uFrost:{value:o.frost||0},uPat:{value:0},uLive:{value:o.live||0},uFill:C(o.fill||'#000',o.fk||0),uRel:{value:o.rel??1}};
 const m=new T.MeshStandardMaterial({vertexColors:true,envMapIntensity:o.env||.9,side:T.DoubleSide,alphaTest:.45,alphaToCoverage:true});m.userData.u=u;m.customProgramCacheKey=()=>'man';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aux;uniform vec3 uOff;varying vec4 vAux;flat varying float vSl;varying vec3 vBP,vBN;varying vec2 vMU;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAux=aux;vSl=floor(aux.w*4.+.5);vBP=position+uOff;vBN=normal;vMU=uv;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 varying vec4 vAux;flat varying float vSl;varying vec3 vBP,vBN;varying vec2 vMU;uniform vec3 uCoat,uTone,uHair,uGlow,uRim,uFill;uniform float uPlain,uIce,uHit,uMess,uFrost,uLive,uRel;uniform sampler2D uN,uMap,uHgt,uCl;uniform vec4 uSeed;float wt,eyG,cl_;vec3 sss;
 vec4 tri(vec3 p,float s){vec3 w=abs(vBN);vec2 q=w.y>max(w.x,w.z)*1.15?p.xz:w.x<w.z?p.xy:p.zy;return texture2D(uN,q*s+uSeed.xy);}`)
 .replace('#include <color_fragment>',`#include <color_fragment>
 vec4 tx=texture2D(uMap,vMU);diffuseColor.a=tx.a;vec4 A=tri(vBP,1.55),B=tri(vBP+uSeed.www,6.5);vec3 col=tx.rgb*diffuseColor.rgb;sss=vec3(0.);eyG=0.;{vec3 w=abs(vBN);vec2 q=w.y>max(w.x,w.z)*1.15?vBP.xz:w.x<w.z?vBP.xy:vBP.zy;bool sk=vSl>.5&&vSl<1.5;vec4 D=texture2D(uCl,q*(sk?26.:19.));cl_=sk?D.g:vSl>1.5&&vSl<2.5?D.r:.62;col*=sk?mix(.80+.26*cl_,.95+.07*cl_,uLive):.62+.58*cl_;}
 float dd=1.-uLive,red=dd*smoothstep(.004,.035,col.r-3.*max(col.g,col.b))*smoothstep(.2,.11,col.r);wt=red*.9;
 if(vSl>2.5&&vSl<3.5)col*=uHair;
 if(vSl>.5&&vSl<1.5){vec3 q=col*uTone;col=mix(q,col,red);sss=mix(vec3(.34,.075,.04),vec3(.20,.09,.06),uLive)*(1.-red);wt+=.12*uLive;}
 else if(vSl>1.5&&vSl<2.5){vec3 q=mix(col,vec3(dot(col,vec3(.4,.4,.2))),uPlain)*uCoat;col=mix(q,col,red*dd);col*=.86+.28*B.r;}
 else if(vSl>3.5){eyG=dd*smoothstep(.10,.30,col.g)*smoothstep(-.02,.05,col.g-col.r*.9);wt=1.;}
 float bl=dd*(1.-red)*smoothstep(.52,.7,A.a*(.4+.6*smoothstep(.4,1.35,vBP.y)))*uMess*(vSl>3.5?0.:1.);col=mix(col,vec3(.075,.0035,.003),bl*.88);wt=max(wt,bl*.8);
 float ck=smoothstep(.8,.97,B.g)*uIce,fz=max(uIce,uFrost*smoothstep(.42,.85,A.b*.62+max(0.,vBN.y)*.45+B.r*.22)*(vSl>3.5?0.:1.));{float th=smoothstep(.35,.80,A.b),up_=clamp(vBN.y*.6+.4,0.,1.);vec3 dp=mix(vec3(.018,.10,.21),vec3(.12,.36,.52),th);dp=mix(dp,col*vec3(.45,.75,1.)+vec3(.01,.05,.09),.38);vec3 fw=vec3(.66,.84,.94);float fro=smoothstep(.50,.92,B.r*.55+up_*.45+A.b*.25);vec3 ic=mix(dp,fw,fro*.62)+ck*vec3(.30,.42,.48);col=mix(col,ic,fz*.95);}diffuseColor.rgb=col;`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(mix(mix(vAux.x+(B.r-.5)*.16,.30,wt),.14+B.r*.2,uIce),.1,1.);')
 .replace('#include <metalnessmap_fragment>','float metalnessFactor=vAux.y*(1.-uIce)*(1.-wt*.6);')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {vec3 dp1=dFdx(-vViewPosition),dp2=dFdy(-vViewPosition);vec2 d1=dFdx(vMU),d2=dFdy(vMU);if(vSl>2.5&&vSl<3.5)normal*=faceDirection;vec2 sl=texture2D(uHgt,vMU).ra*2.-1.;float e0=B.r*.16+cl_*(.10-.07*uLive),h1=dFdx(e0),h2=dFdy(e0);vec3 r1=cross(dp2,normal),r2=cross(normal,dp1);float dt=dot(dp1,r1);
 // folds and pores, baked as slopes along the unwrap; grime and cloth weave added on top as height
 vec3 tu=r1*d1.x+r2*d2.x,tv=r1*d1.y+r2*d2.y;float sg=sign(dt);tu*=sg*inversesqrt(max(dot(tu,tu),1e-20));tv*=sg*inversesqrt(max(dot(tv,tv),1e-20));vec3 nb=normal+(tu*sl.x+tv*sl.y)*(vSl>3.5?0.:uRel)*(1.+.5*uIce);
 vec3 g=sg*(h1*r1+h2*r2);float k=(vSl>1.5&&vSl<2.5?.0036:.0046)*uRel*clamp(1.3-vViewPosition.z*.05,.25,1.)*faceDirection*(vSl>3.5?0.:1.);normal=normalize(nb-g*k*(1.+uIce)/max(abs(dt),1e-20));}`)
 .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 float fr=pow(1.-min(1.,abs(dot(normal,normalize(vViewPosition)))),3.);
 totalEmissiveRadiance+=uGlow*(eyG*.8+vAux.z*vAux.z)*(1.-uIce*.7)+diffuseColor.rgb*sss*(.35+fr*1.5)*(1.-uIce)+diffuseColor.rgb*uFill*(.35+.65*clamp(dot(normal,normalize(vec3(-.35,.55,.75)))*.6+.4,0.,1.))+uRim*fr*(1.-uIce)*(.3+.7*clamp(normal.y+.5,0.,1.))*(vSl>3.5?0.:.55)+vec3(.16,.52,.95)*uIce*(fr*1.15+ck*.30+.05)+uHit*vec3(.95,.36,.22)*(.04+.60*fr);`)};return m}
export function rig(k,mat){const f=FIG[k],B={},L=[];for(const[n,p,o,r]of f.bones){const b=new T.Bone();b.name=n;b.position.set(...o);b.rotation.set(...r);B[n]=b;L.push(b);if(p)B[p].add(b)}const m=new T.SkinnedMesh(geo(k),mat);const root=new T.Group();root.add(B.hips,m);root.updateMatrixWorld(true);m.bind(new T.Skeleton(L),new T.Matrix4());for(const b of L){b.rotation.set(0,0,0);b.rotation.order='YXZ'}B.hips.userData.y=B.hips.position.y;B.hips.userData.z=B.hips.position.z;m.castShadow=true;m.frustumCulled=false;return{root,B,mesh:m,mat}}
// ---------------- hero
// two-bone reach: put a wrist at a point (measured from the chest) with the elbow falling toward the pole
const I0=new T.Vector3(),I1=new T.Vector3(),I2=new T.Vector3(),I3=new T.Vector3(),IQ=new T.Quaternion(),IR=new T.Quaternion(),IE=new T.Euler(),AX=new T.Vector3(1,0,0);
function reach(B,s,p,pole,k){const S=B['sh'+s],E=B['el'+s],l1=-E.position.y,l2=-B['h'+s].position.y,t=I0.copy(p).sub(S.position),d=Math.min(t.length(),(l1+l2)*.995),th=PI-Math.acos(clamp((l1*l1+l2*l2-d*d)/(2*l1*l2),-1,1));t.normalize();
 IQ.setFromUnitVectors(I1.set(0,-l1-l2*Math.cos(th),-l2*Math.sin(th)).normalize(),t);const e=I2.set(0,-1,0).applyQuaternion(IQ);e.addScaledVector(t,-e.dot(t));const q=I3.copy(pole);q.addScaledVector(t,-q.dot(t));if(e.lengthSq()>1e-6&&q.lengthSq()>1e-6){e.normalize();q.normalize();IQ.premultiply(IR.setFromAxisAngle(t,Math.atan2(I1.crossVectors(e,q).dot(t),e.dot(q))))}
 S.quaternion.slerp(IQ,k);E.quaternion.slerp(IR.setFromAxisAngle(AX,th),k)}
const ID=new T.Quaternion(),HA=new T.Quaternion(),PR=new T.Vector3(.55,-1,.25),PL=new T.Vector3(-.55,-1,.15),HT=new T.Vector3(),HQ=new T.Quaternion(),HW=new T.Quaternion(),HP=new T.Vector3(),BL=new T.Vector3(),YU=new T.Vector3(0,1,0);
export function hero(load){const aura=AURAS[load.aura]||'#6cc8ff',mat=manMat('hero',{live:1,mess:0,gk:0,env:1.15,cloth:new T.Color(COATS[load.coat]||'#1b2026').multiplyScalar(1.9),hair:new T.Color(HAIRS[load.hair]||'#7d5a3c').multiplyScalar(1.7),tone:'#f6f0e4',fill:'#fff1e6',fk:.16,rim:aura,rk:.42}),R=rig('hero',mat),B=R.B;R.root.scale.setScalar(.918);
 const mel=weapon(load.melee,aura),hold=new T.Group();let gun=buildGun(load.gun,aura,load.gmod);hold.position.set(...(FIG.hero.grip?.hR||[-.005,-.075,-.02]));B.hR.add(hold);hold.add(mel,gun);
 if(load.patch){const v=FIG.hero.sleeve,m=new T.MeshStandardMaterial({map:patch(),roughness:.8,side:2});if(v){const rz=(v[2]-v[1])/2,rx=-v[0],g=new T.CylinderGeometry(1,1,.052,14,1,true,-.62,1.24),p=new T.Mesh(g,m);p.scale.set(rz+.002,1,rx+.003);p.position.set(0,-.128,(v[1]+v[2])/2);p.rotation.y=-PI/2;B.shL.add(p)}else{const p=new T.Mesh(new T.PlaneGeometry(.085,.053),m);p.position.set(.082,-.115,0);p.rotation.y=PI/2;B.shR.add(p)}}
 const O={root:R.root,B,mesh:R.mesh,mat,aura,mel,gun,ph:0,muzzle:gun.userData.muzzle,swing:null,d:0,c:0,k:{z:0,r:0,s:0,vz:0,vr:0,vs:0,p:0,cyc:0,on:0},// k: the kick of the last shot (gunfx.js)
 pose(dt,s){B.hips.position.x=0;B.hips.position.z=B.hips.userData.z;O.ph+=dt*(4+s.spd*1.35);const w=clamp(s.spd/4),a=Math.sin(O.ph)*.72*w,b=Math.cos(O.ph),g=!!s.guard,ex=k=>1-Math.exp(-dt*k),br=Math.sin((O.t=(O.t||0)+dt)*1.6)*.02;O.d=mix(O.d,s.down?1:0,ex(7));O.c=mix(O.c,s.cast?1:0,ex(9));const st=(1-w)*(g?1:.62),R=(o,x,y=0,z=0)=>o.rotation.set(x,y,z);
  R(B.thL,a+.42*st-w*-.06,.0,-.2*st);R(B.thR,-a-.2*st,-.25*st,.24*st);R(B.knL,-Math.max(0,b)*1.25*w-.5*st-.1*w);R(B.knR,-Math.max(0,-b)*1.25*w-.16*st-.1*w);R(B.ftL,.08*st+.1*w,0,.2*st);R(B.ftR,.36*st+.1*w,0,-.24*st);
  B.hips.position.y=B.hips.userData.y-.055*st+Math.abs(Math.sin(O.ph))*.045*w-.72*O.d;R(B.hips,-O.d*1.35-.05*w,g?.3:0,0);const P=s.pitch||0;R(B.spine,-.08*w+P*.18-O.c*.1+br,g?-.1:0);R(B.chest,-.05*w+P*.18-O.c*.12+(g?-.08:0),g?-.12:0);R(B.head,P*.4+(g?.02:0)-br,g?-.12:0);
  mel.visible=s.wep==0;gun.visible=s.wep==1;let rs=[.62,.1,.28],re=1.05,ls=[.78,-.62,-.2],le=1.05,hr=[-1.4,0,.25],lh=[0,0,0];if(g){rs=[.42,.35,.42];re=1.25;ls=[.72,-.75,-.12];le=1.12;hr=[-1.5,.0,.45]}
  if(s.wep==1){const p=1.42+P*.62;rs=[p,.12,.1];re=.12;ls=[p-.02,-.55,-.05];le=.22;hr=[-PI/2+.02,-.12,0]}
  // sword arm: shoulder x lifts the arm, z sweeps it sideways, and the wrist lays the blade out along the arm
  if(O.swing){O.swing.t+=dt/O.swing.dur;const t=O.swing.t,K=O.swing.kind;if(t>=1)O.swing=null;else{const k=1-(1-clamp(t/.28))**2,q=clamp((t-.28)/.34),e=1-(1-q)**2.6,u=1-clamp((t-.74)/.26)**1.5,on=k*u,lg=Math.sin(clamp(t/.85)*PI)*(1-.75*w);let r,l,re2=.22,le2=.6,h,yaw=0,lean=0,roll=0,spin=0;
   if(K==1){r=[1.2+.1*e,0,mix(-1.05,1.15,e)];re2=mix(.75,.1,e);l=[1.0-.9*e,0,mix(.35,-.75,e)];h=[-PI+.3,0,mix(-.55,.35,e)];yaw=mix(.55,-.6,e);lean=-.1}
   else if(K==3){r=[mix(-.35,2.75,e),0,mix(.55,-.3,e)];l=[mix(.6,-.5,e),0,-.55];h=[mix(-PI+.2,-PI-.15,e),0,mix(.3,-.2,e)];yaw=mix(-.6,.45,e);lean=mix(-.42,.2,e);roll=.1*e}
   else if(K==4){r=[1.42,0,mix(-1.0,1.3,clamp(e*2))];re2=mix(.8,.06,clamp(e*2));l=[1.2,0,mix(.3,-1.25,e)];le2=.3;h=[-PI+.12,0,mix(-.5,.25,e)];lean=-.24;yaw=mix(.6,0,clamp(e*2));const z=clamp((t-.2)/.5);spin=-2*PI*z*z*(3-2*z)}
   else if(K==5){r=[mix(3.05,.42,e),0,mix(.05,-.12,e)];l=[mix(2.9,.5,e),-.45,.1];re2=mix(.95,.08,e);le2=mix(1.05,.2,e);h=[mix(-1.45,-PI+.3,e),0,0];lean=mix(.34,-.72,e)}
   else if(K>=2){r=[mix(2.9,.55,e),0,mix(.05,-.12,e)];l=[mix(2.7,.6,e),-.45,.1];re2=mix(.7,.1,e);le2=mix(.8,.25,e);h=[mix(-1.7,-PI+.35,e),0,0];lean=mix(.22,-.5,e)}
   else{r=[1.45-.2*e,0,mix(1.25,-.95,e)];re2=mix(.35,.12,e);l=[mix(1.2,.1,e),0,mix(-.4,-.8,e)];h=[-PI+.3,0,mix(.5,-.4,e)];yaw=mix(-.6,.6,e);lean=-.12}
   const X=(p,q)=>p.map((v,i)=>mix(v,q[i],on));rs=X(rs,r);ls=X(ls,l);hr=X(hr,h);re=mix(re,re2,on);le=mix(le,le2,on);B.spine.rotation.y+=yaw*.55*on;B.chest.rotation.y+=yaw*.5*on;B.head.rotation.y-=yaw*.7*on;B.spine.rotation.x+=lean*.6*on;B.chest.rotation.x+=lean*.4*on;B.head.rotation.x-=lean*.6*on;B.chest.rotation.z+=roll*on;B.hips.rotation.y+=yaw*.25*on;
   const F=K==1||K==3?-1:1,A=F>0?[B.thL,B.knL,B.ftL,B.thR,B.knR,B.ftR]:[B.thR,B.knR,B.ftR,B.thL,B.knL,B.ftL];A[0].rotation.x+=.62*lg;A[1].rotation.x-=.8*lg;A[2].rotation.x+=.18*lg;A[3].rotation.x-=.42*lg;A[4].rotation.x-=.3*lg;A[5].rotation.x+=.5*lg;B.hips.position.y-=.1*lg;if(K==5){const a=Math.sin(clamp(t/.4)*PI)*u,d=clamp((t-.36)/.08)*u;for(const s of[B.thL,B.thR])s.rotation.x+=.55*a+.35*d;for(const s of[B.knL,B.knR])s.rotation.x-=1.15*a+.6*d;B.hips.position.y-=.2*d}}}
  const c=O.c,S=(o,v,z)=>o.rotation.set(mix(v[0],.35,c),mix(v[1],0,c),mix(v[2],z,c));S(B.shR,rs,.95);S(B.shL,ls,-.95);R(B.elR,mix(re,.75,c));R(B.elL,mix(le,.75,c));if(w>.1&&s.wep==0&&!O.swing&&!(O.hk>.5)){B.shL.rotation.x=mix(ls[0],-a*.8,w*(1-c));B.shL.rotation.y*=1-w}hold.rotation.set(...hr);
  // both hands on whatever he is holding: the right places the weapon, the left finds its own grip on it
  {const r=s.wep==1&&s.rel?reloadAt(s.rel.u,gun.userData,s.rel.g,s.rel.e):null;if(r)O.rl=O.rl||{},Object.assign(O.rl,r,{h:[...r.h]});O.rk=mix(O.rk||0,r?1:0,ex(r?22:14));if(s.wep==1)gunParts(gun.userData,s.rel?.g,r,s.rel&&s.rel.e&&s.rel.u<.82||s.lock);
   if(s.rel?.g=='shotgun'&&!O.sh){O.sh=shellMesh();gun.add(O.sh)}if(O.sh){O.sh.visible=!!r&&r.shell>0;if(r)O.sh.position.set(r.h[0],r.h[1]+.012,r.h[2])}}
  if(s.wep==1&&O.k.on){B.spine.rotation.x+=O.k.r*.24;B.chest.rotation.y-=O.k.r*.16;B.head.rotation.x-=O.k.r*.16}
  {const busy=O.swing||O.c>.05||O.d>.05;O.hk=mix(O.hk||0,busy?0:s.wep==1?1:1-(O.arm||0),ex(busy?30:11));const k=O.hk;if(k>.01){const gunny=s.wep==1,long=gunny&&gun.userData.len>.3,X=B.hips.rotation.x+B.spine.rotation.x+B.chest.rotation.x;
   if(gunny){const tw=long?.34:.10;B.hips.rotation.y-=tw*k;B.chest.rotation.y-=tw*.3*k;B.head.rotation.y+=tw*1.2*k;B.head.rotation.z-=(long?.13:.03)*k;B.head.rotation.x-=.05*k}else{B.hips.rotation.y+=.26*k*(1-w);B.chest.rotation.y+=.16*k*(1-w);B.head.rotation.y-=.40*k*(1-w);B.head.rotation.x-=.05*k}
   const Y=B.hips.rotation.y+B.spine.rotation.y+B.chest.rotation.y,bob=Math.sin(O.ph*2)*.012*w+br*.4;
   const rl=O.rl,rk=O.rk,rt=rk>.01&&rl?rl.tilt*rk:0,ru=rk>.01&&rl?rl.bump*rk:0;
   if(gunny){// reloading: the gun comes in and up, rolled so that he can see the magazine
    HT.set(mix(long?.135:.035,long?.150:.075,rt),(long?.035:.085)+bob+P*.10-(long?.050:.075)*rt+.012*ru,mix(long?-.315:-.485,long?-.275:-.335,rt));HW.setFromEuler(IE.set(P*(1-rt*.6)-X+(long?.34:.50)*rt+.05*ru,-Y+.16*rt,(long?.38:.30)*rt,'YXZ'));HT.applyQuaternion(HQ.setFromEuler(IE.set((P-X)*.8,-Y*.85,0,'YXZ')))}
   else{HT.set(.115,-.205+bob,-.335);HW.setFromUnitVectors(YU,BL.set(.36+.10*w,.90,-.24-.3*w).normalize());HW.multiply(IR.setFromAxisAngle(YU,1.15))}
   if(gunny&&O.k.on){HT.add(I1.set(0,O.k.r*.05,O.k.z*1.1).applyQuaternion(HW));HW.multiply(IR.setFromEuler(IE.set(O.k.r*.85,0,O.k.s,'YXZ')))}
   reach(B,'R',HT,PR,k);B.hR.quaternion.slerp(ID,.3);HQ.copy(B.shR.quaternion).multiply(B.elR.quaternion);HA.copy(HQ).multiply(B.hR.quaternion);hold.quaternion.slerp(IR.copy(HA).invert().multiply(HW),k);
   // where that leaves the weapon, seen from the chest
   HP.copy(B.elR.position).applyQuaternion(B.shR.quaternion).add(B.shR.position).add(I1.copy(B.hR.position).applyQuaternion(HQ)).add(I2.copy(hold.position).applyQuaternion(HA));const L=gun.userData.left;
   if(gunny){HT.set(L[0],L[1]-(long?.03:.0),L[2]+O.k.p);if(rk>.01&&rl)HT.lerp(I2.set(...rl.h),rk)}else HT.set(0,-.150,0);HT.applyQuaternion(HW).add(HP);if(gunny&&rk>.01&&rl)HT.lerp(I2.set(-.185,-.430,-.090),rl.belt*rk);if(gunny&&rk>.01&&rl&&s.rel){// whatever he is carrying stays in the hand, all the way to the belt
    I2.copy(HT).sub(HP).applyQuaternion(IR.copy(HW).invert());const m=gun.userData.parts.mag;if(rl.carry&&m)m.position.set(I2.x-rl.carry[0],I2.y-rl.carry[1],I2.z-rl.carry[2]);if(O.sh)O.sh.position.set(I2.x,I2.y+.012,I2.z)}I2.copy(HT).sub(B.shL.position).normalize();HT.addScaledVector(I2,-.075);reach(B,'L',HT,PL,k);B.hL.rotation.x*=1-k;if(rk>.01&&rl){const q=rt*k;B.head.rotation.x-=.26*q+.10*rl.belt*q;B.head.rotation.y+=(long?.06:.12)*q}}}
  moves(B,O,s,dt,w,hold)},
 setGun(l){O.sh=null;O.rk=0;hold.remove(gun);scrap(gun);gun=O.gun=buildGun(l.gun,aura,l.gmod);hold.add(gun);O.muzzle=gun.userData.muzzle},
 dispose(){mat.dispose();R.mesh.skeleton.dispose();scrap(gun);scrap(mel)}};return O}
// animator-made movement over the top: how he stands, walks, runs and swings. The hands keep whatever hold they had until he runs or cuts.
// The legs are not played from the clips: gait.js plants each foot where the body will need it, whichever way he goes.
// Each cut: clip, where it starts, the instant it lands, where it ends
const CUT={0:['chop',.13,.30,.47],1:['cutB',.03,.42,.80],2:['heavy',.49,.60,.75],3:['cutA',.12,.50,1],4:['cutC',.04,.30,.46],5:['heavy',.47,.605,.76]},QY=new T.Quaternion(),QX=new T.Quaternion();
const STAND=[[.19,.19,.12],[.20,-.19,.62]],GUNST=[[.18,.21,.06],[.20,-.21,.75]],FEET={};
// where a cut leaves the feet: read once from the clip, so that he steps into it instead of sliding
function footing(B,k,dur){const c=CUT[k];let f=FEET[k];if(!f){const H=B.hips,p=H.position.clone(),r=H.quaternion.clone();play(B,c[0],mix(c[2],c[3],.5),1,HIPS|LEGS);f=FEET[k]=clipFeet(B);H.position.copy(p);H.quaternion.copy(r)}const s=dur*(k==5?.2:.26);f[0][3]=f[1][3]=clamp(s,.09,.24);return f}
function moves(B,O,s,dt,w,hold){const R=O.root,x=R.position.x,z=R.position.z,g=O.w??=new Walker(O,{lift:-.02}),D=Math.max(dt,1e-3);if(!R.visible){g.first=1;O.pb=O.lb=null;return}g.o.gy=s.gy;
 // how he really moves, taken from where he was a frame ago
 let vx=(x-(O.px??x))/D,vz=(z-(O.pz??z))/D;O.px=x;O.pz=z;if(Math.hypot(vx,vz)>60)vx=vz=0;O.vx=mix(O.vx||0,vx,ex_(26,dt));O.vz=mix(O.vz||0,vz,ex_(26,dt));vx=O.vx;vz=O.vz;const yaw=R.rotation.y,sn=Math.sin(yaw),cs=Math.cos(yaw),v=Math.hypot(vx,vz),fw=v>.2?(-sn*vx-cs*vz)/v:1,sd=v>.2?(cs*vx-sn*vz)/v:0;
 const vy=s.vy??(R.position.y-(O.py??R.position.y))/D;O.py=R.position.y;const air=s.air??(R.position.y>.2&&Math.abs(vy)>.9?R.position.y:0);
 const dash=O.ds=mix(O.ds||0,v>13&&O.d<.1?1:0,ex_(v>13?26:12,dt)),dn=O.d,cast=O.c,up=1-Math.max(cast,dn),gun=s.wep==1,go=clamp((v-.1)/.9),jg=clamp((v-1.4)/2.8),sp=clamp((v-6.2)/2.4),q=O.swing,c=q&&CUT[q.kind];
 // running with the sword: arms and trunk run too, but only forwards. Sideways and backwards he keeps his guard up
 const arm=O.arm=mix(O.arm||0,gun||q?0:clamp((v-2)/1.6)*clamp((fw-.35)/.4),ex_(9,dt)),k=arm*up;const P=(n,u,x)=>{if(x*k>.01){play(B,n,u,x*k,HIPS|ARMS,0);play(B,n,u,x*k*.72,TORSO)}};
 if(k>.01){P('walk',g.ph+CLIP.walk.contact,1);if(jg>0)P('jog',g.ph+CLIP.jog.contact,jg);if(sp>0)P('sprint',g.ph+CLIP.sprint.contact,sp);hold.quaternion.slerp(GRIP,k)}
 // hips and shoulders work against each other with every step, more when he is only walking
 {const a=go*up*(1-k)*Math.cos(2*PI*g.ph),b=.5*(a+(O.wa||0));O.wa=a;const m=gun?.6:1;QY.setFromAxisAngle(YU,-.10*b*m);B.hips.quaternion.multiply(QY);QY.setFromAxisAngle(YU,.15*b*m);B.chest.quaternion.multiply(QY);QX.setFromAxisAngle(ZU,.045*Math.sin(2*PI*g.ph)*go*up);B.hips.quaternion.multiply(QX);B.spine.quaternion.multiply(QX.invert())}
 // going sideways: the hips face the way he is moving, the chest keeps facing the enemy. Turning on the spot: the hips wait for the feet
 {let a=0;if(go>0){const th=Math.atan2(sd,fw);a=-(Math.abs(th)>1.95?th-Math.sign(th)*PI:th)*.70*go}else{const m=(wr(g.L.yaw-yaw)+wr(g.F.yaw-yaw))/2+(gun?.35:.25);a=clamp(m*.6,-.5,.5)}a=clamp(a,-1.05,1.05)*up;O.tw=mix(O.tw||0,a,ex_(go>0?10:14,dt));g.tw=go>0?O.tw:0;
 if(Math.abs(O.tw)>.005){B.hips.quaternion.premultiply(QY.setFromAxisAngle(YU,O.tw));B.spine.quaternion.premultiply(QY.setFromAxisAngle(YU,-O.tw*.55));B.chest.quaternion.premultiply(QY.setFromAxisAngle(YU,-O.tw*.45))}}
 let held=0,cy=0;const H=B.hips;H.position.x=0;H.position.y=H.userData.y;H.position.z=H.userData.z;
 if(c){// the hips lead, the trunk follows them, the arm comes last, and after the blow nothing stops dead
  const U=t=>{const h=q.kind==5?.383:.313;t=clamp(t);return t<h?mix(c[1],c[2],(t/h)**1.5):mix(c[2],c[3],1-(1-clamp((t-h)/(.78-h)))**2)},t=q.t,u=U(t),h=q.kind==5?.383:.313,on=clamp(t/.10)**.8*(1-sm(clamp((t-.72)/.28)))*up,still=1-go;
  if(still>.5&&t<.6)g.home=footing(B,q.kind,q.dur);else g.home=STAND;
  play(B,c[0],U(t+.035),on*(1-.55*go),HIPS);cy=(H.userData.y-H.position.y);play(B,c[0],U(t+.018),on,TORSO);play(B,c[0],u,on,ARMS);hold.quaternion.slerp(GRIP,on);
  if(q.kind==4&&still>.5){held=on*(1-sm(clamp((t-.34)/.08)))*sm(clamp(t/.06));if(held>0)play(B,c[0],U(t+.02),1,LEGS,0)}
  if(t>h){const r=(t-h)*q.dur,a=Math.exp(-r*7)*Math.sin(r*17)*on*(q.kind==5?.10:.075),sg=q.kind==1||q.kind==3?-1:1;turn(B.chest,.55*a,-sg*a);turn(B.spine,.7*a,-sg*a*.6);turn(B.head,-.6*a,sg*a);B.shR.quaternion.premultiply(QX.setFromAxisAngle(AX,-1.6*a))}}
 else g.home=gun?GUNST:STAND;
 // a dash: down low, blade trailing, one long slide
 if(dash>.02&&!q){play(B,'swordDash',.33+.10*dash,dash*up,gun?HIPS|LEGS:ALL);cy=(H.userData.y-H.position.y);if(!gun)hold.quaternion.slerp(GRIP,dash*up);held=Math.max(held,dash)}
 // off the ground, and back on it
 if(g.air>0&&!q){const a=sm(g.air)*up*(1-dash);turn(B.spine,-.16*a);turn(B.chest,-.08*a);turn(B.head,.18*a);if(!gun){B.shL.quaternion.slerp(QX.setFromEuler(IE.set(.55-vy*.05,0,-1.15,'YXZ')),a*.8);B.elL.quaternion.slerp(QX.setFromAxisAngle(AX,.7),a*.8)}}
 if(g.land>.02){const a=g.land*up;turn(B.hips,-.30*a);turn(B.spine,-.45*a);turn(B.chest,-.22*a);turn(B.head,.62*a)}
 // knocked flat, and up again
 if(dn>.01||O.gu>0){if(s.down){O.gu=1;O.kt=Math.min(1,(O.kt||0)+dt/.85);play(B,'knock',.70*O.kt+.012*Math.sin(O.t*1.9)*O.kt,clamp(O.kt*7),ALL);cy=H.userData.y-H.position.y+.04*O.kt;held=1}
  else{O.kt=0;O.gu=Math.max(0,O.gu-dt/.8);const a=clamp(O.gu*5);play(B,'roll',mix(1,.53,O.gu),a,ALL);cy=(H.userData.y-H.position.y);held=Math.max(held,a)}hold.quaternion.slerp(GRIP,held)}
 else O.kt=0;
 cap(O,dt,q||dash>.1?42:s.wep==1&&O.k.on?60:22);
 cy-=.033*held;g.step(dt,vx,vz,yaw,air,vy,held);g.solve(dt,held,cy,vy);calm(O,dt,38);
 // lean with the push, trunk and head less than the hips
 turn(B.spine,g.lean*.22*(1-held));turn(B.head,g.lean*.40*(1-held));
 // breathing, deeper after a run
 O.tired=mix(O.tired||0,clamp(v/9),ex_(v>5?.5:.22,dt));O.bt=(O.bt||0)+dt*(1.5+3.2*O.tired);{const b=Math.sin(O.bt)*(.012+.034*O.tired)*(1-go*.7);turn(B.chest,b);turn(B.spine,-b*.4);turn(B.head,-b*.5);B.shL.quaternion.premultiply(QX.setFromAxisAngle(ZU,-b*.5));if(gun||k<.5)B.shR.quaternion.premultiply(QX.setFromAxisAngle(ZU,b*.3))}
 // hurt: it goes through him
 if(s.hurt>.02&&!dn){const a=s.hurt*s.hurt*(1-go*.4),e=O.hs=s.hurt>(O.hl||0)+.2?-(O.hs||1):O.hs||1;turn(B.spine,-.20*a,.16*a*e);turn(B.chest,-.16*a,.22*a*e,.08*a*e);turn(B.head,-.22*a,-.2*a*e,.12*a*e)}O.hl=s.hurt||0;
 // his eyes go to whatever is closest
 if(s.look!=null||O.lk){O.lk=mix(O.lk||0,s.look!=null&&!q&&!dn?clamp(wr(s.look-yaw),-1.15,1.15):0,ex_(7,dt));if(Math.abs(O.lk)<.004)O.lk=0;turn(B.head,0,O.lk*.62);turn(B.chest,0,O.lk*.12)}
 if(B.hair&&s.fine!==0)(O.lh??=new Limp(B.hair,O.root,.55)).update(dt)}
const ZU=new T.Vector3(0,0,1),ex_=(k,dt)=>1-Math.exp(-k*dt),wr=a=>{a%=2*PI;return a>PI?a-2*PI:a<-PI?a+2*PI:a};const QN=new T.Quaternion(),turn=(b,x,y=0,z=0)=>b.quaternion.multiply(QN.setFromEuler(IE.set(x,y,z,'YXZ')));
export const scrap=g=>g.traverse(o=>{if(o.isMesh){if(!o.geometry.userData.keep)o.geometry.dispose();for(const m of[].concat(o.material))m.dispose()}});
let pt;function patch(){if(pt)return pt;const c=document.createElement('canvas');c.width=192;c.height=120;const g=c.getContext('2d');g.scale(2,2);g.fillStyle='#d8232f';g.fillRect(0,0,96,60);g.fillStyle='#f4f1ea';g.fillRect(24,0,48,60);g.fillStyle='#d8232f';const L=[[0,-22],[4,-14],[9,-17],[7,-6],[13,-12],[15,-8],[21,-9],[18,-2],[21,0],[10,9],[11,13],[1.2,11],[1.2,21]];g.beginPath();L.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](48+x,30+y));[...L].reverse().forEach(([x,y])=>g.lineTo(48-x,30+y));g.fill();pt=new T.CanvasTexture(c);pt.colorSpace=T.SRGBColorSpace;return pt}
// ---------------- the folded dead. fold 1 = bent double, asleep on their feet; 0 = awake
export const ZK=['zA','zB','zC','zD'],SPK=['spL','spM','spS','spF'];
// who walks where: 0 the folded, 1 office dead, 2 badges and politicians, 3 influencers (alive, for now)
export const kindOf=z=>z.f>3?SPK[z.f-4]:z.f==1?(z.id%5<3?'wA':'wB'):z.f==2?(z.type==2||z.id%3?'cop':'pol'):z.f==3?(z.id%2?'iA':'iB'):z.type==2?['zB','zA'][z.id%2]:z.type==1?['zD','zC','zA'][z.id%3]:ZK[z.id%4];
let scr;const screen=()=>{if(scr)return scr;const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d'),q=g.createLinearGradient(0,0,0,128);q.addColorStop(0,'#ff4fa0');q.addColorStop(1,'#6a4aff');g.fillStyle=q;g.fillRect(0,0,64,128);g.fillStyle='#fff';g.beginPath();g.arc(32,46,14,0,7);g.fill();g.beginPath();g.arc(32,92,24,PI,0);g.fill();g.fillStyle='#ff2d3d';g.fillRect(6,6,24,12);scr=new T.CanvasTexture(c);scr.colorSpace=T.SRGBColorSpace;return scr};
const PM={};const pm=(c,o={})=>PM[c+(o.e||'')]??=new T.MeshStandardMaterial({color:c,roughness:o.r??.5,metalness:o.m??0,emissive:o.e?c:'#000',emissiveIntensity:o.e||0});
const phone=()=>{const g=new T.Group(),b=new T.Mesh(new T.BoxGeometry(.074,.15,.009),pm('#14161a',{r:.25})),f=new T.Mesh(new T.PlaneGeometry(.066,.138),new T.MeshBasicMaterial({map:screen()}));f.position.z=.0052;g.add(b,f);return g};
function props(k,R,i){const B=R.B;
 if(k=='wA'){const g=new T.Group();if(i%2){g.add(new T.Mesh(new T.BoxGeometry(.09,.3,.4),pm('#3a2618',{r:.45})));const h=new T.Mesh(new T.TorusGeometry(.05,.009,6,12,PI),pm('#1a120c'));h.position.y=.15;h.rotation.y=PI/2;g.add(h);const l=new T.Mesh(new T.BoxGeometry(.094,.03,.05),pm('#b98f4a',{m:.9,r:.3}));l.position.set(0,.1,-.1);g.add(l);g.position.set(0,-.29,0)}else{const c=new T.Mesh(new T.CylinderGeometry(.036,.027,.11,14),pm('#e9e4d8',{r:.7})),s=new T.Mesh(new T.CylinderGeometry(.035,.031,.045,14),pm('#7a4a26')),l=new T.Mesh(new T.CylinderGeometry(.038,.038,.012,14),pm('#1c1c1e'));l.position.y=.058;g.add(c,s,l);g.position.set(0,-.11,-.02);g.rotation.x=-1.2}B.hL.add(g)}
 if(k=='spL'){// hard-shell case held out in front like a shield
  const c=['#c8442f','#2f5fa8','#e0a52a','#3f8f5a','#8a3f8f'][i%5],g=new T.Group(),sh=pm(c,{r:.32}),dk=pm('#15171a',{r:.6}),st=pm('#aeb5ba',{m:.9,r:.3});g.add(new T.Mesh(new T.BoxGeometry(.4,.56,.18),sh));for(let q=-2;q<3;q++){const e=new T.Mesh(new T.BoxGeometry(.022,.54,.2),sh);e.position.x=q*.075;g.add(e)}
  const z=new T.Mesh(new T.BoxGeometry(.412,.572,.014),dk);g.add(z);for(const x of[-.1,.1]){const p=new T.Mesh(new T.CylinderGeometry(.007,.007,.3,6),st);p.position.set(x,.41,.05);g.add(p)}const hb=new T.Mesh(new T.BoxGeometry(.23,.026,.03),dk);hb.position.set(0,.56,.05);g.add(hb);for(const x of[-.16,.16])for(const y of[-.05,.05]){const w=new T.Mesh(new T.CylinderGeometry(.03,.03,.024,10).rotateZ(PI/2),dk);w.position.set(x,-.305,y);g.add(w)}
  const tg=new T.Mesh(new T.BoxGeometry(.06,.1,.004),pm('#f2efe6',{r:.8}));tg.position.set(.13,.2,-.106);tg.rotation.z=.25;const r1=new T.Mesh(new T.CircleGeometry(.045,14).rotateY(PI),pm('#f3c33c',{r:.7}));r1.position.set(-.09,-.1,-.102);g.add(tg,r1);g.traverse(o=>{o.castShadow=true});g.position.set(0,-.1,-.44);B.chest.add(g);R.case=g}
 if(k=='spF'){const st=pm('#c9ced2',{m:.9,r:.25}),bk=pm('#15171a',{r:.6}),pole=()=>{const g=new T.Group(),a=new T.Mesh(new T.CylinderGeometry(.008,.006,1.05,7),st),b=new T.Mesh(new T.CylinderGeometry(.045,.045,.012,10),bk),h=new T.Mesh(new T.CylinderGeometry(.017,.017,.13,8),bk);a.position.y=-.42;b.position.y=-.86;g.add(a,b,h);g.position.set(0,-.09,-.01);g.rotation.x=-1.1;return g};B.hR.add(pole());
  for(const x of[-.05,.05]){const s=new T.Mesh(new T.BoxGeometry(.075,1.5,.014),pm(['#f4c430','#3fd0c9','#ff5a8a'][i%3],{r:.3}));s.position.set(x,.12,.19);s.rotation.z=x*4;const t=new T.Mesh(new T.BoxGeometry(.075,.15,.014),s.material);t.position.set(x-.2*x*4*4*.9,.0,0);s.add(new T.Mesh(new T.BoxGeometry(.05,.22,.03),bk));B.chest.add(s)}}
 if(k=='wA'||k=='wB'){const p=phone();p.position.set(0,-.12,-.02);p.rotation.set(-1.25,0,0);B.hR.add(p);R.phone=p}
 if(k=='iA'||k=='iB'){const g=new T.Group(),st=new T.Mesh(new T.CylinderGeometry(.007,.009,.62,8),pm('#1a1b20',{m:.6,r:.3})),h=new T.Mesh(new T.CylinderGeometry(.015,.015,.13,10),pm('#101114'));st.position.y=.3;const p=phone();p.position.y=.68;const ring=new T.Mesh(new T.TorusGeometry(.105,.012,8,28),new T.MeshBasicMaterial({color:new T.Color('#fff3e4').multiplyScalar(2.2)}));ring.position.set(0,.68,-.004);g.add(st,h,p,ring);g.position.set(0,-.09,-.01);B.hR.add(g);R.stick=g}}
const DYE=['#ffffff','#d8c0a8','#9fb0c8','#b8cfae','#d8a8a0','#c8c4d8','#8f9498','#e0d0a0'];
export function zombie(k,i){const live=k[0]=='i';if(live){const f=x=>x-Math.floor(x),R=rig(k,manMat(k,{live:1,mess:0,gk:0,env:1,tone:new T.Color().setHSL(.06,.2,.86+.1*f(i*.37)).multiplyScalar(1.12),cloth:new T.Color().setHSL(f(i*.31),.35,.86).multiplyScalar(1.1),seed:[f(i*.618),f(i*.414),f(i*.732),f(i*.27)]}));R.near=R.mesh.geometry;R.far=geo(k,1);R.lod=q=>{const g=q?R.far:R.near;if(R.mesh.geometry!=g)R.mesh.geometry=g};props(k,R,i);return R}
 const fr=x=>x-Math.floor(x),fold=ZK.includes(k),sp=k[0]=='s',t=new T.Color().setHSL(.08+.17*fr(i*.37),.16,.62+.2*fr(i*.61)).multiplyScalar(1.45),c=new T.Color(fold?DYE[i%8]:'#fff').multiplyScalar(k=='cop'?1.7:sp?1.25:1.5+.35*fr(i*.29));if(k=='wB')c.multiply(new T.Color(DYE[i*3%8]));
 const dm=q=>manMat(k,{...q,tone:new T.Color().setHSL(.08+.14*fr(i*.37),.22,.70+.16*fr(i*.61)).multiplyScalar(1.3),cloth:k=='cop'||sp?'#fff':new T.Color(DYE[i%8]).lerp(new T.Color('#fff'),.35).multiplyScalar(1.05+.2*fr(i*.29)),mess:q.mess*.5});const m=dm({tone:t,cloth:c,seed:[fr(i*.618),fr(i*.414),fr(i*.732),fr(i*.27)],glow:k=='spF'?'#7fd8ff':k=='spM'?'#ff4a3a':'#c8ff5a',gk:k=='spM'?2.4:1.7,mess:k=='spM'?.12:k=='spF'?.55:.75+.5*fr(i*.53),frost:k=='spF'?1:0,pat:k=='spL'?1:0,env:k=='spM'?1.3:.9}),R=rig(k,m);R.near=R.mesh.geometry;R.far=geo(k,1);R.lod=f=>{const g=f?R.far:R.near;if(R.mesh.geometry!=g)R.mesh.geometry=g};props(k,R,i);return R}
// ---------------- walking. A planted foot stays where it landed while the body travels over it, then lifts and swings through.
// cad is how fast the step cycle turns at a given speed; legs() works out from it how far the ground moves under each foot, so the two can't drift apart
export const cad=(v,fast)=>1.5+v*(fast?1.7:3.8);
const LG={L:{},R:{}},sm=x=>x*x*(3-2*x);
// bad: which leg is hurt (1 left, -1 right, 0 neither, 2 both), g: how badly
function legs(B,v,ph,o){const{run=0,bad=0,g=0,fast=0,back=0,wide=0,base=0}=o,H=B.hips,hp=H.rotation.x,rl=H.rotation.z,w=clamp(v/.8),tr=2*PI*v/cad(v,fast);let y=H.userData.y-base;
 for(const k of['L','R']){const c=k=='L'?1:-1,q=LG[k],hurt=bad==2||bad==c?g:0,good=bad&&!hurt?g:0,d=mix(.6,.38,run)-.13*hurt+.09*good,A=Math.min(tr*d/2,.62);
  let p=(ph/(2*PI)+(c>0?0:.5+.05*g*(bad==1?-1:bad==-1?1:0)))%1;if(p<0)p+=1;let x,l=0,toe=0,b=0;q.s=p<d;
  if(p<d){const u=p/d,h=sm(clamp((u-.72)/.28));x=A*(1-2*u);b=Math.sin(PI*u);toe=-.42*h*w*(1-.6*hurt)+.16*Math.max(0,1-u*5)*w*(1-hurt)}
  else{const u=(p-d)/(1-d);x=A*(2*sm(u)-1);l=Math.sin(PI*u)*mix(.075,.24,run)*w*(1-.85*hurt);toe=mix(-.42*(1-.6*hurt),.16*(1-hurt),sm(u))*w-Math.sin(PI*u)*.34*hurt*w}
  // lifting the heel or trailing the toes raises the ankle
  q.x=x-back+c*.05*(1-w);q.toe=toe;q.b=b*w;q.h=hurt;q.w=B['th'+k].position.x;q.l1=-B['kn'+k].position.y;q.l2=-B['ft'+k].position.y;q.ay=H.userData.y+B['th'+k].position.y-q.l1-q.l2+l+.15*Math.max(0,-toe)}
 const sr=Math.sin(rl),cr=Math.cos(rl),ch=Math.cos(hp),sh=Math.sin(hp);for(const k of['L','R']){const q=LG[k];q.v=q.w*sr+B['th'+k].position.y*cr;q.jy=q.v*ch;q.f=q.x+H.position.z+q.v*sh;const m=(q.l1+q.l2)*.996;y-=.04*q.h*q.b;q.m=q.ay+Math.sqrt(Math.max(.05,m*m-q.f*q.f))-q.jy}
 y=Math.min(y,LG.L.m,LG.R.m);H.position.y=y;
 for(const k of['L','R']){const c=k=='L'?1:-1,q=LG[k],dn=y+q.jy-q.ay,d=Math.min(Math.hypot(q.f,dn),(q.l1+q.l2)*.998),kn=-Math.acos(clamp((d*d-q.l1*q.l1-q.l2*q.l2)/(2*q.l1*q.l2),-1,1)),th=Math.atan2(q.f,dn)+Math.acos(clamp((q.l1*q.l1+d*d-q.l2*q.l2)/(2*q.l1*d),-1,1));
  B['th'+k].rotation.set(th-hp,0,-rl-c*(.07+wide));B['kn'+k].rotation.set(kn,0,0);B['ft'+k].rotation.set(q.toe-th-kn,c*(.08+.42*q.h),c*(.07+wide)*.8)}
 return LG}
// the living: strike a pose, film everything, run badly
export function ipose(R,z,t){const B=R.B,id=z.id,S=(o,x,y=0,q=0)=>o.rotation.set(x,y,q),ph=z.ph||0,run=clamp((z.v||0)/3),w=clamp((z.v||0)/1.1),a=Math.sin(ph),b=Math.cos(ph),die=clamp(z.die||0),k=1-run,sw=Math.sin(t*1.7+id),ta=Math.sin(t*6+id*3)*Math.max(0,Math.sin(t*.9+id));
 S(B.hips,-.05-.16*run,.16*sw*k*(1-w*.6),.08*k*(1-w));S(B.spine,.04*k-.08*run,-.1*sw*k,-.07*k);S(B.chest,.05*k,-.12*sw*k-a*.12*w,-.04*k);S(B.head,.06*ta-.02,.22*k+(run>.4?.7*Math.sin(t*3+id):0),.1*Math.sin(t*1.1+id)*k);S(B.hair,0);
 B.hips.position.z=0;legs(B,z.v||0,ph,{run,fast:(z.v||0)>2,base:.012,wide:.03*k});
 // on an ordinary morning nobody is filming: arms by their sides, or a phone in one hand
 if(z.calm){const p=id&2;S(B.hips,-.01);S(B.spine,.02);S(B.chest,.02,-a*.07*w);S(B.head,p?-.30:-.02+.03*sw,.10*sw);S(B.shR,p?.52:a*.42*w,p?-.30:0,.07);S(B.elR,p?1.75:.22+.12*w);S(B.hR,0);S(B.shL,-a*.42*w,0,-.09);S(B.elL,.22+.12*w);S(B.hL,0);if(R.stick)R.stick.visible=false;return}
 // right hand holds the camera out; left hand sells it, or flails
 S(B.shR,mix(1.22+.05*sw,1.9+.5*Math.sin(t*13),run),mix(-.25,0,run),.12);S(B.elR,mix(.42,.6,run));S(B.hR,0);if(R.stick)R.stick.rotation.set(mix(-2.3,-3.1,run),0,mix(-.12,0,run));
 S(B.shL,mix(.35+.75*Math.max(0,ta),2.3+.6*Math.sin(t*12+1),run),0,mix(-.5,-.4,run));S(B.elL,mix(1.35+.4*ta,.5,run));S(B.hL,.2);
 if(die){const q=die*die;B.hips.position.y-=q*.74;B.hips.rotation.x+=q*(z.dd>0?-1.5:1.65);B.thL.rotation.x+=q*.3;B.shL.rotation.z-=q*.9;B.shR.rotation.z+=q*.7}}
// how high an ankle is above the ground, from the pose alone
const AK=new T.Vector3(),ankle=(B,s)=>AK.copy(B['ft'+s].position).applyQuaternion(B['kn'+s].quaternion).add(B['kn'+s].position).applyQuaternion(B['th'+s].quaternion).add(B['th'+s].position).applyQuaternion(B.hips.quaternion).y+B.hips.position.y;
export function zpose(R,z,t,run){const B=R.B;B.hips.position.x=0;const id=z.id,S=(o,x,y=0,q=0)=>o.rotation.set(x,y,q),f=z.fold??0,ph=z.ph||0,w=clamp((z.v||0)/1.1),sw=Math.sin(t*.55+id*1.7),s2=Math.sin(t*.9+id*2.3),die=clamp(z.die||0),tw=z.twitch||0;const at=z.atk>0?Math.sin(clamp(z.atk)*PI):0;
 // each one folds a little differently: some sideways, some nearly touching the ground
 const v=(id*.618)%1,side=((id*.37)%1-.5)*.7*f,deep=.82+.3*v;
 const hp=-(.62*deep*f+(run?.28:.1)*(1-f))+tw*.1,sp=-(.62*deep*f+(run?.22:.12)*(1-f))-.03*sw*f,ch=-(.66*deep*f+(run?.18:.2)*(1-f)),hd=-.55*f+(1-f)*(run?.55:.3)-.05*s2;
  // no two walk alike: some drag a leg, some shuffle, some have an arm that no longer works, and now and then one nearly goes over
 const hs=(id*.7549)%1,lt=z.f==5||die?0:z.limp?(id%2?1:-1):hs<.3?1:hs<.6?-1:hs<.78?2:0,kn=z.kn>0&&!die?Math.sin(clamp(z.kn/1.15)*PI)**.6:0,fl=die?0:z.fl||0,g=(z.limp?.95:run?.4:lt==2?.7:.65+.35*((id*.569)%1))*(1-.35*f),lm=lt==2?0:lt;let sg=Math.sin(t*.63+id*4.1);sg=clamp((Math.abs(sg)-.86)*7.2)*Math.sign(sg)*w*(1-at)*(die||z.f==5?0:1)*(run?.6:1);sg*=Math.abs(sg);const lg=Math.sin(ph-.9)*w;
 S(B.hips,hp,.1*Math.sin(ph)*w,side*.4+.05*Math.sin(ph)*w+.07*sg);S(B.spine,sp-.10*Math.abs(sg),side*.4+tw*.12,side*.3+.16*sg);S(B.chest,ch-at*.35,-Math.sin(ph)*.12*w,side*.3);S(B.head,hd,tw*.4,side*.4+.22*Math.sin(id*3.1)+.06*s2);S(B.hair,-(hp+sp+ch+hd)*.9*clamp(f*1.2));
 const kb=.5*f*(.6+.8*v)+.12;B.hips.position.z=.2*f;const G=legs(B,z.v||0,ph,{run:run?1:0,fast:run,bad:lt,g:lt?g:0,back:.04*f,wide:.05*Math.abs(sg),base:kb*.13+.03*f+kn*.40});
 // awake, they move the way an animator had them move, some more than others; folded over, they keep their own shape
 const mc=die||z.f==5?0:(1-f)*(1-f)*(.55+.4*((id*.317)%1)),cy=ph/(2*PI);if(mc>.02){if(run)play(B,'jog',cy+CLIP.jog.contact,mc*.75,TORSO);else{play(B,'zIdle',t/CLIP.zIdle.d+id*.37,mc,TORSO);play(B,'zWalk',cy+CLIP.zWalk.contact,mc*w,TORSO)}}
 // the body drops onto the bad leg and the head follows late
 if(lm){const b=(lm>0?G.L:G.R).b*g;B.chest.rotation.z+=lm*.17*b;B.spine.rotation.z+=lm*.07*b;B.chest.rotation.x-=.07*b;B.head.rotation.z+=lm*.13*g*lg;B.head.rotation.x-=.10*g*w*Math.max(0,Math.sin(ph-.6+(lm>0?0:PI)))}else B.head.rotation.z+=.07*lg;
 B.head.rotation.z-=.24*sg;if(kn){B.spine.rotation.x-=.22*kn;B.chest.rotation.x-=.12*kn}
 // the blow lands: the body gives, the head snaps after it
 if(fl){B.spine.rotation.x+=.42*fl;B.chest.rotation.x+=.30*fl;B.chest.rotation.y+=.62*fl*(z.fs||1);B.head.rotation.x+=.45*fl;B.head.rotation.z+=.3*fl*(z.fs||1)}
 const up=-(hp+sp+ch),re=run?1.35:1.2;const al=mix(re+up*0+at*.9+.1*Math.sin(ph+id),up+.1*sw,f),ar=mix((id%3?re-.15:.35)+at*.9-.1*Math.sin(ph+id),up-.08*s2+.08,f);S(B.shL,al,0,-.1-.12*f);S(B.shR,ar,0,.1+.1*f);S(B.elL,mix(.35-at*.3,.1+.1*v,f));S(B.elR,mix(.4-at*.3,.22*(1-v),f));S(B.hL,mix(-.5,-.15,f));S(B.hR,mix(-.4,.1,f));
 if(mc>.02&&id%4){if(!run){play(B,'zIdle',t/CLIP.zIdle.d+id*.37,mc,ARMS);play(B,'zWalk',cy+CLIP.zWalk.contact,mc*w,ARMS)}else if(id%4==1)play(B,'jog',cy+CLIP.jog.contact,mc,ARMS)}
 const da=z.type==2||z.f==5?1:(id*.445)%1;if(da<.22&&!at&&!die){const u=1-f;B.shL.rotation.x=mix(B.shL.rotation.x,.16-hp-sp-ch+.3*lg,u);B.elL.rotation.x=mix(B.elL.rotation.x,.12+.14*(1+lg),u);B.hL.rotation.x*=1-u}if(sg){B.shL.rotation.z-=Math.abs(sg)*.75;B.shR.rotation.z+=Math.abs(sg)*.75;B.shL.rotation.x-=.35*Math.max(0,sg);B.shR.rotation.x-=.35*Math.max(0,-sg)}
 // the lunge: rakes and hooks, thrown with the whole body when it has stopped to strike
 if(at&&!die&&z.f!=5&&z.type!=3){const u=1-z.atk,hk=id%3==1,n=hk?'hook':'zScratch',h=hk?.58:.42,e=hk?1:.86,x=u<.55?mix(.08,h,(u/.55)**1.4):mix(h,e,(u-.55)/.45),on=clamp(u*7)*clamp((1-u)*5)*(.35+.65*(1-f)),st=1-clamp((z.v||0)/1.2);play(B,n,x,on,UPPER);if(st>0){play(B,n,x,on*st,HIPS|LEGS,B.hips.userData.y/1.226);const l=Math.min(ankle(B,'L'),ankle(B,'R'));if(l<.066)B.hips.position.y+=.066-l}}
 if(R.case?.visible&&!die){const u=-(hp+sp+ch);S(B.shL,u+1.0,-.18,.1);S(B.shR,u+1.0,.18,-.1);S(B.elL,.5);S(B.elR,.5);R.case.rotation.x=u*.85;R.case.position.y=-.1+at*.12;R.case.position.z=-.44-at*.2}
 // dead.js adds what fighting asks of a body: lunges, grabs, wounds, falls, getting up
 zpose.more?.(R,z,t);
 if(die){const q=die*die;B.hips.position.y-=q*.72;B.hips.rotation.x+=q*(z.dd>0?-1.5:1.7);B.thL.rotation.x+=q*(z.dd>0?.2:-.4);B.shL.rotation.z-=q*1.1;B.shR.rotation.z+=q*.9;B.head.rotation.x-=q*.4}
 // office dead still scroll; police stand post; politicians still campaign, without words
 if(!die&&z.f&&z.f<3&&!(z.at0)){const d=z.aw?0:1,k=R.k;if(d){if(z.f==1){S(B.shR,1.0+.05*sw,.62,.02);S(B.elR,1.3);S(B.hR,.1);S(B.shL,.12-Math.sin(ph)*.25*w,0,-.12);S(B.elL,.25);S(B.head,-.42-.04*s2,.1*sw,.06*sw)}else if(k=='pol'){const g=Math.max(0,Math.sin(t*1.3+id));S(B.shR,1.35+.5*g,-.1,.35);S(B.elR,.85-.6*g);S(B.shL,.55,.2,-.35);S(B.elL,1.2);S(B.head,.1*sw,.35*Math.sin(t*.8+id),.22*sw)}else{S(B.shL,.42,0,-.42);S(B.elL,1.15);S(B.shR,.42,0,.42);S(B.elR,1.15);S(B.head,-.08,.6*Math.sin(t*.35+id),.2*Math.sin(id*3.1))}}
  if(R.phone)R.phone.visible=!!d}}
// Whatever the poses ask for, limbs get there over a few frames instead of in one: no snapping when a zombie wakes, stops or lunges
const EQ=new T.Quaternion();
export function ease(r,k){const B=r.B;let p=r.pb,i=0;if(!p)p=r.pb=[];for(const n in B){const q=B[n].quaternion;if(k<1&&p.length>i)q.copy(EQ.set(p[i],p[i+1],p[i+2],p[i+3]).slerp(q,k));p[i++]=q.x;p[i++]=q.y;p[i++]=q.z;p[i++]=q.w}const h=B.hips.position;if(k<1&&p.length>i){h.x=p[i]+(h.x-p[i])*k;h.y=p[i+1]+(h.y-p[i+1])*k;h.z=p[i+2]+(h.z-p[i+2])*k}p[i++]=h.x;p[i++]=h.y;p[i]=h.z}
// the last touch, on bodies close enough to see: feet that hold the ground, and hair that hangs. f: 2 Best, 1 Balanced, 0 Fast
// where the player's eyes are. The dead look into them
const EYE={x:0,y:0,z:0,on:false};export const eyeOf=(x,y,z,on)=>{EYE.x=x;EYE.y=y;EYE.z=z;EYE.on=on};
const KA=new T.Vector3(),KB=new T.Quaternion(),KC=new T.Quaternion();
// weight, over whatever pose it is in: into the turn, back when it stops, forward when it goes. And a head that has found you
function alive(r,z,dt,f,far){const y=r.root.rotation.y,v=z.gv??z.v??0,D=Math.max(dt,1e-3);if(r.ly==null){r.ly=y;r.lv=v;r.tl=r.rl=r.hx=r.hy=0}const w=clamp(wr(y-r.ly)/D,-6,6),a=clamp((v-r.lv)/D,-14,14);r.ly=y;r.lv=v;const k=1-Math.exp(-dt*7),B=r.B;r.tl+=(clamp(a*.022,-.2,.16)-r.tl)*k;r.rl+=(clamp(w*Math.min(v,6)*.022,-.26,.26)-r.rl)*k;
 if(Math.abs(r.tl)+Math.abs(r.rl)>.004){B.hips.quaternion.premultiply(KB.setFromEuler(IE.set(-r.tl*.6,0,r.rl*.75,'YXZ')));turn(B.spine,-r.tl*.6,0,r.rl*.3);turn(B.head,r.tl*.8,0,-r.rl*.7)}
 // looking: the neck does what it can, and it is not quick about it
 let tx=0,ty=0;const m=z.mo||0;if(EYE.on&&z.aw&&z.type<3&&!z.pal&&!(z.fz>0)&&far<18&&(m==0||m==5||m==12||m==8)){KC.copy(r.root.quaternion).multiply(B.hips.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion).multiply(B.head.quaternion);KA.set(EYE.x-r.root.position.x,EYE.y-r.root.position.y-1.45*r.root.scale.y,EYE.z-r.root.position.z);const d=Math.hypot(KA.x,KA.z);if(d>.5&&d<11){KA.applyQuaternion(KC.invert());if(KA.z<0||f>1){const s=clamp((11-d)/3)*(z.atk>0?.5:1);tx=clamp(Math.atan2(KA.y,Math.max(.2,Math.hypot(KA.x,KA.z))),-.4,.95)*s*.85;ty=f>1?clamp(Math.atan2(-KA.x,-KA.z),-.9,.9)*s*.7:0}}}
 const q=1-Math.exp(-dt*(f>1?6:5));r.hx+=(tx-r.hx)*q;r.hy+=(ty-r.hy)*q;if(Math.abs(r.hx)+Math.abs(r.hy)>.01)turn(B.head,r.hx,r.hy,.25*r.hy)}
const ONFEET=[1,0,0,0,0,1,2,1,1,3,1,1,1];
export function plant(r,z,dt,gy,f,far){const m=z.mo||0;r.pt=(r.pt||0);if(z.die||z.doll||z.lost&3||m&&!ONFEET[m]||z.rise>0){r.fp&&(r.fp.t=9);r.ly=null}else{if(f>0&&far<(f>1?26:13))alive(r,z,dt,f,far);const still=m>0||z.atk>0,full=f>1&&far<17;if(full||still&&far<26){const k=ONFEET[m],a=k<2&&(m||z.atk>0&&(z.v||0)<1);pin(r,dt,full?gy:null,k==2?false:a?null:LG.L.s,k==2?false:a?null:LG.R.s,!!a,full)}else if(r.fp)r.fp.t=9}
 if(r.B.hair&&f>0&&far<(f>1?16:9)&&!r.root.userData.nohair)(r.lh??=new Limp(r.B.hair,r.root,1)).update(dt)}
// when the disco hits, even the dead can't help it
export function dpose(R,z,t){const B=R.B,S=(o,x,y=0,q=0)=>o.rotation.set(x,y,q),b=t*7.4+(z.id%3)*.4,c=Math.sin(b),d=Math.abs(c),v=(z.id+Math.floor(t*.6))%4;S(B.hips,0,.4*c,.14*c);S(B.spine,.02,-.2*c,-.12*c);S(B.chest,.06,-.25*c,-.08*c);S(B.head,.14*d,.3*c,.14*c);S(B.hair,0);B.hips.position.y=B.hips.userData.y-.05+.06*d;B.hips.position.z=0;const l=Math.max(0,c),r=Math.max(0,-c);S(B.thL,.5*l,0,-.1);S(B.thR,.5*r,0,.1);S(B.knL,-.9*l-.1);S(B.knR,-.9*r-.1);S(B.ftL,.2);S(B.ftR,.2);
 if(v==0){S(B.shR,2.7,0,.35+.4*c);S(B.elR,.1);S(B.shL,.4,0,-.5);S(B.elL,1.5)}else if(v==1){S(B.shL,2.5+.3*c,0,-.5);S(B.shR,2.5-.3*c,0,.5);S(B.elL,.4);S(B.elR,.4)}else if(v==2){S(B.shL,1.4+.8*c,0,-.35);S(B.shR,1.4-.8*c,0,.35);S(B.elL,1);S(B.elR,1)}else{S(B.shL,1.4,0,-1.2+.3*c);S(B.shR,1.4,0,1.2+.3*c);S(B.elL,.5*l);S(B.elR,.5*r)}if(R.phone)R.phone.visible=false}
// ---------------- Kilo
export function kilo(){const m=manMat('kilo',{live:1,mess:0,glow:'#a6ff3f',gk:2.4,env:1.1}),R=rig('kilo',m);const B=R.B,g=new Walker(R,{heavy:1,lane:.16}),fb={hips:{position:new T.Vector3(),userData:{y:0}},thL:B.shL,thR:B.shR,knL:B.elL,knR:B.elR,ftL:B.hL,ftR:B.hR},fg=new Walker({B:fb,root:R.root},{heavy:1,lane:.30});g.home=[[.32,.10,.35],[.32,-.12,.35]];fg.home=[[.50,.62,.1],[.50,.56,.1]];fg.s=[.17,.02,-.02];let lt=null,fk=1,k0=0;return{...R,pose(t,s){const dt=lt==null?0:clamp(t-lt,0,.1);lt=t;const S=(o,x,y=0,z=0)=>o.rotation.set(x,y,z),w=clamp((s.spd||0)/3),ph=2*PI*g.ph+PI/2,a=Math.sin(ph)*w,br=Math.sin(t*1.7)*.035;const k=s.act||'',q=clamp(s.q||0);
  // knuckle stance
  let hip=-.5,spn=-.22,chs=-.2,hd=.85,shL=[.86,0,-.3],shR=[.86,0,.3],eL=.02,eR=.02,jw=-.12-br,y=0,lean=0,thL=.95,thR=.8,kL=-.95,kR=-.8,tw=0;
  shL[0]+=a*.5;shR[0]-=a*.5;thL-=a*.4;thR+=a*.4;
  if(k=='roar'||k=='beat'){const u=Math.sin(q*PI);const e=clamp(u*1.8);hip=mix(hip,.12,e);spn=mix(spn,.12,e);chs=mix(chs,.12,e);hd=mix(hd,.25,e);jw=-.95*e;thL=mix(thL,.35,e);thR=mix(thR,.2,e);kL=mix(kL,-.5,e);kR=mix(kR,-.4,e);y=.12*e;if(k=='roar'){shL=[mix(.86,.5,e),0,mix(-.3,-1.25,e)];shR=[mix(.86,.5,e),0,mix(.3,1.25,e)];eL=eR=.7*e}else{const p=Math.sin(q*44);shL=[mix(.86,.75+p*.22,e),-.8*e,-.45];shR=[mix(.86,.75-p*.22,e),.8*e,.45];eL=eR=1.75*e}}
  if(k=='slam'){const up=clamp(q/.5),dn=clamp((q-.5)/.13),bk=clamp((q-.8)/.2);const e=up*(1-dn),d=dn*(1-bk);hip+=.62*e-.25*d;chs+=.35*e-.3*d;hd-=.5*e;jw=-.8*Math.max(e,d);y=.15*e-.05*d;const s=.86+2.1*e+.25*d;shL=[s,0,-.2];shR=[s,0,.2];eL=eR=.35*e+.1*d}
  if(k=='swipe'){const u=clamp(q/.4),d=clamp((q-.4)/.2),bk=clamp((q-.72)/.28);tw=(.75*u-1.6*d)*(1-bk);shR=[1.3,(-.9*u+2*d)*(1-bk),.35+.6*u*(1-bk)];eR=.45*(1-bk);jw=-.6*u*(1-bk);hip+=.18*u*(1-bk)}
  if(k=='throw'){const u=clamp(q/.5),d=clamp((q-.5)/.15),bk=clamp((q-.75)/.25);const e=u*(1-d)*(1-bk);hip+=.5*u*(1-bk);chs+=(.3*u-.7*d)*(1-bk);shL=[.86+(2.2*u-1.5*d)*(1-bk),0,-.3];shR=[.86+(2.2*u-1.5*d)*(1-bk),0,.3];eL=eR=.5*e;jw=-.7*u*(1-bk)}
  if(k=='die'){const e=q*q;hip-=.75*e;hd-=.6*e;y=-.48*e;shL=[1.5*e+.86,0,-.7];shR=[1.2*e+.86,0,.8];jw=-.4*e;thL+=.5*e;kL-=.8*e;kR-=.9*e;thR+=.5*e}
  if(k=='sit'){hip=-.12;spn=-.2;chs=-.16;hd=.35+br;thL=1.45;thR=1.5;kL=-1.35;kR=-1.45;y=-.28;shL=[.55,.1,-.5];shR=[.95,-.2,.35];eL=.7;eR=1.35;jw=-.1}
  S(B.hips,hip,tw*.4,a*.06);S(B.spine,spn+br,tw*.3);S(B.chest,chs-br,tw*.3);S(B.head,hd+(k?0:-br),-tw*.5+(s.look||0));S(B.jaw,jw);S(B.shL,...shL);S(B.shR,...shR);S(B.elL,eL);S(B.elR,eR);S(B.thL,thL,0,-.12);S(B.thR,thR,0,.12);S(B.knL,kL);S(B.knR,kR);S(B.ftL,-(hip+thL+kL));S(B.ftR,-(hip+thR+kR));
  // he walks on his knuckles: two feet and two fists, each put down and left there while the weight goes over it
  B.hips.position.set(0,B.hips.userData.y+y,B.hips.userData.z);const sit=k=='sit';cap(this,dt||1,16);stride(g,this,dt,0,0,sit?1:0,sit||k=='die'?-y:-Math.max(-.1,Math.min(y,.02)));fk=mix(fk,!k||k=='swipe'||k=='die'?1:0,1-Math.exp(-dt*(k?14:6)));k0=mix(k0,k=='swipe'?0:1,1-Math.exp(-dt*12));
  if(g.go){fg.go=1;fg.ph=(g.ph+.42)%1}fg.tw=0;stepOnly(fg,this,dt,g);{const f=g.strike*.05;turn(B.spine,-f);turn(B.head,f*.8)}
  if(fk>.01){const o=this.root,sc=o.scale.x,sn=Math.sin(o.rotation.y),cs=Math.cos(o.rotation.y);HQ.copy(B.hips.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion).invert();HP.copy(B.chest.position).applyQuaternion(B.spine.quaternion).add(B.spine.position).applyQuaternion(B.hips.quaternion).add(B.hips.position);
   for(const n of['L','R']){const f=n=='L'?fg.L:fg.F,x=f.ax-o.position.x,z=f.az-o.position.z;HT.set((cs*x-sn*z)/sc,(f.ay-o.position.y)/sc,(sn*x+cs*z)/sc).sub(HP).applyQuaternion(HQ);I3.set(n=='L'?-.7:.7,-.2,.9);KP.copy(I3);reach(B,n,HT,KP,fk*(n=='R'?k0:1));B['h'+n].rotation.set(-.25*fk,0,0)}}}}}
const KP=new T.Vector3();
// the bosses move where the game puts them: read how fast from that, and let the feet follow
function still(R,dt){const p=R.root.position,D=Math.max(dt,1e-3);let x=(p.x-(R.px??p.x))/D,z=(p.z-(R.pz??p.z))/D;R.px=p.x;R.pz=p.z;if(Math.hypot(x,z)>40)x=z=0;const k=1-Math.exp(-dt*14);R.vx=mix(R.vx||0,x,k);R.vz=mix(R.vz||0,z,k)}
function stride(g,R,dt,air,vy,held,cy){still(R,dt);const y=R.root.rotation.y;g.step(dt||1e-3,R.vx,R.vz,y,air,vy,held);g.solve(dt||1e-3,held,cy,vy);calm(R,dt||1,30)}
function stepOnly(g,R,dt){g.step(dt||1e-3,R.vx,R.vz,R.root.rotation.y,0,0,0)}

// ---------------- area bosses: one upright pose set, dressed four ways
export const BK=['kilo','panda','stag','coon','pig'];
function cart(){const g=new T.Group(),st=pm('#aab4ba',{m:.9,r:.28}),blk=pm('#15161a',{r:.8}),red=pm('#c8242c',{m:.3,r:.35}),gd=pm('#ffb52e',{m:1,r:.22}),A=(o,x,y,z,rx=0,ry=0,rz=0)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o);return o},rod=(a,b,r,m=st)=>{const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),o=new T.Mesh(new T.CylinderGeometry(r,r,v.length(),6),m);o.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());g.add(o)};
 // a shopping cart that has been to a truck pull: basket, padded throne, monster wheels
 const T0=[[-.42,.95,-.62],[.42,.95,-.62],[.5,.98,.42],[-.5,.98,.42]],B0=[[-.32,.5,-.5],[.32,.5,-.5],[.4,.5,.4],[-.4,.5,.4]];for(let i=0;i<4;i++){const j=(i+1)%4;rod(T0[i],T0[j],.026);rod(B0[i],B0[j],.024);for(let k=0;k<=7;k++){const u=k/7,m=(p,q)=>p.map((v,n)=>v+(q[n]-v)*u);rod(m(T0[i],T0[j]),m(B0[i],B0[j]),.009)}for(const h of[.33,.66]){const m=(p,q)=>p.map((v,n)=>v+(q[n]-v)*h);rod(m(T0[i],B0[i]),m(T0[j],B0[j]),.009)}}
 A(new T.Mesh(new T.BoxGeometry(.8,.12,.8),red),0,.5,0);A(new T.Mesh(new T.BoxGeometry(.86,1.25,.14),red),0,1.15,.48,-.12);for(const s of[-1,1]){A(new T.Mesh(new T.SphereGeometry(.09,12,8),gd),s*.42,1.8,.56);rod([s*.5,.98,.42],[s*.36,1.2,.72],.03)}rod([-.42,1.2,.72],[.42,1.2,.72],.04,red);
 const W=[];for(const[x,z]of[[-.62,-.5],[.62,-.5],[-.62,.45],[.62,.45]]){const w=new T.Group(),t=new T.Mesh(new T.TorusGeometry(.27,.13,10,18),blk);w.add(t);for(let i=0;i<14;i++){const k=new T.Mesh(new T.BoxGeometry(.09,.08,.26),blk),a=i/14*6.283;k.position.set(Math.cos(a)*.39,Math.sin(a)*.39,0);k.rotation.z=a;w.add(k)}const h=new T.Mesh(new T.CylinderGeometry(.17,.17,.24,12),gd);h.rotation.x=PI/2;w.add(h);const o=new T.Group();o.add(w);o.position.set(x,.4,z);o.rotation.y=PI/2;g.add(o);W.push(w)}
 for(const s of[-1,1]){const l=new T.Mesh(new T.CylinderGeometry(.09,.07,.08,14),new T.MeshBasicMaterial({color:new T.Color('#fff2c8').multiplyScalar(2)}));A(l,s*.46,.56,-.56,PI/2);const e=new T.Mesh(new T.CylinderGeometry(.045,.06,.55,8),st);A(e,s*.5,1.25,.62,.35)}
 const c=document.createElement('canvas');c.width=256;c.height=96;const q=c.getContext('2d');q.fillStyle='#ffd23c';q.fillRect(0,0,256,96);q.fillStyle='#b3162a';q.font='900 '+(q.font='900 58px "Barlow Condensed",sans-serif',Math.min(58,58*226/q.measureText('MAKE OFFER').width))+'px "Barlow Condensed",sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText('MAKE OFFER',128,50);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;A(new T.Mesh(new T.PlaneGeometry(.8,.3),new T.MeshBasicMaterial({map:tx,side:2})),0,.73,-.63,.1,PI);
 g.userData.wheels=W;return g}
export function areaBoss(k){const m=manMat(k,{live:1,mess:0,glow:k=='pig'?'#ff7a4a':'#d8ff5a',gk:1.5,env:1.15}),R=rig(k,m),B=R.B,throne=k=='coon'?cart():null;if(throne)R.root.add(throne);if(k=='pig'){const g=new T.Group(),gl=new T.MeshStandardMaterial({color:'#fff2c0',transparent:true,opacity:.55,roughness:.05,emissive:'#ffb84a',emissiveIntensity:.5});const a=new T.Mesh(new T.CylinderGeometry(.045,.02,.13,14),gl),b=new T.Mesh(new T.CylinderGeometry(.006,.006,.12,6),gl),c=new T.Mesh(new T.CylinderGeometry(.04,.04,.008,14),gl);a.position.y=.13;c.position.y=-.06;g.add(a,b,c);g.position.set(.05,-.14,-.03);g.rotation.x=-1.5;B.hL.add(g)}
 const G=throne?null:new Walker(R,{heavy:k=='panda'?.6:1,lane:.11}),HM=[[.24,.12,.3],[.24,-.12,.45]],SW=[[[.27,.24,.1],[.27,-.26,.7]],[[.26,-.24,.6],[.26,.30,.1]]];let lt=null,py=0;return{...R,k,throne,pose(t,s){const dt=lt==null?0:clamp(t-lt,0,.1);lt=t;const S=(o,x,y=0,z=0)=>o.rotation.set(x,y,z),q=clamp(s.q||0),a=s.act||'',w=clamp((s.spd||0)/3),ph=G?2*PI*G.ph+PI/2:s.ph||0,g=Math.sin(ph)*w,br=Math.sin(t*1.8)*.03,sw=Math.sin(t*2.2);
  let hip=[0,0,0],sp=[.02+br,.06*sw,0],ch=[0,-.06*sw,0],hd=[0,.05*sw,.04*sw],jw=-.05-br,rL=[.15-g*.5,0,-.18],rR=[.15+g*.5,0,.18],eL=.35,eR=.35,tL=g*.7,tR=-g*.7,kL=-.08-Math.max(0,Math.cos(ph))*.7*w,kR=-.08-Math.max(0,-Math.cos(ph))*.7*w,y=Math.abs(g)*.05,z=0;const sit=k=='coon';
  if(k=='pig'&&!a)rL=[.95,.3,-.1],eL=1.1;
  if(a=='roar'||a=='beat'){const u=Math.sin(q*PI),e=clamp(u*1.8);jw=-.6*e;ch[0]=.25*e;hd[0]=.3*e;rL=[1.2*e,0,-1.25*e];rR=[1.2*e,0,1.25*e];eL=eR=.5*e+(a=='beat'?.5*Math.sin(q*40):0);if(a=='beat')y+=.12*Math.abs(Math.sin(q*20))}
  if(a=='slam'||a=='bounce'){const hop=a=='bounce',n=hop?3:1,f=hop?(q*3)%1:q,up=clamp(f/.5),dn=clamp((f-.5)/.13),bk=clamp((f-.78)/.22),e=up*(1-dn),d=dn*(1-bk);rL=[mix(.2,2.8,e)+.9*d,0,-.25];rR=[mix(.2,2.8,e)+.9*d,0,.25];eL=eR=.3*e;sp[0]=.2*e-.55*d;ch[0]=.15*e-.3*d;jw=-.5*Math.max(e,d);y+=(hop?1.3:.25)*Math.sin(clamp(f/.63)*PI)*(f<.63?1:0)-.14*d;tL=tR=.5*e;kL=kR=-.9*e-.3*d}
  if(a=='swipe'){const u=clamp(q/.4),d=clamp((q-.4)/.2),bk=clamp((q-.72)/.28),v=(.9*u-1.9*d)*(1-bk);sp[1]=v*.6;ch[1]=v*.5;rR=[1.35,0,.2+(1.2*u-2.1*d)*(1-bk)];eR=.35*(1-bk);jw=-.4*u*(1-bk)}
  if(a=='throw'){const u=clamp(q/.5),d=clamp((q-.5)/.15),bk=clamp((q-.75)/.25);rR=[.2+(2.7*u-1.7*d)*(1-bk),0,.2];eR=.9*u*(1-d);sp[1]=(.5*u-.9*d)*(1-bk);sp[0]=(.15*u-.4*d)*(1-bk);jw=-.4*u*(1-bk)}
  if(a=='charge'){sp[0]=-.6;ch[0]=-.35;hd[0]=k=='stag'?-.35:.6;rL=[-.4+g*.6,0,-.4];rR=[-.4-g*.6,0,.4];jw=-.35}
  if(a=='sale'){rR=[2.5+.2*Math.sin(t*9),0,.2];eR=.15;rL=[.4,0,-.7];eL=1.4;jw=-.35-.2*Math.sin(t*14)}
  if(a=='dance'){const b=t*7.4,c=Math.sin(b),v=Math.floor(t*7.4/PI/4)%3;hip=[0,.35*c,.16*c];sp=[0,-.2*c,-.14*c];ch=[.08,-.2*c,-.08*c];hd=[.12*Math.abs(c),.35*c,.12*c];y+=.07*Math.abs(c);tL=.25*Math.max(0,c);tR=.25*Math.max(0,-c);kL=-.6*Math.max(0,c);kR=-.6*Math.max(0,-c);if(v==0){rR=[2.6,0,.45+.35*c];eR=.1;rL=[.5,0,-.6];eL=1.5}else if(v==1){rL=[1.6+.9*c,0,-.6];rR=[1.6-.9*c,0,.6];eL=eR=.9}else{rL=[1.4,.6*c,-1.2];rR=[1.4,.6*c,1.2];eL=eR=.25}jw=-.2}
  if(a=='deal'){const c=Math.sin(t*3.2);sp[0]=-.22;rR=[1.15+.12*c,.2,.35];eR=.85+.35*c;rL=[1.1-.12*c,-.2,-.35];eL=.85-.35*c;hd=[.1,.2*c,.22*Math.sin(t*1.7)];jw=-.12-.22*Math.abs(Math.sin(t*9))}
  if(a=='tax'){const c=Math.sin(t*11)*.05;ch[0]=.22+c;sp[0]=.12;hd[0]=.25;jw=-.75;rL=[1.45+c,0,-.95];rR=[1.45-c,0,.95];eL=eR=.4}
  if(a=='stun'){const c=Math.sin(t*3.4);hip=[0,0,.12*c];sp=[-.15,.1*c,.16*c];ch=[-.1,0,.1*c];hd=[-.25,.3*Math.cos(t*3.4),.3*c];rL=[.05,0,-.25];rR=[.05,0,.25];eL=eR=.2;jw=-.4;kL=kR=-.35;tL=tR=.3;y-=.06}
  if(a=='die'){const e=q*q;hip[0]=(sit?-.5:1.45)*e;y-=(sit?.0:.62)*e;rL=[1.6*e,0,-1.2*e];rR=[1.6*e,0,1.2*e];jw=-.5*e;hd[0]=.4*e;if(sit)hd[2]=.6*e}
  if(sit){tL=1.45;tR=1.45;kL=kR=-1.35;hip[0]=-.08+(a=='die'?hip[0]:0);y=-.02+(a=='bounce'||a=='slam'?Math.max(0,y)*.8:0);if(throne){throne.position.y=y>0.03?y*.8:0;throne.rotation.z=a=='charge'?.03*Math.sin(t*30):a=='die'?.25*q:0;throne.rotation.x=a=='charge'?-.09:0;for(const o of throne.userData.wheels)o.rotation.z=ph*1.6}}
  if(s.stop){}S(B.hips,...hip);S(B.spine,...sp);S(B.chest,...ch);S(B.head,...hd);S(B.jaw,jw);S(B.shL,...rL);S(B.shR,...rR);S(B.elL,eL);S(B.elR,eR);S(B.hL,.1);S(B.hR,.1);S(B.thL,tL-hip[0]*.6,0,-.04);S(B.thR,tR-hip[0]*.6,0,.04);S(B.knL,kL);S(B.knR,kR);S(B.ftL,sit?.2:-(tL+kL)*.8);S(B.ftR,sit?.2:-(tR+kR)*.8);B.hips.position.y=(sit?.82:B.hips.userData.y)+y;B.hips.position.z=z;
  if(G){cap(this,dt||1,a=='bounce'||a=='charge'?22:15);if(!a){const c=Math.cos(2*PI*G.ph)*w;turn(B.hips,0,-.13*c);turn(B.spine,0,.10*c);turn(B.chest,0,.20*c,.05*Math.sin(2*PI*G.ph)*w)}
   // the hop is real only while he is in the air; everything else happens over planted feet
   const hop=a=='bounce'?Math.max(0,y):0,sc=this.root.scale.y,vy=(hop-py)/Math.max(dt,1e-3)*sc;py=hop;const e=a=='die'?q:0,fall=sm(clamp((e-.22)/.4));
   if(e){hip[0]=1.45*fall;S(B.hips,1.45*fall);S(B.spine,mix(-.35*sm(clamp(e*4)),-.08,fall));S(B.chest,mix(-.3*sm(clamp(e*4)),.1,fall));S(B.head,mix(-.5*sm(clamp(e*4)),.25,fall),.35*fall);S(B.thL,mix(.9,.20,sm(clamp((e-.4)/.3))),0,-.16);S(B.thR,mix(1.1,.55,sm(clamp((e-.45)/.3))),0,.2);S(B.knL,mix(-1.4,-.25,sm(clamp((e-.4)/.3))));S(B.knR,mix(-1.5,-1.0,sm(clamp((e-.45)/.3))));S(B.ftL,-.3);S(B.ftR,-.3)}
   G.home=a=='swipe'||a=='throw'?SW[q<(a=='swipe'?.33:.42)||q>.8?0:1]:HM;G.hop=hop;stride(G,this,dt,hop*sc,vy,fall,e?mix(.42*sm(clamp(e*4.5)),B.hips.userData.y-.25,fall):a=='bounce'?-y:-Math.min(y,.03));const f=G.strike*.055*w;turn(B.spine,-f);turn(B.chest,-f*.6);turn(B.head,f*1.2)}}}}

export const armMat=coat=>manMat('fist',{live:1,mess:0,gk:0,env:1.2,cloth:new T.Color(COATS[coat]||'#1b2026').multiplyScalar(1.9),rim:'#8fb4d8',rk:.16,tone:'#dcb8a4',fill:'#dfe8ff',fk:.12});
export function fist(mat){const m=new T.Mesh(geo('fist'),mat);m.frustumCulled=false;return m}
// rigs are made the first time a kind is needed, then reused
export const CAST=new Set();
export class ZPool{constructor(scene,cap){this.scene=scene;this.cap=cap;this.f={};this.n=0;for(const k of[...ZK,...SPK,'wA','wB','cop','pol','iA','iB']){this.f[k]=[];this.f[k].push(this.make(k))}}
 make(k){const r=zombie(k,this.n++);r.k=k;r.root.visible=false;this.scene.add(r.root);CAST.add(r);const u=r.root.updateMatrixWorld;r.root.updateMatrixWorld=function(f){if(this.visible)u.call(this,f)};return r}
 get(z){const k=kindOf(z);let r=this.f[k].pop();if(!r){if(this.n>=this.cap){const o=Object.keys(this.f).filter(q=>q!=k&&this.f[q].length).sort((a,b)=>this.f[b].length-this.f[a].length)[0];if(!o)return null;const d=this.f[o].pop();this.scene.remove(d.root);CAST.delete(d);d.root.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh)o.geometry.dispose()});d.mesh.skeleton.dispose();d.mat.dispose();this.n--}r=this.make(k)}r.root.visible=true;r.pb=null;return r}
 put(r){r.root.visible=false;r.B.hips.position.x=0;if(r.cut){for(const j of r.cut)r.B[j].scale.setScalar(1);for(const o of r.st)o.removeFromParent();r.cut=r.st=r.jet=null}this.f[r.k].push(r)}}

