// What people are made of. Skin lets light in and glows a little where it thins, cloth has a weave and a nap, hair shines along its
// strands, eyes are wet, and rain soaks all of it. One shader for everybody, living or dead, so a crowd never waits for another to build.
// uFine (gfx.js) is 2 on Best: running drops, pores and thread up close, a second highlight in the hair, wounds with real depth.
import * as T from 'three';
import {FIG,skinTex} from './figs.js';
import {FINE} from './gfx.js';
import {WOOD} from './frost.js';
const PI=Math.PI,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const RIM={value:new T.Color('#ff9a5c').multiplyScalar(.3)};
// x how soaked everyone is, y the clock for running drops, z how hard it is raining right now
export const WET={value:new T.Vector3()};
// cloth soaks through in half a minute and takes two to dry
export const weather=(dt,rain,snow)=>{const w=WET.value,a=clamp(rain*(1-.6*snow)*1.35);w.x+=(a-w.x)*(1-Math.exp(-dt*(a>w.x?.11:.025)));w.y=(w.y+dt)%900;w.z=a};
// ---------------- the dead's own dirt. One small texture carries four patterns: r grain, g cracks and veins,
// b blotches, a blood spatter. Every zombie reads it from a different place, so no two are stained alike
let gt;const grimeTex=()=>{if(gt)return gt;const n=256,d=new Uint8Array(n*n*4);let s=77;const R=()=>(s=s*16807%2147483647)/2147483647;
 const lay=(cells,oct,ridge)=>{const h=new Float32Array(n*n);let am=1,tot=0;for(let o=0,c=cells;o<oct;o++,c*=2){const v=Float32Array.from({length:c*c},R),g=n/c;for(let y=0;y<n;y++){const b=y/g,j=b|0,w0=b-j,w=w0*w0*(3-2*w0),J=(j+1)%c*c;for(let x=0;x<n;x++){const a=x/g,i=a|0,u0=a-i,u=u0*u0*(3-2*u0),I=(i+1)%c;let q=(v[j*c+i]*(1-u)+v[j*c+I]*u)*(1-w)+(v[J+i]*(1-u)+v[J+I]*u)*w;if(ridge)q=1-Math.abs(2*q-1);h[y*n+x]+=q*am}}tot+=am;am*=.55}let lo=9,hi=-9;for(let i=0;i<n*n;i++){h[i]/=tot;lo=Math.min(lo,h[i]);hi=Math.max(hi,h[i])}for(let i=0;i<n*n;i++)h[i]=(h[i]-lo)/(hi-lo);return h};
 const g1=lay(32,3),g2=lay(8,3,1),g3=lay(4,4),sp=new Float32Array(n*n);
 const dab=(cx,cy,rx,ry,a,v)=>{const m=Math.ceil(Math.max(rx,ry)*1.3),c=Math.cos(a),q=Math.sin(a);for(let y=-m;y<=m;y++)for(let x=-m;x<=m;x++){const u=(x*c+y*q)/rx,w=(y*c-x*q)/ry,l=Math.hypot(u,w);if(l<1.15){const i=((cy+y|0)+n*4)%n*n+((cx+x|0)+n*4)%n;sp[i]=Math.max(sp[i],v*clamp((1.15-l)*4))}}};
 for(let k=0;k<13;k++){const x=R()*n,y=R()*n,b=5+R()*13;for(let i=0;i<7;i++)dab(x+(R()-.5)*b,y+(R()-.5)*b,b*(.4+R()*.5),b*(.3+R()*.4),R()*6,.75+.25*R());for(let i=0;i<26;i++){const a=R()*6.28,l=b*(1+R()*2.4);dab(x+Math.cos(a)*l,y+Math.sin(a)*l,1+R()*2.6,.7+R()*1.2,a,.6+.4*R())}if(R()<.7)dab(x,y+b*1.6,1.2+R()*1.6,b*(1+R()*1.3),0,.85)}
 for(let i=0;i<n*n;i++){d[i*4]=g1[i]*255;d[i*4+1]=g2[i]*255;d[i*4+2]=g3[i]*255;d[i*4+3]=sp[i]*255}
 gt=new T.DataTexture(d,n,n);gt.wrapS=gt.wrapT=T.RepeatWrapping;gt.magFilter=T.LinearFilter;gt.minFilter=T.LinearMipmapLinearFilter;gt.generateMipmaps=true;gt.anisotropy=4;gt.needsUpdate=true;return gt};
