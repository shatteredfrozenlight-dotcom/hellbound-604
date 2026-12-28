// The dead as opponents: how they walk, crowd, strike, get hurt, fall and get up again, plus the champions and the shape of a horde night.
// One phone runs this for everybody (begin, busy, move, struck). Every phone draws it (pre, pose, post) from a few numbers per zombie:
//   mo what it is doing, sa an angle or height that goes with it, lost which limbs are gone, fk the last blow it felt, ch which champion it is.
// Anything decided from a zombie's id (its gait, which side it comes from) needs no message at all.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import M from './moves.json';
import {ease} from './rig.js';
import {Doll} from './doll.js';
const PI=Math.PI,hyp=Math.hypot,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,sm=x=>{x=cl(x);return x*x*(3-2*x)},rand=(a,b)=>a+Math.random()*(b-a),r2=v=>Math.round(v*100)/100;
const angD=(a,b)=>{let d=(b-a)%(2*PI);return d>PI?d-2*PI:d<-PI?d+2*PI:d},fr=(id,k)=>{const x=id*k;return x-Math.floor(x)},num=v=>{v=typeof v=='object'?0:+v;return v>-1e9&&v<1e9?v:0};
// what it is doing
export const ST={UP:0,DOWN:1,RISE:2,CLIMB:4,COIL:5,LUNGE:6,HOLD:7,STAMP:8,CHARGE:9,HOWL:10,FUSE:11,REACH:12};
const{DOWN,RISE,CLIMB,COIL,LUNGE,HOLD,STAMP,CHARGE,HOWL,FUSE,REACH}=ST;
// ---- the numbers to tune, all in one place
export const TUNE={
 from:4,full:30,          // threat starts to grow after this level and is complete at this one
 speed:.12,hurt:.4,       // at full threat: this much faster, this much harder
 slots:[2,3,4,5],         // how many may strike at one player at once: below level 5, from 5, from 18, from 32. One more on a horde night
 back:[0,1,1,2],          // how many of those may come from behind
 blow:[.95,.72,1.3],      // seconds for a whole blow (walker, runner, brute); it lands a little past half way
 rest:[.55,1.15],         // pause between blows; shrinks by half at full threat
 lunge:3,grab:4,charge:5, // first level for each
 champ:5,every:[55,85]};  // first level for champions, seconds between them
export const CH=[null,
 {n:'Cinder',hp:2,c:'#ff7a1e',t:'Cinder: it burns, then it bursts. Drop it among its friends.'},
 {n:'Howler',hp:1.8,c:'#b6ff3a',t:'Howler: it calls the others. Hit it hard while it screams.'},
 {n:'Boilerplate',hp:1.35,c:'#ff9a4a',t:'Boilerplate: body shots do little until the plates come off.'},
 {n:'Shepherd',hp:2.1,c:'#ff4a3a',t:'Shepherd: the dead around it barely feel you. Take it first.'}];
// how long each thing takes, for a phone that only hears that it began
const LAST=[1,2.1,1.6,1,1.7,.58,.44,2.5,.95,1.5,2.1,1.05,.68];
const FLOCK=7,BURST=4.3;
// ---- key poses for getting up and climbing. [hips height, {bone:[x,y,z]}]; z turns a left limb outward when negative
const I=Object.fromEntries(M.bones.map((b,i)=>[b,i])),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),V=new T.Vector3(),W=new T.Vector3(),Q2=new T.Quaternion(),UPV=new T.Vector3(0,1,0),FWD=new T.Vector3(0,0,-1);
const key=(y,o)=>{const q=new Float32Array(64);for(let i=0;i<16;i++)q[i*4+3]=1;for(const b in o)Q.setFromEuler(E.set(...o[b])).toArray(q,I[b]*4);return{y,q}};
const both=(n,x,y,z)=>({[n+'L']:[x,-y,-z],[n+'R']:[x,y,z]});
const K_={
 prone:key(.15,{hips:[-1.5,0,0],spine:[.05,0,0],chest:[.10,0,0],head:[.25,.6,0],...both('sh',-.08,0,1.15),...both('el',.22,0,0),thL:[.03,0,-.10],thR:[.10,0,.22],...both('kn',-.12,0,0),...both('ft',-1.0,0,0)}),
 push:key(.30,{hips:[-1.18,0,0],spine:[.12,0,0],chest:[.20,0,.06],head:[.55,-.15,.1],...both('sh',.95,0,.28),...both('el',.32,0,0),...both('th',.05,0,.10),...both('kn',-.55,0,0),...both('ft',-.7,0,0)}),
 four:key(.50,{hips:[-1.32,.05,0],spine:[-.05,0,.05],chest:[.02,0,0],head:[.55,.1,-.1],shL:[1.30,0,-.18],shR:[1.45,0,.18],...both('el',.18,0,0),...both('th',1.35,0,.10),...both('kn',-1.55,0,0),...both('ft',-.6,0,0)}),
 half:key(.60,{hips:[-.55,.12,.05],spine:[-.20,0,.05],chest:[-.12,-.1,0],head:[.35,0,.15],shL:[1.05,0,-.15],elL:[.35,0,0],shR:[.15,0,.30],elR:[.3,0,0],thL:[1.80,0,-.12],knL:[-1.65,0,0],ftL:[.35,0,0],thR:[.40,0,.12],knR:[-1.55,0,0],ftR:[-.55,0,0]}),
 supine:key(.14,{hips:[1.52,0,0],spine:[-.06,0,0],chest:[-.05,0,0],head:[-.15,.4,0],...both('sh',-.05,0,.85),...both('el',.35,0,0),thL:[.05,0,-.14],thR:[.32,0,.2],knL:[-.1,0,0],knR:[-.55,0,0],...both('ft',-.5,0,0)}),
 sit:key(.13,{hips:[.30,0,0],spine:[-.50,.1,0],chest:[-.42,.1,.05],head:[.15,0,.1],shL:[-.55,0,-.45],shR:[.9,0,.2],...both('el',.25,0,0),thL:[1.30,0,-.2],thR:[1.55,0,.14],knL:[-.35,0,0],knR:[-.95,0,0],...both('ft',-.2,0,0)}),
 squat:key(.40,{hips:[-.75,.1,0],spine:[-.30,0,.05],chest:[-.18,0,0],head:[.5,0,.12],shL:[1.2,0,-.25],shR:[1.0,0,.35],...both('el',.25,0,0),thL:[2.05,0,-.2],thR:[1.75,0,.2],knL:[-2.2,0,0],knR:[-2.15,0,0],...both('ft',.3,0,0)}),
 up1:key(.92,{hips:[-.42,0,0],spine:[-.12,0,0],chest:[-.10,.12,0],head:[.45,0,0],shL:[2.15,0,-.12],shR:[1.85,0,.16],...both('el',.35,0,0),thL:[.95,0,-.06],knL:[-1.05,0,0],thR:[.1,0,.06],knR:[-.12,0,0],...both('ft',.1,0,0)}),
 over:key(.40,{hips:[-1.20,.1,.05],spine:[-.10,0,.1],chest:[.05,0,0],head:[.65,.2,0],shL:[1.75,0,-.3],shR:[1.25,0,.35],elL:[.25,0,0],elR:[.55,0,0],thL:[1.95,0,-.35],thR:[1.45,0,.3],knL:[-2.05,0,0],knR:[-1.75,0,0],...both('ft',-.2,0,0)}),
 fall:key(.80,{hips:[-.62,0,-.1],spine:[-.2,0,-.1],chest:[-.05,.2,0],head:[.5,0,.2],shL:[1.5,0,-.9],shR:[.9,0,1.1],...both('el',.3,0,0),thL:[1.2,0,-.1],knL:[-1.25,0,0],thR:[.55,0,.15],knR:[-1.1,0,0],...both('ft',.1,0,0)})};
