// Vancouver weather. Every drop is a thin streak that belongs to a spot in the world, so you walk through the rain instead of dragging
// it along with you, and it falls by the clock, so a slow phone gets the same storm. One draw for the lot.
import * as T from 'three';
const N={low:500,med:1000,high:1700},B=[24,14,24];
export function makeRain(q){const g=new T.InstancedBufferGeometry(),n=N.high,s=new Float32Array(n*4);for(let i=0;i<s.length;i++)s[i]=Math.random();
 g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,1,3,2]);g.setAttribute('s',new T.InstancedBufferAttribute(s,4));g.instanceCount=N[q]||N.med;
 const u={uT:{value:0},uAmt:{value:0},uC:{value:new T.Vector3()},uPx:{value:.002}};
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,toneMapped:false,uniforms:u,
  vertexShader:`attribute vec4 s;uniform float uT,uAmt,uPx;uniform vec3 uC;varying float a;varying vec2 v;
  void main(){const vec3 B=vec3(${B.map(x=>x.toFixed(1)).join()});float sp=13.+s.w*5.;vec3 fall=vec3(1.9,-sp,.8);
   vec3 p=s.xyz*B+vec3(fall.x,0.,fall.z)*uT;p.y-=mod(sp*uT,B.y*64.);p=mod(p-uC,B)-B*.5+uC;
   vec4 c=viewMatrix*vec4(p,1.),d=viewMatrix*vec4(fall*(.034+s.w*.018),0.);float z=max(-c.z,.01);
   vec3 e=normalize(cross(normalize(d.xyz),normalize(c.xyz)));float w=max(.0028,uPx*z*.75);c.xyz+=d.xyz*position.y+e*position.x*w;
   v=vec2(position.x,position.y);a=step(s.w*.999,uAmt)*smoothstep(1.,2.6,z)*smoothstep(12.,7.,z)*min(1.,.0028/w*1.6)*step(.02,p.y);gl_Position=a<=0.?vec4(2.,2.,2.,1.):projectionMatrix*c;}`,
  fragmentShader:'varying float a;varying vec2 v;void main(){gl_FragColor=vec4(.62,.70,.82,a*.62*(1.-v.x*v.x)*smoothstep(0.,.25,v.y)*smoothstep(1.,.6,v.y));}'}));
 m.frustumCulled=false;m.renderOrder=40;m.layers.set(1);m.visible=false;
 return{mesh:m,u,set(q,H,fov){g.instanceCount=N[q]||N.med;u.uPx.value=2*Math.tan(fov*Math.PI/360)/H},
  // showers come and go on a four-minute cycle: rain for two and a half, then a break. t is game time, hold is 1 while Absolute Zero has it frozen in mid-air
  at(t,dt,on,hold){const a=u.uAmt,k=on?Math.max(0,Math.min(1,.35+Math.sin(t*.0262+.5))):0,d=dt*(on?.35:1.5);a.value+=Math.max(-d,Math.min(d,k-a.value));u.uT.value+=dt*(1-hold);m.visible=a.value>.004;return a.value}}}
