// What you walk on and look out over: roads, sidewalks, brick, turf, sand and the sea. Every surface is worked out per pixel from its place
// in the world, helped by one map of the whole city: how far to the kerb, how far to the waterline, how far into the grass, how many trees above.
// The pictures come from tools/ground.py
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import PIC from './ground.json';
import {CT,SKY,SKYG} from './city.js';
import {slot,fill} from './figs.js';
import {FINE} from './gfx.js';
import {ROLL} from './storm.js';
const {sin,cos,abs,max,min,hypot,floor,ceil,PI}=Math,cl=(v,a=0,b=1)=>max(a,min(b,v));
export const GT={};for(const k in PIC){const t=slot(/C$|bits|fir/.test(k)?1:0);t.userData.full=1;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=/C$/.test(k)?4:2;GT[k]=t}
export async function dressGround(R){for(const k in GT)await fill(R,GT[k],PIC[k],undefined,k)}
let seed=60449;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,R=(a,b)=>a+rnd()*(b-a),pick=a=>a[floor(rnd()*a.length)];
// WX: how wet the ground is, how hard it rains, how hard the wind blows, how fast time runs on the water. SEA is the tide line's height
export const WX=new Float32Array([.42,0,0,0]),SEA=-1.7,SLOPE=13;
const mapT=new T.DataTexture(new Uint8Array([0,0,0,0]),1,1);mapT.needsUpdate=true;
const U={uGM:{value:mapT},uGB:{value:new T.Vector4(0,0,1,1)},uWx:{value:WX},uFine:FINE,uSkyK:{value:.34},uCl:{value:0},uP:{value:new T.Vector4()},...SKY};
const pic=o=>{const r={};for(const k in o)r[k]={value:o[k]};return r};
// ---------------------------------------------------------------- what all of them share
const HEAD=`uniform sampler2D uGM,uCrk,uBits;uniform vec4 uGB,uWx;uniform float uFine;float gR,gPud,gH,gW,gMir;vec3 gN;vec2 gX,gY;
 vec4 tg(sampler2D t,vec2 u,float k){return textureGrad(t,u,gX*k,gY*k);}
 vec2 sl(vec4 t){return vec2(t.r,t.a)*2.-1.;}vec2 slC(vec4 t){return vec2(1.-t.r*2.,t.a*2.-1.);}
 // one small thing to a square: which one, where and which way round come from the square's own dice
 vec4 lit(vec2 p,float c,float d,float lo,float n,float sz){vec2 q=p/c,i=floor(q),h=fh(i+c*7.);if(h.x>d)return vec4(0.);vec2 h2=fh(i.yx+3.3+c);float s=sz*(.75+.5*h2.y),a=h.y*6.2832,ca=cos(a),sa=sin(a);vec2 u=(fract(q)-.5-(h2-.5)*max(0.,1.-s*1.4))/s;u=vec2(ca*u.x+sa*u.y,ca*u.y-sa*u.x);if(max(abs(u.x),abs(u.y))>.49)return vec4(0.);float k=lo+floor(fract(h2.x*17.31)*n);vec2 at=(vec2(mod(k,4.),floor(k*.25))+.5+u)*.25;vec4 t=textureGrad(uBits,at,gX*.25/(c*s),gY*.25/(c*s));return vec4(t.rgb*(.62+.55*h2.x),t.a);}
 void lay(inout vec3 c,vec4 t,float w){float a=smoothstep(.35,.6,t.a);c=mix(c,t.rgb*mix(1.,.62,w),a);gR=mix(gR,mix(.62,.26,w),a);gPud*=1.-a;gH=max(gH,a*.8);}`;
