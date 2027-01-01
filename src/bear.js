// The spirit bear: a sculpted animal (tools/bear.py) with real fur, lit from inside. The coat is grown in layers. Every layer is the
// same skin pushed a little further out, and only the parts where a hair passes through are drawn. One draw for each limb.
import * as T from 'three';
import B from './bear.json';
import {FINE} from './gfx.js';
import {DAWN} from './world.js';
const bin=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)},LAY={low:5,med:8,high:12},G={};
// every animal's parts by name; wolf.js adds its own to both lists
export const PARTS={...B};
// Which way round each limb the coat is combed: how often the picture of it goes round, how long one length of it is, and the line it is wrapped about
export const COMB={body:[2,3.6,p=>[p[0],p[2]-.25,-p[1]]],head:[1,1.9,p=>[p[0],p[1]-.08,p[2]]],jaw:[1,1.7,p=>[p[0],p[1]+.1,p[2]]]},LIMB=(s,k)=>[1,2.3,p=>{const t=Math.max(0,Math.min(1,-p[1]/1.1));return[p[0]-(k?0:s*(.05+.25*t)),p[2]-(k?-.30*t:-.38*t),-p[1]]}];
for(const[n,s]of[['L',-1],['R',1]]){COMB['arm'+n]=LIMB(s,0);COMB['fore'+n]=LIMB(s,1)}
export function limb(k,q){const key=k+q;if(G[key])return G[key];const f=PARTS[k],n=f.n,g=new T.InstancedBufferGeometry(),p=bin(f.p,Int16Array),P=[],N=[...bin(f.nr,Int8Array)],a=bin(f.a,Uint8Array),K=[],D=[],U=[],I=[...bin(f.i,Uint16Array)];for(let i=0;i<n*3;i++)P.push(p[i]/32767*f.ext);
 const[rep,len,ax]=COMB[k];for(let i=0;i<n;i++){K.push(a[i*5]/255,a[i*5+1]/255);for(let c=0;c<3;c++)D.push((a[i*5+2+c]-128)/127);const o=ax([P[i*3],P[i*3+1],P[i*3+2]]);U.push((Math.atan2(o[0],o[1])/6.28318+.5)*rep,o[2]/len)}
 // where the comb meets itself, those corners are doubled, so the coat has no seam
 const twin=new Map();for(let t=0;t<I.length;t+=3){const u=[0,1,2].map(c=>U[I[t+c]*2]);if(Math.max(...u)-Math.min(...u)>rep/2)for(let c=0;c<3;c++)if(u[c]<rep/2){const v=I[t+c];let w=twin.get(v);if(w==null){w=P.length/3;twin.set(v,w);for(let i=0;i<3;i++){P.push(P[v*3+i]);N.push(N[v*3+i]);D.push(D[v*3+i])}K.push(K[v*2],K[v*2+1]);U.push(U[v*2]+rep,U[v*2+1])}I[t+c]=w}}
 const at=(n,A,s,nm)=>g.setAttribute(n,new T.BufferAttribute(A,s,nm));at('position',new Float32Array(P),3);at('normal',new Int8Array(N),3,true);at('kl',new Float32Array(K),2);at('fd',new Float32Array(D),3);at('fu',new Float32Array(U),2);g.setIndex(new T.BufferAttribute(new Uint16Array(I),1));
 const L=LAY[q]||LAY.med,H=q=='high'?2:1,s=new Float32Array(L+H);for(let i=0;i<L;i++)s[i]=i/(L-1);s[L]=1.35;if(H>1)s[L+1]=1.8;g.setAttribute('sh',new T.InstancedBufferAttribute(s,1));g.instanceCount=L+H;return G[key]=g}
