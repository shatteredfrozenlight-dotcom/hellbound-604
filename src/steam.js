// Steam off the manholes: soft puffs that swell, lean with the wind and thin out. Three vents, one draw.
import * as T from 'three';
const V=3,K=9;
export function makeSteam(){const g=new T.InstancedBufferGeometry(),n=V*K,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([Math.floor(i/K),(i%K+Math.random()*.5)/K,Math.random()],i*3);
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,1,3,2]);g.setAttribute('s',new T.InstancedBufferAttribute(a,3));g.instanceCount=n;
 const u={uT:{value:0},uV:{value:Array.from({length:V},()=>new T.Vector4(0,-99,0,0))}};
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:u,vertexShader:`attribute vec3 s;uniform float uT;uniform vec4 uV[${V}];varying vec2 v;varying float a,k;
  void main(){vec4 o=uV[int(s.x+.5)];float u=fract(uT*(.16+s.z*.03)+s.y);v=position.xy;k=s.z*40.+s.y*9.;float r=mix(.22,.95,sqrt(u));vec3 p=o.xyz+vec3(.55*u*u+sin(uT*.7+k)*.10*u,.05+u*2.5,.25*u*u+cos(uT*.6+k)*.10*u);vec4 c=viewMatrix*vec4(p,1.);
   float q=k+u*1.3;c.xy+=mat2(cos(q),sin(q),-sin(q),cos(q))*position.xy*r;a=o.w*smoothstep(0.,.12,u)*pow(1.-u,1.4)*smoothstep(.6,2.6,-c.z);gl_Position=a<.004?vec4(2.,2.,2.,1.):projectionMatrix*c;}`,
  fragmentShader:`varying vec2 v;varying float a,k;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){float d=length(v);if(d>1.)discard;float w=n(v*2.2+k)*.65+n(v*5.+k)*.35;float e=a*smoothstep(1.,.15,d)*smoothstep(.22,.85,w+.35*(1.-d));gl_FragColor=vec4(mix(vec3(.30,.27,.34),vec3(.62,.52,.54),w),e*.72);}`}));
 m.frustumCulled=false;m.renderOrder=39;m.layers.set(1);m.visible=false;return{mesh:m,u,at(t,L,gy){u.uT.value=t;let on=false;for(let i=0;i<V;i++){const q=u.uV.value[i],l=L[i];if(l){q.set(l[0],gy(l[0],l[1]),l[1],.55+.45*Math.sin(t*.35+l[2]*20));on=true}else q.w=0}m.visible=on}}}
