// Weather that lives: dusk, drizzle, downpour, a real thunderstorm over the North Shore, and fog that rolls in off the harbour.
// Also the two things the sky does for you: it answers the bear, and now and then it takes the lights out, block by block.
import * as T from 'three';
const {sin,cos,abs,max,min,hypot,floor,exp,PI}=Math,rand=(a,b)=>a+Math.random()*(b-a),cl=(v,a=0,b=1)=>max(a,min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
// ---- two numbers every material in the city can read: the fog bank, and which blocks have power
// ROLL how thick, how far south its edge is, the clock, how strongly lightning lights it. DARK where the failure began, how far it has got, 1 to flicker
export const ROLL=new Float32Array(4),DARK=new Float32Array(4);
const CELL=34,SPREAD=52;
{const c=T.ShaderChunk,put=(k,a,b)=>{if(c[k].includes(a))c[k]=c[k].replace(a,b);else console.warn('fog patch missing',k)};
 put('fog_pars_vertex','varying float vFogDepth;','varying float vFogDepth;varying vec3 vFogW;');put('fog_vertex','vFogDepth = - mvPosition.z;','vFogDepth=-mvPosition.z;vFogW=cameraPosition+mvPosition.xyz*mat3(viewMatrix);');
 c.fog_pars_fragment=`#ifdef USE_FOG
 varying vec3 vFogW;uniform vec4 uRoll,uDark;
 float pwr(vec2 p){if(uDark.z<=0.)return 1.;vec2 i=floor(p/${CELL}.);float h=fract(i.x*.618034+i.y*.754878),k=uDark.z-distance((i+.5)*${CELL}.,uDark.xy)-h*${SPREAD}.;return k<=0.?1.:k<16.&&uDark.w>0.?mix(.03,.8,step(.55,fract(k*.19+h*5.))):.03;}
 #else
 #define pwr(p) 1.
 #endif
 `+c.fog_pars_fragment;
 put('fog_fragment','gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',`
 #ifdef ON_GRID
 gl_FragColor.rgb*=pwr(vFogW.xz);
 #endif
 vec3 fogC=fogColor;
 if(uRoll.x>.002){float y0=max(cameraPosition.y,0.)*.30,y1=max(vFogW.y,0.)*.30,dy=y1-y0,av=abs(dy)>.02?(exp(-y0)-exp(-y1))/dy:exp(-y0),t=uRoll.z;vec2 q=vFogW.xz;
  float w=.56+.44*sin(q.x*.071+t*.31+2.1*sin(q.y*.033-t*.10))*sin(q.y*.058-t*.24+1.7*sin(q.x*.027+t*.07));float f=smoothstep(uRoll.y+34.*(w-.5),uRoll.y-60.,q.y);
  float g=1.-exp(-uRoll.x*av*w*f*min(vFogDepth,110.));fogC=mix(fogColor,vec3(.30,.32,.39)*(1.+uRoll.w*2.),g);fogFactor=1.-(1.-fogFactor)*(1.-g);}
 #ifdef ADD_FOG
 gl_FragColor.rgb*=1.-fogFactor;
 #else
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogC,fogFactor);
 #endif
 `);
 for(const k in T.ShaderLib){const u=T.ShaderLib[k].uniforms;if(u?.fogColor){u.uRoll={value:ROLL};u.uDark={value:DARK}}}}
// the same sum for the lamps' own light
export const power=(x,z)=>{if(DARK[2]<=0)return 1;const i=floor(x/CELL),j=floor(z/CELL),h=((i*.618034+j*.754878)%1+1)%1,k=DARK[2]-hypot((i+.5)*CELL-DARK[0],(j+.5)*CELL-DARK[1])-h*SPREAD;return k<=0?1:.03};
// ---- light drawn as ribbons that face you: the bolt, and the sparks off a broken power box
export class Ribbon{constructor(scene,cap){this.cap=cap;this.n=0;const g=this.g=new T.BufferGeometry(),I=new Uint16Array(cap*6);this.p=new Float32Array(cap*12);this.o=new Float32Array(cap*16);this.b=new Float32Array(cap*12);for(let i=0;i<cap;i++)I.set([0,1,2,1,3,2].map(k=>k+i*4),i*6);
  g.setAttribute('position',new T.BufferAttribute(this.p,3));g.setAttribute('o',new T.BufferAttribute(this.o,4));g.setAttribute('b',new T.BufferAttribute(this.b,3));g.setIndex(new T.BufferAttribute(I,1));g.setDrawRange(0,0);
  this.u={uC:{value:new T.Color('#8fb4ff')},uK:{value:0},uG:{value:1}};this.m=new T.Mesh(g,new T.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,side:2,blending:T.AdditiveBlending,toneMapped:false,
   vertexShader:'attribute vec4 o;attribute vec3 b;varying vec3 v;varying float x;void main(){vec4 p=viewMatrix*vec4(position,1.),q=viewMatrix*vec4(o.xyz,1.);vec3 d=q.xyz-p.xyz;d/=max(length(d),1e-4);if(o.w<0.)d=-d;float s=abs(o.w)>1.5?1.:-1.;vec3 n=normalize(cross(d,normalize(p.xyz)));p.xyz+=n*s*b.y;x=s;v=b;gl_Position=projectionMatrix*p;}',
   fragmentShader:'varying vec3 v;varying float x;uniform vec3 uC;uniform float uK,uG;void main(){float a=abs(x),h=1.-a;vec3 c=uC*h*h*h*.55+(uC*.35+vec3(1.))*smoothstep(.20,.03,a)*2.2;gl_FragColor=vec4(c*v.z*uK*step(v.x,uG),1.);}'}));
  this.m.frustumCulled=false;this.m.renderOrder=43;this.m.visible=false;scene.add(this.m)}
 clear(){this.n=0}
 seg(ax,ay,az,bx,by,bz,w,al,br){if(this.n>=this.cap)return;const i=this.n++,P=this.p,O=this.o,B=this.b;for(let k=0;k<4;k++){const a=k<2,j=i*4+k;P[j*3]=a?ax:bx;P[j*3+1]=a?ay:by;P[j*3+2]=a?az:bz;O[j*4]=a?bx:ax;O[j*4+1]=a?by:ay;O[j*4+2]=a?bz:az;O[j*4+3]=(k%2?2:1)*(a?1:-1);B[j*3]=al;B[j*3+1]=w;B[j*3+2]=br}}
 done(){for(const k of['position','o','b'])this.g.attributes[k].needsUpdate=true;this.g.setDrawRange(0,this.n*6)}
 // a crooked line that throws off smaller ones
 fork(ax,ay,az,bx,by,bz,w,br,n,depth,al=0,sp=1){const L=hypot(bx-ax,by-ay,bz-az),j=L/n*.55;let x=ax,y=ay,z=az,dx=0,dz=0;for(let i=1;i<=n;i++){const u=i/n,k=i==n?0:1;dx+=rand(-j,j)*k;dz+=rand(-j,j)*k;const e=k*(1-u*.3),X=lerp(ax,bx,u)+dx*e,Y=lerp(ay,by,u)+rand(-j,j)*.4*k,Z=lerp(az,bz,u)+dz*e,A=al+u*sp;this.seg(x,y,z,X,Y,Z,w*(1-.35*u),A,br*(depth?1:1-u*.75));
   if(depth&&i>1&&i<n-1&&Math.random()<.34){const q=L*rand(.14,.36),a=rand(0,6.28),s=rand(.45,.9);this.fork(X,Y,Z,X+cos(a)*q*s,Y-q*rand(.45,.9),Z+sin(a)*q*s,w*.62,br*.55,max(4,n>>1),depth-1,A,sp*.45)}x=X;y=Y;z=Z}}}