// The coat, drawn once: locks of long hair that overlap like shingles, each one spread at the root and gathered to a point. Red is how far a hair
// stands out, green how pale its lock is. Being a picture, it blurs away with distance instead of turning to static
let FUR;function furTex(){if(FUR)return FUR;const W=512,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');let s=77;const r=()=>(s=s*16807%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*r();g.fillStyle='rgb(26,110,0)';g.fillRect(0,0,W,H);
 const Q=[],nx=26,ny=13;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)Q.push([(i+(j%2)*.5+rr(-.35,.35))*W/nx,(j+rr(-.45,.45))*H/ny]);Q.sort((a,b)=>b[1]-a[1]);
 for(const[x0,y0]of Q){const w=W/nx*rr(.75,1.25),l=H/ny*rr(1.8,3.6),bend=rr(-15,15),tone=rr(50,215)|0,S=[];for(let k=0;k<15;k++){const t=k/14*2-1;S.push([t+rr(-.1,.1),rr(.50,1.05)*(1-.22*t*t),rr(-.34,.20),rr(.55,1.5),rr(.12,.62),rr(-5,5)])}S.sort((a,b)=>Math.abs(b[0])-Math.abs(a[0]));
  for(const ox of[-W,0,W])for(const oy of[-H,0,H]){const X=x0+ox,Y=y0+oy;if(X<-w*2||X>W+w*2||Y>H+4||Y+l<-4)continue;for(const[t,ll,n,lw,sp,wv]of S){const e=Y+l*ll,gr=g.createLinearGradient(0,Y,0,e),h=Math.max(0,1-.42*Math.abs(t)+n),q=v=>Math.min(255,v*h)|0;gr.addColorStop(0,`rgba(${q(70)},${tone},0,0)`);gr.addColorStop(.25,`rgba(${q(105)},${tone},0,.9)`);gr.addColorStop(.8,`rgba(${q(215)},${tone},0,1)`);gr.addColorStop(1,`rgba(${q(250)},${tone},0,.75)`);g.strokeStyle=gr;g.lineWidth=lw;g.beginPath();g.moveTo(X+t*w*.62,Y);g.quadraticCurveTo(X+t*w*.75+bend*.2+wv,Y+l*.55,X+bend+t*w*sp,e);g.stroke()}}}
 FUR=new T.CanvasTexture(c);FUR.wrapS=FUR.wrapT=T.RepeatWrapping;FUR.anisotropy=4;FUR.colorSpace=T.NoColorSpace;return FUR}
const NOISE=`float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
 float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+1.),f.x),f.y),f.z);}`;
