// What makes a wall a building: fire escapes, rain pipes, awnings, sign lamps, lobby canopies, meters and ducts, painted advertisements,
// the ribs and ledges of office fronts, and the light that falls out of shop doors. Each building is dressed from its own number, so every
// phone hangs the same things in the same places. Only what is near is drawn, a few shapes many times over. Nothing here can be bumped into.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {CT,wrap} from './city.js';
import {FINE} from './gfx.js';
import {ROLL,DARK} from './storm.js';
const {sin,cos,abs,max,min,round,floor,hypot,PI}=Math,f=Math.fround,fr=v=>f(v-floor(v));
// the shaders' own dice (fh in world.js)
export const fh=(x,y)=>{let a=fr(f(f(x*f(.3183099))+f(.11))),b=fr(f(f(y*f(.3678794))+f(.17)));const d=f(f(a*f(b+f(19.19)))+f(b*f(a+f(19.19))));a=f(a+d);b=f(b+d);return[fr(f(f(a*b)*f(95.43))),fr(f(f(f(a+b)*a)*f(47.17)))]};
// which design an office or a glass tower is (vr in city.js), and whether a spot on its wall, in metres within a bay, is glass
export const design=(m,sd)=>sd%(m=='office'?6:m=='apt'?4:5);
export const officeGlass=(sd,x,y)=>{const v=design('office',sd),a=abs(x-(x<1.6?[.83,1.6,.84,.84,1.6,.8][v]:[2.37,1.6,2.36,2.36,1.6,2.4][v]));return a<[.62,1.9,.56,.45,1.34,.755][v]&&abs(y-[1.68,1.95,1.93,1.72,1.64,2][v])<[.98,.9,1.32,.8,1.34,1.16][v]};
// parts of town, as the shop signs know them: 0 old town, 1 Chinatown, 2 the core, 3 the strip and West End, 4 condos, 5 Richmond, 6 Burnaby, 7 Surrey, 8 North Shore
export const partOf=n=>/Gastown|Eastside|Strathcona|Port|Docks/.test(n)?0:/Chinatown/.test(n)?1:/Granville Strip|West End|Davie/.test(n)?3:/Coal|Yaletown|English Bay|False|South/.test(n)?4:2;
// ---- shapes. kd: 0 painted metal, 1 bare metal in its own colour, 2 the building's own stone, 3 cloth, 4 light, 5 striped cloth, 6 clean metal
const bits=[];const tag=(g,c,kd)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3),k=new Float32Array(n).fill(kd),C=new T.Color(c);for(let i=0;i<n;i++)a.set([C.r,C.g,C.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.setAttribute('aK',new T.BufferAttribute(k,1));g.deleteAttribute('uv');return g};
const bx=(w,h,d,x,y,z,c='#fff',k=0)=>bits.push(tag(new T.BoxGeometry(w,h,d).translate(x,y,z),c,k)),rod=(a,b,r,c='#fff',k=0,s=5)=>{const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=v.length(),g=new T.CylinderGeometry(r,r,l,s,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));bits.push(tag(g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),c,k))};
const made=()=>{const g=mergeGeometries(bits);bits.length=0;return g};
const cloth=(prof,w,stripe,scal)=>{// a profile swept along x, with a hanging front edge cut in scallops
 const P=[],I=[],n=scal,q=prof.length;for(let i=0;i<=n;i++)for(const[z,y]of prof)P.push((i/n-.5)*w,y,z);for(let i=0;i<n;i++)for(let j=0;j<q-1;j++){const a=i*q+j,b=a+1,c=a+q,d=c+1;I.push(a,c,b,b,c,d)}const e=P.length/3,[z1,y1]=prof[q-1];for(let i=0;i<=n*4;i++){const x=(i/n/4-.5)*w;P.push(x,y1,z1,x,y1-.13-.09*abs(sin(i*PI/4)),z1+.01)}for(let i=0;i<n*4;i++){const a=e+i*2;I.push(a,a+2,a+1,a+1,a+2,a+3)}
 for(const s of[0,n]){const o=P.length/3;for(let j=0;j<q;j++){const k=(s*q+j)*3;P.push(P[k],P[k+1],P[k+2])}P.push((s/n-.5)*w,prof[q-1][1],prof[0][0]);for(let j=0;j<q-1;j++)s?I.push(o+j,o+q,o+j+1):I.push(o+j,o+j+1,o+q)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);const t=g.toNonIndexed();t.computeVertexNormals();bits.push(tag(t,'#fff',stripe?5:3));bits.at(-1).deleteAttribute('uv')};