// what you only see up close, shared by everyone: r cloth weave, g skin pores and creases, b leather grain, a standing drops
let dt_;export const closeTex=()=>{if(dt_)return dt_;const n=256,d=new Uint8Array(n*n*4);let s=41;const R=()=>(s=s*16807%2147483647)/2147483647;
 const pts=G=>{const P=[];for(let y=0;y<G;y++)for(let x=0;x<G;x++)P.push([(x+R())/G*n,(y+R())/G*n,R()]);return(x,y)=>{let m=1e9,m2=1e9,id=0;const cx=Math.floor(x/n*G),cy=Math.floor(y/n*G);for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const p=P[(cy+j+G)%G*G+(cx+i+G)%G];let dx=Math.abs(x-p[0]),dy=Math.abs(y-p[1]);dx=Math.min(dx,n-dx);dy=Math.min(dy,n-dy);const q=dx*dx+dy*dy;if(q<m){m2=m;m=q;id=p[2]}else if(q<m2)m2=q}return[Math.sqrt(m),Math.sqrt(m2),id]}},A=pts(18),B=pts(26),C=pts(11);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*16,v=y/n*16,o=(Math.floor(u)+Math.floor(v))%2,a=o?u%1:v%1,b=o?v%1:u%1,th=Math.pow(Math.sin(a*PI),.6)*(.72+.28*Math.sin(b*PI)),fz=R(),[p,q]=A(x,y),e=q-p,[l,m]=B(x,y),[r,,h]=C(x,y),dr=2.5+h*h*7,k=(y*n+x)*4;
  d[k]=255*clamp(th*.86+fz*.14);d[k+1]=255*clamp(.18+.82*clamp(e/5)-.3*clamp(1-p/2)+(fz-.5)*.12);d[k+2]=255*clamp(clamp((m-l)/3.2)**.6*.9+.1*fz);d[k+3]=255*Math.sqrt(clamp(1-(r/dr)**2))}
 dt_=new T.DataTexture(d,n,n);dt_.wrapS=dt_.wrapT=T.RepeatWrapping;dt_.generateMipmaps=true;dt_.minFilter=T.LinearMipmapLinearFilter;dt_.magFilter=T.LinearFilter;dt_.anisotropy=4;dt_.needsUpdate=true;return dt_};
// where a figure's hair grows from
const CR={};const crown=k=>CR[k]??=(()=>{const p=[0,0,0],b=k&&FIG[k]?.bones,at=b&&Object.fromEntries(b.map(q=>[q[0],q]));for(let q=at?.head;q;q=at[q[1]])for(let i=0;i<3;i++)p[i]+=q[2][i];return new T.Vector3(0,p[1]+.155,p[2]+.02)})();
const HEAD=`
 varying vec4 vAux;flat varying float vSl,vLo;varying vec3 vBP,vBN;varying vec2 vMU;uniform vec3 uCoat,uLeg,uTone,uHair,uGlow,uRim,uFill,uCrn,uPatC,uWet;uniform float uPlain,uIce,uHit,uMess,uFrost,uLive,uRel,uFine,uWood,uSoft;uniform sampler2D uN,uMap,uHgt,uCl;uniform vec4 uSeed,uPat;float wt,eyG,cl_,bd_,wF,dSk,dHr,dCl;vec3 sss,hT,hN;
 vec2 flat_(vec3 p){vec3 w=abs(vBN);return w.y>max(w.x,w.z)*1.15?p.xz:w.x<w.z?p.xy:p.zy;}
 vec4 tri(vec3 p,float s){return texture2D(uN,flat_(p)*s+uSeed.xy);}
 // printed and woven patterns, laid along the body and along each sleeve
 float pattern(vec3 p){float x=abs(p.x),arm=step(.2,x),l=mix(p.y,(p.y-x)*.707,arm)*uPat.y,c=mix(p.x,(x+p.y)*.707,arm)*uPat.y,k=uPat.x;
  if(k<1.5)return smoothstep(.40,.46,abs(fract(l)-.5)*2.*.9+.05);
  if(k<2.5){float a=step(.5,fract(l)),b=step(.5,fract(c));return(a+b)*.42+.16*step(.88,fract(l+.2))+.16*step(.88,fract(c+.2));}
  if(k<3.5)return mix(step(.0,p.y-uPat.z),1.,arm);
  return smoothstep(.80,.90,abs(fract(c*1.6)-.5)*2.);}`;
