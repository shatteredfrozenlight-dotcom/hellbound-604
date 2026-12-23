import * as T from 'three';
import FIG from './figs.json';
import {weapon} from './actors.js';
import {buildGun} from './guns.js';
import {COATS,HAIRS,AURAS} from './data.js';
const PI=Math.PI,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const bin=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
const cache={};
function geo(k){if(cache[k])return cache[k];const f=FIG[k],g=new T.BufferGeometry(),n=f.n;const p=bin(f.p,Int16Array),P=new Float32Array(n*3);for(let i=0;i<n*3;i++)P[i]=p[i]/32767*f.ext;const c=bin(f.c,Uint8Array),C=new Float32Array(n*3);for(let i=0;i<n*3;i++)C[i]=(c[i]/255)**2;
 const N3=bin(f.nr,Int8Array),N4=new Float32Array(n*3);for(let i=0;i<n*3;i++)N4[i]=N3[i]/127;
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N4,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('aux',new T.BufferAttribute(bin(f.a,Uint8Array),4,true));g.setAttribute('skinIndex',new T.BufferAttribute(bin(f.si,Uint8Array),4));g.setAttribute('skinWeight',new T.BufferAttribute(bin(f.sw,Uint8Array),4,true));g.setIndex(new T.BufferAttribute(bin(f.i,Uint16Array),1));return cache[k]=g}
let nt;const noiseTex=()=>{if(nt)return nt;const n=128,d=new Uint8Array(n*n*4);let s=9;const r=()=>(s=s*16807%2147483647)/2147483647;const h=new Float32Array(n*n);for(let o=1;o<=16;o*=2){const g=n/o/2|0||1,m=Math.ceil(n/g),v=Array.from({length:m*m},r);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=x/g,b=y/g,i=a|0,j=b|0,u=a-i,w=b-j,V=(p,q)=>v[(q%m)*m+p%m];h[y*n+x]+=((V(i,j)*(1-u)+V(i+1,j)*u)*(1-w)+(V(i,j+1)*(1-u)+V(i+1,j+1)*u)*w)*(.4+.1*(5-Math.log2(o)))}}let lo=9,hi=-9;for(const v of h){lo=Math.min(lo,v);hi=Math.max(hi,v)}for(let i=0;i<n*n;i++){const v=(h[i]-lo)/(hi-lo)*255;d[i*4]=v;d[i*4+1]=h[(i*7+31)%(n*n)]*60;d[i*4+2]=v;d[i*4+3]=255}nt=new T.DataTexture(d,n,n);nt.wrapS=nt.wrapT=T.RepeatWrapping;nt.magFilter=T.LinearFilter;nt.minFilter=T.LinearMipmapLinearFilter;nt.generateMipmaps=true;nt.needsUpdate=true;return nt};
export const RIM={value:new T.Color('#ff9a5c').multiplyScalar(.3)};
export function charMat(o={}){const u={uFill:{value:new T.Color(o.fill||'#000').multiplyScalar(o.fk||0)},uFace:{value:o.face||noiseTex()},uHero:{value:o.face?1:0},uCoat:{value:new T.Color(o.coat||'#fff')},uHair:{value:new T.Color(o.hair||'#fff')},uTone:{value:new T.Color(o.tone||'#fff')},uGlow:{value:new T.Color(o.glow||'#9dff52').multiplyScalar(o.gk||2.6)},uIce:{value:0},uHit:{value:0},uN:{value:noiseTex()},uRim:o.rim?{value:new T.Color(o.rim).multiplyScalar(o.rk||.8)}:RIM,uDet:{value:o.det||14},uFur:{value:o.fur||0}};
 const m=new T.MeshStandardMaterial({vertexColors:true,envMapIntensity:o.env||1});m.userData.u=u;m.customProgramCacheKey=()=>'char';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aux;varying vec4 vAux;flat varying float vSl;varying vec3 vBP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAux=aux;vSl=aux.w*4.;vBP=position;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 varying vec4 vAux;flat varying float vSl;varying vec3 vBP;uniform vec3 uCoat,uHair,uTone,uGlow,uRim;uniform float uIce,uHit,uDet,uHero;uniform sampler2D uN,uFace;uniform vec3 uFill;float dH;
 float det(vec3 p){return texture2D(uN,p.xy+p.z*.37).r*.5+texture2D(uN,p.zy*1.03+p.x*.41).r*.5;}`)
 .replace('#include <color_fragment>',`#include <color_fragment>
 float sl=vSl;if(sl>.5&&sl<1.5)diffuseColor.rgb*=uCoat*33.;else if(sl>1.5&&sl<2.5)diffuseColor.rgb*=uHair;else diffuseColor.rgb*=uTone;
 dH=det(vBP*uDet);if(sl>2.5)dH=mix(.5,dH,.12);if(sl>3.5)dH=.5;float dF=det(vBP*uDet*.23);diffuseColor.rgb*=.62+dH*.5+dF*.3;float isF=0.,isE=0.;
 if(uHero>.5&&sl>2.5&&sl<3.5&&vBP.y>1.55){vec4 fp=texture2D(uFace,vec2((vBP.x+.1)/.2,(vBP.y-1.56)/.3));float fz=smoothstep(.01,-.045,vBP.z);diffuseColor.rgb*=mix(vec3(1.),fp.rgb*2.,fz);isF=1.;}
 if(sl>3.5){isE=1.;vec2 e=vec2(abs(vBP.x)-.0299,vBP.y-1.7122)*.8;float r=length(e),an=atan(e.y,e.x);vec3 ir=mix(vec3(.05,.2,.46),vec3(.36,.68,.95),smoothstep(.0055,.0024,r)*.6+.4*fract(sin(floor(an*13.)*7.3)*43.));ir*=1.-smoothstep(.0048,.0062,r)*.8;vec3 sc=vec3(.86,.84,.82)*(1.-smoothstep(.006,.012,abs(e.x))*.35);vec3 ec=mix(ir,sc,smoothstep(.0058,.0066,r));ec*=smoothstep(.0021,.0027,r);ec+=vec3(1.)*smoothstep(.0014,.0008,length(e-vec2(-.0022*sign(vBP.x),.0024)));diffuseColor.rgb=ec*(.45+.55*smoothstep(.0045,-.001,e.y));}
 float ck=smoothstep(.06,.0,abs(dF-.5))*uIce;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.12,.3,.42),vec3(.6,.82,.95),dH)+ck*.4,uIce*.9);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(uHero*(sl>2.5?0.:.12)+mix(vAux.x+(dH-.5)*.3,.12+dH*.2,uIce),.3,1.);')
 .replace('#include <metalnessmap_fragment>','float metalnessFactor=vAux.y*(1.-uIce);')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {vec3 dp1=dFdx(-vViewPosition),dp2=dFdy(-vViewPosition);float h1=dFdx(dH),h2=dFdy(dH);vec3 r1=cross(dp2,normal),r2=cross(normal,dp1);float dt=dot(dp1,r1);vec3 g=sign(dt)*(h1*r1+h2*r2);normal=normalize(abs(dt)*normal-g*mix(.0065,.0026,uHero)*(1.+uIce));}`)
 .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 float fr=pow(1.-min(1.,abs(dot(normal,normalize(vViewPosition)))),3.);{vec3 kd=normalize(vec3(-.35,.55,.75));float kl=clamp(dot(normal,kd)*.62+.38,0.,1.);vec3 sk=diffuseColor.rgb*uFill*(kl*.95+.12);if(isF>.5)sk+=diffuseColor.rgb*uFill*vec3(.34,.1,.05)*smoothstep(-.35,.25,dot(normal,kd))*(1.-kl)*1.6;totalEmissiveRadiance+=sk;if(isE>.5)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.05,.12,.2);}
 totalEmissiveRadiance+=uGlow*vAux.z*vAux.z*(1.-uIce*.7)+uRim*mix(fr,fr*fr*.9,uHero)*(1.-uIce)*(.35+.65*clamp(normal.y+.5,0.,1.))*(uHero>.5?(sl>1.5&&sl<2.5?.12:isF>.5?.5:1.):1.)+vec3(.35,.7,1.)*uIce*(fr*.9+ck*.25)+uHit*vec3(1.,.35,.2)*.38;`)};return m}