function shapes(){const S={};
 // one storey of fire escape: a slatted floor, rails, and a stair to the next one
 const deck=()=>{for(let i=0;i<9;i++)bx(3.3,.03,.055,0,0,.08+i*.118);for(const x of[-1.63,0,1.63])bx(.05,.07,1.05,x,-.04,.55);bx(3.34,.09,.05,0,-.01,1.08);for(const y of[.5,.95]){rod([-1.65,y,1.08],[1.65,y,1.08],.018);for(const s of[-1,1])rod([s*1.65,y,.02],[s*1.65,y,1.08],.018)}for(let i=0;i<13;i++)rod([-1.65+i*.275,0,1.08],[-1.65+i*.275,.95,1.08],.011,'#fff',0,3);for(const s of[-1,1]){for(const z of[.35,.7])rod([s*1.65,0,z],[s*1.65,.95,z],.011,'#fff',0,3);rod([s*1.4,-.75,.02],[s*1.4,-.04,1.0],.024)}};
 deck();for(const z of[.30,.74]){rod([1.35,.0,z],[-1.15,3.2,z],.034);rod([1.35,.85,z],[-1.15,4.05,z],.014)}for(let i=1;i<13;i++)bx(.2,.025,.46,1.35-i*.1923,i*.246,.52);S.esc=made();deck();S.escT=made();
 for(const s of[-.2,.2])rod([s,-2.05,.9],[s,.9,.9],.022);for(let i=0;i<10;i++)rod([-.2,-1.95+i*.28,.9],[.2,-1.95+i*.28,.9],.013,'#fff',0,4);S.lad=made();
 // three metres of rain pipe, with the straps that hold it
 rod([0,0,.09],[0,3.02,.09],.052,'#fff',0,7);for(const y of[.4,1.9]){bx(.19,.045,.05,0,y,.02);bx(.13,.05,.13,0,y,.09)}S.pipe=made();rod([0,.22,.09],[0,.0,.24],.052,'#fff',0,7);bx(.26,.02,.3,0,-.07,.24,'#444',1);S.shoe=made();
 bx(.34,.26,.24,0,.12,.13);bx(.40,.05,.30,0,.27,.15);S.head=made();
 cloth([[.02,.82],[.55,.60],[1.05,.30],[1.30,.04]],1,1,10);for(const s of[-.49,.49]){rod([s,.02,.02],[s,.02,1.3],.012,'#888',1,4)}rod([-.5,.02,1.29],[.5,.02,1.29],.012,'#888',1,4);S.awn=made();
 cloth([[.02,.95],[.35,.93],[.72,.78],[1.0,.48],[1.12,.05]],1,0,10);S.awnR=made();
 // a lamp on a bent arm over a sign
 rod([0,0,0],[0,.22,.10],.016);rod([0,.22,.10],[0,.24,.42],.016);rod([0,.24,.42],[0,.12,.55],.016);bits.push(tag(new T.CylinderGeometry(.04,.17,.16,12,1,true).translate(0,.08,.56),'#fff',0),tag(new T.CircleGeometry(.12,10).rotateX(PI/2).translate(0,.03,.56),'#ffd9a0',4));S.lamp=made();
 // glass and steel over a lobby door
 bx(4.6,.10,.08,0,0,2.1);for(const s of[-2.25,0,2.25]){bx(.07,.13,2.1,s,-.02,1.05);rod([s,.08,1.9],[s,1.35,.05],.014,'#c9ced2',1,4)}bx(4.5,.025,2.0,0,.06,1.05,'#9fc0c4',1);bx(4.3,.03,.10,0,-.07,1.98,'#ffe2b8',4);bx(4.3,.03,.10,0,-.07,.35,'#ffe2b8',4);S.can=made();
 // gas and power meters, their pipes, a bell box
 for(let i=0;i<3;i++){bx(.26,.40,.14,-.42+i*.34,1.25,.09);bits.push(tag(new T.CylinderGeometry(.095,.095,.06,12).rotateX(PI/2).translate(-.42+i*.34,1.33,.18),'#aeb8bc',1));rod([-.42+i*.34,1.45,.07],[-.42+i*.34,1.85,.07],.018,'#8b8f90',1)}rod([-.55,1.85,.07],[.75,1.85,.07],.024,'#8b8f90',1);rod([.75,1.85,.07],[.75,4.6,.07],.024,'#8b8f90',1);bx(.34,.5,.16,.95,1.2,.10,'#6f7678',1);rod([.95,.0,.1],[.95,.95,.1],.022,'#8b8f90',1);S.met=made();
 // a kitchen's exhaust going up the outside
 bx(.55,3.27,.50,0,1.635,.34,'#a9b0b2',1);for(const y of[.02,1.62])bx(.61,.05,.56,0,y,.34,'#8a9092',1);for(const s of[-.24,.24])bx(.05,.05,.12,s,2.4,.05,'#555',1);S.duct=made();
 bits.push(tag(new T.CylinderGeometry(.36,.36,.10,20).rotateX(PI/2).translate(0,0,.75),'#15161a',1),tag(new T.TorusGeometry(.33,.035,6,22).translate(0,0,.81),'#fff',4),tag(new T.TorusGeometry(.33,.035,6,22).translate(0,0,.69),'#fff',4));bx(.26,.17,.13,-.02,-.04,.75,'#fff',4);bx(.34,.03,.13,0,-.17,.75,'#fff',4);bx(.07,.03,.13,.14,.01,.75,'#fff',4);bx(.03,.09,.13,.17,-.03,.75,'#fff',4);for(const s of[-.09,.03])bx(.025,.13,.13,s,.14,.75,'#fff',4);rod([0,.30,0],[0,.30,.75],.02,'#333',1);S.ring=made();
 bits.push(tag(new T.BoxGeometry(1,1,1).translate(0,.5,.5),'#fff',2));S.bar=made();bits.push(tag(new T.BoxGeometry(1,1,1).translate(0,.5,.5),'#fff',6));S.fin=made();return S}
