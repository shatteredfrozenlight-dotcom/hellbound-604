// The force a sword throws. Each swing in the chain sends its own: two flying crescents, a rising wave, a ring, and for the finisher
// a blade of pure aura that splits the street. Everything is made once and reused, so nothing is built in the middle of a fight.
import * as T from 'three';
const N=`float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}`;
const mat=body=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:T.AdditiveBlending,toneMapped:false,uniforms:{uC:{value:new T.Color()},uK:{value:0},uF:{value:0},uT:{value:0},uS:{value:0}},
 vertexShader:'attribute vec3 a;varying vec3 v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform vec3 uC;uniform float uK,uF,uT,uS;${N}\nvoid main(){vec3 c;${body}gl_FragColor=vec4(c*uK,1.);}`});
const geo=(P,A,I)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('a',new T.Float32BufferAttribute(A,3));g.setIndex(I);return g};
// a strip of quads: f(u) gives the two edges, k tells the shader which part it is drawing
const strip=(o,n,f,k)=>{const b=o.P.length/3;for(let i=0;i<=n;i++){const u=i/n,[p,q]=f(u);o.P.push(...p,...q);o.A.push(u,0,k,u,1,k);if(i<n){const j=b+i*2;o.I.push(j,j+1,j+2,j+1,j+3,j+2)}}return o};
const O=()=>({P:[],A:[],I:[]}),done=o=>geo(o.P,o.A,o.I);
// crescent: a thin sheet swept back from the cutting edge, crossed by an upright one so it reads from behind as well
const crescent=()=>{const o=O(),R=1.7,at=(u,r,y)=>{const a=(u*2-1)*1.2;return[Math.sin(a)*r,y,-Math.cos(a)*r+R*.7]},t=u=>1-(u*2-1)**2;strip(o,40,u=>[at(u,R*(1-.46*t(u)),0),at(u,R,0)],0);strip(o,40,u=>[at(u,R*.99,-.34*t(u)),at(u,R*.99,.34*t(u))],1);return done(o)};
const ring=()=>{const o=O(),at=(u,r,y)=>[Math.cos(u*6.2832)*r,y,Math.sin(u*6.2832)*r];strip(o,64,u=>[at(u,1,0),at(u,1.05,1)],0);strip(o,64,u=>[at(u,.45,.03),at(u,1,.03)],1);return done(o)};
const sword=()=>{const o=O(),L=6.4,w=u=>.40*(u>.84?(1-u)/.16:.8+.2*u)+.004,c=Math.SQRT1_2;for(const s of[1,-1])strip(o,24,u=>{const k=w(u);return[[-k*c,u*L,-k*c*s],[k*c,u*L,k*c*s]]},s>0?0:.3);strip(o,6,u=>[[(u*2-1)*.95,.12,0],[(u*2-1)*.95,.34,0]],1);return done(o)};
const crack=()=>{const o=O();strip(o,1,u=>[[-2,0,-u*11],[2,0,-u*11]],0);return done(o)};
const M={
 crescent:`float q_=v.x*2.-1.,t=max(0.,1.-q_*q_),s=n(vec2(v.x*7.+uS,v.y*20.))*.6+n(vec2(v.x*22.,v.y*46.+uS))*.4;
  if(v.z<.5){float w=v.y;c=uC*(smoothstep(.25,.9,s+w*.35)*w*w*.95+smoothstep(.72,1.,w)*.7)+vec3(1.5,1.9,2.2)*smoothstep(.93,1.,w);}
  else{float d=min(1.,abs(v.y*2.-1.));c=uC*pow(1.-d+1e-4,1.7)*(.45+.9*s)+vec3(1.6,2.,2.3)*smoothstep(.20,0.,d);}c*=smoothstep(0.,.45,t);`,
 ring:`float s=n(vec2(v.x*60.,v.y*3.-uT*5.+uS))*.6+n(vec2(v.x*150.,v.y*7.-uT*9.))*.4;
  if(v.z<.5){float y=v.y;c=uC*smoothstep(y*.85,y*.85+.35,s)*(1.-y)*1.5+vec3(1.4,1.8,2.1)*smoothstep(.10,0.,y);}else{c=uC*(v.y*v.y*v.y*.75*(.35+s)+smoothstep(.93,1.,v.y)*.6);}`,
 sword:`float d=abs(v.y*2.-1.),u=v.x;float s=n(vec2(v.y*9.,u*9.-uT*7.))*.6+n(vec2(v.y*24.,u*20.-uT*12.))*.4;
  if(v.z<.5){float dis=smoothstep(uF*1.35-.25,uF*1.35,n(vec2(v.y*5.,u*14.+uS))*.7+.3*(1.-u));c=(uC*(.18+.85*s*s)+uC*1.3*smoothstep(.70,.97,d)+vec3(1.5,1.9,2.2)*(smoothstep(.16,0.,d)*.85+smoothstep(.92,1.,d)*.6))*smoothstep(0.,.10,u)*dis+uC*1.6*(1.-dis)*dis*4.;if(v.z>.1)c*=.35;}
  else{float g=abs(u*2.-1.);c=(uC*.8+vec3(1.,1.3,1.5)*smoothstep(.5,0.,d))*smoothstep(1.,.7,g)*(1.-uF);}`,
 crack:`float x=(v.y*2.-1.)*2.,z=v.x*11.;float path=(n(vec2(z*1.1,uS))-.5)*1.1*smoothstep(0.,1.5,z),d=abs(x-path);float w=.13*(1.-v.x*.7);
  float br=smoothstep(.06,0.,abs(n(vec2(x*1.7+uS,z*1.5))-.5))*smoothstep(1.7*(1.-.5*v.x),.1,d),core=smoothstep(w,w*.15,d),gl=exp(-d*3.2);
  float on=smoothstep(uF*1.15,uF*1.15-.10,v.x)*smoothstep(1.,.72,v.x+(.2*n(vec2(x*3.,z))));c=(vec3(1.6,2.,2.3)*core+uC*(br*1.1+gl*.55*(.5+n(vec2(x*4.,z*3.-uT*2.)))))*on;`};
