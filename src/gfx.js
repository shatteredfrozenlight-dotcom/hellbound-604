// renderer, light, reflections, grading
import * as T from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import * as W3 from './world.js';
export function gfx(canvas,q){const R=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.2;R.shadowMap.type=T.PCFShadowMap;R.info.autoReset=true;
 const scene=new T.Scene();scene.fog=new T.FogExp2('#2a3340',.0019);const cam=new T.PerspectiveCamera(74,1,.08,6500);cam.rotation.order='YXZ';cam.layers.enable(1);scene.add(cam);
 const hemi=new T.HemisphereLight('#93aed0','#4a3a34',1.4);scene.add(hemi);hemi.layers.enable(1);const moon=new T.DirectionalLight('#c3d6f2',2.1);scene.add(moon,moon.target);moon.shadow.mapSize.set(1024,1024);Object.assign(moon.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:10,far:150});moon.shadow.bias=-.0006;moon.shadow.normalBias=.05;
 const rim=new T.DirectionalLight('#ff9a5c',1.35);rim.position.set(-80,24,34);scene.add(rim);
 const pool=Array.from({length:4},()=>{const l=new T.PointLight('#ff9a45',0,24,1.6);scene.add(l);return l}),ice=new T.PointLight('#6cc8ff',0,18,1.7),flash=new T.PointLight('#ffd39a',0,14,1.8),green=new T.PointLight('#7dff3a',0,18,1.6);scene.add(ice,flash,green);
 const world=W3.buildWorld(scene);
 {const es=new T.Scene();es.background=new T.Color('#1a2430');const b=(c,x,y,z,w,h,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};b('#7fa8d8',0,9,-17,40,12,1.1);b('#ff9450',-17,4,6,18,7,1.9);b('#a9c8f4',-4,18,6,22,14,1.5);b('#ffd0a0',9,3,14,6,8,1.3);b('#ff6a30',17,4,-5,8,5,1.2);const g=new T.PMREMGenerator(R);scene.environment=g.fromScene(es,.03).texture;scene.environmentIntensity=.6}
 let comp,bloom,grade,up,rt;const mir=new T.PerspectiveCamera();mir.layers.set(0);mir.layers.enable(2);const o={R,scene,cam,hemi,moon,rim,pool,ice,flash,green,world,q,pr:1,
 // The world is drawn at a comfortable size for the phone, then a last pass rebuilds it at the screen's own resolution:
 // smooth along edges, crisp across them. The scale moves up and down by itself to hold the frame rate (see main.js)
 resize(q){o.q=q;const w=innerWidth,h=innerHeight,dp=Math.min(devicePixelRatio||1,3),lite=q=='low'||o.lite;o.pr=Math.min(dp,q=='high'?2.4:q=='med'?1.85:1.25)*(o.scale||1);for(const m of W3.L.mt||[])m.layers.set(q=='high'?0:1);R.setPixelRatio(dp);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
  if(!comp){comp=new EffectComposer(R,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}));comp.addPass(new RenderPass(scene,cam));bloom=new UnrealBloomPass(new T.Vector2(128,128),.42,.6,1.05);{const m=bloom.materialHighPassFilter,a='vec4 texel = clamp( texture2D( tDiffuse, vUv ), 0.0, 65504.0 );';if(m.fragmentShader.includes(a))m.fragmentShader=m.fragmentShader.replace(a,a+'texel.rgb*=min(1.,2.6/max(max(texel.r,texel.g),max(texel.b,.001)));');else console.warn('bloom clamp missing')}comp.addPass(bloom);
    grade=new ShaderPass({uniforms:{tDiffuse:{value:null},uT:W3.TM,uCold:{value:0},uHurt:{value:0},uD:W3.DAWN},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D tDiffuse;uniform float uT,uCold,uHurt,uD;varying vec2 v;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 c=v-.5;float r=dot(c,c);vec2 o=c*r*.0035;vec3 t=vec3(texture2D(tDiffuse,v+o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-o).b);t=aces(t*.92);float l=dot(t,vec3(.299,.587,.114));vec3 sh=mix(vec3(.93,.98,1.12),vec3(1.09,.99,.9),smoothstep(.08,.6,l));t*=mix(sh,vec3(1.),uD);t=mix(vec3(l),t,1.1);t=mix(t,t*vec3(.82,1.,1.2)+vec3(0.,.012,.03),uCold);t=mix(t,t*vec3(1.2,.55,.5),uHurt*.7);t*=1.-r*1.05;t=pow(max(t,0.),vec3(1./2.2));t=mix(t,t*t*(3.-2.*t),.22);gl_FragColor=vec4(t,1.);}`});comp.addPass(grade);o.grade=grade;
    up=new ShaderPass({uniforms:{tDiffuse:{value:null},uS:{value:new T.Vector2()},uK:{value:.5},uT:W3.TM},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 uS;uniform float uK,uT;varying vec2 v;
    vec3 S(vec2 p){return texture2D(tDiffuse,p).rgb;}float L(vec3 c){return dot(c,vec3(.3,.59,.11));}
    void main(){vec2 px=1./uS,p=v*uS,c=floor(p-.5)+.5,f=p-c;
     // Catmull-Rom from five bilinear reads
     vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,t0=(c-1.)*px,t3=(c+2.)*px,t12=(c+w2/w12)*px;
     vec3 a=S(vec2(t12.x,t0.y)),b=S(vec2(t0.x,t12.y)),m=S(t12),d=S(vec2(t3.x,t12.y)),e=S(vec2(t12.x,t3.y));float wa=w12.x*w0.y,wb=w0.x*w12.y,wm=w12.x*w12.y,wd=w3.x*w12.y,we=w12.x*w3.y;
     vec3 k=(a*wa+b*wb+m*wm+d*wd+e*we)/(wa+wb+wm+wd+we);
     // the four neighbours give the slope of any edge here, and the range the result may not leave
     vec3 n=S(v+vec2(0.,px.y)),s=S(v-vec2(0.,px.y)),r=S(v+vec2(px.x,0.)),l=S(v-vec2(px.x,0.));float ln=L(n),ls=L(s),lr=L(r),ll=L(l),lm=L(m);vec2 g=vec2(lr-ll,ln-ls);float gl=length(g),hi=max(max(max(ln,ls),max(lr,ll)),lm),lo=min(min(min(ln,ls),min(lr,ll)),lm);
     vec2 q=vec2(-g.y,g.x)/max(gl,1e-4)*px;float ed=smoothstep(.06,.3,gl)*.55;k=mix(k,(S(v+q*.75)+S(v-q*.75))*.5,ed);
     vec3 av=(n+s+r+l)*.25;float am=uK*(1.-ed)*(1.-smoothstep(.25,.75,hi-lo));k+=(k-av)*am;k=clamp(k,min(min(min(n,s),min(r,l)),m)-.03,max(max(max(n,s),max(r,l)),m)+.03);
     k+=(fract(sin(dot(v*987.+uT,vec2(12.9,78.2)))*43758.5)-.5)*.016;gl_FragColor=vec4(k,1.);}`});comp.addPass(up);o.up=up}
  comp.setPixelRatio(o.pr);comp.setSize(w,h);const bs=q=='low'?.34:.5;bloom.setSize(w*o.pr*bs,h*o.pr*bs);up.uniforms.uS.value.set(Math.floor(w*o.pr),Math.floor(h*o.pr));up.uniforms.uK.value=.95;
  if(!lite){const s=q=='high'?.75:.5;rt?.dispose();rt=new T.WebGLRenderTarget(Math.round(w*s),Math.round(h*s),{type:T.HalfFloatType});W3.REF.uR.value=rt.texture;W3.REF.uRefl.value=1}else W3.REF.uRefl.value=0;
  const sh=!lite;if(moon.castShadow!=sh){moon.castShadow=R.shadowMap.enabled=sh;const z=q=='high'?2048:1024;if(moon.shadow.mapSize.x!=z){moon.shadow.mapSize.set(z,z);moon.shadow.map?.dispose();moon.shadow.map=null}scene.traverse(m=>{if(m.material)[].concat(m.material).forEach(x=>x.needsUpdate=true)})}},
 render(){o.n=(o.n||0)+1;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=moon.castShadow&&(o.q=='high'||o.n%2==0);
  if(o.q!='low'&&!o.lite&&(!o.skip||o.n%2)){cam.updateMatrixWorld();mir.projectionMatrix.copy(cam.projectionMatrix);mir.projectionMatrixInverse.copy(cam.projectionMatrixInverse);const S=new T.Matrix4().makeScale(1,-1,1);mir.matrixAutoUpdate=false;mir.matrixWorldAutoUpdate=false;mir.matrixWorld.multiplyMatrices(S,cam.matrixWorld).multiply(new T.Matrix4().makeScale(1,-1,1));mir.matrixWorldInverse.copy(mir.matrixWorld).invert();
   // flipping y twice keeps winding intact; the lookup flips it back
   W3.REF.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse);
   const tm=R.toneMapping,sn=R.shadowMap.needsUpdate;R.toneMapping=T.NoToneMapping;R.shadowMap.needsUpdate=false;const vis=o.vm&&o.vm.visible;if(o.vm)o.vm.visible=false;const cx=cam.position.x,cz=cam.position.z;W3.farCull(cx,cz,o.q=='high'?520:220);R.setRenderTarget(rt);R.clear();R.render(scene,mir);W3.farCull(cx,cz,cam.position.y>20?1e9:1150);R.setRenderTarget(null);if(o.vm)o.vm.visible=vis;R.toneMapping=tm;R.shadowMap.needsUpdate=sn}
  comp.render()}};return o}