// how many at most on Best, Balanced, Fast, and how far off each is still drawn
const CAP={esc:[60,12,4],escT:[30,8,3],lad:[24,6,2],pipe:[130,16,0],shoe:[36,0,0],head:[36,0,0],awn:[44,14,6],awnR:[44,14,6],lamp:[80,0,0],can:[16,5,2],met:[20,0,0],duct:[40,8,0],ring:[20,6,2],bar:[1300,140,0],fin:[600,60,0]},FAR={esc:1.5,escT:1.5,awn:1.3,awnR:1.3,ring:1.4,can:1.3,duct:1.2};
export const DN={value:60};
const DRS=`{vec3 N0=normalize(vWN);gE=gS=vec3(0.);gN=N0;gMt=0.;gR=.7;float dist=length(cameraPosition-vFW),fk=smoothstep(vA.w*.86,vA.w,dist);if(fk>0.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<fk)discard;
 vec3 T0=normalize(vec3(N0.z,0.,-N0.x)+vec3(1e-5,0.,0.));bool up=abs(N0.y)>.6;vec2 wm=up?vFW.xz:vec2(dot(vFW.xz,T0.xz),vFW.y);vec3 col=vC;float n=fn(wm*vec2(7.,5.))*.6+fn(wm*31.)*.4;
 if(vK<.5){col*=vA.rgb;float ru=smoothstep(.56,.74,n);col=mix(col*(.75+.5*n),vec3(.17,.075,.035)*(.6+.8*n),ru*.7);gR=mix(.42,.9,ru);gMt=.35*(1.-ru);}
 else if(vK<1.5){col*=.65+.6*n;gR=.42;gMt=.5;}
 else if(vK<2.5){vec2 wu=vec2(wm.x,-wm.y)*.25;vec3 t=texture2D(uCA,wu).rgb;vec4 q=texture2D(uWN,wu);col=vA.rgb*t*(.52+.62*texture2D(uCA,vec2(wm.x*.045,vFW.y*.028)).g);if(!up){gN=wallN(q,.5,N0,T0);col*=1.-.30*smoothstep(.45,.85,fn(vec2(wm.x*8.,wm.y*.55)));}else if(N0.y>0.)col*=.7;gR=.86;}
 else if(vK>5.5){col*=vA.rgb*(.8+.3*n);gR=.38;gMt=.45;}
 else if(vK<3.5||vK>4.5){col=vA.rgb;if(vK>4.5)col=mix(col,vec3(.62,.58,.50),step(.5,fract(vL.x*8.+.25)));col*=.55+.6*n;col*=1.-.45*smoothstep(.45,.8,fn(vec2(wm.x*9.,vFW.y*1.3)));gR=.92;float th=max(dot(normalize(vFW-cameraPosition),vec3(0.,1.,0.)),0.);gE+=col*(gl_FrontFacing?.03:.20)*uFine*.5;}
 else{gE=vC*(vC.g>.99&&vC.b>.99?vA.rgb*2.2:vec3(1.7));col=vec3(.02);}
 if(!gl_FrontFacing)gN=-gN;diffuseColor.rgb=col;}`;