const COL=`
 vec4 tx=texture2D(uMap,vMU);diffuseColor.a=tx.a;vec4 A=tri(vBP,1.55),B=tri(vBP+uSeed.www,6.5);vec3 col=tx.rgb*diffuseColor.rgb;sss=vec3(0.);eyG=0.;bd_=0.;bool isS=vSl>.5&&vSl<1.5,isC=vSl>1.5&&vSl<2.5,isH=vSl>2.5&&vSl<3.5,isE=vSl>3.5;
 float zv=vViewPosition.z,nr_=uFine>1.5?1.-smoothstep(1.2,4.5,zv):0.;vec3 up3=(viewMatrix*vec4(0.,1.,0.,0.)).xyz,gN=normalize(vNormal);float up_v=dot(gN,up3);
 wF=uWet.x*(1.-uIce)*(isE?0.:clamp(.62+.5*up_v+(A.b-.5)*.9,0.,1.));
 {vec2 q=flat_(vBP);vec4 D=texture2D(uCl,q*(isS?26.:isC&&vAux.y<.01?19.:31.));cl_=isS?D.g:isC&&vAux.y<.01?D.r:isH||isE?.62:mix(.62,D.b,.8*(1.-vAux.y));
  // thread, pores and grain at their real size, for whoever is close enough to see them
  if(nr_>0.){vec2 gx=dFdx(q),gy_=dFdy(q);float s2=isS?71.:isC&&vAux.y<.01?58.:83.;vec4 E=textureGrad(uCl,q*s2,gx*s2,gy_*s2);cl_=mix(cl_,cl_*.5+.5*(isS?E.g:isC&&vAux.y<.01?E.r:E.b),nr_*(isH||isE?0.:.75));
   // rain standing on skin and leather, and running down it
   if(wF>.05&&!isC&&!isH&&!isE){bd_=textureGrad(uCl,q*17.+uSeed.zw,gx*17.,gy_*17.).a*smoothstep(.40,.62,B.b)*.8;
    vec2 r=vec2(q.x*78.,vBP.y*9.+uWet.y*.6);float id=fract(sin(floor(r.x)*12.9898+uSeed.x*7.)*43758.5453);r.y+=id*9.+uWet.y*id*.8;r.x=fract(r.x)-.5+.22*sin(vBP.y*60.+id*40.);float f=fract(r.y),hd=smoothstep(.30,0.,length(vec2(r.x,(f-.12)*3.2))),tl=smoothstep(.16,.02,abs(r.x))*smoothstep(.95,.15,f)*step(.12,f)*.45;bd_=max(bd_,max(hd,tl)*step(.55,id)*step(w_side(vBN),.75)*uWet.z);bd_*=nr_*smoothstep(.05,.4,wF);}}
  col*=isS?mix(.80+.26*cl_,.93+.10*cl_,uLive):.62+.58*cl_;}
 float dd=1.-uLive,red=dd*smoothstep(.004,.035,col.r-3.*max(col.g,col.b))*smoothstep(.2,.11,col.r);wt=red*.9;
 if(isH)col*=uHair*(.80+.45*B.r);
 if(isS){vec3 q=col*uTone;q*=mix(vec3(1.),vec3(1.07,.93,.90),(A.b-.4)*1.2*uLive);col=mix(q,col,red);sss=mix(vec3(.30,.085,.055),vec3(.20,.085,.055),uLive)*(1.-red);}
 else if(isC){vec3 dye=vLo>.5?uLeg:uCoat;if(uPat.w>0.&&vLo<.5)dye=mix(dye,uPatC,pattern(vBP)*uPat.w);vec3 q=mix(col,vec3(dot(col,vec3(.4,.4,.2))),uPlain)*dye;col=mix(q,col,red*dd);col*=.86+.28*B.r;}
 else if(isE){eyG=dd*smoothstep(.10,.30,col.g)*smoothstep(-.02,.05,col.g-col.r*.9);wt=1.;}
 float bl=dd*(1.-red)*smoothstep(.52,.7,A.a*(.4+.6*smoothstep(.4,1.35,vBP.y)))*uMess*(isE?0.:1.);col=mix(col,vec3(.075,.0035,.003),bl*.88);wt=max(wt,bl*.8);
 // wet through: cloth and hair go dark, skin only a touch
 col*=1.-wF*(isC?.44:isH?.42:isS?.07:.16);
 float ck=smoothstep(.8,.97,B.g)*uIce,fz=max(uIce,uFrost*smoothstep(.42,.85,A.b*.62+max(0.,vBN.y)*.45+B.r*.22)*(isE?0.:1.));{float th=smoothstep(.35,.80,A.b),up_=clamp(vBN.y*.6+.4,0.,1.);vec3 dp=mix(vec3(.018,.10,.21),vec3(.12,.36,.52),th);dp=mix(dp,col*vec3(.45,.75,1.)+vec3(.01,.05,.09),.38);vec3 fw=vec3(.66,.84,.94);float fro=smoothstep(.50,.92,B.r*.55+up_*.45+A.b*.25);vec3 ic=mix(dp,fw,fro*.62)+ck*vec3(.30,.42,.48);
  // held by the earth: bark in long ridges, moss on whatever faces up, sap showing in the cracks
  if(uWood>.5){vec4 R=texture2D(uN,vec2(atan(vBP.x,-vBP.z)*1.1+uSeed.x,vBP.y*.55));float rd=smoothstep(.30,.78,R.r*.6+R.b*.5);vec3 bk=mix(vec3(.030,.018,.010),vec3(.20,.125,.070),rd);bk=mix(bk,vec3(.10,.19,.035)*(.6+.8*B.r),smoothstep(.42,.72,A.b*.55+up_*.42)*.85);ic=bk+ck*vec3(.30,.36,.05);}
  col=mix(col,ic,fz*.95);}diffuseColor.rgb=col;
 dSk=isS?(1.-fz)*(1.-.7*max(red,bl)):0.;dHr=isH?1.-fz:0.;dCl=isC&&vAux.y<.01?(1.-fz)*(1.-wF*.8):0.;`;