// ash: 0 the white bear in his cold light, 1 the grey wolf in a green one
export const spirit=(aura,ash=0)=>new T.ShaderMaterial({transparent:true,uniforms:{uAsh:{value:ash},uO:{value:0},uRise:{value:1},uT:{value:0},uC:{value:new T.Color(aura)},uR:{value:0},uM:{value:0},uFur:{value:furTex()},uFine:FINE,uDawn:DAWN},
 vertexShader:`attribute vec2 kl,fu;attribute vec3 fd;attribute float sh;uniform float uT,uR;varying vec3 bp,wn,wv;varying vec2 vu;varying float hh,vk,vl,wy;
 void main(){vu=fu;hh=sh;vk=kl.x;vl=kl.y;bp=position;float L=kl.y*.46,h=min(sh,1.);vec3 d=normalize(normal*(1.10-h*.70)+fd*(.20+h*1.15));
  vec3 p=position+(sh>1.?normalize(normal)*min(L,.24)*(.75+(sh-1.)*.55):d*L*h);vec4 w=modelMatrix*vec4(p,1.);
  // a wind of its own, and a shiver when it roars
  float s=h*h*L;w.xyz+=s*vec3(sin(uT*2.1+w.y*1.7+w.x)*.34,sin(uT*1.7+w.x*2.)*.16,cos(uT*1.9+w.y*1.3)*.34)+s*uR*.22*sin(uT*47.+position.yzx*19.);
  wy=w.y;wn=normalize(mat3(modelMatrix)*normal);wv=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform float uO,uRise,uT,uFine,uDawn,uM,uAsh;uniform vec3 uC;uniform sampler2D uFur;varying vec3 bp,wn,wv;varying vec2 vu;varying float hh,vk,vl,wy;${NOISE}
 void main(){bool fur=vk<=.1;if(!fur&&hh>0.)discard;// only the skin itself has a nose, teeth and eyes: the coat over it stops where they begin
  // most of a layer is the gap between hairs: find that out first, before any of the expensive work
  vec4 F=texture2D(uFur,vu);float hs=F.r;if(fur&&uFine>1.5)hs*=.58+.80*texture2D(uFur,vu*vec2(3.,1.)+.37).r;
  if(fur&&hh>0.&&hh<=1.05&&(vl<.02||hs<hh*.93))discard;
  vec3 n=normalize(wn),v=normalize(wv);if(!gl_FrontFacing&&vk>.1)n=-n;float nv=clamp(dot(n,v),0.,1.),fr=pow(1.-nv,2.2);
  float edge=1.;if(uRise<1.){edge=uRise*7.4-wy+n3(bp*3.)*1.1-.5;if(edge<0.)discard;}
  // light runs through him in veins, deep in the coat
  float e1=abs(n3(bp*1.5+vec3(0.,-uT*.8,uT*.3))-.5),vein=smoothstep(.060,.0,e1);vein*=vein;
  vec3 c,L=vec3(-.42,.77,.47);float a=1.;
  if(vk>.9){c=mix(uC*1.8+vec3(1.2,1.6,1.8),vec3(2.1,1.35,.30),uAsh);}
  else if(vk>.4){float l=max(0.,dot(n,L)),s=pow(max(0.,dot(reflect(-v,n),L)),20.);c=mix(vec3(.20,.34,.52),vec3(.92,.98,1.02),l*.7+n.y*.15+.15)+fr*uC*.6+s*.7;}
  else if(vk>.1){float l=max(0.,dot(reflect(-v,n),L));c=vec3(.004,.010,.028)+uC*(.012+.10*fr)+pow(l,24.)*.45;}
  else if(hh>1.05){// the halo: only threads of light, thinning as they leave the body
   float k=vein*smoothstep(1.9,1.,hh)*F.r;a=k*.42*(.4+fr);if(a<.02)discard;c=uC*1.5+vec3(.35,.45,.5);}
  else{
   // each lock against the ones round it: the dark between them, the pale tips
   float bl=texture2D(uFur,vu,3.).r,rel=clamp((F.r-bl)*2.2,-1.,1.),sf=smoothstep(.02,.14,vl),d=mix(.62+rel*.30,clamp(hh*.85+hs*.35,0.,1.),sf);
   vec3 nn=normalize(n+vec3(0.,.18,0.)+rel*.35*L);float key=dot(nn,normalize(L+v*.75)),lit=smoothstep(-.45,1.,key),sky=nn.y*.5+.5;
   vec3 dark=vec3(.006,.018,.060)+uC*.022,pale=mix(vec3(.60,.72,.86),vec3(.92,.96,1.0),F.g)*mix(vec3(1.),uC*1.2+.15,.12);
   // a wolf is grey: a dark saddle, pale under the throat and down the legs
   if(uAsh>.5){dark=vec3(.012,.017,.012)+uC*.018;pale=mix(vec3(.30,.31,.29),vec3(.74,.75,.70),F.g)*mix(1.12,.42,smoothstep(-.10,.85,n.y+(F.g-.5)*.5));}
   c=mix(dark,pale*(.035+1.05*lit*lit+.10*sky),d*d*(1.6-.6*d));
   c+=uC*(vein*max(.95-1.15*d,.04)+.05*(1.-d))*(.6+.4*sin(uT*1.7+bp.y*2.));      // and it shows between the locks
   c+=(uC*.75+.10)*pow(1.-nv,4.)*(.15+1.*d);                                  // a cold edge all round, so he stands off any background
   c*=1.+.35*uDawn;}
  if(uRise<1.)c+=(uC*1.1+.25)*smoothstep(.40,0.,edge);
  // the feet are still mist
  if(wy<1.4+uM*1.4)a*=smoothstep(-.1+uM,1.3+uM*1.35,wy+.5*n3(bp*2.+uT*.4));gl_FragColor=vec4(c,a*uO);
  #include <colorspace_fragment>
 }`});
