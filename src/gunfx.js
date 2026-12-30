// How a gun feels: flash, light, smoke, brass, kick, tracers, and what a bullet does to whatever stops it.
// Everything is made once and reused. All the loose stuff (fire, smoke, dust, sparks, water, tracers) is one buffer of flat pieces and
// one draw call; chips, brass, bullet holes and wounds are one instanced mesh each, hidden when there are none.
// main.js calls shot() when a trigger is pulled, impact() and flesh() when a bullet lands, hold() while the gun is up, update() once a frame.
import {officeGlass} from './dress.js';
import * as T from 'three';
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {NOISE} from './noise.js';
const PI=Math.PI,R=Math.random,hyp=Math.hypot,rr=(a,b)=>a+R()*(b-a),cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,fr=v=>v-Math.floor(v),V=()=>new T.Vector3(),UP=new T.Vector3(0,1,0);
const v1=V(),v2=V(),v3=V(),v4=V(),q1=new T.Quaternion(),q2=new T.Quaternion(),m1=new T.Matrix4(),m2=new T.Matrix4(),e1=new T.Euler(),s1=V(),C=new T.Color();
// back: metres the gun comes back; rise, roll: radians; w: how stiff the arms are; z: how quickly it stops swinging; per: seconds the action takes
// star, tongue [length, width], jets: the flash, half sizes in metres; li: light; smoke: puffs; brass: size of the case [radius, length], out: when it leaves, share of the action
export const FEEL={
 pistol: {back:.034,rise:.17,roll:.05,w:27,z:.52,per:.085,star:.115,tongue:[.30,.050],li:7,smoke:2,heat:.16,life:.045,brass:[.0049,.019],out:0},
 smg:    {back:.020,rise:.042,roll:.022,w:36,z:.6,per:.085,star:.095,tongue:[.27,.045],li:6,smoke:1,heat:.10,life:.040,brass:[.0049,.019],out:0},
 rifle:  {back:.030,rise:.050,roll:.028,w:33,z:.55,per:.085,star:.130,tongue:[.46,.055],jets:5,li:9.5,smoke:2,heat:.10,life:.045,brass:[.0048,.045],neck:1,out:0},
 auto12: {back:.080,rise:.205,roll:.075,w:21,z:.5,per:.13,star:.28,tongue:[.95,.17],fan:3,li:25,smoke:4,heat:.36,life:.062,brass:[.0102,.064],hull:1,out:.1,big:1},
 battle: {back:.058,rise:.118,roll:.045,w:24,z:.52,per:.095,star:.20,tongue:[.66,.080],jets:5,li:18,smoke:3,heat:.24,life:.052,brass:[.0060,.051],neck:1,out:0},
 launcher:{back:.120,rise:.235,roll:.06,w:13.5,z:.52,per:.42,star:.13,tongue:[.34,.15],li:10,smoke:7,heat:.2,life:.06,out:0,big:1,tube:1},
 shotgun:{back:.105,rise:.30,roll:.07,w:15,z:.46,per:.83,star:.29,tongue:[1.05,.17],fan:3,li:27,smoke:7,heat:.7,life:.075,brass:[.0102,.064],hull:1,out:.44,big:1},
 sniper: {back:.125,rise:.235,roll:.06,w:12.5,z:.5,per:1.3,star:.25,tongue:[.80,.10],brake:.62,li:29,smoke:6,heat:.8,life:.075,brass:[.0074,.068],neck:1,out:.42,big:1,trail:1}};
// what each surface gives up. dust and tint are colours in light terms; hole: which picture in the atlas, or none
const SURF={
 brick:{dust:[.40,.19,.13],n:3,chip:'#9a5440',c:4,hole:0,tint:[.66,.36,.27],s:'i_stone'},stone:{dust:[.40,.385,.36],n:3,chip:'#98948b',c:4,hole:0,tint:[.62,.60,.57],s:'i_stone'},
 glass:{dust:[.5,.56,.6],n:1,a:.35,chip:'#c4dde4',c:6,hole:1,tint:[.86,.93,.96],s:'i_glass',glint:7},metal:{dust:[.3,.3,.31],n:1,a:.5,c:0,hole:2,tint:[.62,.62,.64],s:'i_metal',spark:9},
 car:{dust:[.3,.3,.31],n:1,a:.4,c:0,hole:2,tint:[.58,.58,.6],s:'i_metal',spark:10},pole:{dust:[.3,.3,.31],n:1,a:.4,c:0,s:'i_metal',spark:9},wood:{dust:[.30,.22,.15],n:2,chip:'#8a6a45',c:5,long:1,hole:3,tint:[.55,.42,.29],s:'i_wood'},
 tree:{dust:[.24,.18,.12],n:2,chip:'#5d4836',c:5,long:1,s:'i_wood'},road:{dust:[.34,.36,.40],n:1,a:.5,chip:'#3c3d42',c:2,hole:0,tint:[.30,.31,.34],s:'i_wet',wet:1},walk:{dust:[.40,.39,.37],n:3,chip:'#98948b',c:3,hole:0,tint:[.62,.60,.58],s:'i_stone'},
 ice:{dust:[.62,.80,.92],n:2,a:.6,chip:'#d4efff',c:7,s:'i_ice',glint:5,cold:1},goo:{dust:[.18,.34,.08],n:2,a:.7,chip:'#9be05a',c:3,s:'i_glass',glint:6,green:1}};
// ---- one buffer of flat pieces. Kinds: 0 puff, 1 flash seen end on, 2 ring on the ground, 3 spark or drop, 4 tracer, 5 tongue of fire, 6 trail through the air
const PUFF=0,STAR=1,RING=2,STREAK=3,TRACER=4,TONGUE=5,TRAIL=6,ST=16;
function noise(){const n=128,d=new Uint8Array(n*n*4),oct=[4,8,16,32].map(f=>{const g=new Float32Array(f*f*2).map(()=>R());return(x,y,c)=>{const a=x*f/n,b=y*f/n,i=a|0,j=b|0,u=a-i,v=b-j,U=u*u*(3-2*u),W=v*v*(3-2*v),k=(p,q)=>g[((q%f)*f+p%f)*2+c];return(k(i,j)*(1-U)+k(i+1,j)*U)*(1-W)+(k(i,j+1)*(1-U)+k(i+1,j+1)*U)*W}});
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let c=0;c<2;c++){let s=0;oct.forEach((o,i)=>s+=o(x,y,c)*[.5,.27,.15,.08][i]);d[(y*n+x)*4+c]=cl((s-.5)*1.7+.5)*255;d[(y*n+x)*4+3]=255}
 const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
