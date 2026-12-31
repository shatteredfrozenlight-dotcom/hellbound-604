// What cold is made of. One picture, drawn once at the start, holds four things that ice needs; the street, the crystals, the frozen dead and the
// breath in the air all read from it. Red: hoarfrost, feathers that branch as they grow. Green: cracks inside ice, a bright line with a pale
// veil hanging off one side. Blue: cloud. Alpha: grains that glitter.
import * as T from 'three';
import {FINE} from './gfx.js';
const S=512;let tex=null;
function draw(f){const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,S,S);g.lineCap='round';f(g);return g.getImageData(0,0,S,S).data}
export function frostTex(){if(tex)return tex;let s=4242;const r=()=>(s=s*16807%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*r();
 // draw a line, and again on the far side wherever it leaves the picture, so the picture repeats without a join
 const seg=(g,x,y,X,Y)=>{const x0=Math.min(x,X),x1=Math.max(x,X),y0=Math.min(y,Y),y1=Math.max(y,Y);for(const i of[-S,0,S]){if(x1+i<-4||x0+i>S+4)continue;for(const j of[-S,0,S]){if(y1+j<-4||y0+j>S+4)continue;g.moveTo(x+i,y+j);g.lineTo(X+i,Y+j)}}};
 const fern=(g,x,y,a,l,lv,k)=>{const n=lv?Math.max(3,l/9|0):l/7|0,st=l/n;let bend=rr(-.05,.05);for(let i=0;i<n;i++){const t=i/n,X=x+Math.cos(a)*st,Y=y+Math.sin(a)*st;g.strokeStyle=`rgba(255,255,255,${(k*(1-.75*t)).toFixed(3)})`;g.lineWidth=(lv==0?2.3:lv==1?1.25:.8)*(1-.6*t);g.beginPath();seg(g,x,y,X,Y);g.stroke();x=X;y=Y;a+=bend;if(lv<2&&i)for(const e of[-1,1])if(r()<.93)fern(g,x,y,a+e*rr(.85,1.12),l*(lv?.24:.34)*(1-t*.85)*rr(.7,1.15),lv+1,k*.8*(1-.5*t))}};
 const R=draw(g=>{g.globalCompositeOperation='lighten';for(let i=0;i<34;i++)fern(g,rr(0,S),rr(0,S),rr(0,6.283),rr(70,215),0,rr(.65,1))});
 const G=draw(g=>{g.globalCompositeOperation='lighter';for(let i=0;i<17;i++){let x=rr(0,S),y=rr(0,S),a=rr(0,6.283);const n=rr(4,9)|0,P=[[x,y]];for(let j=0;j<n;j++){a+=rr(-.42,.42);const l=rr(16,44);x+=Math.cos(a)*l;y+=Math.sin(a)*l;P.push([x,y])}const sd=r()<.5?1:-1,w=rr(14,46)|0;
   for(let o=w;o>0;o-=1.5){g.strokeStyle=`rgba(255,255,255,${(.085*(1-o/w)**1.6).toFixed(4)})`;g.lineWidth=2.2;g.beginPath();for(let j=1;j<=n;j++){const u=Math.sin(j/n*3.14),v=Math.sin((j-1)/n*3.14);seg(g,P[j-1][0]-Math.sin(a)*o*sd*v,P[j-1][1]+Math.cos(a)*o*sd*v,P[j][0]-Math.sin(a)*o*sd*u,P[j][1]+Math.cos(a)*o*sd*u)}g.stroke()}
   g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1.1;g.beginPath();for(let j=1;j<=n;j++)seg(g,...P[j-1],...P[j]);g.stroke()}
  for(let i=0;i<46;i++){let x=rr(0,S),y=rr(0,S);const n=rr(2,7)|0;for(let j=0;j<n;j++){g.fillStyle=`rgba(255,255,255,${rr(.2,.7).toFixed(2)})`;g.beginPath();g.arc(x%S,y%S,rr(.6,2.1),0,7);g.fill();y+=rr(5,11);x+=rr(-1,1)}}});
 // cloud: random grids, each finer and fainter, blown up smooth; the outer cells wrap round
 const B=draw(g=>{let k=.5;for(const n of[4,8,16,32,64]){const m=n+2,c=document.createElement('canvas');c.width=c.height=m;const q=c.getContext('2d'),d=q.createImageData(m,m),v=Array.from({length:n*n},r);for(let y=0;y<m;y++)for(let x=0;x<m;x++){const h=v[((y+n-1)%n)*n+(x+n-1)%n]*255;d.data.set([h,h,h,255],(y*m+x)*4)}q.putImageData(d,0,0);g.globalCompositeOperation='lighter';g.globalAlpha=k;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(c,-S/n,-S/n,S+2*S/n,S+2*S/n);k*=.5}g.globalAlpha=1});
 const D=new Uint8Array(S*S*4);for(let i=0;i<S*S;i++){D[i*4]=R[i*4];D[i*4+1]=G[i*4];D[i*4+2]=B[i*4];D[i*4+3]=r()*255}
 tex=new T.DataTexture(D,S,S);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=2;tex.colorSpace=T.NoColorSpace;tex.needsUpdate=true;return tex}
// 1 while the one you play belongs to the earth: what freezes is bound in bark and roots instead
export const WOOD={value:0};
export const FT={get value(){return frostTex()}};
// What was on the screen a moment ago, for looking through ice on Best. The picture is smoothed there, so last frame's finished copy can be read
// while the next one is drawn. Where it is not (Balanced, Fast, or Best stepping down) a plain black dot stands in and uSeeK is 0
const none=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);none.needsUpdate=true;
export const SEE={uSee:{value:none},uSeeD:{value:none},uSeeR:{value:new T.Vector2(1,1)},uSeeK:{value:0},uSeeDK:{value:0},uSeeN:{value:new T.Vector2(.08,6500)}};
let held=null;const letGo=()=>{SEE.uSee.value=SEE.uSeeD.value=none;SEE.uSeeK.value=SEE.uSeeDK.value=0;held=null};
export function look(X){const t=X.grade?.uniforms.tDiffuse.value,q=t?.renderTarget;if(!q||FINE.value<2||!(q.samples>0)){if(held)letGo();return}
 if(held!=q){letGo();held=q;q.addEventListener('dispose',letGo);SEE.uSee.value=t}SEE.uSeeK.value=1;SEE.uSeeR.value.set(1/q.width,1/q.height);const d=q.depthTexture&&q.resolveDepthBuffer&&X.lux?.k>.9;SEE.uSeeD.value=d?q.depthTexture:none;SEE.uSeeDK.value=d?1:0;SEE.uSeeN.value.set(X.cam.near,X.cam.far)}
