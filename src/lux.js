// What Best adds to the light. One half-size pass reads the depth of the finished picture and works out, for every spot:
// how boxed in it is (corners, under cars, at people's feet), what every lamp and fire on the street throws on it and whether someone
// stands in the way, and how much of that light the wet air in between catches. A second pass smooths it without crossing edges, and the
// grade in gfx.js lays it over the picture. Balanced and Fast never run any of it, nor pay for keeping the depth.
import * as T from 'three';
import * as W3 from './world.js';
import {NOISE} from './noise.js';
import {power,ROLL} from './storm.js';
export const NL=14;// most lights at once
const VS='varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// shared by the passes and the grade: metres from the eye, and the same squeezed into eight bits
export const DEPTH=`uniform highp sampler2D tDp;uniform vec4 uJ;uniform vec2 uJo;float Zm(vec2 p){return uJ.z*uJ.w/(uJ.w-texture(tDp,p).r*(uJ.w-uJ.z));}float Zl(float z){return clamp(log2(z*12.5)*.0769,0.,1.);}`;
const LIGHT=`precision highp sampler2DShadow;varying vec2 v;${DEPTH}
 layout(location=0) out vec4 oL;layout(location=1) out vec4 oA;
 uniform vec2 uPx;uniform vec4 uP[${NL}],uC[${NL}];uniform int uN,uNs,uAo;uniform vec3 uUp,uMo,uMc;uniform float uAir,uFd;uniform mat4 uSm,uW;uniform float uWet;uniform highp sampler2DShadow tS;uniform float uSh;
 ${NOISE}
 vec3 at(vec2 p){float z=Zm(p);return vec3((p*2.-1.+uJo)*uJ.xy*z,-z);}
 vec2 to(vec3 p){return (p.xy/(-p.z*uJ.xy)-uJo)*.5+.5;}
 // walk across the picture from a spot towards a light, and see whether something in front of it is in the way
 float way(vec3 P,vec3 L,float len,int n,float j,float th){float o=0.,k=1./float(n);for(int i=0;i<n;i++){float t=(float(i)+j)*k;t*=t;vec3 q=P+L*len*t;if(q.z>-.1)break;vec2 s=to(q);if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)break;float d=-q.z-Zm(s);if(d>.012-q.z*.004&&d<th+t*.25){o=1.-t*.55;break;}}return 1.-o;}
 // this half-size spot falls exactly on the border of four full-size ones: settle on one, or rounding picks a different one row by row and stripes the ground
 vec2 vc;
 void main(){vc=(floor(v/uPx-.25)+.5)*uPx;float z=Zm(vc);vec3 P=vec3((vc*2.-1.+uJo)*uJ.xy*z,-z);float len=length(P);vec3 D=P/len;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float ao=1.;vec3 lit=vec3(0.),shine=vec3(0.);
  if(z<140.){
   // which way the surface faces, from the nearer neighbour on each side so edges stay clean
   vec3 a=at(vc+vec2(uPx.x,0.))-P,b=P-at(vc-vec2(uPx.x,0.)),c=at(vc+vec2(0.,uPx.y))-P,d=P-at(vc-vec2(0.,uPx.y));vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
   float fade=exp(-z*uFd);
   // ---- corners
   if(z<70.){const float R=1.15;float rs=min(R/(z*uJ.y)*.5,.30),s=0.,n=float(uAo),w=j*6.2832;vec2 as=vec2(uJ.y/uJ.x,1.)*rs;for(int i=0;i<uAo;i++){float r=(float(i)+.5+j*.5)/n;w+=2.39996;vec3 q=at(vc+vec2(cos(w),sin(w))*as*r)-P;float qq=dot(q,q),f=max(1.-qq/(R*R),0.);s+=f*f*max(dot(q,N)-.015-z*.0012,0.)/(qq*.9+.02)*(.35+r);}
    ao=1.-clamp(s*2.3/n,0.,1.);ao*=mix(1.,ao,.4);
    // feet, tyres and railings: the last hand's breadth that the shadow map is too coarse for
    if(uNs>0&&z<26.)ao*=mix(1.,mix(1.,way(P+N*.012,uMo,.55,6,j,.30),.42*smoothstep(-.1,.3,dot(N,uMo))),smoothstep(26.,14.,z));
    ao=mix(ao,1.,smoothstep(40.,70.,z)*.7);ao=mix(1.,ao,fade);}
   // the lamps below do the lighting here, so the light from nowhere in particular steps back
   ao*=1.-.10*fade;
   // ---- lamps and fires. Flat wet ground also mirrors each of them, in a long streak where it is damp and a sharp one in a puddle
   float gl=uWet*smoothstep(.93,.985,dot(N,uUp))*smoothstep(60.,40.,z),ro=1.;if(gl>.01){vec2 w=(uW*vec4(P,1.)).xz;float p=smoothstep(.44,.6,fn(w*.17)*.55+fn(w*.61)*.3+fn(w*2.7)*.15);ro=mix(34.,420.,p);gl*=mix(.30,1.,p)*(.45+1.1*fn(w*5.3))*(.12+.88*pow(1.-max(dot(N,-D),0.),3.));}
   for(int i=0;i<${NL};i++){if(i>=uN)break;vec4 p=uP[i],k=uC[i];if(k.a<0.)continue;vec3 L=p.xyz-P;float q=dot(L,L),r2=p.w*p.w;if(q>r2)continue;float l=sqrt(q);L/=l;float g=1.-q/r2,e=g*g/(1.+q*.055)*max(dot(N,L)*.8+.2,0.);if(k.a>.5)e*=smoothstep(.22,.72,dot(L,uUp));if(e<.002)continue;
    if(i<uNs)e*=way(P+N*(.02+z*.002),L,min(l,3.4),9,j,.45);lit+=k.rgb*e;if(gl>.01)shine+=k.rgb*e*pow(max(dot(uUp,normalize(L-D)),0.),ro)*(ro+8.)*.055;}
   lit*=fade;shine*=gl*fade;}
  // ---- light caught in the air between here and there
  vec3 air=vec3(0.);float le=min(len,160.);
  for(int i=0;i<${NL};i++){if(i>=uN)break;vec4 p=uP[i],k=uC[i];float b=dot(p.xyz,D),h2=max(dot(p.xyz,p.xyz)-b*b,0.),r2=p.w*p.w;if(h2>r2)continue;float h=sqrt(h2+.06),g=1.-h2/r2;float s=(atan((le-b)/h)+atan(b/h))/h;if(k.a>.5){vec3 q=D*clamp(b,0.,le)-p.xyz;s*=.22+.78*smoothstep(.1,.8,-dot(q,uUp)/(length(q)+.05));}air+=k.rgb*max(s,0.)*g*g*g/(1.+h*.35);}
  air*=uAir*.0062;
  // moonlight and lightning, cut into shafts by whatever stands in it
  if(uSh>.0){float m=0.,S=min(len,30.);for(int i=0;i<7;i++){float t=(float(i)+j)/7.;vec4 q=uSm*vec4(D*S*t,1.);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.){m+=1.;continue;}m+=texture(tS,vec3(q.xy,q.z-.002));}air+=uMc*uSh*m/7.*(1.-exp(-S*.05));}
  air+=min(shine,vec3(2.2));oL=vec4(sqrt(lit*.125),ao);oA=vec4(sqrt(air*.25),Zl(z));}`;