const pieces=n=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const b=new T.InstancedInterleavedBuffer(new Float32Array(n*ST),ST);b.setUsage(T.DynamicDrawUsage);for(let i=0;i<4;i++)g.setAttribute('i'+i,new T.InterleavedBufferAttribute(b,4,i*4));g.instanceCount=0;
 // light adds, smoke covers: both in one go, because what is written is already multiplied by how solid it is
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,uniforms:{uN:{value:noise()},uPx:{value:.002},uF:{value:0}},
  vertexShader:`attribute vec4 i0,i1,i2,i3;uniform float uPx;varying vec2 q;varying vec4 c;varying vec4 d;void main(){q=position.xy;c=i2;d=vec4(i1.w,i3.x,i3.y,i3.w);vec3 p=i0.xyz;float k=i1.w,s=i0.w;vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
   if(k>2.5){vec3 A=i1.xyz;p+=A*(q.y*.5+.5);vec3 e=cameraPosition-p,sd=cross(A,e);float l=length(sd);sd=l>1e-5?sd/l:X;if(k<4.5){float w=max(s,uPx*length(e));c*=mix(1.,s/w,.7);s=w;}p+=sd*q.x*s;}
   else if(k>1.5)p.xz+=q*s;
   else{float C=cos(i3.z),S=sin(i3.z);p+=(X*(q.x*C-q.y*S)+Y*(q.x*S+q.y*C))*s;}
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform sampler2D uN;uniform float uF;varying vec2 q;varying vec4 c;varying vec4 d;void main(){float k=d.x,t=d.y,s=d.z,al=0.,v=q.y*.5+.5,x=abs(q.x);vec3 o;
   if(k<.5){float r=length(q);if(r>.99)discard;vec2 u=q*.22+vec2(s,s*1.7);float n=texture2D(uN,u-vec2(0.,t*.08)).r*.62+texture2D(uN,u*2.4+t*.05).g*.38,b=1.-r*r;al=c.a*smoothstep(.0,.62,b*1.05+(n-.5)*1.5-.22-t*.42)*(1.-t*t)*min(1.,b*3.);o=c.rgb*al*(.62+.76*n)*(1.+uF);}
   else if(k<1.5){float r=length(q),a=atan(q.y,q.x)*.15915494,n=texture2D(uN,vec2(a*2.,s)).r*.6+texture2D(uN,vec2(a*5.,s*3.)).g*.4,E=.16+.95*smoothstep(.38,.72,n)*(.75+.25*t),f=smoothstep(1.,.05,r/E)*smoothstep(1.,.8,r),h=exp(-r*r*(24.+50.*t));o=(c.rgb*f*f*(.55+.9*n)+vec3(1.,.90,.70)*c.a*h)*(1.-t*t);}
   else if(k<2.5){float r=length(q);if(r>.99)discard;float a=atan(q.y,q.x)*.15915494,n=texture2D(uN,vec2(a*3.,s+r*.3)).r,w=mix(16.,4.5,d.w),e=(r-.74+(n-.5)*.16*d.w)*w;al=c.a*exp(-e*e)*mix(1.,.35+1.1*n,d.w)*(1.-t);o=c.rgb*al*(1.+uF);}
   else if(k<3.5){float m=(1.-x*x);m*=m*smoothstep(0.,.7,v)*smoothstep(1.,.9,v)*(1.-t*t);al=c.a*m;o=c.rgb*m;}
   else if(k<4.5){float m=1.-x*x;m*=m;float g=v*v*(1.-t);o=c.rgb*m*g+vec3(1.,.95,.85)*c.a*m*m*m*g*v;}
   else if(k<5.5){float n=texture2D(uN,vec2(q.x*.20+s,v*.75-t*.5+s*2.)).r*.65+texture2D(uN,vec2(q.x*.5-s,v*1.9-t+s)).g*.35,p=mix(.30,1.,smoothstep(0.,.34,v))*pow(max(0.,1.-v),.6),e=p*(.62+.75*(n-.3))-x,f=smoothstep(0.,.42,e),h=smoothstep(.10,.62,e)*(1.-v*.75);o=(c.rgb*f*(.5+n)+vec3(1.,.90,.70)*c.a*h)*(1.-t);}
   else{float L=d.w,n=texture2D(uN,vec2(v*L*.10+s,q.x*.10+t*.12)).r*.6+texture2D(uN,vec2(v*L*.31-s,q.x*.2-t*.1)).g*.4;al=c.a*(1.-x*x)*smoothstep(t*.75-.05,t*.75+.35,n)*(1.-t)*smoothstep(0.,.02,v)*smoothstep(1.,.9,v);o=c.rgb*al*(1.+uF);}
   gl_FragColor=vec4(o,al);}`}));m.frustumCulled=false;m.renderOrder=44;return{m,g,b,a:b.array}};