const TOP=`vec2 p=vFW.xz;float vd=length(vViewPosition);gX=dFdx(p);gY=dFdy(p);vec4 G=texture2D(uGM,(p-uGB.xy)*uGB.zw);float kd=(G.r-.5)*16.,wl=(G.g-.5)*48.,gd=(G.b-.5)*8.,lf=G.a;vec3 V=normalize(cameraPosition-vFW);float nr=smoothstep(38.,7.,vd);vec4 ck=texture2D(uCrk,p*.1428);float ba=texture2D(uCrk,p.yx*.0323+.3).a,mc=uFine>.5?texture2D(uCrk,p*.0091+.61).a:1.-ba;float damp=uWx.x;gR=.8;gPud=0.;gH=.5;gW=0.;gMir=1.;vec3 c=vec3(.2);vec2 s=vec2(0.);vec3 gn0=vec3(0.,1.,0.);`;
// where water stands: the hollows, and the gutter once it pours
const POOL=(lo,hi,ex='0.')=>`{float th=mix(${lo},${hi},damp),b=ba+${ex}-ck.r*.03;gPud=smoothstep(th,th+.055,b);gW=max(damp*.62,smoothstep(th-.20*damp-.02,th,b));}`;
const BODY={
 // asphalt: patches and tar from the big map, then cracks, stones and what the rain has washed to the kerb
 road:`c=texture2D(uRC,p*.25).rgb;s=slC(texture2D(uRN,p*.25))*1.5;float we=texture2D(uWear,p/23.).r,k=-kd;c*=we*1.32;gH=.4;
  if(ck.r>.02)ck.r*=smoothstep(.40,.62,mc*.45+tg(uCrk,p*.047+.2,.047).a*.55);float cr=ck.r*smoothstep(34.,9.,vd);if(uFine>1.5&&vd<16.){vec2 e=vec2(.006,0.);s-=vec2(texture2D(uCrk,p*.1428+e).r-texture2D(uCrk,p*.1428-e).r,texture2D(uCrk,p*.1428+e.yx).r-texture2D(uCrk,p*.1428-e.yx).r)*.55*step(.02,cr)*smoothstep(16.,7.,vd);vec3 fi=texture2D(uRC,p.yx*1.37).rgb;c*=mix(1.,clamp(fi.g/.036,.45,1.9),.55*smoothstep(12.,2.,vd));}
  float gut=smoothstep(1.25,.12,k)*step(0.,k);
  ${POOL('.74','.565','gut*damp*.16')}
  c*=1.-.72*cr;c*=.84+.34*mc;
  if(gut>.02&&vd<60.){vec4 d=tg(uDC,p*.625,.625);float m=smoothstep(.44,.66,gut*.60+(ba-.5)*.5+(d.a-.4)*.7);c=mix(c,d.rgb*.72,m*.85);if(uFine>.5)s=mix(s,sl(tg(uDN,p*.625,.625))*1.2,m*nr);gH=mix(gH,d.a,m);}
  c*=mix(1.,.50,gW);gR=mix(.80,.46,gW);
  if(vd<(uFine>.5?30.:12.)&&lf+gut>.02){float ld=lf*lf*.55+gut*(.10+lf*.75);lay(c,lit(p,.43,ld,0.,7.6,.44),gW);lay(c,lit(p+7.7,.29,ld*.8,0.,7.6,.50),gW);if(uFine>.5&&vd<14.)lay(c,lit(p,1.9,gut*.30+.045,12.,4.,.085),gW);}`,
 // the slabs: no two poured the same day, moss in the joints, and the wet finds the low corners
 walk:`vec2 q=p/3.;c=texture2D(uWC,q).rgb;s=slC(texture2D(uWN,q))*1.4;vec2 sb=floor(p/1.5);float b1=fh(sb+3.).x;c*=.97+(b1-.5)*.24*smoothstep(70.,12.,vd);c*=.70+.52*mc+.22*(ba-.5);float ed=min(kd,3.);c*=mix(.70,1.,smoothstep(.0,.55,ed));gH=.35;if(uFine>1.5&&vd<12.){vec3 fi=texture2D(uWC,p.yx*1.61).rgb;c*=mix(1.,clamp(fi.g/.30,.5,1.6),.42*smoothstep(12.,2.,vd));}
  float jt=min(min(fract(p.x/1.5),1.-fract(p.x/1.5)),min(fract(p.y/1.5),1.-fract(p.y/1.5)))*1.5;
  c*=1.-.62*ck.r*smoothstep(30.,9.,vd)*step(.62,b1);c=mix(c,vec3(.045,.065,.022)*(.6+.8*ck.a),smoothstep(.030,.010,jt)*smoothstep(.42,.62,ba+lf*.25)*.8*nr);
  s+=vec2(b1-.5,fract(b1*7.3)-.5)*.035;
  ${POOL('.84','.60','(b1-.5)*.10')}
  c*=mix(1.,.50,gW);gR=mix(.74,.40,gW);
  if(vd<(uFine>.5?30.:12.)){float ld=lf*lf*.42;lay(c,lit(p,.43,ld,0.,7.6,.42),gW);lay(c,lit(p+7.7,.29,ld*.7,0.,7.6,.50),gW);if(uFine>.5&&vd<14.)lay(c,lit(p,1.7,.075,12.,4.,.085),gW);}`,
 // Gastown's red brick, laid end to end with a worn face
 pave:`vec2 q=p/vec2(2.4);c=texture2D(uBC,q).rgb*vec3(1.05,.92,.86);s=slC(texture2D(uBN,q))*1.1;c*=.62+.62*mc+.2*(ba-.5);c*=mix(.66,1.,smoothstep(0.,.5,min(kd,3.)));gH=.4;
  ${POOL('.90','.60')}
  c=mix(c,vec3(.04,.055,.02),smoothstep(.56,.72,ba+lf*.2)*.28);c*=mix(1.,.52,gW);gR=mix(.72,.38,gW);
  if(vd<30.){float ld=lf*lf*.5;lay(c,lit(p,.43,ld,0.,7.6,.42),gW);if(uFine>.5&&vd<14.)lay(c,lit(p,1.6,.08,12.,4.,.09),gW);}`,
 // winter grass, worn to mud at the edges and wherever people cut the corner
 turf:`float e=vFW.y>.16?gd:min(kd,gd+4.);if(vFW.y>.16&&e<.05+.20*ck.a)discard;
  vec2 q=p/1.5;if(uFine>1.5&&vd<12.){vec2 vt=V.xz/max(V.y,.28)*.030*smoothstep(12.,7.,vd);q-=vt*(1.-texture2D(uTC,q).a);q-=vt*.6*(.6-texture2D(uTC,q).a);}
  vec4 a=texture2D(uTC,q);vec2 q2=mat2(.8,.6,-.6,.8)*p/2.6;float x=uFine>.5?smoothstep(.44,.58,ba):0.;if(x>.01){vec4 b=textureGrad(uTC,q2,mat2(.8,.6,-.6,.8)*gX*.385,mat2(.8,.6,-.6,.8)*gY*.385);a=mix(a,b,x);}c=a.rgb*.86;if(nr>.01&&uFine>.5)s=sl(tg(uTN,q,.667))*(1.-x)*.9*nr;gH=a.a;
  c*=.62+.72*mc;c=mix(c,c.g*vec3(1.22,.98,.42),smoothstep(.52,.85,1.-mc)*.45);
  float bare=smoothstep(.95,.0,e-(ba-.45)*1.6)*.80+smoothstep(.70,.86,ba)*.75,m=0.;if(bare>.12){vec4 d=tg(uDC,p*.625,.625);m=smoothstep(-.10,.14,bare*1.25-.42-gH*.75+d.a*.45);c=mix(c,d.rgb*(.75+.4*mc),m);if(nr>.01&&uFine>.5)s=mix(s,sl(tg(uDN,p*.625,.625))*1.3*nr,m);gH=mix(gH,d.a,m);}
  {float th=mix(.93,.66,damp);gPud=smoothstep(th,th+.05,ba+m*.10-gH*.05)*smoothstep(.3,.8,m+damp-.5);gW=max(damp*.6,gPud);}
  c*=mix(1.,mix(.72,.46,m),gW);gR=mix(.88,mix(.56,.36,m),gW);gMir=smoothstep(.3,.8,gPud);
  if(vd<(uFine>.5?30.:12.)&&lf>.03){float ld=lf*.62;lay(c,lit(p,.43,ld,0.,7.6,.42),gW);lay(c,lit(p+7.7,.29,ld*.85,0.,7.6,.50),gW);lay(c,lit(p+3.1,.35,ld*.6,1.,2.6,.46),gW);}`,
 // sand: dry and pale up the beach, dark and firm by the water, and everything the last storm left in between
 sand:`gn0=inverseTransformDirection(normalize(vNormal),viewMatrix);vec2 q=p/6.,q2=mat2(.6,.8,-.8,.6)*p/6.4+.37;float x=uFine>.5?smoothstep(.46,.56,ba):0.;mat2 M2=mat2(.6,.8,-.8,.6);
  vec2 H=vec2(0.),n1=H,n2=H;bool A1=x<.99,A2=x>.01;if(A1)H=tg(uSH,q,.1667).ra*(1.-x);if(A2)H+=textureGrad(uSH,q2,M2*gX*.156,M2*gY*.156).ra*x;if(uFine>1.5&&vd<11.){vec2 o=V.xz/max(V.y,.28)*.040*(H.x-.6)*smoothstep(11.,6.,vd)/6.;q+=o;q2+=mat2(.6,.8,-.8,.6)*o;}
  if(A1)n1=sl(tg(uSN,q,.1667));if(A2)n2=sl(textureGrad(uSN,q2,M2*gX*.156,M2*gY*.156));n2=vec2(.6*n2.x+.8*n2.y,-.8*n2.x+.6*n2.y);float y=vFW.y+(ba-.5)*.10,low=smoothstep(-.70,-1.35,y);s=mix(n1,n2,x)*mix(1.45,.35,low)*smoothstep(60.,12.,vd);
  vec4 g=texture2D(uSC,p*.625);c=g.rgb;if(vd<14.&&uFine>.5){vec4 f=textureGrad(uSC,p.yx*1.9+.4,gX.yx*1.9,gY.yx*1.9);c*=mix(1.,clamp(f.g/.36,.45,1.7),.5*smoothstep(14.,3.,vd));}gH=H.x*.7+g.a*.3;
  c*=.70+.30*H.x;c*=.84+.36*mc;c*=vec3(1.16,1.02,.80);c=mix(c,c*vec3(.86,.86,.88),smoothstep(.45,.3,mc)*.6);
  // two old tide lines of weed, bark and shell
  float n=(ba-.5)*7.+(ck.a-.5)*1.6,t1=exp(-pow((wl-17.2-n)/.75,2.)),t2=exp(-pow((wl-5.6-n*.5)/.35,2.)),wr=max(t1,t2),db=smoothstep(.25,.7,H.y)*(.25+wr*1.2);c=mix(c,vec3(.055,.040,.024),min(db,1.)*.8);c=mix(c,vec3(.050,.052,.026)*(.5+ck.a),smoothstep(.22,.62,wr*(.40+H.y+.75*ck.a))*.82);
  float dm=max(damp*.80*(1.15-H.x*.6),max(smoothstep(-.55,-1.10,y),smoothstep(19.5,15.5,wl-n)*.55));gW=clamp(dm,0.,1.);
  {float th=mix(1.0,.70,damp);gPud=smoothstep(th,th+.05,ba+(.5-H.x)*.10)*step(-.4,y);}gMir=gPud;
  c*=mix(1.12,.44,gW);gR=mix(.92,.42,gW);
  if(vd<(uFine>.5?26.:10.)){float sd=.035+wr*.55;lay(c,lit(p,.37,sd,8.,2.,.20),gW);lay(c,lit(p+3.3,.62,wr*.75,10.,2.,.62),gW);lay(c,lit(p+1.7,.9,.05+.2*wr,8.,4.,.13),gW);lay(c,lit(p,.43,lf*.4,0.,7.6,.42),gW);}
  // the last of each wave runs up the sand, stops, and slides back
  if(y<-1.0){float sh=ba*2.6+mc*3.,a=fract(uTm*.115+sh),up=a<.30?sin(a*5.236):1.-smoothstep(.30,1.,a),lv=${SEA.toFixed(2)}+.03+(.16+.22*uWx.z+.10*sin(sh*9.+floor(uTm*.115+sh)*2.4))*up,dy=lv-(vFW.y+(ck.a-.5)*.03+(H.x-.5)*.012);
   gW=max(gW,smoothstep(-.42,-.10,dy));c*=mix(1.,.80,smoothstep(-.3,0.,dy));gR=mix(gR,.20,smoothstep(-.20,-.02,dy));gMir=max(gMir,smoothstep(-.16,-.02,dy)*.55);
   float lc=fv(p*2.3+vec2(0.,uTm*.10)),lace=smoothstep(.20,.03,lc),ed=smoothstep(.050,.012,abs(dy-.012))*(.55+.45*ck.a),fl=smoothstep(0.,.03,dy);c=mix(c,mix(c*.75,vec3(.10,.13,.12),smoothstep(0.,.35,dy)),fl);gPud=max(gPud,fl);gMir=max(gMir,fl);s*=1.-fl*.8;s+=(vec2(fn(p*5.+uTm),fn(p.yx*5.-uTm))-.5)*.10*fl;
   float fo=max(ed,lace*fl*smoothstep(.22,.02,dy)*(.35+.65*step(.3,a)));fo=max(fo,lace*smoothstep(-.16,0.,dy)*.35*smoothstep(.95,.35,a)*step(.3,a));c=mix(c,vec3(.62,.66,.68),fo*.9);gR=mix(gR,.6,fo);gMir*=1.-fo;}`,
 // old paint on the road
 paint:`c=texture2D(uRC,p*.25).rgb;float wn=c.g/.036*.35+texture2D(uWear,p/23.).r*.55+ck.a*.35-ck.r*.5;if(wn<.62)discard;s=slC(texture2D(uRN,p*.25))*.8;c=vColor.rgb*(.55+.5*smoothstep(.6,1.1,wn));
  ${POOL('.74','.565')}
  c*=mix(1.,.62,gW);gR=mix(.62,.34,gW);`,
 // the far shores, seen across the water: yards, trees and roofs run together
 back:`float a=texture2D(uCrk,p*.031).a,b=texture2D(uCrk,p*.11).a;c=mix(vec3(.050,.056,.030),vec3(.085,.080,.074),smoothstep(.45,.6,a));c*=.6+.9*b;vec4 d=texture2D(uDC,p*.4);c*=mix(1.,d.g/.12,.6*nr);c=mix(c,vec3(.030,.040,.018),smoothstep(.55,.7,b+(a-.5)*.4)*.7);gW=damp*.5;c*=mix(1.,.6,gW);gR=mix(.92,.6,gW);gMir=0.;`};
