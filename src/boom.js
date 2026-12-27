// What an explosion looks like: flash, fireball, shock ring, wreckage, smoke that hangs about and a burnt patch on the road. Also the flames,
// water and sparks that breaking things leave behind. Puffs are one draw, marks on the ground another, flying metal a third; the graphics
// chip moves the first two by itself, so a puff costs the game nothing after the frame it appears in.
import * as T from 'three';
import {Ribbon} from './storm.js';
const {sin,cos,max,min,hypot,floor,PI}=Math,R=Math.random,rr=(a,b)=>a+R()*(b-a);
// billows: each is a heap of round lumps, stored as its slope (rg), how thick it is (b) and where it burns hottest (a). Four to a sheet
function billows(){const S=128,N=S*2,D=new Uint8Array(N*N*4),H=new Float32Array(S*S),nx=new Float32Array(S*S),ny=new Float32Array(S*S),g=Array.from({length:18*18},()=>R()),no=(x,y)=>{const i=floor(x),j=floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const q=(a,b)=>g[((a%18+18)%18)*18+((b%18+18)%18)];return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v};
 for(let k=0;k<4;k++){H.fill(-1);nx.fill(0);ny.fill(0);for(let n=0;n<300;n++){const a=R()*6.283,d=Math.sqrt(R())*(n<40?.60:.76),r=(n<40?rr(.16,.32):rr(.045,.12))*(1.15-d*.6),cx=cos(a)*d,cy=sin(a)*d,z=(1-d*d)*(n<40?.55*rr(.7,1.1):rr(.55,.80));const x0=max(0,floor((cx-r+1)*S/2)),x1=min(S-1,floor((cx+r+1)*S/2)),y0=max(0,floor((cy-r+1)*S/2)),y1=min(S-1,floor((cy+r+1)*S/2));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const u=(x/S*2-1-cx)/r,v=(y/S*2-1-cy)/r,q=1-u*u-v*v;if(q<=0)continue;const h=z+Math.sqrt(q)*r,i=y*S+x;if(h>H[i]){H[i]=h;nx[i]=u;ny[i]=v}}}
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x,o=((k>>1)*S+y)*N*4+((k&1)*S+x)*4,u=x/S*2-1,v=y/S*2-1,d=hypot(u,v),f=no(x*.09+k*5,y*.09)*.5+no(x*.21,y*.21+k*7)*.3+no(x*.45+3,y*.45)*.2,h=max(0,H[i]);D[o]=127+nx[i]*(H[i]<0?0:74)+(f-.5)*90;D[o+1]=127+ny[i]*(H[i]<0?0:74)+(no(x*.13+9,y*.13)-.5)*90;D[o+2]=255*min(1,max(0,h*1.15*(.72+.56*f))*min(1,max(0,(.97-d)*5)));D[o+3]=255*min(1,max(0,f*1.25-.12))}}
 const t=new T.DataTexture(D,N,N);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