const NRM=`
 {vec3 dp1=dFdx(-vViewPosition),dp2=dFdy(-vViewPosition);vec2 d1=dFdx(vMU),d2=dFdy(vMU);if(isH||vSl<.5&&vAux.y>.04&&vAux.y<.08)normal*=faceDirection;vec2 sl=texture2D(uHgt,vMU).ra*2.-1.;float e0=B.r*.16*(1.-uLive*.5)+cl_*(isC?.10-.03*uLive:.10-.07*uLive*(1.-.6*nr_))*(1.+.7*nr_),dw=uFine>1.5?(1.-smoothstep(3.,9.,zv)):0.;
  // torn flesh sits below the skin around it, and blood stands on top
  e0+=dw*(bl*.10-red*.42*(.6+.4*B.r))+bd_*.40;float h1=dFdx(e0),h2=dFdy(e0);vec3 r1=cross(dp2,normal),r2=cross(normal,dp1);float dt=dot(dp1,r1);
  // folds and pores, baked as slopes along the unwrap; grime and cloth weave added on top as height
  vec3 tu=r1*d1.x+r2*d2.x,tv=r1*d1.y+r2*d2.y;float sg=sign(dt);tu*=sg*inversesqrt(max(dot(tu,tu),1e-20));tv*=sg*inversesqrt(max(dot(tv,tv),1e-20));vec3 nb=normal+(tu*sl.x+tv*sl.y)*(isE?0.:uRel)*(1.+.5*uIce);hN=normal;
  vec3 g=sg*(h1*r1+h2*r2);float k=(isC?.0036:.0046)*uRel*clamp(1.3-zv*.05,.25,1.)*faceDirection*(isE?0.:1.);
  // the way the hair runs: out from the crown, then down
  hT=vec3(0.,1.,0.);if(isH){vec3 q=vBP-uCrn;float l=max(length(q),1e-3),f=mix(.095*acos(clamp(q.y/l,-.999,.999)),-q.y+.165,smoothstep(-.04,-.11,q.y));vec3 t=sg*(dFdx(f)*r1+dFdy(f)*r2);hT=vAux.y>.5?-tv:dot(t,t)>1e-24?normalize(t):-up3;}
  normal=normalize(nb-g*k*(1.+uIce)/max(abs(dt),1e-20));}`;