export function rig(k,mat){const f=FIG[k],B={},L=[];for(const[n,p,o,r]of f.bones){const b=new T.Bone();b.name=n;b.position.set(...o);b.rotation.set(...r);B[n]=b;L.push(b);if(p)B[p].add(b)}const m=new T.SkinnedMesh(geo(k),mat);const root=new T.Group();root.add(B.hips,m);root.updateMatrixWorld(true);m.bind(new T.Skeleton(L),new T.Matrix4());for(const b of L){b.rotation.set(0,0,0);b.rotation.order='YXZ'}B.hips.userData.y=B.hips.position.y;B.hips.userData.z=B.hips.position.z;m.castShadow=true;m.frustumCulled=false;return{root,B,mesh:m,mat}}
// ---------------- hero
export function hero(load){const aura=AURAS[load.aura]||'#6cc8ff',mat=charMat({coat:COATS[load.coat]||'#1b2026',hair:HAIRS[load.hair]||'#b08a5a',glow:aura,gk:1.1,det:24,face:facePaint(),fill:'#fff1e6',fk:.25,rim:aura,rk:.34}),R=rig('hero',mat),B=R.B;
 const mel=weapon(load.melee,aura),gun=buildGun(load.gun,aura,load.gmod),hold=new T.Group();hold.position.set(-.005,-.075,-.02);B.hR.add(hold);hold.add(mel,gun);
 if(load.patch){const p=new T.Mesh(new T.PlaneGeometry(.085,.053),new T.MeshStandardMaterial({map:patch(),roughness:.8,side:2}));p.position.set(.082,-.115,0);p.rotation.y=PI/2;B.shR.add(p)}
 const O={root:R.root,B,mat,aura,mel,gun,ph:0,muzzle:gun.userData.muzzle,swing:null,d:0,c:0,
 pose(dt,s){O.ph+=dt*(4+s.spd*1.35);const w=clamp(s.spd/4),a=Math.sin(O.ph)*.72*w,b=Math.cos(O.ph),g=!!s.guard,ex=k=>1-Math.exp(-dt*k),br=Math.sin((O.t=(O.t||0)+dt)*1.6)*.02;O.d=mix(O.d,s.down?1:0,ex(7));O.c=mix(O.c,s.cast?1:0,ex(9));const st=(1-w)*(g?1:.45),R=(o,x,y=0,z=0)=>o.rotation.set(x,y,z);
  R(B.thL,a+.42*st-w*-.06,.0,-.2*st);R(B.thR,-a-.2*st,-.25*st,.24*st);R(B.knL,-Math.max(0,-b)*1.25*w-.5*st-.1*w);R(B.knR,-Math.max(0,b)*1.25*w-.16*st-.1*w);R(B.ftL,.08*st+.1*w,0,.2*st);R(B.ftR,.36*st+.1*w,0,-.24*st);
  B.hips.position.y=B.hips.userData.y-.055*st+Math.abs(Math.sin(O.ph))*.045*w-.72*O.d;R(B.hips,-O.d*1.35-.05*w,g?.3:0,0);const P=s.pitch||0;R(B.spine,-.08*w+P*.18-O.c*.1+br,g?-.1:0);R(B.chest,-.05*w+P*.18-O.c*.12+(g?-.08:0),g?-.12:0);R(B.head,P*.4+(g?.02:0)-br,g?-.12:0);
  mel.visible=s.wep==0;gun.visible=s.wep==1;let rs=[.62,.1,.28],re=1.05,ls=[.78,-.62,-.2],le=1.05,hr=[-1.4,0,.25],lh=[0,0,0];if(g){rs=[.42,.35,.42];re=1.25;ls=[.72,-.75,-.12];le=1.12;hr=[-1.5,.0,.45]}
  if(s.wep==1){const p=1.42+P*.62;rs=[p,.12,.1];re=.12;ls=[p-.02,-.55,-.05];le=.22;hr=[-PI/2+.02,-.12,0]}
  // sword arm: shoulder x lifts the arm, z sweeps it sideways, and the wrist lays the blade out along the arm
  if(O.swing){O.swing.t+=dt/O.swing.dur;const t=O.swing.t,K=O.swing.kind;if(t>=1)O.swing=null;else{const k=1-(1-clamp(t/.28))**2,q=clamp((t-.28)/.34),e=1-(1-q)**2.6,u=1-clamp((t-.74)/.26)**1.5,on=k*u,lg=Math.sin(clamp(t/.85)*PI)*(1-.75*w);let r,l,re2=.22,le2=.6,h,yaw=0,lean=0,roll=0,spin=0;
   if(K==1){r=[1.2+.1*e,0,mix(-1.05,1.15,e)];re2=mix(.75,.1,e);l=[1.0-.9*e,0,mix(.35,-.75,e)];h=[-PI+.3,0,mix(-.55,.35,e)];yaw=mix(.55,-.6,e);lean=-.1}
   else if(K==3){r=[mix(-.35,2.75,e),0,mix(.55,-.3,e)];l=[mix(.6,-.5,e),0,-.55];h=[mix(-PI+.2,-PI-.15,e),0,mix(.3,-.2,e)];yaw=mix(-.6,.45,e);lean=mix(-.42,.2,e);roll=.1*e}
   else if(K==4){r=[1.42,0,mix(-1.0,1.3,clamp(e*2))];re2=mix(.8,.06,clamp(e*2));l=[1.2,0,mix(.3,-1.25,e)];le2=.3;h=[-PI+.12,0,mix(-.5,.25,e)];lean=-.24;yaw=mix(.6,0,clamp(e*2));const z=clamp((t-.2)/.5);spin=-2*PI*z*z*(3-2*z)}
   else if(K>=2){r=[mix(2.9,.55,e),0,mix(.05,-.12,e)];l=[mix(2.7,.6,e),-.45,.1];re2=mix(.7,.1,e);le2=mix(.8,.25,e);h=[mix(-1.7,-PI+.35,e),0,0];lean=mix(.22,-.5,e)}
   else{r=[1.45-.2*e,0,mix(1.25,-.95,e)];re2=mix(.35,.12,e);l=[mix(1.2,.1,e),0,mix(-.4,-.8,e)];h=[-PI+.3,0,mix(.5,-.4,e)];yaw=mix(-.6,.6,e);lean=-.12}
   const X=(p,q)=>p.map((v,i)=>mix(v,q[i],on));rs=X(rs,r);ls=X(ls,l);hr=X(hr,h);re=mix(re,re2,on);le=mix(le,le2,on);B.spine.rotation.y+=yaw*.55*on;B.chest.rotation.y+=yaw*.5*on;B.head.rotation.y-=yaw*.7*on;B.spine.rotation.x+=lean*.6*on;B.chest.rotation.x+=lean*.4*on;B.head.rotation.x-=lean*.6*on;B.chest.rotation.z+=roll*on;B.hips.rotation.y+=spin+yaw*.25*on;
   const F=K==1||K==3?-1:1,A=F>0?[B.thL,B.knL,B.ftL,B.thR,B.knR,B.ftR]:[B.thR,B.knR,B.ftR,B.thL,B.knL,B.ftL];A[0].rotation.x+=.62*lg;A[1].rotation.x-=.8*lg;A[2].rotation.x+=.18*lg;A[3].rotation.x-=.42*lg;A[4].rotation.x-=.3*lg;A[5].rotation.x+=.5*lg;B.hips.position.y-=.1*lg}}
  const c=O.c,S=(o,v,z)=>o.rotation.set(mix(v[0],.35,c),mix(v[1],0,c),mix(v[2],z,c));S(B.shR,rs,.95);S(B.shL,ls,-.95);R(B.elR,mix(re,.75,c));R(B.elL,mix(le,.75,c));if(w>.1&&s.wep==0&&!O.swing){B.shL.rotation.x=mix(ls[0],-a*.8,w*(1-c));B.shL.rotation.y*=1-w}hold.rotation.set(...hr)},
 dispose(){mat.dispose();R.mesh.skeleton.dispose()}};return O}