const RIN=[[0,K_.prone],[.34,K_.push],[.56,K_.four],[.76,K_.half]],SUP=[[0,K_.supine],[.36,K_.sit],[.62,K_.squat],[.80,K_.half]],OVR=[[0,K_.up1],[.12,K_.up1],[.32,K_.over],[.66,K_.over],[.80,K_.fall]];
// put a body into key a, on its way to key b, at strength w over what it holds now
function keyed(B,a,b,u,w){for(let i=0;i<16;i++){const o=i*4;Q.set(a.q[o],a.q[o+1],a.q[o+2],a.q[o+3]);if(u>0)Q.slerp(Q2.set(b.q[o],b.q[o+1],b.q[o+2],b.q[o+3]),u);const q=B[M.bones[i]].quaternion;w>=1?q.copy(Q):q.slerp(Q,w)}const h=B.hips.position,k=B.hips.userData.y/1.047;h.y=mix(h.y,mix(a.y,b.y,u)*k,w);h.z=mix(h.z,0,w)}
function track(B,L,u,w){let i=0;while(i<L.length-1&&u>=L[i+1][0])i++;const a=L[i],b=L[i+1]||a;keyed(B,a[1],b[1],b==a?0:sm((u-a[0])/(b[0]-a[0])),w)}
// nothing goes through the road: lift the hips until the lowest hand, knee, foot or head clears it
const LOW=[['ftL',.075],['ftR',.075],['knL',.07],['knR',.07],['hL',.05],['hR',.05],['head',.10],['hips',.13]];
function fit(R,settle=0){const o=R.root;o.updateMatrixWorld(true);const s=o.scale.y,y0=o.position.y;let d=-1e9;for(const[n,r]of LOW)d=Math.max(d,r-(R.B[n].matrixWorld.elements[13]-y0)/s);if(d>0||settle)R.B.hips.position.y+=d}
const crouch=(B,a)=>{for(const k of['L','R']){B['th'+k].rotation.x+=a;B['kn'+k].rotation.x-=2*a;B['ft'+k].rotation.x+=a}B.hips.position.y-=.913*(1-Math.cos(a))};
const add=(o,x,y=0,z=0)=>{const r=o.rotation;r.set(r.x+x,r.y+y,r.z+z)},to=(o,x,y,z,k)=>{const r=o.rotation;r.set(mix(r.x,x,k),mix(r.y,y,k),mix(r.z,z,k))};
// ---- champions wear what they are. Shapes are merged per colour, so each costs two or three pieces to draw
const mats={},GT={value:0};const mat=(c,o={})=>mats[c]??=new T.MeshStandardMaterial({color:c,roughness:o.r??.55,metalness:o.m??0,emissive:o.e||'#000',emissiveIntensity:o.i??1});
const plain=g=>{g=g.index?g.toNonIndexed():g;for(const a in g.attributes)if(!/position|normal|uv/.test(a))g.deleteAttribute(a);return g},merged=L=>{const g=mergeGeometries(L.map(plain));g.userData.keep=1;return g};
const at=(g,x,y,z,rx=0,ry=0,rz=0)=>g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1)));
const spike=(r,h,x,y,z,rx,ry,rz)=>at(new T.ConeGeometry(r,h,5).translate(0,h/2,0),x,y,z,rx,ry,rz);
// something alive with heat, or with sickness: a dark crust over light that moves underneath. hot 1 cracks like lava, 0 is a veined skin with light behind it
const glow=(c,hot,k)=>mats[c+hot]??=new T.ShaderMaterial({uniforms:{uC:{value:new T.Color(c)},uT:GT,uH:{value:hot},uK:{value:k}},vertexShader:'varying vec3 p,n,v;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-m.xyz;gl_Position=projectionMatrix*m;}',
 fragmentShader:`varying vec3 p,n,v;uniform vec3 uC;uniform float uT,uH,uK;float h(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5);}float N(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){float fr=1.-abs(dot(normalize(n),normalize(v))),l=.55+.45*normalize(n).y;vec3 q=p*34.;float a=N(q+vec3(0,-uT*.35,0)),b=N(q*2.3+a*2.+uT*.2),w=abs(a*.65+b*.35-.5),k=smoothstep(.115,.0,w),g=smoothstep(.30,.0,w);
 vec3 hot=vec3(.030,.018,.014)*(.6+l)+uC*g*.55*uK+(uC+vec3(.35,.22,.05))*k*1.25*uK;vec3 sac=mix(uC*vec3(.10,.09,.05),uC*(.55+.3*b),pow(1.-fr,1.3))*(.5+.5*l)*uK;sac*=1.-.72*k;sac+=vec3(.35)*pow(max(0.,normalize(n).y*.7+normalize(n).z*.6),14.);
 gl_FragColor=vec4(mix(sac,hot,uH),1.);}`});
// a beaten plate: a shallow curved slab with a rolled rim and rivets
const plate=(w,h,d,x,y,z,rx=0,ry=0,rz=0)=>{const a=w/(2*d),g=new T.CylinderGeometry(d,d*.94,h,12,3,false,PI-a,2*a).translate(0,0,d),L=[g];const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+.006*Math.sin(p.getY(i)*31+p.getX(i)*23));for(const s of[-1,1])for(const q of[-.38,0,.38])L.push(new T.SphereGeometry(.013,6,4).translate(Math.sin(s*a*.82)*d,q*h,d-Math.cos(a*.82)*d-.004));for(const q of[-.5,.5])L.push(new T.TorusGeometry(d*(q>0?1:.94),.011,5,12,2*a).rotateZ(-PI/2-a).rotateX(-PI/2).rotateY(PI/2).translate(0,q*h,d));return L.map(g=>at(plain(g),x,y,z,rx,ry,rz))};
// paint for beaten iron: rust in the hollows, bright where it has been hit
const rusty=g=>{const p=g.attributes.position,n=g.attributes.normal,c=new Float32Array(p.count*3),A=new T.Color('#2a211e'),B=new T.Color('#7a3716'),D=new T.Color('#8f8880'),q=new T.Color();for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=.5+.5*Math.sin(x*41+y*23)*Math.sin(y*37-z*29+1.3),e=fr(Math.round(x*200)+Math.round(y*200)*7,.6180339);q.copy(A).lerp(B,cl(w*1.25-.1)).lerp(D,e>.80?.55:.06);c[i*3]=q.r;c[i*3+1]=q.g;c[i*3+2]=q.b}g.setAttribute('color',new T.BufferAttribute(c,3));return g};
function gear(k){const G={k,z:null,r:null,parts:[]},put=(bone,L,m)=>{const o=new T.Mesh(m==iron?rusty(merged(L)):merged(L),m);o.castShadow=false;G.parts.push({bone,o});return o};
 const bone=mat('#8d8069',{r:.6}),iron=mats.iron??=new T.MeshStandardMaterial({color:'#fff',vertexColors:true,metalness:.55,roughness:.58,side:2}),soot=mat('#1c1512',{r:.85});
 if(k==1){// ribs burst outward around something that is still on fire
  const R=[];for(let i=0;i<4;i++)for(const s of[-1,1])R.push(at(new T.TorusGeometry(.135-.012*i,.013,5,9,1.9),s*.03,.10-.062*i,-.10,0,s*.55+(s<0?PI:0),.2*s));R.push(...[-.09,-.02,.05].map((y,i)=>spike(.02,.17+.05*i,(i-1)*.05,.12+y,.10,1.15,(i-1)*.4,0)));
  put('chest',R,soot);G.core=put('chest',[new T.IcosahedronGeometry(.105,3).scale(1,1.25,.72).translate(0,.02,-.115),new T.IcosahedronGeometry(.042,1).translate(.07,.13,-.10),new T.IcosahedronGeometry(.034,1).translate(-.08,-.09,-.10)],glow('#ff5a10',1,1.5))}
 if(k==2){// a throat swollen to twice its size, and a crown of its own jaws
  G.core=put('chest',[new T.SphereGeometry(.082,16,12).scale(1.1,1.15,.95).translate(0,.255,-.075),new T.SphereGeometry(.04,10,8).translate(.075,.20,-.07),new T.SphereGeometry(.033,10,8).translate(-.07,.185,-.08)],glow('#93b022',0,.72));const R=[];for(let i=0;i<9;i++){const a=-1.25+i*.3125;R.push(spike(.021,.24+.13*Math.cos(a*1.3)+(i%2)*.06,Math.sin(a)*.085,.20+Math.cos(a)*.03,.03,-.62-.15*Math.cos(a),0,-a*.85))}for(const s of[-1,1])for(let i=0;i<4;i++)R.push(spike(.010,.085,s*(.085-.005*i),.03,-.02-.024*i,2.5,0,s*.5));put('head',R,bone)}
 if(k==3){// boiler plate, three pieces that come off one at a time
  G.pl=[put('chest',[...plate(.38,.30,.24,0,.06,-.200,-.05),...plate(.30,.13,.20,0,-.165,-.185,.12),...plate(.26,.12,.19,0,-.285,-.160,.2),...plate(.40,.40,.24,0,.03,.205,0,PI),at(new T.BoxGeometry(.05,.34,.012),-.09,.06,-.206,-.05,.32,.12),at(new T.BoxGeometry(.05,.34,.012),.09,.06,-.206,-.05,-.32,-.12)],iron),
   put('chest',[-1,1].flatMap(s=>[...[0,1,2].map(i=>at(new T.SphereGeometry(.115-.006*i,12,5,0,2*PI,0,PI*.42),s*(.205+.028*i),.170-.052*i,0,0,0,-s*(.35+.24*i))),spike(.024,.13,s*.215,.265,-.045,-.25,0,-s*.25),spike(.024,.15,s*.225,.27,.045,.25,0,-s*.35)]),iron),
   put('head',[at(new T.CylinderGeometry(.112,.122,.13,16,1,true),0,.165,-.005),at(new T.SphereGeometry(.113,16,6,0,2*PI,0,PI/2).scale(1,.72,1),0,.228,-.005),at(new T.TorusGeometry(.119,.010,5,18),0,.225,-.005,PI/2),at(new T.TorusGeometry(.124,.010,5,18),0,.105,-.005,PI/2),...plate(.15,.07,.12,0,.070,-.125,.1),spike(.018,.10,0,.30,0,0,0,0)],iron)]}
 if(k==4){// a halo of thorns, still glowing from the forge, and the chain it leads them by
  const R=[new T.TorusGeometry(.30,.017,7,36)];for(let i=0;i<13;i++){const a=i/13*2*PI+.24,l=.10+.07*((i*5%3)/2);R.push(spike(.018,l*1.25,Math.cos(a)*.30,Math.sin(a)*.30,0,0,0,a-PI/2+.25*(i%2?1:-1)))}G.core=put('chest',R,glow('#ff2f0c',1,1.35));G.core.position.set(0,.44,.17);
  const L=[];for(let i=0;i<13;i++){const a=i/12*PI;L.push(at(new T.TorusGeometry(.026,.007,4,8),Math.cos(a)*.17,.10-Math.sin(a)*.24,-.135-.02*Math.sin(a),0,i%2?1.2:.1,a))}put('chest',L,iron)}
 for(const p of G.parts)p.o.visible=true;return G}
const disc=()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),q=g.createRadialGradient(128,128,0,128,128,126);q.addColorStop(0,'rgba(255,255,255,.02)');q.addColorStop(.7,'rgba(255,255,255,.06)');q.addColorStop(.88,'rgba(255,255,255,.22)');q.addColorStop(.945,'rgba(255,255,255,1)');q.addColorStop(.98,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,256,256);g.globalCompositeOperation='destination-out';for(let i=0;i<46;i++){const a=Math.random()*7,r=112+Math.random()*14;g.lineWidth=1+Math.random()*4;g.beginPath();g.arc(128,128,r,a,a+.05+Math.random()*.16);g.stroke()}return new T.CanvasTexture(c)};