BODY.lot=BODY.road.replace('c*=.84+.34*mc;','c*=vColor.rgb*16.;c*=.70+.60*mc;').replace('k=-kd;','k=9.;');
// the suburbs' sidewalk: one plain strip of broomed concrete that follows its street, a joint every metre and a half, grass creeping over the edge.
// vPq: metres along it, and -1 to 1 across; 100 and up is an open plaza poured in three metre squares
BODY.path=`vec2 q=vPq;bool pz=q.y>50.;float nx=smoothstep(26.,6.,vd);vec2 id=pz?floor(q/3.):vec2(floor(q.x/1.5),7.);vec2 b1=fh(id+3.);c=texture2D(uWC,p*.25).rgb;s=slC(texture2D(uWN,p*.25))*.35;c=mix(vec3(.168,.163,.154),c*.95,.5)*(.93+.15*(b1.x-.5))*(.84+.30*mc);gH=.35;c*=1.+.07*sin(q.x*(pz?90.:140.))*nx*step(vd,9.);
  vec2 f=pz?fract(q/3.)*3.:vec2(fract(q.x/1.5)*1.5,1.);float jt=pz?min(min(f.x,3.-f.x),min(f.y,3.-f.y)):min(f.x,1.5-f.x);c*=1.-.62*smoothstep(.026,.008,jt)*smoothstep(40.,10.,vd);float e=pz?1.:(1.-abs(q.y))*.85;c*=mix(.86,1.,smoothstep(.0,.09,e));if(ck.r>.02)c*=1.-.5*ck.r*smoothstep(24.,8.,vd)*step(.80,b1.y);
  c=mix(c,vec3(.050,.068,.024)*(.6+.8*ck.a),smoothstep(.13,.02,e+(ck.a-.5)*.16)*.85);
  ${POOL('.90','.66')}
  c*=mix(1.,.56,gW);gR=mix(.80,.44,gW);
  if(vd<(uFine>.5?30.:12.)){float ld=lf*lf*.40;lay(c,lit(p,.43,ld,0.,7.6,.42),gW);if(uFine>.5&&vd<14.)lay(c,lit(p,2.3,.05,12.,4.,.085),gW);}`;
// the seawall's own surface: smooth dark asphalt, a white line down the middle, walkers by the water and wheels on the land side.
// vPq: metres along, and metres across from the middle, plus towards the sea
BODY.way=`vec2 q=vPq;float sd_=1.;c=texture2D(uRC,p*.25).rgb;s=slC(texture2D(uRN,p*.25))*.8;float bike=step(q.y,-.05);c*=(1.15+.55*mc)*mix(vec3(1.55,1.50,1.42),vec3(.98,1.0,1.04),bike);gH=.4;if(ck.r>.02)c*=1.-.6*ck.r*smoothstep(26.,8.,vd)*step(.55,ba);
  float wn=smoothstep(.30,.62,ck.a*.5+ba*.6);float ln=smoothstep(.075,.05,abs(q.y+.05))+smoothstep(.055,.035,abs(q.y+1.3))*step(fract(q.x/3.),.42)*.9;c=mix(c,q.y>-.6?vec3(.42,.42,.40):vec3(.46,.33,.07),clamp(ln,0.,1.)*wn*.85);
  float e=q.y>0.?2.75-q.y:q.y+2.6;c=mix(c,vec3(.050,.066,.026)*(.6+.8*ck.a),smoothstep(.16,.02,e+(ck.a-.5)*.2)*.8);
  ${POOL('.80','.60')}
  c*=mix(1.,.50,gW);gR=mix(.78,.42,gW);
  if(vd<(uFine>.5?30.:12.)){float ld=lf*lf*.35+.02;lay(c,lit(p,.43,ld,0.,7.6,.42),gW);if(uFine>.5&&vd<14.)lay(c,lit(p,2.9,.05,12.,4.,.085),gW);}`;
// bare rock: grey-brown, cracked, ferns and moss where the rain sits
BODY.cliff=`gn0=inverseTransformDirection(normalize(vNormal),viewMatrix);vec2 u=abs(gn0.x)>abs(gn0.z)?vFW.zy:vFW.xy;vec4 k2=texture2D(uCrk,u*.13);vec3 a=texture2D(uWC,u*.22).rgb,b=texture2D(uWC,u.yx*.71+.3).rgb;float st=fn(vec2(vFW.y*2.6+k2.a*3.,u.x*.35));c=mix(vec3(.155,.145,.130),vec3(.235,.215,.190),st)*(.45+1.7*a.g)*(.55+1.2*b.g);c*=1.-.55*k2.r;s=(vec2(fn(u*3.1),fn(u.yx*2.7+4.))-.5)*.9;gH=.5;
  float ms=smoothstep(.42,.72,texture2D(uCrk,u*.06+.4).a+gn0.y*.45-.12);c=mix(c,vec3(.050,.070,.022)*(.5+1.2*ck.a),ms*.85);gW=damp*.7;c*=mix(1.,.58,gW);c=mix(c,vec3(.035,.045,.018)*(.6+ck.a),smoothstep(-.7,-1.2,vFW.y)*.85);gR=mix(.92,.5,gW);gMir=0.;`;
