// The city's materials. Walls, windows and shopfronts are worked out for every pixel from real sizes in metres, so a brick is a
// brick and stays sharp when you put your nose to it. The pictures come from tools/city.py
import * as T from 'three';
import CITY from './city.json';
import {slot,fill} from './figs.js';
import {FINE} from './gfx.js';
import {TM} from './world.js';
const REL=/N$/;export const CT={};for(const k in CITY)if(k!='sky'){const t=slot(REL.test(k)?0:1);t.userData.full=1;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=/road|walk|conc/.test(k)?8:4;CT[k]=t}
export const SKY={uSky:{value:new T.DataTexture(new Uint8Array([60,70,96,255]),1,1)}};SKY.uSky.value.needsUpdate=true;
export async function dressCity(R){for(const k in CT)await fill(R,CT[k],CITY[k],undefined,k);
 try{const i=new Image();i.src='data:image/webp;base64,'+CITY.sky;await i.decode();const t=new T.Texture(i);t.flipY=false;t.generateMipmaps=false;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;t.needsUpdate=true;R.initTexture(t);SKY.uSky.value=t}catch(e){console.warn('sky',e?.message||e)}}
// slope maps keep x in the colour channels and y in alpha
{const c=T.ShaderChunk,k='normal_fragment_maps',a='vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;';if(c[k].includes(a))c[k]=c[k].replace(a,'#ifdef XA_NORMAL\nvec4 xa_=texture2D(normalMap,vNormalMapUv);vec3 mapN=vec3(vec2(xa_.r,-xa_.a)*2.-vec2(1.,-1.),1.);\n#else\n'+a+'\n#endif');else console.warn('normal swizzle missing')}
export const surf=(m,c,n,k=1)=>{m.map=CT[c];if(n){m.normalMap=CT[n];m.normalScale=new T.Vector2(k,k);m.defines={...m.defines,XA_NORMAL:1}}return m};
export const SKYG=`uniform sampler2D uSky;vec3 skyAt(vec3 d){float a=atan(d.z,d.x)-2.7453;vec2 u=vec2(.5+a*.15915494,1.-asin(clamp(d.y,0.,1.))*.63661977);vec3 c=textureLod(uSky,u,0.).rgb*3.;return c*c;}`;
const COMMON=`varying vec3 vWN;varying vec2 vFC;uniform sampler2D uCA;uniform float uFine,uTm;float gR,gMt;vec3 gE,gN,gS;${SKYG}
 float sq(vec2 p,vec2 h){vec2 q=abs(p)-h;return max(q.x,q.y);}
 // a room seen through its window: follow the eye to the wall it lands on, then look that spot up in the picture of the room
 vec3 room(sampler2D t,vec2 q,vec2 dir,vec3 S,float ez,vec2 ce,vec2 gr,float lod){vec2 d=dir+vec2(1e-4);vec2 tt=(step(0.,d)*S.xy-q)/d;float tm=min(min(tt.x,tt.y),S.z);vec3 P=vec3(q+d*tm,tm);vec2 u=.5+(P.xy-S.xy*.5)*ez/(P.z+ez)/S.xy;u=clamp(u,.012,.988);return textureLod(t,(ce+vec2(u.x,1.-u.y))/gr,lod).rgb;}
 float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
 float cap(vec2 p,vec2 a,vec2 b,float r){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.))-r;}
 // somebody standing in the room: x along the wall, h how high the eyes are. They sway, and one arm in three is up against the glass
 float who(vec2 q,float x,float h){float sw=sin(uTm*.55+x*9.);q-=vec2(x+.03*sw,h);q.x+=q.y*(.05*sw+.04);if(q.y>.25||abs(q.x)>.46||q.y<-1.66)return .3;float a=length((q-vec2(.02*sw,0.))*vec2(1.18,.9))-.098;a=smn(a,cap(q,vec2(0.,-.12),vec2(0.,-.2),.045),.05);float b=cap(q,vec2(-.11,-.28),vec2(.11,-.28),.075);b=smn(b,cap(q,vec2(0.,-.36),vec2(0.,-.62),.125),.10);a=smn(a,b,.05);float up=step(.66,fract(x*7.3+h*3.1));
  if(uFine<1.5)return min(a,min(cap(q,vec2(.17,-.30),vec2(.24,-.80),.045),min(cap(q,vec2(-.17,-.30),vec2(-.26,-.80),.045),cap(q,vec2(.0,-.72),vec2(.0,-1.55),.11))));
  a=min(a,min(cap(q,vec2(.19,-.29),vec2(.27,-.56),.042),cap(q,vec2(.27,-.56),mix(vec2(.24,-.84),vec2(.33,-.20),up),.036)));a=min(a,min(cap(q,vec2(-.19,-.29),vec2(-.25,-.57),.042),cap(q,vec2(-.25,-.57),vec2(-.29,-.86),.036)));return min(a,min(cap(q,vec2(.08,-.72),vec2(.11+.02*sw,-1.55),.062),cap(q,vec2(-.08,-.72),vec2(-.13,-1.55),.062)));}
 // and how they look: dark clothes, a thin edge of the light behind them
 vec3 person(vec3 r,float w,float k){vec3 c=mix(vec3(.05,.035,.03),vec3(.03,.045,.06),step(.5,fract(k*7.7)))*(.35+2.*r);c+=r*.55*smoothstep(-.035,.0,w);return mix(c,r,smoothstep(-.012,.012,w));}
 // an open office floor, lights left on: ceiling panels, desks, a back wall. X metres along the building, y above the floor
 vec3 desks(float X,float y,vec2 d,vec2 id,float px){d.y+=1e-4;const float H=2.75,D=7.;float t=min((step(0.,d.y)*H-y)/d.y,D);vec2 P=vec2(X+d.x*t,t);float Y=y+d.y*t;vec2 h=fh(vec2(id.y*.7,3.)+.5);vec3 c;float bl=smoothstep(.02,.22,px*(1.+t*.5));
  if(t<D-.01){if(d.y>0.){vec2 g=abs(fract(P*vec2(.40,.36))-.5);float l=mix(smoothstep(.30,.27,g.x)*smoothstep(.13,.10,g.y),.14,bl);vec2 tl=abs(fract(P/.62)-.5);c=vec3(.23,.22,.21)*(1.-.35*smoothstep(.46,.49,max(tl.x,tl.y))*(1.-bl))+mix(vec3(2.1,1.75,1.25),vec3(1.7,1.9,2.0),step(.5,h.x))*l;}else c=vec3(.09,.085,.09)*(.6+.8*step(.5,fract(P.x*.21+floor(P.y*.4)*.37)));c*=1.-.45*t/D;}
  else{float a=fract(P.x/4.8),b=floor(P.x/4.8);vec2 q=fh(vec2(b,id.y)+.5);c=mix(mix(vec3(.42,.37,.30),vec3(.30,.35,.38),h.y),vec3(.10,.12,.14),step(.55,q.x)*step(.12,a)*step(a,.88)*step(Y,2.3));c*=.55+.45*smoothstep(0.,2.6,Y);}
  float z=1.5;vec2 f=vec2(X+d.x*z,y+d.y*z);float k=floor(f.x/1.55);vec2 r=fh(vec2(k,id.y*1.3)+.5);float u=abs(fract(f.x/1.55)-.5);float dk=max(step(f.y,.78)*step(u,.44),step(f.y,1.18)*step(u,.17)*step(.35,r.x));if(f.y>0.&&z<t)c=mix(c,vec3(.030,.030,.034)+vec3(.05,.13,.22)*step(.9,f.y)*step(u,.14)*step(.7,r.x),dk*(1.-bl*.4));return c;}
 // what a pane throws back at you: the real sky, or the block across the street with its lights on. a: how much of it is buildings
 vec4 across(vec3 N,vec3 V,float px,float dist){vec3 r=reflect(-V,N);float n=length(r.xz)+1e-3;vec2 az=r.xz/n;float k=(24.+9.*fh(floor(vFW.xz/90.)+.5).x)/max(.12,max(abs(az.x),abs(az.y)));vec2 at=vFW.xz+az*k;float Y=vFW.y+r.y/n*k,X=abs(az.x)>abs(az.y)?at.y:at.x;float bi=floor(X/17.);vec2 h=fh(vec2(bi,floor((abs(az.x)>abs(az.y)?at.x:at.y)/60.))+.5);float top=7.+h.x*h.x*52.,w=px*(1.+k/max(dist,3.));float a=smoothstep(w,-w,Y-top);vec3 c=skyAt(vec3(r.x,abs(r.y)+.01,r.z));c=min(c,vec3(5.))*.8;if(a<=0.)return vec4(c,0.);
  vec2 q=vec2(X/2.7,Y/3.3),i=floor(q),f=abs(fract(q)-.5);float g=smoothstep(.1,.9,w),wn=mix(step(f.x,.30)*step(f.y,.32),.36,g);vec2 e=fh(i+h*31.+.5);vec3 b=mix(vec3(.055,.045,.05),vec3(.12,.085,.075),h.y)*(.7+.5*wn*(1.-h.y));b+=vec3(.80,.54,.30)*wn*mix(step(.76,e.x)*(.4+.6*e.y),.22,g);if(Y<3.4)b=mix(vec3(.02),vec3(.9,.50,.26),step(.42,fh(vec2(floor(X/5.2),7.)+.5).x)*step(.4,Y))*.8;return vec4(mix(c,b,a),a);}
 vec3 wallN(vec4 n,float k,vec3 N,vec3 Tn){return normalize(N+Tn*(n.r*2.-1.)*k+vec3(0.,1.,0.)*(n.a*2.-1.)*k);}`;