// every zombie starts with the same fields in the same order, so the engine keeps them all in one fast shape
const BORN={rig:undefined,doll:undefined,ac:0,bait:undefined,bh:0,blk:undefined,c0:undefined,c1:undefined,c2:undefined,c3:undefined,cc:undefined,cd:undefined,ch:0,dd:undefined,did:undefined,die:undefined,dm:0,dp:0,dx:undefined,dz:undefined,f0:undefined,fk:0,fl:0,fn:undefined,fp:0,fq:undefined,fs:undefined,ft:9,fy:undefined,gp:undefined,gv:undefined,gy:undefined,held:undefined,hh:undefined,hold:undefined,hs:0,hunt:undefined,hx:undefined,hz:undefined,ki:0,kn:0,l0:0,lc:undefined,lg:0,lie:0,limp:0,los:undefined,lost:0,low:undefined,lt:undefined,mo:0,now:undefined,nt:0,p0:undefined,pa:undefined,pal:undefined,panic:undefined,pd:0,pl:0,pm:undefined,pose4:undefined,posed:undefined,pt:undefined,pw:undefined,rise:undefined,s0:0,sa:0,sd:0,sd2:undefined,sh:undefined,side:0,sp0:undefined,st:undefined,stk:0,su:0,sup:undefined,sv:0,tg:undefined,turn:undefined};
export class Foes{
 // c is what the game lends: see main.js
 constructor(c){this.c=c;this.t=0;this.lv=1;this.th=0;this.tk=new Map();this.gcd=new Map();this.next=45;this.gears=[];this.bombs=[];this.dolls=0;this.held=null;this.seen=new Set();this.ph=-1;this.boom=null;
  const S=c.scene,im=(g,m,n,o)=>{const q=new T.InstancedMesh(g,m,n);q.frustumCulled=false;q.count=0;q.visible=false;q.renderOrder=o;q.setColorAt(0,new T.Color());S.add(q);return q};
  this.rg=new T.PlaneGeometry(1,1).rotateX(-PI/2);this.rm=new T.MeshBasicMaterial({map:disc(),color:'#fff',transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5});this.rings=im(this.rg,this.rm,14,3);this.rn=0;
  this.mg=new T.OctahedronGeometry(.07);this.mm=new T.MeshBasicMaterial({color:'#fff'});this.marks=im(this.mg,this.mm,30,0);this.mn=0;this.M4=new T.Matrix4();this.C=new T.Color();
  for(const k of[1,2,3,4])for(let i=0;i<(k==3?1:2);i++)this.gears.push(gear(k))}
 // one of each new material, for the game to build while it loads
 warm(){const a=new T.InstancedMesh(this.rg,this.rm,1),b=new T.InstancedMesh(this.mg,this.mm,1);for(const q of[a,b]){q.setColorAt(0,new T.Color());q.frustumCulled=false}return[a,b,...this.gears.slice(0,7).flatMap(G=>G.parts.map(p=>p.o.clone()))]}
 // ---------- who may strike. ps are the players still standing
 begin(dt,ps,A){this.t+=dt;this.ps=ps;let l=1;for(const p of ps)l=Math.max(l,p.lvl||1);this.lv=l;const U=TUNE;this.th=cl((l-U.from)/(U.full-U.from));this.tier=l<5?0:l<18?1:l<32?2:3;
  for(const p of ps){let e=this.tk.get(p.id);if(!e)this.tk.set(p.id,e={n:0,b:0,g:3});e.n=e.b=0;e.g-=dt}
  this.keep=0;this.nc=0;for(const z of A){if(z.type>2)continue;if(z.ch){this.nc++;if(z.ch==4&&!(z.fz>0)&&z.aw)this.keep++}if(z.tg!=null&&(z.atk>0||z.mo>=COIL&&z.mo!=HOWL&&z.mo!=FUSE)){const e=this.tk.get(z.tg);if(e){e.n++;if(z.bh)e.b++}}else z.tg=null}
  this.direct(dt,ps,A)}
 may(z,b){if(b.npc)return true;const e=this.tk.get(b.id);if(!e||e.n>=TUNE.slots[this.tier]+(this.c.ev.k=='horde'?1:0))return false;const dx=z.x-b.x,dz=z.z-b.z,bh=-Math.sin(b.yaw)*dx-Math.cos(b.yaw)*dz<0;if(bh&&e.b>=TUNE.back[this.tier])return false;z.tg=b.id;z.bh=bh;e.n++;if(bh)e.b++;return true}
 go(z,st,d,a=0){z.mo=st;z.su=0;z.sd=d;z.sa=a;z.atk=0;z.did=0}
 hit(z,b,m,kx=0,kz=0){const D=this.c.D,K=D.ZT[z.type];this.c.bc('hurt',{to:b.id,d:Math.round(K.dmg*m*(z.f==5?1.5:1)*(1+.06*D.pl(b.lvl))*(1+TUNE.hurt*this.th)),f:z.f,...(kx||kz?{kx:r2(kx),kz:r2(kz)}:{})})}
 born(z){for(const k in BORN)z[k]=BORN[k];return z}
 // nobody walks through a player
 room(z,r){for(const p of this.ps){const x=z.x-p.x,y=z.z-p.z,l=hyp(x,y);if(l<r&&l>.01&&(p.y||0)<1.4){z.x+=x/l*(r-l);z.z+=y/l*(r-l)}}}
 fall(z,dx,dz,p=8,d){const l=hyp(dx,dz)||1;this.go(z,DOWN,d??rand(1.7,2.5),Math.atan2(dx,dz));z.sp0=p;z.ki=5;z.v=z.sv=0;if(this.c.near(z,34)){z.kx=z.kz=0}else{z.kx=dx/l*p*.6;z.kz=dz/l*p*.6}}
 slide(z,dt,r){z.x+=z.kx*dt;z.z+=z.kz*dt;const e=Math.exp(-5*dt);z.kx*=e;z.kz*=e;this.c.W3.collide(z,r,0,0)}
 // ---------- in the middle of something: true while that is all it can do
 busy(z,dt,ps,b,bd){if(!(z.mo>0))z.mo=0;else if(z.mo>DOWN&&z.mo!=CLIMB)this.room(z,this.c.D.ZT[z.type].r+.5);z.ki=Math.max(0,(z.ki||0)-dt);const st=z.mo;if(!st)return false;const c=this.c,W=c.W3,K=c.D.ZT[z.type];z.su+=dt;const u=z.su/z.sd;
  if(st==DOWN){z.v=z.sv=0;if(!z.doll)this.slide(z,dt,K.r*.8);if(u>=1){if(z.lost&3)this.go(z,0,0);else this.go(z,RISE,(z.type==1?1.15:z.type==2?1.9:1.6)*(1-.2*this.th))}return true}
  if(st==RISE){z.v=z.sv=0;this.slide(z,dt,K.r*.8);if(u>=1){this.go(z,0,0);z.ki=3.5;z.ac=.35}return true}
  if(st==CLIMB){z.v=0;const q=u<.28?.20*sm(u/.28):u<.74?mix(.20,.80,(u-.28)/.46):mix(.80,1,(u-.74)/.26);z.x=mix(z.c0,z.c2,q);z.z=mix(z.c1,z.c3,q);if(u>=1){this.go(z,0,0);z.kn=.65;z.cc=4;if(Math.random()<.14)this.fall(z,z.c2-z.c0,z.c3-z.c1,5,1)}return true}
  if(!b||c.dancing()){this.go(z,0,0);z.tg=null;return false}
  const dx=(b.x-z.x)/(bd||1),dz=(b.z-z.z)/(bd||1),off=angD(z.yaw,Math.atan2(-dx,-dz)),face=r=>{z.yaw+=cl(off,-r*dt,r*dt)},fx=-Math.sin(z.yaw),fz=-Math.cos(z.yaw);
  if(st==COIL){z.v=z.sv=0;if(u<.72)face(4);this.slide(z,dt,K.r*.8);if(u>=1){this.go(z,LUNGE,.44,z.yaw)}return true}
  if(st==LUNGE){const sp=(z.type==1?10.5:8.6)*(1-.45*u*u),x=z.x,y=z.z;z.x+=fx*sp*dt;z.z+=fz*sp*dt;this.room(z,K.r+.5);W.collide(z,K.r*.8,0,0);z.v=z.sv=sp*.5;if(bd<K.r+.72&&b.y<1.1){this.hit(z,b,1.25,fx*3,fz*3);this.go(z,0,0);z.kn=.6;z.ac=1;z.sv=0;return true}
   if(hyp(z.x-x,z.z-y)<sp*dt*.35||u>=1){z.lc=rand(4,7);if(Math.random()<.5)this.fall(z,fx,fz,6,rand(.9,1.4));else{this.go(z,0,0);z.kn=.9;z.ac=.7;z.sv=1}}return true}
  if(st==REACH){z.v=z.sv=0;face(2.4);this.slide(z,dt,K.r*.8);if(u>=1){const e=this.tk.get(b.id);if(bd<K.r+1.3&&Math.abs(off)<.75&&b.y<1&&e){e.g=rand(9,14)*(1-.3*this.th);this.go(z,HOLD,2.5);z.nt=.75;c.bc('zx',{k:'grab',to:b.id,id:z.id})}else{if(e)e.g=3;this.go(z,0,0);z.kn=.55;z.ac=.8}}return true}
  if(st==HOLD){z.v=z.sv=0;face(9);if(bd>1.15){z.x+=dx*2.5*dt;z.z+=dz*2.5*dt;W.collide(z,K.r*.8,0,0)}if((z.nt-=dt)<0){z.nt=.8;this.hit(z,b,.55)}if(u>=1||bd>2.7){if(u>=1)this.hit(z,b,.9);this.go(z,0,0);z.ac=1.6;z.kn=.4}return true}
  if(st==STAMP){z.v=z.sv=0;if(u<.8)face(2.6);this.slide(z,dt,K.r*.8);if(u>=1){this.go(z,CHARGE,cl((bd+5)/7.4,.7,1.9),z.yaw);z.hs=0}return true}
  if(st==CHARGE){const sp=7.4*Math.min(1,.4+z.su*2.4),x=z.x,y=z.z;if(!z.hs)z.yaw+=cl(off,-.35*dt,.35*dt);z.x+=fx*sp*dt;z.z+=fz*sp*dt;this.room(z,K.r+.5);W.collide(z,K.r*.8,0,0);z.v=z.sv=sp*.62;
   if(!z.hs&&bd<K.r+.85&&b.y<1.3){z.hs=1;this.hit(z,b,1.35,fx*13,fz*13)}
   for(const o of c.Zs.values())if(o!=z&&o.type<2&&!o.ch&&!(o.fz>0)&&o.mo!=DOWN&&o.f!=5){const ox=o.x-z.x,oz=o.z-z.z,l=hyp(ox,oz);if(l<K.r+.62&&ox*fx+oz*fz>0){const s=ox*fz-oz*fx>0?1:-1;this.fall(o,fx+fz*s*.8,fz-fx*s*.8,10)}}
   if(hyp(z.x-x,z.z-y)<sp*dt*.4){this.go(z,0,0);z.kn=1.9;z.ac=1.4;z.lc=rand(8,12);c.bc('zx',{k:'bump',x:r2(z.x+fx*.8),z:r2(z.z+fz*.8)})}else if(u>=1){this.go(z,0,0);z.kn=.7;z.ac=.9;z.lc=rand(7,11);z.sv=1}return true}
  if(st==HOWL){z.v=z.sv=0;face(2);this.slide(z,dt,K.r*.8);if(!z.did&&z.su>1.25){z.did=1;c.bc('zx',{k:'howl',id:z.id,x:r2(z.x),z:r2(z.z)});c.H.wave({x:z.x,z:z.z,n:3+Math.round(3*this.th),a:7,b:22},c.net.id);for(const o of c.Zs.values())if(o.type<3&&o!=z&&hyp(o.x-z.x,o.z-z.z)<20){o.fy=6;c.rouse(o,rand(.1,.7))}}if(u>=1){this.go(z,0,0);z.cd=rand(12,16);z.ac=1}return true}
  if(st==FUSE){z.sv=Math.min(z.sv||0,2.2);face(3);z.x+=fx*z.sv*dt;z.z+=fz*z.sv*dt;this.slide(z,dt,K.r*.8);z.v=z.sv;if(u>=1){z.now=1;c.slay(z,0,0,6,z.yaw,3,0)}return true}
  this.go(z,0,0);return false}
 // ---------- on its feet, or what is left of them, with somebody to get to. b is a player, prey (npc) or a friend to follow (fol)
 move(z,dt,b,bd,A,K){const c=this.c,W=c.W3,U=TUNE,th=this.th,crawl=!!(z.lost&3),toy=z.f==5,him=!b.npc&&!b.fol,id=z.id;let dx=(b.x-z.x)/(bd||1),dz=(b.z-z.z)/(bd||1);
  z.ac=Math.max(0,(z.ac||0)-dt);z.lc=(z.lc??rand(.5,3))-dt;z.cd=(z.cd??rand(1,4))-dt;z.cc=(z.cc||0)-dt;z.fy=Math.max(0,(z.fy||0)-dt);z.kn=Math.max(0,(z.kn||0)-dt);z.gp=z.gp??fr(id,.7236);
  const w0=Math.atan2(-dx,-dz),off=Math.abs(angD(z.yaw,w0)),rg=b.fol?3.4+id%4*.5:K.r+(crawl?.72:z.type==2?1.3:1),high=(b.y||0)>(crawl?.6:2.2);
  // a blow on its way down
  if(z.atk>0){z.atk-=dt/U.blow[z.type];if(!z.did&&z.atk<.45){z.did=1;if(bd<rg+.55&&(off<1.2||toy)){if(b.npc)c.H.dmg({id:b.npc.id,d:K.dmg*(b.npc.type==4?2.4:z.pal?5:3),k:[dx*2,dz*2]},0);else if(!high)this.hit(z,b,crawl?.6:z.type==2?1.15:1,z.type==2?dx*9:0,z.type==2?dz*9:0)}if(z.type==2&&him)c.bc('zx',{k:'slam',x:r2(z.x+dx*1.5),z:r2(z.z+dz*1.5)})}if(z.atk<=0){z.ac=b.npc?.15:rand(...U.rest)*(1-.5*th);z.tg=null}}
  // sight of the target, a few times a second
  if((z.lt=(z.lt??fr(id,.31)*.3)-dt)<0){z.lt=.28;z.los=bd<26&&W.ray({x:z.x,y:1,z:z.z},{x:dx,y:0,z:dz},bd)>=bd-.35;z.low=!z.los&&bd<18&&bd>2.4&&W.ray({x:z.x,y:1.75,z:z.z},{x:dx,y:0,z:dz},bd)>=bd-.35}
  // how it walks: some surge with every step, some drag a leg, some hold back and then come all at once
  const g=z.gp,rush=z.type==0&&g>.60&&g<.80&&this.lv>=5&&!crawl;let sp=(toy?6.4:z.f==6?K.sp*.8:z.f==7?K.sp*1.2:K.sp)*(z.limp?.5:1)*(z.f==2&&z.type==0?1.15:1)*(1+.02*(id%10))*(1-.6*Math.min(1,z.chill))*(1+U.speed*th)*(z.fy>0?1.3:1)*(z.ch==1?1.35:z.ch==2?1.15:1);
  if(!toy&&!crawl&&z.type==0){if(g<.22)sp*=.62+.85*Math.max(0,Math.sin(z.ph*2));else if(g<.40)sp*=.8;else if(rush)sp*=bd<9.5&&z.los&&him?1.95:.85}if(crawl)sp=(z.type==1?1.5:1)*(.35+1.3*Math.max(0,Math.sin(z.ph*2)))*(1+.3*th);if(z.fold>.6)sp*=.15;if(z.kn>.25)sp=0;
  let ws=sp,want=w0,close=0;const e=him?this.tk.get(b.id):null,rest=z.atk>0||z.kn>0;
  if(z.atk>0){ws=0;close=1}
  else if(z.ch==2&&him){if(bd<17&&z.los&&z.cd<=0&&!rest&&off<.6){this.go(z,HOWL,2.1);return}if(z.los&&bd<9){ws=0;if(bd<rg+.4&&z.ac<=0&&this.may(z,b)){z.atk=1;z.did=0}}}
  else if(z.ch==1&&him&&bd<2.7&&!rest){this.go(z,FUSE,1.05);return}
  else if(z.ch==4&&him&&z.los&&bd<7.5&&bd>2.2){ws=bd<6?0:sp*.5}
  else if(bd<rg){ws=0;close=1;if(!b.fol&&z.ac<=0&&z.kn<=0&&off<.8&&this.may(z,b)){
    if(him&&z.type==0&&!crawl&&!toy&&!(z.lost&12)&&!z.ch&&this.lv>=U.grab&&e.g<=0&&b.y<.8&&Math.random()<.45){this.go(z,REACH,z.bh?.85:.68);e.g=2;return}z.atk=1;z.did=0}}
  else if(him&&!crawl&&!toy&&!rest&&z.los&&z.lc<=0&&off<.4&&!high){
   if(z.type==2){if(this.lv>=U.charge&&bd>4.6&&bd<11&&this.may(z,b)){this.go(z,STAMP,.95);return}}
   else if(this.lv>=U.lunge&&!z.ch&&bd>2.1&&bd<4.5+(z.type==1?.8:0)&&!z.limp){if(Math.random()<dt*(z.type==1?1.6:.75)*(1+th)&&(b.y||0)<1.1&&this.may(z,b)){this.go(z,COIL,(z.type==1?.42:.58)+(z.bh?.22:0));return}}}
  // waiting for a turn: they do not queue. They circle, stop, stare, and drift round behind you
  if(him&&!toy&&!close&&z.atk<=0&&bd<4.6&&!(z.ch>1)&&e&&e.n>=U.slots[this.tier]||him&&!toy&&close&&!(z.atk>0)&&e&&e.n>=U.slots[this.tier]){if((z.pw=(z.pw??0)-dt)<0){z.pm=z.pm?0:1;z.pw=z.pm?rand(.9,2):rand(.5,1.4)}const a=Math.atan2(z.x-b.x,z.z-b.z),bk=angD(a,b.yaw),R=rg+1.1+1.7*fr(id,.443);
   if(z.pm&&Math.abs(bk)>.5){const q=a+Math.sign(bk)*.55,tx=b.x+Math.sin(q)*R-z.x,tz=b.z+Math.cos(q)*R-z.z;want=Math.atan2(-tx,-tz);ws=sp*.75}else ws=bd>R+.5?sp*.7:0;close=1}
  else if(!close&&ws>0){let gx=dx,gz=dz;
   if(z.los&&him&&bd>5.5&&!toy){// in the open they fan out: each has a side it likes to come from
    const f=(fr(id,.618)-.5)*2,q=Math.min(bd*.5,7)*f*(.45+.55*th);const X=b.x-dz*q-z.x,Z=b.z+dx*q-z.z,l=hyp(X,Z)||1;gx=X/l;gz=Z/l}
   else if(z.low&&!crawl&&!toy&&z.type<2&&z.cc<=0&&g<.75){if(this.climb(z,dx,dz))return}
   else if(!z.los&&!b.st){const s=W.steer(z.x,z.z);if(s){gx=s[0];gz=s[1]}}
   if(z.v<sp*.25&&sp>.5&&z.fold<.6&&Math.abs(angD(z.yaw,Math.atan2(-gx,-gz)))<.7){z.stk=(z.stk||0)+dt;if(z.stk>.8){z.stk=0;z.side=.9;z.sd2=Math.random()<.5?1:-1}}else if(!(z.side>0))z.stk=0;if(z.side>0){z.side-=dt;const x=gx;gx=gx*.25-gz*z.sd2;gz=gz*.25+x*z.sd2}
   z.dx=mix(z.dx??gx,gx,1-Math.exp(-6*dt));z.dz=mix(z.dz??gz,gz,1-Math.exp(-6*dt));want=Math.atan2(-z.dx,-z.dz)}
  // the crowd: steer round whoever is in front, slow down behind them, and never stand in the same place
  let px=0,pz=0,av=0,slow=1,hx=0,hz=0;const fx=-Math.sin(z.yaw),fz=-Math.cos(z.yaw),me=z.type==2?5:z.ch?1.6:1;
  for(const o of A){if(o==z||o.mo==DOWN&&!(o.type==2))continue;const ax=z.x-o.x,az=z.z-o.z,d2=ax*ax+az*az;if(d2>5.3||d2<1e-6)continue;const r=K.r+c.D.ZT[o.type].r+(o.type==3?.6:.04),d=Math.sqrt(d2);
   // two in one gap, between you and a wall: one of them has to give way, and quickly
   if(d<.5&&id>o.id&&!(z.fz>0)){hx+=ax/d*4.5*dt;hz+=az/d*4.5*dt}
   if(d<r){const m=o.fz>0||o.mo==HOLD||o.mo==CLIMB?1:(o.type==2?5:1)/(me+(o.type==2?5:1));const q=(r-d)*Math.min(1,dt*14)*m*1.3;px+=ax/d*q;pz+=az/d*q;if(me>4&&o.type<2&&z.sv>1.2&&!(o.fz>0)&&!(o.shv>this.t)){o.shv=this.t+1.2;o.fk=6;o.fn=(o.fn||0)+1&3;o.kn=Math.max(o.kn||0,.5)}}
   if(ws>0){const f=-(ax*fx+az*fz);if(f>0&&f<1.7+z.sv*.2){const s=-ax*fz+az*fx,w=r+.18-Math.abs(s);if(w>0){const k=1-f/(1.7+z.sv*.2);av+=(s>0?-1:1)*w*k*1.7;if(f<r+.35&&w>.3&&(o.sv||0)<z.sv&&me<4)slow=Math.min(slow,.35)}}}}
  if(ws>0)want+=cl(av,-1,1);
  // turn first, then walk; weight takes a moment to get going and longer to stop
  const er=angD(z.yaw,want),tr=(toy?14:crawl?1.7:z.type==1?6:z.type==2?2.3:3.1)*(z.atk>0?.45:1)*(1+.25*th);z.yaw+=cl(er*Math.min(1,dt*9),-tr*dt,tr*dt);if(ws>0&&!toy)ws*=cl(1.25*Math.cos(er)+.05)*slow;
  z.sv=z.sv||0;const ac=toy?40:z.type==1?9:z.type==2?3:5;z.sv+=cl(ws-z.sv,-(z.atk>0||z.kn>.25?14:7)*dt,ac*dt);const nx=-Math.sin(z.yaw),nz=-Math.cos(z.yaw),pp=hyp(px,pz),cap=2.4*dt;if(pp>cap){px*=cap/pp;pz*=cap/pp}
  const ox=z.x,oz=z.z,kx=z.kx,kz=z.kz;z.x+=nx*z.sv*dt+px+hx+kx*dt;z.z+=nz*z.sv*dt+pz+hz+kz*dt;const ek=Math.exp(-5*dt);z.kx*=ek;z.kz*=ek;if(!b.fol)this.room(z,K.r+.5);W.collide(z,K.r*.8,0,0);
  const go=hyp(z.x-ox-kx*dt,z.z-oz-kz*dt)/Math.max(dt,.001);z.v=Math.min(z.sv+pp/dt*.5,go);if(ws<=0&&Math.abs(er)>.35&&!toy)z.v=Math.max(z.v,.45);
  // now and then one at full tilt goes over: a sharp corner, or somebody lying in the road
  if(z.type<2&&!toy&&!crawl&&!z.ch&&z.sv>3.6&&!(z.ki>0)&&Math.abs(er)>.9&&Math.random()<dt*1.6)this.fall(z,nx,nz,6,rand(.8,1.3))}
 // over a parked car: is there one right here, low enough, thin enough, and somewhere to come down?
 climb(z,dx,dz){const W=this.c.W3;let a=-1,b=0,h=0;for(let t=.3;t<4.8;t+=.2){const x=z.x+dx*t,y=z.z+dz*t;let i=0;for(const q of W.nearB(x,y)){const c=q.c??1,s=q.s??0,X=q.x??(q.x0+q.x1)/2,Z=q.z??(q.z0+q.z1)/2,u=x-X,v=y-Z;if(Math.abs(u*c-v*s)<(q.hx??(q.x1-q.x0)/2)&&Math.abs(u*s+v*c)<(q.hz??(q.z1-q.z0)/2)){if(q.h>1.7)return false;if(q.h>.4){i=1;h=Math.max(h,q.h)}}}if(i){if(a<0)a=t;b=t}else if(a>=0)break}
  if(a<0||a>1.15||b>3.7)return false;const t=b+.62,x=z.x+dx*t,y=z.z+dz*t;if(W.solidAt(x,y)||!W.inLand(x,y,.3))return false;if(Math.abs(angD(z.yaw,Math.atan2(-dx,-dz)))>.5){z.yaw+=cl(angD(z.yaw,Math.atan2(-dx,-dz)),-.06,.06);z.v=.5;z.sv=0;return true}
  this.go(z,CLIMB,.95+.36*(b-a),h);z.c0=z.x;z.c1=z.z;z.c2=x;z.c3=y;return true}
 // which side a bullet went in, -1 its left to 1 its right
 side(z,p){if(z.box||z.type>2)return 0;return r2(cl(((p.x-z.x)*Math.cos(z.yaw)-(p.z-z.z)*Math.sin(z.yaw))/.4,-1,1))}
 // ---------- being hit. armour runs before the damage is counted, struck after
 armour(d){const z=this.c.Zs.get(d.id);if(!z||z.type>2||z.die)return d;let k=1;const m=num(d.d);
  if(z.ch==3&&z.pl>0&&!(z.fz>0)){if(!d.h||d.m){k=d.m?.55:.28;z.pd=(z.pd||0)+m*(d.m?1.5:d.x?2.5:1);if(z.pd>z.max*.24){z.pd=0;z.pl--;z.kn=z.pl?.5:1.4;if(!z.pl&&z.mo!=DOWN)this.go(z,0,0)}}else k=.75}
  if(this.keep>0&&z.ch!=4&&!z.pal)for(const o of this.c.Zs.values())if(o.ch==4&&o.aw&&!(o.fz>0)&&o.mo!=DOWN&&hyp(o.x-z.x,o.z-z.z)<FLOCK){k*=.4;z.sh=this.t+.5;break}
  return k==1?d:{...d,d:m*k}}
 struck(z,d,took){const c=this.c;if(z.type>2||z.f==5||z.hp<=0||!c.Zs.has(z.id))return;const kx=num(d.k?.[0]),kz=num(d.k?.[1]),F=Math.min(20,hyp(kx,kz)),part=took/z.max,s=num(d.s),R=Math.random();if(took<=0&&F<1)return;
  z.fk=d.h&&!d.m?1:d.l?5:s<-.3?2:s>.3?3:F>7?6:d.m?R<.5?2:3:4;z.fn=(z.fn||0)+1&3;if(z.fz>0)return;const heavy=z.type==2||z.ch==3,big=part>.18||F>=6||d.h&&part>.08;
  if(z.mo==HOWL?part>.10||F>=8:(z.mo==COIL||z.mo==REACH)&&big||z.mo==STAMP&&part>.3||z.mo==HOLD&&(part>.12||F>=4)){const h=z.mo==HOWL;this.go(z,0,0);z.kn=h?1.1:.5;z.ac=.8;z.lc=rand(2,4);if(h)z.cd=rand(7,10)}
  else if(z.atk>.45&&big&&!heavy){z.atk=0;z.kn=Math.max(z.kn||0,.4);z.ac=.45}if(big&&!heavy&&z.sv)z.sv*=.35;
  const down=z.mo==DOWN;if(z.type<2&&z.ch!=3){
   if(d.l&&!(z.lost&3)&&(z.lg=(z.lg||0)+took)>z.max*.36){z.lost=(z.lost||0)|(s<0||!s&&z.id&1?1:2);if(z.mo!=CLIMB&&!down)this.fall(z,kx||-Math.sin(z.yaw),kz||-Math.cos(z.yaw),5,1.3);return}
   if(d.m&&part>.28&&R<.16&&!(z.lost&12))z.lost=(z.lost||0)|(R<.08?4:8)}
  if(down||z.mo==CLIMB||z.ki>0||z.lost&3||z.ch==3&&z.pl>0)return;
  const p=(heavy?F>=12?.6:0:F>=11?1:F>=8?.7:!d.m&&F>2&&part>.35?.45:d.x?.8:d.l&&z.sv>3?.6:0)*(z.ch?.5:1);if(p&&R<p)this.fall(z,kx||.1,kz,Math.max(5,F))}
 // ---------- champions
 crown(z,k){const n=z.type==2;z.ch=k;z.hp=z.max=Math.round(z.max*CH[k].hp*(k==3||!n?1:.6));z.pl=k==3?3:0;z.hunt=1;z.cd=rand(1,3);this.nc++;return z}
 direct(dt,ps,A){const c=this.c,U=TUNE;if(this.lv<U.champ||c.quiet(ps)){this.next=Math.max(this.next,20);return}if((this.next-=dt)>0)return;const max=(this.lv>=25?2:1)+(c.ev.k=='horde'&&this.lv>=12?1:0);if(this.nc>=max){this.next=12;return}
  this.next=2;const k=1+Math.floor(Math.random()*4),ty=k==3?2:0;let b=null;for(const z of A){if(z.type>2||z.type!=ty&&!(ty==0&&z.type==1&&k==1)||z.ch||z.pal||z.f==5||z.f==4||z.fz>0||z.mo||z.lost)continue;if(ps.every(p=>{const d=hyp(p.x-z.x,p.z-z.z);return d>17&&d<44&&!c.saw(z.x,z.z,p)})&&(!b||Math.random()<.4))b=z}
  if(!b&&k==3){for(const z of A)if(z.type==0&&!z.ch&&!z.aw&&!z.pal&&z.f<4&&!z.mo&&ps.every(p=>{const d=hyp(p.x-z.x,p.z-z.z);return d>20&&d<44&&!c.saw(z.x,z.z,p)})){const q=c.mkZ(c.newId(),2,z.x,z.z,z.f);c.drop(z);c.Zs.set(q.id,q);b=q;break}}
  if(!b)return;this.crown(b,k);c.rouse(b,.2+Math.random());this.next=rand(...U.every)*(1-.25*this.th)*(c.ev.k=='horde'?.5:1)}
 // ---------- a horde night: it builds, breaks over you, lets you breathe, and comes back worse
 phase(){const e=this.c.ev;if(e.k!='horde')return-1;const u=1-e.t/this.c.D.EV.horde.d;return u<.18?0:u<.47?1:u<.64?2:3}
 tide(){const g=this.lv<5?.7:1;return[8,19,-40,25][Math.max(0,this.phase())]*g}
 horde(dt,host){const c=this.c,p=this.phase();if(p==this.ph)return;this.ph=p;if(p<0)return;if(c.playing())c.toast(['','Here they come','A breather. Reload.','That was the small half'][p]||'They are waking up',2400);if(p==1||p==3){c.snd('howl',c.P.x+20,c.P.z,.7);c.bump(.25);if(host)for(const q of c.crowd()){const a=q.yaw+rand(-.6,.6)+(p==3?PI:0);this.swarm(q,a,p==3?11:7);if(p==3)this.swarm(q,a+PI*.75,8)}if(p==3)this.next=Math.min(this.next,1)}else if(p==2)c.snd('groan')}
 // a pack from one side. a is the way they come from
 swarm(p,a,n){const c=this.c,R=c.reach(),W=c.W3;for(let t=0;t<160&&n>0&&R.n&&c.Zs.size<(c.low?38:54);t++){const[x,z]=W.cell(R.at(Math.random()*R.n|0)),d=hyp(x-p.x,z-p.z);if(d<17||d>36||Math.abs(angD(a,Math.atan2(-(x-p.x),-(z-p.z))))>.75||W.inDock(x,z,8))continue;const f=W.faction(x,z),q=c.apart(c.mkZ(c.newId(),Math.random()<.24+.12*this.th?1:0,x,z,f<0?0:f));q.wt=.05+Math.random()*.7;c.Zs.set(q.id,q);n--}}
 // ---------- the wire. Four numbers a zombie, left out when they are all nothing
 pack(z,a){if(z.type>2)return;const n=[z.mo||0,z.mo==DOWN||z.mo==CLIMB?r2(z.sa||0):0,(z.lost||0)|(z.fk||0)<<4|(z.fn||0)<<7,(z.ch||0)|(z.pl||0)<<3|(z.sh>this.t?32:0)];if(n.some(Boolean))a.push(...n)}
 recv(z,a){if(z.type>2)return;const i=k=>Math.floor(num(a[k])),st=i(11),m=i(13)&511,e=i(14)&63;z.mo=st>=0&&st<13&&st!=3?st:0;z.sa=cl(num(a[12]),-7,7);z.lost=m&15;z.fk=Math.min(6,m>>4&7);z.fn=m>>7&3;z.ch=(e&7)<5?e&7:0;z.pl=Math.min(3,e>>3&3);z.sh=e&32?this.t+.4:0}
 // messages of its own. The host announces; a player who breaks free tells the host
 on(d,f){const c=this.c,me=c.net.id,host=f==c.warden();const k=d.k;if(k=='free'){if(!c.isW())return;const z=c.Zs.get(d.id);if(z&&z.mo==HOLD&&z.tg==f){this.go(z,0,0);z.kn=1.2;z.ac=1.5;const a=num(d.a);z.kx=-Math.sin(a)*7;z.kz=-Math.cos(a)*7;z.tg=null}return}
  if(!host)return;const x=num(d.x),z=num(d.z);if(k=='grab'&&d.to==me){const q=c.Zs.get(d.id);if(!q||hyp(q.x-c.P.x,q.z-c.P.z)>4||c.P.inv>0||c.P.down||c.P.cast>0){c.toW('zx',{k:'free',id:d.id,a:c.P.yaw});return}this.held={id:q.id,t:0,n:0,fz:0};c.snd('snarl',q.x,q.z,1.3,.8);c.snd('hurt');c.buzz(60);return}
  if(!c.near({x,z},60))return;if(k=='howl'){c.snd('howl',x,z,1.5);c.ring(x,z,9,'#b6ff3a');c.bump(c.near({x,z},16)?.3:.1)}
  if(k=='slam'){c.snd('thud',x,z,1.4,.75);c.dust(x,z,10);c.bump(cl(.35-hyp(x-c.P.x,z-c.P.z)*.03))}if(k=='bump'){c.snd('slam',x,z,.7);c.dust(x,z,16);c.bump(cl(.45-hyp(x-c.P.x,z-c.P.z)*.03))}}
 // ---------- something died. Runs on every phone
 killed(z,d){const c=this.c;if(!z.ch)return;const G=this.gears.find(g=>g.z?.id==z.id);if(G)this.shed(G,1);const mine=d.by==c.net.id;
  if(z.ch==1&&!d.s){this.bombs.push({x:z.x,z:z.z,t:z.now?.02:.9,by:d.by});if(this.bombs.length>4)this.bombs.shift();c.tip(31,'It is about to burst. Get clear.')}
  if(mine){c.gain(25+c.S.lvl);c.P.ult=cl(c.P.ult+.12);c.mkDrop(z.x+.7,z.z);c.mkDrop(z.x-.7,z.z,1);c.float(z.x,z.z,CH[z.ch].n+' down');c.buzz(70)}}
 burst(b){const c=this.c,P=c.P,g=c.gY(b.x,b.z);if(!this.boom?.(b.x,b.z,BURST)){c.ring(b.x,b.z,BURST*1.35,'#ff7a1e');c.fx.spark(b.x,g+.7,b.z,46,'#ff8a2a',10,.8);c.fx.spark(b.x,g+.4,b.z,18,'#ffd9a0',6,.45);for(let i=0;i<16;i++)c.fx.breath(b.x+rand(-1.5,1.5),g+rand(.3,1.6),b.z+rand(-1.5,1.5),'#5a3420',.6);c.flash(b.x,g+1.2,b.z,95);c.snd('boom',b.x,b.z,.8);for(let i=0;i<5;i++)c.gore.stain(b.x+rand(-1.6,1.6),b.z+rand(-1.6,1.6),rand(.5,1.1))}
  const dx=P.x-b.x,dz=P.z-b.z,d=hyp(dx,dz);c.bump(cl(.7-d*.05));if(d<BURST&&P.y<1.8&&c.playing()&&P.inv<=0){const k=1-.45*d/BURST;c.hurtMe(Math.round(30*k*(1+.06*c.D.pl(c.S.lvl))));P.kx+=dx/(d||1)*9*k;P.kz+=dz/(d||1)*9*k}
  if(c.isW())for(const z of[...c.Zs.values()]){const x=z.x-b.x,y=z.z-b.z,l=hyp(x,y);if(z.type<3&&!z.pal&&l<BURST)c.H.dmg({id:z.id,d:Math.round(150*(1-.4*l/BURST)*(1+.09*(c.D.pl(c.S.lvl)-1))),x:1,k:[x/(l||1)*10,y/(l||1)*10]},b.by)}}
 // ---------- the player's side of a grab, before he moves
 player(dt,keys,mb){const c=this.c,P=c.P,H=this.held;if(!H)return;const z=c.Zs.get(H.id);H.t+=dt;const off=()=>{this.held=null;P.roll=0};
  if(!z||z.die||P.down||!c.playing()||H.t>.35&&z.mo!=HOLD||H.t>3.2||z.fz>0||hyp(z.x-P.x,z.z-P.z)>3){off();return}
  const j=keys.has('Space'),m=!!(mb[0]||mb[1]||P.click);if(j&&!H.j)H.n++;if(m&&!H.m)H.n++;H.j=j;H.m=m;P.vx=P.vz=0;P.kx*=.3;P.kz*=.3;P.roll=.045*Math.sin(H.t*17)*cl(H.t*5);if(Math.random()<dt*9)c.bump(.1);
  c.call('GRABBED. SWING OR JUMP',.25,'#ff6a4a');
  if(H.n>=3||P.dash>0||P.leap||P.cast>0){off();P.inv=Math.max(P.inv,.45);c.snd('hit');c.buzz(35);c.toW('zx',{k:'free',id:H.id,a:Math.round(P.yaw*100)/100})}}
 hurt(d){const P=this.c.P;if(d.to!=this.c.net.id||!d.kx&&!d.kz||P.down)return;P.kx+=cl(num(d.kx),-13,13);P.kz+=cl(num(d.kz),-13,13)}
 // ---------- drawing. pre runs just before a zombie is drawn, pose while it is, post just after
 pre(z,dt,host){if(z.type>2)return;if(!host){z.su=(z.su||0)+dt;if(z.atk>0)z.atk+=dt/.8-dt/TUNE.blow[z.type]}const st=z.mo||0,r=z.rig,c=this.c;
  if(st!=(z.s0||0)){if(!host){z.su=0;z.sd=LAST[st]}const was=z.s0;z.s0=st;
   if(st==DOWN&&r?.pb&&!z.doll&&!(z.rise>0)&&this.dolls<(c.low?2:4)&&c.near(z,32)){const a=z.sa||0;z.doll=new Doll(r,z,0,cl(z.sp0||8,3,12),1,Math.sin(a),Math.cos(a),c.D.ZT[z.type].s);z.dp=0}
   if(was==DOWN&&z.doll)this.wake(z);else if(st==RISE)z.p0=null;
   if((st==COIL||st==REACH||st==STAMP)&&c.near(z,26))c.snd('snarl',z.x,z.z,1.15,st==STAMP?.6:st==REACH?.85:1.2);if(st==HOWL)c.snd('kroar',z.x,z.z,.45,1.8);if(st==CLIMB&&c.near(z,24))c.snd('clack',z.x,z.z,.5)}
  if(z.doll){this.dn++;z.dm=0;if(!(z.fz>0)){z.dm=z.doll.update(dt,c.ev.k=='moon');const P=z.doll.P,o=z.doll.o;z.x=(P[8].x+P[9].x)/2;z.z=(P[8].z+P[9].z)/2;o.set(z.x,c.gY(z.x,z.z),z.z);z.yaw=z.doll.y0??=z.yaw;if(z.doll.thud){c.snd('thud',z.x,z.z,cl(z.doll.thud*.2,.3,1));z.doll.thud=0}}}
  // felt it: note where, and how hard
  const n=z.fn||0,h=z.hh??z.hp;if(n!=(z.f0??n)){z.fp=cl(.5+(h-z.hp)/z.max*1.3,.5,1.25);z.ft=0;z.fq=z.fk;z.fs=z.id+n&1?1:-1}z.f0=n;z.ft=(z.ft??9)+dt;if(z.type<3&&z.f!=5)z.hh=z.hp;
  const s=st==CLIMB?this.up(z):0;z.lie=st==DOWN?1.5:st==RISE?mix(1.5,z.fold||.01,sm(z.su/z.sd||0)):st==CLIMB?-s/.82:z.lost&3?1.42:0}
 up(z){const u=cl(z.su/(z.sd||1.7));return cl(num(z.sa)||1.5,.4,1.7)*sm((u-.12)/.24)*(1-sm((u-.74)/.16))}
 // out of the heap and back into a zombie: work out which way it is lying, and turn it that way without the body moving
 wake(z){const r=z.rig,D=z.doll;z.doll=null;z.dm=z.dp=0;if(!r)return;const B=r.B,q=Q.copy(D.q0).invert().multiply(B.hips.quaternion),y=V.copy(UPV).applyQuaternion(q),f=W.copy(FWD).applyQuaternion(q);z.sup=f.y>0?1:0;const s=Math.abs(y.y)>.85?f:z.sup?y.negate():y,a=Math.atan2(-s.x,-s.z);z.yaw=z.tyaw=a;B.hips.quaternion.copy(Q2.setFromAxisAngle(UPV,-a).multiply(q));B.hips.position.x=B.hips.position.z=0;ease(r,1);z.p0=r.pb.slice()}
 // joins the walk that rig.js has already posed
 pose(R,z,t){const st=z.mo||0,B=R.B,u=st?cl(z.su/(z.sd||1)):0,crawl=z.lost&3;if(z.die&&!(crawl||st==DOWN))return;
  if(st==DOWN||z.die){if(st==DOWN||crawl){keyed(B,K_.prone,K_.prone,0,1);fit(R)}return}
  if(st==RISE){track(B,z.sup?SUP:RIN,u,1-sm((u-.80)/.20));fit(R);if(z.p0){const k=sm(z.su/.42);if(k<1){let i=0;for(const n in B){const q=B[n].quaternion;q.copy(Q.set(z.p0[i],z.p0[i+1],z.p0[i+2],z.p0[i+3]).slerp(Q2.copy(q),k));i+=4}const h=B.hips.position;h.x=mix(z.p0[i],h.x,k);h.y=mix(z.p0[i+1],h.y,k);h.z=mix(z.p0[i+2],h.z,k)}else z.p0=null}return}
  if(st==CLIMB){track(B,OVR,u,cl(z.su*6)*(1-sm((u-.86)/.14)));B.hips.position.y+=this.up(z)/R.root.scale.y;return}
  if(crawl){// on its elbows, hauling what is left along behind it
   const p=z.ph,a=Math.sin(p),w=cl((z.v||0)/.7),at=z.atk>0?Math.sin(cl(z.atk)*PI):0,h=B.hips,o=(n,x,y=0,q=0)=>B[n].rotation.set(x,y,q);h.position.y=.16*h.userData.y/1.047;h.position.z=0;h.rotation.set(-1.44,.16*a*w,.10*a*w);o('spine',.24,-.12*a*w,.10*a*w);o('chest',.30+.18*at,-.20*a*w,.05*a);o('head',.72+.12*Math.sin(t*1.3)-.3*at,.18*Math.sin(t*.7+z.id),.16*Math.sin(t*.9+z.id));
   for(const k of[-1,1]){const n=k<0?'L':'R',c_=Math.cos(p+(k<0?0:PI)),l=Math.max(0,Math.sin(p+(k<0?0:PI)))*w,s=k<0?-1:1;o('sh'+n,mix(1.25,1.25+.70*c_,w)+.35*l+at*(k<0?1.0:.3),0,s*(.34+.3*l));o('el'+n,.55-.40*c_*w+.35*l-at*.4);o('h'+n,-.35);o('th'+n,.02+.05*a*k*w,0,s*(.10+.05*Math.sin(p*.5+k)));o('kn'+n,-.10-.10*(1+a*k)*w);o('ft'+n,-1.05)}fit(R);return}
  const k=sm(u/.35);
  if(st==COIL){crouch(B,.72*k);add(B.spine,-.16*k);add(B.chest,-.10*k);add(B.head,.95*k);for(const n of['L','R']){const s=n=='L'?-1:1;to(B['sh'+n],-.75,0,s*.55,k);to(B['el'+n],1.45,0,0,k)}B.hips.position.x+=.012*Math.sin(t*46)*k}
  else if(st==LUNGE){const a=Math.sin(u*PI);add(B.hips,-.42);add(B.chest,.24);add(B.head,.95);B.thL.rotation.x+=.95;B.knL.rotation.x-=.55;B.thR.rotation.x-=.10;B.knR.rotation.x-=.45;B.hips.position.y+=.14*a-.05;for(const n of['L','R']){const s=n=='L'?-1:1;B['sh'+n].rotation.set(2.25,0,s*.22);B['el'+n].rotation.set(.28,0,0);B['h'+n].rotation.set(-.55,0,0)}}
  else if(st==REACH){crouch(B,.26*k);add(B.spine,.10*k);add(B.chest,.14*k);add(B.head,.2*k,0,.18*Math.sin(t*9)*k);for(const n of['L','R']){const s=n=='L'?-1:1;to(B['sh'+n],1.35-.5*(1-u),0,s*mix(1.25,.70,sm((u-.6)/.4)),k);to(B['el'+n],.55,0,0,k);to(B['h'+n],-.5,0,0,k)}}
  else if(st==HOLD){const j=Math.sin(t*15);crouch(B,.16);to(B.hips,-.20,0,0,.8);to(B.spine,-.14+.05*j,0,0,.85);to(B.chest,-.10,.10*j,0,.85);B.head.rotation.set(.22+.30*Math.sin(t*11),.22*Math.sin(t*7),.25*Math.sin(t*5.5));for(const n of['L','R']){const s=n=='L'?-1:1;B['sh'+n].rotation.set(1.72+.06*j*s,0,-s*.16);B['el'+n].rotation.set(.42,0,0);B['h'+n].rotation.set(-.7,0,0)}}
  else if(st==STAMP){crouch(B,.50*k);add(B.spine,-.28*k);add(B.chest,-.20*k,.42*k);add(B.head,.55*k,-.4*k);const f=Math.max(0,Math.sin(u*PI*5));B.thR.rotation.x+=.5*f*k;B.knR.rotation.x-=.9*f*k;to(B.shR,.75,0,.35,k);to(B.elR,1.9,0,0,k);to(B.shL,-.7,0,-.5,k);to(B.elL,.9,0,0,k)}
  else if(st==CHARGE){add(B.hips,-.30);add(B.spine,-.24);add(B.chest,-.10,.5);add(B.head,.62,-.45);B.shR.rotation.set(.95,0,.30);B.elR.rotation.set(2.0,0,0);B.shL.rotation.x-=.5;B.elL.rotation.x=.9}
  else if(st==HOWL){const e=sm((z.su-.55)/.5)*(1-sm((u-.88)/.12)),j=Math.sin(t*41)*.03*e;crouch(B,.30*k);add(B.spine,mix(-.35,.32,e)*k+j);add(B.chest,mix(-.3,.42,e)*k);add(B.head,mix(-.4,.85,e)*k,j*2,j);for(const n of['L','R']){const s=n=='L'?-1:1;to(B['sh'+n],mix(.9,-.75,e),0,s*mix(.2,.75,e),k);to(B['el'+n],mix(1.8,.35,e),0,0,k);to(B['h'+n],-.7*e,0,0,k)}}
  else if(st==FUSE){const j=Math.sin(t*58)*(.03+.07*u);crouch(B,.22*k);add(B.spine,.22*k,j);add(B.chest,.34*k,-j);add(B.head,.5*k,j*2,j*2);for(const n of['L','R']){const s=n=='L'?-1:1;to(B['sh'+n],.25,0,s*(1.0+j*3),k);to(B['el'+n],.9,0,0,k)}}
  else if(z.type==2&&z.atk>0){// both fists, all the way up, all the way down
   const q=1-z.atk,a=sm(q/.42),d=cl((q-.47)/.10),b=1-sm((q-.78)/.22),v=mix(a*2.95,.75,d)*b;for(const n of['L','R']){const s=n=='L'?-1:1;to(B['sh'+n],v,0,-s*.10,cl(q*9)*b);to(B['el'+n],mix(.75,.12,d),0,0,cl(q*9)*b)}const l=(mix(.30*a,-.34,d))*b;add(B.spine,l*.6);add(B.chest,l*.5);add(B.head,-l*.6);crouch(B,.42*d*b)}
  // where it was hit: the head snaps, a shoulder spins the whole body, a gut shot folds it, a leg gives, a heavy blow rocks it back
  const f=z.ft;if(f<.6&&st!=HOLD){const e=(f<.05?f/.05:Math.exp(-(f-.05)*7.5))*z.fp*(z.type==2?.45:1),q=z.fq,s=z.fs||1,b=Math.exp(-f*4)*Math.min(1,f*9)*z.fp;
   if(q==1){add(B.head,1.35*e,.6*s*e,.7*s*e);add(B.chest,.42*b,.2*s*b);add(B.spine,.26*b)}else if(q==2||q==3){const d=q==2?1:-1;add(B.hips,.05*e,.36*d*e);add(B.spine,.12*e,.50*d*e);add(B.chest,.10*e,.72*d*e,-.12*d*e);add(B.head,.1*e,-.75*d*b,.35*d*e);const a=q==2?B.shL:B.shR;add(a,-1.15*e,0,-d*.55*e)}
   else if(q==5){add(B.spine,-.30*e,0,.22*s*e);add(B.chest,-.22*e)}else if(q==6){add(B.spine,.34*e);add(B.chest,.34*e,.3*s*e);add(B.head,-.30*e+.35*b);for(const n of['L','R'])add(B['sh'+n],.75*e,0,(n=='L'?-1:1)*.6*e)}else{add(B.spine,-.42*e);add(B.chest,-.34*e,.18*s*e);add(B.head,.35*e);for(const n of['L','R'])add(B['sh'+n],-.45*e,0,(n=='L'?.12:-.12)*e)}}}
 post(z,dt){const c=this.c,r=z.rig;if(z.type>2||!r)return;const L=z.lost||0;if(L!=(z.l0||0)){for(const[b,n]of[[1,'knL'],[2,'knR'],[4,'shL'],[8,'shR']])if(L&b&&!((z.l0||0)&b)&&!r.cut?.includes(n)){const a=z.sa||z.yaw;c.gore.sever(r,n,Math.sin(a)*.6,Math.cos(a)*.6,.8);c.snd('gore',z.x,z.z,.9)}z.l0=L}
  // a tell you can see from across the street: the eyes flare before it moves
  const u=r.mat.userData.u,st=z.mo,w=st==COIL||st==REACH||st==STAMP||st==FUSE||st==HOWL?1:z.atk>.45?.75:st==LUNGE||st==CHARGE||st==HOLD?.6:z.fy>0?.25:0,g=(z.ch||0)*2+w;if(g!=(r.gk||0)){r.g0??=u.uGlow.value.clone();r.gk=g;if(z.ch)u.uGlow.value.set(CH[z.ch].c).multiplyScalar(2+3*w);else u.uGlow.value.copy(r.g0).multiplyScalar(1+2.6*w)}
  if(z.sh>this.t&&!z.ch)this.mark(z.x,z.gy+2.12*c.D.ZT[z.type].s-(z.lie>.9?1.2:0),z.z,1.25,'#ff3a1e');
  if(st==FUSE)this.ring(z.x,z.z,BURST*sm(z.su*3),'#ff5a10',.55+.45*Math.sin(z.su*26));else if(z.type==2&&z.atk>.42){const q=1-z.atk;this.ring(z.x-Math.sin(z.yaw)*1.55,z.z-Math.cos(z.yaw)*1.55,1.9*sm(q*3),'#ff4a18',.75*sm(q*4))}
  else if(st==STAMP||st==CHARGE&&z.su<.3)for(let i=0;i<4;i++){const d=1.8+i*1.9;this.ring(z.x-Math.sin(z.yaw)*d,z.z-Math.cos(z.yaw)*d,.95,'#ff4a18',(st==STAMP?sm(z.su*2.4-i*.35):1-z.su/.3)*(.75-.12*i))}
  if(z.ch)this.dress(z,r,dt)}
 dress(z,r,dt){const c=this.c,P=c.P;let G=this.gears.find(g=>g.z==z);if(!G||G.r!=r){G=this.gears.find(g=>g.k==z.ch&&!g.z);if(!G)return;G.z=z;G.r=r;G.n=3;for(const p of G.parts){r.B[p.bone].add(p.o);p.o.visible=true;p.o.scale.setScalar(1)}}
  const d=hyp(z.x-c.cam.position.x,z.z-c.cam.position.z),s=c.D.ZT[z.type].s,t=this.w||0;
  if(z.ch==3&&z.pl<G.n&&G.pl){while(G.n>z.pl){G.n--;const o=G.pl[G.n==0?0:G.n];o.visible=false;c.fx.shatter(z.x,1.0*s+.3*G.n,z.z,14,.75,'#6a4028');c.fx.spark(z.x,1.3*s,z.z,16,'#ffb060',5,.5);c.snd('rack',z.x,z.z,1.6,.6);c.snd('thud',z.x,z.z,1,1.3)}}
  if(G.core){const f=z.mo==FUSE?1.05+.12*Math.sin(z.su*30)+z.su*.18:z.mo==HOWL?1+.32*Math.abs(Math.sin(z.su*9)):1+.07*Math.sin(t*(z.ch==1?7:3)+z.id);G.core.scale.setScalar(z.fz>0?.9:z.ch==4?1+.02*Math.sin(t*3):f)}
  if(z.ch==4&&G.core.parent){// it hangs upright behind the bowed head, whatever the body does
   G.core.quaternion.copy(G.core.parent.getWorldQuaternion(Q).invert()).multiply(Q2.setFromEuler(E.set(0,z.yaw,.12*Math.sin(t*.8))))}
  if(z.ch==1&&!(z.fz>0)&&d<34){if(Math.random()<dt*22)c.fx.spark(z.x+rand(-.2,.2),z.gy+1.15*s,z.z+rand(-.2,.2),1,'#ff8a2a',1.1,.7,-2.2);if(Math.random()<dt*7)c.fx.breath(z.x,z.gy+1.7*s,z.z,'#4a2c1c',.4)}
  if(z.ch==4&&d<40&&!(z.fz>0)&&z.mo!=DOWN)this.ring(z.x,z.z,FLOCK,'#d02a10',.30+.10*Math.sin(t*2.2));
  if(d<26&&!this.seen.has(z.id)&&c.playing()&&c.view(z.x,z.z)){this.seen.add(z.id);if(this.seen.size>60)this.seen.clear();c.float(z.x,z.z,CH[z.ch].n);c.tip(20+z.ch,CH[z.ch].t);c.snd(z.ch==3?'kroar':'snarl',z.x,z.z,z.ch==3?.5:1.3,z.ch==3?1.25:.62)}}
 shed(G,loud){const c=this.c,z=G.z;if(loud&&z){const o=CH[G.k];if(G.k!=1)c.fx.shatter(z.x,1.2,z.z,12,.6,G.k==3?'#6a4028':G.k==2?'#8d8069':'#a02810');c.fx.spark(z.x,1.4,z.z,22,o.c,5,.7);c.ring(z.x,z.z,3,o.c)}for(const p of G.parts)p.o.removeFromParent();G.z=G.r=null}
 ring(x,z,r,c,k){if(this.rn>=14||!(k>.02)||!(r>.05))return;this.M4.makeScale(r*2.08,1,r*2.08).setPosition(x,this.c.gY(x,z)+.03+.002*this.rn,z);this.rings.setMatrixAt(this.rn,this.M4);this.rings.setColorAt(this.rn++,this.C.set(c).multiplyScalar(k))}
 mark(x,y,z,s,c){if(this.mn>=30)return;this.M4.makeRotationY((this.w||0)*2.5).scale(V.set(s,s*1.7,s)).setPosition(x,y+.05*Math.sin((this.w||0)*3+x),z);this.marks.setMatrixAt(this.mn,this.M4);this.marks.setColorAt(this.mn++,this.C.set(c).multiplyScalar(1.6))}
 // once a frame, before the dead are drawn, and once after
 open(dt){GT.value=this.w=(this.w||0)+dt;this.dn=0;if(!this.c.isW())this.t+=dt;this.rn=this.mn=0;for(const G of this.gears)if(G.z&&(this.c.Zs.get(G.z.id)!==G.z||G.z.rig!==G.r))this.shed(G)}
 shut(dt,host){const c=this.c;this.dolls=this.dn;this.horde(dt,host);
  for(let i=this.bombs.length;i--;){const b=this.bombs[i];b.t-=dt;const u=1-b.t/.9;if(b.t<=0){this.bombs.splice(i,1);this.burst(b);continue}this.ring(b.x,b.z,BURST*sm(u*2.5),'#ff5a10',.5+.5*Math.sin(u*u*40));this.mark(b.x,c.gY(b.x,b.z)+.45,b.z,2.2+2.4*u+.6*Math.sin(u*u*46),'#ff8a2a');if(Math.random()<dt*30)c.fx.spark(b.x,.6,b.z,2,'#ffb050',2.4,.4,-1)}
  for(const[q,n]of[[this.rings,this.rn],[this.marks,this.mn]]){q.count=n;q.visible=n>0;if(n){q.instanceMatrix.needsUpdate=true;q.instanceColor.needsUpdate=true}}}
}