const LIT=`
 // light on people, on top of the ordinary sum: it wraps round skin and comes back red, it runs along hair, and it catches the nap of cloth
 void RE_Man(const in IncidentLight L_,const in vec3 P_,const in vec3 N_,const in vec3 V_,const in vec3 C_,const in PhysicalMaterial m_,inout ReflectedLight r_){
  RE_Direct_Physical(L_,P_,N_,V_,C_,m_,r_);float nl=dot(N_,L_.direction),s=saturate(nl);
  if(dSk>0.){float g=mix(nl,dot(hN,L_.direction),.5);vec3 w=saturate((vec3(g)+vec3(.42,.17,.11))/vec3(1.42,1.17,1.11));r_.directDiffuse+=max(w*w-s*s*.92,0.)*L_.color*m_.diffuseContribution*vec3(1.,.72,.62)*RECIPROCAL_PI*dSk*(.55+.45*uLive);}
  else if(dHr>0.){float j=(cl_+vMU.x*0.)-.5;vec3 H=normalize(L_.direction+V_),t=normalize(hT+hN*(.10+.55*(m_.diffuseContribution.g-.08)));float a=dot(t,H),q=saturate(1.-a*a),w=saturate(nl*.6+.4);w*=w;vec3 k=(vec3(.016)+m_.diffuseContribution*.30)*pow(q,mix(70.,150.,uWet.x));if(uFine>1.5){float b=dot(normalize(hT-hN*.16),H);k+=m_.diffuseContribution*(vAux.y>.5?.5:1.35)*pow(saturate(1.-b*b),18.);}r_.directSpecular+=k*L_.color*w*dHr*(1.+1.6*wF);r_.directDiffuse+=(w-s)*.6*L_.color*m_.diffuseContribution*RECIPROCAL_PI*dHr;}
  else if(dCl>0.){float f=1.-saturate(dot(N_,V_));f*=f;r_.directDiffuse+=L_.color*(m_.diffuseContribution*.9+.012)*f*f*saturate(nl*.7+.3)*RECIPROCAL_PI*1.6*dCl;}}
 #undef RE_Direct
 #define RE_Direct RE_Man`;