const HEAD=`vec3 N0=normalize(vWN);vec3 T0=normalize(vec3(N0.z,0.,-N0.x)+vec3(1e-5,0.,0.));gE=gS=vec3(0.);gN=N0;gMt=0.;gR=.9;vec3 V=cameraPosition-vFW;float dist=length(V);V/=dist;vec3 Vt=vec3(dot(V,T0),V.y,max(dot(V,N0),.1));vec2 dir=-Vt.xy/Vt.z;float sd=floor(vColor.a*255.+.5);
#ifdef USE_ENVMAP
float ek=envMapIntensity;
#else
float ek=.6;
#endif
`;
// KIND 0 brick, 1 office block, 2 apartments, 3 glass tower. A cell is one bay of one floor, 3.2 m by 3.25 m
const FACADE=`{${HEAD}
 if(N0.y>.5){diffuseColor.rgb=texture2D(uCA,vFW.xz*.22).rgb*.42;gR=.95;}else if(N0.y<-.5){diffuseColor.rgb=vec3(.1);}else{
 const vec2 CS=vec2(3.2,3.25);vec2 c=vFC,id=floor(c),m=(c-id)*CS;vec2 fw=fwidth(vFC)*CS;float px=max(max(fw.x,fw.y),1e-4);vec2 h=fh(id+vec2(sd*7.3,sd*3.1)+.5),bh_=fh(vec2(sd*1.7,sd*.9)+3.5),h2=fh(id.yx+vec2(sd*2.3,9.)+.5);vec2 wm=c*CS;
 #if KIND==0
  vec2 wu=vec2(wm.x,-wm.y)/2.4;vec4 wn=texture2D(uWN,wu);vec3 wall=texture2D(uWA,wu).rgb;float wk=1.35;vec2 ctr=vec2(1.6,1.72),hf=vec2(bh_.x<.5?.56:.74,.96);float dep=.24;vec3 trim=bh_.y<.6?vec3(.42,.38,.31):vec3(.30,.29,.27);vec3 frc=bh_.x<.3?vec3(.035,.07,.05):bh_.x<.65?vec3(.05,.045,.04):vec3(.42,.39,.33);
 #elif KIND==1
  // six ways to build an office: precast grid, ribbon windows, tall stone piers, small windows in granite, deep concrete frames, bronze curtain wall
  float vr=mod(sd,6.);vec2 wu=vec2(wm.x,-wm.y)*.25;vec4 wn=texture2D(uWN,wu);vec3 wall=texture2D(uWA,wu).rgb;float wk=.55;vec2 ctr=vec2(m.x<1.6?.83:2.37,1.68),hf=vec2(.62,.98);float dep=.42;vec3 frc=vec3(.05,.052,.055);
  if(vr<.5)wall*=mix(vec3(.62,.59,.54),vec3(.46,.47,.48),bh_.x);else if(vr<1.5){wall*=mix(vec3(.84,.82,.77),vec3(.66,.70,.70),bh_.x);ctr=vec2(1.6,1.95);hf=vec2(1.9,.90);dep=.24;}else if(vr<2.5){wall*=mix(vec3(.80,.66,.50),vec3(.74,.72,.68),bh_.x);ctr=vec2(m.x<1.6?.84:2.36,1.93);hf=vec2(.56,1.32);dep=.50;frc=vec3(.09,.065,.04);}else if(vr<3.5){wall*=mix(vec3(.62,.50,.46),vec3(.70,.63,.53),bh_.x);ctr=vec2(m.x<1.6?.84:2.36,1.72);hf=vec2(.45,.80);dep=.30;}else if(vr<4.5){wall*=vec3(.70,.67,.61);ctr=vec2(1.6,1.64);hf=vec2(1.34,1.34);dep=.85;}else{wall=mix(vec3(.105,.075,.05),vec3(.07,.075,.08),step(.5,bh_.x))*(.7+.6*wall.r);wk=.12;ctr=vec2(m.x<1.6?.8:2.4,2.0);hf=vec2(.755,1.16);dep=.09;frc=wall*.8;}vec3 trim=wall*1.1;
 #elif KIND==2
  // flats: bare concrete, painted stucco, tile, dark panels with timber
  float vr=mod(sd,4.);vec2 wu=vec2(wm.x,-wm.y)*.25;vec4 wn=texture2D(uWN,wu);vec3 tx_=texture2D(uWA,wu).rgb,wall=tx_*mix(vec3(.70,.65,.56),vec3(.58,.61,.62),bh_.x);float wk=.4;vec2 ctr=vec2(1.6,1.5),hf=vec2(1.18,1.05);float dep=.16;vec3 frc=bh_.y<.5?vec3(.5):vec3(.05);
  if(vr>.5&&vr<1.5){wall=mix(vec3(1.),tx_,.35)*mix(bh_.y<.5?vec3(.62,.50,.40):vec3(.58,.60,.55),bh_.x<.5?vec3(.70,.68,.62):vec3(.44,.52,.56),step(.5,bh_.x));wk=.16;ctr=vec2(m.x<1.75?.95:2.55,1.6);hf=vec2(m.x<1.75?.72:.42,.80);dep=.22;frc=vec3(.55);}else if(vr>1.5&&vr<2.5){vec2 t=abs(fract(wm/vec2(.30,.10)+vec2(.5*mod(floor(wm.y/.10),2.),0.))-.5);wall=mix(vec3(.46,.40,.34),vec3(.36,.24,.19),bh_.x)*(.55+.75*tx_)*(1.-.4*smoothstep(.40,.48,max(t.x,t.y))*smoothstep(.05,.015,px));wk=.2;}else if(vr>2.5){float wd=step(2.55,m.x);wall=mix(vec3(.13,.135,.14)*(.6+.8*tx_),vec3(.34,.19,.10)*(.55+.6*fn(vec2(wm.x*1.1,wm.y*22.))),wd);ctr=vec2(1.3,1.5);hf=vec2(1.08,1.12);frc=vec3(.03);wk=.15;}vec3 trim=wall;
 #else
  // glass: plain curtain wall, a condo with white slab edges, dark and seamless, chequered with solid panels, clear and bright
  float vr=mod(sd,5.);vec4 wn=vec4(.5);vec3 wall=mix(vec3(.30,.32,.32),vec3(.13,.14,.15),step(.5,bh_.x));float wk=0.;vec2 ctr=vec2(m.x<1.6?.8:2.4,1.98),hf=vec2(.765,1.24);float dep=.05;vec3 frc=vec3(.10,.105,.11);
  if(vr>.5&&vr<1.5){wall=vec3(.60,.60,.57)*(.75+.35*texture2D(uCA,wm*.2).r);ctr.y=1.80;hf.y=1.41;dep=.12;frc=vec3(.42);}else if(vr>1.5&&vr<2.5){wall=vec3(.04,.045,.05);ctr.y=1.63;hf=vec2(.782,1.60);dep=.03;frc=vec3(.03);}else if(vr>3.5){wall=vec3(.36,.37,.37);hf=vec2(.775,1.42);ctr.y=1.80;}vec3 trim=wall;
 #endif
 float soot=texture2D(uCA,wm*vec2(.045,.028)+sd*.13).g;
 #if KIND<3
  wall*=.52+.62*soot;
 #endif
 vec3 col=wall;gN=wallN(wn,wk,N0,T0);gR=KIND==3?.45:.86;
 #if KIND==0
  if(uFine>1.5&&dist<11.){float k=smoothstep(11.,3.,dist);vec4 n2=texture2D(uWN,wu*4.7+.31);col*=mix(1.,.62+.76*texture2D(uCA,wu*3.1).r,k*.8);gN=normalize(gN+(T0*(n2.r*2.-1.)+vec3(0.,1.,0.)*(n2.a*2.-1.))*k*.5);}
  // stone sill and lintel, a course at each floor on some blocks, water marks under the sills
  float si=sq(m-vec2(ctr.x,ctr.y-hf.y-.075),vec2(hf.x+.13,.075)),li=sq(m-vec2(ctr.x,ctr.y+hf.y+.13),vec2(hf.x+.17,.13));float bd=bh_.y>.45?abs(m.y-.10)-.10:1.;float st=min(min(si,li),bd);float sa=smoothstep(px*.6,-px*.6,st);vec3 sc=trim*(.55+.75*texture2D(uCA,wm*.31).r);
  float drip=smoothstep(.0,-.9,m.y-(ctr.y-hf.y-.15))*0.+smoothstep(ctr.y-hf.y-.95,ctr.y-hf.y-.15,m.y)*step(m.y,ctr.y-hf.y-.15)*step(abs(m.x-ctr.x),hf.x+.13)*smoothstep(.35,.8,fn(vec2(wm.x*9.,wm.y*.7+sd)));col*=1.-.42*drip;col*=1.-.5*smoothstep(.10,.0,abs(m.y-(ctr.y-hf.y-.17)))*step(abs(m.x-ctr.x),hf.x+.13)*step(m.y,ctr.y-hf.y-.15);
  col=mix(col,sc,sa);gN=normalize(mix(gN,N0+vec3(0.,.35*step(.0,m.y-(ctr.y-hf.y-.03))*step(m.y,ctr.y),0.),sa));
 #elif KIND==1||KIND==2
  float jt=min(min(m.x,CS.x-m.x),min(m.y,CS.y-m.y));col*=1.-.5*smoothstep(.022+px,.004,jt);
  {float sl=ctr.y-hf.y;float dr=smoothstep(sl-1.3,sl-.05,m.y)*step(m.y,sl)*step(abs(m.x-ctr.x),hf.x+.06)*smoothstep(.40,.85,fn(vec2(wm.x*8.,wm.y*.55+sd)));col*=1.-.38*dr;float so=smoothstep(.09,.05,abs(m.y-sl+.06))*step(abs(m.x-ctr.x),hf.x+.09);if(KIND==2||vr>2.5&&vr<3.5){col=mix(col,wall*1.45,so);gN=normalize(gN+vec3(0.,.3*so,0.));}}
  #if KIND==1
   // a coloured or dark panel between the floors where the design has one
   if(vr>1.5&&vr<2.5&&abs(m.x-ctr.x)<hf.x&&m.y<.60){col=mix(vec3(.05,.042,.035),vec3(.045,.07,.065),step(.5,bh_.y))*(.7+.5*soot);gR=.35;gMt=.4;gN=N0;}
   if(vr>4.5&&m.y<.82){col=wall*1.25;gR=.30;gMt=.55;gN=N0;}
   if(vr>.5&&vr<1.5)col*=1.-.55*smoothstep(.016+px,.002,abs(fract(m.x/1.6)-.5)*1.6-.78+.0)*0.;
  #endif
 #else
  // spandrel: painted glass over the floor slab
  if(m.y<.70&&vr<.5||m.y<.7&&vr>2.5&&vr<3.5){col=mix(vec3(.10,.14,.15),vec3(.20,.24,.25),h2.y*.5+bh_.x*.4);gR=.16;gMt=.55;}if(vr<.5||vr>2.5&&vr<3.5)col=mix(col,wall,smoothstep(px,.0,min(abs(m.y-.72),abs(m.y))-.035));
  if(vr>.5&&vr<1.5)col*=1.-.45*smoothstep(.10,.0,m.y)-.35*smoothstep(.55,.9,fn(vec2(wm.x*7.,wm.y*.5+sd)))*step(m.y,.4);
 #endif
 vec2 p=m-ctr;float in0=sq(p,hf),ia=smoothstep(px*.6,-px*.6,in0);
 if(ia>.003){vec3 gc,ge=vec3(0.),gn=N0;float gr=.07,gm_=0.;vec2 q=p+dir*dep;float ed=sq(q,hf);
  
  #if KIND==1||KIND==3
   float fl_=fh(vec2(id.y*1.7,sd*2.1)+.5).x;bool board=false,lit=h.x<(fl_>(uFine>1.5?.60:.74)?.82:(uFine>1.5?.17:.10)+(KIND==3&&vr>.5&&vr<1.5?.22:0.)),broke=!lit&&h.y>.95&&KIND==1;
   #if KIND==3
    if(vr>2.5&&vr<3.5&&h2.x>.74){lit=false;gm_=-1.;}
   #endif
  #else
   bool board=KIND==0&&h.x>.90,lit=h.x<(KIND==0?.30:.36)+(uFine>1.5?.12:0.),broke=!lit&&h.y>.93;
  #endif
  if(board){float k=(p.y+hf.y)/(hf.y*2.)*5.+p.x*(h.y-.5)*.7;float pl=fract(k),pi_=floor(k);gc=textureGrad(uYard,vec2(fract(p.x*.55+pi_*.37+h.x*9.)*.484+.508,fract((floor(h.y*13.)+pi_*3.+.08+pl*.84)/13.)),vec2(fw.x*.2,0.),vec2(0.,fw.y*.4)).rgb*(.65+.6*fh(vec2(pi_,h.x*91.)).x)*1.05;gc*=1.-.8*smoothstep(.10,.02,min(pl,1.-pl));gc*=1.-.75*smoothstep(.03,.012,length(vec2(abs(p.x)-hf.x+.1,(pl-.5)*.36)));gr=.85;}
  else if(ed>0.){// the side of the opening
   vec2 e=abs(q)-hf;vec3 sn=e.x>e.y?-T0*sign(q.x):vec3(0.,-sign(q.y),0.);gc=wall*(q.y<-hf.y?1.15:.55);
   #if KIND==0
    gc=mix(texture2D(uWA,vec2((e.x>e.y?p.x*.3:wm.x),-wm.y)/2.4).rgb*(.5+.4*soot),trim,q.y<-hf.y?1.:0.)*(q.y<-hf.y?.9:q.y>hf.y?.22:.5);
   #endif
   gn=normalize(sn+N0*.4);gr=.88;}
  else{
   #if KIND==0||KIND==2
    float bar=min(min(-ed-.055,abs(q.y-(KIND==0?.04:-.45))-.024),KIND==0?(bh_.x<.3?abs(q.x)-.014:1.):abs(q.x-.35)-.03);
   #elif KIND==1
    float bar=vr>.5&&vr<1.5?min(-ed-.05,min(abs(q.x)-.03,abs(abs(q.x)-1.6)-.035)):vr>3.5&&vr<4.5?min(-ed-.05,min(abs(q.x)-.03,abs(q.y+.55)-.03)):min(-ed-.05,abs(q.y-.55)-.025);
   #else
    float bar=vr>.5&&vr<1.5?min(-ed-.045,abs(q.y+.62)-.025):vr>1.5&&vr<2.5?-ed-.012:-ed-.03;
   #endif
   float fa=smoothstep(px*.6,-px*.6,bar);
   if(broke){float a=atan(q.y,q.x),jg=.16+.34*fn(vec2(a*2.6+h.x*40.,h.y*9.))+.12*fn(vec2(a*9.,h.x*70.));broke=length(q*vec2(1.,.6))<jg*1.35;}
   gc=vec3(.012,.016,.018);
   #if KIND==3
    bool pn=gm_<0.;gc=vr<.5?mix(vec3(.30,.40,.42),vec3(.42,.46,.48),bh_.y):vr<1.5?mix(vec3(.22,.38,.36),vec3(.28,.40,.46),bh_.y):vr<2.5?mix(vec3(.15,.19,.23),vec3(.20,.16,.12),step(.6,bh_.y)):vr<3.5?vec3(.27,.34,.38):vec3(.46,.52,.54);gm_=.92;if(pn){gc=h2.x>.93?(bh_.x<.33?vec3(.42,.50,.10):bh_.x<.66?vec3(.62,.25,.08):vec3(.08,.30,.46)):h2.x>.84?vec3(.10,.105,.11):vec3(.62,.63,.61);gm_=.05;}gr=pn?.4:.05;gn=normalize(N0+T0*(h2.x-.5)*.035+vec3(0.,(h2.y-.5)*.03+(fn(wm*.8)-.5)*.02,0.));
   #else
    gm_=.35;gc=vec3(.10,.125,.135);gn=normalize(N0+T0*((h2.x-.5)*.05+(fn(wm*1.6)-.5)*.03)+vec3(0.,(h2.y-.5)*.05,0.));
   #endif
   if(broke){gc=vec3(.006);gm_=0.;gr=.9;}
   if(lit){vec3 L=vec3(.62,.47,.33);
    #if KIND==1||KIND==3
     float ho=fh(vec2(sd,id.y)+.5).y;bool off=KIND==1||vr<.5||vr>1.5;if(off){L=mix(vec3(.62,.52,.38),vec3(.46,.53,.56),step(.5,ho));if(px<.5)L=mix(desks(wm.x,q.y+ctr.y-.36,dir,id+sd*.37,px),L,smoothstep(.25,.5,px));L*=1.15;}else
    #endif
    if(px<.35){vec2 rq=vec2(q.x+hf.x,q.y+hf.y)/(hf*2.)*vec2(3.,2.6);float n8=floor(h2.x*7.999);vec3 rm=room(uHome,rq,dir*vec2(3.,2.6)/(hf*2.)*.75,vec3(3.,2.6,3.6),2.6,vec2(mod(n8,4.),floor(n8*.25)),vec2(4.,2.),clamp(log2(px*190.),uFine>1.5?0.:1.,6.));
     vec2 b=q+dir*.8;if(h2.y>.62)rm=person(rm,who(b,(h.y-.5)*hf.x*1.2,.28+.2*h.x),h.y);
     float cu=h.y<.25?1.:h.y<.6?step(hf.x*(.45+.3*h2.x),abs(q.x)):0.;vec3 cl=mix(vec3(.75,.42,.18),vec3(.55,.5,.42),h2.x)*(.5+.22*sin(q.x*46.+sin(q.y*3.)*1.2))*(.55+.45*smoothstep(-hf.y,hf.y,q.y));rm=mix(rm,cl,cu);L=mix(rm,L,smoothstep(.12,.35,px));}
    ge=L*(KIND==3?.40:.55)*(.55+.75*h2.y);gm_*=.35;}
   #if KIND!=3
    else if(!broke&&h.x<.62){float bl=step(hf.y*(1.-1.7*h2.x),q.y);gc=mix(gc,vec3(.125,.12,.108)*(.72+.28*sin(q.y*120.)*smoothstep(.03,.008,px)),bl*.75);gm_*=1.-bl*.6;}
   #endif
   if(uFine>1.5&&gm_>.1&&!broke){vec4 a=across(gn,V,px,dist);float F=pow(1.-max(dot(V,gn),0.),4.);F=KIND==3?mix(.62,1.,F):.10+.90*F;if(lit)F*=.45;gS=a.rgb*(KIND==3?gc*1.5:vec3(1.))*F*ek*1.9*(1.-fa)*ia;gc*=.35;gm_=0.;gr=.35;}
   if(fa>0.){gc=mix(gc,frc,fa);ge*=1.-fa;gr=mix(gr,.5,fa);gm_*=1.-fa;}
   gc*=mix(1.,.45,smoothstep(.0,dep*.9+.02,q.y-hf.y+dep*.9)*(KIND==3?0.:1.));}
  col=mix(col,gc,ia);gE+=ge*ia;gR=mix(gR,gr,ia);gMt=mix(gMt,gm_,ia);gN=normalize(mix(gN,gn,ia));}
 diffuseColor.rgb=col*mix(.45,1.,smoothstep(0.,1.3,vFW.y));}}`;
