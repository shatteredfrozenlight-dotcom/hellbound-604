// Everything here is the same stuff as the spirit bear: mist in the colour of his aura, light running through it in veins, and edges that
// fray and drift away instead of ending in a line.
// The force a sword throws. Each swing in the chain sends its own: two flying crescents, a rising wave, a ring, and for the finisher
// a blade of pure aura that splits the street. Everything is made once and reused, so nothing is built in the middle of a fight.
import * as T from 'three';
const N=`float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}`;
// mist: x how thick it is here, y how close to one of the veins. sec: the second colour that swims in it, as in northern lights
export const SPIRIT=N+`float fb(vec2 p){return n(p)*.56+n(p*2.1+7.3)*.29+n(p*4.5+3.1)*.15;}
 vec2 spirit(vec2 p,float t){vec2 w=vec2(n(p*1.2+vec2(t*.8,-t*.5)),n(p*1.2+vec2(4.7-t*.4,t*.7)));float f=fb(p*1.35+w*1.7+vec2(t*.5,-t*.25)),e=abs(n(p*1.55+w*2.1+9.4)-.5);return vec2(f,smoothstep(.060,.0,e)*.75+smoothstep(.016,.0,e)*.6);}
 vec3 sec(vec3 c){return mix(c,c.brg,.42);}`;
const mat=body=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:T.AdditiveBlending,toneMapped:false,uniforms:{uC:{value:new T.Color()},uK:{value:0},uF:{value:0},uT:{value:0},uS:{value:0}},
 vertexShader:'attribute vec3 a;varying vec3 v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform vec3 uC;uniform float uK,uF,uT,uS;${SPIRIT}\nvoid main(){vec3 c;${body}gl_FragColor=vec4(c*uK,1.);}`});
const geo=(P,A,I)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('a',new T.Float32BufferAttribute(A,3));g.setIndex(I);return g};
// a strip of quads: f(u) gives the two edges, k tells the shader which part it is drawing
const strip=(o,n,f,k)=>{const b=o.P.length/3;for(let i=0;i<=n;i++){const u=i/n,[p,q]=f(u);o.P.push(...p,...q);o.A.push(u,0,k,u,1,k);if(i<n){const j=b+i*2;o.I.push(j,j+1,j+2,j+1,j+3,j+2)}}return o};
const O=()=>({P:[],A:[],I:[]}),done=o=>geo(o.P,o.A,o.I);
// crescent: a thin sheet swept back from the cutting edge, crossed by an upright one so it reads from behind as well
const crescent=()=>{const o=O(),R=1.7,at=(u,r,y)=>{const a=(u*2-1)*1.2;return[Math.sin(a)*r,y,-Math.cos(a)*r+R*.7]},t=u=>1-(u*2-1)**2;strip(o,40,u=>[at(u,R*(1-.46*t(u)),0),at(u,R,0)],0);for(const[r,h,l]of[[.99,.62,1],[.80,.46,.72],[.62,.30,.5]])strip(o,40,u=>[at(u,R*r,-.20*t(u)),at(u,R*(r-.10),h*t(u))],l);return done(o)};
const ring=()=>{const o=O(),at=(u,r,y)=>[Math.cos(u*6.2832)*r,y,Math.sin(u*6.2832)*r];strip(o,64,u=>[at(u,1,0),at(u,1.05,1)],0);strip(o,64,u=>[at(u,.45,.03),at(u,1,.03)],1);return done(o)};
const sword=()=>{const o=O(),L=6.4,w=u=>.40*(u>.84?(1-u)/.16:.8+.2*u)+.004,c=Math.SQRT1_2;for(const s of[1,-1])strip(o,24,u=>{const k=w(u);return[[-k*c,u*L,-k*c*s],[k*c,u*L,k*c*s]]},s>0?0:.3);strip(o,6,u=>[[(u*2-1)*.95,.12,0],[(u*2-1)*.95,.34,0]],1);return done(o)};
const crack=()=>{const o=O();strip(o,1,u=>[[-2,0,-u*11],[2,0,-u*11]],0);return done(o)};
const M={
 crescent:`float q_=v.x*2.-1.,t=max(0.,1.-q_*q_),en=smoothstep(0.,.55,t);
  if(v.z<.1){vec2 m=spirit(vec2(v.x*4.2+uS,v.y*1.5-uT*1.4),uT*1.6);float w=v.y,d=smoothstep(.0,.75,w+(m.x-.5)*.7)*smoothstep(1.,.80,w+(m.x-.5)*.18);c=mix(sec(uC),uC,m.x*1.2)*d*(.12+.75*m.x*m.x)+(uC*1.1+.25)*m.y*d*.55;}
  else{vec2 m=spirit(vec2(v.x*4.6+uS+v.z*3.,v.y*1.3-uT*2.6),uT*1.6);float y=v.y,d=smoothstep(0.,.28,y)*smoothstep(y*.80-.10,y*.80+.30,m.x);c=(mix(uC,sec(uC),y)*d*(.25+1.15*m.x)*(1.2-y)+(uC*1.2+.30)*m.y*d*.85+(uC*.7+.35)*exp(-pow((y-.27)*9.,2.))*(.35+.65*m.x)*.55)*v.z;}
  c*=en*1.15;`,
 ring:`float y=v.y;if(v.z<.5){vec2 m=spirit(vec2(cos(v.x*6.2832),sin(v.x*6.2832))*4.6+vec2(uS,y*1.4-uT*2.8),uT*1.5);float d=smoothstep(0.,.10,y)*smoothstep(y*.85-.08,y*.85+.28,m.x);c=mix(uC,sec(uC),y)*d*(.3+1.1*m.x)*(1.1-y)+(uC*1.2+.3)*m.y*d*(1.-y)*.9;}
  else{vec2 m=spirit(vec2(cos(v.x*6.2832),sin(v.x*6.2832))*(2.+y*2.6)+uS,uT*1.5);float d=y*y*smoothstep(1.,.86,y+(m.x-.5)*.16);c=uC*d*(.10+.75*m.x*m.x)+(uC*1.1+.25)*m.y*d*.7;}`,
 sword:`float d=abs(v.y*2.-1.),u=v.x;vec2 m=spirit(vec2(v.y*1.9+uS,u*6.5-uT*3.2),uT*1.6);
  if(v.z<.5){float dis=smoothstep(uF*1.35-.35,uF*1.35,m.x*.75+.3*(1.-u)),fr=smoothstep(1.,.62+.3*m.x,d);c=(mix(sec(uC),uC,m.x*1.3)*fr*(.22+1.05*m.x*m.x)+(uC*1.2+.35)*m.y*fr*.95+(uC*.8+.55)*exp(-d*d*26.)*(.45+.55*m.x))*smoothstep(0.,.14,u)*dis+uC*1.5*(1.-dis)*dis*4.;if(v.z>.1)c*=.35;}
  else{float g=abs(u*2.-1.);c=(uC*.8+.4*smoothstep(.6,0.,d))*smoothstep(1.,.35,g)*smoothstep(1.,.3,d)*(.4+m.x)*(1.-uF);}`,
 crack:`float x=(v.y*2.-1.)*2.,z=v.x*11.;float path=(n(vec2(z*1.1,uS))-.5)*1.1*smoothstep(0.,1.5,z),d=abs(x-path);vec2 m=spirit(vec2(x*1.1+uS,z*.55-uT*.8),uT*1.3);float w=.15*(1.-v.x*.7);
  float br=smoothstep(.07,0.,abs(n(vec2(x*1.7+uS,z*1.5))-.5))*smoothstep(1.7*(1.-.5*v.x),.1,d),core=smoothstep(w,w*.1,d),gl=exp(-d*2.6);
  float on=smoothstep(uF*1.15,uF*1.15-.10,v.x)*smoothstep(1.,.72,v.x+(.2*n(vec2(x*3.,z))));c=((uC*.9+.6)*core*(.6+.6*m.x)+uC*br*.8+mix(sec(uC),uC,m.x)*gl*(.25+.9*m.x)+(uC+.25)*m.y*gl*.8)*on;`};
