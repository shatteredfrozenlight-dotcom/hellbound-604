// The spirit bear: a sculpted animal (tools/bear.py) with real fur, lit from inside. The coat is grown in layers. Every layer is the
// same skin pushed a little further out, and only the parts where a hair passes through are drawn. One draw for each limb.
import * as T from 'three';
import B from './bear.json';
const bin=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)},LAY={low:5,med:8,high:12},G={};
function limb(k,q){const key=k+q;if(G[key])return G[key];const f=B[k],n=f.n,g=new T.InstancedBufferGeometry(),p=bin(f.p,Int16Array),P=new Float32Array(n*3),N=bin(f.nr,Int8Array),a=bin(f.a,Uint8Array),K=new Float32Array(n*2),D=new Float32Array(n*3);for(let i=0;i<n*3;i++)P[i]=p[i]/32767*f.ext;for(let i=0;i<n;i++){K[i*2]=a[i*5]/255;K[i*2+1]=a[i*5+1]/255;for(let c=0;c<3;c++)D[i*3+c]=(a[i*5+2+c]-128)/127}
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3,true));g.setAttribute('kl',new T.BufferAttribute(K,2));g.setAttribute('fd',new T.BufferAttribute(D,3));g.setIndex(new T.BufferAttribute(bin(f.i,Uint16Array),1));
 const L=LAY[q]||LAY.med,H=q=='high'?2:1,s=new Float32Array(L+H);for(let i=0;i<L;i++)s[i]=i/(L-1);s[L]=1.35;if(H>1)s[L+1]=1.8;g.setAttribute('sh',new T.InstancedBufferAttribute(s,1));g.instanceCount=L+H;return G[key]=g}
const NOISE=`float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
 float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+1.),f.x),f.y),f.z);}`;
export function bear(aura,q='med'){const mat=new T.ShaderMaterial({transparent:true,uniforms:{uO:{value:0},uRise:{value:1},uT:{value:0},uC:{value:new T.Color(aura)},uR:{value:0}},
 vertexShader:`attribute vec2 kl;attribute vec3 fd;attribute float sh;uniform float uT,uR;varying vec3 bp,bn,wn,wv,fd_;varying float hh,vk,vl,wy;
 void main(){fd_=fd;hh=sh;vk=kl.x;vl=kl.y;bp=position;bn=normal;float L=kl.y*.40,h=min(sh,1.);vec3 d=normalize(normal*(1.15-h*.75)+fd*(.25+h*1.0));
  vec3 p=position+d*L*h+normal*L*max(0.,sh-1.)*.55;vec4 w=modelMatrix*vec4(p,1.);
  // a wind of its own, and a shiver when it roars
  float s=h*h*L;w.xyz+=s*vec3(sin(uT*2.1+w.y*1.7+w.x)*.34,sin(uT*1.7+w.x*2.)*.16,cos(uT*1.9+w.y*1.3)*.34)+s*uR*.22*sin(uT*47.+position.yzx*19.);
  wy=w.y;wn=normalize(mat3(modelMatrix)*normal);wv=cameraPosition-w.xyz;gl_Position=(kl.x>.1&&sh>0.)?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform float uO,uRise,uT;uniform vec3 uC;varying vec3 bp,bn,wn,wv,fd_;varying float hh,vk,vl,wy;${NOISE}float lock_(float c){return smoothstep(.15,.8,c);}
// most of a layer is the gap between hairs: find that out first, before any of the expensive work
 void main(){vec3 g=bp*mix(58.,38.,vl),r=h3(floor(g)),f=fract(g)-.5-(r-.5)*.5;f-=bn*dot(f,bn);float fl=length(f);bool fur=vk<=.1&&hh<=1.05;if(fur&&hh>0.&&(vl<.01||fl>.70*(1.-.80*hh/(1.3*(.40+.60*r.y)))))discard;
  vec3 n=normalize(wn),v=normalize(wv);if(!gl_FrontFacing&&vk>.1)n=-n;float fr=pow(1.-clamp(dot(n,v),0.,1.),2.2),up=n.y*.5+.5;
  float edge=uRise*7.4-wy+n3(bp*3.)*1.1-.5;if(uRise<1.&&edge<0.)discard;
  float cl=n3(bp*4.3+7.),vein=0.;if(hh>.45||vl<.14){float e1=abs(n3(bp*1.7+vec3(0.,-uT*.9,uT*.3))-.5),e2=abs(n3(bp*3.9+vec3(uT*.5,-uT*1.6,0.))-.5);vein=smoothstep(.035,.0,e1)+.55*smoothstep(.03,.0,e2);}
  vec3 c;float a=1.;
  if(vk>.9){c=uC*1.6+vec3(1.1,1.5,1.7);}
  else if(vk>.4){float l=max(0.,dot(n,normalize(vec3(.35,.85,.4))));c=mix(vec3(.30,.50,.72),vec3(1.05,1.12,1.18),l*.75+up*.25)+fr*uC*.8;}
  else if(vk>.1){float l=max(0.,dot(reflect(-v,n),normalize(vec3(.3,.8,.5))));c=vec3(.004,.010,.028)+uC*(.012+.10*fr)+pow(l,24.)*.45;}
  else{
   if(hh>1.05){// the halo: only threads of light, thinning as they leave the body
    float k=vein*smoothstep(1.9,1.,hh)*(.35+.65*cl);a=k*.34*(.4+fr);if(a<.02)discard;c=uC*1.5+vec3(.35,.45,.5);}
   else{float lock=n3(bp*13.);float tall=(.40+.60*r.y)*(.55+.45*cl)*(.55+.75*lock),t=hh/max(tall,.05);
    if(hh>0.){float w=.74*(1.-t*.80);if(t>1.||vl<.01)discard;a=smoothstep(w,w*.45,fl);if(a<.12)discard;a*=mix(1.,.72,t);}
    // dark at the root, white-hot at the tip, backlit round the rim
    float d=clamp(hh*1.15,0.,1.);if(vl<.14){vec3 s=bp-fd_*dot(bp,fd_);d=.50+.42*n3(s*64.+fd_*dot(bp,fd_)*9.)-.10*n3(bp*9.);}float l=.58+.62*up;vec3 root=vec3(.010,.045,.13)+uC*.05,mid=uC*.30+vec3(.10,.16,.22),tip=vec3(.98,1.08,1.16);
    c=d<.5?mix(root,mid,d*2.):mix(mid,tip,d*2.-1.);c*=l*(.78+.4*r.z)*mix(.80,1.30,lock_(cl));c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(1.02,1.10,1.20),.42);c+=uC*fr*(.15+1.05*d);c+=(uC*1.5+.25)*vein*(.15+.55*d);}
   }
  if(uRise<1.)c+=(uC*1.1+.25)*smoothstep(.40,0.,edge);
  // the feet are still mist
  a*=smoothstep(-.1,1.3,wy+.5*n3(bp*2.+uT*.4));gl_FragColor=vec4(c,a*uO);
  #include <colorspace_fragment>
 }`});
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
