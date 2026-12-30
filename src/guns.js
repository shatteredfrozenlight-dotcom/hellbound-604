// Five firearms at real-world scale, in metres. Grip at the origin, muzzle toward -z, up is +y.
// They follow the classes the Canadian Forces and police carry; shapes and markings are the game's own.
// The guns themselves are modelled in tools/armoury.py, painted in tools/arms.py and unpacked by arms.js. Here they are put together: the
// moving parts, the glass, what glows, and the numbers the hands and the recoil need.
import * as T from 'three';
import {has,skin,piece,meta} from './arms.js';
import {glass} from './optics.js';
const PI=Math.PI,G={};
const disc=(k,r)=>G[k+r]??=(g=>(g.userData.keep=1,g))(k=='dot3'?new T.SphereGeometry(r,10,8):new T.CircleGeometry(r,k=='dot'?14:40));
export function buildGun(kind,aura='#6cc8ff',mod='',fp=0,quiet=0){const me=meta(kind),g=new T.Group(),P={},mat=skin(kind,fp,quiet),glow=new T.MeshStandardMaterial({color:'#dff5ff',emissive:aura,emissiveIntensity:.8,roughness:.2});
 for(const p of['body','slide','bolt','pump','chg','trig','drum','mag']){let h=null;for(const q of[p,p+'+'+mod]){const w=piece(kind,q);if(!w)continue;if(!h){h=p=='body'?g:new T.Group();if(h!=g){g.add(h);P[p]=h}}const o=new T.Mesh(w,mat);o.castShadow=true;h.add(o)}}
 // tritium in the iron sights
 for(const[k,x,y,a,r]of me.glow){const m=new T.Mesh(disc(k,r||.0013),new T.MeshBasicMaterial({color:new T.Color('#7dffb0').multiplyScalar(1.5)}));m.scale.z=.5;m.position.set(x,y,-a+.0004);(P.slide||g).add(m)}
 me.lens.forEach(([k,r,a,y],i)=>{const m=new T.Mesh(disc('lens',r),glass(k,i));m.position.set(0,y,-a);if(k=='lens'&&i==1)m.rotation.y=PI;m.renderOrder=3;g.add(m)});
 if(me.dot.length){const[r,a,y]=me.dot,m=new T.Mesh(disc('dot',r),new T.MeshBasicMaterial({color:new T.Color('#ff2a18').multiplyScalar(3.2),transparent:true,depthWrite:false}));m.position.set(0,y,-a);m.renderOrder=4;const h=new T.Group();h.add(m);g.add(h);P.dot=h}
 if(mod=='cryo'){const a={pistol:.084,shotgun:.485,smg:.302,sniper:.80,rifle:.545,auto12:.446,battle:.580,launcher:.300}[kind],r={pistol:0,shotgun:.0135,smg:.0100,sniper:.0142,rifle:.0104,auto12:.0145,battle:.0104,launcher:.0275}[kind],y=me.muzY;for(let i=0;i<(r?4:2);i++){const m=r?new T.Mesh(G['c'+kind]??=(q=>(q.userData.keep=1,q))(new T.TorusGeometry(r,.0017,8,24)),glow):new T.Mesh(G.bar??=(q=>(q.userData.keep=1,q))(new T.BoxGeometry(.0016,.0026,.036)),glow);if(r)m.position.set(0,y,-a-i*.011);else m.position.set(i?.0142:-.0142,.0275,-.107);g.add(m)}}
 const mz=new T.Object3D(),L=-me.muz+(mod=='hollow'?.044:0);mz.position.set(0,me.muzY,-L);g.add(mz);const U={...me.move};
 g.userData={muzzle:mz,glow,parts:P,left:me.left,sight:me.sight,ej:me.ej,move:U,len:L,cut:me.cut,axis:me.axis,mg:me.mag&&P.mag?[0,me.mag[1],-me.mag[0]]:null};return g}
