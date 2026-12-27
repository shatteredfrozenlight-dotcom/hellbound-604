// How it started. One morning, over and over, each one worse than the last, played by the real hero on the real street. About 75 seconds, can be
// skipped, and the last picture is the place where the game begins. Nothing here touches the save.
import * as T from 'three';
import VO from './intro.json';
import {INTRO} from './data.js';
const {sin,cos,min,max,PI,hypot}=Math,cl=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t,sm=t=>{t=cl(t);return t*t*(3-2*t)};
// everyday clothes for people on an ordinary morning
const WEAR=['#4f78a8','#a8453c','#5f8f5c','#d8b23c','#7a5fa0','#dcdcd4','#3f8f98','#4a545e'].map(c=>new T.Color(c).multiplyScalar(1.6));
// a small tile of noise, drawn once
const grain=()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),d=g.createImageData(128,128);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=Math.random()*255;d.data[i+3]=255}g.putImageData(d,0,0);return c.toDataURL()};
export class Intro{
 // c: what the game lends us
 constructor(c){this.c=c;this.on=false}
 // ---------- a small room, hung over the street so the window looks out on the real city
 room(){const c=this.c,g=this.g=new T.Group(),P=[],N=[],C=[],I=[],k=new T.Color();const box=(x,y,z,w,h,d,col,ry=0,m=1)=>{const b=new T.BoxGeometry(w,h,d);if(ry)b.rotateY(ry);b.translate(x,y+h/2,z);k.set(col).multiplyScalar(m);const o=P.length/3,p=b.attributes.position,n=b.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(k.r,k.g,k.b)}for(const i of b.index.array)I.push(o+i)};
  const wl='#8a8578',tr='#d8d2c4';box(0,-.12,0,5,.12,4.6,'#4a3526');for(let i=0;i<12;i++)box(-2.3+i*.418,-.001,0,.012,.006,4.6,'#2a1c13');box(0,2.6,0,5,.1,4.6,'#a39c8d');box(-2.5,0,0,.1,2.6,4.6,wl);box(2.5,0,0,.1,2.6,4.6,wl);box(0,0,2.3,5,2.6,.1,wl);
  // the window wall
  box(-1.75,0,-2.3,1.5,2.6,.12,wl);box(1.95,0,-2.3,1.1,2.6,.12,wl);box(.2,0,-2.3,2.4,.82,.12,wl);box(.2,2.22,-2.3,2.4,.38,.12,wl);for(const x of[-1,1.4])box(x,.82,-2.3,.07,1.4,.16,tr);for(const y of[.80,2.18])box(.2,y,-2.3,2.46,.07,.2,tr);box(.2,.86,-2.3,.045,1.34,.06,tr);box(.2,1.56,-2.3,2.4,.04,.06,tr);box(.2,.76,-2.16,2.5,.04,.2,tr);
  for(const s of[-1,1])for(let i=0;i<5;i++)box(.2+s*(1.22+i*.075),.55,-2.14+(i%2)*.05,.085,1.8,.05,'#39424d',0,.8+.2*(i%2));box(.2,2.36,-2.13,3.3,.03,.03,'#1c1c1e');
  // bed, night table, desk, a hockey stick by the door
  box(-1.35,.0,-.55,1.5,.26,2.2,'#3b2a1e');box(-1.35,.26,-.55,1.44,.2,2.12,'#c9c4b8');box(-1.38,.44,-.25,1.46,.07,1.5,'#33506b');box(-1.0,.40,.28,.8,.12,.5,'#33506b',.35);box(-1.35,.46,-1.42,.9,.12,.36,'#dcd8ce',.05);box(-1.35,0,-1.68,1.56,.95,.07,'#3b2a1e');
  box(-.18,0,-1.75,.5,.5,.42,'#4a3526');box(-.18,.24,-1.53,.36,.03,.02,'#c9a45a');box(-.30,.50,-1.82,.16,.02,.16,'#2a2a2c');box(-.30,.52,-1.82,.025,.2,.025,'#b0b0b0');
  box(1.95,.70,-.5,.9,.05,1.5,'#5a4330');for(const z of[-1.15,.15])box(2.3,0,z,.06,.7,.06,'#3b2a1e');box(1.95,.75,-.7,.34,.02,.24,'#202226',.3);box(1.75,.75,-.05,.09,.11,.09,'#c8322c');box(1.62,.79,-.05,.03,.05,.02,'#c8322c');for(let i=0;i<5;i++)box(2.12,.75+i*.035,.05,.2,.035,.27,['#7d1832','#1f4a7a','#c9a24a','#2f5a3a','#6b5a4c'][i],i*.2);
  box(2.30,.0,1.35,.035,1.45,.05,'#d0a868');box(2.18,.0,1.35,.28,.075,.03,'#1b1b1d');box(-2.43,1.25,.5,.02,.75,1.0,'#24303a');box(-2.42,1.32,.5,.02,.6,.86,'#5a87a5');box(-2.415,1.32,.35,.02,.32,.3,'#3d5c50',.0);box(-2.415,1.32,.7,.02,.4,.22,'#2c4a44');
  const G=new T.BufferGeometry();for(const[n,a,s]of[['position',P,3],['normal',N,3],['color',C,3]])G.setAttribute(n,new T.Float32BufferAttribute(a,s));G.setIndex(I);const M=this.gm=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});const m=new T.Mesh(G,M);m.receiveShadow=true;g.add(m);
  // lamp shade, and the clock that never says anything else
  const sh=new T.Mesh(new T.CylinderGeometry(.07,.12,.15,16,1,true),new T.MeshBasicMaterial({color:new T.Color('#ffcf8c').multiplyScalar(1.5),side:2}));sh.position.set(-.30,.78,-1.82);g.add(sh);this.shade=sh;
  const clk=new T.Group();const cb=new T.Mesh(new T.BoxGeometry(.24,.11,.10),new T.MeshStandardMaterial({color:'#17181b',roughness:.4}));const cv=document.createElement('canvas');cv.width=256;cv.height=112;const q=cv.getContext('2d');q.fillStyle='#120506';q.fillRect(0,0,256,112);const seg=(x,y,w,h,on)=>{q.fillStyle=on?'#ff3b2a':'#2a0c0b';q.fillRect(x,y,w,h)},dig=(x,s)=>{const w=40,h=38,t=8;[[0,-t/2,w,t],[w-t/2,0,t,h],[w-t/2,h,t,h],[0,2*h-t/2,w,t],[-t/2,h,t,h],[-t/2,0,t,h],[0,h-t/2,w,t]].forEach(([a,b,c,d],i)=>seg(x+a,18+b,c,d,s[i]=='1'))};dig(40,'1011111');dig(118,'1111110');dig(188,'0110011');seg(94,38,9,9,1);seg(94,70,9,9,1);const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;const f=new T.Mesh(new T.PlaneGeometry(.215,.094),new T.MeshBasicMaterial({map:tx,color:new T.Color(1.7,1.7,1.7)}));f.position.z=.0515;clk.add(cb,f);clk.position.set(-.08,.555,-1.66);clk.rotation.y=.30;g.add(clk);this.clock=clk;
  g.traverse(o=>o.layers.set(1));c.scene.add(g)}
 // room space to world space
 rw(x,y,z,o=new T.Vector3()){const a=this.ra,s=sin(a),k=cos(a);return o.set(this.R[0]+x*k+z*s,this.R[1]+y,this.R[2]-x*s+z*k)}
 // street space: a metres along, b to the right, from the start of the walk
 sw(a,b){const y=this.yaw;return[this.S[0]-sin(y)*a+cos(y)*b,this.S[1]-cos(y)*a-sin(y)*b]}
 look(x,y,z,tx,ty,tz,fov=46){const m=this.c.cam,t=this.t,h=this.c.calm()?0:this.jolt,w=this.c.calm()?0:1,hx=w*sin(t*.73)*.010+sin(t*31)*h*.030,hy=w*sin(t*.51)*.008+cos(t*37)*h*.024;m.position.set(x+hx,y+hy,z);// a breath of movement, and a knock when something hits
  this.lk??=new T.Vector3();m.up.set(0,1,0);m.lookAt(this.lk.set(tx+hx*.6,ty+hy*.6,tz));if(m.fov!=fov){m.fov=fov;m.updateProjectionMatrix()}}
 sLook(a,b,y,ta,tb,ty,fov){const p=this.sw(a,b),q=this.sw(ta,tb);this.look(p[0],y,p[1],q[0],ty,q[1],fov)}
 rLook(x,y,z,tx,ty,tz,fov){const p=this.rw(x,y,z),q=this.rw(tx,ty,tz);this.look(p.x,p.y,p.z,q.x,q.y,q.z,fov)}
 // ---------- the hero
 him(x,y,z,yaw,o,dt){const me=this.c.me();me.root.visible=true;me.root.position.set(x,y,z);me.root.rotation.y=yaw;me.pose(dt,{spd:o.v||0,wep:o.gun?1:0,pitch:o.pitch||0,guard:!!o.guard,fw:1,sd:0,aim:o.gun?1:0});me.mel.visible=!!o.blade;me.gun.visible=!!o.gun;const B=me.B;
  if(o.sit!=null){const k=o.sit,L=(b,x,y=0,z=0)=>{b.rotation.x=mix(b.rotation.x,x,k);b.rotation.y=mix(b.rotation.y,y,k);b.rotation.z=mix(b.rotation.z,z,k)},s=o.sad||0,br=sin(this.t*1.5)*.02;B.hips.position.y=mix(B.hips.position.y,.60,k);B.hips.position.z=mix(B.hips.position.z,.06,k);L(B.hips,-.08);L(B.spine,-.20-.18*s+br);L(B.chest,-.14-.20*s+br);L(B.head,-.12-.42*s);L(B.thL,1.52,0,-.14);L(B.thR,1.46,0,.16);L(B.knL,-1.50);L(B.knR,-1.38);L(B.ftL,0);L(B.ftR,-.05);L(B.shL,mix(.62,1.02,s),0,mix(.10,.22,s));L(B.shR,mix(.60,1.02,s),0,mix(-.10,-.22,s));L(B.elL,mix(.75,1.55,s));L(B.elR,mix(.80,1.55,s))}
  else if(!o.blade&&!o.gun&&!(o.v>.1)){for(const[b,s]of[[B.shL,1],[B.shR,-1]]){b.rotation.set(.05,0,.10*s)}B.elL.rotation.set(.18,0,0);B.elR.rotation.set(.18,0,0)}
  else if(!o.blade&&!o.gun){const a=sin(me.ph)*.34;B.shL.rotation.set(-a,0,.08);B.shR.rotation.set(a,0,-.08);B.elL.rotation.set(.32,0,0);B.elR.rotation.set(.32,0,0)}
  if(o.head!=null)B.head.rotation.y+=o.head}
 // ---------- everybody else. k: 4 somebody alive, 0 one of the dead. f: which kind
 clear(){for(const z of[...this.c.Zs.values()]){if(z.rig?.stick)z.rig.stick.visible=true;if(z.wear){z.wear.uPlain.value=0;z.wear.uCoat.value.copy(z.was);z.wear=null}this.c.drop(z)}}
 put(list){const c=this.c;this.clear();let n=0;for(const o of list){const[x,z]=this.sw(o.a,o.b),q=c.mkZ((o.id??7000+n*7)|0,o.k??0,x,z,o.f||0);q.yaw=this.yaw+(o.y??PI);q.fold=o.fold??q.fold;q.aw=o.aw?1:0;q.calm=o.k==4;q.o=o;q.v=o.v||0;q.gv=q.v;c.Zs.set(q.id,q);n++}}
 crowd(dt){for(const q of this.c.Zs.values()){const o=q.o;if(!o)continue;if(q.calm&&q.rig&&!q.wear){q.wear=q.rig.mat.userData.u;q.was=q.wear.uCoat.value.clone();q.wear.uCoat.value.copy(WEAR[(q.id*5+3)%8]);q.wear.uPlain.value=.88}const v=o.run&&this.u>o.run?o.rv||3.2:o.v||0;q.v=v;if(o.run&&this.u>o.run){q.aw=1;q.atk=.5}if(v){o.a+=(o.dir||1)*v*dt;const[x,z]=this.sw(o.a,o.b);q.x=q.tx=x;q.z=q.tz=z;q.yaw=this.yaw+((o.dir||1)>0?0:PI);q.tyaw=q.yaw}}}
 vo(i){return VO['n'+i][1]}
 hit(v){this.jolt=Math.max(this.jolt,v);this.c.hit(v)}
 say(i){const v=VO['n'+i];this.cap(INTRO[i],v[0]);this.c.voice('n'+i,v[1])}
 cap(t,d){this.el.cap.textContent=t;this.el.cap.classList.add('on');this.capT=d+.5}
 day(n){this.el.day.innerHTML='DAY '+n+'<small>Gastown, Vancouver</small>';this.el.day.classList.add('on');this.dayT=2.2}
 // ---------- the film. Each shot: how long, what happens at its start, what happens on every frame (u: seconds in)
 script(){const s=this,c=this.c,E=[],A=(d,go,tick,o={})=>E.push({d,go,tick,...o});
  const wake=(n,d,sad)=>A(d,()=>{s.place('room');s.day(n);c.pad({1:0,43:1,97:2,131:3}[n],n==1?14:n==131?7:9.5);if(n==1)c.birds();c.beep(0);if(d>1.2)c.beep(.72)},(u,dt)=>{s.rLook(.30-.05*u,.74,-.98-.06*u,-.10,.57,-1.70,30);s.seat(dt,sad)});
  // day 1
  wake(1,2.5,.2);
  A(5.2,()=>{s.say(0)},(u,dt)=>{const st=sm((u-2.7)/1.5);s.rLook(1.75-.10*u,1.42,1.62-.06*u,-.55,.98,-1.15,48);s.seat(dt,.25*(1-st),st)});
  A(6.2,()=>{s.place('street',1);s.say(1);s.put([{k:4,a:18.6,b:1.5,v:1.15,dir:-1,id:7000},{k:4,a:22,b:-1.7,v:1.25,dir:-1,id:7003},{k:4,a:5,b:-2.3,v:1.2,dir:1,id:7002},{k:4,a:27,b:.8,v:1.3,dir:-1,id:7005},{k:4,a:15.5,b:3.1,y:-.7,id:7009},{k:4,a:15.6,b:4.1,y:2.2,id:7012},{k:4,a:7.5,b:2.5,v:1.1,dir:1,id:7015},{k:4,a:30,b:-1.1,v:1.2,dir:-1,id:7018}])},(u,dt)=>{const a=15.5-u*1.35;s.walk(a,0,1.35,dt,.12*sin(u*.9),PI);s.sLook(a-3.3-.1*u,1.0-.1*u,1.42,a,-.05,1.30,44)},{back:1});
  // day 43
  wake(43,1.3,.4);
  A(8.2,()=>{s.place('street',.62);s.say(2);s.put([{k:0,a:15.2,b:1.35,y:PI-.7,fold:1,id:7000},{k:4,a:9.5,b:-1.6,v:1.25,dir:1,id:7001},{k:4,a:5.5,b:.9,v:1.2,dir:1,id:7010},{k:4,a:2.5,b:-2.4,v:1.3,dir:1,id:7019},{k:4,a:22,b:-.9,v:1.3,dir:-1,id:7006}])},(u,dt)=>{const a=7+u*1.3;s.walk(a,-.25-.55*sm((a-12)/2.2)+.5*sm((a-16)/2),1.3,dt,sm((a-12.4)/1.6)*(1-sm((a-16.2)/1))*-.75);s.sLook(17.6,2.5,.95+.10*u,13.6,.35,1.08,42)});
  // day 97
  wake(97,1.2,.6);
  A(4.6,()=>{s.place('street',.30);s.say(3);c.snd('siren');s.put([[10,1.6],[12.5,-1.9],[15,.7],[17.5,2.6],[19,-1.0],[22,1.5],[24,-2.6],[27,.2]].map(([a,b],i)=>({k:0,a,b,y:i*1.7,fold:.85+.15*(i%2),id:7000+i*3})))},(u,dt)=>{const a=8.4+u*1.1;s.walk(a,-.4,1.1,dt,.35*sin(u*1.3),0);s.sLook(5.2+u*.95,.5,1.95,a+6,-.1,1.0,50)});
  A(4.6,()=>{s.c.rainOn=1},(u,dt)=>{s.hide();s.sLook(13.2+u*.35,2.2,.55,15.6,.6,.80,40)});
  // day 131
  wake(131,1.1,.8);
  A(4.0,()=>{s.place('street',0);s.say(4);s.put([{k:0,f:6,a:13,b:.55,y:PI+.2,fold:.5,id:7002},{k:0,f:6,a:16,b:-1.5,y:PI-.3,fold:.6,id:7005},{k:0,a:18,b:1.8,fold:1,id:7000},{k:0,f:1,a:20,b:-.2,y:PI,fold:.4,id:7003},{k:0,f:5,a:22,b:2.4,y:PI,fold:.2,id:7006}]);c.snd('rattle')},(u,dt)=>{s.hide();s.sLook(10.3+u*.16,.15,1.30,13,.5,1.18,38)});
  A(2.5,()=>{const l=[];for(let i=0;i<9;i++)l.push({k:i==3?1:0,f:[0,6,1,0,0,6,2,0,5][i],a:14.5+(i*1.7)%7,b:(i%5-2)*1.15,y:PI,fold:.35,id:7000+i*3,run:i==0?.55:.8+(i%4)*.12,rv:i==0?5.2:3.1+(i%3)*.5,dir:-1});l[0].a=13.4;l[0].b=.1;s.put(l);c.snd('snarl')},(u,dt)=>{s.hide();s.sLook(9.2-.2*u+.03*sin(u*37)*cl(u-.7),0,1.42+.02*sin(u*41)*cl(u-.7),14,0,1.3,48);if(u>1.9&&!s.bit){s.bit=1;s.jolt=1.6;c.snd('kroar');c.snd('gore')}},{cut:1});
  // day 160
  A(1.1,()=>{s.place('black');s.put([])},()=>{});
  A(5.3,()=>{s.place('room');s.day(160);s.c.night=1;c.pad(4,10.5);s.say(5);c.snd('siren',.35)},(u,dt)=>{s.rLook(1.35-.10*u,1.12,-.02-.04*u,-.62,.90,-.62,42);s.seat(dt,1)});
  A(2.6,()=>{s.say(6)},(u,dt)=>{s.rLook(.62,.98,-1.05,-.62,1.00,-.60,30);s.seat(dt,1-.75*sm((u-1.1)/.9))});
  A(2.8,()=>{},(u,dt)=>{if(u>.55&&!s.en){s.en=1;s.say(7);s.hit(1)}const st=sm((u-.3)/1.0);s.rLook(1.7-.1*u,1.05,-.1,-.45,1.15+.28*st,-.75,40);s.seat(dt,.15*(1-st),st)});
  // he trains
  const tr=(d,k,cam,o={})=>A(d,()=>{s.place('street',o.dawn??0);s.c.cold=1;s.hit(.8);if(o.go)o.go();s.sk=0},(u,dt)=>{if(k!=null&&u>.12&&!s.sk){s.sk=1;c.me().swing={t:0,dur:.92,kind:k};c.snd(k==5?'fin':'swing')}if(k!=null&&u>.42&&s.sk==1){s.sk=2;const p=s.sw(12,0);c.force(k,p[0],0,p[1],s.yaw+PI+(o.ty||0));if(k==5||k==2)c.snd('ice')}const p=s.sw(12,0);s.him(p[0],c.gy(p[0],p[1])+(k==5?.5*sin(cl(u/.55)*PI):0),p[1],s.yaw+PI+(o.ty||0),{blade:o.gun?0:1,gun:o.gun,guard:1},dt);cam(u);if(o.tick)o.tick(u,dt)});
  tr(2.0,0,u=>s.sLook(8.6+.2*u,1.3,1.15,12,0,1.15,44),{dawn:.42,go(){s.say(8);s.put([]);c.drums(8.2)}});
  tr(1.5,1,u=>s.sLook(10.2,-2.4+.3*u,.75,12,0,1.25,46),{dawn:.2});
  tr(1.5,2,u=>s.sLook(8.8,.4,.45+.1*u,12,.2,1.45,50),{dawn:0,ty:.62});
  tr(1.4,null,u=>s.sLook(9.9,1.15-.1*u,1.42,12,-.1,1.35,34),{gun:1,dawn:0,tick(u){for(const[i,t]of[.35,.62,.89].entries())if(u>t&&!(s.sh>>i&1)){s.sh|=1<<i;c.snd('pistol');c.flash()}}});
  tr(2.0,5,u=>s.sLook(7.6,-1.2+.2*u,1.0,12,.5,1.30,48),{dawn:0,ty:.80});
  A(3.6,()=>{s.place('street',0);s.c.cold=1;c.snd('kroar',.5);s.hit(1)},(u,dt)=>{const p=s.sw(12,0);s.him(p[0],c.gy(p[0],p[1]),p[1],s.yaw+PI,{blade:1,guard:1},dt);const q=s.sw(14.3,0);c.bear(q[0],q[1],s.yaw+PI,.92*sm(u/.8),sm(u/1.4),u>1.3?max(0,sin(cl((u-1.3)/2)*PI))**.5:0);s.sLook(6.4+.25*u,.9,1.0,12.6,0,2.35,52)});
  // the walk back in
  A(9.2,()=>{s.place('street',0);s.c.cold=1;c.bear(0,0,0,0,0,0);s.say(9);c.pad(5,9.2);const l=[];for(let i=0;i<16;i++)l.push({k:i==5||i==11?2:i%6==4?1:0,f:[0,0,1,6,0,2,5,0,4,1,0,7,0,6,2,0][i],a:13.8+(i>>2)*2.3+(i*1.3)%1.5,b:(i%4-1.5)*2.0+((i*.7)%1-.5),y:PI+(i%3-1)*.3,fold:.6,id:7000+i*3,run:3.2+(i%5)*.12,rv:.9+.15*(i%3),dir:-1});s.put(l)},(u,dt)=>{const a=2.2+min(u,4.6)*1.05,mv=u<4.6;s.walk(a,0,mv?1.05:0,dt,0,0,1,u>4.7);s.sLook(-.9+u*.72,.95-.05*u,1.55-.05*u,14,-.2,1.30,42);if(u>3.2&&!s.gr){s.gr=1;c.snd('groan');c.snd('snarl');s.hit(1)}if(u>4.7&&!s.ti){s.ti=1;s.el.title.classList.add('on');s.el.root.classList.add('finale');s.hit(1.2);c.snd('slam',.6)}},{end:1});
  return E}
 seat(dt,sad,up=0){const p=this.rw(-.52+.10*up,0,-.55),me=this.c.me();this.him(p.x,p.y+.02,p.z,this.ra-PI/2-.10+.0*up,{sit:1-up,sad},dt)}
 walk(a,b,v,dt,head=0,turn=0,blade=0,guard=0){const p=this.sw(a,b);this.him(p[0],this.c.gy(p[0],p[1]),p[1],this.yaw+turn,{v,head,blade,guard},dt)}
 hide(){this.c.me().root.visible=false}
 place(w,dawn=0){const c=this.c;this.where=w;c.night=0;c.cold=0;c.rainOn=w=='street'&&dawn<.2?1:0;this.g.visible=w=='room';this.dawn=w=='room'?[1,1,.62,.3,0,0][min(5,this.rooms=(this.rooms||0)+1)]:dawn;c.fires(this.dawn<.35);const op=w=='room'?this.dawn:dawn;c.W3.OPEN.value=op>.9?1:op>.5?.6:op>.2?.25:0;const p=w=='room'?[this.R[0],this.R[2]]:this.sw(12,0);c.P.x=p[0];c.P.z=p[1];c.P.yaw=this.yaw;this.el.root.classList.toggle('blk',w=='black')}
 start(done){const c=this.c,D=document;this.done=done;this.on=true;this.t=0;this.i=-1;this.u=0;this.rooms=0;this.bit=this.en=this.gr=this.ti=this.sh=0;this.capT=this.dayT=this.jolt=0;const W=c.W3;this.S=[W.START.x-3.4,W.START.z-1.0];this.yaw=c.yaw;this.ra=c.yaw+.12;const r=this.sw(16,-1);this.R=[r[0],8.2,r[1]];
  if(!this.g)this.room();const p=this.rw(0,0,0);this.g.position.copy(p);this.g.rotation.y=this.ra;
  const e=D.createElement('div');e.id='intro';e.className='blk';e.innerHTML='<i></i><i></i><div class="grain"></div><div class="vig"></div><div class="vig"></div><b class="day"></b><p class="cap" aria-live="polite"></p><div class="title"><h1><span>Hellbound</span> <em>604</em></h1><p class="motto">When the world goes quiet, the dead get loud.</p></div><button>Skip</button>';e.querySelector('.grain').style.backgroundImage=`url(${this.grain??=grain()})`;D.body.append(e);this.el={root:e,cap:e.querySelector('.cap'),day:e.querySelector('.day'),title:e.querySelector('.title')};e.querySelector('button').onclick=()=>this.stop();D.body.classList.add('film');this.E=this.script();this.next()}
 next(){this.i++;if(this.i>=this.E.length)return this.stop();this.u=0;const e=this.E[this.i];e.go?.()}
 tick(dt){if(!this.on)return;const c=this.c;this.t+=dt;this.u+=dt;this.jolt*=Math.exp(-4.5*dt);const e=this.E[this.i];if(this.capT>0&&(this.capT-=dt)<=0)this.el.cap.classList.remove('on');if(this.dayT>0&&(this.dayT-=dt)<=0)this.el.day.classList.remove('on');
  this.crowd(dt);e.tick?.(this.u,dt);c.draw(dt,this);const last=this.i==this.E.length-1;this.el.root.style.setProperty('--k',last&&this.u>e.d-.9?cl((this.u-e.d+.9)/.8):0);if(this.u>=e.d)this.next()}
 stop(){if(!this.on)return;this.on=false;const c=this.c;this.g.visible=false;this.clear();c.quiet();c.fires(true);c.W3.OPEN.value=0;c.bear(0,0,0,0,0,0);const me=c.me();me.mel.visible=true;me.swing=null;document.body.classList.remove('film');const e=this.el.root;e.classList.add('off');setTimeout(()=>e.remove(),700);this.done?.()}
}
