// Once in a while, somebody nearly gets out. A helicopter comes in over the roofs on fire, spinning, searchlight still on, and lands badly.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {FIRE,FLAME,SMOKE,EMBER} from './boom.js';
const {sin,cos,max,min,hypot,PI}=Math,R=Math.random,rr=(a,b)=>a+R()*(b-a),FALL=5.4;
function body(){const G=[],add=(g,c)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3),q=new T.Color(c);for(let i=0;i<n;i++)a.set([q.r,q.g,q.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');G.push(g)},bx=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z),cy=(a,b,h,s=10)=>new T.CylinderGeometry(a,b,h,s);
 // nose at +z
 const hull=new T.SphereGeometry(1,20,14);hull.scale(1.12,1.18,2.35);{const p=hull.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),y=p.getY(i);if(z<-.4){const k=1+(z+.4)*.24;p.setX(i,p.getX(i)*k);p.setY(i,y*k+(-.4-z)*.24)}if(y<-.75)p.setY(i,-.75+(y+.75)*.3)}hull.computeVertexNormals()}add(hull,'#c9cdc8');
 {const g=new T.SphereGeometry(1,18,12,0,PI,.35,1.45);g.scale(1.15,1.2,2.40);g.translate(0,.02,.02);add(g,'#10181e')}for(const x of[-.55,0,.55])add(bx(.05,1.0,.06,x,.42,2.02-x*x*.6).rotateX(-.0),'#c9cdc8');
 for(const s of[-1,1]){add(bx(.03,.95,1.0,s*1.10,.12,-.15),'#1a2228');add(bx(.04,.14,3.1,s*1.05,-.42,-.1),'#c2571c')}
 const boom=cy(.17,.36,4.7,10);boom.rotateX(-PI/2);boom.translate(0,.62,-4.1);add(boom,'#c9cdc8');add(bx(.02,.12,3.2,.24,.62,-4.2),'#c2571c');
 {const f=bx(.10,1.7,.62,0,1.25,-6.35);f.rotateX(-.0);add(f,'#c2571c');add(bx(1.9,.06,.5,0,.72,-5.7),'#c9cdc8')}
 add(bx(.95,.62,1.9,0,1.28,-.35),'#a9aeab');add(cy(.09,.12,.5),'#2a2e30');G.at(-1).translate(0,1.85,-.2);add(cy(.22,.22,.12),'#2a2e30');G.at(-1).translate(0,2.06,-.2);
 for(const s of[-1,1]){const k=cy(.05,.05,3.7,6);k.rotateX(PI/2);k.translate(s*1.12,-1.42,.1);add(k,'#2a2e30');for(const z of[-.9,1.0]){const q=cy(.04,.04,.95,6);q.rotateZ(s*.42);q.translate(s*.92,-1.0,z);add(q,'#2a2e30')}}
 add(new T.SphereGeometry(.17,10,8).translate(0,-.98,1.5),'#ffffff');return mergeGeometries(G)}