// mown grass, whole right up to its edge
BODY.lawn=BODY.turf.replace(/float e=[^;]*;if\([^;]*discard;/,'float e=2.4;');
const PICS={road:{uRC:'roadC',uRN:'roadN',uWear:'wear',uDC:'dirtC',uDN:'dirtN'},walk:{uWC:'walkC',uWN:'walkN'},pave:{uBC:'brickC',uBN:'brickN'},turf:{uTC:'turfC',uTN:'turfN',uDC:'dirtC',uDN:'dirtN'},sand:{uSC:'sandC',uSN:'sandN',uSH:'sandH'},paint:{uRC:'roadC',uRN:'roadN',uWear:'wear'},back:{uDC:'dirtC'}};PICS.lot=PICS.road;PICS.lawn=PICS.turf;PICS.path={uWC:'concC',uWN:'concN'};PICS.way={uRC:'roadC',uRN:'roadN'};PICS.cliff={uWC:'concC'};
const DRIP='vec2 drip(vec2 p,float k){vec2 i=floor(p)+k,h=fract(sin(vec2(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3))))*43758.5),o=fract(p)-.5-(h-.5)*.5;float q=fract(uTm*(.8+h.y*.5)+h.x*7.),d=length(o),r=d-q*.40;return o/max(d,.01)*sin(r*70.)*smoothstep(.07,.0,abs(r))*(1.-q)*step(fract(h.x*13.7),uRn);}';
// frosty comes first (world.js): it brings the place in the world, the noise and the ice. REF is the mirrored picture of the city
export function ground(m,kind,REF){const f=m.onBeforeCompile,mir=kind!='back'&&kind!='cliff',px={};for(const k in PICS[kind])px[k]={value:GT[PICS[kind][k]]||CT[PICS[kind][k]]};m.customProgramCacheKey=()=>'gr_'+kind;
 m.onBeforeCompile=s=>{f(s);if(kind=='path'||kind=='way')s.vertexShader=s.vertexShader.replace('varying vec3 vFW;','varying vec3 vFW;varying vec2 vPq;').replace('vFW=(modelMatrix*fw_).xyz;','vFW=(modelMatrix*fw_).xyz;vPq=uv;');Object.assign(s.uniforms,U,REF,px,pic({uCrk:GT.crack,uBits:GT.bits}));let F=s.fragmentShader;const sw=(a,b)=>{if(!F.includes(a))console.warn('ground patch missing',kind,a.slice(0,40));F=F.replace(a,()=>b)};
  sw('varying vec3 vFW;',(kind=='path'||kind=='way'?'varying vec2 vPq;':'')+'varying vec3 vFW;uniform sampler2D uR;uniform mat4 uRM;uniform float uRefl,uTm,uRn;'+[...new Set(Object.keys(px))].map(k=>`uniform sampler2D ${k};`).join('')+DRIP);
  F=F.replace(/float fv\(vec2 p\)\{.*\n?/,q=>q+HEAD+'\n');if(!F.includes('float gR,gPud'))console.warn('ground head missing');
  sw('#include <map_fragment>',`{${TOP}${BODY[kind]} gN=normalize(gn0+vec3(-s.x,0.,-s.y)*(1.-gPud)*mix(1.,.6,gW));if(uRn>.01&&vd<14.&&gn0.y>.9){vec2 dr=(drip(p*2.1,1.)+drip(p.yx*3.1+4.,9.))*smoothstep(14.,6.,vd);gN=normalize(gN+vec3(dr.x,0.,dr.y)*mix(.10,.32,gPud));}diffuseColor.rgb=c;}`);
  sw('#include <color_fragment>','');
  // frost settles on what stands up: blades, ripples, stones
  F=F.replace('fAmt*.9);}','fAmt*(.60+.38*smoothstep(.15,.75,gH)));}');
  sw('#include <roughnessmap_fragment>','float roughnessFactor=mix(gR,.045,gPud);');
  sw('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);');
  if(mir)sw('#include <opaque_fragment>',`if(uRefl>.01&&${kind=='road'||kind=='lot'||kind=='paint'?'gMir>.02':'uFine>1.5&&gMir*gW>.02'}){// aim at what is reflected, not at the puddle, so a reflection drawn a frame ago still lines up while you move
   vec3 me=vec3(cameraPosition.x,-cameraPosition.y,cameraPosition.z);float vd=length(vViewPosition);vec4 rc=uRM*vec4(vFW+normalize(vFW-me)*14.,1.);vec2 ru=rc.xy/rc.w,of=gN.xz*mix(.11,.055,gPud)*min(1.,5./vd+.25);of.y=abs(of.y)*.5+of.y*.5;
   vec3 rr=uFine>1.5?(texture2D(uR,ru+of).rgb*2.+texture2D(uR,ru+of*1.5+vec2(0.,.014)).rgb+texture2D(uR,ru+of*.6-vec2(0.,.022)).rgb)*.25:(texture2D(uR,ru+of).rgb+texture2D(uR,ru+of*.7+vec2(0.,.017)).rgb)*.5;
   float nv=clamp(dot(gN,normalize(cameraPosition-vFW)),0.,1.),fs=mix(.30*gW*gW,.88,gPud)*gMir*(.20+.80*pow(1.-nv,2.2));outgoingLight=mix(outgoingLight,min(rr,vec3(3.)),fs*uRefl*(1.-fAmt*.55));}
   #include <opaque_fragment>`);
  s.fragmentShader=F};return m}
// ---------------------------------------------------------------- the sea
// Four sizes of wave over one another, each drawn from a real sea's spectrum. What it shows is the city's own reflection, broken up by those waves, over
// water that goes from bottle green in the shallows to nearly black. Foam where it meets the land, rings where it rains
export function sea(m,REF){const f=m.onBeforeCompile;m.defines={...m.defines,MATTE:1};m.customProgramCacheKey=()=>'sea';m.onBeforeCompile=s=>{f(s);Object.assign(s.uniforms,U,REF,pic({uWv:GT.waveN,uCrk:GT.crack}));let F=s.fragmentShader;const sw=(a,b)=>{if(!F.includes(a))console.warn('sea patch missing',a.slice(0,40));F=F.replace(a,()=>b)};
 sw('varying vec3 vFW;','varying vec3 vFW;uniform sampler2D uR,uGM,uWv,uCrk;uniform mat4 uRM;uniform vec4 uGB,uWx;uniform float uRefl,uTm,uRn,uFine,uSkyK,uCl;float gR,gF,gD;vec3 gN;'+DRIP+SKYG+'vec2 wv(vec2 p,float k,vec2 d){vec4 t=texture2D(uWv,p*k+d);return vec2(t.r,t.a)*2.-1.;}');
 sw('#include <map_fragment>',`{vec2 p=vFW.xz;float vd=length(vViewPosition),t=uTm;vec4 G=texture2D(uGM,(p-uGB.xy)*uGB.zw);vec2 in_=step(uGB.xy,p)*step(p,uGB.xy+1./uGB.zw);float d=in_.x*in_.y>.5?(.5-G.g)*48.:24.,bay=in_.x*in_.y*G.a;// metres off the land
  // wind comes down the harbour; every size runs at its own speed
  mat2 A=mat2(.86,.51,-.51,.86),B=mat2(.97,-.26,.26,.97),C=mat2(.62,.78,-.78,.62);float hu=1.,ga=.5;if(uFine>.5){hu=.75+.5*texture2D(uCrk,p*.0045+t*.0004).a;ga=smoothstep(.35,.7,texture2D(uCrk,p*.011-t*.0022).a);}float am=(.30+.52*uWx.z)*hu;
  vec2 s=wv(A*p,.0225,vec2(-t*.030,0.))*.50+(wv(B*p,.071,vec2(-t*.062,t*.006))*.62)*(.45+.55*ga);if(uFine>.5&&vd<150.)s+=wv(C*p,.23,vec2(-t*.125,0.))*.52*(.35+.65*ga)*smoothstep(150.,60.,vd);if(uFine>1.5&&vd<46.)s+=wv(A*p,.83,vec2(-t*.26,t*.05))*.42*smoothstep(46.,14.,vd);s*=am*mix(1.,.55,smoothstep(40.,420.,vd));
  // swell that feels the bottom, stands up and falls over
  float fo=0.;if(bay>.02&&d<20.){vec2 e=vec2(2.5,0.);vec2 gr=vec2(texture2D(uGM,(p+e-uGB.xy)*uGB.zw).g-G.g,texture2D(uGM,(p+e.yx-uGB.xy)*uGB.zw).g-G.g);gr/=max(length(gr),1e-4);float j=texture2D(uCrk,p*.013).a*1.6,w=fract(d*.135+t*.135+j),st=smoothstep(19.,6.,d)*bay,cs=sin(w*6.2832);s+=gr*cs*.20*st;float br=smoothstep(13.,5.,d)*smoothstep(.30,.62,texture2D(uCrk,p*.043+floor(d*.135+t*.135+j)*.37).a+.12),fr=smoothstep(.0,.10,w)*smoothstep(.62,.10,w);float lc=fv(p*1.35-gr*t*.25);fo=br*fr*st*mix(smoothstep(.34,.05,lc),1.,smoothstep(.22,.08,w))*1.1;fo=max(fo,smoothstep(3.2,0.,d)*smoothstep(.22,.03,lc)*.55*bay);}
  // chop slapping the rocks and the wall
  if(d<2.6&&bay<.5){float k=texture2D(uCrk,p*.21+vec2(t*.012,-t*.017)).a,q=.55+.45*sin(t*.9+p.x*.5+p.y*.4);fo=max(fo,smoothstep(1.5*q+.35,.05,d-(k-.5)*1.7)*(.35+.65*smoothstep(.40,.60,k)));}
  // white caps in a blow
  if(uWx.z>.25){float k=wv(B*p,.031,vec2(-t*.03,0.)).x*.5+.5;fo=max(fo,smoothstep(.70,.86,k*ga+.10*uWx.z)*smoothstep(.25,1.,uWx.z)*smoothstep(.40,.62,texture2D(uCrk,p*.19-t*.01).a)*.8);}
  if(uRn>.01){if(vd<15.){vec2 dr=(drip(p*1.9,1.)+drip(p.yx*2.9+4.,9.))*smoothstep(15.,6.,vd);s+=dr*.42;}s+=(fh(floor(p*9.)+floor(t*9.))-.5)*.10*uRn*smoothstep(60.,20.,vd)*step(6.,vd);}
  gN=normalize(vec3(-s.x,1.,-s.y));gF=clamp(fo,0.,1.);gD=d;vec3 deep=vec3(.006,.021,.026),sh=mix(vec3(.030,.066,.056),vec3(.085,.088,.062),bay);vec3 c=mix(sh,deep,smoothstep(0.,mix(5.,16.,bay),d));c+=vec3(.012,.040,.034)*max(0.,dot(s,normalize(vFW.xz-cameraPosition.xz)))*2.;diffuseColor.rgb=mix(c,vec3(.55,.60,.62),gF*.92);gR=mix(.12+.10*min(vd/300.,1.),.75,gF);}`);
 sw('#include <roughnessmap_fragment>','float roughnessFactor=gR;');sw('#include <metalnessmap_fragment>','float metalnessFactor=0.;');sw('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);');
 sw('#include <opaque_fragment>',`{vec3 V=normalize(cameraPosition-vFW);float vd=length(vViewPosition);vec3 n=normalize(vec3(gN.x,1.05,gN.z)),r=reflect(-V,n);r.y=abs(r.y)+.004;r=normalize(r);
  float mk=0.;vec3 rf=vec3(0.),mt=rf;
  if(uRefl>.01){vec3 me=vec3(cameraPosition.x,-cameraPosition.y,cameraPosition.z),b=vec3(vFW.x,.0,vFW.z);vec4 rc=uRM*vec4(b+r*max(60.,vd*9.),1.);vec2 u=rc.xy/max(rc.w,.01);float in_=step(.01,rc.w)*smoothstep(0.,.05,u.x)*smoothstep(1.,.95,u.x)*smoothstep(0.,.05,u.y)*smoothstep(1.,.95,u.y);
   if(in_>0.){vec3 t=texture2D(uR,u).rgb;if(uFine>1.5){float j=.012+.02*uWx.z;t=(t*2.+texture2D(uR,u+vec2(gN.x*.05,j)).rgb+texture2D(uR,u+vec2(-gN.x*.04,j*2.3)).rgb)*.25;}mt=min(t,vec3(4.));mk=in_*uRefl;}}
  if(mk<.995){vec3 sk=skyAt(r)*uSkyK;rf=sk/(1.+max(max(sk.r,sk.g),sk.b)*.42)*mix(1.,.40,min(uCl*.28,1.));}rf=mix(rf,mt,mk);
  float fr=.025+.975*pow(1.-clamp(dot(n,V),0.,1.),mix(4.2,5.2,min(uWx.z,1.)));fr=min(fr,.90)*(1.-gF*.9);outgoingLight=mix(outgoingLight,rf*vec3(.86,.93,.95),fr*(1.-fAmt*.6));}
  #include <opaque_fragment>`);
 s.fragmentShader=F};return m}
// ---------------------------------------------------------------- the map. d: land, back (outlines), BL blocks, turf (outlines), cell(x,z), M0, trees
export function survey(d){const S=2,w=ceil(d.M0.w/S),h=ceil(d.M0.h/S),X0=d.M0.x0,Z0=d.M0.z0,n=w*h,K=new Float32Array(n).fill(99),W=new Float32Array(n).fill(99),B=new Float32Array(n).fill(99),A=new Float32Array(n).fill(99),L=new Float32Array(n),far=new Uint8Array(n),grass=new Uint8Array(n);
 const fillP=(p,M,v)=>{let a=1e9,b=-1e9;for(const q of p){a=min(a,q[1]);b=max(b,q[1])}for(let j=max(0,ceil((a-Z0)/S-.5));j<min(h,(b-Z0)/S-.5);j++){const z=(j+.5)*S+Z0,X=[];for(let i=0,k=p.length-1;i<p.length;k=i++){const[x0,z0]=p[i],[x1,z1]=p[k];if((z0>z)!=(z1>z))X.push(x0+(z-z0)/(z1-z0)*(x1-x0))}X.sort((a,b)=>a-b);for(let i=0;i+1<X.length;i+=2)for(let q=max(0,ceil((X[i]-X0)/S-.5));q<min(w,(X[i+1]-X0)/S-.5);q++)M[j*w+q]=v}};
 for(const p of d.back)fillP(p,far,1);for(const p of d.turf)fillP(p,grass,1);const at=(M,x,z)=>{const i=floor((x-X0)/S),j=floor((z-Z0)/S);return i<0||j<0||i>=w||j>=h?0:M[j*w+i]},land=(x,z)=>d.cell(x,z)>0||at(far,x,z)>0;
 const seg=(M,x0,z0,x1,z1,r)=>{const dx=x1-x0,dz=z1-z0,l=dx*dx+dz*dz||1;for(let j=max(0,floor((min(z0,z1)-r-Z0)/S));j<=min(h-1,(max(z0,z1)+r-Z0)/S);j++)for(let i=max(0,floor((min(x0,x1)-r-X0)/S));i<=min(w-1,(max(x0,x1)+r-X0)/S);i++){const x=(i+.5)*S+X0,z=(j+.5)*S+Z0,t=max(0,min(1,((x-x0)*dx+(z-z0)*dz)/l)),q=hypot(x-x0-dx*t,z-z0-dz*t);if(q<M[j*w+i])M[j*w+i]=q}};
 const edges=(p,st,f)=>{let A=0;for(let i=0;i<p.length;i++){const[a,b]=p[i],[c,e]=p[(i+1)%p.length];A+=a*e-c*b}const s=A<0?-1:1;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],l=hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)continue;const k=ceil(l/st),ox=(b[1]-a[1])/l*s,oz=-(b[0]-a[0])/l*s;for(let j=0;j<k;j++)f(a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k,a[0]+(b[0]-a[0])*(j+1)/k,a[1]+(b[1]-a[1])*(j+1)/k,ox,oz)}};
 for(const b of d.BL)for(let i=0;i<b.p.length;i++){const a=b.p[i],q=b.p[(i+1)%b.p.length];seg(K,a[0],a[1],q[0],q[1],9)}
 if(d.bare){const Q=new Float32Array(n).fill(99);for(const l of d.bare)for(let i=2;i<l.length;i+=2)seg(Q,l[i-2].x,l[i-2].z,l[i].x,l[i].z,4);for(let k=0;k<n;k++)if(Q[k]<3.4)grass[k]=0}
 const shore=[];for(const[list,own]of[[d.land,1],[d.back,0]])for(const p of list)edges(p,8,(a,b,c,e,ox,oz)=>{const x=(a+c)/2,z=(b+e)/2;if(land(x+ox*2.2,z+oz*2.2))return;let bay=0;for(const q of[1.5,3,5]){const k=d.cell(x-ox*q,z-oz*q);if(k>1&&d.BL[k-2].k=='beach')bay=1}seg(bay?A:W,a,b,c,e,bay?40:26);shore.push([a,b,c,e,ox,oz,bay,own])});
 for(const p of d.turf)edges(p,3,(a,b,c,e,ox,oz)=>{if(!at(grass,(a+c)/2+ox*1.6,(b+e)/2+oz*1.6))seg(B,a,b,c,e,5)});
 for(const[x,z,r]of d.trees)for(let j=floor((z-r-Z0)/S);j<=(z+r-Z0)/S;j++)for(let i=floor((x-r-X0)/S);i<=(x+r-X0)/S;i++)if(i>=0&&j>=0&&i<w&&j<h){const q=1-hypot((i+.5)*S+X0-x,(j+.5)*S+Z0-z)/r;if(q>0)L[j*w+i]=1-(1-L[j*w+i])*(1-min(1,q*1.5))}
 const o=new Uint8Array(n*4);for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){const x=(i+.5)*S+X0,z=(j+.5)*S+Z0,c=d.cell(x,z),ld=c>0||far[k];o[k*4]=(c>1?1:-1)*min(K[k],8)*15.9+128;const wd=ld?min(W[k],A[k]+SLOPE):max(-W[k],SLOPE-A[k]);o[k*4+1]=cl(wd/48+.5)*255;o[k*4+2]=cl((grass[k]?1:-1)*B[k]/8+.5)*255;o[k*4+3]=ld?L[k]*255:cl((44-A[k])/12)*255}
 const t=mapT;t.image={data:o,width:w,height:h};t.format=T.RGBAFormat;t.minFilter=t.magFilter=T.LinearFilter;t.generateMipmaps=false;t.dispose();t.needsUpdate=true;U.uGB.value.set(X0,Z0,1/(w*S),1/(h*S));
 return{shore,o,w,h,at:(x,z,c)=>{const i=floor((x-X0)/S),j=floor((z-Z0)/S);return i<0||j<0||i>=w||j>=h?0:o[(j*w+i)*4+c]}}}