// Breath: soft cold vapour. It rolls out, thins, catches a little of the aura, and melts into the ground and past the lens instead of being cut by them
export class Mist{constructor(scene,gy,N=150){this.N=N;this.gy=gy;this.p=[];this.free=[];for(let i=0;i<N;i++)this.free.push({});const g=this.g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,1,3,2]);this.A=new Float32Array(N*4);this.B=new Float32Array(N*4);this.C=new Float32Array(N*4);for(const[k,a]of[['a',this.A],['b',this.B],['c',this.C]]){const q=new T.InstancedBufferAttribute(a,4);q.setUsage(T.DynamicDrawUsage);g.setAttribute(k,q)}g.instanceCount=0;
  this.m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{...SEE,uF:FT,uDay:{value:0}},
   vertexShader:`attribute vec4 a,b,c;varying vec2 v;varying vec4 k;varying vec3 h;varying float z;void main(){v=position.xy;k=c;vec4 p=viewMatrix*vec4(a.xyz,1.);float s=sin(b.x),q=cos(b.x);p.xy+=mat2(q,s,-s,q)*position.xy*a.w;vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);h=vec3(a.y+dot((p.xyz-(viewMatrix*vec4(a.xyz,1.)).xyz),up)-b.y,b.z,a.w);z=-p.z;k.a*=smoothstep(.35,1.9+a.w*.5,z);gl_Position=k.a<.004?vec4(2.,2.,2.,1.):projectionMatrix*p;}`,
   fragmentShader:`precision highp sampler2D;varying vec2 v;varying vec4 k;varying vec3 h;varying float z;uniform sampler2D uF,uSeeD;uniform vec2 uSeeR,uSeeN;uniform float uSeeDK,uDay;
   void main(){float d=length(v);if(d>1.)discard;vec2 q=v*.16+h.y;float n=texture2D(uF,q).b,m=texture2D(uF,q*2.3+n*.10+h.y*.7).b;float e=smoothstep(1.,.1,d)*smoothstep(.34,.78,n*.55+m*.45+.30*(1.-d)-.10);
    e*=smoothstep(-.02,.28+.30*h.z,h.x);if(uSeeDK>.5){float w=uSeeN.x*uSeeN.y/(uSeeN.y-texture2D(uSeeD,gl_FragCoord.xy*uSeeR).r*(uSeeN.y-uSeeN.x));e*=smoothstep(0.,.35+.45*h.z,w-z);}
    float A=e*k.a;if(A<.004)discard;A=min(.92,A*1.75);vec3 c=k.rgb*(.65+.85*m)*(1.+.45*uDay);gl_FragColor=vec4(c*A,A*.72);}`}));this.m.frustumCulled=false;this.m.renderOrder=40;this.m.visible=false;scene.add(this.m);this.col=new T.Color()}
 get cap(){return FINE.value>1?this.N:FINE.value>0?40:18}
 // n puffs around a place, in the colour c, s metres across; they drift with vx vy vz, and live l seconds
 puff(x,y,z,c,n=1,spread=.5,s=.7,l=1.6,a=.5,vx=0,vy=.25,vz=0){const cap=this.cap;if(cap<150)n=Math.ceil(n*(cap>30?.5:.2));this.col.set(c);const R=()=>Math.random()-.5;for(let i=0;i<n&&this.p.length<cap;i++){const q=this.free.pop();if(!q)return;const X=x+R()*2*spread,Z=z+R()*2*spread;q.x=X;q.z=Z;q.y=y+R()*spread*.6;q.g=this.gy(X,Z);q.vx=vx+R()*.5;q.vy=vy*(.6+Math.random()*.8);q.vz=vz+R()*.5;q.s=s*(.7+Math.random()*.6);q.l=q.m=l*(.7+Math.random()*.6);q.r=Math.random()*6.28;q.w=R()*.7;q.k=Math.random();q.a=a;q.R=.20+this.col.r*.42;q.G=.27+this.col.g*.40;q.B=.36+this.col.b*.36;this.p.push(q)}}
 // the same from every side of a circle, running outward
 roll(x,y,z,c,r,n,out=3,s=.9,l=1.5,a=.5){for(let i=0;i<n;i++){const u=(i+Math.random()*.7)/n*6.2832,C=Math.cos(u),S=Math.sin(u);this.puff(x+C*r,y,z+S*r,c,1,.15,s,l,a,C*out,.15,S*out)}}
 update(dt,day=0){const P=this.p,e=Math.exp(-dt*2.1);for(let i=P.length;i--;){const q=P[i];if((q.l-=dt)<=0){P[i]=P[P.length-1];P.pop();this.free.push(q)}}const n=P.length;for(let i=0;i<n;i++){const q=P[i];q.vx*=e;q.vz*=e;q.vy*=.5+.5*e;q.x+=q.vx*dt;q.y=Math.max(q.g+.05,q.y+q.vy*dt);q.z+=q.vz*dt;q.r+=q.w*dt;const u=1-q.l/q.m,j=i*4;this.A[j]=q.x;this.A[j+1]=q.y;this.A[j+2]=q.z;this.A[j+3]=q.s*(.45+1.05*Math.sqrt(u));this.B[j]=q.r;this.B[j+1]=q.g;this.B[j+2]=q.k;this.C[j]=q.R;this.C[j+1]=q.G;this.C[j+2]=q.B;this.C[j+3]=q.a*Math.min(1,u*9)*Math.pow(1-u,1.35)}
  this.m.visible=n>0;this.g.instanceCount=n;if(n){this.m.material.uniforms.uDay.value=day;for(const k of['a','b','c']){const t=this.g.attributes[k];t.clearUpdateRanges();t.addUpdateRange(0,n*4);t.needsUpdate=true}}}}