export class Force{constructor(scene){this.a=[];this.all=[];for(const[k,g,n]of[['crescent',crescent(),6],['ring',ring(),5],['sword',sword(),2],['crack',crack(),7]])for(let i=0;i<n;i++){const m=new T.Mesh(g,mat(M[k]));m.visible=false;m.frustumCulled=false;m.renderOrder=42;const h=new T.Group();h.rotation.order=m.rotation.order='YXZ';h.add(m);scene.add(h);this.all.push({k,h,m,u:m.material.uniforms,t:9,d:0})}}
 // take the one that has been idle longest
 get(k,c,d){const o=this.all.filter(q=>q.k==k).sort((a,b)=>b.t-b.d-(a.t-a.d))[0];o.t=0;o.d=d;o.u.uC.value.set(c);o.u.uS.value=Math.random()*50;o.u.uK.value=0;o.u.uF.value=0;o.m.visible=true;o.m.rotation.set(0,0,0);o.m.position.set(0,0,0);o.h.rotation.set(0,0,0);o.h.scale.setScalar(1);if(!this.a.includes(o))this.a.push(o);return o}
 wave(x,y,z,yaw,tilt,size,range,c,k=1){const o=this.get('crescent',c,.42);Object.assign(o,{x,y,z,yaw,size,range,pow:k});o.h.rotation.set(0,yaw,tilt)}
 ring(x,y,z,R,c,k=1){const o=this.get('ring',c,.5);Object.assign(o,{R,pow:k});o.h.position.set(x,y,z)}
 blade(who,dur,hit,c){const o=this.get('sword',c,dur);Object.assign(o,{who,hit,pow:who()[4]||1})}
 // the same, narrower: a claw's furrow, or the line a dash leaves
 gouge(x,y,z,yaw,w,c){const o=this.get('crack',c,1.5);o.h.position.set(x,y,z);o.h.rotation.set(0,yaw,0);o.h.scale.set(w,1,.82)}
 crack(x,y,z,yaw,slope,c){const o=this.get('crack',c,1.7);o.h.position.set(x,y,z);o.h.rotation.set(slope,yaw,0)}
 update(dt){this.a=this.a.filter(o=>{o.t+=dt;const u=o.t/o.d;o.u.uT.value+=dt;if(u>=1){o.m.visible=false;return false}const K=o.u.uK;
  if(o.k=='crescent'){const g=1-(1-u)**2,d=.5+o.range*g,f=o.size*(.75+.45*g);o.h.position.set(o.x-Math.sin(o.yaw)*d,o.y,o.z-Math.cos(o.yaw)*d);o.h.scale.setScalar(f);K.value=o.pow*Math.min(1,u*9)*(1-u)**.8}
  else if(o.k=='ring'){const g=1-(1-u)**2.4;o.h.scale.set(.3+o.R*g,1.25*(1-.5*u),.3+o.R*g);K.value=o.pow*(1-u)**1.2}
  else if(o.k=='sword'){const w=o.who(),h=o.hit,a=Math.min(1,u/h),s=a*a*a*a;o.h.position.set(w[0],w[1],w[2]);o.h.rotation.set(-(-.75+2.36*s),w[3],0);o.m.scale.setScalar(.35+.65*Math.min(1,a*1.7));K.value=o.pow*Math.min(1,a*2.2)*(u<h?1:(1-(u-h)/(1-h))**.7);o.u.uF.value=u<h?0:(u-h)/(1-h)}
  else{o.u.uF.value=Math.min(1.1,o.t/.16);K.value=(1-u)**1.3*1.15}
  return true})}}