let pt;function patch(){if(pt)return pt;const c=document.createElement('canvas');c.width=192;c.height=120;const g=c.getContext('2d');g.scale(2,2);g.fillStyle='#d8232f';g.fillRect(0,0,96,60);g.fillStyle='#f4f1ea';g.fillRect(24,0,48,60);g.fillStyle='#d8232f';const L=[[0,-22],[4,-14],[9,-17],[7,-6],[13,-12],[15,-8],[21,-9],[18,-2],[21,0],[10,9],[11,13],[1.2,11],[1.2,21]];g.beginPath();L.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](48+x,30+y));[...L].reverse().forEach(([x,y])=>g.lineTo(48-x,30+y));g.fill();pt=new T.CanvasTexture(c);pt.colorSpace=T.SRGBColorSpace;return pt}
// ---------------- the folded dead. fold 1 = bent double, asleep on their feet; 0 = awake
export const ZK=['zA','zB','zC','zD'];
export function zombie(i){const k=ZK[i%4];const m=charMat({tone:new T.Color().setHSL((i*.173)%1,.22,.72+.2*((i*.37)%1)).multiplyScalar(1.7),glow:'#8dff45',gk:2.2,det:13});return rig(k,m)}
export function zpose(R,z,t,run){const B=R.B,id=z.id,S=(o,x,y=0,q=0)=>o.rotation.set(x,y,q),f=z.fold??0,ph=z.ph||0,w=clamp((z.v||0)/1.1),sw=Math.sin(t*.55+id*1.7),s2=Math.sin(t*.9+id*2.3),die=clamp(z.die||0),tw=z.twitch||0;const at=z.atk>0?Math.sin(clamp(z.atk)*PI):0;
 // each one folds a little differently: some sideways, some nearly touching the ground
 const v=(id*.618)%1,side=((id*.37)%1-.5)*.7*f,deep=.82+.3*v;
 const hp=-(.62*deep*f+(run?.28:.1)*(1-f))+tw*.1,sp=-(.62*deep*f+(run?.22:.12)*(1-f))-.03*sw*f,ch=-(.66*deep*f+(run?.18:.2)*(1-f)),hd=-.55*f+(1-f)*(run?.55:.3)-.05*s2;
 const la=Math.sin(ph)*(run?.95:.5)*w,b=Math.cos(ph);S(B.hips,hp,.1*Math.sin(ph)*w,side*.4+.05*Math.sin(ph)*w);S(B.spine,sp,side*.4+tw*.12,side*.3);S(B.chest,ch-at*.35,-Math.sin(ph)*.12*w,side*.3);S(B.head,hd,tw*.4,side*.4+.22*Math.sin(id*3.1)+.06*s2);S(B.hair,-(hp+sp+ch+hd)*.9*clamp(f*1.2));
 const kb=.5*f*(.6+.8*v)+.12;S(B.thL,-hp+la+kb*.75,0,-.09-side*.3);S(B.thR,-hp-la+kb*.45,0,.09-side*.3);S(B.knL,-kb*1.3-Math.max(0,-b)*(run?1.3:.6)*w);S(B.knR,-kb*.8-Math.max(0,b)*(run?1.3:.6)*w);S(B.ftL,kb*.55);S(B.ftR,kb*.35);
 B.hips.position.y=B.hips.userData.y-kb*.13-.02*Math.abs(Math.sin(ph))*w-.03*f;B.hips.position.z=.2*f;
 const up=-(hp+sp+ch),re=run?1.35:1.2;const al=mix(re+up*0+at*.9+.1*Math.sin(ph+id),up+.1*sw,f),ar=mix((id%3?re-.15:.35)+at*.9-.1*Math.sin(ph+id),up-.08*s2+.08,f);S(B.shL,al,0,-.1-.12*f);S(B.shR,ar,0,.1+.1*f);S(B.elL,mix(.35-at*.3,.1+.1*v,f));S(B.elR,mix(.4-at*.3,.22*(1-v),f));S(B.hL,mix(-.5,-.15,f));S(B.hR,mix(-.4,.1,f));
 if(die){const q=die*die;B.hips.position.y-=q*.72;B.hips.rotation.x+=q*(z.dd>0?-1.5:1.7);B.thL.rotation.x+=q*(z.dd>0?.2:-.4);B.shL.rotation.z-=q*1.1;B.shR.rotation.z+=q*.9;B.head.rotation.x-=q*.4}}