// The other cities: clean, newer walls. 0 stucco walk-up, 1 tilt-up warehouse, 2 new condo, 3 plain stucco, 4 ribbed metal, 5 low office, 6 a house in
// lap siding, 7 new brick with big dark windows
const SUBURB=`{${HEAD}
 if(N0.y>.5){diffuseColor.rgb=texture2D(uCA,vFW.xz*.22).rgb*.55;gR=.95;}else if(N0.y<-.5){diffuseColor.rgb=vec3(.2);}else{
 const vec2 CS=vec2(3.2,3.25);vec2 c=vFC,id=floor(c),m=(c-id)*CS;vec2 fw=fwidth(vFC)*CS;float px=max(max(fw.x,fw.y),1e-4);vec2 h=fh(id+vec2(sd*7.3,sd*3.1)+.5),bh_=fh(vec2(sd*1.7,sd*.9)+3.5),h2=fh(id.yx+vec2(sd*2.3,9.)+.5);vec2 wm=c*CS;float vr=mod(sd,8.);
 vec3 tx=texture2D(uCA,wm*.25).rgb;float soot=texture2D(uCA,wm*vec2(.045,.028)+sd*.13).g;vec3 st=mix(vec3(1.),tx/max(texture2D(uCA,wm*.25,9.).g,.05),.30),wall=st*.60,frc=vec3(.60);vec2 ctr=vec2(1.6),hf=vec2(1.);float dep=.14,near_=smoothstep(.05,.012,px),win=1.;gR=.88;
 vec3 ac=bh_.x<.2?vec3(.42,.10,.07):bh_.x<.4?vec3(.06,.20,.34):bh_.x<.6?vec3(.07,.26,.20):bh_.x<.8?vec3(.52,.30,.08):vec3(.16,.17,.18);
 if(vr<.5){ctr=vec2(1.6,1.78);hf=vec2(1.08,.62);win=step(.14,h2.x);float b=smoothstep(px,-px,m.y-.24);wall=mix(wall,mix(vec3(.15,.095,.06),vec3(.30,.28,.25),step(.55,bh_.y))*(.7+.5*tx.g),b);}
 else if(vr<1.5){ctr=vec2(1.6,2.35);hf=vec2(1.30,.40);win=step(.62,h2.x)*step(.5,id.y);frc=vec3(.09);float j=abs(fract(c.x*.5)-.5)*6.4;wall*=1.-.45*smoothstep(.03+px,.006,3.2-j);wall*=1.-.30*smoothstep(.03+px,.006,abs(vFW.y-3.9));float b=step(4.55,vFW.y)*step(vFW.y,5.25);wall=mix(wall,ac*(.8+.3*tx.g),b);if(b>.5)win=0.;}
 else if(vr<2.5){float k=fh(vec2(floor(id.x*.5)+sd,3.)+.5).x;ctr=vec2(1.78,1.66);hf=vec2(1.22,1.30);frc=vec3(.035);dep=.10;vec3 pn=k<.42?vec3(.60):k<.72?vec3(.105,.11,.115):bh_.y<.5?vec3(.30,.165,.08)*(.6+.6*fn(vec2(wm.x*1.1,wm.y*22.))):ac;wall=pn*st;vec2 jt=min(m,CS-m);wall*=1.-.5*smoothstep(.014+px,.003,min(min(jt.x,jt.y),abs(m.x-.52)));if(m.y<.26)wall=vec3(.52)*st;}
 else if(vr<3.5){win=0.;vec2 j=abs(fract(wm/vec2(3.2,1.625))-.5)*vec2(3.2,1.625);wall*=1.-.28*smoothstep(.022+px,.004,min(1.6-j.x,.8125-j.y));}
 else if(vr<4.5){win=0.;float f=fract(wm.x/.32);wall=vec3(.56,.58,.59)*(.82+.25*soot);wall*=mix(1.,.72+.5*smoothstep(.0,.25,f)*smoothstep(1.,.75,f),near_);gN=normalize(N0+T0*cos(f*6.2832)*.35*near_);gR=.45;gMt=.30;wall*=1.-.4*smoothstep(.03+px,.006,abs(fract(c.x*.5)-.5)*-6.4+3.2);}
 else if(vr<5.5){ctr=vec2(1.6,1.92);hf=vec2(1.63,.96);frc=vec3(.10,.10,.105);dep=.08;}
 else if(vr<6.5){float f=fract(wm.y/.17);wall*=mix(1.,.55+.5*smoothstep(0.,.22,f),near_);gN=normalize(N0+vec3(0.,-.35*near_*(1.-f),0.));ctr=vec2(1.6,1.72);hf=vec2(.70,.66);win=step(.30,h2.x);float t=smoothstep(px,-px,sq(m-ctr,hf+.12));wall=mix(wall,vec3(.66)*st,t*win);}
 else{vec2 wu=vec2(wm.x,-wm.y)/2.4;vec3 b=texture2D(uWA,wu).rgb;float l=dot(b,vec3(.35,.5,.15));wall=mix(vec3(l),b,bh_.x<.4?.85:.25)*(bh_.x<.4?vec3(1.35,1.2,1.1):bh_.x<.7?vec3(2.3,2.1,1.8):vec3(1.1,1.12,1.15));gN=wallN(texture2D(uWN,wu),1.,N0,T0);ctr=vec2(1.6,1.66);hf=vec2(1.22,1.16);frc=vec3(.03);dep=.18;if(m.y<.20)wall=vec3(.36)*st;}
 wall*=.80+.27*soot;vec3 col=wall;
 vec2 p=m-ctr;float in0=sq(p,hf),ia=smoothstep(px*.6,-px*.6,in0)*win;
 {float sl=ctr.y-hf.y,dr=smoothstep(sl-1.1,sl-.05,m.y)*step(m.y,sl)*step(abs(p.x),hf.x)*smoothstep(.55,.95,fn(vec2(wm.x*8.,wm.y*.55+sd)));col*=1.-.20*dr*win;}
 if(ia>.003){vec2 q=p+dir*dep;float ed=sq(q,hf);vec3 gc,ge=vec3(0.),gn=N0;float gr=.07,gm_=.35;bool lit=h.x<(uFine>1.5?.40:.30),broke=!lit&&h.y>.965;
  if(ed>0.){vec2 e=abs(q)-hf;gc=wall*(q.y<-hf.y?1.1:.55);gn=normalize((e.x>e.y?-T0*sign(q.x):vec3(0.,-sign(q.y),0.))+N0*.4);gr=.85;gm_=0.;}
  else{float bar=vr<.5?min(-ed-.05,abs(q.x)-.028):vr<1.5?min(-ed-.05,abs(abs(q.x)-.43)-.03):vr<2.5?min(-ed-.045,min(abs(q.x-.30)-.028,abs(q.y+.62)-.024)):vr<5.5?min(-ed-.04,abs(abs(q.x)-.8)-.026):vr<6.5?min(-ed-.05,abs(q.y)-.025):min(-ed-.05,min(abs(q.x)-.028,abs(q.y-.52)-.024));float fa=smoothstep(px*.6,-px*.6,bar);
   gc=vec3(.10,.125,.135);gn=normalize(N0+T0*((h2.x-.5)*.04+(fn(wm*1.6)-.5)*.02)+vec3(0.,(h2.y-.5)*.04,0.));if(broke){float a=atan(q.y,q.x);if(length(q*vec2(1.,.7))<.20+.30*fn(vec2(a*2.6+h.x*40.,h.y*9.))){gc=vec3(.006);gm_=0.;gr=.9;}}
   if(lit){vec3 L=vec3(.62,.49,.36);if(vr>4.5&&vr<5.5){if(px<.5)L=mix(desks(wm.x,q.y+ctr.y-.36,dir,id+sd*.37,px),L,smoothstep(.25,.5,px));L*=1.1;}
    else if(px<.35){vec2 rq=(q+hf)/(hf*2.)*vec2(3.,2.6);float n8=floor(h2.x*7.999);vec3 rm=room(uHome,rq,dir*vec2(3.,2.6)/(hf*2.)*.75,vec3(3.,2.6,3.6),2.6,vec2(mod(n8,4.),floor(n8*.25)),vec2(4.,2.),clamp(log2(px*190.),uFine>1.5?0.:1.,6.));vec2 b=q+dir*.8;if(h2.y>.66)rm=person(rm,who(b,(h.y-.5)*hf.x*1.2,.28+.2*h.x),h.y);float cu=h.y<.25?1.:h.y<.55?step(hf.x*(.45+.3*h2.x),abs(q.x)):0.;rm=mix(rm,vec3(.60,.55,.46)*(.55+.12*sin(q.x*46.))*(.6+.4*smoothstep(-hf.y,hf.y,q.y)),cu);L=mix(rm,L,smoothstep(.12,.35,px));}
    ge=L*.55*(.6+.7*h2.y);gm_*=.35;}
   else if(!broke&&h.x<.66&&!(vr>4.5&&vr<5.5)){float bl=step(hf.y*(1.-1.7*h2.x),q.y);gc=mix(gc,vec3(.30,.29,.27)*(.75+.25*sin(q.y*120.)*smoothstep(.03,.008,px)),bl*.8);gm_*=1.-bl*.7;}
   if(uFine>1.5&&gm_>.1&&!broke){vec4 a=across(gn,V,px,dist);float F=.12+.88*pow(1.-max(dot(V,gn),0.),4.);if(lit)F*=.45;gS=a.rgb*F*ek*1.9*(1.-fa)*ia;gc*=.4;gm_=0.;gr=.35;}
   gc=mix(gc,frc,fa);ge*=1.-fa;gr=mix(gr,.5,fa);gm_*=1.-fa;gc*=mix(1.,.55,smoothstep(0.,dep*.9+.02,q.y-hf.y+dep*.9));}
  col=mix(col,gc,ia);gE+=ge*ia;gR=mix(gR,gr,ia);gMt=mix(gMt,gm_,ia);gN=normalize(mix(gN,gn,ia));}
 diffuseColor.rgb=col*mix(.6,1.,smoothstep(0.,.9,vFW.y));}}`;