// ---- pictures of holes: 0 broken masonry, 1 glass, 2 sheet metal, 3 wood
function holes(){const n=128,c=document.createElement('canvas');c.width=n*4;c.height=n;const g=c.getContext('2d'),at=i=>{g.restore();g.save();g.beginPath();g.rect(i*n,0,n,n);g.clip();g.translate(i*n+n/2,n/2)},blob=(r0,j,f)=>{g.fillStyle=f;g.beginPath();for(let i=0;i<=26;i++){const a=i/26*2*PI,r=r0*(1+(i%26?rr(-j,j):0));g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill()},grad=(r,L)=>{const q=g.createRadialGradient(0,0,0,0,0,r);for(const[p,f]of L)q.addColorStop(p,f);return q};g.save();
 at(0);g.fillStyle=grad(60,[[0,'rgba(235,228,220,.55)'],[.5,'rgba(225,215,205,.30)'],[1,'rgba(220,210,200,0)']]);g.fillRect(-64,-64,128,128);blob(29,.26,'rgba(250,244,236,.95)');blob(22,.22,'rgba(150,140,130,1)');g.save();g.translate(2.5,2.5);blob(17,.2,'rgba(74,66,60,1)');g.restore();blob(10,.12,'rgba(8,7,7,1)');g.lineCap='round';for(let i=0;i<9;i++){let a=rr(0,7),r=20,x=Math.cos(a)*r,y=Math.sin(a)*r;g.strokeStyle='rgba(20,17,15,.75)';g.lineWidth=rr(1,2.2);g.beginPath();g.moveTo(x,y);for(let k=0;k<4;k++){a+=rr(-.35,.35);r+=rr(4,9);g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.stroke()}
 at(1);g.fillStyle=grad(26,[[0,'rgba(255,255,255,.75)'],[.4,'rgba(240,250,255,.30)'],[1,'rgba(240,250,255,0)']]);g.fillRect(-64,-64,128,128);const A=[...Array(15)].map((_,i)=>(i+rr(-.3,.3))/15*2*PI),L=A.map(()=>rr(34,62));A.forEach((a,i)=>{g.strokeStyle='rgba(255,255,255,'+rr(.45,.95)+')';g.lineWidth=rr(.6,1.3);g.beginPath();g.moveTo(Math.cos(a)*6,Math.sin(a)*6);const b=a+rr(-.09,.09);g.lineTo(Math.cos(b)*L[i]*.5,Math.sin(b)*L[i]*.5);g.lineTo(Math.cos(a)*L[i],Math.sin(a)*L[i]);g.stroke()});for(const q of[15,27,42])for(let i=0;i<15;i++){if(R()<.35||q>L[i]||q>L[(i+1)%15])continue;const a=A[i],b=A[(i+1)%15];g.lineWidth=1;g.strokeStyle='rgba(255,255,255,.7)';g.beginPath();g.moveTo(Math.cos(a)*q,Math.sin(a)*q);g.lineTo(Math.cos(b)*q*1.05,Math.sin(b)*q*1.05);g.stroke()}blob(5,.25,'rgba(4,6,8,1)');
 at(2);g.fillStyle=grad(46,[[0,'rgba(10,10,12,.85)'],[.55,'rgba(20,20,22,.35)'],[1,'rgba(20,20,22,0)']]);g.fillRect(-64,-64,128,128);blob(25,.10,'rgba(255,255,255,1)');blob(19,.08,'rgba(140,142,148,1)');blob(13.5,.12,'rgba(3,3,4,1)');g.strokeStyle='rgba(255,255,255,.7)';for(let i=0;i<7;i++){const a=rr(0,7);g.lineWidth=rr(.8,1.6);g.beginPath();g.moveTo(Math.cos(a)*24,Math.sin(a)*24);g.lineTo(Math.cos(a)*rr(30,42),Math.sin(a)*rr(30,42));g.stroke()}
 at(3);g.scale(.62,1);blob(26,.3,'rgba(240,215,180,.95)');for(let i=0;i<22;i++){g.strokeStyle=R()<.5?'rgba(250,225,190,.9)':'rgba(40,26,16,.9)';g.lineWidth=rr(1.5,4);const x=rr(-20,20);g.beginPath();g.moveTo(x,rr(-10,10));g.lineTo(x*1.2,rr(28,56)*(R()<.5?-1:1));g.stroke()}blob(12,.25,'rgba(6,4,3,1)');g.restore();
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
// the brass: a rim, a groove, and for rifles a shoulder and neck. Unit size: radius 1, length 1
const caseGeo=(neck,hull)=>{const P=(L,c)=>{const g=new T.LatheGeometry(L.map(p=>new T.Vector2(...p)),10),n=g.attributes.position.count,a=new Float32Array(n*3);C.set(c);for(let i=0;i<n;i++)C.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
 return hull?[P([[0,0],[1.1,0],[1.1,.03],[1.02,.04],[1.02,.25]],'#e0b45a'),P([[1,.25],[1,1],[.93,1],[.93,.5],[0,.48]],'#c22a20')]:[P(neck?[[0,0],[1,0],[1,.03],[.84,.045],[.84,.07],[1,.09],[.94,.76],[.64,.83],[.62,1],[.52,1],[.52,.6],[0,.55]]:[[0,0],[1,0],[1,.06],[.84,.09],[.84,.13],[1,.17],[.97,1],[.86,1],[.86,.4],[0,.35]],'#e0b45a')]};
// ---- where a body can be hit: bone, where along it, how thick. Ends in the bone's own space, model units
const BODY=[['head',[0,.08,0],[0,.15,0],.088,'h'],['head',[0,-.04,0],[0,.04,0],.052,'h'],['chest',[0,-.02,0],[0,.20,0],.15,'c'],['spine',[0,-.06,0],[0,.12,0],.14,'g'],['hips',[0,-.05,0],[0,.08,0],.15,'g'],['shL',0,'elL',.055,'l'],['elL',0,'hL',.045,'l'],['shR',0,'elR',.055,'r'],['elR',0,'hR',.045,'r'],['thL',0,'knL',.085,'L'],['knL',0,'ftL',.06,'L'],['thR',0,'knR',.085,'R'],['knR',0,'ftR',.06,'R']];

export class GunFX{
 // c is the game: see main.js for what is in it
 constructor(c,q){this.c=c;const lo=q=='low',S=c.scene;this.lo=lo;this.N=lo?230:q=='high'?520:380;const N=this.N;
  this.P=pieces(N+48);S.add(this.P.m);this.D=new Float32Array(N*22);this.i=0;this.live=0;this.end=0;
  this.fl=Array.from({length:4},()=>({t:9,k:FEEL.pistol,h:null,sd:0,a:1,tint:null,tn:new T.Color(),mod:'',j:Array.from({length:9},()=>[0,0,0,0])}));this.fi=0;
  const inst=(g,m,n)=>{const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.visible=false;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage);S.add(o);return o};
  // chips
  {const g=new T.DodecahedronGeometry(.5,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=.72+.5*fr(Math.sin(p.getX(i)*91.7+p.getY(i)*47.3+p.getZ(i)*13.1)*43.7);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*.6,p.getZ(i)*k)}g.computeVertexNormals();const n=lo?44:96;this.ch=inst(g,new T.MeshStandardMaterial({roughness:.75,flatShading:true}),n);this.ch.setColorAt(0,C.set('#fff'));this.cp=Array.from({length:n},()=>({l:0,p:V(),v:V(),r:0,w:0,s:0,k:1,c:new T.Color(),y:0,z:0}));this.ci=0}
  // brass
  {const m=new T.MeshStandardMaterial({vertexColors:true,metalness:.88,roughness:.27,envMapIntensity:1.6,side:2}),r=new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.45,side:2}),n=lo?14:26;this.cs=[[caseGeo(0)[0],m],[caseGeo(1)[0],m],[caseGeo(0,1)[0],m],[caseGeo(0,1)[1],r]].map(([g,m])=>inst(g,m,n));this.cl=Array.from({length:n},()=>({l:0,p:V(),v:V(),a:0,b:0,w:0,k:null,n:0,z:0}));this.li=0;this.cn=n}
  // holes. A few numbers each: which picture, how faded
  {const n=this.hn=lo?36:q=='high'?110:72,g=new T.PlaneGeometry(1,1);this.ha=new T.InstancedBufferAttribute(new Float32Array(n*2),2);g.setAttribute('aH',this.ha);const m=new T.MeshStandardMaterial({map:holes(),roughness:.8,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});m.defines={...m.defines,MATTE:1};m.customProgramCacheKey=()=>'holes';m.onBeforeCompile=s=>{s.vertexShader='attribute vec2 aH;varying float vH;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=vec2((clamp(uv.x,.01,.99)+aH.x)*.25,uv.y);vH=aH.y;');s.fragmentShader='varying float vH;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=vH;')};
   this.ho=inst(g,m,n);this.ho.renderOrder=1;this.ho.receiveShadow=true;this.ho.setColorAt(0,C.set('#fff'));this.hl=Array.from({length:n},()=>({l:0}));this.hi=0}
  // wounds that ride on the body
  {const n=this.wn=lo?16:36,g=new T.SphereGeometry(1,9,6),p=g.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const z=p.getZ(i),r=hyp(p.getX(i),p.getY(i)),k=1+.35*Math.sin(Math.atan2(p.getY(i),p.getX(i))*5+1);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,z*.32);const d=z>0&&r<.45?.10:1;a.set([.13*d,.005*d,.004*d],i*3)}g.setAttribute('color',new T.BufferAttribute(a,3));g.computeVertexNormals();this.wo=inst(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.22,envMapIntensity:.5}),n);this.wl=Array.from({length:n},()=>({b:null,r:null,m:new T.Matrix4(),g:0}));this.wi=0}
  this.re=Array.from({length:12},()=>({t:9,z:null}));this.ri=0;this.ej=[];this.heat=0;this.since=9;this.wisp=0;this.t=0;this.held=0;this.stopT=0;this.sT={};this.mk=[0,0,0];this.xk=0;this.hit={k:'stone',n:V(),off:0,ok:1};this.pt=V();this.dn=0;this.tab=shops(c.X.R);this.hdirty=0;
  const X=c.SND,nz=c.nz,tn=c.tn;if(X)for(const[k,f]of Object.entries({
   tink:v=>{const f=rr(3600,5200);tn(.075*v,.13,'sine',f,f*.985);tn(.04*v,.08,'sine',f*1.62,f*1.6);nz(.03*v,.012,'highpass',6000,7000)},
   tinkbig:v=>{const f=rr(2100,2700);tn(.10*v,.24,'sine',f,f*.99);tn(.05*v,.15,'sine',f*1.71,f*1.7);nz(.05*v,.014,'highpass',4500,6000)},
   hull:v=>{nz(.13*v,.03,'bandpass',1500,1100,3);tn(.07*v,.05,'triangle',rr(460,560),360)},
   i_stone:v=>{nz(.26*v,.05,'bandpass',rr(1700,2500),900,1.1);nz(.12*v,.16,'lowpass',1100,260,1,.02);nz(.05*v,.03,'highpass',3500,4500,1,rr(.09,.16))},
   i_metal:v=>{const f=rr(1500,2300);nz(.18*v,.03,'highpass',2800,4200);tn(.10*v,.22,'sine',f,f*.97);tn(.06*v,.16,'sine',f*2.31,f*2.28);if(R()<.22)tn(.06*v,.34,'sine',rr(2600,3600),1100,.02,.02)},
   i_glass:v=>{nz(.16*v,.06,'highpass',4200,6500);for(let i=0;i<5;i++){const f=rr(2800,6800);tn(.032*v,rr(.05,.13),'sine',f,f*.99,rr(0,.12))}},
   i_wood:v=>{nz(.22*v,.05,'bandpass',900,420,1.8);tn(.14*v,.06,'triangle',260,130)},
   i_wet:v=>{nz(.17*v,.10,'bandpass',2600,900,.8);nz(.10*v,.05,'lowpass',900,300);nz(.06*v,.18,'highpass',3000,5200,1,.03)},
   i_ice:v=>{nz(.15*v,.05,'highpass',3000,5000);for(let i=0;i<4;i++){const f=rr(3600,6200);tn(.035*v,.08,'sine',f,f*.96,i*rr(.01,.03))}}}))X[k]??=f}
 // ---- loose pieces. d: x y z  vx vy vz  ax ay az  kind size grow life age drag weight seed turn  r g b a
 put(k,x,y,z,vx,vy,vz,s,grow,life,drag,g,r,gg,b,a,aux=0){const n=this.i;this.i=(n+1)%this.N;const d=this.D,o=n*22;d[o]=x;d[o+1]=y;d[o+2]=z;d[o+3]=vx;d[o+4]=vy;d[o+5]=vz;d[o+6]=0;d[o+7]=0;d[o+8]=aux;d[o+9]=k;d[o+10]=s;d[o+11]=grow;d[o+12]=life;d[o+13]=0;d[o+14]=drag;d[o+15]=g;d[o+16]=R();d[o+17]=R()*6.283;d[o+18]=r;d[o+19]=gg;d[o+20]=b;d[o+21]=a;return o}
 along(o,x,y,z){const d=this.D;d[o+6]=x;d[o+7]=y;d[o+8]=z}
 amb(){return .50+.6*this.c.W3.DAWN.value}
 puff(p,vx,vy,vz,s,grow,life,c,a,k=1){k*=this.amb();this.put(PUFF,p.x,p.y,p.z,vx,vy,vz,s,grow,life,3.4,-.22,c[0]*k,c[1]*k,c[2]*k,a)}
 spark(p,vx,vy,vz,s,life,r,g,b,gr=9,a=0){this.put(STREAK,p.x,p.y,p.z,vx,vy,vz,s,0,life,1.2,gr,r,g,b,a)}
 snd(k,p,v=1){const t=this.sT[k]||0;if(this.t<t)return;this.sT[k]=this.t+.045;this.c.snd(k,p.x,p.z,v)}
 view(p){const m=this.c.cam;return hyp(p.x-m.position.x,p.y-m.position.y,p.z-m.position.z)*m.fov/70}
 // ---- the shot. kind, attachment, which way, sights up, colour of the round if it has one
 shot(kind,mod,d,aimed,tint){const c=this.c,K=FEEL[kind],P=c.P,big=!!K.big,sc=!!c.scoped(),h=c.me;this.kick(h,kind,aimed?.72:1);this.heat=Math.min(1.6,this.heat+K.heat);this.since=0;
  const mz=c.tpv()?h.muzzle:c.vm().muz;mz.getWorldPosition(v1);this.flash(null,K,mod,tint,aimed&&!c.tpv()?.62:1,sc);this.lamp(v1,d,K,sc?.35:aimed&&!c.tpv()?big?.6:.42:1,tint);
  this.fumes(v1,d,K,tint,sc?.25:aimed&&!c.tpv()?.4:1);this.ej.length<8&&this.ej.push({t:K.out*K.per,h:null,k:kind});
  // the blast reaches the street: spray and grit jump away from it
  if(big){const g=c.gY(P.x,P.z),fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),x=P.x+fx*2.1,z=P.z+fz*2.1;if(P.y<.6&&P.pitch<.5){const wet=c.W3.isRoad(x,z),a=this.amb(),k=wet?[.42,.47,.54]:[.40,.38,.35];this.put(RING,x,g+.03,z,0,0,0,.3,3.6,.34,0,0,k[0]*a,k[1]*a,k[2]*a,.17,.35);if(!this.lo)for(let i=0;i<12;i++){const q=rr(0,6.283),s=rr(1.2,3.4),t=rr(.3,1.1);v2.set(x+Math.cos(q)*t,g+.04,z+Math.sin(q)*t);if(wet)this.spark(v2,Math.cos(q)*s,rr(.7,2.2),Math.sin(q)*s,.006,rr(.16,.32),.5*a,.57*a,.68*a,10,.25);else if(i<5)this.puff(v2,Math.cos(q)*s,rr(.1,.5),Math.sin(q)*s,.06,.6,rr(.35,.6),k,.16)}}}}
 // what everyone else's guns look like. ends come off the network, so nothing in them is trusted
 remote(o,d){if(!o||!Array.isArray(d.e))return;const c=this.c,P=c.P,K=FEEL[o.load.gun];if(!K||hyp(o.x-P.x,o.z-P.z)>70||this.t<(o.gfT||0))return;o.gfT=this.t+.03;this.kick(o.h,o.load.gun,1);o.h.muzzle.getWorldPosition(v1);const yw=+o.yaw||0;v2.set(-Math.sin(yw),0,-Math.cos(yw));const tint=o.load.gmod=='cryo'?c.aura(o):null;this.flash(o.h,K,o.load.gmod,tint,1.25,false);if(c.X.flash.intensity<2)this.lamp(v1,v2,K,.8,tint);this.fumes(v1,v2,K,tint,.6);if(this.ej.length<8)this.ej.push({t:K.out*K.per,h:o.h,k:o.load.gun});
  let n=0;for(const e of d.e){if(n++>8||!Array.isArray(e))break;const x=+e[0],y=+e[1],z=+e[2];if(!(hyp(x-o.x,y,z-o.z)<96))continue;v3.set(x-v1.x,y-v1.y,z-v1.z);const l=v3.length();if(l<.4)continue;v3.divideScalar(l);v4.set(x,y,z);this.impact(v4,v3,o.load.gun)}}
 kick(h,kind,k){const K=FEEL[kind],q=h.k,g=K.w/.55*k*rr(.88,1.12);q.K=K;q.vz+=K.back*g;q.vr+=K.rise*g;q.vs+=K.roll*g*rr(-1,1);q.cyc=1;q.on=1}
 step(q,dt){const K=q.K;if(!K)return;q.cyc=Math.max(0,q.cyc-dt/K.per);let n=Math.min(8,Math.ceil(dt*120));const h=dt/n,w=K.w,D=2*K.z*w;for(;n--;){q.vz-=(w*w*q.z+D*q.vz)*h;q.z+=q.vz*h;q.vr-=(w*w*q.r+D*q.vr)*h;q.r+=q.vr*h;q.vs-=(w*w*q.s+D*q.vs)*h;q.s+=q.vs*h}q.z=cl(q.z,-.04,.17);q.r=cl(q.r,-.12,.46);
  q.sl=K.big?Math.sin(cl((.72-q.cyc)/.5)*PI):Math.sin(q.cyc*PI);q.p=kindOf(K)=='shotgun'?.1*q.sl:0;if(!q.cyc&&Math.abs(q.z)+Math.abs(q.r)<.0006&&Math.abs(q.vr)+Math.abs(q.vz)<.01){q.z=q.r=q.s=q.vz=q.vr=q.vs=0;q.on=0;q.K=null}}
 // first person: add the kick to where the gun is held, work the bolt by hand, and let the picture jump without moving the aim
 hold(dt,a,busy){const c=this.c,vm=c.vm(),q=c.me.k,g=vm.gun,big=q.K?.big;this.step(q,dt);this.held=1;g.position.z+=q.z*(1-(big?.62:.25)*a);g.position.y+=q.r*.03*(1-a);g.rotation.x+=q.r*(1-.55*a);g.rotation.z+=q.s*(1-.4*a);g.rotation.y+=q.s*.3*(1-a);
  if(!c.opt.calm){const m=c.cam;m.rotation.z+=q.s*.16+(big?q.r*.05:0);const z=1-q.z*(big?.42:.22);if(Math.abs(z-m.zoom)>.0004){m.zoom=z;m.updateProjectionMatrix()}}
  const b=vm.gd.parts.bolt;if(b&&vm.gd.move.cycle){const y=q.cyc,on=!busy&&y>0?cl((.86-y)/.10)*cl((y-.10)/.12):0,li=!busy&&y>0?cl((.80-y)/.08)*cl((y-.18)/.07):0,A=.95*li,py=vm.gd.muzzle.position.y;b.rotation.z=A;b.position.x=py*Math.sin(A);b.position.y=py*(1-Math.cos(A));
   // off the grip, onto the handle, up, back, forward, down
   const h=vm.b1;h.position.copy(vm.b1p);h.rotation.copy(vm.b1r);if(on>0){v1.set(.060-.016*li,.026+.050*li,.052+b.position.z);h.position.lerp(v1,on);h.rotation.set(.35*on,.20*on,-.62*on)}}}
 // ---- light on the gun, the hands and the street. It is the lamp the game already has, so no shader changes
 lamp(p,d,K,k,tint){const l=this.c.X.flash;l.position.copy(p).addScaledVector(d,.30);l.position.y+=.26;l.decay=1.05;l.distance=K.big?24:15;l.intensity=Math.max(l.intensity>60?0:l.intensity,K.li*k);l.color.set('#ffc684');if(tint)l.color.lerp(C.set(tint),.65);this.lit=1;this.glow=Math.min(3.2,K.li*.11*k)}
 flash(h,K,mod,tint,a,sc){if(sc)return;const f=this.fl[this.fi=(this.fi+1)%4];f.t=0;f.k=K;f.h=h;f.sd=R();f.rot=R()*6.283;f.a=a*rr(.85,1.15);f.mod=mod;f.tint=!!tint;if(tint)f.tn.set(tint);for(const j of f.j){j[0]=rr(-1,1);j[1]=rr(-1,1);j[2]=rr(.7,1.25);j[3]=R()}}
 // smoke that leaves with the shot, and burning grains behind the shotgun
 fumes(p,d,K,tint,k){const n=this.lo?Math.ceil(K.smoke*.5):K.smoke,c=tint?[.52,.66,.80]:[.36,.36,.385],B=K.big?1:.55;for(let i=0;i<n;i++){const s=rr(.5,1)*(K.big?6.5:3.2)*(i+1)/n;v4.copy(p).addScaledVector(d,.10+.12*i*B);this.puff(v4,d.x*s+rr(-.5,.5)*B,d.y*s+rr(.1,.7)*B,d.z*s+rr(-.5,.5)*B,.05*(1+B),.34*B+.07,rr(.5,1)*(K.big?1.3:.65),c,.19*k)}
  if(K.brake)for(const e of[-1,1])for(let i=0;i<2;i++){const s=e*rr(2,4);v4.copy(p);this.puff(v4,-d.z*s-d.x,.2,d.x*s-d.z,.10,.75,rr(.5,.8),c,.17*k)}
  if(K.fan)for(let i=0;i<(this.lo?7:16);i++){const s=rr(5,17);this.spark(p,d.x*s+rr(-2.6,2.6),d.y*s+rr(-1.6,2.6),d.z*s+rr(-2.6,2.6),.006,rr(.10,.34),4.2,1.7,.42,7)}
  if(this.heat>.5&&!K.fan)for(let i=0;i<2;i++){const s=rr(3,9);this.spark(p,d.x*s+rr(-1.5,1.5),d.y*s+rr(-1,2),d.z*s+rr(-1.5,1.5),.004,rr(.06,.16),3.4,1.5,.4,7)}}
 tracer(a,b,col,kind){const K=FEEL[kind],x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,l=hyp(x,y,z);if(l<.5)return;let r=1.9,g=1.25,bl=.55;if(col){C.set(col);r=.5+C.r*1.9;g=.5+C.g*1.9;bl=.5+C.b*1.9}const k=kind=='shotgun'?.42:K?.big?1.6:1,o=this.put(TRACER,a.x,a.y,a.z,0,0,0,K?.big&&!K.fan?.016:.009,0,.055,0,0,r*k,g*k,bl*k,1.2*k);this.along(o,x,y,z);
  if(K?.trail&&l>2){const q=this.amb(),n=col?[.62,.8,.95]:[.60,.61,.64],w=this.put(TRAIL,a.x,a.y,a.z,0,.05,0,.030,.075,1.25,0,0,n[0]*q,n[1]*q,n[2]*q,.42);this.along(w,x,y,z)}}
 // ---- what did it hit? Works out the surface, which way it faces, and how far the wall you see stands out from the wall you bump into
 probe(p,d){const W=this.c.W3,H=this.hit;H.off=0;H.ok=1;let B=null,best=.09,ax=0;for(const b of W.nearB(p.x,p.z)){if(b.hx<=0)continue;W.obb(b);const dx=p.x-b.x,dz=p.z-b.z,x=Math.abs(dx*b.c-dz*b.s)-b.hx,z=Math.abs(dx*b.s+dz*b.c)-b.hz,y=p.y-b.h,m=Math.max(x,y,z);if(Math.abs(m)<best){best=Math.abs(m);B=b;ax=m==y?2:m==x?0:1}}
  const g=this.c.gY(p.x,p.z);if(!B||p.y<g+.02){H.n.set(0,1,0);H.k=W.isRoad(p.x,p.z)?'road':'walk';H.off=Math.max(0,g-p.y);return H}
  const b=B,dx=p.x-b.x,dz=p.z-b.z,lx=dx*b.c-dz*b.s,lz=dx*b.s+dz*b.c,m=b.m??=this.stuff(b);if(ax==2)H.n.set(0,1,0);else{const sx=ax?0:Math.sign(lx)||1,sz=ax?Math.sign(lz)||1:0;H.n.set(sx*b.c+sz*b.s,0,-sx*b.s+sz*b.c)}H.k=m;
  if(ax==2){H.k=m=='car'?'car':SURF[m]?m:'stone';if(m=='car')H.ok=0;return H}
  if(m=='car'){const y=p.y,s=Math.abs(lz)<1.45&&!ax;H.ok=s&&y>.32&&y<.82?1:0;H.off=.895-b.hx;if(y>.98&&y<1.5)H.k='glass';return H}if(!b.sf){if(!SURF[m])H.k='stone';return H}
  // a building. Bays and floors come from the same sums as the picture on the wall (city.js), so glass is glass and brick is brick
  const f=ax?(lz>0?2:3):lx>0?0:1,L=(ax?b.hx:b.hz)*2,u=(f==0?-lz:f==1?lz:f==2?lx:-lx)/L+.5,y=p.y;
  if(!b.pl&&y<3.75){H.off=.12;if(y>3.48){H.off=.29;H.k='stone';return H}const s=b.sf?.[f];if(!s||y<.13){H.k='stone';return H}const X=u*s[2]*4+s[0]*4,id=Math.floor(X),mx=(X-id)*5.2,my=y-.13,o=((id&31)*256+(b.sd&255))*4,t=this.tab,h=t[o]/255,h2=t[o+1]/255,b0=t[o+2]/255,e=Math.min(mx,5.2-mx)-.2;
   if(e<0){H.k=b0<.55?'brick':'stone';return H}if(my>2.7){H.k='metal';return H}if(h<.4){H.k='metal';return H}const w=mx-.24;if(w>0&&my<.52&&(h2<.5?w:4.72-w)<3.62){H.k='stone';return H}H.k=h>=.88?'wood':'glass';return H}
  const nx=Math.max(1,Math.round(L/(m=='glass'?25:26)*8)),ny=Math.max(1,Math.round(b.h/(m=='glass'?25:26)*8)),cx=fr(u*nx)*3.2,cy=fr(y/b.h*ny)*3.25;if(m=='glass'){H.k='glass';return H}if(m=='brick'&&!b.pl&&b.h>8){H.off=.27;H.k='brick';return H}
  if(m=='office'){H.k=officeGlass(b.sd,cx,cy)?'glass':'stone';return H}
  const wx=m=='office'?Math.abs(cx-(cx<1.6?.83:2.37))-.62:m=='apt'?Math.abs(cx-1.6)-1.18:Math.abs(cx-1.6)-.65,wy=m=='office'?Math.abs(cy-1.68)-.98:m=='apt'?Math.abs(cy-1.5)-1.05:Math.abs(cy-1.72)-.96;H.k=Math.max(wx,wy)<0?'glass':m=='brick'?'brick':'stone';return H}
 // things that are not buildings, told apart once
 stuff(b){const W=this.c.W3;if(W.dyn.includes(b))return b.t!=null?'ice':'goo';const t=W.itemsNear(b.x,b.z,3).find(i=>i.b===b)?.t||'';return/car|suv|bus|taxi|van/.test(t)?'car':/tree|fir|palm/.test(t)?'tree':t||b.hx<.5&&b.hz<.5?'pole':b.hx<1.3&&b.hz<1.3?'metal':'stone'}
 // ---- the bullet lands. p where, d which way it was going
 impact(p,d,kind){const H=this.probe(p,d),S=SURF[H.k]||SURF.stone,n=H.n,far=this.view(p),gun=FEEL[kind],big=gun?.big&&!gun.fan?1.7:gun?.fan?.72:1,lo=this.lo?.5:1;if(far>120)return;const q=this.pt.copy(p).addScaledVector(n,H.off+.02),dn=d.x*n.x+d.y*n.y+d.z*n.z,rx=d.x-2*dn*n.x,ry=d.y-2*dn*n.y,rz=d.z-2*dn*n.z;
  const near=far<26,cnt=x=>Math.round(x*big*(near?1:.4)*lo);
  if(S.wet&&this.c.W3.DAWN.value<.5){// a wet street: a crown of water, a breath of mist and one ring going out
   const a=this.amb();for(let i=cnt(9);i>0;i--){const t=rr(0,6.283),s=rr(.5,1.7);this.spark(q,Math.cos(t)*s+rx*.6,rr(1.6,4.4)*Math.sqrt(big),Math.sin(t)*s+rz*.6,.0085,rr(.22,.42),.62*a,.70*a,.82*a,10,.30)}this.puff(q,rx*.5,1.3,rz*.5,.06,.50*big,.42,[.52,.58,.66],.34);this.put(RING,q.x,q.y+.008,q.z,0,0,0,.05,.95*big,.5,0,0,.75*a,.84*a,.98*a,.5,0)}
  else for(let i=Math.max(1,cnt(S.n));i>0;i--){const s=rr(.5,1.7)*big;this.puff(q,n.x*s+rx*.35+rr(-.3,.3),n.y*s+rr(-.1,.5),n.z*s+rz*.35+rr(-.3,.3),.04+.03*big,rr(.35,.65)*big,rr(.45,.95),S.dust,(S.a||.62)*.8)}
  for(let i=cnt(S.spark||(S.glint||S.cold?0:gun?.big?3:1));i>0;i--){const s=rr(2.5,9);this.spark(q,rx*s+rr(-2.2,2.2)+n.x,ry*s+rr(-1.4,2.8)+n.y,rz*s+rr(-2.2,2.2)+n.z,.0055,rr(.10,.34),4.4,2.3,.75,11)}
  if(S.spark&&near)this.put(STAR,q.x,q.y,q.z,0,0,0,.10*big,0,.06,0,0,2.4,1.4,.5,1.6);
  for(let i=cnt(S.glint||0);i>0;i--){const s=rr(.8,3.2),g=S.green;this.spark(q,n.x*s+rr(-1.3,1.3),rr(-.3,2.2),n.z*s+rr(-1.3,1.3),.006,rr(.18,.40),g?.5:.95,g?1.5:1.15,g?.2:1.3,9,.2)}
  if(near)for(let i=cnt(S.c);i>0;i--)this.chip(q,n,rx,rz,S,big);
  if(S.hole!=null&&H.ok&&far<60)this.hole(q,n,S,big*(kind=='pistol'||kind=='smg'?.9:1));
  if(far<45)this.snd(S.s,p,cl(1.15-far/60)*(gun?.fan?.6:1))}
 chip(p,n,rx,rz,S,k){const c=this.cp[this.ci=(this.ci+1)%this.cp.length],s=rr(.8,2.8);c.l=rr(.9,2);c.p.copy(p);c.v.set(n.x*s+rx*rr(0,1.4)+rr(-.9,.9),n.y*s+rr(.4,2.6),n.z*s+rz*rr(0,1.4)+rr(-.9,.9));c.r=R()*6;c.w=rr(-20,20);c.s=rr(.010,.030)*(k>1?1.35:1);c.k=S.long?3.2:1;c.z=0;c.c.set(S.chip).multiplyScalar(rr(.65,1.2));c.dirty=1}
 hole(p,n,S,k){const h=this.hl[this.hi],i=this.hi;this.hi=(i+1)%this.hn;const g=S.hole==1?rr(.34,.58)*k:rr(.105,.155)*k*(S.hole==3?1.3:1);h.l=26;q1.setFromUnitVectors(v3.set(0,0,1),n);q2.setFromAxisAngle(v3,S.hole==3?rr(-.15,.15):R()*6.283);q1.multiply(q2);this.ho.setMatrixAt(i,m1.compose(v4.copy(p).addScaledVector(n,-.008+i*.00006),q1,s1.set(g,g,1)));this.ho.setColorAt(i,C.setRGB(S.tint[0],S.tint[1],S.tint[2]).multiplyScalar(rr(.85,1.1)));this.ha.setXY(i,S.hole,1);this.hdirty=1}
 // ---- a body takes it. pts: where each pellet went in, d: which way, k: how hard, as a share of what it can take
 flesh(z,pts,d,o){const c=this.c,fz=z.fz>0,plastic=z.f==5,hard=o.v,K=FEEL[o.k]||FEEL.pistol,p=pts[0];
  if(z.box){for(const p of pts.slice(0,3))this.impact(p,d,o.k);return}
  if(fz||plastic||hard){const S=fz?SURF.ice:hard?SURF.metal:SURF.stone;v2.set(-d.x,.25,-d.z).normalize();for(const p of pts.slice(0,4)){this.pt.copy(p).addScaledVector(d,.12);if(fz)for(let i=0;i<(this.lo?4:8);i++)this.spark(this.pt,v2.x*rr(.5,3.5)+rr(-1.6,1.6),rr(-.2,3),v2.z*rr(.5,3.5)+rr(-1.6,1.6),.007,rr(.2,.45),1,1.5,2,9,.2);for(let i=0;i<(fz?7:2);i++)this.chip(this.pt,v2,-d.x*.4,-d.z*.4,fz?SURF.ice:{chip:hard?'#3a3d42':'#e8e0d0'},1);if(hard)for(let i=0;i<3;i++)this.spark(this.pt,v2.x*rr(1,4)+rr(-2,2),rr(0,3),v2.z*rr(1,4)+rr(-2,2),.005,rr(.08,.2),3.6,2,.8);this.puff(this.pt,v2.x*.8,.4,v2.z*.8,.06,.4,.5,S.dust,fz?.6:.4)}this.snd(fz?'i_ice':hard?'i_wood':'i_stone',p,.8);if(fz)return}
  const g=c.gore.on&&!plastic;let B=null;const th=1/Math.sqrt(Math.min(5,pts.length));
  if(z.rig&&z.type!=3)for(let i=0;i<pts.length&&i<5;i++){const w=this.where(z,pts[i],d,o);if(!w)continue;B??=w.b;if(!hard&&!plastic){if(g&&this.view(w.p)<34)this.wound(z.rig,w,K.big?1.25:1);if(g){// red breath out of the hole, and a darker one out of the back
     const a=this.amb();this.puff(w.p,-d.x*.9,.35,-d.z*.9,.04,.24*(o.h?1.3:1),.30,[.21,.008,.007],.46*th);if(i<2&&(K.big||o.h||R()<.6)){v4.copy(w.p).addScaledVector(d,.28);this.puff(v4,d.x*3.4,.5,d.z*3.4,.06,.42*(K.big?1.3:1),.42,[.16,.006,.006],.46*th)}for(let j=0;j<(this.lo?2:4);j++)this.spark(w.p,-d.x*rr(.5,2.6)+rr(-1,1),rr(.2,2.4),-d.z*rr(.5,2.6)+rr(-1,1),.009,rr(.18,.36),.16*a,.006,.005,10,.8)}}}
  if(z.type==3&&!fz){for(const p of pts.slice(0,3)){this.pt.copy(p);this.puff(this.pt,-d.x,.4,-d.z,.10,.6,.45,z.f?[.24,.012,.01]:[.10,.26,.03],.6);for(let i=0;i<4;i++)this.spark(this.pt,-d.x*rr(1,4)+rr(-1.6,1.6),rr(0,3),-d.z*rr(1,4)+rr(-1.6,1.6),.010,rr(.2,.4),z.f?.2:.3,z.f?.01:.75,.02,10,z.f?.8:.2)}return}
  // the part that was hit goes with the bullet
  if(B&&!fz&&!plastic){const r=this.re[this.ri=(this.ri+1)%this.re.length];r.t=0;r.z=z;r.rig=z.rig;r.b=B[0];r.g=B[4];r.x=d.x;r.y=d.z;r.k=cl(.45+1.5*o.d/z.max,.45,1.25)*(z.type==2?.45:1);
   // hit left or right of the middle: the body turns that way
   const sx=p.x-z.x,sz=p.z-z.z;r.tw=cl((sz*d.x-sx*d.z)*4,-1,1)}}
 where(z,p,d,o){const B=z.rig.B,s=z.rig.root.scale.y;let b=null,bd=9,bx=0,by=0,bz=0,bt=0;for(const S of BODY){if(o.h?S[4]!='h':o.l?S[4]!='L'&&S[4]!='R':S[4]=='h')continue;if(z.rig.cut?.includes(S[0]))continue;const n=B[S[0]];if(!n)continue;if(S[1])v1.set(...S[1]).applyMatrix4(n.matrixWorld),v2.set(...S[2]).applyMatrix4(n.matrixWorld);else v1.setFromMatrixPosition(n.matrixWorld),v2.setFromMatrixPosition(B[S[2]].matrixWorld);
   // closest the bullet's line comes to this bone
   const ux=v2.x-v1.x,uy=v2.y-v1.y,uz=v2.z-v1.z,wx=p.x-v1.x,wy=p.y-v1.y,wz=p.z-v1.z,uu=ux*ux+uy*uy+uz*uz||1e-6,ud=ux*d.x+uy*d.y+uz*d.z,uw=ux*wx+uy*wy+uz*wz,dw=d.x*wx+d.y*wy+d.z*wz,den=uu-ud*ud;let k=cl(den>1e-6?(uw-ud*dw)/den:0);const cx=v1.x+ux*k,cy=v1.y+uy*k,cz=v1.z+uz*k,t=(cx-p.x)*d.x+(cy-p.y)*d.y+(cz-p.z)*d.z,ox=p.x+d.x*t-cx,oy=p.y+d.y*t-cy,oz=p.z+d.z*t-cz,di=hyp(ox,oy,oz)-S[3]*s;if(di<bd){bd=di;b=S;bx=cx;by=cy;bz=cz;bt=t}}
  if(!b)return null;const rad=b[3]*s,ox=p.x+d.x*bt-bx,oy=p.y+d.y*bt-by,oz=p.z+d.z*bt-bz,l=hyp(ox,oy,oz),w=this.wh??={b:null,p:V(),n:V()};w.b=b;if(l<rad){const k=Math.sqrt(rad*rad-l*l);w.p.set(bx+ox-d.x*k,by+oy-d.y*k,bz+oz-d.z*k)}else w.p.set(bx+ox/l*rad*.8-d.x*rad*.6,by+oy/l*rad*.8,bz+oz/l*rad*.8-d.z*rad*.6);w.n.set(w.p.x-bx,(w.p.y-by)*.4,w.p.z-bz).normalize();return w}
 wound(rig,w,k){const o=this.wl[this.wi],i=this.wi;this.wi=(i+1)%this.wn;const n=rig.B[w.b[0]];o.b=n;o.r=rig;o.j=w.b[0];o.g=rig.pb;const s=rr(.017,.027)*k*rig.root.scale.y;m1.compose(v4.copy(w.p).addScaledVector(w.n,-.004),q1.setFromUnitVectors(v3.set(0,0,1),w.n).multiply(q2.setFromAxisAngle(v3,R()*6)),s1.set(s,s*rr(1,1.5),s));o.m.copy(n.matrixWorld).invert().multiply(m1)}
 // ---- a kill of yours: the mark, and for the big ones a held breath. Only ever alone: time is shared in co-op
 killed(z,d){const c=this.c,P=c.P;if(P.wep!=1||this.since>1.4)return false;const K=FEEL[c.gun()],near=hyp(z.x-P.x,z.z-P.z)<9;if(!c.solo()||this.t<this.stopT||c.opt.calm)return true;const h=z.type==2?.055:K.fan&&near&&(d.g|0)==6?.042:K.trail&&(d.g|0)==1?.045:0;if(h){this.stopT=this.t+1.1;P.stop=Math.max(P.stop||0,h)}return true}
 // which mark to show: 0 a hit, 1 a head, 2 a kill. A lesser one never hides a better one that is still up
 mark(k){const n=this.t;if(k<2&&n<this.mk[2]||k<1&&n<this.mk[1])return this.mc;this.mk[k]=n+(k==2?.26:.10);this.mf=!this.mf;return this.mc=['on','on crit','on kill'][k]+(this.mf?' b':'')}
 markT(k){return k==2?.32:k?.2:.14}
 // ---- once a frame, after everything has moved
 update(dt){const c=this.c,P=c.P;this.t+=dt;this.since+=dt;if(!this.held){this.step(c.me.k,dt);if(c.cam.zoom!=1){c.cam.zoom=1;c.cam.updateProjectionMatrix()}}this.held=0;for(const o of c.pl.values())if(o.h?.k.on)this.step(o.h.k,dt);
  this.action(c.me);for(const o of c.pl.values())if(o.h)this.action(o.h);
  const l=c.X.flash;if(this.lit){if(l.intensity>60||l.intensity<.04){l.decay=1.8;l.distance=14;l.color.set('#ffd39a');this.lit=0}}this.glow=(this.glow||0)*Math.exp(-26*dt);
  // brass leaves when the action opens
  for(let i=this.ej.length;i--;){const e=this.ej[i];if((e.t-=dt)>0)continue;this.ej.splice(i,1);this.eject(e)}
  // a hot barrel goes on smoking
  this.heat=Math.max(0,this.heat-dt*.42);if(P.wep==1&&!c.scoped()&&this.since>.12&&this.heat>.28&&c.on()&&(this.wisp-=dt)<0){this.wisp=this.lo?.11:.06;(c.tpv()?c.me.muzzle:c.vm().muz).getWorldPosition(v1);const a=cl((this.heat-.2)*1.1)*(P.aim?.35:1);this.puff(v1,rr(-.03,.03),rr(.16,.30),rr(-.03,.03),.012,rr(.07,.13),rr(.7,1.1),[.5,.5,.52],.30*a)}
  // the whole body used to turn pink when shot. A wound and a jolt say it better: only a breath of that is left
  if(this.since<.14)for(const z of c.Zs.values())if(z.hit>0&&z.rig)z.rig.mat.userData.u.uHit.value=z.fz>0?.16:.07;
  this.react(dt);this.fill(dt);this.chips(dt);this.brass(dt);this.marks(dt);
  const k=Math.round((P.kick||0)*9);if(k!=this.xk){this.xk=k;c.cross.style.setProperty('--k',k+'px')}}
 // slide, bolt and pump, seen from outside
 action(h){const q=h.k,p=h.gun.userData.parts,M=h.gun.userData.move;if(!q.on&&!q.was)return;q.was=q.on;const s=q.on?q.sl||0:0;if(q.cyc>0||!q.on){if(p.slide&&M.slide&&q.cyc>0)p.slide.position.z=s*M.slide;if(p.bolt&&M.bolt&&q.cyc>0)p.bolt.position.z=s*M.bolt}if(p.pump)p.pump.position.z=s*(M.pump||0)}
 eject(e){if(!FEEL[e.k].brass)return;const c=this.c,K=FEEL[e.k],fp=!e.h&&!c.tpv();if(!e.h&&(c.P.wep!=1||c.gun()!=e.k))return;const G=e.h?e.h.gun:fp?c.vm().gw:c.me.gun;if(e.h&&!e.h.root.visible)return;G.updateWorldMatrix(true,false);const o=this.cl[this.li=(this.li+1)%this.cn];o.p.set(...G.userData.ej).applyMatrix4(G.matrixWorld);v2.setFromMatrixColumn(G.matrixWorld,0).normalize();v3.setFromMatrixColumn(G.matrixWorld,2).normalize();const s=rr(1.5,2.4);o.v.copy(v2).multiplyScalar(s).addScaledVector(v3,rr(.1,.7));o.v.y+=rr(1.3,2.1);if(!e.h){o.v.x+=c.P.vx||0;o.v.z+=c.P.vz||0}o.l=K.big?9:6;o.k=K;o.a=Math.atan2(v3.x,v3.z);o.b=PI/2;o.w=rr(14,26)*(R()<.5?-1:1);o.n=0;o.z=0;o.sc=fp?cl(c.vm().o.scale.x,.2,1):1;
  if(K.big){this.puff(o.p,v2.x*.5,.35,v2.z*.5,.02,.16,.6,[.5,.5,.5],.3)}}
 // the bones were just posed, so this is laid on top and forgotten again next frame
 react(dt){const U=this.rs??=new Set();U.clear();for(const r of this.re){if(r.t>.6)continue;r.t+=dt;const z=r.z;if(!z||z.rig!==r.rig||z.fz>0||r.t>.6||this.c.Zs.get(z.id)!==z){r.t=9;r.z=r.rig=null;continue}const f=hyp(z.x-this.c.cam.position.x,z.z-this.c.cam.position.z);if(f>38)continue;
   const t=r.t,e=(t<.045?t/.045:Math.exp(-(t-.045)*8.5)*Math.cos((t-.045)*9))*r.k,B=r.rig.B,ax=r.y,az=-r.x,tn=(n,x,y,zz,a)=>{const b=B[n];if(!b||!a)return;b.parent.getWorldQuaternion(q2).invert();v1.set(x,y,zz).applyQuaternion(q2).normalize();b.quaternion.premultiply(q1.setFromAxisAngle(v1,a))},g=r.g;
   // over the axis that lies across the bullet: up x direction
   if(g=='h'){tn('head',ax,0,az,.95*e);tn('chest',ax,0,az,.30*e);tn('spine',ax,0,az,.16*e)}
   else if(g=='c'){tn('chest',ax,0,az,.34*e);tn('spine',0,1,0,r.tw*.62*e);tn('head',ax,0,az,-.42*e);tn('shL',ax,0,az,-.35*e);tn('shR',ax,0,az,-.35*e)}
   else if(g=='g'){tn('spine',ax,0,az,-.42*e);tn('chest',ax,0,az,-.22*e);tn('head',ax,0,az,.35*e);tn('spine',0,1,0,r.tw*.3*e)}
   else if(g=='l'||g=='r'){const k=g=='l'?'L':'R';tn('spine',0,1,0,r.tw*.55*e);tn('sh'+k,ax,0,az,-1.15*e);tn('el'+k,ax,0,az,-.6*e);tn('chest',ax,0,az,.12*e)}
   else{const k=g;tn('th'+k,ax,0,az,-.62*e);tn('kn'+k,ax,0,az,-.3*e);tn('spine',ax,0,az,-.25*e)}}
  // wounds follow the bone they are in, and go when the limb or the body does
  let n=0;for(const w of this.wl){if(!w.b)continue;const r=w.r;if(!r.root.visible||r.pb!=w.g||r.cut?.includes(w.j)){w.b=w.r=null;continue}if(!U.has(r)){U.add(r);r.root.updateWorldMatrix(false,true)}this.wo.setMatrixAt(n++,m1.multiplyMatrices(w.b.matrixWorld,w.m))}this.wo.count=n;this.wo.visible=n>0;if(n)this.wo.instanceMatrix.needsUpdate=true}
 fill(dt){const D=this.D,a=this.P.a,N=this.N,c=this.c;let n=0;const w=(x,y,z,s,ax,ay,az,k,r,g,b,al,age,sd,rot,aux)=>{const o=n++*ST;a[o]=x;a[o+1]=y;a[o+2]=z;a[o+3]=s;a[o+4]=ax;a[o+5]=ay;a[o+6]=az;a[o+7]=k;a[o+8]=r;a[o+9]=g;a[o+10]=b;a[o+11]=al;a[o+12]=age;a[o+13]=sd;a[o+14]=rot;a[o+15]=aux};
  for(let pass=0;pass<2;pass++)for(let i=0,o=0;i<N;i++,o+=22){const L=D[o+12];if(!L)continue;const k=D[o+9],cover=k==PUFF||k==RING||k==TRAIL;if(cover==(pass==1))continue;let t=D[o+13]+=dt;if(t>=L){D[o+12]=0;continue}t/=L;
   if(k!=TRACER&&k!=STAR){const e=Math.exp(-D[o+14]*dt);D[o+3]*=e;D[o+5]*=e;D[o+4]=D[o+4]*e-D[o+15]*dt;D[o]+=D[o+3]*dt;D[o+1]+=D[o+4]*dt;D[o+2]+=D[o+5]*dt}
   let ax=0,ay=0,az=0,s=D[o+10],aux=0;
   if(k==STREAK){const q=.030;ax=D[o+3]*q;ay=D[o+4]*q;az=D[o+5]*q;if(D[o+1]<.02&&D[o+4]<0){D[o+4]*=-.3;D[o+3]*=.6;D[o+5]*=.6;D[o+1]=.03}w(D[o]-ax,D[o+1]-ay,D[o+2]-az,s,ax,ay,az,k,D[o+18],D[o+19],D[o+20],D[o+21],t,D[o+16],0,0);continue}
   if(k==TRACER||k==TRAIL){ax=D[o+6];ay=D[o+7];az=D[o+8];aux=k==TRAIL?hyp(ax,ay,az):0;s+=D[o+11]*t}else if(k==PUFF){s+=D[o+11]*(1-(1-t)*(1-t));D[o+17]+=dt*.25}else if(k==RING){s+=D[o+11]*(1-(1-t)**2.2);aux=D[o+8]}
   w(D[o],D[o+1],D[o+2],s,ax,ay,az,k,D[o+18],D[o+19],D[o+20],D[o+21],t,D[o+16],D[o+17],aux)}
  // fire, held to the muzzle for the two or three frames it lives
  for(const f of this.fl){const K=f.k;if(f.t>=K.life)continue;const t=f.t/K.life;f.t+=dt;const mz=f.h?f.h.muzzle:c.tpv()?c.me.muzzle:c.vm().muz,fp=!f.h&&!c.tpv();if(f.h?!f.h.root.visible:!c.on())continue;mz.updateWorldMatrix(true,false);const e=mz.matrixWorld.elements,s=f.a*(fp?1:1.3)*(1-.25*t),x=e[12],y=e[13],z=e[14],F=v1.set(-e[8],-e[9],-e[10]).normalize(),X=v2.set(e[0],e[1],e[2]).normalize(),Y=v3.set(e[4],e[5],e[6]).normalize();let r=2.7,g=1.12,b=.30;if(f.tint){r=.35+f.tn.r*1.9;g=.35+f.tn.g*1.9;b=.35+f.tn.b*1.9}
   const T_=(dx,dy,dz,L,W,k)=>w(x+dx*.01,y+dy*.01,z+dz*.01,W*s,dx*L*s,dy*L*s,dz*L*s,TONGUE,r*k,g*k,b*k,1.7*k,t,f.sd+L,0,0);
   w(x+F.x*.03*s,y+F.y*.03*s,z+F.z*.03*s,K.star*s*(1+.35*t),0,0,0,STAR,r,g,b,3.6,t,f.sd,f.rot,0);T_(F.x,F.y,F.z,K.tongue[0]*f.j[0][2],K.tongue[1],1);
   if(K.fan)for(let i=1;i<=K.fan;i++){const j=f.j[i],p=.22*j[0],q=.22*j[1];T_(F.x+X.x*p+Y.x*q,F.y+X.y*p+Y.y*q,F.z+X.z*p+Y.z*q,K.tongue[0]*.72*j[2],K.tongue[1]*.62,.8)}
   if(K.jets&&!this.lo)for(let i=0;i<K.jets;i++){const j=f.j[i+1],q=f.rot+i/K.jets*6.283+j[0]*.2,p=Math.cos(q),u=Math.sin(q);T_(F.x*.55+X.x*p+Y.x*u,F.y*.55+X.y*p+Y.y*u,F.z*.55+X.z*p+Y.z*u,.155*j[2],.024,.85)}
   if(K.brake)for(const v of[-1,1])T_(X.x*v-F.x*.22,X.y*v-F.y*.22+.05,X.z*v-F.z*.22,K.brake*f.j[v+5][2],.115,.9);
   // the ported muzzle that comes with hollow points vents up and out
   if(f.mod=='hollow')for(const v of[-1,1])T_(X.x*v*.75+Y.x*.8,X.y*v*.75+Y.y*.8,X.z*v*.75+Y.z*.8,K.tongue[0]*.55*f.j[v+6][2],K.tongue[1]*.6,.85)}
  const G=this.P;G.g.instanceCount=this.live=n;G.m.visible=n>0;if(n){G.b.clearUpdateRanges();G.b.addUpdateRange(0,n*ST);G.b.needsUpdate=true;const u=G.m.material.uniforms,m=c.cam;u.uPx.value=1.5*Math.tan(m.fov*PI/360)/m.zoom/Math.max(200,c.X.h||400);u.uF.value=this.glow}}
 chips(dt){let n=0;const M=this.ch;for(const c of this.cp){if(!(c.l>0))continue;c.l-=dt;if(!c.z){c.v.y-=11*dt;c.p.addScaledVector(c.v,dt);c.r+=c.w*dt;const g=this.c.gY(c.p.x,c.p.z)+c.s*.4;if(c.p.y<g){c.p.y=g;if(c.v.y<-1){c.v.y*=-.32;c.v.x*=.5;c.v.z*=.5;c.w*=.5}else c.z=1}}const s=c.s*Math.min(1,c.l*4);M.setMatrixAt(n,m1.compose(c.p,q1.setFromEuler(e1.set(c.r,c.r*.7,c.r*.4)),s1.set(s*(c.k>1?.6:1),s*c.k,s)));M.setColorAt(n++,c.c)}M.count=n;M.visible=n>0;if(n){M.instanceMatrix.needsUpdate=true;M.instanceColor.needsUpdate=true}}
 brass(dt){const M=this.cs,N=this.bn??=[0,0,0,0];N[0]=N[1]=N[2]=N[3]=0;for(const c of this.cl){if(!(c.l>0))continue;c.l-=dt;const K=c.k,rad=K.brass[0]*1.2,len=K.brass[1]*1.2;
   if(!c.z){c.v.y-=10.5*dt;c.p.addScaledVector(c.v,dt);c.b+=c.w*dt;c.a+=c.w*.21*dt;const g=this.c.gY(c.p.x,c.p.z)+rad;if(c.p.y<g){c.p.y=g;const hit=-c.v.y;if(hit>.7){c.n++;c.v.y=hit*(K.hull?.26:.42)*rr(.7,1.1);const s=rr(.4,.75);c.v.x=c.v.x*s+rr(-.35,.35);c.v.z=c.v.z*s+rr(-.35,.35);c.w*=-rr(.4,.9);if(c.n<4){const d=this.view(c.p);if(d<14)this.snd(K.hull?'hull':K.trail?'tinkbig':'tink',c.p,cl(hit/3.4,.15,1)*[1,.55,.3][c.n-1])}}
     // it lies down and rolls to a stop
     else{c.v.y=0;const e=Math.exp(-5*dt);c.v.x*=e;c.v.z*=e;c.w=0;const t=Math.round((c.b-PI/2)/PI)*PI+PI/2;c.b+=(t-c.b)*(1-Math.exp(-16*dt));if(hyp(c.v.x,c.v.z)<.03&&Math.abs(t-c.b)<.02){c.b=t;c.z=1}}}}
   c.sc=Math.min(1,(c.sc||1)+dt*1.6);const s=Math.min(1,c.l*2)*c.sc,T0=K.hull?2:K.neck?1:0;m1.compose(c.p,q1.setFromEuler(e1.set(c.b,c.a,0,'YXZ')),s1.set(rad*s,len*s,rad*s));m1.multiply(m2.makeTranslation(0,-.5,0));M[T0].setMatrixAt(N[T0]++,m1);if(T0==2)M[3].setMatrixAt(N[3]++,m1)}
  for(let i=0;i<4;i++){M[i].count=N[i];M[i].visible=N[i]>0;if(N[i])M[i].instanceMatrix.needsUpdate=true}}
 marks(dt){let on=0,f=0;for(let i=0;i<this.hn;i++){const h=this.hl[i];if(!(h.l>0))continue;h.l-=dt;on=i+1;// the next few in line to be reused fade early, so none of them blinks out
   const q=(i-this.hi+this.hn)%this.hn;if(q<5&&h.l>1.5)h.l=1.5;if(h.l<3){this.ha.setY(i,cl(h.l/1.5));f=1}}
  if(on!=this.dn||this.hdirty){this.dn=on;this.ho.count=on;this.ho.visible=on>0}if(this.hdirty){this.ho.instanceMatrix.needsUpdate=true;this.ho.instanceColor.needsUpdate=true;this.hdirty=0;f=1}if(f)this.ha.needsUpdate=true}
 // what is on show right now, for the tests
 get n(){return{live:this.live,cap:this.N,chips:this.ch.count,brass:this.cs[0].count+this.cs[1].count+this.cs[2].count,holes:this.dn,wounds:this.wo.count}}
 clear(){this.D.fill(0);this.hi=0;this.ha.array.fill(0);this.hdirty=1;for(const a of[this.cp,this.cl,this.hl])for(const o of a)o.l=0;for(const w of this.wl)w.b=w.r=null;for(const r of this.re){r.t=9;r.z=r.rig=null}for(const f of this.fl)f.t=9;this.ej.length=0;this.heat=0}}
const kindOf=K=>K.fan?'shotgun':'';
// Which shop has its shutter down is decided by a scramble in the wall's shader, and no two chips round it off alike. So the chip that draws the
// walls is asked once, at the start, for its answers: across, the building's number; up, the bay. Red the shutter, green the door's side, blue the piers
function shops(R){const t=new T.WebGLRenderTarget(256,32,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter}),m=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:NOISE+'\nvoid main(){float sd=floor(gl_FragCoord.x);vec2 id=vec2(floor(gl_FragCoord.y),0.);vec2 h=fh(id+vec2(sd*5.3,sd*2.7)+.5),h2=fh(id.yx+vec2(sd*1.9,4.)+.5),b0=fh(vec2(sd*1.3,sd*.7)+2.5);gl_FragColor=vec4(h.x,h2.y,b0.x,1.);}'}),q=new FullScreenQuad(m),a=new Uint8Array(256*32*4),o=R.getRenderTarget();
 try{R.setRenderTarget(t);q.render(R);R.readRenderTargetPixels(t,0,0,256,32,a)}catch(e){console.warn('shop table',e)}R.setRenderTarget(o);t.dispose();m.dispose();q.dispose();return a}