const mat=frosty=>{const m=wrap(frosty(new T.MeshStandardMaterial({side:2})),'dress',DRS,'varying float vK;varying vec3 vC,vL;varying vec4 vA;uniform sampler2D uWN;','1.,1.',{uCA:{value:CT.concC},uWN:{value:CT.concN}}),g=m.onBeforeCompile;m.onBeforeCompile=s=>{g(s);s.vertexShader=s.vertexShader.replace('varying vec2 vFC;','varying vec2 vFC;attribute float aK;attribute vec3 color;attribute vec4 aA;varying float vK;varying vec3 vC,vL;varying vec4 vA;').replace('vWN=normal;','vWN=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));vK=aK;vC=color;vL=position;vA=aA;').replace('vFC=uv*vec2(1.,1.);','vFC=vec2(0.);');s.fragmentShader=s.fragmentShader.replace('diffuseColor.rgb*=vColor.rgb;','').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};return m};
// painted walls: the picture is worn into whatever it was painted on. aW: which picture, 1 if it is a lit board
const WALL=`{vec3 N0=normalize(vWN);vec3 T0=normalize(vec3(N0.z,0.,-N0.x)+vec3(1e-5,0.,0.));gE=gS=vec3(0.);gMt=0.;float bd=step(4.5,vW.x),dist=length(cameraPosition-vFW),fk=smoothstep(vW.z*.9,vW.z,dist);if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<fk)discard;vec2 wm=vec2(dot(vFW.xz,T0.xz),vFW.y);vec4 n=texture2D(uWN,vec2(wm.x,-wm.y)/2.4);vec2 c=vec2(mod(vW.x,2.),floor(vW.x*.5));vec2 u=(c+vec2(vFC.x,1.-vFC.y)*.985+.0075)/vec2(2.,4.);vec4 t=texture2D(uWall,u);
 vec3 b=texture2D(uWA,vec2(wm.x,-wm.y)/2.4).rgb*(.52+.62*texture2D(uCA,wm*vec2(.045,.028)).g)*vA2;vec3 col=mix(b,t.rgb*(.55+.75*b.r/.2*.35),bd>.5?1.:t.a);gN=bd>.5?N0:wallN(n,1.2,N0,T0);gR=bd>.5?.5:.86;col*=1.-.4*smoothstep(.5,.85,fn(vec2(wm.x*6.,wm.y*.4)));if(bd>.5){vec2 e=min(vFC,1.-vFC);float fr_=step(min(e.x,e.y),.018);col=mix(t.rgb,vec3(.05),fr_);gE=col*.55*(1.-fr_)*(.55+.6*vFC.y);col*=.4;}diffuseColor.rgb=col;}`;