const quads=(n,at,geo)=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(geo,3));g.setIndex([0,1,2,1,3,2]);const A={};for(const k of at){const a=A[k]=new T.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a)}g.instanceCount=n;return[g,A]};
const GN='float h2(vec2 p){p=fract(p*vec2(.3183,.3679)+vec2(.11,.17));p+=dot(p,p.yx+19.19);return fract(p.x*p.y*95.43);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}';
export const FIRE=0,FLASH=1,FLAME=2,SHELL=3,JET=4,SMOKE=5,GLOW=6;
export const SCORCH=0,RING=1,WATER=2,LIVE=3,EMBER=4,GLASS=5;
export class Boom{
 constructor(c){this.c=c;const S=c.scene;this.t=0;this.N=c.low?90:170;this.G=c.low?26:46;this.D=c.low?48:110;this.i=0;this.gi=0;
  const u=this.u={uT:{value:0},uW:{value:new T.Vector2(.9,.4)},tP:{value:billows()},uL:{value:new T.Vector3(.34,.30,.32)}};
  {const[g,A]=quads(this.N,['a','b','c'],[-1,-1,0,1,-1,0,-1,1,0,1,1,0]);this.A=A;for(let i=0;i<this.N;i++)A.b.array[i*4+3]=.001;
  // a: where, when. b: which way, how long. c: size at first and at last, kind, seed
  this.puff=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:2,vertexShader:`attribute vec4 a,b,c;uniform float uT;uniform vec2 uW;varying vec2 v,at;varying vec4 k;varying float wy,nz;varying vec2 up;
   void main(){float t=uT-a.w,w=t/b.w,y0=a.y;gl_Position=vec4(2.,2.,2.,1.);if(t<0.||w>=1.)return;float ty=c.z,s=mix(c.x,c.y,1.-pow(1.-w,ty<.5?3.2:2.));vec3 p=a.xyz;float dr=ty<.5?3.4:1.5;p+=b.xyz*(1.-exp(-dr*t))/dr;if(ty<.5||ty>4.5&&ty<5.5){p.y+=ty<.5?.55*t+.10*t*t:.35*t;p.xz+=uW*min(t*t*.10,t*.9);}
    vec2 q=position.xy;float g=c.w*6.283+t*(fract(c.w*7.)-.5)*(ty<.5?.55:.2);up=vec2(sin(g),cos(g));v=q;at=vec2(floor(fract(c.w*3.7)*2.),floor(fract(c.w*9.1)*2.));k=vec4(ty,w,t,c.w);
    if(ty>1.5&&ty<2.5||ty>3.5&&ty<4.5){vec3 r=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);r/=max(length(r),.001);float hh=ty<3.?2.1:c.y,ww=ty<3.?1.05:c.y*.42,f=ty<3.?smoothstep(0.,.05,w)*smoothstep(1.,.8,w):min(1.,t*2.2)*smoothstep(1.,.86,w);float S=ty<3.?c.x:1.;p+=r*q.x*S*ww+vec3(uW.x*.05,1.,uW.y*.05)*(q.y*.5+.5)*S*hh*f;vec4 m=viewMatrix*vec4(p,1.);nz=-m.z;wy=9.;gl_Position=projectionMatrix*m;return;}
    vec2 o=vec2(q.x*cos(g)-q.y*sin(g),q.x*sin(g)+q.y*cos(g));if(ty>.5&&ty<1.5||ty>2.5&&ty<3.5||ty>5.5)o=q;vec4 m=viewMatrix*vec4(p,1.);m.xy+=o*s;if(ty>.5&&ty<1.5)m.z+=min(1.5,-m.z*.3);nz=-m.z;wy=p.y+dot(o*s,vec2(viewMatrix[1][0],viewMatrix[1][1]))-y0*0.;gl_Position=projectionMatrix*m;}`,
   fragmentShader:`uniform float uT;uniform sampler2D tP;uniform vec3 uL;varying vec2 v,at;varying vec4 k;varying float wy,nz;varying vec2 up;${GN}
   vec3 hot(float h){return vec3(1.9,.34,.03)*smoothstep(.0,.6,h)+vec3(1.0,.80,.10)*smoothstep(.5,1.15,h)+vec3(.5,.9,.9)*smoothstep(1.1,1.6,h);}
   void main(){float ty=k.x,w=k.y,d=length(v),fd=smoothstep(.25,1.5,nz);
    if(ty<.5||ty>4.5&&ty<5.5){if(d>.99)discard;vec4 p=texture2D(tP,(at+v*.44+.5)*.5);vec2 wq=vec2(p.a-.5,p.g-.5)*(ty<.5?.16:.26);p=texture2D(tP,(at+clamp(v*.47+wq*(1.-d),-.49,.49)+.5)*.5);vec2 n=p.rg*2.-1.;n=vec2(n.x*up.y-n.y*up.x,n.x*up.x+n.y*up.y);float th=p.b,er=ty<.5?smoothstep(.18,1.,w)*.92:smoothstep(.3,1.,w)*.8,a=smoothstep(er,er+(ty<.5?.34:.62),th)*smoothstep(0.,.35,wy)*fd;
     vec3 L=uL*(.40+.62*clamp(n.y*.62+.42,0.,1.))+vec3(.30,.13,.05)*clamp(-n.y,0.,1.)*smoothstep(4.,.3,wy);
     if(ty>4.5){float o=smoothstep(0.,.18,w)*(1.-w)*.62;a*=o;gl_FragColor=vec4(L*vec3(.62,.60,.62)*a*1.1,a);return;}
     float age=k.z,h=1.50-age*(1.05+.50*fract(k.w*5.))+(p.a-.5)*1.45-th*.30-(1.-n.y)*.22;float s=clamp(h*1.3,0.,1.);vec3 sm=L*mix(.16,.42,smoothstep(1.,6.,age))*(.7+.6*p.a);
     a*=mix(.80,.0,smoothstep(.45,1.,w));a=max(a*(1.-s*.25),0.);gl_FragColor=vec4((sm*(1.-s)+hot(max(h,0.))*s*.92)*a,a);return;}
    if(ty<1.5){float a=max(1.-d,0.);vec2 q=abs(v);float x=exp(-min(q.x,q.y)*26.)*exp(-d*3.5);float e=(1.-w)*(1.-w);gl_FragColor=vec4((vec3(2.6,1.9,1.1)*pow(a,3.)+vec3(3.4,2.9,2.2)*smoothstep(.30,.0,d)+vec3(1.4,.9,.5)*x)*e,0.);return;}
    if(ty<2.5){vec2 p=v*.5+.5;float t=uT*1.65+k.w*40.,n=n2(vec2(p.x*4.+k.w*9.,p.y*3.2-t*1.4))*.55+n2(vec2(p.x*9.+k.w*30.,p.y*7.-t*2.4))*.45,x=(p.x-.5)*2.+(n-.5)*p.y*1.7,wd=(1.-p.y)*.80*smoothstep(0.,.12,p.y+.05),f=smoothstep(wd,wd*.12,abs(x))*smoothstep(.05,.42,n+(1.-p.y)*.66-.32)*smoothstep(1.,.55,p.y);gl_FragColor=vec4(hot(f*(1.24-p.y*.95))*f*.62*fd*smoothstep(.8,4.,nz),f*.16*fd);return;}
    if(ty<3.5){if(d>1.)discard;float e=exp(-pow((d-.90)*15.,2.))+.10*smoothstep(.2,.9,d)*smoothstep(1.,.9,d);gl_FragColor=vec4(vec3(.85,.72,.60)*e*(1.-w)*(1.-w)*fd,0.);return;}
    if(ty<4.5){vec2 p=vec2(v.x,v.y*.5+.5);float t=uT*2.6+k.w*9.;// water: a hard column that opens out and falls back in ropes
     float x=abs(p.x),wb=.10+.10*p.y+.03*sin(t*7.+p.y*9.),n=n2(vec2(p.x*9.,p.y*5.-t*2.6)),m=n2(vec2(p.x*22.+3.,p.y*8.-t*4.));float col=smoothstep(wb,wb*.45,x+(n-.5)*.10)*smoothstep(1.,.72,p.y);
     float ar=.84-pow(x*1.06,2.)*.80,fl=n2(vec2(p.x*13.+5.,p.y*4.+t*1.9))*.6+n2(vec2(p.x*31.,p.y*9.+t*3.2))*.4,sh=smoothstep(ar+.12,ar-.02,p.y)*smoothstep(ar-.95,ar-.10,p.y)*smoothstep(.34,.78,fl+.10*smoothstep(.1,.0,abs(p.y-ar)))*smoothstep(1.,.80,x);float a=clamp(col*(.45+.6*m)+sh*.62,0.,1.)*fd*.80;gl_FragColor=vec4((vec3(.34,.42,.52)+vec3(.55,.62,.72)*pow(m,3.)+uL*.35)*a,a*.72);return;}
    float a=max(1.-d,0.);gl_FragColor=vec4(vec3(.42,.68,1.35)*a*a*(1.-w)*1.3*fd,0.);}`}));this.puff.frustumCulled=false;this.puff.renderOrder=42;S.add(this.puff)}
  // a: where, when. b: size at first and at last, how long, kind. c: turn, seed, strength
  {const[g,A]=quads(this.G,['a','b','c'],[-1,0,1,1,0,1,-1,0,-1,1,0,-1]);this.B=A;for(let i=0;i<this.G;i++)A.b.array[i*4+2]=.001;
  this.mark=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:2,vertexShader:`attribute vec4 a,b,c;uniform float uT;varying vec2 v;varying vec4 k;varying vec3 q;
   void main(){float t=uT-a.w,w=t/b.z;gl_Position=vec4(2.,2.,2.,1.);if(t<0.||w>=1.)return;float ty=b.w,e=ty<.5?1.:ty<1.5?1.-pow(1.-w,2.4):ty<2.5?min(1.,pow(t/9.,.55)):1.;float s=mix(b.x,b.y,e);v=position.xz;k=vec4(ty,w,t,c.y);float g=c.x;vec2 o=vec2(v.x*cos(g)-v.y*sin(g),v.x*sin(g)+v.y*cos(g))*s;q=vec3(a.x+o.x,s,a.z+o.y);vec4 m=viewMatrix*vec4(a.x+o.x,a.y,a.z+o.y,1.);gl_Position=projectionMatrix*m;}`,
   fragmentShader:`uniform float uT;varying vec2 v;varying vec4 k;varying vec3 q;${GN}
   void main(){float ty=k.x,w=k.y,t=k.z,d=length(v),s=k.w*30.;if(d>1.)discard;float a=atan(v.y,v.x);
    if(ty<.5){float n=n2(vec2(a*3.,s))*.5+n2(v*5.+s)*.3+n2(v*13.+s)*.2,x=smoothstep(.98,.18,d+(n-.5)*.75)*.86+smoothstep(.10,.02,abs(n2(vec2(a*9.+s,1.))-.5))*smoothstep(1.,.35,d)*.25;float o=min(x,.9)*smoothstep(1.,.82,w);vec3 em=vec3(1.9,.40,.04)*smoothstep(.56,.80,n2(q.xz*4.)*.6+n2(q.xz*11.)*.4)*smoothstep(.75,.1,d)*exp(-t*.42)*(.75+.25*sin(uT*5.+s+d*9.));gl_FragColor=vec4(vec3(.010,.009,.009)*o+em,o);return;}
    if(ty<1.5){float n=n2(vec2(a*4.+s,3.)),e=exp(-pow((d-.86+(n-.5)*.10)*11.,2.))+.22*smoothstep(.3,.86,d)*smoothstep(.95,.86,d);gl_FragColor=vec4(vec3(1.25,.86,.52)*e*pow(1.-w,1.7),0.);return;}
    if(ty<2.5){float n=n2(q.xz*.9+s)*.6+n2(q.xz*2.7)*.4,o=smoothstep(1.,.80,d+(n-.5)*.5)*smoothstep(1.,.9,w),r=0.;for(int i=0;i<3;i++){vec2 e=vec2(n2(vec2(float(i),floor(uT*2.2+float(i)*.37))),n2(vec2(float(i)+7.,floor(uT*2.2+float(i)*.37))))-.5;float f=fract(uT*2.2+float(i)*.37),l=length(v-e*1.1);r+=sin((l-f*.4)*60.)*smoothstep(.10,.0,abs(l-f*.4))*(1.-f);}float g=smoothstep(.60,.72,n2(q.xz*3.+vec2(uT*.7,-uT*.5))*.6+n2(q.xz*6.-uT*.8)*.4);gl_FragColor=vec4((vec3(.045,.055,.075)+vec3(.30,.34,.42)*(max(r,0.)*.5+g*.55))*o,o*.62);return;}
    if(ty<3.5){vec2 p=q.xz*1.6;float f=0.,b=floor(uT*17.);for(int i=0;i<3;i++){float l=abs(n2(p*(1.+float(i)*.8)+vec2(b*3.1+float(i)*9.,b*1.7))-.5);f+=smoothstep(.055,.0,l)*(1.-float(i)*.25);}float e=smoothstep(1.,.35,d)*step(.25,h2(vec2(b,s)));gl_FragColor=vec4((vec3(.55,.80,1.5)*f*.75+vec3(.03,.07,.18)*smoothstep(1.,.0,d))*e*smoothstep(1.,.9,w),0.);return;}
    if(ty<4.5){float f=.8+.14*sin(uT*11.+s)+.08*sin(uT*23.+s*3.);gl_FragColor=vec4(vec3(1.05,.34,.075)*pow(1.-d,2.)*f*.60*smoothstep(0.,.04,w)*smoothstep(1.,.75,w),0.);return;}
    vec2 p=q.xz*9.;vec2 i=floor(p),f=fract(p)-.5;float h=h2(i+s),z=step(d*.95+.10,h);vec2 o=vec2(h2(i+3.),h2(i+9.))-.5;float c_=smoothstep(.20,.12,abs(f.x-o.x*.5)+abs(f.y-o.y*.5)*(.6+h));float tw=pow(.5+.5*sin(h*90.+dot(q.xz-cameraPosition.xz,vec2(3.,2.))*2.),6.);float al=z*c_*smoothstep(1.,.85,w);gl_FragColor=vec4(vec3(.40,.52,.58)*al*(.35+1.8*tw),al*.6);}`}));this.mark.frustumCulled=false;this.mark.renderOrder=2;this.mark.layers.set(1);S.add(this.mark)}
  // metal in the air
  {const g=new T.BoxGeometry(1,.05,.66,3,1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setXYZ(i,x*(1+.3*sin(z*9)),p.getY(i)+.16*sin(x*3.1+z*2.2),z*(1+.35*cos(x*5)))}g.computeVertexNormals();
  const m=this.bits=new T.InstancedMesh(g,new T.MeshStandardMaterial({roughness:.5,metalness:.35,flatShading:true}),this.D);m.frustumCulled=false;m.count=0;m.setColorAt(0,new T.Color('#222'));S.add(m);this.bt=Array.from({length:this.D},()=>({l:0}));this.bi=0;this.bn=0}
  this.arc=new Ribbon(S,260);this.arc.u.uC.value.set('#7fb0ff');this.arc.u.uK.value=1.2;this.arcs=0;this.arcT=0;
  this.lit={x:0,y:0,z:0,t:9,k:0};this.M=new T.Matrix4();this.q=new T.Quaternion();this.e=new T.Euler();this.v=new T.Vector3();this.s=new T.Vector3();this.C=new T.Color();this.last=0;this.gl=0}
 put(x,y,z,vx,vy,vz,life,s0,s1,ty,del=0){const i=this.i;this.i=(i+1)%this.N;for(let n=0;n<4&&ty!=FLAME&&this.hold?.[this.i]>this.t;n++)this.i=(this.i+1)%this.N;const j=i*4,{a,b,c}=this.A;a.array[j]=x;a.array[j+1]=y;a.array[j+2]=z;a.array[j+3]=this.t+del;b.array[j]=vx;b.array[j+1]=vy;b.array[j+2]=vz;b.array[j+3]=life;c.array[j]=s0;c.array[j+1]=s1;c.array[j+2]=ty;c.array[j+3]=R();if(ty==FLAME||ty==JET)(this.hold??=new Float32Array(this.N))[i]=this.t+del+life;a.needsUpdate=b.needsUpdate=c.needsUpdate=true;this.last=max(this.last,this.t+del+life);return i}
 // put a flame or a jet out before its time
 stop(i){const b=this.A.b;b.array[i*4+3]=max(.01,min(b.array[i*4+3],(this.t-this.A.a.array[i*4+3])*1.12+.3));if(this.hold)this.hold[i]=0;b.needsUpdate=true}
 decal(x,y,z,r0,r1,life,ty,del=0,yaw=R()*6.28){const i=this.gi;this.gi=(i+1)%this.G;const j=i*4,{a,b,c}=this.B;a.array[j]=x;a.array[j+1]=y+.035+i*.0004;a.array[j+2]=z;a.array[j+3]=this.t+del;b.array[j]=r0;b.array[j+1]=r1;b.array[j+2]=life;b.array[j+3]=ty;c.array[j]=yaw;c.array[j+1]=R();a.needsUpdate=b.needsUpdate=c.needsUpdate=true;this.gl=max(this.gl,this.t+del+life);return i}
 undecal(i){this.B.b.array[i*4+2]=.01;this.B.b.needsUpdate=true}
 bit(x,y,z,vx,vy,vz,s,col,l=5){const b=this.bt[this.bi];this.bi=(this.bi+1)%this.D;b.x=x;b.y=y;b.z=z;b.vx=vx;b.vy=vy;b.vz=vz;b.s=s;b.sx=rr(.5,1.2);b.r=R()*6;b.w=rr(-14,14);b.l=l;b.f=0;b.hot=col=='#1a1614'&&R()<.5?1:0;const i=this.bt.indexOf(b);this.C.set(col).multiplyScalar(rr(.6,1.1));this.bits.setColorAt(i,this.C);this.bits.instanceColor.needsUpdate=true;this.bn=this.D}
 // s is the size: 1 for a car. col is what it was made of
 explode(x,y,z,s=1,col='#4a4d50'){const lo=this.c.low,near=hypot(x-this.c.cam.position.x,z-this.c.cam.position.z),far=near>55,n=(lo?6:11)-(far?3:0),{fx,gY}=this.c,g=gY(x,z);
  this.put(x,y+.9*s,z,0,0,0,.30,2.6*s,6.4*s,FLASH);this.put(x,y+.8,z,0,0,0,.42,1*s,8.5*s,SHELL);
  for(let i=0;i<n;i++){const a=i/n*6.283+R(),q=rr(.3,1),f=rr(3.5,9.5)*s*q;this.put(x+cos(a)*.5*s,y+rr(.3,1.2)*s,z+sin(a)*.5*s,cos(a)*f,rr(2.2,9.5)*s*(1.25-q*.6),sin(a)*f,rr(1.7,3.4),rr(.5,.9)*s,rr(1.9,3.1)*s,FIRE,i*.012)}
  // the stalk that climbs, and then the smoke that will not leave
  for(let i=0;i<(lo?2:4);i++)this.put(x+rr(-.4,.4),y+.6,z+rr(-.4,.4),rr(-.6,.6),(7+i*4.2)*s,rr(-.6,.6),rr(3.2,5),.8*s,rr(2.2,3)*s,FIRE,.05+i*.05);
  for(let i=0;i<(lo?2:4);i++)this.put(x+rr(-1.6,1.6)*s,y+rr(.4,1.6),z+rr(-1.6,1.6)*s,rr(-.5,.5),rr(.8,2),rr(-.5,.5),rr(7,11),1.2*s,rr(3,4.6)*s,SMOKE,.7+i*.45);
  this.decal(x,g,z,.8*s,7.5*s,.55,RING);this.decal(x,g,z,3.7*s,3.7*s,75,SCORCH,.02);
  const m=lo?9:20;for(let i=0;i<m;i++){const a=R()*6.283,f=rr(3,11)*Math.sqrt(s);this.bit(x+cos(a)*.6,y+rr(.4,1.3),z+sin(a)*.6,cos(a)*f,rr(4,12),sin(a)*f,rr(.14,.62)*Math.sqrt(s),i%3?col:'#1a1614',rr(4,7))}
  fx.spark(x,y+.8,z,lo?22:46,'#ff9a3a',15*s,1.5);fx.spark(x,y+.8,z,lo?8:16,'#fff0c8',9*s,.7);Object.assign(this.lit,{x,y:y+2.2,z,t:0,k:s})}
 // broken glass: little flat pieces that catch the light
 shards(x,y,z,n,dx=0,dz=0){for(let i=0;i<n;i++)this.bit(x+rr(-.5,.5),y+rr(-.5,.6),z+rr(-.5,.5),dx*rr(1,5)+rr(-2,2),rr(.5,4),dz*rr(1,5)+rr(-2,2),rr(.05,.17),i%3?'#9fc0cc':'#e4f2f6',rr(3,6));this.c.fx.spark(x,y,z,n,'#d8ecf4',4,.5)}
 // ---- sparks from a broken power box, redrawn a few times a second
 spark(ax,ay,az,bx,by,bz,n=7){this.arc.fork(ax,ay,az,bx,by,bz,.065,1,n,1)}
 tick(dt,pool,calm){this.t+=dt;this.u.uT.value=this.t;this.puff.visible=this.t<this.last;this.mark.visible=this.t<this.gl;
  // the light of it: the weakest street lamp in reach stands in
  const L=this.lit;if((L.t+=dt)<1.5){const l=pool[3],e=L.t<.06?1:Math.exp(-(L.t-.06)*3.1);l.position.set(L.x,L.y+L.t*2.4,L.z);l.color.setRGB(1,.42+.25*e,.13+.2*e);l.intensity=(calm?130:330)*L.k*e;l.distance=34}else if(pool[3].distance!=24)pool[3].distance=24;
  if(this.bn){let on=0;const g=this.c.gY;for(let i=0;i<this.D;i++){const b=this.bt[i];if(b.l<=0){this.M.makeScale(0,0,0);this.bits.setMatrixAt(i,this.M);continue}on=1;b.l-=dt;if(!b.f){b.vy-=13*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.r+=b.w*dt;if(b.hot&&b.l>2&&R()<dt*22)this.c.fx.spark(b.x,b.y,b.z,1,'#ff7a24',.6,.6,1);const G=g(b.x,b.z)+.05;if(b.y<G){b.y=G;if(b.vy<-2.4){b.vy*=-.32;b.vx*=.55;b.vz*=.55;b.w*=.5}else{b.f=1;b.r=Math.round(b.r/PI)*PI+.1}}}
    const k=b.s*min(1,b.l*1.5);this.M.compose(this.v.set(b.x,b.y,b.z),this.q.setFromEuler(this.e.set(b.r,b.w*.5+b.sx*4,b.f?0:b.r*.6)),this.s.set(k*b.sx,k,k));this.bits.setMatrixAt(i,this.M)}this.bits.count=on?this.D:0;this.bits.visible=!!on;this.bits.instanceMatrix.needsUpdate=true;this.bn=on}
 }}