// a run of shopfronts, 5.2 m by 3.4 m each
export const OPEN={value:0};// how many shops are still in business: only the opening film raises it
// panes that have been smashed (src/smash.js): where, and how wide the hole is
export const BRK={value:Array.from({length:8},()=>new T.Vector4())};
const SHOP=`{${HEAD}
 if(abs(N0.y)>.5){diffuseColor.rgb=vec3(.12);}else{const vec2 CS=vec2(5.2,3.4);vec2 c=vFC;c.y=fract(c.y-1e-4);vec2 id=vec2(floor(c.x),0.),m=vec2(c.x-id.x,c.y)*CS;vec2 fw=fwidth(vFC)*CS;float px=max(max(fw.x,min(fw.y,.5)),1e-4);vec2 h=fh(id+vec2(sd*5.3,sd*2.7)+.5),h2=fh(id.yx+vec2(sd*1.9,4.)+.5),b0=fh(vec2(sd*1.3,sd*.7)+2.5);vec2 wm=vec2(vFC.x,c.y)*CS;
 // which part of town this is decides half the signs; no two alike in twelve doors. Which room belongs to which sign: rows of tools/city_art.py
 float D=floor(vColor.r*255.+.5),kk=mod(floor(b0.y*12.)+id.x*5.,12.),si=kk<6.?10.+D*6.+kk:mod(floor(b0.x*10.)+kk,10.);const float RM[64]=float[64](0.,1.,2.,4.,6.,5.,12.,2.,0.,2., 7.,3.,11.,4.,14.,1., 1.,15.,2.,0.,2.,9., 8.,8.,1.,1.,13.,9., 3.,11.,11.,2.,9.,4., 14.,4.,11.,10.,1.,8., 2.,2.,1.,2.,9.,2., 9.,12.,9.,3.,15.,0., 14.,14.,13.,13.,5.,11., 9.,11.,9.,2.,0.,7.);float rm_=RM[int(si)];bool core=D>1.5&&D<2.5||D>5.5&&D<6.5,tidy=core||D>3.5&&D<4.5||D>7.5;
 vec3 stone=texture2D(uCA,wm*.27).rgb;vec4 wn=texture2D(uWN,vec2(wm.x,-wm.y)/2.4);vec3 brk=texture2D(uWA,vec2(wm.x,-wm.y)/2.4).rgb;bool sub=D>4.5,isB=b0.x<.55&&!core&&!sub;vec3 pier=isB?brk*.8:stone*mix(vec3(.20,.19,.18),vec3(.30,.27,.23),b0.y);vec3 paint=mix(mix(vec3(.05,.085,.07),vec3(.09,.035,.03),step(.33,h2.y)),vec3(.045,.05,.065),step(.66,h2.y));if(core)paint=mix(vec3(.075,.062,.05),vec3(.05,.055,.06),step(.5,b0.y));else if(D>4.5&&D<5.5||D>.5&&D<1.5)paint=mix(paint,mix(vec3(.16,.025,.02),vec3(.03,.10,.075),step(.5,h2.y)),.8);else if(D>7.5)paint=mix(vec3(.15,.085,.045),vec3(.05,.075,.06),step(.5,h2.y));
  if(sub){paint=b0.x<.45?vec3(.30,.31,.32):b0.x<.8?vec3(.055,.05,.046):vec3(.42,.42,.41);pier=mix(vec3(1.),stone*2.4,.4)*(b0.y<.4?vec3(.50,.46,.39):b0.y<.7?vec3(.44,.45,.45):vec3(.40,.31,.23));}
 vec3 col=pier;gN=isB?wallN(wn,1.35,N0,T0):N0;gR=.85;
 float pil=min(m.x,CS.x-m.x)-.2;
 if(pil>-px){gN=N0;float up=m.y-2.70;
  if(up>0.){// the sign board
   vec2 s=(m-vec2(.26,2.80))/vec2(4.68,.52);col=paint*1.3*(.6+.6*stone.r);gR=.55;if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.){vec2 su=vec2(mod(si,2.),floor(si*.5))+vec2(s.x,1.-s.y);vec3 sg=textureGrad(uSign,su/vec2(2.,32.),vec2(fw.x/9.4,0.),vec2(0.,fw.y/16.8)).rgb;sg*=.72+.4*stone.r;col=sg*.55;gR=.4;if(h.y>.38)gE+=sg*sg*.62*(.75+.25*smoothstep(.5,.0,abs(s.x-.5)));}col*=1.-.7*smoothstep(.05+px,.0,min(abs(m.y-2.72),abs(m.y-3.38)));}
  else{float ty=h.x;if(ty<.40&&ty>.40*(1.-uOpen))ty=.41+ty*.5;else if(ty>=.74&&uOpen>.9)ty=.60;// under .40 a shutter, under .74 open for nobody, under .88 dark, then boarded
   vec2 ctr=vec2(2.6,1.35),hf=vec2(2.36,1.35);bool sh=ty<.40;float dep=sh?.10:.20;vec2 p=m-ctr,q=p+dir*dep;float ed=sq(q,hf);
   if(ed>0.&&q.y>-hf.y){vec2 e=abs(q)-hf;gN=e.x>e.y?normalize(-T0*sign(q.x)+N0*.4):vec3(0.,-1.,0.);col=e.x>e.y?paint*(.7+.5*stone.r):paint*.35;}
   else if(sh){vec2 u=q+hf;float fz=u.y/.105,ph=fract(fz);float cu=smoothstep(.030,.010,px);vec3 mt=mix(mix(vec3(.34,.35,.36),vec3(.16,.22,.20),step(.45,h2.y)),vec3(.28,.24,.19),step(.8,h2.y));vec3 ys=textureGrad(uYard,vec2(fract(wm.x*.42+h2.x)*.484+.008,fract(u.y*.42+h2.y)),vec2(fw.x*.2,0.),vec2(0.,fw.y*.4)).rgb;float ry=clamp((ys.r-ys.b)*3.4-.14,0.,1.);float gr=clamp((ys.g-.2)*1.9,.15,1.15);col=mt*(.42+.95*gr);col*=mix(1.,.62+.55*sin(ph*3.14159),cu);gN=normalize(N0+vec3(0.,cos(ph*3.14159)*.75*cu,0.)+T0*(fn(wm*2.2)-.5)*.16);gR=.42;gMt=.35;
    float ru=clamp(ry*(.45+1.1*(1.-u.y/2.7)),0.,1.);col=mix(col,ys*vec3(.62,.44,.30)*(.7+.4*sin(ph*3.14159)),ru*.85);gMt*=1.-ru;
    if(u.y<.12){col=vec3(.05);}if(core){vec2 pq=vec2(fract(u.x/.944)*.944,u.y);float se=min(min(pq.x,.944-pq.x),abs(u.y-1.35));col=mix(vec3(.10,.078,.055),vec3(.13,.135,.14),step(.5,b0.y))*(.75+.4*stone.r)*(1.-.75*smoothstep(.012+px,.0,se));gN=normalize(N0+T0*(h2.x-.5)*.05);gR=.28;gMt=.6;gE+=vec3(.30,.20,.11)*pow(max(0.,1.-u.y/2.4),2.)*smoothstep(.5,.0,abs(pq.x-.472));}
    float gi=mod(floor(b0.x*16.)+id.x*7.,16.);vec2 g=vec2((u.x-.12)/4.5,(u.y-.18)/2.25);if(g.x>0.&&g.x<1.&&g.y>0.&&g.y<1.&&h2.x>(tidy||sub?.80:.20)){vec4 a=textureGrad(uGraf,(vec2(mod(gi,2.),floor(gi*.5))+vec2(g.x,1.-g.y))/vec2(2.,8.),vec2(fw.x/9.,0.),vec2(0.,fw.y/18.));float k=a.a*(.86+.14*gr);col=mix(col,a.rgb*a.rgb*.0+a.rgb*(.55+.45*sin(ph*3.14159)),k*.92);gMt*=1.-k;gR=mix(gR,.5,k);}
    col*=mix(1.,.45,smoothstep(.45,.0,hf.y-q.y));}
   else{vec2 u=q+hf;float dx=h2.y<.5?u.x:4.72-u.x;bool door=dx>3.62;float fr=.055;float bar;vec2 g;
    // door leaf, or window over a tiled base with small panes above
    if(door)bar=min(min(dx-3.62-.07,4.72-dx-.07),min(min(u.y-.24,2.62-u.y),abs(u.y-2.12)-.04));else bar=min(min(dx-.04,3.62-dx-.02),min(min(u.y-.56,2.66-u.y),min(abs(u.y-2.10)-.04,max(abs(fract(dx/.9+.02)-.5)*-.9+.45-.02,2.14-u.y))));
     if(sub&&!door)bar=min(min(dx-.05,3.62-dx-.02),min(min(u.y-.24,2.64-u.y),min(abs(u.y-2.10)-.028,abs(dx-1.83)-.028)));
    float fa=smoothstep(px*.6,-px*.6,bar);gn_:;
    if(sub&&!door&&u.y<.20){col=paint*.8;gR=.5;}else if(!sub&&!door&&u.y<.52){vec2 t=u/.105;vec2 ti=floor(t),tf=abs(fract(t)-.5);col=mix(paint*2.2,vec3(.35,.33,.29),step(.5,b0.y))*(.7+.5*fh(ti+sd).x)*(.6+.5*stone.r);col*=1.-.6*smoothstep(.44-px*4.,.5,max(tf.x,tf.y));gR=.28;}
    else if(ty>=.88){float k=u.x/.61;col=textureGrad(uYard,vec2(fract(u.y*.5+floor(k)*.31+h.y)*.484+.508,fract(u.x*.55+floor(k)*.23)),vec2(fw.x*.2,0.),vec2(0.,fw.y*.4)).rgb*(.75+.6*fh(vec2(floor(k),sd)).x)*1.5;col*=1.-.75*smoothstep(.03,.0,abs(fract(k)-.5)*-.61+.305);gR=.88;float gi=h.y<.33?5.:h.y<.66?7.:10.;vec2 g2=vec2((u.x-.3)/4.,(u.y-.7)/1.9);if(g2.x>0.&&g2.x<1.&&g2.y>0.&&g2.y<1.){vec4 a=textureGrad(uGraf,(vec2(mod(gi,2.),floor(gi*.5))+vec2(g2.x,1.-g2.y))/vec2(2.,8.),vec2(fw.x/8.,0.),vec2(0.,fw.y/16.));col=mix(col,a.rgb*.6,a.a*.9);}}
    else{bool on=ty<.74;vec3 r=room(uShopT,vec2(u.x*1.1,min(u.y*1.1,2.98)),dir*1.05,vec3(5.2,3.,5.),3.2,vec2(mod(rm_,2.),floor(rm_*.5)),vec2(2.,8.),clamp(log2(px*215.),uFine>1.5?0.:1.,6.));if(h2.x>.35){vec2 b=u+dir*1.3;r=person(r,who(b,1.+h.y*2.2,1.62),h.y);if(uFine>1.5&&h2.x>.7){b=u+dir*2.4;r=person(r,who(b,3.4-h.y*2.,1.60),h2.y);}}
     col=vec3(.10,.12,.125);gMt=.35;gR=.05;gN=normalize(N0+T0*(fn(wm*1.3)-.5)*.03);r*=.35+.9*r;if(on){gE+=r*(uFine>1.5?1.02:.80);gMt=.12;}else{gE+=r*.035;
      // a star of cracks
      vec2 ck=u-vec2(1.+2.*h.y,1.45);float a=atan(ck.y,ck.x),rr=length(ck);float ln=abs(fract(a*1.9+.25*fn(vec2(rr*5.,a*3.)))-.5)*rr*.5;float ci=abs(fract(rr*3.2+.2*fn(vec2(a*4.,1.)))-.5)*.3;float cr=max(smoothstep(.012+px,.0,ln),smoothstep(.010+px,.0,ci)*step(.5,fn(vec2(a*6.,floor(rr*3.2)))))*smoothstep(1.3,.2,rr);col=mix(col,vec3(.55),cr*.6);gMt*=1.-cr;gR=mix(gR,.6,cr);if(rr<.16+.12*fn(vec2(a*4.,h.x*50.))){col=vec3(.004);gMt=0.;gE*=.3;}}
     float rfl=1.;
     // smashed: a jagged hole you look straight in through, teeth of glass round it, cracks running to the frame
     for(int i=0;i<8;i++){vec4 k=uBrk[i];if(k.w<=0.||door&&k.w<9.)continue;vec2 e=vec2(dot(vFW.xz-k.xz,T0.xz),vFW.y-k.y);if(abs(dot(vFW.xz-k.xz,N0.xz))>.7||abs(e.x)>2.6)continue;float a=atan(e.y,e.x),l=length(e*vec2(.86,1.)),sg=floor(a*3.5+float(i)),j=k.w*(.70+.62*fh(vec2(sg,float(i)*3.+floor(k.x))).x-.55*abs(fract(a*3.5+float(i))-.5));
      if(l<j){rfl=0.;col=vec3(.006);gMt=0.;gR=1.;gE=r*(on?1.05:.10);gN=N0;if(u.y<.72)gE*=.5;}else{float ck=min(abs(fract(a*3.5+float(i))-.5)*l*.5,abs(fract(l*2.1+.3*fn(vec2(a*4.,1.)))-.5)*.4);float w=smoothstep(.012+px,.0,ck)*smoothstep(2.6,.6,l);w=max(w,smoothstep(.035+px,.0,l-j));col=mix(col,vec3(.62,.72,.76),w*.8);gMt*=1.-w;gR=mix(gR,.35,w);gE*=1.-.5*w;}}
     if(uFine>1.5&&rfl>.5&&gMt>.01){vec4 a=across(gN,V,px,dist);float F=.07+.93*pow(1.-max(dot(V,gN),0.),4.);gS=a.rgb*F*ek*1.7;gMt=0.;gR=.3;}
     // flyers taped to the glass
     for(int i=0;i<3;i++){vec2 k=fh(vec2(float(i)*3.1+sd,id.x*2.+h.x*9.));if(k.x>.6)continue;vec2 f=u-vec2(.5+k.y*2.7,1.0+k.x*1.3);float d=sq(f,vec2(.12,.165));if(d<px*.5){float ink=step(.45,fn(vec2(f.x*46.,f.y*30.+k.x*50.)))*step(d,-.02)+step(.09,f.y);vec3 pc=mix(vec3(.62,.60,.54),k.y<.4?vec3(.62,.52,.12):vec3(.55,.20,.16),step(.6,k.y)+step(k.y,.2));col=mix(pc,vec3(.05),min(ink,1.)*.8);gE=col*(on?.16:.0);gS=vec3(0.);gMt=0.;gR=.8;}}}
    if(fa>0.&&ty<.88){col=mix(col,paint*(.8+.5*stone.r),fa);gE*=1.-fa;gS*=1.-fa;gMt*=1.-fa;gR=mix(gR,.5,fa);gN=N0;}
    if(door&&u.y<.24){col=paint*.9;gE*=0.;gMt=0.;gR=.6;}if(door&&abs(dx-3.78)<.018&&abs(u.y-1.05)<.16){col=vec3(.6,.55,.45);gMt=.9;gR=.3;gE*=0.;}
    float oc=smoothstep(.42,.0,hf.y-q.y);col*=1.-.6*oc;}
   col*=mix(.4,1.,smoothstep(0.,.35,m.y));}}
 else col*=mix(.4,1.,smoothstep(0.,.8,m.y))*(.7+.45*stone.r);
 diffuseColor.rgb=col;}}`;