const wmat=frosty=>{const m=wrap(frosty(new T.MeshStandardMaterial({polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})),'wallart',WALL,'varying vec4 vW;varying vec3 vA2;uniform sampler2D uWall,uWA,uWN;','1.,1.',{uCA:{value:CT.concC},uWA:{value:CT.brickC},uWN:{value:CT.brickN},uWall:{value:CT.wall}}),g=m.onBeforeCompile;m.onBeforeCompile=s=>{g(s);s.vertexShader=s.vertexShader.replace('varying vec2 vFC;','varying vec2 vFC;attribute vec4 aW;attribute vec3 aT;varying vec4 vW;varying vec3 vA2;').replace('vWN=normal;','vWN=normalize(mat3(instanceMatrix)*normal);vW=aW;vA2=aT;');s.fragmentShader=s.fragmentShader.replace('diffuseColor.rgb*=vColor.rgb;','')};return m};
// light on the pavement, and the dark where a wall meets it. Colour is added, alpha darkens: one draw for both
const spillM=()=>{const m=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{}]),vertexShader:`attribute vec4 aA;varying vec2 u;varying vec4 a;varying vec3 w;
 #include <fog_pars_vertex>
 void main(){u=uv;a=aA;vec4 p=instanceMatrix*vec4(position,1.);w=p.xyz;vec4 mvPosition=viewMatrix*p;gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
 }`,fragmentShader:`varying vec2 u;varying vec4 a;varying vec3 w;
 #include <fog_pars_fragment>
 void main(){float d=length(cameraPosition-w),k=1.-smoothstep(a.w*.7,a.w,d);if(a.r<0.){float s=smoothstep(0.,.10,u.x)*smoothstep(1.,.90,u.x);gl_FragColor=vec4(0.,0.,0.,.62*pow(max(1.-u.y,0.),2.2)*s*k);return;}
 float x=abs(u.x-.5)*2.,wd=.62+.38*u.y,m=smoothstep(wd,wd-.42,x)*pow(max(1.-u.y,0.),1.5);m*=.75+.25*smoothstep(.06,.10,abs(fract(u.x*4.+.5)-.5));gl_FragColor=vec4(a.rgb*m*k*pwr(w.xz)*exp(-d*.012),0.);}`});m.uniforms.uRoll={value:ROLL};m.uniforms.uDark={value:DARK};return m};