export function bear(aura,q='med'){const mat=spirit(aura);
 const part=k=>{const m=new T.Mesh(limb(k,q),mat);m.frustumCulled=false;m.renderOrder=30;return m},grp=(x,y,z,...c)=>{const g=new T.Group();g.position.set(x,y,z);g.add(...c);return g};
 const root=new T.Group(),jaw=grp(0,-.2,-.12,part('jaw')),head=grp(0,4.72,-.72,part('head'),jaw),arm=s=>{const f=grp(s*.3,-1.15,-.4,part(s<0?'foreL':'foreR')),a=grp(s*1.45,3.35,-.15,part(s<0?'armL':'armR'),f);return{a,f}},L=arm(-1),R=arm(1),body=grp(0,0,0,part('body'),head,L.a,R.a);head.scale.setScalar(1.28);root.add(body);
 let lt=null,rs=0,rr=0;const LAG=[[body,13],[head,9],[L.a,17],[R.a,17],[L.f,11],[R.f,11]].map(([g,k])=>({g,k,x:0,y:0,z:0,on:0}));
 return{root,mat,set(o){const u=mat.uniforms,r=o.roar||0;u.uO.value=o.op;u.uRise.value=o.rise??1;u.uT.value=o.t;u.uR.value=r;mat.depthWrite=o.op>.35;root.visible=o.op>.01;const b=Math.sin(o.t*1.3);jaw.rotation.x=-r*.92-.10-.04*Math.sin(o.t*31)*r;head.rotation.set(r*.10+b*.03,(o.turn||0)+.10*Math.sin(o.t*2.3)*r,r*.05*Math.sin(o.t*40));body.rotation.x=-.12-r*.08+b*.015;body.rotation.y=0;
  L.a.rotation.set(.5+r*.45+b*.05,0,-.3-r*.25);R.a.rotation.set(.65+r*.5-b*.05,0,.3+r*.25);L.f.rotation.set(.7,0,0);R.f.rotation.set(.7,0,0);if(o.lunge)body.rotation.x-=.45*o.lunge;
  // it breathes from the chest, rears before it roars, and throws the weight of its shoulders into it
  const dt=lt==null?1:Math.max(0,Math.min(.1,o.t-lt));if(lt==null||o.t<lt||o.op<=.01)for(const q of LAG)q.on=0;lt=o.t;rr+=(r-rs)*Math.min(1,dt*20);rs=r;rr*=Math.exp(-dt*4);const g=Math.sin(o.t*1.3-.6),w=Math.sin(o.t*.7);
  body.rotation.x+=.05*r-.22*Math.max(0,rr);body.rotation.z=.025*w+.03*r*Math.sin(o.t*5.3);body.rotation.y=.05*w;body.position.y=.05*b;body.scale.set(1+.012*g,1+.008*g,1+.022*g+.03*r);head.rotation.x+=.22*Math.max(0,rr)-.05*r;head.rotation.y+=.13*Math.sin(o.t*.55);head.rotation.z+=.05*w;L.a.rotation.x+=.05*g;R.a.rotation.x+=.05*g;L.a.rotation.z-=.04*g+.05*r*Math.sin(o.t*5.3);R.a.rotation.z+=.04*g-.05*r*Math.sin(o.t*5.3);L.f.rotation.x+=.30*r+.05*w;R.f.rotation.x+=.30*r-.05*w;
  // the small one gallops: front paws together, reaching and gathering, back rounding under it
  if(o.run>0){const p=o.ph,q=o.run,c=Math.cos(p),s=Math.sin(p);L.a.rotation.x+=q*(.55+.95*c);R.a.rotation.x+=q*(.45+.95*Math.cos(p-.45));L.f.rotation.x+=q*(.35-.55*s);R.f.rotation.x+=q*(.35-.55*Math.sin(p-.45));body.rotation.x-=q*.16*s;body.rotation.z+=q*.05*c;head.rotation.x+=q*(.30+.13*s)}
  // the swipe winds up behind the shoulder, whips across the body, and the chest follows it round
  if(o.claw!=null){const q=o.claw,e=o.left?-1:1,A=o.left?L:R,w=q<.25?q/.25:1,s=q<.25?0:1-(1-(q-.25)/.75)**3;A.a.rotation.set(2.2+.7*w-s*2.9,-e*.75*s,e*(.9+.35*w-s*1.95));A.f.rotation.set(.15+.55*(1-w)+.35*s,0,-e*.35*s);body.rotation.y=e*(.30*w-.75*s);body.rotation.z-=e*(.10*w-.22*s);head.rotation.y-=e*(.2*w-.4*s);const O_=o.left?R:L;O_.a.rotation.z+=e*-.25*s;O_.a.rotation.x-=.3*s}
  // nothing that heavy starts or stops at once: each part arrives a little after the one that carries it
  for(const q of LAG){const e=q.g.rotation,k=q.on?1-Math.exp(-dt*q.k*(o.claw!=null?2.6:1)):1;q.on=1;q.x+=(e.x-q.x)*k;q.y+=(e.y-q.y)*k;q.z+=(e.z-q.z)*k;e.set(q.x,q.y,q.z)}}}}