// ---------------- Kilo
export function kilo(){const m=charMat({glow:'#a6ff3f',gk:2.4,det:7,env:1.1}),R=rig('kilo',m);const B=R.B;return{...R,pose(t,s){const S=(o,x,y=0,z=0)=>o.rotation.set(x,y,z),w=clamp((s.spd||0)/3),ph=s.ph||0,a=Math.sin(ph)*w,br=Math.sin(t*1.7)*.035;const k=s.act||'',q=clamp(s.q||0);
  // knuckle stance
  let hip=-.5,spn=-.22,chs=-.2,hd=.85,shL=[.86,0,-.3],shR=[.86,0,.3],eL=.02,eR=.02,jw=-.12-br,y=0,lean=0,thL=.95,thR=.8,kL=-.95,kR=-.8,tw=0;
  shL[0]+=a*.5;shR[0]-=a*.5;thL-=a*.4;thR+=a*.4;
  if(k=='roar'||k=='beat'){const u=Math.sin(q*PI);const e=clamp(u*1.8);hip=mix(hip,.12,e);spn=mix(spn,.12,e);chs=mix(chs,.12,e);hd=mix(hd,.25,e);jw=-.95*e;thL=mix(thL,.35,e);thR=mix(thR,.2,e);kL=mix(kL,-.5,e);kR=mix(kR,-.4,e);y=.12*e;if(k=='roar'){shL=[mix(.86,.5,e),0,mix(-.3,-1.25,e)];shR=[mix(.86,.5,e),0,mix(.3,1.25,e)];eL=eR=.7*e}else{const p=Math.sin(q*44);shL=[mix(.86,.75+p*.22,e),-.8*e,-.45];shR=[mix(.86,.75-p*.22,e),.8*e,.45];eL=eR=1.75*e}}
  if(k=='slam'){const up=clamp(q/.5),dn=clamp((q-.5)/.13),bk=clamp((q-.8)/.2);const e=up*(1-dn),d=dn*(1-bk);hip+=.62*e-.25*d;chs+=.35*e-.3*d;hd-=.5*e;jw=-.8*Math.max(e,d);y=.15*e-.05*d;const s=.86+2.1*e+.25*d;shL=[s,0,-.2];shR=[s,0,.2];eL=eR=.35*e+.1*d}
  if(k=='swipe'){const u=clamp(q/.4),d=clamp((q-.4)/.2),bk=clamp((q-.72)/.28);tw=(.75*u-1.6*d)*(1-bk);shR=[1.3,(-.9*u+2*d)*(1-bk),.35+.6*u*(1-bk)];eR=.45*(1-bk);jw=-.6*u*(1-bk);hip+=.18*u*(1-bk)}
  if(k=='throw'){const u=clamp(q/.5),d=clamp((q-.5)/.15),bk=clamp((q-.75)/.25);const e=u*(1-d)*(1-bk);hip+=.5*u*(1-bk);chs+=(.3*u-.7*d)*(1-bk);shL=[.86+(2.2*u-1.5*d)*(1-bk),0,-.3];shR=[.86+(2.2*u-1.5*d)*(1-bk),0,.3];eL=eR=.5*e;jw=-.7*u*(1-bk)}
  if(k=='die'){const e=q*q;hip-=.75*e;hd-=.6*e;y=-.48*e;shL=[1.5*e+.86,0,-.7];shR=[1.2*e+.86,0,.8];jw=-.4*e;thL+=.5*e;kL-=.8*e;kR-=.9*e;thR+=.5*e}
  if(k=='sit'){hip=-.12;spn=-.2;chs=-.16;hd=.35+br;thL=1.45;thR=1.5;kL=-1.35;kR=-1.45;y=-.28;shL=[.55,.1,-.5];shR=[.95,-.2,.35];eL=.7;eR=1.35;jw=-.1}
  S(B.hips,hip,tw*.4,a*.06);S(B.spine,spn+br,tw*.3);S(B.chest,chs-br,tw*.3);S(B.head,hd+(k?0:-br),-tw*.5+(s.look||0));S(B.jaw,jw);S(B.shL,...shL);S(B.shR,...shR);S(B.elL,eL);S(B.elR,eR);S(B.thL,thL,0,-.12);S(B.thR,thR,0,.12);S(B.knL,kL);S(B.knR,kR);S(B.ftL,-(hip+thL+kL));S(B.ftR,-(hip+thR+kR));B.hips.position.y=B.hips.userData.y+y+Math.abs(Math.sin(ph))*.05*w}}}

