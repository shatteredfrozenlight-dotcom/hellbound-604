// renderer, light, reflections, grading
import * as T from 'three';
import {FXAAShader} from 'three/examples/jsm/shaders/FXAAShader.js';
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import * as W3 from './world.js';
import {CAST} from './rig.js';
import {makeRain} from './rain.js';
import {SKY,SKYG} from './city.js';
import {makeLux,gradeBest} from './lux.js';
// seven point lights sit in the scene, but most pixels are out of reach of all of them: skip the ones that add nothing
{const k='lights_fragment_begin',c=T.ShaderChunk[k],i=c.indexOf('i < NUM_POINT_LIGHTS'),e='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',j=c.indexOf(e,i);if(i>0&&j>0)T.ShaderChunk[k]=c.slice(0,j)+'if(directLight.visible){'+e+'}'+c.slice(j+e.length);else console.warn('light skip missing')}
// MATTE surfaces are too rough to mirror anything, so they skip looking the reflection up
{const k='lights_fragment_maps',a='#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )',c=T.ShaderChunk[k];if(c.includes(a))T.ShaderChunk[k]=c.replace(a,a+' && !defined( MATTE )');else console.warn('matte missing')}
// How hard the phone is asked to work. main.js walks down this list until the frame rate holds, and every step eases both chips:
// s drawing size, m reflection (2 every frame, 1 every other, 0 none), md how far it reaches, sh frames between shadow updates (0 none, only as a starting setting: turning shadows off mid-game rebuilds every shader),
// lx the light pass in lux.js, on Best only (2 all of it, 1 fewer lamps and no shadows from them, 0 off),
// near how close a zombie must be to get its full-detail body, far how far small street things are drawn, crowd zombies wanted, dp sharpest canvas
export const LV={high:{s:1,m:1,md:320,sh:1,near:18,far:230,crowd:1,dp:3,fine:2,lx:2},med:{s:1,m:1,md:110,sh:2,near:11,far:160,crowd:1,dp:3,fine:1},low:{s:1,m:0,md:0,sh:0,near:7,far:110,crowd:1,dp:2,fine:0}};
// how much finery this phone is drawing right now: 2 Best, 1 Balanced, 0 Fast. Materials read it as a uniform, so stepping down never builds a shader
export const FINE={value:1};
export const STEP=[{},{s:.88,sh:2,near:.85},{s:.78,fine:1,lx:1,m:1,md:.7,sh:2,near:.75,far:.85,dp:2.2},{s:.68,fine:1,lx:0,m:1,md:.5,sh:3,near:.65,far:.75,crowd:.85,dp:2},{s:.62,fine:0,lx:0,m:0,sh:3,near:.55,far:.7,crowd:.75,dp:1.75},{s:.58,fine:0,lx:0,m:0,sh:4,near:.5,far:.65,crowd:.65,dp:1.5},{s:.505,fine:0,lx:0,m:0,sh:4,near:.45,far:.6,crowd:.55,dp:1.25}];
export function gfx(canvas,q){const R=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.0;R.shadowMap.type=T.PCFShadowMap;R.info.autoReset=true;
 const scene=new T.Scene();scene.fog=new T.FogExp2('#262a33',.0027);const cam=new T.PerspectiveCamera(74,1,.08,6500);cam.rotation.order='YXZ';cam.layers.enable(1);scene.add(cam);const rain=makeRain(q);scene.add(rain.mesh);
 const hemi=new T.HemisphereLight('#8fa6c4','#332d2a',.41);scene.add(hemi);hemi.layers.enable(1);const moon=new T.DirectionalLight('#b9cdea',1.46);scene.add(moon,moon.target);moon.shadow.mapSize.set(1024,1024);Object.assign(moon.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:10,far:150});moon.shadow.bias=-.0006;moon.shadow.normalBias=.05;
 const rim=new T.DirectionalLight('#ff8a48',1.84);rim.position.set(-80,24,34);scene.add(rim);
 const pool=Array.from({length:4},()=>{const l=new T.PointLight('#ff9a45',0,24,1.6);scene.add(l);return l}),ice=new T.PointLight('#6cc8ff',0,18,1.7),flash=new T.PointLight('#ffd39a',0,14,1.8),green=new T.PointLight('#7dff3a',0,18,1.6);scene.add(ice,flash,green);
 const k0=new Set(scene.children),world=W3.buildWorld(scene);
 // The city never moves, so its thousands of pieces are placed once and left out of the per-frame bookkeeping
 {const st=new T.Group(),mv=new Set([world.sky,W3.L.fw,W3.L.Q]);st.name='still';for(const o of[...scene.children])if(!k0.has(o)&&!mv.has(o))st.add(o);scene.add(st);st.updateMatrixWorld(true);st.traverse(o=>{o.matrixAutoUpdate=false});st.updateMatrixWorld=()=>{};W3.L.still=st}
 scene.matrixWorldAutoUpdate=false;
 // zombies cast shadows with their light bodies: at this size nobody can tell, and it is a fifth of the work
 {const f=R.shadowMap.render;R.shadowMap.render=(l,s,c)=>{const ch=[];if(R.shadowMap.needsUpdate){for(const q of W3.L.lod)if(q.hi.visible){ch.push(q.hi,q.hi.geometry);q.hi.geometry=q.lo.geometry}for(const r of CAST)if(r.root.visible&&r.mesh.geometry!=r.far){ch.push(r.mesh,r.mesh.geometry);r.mesh.geometry=r.far}}f.call(R.shadowMap,l,s,c);for(let i=0;i<ch.length;i+=2)ch[i].geometry=ch[i+1]}}
 // the light that comes from everywhere: the sky itself, with the street below it and a few warm windows
 const relight=()=>{const es=new T.Scene(),sph=new T.Mesh(new T.SphereGeometry(50,40,20),new T.ShaderMaterial({side:1,uniforms:SKY,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;${SKYG}void main(){vec3 d=normalize(p);vec3 c=min(skyAt(d),vec3(6.))*.8;c=mix(vec3(.055,.05,.055),c,smoothstep(-.02,.04,d.y));gl_FragColor=vec4(c,1.);}`}));es.add(sph);const b=(c,x,y,z,w,h,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,y,0);es.add(m)};
  b('#14151c',0,3,-24,46,9,1);b('#1a1518',0,3,24,46,9,1);for(let i=0;i<14;i++)b(i%4?'#ffc888':'#9ad0ff',-20+i*3.1,2+(i*7%5)*1.1,i%2?-23.5:23.5,1.1,1.3,2.6);
  const g=new T.PMREMGenerator(R),old=scene.environment,tm=R.toneMapping;R.toneMapping=T.NoToneMapping;scene.environment=g.fromScene(es,.015).texture;R.toneMapping=tm;old?.dispose();g.dispose();scene.environmentIntensity=.62;};relight();
 const gl=R.getContext(),HF=T.HalfFloatType,small=!!gl.getExtension('EXT_color_buffer_float'),fq=new FullScreenQuad(),quad=(m,t)=>{fq.material=m;R.setRenderTarget(t);fq.render(R)},hdr=(w,h,o={})=>new T.WebGLRenderTarget(w,h,small?{type:T.UnsignedInt101111Type,format:T.RGBFormat,...o}:{type:HF,...o});let bloom,grade,up,fx,rt,sc,ldr,ld2,ms=-1,mq=false;const {hypot}=Math,lc=new T.Vector3(1e9,0,0),sv=new T.Vector3(),sx=new T.Vector3(),sy=new T.Vector3();
 const lux=makeLux({cam,moon,flash,ice,green,scene,rain});const li=[0,0,0,0];let gradeB=null,t0=0;
 // a shader is thrown away when the last thing using it goes, then rebuilt with a hitch when the next one comes. Keep them all: there are fewer than a hundred
 let pn=0;const pin=()=>{for(const p of R.info.programs)if(!p.kept){p.kept=1;p.usedTimes++}pn=R.info.programs.length};const mir=new T.PerspectiveCamera();mir.layers.set(0);mir.layers.enable(2);const o={R,scene,cam,hemi,moon,rim,pool,ice,flash,green,world,q,pr:1,relight,rain,lux,glow:lux.glow,foc:{d:3,k:0},
 // The world is drawn at a comfortable size for the phone, then a last pass rebuilds it at the screen's own resolution:
 // smooth along edges, crisp across them. The scale moves up and down by itself to hold the frame rate (see main.js)
 resize(q){o.q=q;const w=innerWidth,h=innerHeight,B=LV[q],k=STEP[o.lv||=0],full=Math.min(devicePixelRatio||1,3);const L=o.L={s:B.s*(k.s||1)*.94,m:Math.min(B.m,k.m??9),md:B.md*(k.md||1),sh:B.sh&&(k.sh==null?B.sh:k.sh&&Math.max(B.sh,k.sh)),near:B.near*(k.near||1),far:B.far*(k.far||1),crowd:B.crowd*(k.crowd||1),fine:Math.min(B.fine,k.fine??2),lx:Math.min(B.lx||0,k.lx??2)};FINE.value=L.fine;
  o.pr=Math.min(full,q=='high'?2:q=='med'?1.75:1.35)*L.s;const dp=Math.max(o.pr,Math.min(full,B.dp,k.dp||3));for(const m of W3.L.mt||[])m.layers.set(q=='high'?0:1);const cw=Math.floor(w*dp),ch=Math.floor(h*dp);if(canvas.width!=cw||canvas.height!=ch){R.setPixelRatio(dp);R.setSize(w,h,false);o.fresh=1}cam.aspect=w/h;cam.updateProjectionMatrix();
  if(!bloom){bloom=new UnrealBloomPass(new T.Vector2(128,128),.42,.6,1.05);{const m=bloom.materialHighPassFilter,a='vec4 texel = clamp( texture2D( tDiffuse, vUv ), 0.0, 65504.0 );';if(m.fragmentShader.includes(a))m.fragmentShader=m.fragmentShader.replace(a,a+'texel.rgb*=min(1.,2.6/max(max(texel.r,texel.g),max(texel.b,.001)));');else console.warn('bloom clamp missing')}bloom.compositeMaterial.uniforms.bloomStrength.value=bloom.strength;bloom.compositeMaterial.uniforms.bloomRadius.value=bloom.radius;bloom.compositeMaterial.uniforms.bloomTintColors.value=bloom.bloomTintColors;
    const pass=d=>new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,...d});
    const gu={tDiffuse:{value:null},tB:{value:null},uT:W3.TM,uFl:{value:0},uCold:{value:0},uHurt:{value:0},uD:W3.DAWN},gf=`uniform sampler2D tDiffuse,tB;uniform float uT,uCold,uHurt,uD;varying vec2 v;
    uniform float uFl;/*HEAD*/
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 c=v-.5;float r=dot(c,c);vec2 o=c*r*.0022;vec3 t=vec3(texture2D(tDiffuse,v+o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-o).b);/*LIGHT*/;
    t+=texture2D(tB,v).rgb;
    // the drawing format has few steps in the dark: scatter them, or the night sky shows bands
    t*=1.+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*vec3(.014,.014,.028);t=aces(t*(.92+uFl*vec3(.75,.9,1.25)));float l=dot(t,vec3(.299,.587,.114));vec3 sh=mix(vec3(.89,.965,1.13),vec3(1.10,1.005,.91),smoothstep(.08,.62,l));t*=mix(sh,vec3(1.),uD);t=mix(vec3(l),t,1.10);t=mix(t,t*vec3(.82,1.,1.2)+vec3(0.,.012,.03),uCold);t=mix(t,t*vec3(1.2,.55,.5),uHurt*.7);t*=1.-r*1.05;t=pow(max(t,0.),vec3(1./2.2));t=mix(t,t*t*(3.-2.*t),.30);gl_FragColor=vec4(t,1.);}`;grade=pass({uniforms:gu,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:gf});gradeB=gradeBest(gf,gu);o.grade=grade;
    up=pass({defines:{},uniforms:{tDiffuse:{value:null},uS:{value:new T.Vector2()},uK:{value:.5},uT:W3.TM},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 uS;uniform float uK,uT;varying vec2 v;
    vec3 S(vec2 p){return texture2D(tDiffuse,p).rgb;}float L(vec3 c){return dot(c,vec3(.3,.59,.11));}
    void main(){vec2 px=1./uS;
     // the four neighbours give the range the result may not leave
     vec3 m=S(v),n=S(v+vec2(0.,px.y)),s=S(v-vec2(0.,px.y)),r=S(v+vec2(px.x,0.)),l=S(v-vec2(px.x,0.));float ln=L(n),ls=L(s),lr=L(r),ll=L(l),lm=L(m);float hi=max(max(max(ln,ls),max(lr,ll)),lm),lo=min(min(min(ln,ls),min(lr,ll)),lm);vec3 k=m;
     // flat areas are done already; only where there is detail is it worth six or nine more reads
     if(hi-lo>.03){
      // Catmull-Rom from five bilinear reads
      vec2 p=v*uS,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,t0=(c-1.)*px,t3=(c+2.)*px,t12=(c+w2/w12)*px;
      float wa=w12.x*w0.y,wb=w0.x*w12.y,wm=w12.x*w12.y,wd=w3.x*w12.y,we=w12.x*w3.y;
      k=(S(vec2(t12.x,t0.y))*wa+S(vec2(t0.x,t12.y))*wb+S(t12)*wm+S(vec2(t3.x,t12.y))*wd+S(vec2(t12.x,t3.y))*we)/(wa+wb+wm+wd+we);
      float am=uK*(1.-smoothstep(.12,.45,hi-lo));k+=(k-(n+s+r+l)*.25)*am;k=clamp(k,min(min(min(n,s),min(r,l)),m)-.03,max(max(max(n,s),max(r,l)),m)+.03);}
     k+=(fract(sin(dot(v*987.+uT,vec2(12.9,78.2)))*43758.5)-.5)*.016;gl_FragColor=vec4(k,1.);}`});o.up=up;
    // outlines are smoothed at the size the game is drawn, before the picture is enlarged: doing both at once left a dotted line round everyone
    fx=pass({uniforms:T.UniformsUtils.clone(FXAAShader.uniforms),vertexShader:FXAAShader.vertexShader,fragmentShader:FXAAShader.fragmentShader})}
  // Best: lamps and signs bloom wider and brighter
  bloom.compositeMaterial.uniforms.bloomStrength.value=q=='high'?.60:.42;bloom.compositeMaterial.uniforms.bloomRadius.value=q=='high'?.78:.6;
  const W=o.w=Math.floor(w*o.pr),H=o.h=Math.floor(h*o.pr),n=q=='high'&&o.lv<2?4:0;if(n!=ms||mq!=(q=='high')||mq&&(sc.width!=W||sc.height!=H)){/* the depth picture never changes size by itself: make both anew, or the anti-aliased copy of it fails */if(sc){sc.depthTexture?.dispose();sc.dispose()}sc=hdr(W,H,{samples:n,...(q=='high'?{depthTexture:new T.DepthTexture(W,H,T.UnsignedIntType)}:{})});ms=n;mq=q=='high'}ldr??=new T.WebGLRenderTarget(4,4,{depthBuffer:false});ld2??=new T.WebGLRenderTarget(4,4,{depthBuffer:false});ld2.setSize(W,H);sc.setSize(W,H);ldr.setSize(W,H);bloom.setSize(W*.5,H*.5);lux.want=L.lx;if(L.lx){lux.q=L.lx;lux.size(W,H)}up.uniforms.uS.value.set(W,H);up.uniforms.uK.value=.64;rain.set(q,H,cam.fov);fx.uniforms.resolution.value.set(1/W,1/H);fx.uniforms.tDiffuse.value=ldr.texture;
  if(L.m){const z=q=='high'?.75:.5,a=Math.round(w*z),b=Math.round(h*z);if(!rt)rt=hdr(a,b);else rt.setSize(a,b);W3.REF.uR.value=rt.texture;W3.REF.uRefl.value=1}else W3.REF.uRefl.value=0;
  const sh=!!L.sh;if(moon.castShadow!=sh){moon.castShadow=R.shadowMap.enabled=sh;scene.traverse(m=>{if(m.material)[].concat(m.material).forEach(x=>x.needsUpdate=true)})}const z=q=='high'?2048:1024;if(moon.shadow.mapSize.x!=z){moon.shadow.mapSize.set(z,z);moon.shadow.map?.dispose();moon.shadow.map=null}},
 // Build every shader and send every hidden character and effect to the graphics chip while the loading screen is up.
 // Left to happen by itself, each of those is a freeze at the first shot, the first bear, the first of each zombie
 async warm(extra){const g=new T.Group();g.add(...extra);g.position.copy(cam.position);scene.add(g);const t=hdr(8,8),vis=[],fr=[],em=[];R.setRenderTarget(t);try{await Promise.race([R.compileAsync(scene,cam),new Promise(r=>setTimeout(r,9000))])}catch(e){console.warn('warm up',e)}
  scene.traverse(m=>{if(m.isLight||m==W3.L.still)return;let q=m;while(q&&q!=W3.L.still)q=q.parent;if(q)return;if(!m.visible){vis.push(m);m.visible=true}if(m.isInstancedMesh&&!m.count){m.count=1;em.push(m)}if((m.isMesh||m.isSprite)&&m.frustumCulled){fr.push(m);m.frustumCulled=false}});
  const go=()=>{scene.updateMatrixWorld();R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=moon.castShadow;R.setRenderTarget(t);R.render(scene,cam)};
  const L=[...CAST].map(r=>[r.mesh,r.mesh.geometry,r.far,r.near]);for(const l of L)l[0].geometry=l[2];go();for(const l of L)if(l[3])l[0].geometry=l[3];go();for(const l of L)l[0].geometry=l[1];
  vis.forEach(m=>m.visible=false);em.forEach(m=>m.count=0);fr.forEach(m=>m.frustumCulled=true);scene.remove(g);if(o.q=='high')for(const m of[lux.light,lux.smooth,grade,gradeB])quad(m,t);R.setRenderTarget(null);t.dispose();pin()},
 render(){o.fresh=0;if(R.info.programs.length!=pn)pin();o.n=(o.n||0)+1;R.shadowMap.autoUpdate=false;const L=o.L;R.shadowMap.needsUpdate=!!L.sh&&(o.n%L.sh==0||!moon.shadow.map||hypot(cam.position.x-lc.x,cam.position.z-lc.z)>1.5);
  // slide the shadow map in whole texels, or every shadow edge crawls as you walk
  if(R.shadowMap.needsUpdate){const p=moon.position,t=moon.target.position,q=sv.subVectors(p,t),u=48/moon.shadow.mapSize.x;sx.set(q.z,0,-q.x).normalize();sy.crossVectors(q,sx).normalize();for(const a of[sx,sy]){const d=t.dot(a),e=Math.round(d/u)*u-d;t.addScaledVector(a,e);p.addScaledVector(a,e)}}scene.updateMatrixWorld();R.info.autoReset=false;R.info.reset();
  const jump=hypot(cam.position.x-lc.x,cam.position.z-lc.z)>1.5||Math.abs(cam.rotation.y-lc.y)>.2;if(L.m&&(L.m>1||o.n%2||jump)){lc.set(cam.position.x,cam.rotation.y,cam.position.z);mir.projectionMatrix.copy(cam.projectionMatrix);mir.projectionMatrixInverse.copy(cam.projectionMatrixInverse);const S=new T.Matrix4().makeScale(1,-1,1);mir.matrixAutoUpdate=false;mir.matrixWorldAutoUpdate=false;mir.matrixWorld.multiplyMatrices(S,cam.matrixWorld).multiply(new T.Matrix4().makeScale(1,-1,1));mir.matrixWorldInverse.copy(mir.matrixWorld).invert();
   // flipping y twice keeps winding intact; the lookup flips it back
   W3.REF.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse);
   const tm=R.toneMapping,sn=R.shadowMap.needsUpdate;R.toneMapping=T.NoToneMapping;R.shadowMap.needsUpdate=false;const vis=o.vm&&o.vm.visible;if(o.vm)o.vm.visible=false;const cx=cam.position.x,cz=cam.position.z;W3.farCull(cx,cz,L.md+90);W3.nearCull(cx,cz,Math.min(L.md,L.far));R.setRenderTarget(rt);R.clear();R.render(scene,mir);if(o.vm)o.vm.visible=vis;gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.DEPTH_ATTACHMENT]);R.toneMapping=tm;R.shadowMap.needsUpdate=sn}
  {const p=cam.position,hi=p.y>20;W3.farCull(p.x,p.z,hi?1e9:1240);W3.nearCull(p.x,p.z,hi?1e9:L.far)}
  rain.u.uC.value.copy(cam.position);const u=bloom,h=u.renderTargetsHorizontal,v=u.renderTargetsVertical;
  // lux.js fades in and out over a few frames, so a change of step never shows as a jump
  lux.k+=((lux.want?1:0)-lux.k)*.12;if(!lux.want&&lux.k<.03&&gradeB.uniforms.uFo.value.y<.02||o.q!='high'||!sc.depthTexture)lux.k=0;const lx=lux.k>0;if(lx)for(let i=0;i<4;i++){li[i]=o.pool[i].intensity;o.pool[i].intensity*=1-.2*lux.k}sc.resolveDepthBuffer=lx;
  R.setRenderTarget(sc);R.clear();R.render(scene,cam);
  // depth is finished with: telling the chip saves it writing the whole thing out to memory
  if(!sc.samples&&!lx)gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.DEPTH_ATTACHMENT]);
  const tm=R.toneMapping;R.toneMapping=T.NoToneMapping;u.highPassUniforms.tDiffuse.value=sc.texture;u.highPassUniforms.luminosityThreshold.value=u.threshold;quad(u.materialHighPassFilter,u.renderTargetBright);let a=u.renderTargetBright;
  for(let i=0;i<u.nMips;i++){const m=u.separableBlurMaterials[i],c=m.uniforms;c.colorTexture.value=a.texture;c.direction.value=UnrealBloomPass.BlurDirectionX;quad(m,h[i]);c.colorTexture.value=h[i].texture;c.direction.value=UnrealBloomPass.BlurDirectionY;quad(m,v[i]);a=v[i]}
  
  if(lx){const T_=W3.TM.value,dt=Math.min(.1,Math.max(0,T_-t0));t0=T_;for(let i=0;i<4;i++)o.pool[i].intensity=li[i];const g=gradeB.uniforms;lux.tDp.value=g.tDp.value=sc.depthTexture;lux.aim(dt,T_);quad(lux.light,lux.A);lux.smooth.uniforms.tL.value=lux.A.textures[0];lux.smooth.uniforms.tA.value=lux.A.textures[1];quad(lux.smooth,lux.B);g.tL.value=lux.B.textures[0];g.tA.value=lux.B.textures[1];g.uJ.value.copy(lux.uJ.value);g.uK.value=lux.k;g.uH.value.set(1/lux.A.width,1/lux.A.height);g.uAs.value=cam.aspect;g.uFo.value.x+=(o.foc.d-g.uFo.value.x)*.15;g.uFo.value.y+=((lux.want?o.foc.k:0)-g.uFo.value.y)*.10}
  quad(u.compositeMaterial,h[0]);grade.uniforms.tDiffuse.value=sc.texture;grade.uniforms.tB.value=h[0].texture;quad(lx?gradeB:grade,ldr);quad(fx,ld2);up.uniforms.tDiffuse.value=ld2.texture;quad(up,null);R.toneMapping=tm}};return o}