const EMI=`
 float nv_=min(1.,abs(dot(normal,normalize(vViewPosition)))),fr=pow(1.-nv_,3.),sky=clamp(dot(normal,up3)*.6+.4,0.,1.);
 totalEmissiveRadiance+=uGlow*(eyG*.8+vAux.z*vAux.z)*(1.-uIce*.7)+diffuseColor.rgb*sss*(.30+fr*(uFine>1.5?2.3:1.4))*(1.-uIce)+diffuseColor.rgb*uFill*(.35+.65*clamp(dot(normal,normalize(vec3(-.35,.55,.75)))*.6+.4,0.,1.))+uRim*fr*(1.-uIce)*(.3+.7*clamp(normal.y+.5,0.,1.))*(isE?0.:isH?.16:.55)+mix(vec3(.16,.52,.95),vec3(.30,.46,.08)*.6,uWood)*uIce*(fr*1.15+ck*.30+.05)+uHit*vec3(.95,.36,.22)*(.04+.60*fr);
 // a thin edge of sky along the top of everyone, so nobody melts into the street behind them; and just enough light to read a face by
 totalEmissiveRadiance+=vec3(.105,.15,.235)*(uFine>1.5?1.9:1.)*fr*sky*(1.-uIce)*(isE?0.:isH?.35:1.+wF*.9);
 if(isS||isE)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.115,.105,.10)*(1.-uIce)*nv_;
 // eyes are wet: a window and a street lamp in each
 if(isE&&vAux.x<.3){vec3 r=reflect(-normalize(vViewPosition),normalize(vNormal));float a=max(dot(r,normalize(vec3(-.42,.62,.66))),0.),b=max(dot(r,normalize(vec3(.55,.30,.78))),0.);totalEmissiveRadiance+=(vec3(.95,1.,1.08)*smoothstep(.955,.985,a)*1.1+vec3(1.,.72,.42)*smoothstep(.985,.995,b)*.7)*(.45+.55*uLive)*(1.-uIce)+vec3(.05,.06,.075)*fr;}`;
// ---------------- textured people, living or dead. The painted skin and cloth carry the detail; on top of that each one
// gets its own tint, its own extra stains, wet blood, ice, and light that shines a little way into the skin
export function manMat(k,o={}){const C=(c,n=1)=>({value:new T.Color(c).multiplyScalar(n)}),t=k?skinTex(k):null,u={uMap:{value:t?.map||null},uHgt:{value:t?.hgt||null},uTone:C(o.tone||'#fff'),uCoat:C(o.cloth||'#fff'),uLeg:C(o.leg||o.cloth||'#fff'),uHair:C(o.hair||'#fff'),uSoft:{value:o.soft||0},uGlow:C(o.glow||'#c8ff5a',o.gk??1.5),uPlain:{value:o.plain||0},uIce:{value:0},uHit:{value:0},uN:{value:grimeTex()},uCl:{value:closeTex()},uRim:o.rim?C(o.rim,o.rk||.8):RIM,uSeed:{value:new T.Vector4(...(o.seed||[0,0,0,0]))},uOff:{value:new T.Vector3()},uMess:{value:o.mess??1},uFrost:{value:o.frost||0},
  // pattern: x kind (1 hoops, 2 plaid, 3 yoke and sleeves, 4 pinstripe), y how fine, z where a yoke starts, w how strong
  uPat:{value:new T.Vector4(...(o.pat||[0,1,0,0]))},uPatC:C(o.patC||'#fff'),uLive:{value:o.live||0},uFill:C(o.fill||'#000',o.fk||0),uRel:{value:o.rel??1},uCrn:{value:crown(k)},uWet:WET,uFine:FINE,uWood:WOOD};
 const m=new T.MeshStandardMaterial({vertexColors:true,envMapIntensity:o.env||.9,side:T.DoubleSide,alphaTest:.45,alphaToCoverage:true});m.userData.u=u;m.customProgramCacheKey=()=>'man';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aux;uniform vec3 uOff;varying vec4 vAux;flat varying float vSl,vLo;varying vec3 vBP,vBN;varying vec2 vMU;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAux=aux;vSl=floor(aux.w*4.+.45);vLo=step(.2,aux.w*4.-vSl);vBP=position+uOff;vBN=normal;vMU=uv;');
 const put=(a,b)=>{if(s.fragmentShader.includes(a))s.fragmentShader=s.fragmentShader.replace(a,()=>b);else console.warn('skin: missing',a)};
 put('#include <common>','#include <common>\n'+HEAD+'\nfloat w_side(vec3 n){return abs(n.y);}');put('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+LIT);put('#include <color_fragment>','#include <color_fragment>\n'+COL);
 put('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(vAux.x+(B.r-.5)*.16-(isS?.10*cl_*uLive:0.),mix(.30,.20,step(1.5,uFine)),wt),mix(.14+B.r*.2,.85,uWood),uIce);roughnessFactor=clamp(mix(roughnessFactor,isC?.52:isH?.36:isS?.27:.20,wF*.75)-bd_*.2,.08,1.);if(isH)roughnessFactor=max(roughnessFactor,.55);');
 put('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n if(isH){material.specularColorBlended*=.35;material.specularColor*=.35;material.specularF90=.30;}');
 // red hair under a sodium lamp turns to neon: take most of the lamp's own colour out of what falls on it
 put('#include <lights_fragment_end>','#include <lights_fragment_end>\n if(isH&&uSoft>0.){vec3 h_=diffuseColor.rgb/max(dot(diffuseColor.rgb,vec3(.3,.5,.2)),.001);h_=mix(vec3(1.),h_,.88);vec3 a_=reflectedLight.directDiffuse,b_=reflectedLight.indirectDiffuse;reflectedLight.directDiffuse=mix(a_,h_*dot(a_,vec3(.3,.5,.2)),uSoft);reflectedLight.indirectDiffuse=mix(b_,h_*dot(b_,vec3(.3,.5,.2)),uSoft);}');put('#include <metalnessmap_fragment>','float metalnessFactor=(isH?0.:vAux.y)*(1.-uIce)*(1.-wt*.6);');put('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+NRM);put('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+EMI)};return m}