export class Dress{
 // bl: every building (bld in world.js). hi(x,z): how tall whatever stands there is. shop: the shopfronts smash.js knows
 constructor(scene,frosty,bl,hi,shop,part){this.c=new Map();this.m={};this.at=[1e9,0,-1];this.n=0;let s=9;const r=()=>(s=s*16807%2147483647)/2147483647,pk=a=>a[floor(r()*a.length)],Q=new T.Quaternion(),Y=new T.Vector3(0,1,0),V=new T.Vector3(),S=new T.Vector3(),C=new T.Color(),lin=c=>C.set(c).toArray();
  const add=(t,x,y,z,ry,sx,sy,sz,c,rg=1,w)=>{Q.setFromAxisAngle(Y,ry);const k=floor(x/24)*4096+floor(z/24);let l=this.c.get(k);if(!l)this.c.set(k,l=[]);l.push({t,x,z,nx:sin(ry),nz:cos(ry),m:new T.Matrix4().compose(V.set(x,y,z),Q,S.set(sx,sy,sz)).toArray(),c,rg,w,d:0});this.n++};
  const IRON=['#2a2623','#1f2a26','#3a2c26','#4a4f50'],CLO=[['#8c2a22','#2c5a4e','#2d4460','#8a6426'],['#9a1f1a','#1f5a46','#b0781c','#7a1a34'],['#2a2c30','#3a3430'],['#6a1f5a','#1f3a7a','#b04a1c','#2a2a30'],['#33505a','#5a5a52','#7a4a2a'],['#a8181c','#0e5a46','#c88a1c'],['#c8262e','#1f7ab0','#c8a01c'],['#1f3a7a','#b8201a','#c8a01c'],['#2a4a38','#7a2a22','#8a6a3a']];
  for(const b of bl){s=1+(abs(round(b.x*13)*7919+round(b.z*17)*104729+b.sd*131)%2147483000);for(let i=0;i<3;i++)r();const D=b.y?2:part(b.x,b.z),br=b.m=='brick',bh=fh(b.sd*f(1.7)+3.5,b.sd*f(.9)+3.5),tint=lin(b.c),v=design(b.m,b.sd),pc=lin(pk(IRON)),sh=b.sh;let esc=0,art=0;
   for(let q=0;q<4;q++){const[a,e,o]=[[0,1,0],[1,0,PI/2],[0,-1,PI],[-1,0,-PI/2]][q],ry=b.ry+o,nx=sin(ry),nz=cos(ry),tx=nz,tz=-nx,hd=(a?b.w:b.d)/2,len=a?b.d:b.w,X=b.x+nx*hd,Z=b.z+nz*hd,P=(u,out=0)=>[X+tx*u+nx*out,Z+tz*u+nz*out],nb=max(hi(...P(0,1.6)),hi(...P(-len*.35,1.6)),hi(...P(len*.35,1.6))),open=nb<1.5,top=b.y+b.h;
    if(open&&!b.y){add('dark',...(([x,z])=>[x,.165,z])(P(0,sh?.12:0)),ry,len+.3,1,sh?.75:.9,[-1,0,0],.55)}
    if(br){const y0=3.74,y1=b.h-.5,fl=max(1,round((y1-y0)/3)),h=(y1-y0)/fl;
     if(sh&&open&&b.h>8&&b.h<30&&len>7&&!esc&&r()<[.62,.45,.2,.3,.2,.1,.1,.2,.1][D]){esc=1;const u=(r()-.5)*(len-4.6),sx=r()<.5?1:-1;for(let j=1;j<fl;j++){const[x,z]=P(u,.26);add(j==fl-1?'escT':'esc',x,y0+j*h+.12,z,ry,sx,h/3.2,1,pc,1);if(j==1)add('lad',...(([x,z])=>[x,y0+h+.12,z])(P(u+sx*1.0,.26)),ry,1,1,1,pc,1)}}
     if(open&&len>4)for(const e2 of r()<.4?[-1,1]:[r()<.5?-1:1]){const[x,z]=P(e2*(len/2-.42),b.h>8&&!b.pl?.29:0),n=max(1,round((b.h-.7)/3)),q2=(b.h-.7)/n;for(let j=0;j<n;j++)add('pipe',x,.3+j*q2,z,ry,1,q2/3,1,pc,.8);add('shoe',x,.18,z,ry,1,1,1,pc,.6);add('head',x,b.h-.75,z,ry,1,1,1,pc,.6)}
     // an old advertisement high on a wall that looks over its neighbour, or a mural where there is room to stand back
     if(!art&&top-nb>7.5&&nb>3&&len>7&&r()<.62){art=1;const g=min(len-1,top-nb-1.2,8.5),[x,z]=P((r()-.5)*(len-g-.4),b.h>8&&!b.pl?.36:.05);add('art',x,top-1-g/2,z,ry,g,g,1,tint,2.4,[floor(r()*3),0])}else if(!art&&open&&b.pl!=1&&!sh&&len>9&&b.h>6&&r()<.3){art=1;const g=min(len-1,b.h-1.4,9),[x,z]=P(0,.34);add('art',x,.5+g/2,z,ry,g,g,1,tint,2.2,[3+floor(r()*2),0])}
     if(open&&sh&&r()<.22){const[x,z]=P((r()-.5)*(len-3),.13);add('ring',x,4.35,z,ry,1,1,1,lin(pk(['#ff3b3b','#ff9a2e','#5fe3ff','#7dffb0','#ff4fb0'])),1)}
    }else if(b.m!='brick'&&(open||top-nb>8)&&len>3){const S8=b.m=='glass'?25:26,n=max(1,round(len/S8*8)),fl=max(1,round(b.h/S8*8)),cw=len/n,ch=b.h/fl,ys=v=>v/3.25*ch,lo=b.y||sh?b.y+(sh?3.75:0):0,j0=max(0,Math.ceil((max(lo,nb)-b.y)/ch-.02)),mul=(...c)=>c.map((x,i)=>x*tint[i]),mx=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t);
     const rib=(t,y,h,d,c,ex=0)=>{const[x,z]=P(0);add(t,x,y,z,ry,len+ex,h,d,c,1)},post=(t,u,w,d,c,y=max(lo,nb),h=top-y)=>{const[x,z]=P(u);add(t,x,y,z,ry,w,h,d,c,1)};
     if(b.m=='office'){const w=[mx([.62,.59,.54],[.46,.47,.48],bh[0]),mx([.84,.82,.77],[.66,.7,.7],bh[0]),mx([.80,.66,.50],[.74,.72,.68],bh[0]),mx([.62,.50,.46],[.70,.63,.53],bh[0]),[.70,.67,.61],bh[0]<.5?[.075,.052,.035]:[.05,.053,.056]][v],c=mul(...w);
      if(v==0){for(let i=0;i<=n;i++)post('bar',i*cw-len/2,.36,.16,c);for(let j=j0;j<=fl;j++)rib('bar',b.y+j*ch-.12,.24,.10,c)}
      if(v==1)for(let j=j0;j<fl;j++){rib('bar',b.y+j*ch+ys(.93),.10,.13,c.map(x=>x*1.15));rib('bar',b.y+j*ch+ys(2.86),.09,.09,c)}
      if(v==2)for(let i=0;i<=n*2;i++)post('bar',i*cw/2-len/2,.34,.30,c);
      if(v==3)for(let j=j0;j<=fl;j++)rib('bar',b.y+j*ch-.09,j%4?.11:.26,j%4?.08:.20,c);
      if(v==4){for(let i=0;i<=n;i++)post('bar',i*cw-len/2,.42,.34,c);for(let j=j0;j<=fl;j++)rib('bar',b.y+j*ch-.16,.34,.34,c)}
      if(v==5)for(let i=0;i<=n*2;i++)post('fin',i*cw/2-len/2,.06,.17,c)}
     else if(b.m=='glass'){if(v==0||v==3){for(let i=0;i<=n*2;i++)post('fin',i*cw/2-len/2,.05,.08,[.10,.11,.115]);for(let j=j0;j<=fl;j++)rib('fin',b.y+j*ch+ys(.68),.06,.09,[.12,.13,.13])}
      if(v==1)for(let j=j0;j<=fl;j++)rib('bar',b.y+j*ch-.02,.36,.20,mul(1.1,1.1,1.05));
      if(v==2)for(let i=0;i<=n;i++)post('fin',i*cw-len/2,.05,.24,[.04,.045,.05]);
      if(v==4)for(let j=j0;j<=fl;j++)rib('fin',b.y+j*ch+ys(.30),.10,.16,[.38,.39,.39])}
     else if(b.m!='sub')for(let j=j0;j<=fl;j++)rib('bar',b.y+j*ch-.10,.20,.09,mul(.72,.69,.63));
     else if(b.sd%8==2)for(let j=j0;j<=fl;j++)rib('bar',b.y+j*ch-.02,.26,.07,mul(.55,.55,.54));
     else if(b.sd%8==5)for(let i=0;i<=n;i++)post('fin',i*cw-len/2,.08,.12,[.20,.205,.21]);
     if(b.pl&&open&&!b.y&&len>9&&r()<.4){const[x,z]=P(len/2-1.4);add('met',x,.1,z,ry,1,1,1,[.36,.38,.38],.6)}}
    if(sh&&open){// along the shopfront: cloth over some doors, a lamp over the signs of others, light out of the lit ones
     const k=sh[a>0?0:a<0?1:e>0?2:3],W2=(a?b.d:b.w)+.24;if(k){const X0=k[0]*4,nn=k[2]*4,cw=W2/nn,oh=fh(f(f(b.sd*f(1.3))+2.5),f(f(b.sd*f(.7))+2.5));let kind=r();for(let i=0;i<nn;i++){const u=(i+.5)*cw-W2/2,id=X0+i,h=fh(f(f(id+f(b.sd*f(5.3)))+.5),f(f(b.sd*f(2.7))+.5)),lit=h[0]>=.40&&h[0]<.74;
       if(lit)add('lit',...(([x,z])=>[x,.17,z])(P(u,.14)),ry,cw*1.05,1,3.4,[[.60,.38,.18],[.66,.28,.14],[.50,.44,.34],[.62,.30,.40],[.44,.46,.42]][floor(h[1]*4.99)].map(x=>x*.62),.75);
       const cl=D==2||D==6||D==5||D==7?0:.42;if(D==2||D==6){if(i==floor(nn/2)&&(b.h>20||D==6))add('can',...(([x,z])=>[x,2.86,z])(P(u,.14)),ry,min(1.1,cw/4.8),1,1,[.12,.12,.125],1)}else if(r()<cl)add(kind<.55?'awn':'awnR',...(([x,z])=>[x,2.32,z])(P(u,.16)),ry,cw*.90,1,1,lin(CLO[D][floor(oh[0]*CLO[D].length)]),1);
       else if(D<5&&r()<.55)for(const e2 of[-1,0,1])add('lamp',...(([x,z])=>[x,3.44,z])(P(u+e2*cw*.28,.16)),ry,1,1,1,pc,.55);
       if(lit&&r()<.10&&b.h>8&&b.h<20)for(let j=0;j<floor((b.h-3.6)/3.27);j++)add('duct',...(([x,z])=>[x,3.72+j*3.27,z])(P(u+cw*.42,b.h>8&&!b.pl?.27:0)),ry,1,1,1,[.6,.6,.6],1)}}}}
   // a lit board on a low roof, side on to the street
   if(!b.y&&b.h>5&&b.h<14&&min(b.w,b.d)>7&&r()<(D==2?.0:D==7||D==5?.10:.055)){const ry=b.ry+(r()<.5?0:PI/2),g=6,y=b.h+1.2+g/2,p=5+floor(r()*3);for(const o of[0,PI])add('art',b.x+sin(ry+o)*.14,y,b.z+cos(ry+o)*.14,ry+o,g,g,1,[1,1,1],3,[p,1]);for(const e of[-2.2,0,2.2])add('fin',b.x+cos(ry)*e,b.h,b.z-sin(ry)*e,ry,.16,g+1.4,.16,[.07,.07,.075],2.4);this.boards=(this.boards||0)+1}}
  const mt=mat(frosty),G=shapes();const mk=(t,g,m,n,at)=>{for(const[k,z]of at)g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(n*z),z));const o=new T.InstancedMesh(g,m,n);o.count=0;o.visible=false;o.frustumCulled=false;o.receiveShadow=true;o.castShadow=false;o.layers.set(1);o.name='dress '+t;scene.add(o);this.m[t]=o;return o};
  for(const t in CAP)mk(t,G[t],mt,CAP[t][0],[['aA',4]]);mk('art',new T.PlaneGeometry(1,1),wmat(frosty),26,[['aW',4],['aT',3]]);const pg=()=>new T.PlaneGeometry(1,1).rotateX(-PI/2).translate(0,0,.5),flip=g=>{const u=g.attributes.uv;for(let i=0;i<4;i++)u.setY(i,1-u.getY(i));return g},sm=spillM();mk('dark',flip(pg()),sm,120,[['aA',4]]).renderOrder=-1;mk('lit',flip(pg()),sm,60,[['aA',4]]).renderOrder=1;this.L=[]}
 // gather what is near, closest first. Asked for eight times a second or less; does nothing until he has moved a few steps
 update(x,z,r){const q=FINE.value;if(q==this.at[2]&&hypot(x-this.at[0],z-this.at[1])<4)return;this.at=[x,z,q];const near=[20,38,78][q],R=near*3,L=this.L;L.length=0;const a=floor(x/24),b=floor(z/24),k=Math.ceil(R/24);for(let i=-k;i<=k;i++)for(let j=-k;j<=k;j++){const l=this.c.get((a+i)*4096+b+j);if(!l)continue;for(const o of l){const dx=x-o.x,dz=z-o.z,d=dx*dx+dz*dz,g=near*o.rg*(FAR[o.t]||1);if(d<(g+4)**2&&dx*o.nx+dz*o.nz>-4){o.d=d;L.push(o)}}}L.sort((p,q)=>p.d-q.d);const n={};
  for(const o of L){const t=o.t,i=n[t]??0,m=this.m[t],c=CAP[t]?CAP[t][2-q]:t=='art'?26:[24,40,120][q]*(t=='lit'?.5:1);if(i>=c||t=='dark'&&!q)continue;n[t]=i+1;m.instanceMatrix.array.set(o.m,i*16);const g=near*o.rg*(FAR[t]||1);if(t=='art'){const A=m.geometry.attributes;A.aW.setXYZW(i,o.w[0],o.w[1],g,0);A.aT.setXYZ(i,...o.c)}else {const e=t=='lit'?[.7,.9,1.9][q]:1;m.geometry.attributes.aA.setXYZW(i,o.c[0]*e,o.c[1]*e,o.c[2]*e,g)}}
  for(const t in this.m){const m=this.m[t];m.count=n[t]||0;m.visible=m.count>0;m.castShadow=q>1&&/^(esc|escT|lad|awn|awnR|can)$/.test(t);if(!m.count)continue;m.instanceMatrix.needsUpdate=true;for(const k of['aA','aW','aT'])if(m.geometry.attributes[k])m.geometry.attributes[k].needsUpdate=true}}}