export class Copter{
 constructor(c){this.c=c;this.on=0;this.next=200;const S=c.scene;this.g=new T.Group();this.g.rotation.order='YXZ';this.m=new T.Mesh(body(),this.mt=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.2,emissive:'#5a6068',emissiveIntensity:.55}));this.m.castShadow=true;this.g.add(this.m);
  const disc=(r,o)=>new T.Mesh(new T.CircleGeometry(r,36),new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{uT:{value:0},uK:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float uT,uK;void main(){float r=length(v),a=atan(v.y,v.x);float b=pow(abs(cos(a*2.-uT)),14.);gl_FragColor=vec4(vec3(.05,.055,.06),(.10+.62*b)*smoothstep(1.,.97,r)*smoothstep(.02,.06,r)*uK);}'}));
  this.r1=disc(4.9);this.r1.rotation.x=-PI/2;this.r1.position.set(0,2.12,-.2);this.r2=disc(.95);this.r2.rotation.y=PI/2;this.r2.position.set(.16,1.2,-6.35);this.g.add(this.r1,this.r2);this.g.scale.setScalar(1.18);
  // the searchlight, still looking for somebody
  const cg=new T.ConeGeometry(7.5,34,22,1,true);cg.translate(0,-17,0);this.b=new T.Mesh(cg,new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:T.AdditiveBlending,uniforms:{uK:{value:1}},vertexShader:'varying float h;varying vec3 n,p;void main(){h=uv.y;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;p=m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'varying float h;varying vec3 n,p;uniform float uK;void main(){float f=abs(dot(normalize(n),normalize(p)));gl_FragColor=vec4(vec3(.80,.90,1.)*pow(h,2.2)*f*f*.55*uK,1.);}'}));this.b.position.set(0,-.98,1.5);this.g.add(this.b);
  this.g.visible=false;S.add(this.g);this.m.layers.enable(1)}
 // where it comes down. a: the way it is flying
 go(x,z,a){const{c}=this;if(this.on==1)return;this.clear();this.on=1;this.t=0;this.x=x;this.z=z;this.a=a;this.k=0;this.sm=0;this.b.visible=this.r1.visible=this.r2.visible=true;this.mt.color.set('#fff');this.mt.emissiveIntensity=.55;this.next=rr(620,900);c.toast?.('Somebody is trying to land',2600)}
 clear(){if(this.box){this.c.W3.dropBox(this.box);this.box=null}if(this.fl)for(const i of this.fl)this.c.boom.stop(i);this.fl=null;this.on=0;this.g.visible=false;if(this.lt){const l=this.c.W3.L.lt[this.lk],i=l.indexOf(this.lt);if(i>=0)l.splice(i,1);this.lt=null}}
 // the phone that runs the dead picks a spot up the street, in the open, in front of him and not on top of anybody
 look(o){const{P,W3,pl}=this.c;for(let n=0;n<26;n++){const a=P.yaw+rr(-.42,.42),d=rr(20,31),x=P.x-sin(a)*d,z=P.z-cos(a)*d;if(!W3.isRoad(x,z)||W3.solidAt(x,z)||W3.inDock(x,z,10)||W3.arenaAt(x,z,10))continue;let ok=1;for(let k=0;k<8&&ok;k++)if(W3.nearB(x+cos(k*.785)*3.4,z+sin(k*.785)*3.4).some(b=>b.h>3&&Math.abs((x+cos(k*.785)*3.4-b.x))<b.hx+1&&Math.abs((z+sin(k*.785)*3.4-b.z))<b.hz+1&&!b.bk))ok=0;if(!ok||[...pl.values()].some(p=>hypot(p.tx-x,p.tz-z)<15))continue;const l=hypot(x-P.x,z-P.z);if(W3.ray({x:P.x,y:2.6,z:P.z},{x:(x-P.x)/l,y:0,z:(z-P.z)/l},l)<l-1)continue;return{k:'heli',x:Math.round(x*10)/10,z:Math.round(z*10)/10,a:Math.round(Math.atan2(P.x-x,P.z-z)*100)/100}}return null}
 tick(dt,o){const c=this.c,B=c.boom,{P,gY,fx}=c;if(o.play&&!this.on&&!o.busy&&(this.next-=dt)<0&&c.warden()){this.next=3;const d=this.look(o);if(d)c.out(d)}
  if(!this.on)return;this.t+=dt;const g=this.g,F=FALL,dx=sin(this.a),dz=cos(this.a);
  if(this.on==1){const u=min(1,this.t/F),q=1-u,h=1.55+38*Math.pow(q,1.25)+3*sin(this.t*2.1)*q,s=100*q,w=(7*sin(this.t*1.7))*q;const x=this.x-dx*s+dz*w,z=this.z-dz*s-dx*w,sp=max(0,this.t-F*.42);g.visible=true;g.position.set(x,h,z);g.rotation.set(.24+.12*sin(this.t*2.3)+u*u*.16,this.a+sp*sp*1.15+.25*sin(this.t*1.9),.22*sin(this.t*1.6)+u*u*.34);
   this.r1.material.uniforms.uT.value+=dt*31;this.r2.material.uniforms.uT.value+=dt*44;this.b.rotation.set(-.35+.3*sin(this.t*1.3),0,.35*sin(this.t*2.2));this.b.material.uniforms.uK.value=u>.86?(R()<.5?.2:1):1;
   // engine alight, trailing smoke
   if((this.sm-=dt)<0){this.sm=c.low?.10:.055;const y=1.3,X=x+sin(g.rotation.y)*-.8,Z=z+cos(g.rotation.y)*-.8;B.put(X,h+y,Z,dx*9+rr(-1,1),rr(.5,2),dz*9+rr(-1,1),rr(1.1,1.8),.55,rr(1.4,2.2),FIRE);B.put(X,h+y+.5,Z,dx*5,1,dz*5,rr(4,6.5),.8,rr(2.6,4.2),SMOKE,.2);fx.spark(X,h+y,Z,2,'#ff9a3a',4,.8)}
   if((this.k-=dt)<0){this.k=.105;const l=hypot(x-P.x,z-P.z,h);c.snd('thud',x,z,max(0,1.5-l/130),.62)}
   if(u>=1){this.on=2;this.t=0;this.b.visible=this.r1.visible=this.r2.visible=false;this.mt.color.set('#4a423d');this.mt.emissiveIntensity=0;g.position.y=.95;g.rotation.set(.13,g.rotation.y,.38);this.box=c.W3.addBox(c.W3.mkBox(this.x,this.z,2.6,5,1.7,g.rotation.y));
    B.explode(this.x,.7,this.z,c.low?1.25:1.5,'#c9cdc8');for(const s of[-2.4,2.6])B.explode(this.x+sin(g.rotation.y)*s,.5,this.z+cos(g.rotation.y)*s,.6,'#c2571c');c.blast(this.x,this.z,9.4,430,c.warden()?c.me():0,1.5);
    // the blades keep going
    for(let i=0;i<4;i++){const a=i*1.57+R();B.bit(this.x,2.4,this.z,cos(a)*rr(13,19),rr(3,8),sin(a)*rr(13,19),1.7,'#24282a',8)}
    this.fl=[[.4,1.5,2.2],[-1.6,1.1,1.6],[1.9,.8,1.4]].slice(0,c.low?2:3).map(([s,y,k],i)=>B.put(this.x+sin(g.rotation.y)*s,y-.7,this.z+cos(g.rotation.y)*s,0,0,0,70,k,1,FLAME,.5+i*.2));B.decal(this.x,gY(this.x,this.z),this.z,8,8,70,EMBER,.4);const k=Math.floor(this.x/c.W3.TS)*1000+Math.floor(this.z/c.W3.TS);(c.W3.L.lt[k]??=[]).push(this.lt=[this.x,2.6,this.z,2.4]);this.lk=k}return}
  if(this.t<65&&R()<dt*(c.low?1:2.2))B.put(this.x+rr(-1,1),1.8,this.z+rr(-1,1),0,2.4,0,rr(7,11),.9,rr(3,5),SMOKE);if(this.lt&&this.t>68)this.lt[3]=.01;
  if(this.t>80&&hypot(P.x-this.x,P.z-this.z)>110)this.clear()}
}