export function fist(mat){const m=new T.Mesh(geo('fist'),mat);m.frustumCulled=false;return m}
export class ZPool{constructor(scene,n){this.f={};this.n=0;for(const[k,i]of ZK.map((k,i)=>[k,i])){this.f[k]=[];for(let j=0;j<n;j++){const r=zombie(i+j*4);r.k=k;r.root.visible=false;scene.add(r.root);this.f[k].push(r)}}}
 get(z){const w=z.type==2?['zB','zA']:z.type==1?['zD','zC','zA']:[ZK[z.id%4],ZK[(z.id+1)%4],ZK[(z.id+2)%4],ZK[(z.id+3)%4]];for(const k of[...w,...ZK]){const r=this.f[k].pop();if(r){r.root.visible=true;return r}}return null}
 put(r){r.root.visible=false;this.f[r.k].push(r)}}

// the painted layer of the face: brows, stubble, lips, warmth. 0.5 grey = leave the skin alone
const MY=.0843;let fpT;function facePaint(){if(fpT)return fpT;const W=1024,H=1536,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),X=x=>(x+.1)/.2*W,Y=y=>H-(y/.3)*H,S=W/.2;let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;g.fillStyle='rgb(128,128,128)';g.fillRect(0,0,W,H);
 const blob=(x,y,rx,ry,col,a)=>{g.save();g.translate(X(x),Y(y));g.scale(rx*S,ry*S);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,`rgba(${col},${a})`);q.addColorStop(1,`rgba(${col},0)`);g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore()};
 for(let i=0;i<5200;i++){const x=(r()-.5)*.17,y=r()*.24,b=r()<.5;blob(x,y,.0008+r()*.0022,.0008+r()*.002,b?'150,120,108':'132,132,128',.10*r())}
 for(const q of[-1,1]){blob(q*.045,.118,.022,.018,'158,112,102',.42);blob(q*.0312,.1435,.016,.006,'112,98,104',.5);blob(q*.0312,.1605,.018,.006,'108,92,90',.5);blob(q*.016,.158,.009,.012,'104,90,88',.35);blob(q*.047,.093,.016,.022,'112,100,98',.35)}
 blob(0,.119,.013,.011,'152,112,100',.45);blob(0,.1,.012,.006,'112,100,98',.3);
 // stubble: jaw, chin, upper lip
 for(let i=0;i<15000;i++){const x=(r()-.5)*.13,y=.02+r()*.085,ax=Math.abs(x),lip=y>.095,ok=lip?(ax<.024&&y<.106&&ax>.002):(y<.079-ax*.1||ax>.027)&&y<.05+ax*.95+.012&&!(y>.079&&ax<.026);if(!ok)continue;g.strokeStyle=`rgba(74,62,58,${.13+.2*r()})`;g.lineWidth=1.1;g.beginPath();g.moveTo(X(x),Y(y));g.lineTo(X(x)+(r()-.5)*3,Y(y)+3+r()*4);g.stroke()}blob(0,.045,.05,.03,'112,108,110',.34);
 // brows
 for(const q of[-1,1]){blob(q*.026,.1615,.015,.0045,'92,76,66',.5);for(let i=0;i<900;i++){const u=r(),x=.0108+.0375*u,y=.1588+.0052*Math.sin(u*2.2)+(r()-.5)*(.0086-.0056*u);g.strokeStyle=`rgba(${34+r()*22},${24+r()*14},${18+r()*10},${.45+.45*r()})`;g.lineWidth=1.7;g.beginPath();g.moveTo(X(q*x),Y(y));g.quadraticCurveTo(X(q*(x+.003)),Y(y+.002*(1-u)),X(q*(x+.006)),Y(y+.0024-.005*u));g.stroke()}}
 // lips
 for(const[y0,k]of[[MY+.0012,1],[MY-.0008,-1]]){g.fillStyle='rgba(150,92,88,.5)';g.beginPath();for(let i=0;i<=30;i++){const u=i/15-1;g[i?'lineTo':'moveTo'](X(u*.0225),Y(y0))}for(let i=30;i>=0;i--){const u=i/15-1,w=Math.sqrt(Math.max(0,1-u*u*.98));g.lineTo(X(u*.0225),Y(y0+k*w*(k>0?.0052-.0014*Math.exp(-u*u*40):.0074)))}g.fill()}g.strokeStyle='rgba(70,34,32,.75)';g.lineWidth=4;g.beginPath();for(let i=0;i<=30;i++){const u=i/15-1;g[i?'lineTo':'moveTo'](X(u*.0235),Y(MY-.001*u*u))}g.stroke();
 for(const q of[-1,1]){g.strokeStyle='rgba(40,26,24,.85)';g.lineWidth=5;g.beginPath();for(let i=0;i<=20;i++){const u=i/10-1;g[i?'lineTo':'moveTo'](X(q*(.0299+u*.0142)),Y(.1525+.0046+.0006*u-.0046*u*u))}g.stroke();g.strokeStyle='rgba(90,60,54,.5)';g.lineWidth=3;g.beginPath();for(let i=0;i<=20;i++){const u=i/10-1;g[i?'lineTo':'moveTo'](X(q*(.0299+u*.0135)),Y(.1525-.0052+.0036*u*u))}g.stroke()}
 // frown lines, mouth crease, a thin scar through the left brow
 g.strokeStyle='rgba(96,74,68,.4)';g.lineWidth=3;for(const q of[-1,1]){g.beginPath();g.moveTo(X(q*.0055),Y(.168));g.quadraticCurveTo(X(q*.0075),Y(.176),X(q*.005),Y(.183));g.stroke()}g.strokeStyle='rgba(188,146,132,.75)';g.lineWidth=5;g.beginPath();g.moveTo(X(-.044),Y(.183));g.lineTo(X(-.037),Y(.162));g.stroke();g.beginPath();g.moveTo(X(-.034),Y(.139));g.lineTo(X(-.0315),Y(.129));g.stroke();
 fpT=new T.CanvasTexture(c);fpT.anisotropy=4;return fpT}