export class Force{constructor(scene){this.a=[];this.all=[];for(const[k,g,n]of[['crescent',crescent(),6],['ring',ring(),3],['sword',sword(),2],['crack',crack(),2]])for(let i=0;i<n;i++){const m=new T.Mesh(g,mat(M[k]));m.visible=false;m.frustumCulled=false;m.renderOrder=42;const h=new T.Group();h.rotation.order=m.rotation.order='YXZ';h.add(m);scene.add(h);this.all.push({k,h,m,u:m.material.uniforms,t:9,d:0})}}
 // take the one that has been idle longest
 get(k,c,d){const o=this.all.filter(q=>q.k==k).sort((a,b)=>b.t-b.d-(a.t-a.d))[0];o.t=0;o.d=d;o.u.uC.value.set(c);o.u.uS.value=Math.random()*50;o.u.uK.value=0;o.u.uF.value=0;o.m.visible=true;o.m.rotation.set(0,0,0);o.m.position.set(0,0,0);o.h.rotation.set(0,0,0);o.h.scale.setScalar(1);if(!this.a.includes(o))this.a.push(o);return o}
 wave(x,y,z,yaw,tilt,size,range,c,k=1){const o=this.get('crescent',c,.42);Object.assign(o,{x,y,z,yaw,size,range,pow:k});o.h.rotation.set(0,yaw,tilt)}
 ring(x,y,z,R,c,k=1){const o=this.get('ring',c,.5);Object.assign(o,{R,pow:k});o.h.position.set(x,y,z)}
 blade(who,dur,hit,c){const o=this.get('sword',c,dur);Object.assign(o,{who,hit,pow:who()[4]||1})}
 crack(x,y,z,yaw,slope,c){const o=this.get('crack',c,1.7);o.h.position.set(x,y,z);o.h.rotation.set(slope,yaw,0)}
 update(dt){this.a=this.a.filter(o=>{o.t+=dt;const u=o.t/o.d;o.u.uT.value+=dt;if(u>=1){o.m.visible=false;return false}const K=o.u.uK;
  if(o.k=='crescent'){const g=1-(1-u)**2,d=.5+o.range*g,f=o.size*(.75+.45*g);o.h.position.set(o.x-Math.sin(o.yaw)*d,o.y,o.z-Math.cos(o.yaw)*d);o.h.scale.setScalar(f);K.value=o.pow*Math.min(1,u*9)*(1-u)**.8}
  else if(o.k=='ring'){const g=1-(1-u)**2.4;o.h.scale.set(.3+o.R*g,1.25*(1-.5*u),.3+o.R*g);K.value=o.pow*(1-u)**1.2}
  else if(o.k=='sword'){const w=o.who(),h=o.hit,a=Math.min(1,u/h),s=a*a*a*a;o.h.position.set(w[0],w[1],w[2]);o.h.rotation.set(-(-.75+2.36*s),w[3],0);o.m.scale.setScalar(.35+.65*Math.min(1,a*1.7));K.value=o.pow*Math.min(1,a*2.2)*(u<h?1:(1-(u-h)/(1-h))**.7);o.u.uF.value=u<h?0:(u-h)/(1-h)}
  else{o.u.uF.value=Math.min(1.1,o.t/.16);K.value=(1-u)**1.3*1.15}
  return true})}}