const SMOOTH=`varying vec2 v;layout(location=0) out vec4 oL;layout(location=1) out vec4 oA;uniform sampler2D tL,tA;uniform vec2 uH;
 void main(){vec4 a=texture(tA,v),l=texture(tL,v)*1.5,s=vec4(a.rgb*1.5,0.);float w=1.5,wa=1.5;
  for(int i=0;i<8;i++){vec2 o=(i<4?vec2(i%2*2-1,i/2*2-1)*1.5:vec2(i<6?(i-4)*2-1:0,i<6?0:(i-6)*2-1)*2.5)*uH;vec4 q=texture(tA,v+o);float k=max(1.-max(abs(q.a-a.a)-.006,0.)*80.,0.);l+=texture(tL,v+o)*k;w+=k;s.rgb+=q.rgb;wa+=1.;}
  oL=l/w;oA=vec4(s.rgb/wa,a.a);}`;
export function makeLux({cam,moon,flash,ice,green,scene,rain}){
 const V4=()=>Array.from({length:NL},()=>new T.Vector4()),m3=o=>new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,depthTest:false,depthWrite:false,toneMapped:false,...o});
 const uJ={value:new T.Vector4()},tDp={value:null},uJo={value:new T.Vector2()},u={tDp,uJ,uJo,uPx:{value:new T.Vector2()},uP:{value:V4()},uC:{value:V4()},uN:{value:0},uNs:{value:2},uAo:{value:10},uUp:{value:new T.Vector3()},uMo:{value:new T.Vector3()},uMc:{value:new T.Color()},uAir:{value:0},uFd:{value:.01},uSm:{value:new T.Matrix4()},tS:{value:null},uSh:{value:0},uW:{value:cam.matrixWorld},uWet:{value:0}};
 const light=m3({uniforms:u,fragmentShader:LIGHT}),smooth=m3({uniforms:{tL:{value:null},tA:{value:null},uH:{value:new T.Vector2()}},fragmentShader:SMOOTH});
 const mk=()=>new T.WebGLRenderTarget(4,4,{count:2,depthBuffer:false});let A,B;
 // candidates near you, refreshed now and then; the best of them, every frame, without making garbage
 const near=[],tmp=new T.Vector3(),fw=new T.Vector3(),C={lamp:[1.0,.70,.42],globe:[1.0,.80,.56],fire:[.74,.27,.075]},tmpC=new T.Color(),ca=[0,0,0],sc=new Float32Array(NL+1),id=new Int16Array(NL+1),glows=[];let cx=1e9,cz=0,age=0;
 // every lamp there is, once: where its bulb hangs, not where its pole stands. Market stalls list a lamp with no post of its own
 let all=null;const gather=()=>{all=[];const seen=new Set();for(const k in W3.L.items)for(const i of W3.L.items[k])if(i.t=='lamp'||i.t=='globe'){const g=i.t=='globe';all.push(g?[i[0],3.4,i[2],0,11,C.globe,i]:[i[0]-Math.sin(i[3])*1.6*i[4],5.75,i[2]-Math.cos(i[3])*1.6*i[4],0,15,C.lamp,i]);seen.add(Math.round(i[0]/4)+'|'+Math.round(i[2]/4))}const none={};for(const[x,z]of W3.lamps){let on=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(seen.has(Math.round(x/4)+a+'|'+(Math.round(z/4)+b)))on=1;if(!on)all.push([x,4.4,z,0,11,C.lamp,none])}W3.LAN.forEach(([x,z],i)=>all.push([x,4.9,z,0,9,[0,0,0],none,i]))};
 const collect=()=>{if(!all)gather();near.length=0;cx=cam.position.x;cz=cam.position.z;const R=75;for(const q of all)if(Math.hypot(q[0]-cx,q[2]-cz)<R)near.push(q);for(const f of W3.fires)if(f[3]>.02&&Math.hypot(f[0]-cx,f[2]-cz)<R)near.push([f[0],f[1]+1.35,f[2],f[3],13+f[3]*3,C.fire,f])};
 const L={light,smooth,tDp,uJ,k:0,want:0,q:2,glows,near,get A(){return A},get B(){return B},
  size(w,h){A??=mk();B??=mk();const a=Math.max(4,Math.ceil(w/2)),b=Math.max(4,Math.ceil(h/2));A.setSize(a,b);B.setSize(a,b);u.uPx.value.set(1/w,1/h);smooth.uniforms.uH.value.set(1/a,1/b)},
  // a passing light: on Best it falls on the street and hangs in the fog. Free to call at any level
  glow(x,y,z,col,k=1,r=9,s=.35){if(!L.want||glows.length>7)return;glows.push({x,y,z,c:tmpC.set(col).toArray(),k,r,t:0,s})},
  // fill in the lights for this frame. dt in seconds, t the game clock
  aim(dt,t){const p=cam.position,e=cam.matrixWorld.elements;fw.set(-e[8],0,-e[10]).normalize();if(++age>30||Math.hypot(p.x-cx,p.z-cz)>6){age=0;collect()}
   const n=L.q>1?NL-4:5,ax=p.x+fw.x*13,az=p.z+fw.z*13;for(let i=0;i<=n;i++){sc[i]=1e9;id[i]=-1}
   for(let i=0;i<near.length;i++){const q=near[i];if(q[6].dead||q[5]==C.fire&&q[6][3]<.02)continue;const d=Math.hypot(q[0]-ax,q[2]-az)-(q[3]?5:0);if(d>=sc[n])continue;let j=n;while(j>0&&sc[j-1]>d){sc[j]=sc[j-1];id[j]=id[j-1];j--}sc[j]=d;id[j]=i}
   let k=0;const V=cam.matrixWorldInverse,put=(x,y,z,r,c,I,ty)=>{if(k>=NL||I<.004)return;tmp.set(x,y,z).applyMatrix4(V);u.uP.value[k].set(tmp.x,tmp.y,tmp.z,r);u.uC.value[k++].set(c[0]*I,c[1]*I,c[2]*I,ty)};
   const lim=Math.min(sc[n],70);for(let i=0;i<n;i++){if(id[i]<0)break;const q=near[id[i]],f=Math.min(1,Math.max(0,(lim-sc[i])/10));if(q[3])put(q[0],q[1],q[2],q[4],q[5],f*7*Math.min(q[3],2)*(.82+.13*Math.sin(t*11+q[0])+.09*Math.sin(t*23+q[2])),0);else if(q[7]!=null){const a=W3.L.lan[0].instanceColor.array,j=q[7]*3;ca[0]=a[j];ca[1]=a[j+1];ca[2]=a[j+2];put(q[0],q[1],q[2],q[4],ca,f*7,1)}else put(q[0],q[1],q[2],q[4],q[5],f*13*power(q[0],q[2])*(1-W3.DAWN.value),1)}
   for(let i=glows.length;i--;){const g=glows[i];if((g.t+=dt)>g.s){glows.splice(i,1);continue}const f=1-g.t/g.s;put(g.x,g.y,g.z,g.r,g.c,g.k*f*f*3,0)}
   // these three already light what they touch; here they only show in the air
   for(const l of[flash,ice,green])if(l.intensity>1.5){l.color.toArray(ca);put(l.position.x,l.position.y,l.position.z,l.distance*.7,ca,l==ice?Math.min(l.intensity*.034,2.6):Math.min(l.intensity*.06,5),-1)}
   u.uN.value=k;u.uNs.value=L.q>1?2:0;u.uAo.value=L.q>1?10:6;
   const pr=cam.projectionMatrix.elements;uJ.value.set(1/pr[0],1/pr[5],cam.near,cam.far);uJo.value.set(pr[8],pr[9]);u.uUp.value.set(0,1,0).transformDirection(V);u.uMo.value.subVectors(moon.position,moon.target.position).normalize().transformDirection(V);
   const wet=rain.mesh.visible?rain.u.uAmt.value:0,bank=ROLL[0]*4,den=scene.fog.density;u.uFd.value=den*1.6;u.uWet.value=W3.DAWN.value>.5||rain.u.uSn.value?0:.45+.55*wet;u.uAir.value=.55+wet*.5+Math.min(1,Math.max(0,den/.0027-1))*.5+bank*3.4;
   const m=moon.shadow,on=moon.castShadow&&m.map?.depthTexture&&L.q>1;u.tS.value=on?m.map.depthTexture:null;u.uSh.value=on?(.010+.012*wet+.055*Math.min(bank,1))*moon.intensity*(1-W3.DAWN.value*.6):0;u.uMc.value.copy(moon.color);if(on)u.uSm.value.multiplyMatrices(m.matrix,cam.matrixWorld)}};
 return L}