// ---------------------------------------------------------------- the edge of the land: a beach that goes down into the water, boulders under the seawall
export function shores(g,k){const{put,add,BL,cell,col}=k,PR=[[0,.15],[.6,.12],[3,-.10],[6,-.55],[9,-1.05],[11.5,-1.48],[14,-1.80],[18,-2.5]];
 // one strip per beach, its rings pushed out along the average of the two edges at each corner
 for(const b of BL)if(b.k=='beach'){const p=b.p,n=p.length,wet=p.map((a,i)=>{const q=p[(i+1)%n],l=hypot(q[0]-a[0],q[1]-a[1])||1,x=(a[0]+q[0])/2,z=(a[1]+q[1])/2,ox=(q[1]-a[1])/l,oz=-(q[0]-a[0])/l;return!cell(x+ox*4,z+oz*4)&&!cell(x+ox*9,z+oz*9)});
  const nm=p.map((q,i)=>{const a=p[(i+n-1)%n],c=p[(i+1)%n],x=[],v=(e,f)=>{const l=hypot(f[0]-e[0],f[1]-e[1])||1;return[(f[1]-e[1])/l,-(f[0]-e[0])/l]},u=v(a,q),w=v(q,c),m=[u[0]+w[0],u[1]+w[1]],l=hypot(...m)||1,dt=(m[0]*u[0]+m[1]*u[1])/l;return[m[0]/l/max(.6,dt),m[1]/l/max(.6,dt)]});
  const P=[],I=[];p.forEach((q,i)=>PR.forEach(([o,y])=>P.push(q[0]+nm[i][0]*o,y,q[1]+nm[i][1]*o)));const m=PR.length;for(let i=0;i<n;i++)if(wet[i])for(let j=0;j<m-1;j++){const a=i*m+j,c=((i+1)%n)*m+j;I.push(a,c,a+1,c,c+1,a+1)}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setIndex(I);G.computeVertexNormals();{const N=G.attributes.normal;let up=0;for(let i=0;i<N.count;i++)up+=N.getY(i);if(up<0){for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}G.setIndex(I);G.computeVertexNormals()}for(let i=0;i<N.count;i++)if(G.attributes.normal.getY(i)<.5)G.attributes.normal.setXYZ(i,0,1,0)}put('sand',G);
  // drift logs and stones below the edge, out of reach
  for(let i=0;i<n;i++)if(wet[i]){const a=p[i],q=p[(i+1)%n],l=hypot(q[0]-a[0],q[1]-a[1]),tx=(q[0]-a[0])/l,tz=(q[1]-a[1])/l;for(let t=R(2,8);t<l-3;t+=R(5,19)){const o=R(1.5,6.5),y=o<3?.05:-.10-(o-3)*.15;put('quay',log(a[0]+tx*t+tz*o,y+.16,a[1]+tz*t-tx*o,R(2.5,8),R(.13,.30),-Math.atan2(tz,tx)+R(-.35,.35)),pick(LOGC))}for(let t=R(0,4);t<l;t+=R(1.5,9)){const o=R(7,13.5),y=-.55-(o-6)*.17;add('rock',a[0]+tx*t+tz*o,a[1]+tz*t-tx*o,rnd()*6,R(.12,.42),pick(ROCKC),y)}}}
 // the seawall's skirt of broken granite
 for(const[a,b,c,e,ox,oz,bay,own]of g.shore){if(bay||!own)continue;const x=(a+c)/2,z=(b+e)/2,q=cell(x-ox*4,z-oz*4)||cell(x-ox*8,z-oz*8),kd=q>1?BL[q-2].k:'';if(/port|cw|lm/.test(kd)||z>1200&&z<1800)continue;const l=hypot(c-a,e-b);for(let t=0;t<l;t+=R(.55,1.2)){const u=t/l,o=.55+R(0,1)*R(.3,2.1),s=R(.34,.78)*(1.15-o*.14);add('rock',a+(c-a)*u+ox*o,b+(e-b)*u+oz*o,rnd()*6.28,s,pick(ROCKC),-1.18-o*.32+R(-.12,.14))}}}