// Steel and gunmetal in the hand: brushed along its length, nicked and stained, a bright line where an edge turns away. A lamp
// caught flat on a blade used to turn the whole of it white, so what a lamp can add is held down
export function metal(m,o={}){const f=m.onBeforeCompile;m.customProgramCacheKey=()=>'metal'+(o.blade?1:o.cut?2:0);m.onBeforeCompile=(s,r)=>{f?.(s,r);s.uniforms.uN={value:grimeTex()};s.uniforms.uWet=WET;s.uniforms.uFine=FINE;if(o.cut)Object.assign(s.uniforms,o.cut);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position;');
  let g=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vQ;uniform sampler2D uN;uniform vec3 uWet;uniform float uFine;float gr_;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{float k=max(max(reflectedLight.directSpecular.r,reflectedLight.directSpecular.g),reflectedLight.directSpecular.b);reflectedLight.directSpecular*='+(o.blade?'min(1.,.34/max(k,.001)+.02)*(.45+.85*gr_)':'min(1.,1.3/max(k,.001)+.05)')+';}')
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float f=pow(1.-min(1.,abs(dot(normal,normalize(vViewPosition)))),4.);totalEmissiveRadiance+=vec3(.10,.135,.20)*f;}');
  g=g.replace('#include <color_fragment>','#include <color_fragment>\n'+(o.blade?'vec4 n1=texture2D(uN,vec2(vQ.x*9.+vQ.z*5.,vQ.y*.55)),n2=texture2D(uN,vec2(vQ.x*4.,vQ.y*2.3)+.37);gr_=n1.r;if(uFine>1.5)gr_=mix(gr_,texture2D(uN,vec2(vQ.x*31.+vQ.z*17.,vQ.y*1.3)).r,.5);diffuseColor.rgb*=(.66+.48*gr_)*(1.-.42*smoothstep(.62,.95,n2.b)-.35*smoothstep(.86,.97,n2.g));':'gr_=.5;'));
  if(o.blade)g=g.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.26*(gr_-.4)+.22*smoothstep(.55,.95,n2.b)-.06*uWet.x,.14,.8);').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gr_-.5,0.,n1.b-.5,0.)).xyz*.16);');
  // with your eye at the sight, nothing of the gun beyond the glass stands in the way. uCut: radius, how far back the glass is, its height, on or off
  if(o.cut)g=g.replace('#include <common>','#include <common>\nuniform vec3 uEye;uniform vec4 uCut;').replace('void main() {','void main() {\nif(uCut.w>.5&&vQ.z<uCut.y-.0004){vec3 d=vQ-uEye;vec2 p=uEye.xy+d.xy*((uCut.y-uEye.z)/d.z);if(length(p-vec2(0.,uCut.z))<uCut.x)discard;}');
  s.fragmentShader=g};return m}