// Motes: what is left of the light, hanging in the air and turning slowly as it rises. They twinkle, and a slow phone draws no more of them
export class Motes{constructor(scene,N=260){this.N=N;this.i=0;this.p=Array(N).fill(null);const g=this.g=new T.BufferGeometry();this.P=new Float32Array(N*3).fill(-99);this.D=new Float32Array(N*2);this.C=new Float32Array(N*3);g.setAttribute('position',new T.BufferAttribute(this.P,3));g.setAttribute('d',new T.BufferAttribute(this.D,2));g.setAttribute('c',new T.BufferAttribute(this.C,3));this.u={uH:{value:400}};
  const m=this.m=new T.Points(g,new T.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,vertexShader:'attribute vec2 d;attribute vec3 c;varying vec3 k;varying float s;uniform float uH;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;s=clamp(d.x*uH/max(.4,-p.z),0.,26.);gl_PointSize=s;k=c*d.y;}',
   fragmentShader:'varying vec3 k;varying float s;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float st=exp(-abs(q.x)*9.)*exp(-abs(q.y)*2.6)+exp(-abs(q.y)*9.)*exp(-abs(q.x)*2.6);gl_FragColor=vec4((k*exp(-r*5.)+(k*.7+.3*dot(k,vec3(.33)))*st)*(1.-r),1.);}'}));m.frustumCulled=false;m.renderOrder=43;m.visible=false;scene.add(m);this.c=new T.Color();this.n=0}
 add(x,y,z,c,n=1,spread=.2,vx=0,vy=0,vz=0){this.c.set(c);const r=()=>Math.random()-.5;for(let i=0;i<n;i++){this.i=(this.i+1)%this.N;const l=.55+Math.random()*.85;this.p[this.i]={x:x+r()*spread,y:y+r()*spread,z:z+r()*spread,vx:vx+r()*.9,vy:vy+.15+Math.random()*.5,vz:vz+r()*.9,l,m:l,s:.018+.030*Math.random()**2,f:Math.random()*6.3,r:this.c.r,g:this.c.g,b:this.c.b}}}
 update(dt,h){if(h)this.u.uH.value=h;let n=0;const e=Math.exp(-dt*2.6);for(let i=0;i<this.N;i++){const q=this.p[i];if(!q)continue;q.l-=dt;if(q.l<=0){this.p[i]=null;this.P[i*3+1]=-99;this.D[i*2]=0;continue}n++;q.f+=dt*5;q.vx=q.vx*e+Math.cos(q.f)*dt*1.5;q.vz=q.vz*e+Math.sin(q.f)*dt*1.5;q.vy=q.vy*e+dt*.9;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;const a=q.l/q.m,k=Math.min(1,(1-a)*8)*Math.min(1,a*2.2)*(.65+.35*Math.sin(q.f*4.1));this.P.set([q.x,q.y,q.z],i*3);this.D[i*2]=q.s*(.6+.4*a);this.D[i*2+1]=k*1.9;this.C.set([q.r,q.g,q.b],i*3)}
  this.m.visible=n>0||this.n>0;if(n||this.n)for(const k in this.g.attributes)this.g.attributes[k].needsUpdate=true;this.n=n}}