const LOGC=['#8d8377','#a09686','#77695a','#9a8c7a','#6c6056'],ROCKC=['#8d8f90','#77797b','#9a948a','#66696c','#84796e'];
// a log that has been to sea: bent, tapered, checked along its length, with a pale sawn end
export function log(x,y,z,l,r,ry){const g=new T.CylinderGeometry(1,1,1,11,7,false),P=g.attributes.position,a=R(0,9),bd=R(-.25,.25)*r*2,tp=R(.55,.85);g.rotateZ(PI/2);for(let i=0;i<P.count;i++){const u=P.getX(i),t=Math.atan2(P.getZ(i),P.getY(i)),q=hypot(P.getY(i),P.getZ(i)),k=r*(1-(u+.5)*(1-tp))*(1+.10*sin(t*3+a)+.07*sin(t*7+a*2+u*4)+(u<-.4?.10*max(0,sin(t*4+a)):0));P.setXYZ(i,u*l+(q<.1?0:.06*sin(t*5+a)),Math.cos(t)*q*k+bd*(1-4*u*u),Math.sin(t)*q*k)}g.rotateY(ry);g.translate(x,y,z);g.computeVertexNormals();return g}
export const rockG=()=>{const g=new T.IcosahedronGeometry(1,1),P=g.attributes.position,N=[[.8,.5,.3],[-.6,.7,.4],[.1,-.3,.95],[-.7,-.2,-.7],[.5,.1,-.85],[0,1,0]].map(v=>new T.Vector3(...v).normalize()),v=new T.Vector3();for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);let r=1;for(const[j,n]of N.entries()){const d=v.dot(n);if(d>0)r=min(r,(.62+.07*(j%4))/d)}r=min(1.02,r);P.setXYZ(i,v.x*r*1.18,v.y*r*.82,v.z*r)}g.computeVertexNormals();return g};
// boulders: broken stone with weed and barnacles up to the tide line
export function stone(m){const f=m.onBeforeCompile;m.customProgramCacheKey=()=>'stone';m.onBeforeCompile=s=>{f(s);Object.assign(s.uniforms,pic({uCA:CT.concC,uCrk:GT.crack}),{uWx:U.uWx});s.fragmentShader=s.fragmentShader.replace('varying vec3 vFW;','varying vec3 vFW;uniform sampler2D uCA,uCrk;uniform vec4 uWx;float gR;').replace('#include <map_fragment>',`{vec3 a=texture2D(uCA,vFW.xz*.55+vFW.y*.3).rgb,b=texture2D(uCA,vFW.xy*.6+vFW.z*.2).rgb;float k=texture2D(uCrk,vFW.xz*.4+vFW.y*.5).a,y=vFW.y+(k-.5)*.25;diffuseColor.rgb=a*b*(.30+1.35*k)*(.55+.9*fn(vFW.xz*7.+vFW.y*5.))*vColor.rgb;float w=max(uWx.x*.7,smoothstep(-1.0,-1.35,y));float al=smoothstep(-.95,-1.30,y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.030,.042,.016)*(.5+1.2*k),al*.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.42,.38),smoothstep(.62,.75,fn(vFW.xz*14.+vFW.y*11.))*smoothstep(-.75,-1.0,y)*smoothstep(-1.4,-1.1,y)*.6);diffuseColor.rgb*=mix(1.,.5,w*(1.-al*.4));gR=mix(.88,.34,w);}`).replace('#include <color_fragment>','').replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;')};return m}
// ---------------------------------------------------------------- what stands up out of the ground, close to you: grass, and curled leaves
// Each tuft belongs to a spot in the world and is only drawn while that spot is near. The map says whether anything grows there
const FIELD=()=>`uniform float uB;attribute vec4 s4;uniform sampler2D uGM;uniform vec4 uGB,uP,uWx;uniform float uT2,uFine;uniform vec4 uFrost[8];varying vec3 vTi;float gS;vec3 gO;
 vec4 spot(vec2 r){float B=uB;vec2 q=r*B;q=mod(q-uP.xy,B)-B*.5+uP.xy;gO=vec3(q.x,0.,q.y);return texture2D(uGM,(q-uGB.xy)*uGB.zw);}`;
export function growth(FROST,scene){const mk=(g,n,mat,name)=>{g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3));const s=new Float32Array(n*4);for(let i=0;i<n*4;i++)s[i]=rnd();g.setAttribute('s4',new T.InstancedBufferAttribute(s,4));g.instanceCount=n;const o=new T.Mesh(g,mat);o.frustumCulled=false;o.receiveShadow=true;o.layers.set(1);o.visible=false;o.name=name;scene.add(o);return o};
 const uT2={value:0},bT={value:22},hook=(m,key,B,body,extra,frag)=>{m.defines={...m.defines,MATTE:1};m.customProgramCacheKey=()=>key;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uT2,uB:B,uFrost:FROST},extra);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+FIELD(B)+(extra.uTC?'uniform sampler2D uTC;':'')).replace('#include <beginnormal_vertex>',body).replace('#include <begin_vertex>','vec3 transformed=gO;');s.fragmentShader=frag(s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTi;'))};return m};
 // a tuft: seven blades, each a bent strip
 const v=[],ix=[];for(let i=0;i<7;i++){const a=i*2.4,r=.02+.055*Math.sqrt(i),h=.6+.4*((i*37)%10)/10,n=v.length/3;for(const[t,w]of[[0,1],[.55,.8],[1,0]])for(const q of w?[-1,1]:[0])v.push(i+(q+1)*.25,t*h,a*10+r);ix.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+3,n+4)}
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);const gm=hook(new T.MeshStandardMaterial({side:2,roughness:.75}),'tuft',bT,`vec4 G=spot(s4.xy);float dist_=distance(gO.xz,cameraPosition.xz),gr=(G.b-.5)*8.,a=floor(position.z)*.1+s4.z*6.28,r=fract(position.z),side=fract(position.x)*4.-1.,t=position.y;
  float on=smoothstep(.25,1.3,gr+(s4.w-.5))*smoothstep(uB*.5,uB*.36,dist_);float H=(.08+.16*s4.w*s4.w)*on;float ls=texture2D(uGM,(gO.xz-uGB.xy)*uGB.zw).a;H*=1.-.45*ls;
  vec2 d=vec2(cos(a),sin(a));vec2 w=vec2(sin(uT2*1.7+gO.x*.6+gO.z*.4),cos(uT2*1.3+gO.z*.7))*(.10+.45*uWx.z);vec2 aw=gO.xz-uP.zw;float al=length(aw);w+=aw/max(al,.05)*smoothstep(.75,.15,al)*1.6;vec2 sd=normalize(cameraPosition.xz-gO.xz).yx*vec2(1.,-1.);
  vec2 q=d*r+(d*.45+w)*t*t*H*1.1+sd*side*(.0075+.0010*dist_)*step(t,.9);vec3 base=textureLod(uTC,gO.xz/1.5,3.).rgb;vTi=base*mix(.70,2.3,t)*mix(vec3(1.),vec3(1.35,1.1,.6),step(.8,s4.z))*(1.-.30*uWx.x);gO+=vec3(q.x,.14+t*H*(1.-min(.5,dot(w,w)*.25)),q.y);for(int i=0;i<8;i++){vec4 k=uFrost[i];if(k.w>.01&&k.z>.1)vTi=mix(vTi,vec3(.20,.36,.45)*(.6+t*.7),min(k.w*1.4,.85)*smoothstep(k.z*1.05,k.z*.7,distance(gO.xz,k.xy)));}if(H<.012)gO.y=-9.;
  vec3 objectNormal=normalize(vec3(d.x*.35,1.,d.y*.35));`,{uTC:{value:GT.turfC}},F=>F.replace('#include <color_fragment>','diffuseColor.rgb=vTi;').replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'));
 const tuft=mk(g,2600,gm,'tufts');
 // a leaf that has dried and curled, standing a finger off the ground
 const lg=new T.InstancedBufferGeometry(),pl=new T.PlaneGeometry(1,1,3,2);lg.setAttribute('position',pl.attributes.position);lg.setAttribute('uv',pl.attributes.uv);lg.setIndex(pl.index);const lm=hook(new T.MeshStandardMaterial({side:2,roughness:.6,map:GT.bits,alphaTest:.45}),'curl',{value:18},`vec4 G=spot(s4.xy);float dist_=distance(gO.xz,cameraPosition.xz),kd=(G.r-.5)*16.,ld=G.a*G.a*.9+.55*G.a*smoothstep(1.2,.1,abs(kd+.3));if(G.g<.5)ld=0.;float sz=(.15+.10*s4.w)*step(s4.z,ld)*smoothstep(9.,7.,dist_);
  vec3 q=vec3(position.x,0.,-position.y);q.y=(position.x*position.x*(1.+s4.w)+position.y*position.y*.9)*.9-.02;float a=s4.w*40.,ca=cos(a),sa=sin(a);q.xz=vec2(ca*q.x-sa*q.z,sa*q.x+ca*q.z);float bl=uWx.z*uWx.z*.5;q.y+=sin(uT2*6.+s4.x*40.)*.03*bl*8.*q.x;gO+=q*sz+vec3(0.,(kd>0.?.158:.014),0.);if(sz<.02)gO.y=-9.;vTi=vec3(floor(s4.w*7.99),.9+.5*s4.y,0.);vec3 objectNormal=normalize(vec3(-q.x*.7,1.,-q.z*.7));`,{},F=>F.replace('#include <map_fragment>','float lk=floor(vTi.x+.5);vec4 tl=texture2D(map,(vec2(mod(lk,4.),floor(lk*.25))+vec2(vMapUv.x,1.-vMapUv.y)*.96+.02)*.25);diffuseColor=vec4(tl.rgb*vTi.y,tl.a);').replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'));
 const curl=mk(lg,1500,lm,'curls');return{tuft,curl,uT2,bT}}
// rain soaks in over a quarter of a minute and takes two to dry. o: rain now, wind, snow, whether Absolute Zero has stopped the clock
export class Ground{constructor(g,gr,sky){this.g=g;this.gr=gr;this.c=0;U.uSkyK=sky.material.uniforms.uSkyK;this.sky=sky}
 tick(dt,x,z,o){const r=cl(+o.rain||0),w=.42+.58*min(1,r*1.4);WX[0]+=(w-WX[0])*(1-Math.exp(-dt*(w>WX[0]?.11:.012)));WX[1]=r;WX[2]+=(cl(+o.wind||0)-WX[2])*(1-Math.exp(-dt*.4));this.gr.uT2.value+=dt*(1+WX[2])*(1-(o.hold||0));U.uP.value.set(x,z,o.px??x,o.pz??z);U.uCl.value=this.sky.material.uniforms.uCl?.value||0;
  if((this.c-=dt)<0){this.c=.25;const f=FINE.value,at=this.g.at;let gs=0,lv=0;for(let i=-2;i<3;i++)for(let j=-2;j<3;j++){const a=x+i*4.5,b=z+j*4.5;gs=max(gs,at(a,b,2));if(at(a,b,1)>127)lv=max(lv,at(a,b,3))}const T_=this.gr.tuft,C=this.gr.curl;T_.visible=f>.5&&gs>130;T_.geometry.instanceCount=f>1.5?2600:800;this.gr.bT.value=f>1.5?15:11;C.visible=f>1.5&&lv>40}}}

// ---------------------------------------------------------------- evergreens and palms, from painted boughs. Lit as if the whole tree were one round thing
class Cards{constructor(){this.p=[];this.n=[];this.u=[];this.c=[]}
 v(p,n,u,k){const l=hypot(...n)||1;this.p.push(...p);this.n.push(n[0]/l,n[1]/l,n[2]/l);this.u.push(...u);this.c.push(...(typeof k=='number'?[k,k,k]:k))}
 // strip: points along the bough, half width across it, sheet corners
 strip(P,W,uv,k,nf){for(let i=0;i<P.length-1;i++){const q=(j,s)=>{const a=P[j],w=W[j],t=j/(P.length-1);return[[a[0]+w[0]*s,a[1]+w[1]*s,a[2]+w[2]*s],nf(a),[uv[0]+(uv[2]-uv[0])*t,s>0?uv[1]:uv[3]],k[0]+(k[1]-k[0])*t]},a=q(i,1),b=q(i,-1),c=q(i+1,1),d=q(i+1,-1);for(const e of[a,b,c,c,b,d])this.v(...e)}}
 solid(g,uv,k){g=g.toNonIndexed();const P=g.attributes.position,N=g.attributes.normal;for(let i=0;i<P.count;i++)this.v([P.getX(i),P.getY(i),P.getZ(i)],[N.getX(i),N.getY(i),N.getZ(i)],uv,k)}
 geo(){const g=new T.BufferGeometry();for(const[k,a,n]of[['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));return g}}
const BARK=[.75,.99];
export const firG=()=>{const C=new Cards();C.solid(new T.CylinderGeometry(.03,.27,9.6,6).translate(0,4.8,0),BARK,[1,.95,.9]);const L=14;for(let i=0;i<L;i++){const t=i/(L-1),y=1.3+t*8.5,r=(2.7*Math.pow(1-t,.85)+.42)*R(.88,1.1),n=t<.35?7:t<.75?6:4;for(let j=0;j<n;j++){const a=j/n*6.283+i*2.1+R(-.2,.2),q=r*R(.82,1.12),dx=cos(a),dz=sin(a),ro=R(.35,1.05)*(j%2?1:-1),h=q*.36+.16,wx=[-dz*Math.sin(ro)*h,Math.cos(ro)*h,dx*Math.sin(ro)*h],dr=.10+.24*(1-t),P=[0,.5,1].map(u=>[dx*q*u,y+R(-.1,.1)*0-u*u*q*dr+u*.12*q,dz*q*u]);C.strip(P,[wx,wx,wx],[.012,.10,.492,.455],[.30,.92],p=>[p[0]*.55+dx*.35,.62,p[2]*.55+dz*.35])}}
 for(const a of[0,1.571])C.strip([[0,9.1,0],[0,10.9,0]],[[cos(a)*.42,0,sin(a)*.42],[cos(a)*.42,0,sin(a)*.42]],[.64,.20,.86,.03].slice(),[1,1.1],()=>[cos(a+1.57)*.3,1,sin(a+1.57)*.3]);return C.geo()};
// from far away: the whole tree on three crossed sheets
export const farFirG=()=>{const C=new Cards();for(let i=0;i<3;i++){const a=i*1.0472+.3,x=cos(a)*2.5,z=sin(a)*2.5,V=[[-x,0,-z,.515,.99],[x,0,z,.995,.99],[x,10.6,z,.995,.02],[-x,10.6,-z,.515,.02]];for(const j of[0,1,2,0,2,3]){const q=V[j];C.v([q[0],q[1],q[2]],[q[0]*.4-sin(a)*.3,.8,q[2]*.4+cos(a)*.3],[q[3],q[4]],.52+.34*q[1]/10.6)}}return C.geo()};
export const palmG=()=>{const C=new Cards(),B=[];for(let i=0;i<=9;i++)B.push(new T.CylinderGeometry(.155+.012*(9-i)*.6,.185+.012*(9-i)*.6,.62,8).translate(sin(i*.32)*.10,.3+i*.57,0));for(const[i,g]of B.entries())C.solid(g,BARK,i%2?[1.25,1.1,.9]:[1.0,.86,.7]);for(let i=0;i<21;i++){const a=i*2.39996,l=R(1.9,2.7),up=.95-i*.085,dx=cos(a),dz=sin(a),P=[],W=[];for(let j=0;j<5;j++){const u=j/4;P.push([.05+dx*l*(u-.12*u*u),5.55+up*l*u*.8-u*u*l*.72,dz*l*(u-.12*u*u)]);W.push([-dz*.62,.16,dx*.62])}C.strip(P,W,[.02,.755,.49,.915],i>16?[.8,.75]:[.65,1.35],p=>[p[0]*.3,1,p[2]*.3])}return C.geo()};
// ---------------------------------------------------------------- the North Shore mountains: forest, rock and snow by height, steepness and chance, in a blue evening haze
export const range=(m,NOISE)=>{m.customProgramCacheKey=()=>'range';m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFW,vWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFW=position;vWN=normal;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vFW,vWN;${NOISE}`).replace('#include <color_fragment>',`{vec3 N=normalize(vWN);N*=sign(N.y+1e-5);float y=vFW.y;vec2 q=vec2(atan(vFW.x,-vFW.z)*900.,y);float a=fn(q*.021)*.5+fn(q*.057+9.)*.3+fn(q*.15+3.)*.2,b=fn(q*vec2(.33,.17))*.6+fn(q*vec2(.8,.35)+5.)*.4,steep=1.-N.y;
  // gullies run down the face, and hold snow longest
  float gl=1.-abs(fn(vec2(q.x*.045+(fn(q*.02)-.5)*3.,y*.006))*2.-1.);vec3 fo=mix(vec3(.010,.019,.019),vec3(.026,.040,.032),b)*(.7+.6*a),ro=mix(vec3(.070,.074,.086),vec3(.155,.150,.155),a*.6+b*.5);
  float ln=430.+230.*(a-.5)-150.*(gl-.5),tr=smoothstep(ln+60.,ln-50.,y+(b-.5)*130.);vec3 c=mix(ro,fo,tr);float sn=smoothstep(-.10,.16,(y-(ln+10.))/300.+(gl-.5)*.75+(a-.5)*.7-(steep-.42)*1.5-(b-.5)*.5);sn=max(sn,smoothstep(.55,.8,(y-ln+90.)/260.+(b-.5)*.6)*.35*tr);
  c=mix(c,mix(vec3(.34,.40,.52),vec3(.62,.66,.73),smoothstep(.25,.7,a+N.y*.35-.15)),sn*(1.-tr*.55));diffuseColor.rgb=mix(c,vec3(.115,.135,.205),(1.-smoothstep(-20.,420.,y))*.55+.10);}`).replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
  {vec2 q=vec2(atan(vFW.x,-vFW.z)*900.,vFW.y);float e=3.;vec2 k=vec2(.05,.03);float n0=fn(q*k)+.5*fn(q*k*2.7);normal=normalize(normal+(viewMatrix*vec4((fn((q+vec2(e,0.))*k)+.5*fn((q+vec2(e,0.))*k*2.7)-n0)*2.6,(fn((q+vec2(0.,e))*k)+.5*fn((q+vec2(0.,e))*k*2.7)-n0)*-2.2,0.,0.)).xyz);}`)};return m};