export const wrap=(m,key,body,extra,k,uni)=>{const f=m.onBeforeCompile;m.customProgramCacheKey=()=>key;m.onBeforeCompile=s=>{f(s);Object.assign(s.uniforms,uni,{uFine:FINE,uTm:TM},SKY);
 s.vertexShader=s.vertexShader.replace('varying vec3 vFW;','varying vec3 vFW;varying vec3 vWN;varying vec2 vFC;').replace('vFW=(modelMatrix*fw_).xyz;',`vFW=(modelMatrix*fw_).xyz;vWN=normal;vFC=uv*vec2(${k});`);
 s.fragmentShader=s.fragmentShader.replace('float fAmt,fEdge,fCrk;','float fAmt,fEdge,fCrk;'+extra).replace(/float fv\(vec2 p\)/,COMMON+'\n float fv(vec2 p)').replace('#include <map_fragment>',body).replace('#include <color_fragment>','diffuseColor.rgb*=vColor.rgb;')
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=gR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gMt;')
  .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gE*pwr(vFW.xz)+gS;')};return m};
export const facade=(frosty,kind)=>{const i=['brick','office','apt','glass'].indexOf(kind),b=i==0;const m=frosty(new T.MeshStandardMaterial({vertexColors:true,envMapIntensity:i==3?1.25:1}));m.defines={...m.defines,KIND:i};return wrap(m,'facade'+i,FACADE,'uniform sampler2D uWA,uWN,uHome,uYard;','8.,8.',{uWA:{value:CT[b?'brickC':'concC']},uWN:{value:CT[b?'brickN':'concN']},uHome:{value:CT.homeIn},uYard:{value:CT.yard},uCA:{value:CT.concC}})};
export const suburb=frosty=>{const m=frosty(new T.MeshStandardMaterial({vertexColors:true}));return wrap(m,'suburb',SUBURB,'uniform sampler2D uWA,uWN,uHome;','8.,8.',{uWA:{value:CT.brickC},uWN:{value:CT.brickN},uHome:{value:CT.homeIn},uCA:{value:CT.concC}})};
export const shops=frosty=>{const m=wrap(frosty(new T.MeshStandardMaterial({vertexColors:true})),'shops',SHOP.replace('gn_:;',''),'uniform float uOpen;uniform vec4 uBrk[8];uniform sampler2D uWA,uWN,uShopT,uSign,uGraf,uYard;','4.,2.',{uOpen:OPEN,uBrk:BRK,uWA:{value:CT.brickC},uWN:{value:CT.brickN},uShopT:{value:CT.shopIn},uSign:{value:CT.sign},uGraf:{value:CT.graf},uYard:{value:CT.yard},uCA:{value:CT.concC}});const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('diffuseColor.rgb*=vColor.rgb;','')};return m};
// The same brick, stone, paint and rooms, on walls with real windows (src/kit.js). vK: 0 brick 1 stone 2 painted wood 3 glass 4 air conditioner, and
// how deep in a corner. vG: place in the pane, size of the pane. vS: building, window, material forced on it
const KITB=`{${HEAD.replace('vColor.a','1.')}
 float fd_=smoothstep(uNear-10.,uNear,dist);if(fd_>0.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<fd_)discard;
 float id=floor((vS.z>=0.?vS.z:vK.x)+.5);sd=floor(vS.x+.5);float wi=floor(vS.y*997.+.5);vec2 bh_=fh(vec2(sd*1.7,sd*.9)+3.5),h=fh(vec2(wi*1.37,sd*3.1)+.5),h2=fh(vec2(sd*2.3,wi*.73)+9.5);bool up=abs(N0.y)>.6;vec2 wm=up?vFW.xz:vec2(dot(vFW.xz,T0.xz),vFW.y),wu=vec2(wm.x,-wm.y)/2.4;
 vec3 trim=bh_.y<.6?vec3(.42,.38,.31):vec3(.30,.29,.27),frc=bh_.x<.3?vec3(.035,.07,.05):bh_.x<.65?vec3(.05,.045,.04):vec3(.42,.39,.33);float soot=texture2D(uCA,vec2(wm.x*.045,vFW.y*.028)+sd*.13).g;vec3 col;
 if(id<.5){vec4 wn=texture2D(uWN,wu);col=texture2D(uWA,wu).rgb*(.52+.62*soot);gN=up?N0:wallN(wn,1.35,N0,T0);gR=.86;}
 else if(id<1.5){vec3 g=texture2D(uCA,wm*.31).rgb;col=trim*(.55+.75*g.r)*(.72+.4*soot);float st=smoothstep(.45,.8,fn(vec2(wm.x*9.,vFW.y*.8+sd)));if(!up)col*=1.-.28*st;gR=.88;}
 else if(id<2.5){float pe=fn(wm*vec2(26.,9.)+sd);col=mix(frc,vec3(.16,.115,.08),smoothstep(.66,.74,pe)*.8);gR=.55;}
 else if(id>3.5){vec2 q=vG.xy*vec2(.89,.6);float r=length(q-vec2(.36,.30));col=vec3(.40,.39,.36)*(.55+.6*fn(wm*14.));if(N0.y<.5){float rp=fwidth(r),in_=1.-smoothstep(.225-rp,.235+rp,r),bd=smoothstep(-.25,.35,sin(atan(q.y-.30,q.x-.36)*4.+r*9.)),rg=mix(smoothstep(.55,.8,abs(fract(r*17.)*2.-1.)),.3,smoothstep(.012,.035,rp));col=mix(col,mix(vec3(.035)+.05*bd,col*.85,max(rg,1.-smoothstep(.04,.05,r))),in_);}col=mix(col,vec3(.20,.09,.04),smoothstep(.62,.8,fn(vec2(wm.x*18.,wm.y*4.))) *.6);gR=.6;}
 else{vec2 hf=vG.zw*.5,q=(vG.xy-.5)*vG.zw;vec2 fw=fwidth(q);float px=max(max(fw.x,fw.y),1e-4);bool lit=h.x<(uFine>1.5?.46:.34),broke=!lit&&h.y>.92;if(broke){float a=atan(q.y,q.x);broke=length(q*vec2(1.,.6))<(.16+.34*fn(vec2(a*2.6+h.x*40.,h.y*9.))+.12*fn(vec2(a*9.,h.x*70.)))*1.5;}
  col=vec3(.10,.125,.135);gMt=.35;gR=.07;gN=normalize(N0+T0*((h2.x-.5)*.05+(fn(wm*1.6)-.5)*.03)+vec3(0.,(h2.y-.5)*.05,0.));if(broke){col=vec3(.006);gMt=0.;gR=.9;}
  if(lit){vec2 rq=(q+hf)/(hf*2.)*vec2(3.,2.6);float n8=floor(h2.x*7.999);vec3 rm=room(uHome,rq,dir*vec2(3.,2.6)/(hf*2.)*.75,vec3(3.,2.6,3.6),2.6,vec2(mod(n8,4.),floor(n8*.25)),vec2(4.,2.),clamp(log2(px*190.),uFine>1.5?0.:1.,6.));vec2 b=q+dir*.8;if(h2.y>.62)rm=person(rm,who(b,(h.y-.5)*hf.x*1.2,.28+.2*h.x),h.y);
   float cu=h.y<.25?1.:h.y<.6?step(hf.x*(.45+.3*h2.x),abs(q.x)):0.;vec3 cl=mix(vec3(.75,.42,.18),vec3(.55,.5,.42),h2.x)*(.5+.22*sin(q.x*46.+sin(q.y*3.)*1.2))*(.55+.45*smoothstep(-hf.y,hf.y,q.y));gE=mix(rm,cl,cu)*.55*(.55+.75*h2.y);gMt*=.35;}
  else if(!broke&&h.x<.72){float bl=step(hf.y*(1.-1.7*h2.x),q.y);col=mix(col,vec3(.125,.12,.108)*(.72+.28*sin(q.y*120.)*smoothstep(.03,.008,px)),bl*.75);gMt*=1.-bl*.6;}
  if(uFine>1.5&&!broke){vec4 a=across(gN,V,px,dist);float F=.09+.91*pow(1.-max(dot(V,gN),0.),4.);gS=a.rgb*F*ek*1.7;gMt=0.;gR=.3;}
  col*=mix(.45,1.,smoothstep(hf.y,hf.y-.35,q.y));}
 float ao=mix(.25,1.,vK.y*vK.y);diffuseColor.rgb=col*(id>2.5?1.:ao);gE*=mix(.6,1.,ao);}`;
export const kitMat=(frosty,near)=>{const m=frosty(new T.MeshStandardMaterial()),f=m.onBeforeCompile;wrap(m,'kit',KITB,'varying vec2 vK;varying vec4 vG;varying vec3 vS,vT;uniform float uNear;uniform sampler2D uWA,uWN,uHome;','1.,1.',{uWA:{value:CT.brickC},uWN:{value:CT.brickN},uHome:{value:CT.homeIn},uCA:{value:CT.concC},uNear:near});
 const g=m.onBeforeCompile;m.onBeforeCompile=s=>{g(s);s.vertexShader=s.vertexShader.replace('varying vec2 vFC;','varying vec2 vFC;attribute vec2 aM;attribute vec4 aG;attribute vec3 aS,aT;varying vec2 vK;varying vec4 vG;varying vec3 vS,vT;').replace('vWN=normal;','vWN=mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));vK=aM*vec2(1.,1./255.);vG=aG*vec4(1.,1.,length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));vS=aS;vT=aT;').replace('vFC=uv*vec2(1.,1.);','vFC=vec2(0.);');s.fragmentShader=s.fragmentShader.replace('diffuseColor.rgb*=vColor.rgb;','diffuseColor.rgb*=vT;')};return m};
// ---- cars: a smooth body lofted along its length, painted from side, top, front and back. a: wheel colour and a flag that says wheel
const lerp=(a,b,t)=>a+(b-a)*t,curve=(P,z)=>{if(z<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(z<=P[i][0]){const a=P[i-1],b=P[i],p=P[i-2]||a,n=P[i+1]||b,t=(z-a[0])/(b[0]-a[0]),h=b[0]-a[0],m0=(b[1]-p[1])/(b[0]-p[0]||1)*h,m1=(n[1]-a[1])/(n[0]-a[0]||1)*h,s=Math.abs(b[1]-a[1])*2.4,cl=v=>Math.max(-s,Math.min(s,v)),t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[1]+(t3-2*t2+t)*cl(m0)+(3*t2-2*t3)*b[1]+(t3-t2)*cl(m1)}return P[P.length-1][1]};
const CAR={car:{z:[-2.3,2.34],top:[[-2.3,.90],[-2.18,1.0],[-1.66,1.05],[-1.5,1.10],[-1.05,1.33],[-.72,1.43],[-.1,1.46],[.35,1.42],[.7,1.25],[1.12,1.02],[1.3,.965],[1.9,.86],[2.2,.76],[2.34,.62]],sh:[[-2.3,.86],[-1.6,.90],[0,.88],[1.2,.86],[2.0,.78],[2.34,.62]],w:[[-2.3,.74],[-2.12,.83],[-1.5,.895],[0,.91],[1.4,.89],[2.0,.82],[2.22,.72],[2.34,.56]],y0:[[-2.3,.36],[-2.0,.24],[2.0,.22],[2.34,.34]],wb:[1.36,-1.36],r:.345,row:0,h:1.5},
 suv:{z:[-2.32,2.36],top:[[-2.32,1.02],[-2.26,1.24],[-2.08,1.66],[-1.8,1.76],[-.6,1.80],[.3,1.77],[.7,1.58],[1.18,1.22],[1.34,1.15],[1.95,1.06],[2.24,.94],[2.36,.74]],sh:[[-2.32,1.0],[-1.6,1.08],[0,1.07],[1.2,1.05],[2.0,.96],[2.36,.74]],w:[[-2.32,.80],[-2.15,.87],[-1.5,.92],[0,.94],[1.4,.92],[2.0,.86],[2.24,.77],[2.36,.62]],y0:[[-2.32,.42],[-2.0,.30],[2.0,.28],[2.36,.42]],wb:[1.42,-1.42],r:.38,row:1,h:1.9}};
export function carGeo(k,lo){const S=CAR[k],nz=lo?11:34,P=[],N=[],A=[],I=[],ring=lo?7:12;
 const st=(z)=>{const w=curve(S.w,z),y0=curve(S.y0,z),sh=curve(S.sh,z),tp=Math.max(curve(S.top,z),sh+.012),k=Math.max(0,Math.min(1,(tp-sh-.10)/.34)),rw=lerp(w*.80,Math.min(w*.80,.62),k),o=[[0,y0],[w*.62,y0],[w*.93,y0+.03],[w*.985,y0+.16],[w,lerp(y0,sh,.55)],[w*.985,sh-.05],[w*lerp(.95,.955,k),sh+.012],[lerp(w*.90,lerp(w*.93,rw,.52),k),sh+(tp-sh)*lerp(.45,.55,k)],[lerp(w*.82,rw+.02,k),sh+(tp-sh)*lerp(.72,.90,k)],[lerp(w*.62,rw*.86,k),sh+(tp-sh)*lerp(.90,.975,k)],[w*.34,sh+(tp-sh)*.995],[0,tp]];return lo?[o[0],o[1],o[3],o[5],o[7],o[9],o[11]]:o};
 const zs=[];for(let i=0;i<=nz;i++){const t=i/nz*2-1,u=Math.sign(t)*(1-Math.pow(1-Math.abs(t),lo?1:1.25));zs.push(lerp(S.z[0],S.z[1],u*.5+.5))}
 const full=ring*2-1;for(const z of zs){const q=st(z);for(let i=0;i<full;i++){const p=i<ring?q[i]:q[full-1-i],s=i<ring?1:-1;P.push(p[0]*s,p[1],z)}}
 for(let i=0;i<nz;i++)for(let j=0;j<full-1;j++){const a=i*full+j,b=a+1,c=a+full,d=c+1;I.push(a,b,c,b,d,c)}
 // ends
 for(const e of[0,nz]){const o=e*full,n=P.length/3;let y=0;for(let j=0;j<full;j++)y+=P[(o+j)*3+1]/full;P.push(0,y,zs[e]+(e?.035:-.03));for(let j=0;j<full-1;j++)e?I.push(o+j,o+j+1,n):I.push(o+j+1,o+j,n)}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();if(g.attributes.normal.getX((nz>>1)*full+4)<0){for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}g.setIndex(I);g.computeVertexNormals()}
 g=g.toNonIndexed();const L=[g];const n0=g.attributes.position.count;g.setAttribute('wc',new T.BufferAttribute(new Float32Array(n0*4),4));
 const part=(q,c,m=1)=>{q=q.index?q.toNonIndexed():q;const n=q.attributes.position.count,a=new Float32Array(n*4),C=new T.Color(c);for(let i=0;i<n;i++)a.set([C.r,C.g,C.b,m],i*4);q.setAttribute('wc',new T.BufferAttribute(a,4));q.deleteAttribute('uv');L.push(q)};
 for(const s of[-1,1])for(const z of S.wb){const r=S.r,X=.80+(S.row?.03:0),cy=(ra,w,x,sg)=>{const q=new T.CylinderGeometry(ra,ra,w,sg);q.rotateZ(Math.PI/2);return q.translate(s*x,r,z)};if(lo){part(cy(r,.2,X,10),'#0b0b0c');part(cy(r*.6,.212,X,8),'#6d7276',2);continue}
  const pr=[[r*.62,-.1],[r*.95,-.1],[r,-.05],[r,.06],[r*.95,.112],[r*.66,.108]].map(p=>new T.Vector2(...p)),ty=new T.LatheGeometry(pr,16);ty.rotateZ(-Math.PI/2*s);ty.translate(s*X,r,z);part(ty,'#0a0a0b');part(cy(r*.64,.13,X,14),'#08090a');for(let i=0;i<5;i++)for(const e of[-.1,.1]){const b=new T.BoxGeometry(.035,r*.60,.042);b.translate(0,r*.32,0);b.rotateX(i*1.2566+e);b.translate(s*(X+.075),r,z);part(b,'#a9aeb2',2)}{const t=new T.TorusGeometry(r*.625,.018,4,16);t.rotateY(Math.PI/2);t.translate(s*(X+.088),r,z);part(t,'#b6bbbf',2)}part(cy(r*.15,.03,X+.085,7),'#8d9296',2)}
 // mirrors
 if(!lo)for(const s of[-1,1]){const q=new T.SphereGeometry(.1,8,6);q.scale(.9,.72,.62);q.translate(s*(S.row?1.0:.965),S.row?1.16:.99,.82);part(q,'#0d0e10')}
 return L}
const CARF=`{vec3 on=normalize(vON);vec2 u;float row=uRow;bool wh=vWc.a>.5;if(wh){diffuseColor.rgb=vWc.rgb*(.7+.3*smoothstep(0.,.5,vOP.y));gR=vWc.a>1.5?.35:.8;gMt=vWc.a>1.5?.85:0.;}else{
  vec2 a;if(on.y>.62){a=vec2((vOP.z+2.5)/5.,(384.+(1.-vOP.x)*204.8)/2048.);}else if(abs(on.z)>abs(on.x)*1.15){float hh=uRow>.5?1.9:1.5;a=vec2((on.z>0.?0.:.5)+(1.+vOP.x*(on.z>0.?1.:-1.))*.25,(794.+230.*(1.-vOP.y/hh))/2048.);}else a=vec2((vOP.z+2.5)/5.,(384.-vOP.y*204.8)/2048.);
  a.y+=uRow*.5;vec2 lx=vec2(length(dFdx(vOP)),length(dFdy(vOP)));vec4 t=textureGrad(uCar,a,vec2(lx.x*.2,0.),vec2(0.,lx.y*.1));vec3 pc=diffuseColor.rgb*vColor.rgb;float p=t.a;float lum=dot(t.rgb,vec3(.333));diffuseColor.rgb=mix(t.rgb,pc*t.rgb,p);gR=mix(.10,.24,p);gMt=mix(.25,.30,p);{float L=smoothstep(.42,.72,lum)*(1.-smoothstep(.10,.55,p));gMt*=1.-L;if(vOP.z>1.8&&vOP.y<1.1&&abs(vOP.x)>.34)gE=vec3(.42,.39,.33)*L*(.35+.65*smoothstep(.35,.0,abs(fract(vOP.x*9.)-.5)))*step(.8,uGl);}if(t.r>.18&&t.g<.12&&p<.5&&vOP.z<0.)gE=vec3(.35,.01,.005)*uGl;
  float ao=smoothstep(.1,.55,vOP.y);diffuseColor.rgb*=.35+.65*ao;gR=mix(.6,gR,ao);float dr=fn(vFW.xz*3.+vFW.y*2.);gR+=dr*.10;
  if(uFine>1.5&&vDm.x<1.5){vec3 N=normalize(vWNc),V=normalize(cameraPosition-vFW),r=reflect(-V,N);if(r.y>-.25){float F=.05+.95*pow(1.-max(dot(V,N),0.),5.);F=mix(max(F,.16),F,p);float az=atan(r.z,r.x)*9.+dot(vFW.xz,vec2(.021,.017)),b=floor(az),top=.10+.42*fh(vec2(b,3.)+.5).x;vec3 c=min(skyAt(vec3(r.x,abs(r.y)+.02,r.z)),vec3(5.))*.8;float in_=smoothstep(.02,-.02,r.y-top);vec2 q=vec2(az*9.,r.y*44.);vec2 e=fh(floor(q)+.5);vec3 w=vec3(.05,.045,.055)+vec3(1.3,.85,.45)*step(.72,e.x)*step(abs(fract(q.x)-.5),.33)*step(abs(fract(q.y)-.5),.30);c=mix(c,w,in_);c=mix(vec3(.03),c,smoothstep(-.25,.0,r.y));gE+=c*F*ao*(1.-gR*.5)*.62;gR=mix(gR,.42,.6);gMt*=.4;diffuseColor.rgb*=mix(1.,.94+.14*step(.82,fh(floor(vOP.zy*260.)+floor(vOP.x*90.)).x)*smoothstep(7.,2.,length(cameraPosition-vFW)),p);}}
  diffuseColor.rgb*=.9+.15*dr;}
 if(vDm.x>.5){float s=fn(vOP.zy*vec2(5.,7.)+vFW.xz*.3)*.6+fn(vOP.xz*13.)*.4;if(vDm.x<1.5){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.15,.14),smoothstep(.62,.70,s)*.4);gE*=step(.45,fn(vOP.xy*3.));}else{// burnt out: soot, rust and bare metal, embers in the seams while it is hot
   float ru=smoothstep(.42,.75,s);diffuseColor.rgb=mix(vec3(.016,.015,.015),vec3(.115,.052,.028),ru*(wh?.2:1.));gR=mix(.55,.95,ru);gMt=.35*(1.-ru);if(!wh&&vOP.y>.98&&abs(on.y)<.86){diffuseColor.rgb=vec3(.003);gR=1.;gMt=0.;}gE=vec3(1.7,.30,.03)*pow(max(0.,1.-abs(fn(vOP.xz*6.+vOP.y*7.)-.5)*16.),2.)*smoothstep(.55,.8,fn(vOP.zx*1.7+4.))*vDm.y+vec3(.9,.16,.02)*smoothstep(.4,1.,vDm.y)*smoothstep(.62,.9,s)*(vOP.y>.98?1.6:.5);}}}`;
export const carMat=(frosty,k)=>{const m=frosty(new T.MeshStandardMaterial({envMapIntensity:1.5}));const f=m.onBeforeCompile;m.customProgramCacheKey=()=>'car';const uRow={value:k=='suv'?1:0},uGl={value:1};// r carries 4 for a dent, 8 for a wreck; g carries how hot it still is, in 4ths of 8
 m.onBeforeCompile=s=>{f(s);Object.assign(s.uniforms,{uCar:{value:CT.car},uRow,uGl,uFine:FINE},SKY);
 s.vertexShader=s.vertexShader.replace('varying vec3 vFW;','varying vec3 vFW;attribute vec4 wc;varying vec4 vWc;varying vec3 vON,vOP,vWNc;varying vec2 vDm;vec3 dentAt(vec3 p,float s){return sin(p.yzx*vec3(3.1,2.3,2.7)+s)*sin(p.zxy*vec3(1.9,3.7,2.1)+s*1.7);}').replace('#include <color_vertex>',`#include <color_vertex>
 vDm=vec2(0.);
#ifdef USE_INSTANCING_COLOR
 vDm.x=floor(instanceColor.r*.25+.001);vDm.y=floor(instanceColor.g*.25+.001)*.125;vColor.rg-=vec2(vDm.x*4.,vDm.y*32.);
#endif`).replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
#ifdef USE_INSTANCING_COLOR
 if(instanceColor.r>3.9)objectNormal=normalize(objectNormal+dentAt(position*1.6,instanceMatrix[3].x)*(instanceColor.r>7.9?.5:.42)*step(.3,position.y));
#endif`).replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING_COLOR
 if(instanceColor.r>3.9){float bad=instanceColor.r>7.9?1.:0.;vec3 q=dentAt(transformed,instanceMatrix[3].x);float up=smoothstep(.35,.9,transformed.y);transformed-=vec3(normal.x,abs(normal.y),normal.z)*max(q.x+.35,0.)*up*mix(.085,.12,bad);transformed+=q*up*mix(.012,.045,bad);transformed.y-=bad*(.16*smoothstep(1.,1.45,transformed.y)+.10);transformed.y=max(transformed.y,.0);}
#endif`).replace('vFW=(modelMatrix*fw_).xyz;',`vFW=(modelMatrix*fw_).xyz;vWc=wc;vON=normal;vOP=position;vWNc=mat3(modelMatrix)*objectNormal;
#ifdef USE_INSTANCING
vWNc=mat3(instanceMatrix)*objectNormal;
#endif
`);
 s.fragmentShader=s.fragmentShader.replace('float fAmt,fEdge,fCrk;',`float fAmt,fEdge,fCrk;varying vec4 vWc;varying vec3 vON,vOP,vWNc;varying vec2 vDm;uniform sampler2D uCar;uniform float uRow,uGl,uFine;${SKYG}float gR,gMt;vec3 gE;`).replace('#include <map_fragment>','').replace('#include <color_fragment>','gE=vec3(0.);\n'+CARF)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=gR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gMt;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gE;')};return m};

// overhead wires, never thinner than a pixel: they fade with distance instead of breaking into dots
export function wires(L){const P=[],D=[],I=[];for(const[a,b]of L){const n=P.length/3;for(const[q,e]of[[a,b],[b,a]])for(const s of[-1,1]){P.push(...q);D.push(e[0],e[1],e[2],s*(q==a?1:-1))}I.push(n,n+1,n+2,n+1,n+3,n+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('o',new T.Float32BufferAttribute(D,4));g.setIndex(I);
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{uPx:{value:.0025}},vertexShader:'attribute vec4 o;uniform float uPx;varying float a;void main(){vec4 p=modelViewMatrix*vec4(position,1.),q=modelViewMatrix*vec4(o.xyz,1.);vec3 d=normalize(q.xyz-p.xyz),n=normalize(cross(d,normalize(p.xyz+vec3(0.,0.,-.001))));float dz=max(-p.z,.5),w=max(.011,uPx*dz);p.xyz+=n*o.w*w;a=min(1.,.011/w*1.7)*smoothstep(170.,60.,dz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.012,.012,.016,a);}'}));m.frustumCulled=false;return m}

// painted things: less of the scan's blotches the stronger the colour, and rain marks down the sides
export const paintwork=m=>{const f=m.onBeforeCompile;m.customProgramCacheKey=()=>'paintwork';m.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('varying vec3 vFW;','varying vec3 vFW;varying float vUp;').replace('vFW=(modelMatrix*fw_).xyz;','vFW=(modelMatrix*fw_).xyz;vUp=normal.y;');s.fragmentShader=s.fragmentShader.replace('varying vec3 vFW;','varying vec3 vFW;varying float vUp;').replace('fAmt=0.;fEdge=0.;',`{vec3 t=diffuseColor.rgb/max(vColor.rgb,vec3(.002));float mx=max(vColor.r,max(vColor.g,vColor.b)),st=(mx-min(vColor.r,min(vColor.g,vColor.b)))/max(mx,.01);float l=dot(t,vec3(.333));l=mix(.53,l,mix(.62,.16,smoothstep(.12,.45,st)));float sd_=abs(vUp)<.5?1.:0.;l*=1.-sd_*.30*smoothstep(.48,.85,fn(vec2((vFW.x+vFW.z)*5.,vFW.y*.6)));l*=mix(1.,.62+.38*smoothstep(0.,1.1,vFW.y),sd_);diffuseColor.rgb=vColor.rgb*l;}fAmt=0.;fEdge=0.;`)};return m};