// the grade as Best sees it: `base` is the colour work every level shares, so the levels never drift apart in tone
export const gradeBest=(base,share)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{...share,tL:{value:null},tA:{value:null},tDp:{value:null},uJ:{value:new T.Vector4()},uK:{value:1},uH:{value:new T.Vector2()},uFo:{value:new T.Vector2(3,0)},uAs:{value:1}},vertexShader:VS,fragmentShader:base
 .replace('/*HEAD*/',`uniform sampler2D tL,tA;uniform float uK,uAs;uniform vec2 uH,uFo;${DEPTH}
 float coc(vec2 p){float z=Zm(p);return clamp(abs(1./z-1./uFo.x)*uFo.x*1.25-.10,0.,1.)*(z<uFo.x?.75:1.);}`)
 .replace('/*LIGHT*/',`
 // out of focus: only while uFo.y is up, in the moments that belong to the camera
 if(uFo.y>.01){float c0=coc(v)*uFo.y,w=1.;vec3 s=t;float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;for(int i=0;i<22;i++){a+=2.39996;float r=sqrt((float(i)+.5)/22.)*.015;vec2 p=v+vec2(cos(a),sin(a)*uAs)*r;float cp=min(coc(p)*uFo.y,c0*1.6),k=smoothstep(r-.003,r+.001,cp*.015)*smoothstep(.0,.15,cp);vec3 q=texture2D(tDiffuse,p).rgb;q=min(q,vec3(6.));s+=q*k;w+=k;}t=s/w;}
 {float z=Zm(v),d=Zl(z);vec4 l=texture2D(tL,v),a=texture2D(tA,v);
  // half-size light laid over a full-size edge: take only the neighbours at the same distance
  if(abs(a.a-d)>.010){vec4 sl=vec4(0.);vec3 sa=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 p=v+vec2(i%2*2-1,i/2*2-1)*uH*.75;vec4 q=texture2D(tA,p);float k=max(1.-abs(q.a-d)*30.,.002);k*=k;sl+=texture2D(tL,p)*k;sa+=q.rgb*k;w+=k;}l=sl/w;a.rgb=mix(sa/w,a.rgb,.5);}
  float m=max(t.r,max(t.g,t.b));t*=1.-.16*uK*(1.-smoothstep(0.,.22,m));t*=mix(1.,l.a,uK*(1.-smoothstep(.7,2.4,m)));t+=(l.rgb*l.rgb*8.)*(t+.016)*uK*(1.-smoothstep(1.,3.,m));t=max(mix(vec3(dot(t,vec3(.3,.59,.11))),t,1.+.16*uK),0.);t+=a.rgb*a.rgb*4.*uK;}`)});
