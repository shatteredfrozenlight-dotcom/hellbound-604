// Vancouver weather. Every drop is a thin streak that belongs to a spot in the world, so you walk through the rain instead of dragging
// it along with you, and it falls by the clock, so a slow phone gets the same storm. One draw for the lot.
import * as T from 'three';
const N={low:500,med:1000,high:1700},B=[24,14,24],COV=10;
export function makeRain(q){const g=new T.InstancedBufferGeometry(),n=N.high,s=new Float32Array(n*4);for(let i=0;i<s.length;i++)s[i]=Math.random();
 g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,1,3,2]);g.setAttribute('s',new T.InstancedBufferAttribute(s,4));g.instanceCount=N[q]||N.med;
 const u={uT:{value:0},uAmt:{value:0},uC:{value:new T.Vector3()},uPx:{value:.002},uSn:{value:0},uO:{value:new T.Vector2()},uW:{value:new T.Vector4(0,0,0,0)},uCa:{value:Array.from({length:COV},()=>new T.Vector4(0,0,-1,-1))},uCb:{value:Array.from({length:COV},()=>new T.Vector4(1,0,0,0))}};
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,toneMapped:false,uniforms:u,
  vertexShader:`attribute vec4 s;uniform float uT,uAmt,uPx,uSn;uniform vec2 uO;uniform vec4 uW;uniform vec3 uC;uniform vec4 uCa[${COV}],uCb[${COV}];varying float a;varying vec2 v;
  void main(){const vec3 B=vec3(${B.map(x=>x.toFixed(1)).join()});float sp=mix(13.+s.w*5.,1.0+s.w*.8,uSn);vec3 fall=mix(vec3(1.9,-sp,.8),vec3(.35,-sp,.2),uSn)+vec3(uW.x,0.,uW.y);// wind: uO is how far it has carried the drops so far
   vec3 p=s.xyz*B+vec3(uO.x,0.,uO.y);p.y-=mod(sp*uT,B.y*64.);p.xz+=uSn*.35*vec2(sin(uT*1.1+s.x*40.),cos(uT*.9+s.z*40.));p=mod(p-uC,B)-B*.5+uC;
   // dry under awnings, canopies and bridges
   float dry=0.;for(int i=0;i<${COV};i++){vec2 q=p.xz-uCa[i].xy;q=vec2(q.x*uCb[i].x-q.y*uCb[i].y,q.x*uCb[i].y+q.y*uCb[i].x);if(p.y<uCb[i].z&&abs(q.x)<uCa[i].z&&abs(q.y)<uCa[i].w)dry=1.;}
   vec4 c=viewMatrix*vec4(p,1.),d=viewMatrix*vec4(fall*mix((.034+s.w*.018)*(1.+uW.z*.8),(.042/sp),uSn),0.);float z=max(-c.z,.01);
   vec3 e=normalize(cross(normalize(d.xyz),normalize(c.xyz)));float w=max(mix(.0028,.021,uSn),uPx*z*mix(.75,1.4,uSn));c.xyz+=d.xyz*position.y+e*position.x*w;
   v=vec2(position.x,position.y);a=step(s.w*.999,uAmt)*smoothstep(1.,2.6,z)*mix(smoothstep(12.,7.,z),smoothstep(12.5,9.,z),uSn)*min(1.,mix(.0028,.021,uSn)/w*1.6)*step(.02,p.y)*(1.-dry)*mix(1.,1.9,uSn)*(1.+uW.z*.55+uW.w*2.6);gl_Position=a<=0.?vec4(2.,2.,2.,1.):projectionMatrix*c;}`,
  fragmentShader:'varying float a;varying vec2 v;void main(){gl_FragColor=vec4(.62,.70,.82,a*.62*(1.-v.x*v.x)*smoothstep(0.,.25,v.y)*smoothstep(1.,.6,v.y));}'}));
 m.frustumCulled=false;m.renderOrder=40;m.layers.set(1);m.visible=false;
 return{mesh:m,u,cover(list,x,z){const L=list.map(c=>[Math.hypot(c[0]-x,c[1]-z)-Math.max(c[2],c[3]),c]).filter(c=>c[0]<14).sort((a,b)=>a[0]-b[0]);for(let i=0;i<COV;i++){const c=L[i]?.[1];if(c){u.uCa.value[i].set(c[0],c[1],c[2],c[3]);u.uCb.value[i].set(c[4],c[5],c[6],0)}else u.uCa.value[i].set(0,0,-1,-1)}},set(q,H,fov){g.instanceCount=N[q]||N.med;u.uPx.value=2*Math.tan(fov*Math.PI/360)/H},
  // showers come and go on a four-minute cycle: rain for two and a half, then a break. t is game time, hold is 1 while Absolute Zero has it frozen in mid-air
  at(t,dt,on,hold){const a=u.uAmt,nx=this.next,k=on?nx??Math.max(0,Math.min(1,.35+Math.sin(t*.0262+.5))):0,d=dt*(on?.35:1.5);a.value+=Math.max(-d,Math.min(d,k-a.value));u.uT.value+=dt*(1-hold);u.uO.value.x+=dt*(1-hold)*((1.9-1.55*u.uSn.value)+u.uW.value.x);u.uO.value.y+=dt*(1-hold)*((.8-.6*u.uSn.value)+u.uW.value.y);this.next=null;m.visible=a.value>.004;return a.value},
  // storm.js: how hard it blows, how heavy it is, and lightning on the drops
  blow(g,h,e){u.uW.value.set(g*.86,g*.5,h,e)}}}