// name, seconds, then where each of these is heading: rain, how heavy, wind, cloud, haze, fog bank, lightning
const PH=[['dusk',70,0,0,.35,0,0,0,0],['drizzle',50,.3,0,.6,.35,.2,0,0],['rain',45,.7,.25,1.3,.62,.3,0,0],['downpour',40,1,.75,2.6,.88,.45,0,.12],['storm',90,1,1,4.4,1,.4,0,1],['easing',40,.5,.15,1.6,.6,.3,0,.12],['fog',90,.0,0,.4,.42,.5,1,0],['lifting',30,0,0,.5,.12,.15,.0,0]],CYC=PH.reduce((a,p)=>a+p[1],0),KEY=['rain','heavy','wind','cloud','haze','bank','bolt'],RATE=[.09,.10,.12,.055,.05,.05,.3];
const h1=n=>{const v=sin(n*127.1+31.7)*43758.5453;return v-floor(v)};
export class Storm{
 // c: X the renderer, P, snd, opt, W3, link() true while phones are linked, out(d) tells every phone, boxes() power boxes near you, warden()
 constructor(c){this.c=c;const X=c.X;this.w={};for(const k of KEY)this.w[k]=0;this.w.cloud=.3;this.w.rain=.3;this.t0=98;this.t=0;this.name='';this.e=0;this.au=0;this.auT=99;this.d={r:0,t:0,on:0};this.slot=0;this.th=[];this.near=0;
  this.bolt=new Ribbon(X.scene,420);
  // the sky learns three things: cloud that shuts, light behind it, and the aurora
  const m=X.world.sky.material,u=this.u={uCl:{value:0},uBo:{value:new T.Vector4(0,0,-1,0)},uAu:{value:new T.Vector4()},uAC:{value:new T.Color('#6cc8ff')}};Object.assign(m.uniforms,u);this.k0=m.uniforms.uSkyK;const a='vec3 r=normalize(vec3(.93,.34,-.18));',b='uniform float uT,uD,uSkyK;';if(!m.fragmentShader.includes(a)||!m.fragmentShader.includes(b))console.warn('sky patch missing');
  m.fragmentShader=m.fragmentShader.replace(b,b+'uniform float uCl;uniform vec4 uBo,uAu;uniform vec3 uAC;').replace(a,`if(uCl>.01||uBo.w>.004){vec2 q=d.xz/(h+.20);float n=fn(q*1.5+vec2(uT*.021,uT*.013))*.55+fn(q*3.7-vec2(uT*.03,0.))*.30+fn(q*8.1+uT*.04)*.15;float k=uCl*smoothstep(.86-uCl*.8,1.02-uCl*.52,n+.12);c=mix(c,vec3(.020,.026,.040)*(.45+2.2*n*n)+c*.16,k);
  if(uBo.w>.004){float g=acos(clamp(dot(d,uBo.xyz),-1.,1.));c+=vec3(.50,.64,1.)*uBo.w*(exp(-g*2.6)*(.10+1.9*n*n)+.055*n);}}
 if(uAu.x>.004&&d.y>.015){vec3 A=vec3(0.);vec2 b=d.xz/(d.y+.16);float t=uT*.10,jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  // curtains: the folds of a slow field of noise, seen from below at one height after another
  for(int i=0;i<AUN;i++){float k=(float(i)+jt)/float(AUN);vec2 q=b*(.80+k*.30)*vec2(.55,.80)+uAu.zw;q+=vec2(fn(q*.8+t)-.5,fn(q*.8-t+7.)-.5)*1.5;float l=abs(fn(q*.9+vec2(t*.8,3.))-.5),l2=abs(fn(q*1.3+vec2(9.,t*.6))-.5),ry=.30+.95*pow(fn(vec2(q.x*7.-q.y*3.,t*9.+q.y*.5)),1.6);float e=(exp(-l*30.)+.55*exp(-l2*38.))*ry*exp(-k*1.7)*smoothstep(0.,.10,k+.03);A+=mix(mix(mix(vec3(.20,1.,.55),uAC,.62),uAC*1.1,k*2.),vec3(.50,.20,1.),smoothstep(.35,1.,k))*e;}
  // it opens from straight above him, a ripple running ahead of it
  float r=length(b),f=uAu.y*2.6,m_=smoothstep(f+.2,f-1.4,r)+1.3*exp(-pow((r-f)*1.6,2.));c=c*(1.-.35*uAu.x)+A*(3.4/float(AUN))*uAu.x*m_*smoothstep(.015,.14,d.y)*(.8+.4*exp(-r*.5));}
 `+a);m.defines={...m.defines,AUN:c.low?6:11};m.needsUpdate=true;
  // what goes dark in a power failure, and light that fog should swallow
  X.scene.traverse(o=>{for(const q of[].concat(o.material||[]))if(q.isMeshBasicMaterial||q.isPointsMaterial){const d={...q.defines};if(q.blending==T.AdditiveBlending)d.ADD_FOG=1;if(q==X.world.glow||q.userData.grid||X.world.signs.some(s=>s.material==q))d.ON_GRID=1;q.defines=d;q.needsUpdate=true}});
  this.rim0=X.rim.position.clone();this.rimC=X.rim.color.clone();this.rimI=X.rim.intensity;this.moonI=X.moon.intensity;this.moonC=X.moon.color.clone();this.envI=X.scene.environmentIntensity;this.fog0=X.scene.fog.density;this.blue=new T.Color('#b4ccff');this.v=new T.Vector3()}
 // where in the cycle we are. Linked phones go by the clock on the wall, so friends stand in the same rain
 clock(){return this.c.link()?Date.now()/1000:this.t+this.t0}
 phase(){let t=this.clock()%CYC;for(const p of PH){if(t<p[1])return p;t-=p[1]}return PH[0]}
 // jump to a kind of weather (tests and pictures)
 set(n,now=1){let t=0;for(const p of PH){if(p[0]==n)break;t+=p[1]}this.t0=t+1-this.t;const p=this.phase();if(now)KEY.forEach((k,i)=>this.w[k]=p[i+2]);if(p[7])this.bk=now?60:-240}
 // lightning over the mountains: from is the compass angle, far the distance in metres
 strike(a,far,at){const B=this.bolt,C=this.c.X.cam.position;B.clear();if(at){this.dir=[at[0]-C.x,at[2]-C.z];B.fork(at[0]+rand(-14,14),at[1]+95,at[2]+rand(-14,14),at[0],at[1],at[2],.62,1.25,22,2)}else{const D=2500,x=C.x+sin(a)*D,z=C.z-cos(a)*D,s=rand(-520,520);this.dir=[x-C.x,z-C.z];B.fork(x+s,1900,z+rand(-200,200),x,rand(200,380),z,58,1.1,26,2);if(Math.random()<.45)B.fork(x+s,1900,z,x-s*rand(.8,1.6),rand(420,700),z,40,.7,18,1)}
  B.done();const l=hypot(...this.dir)||1;this.dir[0]/=l;this.dir[1]/=l;this.bt=0;this.bp=at?1.15:cl(1.25-far/9000,.55,1);this.th.push([this.t+(at?.10:far/340),at?1.25:cl(1.15-far/6200,.3,1)])}
 // the aurora answers: colour of his aura, from right above him
 aurora(col){this.auT=0;this.u.uAC.value.set(col);this.u.uAu.value.z=rand(0,30);this.u.uAu.value.w=rand(0,30)}
 dark(x,z,far=270){if(this.d.r>0)return;DARK[0]=x;DARK[1]=z;this.d={r:.1,t:0,on:1,far}}
 tick(dt,o){const c=this.c,{X,P,opt,W3}=c,w=this.w,calm=!!opt.calm;this.t+=dt;const p=this.phase();this.name=p[0];const dawn=1-W3.DAWN.value;
  for(let i=0;i<7;i++){const k=KEY[i];w[k]+=(p[i+2]-w[k])*(1-exp(-RATE[i]*dt))}
  const wet=opt.rain!==false&&!o.snow;X.rain.next=w.rain<.02?0:w.rain;const g=this.gust=w.wind*(1+.45*sin(this.t*.53)+.3*sin(this.t*1.31+1));X.rain.blow(g,wet?w.heavy:0,this.e,dt*(1-o.hold));
  // ---- lightning: in linked games every phone reads the same dice off the same clock
  const q=this.clock(),sl=floor(q/9);if(sl!=this.slot){this.slot=sl;const r=h1(sl);this.go=0;if(wet&&o.play&&!P.cast&&r<w.bolt*.85)this.go=q+h1(sl+.5)*4}
  if(this.go&&q>this.go){this.go=0;if(wet&&o.play){const n=h1(sl+.21);this.strike((n-.5)*1.7,1100+h1(sl+.77)*3600)}}
  // once a storm, one comes down in the street, and the lights go with it
  if(p[0]!='storm')this.hitS=0;else if(!this.hitS&&w.bolt>.8&&wet&&o.play&&!o.busy&&c.warden()&&(this.near-=dt)<0){this.near=2;const b=c.box();if(b){this.hitS=1;c.out({k:'bolt',i:b.i})}}
  let e=0;if(this.bt!=null){const t=this.bt+=dt;e=calm?.2*sin(min(1,t/1.5)*PI):t<.05?t/.05:max(exp(-(t-.05)*9),t>.17?.62*exp(-(t-.17)*4.2)*cl((t-.17)/.05):0);e*=this.bp;const B=this.bolt;B.m.visible=t<.75&&!calm||calm&&t<1.2;B.u.uG.value=cl(t/.055)*1.05;B.u.uK.value=calm?e*1.6:min(1.25,e*1.3);if(t>1.6){this.bt=null;B.m.visible=false;e=0}}this.e=e;
  for(let i=this.th.length;i--;)if(this.t>this.th[i][0]){const v=this.th.splice(i,1)[0][1];if(o.play){c.snd('thunder',null,null,v);if(v>1.1){c.snd('slam',null,null,.8);c.bump(.5)}}}
  // ---- the light of the day so far
  const cd=w.cloud*dawn,mv=lerp(1,.42,cd),D=this.dir||[0,-1],fl=e*(calm?.35:1);X.grade&&(X.grade.uniforms.uFl.value=fl*.16);
  X.rim.color.copy(this.rimC).lerp(this.blue,cl(fl*4));X.rim.intensity=this.rimI*lerp(1,.30,cd)*(1-cl(fl*4))+fl*4.6;if(fl>.02)X.rim.position.set(D[0]*70,34,D[1]*70);else X.rim.position.copy(this.rim0);
  X.moon.intensity=this.moonI*mv+fl*4.2;X.moon.color.copy(this.moonC).lerp(this.blue,cl(fl*2));if(fl>.14&&X.moon.castShadow)X.moon.position.set(X.moon.target.position.x+D[0]*58,46,X.moon.target.position.z+D[1]*58);
  X.hemi.intensity*=lerp(1,.80,cd)*(1+fl*1.1);X.scene.environmentIntensity=this.envI*lerp(1,.78,cd)*(1+fl*1.5);const F=X.scene.fog;F.density=this.fog0*(1+w.haze*1.7*dawn);F.color.lerp(this.v3??=new T.Color('#141a24'),.6*cd);if(fl>.01)F.color.multiplyScalar(1+fl*2.6);
  this.k0.value=lerp(.40,.24,cd);this.u.uCl.value=cd;this.u.uBo.value.set(D[0]*.93,.36,D[1]*.93,fl*1.15);
  // ---- the bank comes in from the north and leaves the same way it came
  {const C=X.cam.position.z;if(p[7]){this.bk=(this.bk??-240)+dt*7.5}else this.bk=min(this.bk??-240,400)-dt*(w.bank<.03?1e3:6);if(this.bk<-240)this.bk=-240;if(this.bk>-240&&this.bz==null)this.bz=C;if(this.bk<=-240)this.bz=null;ROLL[0]=.21*w.bank*dawn;ROLL[1]=(this.bz??C)+this.bk;ROLL[2]=this.t;ROLL[3]=fl}
  // ---- aurora: seven seconds to open, then it lingers
  if(this.auT<26){const t=this.auT+=dt,k=cl(t/1.2)*cl((26-t)/9);this.u.uAu.value.x=k*(calm?.75:1);this.u.uAu.value.y=t*.62;const a=k*.55;X.hemi.color.lerp(this.u.uAC.value,a*.25);X.hemi.intensity*=1+a*.45}else this.u.uAu.value.x=0;
  // ---- the power failure: out block by block, and back the same way
  {const d=this.d;if(d.r>0){d.t+=dt;if(d.on)d.r=min(d.far,d.r+dt*42);if(d.t>44)d.on=0;if(!d.on)d.r-=dt*36;const r0=DARK[2];DARK[2]=max(0,d.r);DARK[3]=calm?0:1;const n=floor(d.r/38);if(n!=d.n){d.n=n;if(d.r<d.far&&o.play)c.snd('thud',DARK[0]+rand(-20,20),DARK[1]+rand(-20,20),.9,.55)}}else DARK[2]=0}
  if(DARK[2]>0)for(const l of X.pool)if(l.color.g>.4)l.intensity*=power(l.position.x,l.position.z)}
}
