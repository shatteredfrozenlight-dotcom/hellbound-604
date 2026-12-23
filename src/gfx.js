// renderer, light, reflections, grading
import * as T from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import * as W3 from './world.js';
export function gfx(canvas,q){const R=new T.WebGLRenderer({canvas,antialias:q=='low',powerPreference:'high-performance'});R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.2;R.shadowMap.type=T.PCFShadowMap;R.info.autoReset=true;
 const scene=new T.Scene();scene.fog=new T.FogExp2('#2a3340',.0019);const cam=new T.PerspectiveCamera(74,1,.08,6500);cam.rotation.order='YXZ';cam.layers.enable(1);scene.add(cam);
 const hemi=new T.HemisphereLight('#93aed0','#4a3a34',1.55);scene.add(hemi);hemi.layers.enable(1);const moon=new T.DirectionalLight('#c3d6f2',1.5);scene.add(moon,moon.target);moon.shadow.mapSize.set(1024,1024);Object.assign(moon.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:10,far:150});moon.shadow.bias=-.0006;moon.shadow.normalBias=.05;
 const rim=new T.DirectionalLight('#ff9a5c',1.35);rim.position.set(-80,24,34);scene.add(rim);
 const pool=Array.from({length:4},()=>{const l=new T.PointLight('#ff9a45',0,24,1.6);scene.add(l);return l}),ice=new T.PointLight('#6cc8ff',0,18,1.7),flash=new T.PointLight('#ffd39a',0,14,1.8),green=new T.PointLight('#7dff3a',0,18,1.6);scene.add(ice,flash,green);
 const world=W3.buildWorld(scene);
 {const es=new T.Scene();es.background=new T.Color('#1a2430');const b=(c,x,y,z,w,h,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};b('#7fa8d8',0,9,-17,40,12,1.1);b('#ff9450',-17,4,6,18,7,1.9);b('#a9c8f4',-4,18,6,22,14,1.5);b('#ffd0a0',9,3,14,6,8,1.3);b('#ff6a30',17,4,-5,8,5,1.2);const g=new T.PMREMGenerator(R);scene.environment=g.fromScene(es,.03).texture;scene.environmentIntensity=.6}
 let comp,bloom,grade,rt;const mir=new T.PerspectiveCamera();mir.layers.set(0);mir.layers.enable(2);const o={R,scene,cam,hemi,moon,rim,pool,ice,flash,green,world,q,pr:1,
 resize(q){o.q=q;const w=innerWidth,h=innerHeight,dp=devicePixelRatio||1;o.pr=q=='high'?Math.min(dp,1.75):q=='med'?Math.min(dp,1.3):Math.min(dp,1);o.pr*=o.scale||1;for(const m of W3.L.mt||[])m.layers.set(q=='high'?0:1);R.setPixelRatio(o.pr);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
  if(q!='low'){if(!comp){comp=new EffectComposer(R,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:q=='high'?4:2}));comp.addPass(new RenderPass(scene,cam));bloom=new UnrealBloomPass(new T.Vector2(128,128),.42,.6,1.05);comp.addPass(bloom);
    grade=new ShaderPass({uniforms:{tDiffuse:{value:null},uT:W3.TM,uCold:{value:0},uHurt:{value:0},uD:W3.DAWN},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D tDiffuse;uniform float uT,uCold,uHurt,uD;varying vec2 v;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 c=v-.5;float r=dot(c,c);vec2 o=c*r*.006;vec3 t=vec3(texture2D(tDiffuse,v+o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-o).b);t=aces(t*.92);float l=dot(t,vec3(.299,.587,.114));vec3 sh=mix(vec3(.93,.98,1.12),vec3(1.09,.99,.9),smoothstep(.08,.6,l));t*=mix(sh,vec3(1.),uD);t=mix(vec3(l),t,1.1);t=mix(t,t*vec3(.82,1.,1.2)+vec3(0.,.012,.03),uCold);t=mix(t,t*vec3(1.2,.55,.5),uHurt*.7);t*=1.-r*1.05;t=pow(max(t,0.),vec3(1./2.2));t=mix(t,t*t*(3.-2.*t),.22);t+=(fract(sin(dot(v*987.+uT,vec2(12.9,78.2)))*43758.5)-.5)*.022;gl_FragColor=vec4(t,1.);}`});comp.addPass(grade);o.grade=grade}
   comp.setPixelRatio(o.pr);comp.setSize(w,h);bloom.setSize(w*o.pr*.5,h*o.pr*.5);const s=q=='high'?.5:.34;rt?.dispose();rt=new T.WebGLRenderTarget(Math.round(w*s),Math.round(h*s),{type:T.HalfFloatType});W3.REF.uR.value=rt.texture;W3.REF.uRefl.value=1}else W3.REF.uRefl.value=0;
  const sh=q=='high';if(moon.castShadow!=sh){moon.castShadow=R.shadowMap.enabled=sh;scene.traverse(m=>{if(m.material)[].concat(m.material).forEach(x=>x.needsUpdate=true)})}},
 render(){if(o.q=='low'){R.render(scene,cam);return}
  if(!o.skip||(o.n=(o.n||0)+1)%2){cam.updateMatrixWorld();mir.projectionMatrix.copy(cam.projectionMatrix);mir.projectionMatrixInverse.copy(cam.projectionMatrixInverse);const S=new T.Matrix4().makeScale(1,-1,1);mir.matrixAutoUpdate=false;mir.matrixWorldAutoUpdate=false;mir.matrixWorld.multiplyMatrices(S,cam.matrixWorld).multiply(new T.Matrix4().makeScale(1,-1,1));mir.matrixWorldInverse.copy(mir.matrixWorld).invert();
   // flipping y twice keeps winding intact; the lookup flips it back
   W3.REF.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse);
   const tm=R.toneMapping,sa=R.shadowMap.autoUpdate;R.toneMapping=T.NoToneMapping;R.shadowMap.autoUpdate=false;const vis=o.vm&&o.vm.visible;if(o.vm)o.vm.visible=false;const cx=cam.position.x,cz=cam.position.z;W3.farCull(cx,cz,o.q=='high'?520:220);R.setRenderTarget(rt);R.clear();R.render(scene,mir);W3.farCull(cx,cz,cam.position.y>20?1e9:1150);R.setRenderTarget(null);if(o.vm)o.vm.visible=vis;R.toneMapping=tm;R.shadowMap.autoUpdate=sa}
  comp.render()}};return o}
